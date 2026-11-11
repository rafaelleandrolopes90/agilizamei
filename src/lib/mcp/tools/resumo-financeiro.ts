import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

const LIMITE_ANUAL_MEI = 81000;

export default defineTool({
  name: "resumo_financeiro",
  title: "Resumo financeiro do ano",
  description: "Resume receitas, despesas, saldo e o consumo do limite anual do MEI (R$ 81.000,00) para um ano.",
  inputSchema: {
    ano: z.number().int().min(2000).max(2100).optional().describe("Ano-calendário. Padrão: ano atual."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ ano }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const year = ano ?? new Date().getFullYear();
    const inicio = `${year}-01-01`;
    const fim = `${year}-12-31`;
    const supabase = supabaseForUser(ctx);
    const [receitasRes, despesasRes, nfRes] = await Promise.all([
      supabase.from("receitas").select("valor").gte("data", inicio).lte("data", fim),
      supabase.from("despesas").select("valor").gte("data", inicio).lte("data", fim),
      supabase.from("notas_fiscais").select("valor").gte("data_emissao", inicio).lte("data_emissao", fim).eq("status", "Emitida"),
    ]);
    const err = receitasRes.error || despesasRes.error || nfRes.error;
    if (err) return { content: [{ type: "text", text: err.message }], isError: true };

    const soma = (rows: { valor: number }[] | null) => (rows ?? []).reduce((t, r) => t + Number(r.valor || 0), 0);
    const receitas = soma(receitasRes.data as { valor: number }[]);
    const despesas = soma(despesasRes.data as { valor: number }[]);
    const faturamentoNotas = soma(nfRes.data as { valor: number }[]);
    // Mesma regra do app: notas emitidas já viram receita, então usa o maior valor para não contar duas vezes.
    const faturamento = Math.max(receitas, faturamentoNotas);
    const resumo = {
      ano: year,
      total_receitas: receitas,
      total_despesas: despesas,
      saldo: receitas - despesas,
      faturamento_notas_fiscais: faturamentoNotas,
      limite_anual_mei: LIMITE_ANUAL_MEI,
      faturamento_considerado_no_limite: faturamento,
      percentual_limite_usado: Number(((faturamento / LIMITE_ANUAL_MEI) * 100).toFixed(2)),
      disponivel_ate_o_limite: Math.max(0, LIMITE_ANUAL_MEI - faturamento),
    };
    return { content: [{ type: "text", text: JSON.stringify(resumo) }], structuredContent: { resumo } };
  },
});
