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
import NfseConfigCard from "@/components/nfse/NfseConfigCard";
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
        <p className="text-muted-foreground">Dados do seu negócio (importados da Receita Federal)</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dados cadastrais</CardTitle>
          <CardDescription>Os campos vindos do CNPJ não podem ser editados. Para alterar dados oficiais, solicite o serviço de "Alteração de Dados do CNPJ".</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>CNPJ</Label><Input value={form.cnpj || ""} disabled readOnly /></div>
              <div><Label>Razão social / Nome empresarial</Label><Input value={form.nome_empresarial || ""} disabled readOnly /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Nome fantasia</Label><Input value={form.nome_fantasia || ""} disabled readOnly /></div>
              <div><Label>Data de abertura</Label><Input type="date" value={form.data_abertura || ""} disabled readOnly /></div>
            </div>
            <div><Label>Atividade principal (CNAE)</Label><Input value={form.atividade_principal || ""} disabled readOnly /></div>

            <div className="pt-4 border-t">
              <p className="text-sm font-semibold mb-3 text-muted-foreground">Dados editáveis</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div><Label>Nome completo do titular</Label><Input value={form.nome_completo || ""} onChange={e => setForm({ ...form, nome_completo: e.target.value })} /></div>
                <div><Label>CPF</Label><Input value={form.cpf || ""} onChange={e => setForm({ ...form, cpf: maskCpfCnpj(e.target.value) })} /></div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <div><Label>Inscrição Estadual</Label><Input value={form.inscricao_estadual || ""} onChange={e => setForm({ ...form, inscricao_estadual: e.target.value })} /></div>
                <div><Label>Inscrição Municipal (CCM)</Label><Input value={form.inscricao_municipal || ""} onChange={e => setForm({ ...form, inscricao_municipal: e.target.value })} /></div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <div><Label>Telefone</Label><Input value={form.telefone || ""} onChange={e => setForm({ ...form, telefone: maskTelefone(e.target.value) })} /></div>
                <div><Label>E-mail</Label><Input type="email" value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              </div>
            </div>

            <Button type="submit" variant="hero" disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}Salvar
            </Button>
          </form>
        </CardContent>
      </Card>
      {!loading && user && (
        <NfseConfigCard key={String(form.nfse_habilitada)} perfil={form} onSaved={async () => {
          const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
          if (data) setForm(data);
        }} />
      )}
    </DashboardLayout>
  );
};

export default Perfil;
