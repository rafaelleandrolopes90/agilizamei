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
import { Loader2, Save, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/validators";

const MeuEspaco = () => {
  const { user } = useAuth();
  const [novaSenha, setNovaSenha] = useState("");
  const [savingSenha, setSavingSenha] = useState(false);
  const [hist, setHist] = useState<any[]>([]);
  const [notif, setNotif] = useState(true);

  useEffect(() => {
    document.title = "Meu Espaço | TOTAL MEI";
    supabase.from("solicitacoes_servicos").select("*").order("created_at", { ascending: false }).then(({ data }) => setHist(data || []));
  }, []);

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

  const statusBadge = (s: string) => {
    if (s === "Concluído") return "default";
    if (s === "Em andamento") return "secondary";
    return "outline";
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
              <CardDescription>Todas as solicitações realizadas na aba Serviços</CardDescription>
            </CardHeader>
            <CardContent>
              {hist.length === 0 ? <p className="text-sm text-muted-foreground py-6 text-center">Nenhum serviço contratado ainda.</p> :
                <div className="space-y-2">
                  {hist.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div>
                        <p className="font-medium">{s.servico_nome}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(s.created_at).toLocaleString("pt-BR")}
                          {s.valor ? ` • ${formatCurrency(Number(s.valor))}` : ""}
                        </p>
                      </div>
                      <Badge variant={statusBadge(s.status) as any}>{s.status}</Badge>
                    </div>
                  ))}
                </div>
              }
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
