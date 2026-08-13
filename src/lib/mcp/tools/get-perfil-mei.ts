import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_perfil_mei",
  title: "Obter perfil do MEI",
  description: "Retorna os dados cadastrais do MEI do usuário autenticado (CNPJ, nome empresarial, atividade, contato).",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("profiles")
      .select("nome_completo, nome_empresarial, nome_fantasia, cnpj, cpf, email, telefone, atividade_principal, data_abertura")
      .eq("id", ctx.getUserId())
      .maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) return { content: [{ type: "text", text: "Perfil não encontrado." }] };
    return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { perfil: data } };
  },
});
