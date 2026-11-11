// Consulta a situação da NF-e na SEFAZ pela chave de acesso (NFeConsultaProtocolo4).
// 100/150 = autorizada; 101/151/155 = cancelada; 217 = não consta na base da SEFAZ.
import { z } from "npm:zod@3";
import { adminClient, authUser, carregarCertificado, corsHeaders, json, registrarReceitaDaNota, removerReceitaDaNota } from "../_shared/nfse/comum.ts";
import { montarConsultaSituacao, montarNfeProc } from "../_shared/nfe/leiaute.ts";
import { AUTORIZADA, chamarSefaz, comNamespaceNfe, elemento, tag, tpAmbNfe } from "../_shared/nfe/sefaz.ts";
import { CODIGO_UF } from "../_shared/nfe/webservices.ts";

const Body = z.object({ nota_id: z.string().uuid() });
const UF_POR_CODIGO = Object.fromEntries(Object.entries(CODIGO_UF).map(([uf, c]) => [c, uf]));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: "Nota inválida" }, 400);

    const { data: nota } = await u.supabase.from("notas_fiscais").select("*").eq("id", p.data.nota_id).single();
    if (!nota?.chave_acesso || nota.tipo_nf !== "NF-e") return json({ error: "NF-e não encontrada." }, 404);
    const uf = UF_POR_CODIGO[nota.chave_acesso.slice(0, 2)];
    const cert = await carregarCertificado(adminClient(), u.userId);

    const r = await chamarSefaz(cert, uf, "consultaProtocolo", montarConsultaSituacao(tpAmbNfe(), nota.chave_acesso));
    if (!r.xml) return json({ error: `SEFAZ indisponível: ${r.erro}` }, 502);
    const cStat = tag(r.xml, "cStat") ?? "";
    const xMotivo = tag(r.xml, "xMotivo") ?? "";
    const prot = elemento(r.xml, "protNFe");

    const upd: Record<string, unknown> = {};
    if (["101", "151", "155"].includes(cStat)) {
      Object.assign(upd, { status: "Cancelada", mensagem_erro: null });
    } else if (AUTORIZADA.includes(cStat) && prot) {
      const assinada = String(nota.xml_nfse || "");
      Object.assign(upd, {
        status: "Emitida", mensagem_erro: null, protocolo: tag(prot, "nProt"),
        // Guarda o nfeProc (NF-e + protocolo) se ainda estiver só com a NF-e assinada.
        ...(assinada.startsWith("<NFe") ? { xml_nfse: montarNfeProc(assinada, comNamespaceNfe(prot)) } : {}),
      });
    } else if (cStat === "217") {
      Object.assign(upd, { status: "Erro", mensagem_erro: "A NF-e não foi autorizada pela SEFAZ. Emita novamente." });
    } else {
      return json({ error: `SEFAZ: ${cStat} - ${xMotivo}` }, 400);
    }

    const { data, error } = await u.supabase.from("notas_fiscais").update(upd).eq("id", nota.id).select().single();
    if (error) return json({ error: error.message }, 500);
    if (data.status === "Emitida") await registrarReceitaDaNota(u.supabase, data);
    if (data.status === "Cancelada") await removerReceitaDaNota(u.supabase, data.id);
    return json({ nota: data });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
