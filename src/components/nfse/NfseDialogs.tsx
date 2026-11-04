import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, Loader2, RefreshCw, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { maskCpfCnpj, validarCNPJ, validarCPF, onlyDigits } from "@/lib/validators";

async function call(fn: string, body: unknown) {
  const { data, error } = await supabase.functions.invoke(fn, { body });
  if (error || data?.error) {
    let msg = typeof data?.error === "string" ? data.error : "";
    if (!msg && error && "context" in error) {
      try { msg = (await (error as any).context.json())?.error; } catch { /* ignore */ }
    }
    throw new Error(typeof msg === "string" && msg ? msg : "Não foi possível concluir. Tente novamente.");
  }
  return data;
}

export function EmitirNfseDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (v: boolean) => void; onDone: () => void }) {
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [habilitada, setHabilitada] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabase.from("profiles").select("nfse_habilitada, codigo_servico_padrao").eq("id", data.user.id).maybeSingle();
      setHabilitada(!!p?.nfse_habilitada);
      setForm((f: any) => ({ codigo_servico: p?.codigo_servico_padrao || "", ...f }));
    });
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = onlyDigits(form.cnpj_cpf_tomador || "");
    if (d && !(d.length === 11 ? validarCPF(d) : validarCNPJ(d))) return toast.error("CPF/CNPJ do tomador inválido");
    setSaving(true);
    try {
      const { nota } = await call("nfse-emitir", { ...form, valor: parseFloat(String(form.valor).replace(",", ".")) });
      toast[nota.status === "Erro" ? "error" : "success"](nota.status === "Erro" ? nota.mensagem_erro : "NFS-e enviada! Acompanhe o status no histórico.");
      setForm({}); onOpenChange(false); onDone();
    } catch (err) { toast.error((err as Error).message); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Emitir NFS-e</DialogTitle></DialogHeader>
        {habilitada === false ? (
          <p className="text-sm text-muted-foreground">Para emitir pelo app, habilite a emissão em <a href="/perfil" className="text-primary underline">Meu MEI › Emissão de notas</a> enviando seu certificado A1.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div><Label>Tomador *</Label><Input value={form.tomador || ""} onChange={e => setForm({ ...form, tomador: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>CPF/CNPJ do tomador</Label><Input value={form.cnpj_cpf_tomador || ""} onChange={e => setForm({ ...form, cnpj_cpf_tomador: maskCpfCnpj(e.target.value) })} /></div>
              <div><Label>E-mail do tomador</Label><Input type="email" value={form.email_tomador || ""} onChange={e => setForm({ ...form, email_tomador: e.target.value })} /></div>
            </div>
            <div><Label>Descrição do serviço *</Label><Textarea value={form.descricao_servico || ""} onChange={e => setForm({ ...form, descricao_servico: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Código do serviço *</Label><Input value={form.codigo_servico || ""} onChange={e => setForm({ ...form, codigo_servico: e.target.value })} required /></div>
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" min="0.01" value={form.valor || ""} onChange={e => setForm({ ...form, valor: e.target.value })} required /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving || habilitada === null}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Emitir</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function NotaAcoes({ nota, onChange }: { nota: any; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  if (!nota.referencia_externa) return null;

  const consultar = async () => {
    setBusy(true);
    try { await call("nfse-consultar", { nota_id: nota.id }); onChange(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const cancelar = async () => {
    setBusy(true);
    try { await call("nfse-cancelar", { nota_id: nota.id, justificativa: motivo }); toast.success("Cancelamento solicitado"); setCancelOpen(false); onChange(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="flex items-center gap-1">
      {nota.url_pdf && <Button size="sm" variant="ghost" asChild><a href={nota.url_pdf} target="_blank" rel="noreferrer"><Download className="w-4 h-4 mr-1" />PDF</a></Button>}
      {nota.url_xml && <Button size="sm" variant="ghost" asChild><a href={nota.url_xml} target="_blank" rel="noreferrer">XML</a></Button>}
      {(nota.status === "Processando" || nota.status === "Erro") && (
        <Button size="sm" variant="ghost" onClick={consultar} disabled={busy} aria-label="Atualizar status"><RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} /></Button>
      )}
      {nota.status === "Emitida" && (
        <Button size="sm" variant="ghost" onClick={() => setCancelOpen(true)} aria-label="Cancelar nota"><XCircle className="w-4 h-4 text-destructive" /></Button>
      )}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancelar NFS-e {nota.numero_nf}</DialogTitle></DialogHeader>
          <Label>Motivo do cancelamento (mín. 15 caracteres)</Label>
          <Textarea value={motivo} onChange={e => setMotivo(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>Voltar</Button>
            <Button variant="destructive" onClick={cancelar} disabled={busy || motivo.trim().length < 15}>{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Cancelar nota</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
