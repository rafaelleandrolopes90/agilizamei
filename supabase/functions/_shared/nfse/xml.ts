// Geração de XML já em forma canônica (C14N 1.0), sem espaços entre tags.
// Gerar o XML dessa forma permite calcular o digest da assinatura sem um
// canonicalizador genérico: o texto produzido aqui é exatamente o que é assinado.

export const NS_NFSE = "http://www.sped.fazenda.gov.br/nfse";
export const NS_DSIG = "http://www.w3.org/2000/09/xmldsig#";

const escTexto = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r/g, "&#xD;");
const escAttr = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")
    .replace(/\t/g, "&#x9;").replace(/\n/g, "&#xA;").replace(/\r/g, "&#xD;");

type Filho = string | null | undefined | false;

/**
 * Cria um elemento. `conteudo`:
 * - string/number → texto (escapado);
 * - array → elementos filhos já serializados (vazios são ignorados);
 * - null/undefined → o elemento é omitido (retorna "").
 * Um grupo (array) sem nenhum filho também é omitido.
 * Atributos são ordenados como exige a C14N; `xmlns` vem sempre primeiro.
 */
export function el(
  tag: string,
  conteudo: string | number | Filho[] | null | undefined,
  attrs: Record<string, string | undefined> = {},
): string {
  if (conteudo === null || conteudo === undefined) return "";
  let corpo: string;
  if (Array.isArray(conteudo)) {
    corpo = conteudo.filter(Boolean).join("");
    if (!corpo) return "";
  } else {
    corpo = escTexto(String(conteudo));
  }
  const { xmlns, ...resto } = attrs;
  let a = xmlns ? ` xmlns="${escAttr(xmlns)}"` : "";
  for (const k of Object.keys(resto).sort()) {
    const v = resto[k];
    if (v !== undefined) a += ` ${k}="${escAttr(v)}"`;
  }
  return `<${tag}${a}>${corpo}</${tag}>`;
}

/** Insere `xmlns="..."` na tag de abertura (C14N herda o namespace do elemento pai). */
export function comNamespace(xmlElemento: string, ns: string): string {
  return xmlElemento.replace(/^<([A-Za-z0-9_]+)/, `<$1 xmlns="${ns}"`);
}

/**
 * Os leiautes aceitam apenas caracteres de U+0021 a U+00FF (Latin-1), sem espaços nas pontas.
 * Converte aspas/travessões "inteligentes" e remove o resto.
 */
export function limparTexto(s: string, permitirQuebraDeLinha = false): string {
  let t = String(s ?? "").normalize("NFC")
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/…/g, "...")
    .replace(/[\u00A0\u2000-\u200B\u202F]/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ");
  t = permitirQuebraDeLinha ? t.replace(/[^\n\x20-\x7E\xA1-\xFF]/g, "") : t.replace(/\n+/g, " ").replace(/[^\x20-\x7E\xA1-\xFF]/g, "");
  return t.replace(/[ ]+\n/g, "\n").trim();
}

export const soDigitos = (s: unknown) => String(s ?? "").replace(/\D/g, "");

/** Valor monetário no formato dos leiautes: "0", "0.50", "150.00". */
export function decimal2(v: number): string {
  const s = (Math.round(v * 100) / 100).toFixed(2);
  return s === "0.00" ? "0" : s;
}

/** Data/hora no fuso de Brasília (-03:00) no formato AAAA-MM-DDThh:mm:ss-03:00. */
export function dataHoraBrasilia(d = new Date()): string {
  const local = new Date(d.getTime() - 3 * 3600_000);
  return local.toISOString().slice(0, 19) + "-03:00";
}

export const dataBrasilia = (d = new Date()) => dataHoraBrasilia(d).slice(0, 10);

/** Primeiro conteúdo de uma tag em um XML (sem prefixo de namespace). */
export function lerTag(xml: string, tag: string): string | null {
  const m = xml.match(new RegExp(`<(?:\\w+:)?${tag}(?:\\s[^>]*)?>([^<]*)</(?:\\w+:)?${tag}>`));
  return m ? m[1] : null;
}
