// Testa a comunicação com a SEFAZ do estado do MEI (NFeStatusServico4): certificado, rede e
// disponibilidade do serviço. cStat 107 = "Serviço em Operação".
import { adminClient, authUser, carregarCertificado, corsHeaders, json } from "../_shared/nfse/comum.ts";
import { carregarEmitente } from "../_shared/nfe/emitente.ts";
import { montarConsultaStatus } from "../_shared/nfe/leiaute.ts";
import { ambienteNfe, chamarSefaz, tag, tpAmbNfe } from "../_shared/nfe/sefaz.ts";
import { AUTORIZADOR_POR_UF } from "../_shared/nfe/webservices.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const emitente = await carregarEmitente(u.supabase, u.userId);
    const uf = emitente.endereco.uf;
    const cert = await carregarCertificado(adminClient(), u.userId);
    const r = await chamarSefaz(cert, uf, "statusServico", montarConsultaStatus(tpAmbNfe(), uf));
    if (!r.xml) return json({ error: `SEFAZ indisponível: ${r.erro}` }, 502);
    const cStat = tag(r.xml, "cStat");
    return json({
      ok: cStat === "107", cStat, xMotivo: tag(r.xml, "xMotivo"),
      uf, autorizador: AUTORIZADOR_POR_UF[uf], ambiente: ambienteNfe(), tempoMedio: tag(r.xml, "tMed"),
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
