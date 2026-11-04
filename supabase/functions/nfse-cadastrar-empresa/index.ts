import { z } from "npm:zod@3";
import { authUser, corsHeaders, focusFetch, json } from "../_shared/focus.ts";

const Body = z.object({
  certificado_base64: z.string().min(100),
  senha_certificado: z.string().min(1).max(200),
  inscricao_municipal: z.string().min(1).max(30),
  codigo_municipio_ibge: z.string().regex(/^\d{7}$/),
  codigo_servico_padrao: z.string().max(20).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
    const b = p.data;

    const { data: perfil } = await u.supabase.from("profiles").select("*").eq("id", u.userId).single();
    const cnpj = String(perfil?.cnpj || "").replace(/\D/g, "");
    if (cnpj.length !== 14) return json({ error: "Cadastre o CNPJ no perfil antes." }, 400);

    const empresa = {
      cnpj,
      nome: perfil.nome_empresarial,
      nome_fantasia: perfil.nome_fantasia || perfil.nome_empresarial,
      inscricao_municipal: b.inscricao_municipal,
      regime_tributario: 1,
      email: perfil.email,
      telefone: String(perfil.telefone || "").replace(/\D/g, ""),
      arquivo_certificado_base64: b.certificado_base64,
      senha_certificado: b.senha_certificado,
      habilita_nfsen_homologacao: true,
      habilita_nfsen_producao: true,
    };
    let r = await focusFetch("/v2/empresas", { method: "POST", body: JSON.stringify(empresa) });
    if (!r.ok && r.status === 422) {
      // já existe: atualiza
      r = await focusFetch(`/v2/empresas/${cnpj}`, { method: "PUT", body: JSON.stringify(empresa) });
    }
    if (!r.ok) return json({ error: r.data?.mensagem || "Falha ao cadastrar empresa", detalhe: r.data }, 400);

    await u.supabase.from("profiles").update({
      nfse_habilitada: true,
      inscricao_municipal: b.inscricao_municipal,
      codigo_municipio_ibge: b.codigo_municipio_ibge,
      codigo_servico_padrao: b.codigo_servico_padrao ?? null,
    }).eq("id", u.userId);
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
