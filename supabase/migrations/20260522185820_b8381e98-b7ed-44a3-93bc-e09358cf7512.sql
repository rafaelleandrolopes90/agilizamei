
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;

CREATE TABLE IF NOT EXISTS private.app_secrets (
  key text PRIMARY KEY,
  value text NOT NULL
);
REVOKE ALL ON TABLE private.app_secrets FROM PUBLIC;

ALTER TABLE public.solicitacoes_servicos
  ADD COLUMN IF NOT EXISTS credenciais_govbr bytea,
  ADD COLUMN IF NOT EXISTS observacoes_admin text,
  ADD COLUMN IF NOT EXISTS mensagem_cliente text,
  ADD COLUMN IF NOT EXISTS concluido_em timestamptz;

UPDATE public.solicitacoes_servicos
SET dados_extras = (dados_extras - 'login_govbr' - 'senha_govbr' - 'titulo_eleitor' - 'ultimo_recibo_irpf' - 'data_nascimento')
WHERE dados_extras ?| array['login_govbr','senha_govbr','titulo_eleitor','ultimo_recibo_irpf','data_nascimento'];

INSERT INTO private.app_secrets(key, value)
VALUES ('govbr_enc_key', encode(extensions.gen_random_bytes(32), 'hex'))
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.salvar_credenciais_govbr(
  _solicitacao_id uuid,
  _payload jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, private
AS $$
DECLARE
  _key text;
  _owner uuid;
BEGIN
  SELECT user_id INTO _owner FROM public.solicitacoes_servicos WHERE id = _solicitacao_id;
  IF _owner IS NULL THEN RAISE EXCEPTION 'Solicitação não encontrada'; END IF;
  IF _owner <> auth.uid() THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  SELECT value INTO _key FROM private.app_secrets WHERE key = 'govbr_enc_key';
  UPDATE public.solicitacoes_servicos
  SET credenciais_govbr = extensions.pgp_sym_encrypt(_payload::text, _key)
  WHERE id = _solicitacao_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.obter_credenciais_govbr(
  _solicitacao_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, private
AS $$
DECLARE
  _key text;
  _cipher bytea;
  _plain text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Acesso restrito a administradores';
  END IF;
  SELECT credenciais_govbr INTO _cipher FROM public.solicitacoes_servicos WHERE id = _solicitacao_id;
  IF _cipher IS NULL THEN RETURN NULL; END IF;
  SELECT value INTO _key FROM private.app_secrets WHERE key = 'govbr_enc_key';
  _plain := extensions.pgp_sym_decrypt(_cipher, _key);
  RETURN _plain::jsonb;
END;
$$;

REVOKE ALL ON FUNCTION public.salvar_credenciais_govbr(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.salvar_credenciais_govbr(uuid, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.obter_credenciais_govbr(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.obter_credenciais_govbr(uuid) TO authenticated;
