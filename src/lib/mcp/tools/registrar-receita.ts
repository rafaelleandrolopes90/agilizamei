import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "registrar_receita",
  title: "Registrar receita",
  description: "Registra uma nova receita (entrada) no financeiro do MEI autenticado.",
  inputSchema: {
    data: z.string().describe("Data da receita no formato YYYY-MM-DD."),
    descricao: z.string().trim().min(1).describe("Descrição da receita."),
    categoria: z.string().trim().min(1).describe("Categoria da receita, ex: Serviços, Vendas."),
    valor: z.number().positive().describe("Valor em reais."),
    cliente_nome: z.string().optional().describe("Nome do cliente relacionado."),
    forma_pagamento: z.string().optional().describe("Forma de pagamento, ex: Pix, Dinheiro."),
    observacoes: z.string().optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("receitas")
      .insert({ ...input, user_id: ctx.getUserId() })
      .select()
      .single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return { content: [{ type: "text", text: `Receita registrada: ${JSON.stringify(data)}` }], structuredContent: { receita: data } };
  },
});
