import { cn } from "@/lib/utils";

export const NOME_APP = "MEI HUB";

/** Marca do aplicativo (ícone "MH" + nome). Usada no menu, na home e nas telas de acesso. */
export default function Logo({ tamanho = "md", tema = "claro", soIcone = false, className }: {
  tamanho?: "md" | "lg";
  /** "claro": texto escuro (fundos claros); "menu": cores da barra lateral; "rodape": texto do rodapé. */
  tema?: "claro" | "menu" | "rodape";
  soIcone?: boolean;
  className?: string;
}) {
  const grande = tamanho === "lg";
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span className={cn("rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow shrink-0", grande ? "w-12 h-12" : "w-10 h-10")}>
        <span className={cn("text-primary-foreground font-bold", grande ? "text-base" : "text-sm")}>MH</span>
      </span>
      {!soIcone && (
        <span className={cn("font-bold whitespace-nowrap", grande ? "text-2xl" : "text-xl",
          tema === "menu" ? "text-sidebar-foreground" : tema === "rodape" ? "" : "text-foreground")}>
          MEI<span className={tema === "menu" ? "text-sidebar-primary" : tema === "rodape" ? "text-primary" : "text-gradient"}> HUB</span>
        </span>
      )}
    </span>
  );
}
