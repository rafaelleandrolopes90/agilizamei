import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Download, FileText, Loader2, Send, ShieldCheck, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { COMPARTILHAMENTOS, TIPOS_PEDIDO } from "@/lib/legal";


interface Pedido { id: string; tipo: string; mensagem: string | null; status: string; resposta: string | null; prazo_resposta: string; created_at: string }

// Tabelas exportadas (colunas explícitas onde há conteúdo cifrado ou muito grande).
const EXPORTAR: { tabela: string; colunas?: string }[] = [
  { tabela: "profiles" }, { tabela: "clientes" }, { tabela: "receitas" }, { tabela: "despesas" },
  { tabela: "notas_fiscais" }, { tabela: "guias_das", colunas: "id, competencia, valor, valor_principal, valor_multa, valor_juros, data_vencimento, status, data_pagamento, numero_documento, origem, created_at" },
  { tabela: "lembretes" }, { tabela: "servicos_cadastrados" }, { tabela: "produtos" },
  { tabela: "solicitacoes_servicos", colunas: "id, servico_id, servico_nome, nome, email, telefone, cnpj, mensagem, status, valor, dados_extras, mensagem_cliente, created_at, concluido_em" },
  { tabela: "subscriptions" }, { tabela: "solicitacoes_assinatura" }, { tabela: "consentimentos" }, { tabela: "solicitacoes_lgpd" },
];

export default function PrivacidadeDados() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [exportando, setExportando] = useState(false);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [tipo, setTipo] = useState("confirmacao_acesso");
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [excluirOpen, setExcluirOpen] = useState(false);
  const [confirmacao, setConfirmacao] = useState("");
  const [senha, setSenha] = useState("");
  const [excluindo, setExcluindo] = useState(false);

  const carregarPedidos = async () => {
    const { data } = await supabase.from("solicitacoes_lgpd").select("*").order("created_at", { ascending: false });
    setPedidos((data || []) as Pedido[]);
  };
  useEffect(() => { if (user) carregarPedidos(); }, [user]);

  /** Acesso e portabilidade (art. 18, II e V; art. 19 §3º): cópia integral em formato reutilizável (JSON). */
  const baixarDados = async () => {
    if (!user) return;
    setExportando(true);
    try {
      const resultado: Record<string, unknown> = {
        gerado_em: new Date().toISOString(),
        titular: { id: user.id, email: user.email, conta_criada_em: user.created_at },
        observacao: "Cópia dos seus dados no MEI HUB. O certificado digital e as senhas do gov.br ficam guardados criptografados e não são exportados. Os PDFs das guias DAS podem ser baixados na tela DAS.",
      };
      for (const { tabela, colunas } of EXPORTAR) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (supabase.from(tabela as any) as any).select(colunas || "*");
        resultado[tabela] = error ? { erro: error.message } : data;
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(resultado, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = `meus-dados-mei-hub-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success("Arquivo com todos os seus dados baixado.");
    } catch (e) { toast.error((e as Error).message); } finally { setExportando(false); }
  };

  const enviarPedido = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setEnviando(true);
    const { error } = await supabase.from("solicitacoes_lgpd").insert({ user_id: user.id, tipo, mensagem: mensagem.trim() || null });
    setEnviando(false);
    if (error) return toast.error(error.message);
    toast.success("Pedido registrado. A resposta completa será dada em até 15 dias (LGPD, art. 19).");
    setMensagem(""); carregarPedidos();
  };

  /** Eliminação (art. 18, VI): confirma a senha antes de apagar tudo. */
  const excluirConta = async () => {
    if (!user?.email) return;
    setExcluindo(true);
    try {
      const { error: errSenha } = await supabase.auth.signInWithPassword({ email: user.email, password: senha });
      if (errSenha) throw new Error("Senha incorreta.");
      const { data, error } = await supabase.functions.invoke("conta-excluir", { body: { confirmacao } });
      if (error || data?.error) throw new Error(data?.error || "Não foi possível excluir a conta agora.");
      await signOut().catch(() => null);
      toast.success("Sua conta e seus dados foram excluídos.");
      navigate("/", { replace: true });
    } catch (e) { toast.error((e as Error).message); } finally { setExcluindo(false); }
  };

  const dataBR = (iso: string) => new Date(iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleDateString("pt-BR");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-primary" />Seus direitos (LGPD)</CardTitle>
          <CardDescription>
            Você controla seus dados. Veja a <Link to="/privacidade" className="text-primary underline">Política de Privacidade</Link> e
            os <Link to="/termos" className="text-primary underline">Termos de Uso</Link>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="text-sm">
            <p className="font-medium">Baixar todos os meus dados</p>
            <p className="text-muted-foreground">Cópia completa em arquivo JSON, na hora (acesso e portabilidade – art. 18, II e V).</p>
          </div>
          <Button variant="hero" onClick={baixarDados} disabled={exportando}>
            {exportando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}Baixar meus dados
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="w-5 h-5 text-primary" />Fazer um pedido sobre meus dados</CardTitle>
          <CardDescription>Gratuito. A resposta completa é dada em até 15 dias (art. 19). Você também pode recorrer à ANPD e aos órgãos de defesa do consumidor.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={enviarPedido} className="space-y-3">
            <div>
              <Label>Tipo de pedido</Label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(TIPOS_PEDIDO).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label htmlFor="lgpd-msg">Detalhes (opcional)</Label><Textarea id="lgpd-msg" maxLength={2000} value={mensagem} onChange={(e) => setMensagem(e.target.value)} placeholder="Ex.: qual dado está errado e qual é o correto" /></div>
            <Button type="submit" variant="outline" disabled={enviando}>{enviando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}Enviar pedido</Button>
          </form>
          {pedidos.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Meus pedidos</p>
              {pedidos.map((p) => (
                <div key={p.id} className="p-3 rounded-lg bg-muted/30 text-sm space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{TIPOS_PEDIDO[p.tipo] || p.tipo}</span>
                    <Badge variant={p.status === "Respondida" ? "default" : p.status === "Recusada" ? "destructive" : "secondary"}>{p.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Protocolo {p.id.slice(0, 8).toUpperCase()} • aberto em {dataBR(p.created_at)} • prazo {dataBR(p.prazo_resposta)}</p>
                  {p.resposta && <p className="text-sm border-l-2 border-primary pl-2">{p.resposta}</p>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Share2 className="w-5 h-5 text-primary" />Com quem seus dados são compartilhados</CardTitle>
          <CardDescription>Somente o necessário para o serviço funcionar (art. 18, VII). Não vendemos dados.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="text-sm space-y-2">
            {COMPARTILHAMENTOS.map((c) => <li key={c.quem}><strong>{c.quem}:</strong> {c.finalidade}</li>)}
          </ul>
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2"><AlertTriangle className="w-5 h-5" />Excluir conta e dados</CardTitle>
          <CardDescription>
            Apaga sua conta e todos os dados guardados no MEI HUB (art. 18, VI). É permanente. Antes, baixe seus dados e os
            XML das notas: a guarda dos documentos fiscais é obrigação do MEI.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => { setConfirmacao(""); setSenha(""); setExcluirOpen(true); }}>Excluir minha conta</Button>
        </CardContent>
      </Card>

      <Dialog open={excluirOpen} onOpenChange={setExcluirOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir conta definitivamente</DialogTitle>
            <DialogDescription>Todos os seus dados (cadastro, clientes, notas, financeiro, certificado digital e solicitações) serão apagados. Não é possível desfazer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label htmlFor="excl-senha">Sua senha</Label><Input id="excl-senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} /></div>
            <div><Label htmlFor="excl-conf">Digite EXCLUIR para confirmar</Label><Input id="excl-conf" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value.toUpperCase())} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExcluirOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={excluirConta} disabled={excluindo || confirmacao !== "EXCLUIR" || !senha}>
              {excluindo && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Excluir tudo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
