import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileCode, Loader2, RefreshCw, XCircle } from "lucide-react";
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

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const hojeLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export function EmitirNfseDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (v: boolean) => void; onDone: () => void }) {
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [habilitada, setHabilitada] = useState<boolean | null>(null);
  const [servicos, setServicos] = useState<{ id: string; nome: string; descricao: string | null; codigo_tributacao_nacional: string | null; valor: number | null }[]>([]);

  useEffect(() => {
    if (!open) return;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const [{ data: p }, { data: sv }] = await Promise.all([
        supabase.from("profiles").select("nfse_habilitada, codigo_servico_padrao").eq("id", data.user.id).maybeSingle(),
        supabase.from("servicos_cadastrados").select("id, nome, descricao, codigo_tributacao_nacional, valor").order("nome"),
      ]);
      setHabilitada(!!p?.nfse_habilitada);
      setServicos(sv || []);
      setForm((f: any) => ({ codigo_servico: p?.codigo_servico_padrao || "", data_competencia: hojeLocal(), ...f }));
    });
  }, [open]);

  const escolherServico = (id: string) => {
    const s = servicos.find((x) => x.id === id);
    if (!s) return;
    setForm({
      ...form,
      servico_id: id,
      descricao_servico: s.descricao || s.nome,
      codigo_servico: s.codigo_tributacao_nacional || form.codigo_servico,
      ...(s.valor != null ? { valor: String(s.valor) } : {}),
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = onlyDigits(form.cnpj_cpf_tomador || "");
    if (d && !(d.length === 11 ? validarCPF(d) : validarCNPJ(d))) return toast.error("CPF/CNPJ do tomador inválido");
    if (onlyDigits(form.codigo_servico || "").length !== 6) return toast.error("O código de tributação nacional tem 6 dígitos (ex.: 010701)");
    setSaving(true);
    try {
      const { servico_id: _servicoId, ...dados } = form;
      const { nota } = await call("nfse-emitir", {
        ...dados,
        codigo_servico: onlyDigits(form.codigo_servico),
        valor: parseFloat(String(form.valor).replace(",", ".")),
      });
      if (nota.status === "Emitida") toast.success(`NFS-e nº ${nota.numero_nf} emitida no Portal Nacional!`);
      else if (nota.status === "Erro") toast.error(nota.mensagem_erro || "Nota rejeitada");
      else toast.info(nota.mensagem_erro || "Nota enviada. Acompanhe o status no histórico.");
      setForm({}); onOpenChange(false); onDone();
    } catch (err) { toast.error((err as Error).message); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Emitir NFS-e</DialogTitle>
          <DialogDescription>A nota é gerada na hora no Portal Nacional da NFS-e.</DialogDescription>
        </DialogHeader>
        {habilitada === false ? (
          <p className="text-sm text-muted-foreground">Para emitir pelo app, habilite a emissão em <Link to="/dashboard/perfil" className="text-primary underline">Meu MEI › Emissão de notas</Link> enviando seu certificado A1.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {servicos.length > 0 ? (
              <div>
                <Label>Serviço cadastrado</Label>
                <Select value={form.servico_id || ""} onValueChange={escolherServico}>
                  <SelectTrigger><SelectValue placeholder="Escolha para preencher automaticamente" /></SelectTrigger>
                  <SelectContent>{servicos.map((s) => <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Dica: cadastre seus serviços na aba <strong>Serviços</strong> para preencher a nota automaticamente.</p>
            )}
            <div><Label>Tomador (cliente) *</Label><Input value={form.tomador || ""} onChange={e => setForm({ ...form, tomador: e.target.value })} required maxLength={150} /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>CPF/CNPJ do tomador</Label><Input value={form.cnpj_cpf_tomador || ""} onChange={e => setForm({ ...form, cnpj_cpf_tomador: maskCpfCnpj(e.target.value) })} /></div>
              <div><Label>E-mail do tomador</Label><Input type="email" value={form.email_tomador || ""} onChange={e => setForm({ ...form, email_tomador: e.target.value })} /></div>
            </div>
            {!onlyDigits(form.cnpj_cpf_tomador || "") && (
              <p className="text-xs text-muted-foreground">Sem CPF/CNPJ, a nota sai sem tomador identificado.</p>
            )}
            <div><Label>Descrição do serviço *</Label><Textarea value={form.descricao_servico || ""} onChange={e => setForm({ ...form, descricao_servico: e.target.value })} required maxLength={1000} /></div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div><Label>Cód. tributação *</Label><Input value={form.codigo_servico || ""} onChange={e => setForm({ ...form, codigo_servico: e.target.value })} placeholder="010701" required /></div>
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" min="0.01" value={form.valor || ""} onChange={e => setForm({ ...form, valor: e.target.value })} required /></div>
              <div><Label>Competência *</Label><Input type="date" max={hojeLocal()} value={form.data_competencia || ""} onChange={e => setForm({ ...form, data_competencia: e.target.value })} required /></div>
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

const MOTIVOS = [
  { v: "1", l: "Erro na emissão" },
  { v: "2", l: "Serviço não prestado" },
  { v: "9", l: "Outros" },
];

export function NotaAcoes({ nota, onChange }: { nota: any; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [codigoMotivo, setCodigoMotivo] = useState("1");
  if (!nota.id_dps) return null;

  const consultar = async () => {
    setBusy(true);
    try {
      const { nota: n } = await call("nfse-consultar", { nota_id: nota.id });
      toast[n.status === "Erro" ? "error" : "success"](n.status === "Erro" ? n.mensagem_erro : `Situação: ${n.status}`);
      onChange();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const cancelar = async () => {
    setBusy(true);
    try {
      await call("nfse-cancelar", { nota_id: nota.id, justificativa: motivo, codigo_motivo: Number(codigoMotivo) });
      toast.success("NFS-e cancelada no Portal Nacional");
      setCancelOpen(false); onChange();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const pdf = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("nfse-danfse", { body: { nota_id: nota.id } });
      if (error || !(data instanceof Blob)) {
        let msg = "";
        if (error && "context" in error) { try { msg = (await (error as any).context.json())?.error; } catch { /* ignore */ } }
        throw new Error(msg || "DANFSe indisponível no momento.");
      }
      baixar(data, `NFSe-${nota.numero_nf}.pdf`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const xml = () => baixar(new Blob([nota.xml_nfse], { type: "application/xml" }), `NFSe-${nota.chave_acesso}.xml`);

  return (
    <div className="flex items-center gap-1">
      {nota.chave_acesso && <Button size="sm" variant="ghost" onClick={pdf} disabled={busy}><Download className="w-4 h-4 mr-1" />PDF</Button>}
      {nota.xml_nfse && <Button size="sm" variant="ghost" onClick={xml}><FileCode className="w-4 h-4 mr-1" />XML</Button>}
      <Button size="sm" variant="ghost" onClick={consultar} disabled={busy} aria-label="Atualizar status"><RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} /></Button>
      {nota.status === "Emitida" && (
        <Button size="sm" variant="ghost" onClick={() => setCancelOpen(true)} aria-label="Cancelar nota"><XCircle className="w-4 h-4 text-destructive" /></Button>
      )}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancelar NFS-e {nota.numero_nf}</DialogTitle></DialogHeader>
          <Label>Motivo</Label>
          <Select value={codigoMotivo} onValueChange={setCodigoMotivo}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{MOTIVOS.map(m => <SelectItem key={m.v} value={m.v}>{m.l}</SelectItem>)}</SelectContent>
          </Select>
          <Label>Justificativa (mín. 15 caracteres)</Label>
          <Textarea value={motivo} onChange={e => setMotivo(e.target.value)} maxLength={255} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>Voltar</Button>
            <Button variant="destructive" onClick={cancelar} disabled={busy || motivo.trim().length < 15}>{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Cancelar nota</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
