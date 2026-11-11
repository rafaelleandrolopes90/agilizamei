// Emite NF-e (modelo 55) direto na SEFAZ do estado do MEI (ou SVRS/SVAN), modo síncrono.
// Fluxo: monta a NF-e 4.00 → assina (RSA-SHA1) → NFeAutorizacao4 → grava nfeProc + protocolo.
import { z } from "npm:zod@3";
import { assinarXml } from "../_shared/nfse/certificado.ts";
import { adminClient, authUser, carregarCertificado, corsHeaders, json, registrarReceitaDaNota } from "../_shared/nfse/comum.ts";
import { dataHoraBrasilia } from "../_shared/nfse/xml.ts";
import { cfopParaDestino, carregarEmitente, responsavelTecnico } from "../_shared/nfe/emitente.ts";
import { montarLote, montarNfe, montarNfeProc, NS_NFE } from "../_shared/nfe/leiaute.ts";
import { AUTORIZADA, ambienteNfe, chamarSefaz, comNamespaceNfe, DUPLICIDADE, elemento, tag, tpAmbNfe } from "../_shared/nfe/sefaz.ts";

const soNum = (s: string) => s.replace(/\D/g, "");
const Item = z.object({
  codigo: z.string().max(60).optional().default(""),
  descricao: z.string().trim().min(1).max(120),
  ncm: z.string().transform(soNum).pipe(z.string().length(8, "NCM deve ter 8 dígitos")),
  cfop: z.string().transform(soNum).pipe(z.string().length(4)).optional().default("5102"),
  unidade: z.string().trim().min(1).max(6).optional().default("UN"),
  quantidade: z.number().positive().max(999_999),
  valor_unitario: z.number().positive().max(81_000),
  gtin: z.string().max(14).optional().nullable(),
});
const Body = z.object({
  destinatario: z.object({
    documento: z.string().transform(soNum).pipe(z.string().refine((d) => d.length === 11 || d.length === 14, "CPF/CNPJ do destinatário inválido")),
    nome: z.string().trim().min(2).max(60),
    ie: z.string().max(14).optional().nullable(),
    email: z.string().email().max(60).optional().or(z.literal("")).nullable(),
    cep: z.string().transform(soNum).pipe(z.string().length(8, "CEP inválido")),
    logradouro: z.string().trim().min(2).max(60),
    numero: z.string().trim().min(1).max(60),
    complemento: z.string().max(60).optional().nullable(),
    bairro: z.string().trim().min(2).max(60),
    codigo_municipio: z.string().regex(/^\d{7}$/, "Código IBGE do município inválido"),
    municipio: z.string().trim().min(2).max(60),
    uf: z.string().length(2),
  }),
  itens: z.array(Item).min(1).max(100),
  natureza_operacao: z.string().trim().max(60).optional().default("Venda de mercadoria"),
  ind_pres: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(9)]).optional().default(1),
  t_pag: z.enum(["01", "03", "04", "05", "15", "17", "90", "99"]).optional().default("17"),
  informacoes: z.string().max(2000).optional().nullable(),
});

const MAX_TENTATIVAS = 3;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  let marcarErro: ((msg: string) => Promise<void>) | null = null;
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) {
      const f = p.error.flatten();
      return json({ error: [...f.formErrors, ...Object.values(f.fieldErrors).flat()][0] || "Dados inválidos" }, 400);
    }
    const b = p.data;

    const emitente = await carregarEmitente(u.supabase, u.userId);
    const admin = adminClient();
    const cert = await carregarCertificado(admin, u.userId);
    const ufDest = b.destinatario.uf.toUpperCase();
    const interestadual = ufDest !== emitente.endereco.uf;
    const itens = b.itens.map((i) => ({
      codigo: i.codigo, descricao: i.descricao, ncm: i.ncm, cfop: cfopParaDestino(i.cfop, interestadual),
      unidade: i.unidade, quantidade: i.quantidade, valorUnitario: i.valor_unitario, gtin: i.gtin,
    }));
    const destinatario = {
      documento: b.destinatario.documento, nome: b.destinatario.nome, ie: b.destinatario.ie, email: b.destinatario.email || null,
      endereco: {
        logradouro: b.destinatario.logradouro, numero: b.destinatario.numero, complemento: b.destinatario.complemento,
        bairro: b.destinatario.bairro, codigoMunicipio: b.destinatario.codigo_municipio, municipio: b.destinatario.municipio,
        uf: ufDest, cep: b.destinatario.cep,
      },
    };
    // Recuo de 1 min: dhEmi não pode ser posterior ao horário da SEFAZ.
    const dhEmi = dataHoraBrasilia(new Date(Date.now() - 60_000));
    const total = Math.round(itens.reduce((s, i) => s + Math.round(i.quantidade * i.valorUnitario * 100) / 100, 0) * 100) / 100;
    if (total > 81_000) return json({ error: "Valor acima do limite anual do MEI." }, 400);

    const { data: nota, error: errIns } = await u.supabase.from("notas_fiscais").insert({
      user_id: u.userId, tipo_nf: "NF-e", numero_nf: "—", data_emissao: dhEmi.slice(0, 10),
      tomador: b.destinatario.nome, cnpj_cpf_tomador: b.destinatario.documento,
      descricao_servico: itens.map((i) => `${i.quantidade}x ${i.descricao}`).join("; ").slice(0, 1000),
      valor: total, status: "Processando", ambiente: ambienteNfe(),
      itens: itens as never, destinatario: destinatario as never,
    }).select().single();
    if (errIns) return json({ error: errIns.message }, 500);
    const atualizar = async (campos: Record<string, unknown>) => {
      const { data, error } = await u.supabase.from("notas_fiscais").update(campos).eq("id", nota.id).select().single();
      if (error) throw new Error(error.message);
      return data;
    };
    marcarErro = async (msg) => { await atualizar({ status: "Erro", mensagem_erro: msg }).catch(() => null); };

    for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
      const { data: reserva, error: errNum } = await admin.rpc("nfe_reservar_numero", { _user_id: u.userId });
      const r0 = Array.isArray(reserva) ? reserva[0] : reserva;
      if (errNum || !r0) throw new Error(errNum?.message || "Não foi possível reservar o número da NF-e.");

      const { xml, id, chave } = montarNfe({
        tpAmb: tpAmbNfe(), serie: Number(r0.serie), numero: Number(r0.numero), dhEmi,
        naturezaOperacao: b.natureza_operacao, emitente, destinatario, itens, indPres: b.ind_pres,
        pagamento: { tPag: b.t_pag }, informacoesComplementares: b.informacoes, responsavelTecnico: responsavelTecnico(),
      });
      const assinada = assinarXml(xml, "infNFe", id, NS_NFE, cert, "sha1");
      await atualizar({ chave_acesso: chave, numero_nf: String(r0.numero), serie: String(r0.serie), xml_nfse: assinada, referencia_externa: id });
      marcarErro = null; // a partir do envio, só a resposta da SEFAZ define o status

      let r;
      try {
        r = await chamarSefaz(cert, emitente.endereco.uf, "autorizacao", montarLote(String(Date.now()).slice(-15), assinada));
      } catch (e) {
        const n = await atualizar({ mensagem_erro: `Sem resposta da SEFAZ (${(e as Error).message}). Toque em atualizar para consultar.` });
        return json({ nota: n });
      }
      if (!r.xml) {
        const n = await atualizar({ mensagem_erro: `SEFAZ indisponível: ${r.erro}. Toque em atualizar para consultar.` });
        return json({ nota: n });
      }

      // retEnviNFe: cStat do lote; com indSinc=1 o protNFe vem junto (lote processado = 104).
      const prot = elemento(r.xml, "protNFe");
      const cStat = prot ? tag(prot, "cStat") : tag(r.xml, "cStat");
      const xMotivo = prot ? tag(prot, "xMotivo") : tag(r.xml, "xMotivo");

      if (prot && AUTORIZADA.includes(cStat ?? "")) {
        const n = await atualizar({
          status: "Emitida", protocolo: tag(prot, "nProt"), mensagem_erro: null,
          xml_nfse: montarNfeProc(assinada, comNamespaceNfe(prot)),
        });
        await registrarReceitaDaNota(u.supabase, n);
        return json({ nota: n });
      }
      if (!prot && tag(r.xml, "cStat") === "103") {
        const n = await atualizar({ mensagem_erro: "Lote recebido pela SEFAZ, aguardando processamento. Toque em atualizar." });
        return json({ nota: n });
      }
      if (DUPLICIDADE.includes(cStat ?? "") && tentativa < MAX_TENTATIVAS) {
        marcarErro = async (msg) => { await atualizar({ status: "Erro", mensagem_erro: msg }).catch(() => null); };
        continue; // número já usado: tenta o próximo
      }
      const n = await atualizar({ status: "Erro", mensagem_erro: `Rejeição ${cStat}: ${xMotivo}` });
      return json({ nota: n });
    }
    return json({ error: "Não foi possível emitir a NF-e." }, 500);
  } catch (e) {
    const msg = (e as Error).message;
    if (marcarErro) await marcarErro(msg);
    return json({ error: msg }, 500);
  }
});
