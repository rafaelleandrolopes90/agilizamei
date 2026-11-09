-- Integração direta com o Sistema Nacional NFS-e (Portal Nacional / Sefin Nacional).

-- Certificado A1 de cada MEI, cifrado (AES-256-GCM) pelas Edge Functions.
-- RLS ativo e SEM políticas: só o service role (Edge Functions) lê ou grava.
CREATE TABLE IF NOT EXISTS public.nfse_certificados (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  conteudo_cifrado text NOT NULL,
  cnpj text NOT NULL,
  titular text,
  valido_ate timestamptz NOT NULL,
  serie_dps text NOT NULL DEFAULT '00001',
  ultimo_numero_dps bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE public.nfse_certificados ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE public.nfse_certificados FROM anon, authenticated;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_nfse_certificados_updated ON public.nfse_certificados;
--> statement-breakpoint
CREATE TRIGGER trg_nfse_certificados_updated BEFORE UPDATE ON public.nfse_certificados
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
--> statement-breakpoint
-- Reserva atômica do próximo número de DPS (série 00001–49999 = aplicativo próprio).
CREATE OR REPLACE FUNCTION public.nfse_reservar_numero_dps(_user_id uuid)
RETURNS TABLE (serie text, numero bigint)
LANGUAGE sql
SET search_path = public
AS $$
  UPDATE public.nfse_certificados
     SET ultimo_numero_dps = ultimo_numero_dps + 1
   WHERE user_id = _user_id
  RETURNING serie_dps, ultimo_numero_dps;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.nfse_reservar_numero_dps(uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.nfse_reservar_numero_dps(uuid) TO service_role;
--> statement-breakpoint
ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS id_dps text,
  ADD COLUMN IF NOT EXISTS xml_nfse text,
  ADD COLUMN IF NOT EXISTS ambiente text;
--> statement-breakpoint
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS nfse_certificado_valido_ate timestamptz;
--> statement-breakpoint
-- O certificado enviado antes ficava no integrador anterior (Focus NFe): é preciso reenviá-lo.
UPDATE public.profiles SET nfse_habilitada = false
 WHERE nfse_habilitada AND id NOT IN (SELECT user_id FROM public.nfse_certificados);
