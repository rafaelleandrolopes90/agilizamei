// Montagem da DPS e do Pedido de Registro de Evento conforme os esquemas XSD
// v1.01 do Sistema Nacional NFS-e (nfse-esquemas_xsd-v1-01) e as regras do
// Anexo I (DPS/NFS-e) e Anexo II (eventos), específicas para prestador MEI.
import { decimal2, el, limparTexto, NS_NFSE, soDigitos } from "./xml.ts";

export const VERSAO_LEIAUTE = Deno.env.get("NFSE_VERSAO_LEIAUTE") || "1.01";
export const VERSAO_APLICATIVO = "AgilizaMEI-1.0";

export interface DadosDps {
  tpAmb: 1 | 2;
  dhEmi: string; // AAAA-MM-DDThh:mm:ss-03:00
  dCompet: string; // AAAA-MM-DD
  serie: string; // 1 a 5 dígitos (00001 a 49999 = aplicativo próprio)
  numero: number;
  codigoMunicipio: string; // IBGE 7 dígitos (cLocEmi e local da prestação)
  prestador: { cnpj: string; inscricaoMunicipal?: string | null };
  tomador?: { documento: string; nome: string; email?: string | null } | null;
  servico: { codigoTributacaoNacional: string; codigoTributacaoMunicipal?: string | null; descricao: string; codigoNbs?: string | null };
  valor: number;
}

/** "DPS" + cMun(7) + tipo inscrição(1: CPF, 2: CNPJ) + inscrição(14) + série(5) + número(15). */
export function idDps(codigoMunicipio: string, cnpjOuCpf: string, serie: string, numero: number): string {
  const doc = soDigitos(cnpjOuCpf);
  const tipo = doc.length === 14 ? "2" : "1";
  return "DPS" + codigoMunicipio + tipo + doc.padStart(14, "0") + serie.padStart(5, "0") + String(numero).padStart(15, "0");
}

export function montarDps(d: DadosDps): { xml: string; id: string } {
  const cnpj = soDigitos(d.prestador.cnpj);
  const serie = String(Number(d.serie)).padStart(5, "0");
  const id = idDps(d.codigoMunicipio, cnpj, serie, d.numero);

  let toma = "";
  if (d.tomador) {
    const doc = soDigitos(d.tomador.documento);
    const email = limparTexto(d.tomador.email || "");
    toma = el("toma", [
      doc.length === 14 ? el("CNPJ", doc) : el("CPF", doc),
      el("xNome", limparTexto(d.tomador.nome).slice(0, 150)),
      email ? el("email", email.slice(0, 80)) : null,
    ]);
  }

  const im = limparTexto(d.prestador.inscricaoMunicipal || "");
  const cTribMun = soDigitos(d.servico.codigoTributacaoMunicipal);
  const cNbs = soDigitos(d.servico.codigoNbs);

  const infDps = el("infDPS", [
    el("tpAmb", d.tpAmb),
    el("dhEmi", d.dhEmi),
    el("verAplic", VERSAO_APLICATIVO),
    el("serie", serie),
    el("nDPS", d.numero),
    el("dCompet", d.dCompet),
    el("tpEmit", 1), // 1 = Prestador
    el("cLocEmi", d.codigoMunicipio),
    // Quando o emitente é o próprio prestador, nome e endereço NÃO são informados (regra E0121).
    el("prest", [
      el("CNPJ", cnpj),
      im ? el("IM", im.slice(0, 15)) : null,
      el("regTrib", [
        el("opSimpNac", 2), // 2 = Optante - Microempreendedor Individual (MEI)
        el("regEspTrib", 0), // MEI: regime especial deve ser "Nenhum" (E0174)
      ]),
    ]),
    toma,
    el("serv", [
      el("locPrest", [el("cLocPrestacao", d.codigoMunicipio)]),
      el("cServ", [
        el("cTribNac", soDigitos(d.servico.codigoTributacaoNacional)),
        cTribMun.length === 3 ? el("cTribMun", cTribMun) : null,
        el("xDescServ", limparTexto(d.servico.descricao, true).slice(0, 1000)),
        cNbs.length === 9 ? el("cNBS", cNbs) : null,
      ]),
    ]),
    el("valores", [
      el("vServPrest", [el("vServ", decimal2(d.valor))]),
      el("trib", [
        // MEI: operação tributável, sem retenção (E0583) e sem alíquota (E0600).
        el("tribMun", [el("tribISSQN", 1), el("tpRetISSQN", 1)]),
        // MEI: usa indTotTrib = 0 (pTotTribSN não pode ser informado — E0710).
        el("totTrib", [el("indTotTrib", 0)]),
      ]),
    ]),
  ], { Id: id });

  return { id, xml: el("DPS", [infDps], { xmlns: NS_NFSE, versao: VERSAO_LEIAUTE }) };
}

export const MOTIVOS_CANCELAMENTO = { 1: "Erro na Emissão", 2: "Serviço não Prestado", 9: "Outros" } as const;

/** Pedido de Registro de Evento 101101 — Cancelamento de NFS-e. */
export function montarPedidoCancelamento(p: {
  tpAmb: 1 | 2;
  dhEvento: string;
  cnpjAutor: string;
  chaveAcesso: string;
  codigoMotivo: 1 | 2 | 9;
  motivo: string;
}): { xml: string; id: string } {
  const tipoEvento = "101101";
  const id = "PRE" + p.chaveAcesso + tipoEvento;
  const inf = el("infPedReg", [
    el("tpAmb", p.tpAmb),
    el("verAplic", VERSAO_APLICATIVO),
    el("dhEvento", p.dhEvento),
    el("CNPJAutor", soDigitos(p.cnpjAutor)),
    el("chNFSe", p.chaveAcesso),
    el("e" + tipoEvento, [
      el("xDesc", "Cancelamento de NFS-e"),
      el("cMotivo", p.codigoMotivo),
      el("xMotivo", limparTexto(p.motivo).slice(0, 255)),
    ]),
  ], { Id: id });
  return { id, xml: el("pedRegEvento", [inf], { xmlns: NS_NFSE, versao: VERSAO_LEIAUTE }) };
}
