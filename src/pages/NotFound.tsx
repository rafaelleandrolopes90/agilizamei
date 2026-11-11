import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import { useAuth } from "@/hooks/useAuth";

const NotFound = () => {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    document.title = "Página não encontrada | MEI HUB";
    console.error("404: rota inexistente:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="text-center space-y-4">
        <Logo tamanho="lg" className="justify-center" />
        <h1 className="text-4xl font-bold">404</h1>
        <p className="text-xl text-muted-foreground">Ops! Esta página não existe.</p>
        <Button variant="hero" asChild>
          <Link to={user ? "/dashboard/perfil" : "/"}>{user ? "Voltar para o painel" : "Ir para a página inicial"}</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
