// Dados legais do MEI HUB usados na Política de Privacidade e nos Termos de Uso.
//
// Fontes (texto oficial atualizado, Câmara dos Deputados – legin):
// - Lei 13.709/2018 (LGPD): arts. 6º, 7º, 8º, 9º, 15, 16, 18, 19, 33, 37, 41, 46 a 48;
// - Lei 8.078/1990 (CDC): arts. 20, 49 e 51;
// - Decreto 7.962/2013 (comércio eletrônico): art. 5º;
// - Resolução CD/ANPD nº 15/2024: comunicação de incidente em 3 dias úteis (conforme página da ANPD).

/** Ao mudar o conteúdo da Política ou dos Termos, troque a versão: todos verão o aviso e o novo aceite (LGPD art. 8º §6º). */
export const VERSAO_DOCUMENTOS = "2026-11-13";
export const DATA_VIGENCIA = "13/11/2026";

/** Prazo do direito de arrependimento (CDC art. 49). */
export const DIAS_ARREPENDIMENTO = 7;

/**
 * Controlador dos dados (LGPD art. 9º, III e IV) e encarregado (art. 41 §1º).
 * Dados informados pelo responsável pelo MEI HUB.
 */
export const CONTROLADOR = {
  razaoSocial: "Rafael Leandro Lopes",
  cnpj: "44.554.611/0001-57",
  endereco: "QS 104, Samambaia, Brasília – DF",
  emailContato: "rafaelleandrolopes90@gmail.com",
  encarregadoNome: "Rafael Leandro",
  encarregadoEmail: "rafaelleandrolopes90@gmail.com",
};

export const controladorPreenchido = () =>
  !!(CONTROLADOR.razaoSocial && CONTROLADOR.cnpj && CONTROLADOR.emailContato && (CONTROLADOR.encarregadoEmail || CONTROLADOR.emailContato));

/** Com quem os dados são compartilhados e para quê (LGPD art. 9º, V e art. 18, VII). */
export const COMPARTILHAMENTOS = [
  { quem: "Receita Federal / SERPRO (Integra Contador)", dados: "CNPJ do MEI", finalidade: "Gerar a guia DAS e consultar débitos em dívida ativa." },
  { quem: "Sistema Nacional NFS-e (Receita Federal)", dados: "Dados da nota de serviço, do MEI e do tomador; certificado digital do MEI", finalidade: "Emitir, consultar e cancelar NFS-e." },
  { quem: "SEFAZ do estado do MEI (ou SVRS/SVAN)", dados: "Dados da NF-e, do MEI e do destinatário; certificado digital do MEI", finalidade: "Autorizar, consultar e cancelar NF-e." },
  { quem: "BrasilAPI", dados: "Números de CNPJ", finalidade: "Consultar dados públicos do cartão CNPJ do MEI e de clientes." },
  { quem: "ViaCEP", dados: "CEP", finalidade: "Preencher endereços." },
  { quem: "Lovable e Supabase (infraestrutura)", dados: "Todos os dados guardados no aplicativo", finalidade: "Hospedagem do aplicativo, banco de dados, login e funções do servidor, como operadores." },
];

/** Tipos de requerimento do titular (LGPD art. 18). */
export const TIPOS_PEDIDO: Record<string, string> = {
  confirmacao_acesso: "Confirmação e acesso aos dados (art. 18, I e II)",
  correcao: "Correção de dados (art. 18, III)",
  anonimizacao_bloqueio_eliminacao: "Anonimização, bloqueio ou eliminação (art. 18, IV e VI)",
  portabilidade: "Portabilidade (art. 18, V)",
  compartilhamento: "Com quem meus dados foram compartilhados (art. 18, VII)",
  revogacao_consentimento: "Revogação de consentimento (art. 18, IX)",
  oposicao: "Oposição a tratamento (art. 18, § 2º)",
  outro: "Outro assunto sobre meus dados",
};

/** Mesmo cálculo da função assinatura-cancelar (o servidor confere de novo): fim do 7º dia, horário de Brasília. */
export function limiteArrependimento(contratadoEm: Date): Date {
  const brt = new Date(contratadoEm.getTime() - 3 * 3600_000);
  const fimDoDiaUtc = Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate() + DIAS_ARREPENDIMENTO, 23, 59, 59, 999);
  return new Date(fimDoDiaUtc + 3 * 3600_000);
}
