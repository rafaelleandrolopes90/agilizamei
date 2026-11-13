import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TIPOS_PEDIDO } from "@/lib/legal";

interface PedidoLgpd { id: string; user_id: string; tipo: string; mensagem: string | null; status: string; resposta: string | null; prazo_resposta: string; created_at: string }
interface PedidoAss { id: string; user_id: string; tipo: string; plano: string; reembolso_devido: boolean; status: string; observacao_admin: string | null; contratado_em: string | null; created_at: string }
interface Auditoria { id: number; ator: string | null; acao: string; alvo: string | null; created_at: string }

const hojeISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const dataBR = (iso: string) => new Date(iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleString("pt-BR", iso.length === 10 ? { dateStyle: "short" } : { dateStyle: "short", timeStyle: "short" });

/** Painel do administrador: pedidos do titular (LGPD art. 18/19), reembolsos (CDC art. 49) e auditoria (art. 37). */
export default function AdminLgpd({ emailDe }: { emailDe: (userId: string) => string }) {
  const [lgpd, setLgpd] = useState<PedidoLgpd[]>([]);
  const [ass, setAss] = useState<PedidoAss[]>([]);
  const [aud, setAud] = useState<Auditoria[]>([]);
  const [sel, setSel] = useState<PedidoLgpd | null>(null);
  const [status, setStatus] = useState("Respondida");
  const [resposta, setResposta] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = async () => {
    const [a, b, c] = await Promise.all([
      supabase.from("solicitacoes_lgpd").select("*").order("prazo_resposta"),
      supabase.from("solicitacoes_assinatura").select("*").order("created_at", { ascending: false }),
      supabase.from("auditoria_acessos").select("*").order("created_at", { ascending: false }).limit(50),
    ]);
    setLgpd((a.data || []) as PedidoLgpd[]); setAss((b.data || []) as PedidoAss[]); setAud((c.data || []) as Auditoria[]);
  };
  useEffect(() => { carregar(); }, []);

  const responder = async () => {
    if (!sel) return;
    if (resposta.trim().length < 10) return toast.error("Escreva a resposta ao titular.");
    setSalvando(true);
    const { error } = await supabase.from("solicitacoes_lgpd").update({
      status, resposta: resposta.trim(), respondida_em: status === "Em análise" ? null : new Date().toISOString(),
    }).eq("id", sel.id);
    setSalvando(false);
    if (error) return toast.error(error.message);
    toast.success("Pedido atualizado"); setSel(null); carregar();
  };

  const mudarReembolso = async (p: PedidoAss, novo: string) => {
    const { error } = await supabase.from("solicitacoes_assinatura").update({ status: novo }).eq("id", p.id);
    if (error) return toast.error(error.message);
    toast.success("Status do reembolso atualizado"); carregar();
  };

  const abertosLgpd = lgpd.filter((p) => p.status === "Recebida" || p.status === "Em análise");
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Pedidos de titulares (LGPD)</CardTitle>
          <CardDescription>Resposta completa em até 15 dias (art. 19, II). Em aberto: {abertosLgpd.length}.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {lgpd.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum pedido.</p> : lgpd.map((p) => {
            const atrasado = (p.status === "Recebida" || p.status === "Em análise") && p.prazo_resposta < hojeISO();
            return (
              <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/30 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{TIPOS_PEDIDO[p.tipo] || p.tipo}</p>
                  <p className="text-xs text-muted-foreground">{emailDe(p.user_id)} • aberto {dataBR(p.created_at)} • prazo {dataBR(p.prazo_resposta)}</p>
                  {p.mensagem && <p className="text-xs mt-1">“{p.mensagem}”</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={atrasado ? "destructive" : p.status === "Respondida" ? "default" : "secondary"}>{atrasado ? "Prazo vencido" : p.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => { setSel(p); setStatus(p.status === "Recebida" ? "Respondida" : p.status); setResposta(p.resposta || ""); }}>Responder</Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Desistências e cancelamentos de assinatura</CardTitle>
          <CardDescription>Desistência em até 7 dias: devolver o valor pago de imediato, atualizado (CDC art. 49) e avisar a administradora do cartão (Decreto 7.962/2013, art. 5º §3º).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {ass.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum pedido.</p> : ass.map((p) => (
            <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/30 text-sm">
              <div>
                <p className="font-medium">{p.tipo === "arrependimento" ? "Desistência — reembolso integral devido" : "Cancelamento — sem reembolso"} • plano {p.plano}</p>
                <p className="text-xs text-muted-foreground">{emailDe(p.user_id)} • pedido {dataBR(p.created_at)}{p.contratado_em && <> • contratado {dataBR(p.contratado_em)}</>} • protocolo {p.id.slice(0, 8).toUpperCase()}</p>
              </div>
              {p.reembolso_devido ? (
                <Select value={p.status} onValueChange={(v) => mudarReembolso(p, v)}>
                  <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
                  <SelectContent>{["Recebida", "Reembolso em andamento", "Concluída"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              ) : <Badge>{p.status}</Badge>}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Registro de acessos sensíveis</CardTitle>
          <CardDescription>Últimos 50 registros (LGPD art. 37): visualização de credenciais gov.br e exclusões de conta.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          {aud.length === 0 ? <p className="text-muted-foreground">Nenhum registro.</p> : aud.map((a) => (
            <p key={a.id} className="text-xs"><span className="text-muted-foreground">{dataBR(a.created_at)}</span> — {a.acao}{a.ator && <> por {emailDe(a.ator)}</>}{a.alvo && <> (solicitação {a.alvo.slice(0, 8)})</>}</p>
          ))}
        </CardContent>
      </Card>

      <Dialog open={sel !== null} onOpenChange={(v) => !v && setSel(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Responder pedido</DialogTitle>
            <DialogDescription>{sel && (TIPOS_PEDIDO[sel.tipo] || sel.tipo)}. A resposta aparece para o titular em Meu Espaço.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Situação</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Em análise", "Respondida", "Recusada"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label htmlFor="resp-lgpd">Resposta ao titular</Label><Textarea id="resp-lgpd" rows={5} value={resposta} onChange={(e) => setResposta(e.target.value)}
              placeholder={status === "Recusada" ? "Indique as razões de fato ou de direito (art. 18, § 4º)." : "Descreva o que foi feito."} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSel(null)}>Cancelar</Button>
            <Button variant="hero" onClick={responder} disabled={salvando}>{salvando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
