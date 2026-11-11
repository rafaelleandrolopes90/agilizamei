-- Cartão CNPJ, DAS pela Receita (Integra Contador), catálogo de serviços/produtos e
-- vínculo nota fiscal → receita.

-- Cópia do cartão CNPJ (BrasilAPI / base pública da Receita) exibida em "Meu MEI".
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS dados_cnpj jsonb,
  ADD COLUMN IF NOT EXISTS dados_cnpj_atualizado_em timestamptz;
--> statement-breakpoint
-- Guias geradas pela Receita (PGMEI / GERARDASPDF21).
ALTER TABLE public.guias_das
  ADD COLUMN IF NOT EXISTS numero_documento text,
  ADD COLUMN IF NOT EXISTS pdf_base64 text,
  ADD COLUMN IF NOT EXISTS valor_principal numeric(12,2),
  ADD COLUMN IF NOT EXISTS valor_multa numeric(12,2),
  ADD COLUMN IF NOT EXISTS valor_juros numeric(12,2),
  ADD COLUMN IF NOT EXISTS data_limite_acolhimento date,
  ADD COLUMN IF NOT EXISTS composicao jsonb,
  ADD COLUMN IF NOT EXISTS observacao text,
  ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS gerada_em timestamptz;
--> statement-breakpoint
-- Receita marcada com nota fiscal (relatório de receitas brutas) e vínculo com NFS-e emitida.
ALTER TABLE public.receitas
  ADD COLUMN IF NOT EXISTS com_nota_fiscal boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS nota_fiscal_id uuid REFERENCES public.notas_fiscais(id) ON DELETE SET NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS receitas_nota_fiscal_id_key ON public.receitas(nota_fiscal_id) WHERE nota_fiscal_id IS NOT NULL;
--> statement-breakpoint
-- Catálogo de serviços (usado para preencher a NFS-e).
CREATE TABLE IF NOT EXISTS public.servicos_cadastrados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  descricao text,
  codigo_tributacao_nacional text,
  valor numeric(12,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
-- Catálogo de produtos (NF-e / vendas).
CREATE TABLE IF NOT EXISTS public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  descricao text,
  codigo text,
  ncm text,
  cfop text,
  unidade text,
  gtin text,
  valor numeric(12,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['servicos_cadastrados', 'produtos'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "users select own %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "users insert own %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "users update own %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "users delete own %1$s" ON public.%1$I', t);
    EXECUTE format('CREATE POLICY "users select own %1$s" ON public.%1$I FOR SELECT USING (auth.uid() = user_id)', t);
    EXECUTE format('CREATE POLICY "users insert own %1$s" ON public.%1$I FOR INSERT WITH CHECK (auth.uid() = user_id)', t);
    EXECUTE format('CREATE POLICY "users update own %1$s" ON public.%1$I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t);
    EXECUTE format('CREATE POLICY "users delete own %1$s" ON public.%1$I FOR DELETE USING (auth.uid() = user_id)', t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated ON public.%1$I', t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at()', t);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %1$s_user_id_idx ON public.%1$I(user_id)', t);
  END LOOP;
END $$;
