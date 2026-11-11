// DANFE (Documento Auxiliar da NF-e) em PDF, gerado a partir do XML autorizado (nfeProc),
// seguindo o leiaute retrato do MOC 7.0 – Anexo II (blocos obrigatórios e código de barras
// CODE-128C da chave de acesso).
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Tabela CODE-128 (larguras barra/espaço) para os valores 0–106.
const C128 = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 " +
  "123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 " +
  "232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 " +
  "313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 " +
  "111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 " +
  "114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112"
).split(" ");

/** Larguras (em módulos) das barras e espaços do CODE-128 subconjunto C para uma string numérica par. */
export function code128C(digitos: string): number[] {
  if (!/^\d+$/.test(digitos) || digitos.length % 2) throw new Error("CODE-128C exige quantidade par de dígitos");
  const valores = [105];
  for (let i = 0; i < digitos.length; i += 2) valores.push(Number(digitos.slice(i, i + 2)));
  const check = valores.reduce((s, v, i) => s + v * (i === 0 ? 1 : i), 0) % 103;
  return [...valores, check, 106].flatMap((v) => C128[v].split("").map(Number));
}

function desenharCodigoBarras(doc: jsPDF, digitos: string, x: number, y: number, largura: number, altura: number) {
  const larguras = code128C(digitos);
  const modulo = largura / larguras.reduce((s, w) => s + w, 0);
  let cx = x;
  larguras.forEach((w, i) => {
    if (i % 2 === 0) doc.rect(cx, y, w * modulo, altura, "F");
    cx += w * modulo;
  });
}

// ---------- leitura do XML ----------
const NS = "http://www.portalfiscal.inf.br/nfe";
const tx = (el: Element | null | undefined, nome: string) => el?.getElementsByTagNameNS(NS, nome)[0]?.textContent ?? "";
const filho = (el: Element | null | undefined, nome: string) => el?.getElementsByTagNameNS(NS, nome)[0] ?? null;
const moeda = (v: string | number) => Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qtd = (v: string) => Number(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 4 });
const dataBR = (iso: string) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");
const horaBR = (iso: string) => (iso ? new Date(iso).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");
const docFmt = (d: string) => d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
const cepFmt = (c: string) => c.replace(/^(\d{5})(\d{3})$/, "$1-$2");
export const formatarChave = (c: string) => c.replace(/(\d{4})(?=\d)/g, "$1 ");

/** Gera o DANFE. `cancelada` acrescenta a tarja de NF-e cancelada. */
export function gerarDanfe(xml: string, opcoes: { cancelada?: boolean } = {}): jsPDF {
  const xmlDoc = new DOMParser().parseFromString(xml, "application/xml");
  const inf = filho(xmlDoc.documentElement, "infNFe");
  if (!inf) throw new Error("XML da NF-e inválido.");
  const ide = filho(inf, "ide"), emit = filho(inf, "emit"), dest = filho(inf, "dest");
  const ee = filho(emit, "enderEmit"), ed = filho(dest, "enderDest");
  const tot = filho(inf, "ICMSTot"), prot = filho(xmlDoc.documentElement, "infProt");
  const chave = (inf.getAttribute("Id") || "").replace(/^NFe/, "");
  const homologacao = tx(ide, "tpAmb") === "2";

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const M = 6, W = 210 - 2 * M;
  // Tarjas desenhadas primeiro, em cor clara, para ficarem atrás dos dados.
  const tarja = (t: string, cor: [number, number, number], yT: number) => {
    doc.setTextColor(...cor); doc.setFont("helvetica", "bold"); doc.setFontSize(46);
    doc.text(t, 105, yT, { align: "center", angle: 30 }); doc.setTextColor(0);
  };
  if (homologacao) tarja("SEM VALOR FISCAL", [232, 232, 232], 200);
  if (opcoes.cancelada) tarja("NF-e CANCELADA", [252, 205, 205], 150);
  doc.setLineWidth(0.2);
  const caixa = (x: number, y: number, w: number, h: number, rotulo: string, valor: string, tam = 8, alinhar: "left" | "right" | "center" = "left") => {
    doc.rect(x, y, w, h);
    doc.setFont("helvetica", "normal"); doc.setFontSize(5.5); doc.text(rotulo.toUpperCase(), x + 1, y + 2.3);
    doc.setFontSize(tam); doc.setFont("helvetica", "bold");
    const tx0 = alinhar === "right" ? x + w - 1 : alinhar === "center" ? x + w / 2 : x + 1;
    doc.text(doc.splitTextToSize(valor || "", w - 2)[0] ?? "", tx0, y + h - 1.5, { align: alinhar });
  };
  const titulo = (y: number, t: string) => { doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.text(t, M, y); };

  // Canhoto
  let y = M;
  doc.rect(M, y, W - 40, 9); doc.rect(M + W - 40, y, 40, 18); doc.rect(M, y + 9, 40, 9); doc.rect(M + 40, y + 9, W - 80, 9);
  doc.setFont("helvetica", "normal"); doc.setFontSize(6);
  doc.text(doc.splitTextToSize(`RECEBEMOS DE ${tx(emit, "xNome")} OS PRODUTOS CONSTANTES DA NOTA FISCAL INDICADA AO LADO. EMISSÃO: ${dataBR(tx(ide, "dhEmi"))} VALOR TOTAL: R$ ${moeda(tx(tot, "vNF"))} DESTINATÁRIO: ${tx(dest, "xNome")}`, W - 42), M + 1, y + 3);
  doc.setFontSize(5.5); doc.text("DATA DE RECEBIMENTO", M + 1, y + 11.3); doc.text("IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR", M + 41, y + 11.3);
  doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("NF-e", M + W - 20, y + 6, { align: "center" });
  doc.setFontSize(8); doc.text(`Nº ${tx(ide, "nNF").padStart(9, "0").replace(/(\d{3})(?=\d)/g, "$1.")}`, M + W - 20, y + 11, { align: "center" });
  doc.text(`SÉRIE ${tx(ide, "serie").padStart(3, "0")}`, M + W - 20, y + 15, { align: "center" });
  doc.setLineDashPattern([1, 1], 0); doc.line(M, y + 20, M + W, y + 20); doc.setLineDashPattern([], 0);

  // Cabeçalho: emitente | DANFE | código de barras
  y += 22;
  const hCab = 32;
  doc.rect(M, y, 80, hCab); doc.rect(M + 80, y, 34, hCab); doc.rect(M + 114, y, W - 114, hCab);
  doc.setFont("helvetica", "bold"); doc.setFontSize(9);
  doc.text(doc.splitTextToSize(tx(emit, "xNome"), 76), M + 40, y + 6, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(7);
  doc.text(doc.splitTextToSize(`${tx(ee, "xLgr")}, ${tx(ee, "nro")} ${tx(ee, "xCpl")}\n${tx(ee, "xBairro")} - ${cepFmt(tx(ee, "CEP"))}\n${tx(ee, "xMun")} - ${tx(ee, "UF")}${tx(ee, "fone") ? `  Fone: ${tx(ee, "fone")}` : ""}`, 76), M + 40, y + 15, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text("DANFE", M + 97, y + 6, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(6);
  doc.text(["Documento Auxiliar da", "Nota Fiscal Eletrônica"], M + 97, y + 9.5, { align: "center" });
  doc.setFontSize(7); doc.text(["0 - ENTRADA", "1 - SAÍDA"], M + 83, y + 17);
  doc.rect(M + 104, y + 14.5, 6, 5); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text(tx(ide, "tpNF"), M + 107, y + 18.4, { align: "center" });
  doc.setFontSize(8); doc.text(`Nº ${tx(ide, "nNF").padStart(9, "0").replace(/(\d{3})(?=\d)/g, "$1.")}`, M + 97, y + 24, { align: "center" });
  doc.text(`SÉRIE ${tx(ide, "serie").padStart(3, "0")}   FOLHA 1/1`, M + 97, y + 28, { align: "center" });
  desenharCodigoBarras(doc, chave, M + 117, y + 2, W - 120, 11);
  doc.setFont("helvetica", "normal"); doc.setFontSize(5.5); doc.text("CHAVE DE ACESSO", M + 116, y + 16);
  doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.text(formatarChave(chave), M + 114 + (W - 114) / 2, y + 19.5, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(6.5);
  doc.text(doc.splitTextToSize("Consulta de autenticidade no portal nacional da NF-e www.nfe.fazenda.gov.br/portal ou no site da Sefaz Autorizadora", W - 118), M + 114 + (W - 114) / 2, y + 24, { align: "center" });

  y += hCab;
  caixa(M, y, 114, 8, "Natureza da operação", tx(ide, "natOp"));
  caixa(M + 114, y, W - 114, 8, "Protocolo de autorização de uso", prot ? `${tx(prot, "nProt")} - ${dataBR(tx(prot, "dhRecbto"))} ${horaBR(tx(prot, "dhRecbto"))}` : "NÃO AUTORIZADA");
  y += 8;
  caixa(M, y, 66, 8, "Inscrição estadual", tx(emit, "IE"));
  caixa(M + 66, y, 66, 8, "Inscrição estadual do subst. trib.", "");
  caixa(M + 132, y, W - 132, 8, "CNPJ", docFmt(tx(emit, "CNPJ")));

  // Destinatário
  y += 11; titulo(y, "DESTINATÁRIO / REMETENTE"); y += 1;
  caixa(M, y, 120, 8, "Nome / Razão social", tx(dest, "xNome"));
  caixa(M + 120, y, 45, 8, "CNPJ / CPF", docFmt(tx(dest, "CNPJ") || tx(dest, "CPF")));
  caixa(M + 165, y, W - 165, 8, "Data da emissão", dataBR(tx(ide, "dhEmi")));
  y += 8;
  caixa(M, y, 95, 8, "Endereço", `${tx(ed, "xLgr")}, ${tx(ed, "nro")} ${tx(ed, "xCpl")}`);
  caixa(M + 95, y, 45, 8, "Bairro / Distrito", tx(ed, "xBairro"));
  caixa(M + 140, y, 25, 8, "CEP", cepFmt(tx(ed, "CEP")));
  caixa(M + 165, y, W - 165, 8, "Data da saída/entrada", "");
  y += 8;
  caixa(M, y, 80, 8, "Município", tx(ed, "xMun"));
  caixa(M + 80, y, 30, 8, "Fone / Fax", tx(ed, "fone"));
  caixa(M + 110, y, 12, 8, "UF", tx(ed, "UF"));
  caixa(M + 122, y, 43, 8, "Inscrição estadual", tx(dest, "IE"));
  caixa(M + 165, y, W - 165, 8, "Hora da saída/entrada", "");

  // Cálculo do imposto
  y += 11; titulo(y, "CÁLCULO DO IMPOSTO"); y += 1;
  const w7 = W / 7;
  [["Base de cálc. do ICMS", "vBC"], ["Valor do ICMS", "vICMS"], ["Base cálc. ICMS S.T.", "vBCST"], ["Valor do ICMS subst.", "vST"], ["V. imp. importação", "vII"], ["Valor do PIS", "vPIS"], ["V. total produtos", "vProd"]]
    .forEach(([r, t], i) => caixa(M + i * w7, y, w7, 8, r, moeda(tx(tot, t)), 8, "right"));
  y += 8;
  [["Valor do frete", "vFrete"], ["Valor do seguro", "vSeg"], ["Desconto", "vDesc"], ["Outras despesas", "vOutro"], ["Valor total IPI", "vIPI"], ["Valor da COFINS", "vCOFINS"], ["V. total da nota", "vNF"]]
    .forEach(([r, t], i) => caixa(M + i * w7, y, w7, 8, r, moeda(tx(tot, t)), 8, "right"));

  // Transportador
  y += 11; titulo(y, "TRANSPORTADOR / VOLUMES TRANSPORTADOS"); y += 1;
  const fretes: Record<string, string> = { "0": "0-Por conta do Remetente", "1": "1-Por conta do Destinatário", "2": "2-Por conta de Terceiros", "9": "9-Sem Ocorrência de Transporte" };
  caixa(M, y, 90, 8, "Razão social", ""); caixa(M + 90, y, 50, 8, "Frete", fretes[tx(filho(inf, "transp"), "modFrete")] || "");
  caixa(M + 140, y, W - 140, 8, "CNPJ / CPF", "");

  // Produtos
  y += 11; titulo(y, "DADOS DOS PRODUTOS / SERVIÇOS");
  const dets = Array.from(inf.getElementsByTagNameNS(NS, "det"));
  autoTable(doc, {
    startY: y + 1.5, margin: { left: M, right: M }, theme: "grid",
    styles: { fontSize: 6.5, cellPadding: 0.8, lineColor: 0, lineWidth: 0.1, textColor: 0 },
    headStyles: { fillColor: [255, 255, 255], textColor: 0, fontStyle: "bold", fontSize: 5.5 },
    head: [["CÓDIGO", "DESCRIÇÃO DO PRODUTO / SERVIÇO", "NCM/SH", "CSOSN", "CFOP", "UN", "QUANT.", "V. UNITÁRIO", "V. TOTAL", "BC ICMS", "V. ICMS", "V. IPI", "ALÍQ. ICMS", "ALÍQ. IPI"]],
    body: dets.map((d) => {
      const pr = filho(d, "prod"), ic = filho(d, "ICMS")?.firstElementChild;
      return [tx(pr, "cProd"), tx(pr, "xProd"), tx(pr, "NCM"), `${tx(ic, "orig")}${tx(ic, "CSOSN")}`, tx(pr, "CFOP"), tx(pr, "uCom"),
        qtd(tx(pr, "qCom")), moeda(tx(pr, "vUnCom")), moeda(tx(pr, "vProd")), "0,00", "0,00", "0,00", "0,00", "0,00"];
    }),
    columnStyles: { 1: { cellWidth: 52 }, 6: { halign: "right" }, 7: { halign: "right" }, 8: { halign: "right" } },
  });

  // Dados adicionais
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = Math.max((doc as any).lastAutoTable.finalY + 3, 230);
  titulo(y, "DADOS ADICIONAIS"); y += 1;
  doc.rect(M, y, W * 0.65, 290 - M - y); doc.rect(M + W * 0.65, y, W * 0.35, 290 - M - y);
  doc.setFont("helvetica", "normal"); doc.setFontSize(5.5); doc.text("INFORMAÇÕES COMPLEMENTARES", M + 1, y + 2.3); doc.text("RESERVADO AO FISCO", M + W * 0.65 + 1, y + 2.3);
  doc.setFontSize(7); doc.text(doc.splitTextToSize(tx(filho(inf, "infAdic"), "infCpl"), W * 0.65 - 2), M + 1, y + 6);

  return doc;
}
