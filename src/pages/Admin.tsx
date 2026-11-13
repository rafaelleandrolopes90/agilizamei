import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Search, Shield, Users, FileText, CreditCard, Eye, EyeOff, Copy, Save, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRole } from "@/hooks/useRole";
import { Navigate } from "react-router-dom";
import { formatCurrency } from "@/lib/validators";
import { toast } from "sonner";
import AdminLgpd from "@/components/legal/AdminLgpd";

const STATUSES = ["Pendente", "Em análise", "Em execução", "Concluído", "Cancelado"] as const;

const statusVariant = (s: string) => {
  switch (s) {
    case "Concluído": return "success";
    case "Em execução": return "default";
    case "Em análise": return "secondary";
    case "Cancelado": return "destructive";
    default: return "warning";
  }
};

const Admin = () => {
  const { isAdmin, loading: loadingRole } = useRole();
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [solics, setSolics] = useState<any[]>([]);
  const [searchUser, setSearchUser] = useState("");
  const [searchSolic, setSearchSolic] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("todos");

  // Modal de detalhes da solicitação
  const [selected, setSelected] = useState<any | null>(null);
  const [statusEdit, setStatusEdit] = useState<string>("Pendente");
  const [obsAdmin, setObsAdmin] = useState("");
  const [msgCliente, setMsgCliente] = useState("");
  const [saving, setSaving] = useState(false);
  const [creds, setCreds] = useState<Record<string, string> | null>(null);
  const [loadingCreds, setLoadingCreds] = useState(false);
  const [showCreds, setShowCreds] = useState(false);

  const loadAll = async () => {
    const [{ data: p }, { data: s }, { data: sol }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("subscriptions").select("*"),
      supabase.from("solicitacoes_servicos").select("*").order("created_at", { ascending: false }),
    ]);
    setProfiles(p || []); setSubs(s || []); setSolics(sol || []);
    setLoading(false);
  };

  useEffect(() => {
    document.title = "Admin | MEI HUB";
    if (!isAdmin) return;
    loadAll();
  }, [isAdmin]);

  // Hooks precisam vir antes de qualquer return (regra do React); antes ficava depois e quebrava a página.
  const filteredSolics = useMemo(() => {
    const q = searchSolic.toLowerCase();
    return solics.filter(s => {
      if (filterStatus !== "todos" && s.status !== filterStatus) return false;
      if (!q) return true;
      return (
        s.nome?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.cnpj?.toLowerCase().includes(q) ||
        s.servico_nome?.toLowerCase().includes(q)
      );
    });
  }, [solics, searchSolic, filterStatus]);

  if (loadingRole) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const subOf = (uid: string) => subs.find(s => s.user_id === uid);

  const filteredProfiles = profiles.filter(p => {
    const q = searchUser.toLowerCase();
    return !q || p.email?.toLowerCase().includes(q) || p.nome_empresarial?.toLowerCase().includes(q) || p.cnpj?.toLowerCase().includes(q);
  });


  const totalReceita = solics.filter(x => x.status !== "Cancelado").reduce((s, x) => s + Number(x.valor || 0), 0);

  const openSolic = (s: any) => {
    setSelected(s);
    setStatusEdit(s.status);
    setObsAdmin(s.observacoes_admin || "");
    setMsgCliente(s.mensagem_cliente || "");
    setCreds(null); setShowCreds(false);
  };

  const revealCreds = async () => {
    if (!selected) return;
    setLoadingCreds(true);
    const { data, error } = await supabase.rpc("obter_credenciais_govbr", { _solicitacao_id: selected.id });
    setLoadingCreds(false);
    if (error) return toast.error("Erro ao recuperar credenciais: " + error.message);
    if (!data) return toast.info("Sem credenciais armazenadas para esta solicitação");
    setCreds(data as Record<string, string>);
    setShowCreds(true);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado`);
  };

  const saveChanges = async () => {
    if (!selected) return;
    setSaving(true);
    const { data, error } = await supabase.functions.invoke("admin-update-solicitacao", {
      body: {
        solicitacao_id: selected.id,
        status: statusEdit,
        observacoes_admin: obsAdmin,
        mensagem_cliente: msgCliente,
      },
    });
    setSaving(false);
    if (error) return toast.error("Erro: " + error.message);
    const result = data as { ok?: boolean; emailSent?: boolean; error?: string };
    if (result?.error) return toast.error(result.error);
    if (statusEdit === "Concluído") {
      toast.success(result?.emailSent ? "Status atualizado e cliente notificado por e-mail" : "Status atualizado (e-mail não enviado - verifique configuração)");
    } else {
      toast.success("Solicitação atualizada");
    }
    setSelected(null);
    await loadAll();
  };

  if (loading) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center gap-3">
        <Shield className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Painel Administrativo</h1>
          <p className="text-muted-foreground">Gestão completa da plataforma MEI HUB</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Users className="w-8 h-8 text-primary" /><div><p className="text-2xl font-bold">{profiles.length}</p><p className="text-xs text-muted-foreground">Usuários</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><CreditCard className="w-8 h-8 text-success" /><div><p className="text-2xl font-bold">{subs.filter(s => s.plano !== "Free").length}</p><p className="text-xs text-muted-foreground">Assinantes pagos</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><FileText className="w-8 h-8 text-warning" /><div><p className="text-2xl font-bold">{solics.length}</p><p className="text-xs text-muted-foreground">Solicitações</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><CreditCard className="w-8 h-8 text-accent" /><div><p className="text-xl font-bold">{formatCurrency(totalReceita)}</p><p className="text-xs text-muted-foreground">Receita serviços</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="solicitacoes">
        <TabsList>
          <TabsTrigger value="solicitacoes">Solicitações</TabsTrigger>
          <TabsTrigger value="usuarios">Usuários</TabsTrigger>
          <TabsTrigger value="assinaturas">Assinaturas</TabsTrigger>
          <TabsTrigger value="lgpd">LGPD e reembolsos</TabsTrigger>
        </TabsList>

        <TabsContent value="solicitacoes" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <CardTitle>Solicitações de serviço</CardTitle>
                <div className="flex items-center gap-2 flex-wrap">
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos status</SelectItem>
                      {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Nome, CNPJ, e-mail, serviço..." value={searchSolic} onChange={e => setSearchSolic(e.target.value)} className="pl-9 w-64" />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {filteredSolics.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">Nenhuma solicitação encontrada.</p>
              ) : (
                <div className="space-y-2">
                  {filteredSolics.map(s => (
                    <button
                      key={s.id}
                      onClick={() => openSolic(s)}
                      className="w-full text-left flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/60 transition"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{s.servico_nome}</p>
                        <p className="text-xs text-muted-foreground truncate">{s.nome} • {s.email} • {new Date(s.created_at).toLocaleString("pt-BR")}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {s.valor && <span className="font-semibold text-sm">{formatCurrency(Number(s.valor))}</span>}
                        <Badge variant={statusVariant(s.status) as any}>{s.status}</Badge>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usuarios" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <CardTitle>Lista de usuários</CardTitle>
                <div className="relative max-w-xs">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="Buscar e-mail, CNPJ ou nome..." value={searchUser} onChange={e => setSearchUser(e.target.value)} className="pl-9" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {filteredProfiles.map(p => {
                  const s = subOf(p.id);
                  return (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{p.nome_empresarial || p.email}</p>
                        <p className="text-xs text-muted-foreground truncate">{p.email} • {p.cnpj || "Sem CNPJ"}</p>
                      </div>
                      <Badge variant={s?.plano === "Premium" ? "default" : s?.plano === "Profissional" ? "secondary" : "outline"}>
                        {s?.plano || "Free"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assinaturas" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Distribuição de planos</CardTitle></CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-3 gap-4">
                {["Free", "Profissional", "Premium"].map(p => (
                  <Card key={p}>
                    <CardContent className="pt-6 text-center">
                      <p className="text-3xl font-bold">{subs.filter(s => s.plano === p).length}</p>
                      <p className="text-sm text-muted-foreground">{p}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="lgpd" className="mt-4">
          <AdminLgpd emailDe={(uid) => profiles.find((p) => p.id === uid)?.email || `usuário ${uid.slice(0, 8)}`} />
        </TabsContent>
      </Tabs>

      {/* Modal Detalhes da solicitação */}
      <Dialog open={!!selected} onOpenChange={v => !v && setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected?.servico_nome}</DialogTitle>
            <DialogDescription>
              Solicitado em {selected && new Date(selected.created_at).toLocaleString("pt-BR")}
              {selected?.valor ? ` • ${formatCurrency(Number(selected.valor))}` : ""}
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <div className="space-y-4">
              {/* Cliente */}
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base">Cliente</CardTitle></CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p><strong>Nome:</strong> {selected.nome}</p>
                  <p><strong>E-mail:</strong> {selected.email}</p>
                  <p><strong>Telefone:</strong> {selected.telefone || "—"}</p>
                  <p><strong>CNPJ:</strong> {selected.cnpj || "—"}</p>
                </CardContent>
              </Card>

              {/* Dados extras */}
              {selected.dados_extras && Object.keys(selected.dados_extras).length > 0 && (
                <Card>
                  <CardHeader className="pb-3"><CardTitle className="text-base">Dados do formulário</CardTitle></CardHeader>
                  <CardContent>
                    <pre className="text-xs bg-muted/40 p-3 rounded overflow-x-auto">{JSON.stringify(selected.dados_extras, null, 2)}</pre>
                  </CardContent>
                </Card>
              )}

              {/* Credenciais GOV.BR */}
              {selected.credenciais_govbr && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Shield className="w-4 h-4" /> Credenciais GOV.BR (criptografadas)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {!showCreds ? (
                      <Button variant="outline" size="sm" onClick={revealCreds} disabled={loadingCreds}>
                        {loadingCreds ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Eye className="w-4 h-4 mr-2" />}
                        Revelar credenciais
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        {creds && Object.entries(creds).map(([k, v]) => (
                          <div key={k} className="flex items-center gap-2 text-sm p-2 rounded bg-muted/40">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-muted-foreground">{k}</p>
                              <p className="font-mono truncate">{String(v)}</p>
                            </div>
                            <Button size="icon" variant="ghost" onClick={() => copyToClipboard(String(v), k)}>
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                        <Button variant="ghost" size="sm" onClick={() => setShowCreds(false)}>
                          <EyeOff className="w-4 h-4 mr-2" />Ocultar
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Gestão de status */}
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base">Gestão</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Status</Label>
                    <Select value={statusEdit} onValueChange={setStatusEdit}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Observações internas (não enviadas ao cliente)</Label>
                    <Textarea value={obsAdmin} onChange={e => setObsAdmin(e.target.value)} rows={3} />
                  </div>
                  <div>
                    <Label className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      Mensagem ao cliente {statusEdit === "Concluído" && <span className="text-xs text-muted-foreground">(enviada por e-mail)</span>}
                    </Label>
                    <Textarea
                      value={msgCliente}
                      onChange={e => setMsgCliente(e.target.value)}
                      rows={4}
                      placeholder="Ex: Olá! Sua declaração anual foi concluída com sucesso. Segue em anexo o protocolo..."
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancelar</Button>
            <Button variant="hero" onClick={saveChanges} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Salvar alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Admin;
