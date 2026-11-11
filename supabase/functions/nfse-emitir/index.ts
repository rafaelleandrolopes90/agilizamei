// Emite NFS-e diretamente no Sistema Nacional NFS-e (Sefin Nacional — POST /nfse).
// Fluxo: monta a DPS (leiaute v1.01) → assina com o certificado do MEI → envia
// via mTLS → grava a NFS-e autorizada (chave de acesso, número e XML).
import { z } from "npm:zod@3";
import { assinarXml } from "../_shared/nfse/certificado.ts";
import { ambiente, enviarDps, errosDaResposta, textoErros, tpAmb } from "../_shared/nfse/cliente.ts";
import { adminClient, authUser, carregarCertificado, corsHeaders, dadosNfse, json, registrarReceitaDaNota } from "../_shared/nfse/comum.ts";
import { montarDps } from "../_shared/nfse/leiautes.ts";
import { dataBrasilia, dataHoraBrasilia, NS_NFSE } from "../_shared/nfse/xml.ts";

const Body = z.object({
  tomador: z.string().trim().min(1).max(150),
  cnpj_cpf_tomador: z.string().max(20).optional().default(""),
  email_tomador: z.string().email().max(80).optional().or(z.literal("")),
  descricao_servico: z.string().trim().min(1).max(1000),
  codigo_servico: z.string().transform((s) => s.replace(/\D/g, "")).pipe(z.string().length(6, "Código de tributação nacional deve ter 6 dígitos (ex.: 010701)")),
  valor: z.number().positive().max(81000),
  data_competencia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const MAX_TENTATIVAS_NUMERO = 3;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  // Enquanto a DPS não foi transmitida, qualquer falha marca a nota como "Erro".
  let falharNota: ((msg: string) => Promise<void>) | null = null;
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: Object.values(p.error.flatten().fieldErrors).flat()[0] || "Dados inválidos" }, 400);
    const b = p.data;

    const { data: perfil } = await u.supabase.from("profiles").select("*").eq("id", u.userId).single();
    if (!perfil?.nfse_habilitada) return json({ error: "Habilite a emissão de notas no seu perfil primeiro." }, 400);
    const cnpj = String(perfil.cnpj || "").replace(/\D/g, "");
    const municipio = String(perfil.codigo_municipio_ibge || "");
    if (cnpj.length !== 14 || !/^\d{7}$/.test(municipio)) return json({ error: "Complete CNPJ e município (código IBGE) no perfil." }, 400);

    const doc = b.cnpj_cpf_tomador.replace(/\D/g, "");
    if (doc && doc.length !== 11 && doc.length !== 14) return json({ error: "CPF/CNPJ do tomador inválido." }, 400);

    const admin = adminClient();
    const cert = await carregarCertificado(admin, u.userId);
    // Recuo de 1 min evita rejeição por relógio adiantado (E0008: dhEmi <= dhProc).
    const emissao = new Date(Date.now() - 60_000);
    const hoje = dataBrasilia(emissao);
    const dCompet = b.data_competencia || hoje;
    if (dCompet > hoje) return json({ error: "A data de competência não pode ser futura." }, 400);

    const { data: nota, error: errIns } = await u.supabase.from("notas_fiscais").insert({
      user_id: u.userId,
      tipo_nf: "NFS-e",
      numero_nf: "—",
      data_emissao: hoje,
      tomador: b.tomador,
      cnpj_cpf_tomador: b.cnpj_cpf_tomador || null,
      descricao_servico: b.descricao_servico,
      valor: b.valor,
      codigo_servico: b.codigo_servico,
      status: "Processando",
      ambiente: ambiente(),
    }).select().single();
    if (errIns) return json({ error: errIns.message }, 500);
    const marcarErro = async (msg: string) => {
      await u.supabase.from("notas_fiscais").update({ status: "Erro", mensagem_erro: msg }).eq("id", nota.id);
    };
    falharNota = marcarErro;

    const atualizar = async (campos: Record<string, unknown>) => {
      const { data, error } = await u.supabase.from("notas_fiscais").update(campos).eq("id", nota.id).select().single();
      if (error) throw new Error(error.message);
      return data;
    };

    for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_NUMERO; tentativa++) {
      const { data: reserva, error: errNum } = await admin.rpc("nfse_reservar_numero_dps", { _user_id: u.userId });
      const r0 = Array.isArray(reserva) ? reserva[0] : reserva;
      if (errNum || !r0) throw new Error(errNum?.message || "Não foi possível reservar o número da DPS.");

      const { xml, id } = montarDps({
        tpAmb: tpAmb(),
        dhEmi: dataHoraBrasilia(emissao),
        dCompet,
        serie: r0.serie,
        numero: Number(r0.numero),
        codigoMunicipio: municipio,
        prestador: { cnpj, inscricaoMunicipal: perfil.inscricao_municipal },
        tomador: doc ? { documento: doc, nome: b.tomador, email: b.email_tomador || null } : null,
        servico: { codigoTributacaoNacional: b.codigo_servico, descricao: b.descricao_servico },
        valor: b.valor,
      });
      const assinada = assinarXml(xml, "infDPS", id, NS_NFSE, cert);
      await atualizar({ id_dps: id, referencia_externa: id });
      // A partir do envio a nota só vira "Erro" com resposta explícita do Portal.
      falharNota = null;

      let r;
      try {
        r = await enviarDps(cert, assinada);
      } catch (e) {
        // Sem resposta (timeout/rede): a NFS-e pode ter sido gerada. "Atualizar status" consulta pela DPS.
        const n = await atualizar({ mensagem_erro: `Sem resposta do Portal Nacional (${(e as Error).message}). Toque em atualizar para consultar.` });
        return json({ nota: n });
      }

      const nfse = await dadosNfse(r);
      if (r.ok && nfse.chave) {
        const n = await atualizar({
          status: "Emitida",
          chave_acesso: nfse.chave,
          numero_nf: nfse.numero || nfse.chave.slice(-13),
          xml_nfse: nfse.xml,
          mensagem_erro: null,
        });
        await registrarReceitaDaNota(u.supabase, n);
        return json({ nota: n, alertas: nfse.alertas ?? null });
      }

      const erros = errosDaResposta(r);
      // E0014: série/número já usados (ex.: por outro emissor). Tenta o próximo número.
      if (erros.some((e) => e.codigo === "E0014") && tentativa < MAX_TENTATIVAS_NUMERO) {
        falharNota = marcarErro;
        continue;
      }

      if (r.status >= 500) {
        const n = await atualizar({ mensagem_erro: `Portal Nacional indisponível (HTTP ${r.status}). Toque em atualizar para consultar.` });
        return json({ nota: n });
      }
      const n = await atualizar({ status: "Erro", mensagem_erro: textoErros(erros) || "Rejeitada pelo Portal Nacional." });
      return json({ nota: n });
    }
    return json({ error: "Não foi possível emitir a nota." }, 500);
  } catch (e) {
    const msg = (e as Error).message;
    if (falharNota) await falharNota(msg).catch(() => null);
    return json({ error: msg }, 500);
  }
});
