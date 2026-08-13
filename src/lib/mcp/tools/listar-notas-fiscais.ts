import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "listar_notas_fiscais",
  title: "Listar notas fiscais",
  description: "Lista as notas fiscais emitidas pelo MEI autenticado, com filtro opcional por período e tipo.",
  inputSchema: {
    data_inicio: z.string().optional().describe("Data inicial de emissão (YYYY-MM-DD)."),
    data_fim: z.string().optional().describe("Data final de emissão (YYYY-MM-DD)."),
    tipo_nf: z.string().optional().describe("Tipo da nota: NFS-e, NF-e ou NFC-e."),
    limite: z.number().int().min(1).max(200).optional().describe("Máximo de registros (padrão 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ data_inicio, data_fim, tipo_nf, limite }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("notas_fiscais")
      .select("id, numero_nf, tipo_nf, data_emissao, tomador, cnpj_cpf_tomador, descricao_servico, valor, status")
      .order("data_emissao", { ascending: false })
      .limit(limite ?? 50);
    if (data_inicio) query = query.gte("data_emissao", data_inicio);
    if (data_fim) query = query.lte("data_emissao", data_fim);
    if (tipo_nf) query = query.eq("tipo_nf", tipo_nf);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { notas_fiscais: data ?? [] } };
  },
});
