import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getPerfilMei from "./tools/get-perfil-mei";
import listarReceitas from "./tools/listar-receitas";
import registrarReceita from "./tools/registrar-receita";
import listarDespesas from "./tools/listar-despesas";
import registrarDespesa from "./tools/registrar-despesa";
import resumoFinanceiro from "./tools/resumo-financeiro";
import listarClientes from "./tools/listar-clientes";
import listarNotasFiscais from "./tools/listar-notas-fiscais";
import listarGuiasDas from "./tools/listar-guias-das";
import listarSolicitacoes from "./tools/listar-solicitacoes-servicos";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "mei-completo",
  title: "MEI Completo",
  version: "0.1.0",
  instructions:
    "Ferramentas do TOTAL MEI (gestão de Microempreendedor Individual no Brasil). Permitem consultar o perfil do MEI, receitas, despesas, clientes, notas fiscais, guias DAS e solicitações de serviços, além de registrar novas receitas e despesas. Todos os dados são do usuário autenticado. Limite anual de faturamento do MEI: R$ 81.000,00.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    getPerfilMei,
    resumoFinanceiro,
    listarReceitas,
    registrarReceita,
    listarDespesas,
    registrarDespesa,
    listarClientes,
    listarNotasFiscais,
    listarGuiasDas,
    listarSolicitacoes,
  ],
});
