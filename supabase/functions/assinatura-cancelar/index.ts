// Desistência ou cancelamento do plano pago.
// - arrependimento: até 7 dias da contratação (CDC art. 49) → reembolso integral, plano volta a Gratuito
//   na hora; confirmação imediata com protocolo (Decreto 7.962/2013, art. 5º §4º).
// - cancelamento: a qualquer momento → sem reembolso por desistência; o plano segue até o fim do
//   período pago e não há nova cobrança.
// O prazo é calculado aqui, com o relógio do servidor (o usuário não altera a própria assinatura – RLS).
import { z } from "npm:zod@3";
import { adminClient, authUser, corsHeaders, json } from "../_shared/nfse/comum.ts";
import { DIAS_ARREPENDIMENTO, limiteArrependimento } from "../_shared/assinatura.ts";

const Body = z.object({ tipo: z.enum(["arrependimento", "cancelamento"]) });

const dataBR = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json().catch(() => ({})));
    if (!p.success) return json({ error: "Pedido inválido." }, 400);
    const { tipo } = p.data;

    const admin = adminClient();
    const { data: sub, error: errSub } = await admin.from("subscriptions").select("*").eq("user_id", u.userId).maybeSingle();
    if (errSub) return json({ error: errSub.message }, 500);
    if (!sub || !sub.plano || sub.plano === "Free") return json({ error: "Você está no plano Gratuito: não há assinatura paga para cancelar." }, 400);

    // Data da contratação do plano pago. Contas antigas sem esse registro usam a última alteração da assinatura.
    const contratadoEm = new Date(sub.iniciado_em ?? sub.updated_at ?? sub.created_at);
    const limite = limiteArrependimento(contratadoEm);
    const agora = new Date();
    const dentroDoPrazo = agora <= limite;

    if (tipo === "arrependimento" && !dentroDoPrazo) {
      return json({
        error: `O prazo de ${DIAS_ARREPENDIMENTO} dias para desistir com reembolso terminou em ${dataBR(limite)}. Você ainda pode cancelar a assinatura, sem novas cobranças.`,
      }, 400);
    }

    const { data: aberto } = await admin.from("solicitacoes_assinatura").select("*")
      .eq("user_id", u.userId).eq("tipo", tipo).neq("status", "Concluída").limit(1).maybeSingle();
    if (aberto) return json({ ok: true, protocolo: aberto.id, solicitacao: aberto, jaRegistrado: true });

    const atualizacao = tipo === "arrependimento"
      ? { plano: "Free", status: "canceled", cancelado_em: agora.toISOString() }
      : { status: "cancel_at_period_end", cancelado_em: agora.toISOString() };
    const { error: errUpd } = await admin.from("subscriptions").update(atualizacao).eq("user_id", u.userId);
    if (errUpd) return json({ error: errUpd.message }, 500);

    const { data: solicitacao, error: errIns } = await admin.from("solicitacoes_assinatura").insert({
      user_id: u.userId,
      tipo,
      plano: sub.plano,
      contratado_em: contratadoEm.toISOString(),
      reembolso_devido: tipo === "arrependimento",
      status: tipo === "arrependimento" ? "Recebida" : "Concluída",
    }).select().single();
    if (errIns) return json({ error: errIns.message }, 500);

    return json({
      ok: true,
      protocolo: solicitacao.id,
      solicitacao,
      mensagem: tipo === "arrependimento"
        ? "Desistência registrada. O valor pago será devolvido integralmente e o plano voltou para o Gratuito."
        : `Cancelamento registrado. Não haverá novas cobranças${sub.current_period_end ? `; o plano segue ativo até ${dataBR(new Date(sub.current_period_end))}` : ""}.`,
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
