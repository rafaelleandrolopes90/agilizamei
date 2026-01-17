import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const HeroSection = () => {
  const highlights = [
    "Controle financeiro simplificado",
    "Alertas de DAS automáticos",
    "Emissão de notas fiscais",
  ];

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-hero">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: "1s" }} />
        <div className="absolute top-1/2 right-1/3 w-64 h-64 bg-primary-glow/5 rounded-full blur-2xl animate-float" />
      </div>

      {/* Grid Pattern Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <div className="container relative z-10 px-4 pt-24 pb-16">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="animate-slide-up mb-8">
            <Badge variant="outline" className="border-primary-foreground/30 text-primary-foreground/90 px-4 py-2 text-sm">
              <Sparkles className="w-4 h-4 mr-2" />
              A plataforma completa para seu MEI
            </Badge>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-primary-foreground mb-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            Gerencie seu MEI
            <br />
            <span className="text-gradient">com simplicidade</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-primary-foreground/70 max-w-2xl mx-auto mb-8 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            Controle financeiro, notas fiscais, lembretes de DAS e muito mais. 
            Tudo que seu negócio precisa em um único lugar.
          </p>

          {/* Highlights */}
          <div className="flex flex-wrap justify-center gap-4 mb-10 animate-slide-up" style={{ animationDelay: "0.3s" }}>
            {highlights.map((item, index) => (
              <div 
                key={index}
                className="flex items-center gap-2 text-primary-foreground/80"
              >
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">{item}</span>
              </div>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row justify-center gap-4 animate-slide-up" style={{ animationDelay: "0.4s" }}>
            <Button size="xl" variant="hero" asChild>
              <Link to="/dashboard">
                Começar Grátis
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button size="xl" variant="hero-outline" asChild>
              <a href="#funcionalidades">
                Conhecer Funcionalidades
              </a>
            </Button>
          </div>

          {/* Trust Badge */}
          <p className="mt-8 text-sm text-primary-foreground/50 animate-fade-in" style={{ animationDelay: "0.6s" }}>
            Sem cartão de crédito • Comece em menos de 2 minutos
          </p>
        </div>

        {/* Dashboard Preview */}
        <div className="mt-16 max-w-5xl mx-auto animate-slide-up" style={{ animationDelay: "0.5s" }}>
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-primary rounded-3xl opacity-20 blur-xl" />
            <div className="relative glass rounded-2xl p-2 shadow-2xl">
              <div className="bg-card rounded-xl overflow-hidden">
                <div className="h-8 bg-muted flex items-center px-4 gap-2">
                  <div className="w-3 h-3 rounded-full bg-destructive/50" />
                  <div className="w-3 h-3 rounded-full bg-warning/50" />
                  <div className="w-3 h-3 rounded-full bg-success/50" />
                </div>
                <div className="p-6 bg-gradient-card min-h-[300px] flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
                      <span className="text-2xl font-bold text-primary-foreground">360</span>
                    </div>
                    <p className="font-medium">Dashboard MEI PLUS 360</p>
                    <p className="text-sm mt-1">Acesse o dashboard para visualizar</p>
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
