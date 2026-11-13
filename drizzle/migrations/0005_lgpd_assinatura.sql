-- LGPD (Lei 13.709/2018) e direito de arrependimento (CDC art. 49; Decreto 7.962/2013 art. 5º).

-- 1. Registro de aceite dos Termos de Uso e da Política de Privacidade.
--    LGPD art. 8º §2º: cabe ao controlador provar o consentimento; §6º: avisar mudanças.
CREATE TABLE IF NOT EXISTS public.consentimentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  documento text NOT NULL CHECK (documento IN ('termos', 'privacidade')),
  versao text NOT NULL,
  aceito_em timestamptz NOT NULL DEFAULT now(),
  origem text,
  UNIQUE (user_id, documento, versao)
);
--> statement-breakpoint
ALTER TABLE public.consentimentos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "users select own consentimentos" ON public.consentimentos;
--> statement-breakpoint
CREATE POLICY "users select own consentimentos" ON public.consentimentos FOR SELECT USING (auth.uid() = user_id);
--> statement-breakpoint
-- Só inserção (não há UPDATE/DELETE): o histórico de aceites não pode ser alterado pelo usuário.
DROP POLICY IF EXISTS "users insert own consentimentos" ON public.consentimentos;
--> statement-breakpoint
CREATE POLICY "users insert own consentimentos" ON public.consentimentos FOR INSERT WITH CHECK (auth.uid() = user_id);
--> statement-breakpoint
DROP POLICY IF EXISTS "admins select consentimentos" ON public.consentimentos;
--> statement-breakpoint
CREATE POLICY "admins select consentimentos" ON public.consentimentos FOR SELECT USING (public.has_role(auth.uid(), 'admin'::app_role));
--> statement-breakpoint

-- 2. Requerimentos do titular (LGPD art. 18 §3º e §5º; art. 19: resposta completa em até 15 dias).
CREATE TABLE IF NOT EXISTS public.solicitacoes_lgpd (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('confirmacao_acesso', 'correcao', 'anonimizacao_bloqueio_eliminacao', 'portabilidade', 'compartilhamento', 'revogacao_consentimento', 'oposicao', 'outro')),
  mensagem text,
  status text NOT NULL DEFAULT 'Recebida' CHECK (status IN ('Recebida', 'Em análise', 'Respondida', 'Recusada')),
  resposta text,
  prazo_resposta date NOT NULL DEFAULT (current_date + 15),
  respondida_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE public.solicitacoes_lgpd ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "users select own solicitacoes_lgpd" ON public.solicitacoes_lgpd;
--> statement-breakpoint
CREATE POLICY "users select own solicitacoes_lgpd" ON public.solicitacoes_lgpd FOR SELECT USING (auth.uid() = user_id);
--> statement-breakpoint
DROP POLICY IF EXISTS "users insert own solicitacoes_lgpd" ON public.solicitacoes_lgpd;
--> statement-breakpoint
-- O titular só abre o pedido; status, resposta e prazo ficam com o administrador.
CREATE POLICY "users insert own solicitacoes_lgpd" ON public.solicitacoes_lgpd FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'Recebida' AND resposta IS NULL AND respondida_em IS NULL);
--> statement-breakpoint
DROP POLICY IF EXISTS "admins all solicitacoes_lgpd" ON public.solicitacoes_lgpd;
--> statement-breakpoint
CREATE POLICY "admins all solicitacoes_lgpd" ON public.solicitacoes_lgpd FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_solicitacoes_lgpd_updated ON public.solicitacoes_lgpd;
--> statement-breakpoint
CREATE TRIGGER trg_solicitacoes_lgpd_updated BEFORE UPDATE ON public.solicitacoes_lgpd FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
--> statement-breakpoint

-- 3. Assinatura: data da contratação do plano pago (conta o prazo de 7 dias) e cancelamento.
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS iniciado_em timestamptz,
  ADD COLUMN IF NOT EXISTS cancelado_em timestamptz;
--> statement-breakpoint
-- Toda contratação de plano pago (Free -> pago, ou troca de plano pago) grava a data de início,
-- usada para contar os 7 dias do direito de arrependimento. Vale para upgrades feitos pelo suporte.
CREATE OR REPLACE FUNCTION public.marcar_inicio_assinatura()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.plano IS NOT NULL AND NEW.plano <> 'Free'
     AND (TG_OP = 'INSERT' OR OLD.plano IS DISTINCT FROM NEW.plano) THEN
    IF TG_OP = 'INSERT' OR NEW.iniciado_em IS NOT DISTINCT FROM OLD.iniciado_em THEN
      NEW.iniciado_em := COALESCE(CASE WHEN TG_OP = 'INSERT' THEN NEW.iniciado_em END, now());
    END IF;
    NEW.cancelado_em := NULL;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_subscriptions_inicio ON public.subscriptions;
--> statement-breakpoint
CREATE TRIGGER trg_subscriptions_inicio BEFORE INSERT OR UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.marcar_inicio_assinatura();
--> statement-breakpoint
-- Pedidos de desistência (arrependimento, com reembolso integral) e de cancelamento (sem reembolso).
-- Gravados só pela função assinatura-cancelar (service role), que calcula o prazo no servidor.
CREATE TABLE IF NOT EXISTS public.solicitacoes_assinatura (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('arrependimento', 'cancelamento')),
  plano text NOT NULL,
  contratado_em timestamptz,
  reembolso_devido boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Recebida' CHECK (status IN ('Recebida', 'Reembolso em andamento', 'Concluída')),
  observacao_admin text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE public.solicitacoes_assinatura ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "users select own solicitacoes_assinatura" ON public.solicitacoes_assinatura;
--> statement-breakpoint
CREATE POLICY "users select own solicitacoes_assinatura" ON public.solicitacoes_assinatura FOR SELECT USING (auth.uid() = user_id);
--> statement-breakpoint
DROP POLICY IF EXISTS "admins all solicitacoes_assinatura" ON public.solicitacoes_assinatura;
--> statement-breakpoint
CREATE POLICY "admins all solicitacoes_assinatura" ON public.solicitacoes_assinatura FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_solicitacoes_assinatura_updated ON public.solicitacoes_assinatura;
--> statement-breakpoint
CREATE TRIGGER trg_solicitacoes_assinatura_updated BEFORE UPDATE ON public.solicitacoes_assinatura FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
--> statement-breakpoint

-- 4. Registro de operações sensíveis (LGPD art. 37 e art. 6º, X – responsabilização e prestação de contas).
CREATE TABLE IF NOT EXISTS public.auditoria_acessos (
  id bigserial PRIMARY KEY,
  ator uuid,
  acao text NOT NULL,
  alvo text,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE public.auditoria_acessos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "admins select auditoria" ON public.auditoria_acessos;
--> statement-breakpoint
CREATE POLICY "admins select auditoria" ON public.auditoria_acessos FOR SELECT USING (public.has_role(auth.uid(), 'admin'::app_role));
--> statement-breakpoint
REVOKE INSERT, UPDATE, DELETE ON TABLE public.auditoria_acessos FROM anon, authenticated;
--> statement-breakpoint

-- 5. Credenciais gov.br: ver o conteúdo agora fica registrado na auditoria.
CREATE OR REPLACE FUNCTION public.obter_credenciais_govbr(_solicitacao_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'private'
AS $function$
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
  INSERT INTO public.auditoria_acessos (ator, acao, alvo) VALUES (auth.uid(), 'ver_credenciais_govbr', _solicitacao_id::text);
  SELECT value INTO _key FROM private.app_secrets WHERE key = 'govbr_enc_key';
  _plain := extensions.pgp_sym_decrypt(_cipher, _key);
  RETURN _plain::jsonb;
END;
$function$;
--> statement-breakpoint
-- 6. Necessidade e término do tratamento (LGPD art. 6º, III; arts. 15 e 16): ao concluir ou cancelar
--    o serviço, a senha gov.br deixa de ser necessária e é apagada automaticamente.
CREATE OR REPLACE FUNCTION public.expurgar_credenciais_govbr()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IN ('Concluído', 'Cancelado') AND NEW.credenciais_govbr IS NOT NULL THEN
    NEW.credenciais_govbr := NULL;
  END IF;
  RETURN NEW;
END;
$function$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_expurgar_credenciais_govbr ON public.solicitacoes_servicos;
--> statement-breakpoint
CREATE TRIGGER trg_expurgar_credenciais_govbr BEFORE INSERT OR UPDATE ON public.solicitacoes_servicos
FOR EACH ROW EXECUTE FUNCTION public.expurgar_credenciais_govbr();
--> statement-breakpoint
-- Apaga as credenciais que já estavam guardadas em serviços encerrados.
UPDATE public.solicitacoes_servicos SET credenciais_govbr = NULL
 WHERE status IN ('Concluído', 'Cancelado') AND credenciais_govbr IS NOT NULL;
--> statement-breakpoint

-- 7. Cadastro: grava o aceite dos Termos e da Política informado na criação da conta.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _versao text := NULLIF(NEW.raw_user_meta_data->>'aceite_versao', '');
BEGIN
  INSERT INTO public.profiles (id, email, nome_empresarial, cnpj, nome_fantasia, atividade_principal, data_abertura, telefone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nome_empresarial', ''),
    NULLIF(NEW.raw_user_meta_data->>'cnpj', ''),
    NULLIF(NEW.raw_user_meta_data->>'nome_fantasia', ''),
    NULLIF(NEW.raw_user_meta_data->>'atividade_principal', ''),
    (NULLIF(NEW.raw_user_meta_data->>'data_abertura', ''))::date,
    NULLIF(NEW.raw_user_meta_data->>'telefone', '')
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  INSERT INTO public.subscriptions (user_id, plano, status) VALUES (NEW.id, 'Free', 'active') ON CONFLICT DO NOTHING;
  IF _versao IS NOT NULL THEN
    INSERT INTO public.consentimentos (user_id, documento, versao, origem)
    VALUES (NEW.id, 'termos', _versao, 'cadastro'), (NEW.id, 'privacidade', _versao, 'cadastro')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;
