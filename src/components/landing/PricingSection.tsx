import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Sparkles, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const PricingSection = () => {
  const plans = [
    {
      name: "Gratuito",
      price: "R$ 0",
      period: "/mês",
      description: "Perfeito para começar a organizar seu MEI",
      featured: false,
      features: [
        "Dashboard básico",
        "Controle de receitas e despesas",
        "Alertas de DAS mensal",
        "Calendário de obrigações",
        "Cadastro de até 20 clientes",
        "Suporte por e-mail",
      ],
      cta: "Começar Grátis",
    },
    {
      name: "Profissional",
      price: "R$ 49",
      period: "/mês",
      description: "Para MEIs que querem crescer com controle total",
      featured: true,
      features: [
        "Tudo do plano Gratuito",
        "Relatórios avançados em PDF",
        "Emissão ilimitada de NFS-e",
        "Emissão de NF-e e NFC-e",
        "Clientes ilimitados",
        "Backup automático em nuvem",
        "Suporte prioritário",
        "Histórico completo de notas",
      ],
      cta: "Assinar Agora",
    },
  ];

  return (
    <section id="precos" className="py-24 bg-muted/30">
      <div className="container px-4">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <Badge variant="outline-primary" className="mb-4">
            <Sparkles className="w-4 h-4 mr-2" />
            Preços Simples
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Escolha o plano ideal para{" "}
            <span className="text-gradient">seu negócio</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Comece gratuitamente e faça upgrade quando precisar de mais recursos.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {plans.map((plan, index) => (
            <Card
              key={index}
              variant={plan.featured ? "pricing-featured" : "pricing"}
              className={`animate-slide-up relative ${plan.featured ? "scale-105" : ""}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {plan.featured && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <Badge className="bg-accent text-accent-foreground shadow-lg">
                    Mais Popular
                  </Badge>
                </div>
              )}
              
              <CardHeader className="text-center pb-8">
                <CardTitle className={`text-2xl ${plan.featured ? "text-primary-foreground" : "text-foreground"}`}>
                  {plan.name}
                </CardTitle>
                <div className="mt-4">
                  <span className={`text-5xl font-extrabold ${plan.featured ? "text-primary-foreground" : "text-foreground"}`}>
                    {plan.price}
                  </span>
                  <span className={`${plan.featured ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                    {plan.period}
                  </span>
                </div>
                <CardDescription className={`mt-2 ${plan.featured ? "text-primary-foreground/80" : ""}`}>
                  {plan.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pb-8">
                <ul className="space-y-4">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        plan.featured ? "bg-primary-foreground/20" : "bg-primary/10"
                      }`}>
                        <Check className={`w-3 h-3 ${plan.featured ? "text-primary-foreground" : "text-primary"}`} />
                      </div>
                      <span className={`text-sm ${plan.featured ? "text-primary-foreground/90" : "text-muted-foreground"}`}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                <Button 
                  className="w-full" 
                  size="lg"
                  variant={plan.featured ? "secondary" : "hero"}
                  asChild
                >
                  <Link to="/dashboard">
                    {plan.cta}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Trust Note */}
        <p className="text-center text-muted-foreground mt-12">
          Cancele a qualquer momento • Sem taxas ocultas • Suporte em português
        </p>
      </div>
    </section>
  );
};

export default PricingSection;
