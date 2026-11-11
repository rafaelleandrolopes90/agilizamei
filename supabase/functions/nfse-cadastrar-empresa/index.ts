// Habilita a emissão direta no Portal Nacional da NFS-e: valida o certificado A1
// do MEI e o guarda cifrado (AES-256-GCM) para assinar as DPS e abrir a conexão mTLS.
import { z } from "npm:zod@3";
import { cifrarCertificado, lerPfx } from "../_shared/nfse/certificado.ts";
import { adminClient, authUser, corsHeaders, json } from "../_shared/nfse/comum.ts";

const Body = z.object({
  certificado_base64: z.string().min(100).max(200_000),
  senha_certificado: z.string().min(1).max(200),
  inscricao_municipal: z.string().max(15).optional(),
  // Opcional: se não vier, usa o município do endereço do CNPJ (regra E0041 exige que sejam iguais).
  codigo_municipio_ibge: z.string().regex(/^\d{7}$/, "Código IBGE deve ter 7 dígitos").optional(),
  codigo_servico_padrao: z.string().regex(/^\d{6}$/, "Código de tributação nacional deve ter 6 dígitos").optional().or(z.literal("")),
  ultimo_numero_dps: z.number().int().min(0).max(999_999_999_999_998).optional(),
});

/** Código IBGE do município do endereço do CNPJ (base pública da Receita via BrasilAPI). */
async function municipioDoCnpj(cnpj: string): Promise<string | null> {
  try {
    const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, { signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return null;
    const d = await r.json();
    return d?.codigo_municipio_ibge ? String(d.codigo_municipio_ibge) : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: Object.values(p.error.flatten().fieldErrors).flat()[0] || "Dados inválidos" }, 400);
    const b = p.data;

    const { data: perfil } = await u.supabase.from("profiles").select("cnpj, codigo_municipio_ibge").eq("id", u.userId).single();
    const cnpj = String(perfil?.cnpj || "").replace(/\D/g, "");
    if (cnpj.length !== 14) return json({ error: "Cadastre o CNPJ no perfil antes." }, 400);

    const cert = lerPfx(b.certificado_base64, b.senha_certificado);
    const agora = new Date();
    if (new Date(cert.validoAte) < agora) return json({ error: "Este certificado está vencido." }, 400);
    if (new Date(cert.validoDe) > agora) return json({ error: "Este certificado ainda não é válido." }, 400);
    // A assinatura precisa ser do emitente (E0718); o Sistema Nacional compara a raiz do CNPJ.
    if (!cert.cnpj) return json({ error: "Use um certificado e-CNPJ (A1) da sua empresa." }, 400);
    if (cert.cnpj.slice(0, 8) !== cnpj.slice(0, 8)) {
      return json({ error: "O certificado não pertence ao CNPJ cadastrado no seu perfil." }, 400);
    }

    const municipio = b.codigo_municipio_ibge || await municipioDoCnpj(cnpj) || perfil?.codigo_municipio_ibge;
    if (!municipio || !/^\d{7}$/.test(String(municipio))) {
      return json({ error: "Não foi possível identificar o município do seu CNPJ. Tente novamente em instantes." }, 400);
    }

    const admin = adminClient();
    const registro: Record<string, unknown> = {
      user_id: u.userId,
      conteudo_cifrado: await cifrarCertificado(cert),
      cnpj: cert.cnpj,
      titular: cert.titular,
      valido_ate: cert.validoAte,
    };
    if (b.ultimo_numero_dps !== undefined) registro.ultimo_numero_dps = b.ultimo_numero_dps;
    const { error: errCert } = await admin.from("nfse_certificados").upsert(registro, { onConflict: "user_id" });
    if (errCert) return json({ error: errCert.message }, 500);

    const { error } = await u.supabase.from("profiles").update({
      nfse_habilitada: true,
      codigo_municipio_ibge: String(municipio),
      nfse_certificado_valido_ate: cert.validoAte,
      ...(b.inscricao_municipal !== undefined ? { inscricao_municipal: b.inscricao_municipal.trim() || null } : {}),
      ...(b.codigo_servico_padrao !== undefined ? { codigo_servico_padrao: b.codigo_servico_padrao || null } : {}),
    }).eq("id", u.userId);
    if (error) return json({ error: error.message }, 500);

    return json({ ok: true, titular: cert.titular, valido_ate: cert.validoAte });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
