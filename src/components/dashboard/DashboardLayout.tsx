import { ReactNode, useState } from "react";
import Sidebar from "@/components/dashboard/Sidebar";
import ConsentGate from "@/components/legal/ConsentGate";
import { cn } from "@/lib/utils";

const CHAVE_MENU = "meihub:menu-recolhido";
const lerPreferencia = () => { try { return localStorage.getItem(CHAVE_MENU) === "1"; } catch { return false; } };

const DashboardLayout = ({ children }: { children: ReactNode }) => {
  // O estado fica aqui para o conteúdo acompanhar a largura do menu (antes sobrava uma faixa vazia).
  const [recolhido, setRecolhido] = useState(lerPreferencia);
  const alternar = () => setRecolhido((v) => {
    try { localStorage.setItem(CHAVE_MENU, v ? "0" : "1"); } catch { /* sem armazenamento local */ }
    return !v;
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="print:hidden"><Sidebar collapsed={recolhido} onToggle={alternar} /></div>
      <ConsentGate />
      <main className={cn("print:pl-0 pt-20 lg:pt-4 print:pt-4 pb-12 transition-all duration-300", recolhido ? "lg:pl-20" : "lg:pl-64")}>
        <div className="container px-4 lg:px-8 max-w-7xl">{children}</div>
      </main>
    </div>
  );
};

export default DashboardLayout;
