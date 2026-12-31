import type { Metadata } from 'next';
import { PreferenciaCookies } from '@/components/Cookies';
import { Contato, PaginaLegal, Responsavel } from '@/components/Legal';

export const metadata: Metadata = {
  title: 'Política de Privacidade — Miolim',
  description: 'Quais dados o Miolim usa, para quê, com quem compartilha e como excluir sua conta.',
};

export default function Page() {
  return (
    <PaginaLegal titulo="Política de Privacidade">
      <p>
        <b>Em resumo:</b> dá para jogar sem conta. Se você criar uma, guardamos seu e-mail, seu apelido e seu progresso para salvar seus jogos e mostrar o ranking. Não
        vendemos seus dados, e você pode excluir a conta quando quiser.
      </p>

      <h2>1. Quem é responsável</h2>
      <p>
        O Miolim é mantido por <Responsavel />, que decide como os dados são usados (o “controlador”, na Lei Geral de Proteção de Dados, a LGPD). Para qualquer assunto
        sobre seus dados, escreva para <Contato />.
      </p>

      <h2>2. Quais dados usamos e para quê</h2>
      <ul>
        <li>
          <b>Jogando sem conta:</b> apelido, progresso, recordes e preferências ficam guardados só no seu aparelho.
        </li>
        <li>
          <b>Com conta:</b> e-mail, identificador da conta, datas de criação e de último acesso e, se você entrar com o Google, o nome e a foto que ele nos informa. O apelido e o progresso
          também vão para a nuvem. Usamos isso para fazer seu login e continuar seus jogos em outro aparelho (execução do serviço que você pediu).
        </li>
        <li>
          <b>Lista de contas e presença:</b> a equipe do Miolim vê apelido, e-mail, forma de login, data de cadastro, último acesso e se a conta está online, para administrar a
          plataforma e dar suporte (legítimo interesse). Outros jogadores não veem isso.
        </li>
        <li>
          <b>Suspensão de conta:</b> se uma conta quebrar os Termos de Uso, guardamos o identificador dela, o motivo, a data e o prazo da suspensão, para aplicar as regras e
          proteger os outros jogadores (legítimo interesse). Só você e a equipe veem isso.
        </li>
        <li>
          <b>Ranking:</b> seu apelido e sua pontuação são <b>públicos</b>. No primeiro acesso, o apelido pode ser criado a partir do seu primeiro nome no Google; você pode
          trocá-lo no perfil. Evite usar nome completo ou outros dados pessoais.
        </li>
        <li>
          <b>Testadores:</b> se você se inscrever, guardamos e-mail, apelido, suas respostas, pedidos e avaliações, além do tipo de aparelho, sistema, navegador e tamanho da tela. Só a equipe
          tem acesso, para escolher testadores e melhorar os jogos.
        </li>
        <li>
          <b>Miolim City (em testes, só para a equipe e testadores):</b> guardamos no progresso da conta seu avatar, seus miocoins (a moeda da cidade, que não vale dinheiro), inclusive os que estão no banco da cidade, as casas e os prédios que comprou com eles e o que guardou lá dentro, o item que você tem na mão, as raridades que comprou, as missões cumpridas no dia, a sequência de dias em que recebeu o bônus e o registro do pedágio do patinete pago no dia, e, enquanto você está na cidade, seu apelido e a sala em que está. O
          chat e a voz só funcionam com quem aceitou o contato, vão direto do seu aparelho para o de quem está perto, e o Miolim não os grava. O microfone só liga quando você toca no botão. Para essa conexão direta, os
          aparelhos dos outros participantes recebem seu endereço IP. Se alguém for retirado ou silenciado pela equipe, guardamos o apelido e o prazo até ele acabar.
          Se você jogar em um evento, guardamos seu apelido, sua entrada na sala de espera, suas partidas (adversário, lances ou pontos e resultado) e suas vitórias, que os outros
          participantes da cidade podem ver, até a equipe apagar o evento ou você excluir a conta. As pessoas que você bloquear ficam salvas no progresso da sua conta.
        </li>
        <li>
          <b>Passaporte:</b> cada conta recebe um número de 8 algarismos, gerado no login. Na Miolim City, quem tem o seu número vê seu apelido e pode mandar mensagem e ligar para
          você. Você pode trocar o número no perfil; o antigo deixa de funcionar.
        </li>
        <li>
          <b>Celular da Miolim City:</b> diferente do chat por perto, as mensagens do celular <b>ficam guardadas</b> nos nossos bancos, com apelido, número, data e texto, para chegar a
          quem está fora. Guardamos também o registro das ligações não atendidas e, no progresso da conta, os contatos que você salva. Só os dois participantes veem as mensagens pelo site. A voz das
          ligações vai direto de um aparelho para o outro e não é gravada; nessa conexão, os dois aparelhos recebem o endereço IP um do outro. Apagar uma conversa apaga só a sua cópia.
        </li>
        <li>
          <b>Denúncias na Miolim City:</b> se você denunciar alguém, guardamos o apelido e o identificador dos dois, o motivo, o que você escrever e a data, para analisar o caso e
          proteger os participantes (legítimo interesse). Só a equipe vê; a pessoa denunciada não é avisada. As denúncias que você fez são apagadas com a sua conta; as que você
          recebeu podem ser mantidas para a segurança dos outros.
        </li>
        <li>
          <b>Estatísticas:</b> contamos visitas e quantas vezes cada jogo é aberto, em números totais, sem ligar à sua conta (legítimo interesse em melhorar o site).
        </li>
        <li>
          <b>Registros técnicos:</b> os serviços que mantêm o site no ar recebem dados como endereço IP e navegador, necessários para entregar as páginas e proteger o
          serviço.
        </li>
      </ul>

      <h2 id="cookies">3. Cookies e anúncios</h2>
      <p>
        O armazenamento do navegador que usamos para login, progresso, contagem de visitas e preferências faz parte do funcionamento do site.
      </p>
      <p>
        Os anúncios são do Google AdSense e só carregam no site <b>se você aceitar</b>. Pedimos sempre anúncios <b>não personalizados</b>: eles não usam seu histórico para
        escolher o que mostrar. Mesmo assim, o Google e seus parceiros podem usar cookies, IP e dados do navegador para limitar repetições, medir resultados e evitar fraudes.
        Veja{' '}
        <a href="https://policies.google.com/technologies/partner-sites?hl=pt-BR" target="_blank" rel="noopener noreferrer">
          como o Google usa esses dados
        </a>
        .
      </p>
      <p>
        O site verifica se há um bloqueador de anúncios ligado e, se houver, pede para pausá-lo antes de continuar. O teste roda no seu navegador e não guardamos o resultado
        nos nossos servidores. Se você aceitou os anúncios, ele também confere se o servidor de anúncios do Google responde, sem enviar cookies.
      </p>
      <p>Você pode mudar sua escolha aqui. Para apagar cookies já gravados, use as configurações do navegador.</p>
      <PreferenciaCookies />

      <h2>4. Com quem compartilhamos</h2>
      <ul>
        <li>
          <b>Google:</b> login e banco de dados (Firebase), fontes das páginas (Google Fonts), o servidor que ajuda a conectar os participantes da Miolim City (recebe o endereço IP) e, com seu aceite, anúncios (AdSense).
        </li>
        <li>
          <b>Vercel:</b> hospedagem do site.
        </li>
        <li>
          <b>MET Norway (instituto de meteorologia da Noruega):</b> a Miolim City busca lá a previsão do tempo do lugar que ela segue (São Paulo ou outro escolhido pela equipe). O serviço recebe o endereço IP e dados do navegador; a sua
          localização e a sua conta não são enviadas.
        </li>
        <li>
          <b>Outros participantes da Miolim City:</b> apelido, avatar, suas partidas e vitórias nos eventos, o que você disser a quem aceitou o contato, as mensagens e ligações do celular e o endereço IP da conexão.
        </li>
        <li>
          <b>Autoridades:</b> quando a lei exigir.
        </li>
      </ul>
      <p>Essas empresas podem guardar e tratar dados fora do Brasil, inclusive nos Estados Unidos e na Noruega.</p>

      <h2>5. Por quanto tempo guardamos</h2>
      <p>
        Os dados da conta ficam guardados enquanto ela existir. Ao excluí-la, eles são apagados dos nossos bancos; cópias técnicas dos provedores podem levar mais algum
        tempo para sair. Se a conta for excluída durante uma suspensão, o registro dela é mantido, sem e-mail nem apelido. Denúncias recebidas na Miolim City também podem ser mantidas. As mensagens do celular ficam até você apagá-las; uma que você já apagou do seu celular continua com quem a recebeu, mesmo depois de excluir a conta, até essa pessoa apagar. Podemos manter o que a lei obrigar. Dados salvos só no aparelho ficam nele até você limpá-los.
      </p>

      <h2 id="excluir">6. Como excluir sua conta</h2>
      <p>
        Entre na sua conta, abra o <a href="perfil">perfil</a> e, no card “Conta”, escolha <b>Excluir minha conta</b>. Isso apaga o login, o cadastro, o apelido, o progresso na nuvem,
        os placares, o número do passaporte, as mensagens que ainda estão no seu celular da Miolim City (inclusive a cópia entregue das que você enviou) e os dados de testador. Se não conseguir entrar ou se a conta estiver suspensa, peça a exclusão pelo e-mail <Contato />, usando o endereço da conta.
      </p>

      <h2>7. Seus direitos</h2>
      <p>
        Pela LGPD, você pode confirmar se usamos seus dados, acessá-los, corrigi-los, pedir uma cópia, a exclusão ou informações sobre o compartilhamento, retirar um
        consentimento e se opor a um uso. Escreva para <Contato />. Podemos pedir uma confirmação de que a conta é sua. Você também pode reclamar à{' '}
        <a href="https://www.gov.br/anpd/pt-br" target="_blank" rel="noopener noreferrer">
          ANPD
        </a>
        .
      </p>

      <h2>8. Crianças e adolescentes</h2>
      <p>
        Dá para jogar sem informar dados pessoais. Menores de 18 anos só devem criar conta com a autorização de um responsável, e crianças de até 12 anos incompletos, com o
        responsável fazendo o cadastro. Não direcionamos anúncios pelo perfil de ninguém. Se você é responsável e quer ver ou apagar dados de um menor, escreva para{' '}
        <Contato />.
      </p>

      <h2>9. Segurança e mudanças</h2>
      <p>
        O acesso aos dados é protegido por conexão criptografada e por regras: cada jogador só altera o que é dele, e só a equipe vê os dados descritos acima, além do ranking, que é público. Nenhum sistema é totalmente imune a falhas; se
        houver um incidente com risco relevante, avisaremos você e a ANPD. Se esta política mudar, a nova versão e a data aparecem nesta página.
      </p>
    </PaginaLegal>
  );
}
