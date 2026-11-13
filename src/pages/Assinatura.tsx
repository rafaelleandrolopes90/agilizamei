import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import GerenciarAssinatura from "@/components/legal/GerenciarAssinatura";
import { Link } from "react-router-dom";

const PLANOS = [
  {
    id: "Free",
    nome: "Gratuito",
    preco: "R$ 0",
    desc: "Para começar a organizar seu MEI",
    features: ["Dashboard básico", "Receitas e despesas", "Alertas DAS", "Calendário", "Até 20 clientes"],
  },
  {
    id: "Profissional",
    nome: "Profissional",
    preco: "R$ 49",
    desc: "Para MEIs que querem crescer",
    featured: true,
    features: ["Tudo do Gratuito", "Relatórios em PDF", "NFs ilimitadas", "Clientes ilimitados", "Backup em nuvem", "Suporte prioritário"],
  },
  {
    id: "Premium",
    nome: "Premium",
    preco: "R$ 99",
    desc: "Para o MEI que quer tudo",
    features: ["Tudo do Profissional", "Serviços contábeis inclusos", "Consultoria mensal", "DASN-SIMEI gratuito", "Atendimento dedicado"],
  },
];

const Assinatura = () => {
  const { user } = useAuth();
  const [sub, setSub] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [pedirCancelamento, setPedirCancelamento] = useState(0);

  useEffect(() => {
    document.title = "Assinatura | MEI HUB";
    if (!user) return;
    carregar();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const carregar = () => {
    if (!user) return;
    supabase.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      setSub(data);
      setLoading(false);
    });
  };

  const assinar = async (plano: string) => {
    // Voltar ao Gratuito a partir de um plano pago = cancelar (ou desistir, se dentro dos 7 dias).
    if (plano === "Free") { setPedirCancelamento((n) => n + 1); return; }
    setActing(plano);
    // TODO: integrar com Stripe Checkout via edge function 'create-checkout'
    toast.info("Integração de pagamento Stripe será habilitada em breve. Em contato com o suporte para upgrade manual.");
    setActing(null);
  };

  const planoAtual = sub?.plano || "Free";

  if (loading) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Assinatura</h1>
        <p className="text-muted-foreground">Escolha o plano ideal para o seu negócio</p>
      </div>

      <Card className="mb-6 bg-primary/5 border-primary/30">
        <CardContent className="pt-6 flex flex-wrap items-center gap-4 justify-between">
          <div className="flex items-center gap-3">
            <Crown className="w-8 h-8 text-warning" />
            <div>
              <p className="text-sm text-muted-foreground">Seu plano atual</p>
              <p className="text-2xl font-bold">{planoAtual}</p>
            </div>
          </div>
          {sub?.current_period_end && (
            <p className="text-sm text-muted-foreground">
              {sub.status === "cancel_at_period_end" ? "Ativo até" : "Renova em"} {new Date(sub.current_period_end).toLocaleDateString("pt-BR")}
            </p>
          )}
        </CardContent>
      </Card>

      <GerenciarAssinatura sub={sub} onChange={carregar} abrirCancelamento={pedirCancelamento} />

      <div className="grid md:grid-cols-3 gap-6">
        {PLANOS.map(p => {
          const ativo = planoAtual === p.id;
          return (
            <Card key={p.id} className={`relative ${p.featured ? "border-primary shadow-glow" : ""}`}>
              {p.featured && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground">Mais Popular</Badge>
              )}
              {ativo && (
                <Badge className="absolute -top-3 right-4 bg-success text-success-foreground">Plano atual</Badge>
              )}
              <CardHeader>
                <CardTitle>{p.nome}</CardTitle>
                <div><span className="text-4xl font-bold">{p.preco}</span><span className="text-muted-foreground">/mês</span></div>
                <CardDescription>{p.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />{f}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {ativo ? (
                  <Button variant="outline" className="w-full" disabled>Plano atual</Button>
                ) : (
                  <Button variant={p.featured ? "hero" : "outline"} className="w-full" disabled={!!acting} onClick={() => assinar(p.id)}>
                    {acting === p.id && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {p.id === "Free" ? "Fazer downgrade" : "Assinar"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted-foreground mt-8">
        Desista em até 7 dias com reembolso integral • Cancele quando quiser, sem multa • <Link to="/termos" className="underline">Termos de Uso</Link>
      </p>
    </DashboardLayout>
  );
};

export default Assinatura;
