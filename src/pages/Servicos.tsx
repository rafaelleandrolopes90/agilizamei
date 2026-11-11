import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { FileText, Edit, XCircle, CreditCard, Award, Loader2, Lock, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency, maskTelefone } from "@/lib/validators";

type ServicoId = "declaracao_anual" | "alteracao_dados" | "baixa_cnpj" | "parcelamento_debitos" | "documentacao_oficial";

const SERVICOS: { id: ServicoId; nome: string; desc: string; preco: number; prazo: string; icon: any; popular?: boolean }[] = [
  { id: "declaracao_anual", nome: "Declaração Anual do MEI (DASN-SIMEI)", desc: "Sua declaração anual obrigatória feita com segurança e no prazo.", preco: 79, prazo: "Até 2 dias úteis", icon: FileText },
  { id: "alteracao_dados", nome: "Alteração de dados do CNPJ", desc: "Altere endereço, atividade ou qualquer dado do seu CNPJ.", preco: 79, prazo: "Até 3 dias úteis", icon: Edit },
  { id: "baixa_cnpj", nome: "Fechar / Baixar CNPJ", desc: "Encerramento correto do CNPJ sem dívidas futuras.", preco: 99, prazo: "Até 5 dias úteis", icon: XCircle },
  { id: "parcelamento_debitos", nome: "Parcelamento / Regularização de Débitos", desc: "Regularize seus débitos com a Receita Federal e INSS.", preco: 99, prazo: "Até 5 dias úteis", icon: CreditCard, popular: true },
  { id: "documentacao_oficial", nome: "Documentação Oficial do MEI", desc: "Certificado MEI, CCMEI e documentos oficiais do seu CNPJ.", preco: 69, prazo: "Até 1 dia útil", icon: Award },
];

// A DASN-SIMEI é do ano anterior (entregue até 31/05); permite atrasadas dos últimos 5 anos.
const ANOS_DECLARACAO = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - 1 - i));

const DOCS_OFICIAIS = [
  "Certificado da Condição de MEI (CCMEI)",
  "Comprovante de Inscrição e de Situação Cadastral (Cartão CNPJ)",
  "Relatório de Situação Fiscal",
  "Comprovante de Optante pelo Simples Nacional",
];

const Servicos = () => {
  const { user } = useAuth();
  const [perfil, setPerfil] = useState<any>(null);
  const [open, setOpen] = useState<typeof SERVICOS[number] | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({});
  const [hist, setHist] = useState<any[]>([]);

  useEffect(() => {
    document.title = "Serviços | MEI HUB";
    if (!user) return;
    (async () => {
      const [{ data: p }, { data: h }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("solicitacoes_servicos").select("*").order("created_at", { ascending: false }),
      ]);
      setPerfil(p);
      setHist(h || []);
    })();
  }, [user]);

  const openSolic = (s: typeof SERVICOS[number]) => {
    setForm({
      nome_completo: perfil?.nome_completo || perfil?.nome_empresarial || "",
      cpf: perfil?.cpf || "",
      cnpj: perfil?.cnpj || "",
      email: perfil?.email || user?.email || "",
      telefone: perfil?.telefone || "",
      documentos_solicitados: [] as string[],
    });
    setOpen(s);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !open) return;
    if (open.id === "declaracao_anual" && !form.ano_declaracao) return toast.error("Selecione o ano-calendário da declaração");
    if (open.id === "documentacao_oficial" && !(form.documentos_solicitados || []).length) return toast.error("Selecione ao menos um documento");
    setSaving(true);
    const { nome_completo, cpf, cnpj, email, telefone, login_govbr, senha_govbr, titulo_eleitor, ultimo_recibo_irpf, data_nascimento, ...extras } = form;

    // Separar credenciais sensíveis (vão criptografadas) dos dados extras públicos
    const credenciais: Record<string, string> = {};
    if (login_govbr) credenciais.login_govbr = login_govbr;
    if (senha_govbr) credenciais.senha_govbr = senha_govbr;
    if (titulo_eleitor) credenciais.titulo_eleitor = titulo_eleitor;
    if (ultimo_recibo_irpf) credenciais.ultimo_recibo_irpf = ultimo_recibo_irpf;
    if (data_nascimento) credenciais.data_nascimento = data_nascimento;

    const payload: any = {
      user_id: user.id,
      servico_id: open.id,
      servico_nome: open.nome,
      nome: nome_completo,
      email,
      telefone,
      cnpj,
      valor: open.preco,
      dados_extras: { cpf, ...extras },
      mensagem: extras.o_que_deseja_alterar || extras.observacoes || null,
    };
    const { data: inserted, error } = await supabase
      .from("solicitacoes_servicos")
      .insert(payload)
      .select("id")
      .single();

    if (error) {
      setSaving(false);
      return toast.error(error.message);
    }

    // Gravar credenciais cifradas
    if (Object.keys(credenciais).length > 0 && inserted?.id) {
      const { error: encErr } = await supabase.rpc("salvar_credenciais_govbr", {
        _solicitacao_id: inserted.id,
        _payload: credenciais,
      });
      if (encErr) {
        setSaving(false);
        return toast.error("Erro ao salvar credenciais: " + encErr.message);
      }
    }

    setSaving(false);
    toast.success("Solicitação enviada! Entraremos em contato em breve.");
    setOpen(null); setForm({});
    const { data } = await supabase.from("solicitacoes_servicos").select("*").order("created_at", { ascending: false });
    setHist(data || []);
  };

  const toggleDoc = (doc: string) => {
    const cur: string[] = form.documentos_solicitados || [];
    setForm({ ...form, documentos_solicitados: cur.includes(doc) ? cur.filter(d => d !== doc) : [...cur, doc] });
  };

  const renderCamposExtras = () => {
    if (!open) return null;
    switch (open.id) {
      case "declaracao_anual":
        return <>
          <div>
            <Label>Ano-Calendário da Declaração *</Label>
            <Select value={form.ano_declaracao || ""} onValueChange={v => setForm({ ...form, ano_declaracao: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{ANOS_DECLARACAO.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Receita Bruta Total do Simples Nacional (R$) *</Label><Input type="number" step="0.01" value={form.receita_simples_nacional || ""} onChange={e => setForm({ ...form, receita_simples_nacional: e.target.value })} required /></div>
          <div><Label>Receita de Comércio e Indústria (R$) *</Label><Input type="number" step="0.01" value={form.receita_comercio_industria || ""} onChange={e => setForm({ ...form, receita_comercio_industria: e.target.value })} required /></div>
          <div><Label>Receita de Prestação de Serviços (R$) *</Label><Input type="number" step="0.01" value={form.receita_prestacao_servicos || ""} onChange={e => setForm({ ...form, receita_prestacao_servicos: e.target.value })} required /></div>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/40">
            <Checkbox id="emp" checked={!!form.teve_empregado} onCheckedChange={v => setForm({ ...form, teve_empregado: !!v })} />
            <Label htmlFor="emp" className="cursor-pointer text-sm">Possuo empregado registrado no período</Label>
          </div>
        </>;
      case "alteracao_dados":
        return <>
          <div>
            <Label>O que deseja alterar em seu CNPJ? *</Label>
            <Textarea
              placeholder="Ex: Quero alterar o endereço para... / Incluir a atividade de... / Alterar o nome fantasia para..."
              value={form.o_que_deseja_alterar || ""}
              onChange={e => setForm({ ...form, o_que_deseja_alterar: e.target.value })}
              required rows={4}
            />
          </div>
          <div><Label>Login do GOV.BR (CPF) *</Label><Input value={form.login_govbr || ""} onChange={e => setForm({ ...form, login_govbr: e.target.value })} required /></div>
          <div><Label>Senha do GOV.BR *</Label><Input type="password" value={form.senha_govbr || ""} onChange={e => setForm({ ...form, senha_govbr: e.target.value })} required /></div>
          <AvisoSeguranca />
        </>;
      case "baixa_cnpj":
        return <>
          <div><Label>Login do GOV.BR (CPF) *</Label><Input value={form.login_govbr || ""} onChange={e => setForm({ ...form, login_govbr: e.target.value })} required /></div>
          <div><Label>Senha do GOV.BR *</Label><Input type="password" value={form.senha_govbr || ""} onChange={e => setForm({ ...form, senha_govbr: e.target.value })} required /></div>
          <AvisoSeguranca />
        </>;
      case "parcelamento_debitos":
        return <>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Label>Título de Eleitor *</Label><Input placeholder="0000 0000 0000" value={form.titulo_eleitor || ""} onChange={e => setForm({ ...form, titulo_eleitor: e.target.value })} required /></div>
            <div><Label>Data de Nascimento *</Label><Input type="date" value={form.data_nascimento || ""} onChange={e => setForm({ ...form, data_nascimento: e.target.value })} required /></div>
          </div>
          <div><Label>Último Recibo de Entrega do IRPF *</Label><Input placeholder="Número do recibo ou 'Isento'" value={form.ultimo_recibo_irpf || ""} onChange={e => setForm({ ...form, ultimo_recibo_irpf: e.target.value })} required /></div>
          <div><Label>Senha do GOV.BR *</Label><Input type="password" value={form.senha_govbr || ""} onChange={e => setForm({ ...form, senha_govbr: e.target.value })} required /></div>
          <AvisoSeguranca />
        </>;
      case "documentacao_oficial":
        return <>
          <div>
            <Label>Documentos Desejados *</Label>
            <div className="space-y-2 mt-2">
              {DOCS_OFICIAIS.map(doc => (
                <div key={doc} className="flex items-start gap-2 p-2 rounded hover:bg-muted/40">
                  <Checkbox id={doc} checked={(form.documentos_solicitados || []).includes(doc)} onCheckedChange={() => toggleDoc(doc)} />
                  <Label htmlFor={doc} className="cursor-pointer text-sm leading-tight">{doc}</Label>
                </div>
              ))}
            </div>
          </div>
        </>;
    }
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
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Solicitar: {open?.nome}</DialogTitle>
            <DialogDescription>Valor: {open && formatCurrency(open.preco)} • {open?.prazo}</DialogDescription>
          </DialogHeader>
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex gap-2 text-xs">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p>Seus dados foram preenchidos automaticamente com as informações do seu perfil. Caso estejam desatualizados, acesse <strong>Meu MEI</strong> para corrigi-los.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Nome Completo *</Label><Input value={form.nome_completo || ""} disabled /></div>
              <div><Label>CPF *</Label><Input value={form.cpf || ""} disabled /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>CNPJ *</Label><Input value={form.cnpj || ""} disabled /></div>
              <div><Label>E-mail *</Label><Input value={form.email || ""} disabled /></div>
            </div>
            <div><Label>E-mail para Contato *</Label><Input type="email" value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} required /></div>

            {renderCamposExtras()}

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

const AvisoSeguranca = () => (
  <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 flex gap-2 text-xs">
    <Lock className="w-4 h-4 text-warning shrink-0 mt-0.5" />
    <p>🔒 Seus dados de acesso são <strong>criptografados</strong> e utilizados exclusivamente pelo administrador para a execução do serviço solicitado.</p>
  </div>
);

export default Servicos;
