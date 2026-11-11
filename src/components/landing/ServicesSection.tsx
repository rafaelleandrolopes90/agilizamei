import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileCheck, 
  FileEdit, 
  FileMinus, 
  FileStack, 
  FileText,
  Clock,
  ArrowRight
} from "lucide-react";

const ServicesSection = () => {
  const { user } = useAuth();
  // Logado: vai direto para a contratação; sem conta: cria a conta primeiro.
  const destino = user ? "/dashboard/servicos" : "/cadastro";
  const services = [
    {
      icon: FileCheck,
      title: "Declaração Anual do MEI",
      description: "Sua declaração obrigatória feita com segurança e no prazo.",
      price: "R$ 79,00",
      duration: "Até 24h úteis",
    },
    {
      icon: FileEdit,
      title: "Alteração de dados do CNPJ",
      description: "Altere endereço, atividade ou qualquer dado do seu CNPJ.",
      price: "R$ 79,00",
      duration: "Até 3 dias úteis",
    },
    {
      icon: FileMinus,
      title: "Fechar / Baixar CNPJ",
      description: "Encerramento correto do CNPJ sem dívidas futuras.",
      price: "R$ 99,00",
      duration: "Até 5 dias úteis",
    },
    {
      icon: FileStack,
      title: "Parcelamento / Regularização de Débitos",
      description: "Regularize seus débitos com a Receita Federal e INSS.",
      price: "R$ 99,00",
      duration: "Até 5 dias úteis",
    },
    {
      icon: FileText,
      title: "Documentação Oficial do MEI",
      description: "Certificado MEI, CCMEI e documentos oficiais do seu CNPJ.",
      price: "R$ 69,00",
      duration: "Até 1 dia útil",
    },
  ];

  return (
    <section id="servicos" className="py-24 bg-background">
      <div className="container px-4">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <Badge variant="outline-primary" className="mb-4">
            Serviços Especializados
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Serviços para MEI{" "}
            <span className="text-gradient">sob demanda</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Contrate serviços avulsos realizados por especialistas. Praticidade e segurança para resolver suas pendências.
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {services.map((service, index) => (
            <Card 
              key={index} 
              variant="interactive"
              className="animate-slide-up group"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardHeader>
                <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-4 group-hover:bg-primary transition-colors">
                  <service.icon className="w-7 h-7 text-secondary-foreground group-hover:text-primary-foreground transition-colors" />
                </div>
                <CardTitle className="text-xl">{service.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <CardDescription className="text-base">
                  {service.description}
                </CardDescription>
                
                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <div>
                    <p className="text-lg font-bold text-foreground">{service.price}</p>
                    <div className="flex items-center gap-1 text-muted-foreground text-sm">
                      <Clock className="w-4 h-4" />
                      {service.duration}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" asChild className="group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                    <Link to={destino}>
                      Contratar
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-12">
          <p className="text-muted-foreground mb-4">
            Precisa de um serviço personalizado?
          </p>
          <Button variant="secondary" size="lg" asChild>
            <Link to={destino}>Falar com Especialista</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
