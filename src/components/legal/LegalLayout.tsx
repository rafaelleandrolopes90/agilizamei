import { ReactNode, useEffect } from "react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import { CONTROLADOR, controladorPreenchido, DATA_VIGENCIA } from "@/lib/legal";
import { AlertTriangle } from "lucide-react";

/** Moldura das páginas legais (públicas: acessíveis com ou sem login). */
export default function LegalLayout({ titulo, children }: { titulo: string; children: ReactNode }) {
  useEffect(() => { document.title = `${titulo} | MEI HUB`; window.scrollTo(0, 0); }, [titulo]);
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card print:hidden">
        <div className="container max-w-4xl px-4 h-16 flex items-center justify-between">
          <Link to="/" aria-label="Página inicial"><Logo /></Link>
          <nav className="flex gap-4 text-sm">
            <Link to="/privacidade" className="text-muted-foreground hover:text-foreground">Privacidade</Link>
            <Link to="/termos" className="text-muted-foreground hover:text-foreground">Termos de Uso</Link>
          </nav>
        </div>
      </header>
      <main className="container max-w-4xl px-4 py-10">
        <h1 className="text-3xl font-bold mb-1">{titulo}</h1>
        <p className="text-sm text-muted-foreground mb-6">Vigente desde {DATA_VIGENCIA}.</p>
        {!controladorPreenchido() && (
          <div className="mb-6 flex gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <p>Os dados de identificação da empresa responsável e do encarregado ainda não foram informados.</p>
          </div>
        )}
        <article className="space-y-6 leading-relaxed text-[15px] [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-8 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1 [&_a]:text-primary [&_a]:underline">
          {children}
        </article>
      </main>
    </div>
  );
}

/** Bloco com a identificação do controlador e do encarregado (LGPD art. 9º, III e IV; art. 41 §1º). */
export function IdentificacaoControlador() {
  const c = CONTROLADOR;
  const v = (x: string) => x || "não informado";
  return (
    <ul>
      <li><strong>Controlador:</strong> {v(c.razaoSocial)}{c.cnpj && <> — CNPJ {c.cnpj}</>}</li>
      {c.endereco && <li><strong>Endereço:</strong> {c.endereco}</li>}
      <li><strong>Contato:</strong> {c.emailContato ? <a href={`mailto:${c.emailContato}`}>{c.emailContato}</a> : v("")}</li>
      <li><strong>Encarregado pelo tratamento de dados (DPO):</strong> {v(c.encarregadoNome)}
        {(c.encarregadoEmail || c.emailContato) && <> — <a href={`mailto:${c.encarregadoEmail || c.emailContato}`}>{c.encarregadoEmail || c.emailContato}</a></>}</li>
    </ul>
  );
}
