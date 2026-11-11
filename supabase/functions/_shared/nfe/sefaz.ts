// Cliente SOAP 1.2 dos web services NF-e 4.00 (MOC 7.0 – Visão Geral, item 4.2):
// TLS 1.2+ com autenticação mútua (certificado ICP-Brasil do contribuinte), Document/Literal,
// mensagem no elemento nfeDadosMsg, sem SOAP Header (eliminado na versão 4.00).
import type { CertificadoA1 } from "../nfse/certificado.ts";
import { RAIZES_ICP_BRASIL } from "../icp-brasil.ts";
import { type Ambiente, type Servico, urlServico, WSDL } from "./webservices.ts";

export function ambienteNfe(): Ambiente {
  return Deno.env.get("NFE_AMBIENTE") === "producao" ? "producao" : "homologacao";
}
export const tpAmbNfe = (): 1 | 2 => (ambienteNfe() === "producao" ? 1 : 2);

export interface RespostaSefaz {
  ok: boolean;
  httpStatus: number;
  /** Conteúdo de nfeResultMsg (ex.: <retEnviNFe>…</retEnviNFe>). */
  xml: string;
  /** Mensagem de falha SOAP/HTTP quando não há nfeResultMsg. */
  erro?: string;
}

export async function chamarSefaz(cert: CertificadoA1, uf: string, servico: Servico, mensagem: string): Promise<RespostaSefaz> {
  const url = urlServico(uf, ambienteNfe(), servico);
  const { ns, acao } = WSDL[servico];
  const envelope =
    `<?xml version="1.0" encoding="utf-8"?>` +
    `<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">` +
    `<soap12:Body><nfeDadosMsg xmlns="${ns}">${mensagem}</nfeDadosMsg></soap12:Body></soap12:Envelope>`;

  if (typeof Deno.createHttpClient !== "function") throw new Error("Ambiente sem suporte a certificado cliente (Deno.createHttpClient).");
  const client = Deno.createHttpClient({ cert: cert.cadeiaPem, key: cert.chavePem, caCerts: RAIZES_ICP_BRASIL });
  try {
    const res = await fetch(url, {
      method: "POST",
      client,
      headers: { "Content-Type": `application/soap+xml; charset=utf-8; action="${ns}/${acao}"` },
      body: envelope,
      signal: AbortSignal.timeout(60_000),
    } as RequestInit);
    const texto = await res.text();
    const corpo = texto.match(/<(?:\w+:)?nfeResultMsg[^>]*>([\s\S]*)<\/(?:\w+:)?nfeResultMsg>/)?.[1] ?? "";
    if (!corpo) {
      const falha = texto.match(/<(?:\w+:)?Text[^>]*>([^<]*)</)?.[1] || texto.replace(/<[^>]+>/g, " ").trim().slice(0, 300);
      return { ok: false, httpStatus: res.status, xml: "", erro: falha || `Resposta inválida da SEFAZ (HTTP ${res.status}).` };
    }
    return { ok: res.ok, httpStatus: res.status, xml: corpo.trim() };
  } finally {
    client.close();
  }
}

/** Conteúdo da primeira ocorrência de uma tag simples. */
export function tag(xml: string, nome: string): string | null {
  return xml.match(new RegExp(`<(?:\\w+:)?${nome}(?:\\s[^>]*)?>([^<]*)</(?:\\w+:)?${nome}>`))?.[1] ?? null;
}

/** Elemento completo (com filhos) da primeira ocorrência de uma tag. */
export function elemento(xml: string, nome: string): string | null {
  return xml.match(new RegExp(`<(?:\\w+:)?${nome}(?:\\s[^>]*)?>[\\s\\S]*?</(?:\\w+:)?${nome}>`))?.[0] ?? null;
}

/** Garante a declaração do namespace da NF-e no protNFe/retEvento extraído da resposta. */
export function comNamespaceNfe(xml: string): string {
  return /^<\w+[^>]*\sxmlns=/.test(xml) ? xml : xml.replace(/^<(\w+)/, '<$1 xmlns="http://www.portalfiscal.inf.br/nfe"');
}

/** Códigos de sucesso: 100 autorizada; 150 autorizada fora de prazo; 135/155 evento registrado; 107 serviço em operação. */
export const AUTORIZADA = ["100", "150"];
export const EVENTO_OK = ["135", "136", "155"];
/** Já existe NF-e com esta numeração (duplicidade) — 204 / 539. */
export const DUPLICIDADE = ["204", "539"];
