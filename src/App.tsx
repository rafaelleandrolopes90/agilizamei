import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Clientes from "./pages/Clientes";
import Financeiro from "./pages/Financeiro";
import DAS from "./pages/DAS";
import NotasFiscais from "./pages/NotasFiscais";
import Calendario from "./pages/Calendario";
import Servicos from "./pages/Servicos";
import Perfil from "./pages/Perfil";
import MeuEspaco from "./pages/MeuEspaco";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const protect = (el: JSX.Element) => <ProtectedRoute>{el}</ProtectedRoute>;

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<Navigate to="/dashboard/perfil" replace />} />
            <Route path="/dashboard/perfil" element={protect(<Perfil />)} />
            <Route path="/dashboard/clientes" element={protect(<Clientes />)} />
            <Route path="/dashboard/financeiro" element={protect(<Financeiro />)} />
            <Route path="/dashboard/das" element={protect(<DAS />)} />
            <Route path="/dashboard/notas" element={protect(<NotasFiscais />)} />
            <Route path="/dashboard/calendario" element={protect(<Calendario />)} />
            <Route path="/dashboard/servicos" element={protect(<Servicos />)} />
            <Route path="/dashboard/meu-espaco" element={protect(<MeuEspaco />)} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
