import { Link } from "react-router-dom";
import LegalLayout, { IdentificacaoControlador } from "@/components/legal/LegalLayout";
import { DIAS_ARREPENDIMENTO } from "@/lib/legal";

/**
 * Termos de Uso. Regras de assinatura conforme o CDC (Lei 8.078/1990, arts. 20, 49 e 51) e o
 * Decreto 7.962/2013 (art. 5º), conferidos no texto oficial atualizado.
 */
const Termos = () => (
  <LegalLayout titulo="Termos de Uso">
    <p>
      Estes termos regulam o uso do MEI HUB, plataforma de gestão para Microempreendedores Individuais. Ao criar
      uma conta você declara que leu e concorda com estes termos e com a <Link to="/privacidade">Política de Privacidade</Link>.
    </p>

    <h2>1. Quem oferece o serviço</h2>
    <IdentificacaoControlador />

    <h2>2. O que o MEI HUB faz</h2>
    <p>
      O MEI HUB reúne controle financeiro, cadastro de clientes, produtos e serviços, emissão de NFS-e e NF-e
      diretamente nos sistemas oficiais, geração do DAS e contratação de serviços administrativos. O aplicativo
      não substitui a orientação de um contador.
    </p>

    <h2>3. Sua conta e suas responsabilidades</h2>
    <ul>
      <li>Informar dados verdadeiros e manter sua senha em sigilo.</li>
      <li>Usar o certificado digital somente da sua própria empresa.</li>
      <li>Conferir as informações das notas fiscais e guias antes de emitir. O conteúdo dos documentos fiscais é de responsabilidade do MEI emitente.</li>
      <li>Guardar seus documentos fiscais pelo prazo exigido pela legislação. Você pode baixá-los a qualquer momento.</li>
      <li>Ao cadastrar dados de seus clientes, tratá-los conforme a LGPD (veja o item 1 da Política de Privacidade).</li>
    </ul>

    <h2>4. Planos e pagamento</h2>
    <p>
      O plano Gratuito não tem custo. Os planos pagos são cobrados conforme o preço exibido no momento da
      contratação, que vale para o período contratado.
    </p>

    <h2>5. Direito de arrependimento: {DIAS_ARREPENDIMENTO} dias com reembolso integral</h2>
    <p>
      A contratação é feita pela internet, fora de estabelecimento comercial. Por isso você pode desistir do
      plano pago <strong>em até {DIAS_ARREPENDIMENTO} dias contados da contratação</strong>, sem precisar justificar
      (Código de Defesa do Consumidor, art. 49).
    </p>
    <ul>
      <li><strong>Como pedir:</strong> em <strong>Assinatura › Desistir e pedir reembolso</strong>, no próprio aplicativo, a mesma ferramenta usada para contratar (Decreto 7.962/2013, art. 5º, §1º). Também é possível pelo contato do item 1.</li>
      <li><strong>Confirmação:</strong> você recebe na hora a confirmação do pedido, com número de protocolo (Decreto 7.962/2013, art. 5º, §4º).</li>
      <li><strong>Reembolso:</strong> os valores pagos durante o prazo são devolvidos de imediato, monetariamente atualizados (CDC, art. 49, parágrafo único). Se o pagamento foi por cartão, comunicamos imediatamente a administradora para que a cobrança não seja lançada ou seja estornada (Decreto 7.962/2013, art. 5º, §3º).</li>
      <li>A desistência encerra o plano pago e a conta volta ao plano Gratuito, sem nenhum custo para você.</li>
    </ul>

    <h2>6. Cancelamento após {DIAS_ARREPENDIMENTO} dias</h2>
    <ul>
      <li>Depois de {DIAS_ARREPENDIMENTO} dias da contratação, o direito de arrependimento deixa de existir e <strong>não há reembolso por desistência</strong>.</li>
      <li>Você pode cancelar a qualquer momento, sem multa, em <strong>Assinatura</strong>. O cancelamento impede novas cobranças e o plano continua ativo até o fim do período já pago.</li>
      <li>
        Isso não afasta seus direitos previstos no Código de Defesa do Consumidor. Se o serviço apresentar falha
        que o torne impróprio ou diferente do que foi ofertado, você pode pedir a correção, o abatimento do preço ou
        a restituição do valor pago (CDC, art. 20).
      </li>
    </ul>

    <h2>7. Serviços avulsos</h2>
    <p>
      Serviços administrativos contratados na área Serviços (por exemplo, declaração anual ou alteração de dados do
      CNPJ) têm preço e prazo informados antes da contratação e seguem as regras do Código de Defesa do
      Consumidor, inclusive o direito de arrependimento do art. 49. Para executar alguns serviços pedimos suas
      credenciais do gov.br, que são guardadas criptografadas e apagadas automaticamente ao término do serviço.
    </p>

    <h2>8. Disponibilidade e integrações oficiais</h2>
    <p>
      Emissão de notas e geração de guias dependem dos sistemas da Receita Federal, das Secretarias de Fazenda e
      dos municípios. Quando esses sistemas estiverem indisponíveis, a operação pode atrasar. Sempre que possível o
      aplicativo informa a situação e permite consultar novamente.
    </p>

    <h2>9. Encerramento da conta</h2>
    <p>
      Você pode excluir sua conta a qualquer momento em <strong>Meu Espaço › Privacidade e dados</strong>. Os dados são
      eliminados conforme a Política de Privacidade. Baixe antes seus documentos fiscais.
    </p>

    <h2>10. Alterações destes termos</h2>
    <p>
      Se os termos mudarem, avisaremos no aplicativo e pediremos sua concordância com a nova versão antes de você
      continuar usando o serviço.
    </p>
  </LegalLayout>
);

export default Termos;
