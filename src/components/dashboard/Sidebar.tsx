import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useRole } from "@/hooks/useRole";
import { toast } from "sonner";
import {
  Wallet, Receipt, Users, Calendar, FileText, Settings, ChevronLeft, LogOut,
  Briefcase, User, Crown, Shield, Menu, X,
} from "lucide-react";

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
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

  return (
    <>
    <header className="lg:hidden fixed top-0 inset-x-0 h-14 bg-sidebar z-40 flex items-center gap-3 px-4 shadow">
      <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} className="text-sidebar-foreground hover:bg-sidebar-accent" aria-label="Abrir menu">
        <Menu className="w-6 h-6" />
      </Button>
      <span className="text-lg font-bold text-sidebar-foreground">TOTAL<span className="text-sidebar-primary"> MEI</span></span>
    </header>
    {mobileOpen && <div className="lg:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setMobileOpen(false)} aria-hidden />}
    <aside className={cn("fixed left-0 top-0 h-full bg-sidebar z-50 transition-all duration-300 flex flex-col lg:translate-x-0",
      mobileOpen ? "translate-x-0" : "-translate-x-full", collapsed ? "w-64 lg:w-20" : "w-64")}>
      <div className="p-4 flex items-center justify-between border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow shrink-0">
            <span className="text-primary-foreground font-bold text-sm">TM</span>
          </div>
          {!collapsed && (
            <span className="text-xl font-bold text-sidebar-foreground">
              TOTAL<span className="text-sidebar-primary"> MEI</span>
            </span>
          )}
        </Link>
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="text-sidebar-foreground hover:bg-sidebar-accent lg:hidden" aria-label="Fechar menu">
          <X className="w-5 h-5" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setCollapsed(!collapsed)} className="text-sidebar-foreground hover:bg-sidebar-accent hidden lg:flex">
          <ChevronLeft className={cn("w-5 h-5 transition-transform", collapsed && "rotate-180")} />
        </Button>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <Link key={item.href} to={item.href}
            className={cn("flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
              isActive(item.href) ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-glow" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}>
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="font-medium">{item.label}</span>}
          </Link>
        ))}
      </nav>

      <div className="p-4 space-y-2 border-t border-sidebar-border">
        {bottomItems.map((item) => (
          <Link key={item.href} to={item.href}
            className={cn("flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
              isActive(item.href) ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}>
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="font-medium">{item.label}</span>}
          </Link>
        ))}

        <Button onClick={handleLogout} variant="ghost"
          className={cn("w-full justify-start gap-3 px-4 py-3 text-sidebar-foreground hover:bg-destructive/20 hover:text-destructive", collapsed && "justify-center")}>
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="font-medium">Sair</span>}
        </Button>
      </div>
    </aside>
    </>
  );
};

export default Sidebar;
