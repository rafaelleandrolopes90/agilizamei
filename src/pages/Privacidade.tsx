import { Link } from "react-router-dom";
import LegalLayout, { IdentificacaoControlador } from "@/components/legal/LegalLayout";
import { COMPARTILHAMENTOS } from "@/lib/legal";

/**
 * Política de Privacidade (LGPD – Lei 13.709/2018). Escrita a partir do que o aplicativo
 * realmente faz com os dados; os artigos citados foram conferidos no texto oficial atualizado.
 */
const Privacidade = () => (
  <LegalLayout titulo="Política de Privacidade">
    <p>
      Esta política explica quais dados pessoais o MEI HUB trata, para quê, com quem são compartilhados,
      por quanto tempo ficam guardados e como você exerce seus direitos, conforme a Lei Geral de Proteção de
      Dados Pessoais (LGPD – Lei nº 13.709/2018).
    </p>

    <h2>1. Quem é o responsável pelos seus dados</h2>
    <IdentificacaoControlador />
    <p>
      Quando você, MEI, cadastra dados de <strong>seus clientes</strong> (por exemplo, nome, CPF/CNPJ e endereço
      para emitir uma nota), você decide o que fazer com eles e o MEI HUB apenas os guarda e processa por sua
      ordem. Nesses casos você é o controlador desses dados e o MEI HUB atua como operador (LGPD, art. 5º, VI e VII).
    </p>

    <h2>2. Quais dados tratamos e para quê</h2>
    <ul>
      <li><strong>Conta:</strong> e-mail e senha (guardada pelo serviço de login apenas em forma criptografada irreversível – hash). Finalidade: acesso seguro.</li>
      <li><strong>Dados do MEI:</strong> CNPJ, razão social, nome fantasia, endereço, telefone, atividades (CNAE), situação cadastral, inscrições estadual e municipal. Os dados do cartão CNPJ são públicos e vêm da base da Receita Federal. Finalidade: identificar o MEI nas notas fiscais e no DAS.</li>
      <li><strong>Certificado digital A1 (e-CNPJ):</strong> guardado criptografado (AES-256-GCM) e usado só para assinar e transmitir suas notas fiscais.</li>
      <li><strong>Financeiro, clientes, produtos e serviços:</strong> lançamentos, cadastros e relatórios que você cria.</li>
      <li><strong>Notas fiscais e guias DAS:</strong> dados das notas (inclusive do tomador/destinatário), arquivos XML, guias e comprovantes.</li>
      <li><strong>Serviços contratados:</strong> dados da solicitação. Quando o serviço exige, login e senha do gov.br, guardados criptografados e <strong>apagados automaticamente</strong> quando o serviço é concluído ou cancelado.</li>
      <li><strong>Assinatura:</strong> plano, datas de contratação e cancelamento e pedidos de reembolso.</li>
      <li><strong>Registros de segurança:</strong> aceite destes documentos (data e versão) e registro de acessos administrativos a dados sensíveis.</li>
    </ul>
    <p>Usamos apenas os dados necessários para essas finalidades (LGPD, art. 6º, III) e não os usamos para outras finalidades incompatíveis (art. 6º, I).</p>

    <h2>3. Bases legais</h2>
    <p>O tratamento se apoia nas hipóteses do art. 7º da LGPD:</p>
    <ul>
      <li><strong>Execução de contrato</strong> (art. 7º, V): oferecer as funcionalidades que você contratou, como emitir notas, gerar o DAS e prestar os serviços solicitados;</li>
      <li><strong>Cumprimento de obrigação legal ou regulatória</strong> (art. 7º, II): enviar às autoridades fiscais os dados exigidos nos documentos que você emite;</li>
      <li><strong>Legítimo interesse</strong> (art. 7º, IX): registros de segurança e prevenção a fraudes, respeitados seus direitos e liberdades.</li>
    </ul>
    <p>
      Fornecer os dados de cadastro é condição para usar o serviço (art. 9º, §3º): sem eles não é possível emitir
      notas nem gerar guias em seu nome. Você pode exercer todos os direitos descritos no item 7.
    </p>

    <h2>4. Com quem compartilhamos</h2>
    <p>Não vendemos nem alugamos dados pessoais. Compartilhamos apenas o necessário com:</p>
    <div className="overflow-x-auto">
      <table className="w-full text-sm border">
        <thead className="bg-muted/50"><tr><th className="text-left p-2 border">Com quem</th><th className="text-left p-2 border">Quais dados</th><th className="text-left p-2 border">Para quê</th></tr></thead>
        <tbody>
          {COMPARTILHAMENTOS.map((c) => (
            <tr key={c.quem}><td className="p-2 border align-top">{c.quem}</td><td className="p-2 border align-top">{c.dados}</td><td className="p-2 border align-top">{c.finalidade}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
    <p>
      Os servidores dos provedores de infraestrutura podem estar fora do Brasil. Quando isso ocorre, a
      transferência internacional é feita para executar o contrato com você, hipótese prevista no art. 33, IX,
      combinado com o art. 7º, V, da LGPD.
    </p>

    <h2>5. Por quanto tempo guardamos</h2>
    <ul>
      <li>Enquanto sua conta estiver ativa, para que você tenha acesso ao histórico.</li>
      <li>As senhas do gov.br são apagadas ao fim do serviço que as exigiu.</li>
      <li>Ao excluir a conta, seus dados são eliminados (LGPD, art. 16), salvo quando a conservação for necessária para cumprir obrigação legal ou regulatória do MEI HUB (art. 16, I).</li>
    </ul>
    <p>
      A guarda dos documentos fiscais (XML das notas, guias) é obrigação do próprio MEI. Antes de excluir a conta,
      baixe seus arquivos em <strong>Meu Espaço › Privacidade e dados</strong>.
    </p>

    <h2>6. Segurança</h2>
    <p>Adotamos medidas técnicas e administrativas para proteger os dados (LGPD, art. 46), entre elas:</p>
    <ul>
      <li>conexão criptografada (HTTPS) em todo o aplicativo;</li>
      <li>regras de acesso no banco de dados que permitem a cada usuário ver apenas os próprios dados;</li>
      <li>criptografia do certificado digital e das credenciais do gov.br, cujas chaves não ficam no aplicativo do usuário;</li>
      <li>eliminação automática de credenciais quando deixam de ser necessárias;</li>
      <li>registro de quem acessou dados sensíveis na área administrativa;</li>
      <li>senhas com exigência mínima de tamanho e complexidade.</li>
    </ul>
    <p>
      Se ocorrer um incidente de segurança que possa trazer risco ou dano relevante, comunicaremos você e a
      Agência Nacional de Proteção de Dados (ANPD), como exige o art. 48 da LGPD, no prazo de 3 dias úteis
      definido pela Resolução CD/ANPD nº 15/2024, informando os dados afetados, os riscos e as medidas adotadas.
    </p>

    <h2>7. Seus direitos (LGPD, art. 18)</h2>
    <p>A qualquer momento e gratuitamente, você pode pedir:</p>
    <ol>
      <li>confirmação de que tratamos seus dados;</li>
      <li>acesso aos dados;</li>
      <li>correção de dados incompletos, inexatos ou desatualizados;</li>
      <li>anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;</li>
      <li>portabilidade dos dados a outro fornecedor;</li>
      <li>eliminação dos dados tratados com seu consentimento, exceto nas hipóteses do art. 16;</li>
      <li>informação sobre com quem compartilhamos seus dados (item 4);</li>
      <li>informação sobre a possibilidade de não fornecer consentimento e suas consequências;</li>
      <li>revogação do consentimento.</li>
    </ol>
    <p>
      <strong>Como pedir:</strong> em <strong>Meu Espaço › Privacidade e dados</strong> você baixa todos os seus dados
      na hora, envia pedidos e exclui sua conta. Também pode escrever para o encarregado (item 1). A confirmação
      ou o acesso em formato simplificado são imediatos; a declaração completa é entregue em até 15 dias
      (LGPD, art. 19).
    </p>
    <p>
      Você também pode peticionar contra o controlador perante a <a href="https://www.gov.br/anpd/pt-br" target="_blank" rel="noreferrer">ANPD</a> e
      perante os órgãos de defesa do consumidor (art. 18, §§ 1º e 8º).
    </p>

    <h2>8. Armazenamento no navegador</h2>
    <p>
      O MEI HUB guarda no seu navegador apenas o necessário para funcionar: a sessão de login e preferências da
      interface (como o menu recolhido). O código do aplicativo não usa cookies de publicidade nem ferramentas de
      rastreamento de terceiros.
    </p>

    <h2>9. Mudanças nesta política</h2>
    <p>
      Se mudarmos a finalidade, a forma de tratamento, o controlador ou os compartilhamentos, avisaremos com
      destaque no aplicativo antes de continuar (LGPD, art. 8º, §6º, e art. 9º, §2º), e você poderá revisar e
      aceitar a nova versão.
    </p>
    <p className="text-sm text-muted-foreground">Veja também os <Link to="/termos">Termos de Uso</Link>.</p>
  </LegalLayout>
);

export default Privacidade;
