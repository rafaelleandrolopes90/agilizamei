import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { maskCNPJ, maskCpfCnpj, maskTelefone, formatCurrency } from "@/lib/validators";

const LIMITE = 81000;

const Perfil = () => {
  const { user } = useAuth();
  const [form, setForm] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [faturamento, setFaturamento] = useState(0);

  useEffect(() => {
    document.title = "Meu MEI | TOTAL MEI";
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (data) setForm(data);
      const ano = new Date().getFullYear();
      // Apenas Notas Fiscais emitidas contam para o limite anual MEI
      const { data: nfs } = await supabase
        .from("notas_fiscais").select("valor, data_emissao, status")
        .gte("data_emissao", `${ano}-01-01`).lte("data_emissao", `${ano}-12-31`).eq("status", "Emitida");
      setFaturamento((nfs || []).reduce((s, r) => s + Number(r.valor), 0));
      setLoading(false);
    })();
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const payload = { ...form, id: user.id };
    delete payload.created_at; delete payload.updated_at;
    const { error } = await supabase.from("profiles").upsert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Perfil atualizado");
  };

  const pct = (faturamento / LIMITE) * 100;

  if (loading) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Meu MEI</h1>
        <p className="text-muted-foreground">Dados do seu negócio</p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Limite anual MEI</CardTitle>
          <CardDescription>Faturamento {new Date().getFullYear()} (somente Notas Fiscais emitidas) vs limite de {formatCurrency(LIMITE)}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between text-sm mb-2"><span className="font-semibold">{formatCurrency(faturamento)}</span><span className="text-muted-foreground">{pct.toFixed(1)}%</span></div>
          <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
            <div className={`h-full ${pct >= 90 ? "bg-destructive" : pct >= 75 ? "bg-warning" : "bg-success"}`} style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Dados cadastrais</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Nome completo</Label><Input value={form.nome_completo || ""} onChange={e => setForm({ ...form, nome_completo: e.target.value })} /></div>
              <div><Label>CPF</Label><Input value={form.cpf || ""} onChange={e => setForm({ ...form, cpf: maskCpfCnpj(e.target.value) })} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Nome empresarial</Label><Input value={form.nome_empresarial || ""} onChange={e => setForm({ ...form, nome_empresarial: e.target.value })} /></div>
              <div><Label>Nome fantasia</Label><Input value={form.nome_fantasia || ""} onChange={e => setForm({ ...form, nome_fantasia: e.target.value })} /></div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div><Label>CNPJ</Label><Input value={form.cnpj || ""} onChange={e => setForm({ ...form, cnpj: maskCNPJ(e.target.value) })} /></div>
              <div><Label>Inscrição Estadual</Label><Input value={form.inscricao_estadual || ""} onChange={e => setForm({ ...form, inscricao_estadual: e.target.value })} /></div>
              <div><Label>Inscrição Municipal (CCM)</Label><Input value={form.inscricao_municipal || ""} onChange={e => setForm({ ...form, inscricao_municipal: e.target.value })} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Atividade principal (CNAE)</Label><Input value={form.atividade_principal || ""} onChange={e => setForm({ ...form, atividade_principal: e.target.value })} /></div>
              <div><Label>Data de abertura</Label><Input type="date" value={form.data_abertura || ""} onChange={e => setForm({ ...form, data_abertura: e.target.value })} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Telefone</Label><Input value={form.telefone || ""} onChange={e => setForm({ ...form, telefone: maskTelefone(e.target.value) })} /></div>
              <div><Label>E-mail</Label><Input type="email" value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            </div>
            <Button type="submit" variant="hero" disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}Salvar
            </Button>
          </form>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default Perfil;
