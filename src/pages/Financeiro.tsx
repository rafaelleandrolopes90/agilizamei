import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatsCard from "@/components/dashboard/StatsCard";
import { Plus, ArrowDownLeft, ArrowUpRight, TrendingUp, TrendingDown, Wallet, FileDown, Edit, Trash2, Loader2, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/validators";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const CAT_RECEITA = ["Prestação de Serviço", "Venda de Produto", "Comissão", "Aluguel", "Outros"];
const CAT_DESPESA = ["Aluguel", "Material de Escritório", "Transporte", "Alimentação", "Equipamentos", "Software/Assinatura", "Marketing", "Impostos/Taxas", "Salários", "Energia/Água/Internet", "Outros"];
const PAG = ["Dinheiro", "PIX", "Cartão de Crédito", "Cartão de Débito", "Transferência", "Boleto"];
const COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))", "#8b5cf6", "#ec4899", "#06b6d4", "#f59e0b", "#10b981", "#6b7280"];

const todayISO = () => new Date().toISOString().slice(0, 10);

const LIMITE_MEI = 81000;

const Financeiro = () => {
  const { user } = useAuth();
  const [receitas, setReceitas] = useState<any[]>([]);
  const [despesas, setDespesas] = useState<any[]>([]);
  const [faturamentoNF, setFaturamentoNF] = useState(0);
  
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<null | "receita" | "despesa">(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => { document.title = "Financeiro | TOTAL MEI"; load(); }, []);

  const load = async () => {
    setLoading(true);
    const ano = new Date().getFullYear();
    const [r, d, nfs] = await Promise.all([
      supabase.from("receitas").select("*").order("data", { ascending: false }),
      supabase.from("despesas").select("*").order("data", { ascending: false }),
      supabase.from("notas_fiscais").select("valor")
        .gte("data_emissao", `${ano}-01-01`).lte("data_emissao", `${ano}-12-31`).eq("status", "Emitida"),
    ]);
    setReceitas(r.data || []); setDespesas(d.data || []);
    setFaturamentoNF((nfs.data || []).reduce((s, x) => s + Number(x.valor), 0));
    setLoading(false);
  };

  const openNew = (tipo: "receita" | "despesa") => {
    setForm({ data: todayISO(), descricao: "", categoria: "", valor: "", forma_pagamento: "" });
    setEditId(null); setOpen(tipo);
  };
  const openEdit = (tipo: "receita" | "despesa", item: any) => {
    setForm({ ...item, valor: String(item.valor) }); setEditId(item.id); setOpen(tipo);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !open) return;
    setSaving(true);
    const table = open === "receita" ? "receitas" : "despesas";
    const payload: any = { ...form, valor: parseFloat(String(form.valor).replace(",", ".")), user_id: user.id };
    delete payload.id; delete payload.created_at; delete payload.updated_at;
    delete payload.cliente_id; delete payload.cliente_nome;
    const { error } = editId
      ? await supabase.from(table).update(payload).eq("id", editId)
      : await supabase.from(table).insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Salvo com sucesso");
    setOpen(null); load();
  };

  const remove = async (tipo: "receita" | "despesa", id: string) => {
    const { error } = await supabase.from(tipo === "receita" ? "receitas" : "despesas").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Excluído"); load();
  };

  const now = new Date();
  const mes = now.getMonth(), ano = now.getFullYear();
  const inMes = (d: string) => { const dt = new Date(d + "T00:00:00"); return dt.getMonth() === mes && dt.getFullYear() === ano; };
  const totalReceitasMes = receitas.filter(r => inMes(r.data)).reduce((s, r) => s + Number(r.valor), 0);
  const totalDespesasMes = despesas.filter(r => inMes(r.data)).reduce((s, r) => s + Number(r.valor), 0);
  const saldo = totalReceitasMes - totalDespesasMes;
  const alertaDespesa = totalReceitasMes > 0 && (totalDespesasMes / totalReceitasMes) >= 0.8;

  // últimos 6 meses
  const meses6 = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(ano, mes - (5 - i), 1);
    const m = d.getMonth(), a = d.getFullYear();
    const rec = receitas.filter(r => { const dt = new Date(r.data + "T00:00:00"); return dt.getMonth() === m && dt.getFullYear() === a; }).reduce((s, x) => s + Number(x.valor), 0);
    const des = despesas.filter(r => { const dt = new Date(r.data + "T00:00:00"); return dt.getMonth() === m && dt.getFullYear() === a; }).reduce((s, x) => s + Number(x.valor), 0);
    return { mes: d.toLocaleDateString("pt-BR", { month: "short" }), Receitas: rec, Despesas: des };
  });

  const pizzaCat = CAT_DESPESA.map(cat => ({
    name: cat, value: despesas.filter(d => d.categoria === cat).reduce((s, x) => s + Number(x.valor), 0),
  })).filter(x => x.value > 0);

  const gerarPDF = () => {
    const doc = new jsPDF();
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 25, "F");
    doc.setTextColor(255); doc.setFontSize(18); doc.text("TOTAL MEI", 14, 16);
    doc.setFontSize(10); doc.text("Relatório Financeiro", 14, 22);
    doc.setTextColor(0); doc.setFontSize(11);
    doc.text(`Período: ${now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}`, 14, 35);
    doc.text(`Gerado em: ${new Date().toLocaleString("pt-BR")}`, 14, 41);

    doc.setFontSize(13); doc.text("Resumo do mês", 14, 52);
    autoTable(doc, {
      startY: 56,
      body: [
        ["Total Receitas", formatCurrency(totalReceitasMes)],
        ["Total Despesas", formatCurrency(totalDespesasMes)],
        ["Saldo", formatCurrency(saldo)],
      ],
      theme: "grid",
    });

    let y = (doc as any).lastAutoTable.finalY + 8;
    doc.setFontSize(13); doc.text("Receitas", 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [["Data", "Descrição", "Categoria", "Pagamento", "Valor"]],
      body: receitas.filter(r => inMes(r.data)).map(r => [
        new Date(r.data + "T00:00:00").toLocaleDateString("pt-BR"),
        r.descricao, r.categoria, r.forma_pagamento || "-", formatCurrency(Number(r.valor)),
      ]),
      headStyles: { fillColor: [16, 185, 129] },
    });

    y = (doc as any).lastAutoTable.finalY + 8;
    doc.setFontSize(13); doc.text("Despesas", 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [["Data", "Descrição", "Categoria", "Pagamento", "Valor"]],
      body: despesas.filter(r => inMes(r.data)).map(r => [
        new Date(r.data + "T00:00:00").toLocaleDateString("pt-BR"),
        r.descricao, r.categoria, r.forma_pagamento || "-", formatCurrency(Number(r.valor)),
      ]),
      headStyles: { fillColor: [220, 38, 38] },
    });

    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      doc.setFontSize(8); doc.setTextColor(120);
      doc.text(`Gerado pelo TOTAL MEI - Página ${i}/${pages}`, 14, 290);
    }
    doc.save(`relatorio-total-mei-${ano}-${String(mes + 1).padStart(2, "0")}.pdf`);
    toast.success("PDF gerado!");
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Financeiro</h1>
          <p className="text-muted-foreground">Receitas, despesas e relatórios</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={gerarPDF}><FileDown className="w-4 h-4 mr-2" />PDF</Button>
          <Button variant="outline" onClick={() => openNew("despesa")}><ArrowUpRight className="w-4 h-4 mr-2" />Despesa</Button>
          <Button variant="hero" onClick={() => openNew("receita")}><ArrowDownLeft className="w-4 h-4 mr-2" />Receita</Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <StatsCard title="Receitas (mês)" value={formatCurrency(totalReceitasMes)} icon={TrendingUp} variant="success" />
        <StatsCard title="Despesas (mês)" value={formatCurrency(totalDespesasMes)} icon={TrendingDown} variant="destructive" />
        <StatsCard title="Saldo" value={formatCurrency(saldo)} icon={Wallet} variant={saldo >= 0 ? "default" : "warning"} />
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Limite Anual MEI ({new Date().getFullYear()})</CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const pct = (faturamentoNF / LIMITE_MEI) * 100;
            return <>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold">{formatCurrency(faturamentoNF)} de {formatCurrency(LIMITE_MEI)}</span>
                <span className={pct >= 90 ? "text-destructive font-bold" : pct >= 75 ? "text-warning font-semibold" : "text-muted-foreground"}>
                  {pct.toFixed(1)}% utilizado
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
                <div className={`h-full transition-all ${pct >= 90 ? "bg-destructive" : pct >= 75 ? "bg-warning" : "bg-success"}`} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <p className="text-xs text-muted-foreground mt-2">Baseado em Notas Fiscais emitidas no ano. Limite anual MEI: R$ 81.000,00.</p>
            </>;
          })()}
        </CardContent>
      </Card>

      {alertaDespesa && (
        <Card className="mb-6 border-warning/50 bg-warning/5">
          <CardContent className="pt-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-warning" />
            <p>Atenção: suas despesas representam mais de 80% das receitas deste mês.</p>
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
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} formatter={(v: any) => formatCurrency(Number(v))} />
                <Legend />
                <Bar dataKey="Receitas" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Despesas" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Despesas por categoria</CardTitle></CardHeader>
          <CardContent>
            {pizzaCat.length === 0 ? <p className="text-center text-muted-foreground py-12">Sem despesas</p> :
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={pizzaCat} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90}>
                    {pizzaCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            }
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="receitas">
        <TabsList><TabsTrigger value="receitas">Receitas</TabsTrigger><TabsTrigger value="despesas">Despesas</TabsTrigger></TabsList>

        {(["receitas", "despesas"] as const).map(tipo => {
          const items = tipo === "receitas" ? receitas : despesas;
          const tipoSing = tipo === "receitas" ? "receita" as const : "despesa" as const;
          return (
            <TabsContent key={tipo} value={tipo}>
              <Card>
                <CardContent className="pt-6">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
                    items.length === 0 ? <p className="text-center text-muted-foreground py-8">Nenhum lançamento</p> :
                    <div className="space-y-2">
                      {items.map(it => (
                        <div key={it.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50">
                          <div>
                            <p className="font-medium">{it.descricao}</p>
                            <p className="text-xs text-muted-foreground">{new Date(it.data + "T00:00:00").toLocaleDateString("pt-BR")} • {it.categoria}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={tipo === "receitas" ? "text-success font-semibold" : "text-destructive font-semibold"}>
                              {tipo === "receitas" ? "+" : "-"}{formatCurrency(Number(it.valor))}
                            </span>
                            <Button size="icon" variant="ghost" onClick={() => openEdit(tipoSing, it)}><Edit className="w-4 h-4" /></Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild><Button size="icon" variant="ghost" className="text-destructive"><Trash2 className="w-4 h-4" /></Button></AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader><AlertDialogTitle>Excluir?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
                                <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => remove(tipoSing, it.id)}>Excluir</AlertDialogAction></AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>
                  }
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>

      <Dialog open={open !== null} onOpenChange={v => !v && setOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? "Editar" : "Nova"} {open}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Data *</Label><Input type="date" value={form.data || ""} onChange={e => setForm({ ...form, data: e.target.value })} required /></div>
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" value={form.valor || ""} onChange={e => setForm({ ...form, valor: e.target.value })} required /></div>
            </div>
            <div><Label>Descrição *</Label><Input value={form.descricao || ""} onChange={e => setForm({ ...form, descricao: e.target.value })} required /></div>
            <div>
              <Label>Categoria *</Label>
              <Select value={form.categoria || ""} onValueChange={v => setForm({ ...form, categoria: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{(open === "receita" ? CAT_RECEITA : CAT_DESPESA).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>{open === "receita" ? "Forma de Recebimento" : "Forma de Pagamento"}</Label>
              <Select value={form.forma_pagamento || ""} onValueChange={v => setForm({ ...form, forma_pagamento: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{PAG.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Observações</Label><Textarea value={form.observacoes || ""} onChange={e => setForm({ ...form, observacoes: e.target.value })} /></div>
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
