import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { FileText, Edit, XCircle, CreditCard, Award, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency, maskCpfCnpj, maskTelefone } from "@/lib/validators";

const SERVICOS = [
  { id: "declaracao_anual", nome: "Declaração Anual do MEI (DASN-SIMEI)", desc: "Realizamos sua declaração anual obrigatória de forma rápida e segura, evitando multas.", preco: 79, prazo: "Até 2 dias úteis", icon: FileText, popular: false },
  { id: "alteracao_dados", nome: "Alteração de Dados do CNPJ", desc: "Altere endereço, atividade, nome fantasia ou qualquer dado do seu CNPJ.", preco: 79, prazo: "Até 3 dias úteis", icon: Edit, popular: false },
  { id: "baixa_cnpj", nome: "Fechar / Baixar CNPJ", desc: "Encerramento do CNPJ MEI corretamente, evitando débitos futuros.", preco: 99, prazo: "Até 5 dias úteis", icon: XCircle, popular: false },
  { id: "parcelamento_debitos", nome: "Parcelamento / Regularização", desc: "Regularize seus débitos com a Receita Federal e INSS.", preco: 99, prazo: "Até 5 dias úteis", icon: CreditCard, popular: true },
  { id: "documentacao_oficial", nome: "Documentação Oficial do MEI", desc: "Obtenha CCMEI, comprovante de inscrição e mais.", preco: 69, prazo: "Até 1 dia útil", icon: Award, popular: false },
];

const Servicos = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({});
  const [hist, setHist] = useState<any[]>([]);

  useEffect(() => {
    document.title = "Serviços | MEI PLUS 360";
    supabase.from("solicitacoes_servicos").select("*").order("created_at", { ascending: false }).then(({ data }) => setHist(data || []));
  }, []);

  const openSolic = (s: any) => { setForm({ servico_id: s.id, servico_nome: s.nome, email: user?.email || "" }); setOpen(s); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("solicitacoes_servicos").insert({ ...form, user_id: user.id });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Solicitação enviada com sucesso! Entraremos em contato em breve.");
    setOpen(null); setForm({});
    const { data } = await supabase.from("solicitacoes_servicos").select("*").order("created_at", { ascending: false });
    setHist(data || []);
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Serviços</h1>
        <p className="text-muted-foreground">Soluções administrativas para o seu MEI</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {SERVICOS.map(s => (
          <Card key={s.id} className="relative hover:shadow-lg transition-shadow">
            {s.popular && <Badge className="absolute top-3 right-3" variant="warning">Mais procurado</Badge>}
            <CardHeader>
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-2">
                <s.icon className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg">{s.nome}</CardTitle>
              <CardDescription>{s.desc}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-primary">{formatCurrency(s.preco)}</span>
              </div>
              <p className="text-xs text-muted-foreground">{s.prazo}</p>
              <Button variant="hero" className="w-full" onClick={() => openSolic(s)}>Solicitar serviço</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {hist.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Minhas solicitações</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {hist.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div>
                  <p className="font-medium">{s.servico_nome}</p>
                  <p className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleString("pt-BR")}</p>
                </div>
                <Badge>{s.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={!!open} onOpenChange={v => !v && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar: {open?.nome}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div><Label>Seu nome *</Label><Input value={form.nome || ""} onChange={e => setForm({ ...form, nome: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Telefone *</Label><Input value={form.telefone || ""} onChange={e => setForm({ ...form, telefone: maskTelefone(e.target.value) })} required /></div>
              <div><Label>E-mail *</Label><Input type="email" value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} required /></div>
            </div>
            <div><Label>CNPJ</Label><Input value={form.cnpj || ""} onChange={e => setForm({ ...form, cnpj: maskCpfCnpj(e.target.value) })} /></div>
            <div><Label>Conte mais sobre sua situação</Label><Textarea value={form.mensagem || ""} onChange={e => setForm({ ...form, mensagem: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(null)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Enviar solicitação</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Servicos;
