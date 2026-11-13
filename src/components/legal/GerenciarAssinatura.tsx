import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { DIAS_ARREPENDIMENTO, limiteArrependimento } from "@/lib/legal";

interface Sub { plano: string | null; status: string | null; iniciado_em: string | null; cancelado_em: string | null; current_period_end: string | null; updated_at: string; created_at: string }
interface Pedido { id: string; tipo: string; plano: string; reembolso_devido: boolean; status: string; created_at: string }
type Tipo = "arrependimento" | "cancelamento";

const dataHora = (d: Date | string) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

/** Desistência em 7 dias com reembolso (CDC art. 49) ou cancelamento sem reembolso depois disso. */
export default function GerenciarAssinatura({ sub, onChange, abrirCancelamento }: { sub: Sub | null; onChange: () => void; abrirCancelamento?: number }) {
  const { user } = useAuth();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [confirmar, setConfirmar] = useState<Tipo | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [confirmacao, setConfirmacao] = useState<{ protocolo: string; mensagem: string } | null>(null);

  const carregar = async () => {
    if (!user) return;
    const { data } = await supabase.from("solicitacoes_assinatura").select("*").order("created_at", { ascending: false });
    setPedidos((data || []) as Pedido[]);
  };
  useEffect(() => { carregar(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const pago = !!sub?.plano && sub.plano !== "Free";
  const contratadoEm = sub ? new Date(sub.iniciado_em ?? sub.updated_at ?? sub.created_at) : null;
  const limite = contratadoEm ? limiteArrependimento(contratadoEm) : null;
  const dentroDoPrazo = !!limite && new Date() <= limite;
  const jaCancelada = sub?.status === "cancel_at_period_end" || sub?.status === "canceled";

  useEffect(() => {
    if (abrirCancelamento && pago && !jaCancelada) setConfirmar(dentroDoPrazo ? "arrependimento" : "cancelamento");
  }, [abrirCancelamento]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = async () => {
    if (!confirmar) return;
    setEnviando(true);
    const { data, error } = await supabase.functions.invoke("assinatura-cancelar", { body: { tipo: confirmar } });
    setEnviando(false);
    let msg = data?.error as string | undefined;
    if (!msg && error && "context" in error) { try { msg = (await (error as { context: Response }).context.json())?.error; } catch { /* ignore */ } }
    if (error || msg) return toast.error(msg || "Não foi possível registrar agora. Tente novamente.");
    setConfirmar(null);
    // Confirmação imediata do recebimento (Decreto 7.962/2013, art. 5º §4º).
    setConfirmacao({ protocolo: String(data.protocolo).slice(0, 8).toUpperCase(), mensagem: data.mensagem || "Pedido registrado." });
    carregar(); onChange();
  };

  return (
    <>
      {pago && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Gerenciar assinatura</CardTitle>
            <CardDescription>
              Contratado em {contratadoEm && dataHora(contratadoEm)}.{" "}
              {jaCancelada
                ? "Assinatura cancelada: não haverá novas cobranças."
                : dentroDoPrazo
                  ? <>Você pode desistir com <strong>reembolso integral</strong> até <strong>{limite && dataHora(limite)}</strong> ({DIAS_ARREPENDIMENTO} dias – Código de Defesa do Consumidor, art. 49).</>
                  : <>O prazo de {DIAS_ARREPENDIMENTO} dias para desistir com reembolso terminou em {limite && dataHora(limite)}. Você pode cancelar quando quiser, sem multa e sem novas cobranças.</>}
            </CardDescription>
          </CardHeader>
          {!jaCancelada && (
            <CardContent className="flex flex-wrap gap-3">
              {dentroDoPrazo && (
                <Button variant="destructive" onClick={() => setConfirmar("arrependimento")}><RotateCcw className="w-4 h-4 mr-2" />Desistir e pedir reembolso</Button>
              )}
              <Button variant="outline" onClick={() => setConfirmar("cancelamento")}><XCircle className="w-4 h-4 mr-2" />Cancelar assinatura{dentroDoPrazo ? " (sem reembolso)" : ""}</Button>
            </CardContent>
          )}
        </Card>
      )}

      {pedidos.length > 0 && (
        <Card className="mb-6">
          <CardHeader><CardTitle>Pedidos de cancelamento e reembolso</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {pedidos.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-muted/30 text-sm">
                <div>
                  <p className="font-medium">{p.tipo === "arrependimento" ? "Desistência com reembolso integral" : "Cancelamento"} — plano {p.plano}</p>
                  <p className="text-xs text-muted-foreground">Protocolo {p.id.slice(0, 8).toUpperCase()} • {dataHora(p.created_at)}</p>
                </div>
                <Badge variant={p.status === "Concluída" ? "default" : "secondary"}>{p.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={confirmar !== null} onOpenChange={(v) => !v && setConfirmar(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmar === "arrependimento" ? "Desistir da assinatura" : "Cancelar assinatura"}</DialogTitle>
            <DialogDescription>
              {confirmar === "arrependimento"
                ? "O valor pago será devolvido integralmente, atualizado, e sua conta volta agora para o plano Gratuito. Seus dados continuam salvos."
                : dentroDoPrazo
                  ? `Atenção: ao cancelar você não recebe reembolso. Se quiser o dinheiro de volta, use "Desistir e pedir reembolso" (ainda dentro dos ${DIAS_ARREPENDIMENTO} dias).`
                  : "Não haverá novas cobranças e o plano segue ativo até o fim do período já pago. Não há reembolso por desistência após 7 dias."}
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">Regras completas nos <Link to="/termos" target="_blank" className="text-primary underline">Termos de Uso</Link>.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmar(null)}>Voltar</Button>
            <Button variant={confirmar === "arrependimento" ? "destructive" : "default"} onClick={enviar} disabled={enviando}>
              {enviando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmacao !== null} onOpenChange={(v) => !v && setConfirmacao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-success" />Pedido recebido</DialogTitle>
            <DialogDescription>{confirmacao?.mensagem}</DialogDescription>
          </DialogHeader>
          <p className="text-sm">Protocolo: <strong>{confirmacao?.protocolo}</strong>. Ele fica salvo nesta página.</p>
          <DialogFooter><Button onClick={() => setConfirmacao(null)}>Fechar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
