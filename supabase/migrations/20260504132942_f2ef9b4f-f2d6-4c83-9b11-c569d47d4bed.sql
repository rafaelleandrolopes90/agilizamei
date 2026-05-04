
-- PROFILES
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_empresarial TEXT,
  nome_fantasia TEXT,
  cnpj TEXT,
  atividade_principal TEXT,
  data_abertura DATE,
  telefone TEXT,
  email TEXT,
  logo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- update_updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- handle_new_user trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nome_empresarial)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'nome_empresarial', ''));
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- CLIENTES
CREATE TABLE public.clientes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo_pessoa TEXT NOT NULL CHECK (tipo_pessoa IN ('PF','PJ')),
  nome TEXT NOT NULL,
  cpf_cnpj TEXT NOT NULL,
  inscricao_estadual TEXT,
  nome_fantasia TEXT,
  responsavel TEXT,
  email TEXT,
  telefone TEXT,
  cep TEXT,
  logradouro TEXT,
  numero TEXT,
  complemento TEXT,
  bairro TEXT,
  cidade TEXT,
  estado TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own clientes" ON public.clientes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own clientes" ON public.clientes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own clientes" ON public.clientes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users delete own clientes" ON public.clientes FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER trg_clientes_updated BEFORE UPDATE ON public.clientes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE INDEX idx_clientes_user ON public.clientes(user_id);

-- RECEITAS
CREATE TABLE public.receitas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  descricao TEXT NOT NULL,
  categoria TEXT NOT NULL,
  valor NUMERIC(12,2) NOT NULL,
  forma_pagamento TEXT,
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nome TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.receitas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own receitas" ON public.receitas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own receitas" ON public.receitas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own receitas" ON public.receitas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users delete own receitas" ON public.receitas FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER trg_receitas_updated BEFORE UPDATE ON public.receitas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE INDEX idx_receitas_user_data ON public.receitas(user_id, data DESC);

-- DESPESAS
CREATE TABLE public.despesas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  descricao TEXT NOT NULL,
  categoria TEXT NOT NULL,
  valor NUMERIC(12,2) NOT NULL,
  forma_pagamento TEXT,
  fornecedor TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.despesas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own despesas" ON public.despesas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own despesas" ON public.despesas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own despesas" ON public.despesas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users delete own despesas" ON public.despesas FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER trg_despesas_updated BEFORE UPDATE ON public.despesas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE INDEX idx_despesas_user_data ON public.despesas(user_id, data DESC);

-- NOTAS FISCAIS
CREATE TABLE public.notas_fiscais (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  numero_nf TEXT NOT NULL,
  data_emissao DATE NOT NULL,
  tomador TEXT NOT NULL,
  cnpj_cpf_tomador TEXT,
  descricao_servico TEXT NOT NULL,
  valor NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Emitida',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notas_fiscais ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own nfs" ON public.notas_fiscais FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own nfs" ON public.notas_fiscais FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own nfs" ON public.notas_fiscais FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users delete own nfs" ON public.notas_fiscais FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER trg_nfs_updated BEFORE UPDATE ON public.notas_fiscais FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- GUIAS DAS
CREATE TABLE public.guias_das (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  competencia TEXT NOT NULL,
  valor NUMERIC(12,2) NOT NULL,
  data_vencimento DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pendente',
  data_pagamento DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.guias_das ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own das" ON public.guias_das FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own das" ON public.guias_das FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own das" ON public.guias_das FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users delete own das" ON public.guias_das FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER trg_das_updated BEFORE UPDATE ON public.guias_das FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- LEMBRETES
CREATE TABLE public.lembretes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  data DATE NOT NULL,
  hora TEXT,
  tipo TEXT NOT NULL DEFAULT 'Outro',
  descricao TEXT,
  recorrencia TEXT DEFAULT 'Não repetir',
  cor TEXT DEFAULT 'Azul',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.lembretes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own lembretes" ON public.lembretes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own lembretes" ON public.lembretes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own lembretes" ON public.lembretes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users delete own lembretes" ON public.lembretes FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER trg_lembretes_updated BEFORE UPDATE ON public.lembretes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- SOLICITACOES DE SERVICOS
CREATE TABLE public.solicitacoes_servicos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  servico_id TEXT NOT NULL,
  servico_nome TEXT NOT NULL,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  email TEXT NOT NULL,
  cnpj TEXT,
  mensagem TEXT,
  status TEXT NOT NULL DEFAULT 'Pendente',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.solicitacoes_servicos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users select own solic" ON public.solicitacoes_servicos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own solic" ON public.solicitacoes_servicos FOR INSERT WITH CHECK (auth.uid() = user_id);
