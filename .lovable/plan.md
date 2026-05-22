
# Plano: Admin funcional, notificações por e-mail e GOV.BR seguro

## 1. Credenciais GOV.BR (segurança sem perder utilidade)
- Manter coleta de login/senha GOV.BR no formulário de serviços (necessário para execução).
- Criar coluna `credenciais_govbr` (tipo `bytea`) na tabela `solicitacoes_servicos`, criptografada via `pgcrypto` (`pgp_sym_encrypt`) com chave em `vault`.
- Remover gravação de `login_govbr`/`senha_govbr` dentro de `dados_extras` (JSONB legível). Limpar dados existentes.
- Funções `SECURITY DEFINER`:
  - `salvar_credenciais_govbr(solicitacao_id, login, senha)` — usada no insert.
  - `obter_credenciais_govbr(solicitacao_id)` — restrita a admin via `has_role`.
- UI: aviso "credenciais criptografadas, usadas apenas pelo administrador para executar o serviço".

## 2. Painel Administrador funcional (`src/pages/Admin.tsx`)
- Tabela de todas as solicitações com filtros: status, serviço, período, busca (nome/CNPJ/e-mail).
- Modal "Detalhes da solicitação":
  - Dados do cliente (nome, CNPJ, e-mail, telefone).
  - Dados extras do formulário.
  - Botão "Revelar credenciais GOV.BR" (chama `obter_credenciais_govbr`, mostra uma vez, com botão copiar).
  - Histórico de status.
  - Campo "observações internas" (admin) + "mensagem ao cliente" (vai no e-mail).
  - Dropdown de status: Pendente → Em análise → Em execução → Concluído / Cancelado.
- Edge function `admin-update-solicitacao` valida `has_role(uid, 'admin')`, grava status e dispara e-mail quando = `Concluído`.
- Migração: adicionar colunas `observacoes_admin` (text) e `mensagem_cliente` (text) em `solicitacoes_servicos`.

## 3. Visão do cliente (`MeuEspaco.tsx` → "Serviços contratados")
- Listar solicitações do usuário com badge colorido por status (amarelo/azul/verde/cinza/vermelho).
- Mostrar mensagem do admin quando status = Concluído.
- Realtime via `supabase.channel` para atualização instantânea.

## 4. E-mail automático de conclusão (marca TOTAL MEI)
- **Pré-requisito**: configurar domínio de e-mail (Lovable Emails). Dialog `<presentation-open-email-setup>` será exibido se não houver domínio. Sugestão: subdomínio `notify.totalmei.com.br` (ou domínio do usuário).
- Após domínio: rodar `setup_email_infra` + `scaffold_transactional_email`.
- Template React Email `servico-concluido.tsx`:
  - Branding TOTAL MEI (teal `#0d9488`, navy `#0f172a`, Plus Jakarta Sans).
  - Saudação personalizada com nome do cliente.
  - Nome do serviço executado.
  - Mensagem do administrador.
  - Botão CTA "Acessar Meu Espaço".
  - Rodapé com identidade TOTAL MEI.
- Disparo automático dentro de `admin-update-solicitacao` ao marcar Concluído, com `idempotencyKey = concluido-{solicitacao_id}`.
- Toast no admin: "Cliente notificado por e-mail".

## 5. Ordem de execução
1. Migração SQL (credenciais criptografadas + colunas admin + RPCs).
2. Refatorar `Servicos.tsx` para usar `salvar_credenciais_govbr`.
3. Setup do domínio de e-mail (pedirei ao usuário no início do build).
4. `setup_email_infra` + `scaffold_transactional_email`.
5. Template `servico-concluido.tsx`.
6. Edge function `admin-update-solicitacao`.
7. Refatorar `Admin.tsx` (tabela, filtros, modal, ações).
8. Atualizar `MeuEspaco.tsx` com status realtime.

## Observação importante
No início do build, vou perguntar qual domínio você quer usar para os e-mails (ex.: `totalmei.com.br`). Se você ainda não tem, posso preparar tudo e os e-mails começam a sair assim que o domínio for verificado.
