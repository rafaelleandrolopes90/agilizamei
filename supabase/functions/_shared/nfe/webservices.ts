// Web services NF-e 4.00 (modelo 55) de todos os autorizadores, conforme a tabela oficial
// publicada pela SEFAZ Virtual do RS: https://dfe-portal.svrs.rs.gov.br/Nfe/Servicos
// (mesma relação do Portal Nacional da NF-e). Atualize aqui se alguma SEFAZ mudar de endereço.

export type Ambiente = "producao" | "homologacao";
export type Servico = "autorizacao" | "retAutorizacao" | "consultaProtocolo" | "statusServico" | "recepcaoEvento" | "inutilizacao";
export type Autorizador = "AM" | "BA" | "GO" | "MG" | "MS" | "MT" | "PE" | "PR" | "RS" | "SP" | "SVAN" | "SVRS";

export const WEBSERVICES: Record<Autorizador, Record<Ambiente, Partial<Record<Servico, string>>>> = {
  AM: {
    producao: {
      inutilizacao: "https://nfe.sefaz.am.gov.br/services2/services/NfeInutilizacao4",
      consultaProtocolo: "https://nfe.sefaz.am.gov.br/services2/services/NfeConsulta4",
      statusServico: "https://nfe.sefaz.am.gov.br/services2/services/NfeStatusServico4",
      recepcaoEvento: "https://nfe.sefaz.am.gov.br/services2/services/RecepcaoEvento4",
      autorizacao: "https://nfe.sefaz.am.gov.br/services2/services/NfeAutorizacao4",
      retAutorizacao: "https://nfe.sefaz.am.gov.br/services2/services/NfeRetAutorizacao4",
    },
    homologacao: {
      inutilizacao: "https://homnfe.sefaz.am.gov.br/services2/services/NfeInutilizacao4",
      consultaProtocolo: "https://homnfe.sefaz.am.gov.br/services2/services/NfeConsulta4",
      statusServico: "https://homnfe.sefaz.am.gov.br/services2/services/NfeStatusServico4",
      recepcaoEvento: "https://homnfe.sefaz.am.gov.br/services2/services/RecepcaoEvento4",
      autorizacao: "https://homnfe.sefaz.am.gov.br/services2/services/NfeAutorizacao4",
      retAutorizacao: "https://homnfe.sefaz.am.gov.br/services2/services/NfeRetAutorizacao4",
    },
  },
  BA: {
    producao: {
      inutilizacao: "https://nfe.sefaz.ba.gov.br/webservices/NFeInutilizacao4/NFeInutilizacao4.asmx",
      consultaProtocolo: "https://nfe.sefaz.ba.gov.br/webservices/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx",
      statusServico: "https://nfe.sefaz.ba.gov.br/webservices/NFeStatusServico4/NFeStatusServico4.asmx",
      recepcaoEvento: "https://nfe.sefaz.ba.gov.br/webservices/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx",
      autorizacao: "https://nfe.sefaz.ba.gov.br/webservices/NFeAutorizacao4/NFeAutorizacao4.asmx",
      retAutorizacao: "https://nfe.sefaz.ba.gov.br/webservices/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx",
    },
    homologacao: {
      inutilizacao: "https://hnfe.sefaz.ba.gov.br/webservices/NFeInutilizacao4/NFeInutilizacao4.asmx",
      consultaProtocolo: "https://hnfe.sefaz.ba.gov.br/webservices/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx",
      statusServico: "https://hnfe.sefaz.ba.gov.br/webservices/NFeStatusServico4/NFeStatusServico4.asmx",
      recepcaoEvento: "https://hnfe.sefaz.ba.gov.br/webservices/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx",
      autorizacao: "https://hnfe.sefaz.ba.gov.br/webservices/NFeAutorizacao4/NFeAutorizacao4.asmx",
      retAutorizacao: "https://hnfe.sefaz.ba.gov.br/webservices/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx",
    },
  },
  GO: {
    producao: {
      inutilizacao: "https://nfe.sefaz.go.gov.br/nfe/services/NFeInutilizacao4",
      consultaProtocolo: "https://nfe.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4",
      statusServico: "https://nfe.sefaz.go.gov.br/nfe/services/NFeStatusServico4",
      recepcaoEvento: "https://nfe.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4",
      autorizacao: "https://nfe.sefaz.go.gov.br/nfe/services/NFeAutorizacao4",
      retAutorizacao: "https://nfe.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4",
    },
    homologacao: {
      inutilizacao: "https://homolog.sefaz.go.gov.br/nfe/services/NFeInutilizacao4",
      consultaProtocolo: "https://homolog.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4",
      statusServico: "https://homolog.sefaz.go.gov.br/nfe/services/NFeStatusServico4",
      recepcaoEvento: "https://homolog.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4",
      autorizacao: "https://homolog.sefaz.go.gov.br/nfe/services/NFeAutorizacao4",
      retAutorizacao: "https://homolog.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4",
    },
  },
  MG: {
    producao: {
      inutilizacao: "https://nfe.fazenda.mg.gov.br/nfe2/services/NFeInutilizacao4",
      consultaProtocolo: "https://nfe.fazenda.mg.gov.br/nfe2/services/NFeConsultaProtocolo4",
      statusServico: "https://nfe.fazenda.mg.gov.br/nfe2/services/NFeStatusServico4",
      recepcaoEvento: "https://nfe.fazenda.mg.gov.br/nfe2/services/NFeRecepcaoEvento4",
      autorizacao: "https://nfe.fazenda.mg.gov.br/nfe2/services/NFeAutorizacao4",
      retAutorizacao: "https://nfe.fazenda.mg.gov.br/nfe2/services/NFeRetAutorizacao4",
    },
    homologacao: {
      inutilizacao: "https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeInutilizacao4",
      consultaProtocolo: "https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeConsultaProtocolo4",
      statusServico: "https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeStatusServico4",
      recepcaoEvento: "https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeRecepcaoEvento4",
      autorizacao: "https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeAutorizacao4",
      retAutorizacao: "https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeRetAutorizacao4",
    },
  },
  MS: {
    producao: {
      inutilizacao: "https://nfe.sefaz.ms.gov.br/ws/NFeInutilizacao4",
      consultaProtocolo: "https://nfe.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4",
      statusServico: "https://nfe.sefaz.ms.gov.br/ws/NFeStatusServico4",
      recepcaoEvento: "https://nfe.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4",
      autorizacao: "https://nfe.sefaz.ms.gov.br/ws/NFeAutorizacao4",
      retAutorizacao: "https://nfe.sefaz.ms.gov.br/ws/NFeRetAutorizacao4",
    },
    homologacao: {
      inutilizacao: "https://hom.nfe.sefaz.ms.gov.br/ws/NFeInutilizacao4",
      consultaProtocolo: "https://hom.nfe.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4",
      statusServico: "https://hom.nfe.sefaz.ms.gov.br/ws/NFeStatusServico4",
      recepcaoEvento: "https://hom.nfe.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4",
      autorizacao: "https://hom.nfe.sefaz.ms.gov.br/ws/NFeAutorizacao4",
      retAutorizacao: "https://hom.nfe.sefaz.ms.gov.br/ws/NFeRetAutorizacao4",
    },
  },
  MT: {
    producao: {
      inutilizacao: "https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeInutilizacao4",
      consultaProtocolo: "https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeConsulta4",
      statusServico: "https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeStatusServico4",
      recepcaoEvento: "https://nfe.sefaz.mt.gov.br/nfews/v2/services/RecepcaoEvento4",
      autorizacao: "https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeAutorizacao4",
      retAutorizacao: "https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeRetAutorizacao4",
    },
    homologacao: {
      inutilizacao: "https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeInutilizacao4",
      consultaProtocolo: "https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeConsulta4",
      statusServico: "https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeStatusServico4",
      recepcaoEvento: "https://homologacao.sefaz.mt.gov.br/nfews/v2/services/RecepcaoEvento4",
      autorizacao: "https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeAutorizacao4",
      retAutorizacao: "https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeRetAutorizacao4",
    },
  },
  PE: {
    producao: {
      inutilizacao: "https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeInutilizacao4",
      consultaProtocolo: "https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeConsultaProtocolo4",
      statusServico: "https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeStatusServico4",
      recepcaoEvento: "https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeRecepcaoEvento4",
      autorizacao: "https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeAutorizacao4",
      retAutorizacao: "https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeRetAutorizacao4",
    },
    homologacao: {
      inutilizacao: "https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeInutilizacao4",
      consultaProtocolo: "https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeConsultaProtocolo4",
      statusServico: "https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeStatusServico4",
      recepcaoEvento: "https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeRecepcaoEvento4",
      autorizacao: "https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeAutorizacao4",
      retAutorizacao: "https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeRetAutorizacao4",
    },
  },
  PR: {
    producao: {
      inutilizacao: "https://nfe.sefa.pr.gov.br/nfe/NFeInutilizacao4",
      consultaProtocolo: "https://nfe.sefa.pr.gov.br/nfe/NFeConsultaProtocolo4",
      statusServico: "https://nfe.sefa.pr.gov.br/nfe/NFeStatusServico4",
      recepcaoEvento: "https://nfe.sefa.pr.gov.br/nfe/NFeRecepcaoEvento4",
      autorizacao: "https://nfe.sefa.pr.gov.br/nfe/NFeAutorizacao4",
      retAutorizacao: "https://nfe.sefa.pr.gov.br/nfe/NFeRetAutorizacao4",
    },
    homologacao: {
      inutilizacao: "https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeInutilizacao4",
      consultaProtocolo: "https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeConsultaProtocolo4",
      statusServico: "https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeStatusServico4",
      recepcaoEvento: "https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeRecepcaoEvento4",
      autorizacao: "https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeAutorizacao4",
      retAutorizacao: "https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeRetAutorizacao4",
    },
  },
  RS: {
    producao: {
      inutilizacao: "https://nfe.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx",
      consultaProtocolo: "https://nfe.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx",
      statusServico: "https://nfe.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx",
      recepcaoEvento: "https://nfe.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx",
      autorizacao: "https://nfe.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx",
      retAutorizacao: "https://nfe.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx",
    },
    homologacao: {
      inutilizacao: "https://nfe-homologacao.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx",
      consultaProtocolo: "https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx",
      statusServico: "https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx",
      recepcaoEvento: "https://nfe-homologacao.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx",
      autorizacao: "https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx",
      retAutorizacao: "https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx",
    },
  },
  SP: {
    producao: {
      inutilizacao: "https://nfe.fazenda.sp.gov.br/ws/nfeinutilizacao4.asmx",
      consultaProtocolo: "https://nfe.fazenda.sp.gov.br/ws/nfeconsultaprotocolo4.asmx",
      statusServico: "https://nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx",
      recepcaoEvento: "https://nfe.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx",
      autorizacao: "https://nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx",
      retAutorizacao: "https://nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx",
    },
    homologacao: {
      inutilizacao: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeinutilizacao4.asmx",
      consultaProtocolo: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeconsultaprotocolo4.asmx",
      statusServico: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx",
      recepcaoEvento: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx",
      autorizacao: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx",
      retAutorizacao: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx",
    },
  },
  SVAN: {
    producao: {
      inutilizacao: "https://www.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx",
      consultaProtocolo: "https://www.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx",
      statusServico: "https://www.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx",
      recepcaoEvento: "https://www.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx",
      autorizacao: "https://www.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx",
      retAutorizacao: "https://www.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx",
    },
    homologacao: {
      inutilizacao: "https://hom.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx",
      consultaProtocolo: "https://hom.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx",
      statusServico: "https://hom.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx",
      recepcaoEvento: "https://hom.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx",
      autorizacao: "https://hom.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx",
      retAutorizacao: "https://hom.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx",
    },
  },
  SVRS: {
    producao: {
      inutilizacao: "https://nfe.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx",
      consultaProtocolo: "https://nfe.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx",
      statusServico: "https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx",
      recepcaoEvento: "https://nfe.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx",
      autorizacao: "https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx",
      retAutorizacao: "https://nfe.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx",
    },
    homologacao: {
      inutilizacao: "https://nfe-homologacao.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx",
      consultaProtocolo: "https://nfe-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx",
      statusServico: "https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx",
      recepcaoEvento: "https://nfe-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx",
      autorizacao: "https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx",
      retAutorizacao: "https://nfe-homologacao.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx",
    },
  },
};

/** UF do emitente → autorizador. UFs sem SEFAZ própria usam a SEFAZ Virtual (SVRS ou SVAN). */
export const AUTORIZADOR_POR_UF: Record<string, Autorizador> = {
  AM: "AM", BA: "BA", GO: "GO", MG: "MG", MS: "MS", MT: "MT", PE: "PE", PR: "PR", RS: "RS", SP: "SP",
  MA: "SVAN",
  AC: "SVRS", AL: "SVRS", AP: "SVRS", CE: "SVRS", DF: "SVRS", ES: "SVRS", PA: "SVRS", PB: "SVRS", PI: "SVRS",
  RJ: "SVRS", RN: "SVRS", RO: "SVRS", RR: "SVRS", SC: "SVRS", SE: "SVRS", TO: "SVRS",
};

/** Código IBGE das UFs (cUF da chave de acesso). */
export const CODIGO_UF: Record<string, string> = {
  RO: "11", AC: "12", AM: "13", RR: "14", PA: "15", AP: "16", TO: "17", MA: "21", PI: "22", CE: "23", RN: "24",
  PB: "25", PE: "26", AL: "27", SE: "28", BA: "29", MG: "31", ES: "32", RJ: "33", SP: "35", PR: "41", SC: "42",
  RS: "43", MS: "50", MT: "51", GO: "52", DF: "53",
};

export function urlServico(uf: string, ambiente: Ambiente, servico: Servico): string {
  const aut = AUTORIZADOR_POR_UF[uf.toUpperCase()];
  if (!aut) throw new Error(`UF inválida para NF-e: ${uf}`);
  const url = WEBSERVICES[aut][ambiente][servico];
  if (!url) throw new Error(`O autorizador ${aut} não oferece o serviço ${servico} em ${ambiente}.`);
  return url;
}

/** Namespace WSDL e ação SOAP de cada serviço (Manual de Orientação do Contribuinte 7.0). */
export const WSDL: Record<Servico, { ns: string; acao: string }> = {
  autorizacao: { ns: "http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4", acao: "nfeAutorizacaoLote" },
  retAutorizacao: { ns: "http://www.portalfiscal.inf.br/nfe/wsdl/NFeRetAutorizacao4", acao: "nfeRetAutorizacaoLote" },
  consultaProtocolo: { ns: "http://www.portalfiscal.inf.br/nfe/wsdl/NFeConsultaProtocolo4", acao: "nfeConsultaNF" },
  statusServico: { ns: "http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4", acao: "nfeStatusServicoNF" },
  recepcaoEvento: { ns: "http://www.portalfiscal.inf.br/nfe/wsdl/NFeRecepcaoEvento4", acao: "nfeRecepcaoEvento" },
  inutilizacao: { ns: "http://www.portalfiscal.inf.br/nfe/wsdl/NFeInutilizacao4", acao: "nfeInutilizacaoNF" },
};
