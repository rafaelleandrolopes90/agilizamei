import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import StatsCard from "@/components/dashboard/StatsCard";
import { ArrowDownLeft, ArrowUpRight, TrendingUp, TrendingDown, Wallet, FileDown, Edit, Trash2, Loader2, AlertTriangle, ChevronLeft, ChevronRight, Search, FileText, CalendarRange } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency, maskCNPJ } from "@/lib/validators";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Categorias de receita usadas também no Relatório Mensal de Receitas Brutas do MEI.
const CAT_COMERCIO = "Venda de Produto";
const CAT_INDUSTRIA = "Venda de Produto Fabricado";
const CAT_SERVICOS = ["Prestação de Serviço", "Comissão"];
const CAT_RECEITA = ["Prestação de Serviço", CAT_COMERCIO, CAT_INDUSTRIA, "Comissão", "Aluguel", "Outros"];
const CAT_DESPESA = ["Aluguel", "Material de Escritório", "Mercadorias para Revenda", "Transporte", "Alimentação", "Equipamentos", "Software/Assinatura", "Marketing", "Impostos/Taxas", "Salários", "Energia/Água/Internet", "Outros"];
const PAG = ["Dinheiro", "PIX", "Cartão de Crédito", "Cartão de Débito", "Transferência", "Boleto"];
const COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))", "#8b5cf6", "#ec4899", "#06b6d4", "#f59e0b", "#10b981", "#6b7280", "#a3a3a3"];
const LIMITE_MEI = 81000;

interface Lancamento {
  id: string;
  data: string;
  descricao: string;
  categoria: string;
  valor: number;
  forma_pagamento?: string | null;
  observacoes?: string | null;
  com_nota_fiscal?: boolean | null;
  nota_fiscal_id?: string | null;
}
type Tipo = "receita" | "despesa";

/** Data local (evita o bug do toISOString em UTC à noite no Brasil). */
const hojeISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const chaveMes = (ano: number, mes: number) => `${ano}-${String(mes + 1).padStart(2, "0")}`;
const nomeMes = (ano: number, mes: number, estilo: "long" | "short" = "long") =>
  new Date(ano, mes, 1).toLocaleDateString("pt-BR", { month: estilo, year: "numeric" });
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const soma = (l: Lancamento[]) => l.reduce((s, x) => s + Number(x.valor), 0);

const Financeiro = () => {
  const { user } = useAuth();
  const [receitas, setReceitas] = useState<Lancamento[]>([]);
  const [despesas, setDespesas] = useState<Lancamento[]>([]);
  const [notasAno, setNotasAno] = useState(0);
  const [empresa, setEmpresa] = useState<{ cnpj?: string; nome_empresarial?: string }>({});
  const [loading, setLoading] = useState(true);

  const hoje = new Date();
  const [ano, setAno] = useState(hoje.getFullYear());
  const [mes, setMes] = useState(hoje.getMonth());
  const [busca, setBusca] = useState("");
  const [filtroCat, setFiltroCat] = useState("todas");

  const [open, setOpen] = useState<Tipo | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Omit<Partial<Lancamento>, "valor"> & { valor?: number | string }>({});

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = "Financeiro | TOTAL MEI"; load(); }, [user]);

  const load = async () => {
    setLoading(true);
    const [r, d, p] = await Promise.all([
      supabase.from("receitas").select("*").order("data", { ascending: false }),
      supabase.from("despesas").select("*").order("data", { ascending: false }),
      user ? supabase.from("profiles").select("cnpj, nome_empresarial").eq("id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    setReceitas((r.data || []) as Lancamento[]);
    setDespesas((d.data || []) as Lancamento[]);
    if (p.data) setEmpresa(p.data);
    setLoading(false);
  };

  // Notas emitidas no ano exibido (para o limite do MEI).
  useEffect(() => {
    supabase.from("notas_fiscais").select("valor")
      .gte("data_emissao", `${ano}-01-01`).lte("data_emissao", `${ano}-12-31`).eq("status", "Emitida")
      .then(({ data }) => setNotasAno((data || []).reduce((s, x) => s + Number(x.valor), 0)));
  }, [ano]);

  const mudarMes = (delta: number) => {
    const d = new Date(ano, mes + delta, 1);
    setAno(d.getFullYear()); setMes(d.getMonth());
  };
  const ehMesAtual = ano === hoje.getFullYear() && mes === hoje.getMonth();

  const k = chaveMes(ano, mes);
  const doMes = (l: Lancamento[]) => l.filter((x) => x.data.startsWith(k));
  const doAno = (l: Lancamento[]) => l.filter((x) => x.data.startsWith(`${ano}-`));
  const recMes = doMes(receitas), desMes = doMes(despesas);
  const totalRecMes = soma(recMes), totalDesMes = soma(desMes), saldo = totalRecMes - totalDesMes;
  const totalRecAno = soma(doAno(receitas)), totalDesAno = soma(doAno(despesas));
  const alertaDespesa = totalRecMes > 0 && totalDesMes / totalRecMes >= 0.8;

  // Limite do MEI: receita bruta do ano. Notas emitidas pelo app já viram receita automaticamente;
  // usa o maior dos dois valores para não contar a mesma venda duas vezes.
  const faturamentoAno = Math.max(totalRecAno, notasAno);
  const pct = (faturamentoAno / LIMITE_MEI) * 100;

  const meses6 = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(ano, mes - (5 - i), 1);
    const kk = chaveMes(d.getFullYear(), d.getMonth());
    return {
      mes: d.toLocaleDateString("pt-BR", { month: "short" }),
      Receitas: soma(receitas.filter((x) => x.data.startsWith(kk))),
      Despesas: soma(despesas.filter((x) => x.data.startsWith(kk))),
    };
  });
  const pizzaCat = CAT_DESPESA.map((cat) => ({ name: cat, value: soma(desMes.filter((d) => d.categoria === cat)) })).filter((x) => x.value > 0);

  const filtrar = (l: Lancamento[]) => {
    const t = busca.trim().toLowerCase();
    return l.filter((x) => (filtroCat === "todas" || x.categoria === filtroCat) && (!t || x.descricao.toLowerCase().includes(t) || (x.observacoes || "").toLowerCase().includes(t)));
  };

  const openNew = (tipo: Tipo) => {
    const data = ehMesAtual ? hojeISO() : `${k}-01`;
    setForm({ data, descricao: "", categoria: "", valor: "", forma_pagamento: "", com_nota_fiscal: false });
    setEditId(null); setOpen(tipo);
  };
  const openEdit = (tipo: Tipo, item: Lancamento) => { setForm({ ...item, valor: String(item.valor) }); setEditId(item.id); setOpen(tipo); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !open) return;
    if (!form.categoria) return toast.error("Escolha uma categoria");
    setSaving(true);
    const table = open === "receita" ? "receitas" : "despesas";
    const payload: Record<string, unknown> = {
      data: form.data, descricao: form.descricao, categoria: form.categoria,
      valor: parseFloat(String(form.valor).replace(",", ".")),
      forma_pagamento: form.forma_pagamento || null, observacoes: form.observacoes || null, user_id: user.id,
      ...(open === "receita" ? { com_nota_fiscal: !!form.com_nota_fiscal } : {}),
    };
    const { error } = editId
      ? await supabase.from(table).update(payload as never).eq("id", editId)
      : await supabase.from(table).insert(payload as never);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Salvo com sucesso");
    setOpen(null); load();
  };

  const remove = async (tipo: Tipo, id: string) => {
    const { error } = await supabase.from(tipo === "receita" ? "receitas" : "despesas").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Excluído"); load();
  };

  // ---------- PDFs ----------
  const cabecalho = (doc: jsPDF, titulo: string) => {
    doc.setFillColor(37, 99, 235); doc.rect(0, 0, 210, 25, "F");
    doc.setTextColor(255); doc.setFontSize(18); doc.text("TOTAL MEI", 14, 16);
    doc.setFontSize(10); doc.text(titulo, 14, 22);
    doc.setTextColor(0); doc.setFontSize(10);
    doc.text(`${empresa.nome_empresarial || ""}  •  CNPJ ${empresa.cnpj ? maskCNPJ(empresa.cnpj) : "-"}`, 14, 33);
    doc.text(`Período: ${nomeMes(ano, mes)}   •   Gerado em ${new Date().toLocaleString("pt-BR")}`, 14, 39);
  };
  const rodape = (doc: jsPDF) => {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text(`Gerado pelo TOTAL MEI - Página ${i}/${n}`, 14, 290); }
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ultimoY = (doc: jsPDF) => (doc as any).lastAutoTable.finalY as number;

  const gerarPDF = () => {
    const doc = new jsPDF();
    cabecalho(doc, "Relatório financeiro mensal");
    autoTable(doc, { startY: 45, body: [["Total de receitas", formatCurrency(totalRecMes)], ["Total de despesas", formatCurrency(totalDesMes)], ["Saldo do mês", formatCurrency(saldo)]], theme: "grid" });
    const linhas = (l: Lancamento[]) => l.map((r) => [new Date(r.data + "T00:00:00").toLocaleDateString("pt-BR"), r.descricao, r.categoria, r.forma_pagamento || "-", formatCurrency(Number(r.valor))]);
    let y = ultimoY(doc) + 8;
    doc.setFontSize(13); doc.text("Receitas", 14, y);
    autoTable(doc, { startY: y + 4, head: [["Data", "Descrição", "Categoria", "Pagamento", "Valor"]], body: linhas(recMes), headStyles: { fillColor: [16, 185, 129] } });
    y = ultimoY(doc) + 8;
    doc.setFontSize(13); doc.text("Despesas", 14, y);
    autoTable(doc, { startY: y + 4, head: [["Data", "Descrição", "Categoria", "Pagamento", "Valor"]], body: linhas(desMes), headStyles: { fillColor: [220, 38, 38] } });
    rodape(doc);
    doc.save(`relatorio-financeiro-${k}.pdf`);
    toast.success("PDF gerado!");
  };

  /** Modelo oficial do Relatório Mensal das Receitas Brutas (Resolução CGSN nº 140/2018, Anexo X). */
  const gerarRelatorioReceitasBrutas = () => {
    const somaCat = (cats: string[], comNF: boolean) => soma(recMes.filter((r) => cats.includes(r.categoria) && !!r.com_nota_fiscal === comNF));
    const blocos: [string, string[]][] = [["I – Revenda de mercadorias (comércio)", [CAT_COMERCIO]], ["II – Venda de produtos industrializados (indústria)", [CAT_INDUSTRIA]], ["III – Prestação de serviços", CAT_SERVICOS]];
    const doc = new jsPDF();
    cabecalho(doc, "Relatório Mensal das Receitas Brutas");
    const body: (string | { content: string; styles: object })[][] = [];
    let total = 0;
    for (const [titulo, cats] of blocos) {
      const sem = somaCat(cats, false), com = somaCat(cats, true);
      total += sem + com;
      body.push([{ content: titulo, styles: { fontStyle: "bold", fillColor: [241, 245, 249] } }, { content: "", styles: { fillColor: [241, 245, 249] } }]);
      body.push(["Receita com dispensa de emissão de documento fiscal", formatCurrency(sem)]);
      body.push(["Receita com documento fiscal emitido", formatCurrency(com)]);
      body.push([{ content: "Total", styles: { fontStyle: "bold" } }, { content: formatCurrency(sem + com), styles: { fontStyle: "bold" } }]);
    }
    body.push([{ content: "IV – TOTAL GERAL DAS RECEITAS BRUTAS NO MÊS (I + II + III)", styles: { fontStyle: "bold" } }, { content: formatCurrency(total), styles: { fontStyle: "bold" } }]);
    autoTable(doc, { startY: 45, head: [["Receitas brutas mensais", "Valor"]], body, theme: "grid", columnStyles: { 1: { halign: "right", cellWidth: 45 } } });
    const outras = soma(recMes.filter((r) => ![CAT_COMERCIO, CAT_INDUSTRIA, ...CAT_SERVICOS].includes(r.categoria)));
    let y = ultimoY(doc) + 8;
    doc.setFontSize(9);
    if (outras > 0) { doc.text(`Obs.: ${formatCurrency(outras)} em outras receitas (aluguel, outros) não entram neste relatório.`, 14, y); y += 6; }
    doc.text("Anexar a este relatório os documentos fiscais de compras e vendas do mês.", 14, y);
    doc.text("LOCAL E DATA: ____________________________________________", 14, y + 18);
    doc.text("ASSINATURA DO EMPRESÁRIO: _________________________________", 14, y + 30);
    rodape(doc);
    doc.save(`receitas-brutas-${k}.pdf`);
    toast.success("Relatório de receitas brutas gerado!");
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Financeiro</h1>
          <p className="text-muted-foreground">Receitas, despesas e relatórios do MEI</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => openNew("despesa")}><ArrowUpRight className="w-4 h-4 mr-2" />Despesa</Button>
          <Button variant="hero" onClick={() => openNew("receita")}><ArrowDownLeft className="w-4 h-4 mr-2" />Receita</Button>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="outline" onClick={() => mudarMes(-1)} aria-label="Mês anterior"><ChevronLeft className="w-4 h-4" /></Button>
            <div className="min-w-44 text-center">
              <p className="font-semibold flex items-center justify-center gap-2"><CalendarRange className="w-4 h-4 text-primary" />{maiuscula(nomeMes(ano, mes))}</p>
              {!ehMesAtual && <button className="text-xs text-primary underline" onClick={() => { setAno(hoje.getFullYear()); setMes(hoje.getMonth()); }}>voltar para o mês atual</button>}
            </div>
            <Button size="icon" variant="outline" onClick={() => mudarMes(1)} disabled={ehMesAtual} aria-label="Próximo mês"><ChevronRight className="w-4 h-4" /></Button>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={gerarPDF}><FileDown className="w-4 h-4 mr-2" />Relatório do mês</Button>
            <Button variant="outline" onClick={gerarRelatorioReceitasBrutas}><FileText className="w-4 h-4 mr-2" />Receitas brutas (MEI)</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatsCard title="Receitas do mês" value={formatCurrency(totalRecMes)} icon={TrendingUp} variant="success" />
        <StatsCard title="Despesas do mês" value={formatCurrency(totalDesMes)} icon={TrendingDown} variant="destructive" />
        <StatsCard title="Saldo do mês" value={formatCurrency(saldo)} icon={Wallet} variant={saldo >= 0 ? "default" : "warning"} />
        <StatsCard title={`Lucro em ${ano}`} value={formatCurrency(totalRecAno - totalDesAno)} icon={CalendarRange} variant="default" />
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle>Limite anual do MEI ({ano})</CardTitle></CardHeader>
        <CardContent>
          <div className="flex justify-between text-sm mb-2 gap-2 flex-wrap">
            <span className="font-semibold">{formatCurrency(faturamentoAno)} de {formatCurrency(LIMITE_MEI)}</span>
            <span className={pct >= 90 ? "text-destructive font-bold" : pct >= 75 ? "text-warning font-semibold" : "text-muted-foreground"}>{pct.toFixed(1)}% utilizado</span>
          </div>
          <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
            <div className={`h-full transition-all ${pct >= 90 ? "bg-destructive" : pct >= 75 ? "bg-warning" : "bg-success"}`} style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Receitas lançadas no ano: {formatCurrency(totalRecAno)} • Notas fiscais emitidas: {formatCurrency(notasAno)}.
            {faturamentoAno < LIMITE_MEI && <> Ainda pode faturar {formatCurrency(LIMITE_MEI - faturamentoAno)} este ano.</>}
          </p>
          {pct >= 100 && <p className="text-sm text-destructive mt-2 font-medium">Você ultrapassou o limite do MEI. Procure o serviço de desenquadramento para evitar multas.</p>}
        </CardContent>
      </Card>

      {alertaDespesa && (
        <Card className="mb-6 border-warning/50 bg-warning/5">
          <CardContent className="pt-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-warning shrink-0" />
            <p>Atenção: as despesas representam {((totalDesMes / totalRecMes) * 100).toFixed(0)}% das receitas deste mês.</p>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader><CardTitle>Receitas x Despesas (6 meses)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={meses6}>
                <XAxis dataKey="mes" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} formatter={(v: number) => formatCurrency(Number(v))} />
                <Legend />
                <Bar dataKey="Receitas" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Despesas" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Despesas por categoria ({nomeMes(ano, mes, "short")})</CardTitle></CardHeader>
          <CardContent>
            {pizzaCat.length === 0 ? <p className="text-center text-muted-foreground py-12">Sem despesas neste mês</p> :
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={pizzaCat} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90}>
                    {pizzaCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(Number(v))} />
                </PieChart>
              </ResponsiveContainer>}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="receitas" onValueChange={() => setFiltroCat("todas")}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList><TabsTrigger value="receitas">Receitas ({recMes.length})</TabsTrigger><TabsTrigger value="despesas">Despesas ({desMes.length})</TabsTrigger></TabsList>
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Buscar lançamento" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
        </div>

        {(["receitas", "despesas"] as const).map((aba) => {
          const tipo: Tipo = aba === "receitas" ? "receita" : "despesa";
          const itens = filtrar(aba === "receitas" ? recMes : desMes);
          const cats = aba === "receitas" ? CAT_RECEITA : CAT_DESPESA;
          return (
            <TabsContent key={aba} value={aba}>
              <Card>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Select value={filtroCat} onValueChange={setFiltroCat}>
                      <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas as categorias</SelectItem>
                        {cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-muted-foreground">Total exibido: <strong className={aba === "receitas" ? "text-success" : "text-destructive"}>{formatCurrency(soma(itens))}</strong></span>
                  </div>
                  {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
                    itens.length === 0 ? <p className="text-center text-muted-foreground py-8">Nenhum lançamento em {nomeMes(ano, mes)}</p> :
                    <div className="space-y-2">
                      {itens.map((it) => (
                        <div key={it.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg hover:bg-muted/50">
                          <div>
                            <p className="font-medium">{it.descricao}</p>
                            <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1">
                              {new Date(it.data + "T00:00:00").toLocaleDateString("pt-BR")} • {it.categoria}{it.forma_pagamento && <> • {it.forma_pagamento}</>}
                              {it.com_nota_fiscal && <Badge variant="outline" className="ml-1 text-[10px]">com nota fiscal</Badge>}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 self-end sm:self-auto">
                            <span className={`font-semibold mr-1 ${aba === "receitas" ? "text-success" : "text-destructive"}`}>{aba === "receitas" ? "+" : "-"}{formatCurrency(Number(it.valor))}</span>
                            <Button size="icon" variant="ghost" onClick={() => openEdit(tipo, it)} aria-label="Editar"><Edit className="w-4 h-4" /></Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild><Button size="icon" variant="ghost" className="text-destructive" aria-label="Excluir"><Trash2 className="w-4 h-4" /></Button></AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader><AlertDialogTitle>Excluir lançamento?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
                                <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => remove(tipo, it.id)}>Excluir</AlertDialogAction></AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>}
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>

      <Dialog open={open !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? "Editar" : "Nova"} {open}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Data *</Label><Input type="date" value={form.data || ""} onChange={(e) => setForm({ ...form, data: e.target.value })} required /></div>
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" min="0.01" value={form.valor || ""} onChange={(e) => setForm({ ...form, valor: e.target.value })} required /></div>
            </div>
            <div><Label>Descrição *</Label><Input value={form.descricao || ""} onChange={(e) => setForm({ ...form, descricao: e.target.value })} required /></div>
            <div>
              <Label>Categoria *</Label>
              <Select value={form.categoria || ""} onValueChange={(v) => setForm({ ...form, categoria: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{(open === "receita" ? CAT_RECEITA : CAT_DESPESA).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>{open === "receita" ? "Forma de recebimento" : "Forma de pagamento"}</Label>
              <Select value={form.forma_pagamento || ""} onValueChange={(v) => setForm({ ...form, forma_pagamento: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{PAG.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {open === "receita" && (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={!!form.com_nota_fiscal} disabled={!!form.nota_fiscal_id} onCheckedChange={(v) => setForm({ ...form, com_nota_fiscal: v === true })} />
                Emiti nota fiscal para esta receita
              </label>
            )}
            <div><Label>Observações</Label><Textarea value={form.observacoes || ""} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(null)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Financeiro;
