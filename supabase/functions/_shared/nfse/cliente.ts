// Cliente HTTP das APIs do Sistema Nacional NFS-e (Sefin Nacional e ADN).
// Todas as chamadas exigem TLS mútuo com o certificado ICP-Brasil do contribuinte.
import type { CertificadoA1 } from "./certificado.ts";
import { RAIZES_ICP_BRASIL } from "../icp-brasil.ts";

export type Ambiente = "producao" | "homologacao";

export function ambiente(): Ambiente {
  return Deno.env.get("NFSE_AMBIENTE") === "producao" ? "producao" : "homologacao";
}

/** tpAmb dos leiautes: 1 = Produção, 2 = Homologação (Produção Restrita). */
export const tpAmb = (): 1 | 2 => (ambiente() === "producao" ? 1 : 2);

const URLS: Record<Ambiente, { sefin: string; adn: string }> = {
  producao: { sefin: "https://sefin.nfse.gov.br/SefinNacional", adn: "https://adn.nfse.gov.br" },
  homologacao: { sefin: "https://sefin.producaorestrita.nfse.gov.br/SefinNacional", adn: "https://adn.producaorestrita.nfse.gov.br" },
};

const sefinUrl = () => Deno.env.get("NFSE_SEFIN_URL") || URLS[ambiente()].sefin;
const adnUrl = () => Deno.env.get("NFSE_ADN_URL") || URLS[ambiente()].adn;

// ---------- GZip + Base64 (formato dos campos *XmlGZipB64) ----------

function paraBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function transformar(dados: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([dados]).stream().pipeThrough(stream)).arrayBuffer());
}

export async function gzipBase64(xml: string): Promise<string> {
  return paraBase64(await transformar(new TextEncoder().encode(xml), new CompressionStream("gzip")));
}

export async function deGzipBase64(b64: string): Promise<string> {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(await transformar(bytes, new DecompressionStream("gzip")));
}

// ---------- Requisições com TLS mútuo ----------

export interface Resposta {
  ok: boolean;
  status: number;
  data: any;
  bytes?: Uint8Array;
  contentType?: string;
}

async function requisitar(cert: CertificadoA1, url: string, init: RequestInit & { binario?: boolean } = {}): Promise<Resposta> {
  if (typeof Deno.createHttpClient !== "function") {
    throw new Error("Este ambiente não suporta conexão com certificado cliente (Deno.createHttpClient).");
  }
  const client = Deno.createHttpClient({ cert: cert.cadeiaPem, key: cert.chavePem, caCerts: RAIZES_ICP_BRASIL });
  try {
    const res = await fetch(url, {
      ...init,
      client,
      headers: { Accept: init.binario ? "application/pdf" : "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers || {}) },
      signal: AbortSignal.timeout(60_000),
    } as RequestInit);
    const contentType = res.headers.get("content-type") || "";
    if (init.binario && res.ok) {
      return { ok: true, status: res.status, data: null, bytes: new Uint8Array(await res.arrayBuffer()), contentType };
    }
    const texto = await res.text();
    let data: any = null;
    try { data = texto ? JSON.parse(texto) : null; } catch { data = { raw: texto.slice(0, 2000) }; }
    return { ok: res.ok, status: res.status, data, contentType };
  } finally {
    client.close();
  }
}

/** Lê um campo da resposta sem depender de maiúsculas/minúsculas (ex.: chaveAcesso / ChaveAcesso). */
export function campo(obj: any, nome: string): any {
  if (!obj || typeof obj !== "object") return undefined;
  const k = Object.keys(obj).find((x) => x.toLowerCase() === nome.toLowerCase());
  return k ? obj[k] : undefined;
}

export interface ErroApi { codigo: string; descricao: string }

export function errosDaResposta(r: Resposta): ErroApi[] {
  const lista = campo(r.data, "erros") ?? campo(r.data, "erro");
  const arr = Array.isArray(lista) ? lista : lista ? [lista] : [];
  const erros = arr.map((e: any) => ({
    codigo: String(campo(e, "codigo") ?? ""),
    descricao: [campo(e, "descricao"), campo(e, "complemento")].filter(Boolean).join(" — ") || String(campo(e, "mensagem") ?? ""),
  }));
  if (!erros.length && !r.ok) {
    const msg = campo(r.data, "message") ?? campo(r.data, "title") ?? campo(r.data, "mensagem") ?? campo(r.data, "raw");
    erros.push({ codigo: String(r.status), descricao: msg ? String(msg) : `Falha na comunicação com o Portal Nacional (HTTP ${r.status}).` });
  }
  return erros;
}

export const textoErros = (e: ErroApi[]) => e.map((x) => (x.codigo ? `${x.codigo}: ${x.descricao}` : x.descricao)).join("; ");

// ---------- Endpoints (Manual dos Contribuintes – APIs do Emissor Público Nacional) ----------

/** POST /nfse — envia a DPS assinada e recebe a NFS-e gerada (síncrono). */
export async function enviarDps(cert: CertificadoA1, dpsAssinada: string) {
  return requisitar(cert, `${sefinUrl()}/nfse`, {
    method: "POST",
    body: JSON.stringify({ dpsXmlGZipB64: await gzipBase64(dpsAssinada) }),
  });
}

/** GET /nfse/{chaveAcesso} — consulta a NFS-e. */
export const consultarNfse = (cert: CertificadoA1, chave: string) => requisitar(cert, `${sefinUrl()}/nfse/${chave}`);

/** GET /dps/{id} — recupera a chave de acesso da NFS-e gerada a partir da DPS. */
export const consultarDps = (cert: CertificadoA1, idDps: string) => requisitar(cert, `${sefinUrl()}/dps/${idDps}`);

/** POST /nfse/{chaveAcesso}/eventos — registra um evento (ex.: cancelamento). */
export async function registrarEvento(cert: CertificadoA1, chave: string, pedidoAssinado: string) {
  return requisitar(cert, `${sefinUrl()}/nfse/${chave}/eventos`, {
    method: "POST",
    body: JSON.stringify({ pedidoRegistroEventoXmlGZipB64: await gzipBase64(pedidoAssinado) }),
  });
}

/** GET /nfse/{chaveAcesso}/eventos/{tipoEvento}/{numSeqEvento}. */
export const consultarEvento = (cert: CertificadoA1, chave: string, tipo: string, seq = 1) =>
  requisitar(cert, `${sefinUrl()}/nfse/${chave}/eventos/${tipo}/${seq}`);

/** GET /danfse/{chaveAcesso} no ADN — PDF do DANFSe. */
export const baixarDanfse = (cert: CertificadoA1, chave: string) =>
  requisitar(cert, `${adnUrl()}/danfse/${chave}`, { binario: true });
