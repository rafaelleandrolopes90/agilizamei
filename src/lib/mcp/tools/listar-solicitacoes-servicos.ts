import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "listar_solicitacoes_servicos",
  title: "Listar solicitações de serviços",
  description: "Lista as solicitações de serviços contratados pelo usuário e o status de cada uma. Não retorna credenciais.",
  inputSchema: {
    status: z.string().optional().describe("Filtrar por status, ex: pendente, em_execucao, concluido."),
    limite: z.number().int().min(1).max(100).optional().describe("Máximo de registros (padrão 20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limite }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("solicitacoes_servicos")
      .select("id, servico_id, servico_nome, status, valor, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(limite ?? 20);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { solicitacoes: data ?? [] } };
  },
});
