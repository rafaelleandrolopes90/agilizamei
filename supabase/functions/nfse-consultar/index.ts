// Atualiza a situação de uma NFS-e no Sistema Nacional:
// - sem chave de acesso: GET /dps/{id} recupera a NFS-e gerada pela DPS (ex.: após timeout);
// - com chave: GET /nfse/{chave} e verifica se há evento de cancelamento (101101).
import { z } from "npm:zod@3";
import { campo, consultarDps, consultarEvento, consultarNfse, errosDaResposta, textoErros } from "../_shared/nfse/cliente.ts";
import { adminClient, authUser, carregarCertificado, corsHeaders, dadosNfse, json, registrarReceitaDaNota, removerReceitaDaNota } from "../_shared/nfse/comum.ts";

const Body = z.object({ nota_id: z.string().uuid() });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: "Nota inválida" }, 400);

    const { data: nota } = await u.supabase.from("notas_fiscais").select("*").eq("id", p.data.nota_id).single();
    if (!nota) return json({ error: "Nota não encontrada" }, 404);
    if (!nota.id_dps && !nota.chave_acesso) return json({ error: "Esta nota não foi emitida pelo Portal Nacional através do app." }, 400);

    const cert = await carregarCertificado(adminClient(), u.userId);
    const upd: Record<string, unknown> = {};
    let chave: string | null = nota.chave_acesso;

    if (!chave) {
      const r = await consultarDps(cert, nota.id_dps);
      if (r.status === 404) {
        Object.assign(upd, { status: "Erro", mensagem_erro: "A NFS-e não foi gerada no Portal Nacional. Emita a nota novamente." });
      } else if (!r.ok) {
        return json({ error: textoErros(errosDaResposta(r)) || "Falha na consulta" }, 400);
      } else {
        chave = campo(r.data, "chaveAcesso") ?? null;
      }
    }

    if (chave) {
      const r = await consultarNfse(cert, chave);
      if (!r.ok) return json({ error: textoErros(errosDaResposta(r)) || "Falha na consulta" }, 400);
      const nfse = await dadosNfse(r);
      Object.assign(upd, {
        chave_acesso: chave,
        status: "Emitida",
        mensagem_erro: null,
        ...(nfse.xml ? { xml_nfse: nfse.xml } : {}),
        ...(nfse.numero ? { numero_nf: nfse.numero } : {}),
      });
      const canc = await consultarEvento(cert, chave, "101101", 1);
      if (canc.ok) upd.status = "Cancelada";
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
