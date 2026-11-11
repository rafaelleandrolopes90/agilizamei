import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle2, Download, FileSearch, Landmark, Loader2, Plus, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/validators";

interface Guia {
  id?: string;
  competencia: string;
  valor: number;
  valor_principal?: number | null;
  valor_multa?: number | null;
  valor_juros?: number | null;
  data_vencimento: string;
  status: string;
  data_pagamento?: string | null;
  numero_documento?: string | null;
  origem?: string | null;
  pdf_base64?: string | null;
}
interface Debito { periodoApuracao: string; tributo: string; valor: number; enteFederado: string; situacaoDebito: string }

const COLUNAS = "id, competencia, valor, valor_principal, valor_multa, valor_juros, data_vencimento, status, data_pagamento, numero_documento, origem";

const hojeISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const dataBR = (iso?: string | null) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("pt-BR") : "—");
const periodoBR = (p: string) => `${p.slice(4)}/${p.slice(0, 4)}`;

/** Ordena "MM/AAAA" do mais recente para o mais antigo. */
const chaveCompetencia = (c: string) => { const [m, a] = c.split("/"); return `${a}${m}`; };

async function erroDaFuncao(data: unknown, error: unknown): Promise<string> {
  const d = data as { error?: string } | null;
  if (typeof d?.error === "string") return d.error;
  const e = error as { context?: Response } | null;
  if (e?.context) { try { const j = await e.context.json(); if (typeof j?.error === "string") return j.error; } catch { /* ignore */ } }
  return "Não foi possível falar com a Receita Federal agora.";
}

function abrirPdf(base64: string, nome: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url; a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const DAS = () => {
  const { user } = useAuth();
  const [list, setList] = useState<Guia[]>([]);
  const [loading, setLoading] = useState(true);
  // Padrão: mês anterior, cuja guia vence no dia 20 do mês atual.
  const [periodo, setPeriodo] = useState(() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; });
  const [gerando, setGerando] = useState(false);
  const [demo, setDemo] = useState<Guia | null>(null);
  const [anoDivida, setAnoDivida] = useState(String(new Date().getFullYear()));
  const [consultando, setConsultando] = useState(false);
  const [debitos, setDebitos] = useState<Debito[] | null>(null);
  const [baixando, setBaixando] = useState<string | null>(null);
  const [pagarGuia, setPagarGuia] = useState<Guia | null>(null);
  const [dataPagamento, setDataPagamento] = useState(hojeISO());
  const [manualOpen, setManualOpen] = useState(false);
  const [manual, setManual] = useState<Omit<Partial<Guia>, "valor"> & { valor?: number | string }>({ status: "Pendente" });

  useEffect(() => { document.title = "DAS | TOTAL MEI"; load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("guias_das").select(COLUNAS);
    setList(((data || []) as Guia[]).sort((a, b) => chaveCompetencia(b.competencia).localeCompare(chaveCompetencia(a.competencia))));
    setLoading(false);
  };

  const gerar = async () => {
    setGerando(true);
    try {
      const { data, error } = await supabase.functions.invoke("das-mei", { body: { acao: "gerar", periodo: periodo.replace("-", "") } });
      if (error || data?.error) throw new Error(await erroDaFuncao(data, error));
      const guia = data.guia as Guia;
      if (data.demonstracao) {
        setDemo(guia);
      } else {
        toast.success(`DAS de ${guia.competencia} gerado: ${formatCurrency(Number(guia.valor))}`);
        if (guia.pdf_base64) abrirPdf(guia.pdf_base64, `DAS-MEI-${guia.competencia.replace("/", "-")}.pdf`);
        load();
      }
    } catch (e) { toast.error((e as Error).message); } finally { setGerando(false); }
  };

  const consultarDivida = async () => {
    setConsultando(true);
    try {
      const { data, error } = await supabase.functions.invoke("das-mei", { body: { acao: "divida_ativa", ano: anoDivida } });
      if (error || data?.error) throw new Error(await erroDaFuncao(data, error));
      setDebitos(data.debitos || []);
      if (data.demonstracao) toast.info("Modo demonstração: dados simulados pela Receita.");
    } catch (e) { toast.error((e as Error).message); } finally { setConsultando(false); }
  };

  const baixar = async (g: Guia) => {
    if (!g.id) return;
    setBaixando(g.id);
    try {
      const { data, error } = await supabase.functions.invoke("das-mei", { body: { acao: "pdf", guia_id: g.id } });
      if (error || data?.error) throw new Error(await erroDaFuncao(data, error));
      abrirPdf(data.pdf, `DAS-MEI-${g.competencia.replace("/", "-")}.pdf`);
    } catch (e) { toast.error((e as Error).message); } finally { setBaixando(null); }
  };

  const confirmarPagamento = async () => {
    if (!pagarGuia?.id) return;
    const { error } = await supabase.from("guias_das").update({ status: "Paga", data_pagamento: dataPagamento }).eq("id", pagarGuia.id);
    if (error) return toast.error(error.message);
    toast.success("Pagamento registrado"); setPagarGuia(null); load();
  };

  const salvarManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const payload = { ...manual, valor: parseFloat(String(manual.valor).replace(",", ".")), user_id: user.id, origem: "manual" };
    const { error } = await supabase.from("guias_das").insert(payload as never);
    if (error) return toast.error(error.message);
    toast.success("Guia registrada"); setManualOpen(false); setManual({ status: "Pendente" }); load();
  };

  // Situação exibida: pendente com vencimento passado aparece como vencida.
  const situacao = (g: Guia) => (g.status === "Pendente" && g.data_vencimento < hojeISO() ? "Vencida" : g.status);
  const variante = (s: string) => (s === "Paga" ? "default" : s === "Vencida" ? "destructive" : s === "Parcelada" ? "secondary" : "outline") as "default" | "destructive" | "secondary" | "outline";

  const hoje = new Date();
  const proxVenc = new Date(hoje.getFullYear(), hoje.getMonth(), 20);
  if (hoje.getDate() > 20) proxVenc.setMonth(proxVenc.getMonth() + 1);
  const diasAteVenc = Math.ceil((proxVenc.getTime() - hoje.getTime()) / 86_400_000);
  const emAberto = list.filter((g) => situacao(g) === "Vencida");
  const anos = Array.from({ length: 6 }, (_, i) => String(hoje.getFullYear() - i));

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">DAS-MEI</h1>
          <p className="text-muted-foreground">Guia mensal gerada direto na Receita Federal (PGMEI)</p>
        </div>
        <Button variant="outline" onClick={() => setManualOpen(true)}><Plus className="w-4 h-4 mr-2" />Registrar guia manual</Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Landmark className="w-5 h-5 text-primary" />Gerar guia DAS</CardTitle>
            <CardDescription>Escolha o mês de competência. A guia vem da Receita com valor atualizado (multa e juros, se estiver em atraso) e o PDF para pagar no banco ou por Pix.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <Label>Competência</Label>
              <Input type="month" value={periodo} max={hojeISO().slice(0, 7)} onChange={(e) => setPeriodo(e.target.value)} />
            </div>
            <Button variant="hero" onClick={gerar} disabled={gerando || !periodo}>
              {gerando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Receipt className="w-4 h-4 mr-2" />}Gerar DAS
            </Button>
          </CardContent>
        </Card>

        <Card className={emAberto.length ? "border-destructive/40 bg-destructive/5" : "border-warning/40 bg-warning/5"}>
          <CardContent className="pt-6 flex items-start gap-3 text-sm">
            <AlertCircle className={`w-5 h-5 mt-0.5 shrink-0 ${emAberto.length ? "text-destructive" : "text-warning"}`} />
            <div>
              <p className="font-semibold">Próximo vencimento: {proxVenc.toLocaleDateString("pt-BR")} ({diasAteVenc > 0 ? `em ${diasAteVenc} dias` : "hoje"})</p>
              {emAberto.length > 0
                ? <p className="text-destructive">Você tem {emAberto.length} guia(s) vencida(s): {emAberto.map((g) => g.competencia).join(", ")}.</p>
                : <p className="text-muted-foreground">O DAS-MEI vence todo dia 20 do mês seguinte à competência.</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle>Histórico de guias</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
            list.length === 0 ? <p className="text-center text-muted-foreground py-8 flex flex-col items-center gap-2"><Receipt className="w-10 h-10 opacity-40" />Nenhuma guia ainda. Gere a primeira acima.</p> :
            <div className="space-y-2">
              {list.map((g) => {
                const s = situacao(g);
                return (
                  <div key={g.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/30">
                    <div>
                      <div className="font-medium">Competência {g.competencia} {g.origem === "receita" && <Badge variant="outline" className="ml-1">Receita Federal</Badge>}</div>
                      <p className="text-xs text-muted-foreground">
                        Vence em {dataBR(g.data_vencimento)}
                        {g.status === "Paga" && g.data_pagamento && <> • Paga em {dataBR(g.data_pagamento)}</>}
                        {(Number(g.valor_multa) > 0 || Number(g.valor_juros) > 0) && <> • inclui multa {formatCurrency(Number(g.valor_multa || 0))} e juros {formatCurrency(Number(g.valor_juros || 0))}</>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      <span className="font-semibold">{formatCurrency(Number(g.valor))}</span>
                      <Badge variant={variante(s)}>{s}</Badge>
                      {g.origem === "receita" && (
                        <Button size="sm" variant="ghost" onClick={() => baixar(g)} disabled={baixando === g.id}>
                          {baixando === g.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 mr-1" />}PDF
                        </Button>
                      )}
                      {g.status !== "Paga" && (
                        <Button size="sm" variant="ghost" onClick={() => { setPagarGuia(g); setDataPagamento(hojeISO()); }}><CheckCircle2 className="w-4 h-4 mr-1" />Paguei</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          }
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileSearch className="w-5 h-5 text-primary" />Débitos em dívida ativa</CardTitle>
          <CardDescription>Consulta na Receita se há DAS em atraso já enviados para a Dívida Ativa da União (PFN).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3 items-end">
            <div className="w-40">
              <Label>Ano</Label>
              <Select value={anoDivida} onValueChange={setAnoDivida}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{anos.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={consultarDivida} disabled={consultando}>{consultando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Consultar</Button>
          </div>
          {debitos !== null && (debitos.length === 0
            ? <p className="text-sm text-success flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />Nenhum débito em dívida ativa em {anoDivida}.</p>
            : (
              <div className="space-y-1">
                {debitos.map((d, i) => (
                  <div key={i} className="flex flex-wrap justify-between gap-2 text-sm p-2 rounded bg-destructive/5">
                    <span>{periodoBR(d.periodoApuracao)} • {d.tributo} ({d.enteFederado})</span>
                    <span className="font-semibold">{formatCurrency(Number(d.valor))} • {d.situacaoDebito.replace(/\s+/g, " ")}</span>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground pt-2">Débitos em dívida ativa não podem ser pagos pelo DAS comum. Use o serviço "Parcelamento e regularização de débitos".</p>
              </div>
            ))}
        </CardContent>
      </Card>

      <Dialog open={demo !== null} onOpenChange={(v) => !v && setDemo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modo demonstração</DialogTitle>
            <DialogDescription>
              A integração com a Receita está em modo de demonstração: a guia abaixo usa dados simulados da própria Receita e não foi salva.
              Quando as credenciais do Integra Contador (SERPRO) forem configuradas, as guias reais do seu CNPJ aparecerão aqui.
            </DialogDescription>
          </DialogHeader>
          {demo && (
            <div className="text-sm space-y-1">
              <p>Vencimento: <strong>{dataBR(demo.data_vencimento)}</strong></p>
              <p>Principal {formatCurrency(Number(demo.valor_principal || 0))} + multa {formatCurrency(Number(demo.valor_multa || 0))} + juros {formatCurrency(Number(demo.valor_juros || 0))} = <strong>{formatCurrency(Number(demo.valor))}</strong></p>
            </div>
          )}
          <DialogFooter>
            {demo?.pdf_base64 && <Button variant="outline" onClick={() => abrirPdf(demo.pdf_base64!, "DAS-MEI-demonstracao.pdf")}><Download className="w-4 h-4 mr-2" />Ver PDF de exemplo</Button>}
            <Button onClick={() => setDemo(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pagarGuia !== null} onOpenChange={(v) => !v && setPagarGuia(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar pagamento — {pagarGuia?.competencia}</DialogTitle></DialogHeader>
          <div><Label>Data do pagamento</Label><Input type="date" max={hojeISO()} value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPagarGuia(null)}>Cancelar</Button>
            <Button variant="hero" onClick={confirmarPagamento}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar guia manual</DialogTitle></DialogHeader>
          <form onSubmit={salvarManual} className="space-y-4">
            <div><Label>Competência (MM/AAAA) *</Label><Input placeholder="01/2026" pattern="\d{2}/\d{4}" value={manual.competencia || ""} onChange={(e) => setManual({ ...manual, competencia: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" value={manual.valor || ""} onChange={(e) => setManual({ ...manual, valor: e.target.value })} required /></div>
              <div><Label>Vencimento *</Label><Input type="date" value={manual.data_vencimento || ""} onChange={(e) => setManual({ ...manual, data_vencimento: e.target.value })} required /></div>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={manual.status} onValueChange={(v) => setManual({ ...manual, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Pendente", "Paga", "Parcelada"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {manual.status === "Paga" && <div><Label>Data de pagamento</Label><Input type="date" value={manual.data_pagamento || ""} onChange={(e) => setManual({ ...manual, data_pagamento: e.target.value })} /></div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setManualOpen(false)}>Cancelar</Button>
              <Button type="submit" variant="hero">Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default DAS;
