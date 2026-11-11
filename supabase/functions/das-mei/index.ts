// DAS do MEI direto da Receita Federal (PGMEI via Integra Contador / SERPRO).
// Ações:
//  - gerar        { periodo: "AAAAMM" }  → PGMEI/GERARDASPDF21 (Emitir): PDF + valores + vencimento
//  - divida_ativa { ano: "AAAA" }        → PGMEI/DIVIDAATIVA24 (Consultar): períodos em dívida ativa
//  - pdf          { guia_id }            → devolve o PDF salvo de uma guia
import { z } from "npm:zod@3";
import { authUser, corsHeaders, json } from "../_shared/nfse/comum.ts";
import { chamarIntegra, modoDemonstracao, textoMensagens } from "../_shared/serpro/integra-contador.ts";

const Body = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("gerar"), periodo: z.string().regex(/^\d{6}$/, "Período no formato AAAAMM") }),
  z.object({ acao: z.literal("divida_ativa"), ano: z.string().regex(/^\d{4}$/) }),
  z.object({ acao: z.literal("pdf"), guia_id: z.string().uuid() }),
]);

interface Valores { principal?: number; multa?: number; juros?: number; total?: number }
interface Detalhamento {
  periodoApuracao: string;
  numeroDocumento: string;
  dataVencimento: string; // AAAAMMDD
  dataLimiteAcolhimento?: string;
  valores: Valores;
  composicao?: { codigo: string; denominacao: string; valores: Valores }[];
  observacao2?: string;
}
interface DasPdf { pdf?: string; cnpjCompleto?: string; razaoSocial?: string; detalhamento: Detalhamento | Detalhamento[] }

const isoData = (d?: string) => (d && /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : null);
const hojeBrasilia = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: "Dados inválidos" }, 400);
    const b = p.data;

    if (b.acao === "pdf") {
      const { data: guia } = await u.supabase.from("guias_das").select("pdf_base64, competencia").eq("id", b.guia_id).single();
      if (!guia?.pdf_base64) return json({ error: "Esta guia não tem PDF salvo. Gere a guia novamente." }, 404);
      return json({ pdf: guia.pdf_base64, competencia: guia.competencia });
    }

    const { data: perfil } = await u.supabase.from("profiles").select("cnpj").eq("id", u.userId).single();
    const cnpj = String(perfil?.cnpj || "").replace(/\D/g, "");
    if (cnpj.length !== 14) return json({ error: "CNPJ não encontrado no seu cadastro." }, 400);
    const demonstracao = modoDemonstracao();

    if (b.acao === "divida_ativa") {
      const r = await chamarIntegra<{ periodoApuracao: string; tributo: string; valor: number; enteFederado: string; situacaoDebito: string }[]>(
        "Consultar", cnpj, { idSistema: "PGMEI", idServico: "DIVIDAATIVA24", dados: { anoCalendario: b.ano } },
      );
      if (!r.ok) return json({ error: textoMensagens(r.mensagens) || "Falha na consulta à Receita." }, 400);
      return json({ debitos: Array.isArray(r.dados) ? r.dados : [], mensagens: r.mensagens, demonstracao });
    }

    // ---- gerar ----
    const mes = Number(b.periodo.slice(4));
    if (mes < 1 || mes > 12) return json({ error: "Mês inválido." }, 400);
    if (b.periodo > hojeBrasilia().replace(/-/g, "").slice(0, 6)) return json({ error: "Não é possível gerar DAS de mês futuro." }, 400);

    const r = await chamarIntegra<DasPdf[]>("Emitir", cnpj, {
      idSistema: "PGMEI", idServico: "GERARDASPDF21", dados: { periodoApuracao: b.periodo },
    });
    const das = Array.isArray(r.dados) ? r.dados[0] : null;
    if (!r.ok || !das) return json({ error: textoMensagens(r.mensagens) || "A Receita não gerou o DAS para esse período." }, 400);

    const det = (Array.isArray(das.detalhamento) ? das.detalhamento[0] : das.detalhamento) as Detalhamento;
    const vencimento = isoData(det?.dataVencimento);
    const guiaGerada = {
      competencia: `${b.periodo.slice(4)}/${b.periodo.slice(0, 4)}`,
      valor: Number(det?.valores?.total ?? 0),
      valor_principal: det?.valores?.principal ?? null,
      valor_multa: det?.valores?.multa ?? null,
      valor_juros: det?.valores?.juros ?? null,
      data_vencimento: vencimento,
      data_limite_acolhimento: isoData(det?.dataLimiteAcolhimento),
      numero_documento: det?.numeroDocumento ?? null,
      composicao: det?.composicao ?? null,
      observacao: det?.observacao2 ?? null,
      pdf_base64: das.pdf ?? null,
      origem: "receita",
      gerada_em: new Date().toISOString(),
    };

    // No modo demonstração a Receita devolve dados fictícios: mostra, mas não grava no histórico.
    if (demonstracao) return json({ guia: { ...guiaGerada, status: "Pendente" }, demonstracao, mensagens: r.mensagens });

    const { data: existente } = await u.supabase.from("guias_das").select("id, status")
      .eq("competencia", guiaGerada.competencia).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const status = existente?.status === "Paga" ? "Paga" : vencimento && vencimento < hojeBrasilia() ? "Vencida" : "Pendente";
    const registro = { ...guiaGerada, status, user_id: u.userId, data_vencimento: vencimento ?? hojeBrasilia() };

    const { data: guia, error } = existente
      ? await u.supabase.from("guias_das").update(registro).eq("id", existente.id).select("*").single()
      : await u.supabase.from("guias_das").insert(registro).select("*").single();
    if (error) return json({ error: error.message }, 500);
    return json({ guia, demonstracao, mensagens: r.mensagens });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
