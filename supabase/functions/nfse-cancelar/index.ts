// Cancela uma NFS-e no Sistema Nacional registrando o evento 101101
// (POST /nfse/{chaveAcesso}/eventos com o Pedido de Registro de Evento assinado).
import { z } from "npm:zod@3";
import { assinarXml } from "../_shared/nfse/certificado.ts";
import { errosDaResposta, registrarEvento, textoErros, tpAmb } from "../_shared/nfse/cliente.ts";
import { adminClient, authUser, carregarCertificado, corsHeaders, json, removerReceitaDaNota } from "../_shared/nfse/comum.ts";
import { montarPedidoCancelamento } from "../_shared/nfse/leiautes.ts";
import { dataHoraBrasilia, NS_NFSE } from "../_shared/nfse/xml.ts";

const Body = z.object({
  nota_id: z.string().uuid(),
  justificativa: z.string().trim().min(15).max(255),
  codigo_motivo: z.union([z.literal(1), z.literal(2), z.literal(9)]).optional().default(1),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: "Informe um motivo com pelo menos 15 caracteres." }, 400);

    const { data: nota } = await u.supabase.from("notas_fiscais").select("*").eq("id", p.data.nota_id).single();
    if (!nota?.chave_acesso || !nota.id_dps) return json({ error: "Nota não encontrada ou não emitida pelo Portal Nacional." }, 404);
    if (nota.status === "Cancelada") return json({ nota });

    const { data: perfil } = await u.supabase.from("profiles").select("cnpj").eq("id", u.userId).single();
    const cert = await carregarCertificado(adminClient(), u.userId);

    const { xml, id } = montarPedidoCancelamento({
      tpAmb: tpAmb(),
      dhEvento: dataHoraBrasilia(new Date(Date.now() - 60_000)),
      cnpjAutor: String(perfil?.cnpj || ""),
      chaveAcesso: nota.chave_acesso,
      codigoMotivo: p.data.codigo_motivo,
      motivo: p.data.justificativa,
    });
    const r = await registrarEvento(cert, nota.chave_acesso, assinarXml(xml, "infPedReg", id, NS_NFSE, cert));
    if (!r.ok) return json({ error: textoErros(errosDaResposta(r)) || "Falha ao cancelar" }, 400);

    const { data, error } = await u.supabase.from("notas_fiscais")
      .update({ status: "Cancelada", mensagem_erro: null }).eq("id", nota.id).select().single();
    if (error) return json({ error: error.message }, 500);
    await removerReceitaDaNota(u.supabase, nota.id);
    return json({ nota: data });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
