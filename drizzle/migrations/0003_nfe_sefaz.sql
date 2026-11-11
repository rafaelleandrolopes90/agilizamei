-- Emissão de NF-e (modelo 55) direto nas SEFAZ: numeração, protocolo e dados da nota.

-- Numeração da NF-e por emitente (série 1). Guardada junto ao certificado (acesso só pelo service role).
ALTER TABLE public.nfse_certificados
  ADD COLUMN IF NOT EXISTS nfe_serie integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS nfe_ultimo_numero bigint NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.nfe_reservar_numero(_user_id uuid)
RETURNS TABLE (serie integer, numero bigint)
LANGUAGE sql
SET search_path = public
AS $$
  UPDATE public.nfse_certificados
     SET nfe_ultimo_numero = nfe_ultimo_numero + 1
   WHERE user_id = _user_id
  RETURNING nfe_serie, nfe_ultimo_numero;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.nfe_reservar_numero(uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.nfe_reservar_numero(uuid) TO service_role;
--> statement-breakpoint
ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS serie text,
  ADD COLUMN IF NOT EXISTS protocolo text,
  ADD COLUMN IF NOT EXISTS itens jsonb,
  ADD COLUMN IF NOT EXISTS destinatario jsonb;
