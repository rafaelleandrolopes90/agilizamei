import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Loader2, Printer, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import NfseConfigCard from "@/components/nfse/NfseConfigCard";
import CartaoCnpj, { type DadosCnpj } from "@/components/perfil/CartaoCnpj";
import { buscarCNPJ, onlyDigits } from "@/lib/validators";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Perfil = Record<string, any>;

const Perfil = () => {
  const { user } = useAuth();
  const [perfil, setPerfil] = useState<Perfil>({});
  const [cartao, setCartao] = useState<DadosCnpj | null>(null);
  const [loading, setLoading] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  const carregarPerfil = useCallback(async () => {
    if (!user) return null;
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (data) setPerfil(data);
    return data;
  }, [user]);

  /** Busca o cartão CNPJ na base pública da Receita (BrasilAPI) e guarda uma cópia no perfil. */
  const atualizarCartao = useCallback(async (p: Perfil | null, avisar = false) => {
    const cnpj = onlyDigits(String(p?.cnpj || ""));
    if (!user || cnpj.length !== 14) return;
    setAtualizando(true);
    const d = (await buscarCNPJ(cnpj)) as DadosCnpj | null;
    setAtualizando(false);
    if (!d) {
      if (avisar) toast.error("Não foi possível consultar a Receita Federal agora. Tente novamente mais tarde.");
      return;
    }
    setCartao(d);
    const ibge = d.codigo_municipio_ibge ? String(d.codigo_municipio_ibge) : null;
    await supabase.from("profiles").update({
      dados_cnpj: d as never,
      dados_cnpj_atualizado_em: new Date().toISOString(),
      nome_empresarial: d.razao_social || p?.nome_empresarial,
      nome_fantasia: d.nome_fantasia || p?.nome_fantasia,
      atividade_principal: d.cnae_fiscal_descricao || p?.atividade_principal,
      ...(ibge ? { codigo_municipio_ibge: ibge } : {}),
    }).eq("id", user.id);
    if (avisar) toast.success("Dados atualizados com a Receita Federal");
  }, [user]);

  useEffect(() => {
    document.title = "Meu MEI | MEI HUB";
    if (!user) return;
    (async () => {
      const p = await carregarPerfil();
      if (p?.dados_cnpj) setCartao(p.dados_cnpj as unknown as DadosCnpj);
      setLoading(false);
      await atualizarCartao(p);
    })();
  }, [user, carregarPerfil, atualizarCartao]);

  if (loading) return <DashboardLayout><Loader2 className="w-8 h-8 animate-spin mx-auto mt-12" /></DashboardLayout>;

  const atualizadoEm = perfil.dados_cnpj_atualizado_em ? new Date(perfil.dados_cnpj_atualizado_em).toLocaleString("pt-BR") : null;

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Meu MEI</h1>
          <p className="text-muted-foreground">Comprovante de Inscrição e de Situação Cadastral (cartão CNPJ)</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()} disabled={!cartao}><Printer className="w-4 h-4 mr-2" />Imprimir</Button>
          <Button variant="outline" onClick={() => atualizarCartao(perfil, true)} disabled={atualizando}>
            <RefreshCw className={`w-4 h-4 mr-2 ${atualizando ? "animate-spin" : ""}`} />Atualizar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>República Federativa do Brasil — Cadastro Nacional da Pessoa Jurídica</CardTitle>
          <CardDescription>
            Dados públicos da Receita Federal. Para alterar alguma informação, use o serviço "Alteração de dados do CNPJ" (em Serviços).
            {atualizadoEm && <> Consultado em {atualizadoEm}.</>}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cartao ? <CartaoCnpj d={cartao} /> : atualizando ? (
            <Loader2 className="w-6 h-6 animate-spin mx-auto" />
          ) : (
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {onlyDigits(String(perfil.cnpj || "")).length === 14
                ? "Não foi possível carregar o cartão CNPJ agora. Toque em Atualizar."
                : "Nenhum CNPJ vinculado à sua conta."}
            </p>
          )}
        </CardContent>
      </Card>

      {user && (
        <div className="print:hidden">
          <NfseConfigCard key={String(perfil.nfse_habilitada)} perfil={perfil} onSaved={carregarPerfil} />
        </div>
      )}
    </DashboardLayout>
  );
};

export default Perfil;
