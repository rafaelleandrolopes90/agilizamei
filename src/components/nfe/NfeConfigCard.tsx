import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plug, Settings2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { onlyDigits } from "@/lib/validators";
import { chamarFuncao } from "./api";

/** Configuração da NF-e: Inscrição Estadual do MEI e teste de comunicação com a SEFAZ. */
export default function NfeConfigCard() {
  const { user } = useAuth();
  const [ie, setIe] = useState("");
  const [salva, setSalva] = useState("");
  const [certificado, setCertificado] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [testando, setTestando] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("inscricao_estadual, nfse_habilitada").eq("id", user.id).maybeSingle().then(({ data }) => {
      setIe(data?.inscricao_estadual || ""); setSalva(data?.inscricao_estadual || ""); setCertificado(!!data?.nfse_habilitada);
    });
  }, [user]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const v = onlyDigits(ie);
    if (v.length < 8 || v.length > 14) return toast.error("Inscrição Estadual inválida (8 a 14 dígitos).");
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ inscricao_estadual: v }).eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    setSalva(v); toast.success("Inscrição Estadual salva");
  };

  const testar = async () => {
    setTestando(true);
    try {
      const r = await chamarFuncao("nfe-status");
      const amb = r.ambiente === "producao" ? "produção" : "homologação";
      if (r.ok) toast.success(`SEFAZ ${r.autorizador} (${r.uf}) em operação — ambiente de ${amb}.`);
      else toast.warning(`SEFAZ ${r.autorizador}: ${r.cStat} - ${r.xMotivo}`);
    } catch (e) { toast.error((e as Error).message); } finally { setTestando(false); }
  };

  const pronto = certificado && !!onlyDigits(salva);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 flex-wrap"><Settings2 className="w-5 h-5 text-primary" />Configuração da NF-e {pronto && <Badge>Pronta para emitir</Badge>}</CardTitle>
        <CardDescription>
          A NF-e é autorizada direto pela SEFAZ do seu estado, com o mesmo certificado digital A1 da NFS-e.
          O MEI precisa ter Inscrição Estadual para vender produtos com nota.
          {certificado === false && <> Envie o certificado em <Link to="/dashboard/perfil" className="text-primary underline">Meu MEI</Link>.</>}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={salvar} className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1 max-w-xs"><Label>Inscrição Estadual *</Label><Input inputMode="numeric" value={ie} onChange={(e) => setIe(e.target.value)} placeholder="Só números" /></div>
          <Button type="submit" variant="outline" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Salvar</Button>
          <Button type="button" variant="ghost" onClick={testar} disabled={testando || !pronto}>{testando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plug className="w-4 h-4 mr-2" />}Testar conexão com a SEFAZ</Button>
        </form>
      </CardContent>
    </Card>
  );
}
