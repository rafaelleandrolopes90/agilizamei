import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp } from "lucide-react";

interface LimitProgressProps {
  current: number;
  limit: number;
}

const LimitProgress = ({ current, limit }: LimitProgressProps) => {
  const percentage = (current / limit) * 100;
  const remaining = limit - current;
  
  const getVariant = () => {
    if (percentage >= 90) return "destructive";
    if (percentage >= 75) return "warning";
    return "default";
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const variant = getVariant();

  return (
    <Card className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Limite Anual do MEI</CardTitle>
            <CardDescription>Acompanhe seu faturamento em relação ao limite</CardDescription>
          </div>
          {percentage >= 75 && (
            <Badge variant={variant === "destructive" ? "destructive" : "warning"} className="gap-1">
              <AlertTriangle className="w-3 h-3" />
              {percentage >= 90 ? "Limite próximo!" : "Atenção"}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Faturado</span>
            <span className="font-semibold text-foreground">{formatCurrency(current)}</span>
          </div>
          <Progress value={percentage} variant={variant} size="lg" />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{percentage.toFixed(1)}% utilizado</span>
            <span className="text-muted-foreground">Limite: {formatCurrency(limit)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
          <div className="text-center p-4 rounded-xl bg-muted/50">
            <p className="text-2xl font-bold text-foreground">{formatCurrency(remaining)}</p>
            <p className="text-sm text-muted-foreground">Disponível</p>
          </div>
          <div className="text-center p-4 rounded-xl bg-muted/50">
            <p className="text-2xl font-bold text-foreground">{formatCurrency(remaining / 12)}</p>
            <p className="text-sm text-muted-foreground">Média mensal restante</p>
          </div>
        </div>

        <div className="flex items-center gap-2 p-4 rounded-xl bg-primary/5 border border-primary/20">
          <TrendingUp className="w-5 h-5 text-primary shrink-0" />
          <p className="text-sm text-foreground">
            Se mantiver o ritmo atual, você utilizará <strong>{Math.min(100, percentage * 1.2).toFixed(0)}%</strong> do limite até dezembro.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default LimitProgress;
