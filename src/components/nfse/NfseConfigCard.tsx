import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const toBase64 = (f: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = rej;
    r.readAsDataURL(f);
  });

async function mensagemErro(data: any, error: any): Promise<string> {
  if (typeof data?.error === "string") return data.error;
  if (error && "context" in error) {
    try { const m = (await error.context.json())?.error; if (typeof m === "string") return m; } catch { /* ignore */ }
  }
  return "Verifique os dados informados.";
}

export default function NfseConfigCard({ perfil, onSaved }: { perfil: any; onSaved: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [senha, setSenha] = useState("");
  const [im, setIm] = useState(perfil?.inscricao_municipal || "");
  const [ibge, setIbge] = useState(perfil?.codigo_municipio_ibge || "");
  const [cod, setCod] = useState(perfil?.codigo_servico_padrao || "");
  const [ultimoDps, setUltimoDps] = useState("");
  const [saving, setSaving] = useState(false);
  const validoAte = perfil?.nfse_certificado_valido_ate ? new Date(perfil.nfse_certificado_valido_ate) : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error("Selecione o certificado A1 (.pfx)");
    setSaving(true);
    try {
      const certificado_base64 = await toBase64(file);
      const { data, error } = await supabase.functions.invoke("nfse-cadastrar-empresa", {
        body: {
          certificado_base64,
          senha_certificado: senha,
          inscricao_municipal: im.trim(),
          codigo_municipio_ibge: ibge.replace(/\D/g, ""),
          codigo_servico_padrao: cod.replace(/\D/g, ""),
          ...(ultimoDps.trim() ? { ultimo_numero_dps: Number(ultimoDps.replace(/\D/g, "")) } : {}),
        },
      });
      if (error || data?.error) throw new Error(await mensagemErro(data, error));
      toast.success("Emissão pelo Portal Nacional da NFS-e habilitada!");
      setSenha(""); setFile(null); setUltimoDps(""); onSaved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally { setSaving(false); }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 flex-wrap">
          <ShieldCheck className="w-5 h-5 text-primary" />Emissão de notas (NFS-e Nacional)
          {perfil?.nfse_habilitada && <Badge>Habilitada</Badge>}
        </CardTitle>
        <CardDescription>
          As notas são emitidas direto no Portal Nacional da NFS-e (Sefin Nacional), sem intermediários.
          Para isso, envie o certificado digital A1 (e-CNPJ) do seu MEI: ele é guardado criptografado e usado
          apenas para assinar e transmitir suas notas.
          {validoAte && <> Certificado atual válido até <strong>{validoAte.toLocaleDateString("pt-BR")}</strong>.</>}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Label>Certificado A1 (.pfx) *</Label><Input type="file" accept=".pfx,.p12" onChange={e => setFile(e.target.files?.[0] || null)} /></div>
            <div><Label>Senha do certificado *</Label><Input type="password" value={senha} onChange={e => setSenha(e.target.value)} required /></div>
            <div><Label>Código IBGE do município *</Label><Input value={ibge} onChange={e => setIbge(e.target.value)} placeholder="Ex.: 3550308" required /></div>
            <div><Label>Inscrição Municipal</Label><Input value={im} onChange={e => setIm(e.target.value)} placeholder="Se a prefeitura exigir" /></div>
            <div><Label>Código de tributação nacional padrão</Label><Input value={cod} onChange={e => setCod(e.target.value)} placeholder="6 dígitos, ex.: 010701" /></div>
            <div>
              <Label>Último número de DPS já usado</Label>
              <Input inputMode="numeric" value={ultimoDps} onChange={e => setUltimoDps(e.target.value)} placeholder="Opcional (série 00001)" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            O município deve ser o mesmo do endereço do CNPJ. Informe o último número de DPS apenas se você já emitiu notas
            com a série 00001 em outro sistema próprio (as notas do Emissor Web do gov.br usam outra série).
          </p>
          <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{perfil?.nfse_habilitada ? "Atualizar certificado" : "Habilitar emissão"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
