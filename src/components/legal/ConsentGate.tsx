import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { VERSAO_DOCUMENTOS } from "@/lib/legal";

/**
 * Pede o aceite da versão atual dos Termos e da Política a quem ainda não aceitou
 * (contas antigas ou após mudança dos documentos – LGPD art. 8º §6º e art. 9º §2º).
 */
export default function ConsentGate() {
  const { user } = useAuth();
  const [pendente, setPendente] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("consentimentos").select("documento").eq("user_id", user.id).eq("versao", VERSAO_DOCUMENTOS)
      .then(({ data, error }) => {
        if (error) return; // sem tabela/rede: não bloqueia o uso
        const docs = new Set((data || []).map((d) => d.documento));
        setPendente(!(docs.has("termos") && docs.has("privacidade")));
      });
  }, [user]);

  const aceitar = async () => {
    if (!user) return;
    setSalvando(true);
    const { error } = await supabase.from("consentimentos").upsert(
      ["termos", "privacidade"].map((documento) => ({ user_id: user.id, documento, versao: VERSAO_DOCUMENTOS, origem: "aviso_app" })),
      { onConflict: "user_id,documento,versao", ignoreDuplicates: true },
    );
    setSalvando(false);
    if (error) return toast.error(error.message);
    setPendente(false);
    toast.success("Obrigado! Aceite registrado.");
  };

  return (
    <Dialog open={pendente}>
      <DialogContent className="max-w-md [&>button]:hidden" onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Termos de Uso e Política de Privacidade</DialogTitle>
          <DialogDescription>
            Publicamos os documentos que explicam como o MEI HUB funciona e como seus dados são tratados, conforme a
            LGPD. Leia e confirme para continuar.
          </DialogDescription>
        </DialogHeader>
        <ul className="text-sm list-disc pl-5 space-y-1">
          <li><Link to="/termos" target="_blank" className="text-primary underline">Termos de Uso</Link>: inclui o direito de desistir do plano pago em 7 dias com reembolso integral.</li>
          <li><Link to="/privacidade" target="_blank" className="text-primary underline">Política de Privacidade</Link>: quais dados usamos, com quem compartilhamos e seus direitos.</li>
        </ul>
        <DialogFooter>
          <Button variant="hero" onClick={aceitar} disabled={salvando}>{salvando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Li e aceito</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
