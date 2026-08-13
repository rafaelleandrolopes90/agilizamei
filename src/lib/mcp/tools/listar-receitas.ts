import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "listar_receitas",
  title: "Listar receitas",
  description: "Lista as receitas (entradas financeiras) do usuário, com filtro opcional por período.",
  inputSchema: {
    data_inicio: z.string().optional().describe("Data inicial no formato YYYY-MM-DD."),
    data_fim: z.string().optional().describe("Data final no formato YYYY-MM-DD."),
    limite: z.number().int().min(1).max(200).optional().describe("Máximo de registros (padrão 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ data_inicio, data_fim, limite }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("receitas")
      .select("id, data, descricao, categoria, valor, cliente_nome, forma_pagamento")
      .order("data", { ascending: false })
      .limit(limite ?? 50);
    if (data_inicio) query = query.gte("data", data_inicio);
    if (data_fim) query = query.lte("data", data_fim);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { receitas: data ?? [] } };
  },
});
