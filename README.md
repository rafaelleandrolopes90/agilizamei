# MEI Completo

Prompt Final – Plataforma (App Mobile + Web + SaaS) para MEIs

Crie uma plataforma completa para MEIs (Microempreendedores Individuais) no Brasil, composta por:

Aplicativo mobile (Android e iOS)

Aplicação web responsiva

Modelo SaaS com planos e serviços avulsos

O objetivo da plataforma é simplificar a vida do MEI, ajudando na gestão financeira, cumprimento de obrigações legais e oferecendo serviços administrativos pagos, tudo em um único lugar.

📊 Funcionalidades Principais (Inclusas)

1. Dashboard Inteligente

Faturamento mensal e anual

Barra de progresso do limite anual do MEI

Alertas automáticos de obrigações (DAS, declaração anual, pendências)

2. Controle Financeiro

Cadastro de receitas e despesas

Categorias personalizadas

Relatórios mensais e anuais com gráficos simples

Exportação de relatórios em PDF

3. Gestão de DAS

Lembretes automáticos mensais

Histórico de pagamentos

Avisos de atraso

4. Clientes e Vendas

Cadastro de clientes

Histórico de serviços e produtos vendidos

Registro simples de vendas

5. Calendário do MEI

DAS mensal

Declaração Anual (DASN-SIMEI)

Notificações automáticas

6. Perfil do MEI

Nome do negócio

CNPJ

CNAE

Data de abertura

Limite anual configurável

💳 Planos e Monetização (SaaS)

Plano Gratuito

Dashboard básico

Controle simples de receitas e despesas

Alertas de DAS

Plano Pago

Relatórios financeiros avançados

Backup em nuvem

Exportação de relatórios e documentos

Emissão de Notas Fiscais de Serviços (NFS-e)

Emissão de Notas Fiscais de Produtos (NF-e / NFC-e)

Histórico e gestão de notas emitidas

Prioridade no suporte

🧾 Emissão de Notas Fiscais (Plano Pago)

Emissão de NFS-e para prestadores de serviço

Emissão de NF-e e NFC-e para venda de produtos

Cadastro de clientes com CPF ou CNPJ

Numeração automática

Histórico completo de notas emitidas

Download e envio de notas em PDF

💼 Serviços Pagos Avulsos (Área “Serviços para MEI”)

Criar uma área exclusiva para contratação de serviços dentro da plataforma:

Serviços cobrados à parte:

Declaração Anual do MEI (DASN-SIMEI)

Alteração de dados do CNPJ

Baixa do CNPJ (encerramento do MEI)

Parcelamento e regularização de débitos

Documentação do MEI, incluindo:

Comprovante de CNPJ

Certificado MEI

Declarações e relatórios organizados

Cada serviço deve conter:

Descrição clara

Valor do serviço

Prazo estimado

Status do pedido (em análise, em andamento, concluído)

🎨 Design e Experiência do Usuário

Interface moderna, limpa e confiável

Linguagem simples, sem termos contábeis complexos

Navegação intuitiva

Mobile-first

Modo escuro

Design responsivo

🔐 Funcionalidades Técnicas

Autenticação segura

Perfis de usuário

Histórico de atividades

Backup em nuvem

Notificações por e-mail e push

A plataforma deve ser simples para MEIs iniciantes, mas robusta para MEIs mais experientes, transmitindo confiança, praticidade e organização.

## Emissão de NFS-e pelo Portal Nacional (Sistema Nacional NFS-e)

O app emite NFS-e **direto** nas APIs do Sistema Nacional NFS-e (Sefin Nacional / ADN), seguindo o
*Manual dos Contribuintes – APIs do Emissor Público Nacional* e os esquemas XSD **v1.01**
(gov.br/nfse › Documentação técnica). Não há integrador intermediário.

Como funciona:

1. Em **Perfil › Emissão de notas**, o MEI envia o certificado digital **A1 (e-CNPJ)**. A função
   `nfse-cadastrar-empresa` valida o certificado (validade e CNPJ igual ao do perfil) e o guarda
   cifrado (AES-256-GCM) na tabela `nfse_certificados`, que só as Edge Functions acessam.
2. `nfse-emitir` monta a DPS (prestador MEI: `opSimpNac=2`, `regEspTrib=0`, sem retenção e sem
   alíquota), assina o `infDPS` (XMLDSig enveloped, C14N) e envia para `POST /nfse` com TLS mútuo.
   A resposta síncrona traz a chave de acesso e o XML da NFS-e, que ficam salvos na nota.
3. `nfse-consultar` recupera a nota por `GET /dps/{id}` e `GET /nfse/{chave}` (útil após timeout) e
   detecta cancelamento (evento 101101).
4. `nfse-cancelar` registra o evento 101101 (`POST /nfse/{chave}/eventos`).
5. `nfse-danfse` baixa o PDF do DANFSe no ADN (`GET /danfse/{chave}`).

Código compartilhado em `supabase/functions/_shared/nfse/` (leiautes, assinatura, cliente mTLS).

### Configuração (segredos das Edge Functions)

| Segredo | Obrigatório | Valor |
|---|---|---|
| `NFSE_CERT_SECRET` | sim | Texto aleatório com 32+ caracteres, usado para cifrar os certificados. **Não troque depois**: os certificados já enviados deixariam de abrir. |
| `NFSE_AMBIENTE` | não | `homologacao` (padrão: Produção Restrita, notas sem valor fiscal) ou `producao`. |
| `NFSE_ASSINATURA_ALG` | não | `sha256` (padrão) ou `sha1`, caso o Portal rejeite a assinatura (E0714). |
| `NFSE_SEFIN_URL` / `NFSE_ADN_URL` | não | Sobrescrevem as URLs base das APIs. |

Os segredos antigos da Focus NFe (`FOCUS_NFE_TOKEN`, `FOCUS_NFE_AMBIENTE`, `FOCUS_NFE_WEBHOOK_SECRET`)
não são mais usados e podem ser removidos.

## DAS-MEI direto da Receita Federal (Integra Contador / SERPRO)

A aba **DAS** gera a guia do MEI direto na Receita pelo PGMEI, usando a API oficial
**Integra Contador** do SERPRO (`supabase/functions/das-mei`, cliente em `supabase/functions/_shared/serpro/`):

- `PGMEI / GERARDASPDF21` (Emitir): PDF da guia, valor (principal, multa e juros), vencimento;
- `PGMEI / DIVIDAATIVA24` (Consultar): períodos do MEI em dívida ativa.

Os serviços do PGMEI **não exigem procuração eletrônica**: a empresa dona do app é o contratante
e o MEI é o contribuinte (basta o CNPJ dele).

**Sem as credenciais abaixo a integração roda em modo demonstração** (ambiente trial oficial do
SERPRO, com dados simulados; as guias não são salvas). Para usar dados reais:

1. Contrate o Integra Contador na loja do SERPRO (cobrança por consulta) com o e-CNPJ da empresa.
2. Configure os segredos das Edge Functions:

| Segredo | Valor |
|---|---|
| `SERPRO_CONSUMER_KEY` / `SERPRO_CONSUMER_SECRET` | Credenciais da Área do Cliente SERPRO |
| `SERPRO_CERT_PFX_BASE64` | Certificado e-CNPJ A1 do contratante (.pfx em base64) |
| `SERPRO_CERT_SENHA` | Senha do certificado |
| `SERPRO_CONTRATANTE_CNPJ` | Opcional: CNPJ do contratante (padrão: o do certificado) |

O cartão CNPJ da página "Meu MEI" vem da base pública da Receita via BrasilAPI.

## NF-e (venda de produtos) direto nas SEFAZ de todos os estados

A aba **Nota Fiscal › NF-e** emite NF-e modelo 55 direto no autorizador do estado do MEI, sem
intermediário, seguindo o **MOC 7.0** (Visão Geral e Anexo I – Leiaute), os schemas **PL_010c** e a
**NT 2026.005** (MEI não informa o grupo IBS/CBS). Código em `supabase/functions/_shared/nfe/` e nas
funções `nfe-emitir`, `nfe-consultar`, `nfe-cancelar` e `nfe-status`.

- **Autorizadores:** AM, BA, GO, MG, MS, MT, PE, PR, RS e SP (SEFAZ próprias); MA pela SVAN; demais UFs
  pela SVRS. Endereços oficiais em `_shared/nfe/webservices.ts` (tabela publicada em
  dfe-portal.svrs.rs.gov.br/Nfe/Servicos).
- **Emitente MEI:** CRT 4, ICMS pelo grupo ICMSSN102 (CSOSN 102), PIS/COFINS CST 99 zerados.
- **Transmissão:** SOAP 1.2 com TLS mútuo usando o mesmo certificado A1 da NFS-e; assinatura RSA-SHA1;
  envio síncrono (`indSinc=1`). Os certificados raiz da ICP-Brasil (ITI) são confiados na conexão.
- **Cancelamento:** evento 110111. **DANFE:** gerado no navegador a partir do XML autorizado
  (`src/lib/danfe.ts`, leiaute do Anexo II, código de barras CODE-128C da chave).
- O MEI precisa ter **Inscrição Estadual** (informada na aba NF-e) e produtos com **NCM** cadastrado.

| Segredo | Valor |
|---|---|
| `NFE_AMBIENTE` | `homologacao` (padrão, sem valor fiscal) ou `producao` |
| `NFE_RESP_TEC_CNPJ`, `NFE_RESP_TEC_CONTATO`, `NFE_RESP_TEC_EMAIL`, `NFE_RESP_TEC_FONE` | Responsável técnico pelo software (grupo `infRespTec`, exigido por várias SEFAZ) |

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://agilizamei.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/85b7753e-2929-4e15-b9ab-e6d62984995b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
