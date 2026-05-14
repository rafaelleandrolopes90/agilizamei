import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Shield, Users, FileText, CreditCard } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRole } from "@/hooks/useRole";
import { Navigate } from "react-router-dom";
import { formatCurrency } from "@/lib/validators";

const Admin = () => {
  const { isAdmin, loading: loadingRole } = useRole();
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [solics, setSolics] = useState<any[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    document.title = "Admin | TOTAL MEI";
    if (!isAdmin) return;
    (async () => {
      const [{ data: p }, { data: s }, { data: sol }] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("subscriptions").select("*"),
        supabase.from("solicitacoes_servicos").select("*").order("created_at", { ascending: false }),
      ]);
      setProfiles(p || []); setSubs(s || []); setSolics(sol || []);
      setLoading(false);
    })();
  }, [isAdmin]);

  if (loadingRole) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const subOf = (uid: string) => subs.find(s => s.user_id === uid);

  const filtered = profiles.filter(p => {
    const q = search.toLowerCase();
    return !q || p.email?.toLowerCase().includes(q) || p.nome_empresarial?.toLowerCase().includes(q) || p.cnpj?.toLowerCase().includes(q);
  });

  const totalReceita = solics.reduce((s, x) => s + Number(x.valor || 0), 0);

  if (loading) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center gap-3">
        <Shield className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Painel Administrativo</h1>
          <p className="text-muted-foreground">Gestão completa da plataforma TOTAL MEI</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Users className="w-8 h-8 text-primary" /><div><p className="text-2xl font-bold">{profiles.length}</p><p className="text-xs text-muted-foreground">Usuários</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><CreditCard className="w-8 h-8 text-success" /><div><p className="text-2xl font-bold">{subs.filter(s => s.plano !== "Free").length}</p><p className="text-xs text-muted-foreground">Assinantes pagos</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><FileText className="w-8 h-8 text-warning" /><div><p className="text-2xl font-bold">{solics.length}</p><p className="text-xs text-muted-foreground">Solicitações</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><CreditCard className="w-8 h-8 text-accent" /><div><p className="text-xl font-bold">{formatCurrency(totalReceita)}</p><p className="text-xs text-muted-foreground">Receita serviços</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="usuarios">
        <TabsList>
          <TabsTrigger value="usuarios">Usuários</TabsTrigger>
          <TabsTrigger value="solicitacoes">Solicitações</TabsTrigger>
          <TabsTrigger value="assinaturas">Assinaturas</TabsTrigger>
        </TabsList>

        <TabsContent value="usuarios" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <CardTitle>Lista de usuários</CardTitle>
                <div className="relative max-w-xs">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="Buscar e-mail, CNPJ ou nome..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {filtered.map(p => {
                  const s = subOf(p.id);
                  return (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/60 transition">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{p.nome_empresarial || p.email}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {p.email} • {p.cnpj || "Sem CNPJ"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={s?.plano === "Premium" ? "default" : s?.plano === "Profissional" ? "secondary" : "outline"}>
                          {s?.plano || "Free"}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="solicitacoes" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Todas as solicitações de serviço</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {solics.map(s => (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{s.servico_nome}</p>
                      <p className="text-xs text-muted-foreground">{s.nome} • {s.email} • {new Date(s.created_at).toLocaleString("pt-BR")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.valor && <span className="font-semibold text-sm">{formatCurrency(Number(s.valor))}</span>}
                      <Badge>{s.status}</Badge>
                    </div>
                  </div>
                ))}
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
      </Tabs>
    </DashboardLayout>
  );
};

export default Admin;
