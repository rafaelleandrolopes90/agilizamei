ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS referencia_externa text UNIQUE,
  ADD COLUMN IF NOT EXISTS chave_acesso text,
  ADD COLUMN IF NOT EXISTS url_pdf text,
  ADD COLUMN IF NOT EXISTS url_xml text,
  ADD COLUMN IF NOT EXISTS mensagem_erro text,
  ADD COLUMN IF NOT EXISTS codigo_servico text;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS nfse_habilitada boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS codigo_servico_padrao text,
  ADD COLUMN IF NOT EXISTS codigo_municipio_ibge text;