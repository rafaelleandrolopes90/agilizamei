import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  LayoutDashboard, 
  Wallet, 
  Receipt, 
  Users, 
  Calendar, 
  UserCircle,
  TrendingUp,
  Bell,
  FileText,
  PieChart
} from "lucide-react";

const FeaturesSection = () => {
  const features = [
    {
      icon: LayoutDashboard,
      title: "Dashboard Inteligente",
      description: "Visualize seu faturamento mensal e anual, acompanhe o limite do MEI e receba alertas de obrigações.",
    },
    {
      icon: Wallet,
      title: "Controle Financeiro",
      description: "Cadastre receitas e despesas, organize por categorias e exporte relatórios em PDF.",
    },
    {
      icon: Receipt,
      title: "Gestão de DAS",
      description: "Lembretes automáticos mensais, histórico de pagamentos e avisos de atraso.",
    },
    {
      icon: Users,
      title: "Clientes e Vendas",
      description: "Cadastre clientes, registre serviços prestados e acompanhe seu histórico de vendas.",
    },
    {
      icon: Calendar,
      title: "Calendário do MEI",
      description: "Acompanhe DAS mensal, declaração anual e receba notificações automáticas.",
    },
    {
      icon: FileText,
      title: "Notas Fiscais",
      description: "Emita NFS-e, NF-e e NFC-e com numeração automática e histórico completo.",
    },
  ];

  const stats = [
    { icon: TrendingUp, value: "98%", label: "Satisfação" },
    { icon: Bell, value: "0", label: "Multas por atraso" },
    { icon: PieChart, value: "30min", label: "Economizados/dia" },
    { icon: UserCircle, value: "10mil+", label: "MEIs ativos" },
  ];

  return (
    <section id="funcionalidades" className="py-24 bg-background">
      <div className="container px-4">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Tudo que você precisa para{" "}
            <span className="text-gradient">gerenciar seu MEI</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Funcionalidades pensadas para simplificar sua rotina e manter suas obrigações em dia.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
          {stats.map((stat, index) => (
            <Card key={index} variant="stat" className="animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <stat.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index} 
              variant="feature"
              className="animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardHeader>
                <div className="w-14 h-14 rounded-2xl bg-gradient-primary flex items-center justify-center mb-4 shadow-glow">
                  <feature.icon className="w-7 h-7 text-primary-foreground" />
                </div>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
