// Exclusão da conta a pedido do titular (LGPD art. 18, VI; art. 16).
// Apagar o usuário do Auth remove, em cascata, todos os dados ligados a ele
// (perfil, clientes, notas, financeiro, certificado digital, solicitações etc.).
import { z } from "npm:zod@3";
import { adminClient, authUser, corsHeaders, json } from "../_shared/nfse/comum.ts";

const Body = z.object({ confirmacao: z.literal("EXCLUIR") });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json().catch(() => ({})));
    if (!p.success) return json({ error: "Digite EXCLUIR para confirmar." }, 400);

    const admin = adminClient();
    const { error } = await admin.auth.admin.deleteUser(u.userId);
    if (error) return json({ error: "Não foi possível excluir a conta agora. Tente novamente ou fale com o encarregado." }, 500);

    // Registro da operação sem guardar dados pessoais do titular excluído (LGPD art. 37).
    await admin.from("auditoria_acessos").insert({ ator: null, acao: "conta_excluida_pelo_titular", alvo: null });
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
