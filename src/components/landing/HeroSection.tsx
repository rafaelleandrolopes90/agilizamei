import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, CheckCircle2, Sparkles, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { useAuth } from "@/hooks/useAuth";

const HeroSection = () => {
  const { user } = useAuth();
  const highlights = [
    "Controle financeiro simplificado",
    "Alertas de DAS automáticos",
    "Emissão de notas fiscais",
  ];

  const barData = [
    { mes: "Jan", Receitas: 6200, Despesas: 1800 },
    { mes: "Fev", Receitas: 7100, Despesas: 2100 },
    { mes: "Mar", Receitas: 5900, Despesas: 1700 },
    { mes: "Abr", Receitas: 8300, Despesas: 2400 },
    { mes: "Mai", Receitas: 7800, Despesas: 2000 },
    { mes: "Jun", Receitas: 8450, Despesas: 2130 },
  ];
  const pieData = [
    { name: "Aluguel", value: 800 },
    { name: "Material", value: 430 },
    { name: "Transporte", value: 380 },
    { name: "Software", value: 320 },
    { name: "Outros", value: 200 },
  ];
  const PIE_COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))"];

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-hero">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: "1s" }} />
      </div>

      <div className="container relative z-10 px-4 pt-24 pb-16">
        <div className="max-w-4xl mx-auto text-center">
          <div className="animate-slide-up mb-8">
            <Badge variant="outline" className="border-primary-foreground/30 text-primary-foreground/90 px-4 py-2 text-sm">
              <Sparkles className="w-4 h-4 mr-2" />
              A plataforma completa para seu MEI
            </Badge>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-primary-foreground mb-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            Gerencie seu MEI
            <br />
            <span className="text-gradient">com simplicidade</span>
          </h1>

          <p className="text-lg md:text-xl text-primary-foreground/70 max-w-2xl mx-auto mb-8 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            Controle financeiro, notas fiscais, lembretes de DAS e muito mais.
            Tudo que seu negócio precisa em um único lugar.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-10 animate-slide-up" style={{ animationDelay: "0.3s" }}>
            {highlights.map((item, index) => (
              <div key={index} className="flex items-center gap-2 text-primary-foreground/80">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">{item}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-4 animate-slide-up" style={{ animationDelay: "0.4s" }}>
            {user ? (
              <Button size="xl" variant="hero" asChild>
                <Link to="/dashboard/perfil">Acessar meu painel<ArrowRight className="w-5 h-5 ml-2" /></Link>
              </Button>
            ) : (
              <>
                <Button size="xl" variant="hero" asChild>
                  <Link to="/cadastro">Criar Conta Grátis<ArrowRight className="w-5 h-5 ml-2" /></Link>
                </Button>
                <Button size="xl" variant="hero-outline" asChild>
                  <Link to="/login">Entrar</Link>
                </Button>
              </>
            )}
          </div>

          {!user && (
            <p className="mt-8 text-sm text-primary-foreground/50 animate-fade-in" style={{ animationDelay: "0.6s" }}>
              Sem cartão de crédito • Comece em menos de 2 minutos
            </p>
          )}
        </div>

        {/* Mockup de dashboard fictício */}
        <div className="mt-16 max-w-5xl mx-auto animate-slide-up" style={{ animationDelay: "0.5s" }}>
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-primary rounded-3xl opacity-20 blur-xl" />
            <div className="relative glass rounded-2xl p-2 shadow-2xl">
              <div className="bg-card rounded-xl overflow-hidden">
                <div className="h-8 bg-muted flex items-center px-4 gap-2 justify-between">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-destructive/50" />
                    <div className="w-3 h-3 rounded-full bg-warning/50" />
                    <div className="w-3 h-3 rounded-full bg-success/50" />
                  </div>
                  <Badge className="bg-accent text-accent-foreground text-[10px]">Experimente Grátis</Badge>
                </div>
                <div className="p-6 bg-gradient-card">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <div className="rounded-xl p-4 bg-success/10 border border-success/30">
                      <div className="flex items-center gap-2 text-success text-xs"><TrendingUp className="w-4 h-4" />Receitas do Mês</div>
                      <p className="text-2xl font-bold text-foreground mt-2">R$ 8.450,00</p>
                    </div>
                    <div className="rounded-xl p-4 bg-destructive/10 border border-destructive/30">
                      <div className="flex items-center gap-2 text-destructive text-xs"><TrendingDown className="w-4 h-4" />Despesas do Mês</div>
                      <p className="text-2xl font-bold text-foreground mt-2">R$ 2.130,00</p>
                    </div>
                    <div className="rounded-xl p-4 bg-primary/10 border border-primary/30">
                      <div className="flex items-center gap-2 text-primary text-xs"><Wallet className="w-4 h-4" />Saldo</div>
                      <p className="text-2xl font-bold text-foreground mt-2">R$ 6.320,00</p>
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="rounded-xl p-3 bg-background/60 border border-border">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Receitas x Despesas (Jan-Jun)</p>
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={barData}>
                          <XAxis dataKey="mes" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                          <YAxis hide />
                          <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                          <Bar dataKey="Receitas" fill="hsl(var(--success))" radius={[3, 3, 0, 0]} />
                          <Bar dataKey="Despesas" fill="hsl(var(--destructive))" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="rounded-xl p-3 bg-background/60 border border-border">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Despesas por categoria</p>
                      <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                          <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={55}>
                            {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
