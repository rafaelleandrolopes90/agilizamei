import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "listar_guias_das",
  title: "Listar guias DAS",
  description: "Lista as guias DAS do MEI autenticado (competência, vencimento, valor e status de pagamento).",
  inputSchema: {
    status: z.string().optional().describe("Filtrar por status, ex: Pendente ou Pago."),
    limite: z.number().int().min(1).max(200).optional().describe("Máximo de registros (padrão 24)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limite }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("guias_das")
      .select("id, competencia, data_vencimento, data_pagamento, valor, status")
      .order("data_vencimento", { ascending: false })
      .limit(limite ?? 24);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { guias_das: data ?? [] } };
  },
});
