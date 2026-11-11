// Utilidades compartilhadas pelas Edge Functions de NFS-e (Portal Nacional).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { type CertificadoA1, decifrarCertificado } from "./certificado.ts";
import { campo, deGzipBase64, type Resposta } from "./cliente.ts";
import { lerTag } from "./xml.ts";

export { corsHeaders };

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export async function authUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data, error } = await supabase.auth.getClaims(auth.replace("Bearer ", ""));
  if (error || !data?.claims) return null;
  return { supabase, userId: data.claims.sub as string };
}

/** Cliente com service role: necessário para ler a tabela de certificados (sem acesso pelo app). */
export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

export async function carregarCertificado(admin: SupabaseClient, userId: string): Promise<CertificadoA1> {
  const { data, error } = await admin.from("nfse_certificados").select("conteudo_cifrado, valido_ate").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Envie seu certificado digital A1 em Perfil › Emissão de notas antes de emitir.");
  if (new Date(data.valido_ate) < new Date()) throw new Error("Seu certificado digital está vencido. Envie um certificado válido em Perfil › Emissão de notas.");
  return decifrarCertificado(data.conteudo_cifrado);
}

/** Extrai a NFS-e (XML) e seus dados principais de uma resposta das APIs. */
export async function dadosNfse(r: Resposta) {
  const chave = campo(r.data, "chaveAcesso") as string | undefined;
  const b64 = campo(r.data, "nfseXmlGZipB64") as string | undefined;
  const xml = b64 ? await deGzipBase64(b64) : null;
  return {
    chave: chave || (xml ? xml.match(/Id="NFS(\d{50})"/)?.[1] : undefined),
    xml,
    numero: xml ? lerTag(xml, "nNFSe") : null,
    alertas: campo(r.data, "alertas"),
  };
}

/**
 * Nota emitida vira receita no Financeiro (NFS-e: "Prestação de Serviço"; NF-e: "Venda de Produto"),
 * vinculada pela coluna nota_fiscal_id para não duplicar. Falhas aqui não impedem a emissão.
 */
// deno-lint-ignore no-explicit-any
export async function registrarReceitaDaNota(supabase: SupabaseClient, nota: any): Promise<void> {
  try {
    const { data: existe } = await supabase.from("receitas").select("id").eq("nota_fiscal_id", nota.id).maybeSingle();
    if (existe) return;
    await supabase.from("receitas").insert({
      user_id: nota.user_id,
      data: nota.data_emissao,
      descricao: `${nota.tipo_nf || "NFS-e"} ${nota.numero_nf} - ${nota.tomador}`.slice(0, 200),
      categoria: nota.tipo_nf === "NF-e" ? "Venda de Produto" : "Prestação de Serviço",
      valor: nota.valor,
      cliente_nome: nota.tomador,
      com_nota_fiscal: true,
      nota_fiscal_id: nota.id,
    });
  } catch (e) {
    console.error("Falha ao registrar receita da nota", e);
  }
}

/** Nota cancelada: remove a receita criada automaticamente. */
export async function removerReceitaDaNota(supabase: SupabaseClient, notaId: string): Promise<void> {
  try {
    await supabase.from("receitas").delete().eq("nota_fiscal_id", notaId);
  } catch (e) {
    console.error("Falha ao remover receita da nota", e);
  }
}
