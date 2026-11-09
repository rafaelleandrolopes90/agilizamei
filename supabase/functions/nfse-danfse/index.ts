// Baixa o DANFSe (PDF) de uma NFS-e no ADN — Ambiente de Dados Nacional (GET /danfse/{chave}).
// A API exige o certificado do contribuinte, por isso o download passa por esta função.
import { z } from "npm:zod@3";
import { baixarDanfse, errosDaResposta, textoErros } from "../_shared/nfse/cliente.ts";
import { adminClient, authUser, carregarCertificado, corsHeaders, json } from "../_shared/nfse/comum.ts";

const Body = z.object({ nota_id: z.string().uuid() });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: "Nota inválida" }, 400);

    const { data: nota } = await u.supabase.from("notas_fiscais").select("chave_acesso").eq("id", p.data.nota_id).single();
    if (!nota?.chave_acesso) return json({ error: "Nota sem chave de acesso." }, 404);

    const cert = await carregarCertificado(adminClient(), u.userId);
    const r = await baixarDanfse(cert, nota.chave_acesso);
    if (!r.ok || !r.bytes) return json({ error: textoErros(errosDaResposta(r)) || "DANFSe indisponível no momento." }, 400);

    return new Response(r.bytes, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="NFSe-${nota.chave_acesso}.pdf"`,
      },
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
