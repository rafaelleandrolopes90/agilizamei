import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Search } from "lucide-react";
import { maskCNPJ, validarCNPJ, buscarCNPJ, onlyDigits, problemaSenha } from "@/lib/validators";
import { Checkbox } from "@/components/ui/checkbox";
import { VERSAO_DOCUMENTOS } from "@/lib/legal";
import Logo from "@/components/Logo";

const Cadastro = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [cnpj, setCnpj] = useState("");
  const [cnpjData, setCnpjData] = useState<any>(null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [aceite, setAceite] = useState(false);

  useEffect(() => {
    document.title = "Criar Conta | MEI HUB";
    if (user) navigate("/dashboard/perfil", { replace: true });
  }, [user, navigate]);

  const consultarCNPJ = async () => {
    if (!validarCNPJ(cnpj)) return toast.error("CNPJ inválido");
    setSearching(true);
    const data = await buscarCNPJ(cnpj);
    setSearching(false);
    if (!data) return toast.error("CNPJ não encontrado na Receita Federal");
    setCnpjData(data);
    setNome(data.razao_social || "");
    toast.success(`CNPJ encontrado: ${data.razao_social}`);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cnpjData) return toast.error("Consulte o CNPJ antes de continuar");
    const erroSenha = problemaSenha(password);
    if (erroSenha) return toast.error(erroSenha);
    if (!aceite) return toast.error("Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.");
    setLoading(true);
    const { data: criado, error } = await supabase.auth.signUp({
      email, password,
      options: {
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}dashboard/perfil`,
        data: {
          nome_empresarial: nome,
          cnpj: maskCNPJ(cnpj),
          nome_fantasia: cnpjData.nome_fantasia || "",
          atividade_principal: cnpjData.cnae_fiscal_descricao || "",
          data_abertura: cnpjData.data_inicio_atividade || "",
          telefone: cnpjData.ddd_telefone_1 || "",
          // Registro do aceite (LGPD art. 8º §2º): gravado pelo gatilho handle_new_user.
          aceite_versao: VERSAO_DOCUMENTOS,
        },
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message.includes("already") ? "Este e-mail já está cadastrado." : error.message);
    } else {
      // Se o projeto exige confirmação de e-mail, não há sessão ainda: avisar em vez de mandar para o painel.
      if (criado.session) {
        toast.success("Conta criada com sucesso!");
        navigate("/dashboard/perfil");
      } else {
        toast.success("Conta criada! Enviamos um link de confirmação para o seu e-mail.", { duration: 10000 });
        navigate("/login");
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background p-4 py-12">
      <div className="w-full max-w-lg">
        <Link to="/" className="flex justify-center mb-8" aria-label="Página inicial"><Logo tamanho="lg" /></Link>

        <Card>
          <CardHeader>
            <CardTitle>Criar nova conta</CardTitle>
            <CardDescription>Informe seu CNPJ para começar</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <Label htmlFor="cnpj">CNPJ *</Label>
                <div className="flex gap-2">
                  <Input id="cnpj" value={cnpj} onChange={e => { setCnpj(maskCNPJ(e.target.value)); setCnpjData(null); }} placeholder="00.000.000/0000-00" required />
                  <Button type="button" variant="outline" onClick={consultarCNPJ} disabled={searching || onlyDigits(cnpj).length !== 14}>
                    {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  </Button>
                </div>
                {cnpjData && (
                  <div className="mt-3 p-3 rounded-lg bg-success/5 border border-success/30 text-xs space-y-1">
                    <p><strong>Razão Social:</strong> {cnpjData.razao_social}</p>
                    {cnpjData.nome_fantasia && <p><strong>Nome Fantasia:</strong> {cnpjData.nome_fantasia}</p>}
                    {cnpjData.cnae_fiscal_descricao && <p><strong>Atividade:</strong> {cnpjData.cnae_fiscal_descricao}</p>}
                    {cnpjData.data_inicio_atividade && <p><strong>Abertura:</strong> {new Date(cnpjData.data_inicio_atividade + "T00:00:00").toLocaleDateString("pt-BR")}</p>}
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="nome">Nome empresarial *</Label>
                <Input id="nome" value={nome} onChange={e => setNome(e.target.value)} required disabled={!cnpjData} />
              </div>
              <div>
                <Label htmlFor="email">E-mail *</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="password">Senha *</Label>
                <Input id="password" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
                <p className="text-xs text-muted-foreground mt-1">Mínimo de 8 caracteres, com letras e números.</p>
              </div>
              <div className="flex items-start gap-2">
                <Checkbox id="aceite" checked={aceite} onCheckedChange={(v) => setAceite(v === true)} className="mt-0.5" />
                <Label htmlFor="aceite" className="text-sm font-normal leading-snug cursor-pointer">
                  Li e aceito os <Link to="/termos" target="_blank" className="text-primary underline">Termos de Uso</Link> e a 
                  <Link to="/privacidade" target="_blank" className="text-primary underline">Política de Privacidade</Link>, que explica como meus dados são tratados (LGPD).
                </Label>
              </div>
              <Button type="submit" variant="hero" className="w-full" disabled={loading || !cnpjData || !aceite}>
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Criar conta
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Já tem conta? <Link to="/login" className="text-primary font-semibold hover:underline">Entrar</Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Cadastro;
