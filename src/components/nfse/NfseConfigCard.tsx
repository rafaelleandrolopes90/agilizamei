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

export default function NfseConfigCard({ perfil, onSaved }: { perfil: any; onSaved: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [senha, setSenha] = useState("");
  const [im, setIm] = useState(perfil?.inscricao_municipal || "");
  const [ibge, setIbge] = useState(perfil?.codigo_municipio_ibge || "");
  const [cod, setCod] = useState(perfil?.codigo_servico_padrao || "");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error("Selecione o certificado A1 (.pfx)");
    setSaving(true);
    try {
      const certificado_base64 = await toBase64(file);
      const { data, error } = await supabase.functions.invoke("nfse-cadastrar-empresa", {
        body: { certificado_base64, senha_certificado: senha, inscricao_municipal: im, codigo_municipio_ibge: ibge.replace(/\D/g, ""), codigo_servico_padrao: cod || undefined },
      });
      if (error || data?.error) throw new Error(typeof data?.error === "string" ? data.error : "Verifique os dados informados.");
      toast.success("Emissão de NFS-e habilitada!");
      setSenha(""); setFile(null); onSaved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally { setSaving(false); }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary" />Emissão de notas (NFS-e)
          {perfil?.nfse_habilitada && <Badge>Habilitada</Badge>}
        </CardTitle>
        <CardDescription>Envie seu certificado digital A1 para emitir NFS-e direto pelo TOTAL MEI. O certificado é enviado ao emissor parceiro e não fica guardado aqui.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Label>Certificado A1 (.pfx) *</Label><Input type="file" accept=".pfx,.p12" onChange={e => setFile(e.target.files?.[0] || null)} /></div>
            <div><Label>Senha do certificado *</Label><Input type="password" value={senha} onChange={e => setSenha(e.target.value)} required /></div>
            <div><Label>Inscrição Municipal *</Label><Input value={im} onChange={e => setIm(e.target.value)} required /></div>
            <div><Label>Código IBGE do município *</Label><Input value={ibge} onChange={e => setIbge(e.target.value)} placeholder="Ex.: 3550308" required /></div>
            <div className="sm:col-span-2"><Label>Código de serviço padrão (tributação nacional)</Label><Input value={cod} onChange={e => setCod(e.target.value)} placeholder="Ex.: 010701" /></div>
          </div>
          <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{perfil?.nfse_habilitada ? "Atualizar certificado" : "Habilitar emissão"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
