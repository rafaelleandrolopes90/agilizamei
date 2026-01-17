import { useEffect } from "react";
import Sidebar from "@/components/dashboard/Sidebar";
import StatsCard from "@/components/dashboard/StatsCard";
import LimitProgress from "@/components/dashboard/LimitProgress";
import AlertsCard from "@/components/dashboard/AlertsCard";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Receipt,
  FileText,
  Plus,
  Calendar,
  Bell
} from "lucide-react";

const Dashboard = () => {
  useEffect(() => {
    document.title = "Dashboard | MEI PLUS 360";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      
      <main className="lg:pl-64 pt-4 pb-8">
        <div className="container px-4 lg:px-8 max-w-7xl">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Olá, João! 👋
              </h1>
              <p className="text-muted-foreground mt-1">
                Aqui está o resumo do seu MEI em Janeiro de 2024
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm">
                <Calendar className="w-4 h-4 mr-2" />
                Janeiro 2024
              </Button>
              <Button variant="outline" size="icon" className="relative">
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center">
                  3
                </span>
              </Button>
              <Button variant="hero">
                <Plus className="w-4 h-4 mr-2" />
                Nova Receita
              </Button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatsCard
              title="Receitas do Mês"
              value="R$ 6.800"
              icon={TrendingUp}
              trend={{ value: "12% vs mês anterior", positive: true }}
              variant="success"
            />
            <StatsCard
              title="Despesas do Mês"
              value="R$ 1.246"
              icon={TrendingDown}
              trend={{ value: "5% vs mês anterior", positive: false }}
              variant="destructive"
            />
            <StatsCard
              title="Lucro Líquido"
              value="R$ 5.554"
              icon={Wallet}
              subtitle="82% de margem"
              variant="default"
            />
            <StatsCard
              title="DAS Pendente"
              value="R$ 71,60"
              icon={Receipt}
              subtitle="Vence em 20/01"
              variant="warning"
            />
          </div>

          {/* Main Content Grid */}
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <LimitProgress current={54200} limit={81000} />
            <AlertsCard />
          </div>

          {/* Transactions */}
          <RecentTransactions />

          {/* Quick Actions */}
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto py-6 flex-col gap-2">
              <FileText className="w-6 h-6 text-primary" />
              <span>Emitir Nota Fiscal</span>
            </Button>
            <Button variant="outline" className="h-auto py-6 flex-col gap-2">
              <Receipt className="w-6 h-6 text-primary" />
              <span>Pagar DAS</span>
            </Button>
            <Button variant="outline" className="h-auto py-6 flex-col gap-2">
              <TrendingUp className="w-6 h-6 text-primary" />
              <span>Ver Relatórios</span>
            </Button>
            <Button variant="outline" className="h-auto py-6 flex-col gap-2">
              <Calendar className="w-6 h-6 text-primary" />
              <span>Calendário MEI</span>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
