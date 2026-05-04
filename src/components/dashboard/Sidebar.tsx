import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import {
  LayoutDashboard,
  Wallet,
  Receipt,
  Users,
  Calendar,
  FileText,
  Settings,
  HelpCircle,
  ChevronLeft,
  LogOut,
  Briefcase,
  User,
} from "lucide-react";

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const handleLogout = async () => {
    await signOut();
    toast.success("Sessão encerrada");
    navigate("/auth");
  };

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: Wallet, label: "Financeiro", href: "/dashboard/financeiro" },
    { icon: Receipt, label: "DAS", href: "/dashboard/das" },
    { icon: FileText, label: "Notas Fiscais", href: "/dashboard/notas" },
    { icon: Users, label: "Clientes", href: "/dashboard/clientes" },
    { icon: Calendar, label: "Calendário", href: "/dashboard/calendario" },
    { icon: Briefcase, label: "Serviços", href: "/dashboard/servicos" },
  ];

  const bottomItems = [
    { icon: User, label: "Meu MEI", href: "/dashboard/perfil" },
    { icon: Settings, label: "Configurações", href: "/dashboard/config" },
    { icon: HelpCircle, label: "Ajuda", href: "/dashboard/ajuda" },
  ];

  const isActive = (href: string) => location.pathname === href;

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full bg-sidebar z-50 transition-all duration-300 flex flex-col",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow shrink-0">
            <span className="text-primary-foreground font-bold text-sm">360</span>
          </div>
          {!collapsed && (
            <span className="text-xl font-bold text-sidebar-foreground">
              MEI PLUS<span className="text-sidebar-primary"> 360</span>
            </span>
          )}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="text-sidebar-foreground hover:bg-sidebar-accent hidden lg:flex"
        >
          <ChevronLeft className={cn("w-5 h-5 transition-transform", collapsed && "rotate-180")} />
        </Button>
      </div>

      {/* Menu */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
              isActive(item.href)
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-glow"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="font-medium">{item.label}</span>}
          </Link>
        ))}
      </nav>

      {/* Bottom Menu */}
      <div className="p-4 space-y-2 border-t border-sidebar-border">
        {bottomItems.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
              isActive(item.href)
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="font-medium">{item.label}</span>}
          </Link>
        ))}

        <Button
          onClick={handleLogout}
          variant="ghost"
          className={cn(
            "w-full justify-start gap-3 px-4 py-3 text-sidebar-foreground hover:bg-destructive/20 hover:text-destructive",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="font-medium">Sair</span>}
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;
