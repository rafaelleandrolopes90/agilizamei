import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Calendar, FileText, AlertTriangle, ChevronRight } from "lucide-react";

const AlertsCard = () => {
  const alerts = [
    {
      id: 1,
      type: "das",
      icon: Calendar,
      title: "DAS de Janeiro",
      description: "Vencimento em 20/01/2024",
      status: "pending",
      urgent: false,
    },
    {
      id: 2,
      type: "declaration",
      icon: FileText,
      title: "Declaração Anual",
      description: "Prazo até 31/05/2024",
      status: "info",
      urgent: false,
    },
    {
      id: 3,
      type: "limit",
      icon: AlertTriangle,
      title: "Limite do MEI",
      description: "75% do limite atingido",
      status: "warning",
      urgent: true,
    },
  ];

  const getStatusBadge = (status: string, urgent: boolean) => {
    if (urgent) return <Badge variant="warning">Atenção</Badge>;
    switch (status) {
      case "pending":
        return <Badge variant="outline-primary">Pendente</Badge>;
      case "info":
        return <Badge variant="info">Info</Badge>;
      default:
        return <Badge variant="muted">-</Badge>;
    }
  };

  return (
    <Card className="animate-slide-up" style={{ animationDelay: "0.3s" }}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <Bell className="w-5 h-5 text-accent" />
            </div>
            <div>
              <CardTitle className="text-xl">Alertas e Lembretes</CardTitle>
              <CardDescription>Fique em dia com suas obrigações</CardDescription>
            </div>
          </div>
          <Badge variant="default" className="rounded-full">
            {alerts.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="flex items-center justify-between p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                alert.urgent ? "bg-warning/10 text-warning" : "bg-primary/10 text-primary"
              }`}>
                <alert.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium text-foreground">{alert.title}</p>
                <p className="text-sm text-muted-foreground">{alert.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {getStatusBadge(alert.status, alert.urgent)}
              <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
            </div>
          </div>
        ))}

        <Button variant="ghost" className="w-full mt-4">
          Ver todos os alertas
          <ChevronRight className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
};

export default AlertsCard;
