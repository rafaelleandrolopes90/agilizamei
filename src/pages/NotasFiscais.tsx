import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Plus, Loader2, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency, maskCpfCnpj } from "@/lib/validators";

const NFSE_URL = "https://www.nfse.gov.br/EmissorNacional/Login";

const NotasFiscais = () => {
  const { user } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({ status: "Emitida", data_emissao: new Date().toISOString().slice(0, 10) });
  const [criarReceita, setCriarReceita] = useState(true);

  useEffect(() => { document.title = "Notas Fiscais | MEI PLUS 360"; load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("notas_fiscais").select("*").order("data_emissao", { ascending: false });
    setList(data || []); setLoading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const valor = parseFloat(String(form.valor).replace(",", "."));
    const payload = { ...form, valor, user_id: user.id };
    const { error } = await supabase.from("notas_fiscais").insert(payload);
    if (error) { setSaving(false); return toast.error(error.message); }
    if (criarReceita && form.status === "Emitida") {
      await supabase.from("receitas").insert({
        user_id: user.id, data: form.data_emissao,
        descricao: `NF ${form.numero_nf} - ${form.descricao_servico}`.slice(0, 200),
        categoria: "Prestação de Serviço", valor, cliente_nome: form.tomador,
      });
    }
    setSaving(false);
    toast.success("Nota fiscal registrada"); setOpen(false);
    setForm({ status: "Emitida", data_emissao: new Date().toISOString().slice(0, 10) });
    load();
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Notas Fiscais</h1>
          <p className="text-muted-foreground">Emita e organize suas NFs</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />Registrar NF</Button>
          <Button variant="hero" asChild><a href={NFSE_URL} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4 mr-2" />Emitir NFS-e</a></Button>
        </div>
      </div>

      <Card className="mb-6 bg-primary/5 border-primary/20">
        <CardContent className="pt-6 text-sm">
          Você será redirecionado para o Emissor Nacional NFS-e do governo federal. Tenha em mãos seus dados de acesso (CPF/CNPJ e senha).
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Histórico de notas</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
            list.length === 0 ? <p className="text-center text-muted-foreground py-8 flex flex-col items-center gap-2"><FileText className="w-10 h-10 opacity-40" />Nenhuma NF registrada</p> :
            <div className="space-y-2">
              {list.map(n => (
                <div key={n.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div>
                    <p className="font-medium">NF {n.numero_nf} • {n.tomador}</p>
                    <p className="text-xs text-muted-foreground">{new Date(n.data_emissao + "T00:00:00").toLocaleDateString("pt-BR")} • {n.descricao_servico}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatCurrency(Number(n.valor))}</span>
                    <Badge variant={n.status === "Emitida" ? "default" : n.status === "Cancelada" ? "destructive" : "secondary"}>{n.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          }
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Registrar nota fiscal</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Número da NF *</Label><Input value={form.numero_nf || ""} onChange={e => setForm({ ...form, numero_nf: e.target.value })} required /></div>
              <div><Label>Data de emissão *</Label><Input type="date" value={form.data_emissao || ""} onChange={e => setForm({ ...form, data_emissao: e.target.value })} required /></div>
            </div>
            <div><Label>Tomador *</Label><Input value={form.tomador || ""} onChange={e => setForm({ ...form, tomador: e.target.value })} required /></div>
            <div><Label>CNPJ/CPF do tomador</Label><Input value={form.cnpj_cpf_tomador || ""} onChange={e => setForm({ ...form, cnpj_cpf_tomador: maskCpfCnpj(e.target.value) })} /></div>
            <div><Label>Descrição do serviço *</Label><Textarea value={form.descricao_servico || ""} onChange={e => setForm({ ...form, descricao_servico: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" value={form.valor || ""} onChange={e => setForm({ ...form, valor: e.target.value })} required /></div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Emitida", "Cancelada", "Aguardando Aprovação"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-muted/40 rounded-lg">
              <Checkbox id="rec" checked={criarReceita} onCheckedChange={v => setCriarReceita(!!v)} />
              <Label htmlFor="rec" className="cursor-pointer">Lançar valor automaticamente como receita</Label>
            </div>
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

export default NotasFiscais;
