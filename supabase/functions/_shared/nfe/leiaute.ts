// Montagem da NF-e modelo 55, leiaute 4.00 (MOC 7.0 – Anexo I; schemas PL_010c), para emitente MEI.
//
// Regras específicas do MEI usadas aqui:
// - CRT = 4 ("Simples Nacional – Microempreendedor Individual – MEI");
// - ICMS pelo grupo ICMSSN102 (CSOSN 102 – tributada pelo Simples sem permissão de crédito), pois o
//   ICMS do MEI é recolhido no DAS; CSOSN 103/300/400 também usam este grupo;
// - PIS/COFINS: CST 99 com valores zerados (recolhidos no DAS);
// - grupo IBSCBS NÃO é informado pelo MEI (NT 2026.005, item 2.3).
import { el, limparTexto, soDigitos } from "../nfse/xml.ts";
import { CODIGO_UF } from "./webservices.ts";

export const NS_NFE = "http://www.portalfiscal.inf.br/nfe";
export const VERSAO_NFE = "4.00";
export const VERSAO_APLICATIVO = "AgilizaMEI-1.0";
/** Texto exigido pela SEFAZ no nome do destinatário em homologação (rejeição 598). */
export const NOME_HOMOLOGACAO = "NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL";

export interface Endereco {
  logradouro: string;
  numero: string;
  complemento?: string | null;
  bairro: string;
  codigoMunicipio: string; // IBGE 7 dígitos
  municipio: string;
  uf: string;
  cep: string;
  fone?: string | null;
}

export interface ItemNfe {
  codigo: string;
  descricao: string;
  ncm: string;
  cfop: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  gtin?: string | null;
  /** 102 (padrão), 103, 300 ou 400 — todos no grupo ICMSSN102. */
  csosn?: "102" | "103" | "300" | "400";
  origem?: number; // 0 = nacional
}

export interface DadosNfe {
  tpAmb: 1 | 2;
  serie: number;
  numero: number;
  dhEmi: string; // AAAA-MM-DDThh:mm:ss-03:00
  naturezaOperacao: string;
  emitente: { cnpj: string; razaoSocial: string; nomeFantasia?: string | null; ie: string; endereco: Endereco };
  destinatario: {
    documento: string; // CPF ou CNPJ
    nome: string;
    ie?: string | null;
    email?: string | null;
    endereco: Endereco;
  };
  itens: ItemNfe[];
  /** 1 = presencial, 2 = internet, 3 = telefone, 4 = entrega em domicílio, 9 = outros. */
  indPres: 1 | 2 | 3 | 4 | 9;
  /** tPag: 01 dinheiro, 03 crédito, 04 débito, 15 boleto, 17 PIX, 90 sem pagamento, 99 outros. */
  pagamento: { tPag: string; valor?: number };
  informacoesComplementares?: string | null;
  responsavelTecnico?: { cnpj: string; contato: string; email: string; fone: string } | null;
  /** Código numérico aleatório da chave (8 dígitos); gerado se ausente. */
  codigoNumerico?: string;
}

/** Dígito verificador da chave de acesso: módulo 11 com pesos 2 a 9 (MOC 7.0, 5.4). */
export function dvChave(chave43: string): string {
  let soma = 0, peso = 2;
  for (let i = chave43.length - 1; i >= 0; i--) {
    soma += Number(chave43[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return String(resto < 2 ? 0 : 11 - resto);
}

/** cUF(2) AAMM(4) CNPJ(14) mod(2) serie(3) nNF(9) tpEmis(1) cNF(8) cDV(1) = 44 dígitos. */
export function montarChave(p: { uf: string; dhEmi: string; cnpj: string; serie: number; numero: number; tpEmis?: number; cNF: string }) {
  const cUF = CODIGO_UF[p.uf];
  const aamm = p.dhEmi.slice(2, 4) + p.dhEmi.slice(5, 7);
  const base = cUF + aamm + soDigitos(p.cnpj).padStart(14, "0") + "55" + String(p.serie).padStart(3, "0") +
    String(p.numero).padStart(9, "0") + String(p.tpEmis ?? 1) + p.cNF;
  return base + dvChave(base);
}

/** cNF não pode ser igual ao nNF (rejeição) nem sequências triviais. */
export function gerarCodigoNumerico(numero: number): string {
  for (;;) {
    const c = String(crypto.getRandomValues(new Uint32Array(1))[0] % 100_000_000).padStart(8, "0");
    if (c !== String(numero).padStart(8, "0") && !/^(\d)\1{7}$/.test(c) && c !== "12345678") return c;
  }
}

const dec = (v: number, casas: number) => (Math.round(v * 10 ** casas) / 10 ** casas).toFixed(casas);
const valor = (v: number) => dec(v, 2);

function endereco(tag: "enderEmit" | "enderDest", e: Endereco) {
  const fone = soDigitos(e.fone);
  return el(tag, [
    el("xLgr", limparTexto(e.logradouro).slice(0, 60)),
    el("nro", limparTexto(e.numero || "S/N").slice(0, 60)),
    e.complemento ? el("xCpl", limparTexto(e.complemento).slice(0, 60)) : null,
    el("xBairro", limparTexto(e.bairro).slice(0, 60)),
    el("cMun", soDigitos(e.codigoMunicipio)),
    el("xMun", limparTexto(e.municipio).slice(0, 60)),
    el("UF", e.uf.toUpperCase()),
    el("CEP", soDigitos(e.cep).padStart(8, "0")),
    el("cPais", "1058"),
    el("xPais", "Brasil"),
    fone.length >= 6 && fone.length <= 14 ? el("fone", fone) : null,
  ]);
}

export function montarNfe(d: DadosNfe): { xml: string; chave: string; id: string; total: number } {
  const ufEmit = d.emitente.endereco.uf.toUpperCase();
  const ufDest = d.destinatario.endereco.uf.toUpperCase();
  const cNF = d.codigoNumerico ?? gerarCodigoNumerico(d.numero);
  const chave = montarChave({ uf: ufEmit, dhEmi: d.dhEmi, cnpj: d.emitente.cnpj, serie: d.serie, numero: d.numero, cNF });
  const id = "NFe" + chave;

  const docDest = soDigitos(d.destinatario.documento);
  const ieDest = soDigitos(d.destinatario.ie);
  // indIEDest: 1 = contribuinte com IE; 9 = não contribuinte (CPF ou sem IE).
  const indIEDest = docDest.length === 14 && ieDest ? 1 : 9;
  // Consumidor final quando não é contribuinte do ICMS.
  const indFinal = indIEDest === 9 ? 1 : 0;
  const idDest = ufEmit === ufDest ? 1 : 2;

  const itens = d.itens.map((it, i) => {
    const vProd = Math.round(it.quantidade * it.valorUnitario * 100) / 100;
    const gtin = soDigitos(it.gtin);
    const cEAN = [8, 12, 13, 14].includes(gtin.length) ? gtin : "SEM GTIN";
    const zeroTrib = (grupo: "PIS" | "COFINS") =>
      el(grupo, [el(`${grupo}Outr`, [
        el("CST", "99"), el("vBC", "0.00"), el(grupo === "PIS" ? "pPIS" : "pCOFINS", "0.0000"), el(grupo === "PIS" ? "vPIS" : "vCOFINS", "0.00"),
      ])]);
    return {
      vProd,
      xml: el("det", [
        el("prod", [
          el("cProd", limparTexto(it.codigo || String(i + 1)).slice(0, 60)),
          el("cEAN", cEAN),
          el("xProd", limparTexto(it.descricao).slice(0, 120)),
          el("NCM", soDigitos(it.ncm)),
          el("CFOP", soDigitos(it.cfop)),
          el("uCom", limparTexto(it.unidade || "UN").slice(0, 6)),
          el("qCom", dec(it.quantidade, 4)),
          el("vUnCom", dec(it.valorUnitario, 10)),
          el("vProd", valor(vProd)),
          el("cEANTrib", cEAN),
          el("uTrib", limparTexto(it.unidade || "UN").slice(0, 6)),
          el("qTrib", dec(it.quantidade, 4)),
          el("vUnTrib", dec(it.valorUnitario, 10)),
          el("indTot", 1),
        ]),
        el("imposto", [
          el("ICMS", [el("ICMSSN102", [el("orig", it.origem ?? 0), el("CSOSN", it.csosn ?? "102")])]),
          zeroTrib("PIS"),
          zeroTrib("COFINS"),
        ]),
      ], { nItem: String(i + 1) }),
    };
  });
  const total = Math.round(itens.reduce((s, x) => s + x.vProd, 0) * 100) / 100;

  const zero = (t: string) => el(t, "0.00");
  const rt = d.responsavelTecnico;
  const infCpl = limparTexto(
    [ "DOCUMENTO EMITIDO POR MEI OPTANTE PELO SIMPLES NACIONAL. NAO GERA DIREITO A CREDITO FISCAL DE ICMS E IPI.", d.informacoesComplementares || "" ]
      .filter(Boolean).join(" "),
  ).slice(0, 5000);

  const infNFe = el("infNFe", [
    el("ide", [
      el("cUF", CODIGO_UF[ufEmit]),
      el("cNF", cNF),
      el("natOp", limparTexto(d.naturezaOperacao).slice(0, 60)),
      el("mod", "55"),
      el("serie", d.serie),
      el("nNF", d.numero),
      el("dhEmi", d.dhEmi),
      el("tpNF", 1), // saída
      el("idDest", idDest),
      el("cMunFG", soDigitos(d.emitente.endereco.codigoMunicipio)),
      el("tpImp", 1), // DANFE retrato
      el("tpEmis", 1), // emissão normal
      el("cDV", chave.slice(-1)),
      el("tpAmb", d.tpAmb),
      el("finNFe", 1), // normal
      el("indFinal", indFinal),
      el("indPres", d.indPres),
      // Venda não presencial exige indicar se houve intermediador (0 = operação sem intermediador).
      d.indPres !== 1 ? el("indIntermed", 0) : null,
      el("procEmi", 0), // aplicativo do contribuinte
      el("verProc", VERSAO_APLICATIVO),
    ]),
    el("emit", [
      el("CNPJ", soDigitos(d.emitente.cnpj)),
      el("xNome", limparTexto(d.emitente.razaoSocial).slice(0, 60)),
      d.emitente.nomeFantasia ? el("xFant", limparTexto(d.emitente.nomeFantasia).slice(0, 60)) : null,
      endereco("enderEmit", d.emitente.endereco),
      el("IE", soDigitos(d.emitente.ie)),
      el("CRT", 4), // Simples Nacional – MEI
    ]),
    el("dest", [
      docDest.length === 14 ? el("CNPJ", docDest) : el("CPF", docDest),
      el("xNome", d.tpAmb === 2 ? NOME_HOMOLOGACAO : limparTexto(d.destinatario.nome).slice(0, 60)),
      endereco("enderDest", d.destinatario.endereco),
      el("indIEDest", indIEDest),
      indIEDest === 1 ? el("IE", ieDest) : null,
      d.destinatario.email ? el("email", limparTexto(d.destinatario.email).slice(0, 60)) : null,
    ]),
    ...itens.map((x) => x.xml),
    el("total", [el("ICMSTot", [
      zero("vBC"), zero("vICMS"), zero("vICMSDeson"), zero("vFCP"), zero("vBCST"), zero("vST"), zero("vFCPST"), zero("vFCPSTRet"),
      el("vProd", valor(total)), zero("vFrete"), zero("vSeg"), zero("vDesc"), zero("vII"), zero("vIPI"), zero("vIPIDevol"),
      zero("vPIS"), zero("vCOFINS"), zero("vOutro"), el("vNF", valor(total)),
    ])]),
    el("transp", [el("modFrete", 9)]), // sem frete
    el("pag", [el("detPag", [
      el("tPag", d.pagamento.tPag),
      el("vPag", d.pagamento.tPag === "90" ? "0.00" : valor(d.pagamento.valor ?? total)),
    ])]),
    el("infAdic", [el("infCpl", infCpl)]),
    rt ? el("infRespTec", [
      el("CNPJ", soDigitos(rt.cnpj)), el("xContato", limparTexto(rt.contato).slice(0, 60)),
      el("email", limparTexto(rt.email).slice(0, 60)), el("fone", soDigitos(rt.fone)),
    ]) : null,
  ], { Id: id, versao: VERSAO_NFE });

  return { xml: el("NFe", [infNFe], { xmlns: NS_NFE }), chave, id, total };
}

/** Lote de envio síncrono (indSinc = 1) com uma NF-e já assinada. */
export function montarLote(idLote: string, nfeAssinada: string): string {
  return `<enviNFe xmlns="${NS_NFE}" versao="${VERSAO_NFE}"><idLote>${idLote}</idLote><indSinc>1</indSinc>${nfeAssinada}</enviNFe>`;
}

export function montarConsultaSituacao(tpAmb: 1 | 2, chave: string): string {
  return el("consSitNFe", [el("tpAmb", tpAmb), el("xServ", "CONSULTAR"), el("chNFe", chave)], { xmlns: NS_NFE, versao: VERSAO_NFE });
}

export function montarConsultaStatus(tpAmb: 1 | 2, uf: string): string {
  return el("consStatServ", [el("tpAmb", tpAmb), el("cUF", CODIGO_UF[uf]), el("xServ", "STATUS")], { xmlns: NS_NFE, versao: VERSAO_NFE });
}

/** Evento 110111 – Cancelamento (leiaute do evento v1.00). Retorna o <evento> (a assinar) e o Id. */
export function montarEventoCancelamento(p: {
  tpAmb: 1 | 2; uf: string; cnpj: string; chave: string; protocolo: string; justificativa: string; dhEvento: string;
}): { xml: string; id: string } {
  const tp = "110111", seq = 1;
  const id = "ID" + tp + p.chave + String(seq).padStart(2, "0");
  const inf = el("infEvento", [
    el("cOrgao", CODIGO_UF[p.uf]),
    el("tpAmb", p.tpAmb),
    el("CNPJ", soDigitos(p.cnpj)),
    el("chNFe", p.chave),
    el("dhEvento", p.dhEvento),
    el("tpEvento", tp),
    el("nSeqEvento", seq),
    el("verEvento", "1.00"),
    el("detEvento", [
      el("descEvento", "Cancelamento"),
      el("nProt", p.protocolo),
      el("xJust", limparTexto(p.justificativa).slice(0, 255)),
    ], { versao: "1.00" }),
  ], { Id: id });
  return { id, xml: el("evento", [inf], { xmlns: NS_NFE, versao: "1.00" }) };
}

export function montarEnvioEvento(idLote: string, eventoAssinado: string): string {
  return `<envEvento xmlns="${NS_NFE}" versao="1.00"><idLote>${idLote}</idLote>${eventoAssinado}</envEvento>`;
}

/** NF-e + protocolo de autorização (arquivo que deve ser guardado e enviado ao destinatário). */
export function montarNfeProc(nfeAssinada: string, protNFe: string): string {
  return `<nfeProc xmlns="${NS_NFE}" versao="${VERSAO_NFE}">${nfeAssinada}${protNFe}</nfeProc>`;
}
