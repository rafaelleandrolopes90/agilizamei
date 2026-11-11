// Dados do emitente da NF-e a partir do perfil (cartão CNPJ salvo) ou da BrasilAPI.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { soDigitos } from "../nfse/xml.ts";
import type { Endereco } from "./leiaute.ts";

export interface Emitente {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  ie: string;
  endereco: Endereco;
}

// deno-lint-ignore no-explicit-any
async function cartaoCnpj(cnpj: string, salvo: any): Promise<any> {
  if (salvo?.codigo_municipio_ibge && salvo?.uf) return salvo;
  try {
    const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, { signal: AbortSignal.timeout(15_000) });
    if (r.ok) return await r.json();
  } catch { /* usa o que houver salvo */ }
  return salvo;
}

export async function carregarEmitente(supabase: SupabaseClient, userId: string): Promise<Emitente> {
  const { data: p } = await supabase.from("profiles")
    .select("cnpj, nome_empresarial, nome_fantasia, inscricao_estadual, telefone, dados_cnpj").eq("id", userId).single();
  const cnpj = soDigitos(p?.cnpj);
  if (cnpj.length !== 14) throw new Error("CNPJ não encontrado no seu cadastro.");
  const ie = soDigitos(p?.inscricao_estadual);
  if (!ie) throw new Error("Informe a Inscrição Estadual do MEI na aba NF-e antes de emitir.");
  const d = await cartaoCnpj(cnpj, p?.dados_cnpj);
  if (!d?.uf || !d?.codigo_municipio_ibge) throw new Error("Não foi possível obter o endereço do CNPJ. Abra 'Meu MEI' e toque em Atualizar.");
  return {
    cnpj,
    razaoSocial: d.razao_social || p?.nome_empresarial || "",
    nomeFantasia: d.nome_fantasia || p?.nome_fantasia || null,
    ie,
    endereco: {
      logradouro: [d.descricao_tipo_de_logradouro, d.logradouro].filter(Boolean).join(" ") || "NAO INFORMADO",
      numero: d.numero || "S/N",
      complemento: d.complemento || null,
      bairro: d.bairro || "NAO INFORMADO",
      codigoMunicipio: String(d.codigo_municipio_ibge),
      municipio: d.municipio,
      uf: String(d.uf).toUpperCase(),
      cep: String(d.cep || ""),
      fone: d.ddd_telefone_1 || p?.telefone || null,
    },
  };
}

/** Responsável técnico pelo software (exigido por várias SEFAZ – NT 2018.005), se configurado. */
export function responsavelTecnico() {
  const cnpj = soDigitos(Deno.env.get("NFE_RESP_TEC_CNPJ"));
  if (cnpj.length !== 14) return null;
  return {
    cnpj,
    contato: Deno.env.get("NFE_RESP_TEC_CONTATO") || "Suporte",
    email: Deno.env.get("NFE_RESP_TEC_EMAIL") || "",
    fone: Deno.env.get("NFE_RESP_TEC_FONE") || "",
  };
}

/** Ajusta o CFOP para operação interna (5xxx) ou interestadual (6xxx). */
export function cfopParaDestino(cfop: string, interestadual: boolean): string {
  const c = soDigitos(cfop) || "5102";
  if (interestadual && c.startsWith("5")) return "6" + c.slice(1);
  if (!interestadual && c.startsWith("6")) return "5" + c.slice(1);
  return c;
}
