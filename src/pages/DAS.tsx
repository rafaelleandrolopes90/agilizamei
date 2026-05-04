import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Plus, Calculator, Loader2, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/validators";

const ATIVIDADES = [
  { l: "Comércio (ICMS) - 1,0%", inss: 75.90, taxa: 1, label: "ICMS" },
  { l: "Indústria (ICMS+IPI) - 1,5%", inss: 75.90, taxa: 1.5, label: "ICMS+IPI" },
  { l: "Serviços (ISS) - 5,0%", inss: 75.90, taxa: 5, label: "ISS" },
  { l: "Serviços (INSS) - 6,0%", inss: 75.90, taxa: 6, label: "INSS extra" },
];

const PGDAS_URL = "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/Identificacao";

const DAS = () => {
  const { user } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({ status: "Pendente" });
  const [calc, setCalc] = useState({ valor: "", atividade: 0 });

  useEffect(() => { document.title = "DAS | MEI PLUS 360"; load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("guias_das").select("*").order("data_vencimento", { ascending: false });
    setList(data || []); setLoading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const payload = { ...form, valor: parseFloat(String(form.valor).replace(",", ".")), user_id: user.id };
    const { error } = await supabase.from("guias_das").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Guia registrada"); setOpen(false); setForm({ status: "Pendente" }); load();
  };

  const ativo = ATIVIDADES[calc.atividade];
  const valorFat = parseFloat(String(calc.valor).replace(",", ".")) || 0;
  const tributo = valorFat * (ativo.taxa / 100);
  const totalDAS = ativo.inss + tributo;

  const statusVariant = (s: string): any => s === "Paga" ? "default" : s === "Vencida" ? "destructive" : s === "Parcelada" ? "secondary" : "outline";

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">DAS / PGDAS</h1>
          <p className="text-muted-foreground">Gere e acompanhe suas guias mensais</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />Registrar guia</Button>
          <Button variant="hero" asChild>
            <a href={PGDAS_URL} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4 mr-2" />Gerar guia DAS</a>
          </Button>
        </div>
      </div>

      <Card className="mb-6 bg-primary/5 border-primary/20">
        <CardContent className="pt-6 text-sm">
          Você será redirecionado para o portal oficial da Receita Federal (PGDAS-D). Tenha em mãos seu CNPJ e senha do Simples Nacional.
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Calculator className="w-5 h-5" />Calculadora DAS</CardTitle>
          <CardDescription>Estimativa simples baseada no faturamento do mês</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Faturamento do mês (R$)</Label>
              <Input type="number" step="0.01" value={calc.valor} onChange={e => setCalc({ ...calc, valor: e.target.value })} />
            </div>
            <div>
              <Label>Atividade</Label>
              <Select value={String(calc.atividade)} onValueChange={v => setCalc({ ...calc, atividade: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{ATIVIDADES.map((a, i) => <SelectItem key={i} value={String(i)}>{a.l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">INSS</p><p className="text-lg font-bold">{formatCurrency(ativo.inss)}</p></div>
            <div className="p-4 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">{ativo.label}</p><p className="text-lg font-bold">{formatCurrency(tributo)}</p></div>
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/30"><p className="text-xs text-muted-foreground">Total estimado</p><p className="text-lg font-bold text-primary">{formatCurrency(totalDAS)}</p></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Histórico de guias</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
            list.length === 0 ? <p className="text-center text-muted-foreground py-8 flex flex-col items-center gap-2"><Receipt className="w-10 h-10 opacity-40" />Nenhuma guia registrada</p> :
            <div className="space-y-2">
              {list.map(g => (
                <div key={g.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div>
                    <p className="font-medium">Competência {g.competencia}</p>
                    <p className="text-xs text-muted-foreground">Vence em {new Date(g.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatCurrency(Number(g.valor))}</span>
                    <Badge variant={statusVariant(g.status)}>{g.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          }
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar guia DAS</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div><Label>Competência (MM/AAAA) *</Label><Input placeholder="01/2026" value={form.competencia || ""} onChange={e => setForm({ ...form, competencia: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" value={form.valor || ""} onChange={e => setForm({ ...form, valor: e.target.value })} required /></div>
              <div><Label>Vencimento *</Label><Input type="date" value={form.data_vencimento || ""} onChange={e => setForm({ ...form, data_vencimento: e.target.value })} required /></div>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Pendente", "Paga", "Vencida", "Parcelada"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {form.status === "Paga" && <div><Label>Data de pagamento</Label><Input type="date" value={form.data_pagamento || ""} onChange={e => setForm({ ...form, data_pagamento: e.target.value })} /></div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default DAS;
