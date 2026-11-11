// Cancela NF-e autorizada: evento 110111 (NFeRecepcaoEvento4). Prazo padrão: 24 h após a autorização.
import { z } from "npm:zod@3";
import { assinarXml } from "../_shared/nfse/certificado.ts";
import { adminClient, authUser, carregarCertificado, corsHeaders, json, removerReceitaDaNota } from "../_shared/nfse/comum.ts";
import { dataHoraBrasilia } from "../_shared/nfse/xml.ts";
import { montarEnvioEvento, montarEventoCancelamento, NS_NFE } from "../_shared/nfe/leiaute.ts";
import { chamarSefaz, elemento, EVENTO_OK, tag, tpAmbNfe } from "../_shared/nfe/sefaz.ts";
import { CODIGO_UF } from "../_shared/nfe/webservices.ts";

const Body = z.object({ nota_id: z.string().uuid(), justificativa: z.string().trim().min(15).max(255) });
const UF_POR_CODIGO = Object.fromEntries(Object.entries(CODIGO_UF).map(([uf, c]) => [c, uf]));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: "Informe uma justificativa com pelo menos 15 caracteres." }, 400);

    const { data: nota } = await u.supabase.from("notas_fiscais").select("*").eq("id", p.data.nota_id).single();
    if (!nota?.chave_acesso || nota.tipo_nf !== "NF-e") return json({ error: "NF-e não encontrada." }, 404);
    if (nota.status === "Cancelada") return json({ nota });
    if (!nota.protocolo) return json({ error: "Esta NF-e não tem protocolo de autorização. Atualize a situação antes." }, 400);

    const uf = UF_POR_CODIGO[nota.chave_acesso.slice(0, 2)];
    const cnpj = nota.chave_acesso.slice(6, 20);
    const cert = await carregarCertificado(adminClient(), u.userId);
    const ev = montarEventoCancelamento({
      tpAmb: tpAmbNfe(), uf, cnpj, chave: nota.chave_acesso, protocolo: nota.protocolo,
      justificativa: p.data.justificativa, dhEvento: dataHoraBrasilia(new Date(Date.now() - 60_000)),
    });
    const r = await chamarSefaz(cert, uf, "recepcaoEvento", montarEnvioEvento(String(Date.now()).slice(-15), assinarXml(ev.xml, "infEvento", ev.id, NS_NFE, cert, "sha1")));
    if (!r.xml) return json({ error: `SEFAZ indisponível: ${r.erro}` }, 502);

    const ret = elemento(r.xml, "retEvento") ?? r.xml;
    const cStat = tag(ret, "cStat") ?? "";
    if (!EVENTO_OK.includes(cStat)) return json({ error: `SEFAZ recusou o cancelamento (${cStat}): ${tag(ret, "xMotivo")}` }, 400);

    const { data, error } = await u.supabase.from("notas_fiscais")
      .update({ status: "Cancelada", mensagem_erro: null }).eq("id", nota.id).select().single();
    if (error) return json({ error: error.message }, 500);
    await removerReceitaDaNota(u.supabase, nota.id);
    return json({ nota: data, protocolo_cancelamento: tag(ret, "nProt") });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
