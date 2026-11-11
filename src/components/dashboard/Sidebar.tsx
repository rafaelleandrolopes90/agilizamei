import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import { useAuth } from "@/hooks/useAuth";
import { useRole } from "@/hooks/useRole";
import { toast } from "sonner";
import {
  Wallet, Receipt, Users, Calendar, FileText, Settings, ChevronLeft, LogOut,
  Briefcase, User, Crown, Shield, Menu, X,
} from "lucide-react";

/** Página inicial da área logada (o logo leva para cá, nunca para a home pública). */
export const INICIO_PAINEL = "/dashboard/perfil";

const Sidebar = ({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) => {
  // No celular o menu fica escondido e abre pelo botão da barra superior.
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { isAdmin } = useRole();

  const handleLogout = async () => {
    await signOut();
    toast.success("Sessão encerrada");
    navigate("/login");
  };

  const menuItems = [
    { icon: User, label: "Meu MEI", href: "/dashboard/perfil" },
    { icon: Wallet, label: "Financeiro", href: "/dashboard/financeiro" },
    { icon: Receipt, label: "DAS", href: "/dashboard/das" },
    { icon: FileText, label: "Nota Fiscal", href: "/dashboard/notas" },
    { icon: Users, label: "Clientes", href: "/dashboard/clientes" },
    { icon: Calendar, label: "Calendário", href: "/dashboard/calendario" },
    { icon: Briefcase, label: "Serviços", href: "/dashboard/servicos" },
    { icon: Crown, label: "Assinatura", href: "/dashboard/assinatura" },
  ];

  const bottomItems = [
    ...(isAdmin ? [{ icon: Shield, label: "Admin", href: "/dashboard/admin" }] : []),
    { icon: Settings, label: "Meu Espaço", href: "/dashboard/meu-espaco" },
  ];

  const isActive = (href: string) => location.pathname === href;
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  // No celular o menu aberto sempre mostra os nomes; "recolhido" vale só no computador.
  const compacto = collapsed && !mobileOpen;
  const itemCls = (ativo: boolean, destaque = true) => cn(
    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
    compacto && "lg:justify-center lg:px-0",
    ativo ? cn("bg-sidebar-primary text-sidebar-primary-foreground", destaque && "shadow-glow") : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
  );
  const rotulo = (texto: string) => <span className={cn("font-medium", compacto && "lg:hidden")}>{texto}</span>;

  return (
    <>
      <header className="lg:hidden fixed top-0 inset-x-0 h-14 bg-sidebar z-40 flex items-center gap-3 px-4 shadow">
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} className="text-sidebar-foreground hover:bg-sidebar-accent" aria-label="Abrir menu">
          <Menu className="w-6 h-6" />
        </Button>
        <Link to={INICIO_PAINEL} aria-label="Início do painel"><Logo tema="menu" soIcone={false} className="scale-90 origin-left" /></Link>
      </header>
      {mobileOpen && <div className="lg:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setMobileOpen(false)} aria-hidden />}
      <aside className={cn("fixed left-0 top-0 h-full bg-sidebar z-50 transition-all duration-300 flex flex-col lg:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full", collapsed ? "w-64 lg:w-20" : "w-64")}>
        <div className={cn("p-4 flex items-center justify-between border-b border-sidebar-border", compacto && "lg:flex-col lg:gap-2")}>
          <Link to={INICIO_PAINEL} aria-label="Início do painel"><Logo tema="menu" soIcone={compacto} /></Link>
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="text-sidebar-foreground hover:bg-sidebar-accent lg:hidden" aria-label="Fechar menu">
            <X className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onToggle} className="text-sidebar-foreground hover:bg-sidebar-accent hidden lg:flex" aria-label={collapsed ? "Expandir menu" : "Recolher menu"}>
            <ChevronLeft className={cn("w-5 h-5 transition-transform", collapsed && "rotate-180")} />
          </Button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <Link key={item.href} to={item.href} className={itemCls(isActive(item.href))} title={compacto ? item.label : undefined}>
              <item.icon className="w-5 h-5 shrink-0" />
              {rotulo(item.label)}
            </Link>
          ))}
        </nav>

        <div className="p-4 space-y-2 border-t border-sidebar-border">
          {bottomItems.map((item) => (
            <Link key={item.href} to={item.href} className={itemCls(isActive(item.href), false)} title={compacto ? item.label : undefined}>
              <item.icon className="w-5 h-5 shrink-0" />
              {rotulo(item.label)}
            </Link>
          ))}
          <Button onClick={handleLogout} variant="ghost" title={compacto ? "Sair" : undefined}
            className={cn("w-full justify-start gap-3 px-4 py-3 text-sidebar-foreground hover:bg-destructive/20 hover:text-destructive", compacto && "lg:justify-center lg:px-0")}>
            <LogOut className="w-5 h-5 shrink-0" />
            {rotulo("Sair")}
          </Button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
