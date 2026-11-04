import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

export { corsHeaders };

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export function focusBase() {
  return Deno.env.get("FOCUS_NFE_AMBIENTE") === "producao"
    ? "https://api.focusnfe.com.br"
    : "https://homologacao.focusnfe.com.br";
}

export async function focusFetch(path: string, init: RequestInit = {}) {
  const token = Deno.env.get("FOCUS_NFE_TOKEN");
  if (!token) throw new Error("Integração de notas ainda não configurada (token ausente).");
  const res = await fetch(`${focusBase()}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Basic ${btoa(token + ":")}`, ...(init.headers || {}) },
  });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  return { ok: res.ok, status: res.status, data };
}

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

export function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

const fullUrl = (u?: string) => (u ? (u.startsWith("http") ? u : `${focusBase()}${u}`) : null);

/** Mapeia a resposta da Focus NFe para colunas de notas_fiscais. */
export function mapStatus(d: any) {
  const s = String(d?.status || "");
  const status = s === "autorizado" ? "Emitida" : s === "cancelado" ? "Cancelada" : s.startsWith("erro") ? "Erro" : "Processando";
  const erros = Array.isArray(d?.erros) ? d.erros.map((e: any) => e.mensagem).join("; ") : d?.mensagem;
  return {
    status,
    numero_nf: d?.numero ? String(d.numero) : undefined,
    chave_acesso: d?.codigo_verificacao || d?.chave_nfse || undefined,
    url_pdf: fullUrl(d?.url_danfse || d?.url) ?? undefined,
    url_xml: fullUrl(d?.caminho_xml_nota_fiscal) ?? undefined,
    mensagem_erro: status === "Erro" ? erros || "Erro na emissão" : null,
  };
}
