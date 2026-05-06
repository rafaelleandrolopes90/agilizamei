
-- Profile new fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cpf text,
  ADD COLUMN IF NOT EXISTS nome_completo text,
  ADD COLUMN IF NOT EXISTS inscricao_estadual text,
  ADD COLUMN IF NOT EXISTS inscricao_municipal text;

-- Notas fiscais: tipo (NFS-e / NF-e / NFC-e)
ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS tipo_nf text NOT NULL DEFAULT 'NFS-e';

-- Solicitacoes de servico: extras flexíveis
ALTER TABLE public.solicitacoes_servicos
  ADD COLUMN IF NOT EXISTS dados_extras jsonb,
  ADD COLUMN IF NOT EXISTS valor numeric;

-- Faturamento NF: trigger removido (agora calculamos faturamento direto das NFs no front)
