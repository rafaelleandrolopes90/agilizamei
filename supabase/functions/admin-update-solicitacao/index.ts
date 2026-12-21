import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")!;

    // Client com JWT do usuário para validar identidade
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (!userData?.user) return json({ error: "unauthorized" }, 401);

    // Verificar role admin
    const admin = createClient(supabaseUrl, serviceKey);
    const { data: roleData } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleData) return json({ error: "forbidden" }, 403);

    const body = await req.json();
    const { solicitacao_id, status, observacoes_admin, mensagem_cliente } = body ?? {};
    if (!solicitacao_id || !status) return json({ error: "missing fields" }, 400);

    const allowed = ["Pendente", "Em análise", "Em execução", "Concluído", "Cancelado"];
    if (!allowed.includes(status)) return json({ error: "invalid status" }, 400);

    const updates: Record<string, unknown> = { status };
    if (observacoes_admin !== undefined) updates.observacoes_admin = observacoes_admin;
    if (mensagem_cliente !== undefined) updates.mensagem_cliente = mensagem_cliente;
    if (status === "Concluído") updates.concluido_em = new Date().toISOString();

    const { data: updated, error } = await admin
      .from("solicitacoes_servicos")
      .update(updates)
      .eq("id", solicitacao_id)
      .select("*")
      .single();
    if (error) {
      console.error("Falha ao atualizar solicitação:", error);
      return json({ error: "Não foi possível atualizar a solicitação." }, 400);
    }

    // Disparar e-mail de conclusão (best-effort)
    let emailSent = false;
    if (status === "Concluído" && updated?.email) {
      try {
        const emailResp = await admin.functions.invoke("send-transactional-email", {
          body: {
            templateName: "servico-concluido",
            recipientEmail: updated.email,
            idempotencyKey: `concluido-${updated.id}`,
            templateData: {
              name: updated.nome,
              servico: updated.servico_nome,
              mensagem: mensagem_cliente || updated.mensagem_cliente || "",
            },
          },
        });
        emailSent = !emailResp.error;
      } catch (e) {
        console.warn("Falha ao enviar e-mail:", e);
      }
    }

    return json({ ok: true, solicitacao: updated, emailSent });
  } catch (e) {
    console.error(e);
    return json({ error: "Erro interno ao processar a solicitação." }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
