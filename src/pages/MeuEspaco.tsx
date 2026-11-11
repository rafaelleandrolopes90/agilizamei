import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, Save, AlertTriangle, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/validators";

const statusVariant = (s: string) => {
  switch (s) {
    case "Concluído": return "success";
    case "Em execução": return "default";
    case "Em análise": return "secondary";
    case "Cancelado": return "destructive";
    default: return "warning"; // Pendente
  }
};

const MeuEspaco = () => {
  const { user } = useAuth();
  const [novaSenha, setNovaSenha] = useState("");
  const [savingSenha, setSavingSenha] = useState(false);
  const [hist, setHist] = useState<any[]>([]);
  // Preferência guardada neste aparelho (antes voltava a "ligado" a cada visita).
  const [notif, setNotifState] = useState(() => { try { return localStorage.getItem("meihub:notificacoes") !== "0"; } catch { return true; } });
  const setNotif = (v: boolean) => { setNotifState(v); try { localStorage.setItem("meihub:notificacoes", v ? "1" : "0"); } catch { /* sem armazenamento */ } };

  useEffect(() => {
    document.title = "Meu Espaço | MEI HUB";
    if (!user) return;
    const load = () =>
      supabase
        .from("solicitacoes_servicos")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .then(({ data }) => setHist(data || []));
    load();

    // Realtime: atualiza status quando o admin muda
    const channel = supabase
      .channel(`solic-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "solicitacoes_servicos", filter: `user_id=eq.${user.id}` },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const trocarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenha.length < 6) return toast.error("Mínimo 6 caracteres");
    setSavingSenha(true);
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    setSavingSenha(false);
    if (error) return toast.error(error.message);
    toast.success("Senha atualizada");
    setNovaSenha("");
  };

  const excluirConta = async () => {
    toast.info("Para excluir sua conta, entre em contato com o suporte.");
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Meu Espaço</h1>
        <p className="text-muted-foreground">Seus serviços contratados e preferências</p>
      </div>

      <Tabs defaultValue="servicos">
        <TabsList className="grid grid-cols-2 w-full max-w-md">
          <TabsTrigger value="servicos">Serviços contratados</TabsTrigger>
          <TabsTrigger value="preferencias">Preferências</TabsTrigger>
        </TabsList>

        <TabsContent value="servicos" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de serviços contratados</CardTitle>
              <CardDescription>Acompanhe em tempo real o andamento das suas solicitações</CardDescription>
            </CardHeader>
            <CardContent>
              {hist.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">Nenhum serviço contratado ainda.</p>
              ) : (
                <div className="space-y-3">
                  {hist.map(s => (
                    <div key={s.id} className="p-4 rounded-lg bg-muted/30 border">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{s.servico_nome}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(s.created_at).toLocaleString("pt-BR")}
                            {s.valor ? ` • ${formatCurrency(Number(s.valor))}` : ""}
                          </p>
                        </div>
                        <Badge variant={statusVariant(s.status) as any}>{s.status}</Badge>
                      </div>
                      {s.status === "Concluído" && s.mensagem_cliente && (
                        <div className="mt-3 p-3 rounded-md bg-success/10 border border-success/30 flex gap-2 text-sm">
                          <MessageSquare className="w-4 h-4 text-success shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-success mb-1">Mensagem da equipe</p>
                            <p className="text-foreground whitespace-pre-wrap">{s.mensagem_cliente}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferencias" className="mt-4 space-y-6">
          <Card>
            <CardHeader><CardTitle>Dados de acesso</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Label>E-mail</Label>
              <Input value={user?.email || ""} disabled />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Alterar senha</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={trocarSenha} className="space-y-4">
                <div><Label>Nova senha</Label><Input type="password" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} required minLength={6} /></div>
                <Button type="submit" variant="hero" disabled={savingSenha}>
                  {savingSenha ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}Atualizar senha
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Notificações</CardTitle></CardHeader>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="font-medium">Alertas de vencimento DAS</p>
                <p className="text-sm text-muted-foreground">Receba avisos próximos do dia 20</p>
              </div>
              <Switch checked={notif} onCheckedChange={setNotif} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Idioma</CardTitle></CardHeader>
            <CardContent><p className="text-sm">Português (Brasil)</p></CardContent>
          </Card>

          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="text-destructive flex items-center gap-2"><AlertTriangle className="w-5 h-5" />Excluir conta</CardTitle>
              <CardDescription>Esta ação é permanente.</CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="destructive">Excluir minha conta</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>Tem certeza?</AlertDialogTitle><AlertDialogDescription>Todos os seus dados serão removidos. Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={excluirConta}>Confirmar</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default MeuEspaco;
