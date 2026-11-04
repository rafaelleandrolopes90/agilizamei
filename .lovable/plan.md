# Emissão de NFS-e dentro do TOTAL MEI (via intermediário)

## Objetivo
O MEI emite a NFS-e direto no app, sem abrir o Portal Nacional. A nota aparece no histórico com PDF e XML, e entra no faturamento anual.

## Intermediário escolhido: Focus NFe
Já tem suporte ao Emissor Nacional (NFS-e Nacional), ambiente de homologação gratuito para testes e cobrança por nota. Se quiser, dá para trocar por NFE.io ou PlugNotas depois.

O que você vai precisar:
- Uma conta na Focus NFe (revenda/parceiro) e o token da API. Vou pedir o token num campo seguro.
- Cada MEI cadastra no app o próprio certificado digital A1 (arquivo .pfx + senha) e a inscrição municipal.

## O que muda para o usuário
1. **Perfil > Emissão de notas**: enviar o certificado A1, a senha e a inscrição municipal. O app registra a empresa na Focus NFe.
2. **Nota Fiscal > NFS-e > "Emitir NFS-e"**: formulário com tomador (CPF/CNPJ com validação), descrição, código do serviço e valor.
3. A nota entra no histórico como "Processando". Quando a prefeitura autorizar, muda para "Emitida", com botões para baixar o PDF (DANFSe) e o XML.
4. Botão "Cancelar nota" para notas emitidas, com o motivo.
5. O botão "Registrar manualmente" e o link do portal continuam disponíveis como alternativa.

## Detalhes técnicos
- Secret `FOCUS_NFE_TOKEN` e uma flag de ambiente (homologação ou produção).
- Edge functions, todas validando o JWT do usuário:
  - `nfse-cadastrar-empresa`: envia o CNPJ e o certificado A1 para a Focus NFe. O certificado não fica salvo no nosso banco.
  - `nfse-emitir`: monta o payload DPS da NFS-e Nacional, chama a API com uma referência única e grava em `notas_fiscais` com status "Processando".
  - `nfse-consultar`: consulta o status e atualiza número, chave, links de PDF/XML e mensagem de erro.
  - `nfse-cancelar`: cancela a nota e atualiza o status.
  - `nfse-webhook`: recebe o retorno automático da Focus NFe, validado por um segredo no cabeçalho.
- Migração em `notas_fiscais`: colunas `referencia_externa`, `chave_acesso`, `url_pdf`, `url_xml`, `mensagem_erro` e `codigo_servico`.
- Migração em `profiles`: colunas `inscricao_municipal` (se ainda não existir), `nfse_habilitada` e `codigo_servico_padrao`.
- As políticas de acesso por usuário (RLS) continuam valendo. Só a função do webhook usa privilégio de serviço, para atualizar pela `referencia_externa`.
- O faturamento continua somando só as notas com status "Emitida".

## Fora do escopo
- NF-e de produto (pode ser uma etapa seguinte, usando o mesmo intermediário).
