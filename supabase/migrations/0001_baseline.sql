-- MEI HUB — esquema base completo (independente do Lovable).
-- Reconstruído fielmente a partir do banco de produção: 17 tabelas, 9 funções,
-- 16 gatilhos, 60 políticas RLS, constraints, índices e permissões.
-- Aplicar num projeto Supabase limpo (o schema auth e os papéis anon/authenticated/
-- service_role já existem). Idempotente no que é barato; políticas são criadas uma vez.

-- ============================================================
-- 1. Extensões, schema privado e enum
-- ============================================================
create schema if not exists private;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

do $$ begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where t.typname='app_role' and n.nspname='public') then
    create type public.app_role as enum ('admin', 'user');
  end if;
end $$;

-- Segredos do app (chave de criptografia das credenciais gov.br etc.). Fora do schema público.
create table if not exists private.app_secrets (
  key text primary key,
  value text not null
);

-- ============================================================
-- 2. Tabelas
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome_empresarial text,
  nome_fantasia text,
  cnpj text,
  atividade_principal text,
  data_abertura date,
  telefone text,
  email text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cpf text,
  nome_completo text,
  inscricao_estadual text,
  inscricao_municipal text,
  nfse_habilitada boolean not null default false,
  codigo_servico_padrao text,
  codigo_municipio_ibge text,
  nfse_certificado_valido_ate timestamptz,
  dados_cnpj jsonb,
  dados_cnpj_atualizado_em timestamptz
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plano text not null default 'Free',
  status text not null default 'active',
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  iniciado_em timestamptz,
  cancelado_em timestamptz,
  unique (user_id)
);

create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo_pessoa text not null check (tipo_pessoa in ('PF', 'PJ')),
  nome text not null,
  cpf_cnpj text not null,
  inscricao_estadual text,
  nome_fantasia text,
  responsavel text,
  email text,
  telefone text,
  cep text,
  logradouro text,
  numero text,
  complemento text,
  bairro text,
  cidade text,
  estado text,
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notas_fiscais (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  numero_nf text not null,
  data_emissao date not null,
  tomador text not null,
  cnpj_cpf_tomador text,
  descricao_servico text not null,
  valor numeric(12,2) not null,
  status text not null default 'Emitida',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  tipo_nf text not null default 'NFS-e',
  referencia_externa text unique,
  chave_acesso text,
  url_pdf text,
  url_xml text,
  mensagem_erro text,
  codigo_servico text,
  id_dps text,
  xml_nfse text,
  ambiente text,
  serie text,
  protocolo text,
  itens jsonb,
  destinatario jsonb
);

create table if not exists public.receitas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  data date not null,
  descricao text not null,
  categoria text not null,
  valor numeric(12,2) not null,
  forma_pagamento text,
  cliente_id uuid,
  cliente_nome text,
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  com_nota_fiscal boolean not null default false,
  nota_fiscal_id uuid
);

create table if not exists public.despesas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  data date not null,
  descricao text not null,
  categoria text not null,
  valor numeric(12,2) not null,
  forma_pagamento text,
  fornecedor text,
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guias_das (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  competencia text not null,
  valor numeric(12,2) not null,
  data_vencimento date not null,
  status text not null default 'Pendente',
  data_pagamento date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  numero_documento text,
  pdf_base64 text,
  valor_principal numeric(12,2),
  valor_multa numeric(12,2),
  valor_juros numeric(12,2),
  data_limite_acolhimento date,
  composicao jsonb,
  observacao text,
  origem text not null default 'manual',
  gerada_em timestamptz
);

create table if not exists public.lembretes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null,
  data date not null,
  hora text,
  tipo text not null default 'Outro',
  descricao text,
  recorrencia text default 'Não repetir',
  cor text default 'Azul',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.servicos_cadastrados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  descricao text,
  codigo_tributacao_nacional text,
  valor numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  descricao text,
  codigo text,
  ncm text,
  cfop text,
  unidade text,
  gtin text,
  valor numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nfse_certificados (
  user_id uuid primary key references auth.users(id) on delete cascade,
  conteudo_cifrado text not null,
  cnpj text not null,
  titular text,
  valido_ate timestamptz not null,
  serie_dps text not null default '00001',
  ultimo_numero_dps bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  nfe_serie integer not null default 1,
  nfe_ultimo_numero bigint not null default 0
);

create table if not exists public.solicitacoes_servicos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  servico_id text not null,
  servico_nome text not null,
  nome text not null,
  telefone text not null,
  email text not null,
  cnpj text,
  mensagem text,
  status text not null default 'Pendente',
  created_at timestamptz not null default now(),
  dados_extras jsonb,
  valor numeric,
  credenciais_govbr bytea,
  observacoes_admin text,
  mensagem_cliente text,
  concluido_em timestamptz
);

create table if not exists public.solicitacoes_assinatura (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('arrependimento', 'cancelamento')),
  plano text not null,
  contratado_em timestamptz,
  reembolso_devido boolean not null default false,
  status text not null default 'Recebida' check (status in ('Recebida', 'Reembolso em andamento', 'Concluída')),
  observacao_admin text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.solicitacoes_lgpd (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('confirmacao_acesso', 'correcao', 'anonimizacao_bloqueio_eliminacao', 'portabilidade', 'compartilhamento', 'revogacao_consentimento', 'oposicao', 'outro')),
  mensagem text,
  status text not null default 'Recebida' check (status in ('Recebida', 'Em análise', 'Respondida', 'Recusada')),
  resposta text,
  prazo_resposta date not null default (current_date + 15),
  respondida_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.consentimentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  documento text not null check (documento in ('termos', 'privacidade')),
  versao text not null,
  aceito_em timestamptz not null default now(),
  origem text,
  unique (user_id, documento, versao)
);

create table if not exists public.auditoria_acessos (
  id bigserial primary key,
  ator uuid,
  acao text not null,
  alvo text,
  created_at timestamptz not null default now()
);

-- FKs cruzadas de receitas (criadas depois para não depender da ordem das tabelas)
do $$ begin
  if not exists (select 1 from pg_constraint where conname='receitas_cliente_id_fkey') then
    alter table public.receitas add constraint receitas_cliente_id_fkey
      foreign key (cliente_id) references public.clientes(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname='receitas_nota_fiscal_id_fkey') then
    alter table public.receitas add constraint receitas_nota_fiscal_id_fkey
      foreign key (nota_fiscal_id) references public.notas_fiscais(id) on delete set null;
  end if;
end $$;

-- ============================================================
-- 3. Índices
-- ============================================================
create index if not exists idx_clientes_user on public.clientes using btree (user_id);
create index if not exists idx_despesas_user_data on public.despesas using btree (user_id, data desc);
create index if not exists produtos_user_id_idx on public.produtos using btree (user_id);
create index if not exists idx_receitas_user_data on public.receitas using btree (user_id, data desc);
create unique index if not exists receitas_nota_fiscal_id_key on public.receitas using btree (nota_fiscal_id) where (nota_fiscal_id is not null);
create index if not exists servicos_cadastrados_user_id_idx on public.servicos_cadastrados using btree (user_id);

-- ============================================================
-- 4. Funções
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $function$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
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

CREATE OR REPLACE FUNCTION public.marcar_inicio_assinatura()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.expurgar_credenciais_govbr()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IN ('Concluído', 'Cancelado') AND NEW.credenciais_govbr IS NOT NULL THEN
    NEW.credenciais_govbr := NULL;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.nfe_reservar_numero(_user_id uuid)
 RETURNS TABLE(serie integer, numero bigint) LANGUAGE sql SET search_path TO 'public'
AS $function$
  UPDATE public.nfse_certificados
     SET nfe_ultimo_numero = nfe_ultimo_numero + 1
   WHERE user_id = _user_id
  RETURNING nfe_serie, nfe_ultimo_numero;
$function$;

CREATE OR REPLACE FUNCTION public.nfse_reservar_numero_dps(_user_id uuid)
 RETURNS TABLE(serie text, numero bigint) LANGUAGE sql SET search_path TO 'public'
AS $function$
  UPDATE public.nfse_certificados
     SET ultimo_numero_dps = ultimo_numero_dps + 1
   WHERE user_id = _user_id
  RETURNING serie_dps, ultimo_numero_dps;
$function$;

CREATE OR REPLACE FUNCTION public.salvar_credenciais_govbr(_solicitacao_id uuid, _payload jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions', 'private'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.obter_credenciais_govbr(_solicitacao_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions', 'private'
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

-- ============================================================
-- 5. Gatilhos
-- ============================================================
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

drop trigger if exists trg_clientes_updated on public.clientes;
create trigger trg_clientes_updated before update on public.clientes for each row execute function public.update_updated_at();
drop trigger if exists trg_despesas_updated on public.despesas;
create trigger trg_despesas_updated before update on public.despesas for each row execute function public.update_updated_at();
drop trigger if exists trg_das_updated on public.guias_das;
create trigger trg_das_updated before update on public.guias_das for each row execute function public.update_updated_at();
drop trigger if exists trg_lembretes_updated on public.lembretes;
create trigger trg_lembretes_updated before update on public.lembretes for each row execute function public.update_updated_at();
drop trigger if exists trg_nfse_certificados_updated on public.nfse_certificados;
create trigger trg_nfse_certificados_updated before update on public.nfse_certificados for each row execute function public.update_updated_at();
drop trigger if exists trg_nfs_updated on public.notas_fiscais;
create trigger trg_nfs_updated before update on public.notas_fiscais for each row execute function public.update_updated_at();
drop trigger if exists trg_produtos_updated on public.produtos;
create trigger trg_produtos_updated before update on public.produtos for each row execute function public.update_updated_at();
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.update_updated_at();
drop trigger if exists trg_receitas_updated on public.receitas;
create trigger trg_receitas_updated before update on public.receitas for each row execute function public.update_updated_at();
drop trigger if exists trg_servicos_cadastrados_updated on public.servicos_cadastrados;
create trigger trg_servicos_cadastrados_updated before update on public.servicos_cadastrados for each row execute function public.update_updated_at();
drop trigger if exists trg_solicitacoes_assinatura_updated on public.solicitacoes_assinatura;
create trigger trg_solicitacoes_assinatura_updated before update on public.solicitacoes_assinatura for each row execute function public.update_updated_at();
drop trigger if exists trg_solicitacoes_lgpd_updated on public.solicitacoes_lgpd;
create trigger trg_solicitacoes_lgpd_updated before update on public.solicitacoes_lgpd for each row execute function public.update_updated_at();
drop trigger if exists subscriptions_updated_at on public.subscriptions;
create trigger subscriptions_updated_at before update on public.subscriptions for each row execute function public.update_updated_at();
drop trigger if exists trg_subscriptions_inicio on public.subscriptions;
create trigger trg_subscriptions_inicio before insert or update on public.subscriptions for each row execute function public.marcar_inicio_assinatura();
drop trigger if exists trg_expurgar_credenciais_govbr on public.solicitacoes_servicos;
create trigger trg_expurgar_credenciais_govbr before insert or update on public.solicitacoes_servicos for each row execute function public.expurgar_credenciais_govbr();

-- ============================================================
-- 6. RLS — habilitar em todas as tabelas
-- ============================================================
alter table public.auditoria_acessos enable row level security;
alter table public.clientes enable row level security;
alter table public.consentimentos enable row level security;
alter table public.despesas enable row level security;
alter table public.guias_das enable row level security;
alter table public.lembretes enable row level security;
alter table public.nfse_certificados enable row level security;
alter table public.notas_fiscais enable row level security;
alter table public.produtos enable row level security;
alter table public.profiles enable row level security;
alter table public.receitas enable row level security;
alter table public.servicos_cadastrados enable row level security;
alter table public.solicitacoes_assinatura enable row level security;
alter table public.solicitacoes_lgpd enable row level security;
alter table public.solicitacoes_servicos enable row level security;
alter table public.subscriptions enable row level security;
alter table public.user_roles enable row level security;

-- ============================================================
-- 7. Políticas RLS
-- ============================================================
-- clientes
create policy "admins all clientes" on public.clientes for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own clientes" on public.clientes for select using (auth.uid() = user_id);
create policy "users insert own clientes" on public.clientes for insert with check (auth.uid() = user_id);
create policy "users update own clientes" on public.clientes for update using (auth.uid() = user_id);
create policy "users delete own clientes" on public.clientes for delete using (auth.uid() = user_id);

-- consentimentos
create policy "admins select consentimentos" on public.consentimentos for select using (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own consentimentos" on public.consentimentos for select using (auth.uid() = user_id);
create policy "users insert own consentimentos" on public.consentimentos for insert with check (auth.uid() = user_id);

-- despesas
create policy "admins all despesas" on public.despesas for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own despesas" on public.despesas for select using (auth.uid() = user_id);
create policy "users insert own despesas" on public.despesas for insert with check (auth.uid() = user_id);
create policy "users update own despesas" on public.despesas for update using (auth.uid() = user_id);
create policy "users delete own despesas" on public.despesas for delete using (auth.uid() = user_id);

-- guias_das
create policy "admins all das" on public.guias_das for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own das" on public.guias_das for select using (auth.uid() = user_id);
create policy "users insert own das" on public.guias_das for insert with check (auth.uid() = user_id);
create policy "users update own das" on public.guias_das for update using (auth.uid() = user_id);
create policy "users delete own das" on public.guias_das for delete using (auth.uid() = user_id);

-- lembretes
create policy "admins all lembretes" on public.lembretes for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own lembretes" on public.lembretes for select using (auth.uid() = user_id);
create policy "users insert own lembretes" on public.lembretes for insert with check (auth.uid() = user_id);
create policy "users update own lembretes" on public.lembretes for update using (auth.uid() = user_id);
create policy "users delete own lembretes" on public.lembretes for delete using (auth.uid() = user_id);

-- notas_fiscais
create policy "admins all notas" on public.notas_fiscais for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own nfs" on public.notas_fiscais for select using (auth.uid() = user_id);
create policy "users insert own nfs" on public.notas_fiscais for insert with check (auth.uid() = user_id);
create policy "users update own nfs" on public.notas_fiscais for update using (auth.uid() = user_id);
create policy "users delete own nfs" on public.notas_fiscais for delete using (auth.uid() = user_id);

-- produtos (sem política de admin)
create policy "users select own produtos" on public.produtos for select using (auth.uid() = user_id);
create policy "users insert own produtos" on public.produtos for insert with check (auth.uid() = user_id);
create policy "users update own produtos" on public.produtos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users delete own produtos" on public.produtos for delete using (auth.uid() = user_id);

-- profiles (coluna id em vez de user_id; sem delete)
create policy "admins all profiles" on public.profiles for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own profile" on public.profiles for select using (auth.uid() = id);
create policy "users insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "users update own profile" on public.profiles for update using (auth.uid() = id);

-- receitas
create policy "admins all receitas" on public.receitas for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own receitas" on public.receitas for select using (auth.uid() = user_id);
create policy "users insert own receitas" on public.receitas for insert with check (auth.uid() = user_id);
create policy "users update own receitas" on public.receitas for update using (auth.uid() = user_id);
create policy "users delete own receitas" on public.receitas for delete using (auth.uid() = user_id);

-- servicos_cadastrados (sem política de admin)
create policy "users select own servicos_cadastrados" on public.servicos_cadastrados for select using (auth.uid() = user_id);
create policy "users insert own servicos_cadastrados" on public.servicos_cadastrados for insert with check (auth.uid() = user_id);
create policy "users update own servicos_cadastrados" on public.servicos_cadastrados for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users delete own servicos_cadastrados" on public.servicos_cadastrados for delete using (auth.uid() = user_id);

-- solicitacoes_assinatura (inserção só pelo service role)
create policy "admins all solicitacoes_assinatura" on public.solicitacoes_assinatura for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own solicitacoes_assinatura" on public.solicitacoes_assinatura for select using (auth.uid() = user_id);

-- solicitacoes_lgpd
create policy "admins all solicitacoes_lgpd" on public.solicitacoes_lgpd for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own solicitacoes_lgpd" on public.solicitacoes_lgpd for select using (auth.uid() = user_id);
create policy "users insert own solicitacoes_lgpd" on public.solicitacoes_lgpd for insert with check ((auth.uid() = user_id) and (status = 'Recebida'::text) and (resposta is null) and (respondida_em is null));

-- solicitacoes_servicos
create policy "admins all solic" on public.solicitacoes_servicos for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own solic" on public.solicitacoes_servicos for select using (auth.uid() = user_id);
create policy "users insert own solic" on public.solicitacoes_servicos for insert with check (auth.uid() = user_id);

-- subscriptions (usuário só lê a própria; escrita só admin/service role)
create policy "users select own subscription" on public.subscriptions for select using ((auth.uid() = user_id) or has_role(auth.uid(), 'admin'::app_role));
create policy "admins insert subscriptions" on public.subscriptions for insert with check (has_role(auth.uid(), 'admin'::app_role));
create policy "admins update subscriptions" on public.subscriptions for update using (has_role(auth.uid(), 'admin'::app_role));
create policy "admins delete subscriptions" on public.subscriptions for delete using (has_role(auth.uid(), 'admin'::app_role));

-- user_roles (usuário só lê o próprio papel; gestão só admin)
create policy "admins manage roles" on public.user_roles for all using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "users select own roles" on public.user_roles for select using ((auth.uid() = user_id) or has_role(auth.uid(), 'admin'::app_role));

-- auditoria_acessos (só admin lê; escrita apenas via service role / SECURITY DEFINER)
create policy "admins select auditoria" on public.auditoria_acessos for select using (has_role(auth.uid(), 'admin'::app_role));

-- nfse_certificados: RLS habilitado e SEM política = nega todo acesso pela API.
-- Só o service role (edge functions) acessa.

-- ============================================================
-- 8. Permissões de tabela (defesa em profundidade)
-- ============================================================
-- Certificados digitais: fora do alcance de anon/authenticated (apenas service role).
revoke all on public.nfse_certificados from anon, authenticated;
-- Auditoria: ninguém grava pela API; leitura fica a cargo da política (admin).
revoke insert, update, delete on public.auditoria_acessos from anon, authenticated;
