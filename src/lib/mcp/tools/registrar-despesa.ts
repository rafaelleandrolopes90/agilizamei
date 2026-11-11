import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "registrar_despesa",
  title: "Registrar despesa",
  description: "Registra uma nova despesa (saída) no financeiro do MEI autenticado.",
  inputSchema: {
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Data da despesa no formato YYYY-MM-DD."),
    descricao: z.string().trim().min(1).describe("Descrição da despesa."),
    categoria: z.enum(["Aluguel", "Material de Escritório", "Mercadorias para Revenda", "Transporte", "Alimentação", "Equipamentos", "Software/Assinatura", "Marketing", "Impostos/Taxas", "Salários", "Energia/Água/Internet", "Outros"])
      .describe("Categoria (as mesmas da tela Financeiro)."),
    valor: z.number().positive().describe("Valor em reais."),
    fornecedor: z.string().optional().describe("Nome do fornecedor."),
    forma_pagamento: z.string().optional().describe("Forma de pagamento."),
    observacoes: z.string().optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("despesas")
      .insert({ ...input, user_id: ctx.getUserId() })
      .select()
      .single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return { content: [{ type: "text", text: `Despesa registrada: ${JSON.stringify(data)}` }], structuredContent: { despesa: data } };
  },
});
