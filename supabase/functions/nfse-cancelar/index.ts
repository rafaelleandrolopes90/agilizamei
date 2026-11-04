import { z } from "npm:zod@3";
import { authUser, corsHeaders, focusFetch, json } from "../_shared/focus.ts";

const Body = z.object({ nota_id: z.string().uuid(), justificativa: z.string().min(15).max(255) });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: "Informe um motivo com pelo menos 15 caracteres." }, 400);

    const { data: nota } = await u.supabase.from("notas_fiscais").select("*").eq("id", p.data.nota_id).single();
    if (!nota?.referencia_externa) return json({ error: "Nota não encontrada" }, 404);

    const r = await focusFetch(`/v2/nfsen/${nota.referencia_externa}`, {
      method: "DELETE",
      body: JSON.stringify({ justificativa: p.data.justificativa }),
    });
    if (!r.ok) return json({ error: r.data?.mensagem || "Falha ao cancelar", detalhe: r.data }, 400);
    const cancelada = r.data?.status === "cancelado";
    const { data } = await u.supabase.from("notas_fiscais")
      .update({ status: cancelada ? "Cancelada" : "Processando", mensagem_erro: null })
      .eq("id", nota.id).select().single();
    return json({ nota: data });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
