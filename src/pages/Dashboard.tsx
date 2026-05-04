import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import StatsCard from "@/components/dashboard/StatsCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Wallet, Receipt, FileText, Users, Calendar as CalIcon, Plus, AlertTriangle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/validators";

const LIMITE = 81000;

const Dashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ recMes: 0, despMes: 0, recAno: 0, ultRec: [] as any[], totalClientes: 0, dasPend: null as any, prof: null as any });

  useEffect(() => {
    document.title = "Dashboard | MEI PLUS 360";
    if (!user) return;
    (async () => {
      const ano = new Date().getFullYear();
      const mes = new Date().getMonth();
      const inicioMes = `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
      const fimMes = `${ano}-${String(mes + 1).padStart(2, "0")}-31`;
      const [rMes, dMes, rAno, ultR, cli, das, prof] = await Promise.all([
        supabase.from("receitas").select("valor").gte("data", inicioMes).lte("data", fimMes),
        supabase.from("despesas").select("valor").gte("data", inicioMes).lte("data", fimMes),
        supabase.from("receitas").select("valor").gte("data", `${ano}-01-01`).lte("data", `${ano}-12-31`),
        supabase.from("receitas").select("*").order("data", { ascending: false }).limit(3),
        supabase.from("clientes").select("id", { count: "exact", head: true }),
        supabase.from("guias_das").select("*").eq("status", "Pendente").order("data_vencimento").limit(1),
        supabase.from("profiles").select("nome_empresarial").eq("id", user.id).maybeSingle(),
      ]);
      setData({
        recMes: (rMes.data || []).reduce((s, r) => s + Number(r.valor), 0),
        despMes: (dMes.data || []).reduce((s, r) => s + Number(r.valor), 0),
        recAno: (rAno.data || []).reduce((s, r) => s + Number(r.valor), 0),
        ultRec: ultR.data || [],
        totalClientes: cli.count || 0,
        dasPend: das.data?.[0] || null,
        prof: prof.data,
      });
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;

  const saldo = data.recMes - data.despMes;
  const pct = (data.recAno / LIMITE) * 100;
  const nome = data.prof?.nome_empresarial || "MEI";

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Olá, {nome}! 👋</h1>
          <p className="text-muted-foreground">Resumo do seu MEI</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatsCard title="Receitas (mês)" value={formatCurrency(data.recMes)} icon={TrendingUp} variant="success" />
        <StatsCard title="Despesas (mês)" value={formatCurrency(data.despMes)} icon={TrendingDown} variant="destructive" />
        <StatsCard title="Saldo" value={formatCurrency(saldo)} icon={Wallet} variant={saldo >= 0 ? "default" : "warning"} />
        <StatsCard title="Clientes" value={String(data.totalClientes)} icon={Users} variant="default" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Limite anual MEI
              {pct >= 75 && <Badge variant={pct >= 90 ? "destructive" : "warning"} className="gap-1"><AlertTriangle className="w-3 h-3" />{pct >= 90 ? "Crítico" : "Atenção"}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between text-sm mb-2"><span className="font-semibold">{formatCurrency(data.recAno)}</span><span className="text-muted-foreground">{pct.toFixed(1)}% de {formatCurrency(LIMITE)}</span></div>
            <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
              <div className={`h-full ${pct >= 90 ? "bg-destructive" : pct >= 75 ? "bg-warning" : "bg-success"}`} style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            <p className="text-xs text-muted-foreground mt-3">Disponível: {formatCurrency(Math.max(0, LIMITE - data.recAno))}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Próximo DAS</CardTitle></CardHeader>
          <CardContent>
            {data.dasPend ? (
              <div>
                <p className="text-2xl font-bold">{formatCurrency(Number(data.dasPend.valor))}</p>
                <p className="text-sm text-muted-foreground">Competência {data.dasPend.competencia}</p>
                <p className="text-sm text-warning mt-1">Vence em {new Date(data.dasPend.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR")}</p>
                <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/dashboard/das">Ver guias</Link></Button>
              </div>
            ) : <p className="text-muted-foreground text-sm">Nenhuma guia pendente. <Link to="/dashboard/das" className="text-primary underline">Registrar</Link></p>}
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle>Últimas receitas</CardTitle></CardHeader>
        <CardContent>
          {data.ultRec.length === 0 ? <p className="text-muted-foreground text-sm">Nenhuma receita registrada</p> :
            <div className="space-y-2">
              {data.ultRec.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div>
                    <p className="font-medium">{r.descricao}</p>
                    <p className="text-xs text-muted-foreground">{new Date(r.data + "T00:00:00").toLocaleDateString("pt-BR")}</p>
                  </div>
                  <span className="text-success font-semibold">+{formatCurrency(Number(r.valor))}</span>
                </div>
              ))}
            </div>
          }
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Button asChild variant="outline" className="h-auto py-5 flex-col gap-2"><Link to="/dashboard/notas"><FileText className="w-5 h-5 text-primary" /><span>Emitir NF</span></Link></Button>
        <Button asChild variant="outline" className="h-auto py-5 flex-col gap-2"><Link to="/dashboard/financeiro"><Plus className="w-5 h-5 text-primary" /><span>Nova receita</span></Link></Button>
        <Button asChild variant="outline" className="h-auto py-5 flex-col gap-2"><Link to="/dashboard/das"><Receipt className="w-5 h-5 text-primary" /><span>Pagar DAS</span></Link></Button>
        <Button asChild variant="outline" className="h-auto py-5 flex-col gap-2"><Link to="/dashboard/calendario"><CalIcon className="w-5 h-5 text-primary" /><span>Calendário</span></Link></Button>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
