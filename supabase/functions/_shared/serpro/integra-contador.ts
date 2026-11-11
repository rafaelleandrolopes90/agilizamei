// Cliente da API Integra Contador (SERPRO / Receita Federal).
// Documentação: https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/
//
// Autenticação (Guia rápido): POST /authenticate com Basic base64(consumerKey:consumerSecret),
// header Role-Type: TERCEIROS e TLS mútuo com o e-CNPJ do CONTRATANTE (a empresa dona do app).
// Retorna access_token (Bearer) e jwt_token, usados em todas as chamadas.
//
// Os serviços do PGMEI não exigem procuração eletrônica ("Serviços x Procuração": n/a), então o
// contratante pode ser o autor do pedido e o MEI é apenas o "contribuinte".
//
// Sem as credenciais SERPRO configuradas, usa o ambiente de DEMONSTRAÇÃO oficial (dados simulados).
import { lerPfx, type CertificadoA1 } from "../nfse/certificado.ts";

const AUTH_URL = "https://autenticacao.sapi.serpro.gov.br/authenticate";
const PROD_URL = "https://gateway.apiserpro.serpro.gov.br/integra-contador/v1";
// Ambiente de demonstração documentado em "Como usar a demonstração da API" / "Cenários PGMEI".
const TRIAL_URL = "https://gateway.apiserpro.serpro.gov.br/integra-contador-trial/v1";
const TRIAL_TOKEN = "06aef429-a981-3ec5-a1f8-71d38d86481e";
export const TRIAL_CNPJ = "00000000000100";

export type Metodo = "Emitir" | "Consultar" | "Declarar" | "Apoiar" | "Monitorar";

export const modoDemonstracao = () => !Deno.env.get("SERPRO_CONSUMER_KEY");

export interface RespostaIntegra<T = unknown> {
  ok: boolean;
  httpStatus: number;
  dados: T | null;
  mensagens: { codigo: string; texto: string }[];
}

// ---------- Autenticação (contratante) ----------

let certContratante: CertificadoA1 | null = null;
let token: { access: string; jwt: string; expira: number } | null = null;

function contratante(): { cert: CertificadoA1; cnpj: string } {
  if (!certContratante) {
    const pfx = Deno.env.get("SERPRO_CERT_PFX_BASE64");
    const senha = Deno.env.get("SERPRO_CERT_SENHA") ?? "";
    if (!pfx) throw new Error("Configuração pendente: defina SERPRO_CERT_PFX_BASE64 e SERPRO_CERT_SENHA (e-CNPJ do contratante).");
    certContratante = lerPfx(pfx, senha);
  }
  const cnpj = (Deno.env.get("SERPRO_CONTRATANTE_CNPJ") || certContratante.cnpj || "").replace(/\D/g, "");
  if (cnpj.length !== 14) throw new Error("Configuração pendente: defina SERPRO_CONTRATANTE_CNPJ.");
  return { cert: certContratante, cnpj };
}

async function autenticar(forcar = false): Promise<{ access: string; jwt: string }> {
  if (!forcar && token && token.expira > Date.now()) return token;
  const key = Deno.env.get("SERPRO_CONSUMER_KEY")!;
  const secret = Deno.env.get("SERPRO_CONSUMER_SECRET");
  if (!secret) throw new Error("Configuração pendente: defina SERPRO_CONSUMER_SECRET.");
  const { cert } = contratante();
  const client = Deno.createHttpClient({ cert: cert.cadeiaPem, key: cert.chavePem });
  try {
    const res = await fetch(AUTH_URL, {
      method: "POST",
      client,
      headers: {
        Authorization: `Basic ${btoa(`${key}:${secret}`)}`,
        "Role-Type": "TERCEIROS",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(30_000),
    } as RequestInit);
    const d = await res.json().catch(() => null);
    if (!res.ok || !d?.access_token) throw new Error(`Falha na autenticação SERPRO (HTTP ${res.status}).`);
    token = { access: d.access_token, jwt: d.jwt_token ?? "", expira: Date.now() + (Number(d.expires_in) || 1800) * 1000 - 60_000 };
    return token;
  } finally {
    client.close();
  }
}

// ---------- Chamada genérica ----------

/** Lê campo ignorando maiúsculas (a API devolve "Numero"/"numero", "Status"/"status"…). */
function campo(o: Record<string, unknown> | null, nome: string): unknown {
  if (!o) return undefined;
  const k = Object.keys(o).find((x) => x.toLowerCase() === nome.toLowerCase());
  return k ? o[k] : undefined;
}

export async function chamarIntegra<T = unknown>(
  metodo: Metodo,
  cnpjContribuinte: string,
  pedido: { idSistema: string; idServico: string; dados: Record<string, unknown>; versaoSistema?: string },
): Promise<RespostaIntegra<T>> {
  const demo = modoDemonstracao();
  const contrib = demo ? TRIAL_CNPJ : cnpjContribuinte.replace(/\D/g, "");
  const contratanteCnpj = demo ? TRIAL_CNPJ : contratante().cnpj;
  const corpo = JSON.stringify({
    contratante: { numero: contratanteCnpj, tipo: 2 },
    autorPedidoDados: { numero: contratanteCnpj, tipo: 2 },
    contribuinte: { numero: contrib, tipo: contrib.length === 11 ? 1 : 2 },
    pedidoDados: {
      idSistema: pedido.idSistema,
      idServico: pedido.idServico,
      versaoSistema: pedido.versaoSistema ?? "1.0",
      dados: JSON.stringify(pedido.dados),
    },
  });

  const enviar = async (forcarToken = false) => {
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
    if (demo) {
      headers.Authorization = `Bearer ${TRIAL_TOKEN}`;
    } else {
      const t = await autenticar(forcarToken);
      headers.Authorization = `Bearer ${t.access}`;
      headers.jwt_token = t.jwt;
    }
    return fetch(`${demo ? TRIAL_URL : PROD_URL}/${metodo}`, { method: "POST", headers, body: corpo, signal: AbortSignal.timeout(60_000) });
  };

  let res = await enviar();
  // Token expirado → o gateway devolve 401; autentica de novo e repete uma vez.
  if (res.status === 401 && !demo) res = await enviar(true);

  const texto = await res.text();
  let corpoResp: Record<string, unknown> | null = null;
  try { corpoResp = texto ? JSON.parse(texto) : null; } catch { /* corpo não-JSON */ }

  const mensagensBrutas = campo(corpoResp, "mensagens");
  const mensagens = (Array.isArray(mensagensBrutas) ? mensagensBrutas : []).map((m: Record<string, unknown>) => ({
    codigo: String(campo(m, "codigo") ?? ""),
    texto: String(campo(m, "texto") ?? ""),
  }));
  if (res.status === 429) {
    mensagens.splice(0, mensagens.length, { codigo: "429", texto: "Muitas consultas à Receita em pouco tempo. Tente novamente em alguns minutos." });
  } else if (!mensagens.length && !res.ok) {
    mensagens.push({ codigo: String(res.status), texto: texto.slice(0, 300) || `Falha na comunicação com a Receita (HTTP ${res.status}).` });
  }

  let dados: T | null = null;
  const dadosBrutos = campo(corpoResp, "dados");
  if (typeof dadosBrutos === "string" && dadosBrutos) {
    try { dados = JSON.parse(dadosBrutos) as T; } catch { dados = dadosBrutos as unknown as T; }
  } else if (dadosBrutos) {
    dados = dadosBrutos as T;
  }

  const statusNegocio = Number(campo(corpoResp, "status") ?? res.status);
  return { ok: res.ok && statusNegocio >= 200 && statusNegocio < 300, httpStatus: res.status, dados, mensagens };
}

export const textoMensagens = (m: { codigo: string; texto: string }[]) =>
  m.map((x) => x.texto || x.codigo).filter(Boolean).join(" ");
