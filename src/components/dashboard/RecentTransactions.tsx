import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Plus } from "lucide-react";

const RecentTransactions = () => {
  const transactions = [
    {
      id: 1,
      type: "income",
      description: "Serviço de consultoria",
      client: "Empresa ABC Ltda",
      amount: 2500.0,
      date: "15/01/2024",
    },
    {
      id: 2,
      type: "expense",
      description: "Material de escritório",
      client: "Papelaria Central",
      amount: 156.90,
      date: "14/01/2024",
    },
    {
      id: 3,
      type: "income",
      description: "Manutenção de equipamentos",
      client: "Cliente XYZ",
      amount: 800.0,
      date: "12/01/2024",
    },
    {
      id: 4,
      type: "expense",
      description: "Internet e telefone",
      client: "Operadora Tel",
      amount: 189.90,
      date: "10/01/2024",
    },
    {
      id: 5,
      type: "income",
      description: "Desenvolvimento de site",
      client: "Startup Tech",
      amount: 3500.0,
      date: "08/01/2024",
    },
  ];

  const formatCurrency = (value: number) => {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  return (
    <Card className="animate-slide-up" style={{ animationDelay: "0.4s" }}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Movimentações Recentes</CardTitle>
            <CardDescription>Últimas receitas e despesas registradas</CardDescription>
          </div>
          <Button size="sm" variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Nova
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {transactions.map((transaction) => (
          <div
            key={transaction.id}
            className="flex items-center justify-between p-4 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                transaction.type === "income" 
                  ? "bg-success/10 text-success" 
                  : "bg-destructive/10 text-destructive"
              }`}>
                {transaction.type === "income" 
                  ? <ArrowDownLeft className="w-5 h-5" /> 
                  : <ArrowUpRight className="w-5 h-5" />}
              </div>
              <div>
                <p className="font-medium text-foreground">{transaction.description}</p>
                <p className="text-sm text-muted-foreground">{transaction.client}</p>
              </div>
            </div>
            <div className="text-right">
              <p className={`font-semibold ${
                transaction.type === "income" ? "text-success" : "text-destructive"
              }`}>
                {transaction.type === "income" ? "+" : "-"}{formatCurrency(transaction.amount)}
              </p>
              <p className="text-sm text-muted-foreground">{transaction.date}</p>
            </div>
          </div>
        ))}

        <Button variant="ghost" className="w-full mt-4">
          Ver todas as movimentações
          <ChevronRight className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
};

export default RecentTransactions;
