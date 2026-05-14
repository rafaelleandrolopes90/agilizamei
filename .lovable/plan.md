Vou implementar tudo em blocos. Algumas etapas precisam de ações suas (plano Pro para Stripe e configuração de domínio de e-mail) — sinalizo abaixo.

## 1. Autenticação (separar Criar / Entrar)
- `/auth` (rota antiga) → redireciona para `/login`.
- Nova página `/cadastro`: somente formulário de criação. Campos: **CNPJ** (com máscara), Nome empresarial, E-mail, Senha. Ao digitar CNPJ válido, busca dados na **BrasilAPI** (`https://brasilapi.com.br/api/cnpj/v1/{cnpj}`) e preenche automaticamente: razão social, nome fantasia, atividade principal, data de abertura, telefone, endereço. Esses dados são gravados na tabela `profiles` no signup.
- Nova página `/login`: somente formulário de entrada + link "Esqueci minha senha".
- Nova página `/esqueci-senha`: pede e-mail e dispara `resetPasswordForEmail`.
- Nova página `/redefinir-senha`: usuário define nova senha (rota pública).
- Botões da landing/Navbar:
  - "Criar Conta" → `/cadastro`
  - "Já tenho conta - Entrar" → renomeado para apenas **"Entrar"** → `/login`

## 2. E-mail customizado de recuperação (marca TOTAL MEI)
Requer um domínio de envio. Vou abrir o assistente de configuração de domínio para você cadastrar (ex: `notify.seudominio.com.br`). Depois disso eu gero os templates customizados (signup, recuperação, magic link) com a identidade TOTAL MEI e faço o deploy.

## 3. Perfil "Meu MEI"
- Puxa CNPJ do cadastro automaticamente.
- Campos vindos do CNPJ ficam **somente leitura** (razão social, nome fantasia, CNPJ, atividade, data abertura, endereço).
- Editáveis permanecem: telefone, e-mail, inscrição estadual/municipal.
- **Remove** o card de Limite Anual desta página → movido para **Financeiro**.

## 4. Financeiro
- Adiciona o card de Progresso do Limite Anual (R$ 81.000) no topo, baseado em receitas de NF emitidas.

## 5. Notas Fiscais
- Reorganiza as sub-abas para:
  - **Nota Fiscal** (lista geral / histórico)
  - **NFS-e**
  - **NF-e**
- Remove NFC-e do conjunto principal (estava nas sub-abas atuais).

## 6. Calendário
- Adiciona botão de **excluir** em cada lembrete (com confirmação).
- Adiciona tag fixa **"DASN-SIMEI"** no dia **31/05** de todos os anos (junto ao DAS do dia 20).

## 7. Serviços
- Substitui o campo "Telefone para contato" por "**E-mail para contato**" em todos os formulários de serviços.

## 8. Nova aba "Assinatura"
- Item dedicado no Sidebar (`/dashboard/assinatura`).
- Mostra: plano atual do usuário, comparativo de planos (Free / Profissional R$ 49 / Premium), botão "Assinar" via **Stripe Checkout**.
- **Requer plano Pro do Lovable + ativação do Stripe Payments**. Vou rodar o assistente quando você confirmar.
- Tabela `subscriptions` (user_id, plano, status, stripe_customer_id, stripe_subscription_id, current_period_end) com RLS.
- Edge functions: `create-checkout`, `customer-portal`, `check-subscription`.

## 9. Reorganização "Meu Espaço"
- Vira container com sub-abas:
  - **Serviços contratados** (histórico de `solicitacoes_servicos` do usuário).
  - **Preferências** (conta, notificações, segurança — **sem aba Aparência/Dark mode**).

## 10. Sistema de papéis (Admin)
- Migration: `app_role` enum (`admin`, `user`), tabela `user_roles` com RLS, função `has_role()` SECURITY DEFINER.
- Atualizo as RLS das tabelas principais (`profiles`, `clientes`, `receitas`, `despesas`, `notas_fiscais`, `guias_das`, `lembretes`, `solicitacoes_servicos`, `subscriptions`) para permitir SELECT/UPDATE/DELETE quando `has_role(auth.uid(),'admin')`.
- Nova rota `/admin` (protegida por papel admin):
  - Lista de usuários com filtros (e-mail, plano, CNPJ).
  - Para cada usuário: ver perfil, solicitações, assinatura, e dados financeiros consolidados.
  - Sidebar mostra item "Admin" só para admins.
- Crio o usuário admin: `admin@totalmei.com` / `admin123` e insiro na `user_roles`.

## Detalhes técnicos
- BrasilAPI é pública e não exige chave; chamada direta do client.
- Validação CNPJ com algoritmo (já existe `src/lib/validators.ts`).
- Token de recuperação via Supabase nativo; rota `/redefinir-senha` checa `type=recovery` na URL.
- Stripe: chaves gerenciadas pelo Lovable (sem you precisar de API key), checkout em modo `subscription`.

## Ordem de execução
1. Migrations (roles + subscriptions + RLS atualizadas).
2. Refatoração de auth (cadastro/login/esqueci/redefinir).
3. Reorganização de páginas (Meu MEI, Financeiro, Notas, Calendário, Serviços, Meu Espaço).
4. Painel Admin.
5. **[Pausa]** Configurar domínio de e-mail → templates customizados.
6. **[Pausa]** Ativar Stripe Payments → integração de Assinatura.

Ao aprovar, começo pelos itens 1–4 (não precisam de ação sua) e depois te aviso para os passos 5 e 6.