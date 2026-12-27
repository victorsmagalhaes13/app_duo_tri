import type { Metadata } from 'next';
import { Contato, PaginaLegal, Responsavel } from '@/components/Legal';

export const metadata: Metadata = {
  title: 'Termos de Uso — Miolim',
  description: 'As regras para usar o Miolim: conta, apelido, ranking, testadores e conteúdo.',
};

export default function Page() {
  return (
    <PaginaLegal titulo="Termos de Uso">
      <p>
        Estes termos valem para o uso do Miolim, mantido por <Responsavel />. Ao usar o site ou o aplicativo, você concorda com eles.
      </p>

      <h2>1. O serviço</h2>
      <p>Os jogos são gratuitos e podem ter anúncios. Para usar o site, é preciso pausar ou desativar o bloqueador de anúncios. Dá para jogar sem conta; com conta, seu progresso vai para a nuvem e você participa do ranking.</p>

      <h2>2. Idade</h2>
      <p>
        Menores de 18 anos devem usar o Miolim com o conhecimento de um responsável e só criar conta com a autorização dele. Jogos marcados como 18+ são proibidos para menores.
      </p>

      <h2>3. Sua conta</h2>
      <p>
        Cuide do acesso ao e-mail ou à conta Google que você usa para entrar. Você pode excluir sua conta quando quiser, pelo <a href="perfil">perfil</a> ou, se ela estiver suspensa, pelo e-mail <Contato />.
      </p>

      <h2>4. Apelido e ranking</h2>
      <p>O apelido aparece para todo mundo. Não use:</p>
      <ul>
        <li>ofensas, discriminação, ameaças ou conteúdo sexual;</li>
        <li>o nome de outra pessoa para se passar por ela;</li>
        <li>telefone, endereço ou outros dados pessoais.</li>
      </ul>
      <p>Também não vale usar robôs, alterar o jogo ou explorar falhas para pontuar. Podemos remover apelidos e placares que quebrem estas regras.</p>

      <h2>5. Testadores</h2>
      <p>
        A participação é voluntária, não é paga e depende de aprovação. Jogos em teste podem ter erros e mudar ou nunca ser lançados. Podemos usar suas avaliações para melhorar
        os jogos e encerrar o acesso de testador.
      </p>

      <h2>6. Conteúdo do Miolim</h2>
      <p>Os jogos, as artes, os textos e a marca são do Miolim ou de quem os licenciou. Você pode jogar à vontade, mas não copiar, revender ou republicar sem autorização.</p>

      <h2>7. Suspensão</h2>
      <p>
        Podemos suspender, por um prazo ou de forma permanente, ou encerrar contas que quebrem estes termos ou a lei. Com a conta suspensa, o site mostra só uma tela com o motivo e o prazo, e a única opção é sair da conta; ela também não salva progresso na nuvem nem pontua no ranking. Se isso acontecer com a sua e você discordar, escreva para <Contato /> para pedir uma revisão.
      </p>

      <h2>8. Disponibilidade</h2>
      <p>
        Trabalhamos para manter tudo funcionando, mas jogos podem mudar, sair do ar ou ter falhas, inclusive com perda de progresso. Nada aqui reduz os direitos que a lei
        garante a você como consumidor.
      </p>

      <h2>9. Privacidade, mudanças e lei</h2>
      <p>
        O uso dos seus dados está na <a href="privacidade">Política de Privacidade</a>. Se estes termos mudarem, a nova versão e a data aparecem nesta página. Vale a lei
        brasileira. Dúvidas: <Contato />.
      </p>
    </PaginaLegal>
  );
}
