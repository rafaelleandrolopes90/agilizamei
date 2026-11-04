import { z } from "npm:zod@3";
import { authUser, corsHeaders, focusFetch, json, mapStatus } from "../_shared/focus.ts";

const Body = z.object({
  tomador: z.string().min(1).max(200),
  cnpj_cpf_tomador: z.string().max(20).optional().default(""),
  email_tomador: z.string().email().optional().or(z.literal("")),
  descricao_servico: z.string().min(1).max(2000),
  codigo_servico: z.string().min(1).max(20),
  valor: z.number().positive().max(81000),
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
    if (!perfil?.nfse_habilitada) return json({ error: "Habilite a emissão de notas no seu perfil primeiro." }, 400);

    const doc = b.cnpj_cpf_tomador.replace(/\D/g, "");
    const hoje = new Date().toISOString();
    const ref = `tm-${u.userId.slice(0, 8)}-${Date.now()}`;
    const payload: Record<string, unknown> = {
      data_emissao: hoje,
      data_competencia: hoje.slice(0, 10),
      codigo_municipio_emissora: Number(perfil.codigo_municipio_ibge),
      cnpj_prestador: String(perfil.cnpj).replace(/\D/g, ""),
      inscricao_municipal_prestador: perfil.inscricao_municipal,
      codigo_opcao_simples_nacional: 2, // MEI
      regime_especial_tributacao: 0,
      razao_social_tomador: b.tomador,
      email_tomador: b.email_tomador || undefined,
      codigo_municipio_prestacao: Number(perfil.codigo_municipio_ibge),
      codigo_tributacao_nacional_iss: b.codigo_servico,
      descricao_servico: b.descricao_servico,
      valor_servico: b.valor,
      tributacao_iss: 1,
      tipo_retencao_iss: 1,
    };
    if (doc.length === 14) payload.cnpj_tomador = doc;
    else if (doc.length === 11) payload.cpf_tomador = doc;

    const r = await focusFetch(`/v2/nfsen?ref=${ref}`, { method: "POST", body: JSON.stringify(payload) });
    if (!r.ok && r.status !== 202) return json({ error: r.data?.mensagem || "Falha na emissão", detalhe: r.data }, 400);

    const m = mapStatus(r.data);
    const { data: nota, error } = await u.supabase.from("notas_fiscais").insert({
      user_id: u.userId,
      tipo_nf: "NFS-e",
      numero_nf: m.numero_nf || "—",
      data_emissao: hoje.slice(0, 10),
      tomador: b.tomador,
      cnpj_cpf_tomador: b.cnpj_cpf_tomador || null,
      descricao_servico: b.descricao_servico,
      valor: b.valor,
      codigo_servico: b.codigo_servico,
      referencia_externa: ref,
      status: m.status,
      chave_acesso: m.chave_acesso ?? null,
      url_pdf: m.url_pdf ?? null,
      url_xml: m.url_xml ?? null,
      mensagem_erro: m.mensagem_erro,
    }).select().single();
    if (error) return json({ error: error.message }, 500);
    return json({ nota });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
