import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, FileCode, Loader2, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { gerarDanfe } from "@/lib/danfe";
import { chamarFuncao } from "./api";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function NfeAcoes({ nota, onChange }: { nota: any; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  if (!nota.chave_acesso) return null;
  const autorizada = String(nota.xml_nfse || "").startsWith("<nfeProc");

  const consultar = async () => {
    setBusy(true);
    try { const { nota: n } = await chamarFuncao("nfe-consultar", { nota_id: nota.id }); toast.success(`Situação na SEFAZ: ${n.status}`); onChange(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const cancelar = async () => {
    setBusy(true);
    try { await chamarFuncao("nfe-cancelar", { nota_id: nota.id, justificativa: motivo }); toast.success("NF-e cancelada na SEFAZ"); setCancelOpen(false); onChange(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const danfe = () => {
    try { gerarDanfe(nota.xml_nfse, { cancelada: nota.status === "Cancelada" }).save(`DANFE-${nota.chave_acesso}.pdf`); }
    catch (e) { toast.error((e as Error).message); }
  };
  const xml = () => {
    const url = URL.createObjectURL(new Blob([nota.xml_nfse], { type: "application/xml" }));
    const a = document.createElement("a"); a.href = url; a.download = `${nota.chave_acesso}-nfe.xml`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="flex items-center gap-1">
      {autorizada && <Button size="sm" variant="ghost" onClick={danfe}><Download className="w-4 h-4 mr-1" />DANFE</Button>}
      {autorizada && <Button size="sm" variant="ghost" onClick={xml}><FileCode className="w-4 h-4 mr-1" />XML</Button>}
      {nota.status !== "Cancelada" && (
        <Button size="sm" variant="ghost" onClick={consultar} disabled={busy} aria-label="Atualizar situação"><RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} /></Button>
      )}
      {nota.status === "Emitida" && (
        <Button size="sm" variant="ghost" onClick={() => setCancelOpen(true)} aria-label="Cancelar NF-e"><XCircle className="w-4 h-4 text-destructive" /></Button>
      )}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar NF-e {nota.numero_nf}</DialogTitle>
            <DialogDescription>O cancelamento é feito na SEFAZ e, em geral, só é aceito até 24 horas após a autorização e se a mercadoria não circulou.</DialogDescription>
          </DialogHeader>
          <Label>Justificativa (mín. 15 caracteres)</Label>
          <Textarea value={motivo} maxLength={255} onChange={(e) => setMotivo(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>Voltar</Button>
            <Button variant="destructive" onClick={cancelar} disabled={busy || motivo.trim().length < 15}>{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Cancelar NF-e</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
