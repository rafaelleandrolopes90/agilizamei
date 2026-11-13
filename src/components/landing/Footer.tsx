import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Logo from "@/components/Logo";

const Footer = () => {
  const { user } = useAuth();
  const footerLinks = {
    produto: [
      { label: "Funcionalidades", href: "/#funcionalidades" },
      { label: "Preços", href: "/#precos" },
      { label: "Serviços", href: "/#servicos" },
    ],
    legal: [
      { label: "Política de Privacidade", href: "/privacidade" },
      { label: "Termos de Uso", href: "/termos" },
    ],
    conta: user
      ? [{ label: "Acessar meu painel", href: "/dashboard/perfil" }, { label: "Meu Espaço", href: "/dashboard/meu-espaco" }]
      : [
        { label: "Entrar", href: "/login" },
        { label: "Criar conta", href: "/cadastro" },
        { label: "Esqueci minha senha", href: "/esqueci-senha" },
      ],
  };

  return (
    <footer className="bg-secondary text-secondary-foreground py-16">
      <div className="container px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="inline-flex mb-4" aria-label="Página inicial"><Logo tema="rodape" /></Link>
            <p className="text-secondary-foreground/70 text-sm">
              A plataforma completa para gerenciar seu MEI com simplicidade e segurança.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold mb-4">Produto</h4>
            <ul className="space-y-2">
              {footerLinks.produto.map((link) => (
                <li key={link.label}>
                  <a 
                    href={link.href} 
                    className="text-secondary-foreground/70 hover:text-secondary-foreground text-sm transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Sua conta</h4>
            <ul className="space-y-2">
              {footerLinks.conta.map((link) => (
                <li key={link.label}>
                  <Link to={link.href} className="text-secondary-foreground/70 hover:text-secondary-foreground text-sm transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Legal</h4>
            <ul className="space-y-2">
              {footerLinks.legal.map((link) => (
                <li key={link.label}>
                  <Link to={link.href} className="text-secondary-foreground/70 hover:text-secondary-foreground text-sm transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 border-t border-secondary-foreground/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-secondary-foreground/50 text-sm">
            © {new Date().getFullYear()} MEI HUB. Todos os direitos reservados.
          </p>
          <p className="text-secondary-foreground/50 text-sm">
            Feito com ❤️ para empreendedores brasileiros
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
