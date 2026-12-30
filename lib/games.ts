import { storeGet } from './store';

export type CategoryId =
  | 'tabuleiro' | 'cartas' | 'palavras' | 'quebra-cabeca' | 'arcade' | 'corrida'
  | 'luta' | 'tiro' | 'esporte' | 'simulacao' | 'mundo-aberto' | 'sobrevivencia' | 'moda';

export type Category = {
  id: CategoryId;
  name: string;
  blurb: string;
  color: string;
};

export const CATEGORIES: Category[] = [
  { id: 'tabuleiro', name: 'Tabuleiro', blurb: 'Estratégia, peças e dedução para pensar antes de mexer.', color: '#e9b75f' },
  { id: 'cartas', name: 'Cartas', blurb: 'Baralho na mão: do Truco na mesa à Paciência sem pressa.', color: '#ff7f8e' },
  { id: 'palavras', name: 'Palavras e quiz', blurb: 'Letras, dicas e perguntas para testar o que você sabe.', color: '#8fb8ff' },
  { id: 'quebra-cabeca', name: 'Quebra-cabeça', blurb: 'Pares, combinações e fases para resolver com calma.', color: '#7ee0c3' },
  { id: 'arcade', name: 'Arcade', blurb: 'Partidas rápidas de reflexo, pontaria e plataforma para bater recorde.', color: '#ff5fd2' },
  { id: 'corrida', name: 'Corrida', blurb: 'Pé no acelerador: kart, racha de rua, loopings e telhados.', color: '#ffe066' },
  { id: 'luta', name: 'Luta', blurb: 'Duelos um contra um, contra a CPU ou um amigo.', color: '#ff6b4a' },
  { id: 'tiro', name: 'Tiro', blurb: 'Mira firme: tiro tático, atirador de elite e combate espacial.', color: '#5ad2e6' },
  { id: 'esporte', name: 'Esporte', blurb: 'Futebol, sinuca e esportes de inverno com física de verdade.', color: '#6fdc8c' },
  { id: 'simulacao', name: 'Simulação', blurb: 'Cuide, produza e administre: bichinho, lanchonete e fazenda.', color: '#ffb347' },
  { id: 'mundo-aberto', name: 'Mundo aberto', blurb: 'Mapas 3D para explorar no seu ritmo: cidades, reinos, mares e o espaço.', color: '#b99cff' },
  { id: 'sobrevivencia', name: 'Sobrevivência', blurb: 'Mundos 3D onde é preciso coletar, construir e aguentar até o fim.', color: '#d9926a' },
  { id: 'moda', name: 'Moda e beleza', blurb: 'Cabelo, maquiagem e roupas: monte o visual e personalize a sua personagem.', color: '#ff8fc8' },
];

export type GameRecord = [label: string, value: string | number] | null;

export type Game = {
  id: string;
  name: string;
  cat: CategoryId;
  tag: string;
  href: string;
  accent: string;
  bg: string;
  desc: string;
  players: string;
  /** chave em ART quando o id tem hífen */
  art?: string;
  /** recorde salvo neste dispositivo (só chamar no cliente) */
  rec?: () => GameRecord;
  /** Data de criação/lançamento na plataforma: `AAAA-MM-DD` ou `AAAA-MM-DDTHH:mm` (hora de Brasília/local).
   *  Por NOVIDADE_DIAS dias o jogo é "Novidade": selo no card e lugar no começo de "Em destaque" (o mais novo primeiro). */
  added: string;
  /** Para maiores de 18 anos por padrão (até o painel admin salvar a lista `adultos` de plataforma/config, que passa a valer). */
  adulto?: boolean;
  /** A página aceita `?demo=1` (Salao.demo): começa sozinha com a IA jogando. Nas 24h depois do lançamento, a faixa
   *  "Mistério revelado" do dashboard mostra essa demonstração no lugar da arte (components/DemoJogo.tsx). */
  demo?: boolean;
};

function recWins(id: string): GameRecord {
  const w = storeGet<number>(id + ':vitorias', 0);
  return w ? ['Vitórias', w] : null;
}
function recScore(id: string, label = 'Recorde'): GameRecord {
  const h = storeGet<number>(id + ':recorde', 0);
  return h ? [label, h.toLocaleString('pt-BR')] : null;
}
export function fmtTime(s: number) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

export const GAMES: Game[] = [
  { id: 'dama', name: 'Dama', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'dama/dama.html', accent: '#d6ab52', bg: '#3b2315', added: '2026-12-01',
    desc: 'Dama brasileira com dama voadora, lei da maioria e IA em três níveis.', players: '1–2 jogadores' },
  { id: 'xadrez', name: 'Xadrez', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'xadrez/xadrez.html', accent: '#a9cf8a', bg: '#2c3a24', added: '2026-12-01',
    desc: 'Regras completas: roque, en passant, promoção e xeque-mate. IA ajustável.', players: '1–2 jogadores', rec: () => recWins('xadrez') },
  { id: 'domino', name: 'Dominó', cat: 'tabuleiro', tag: 'Peças', href: 'domino/domino.html', accent: '#9fd8c0', bg: '#1d4d3b', added: '2026-12-02',
    desc: 'Encaixe as pontas e bata primeiro, com carroça, lá-e-lô e cruzada. Duelo com monte, quatro jogadores ou duplas, com CPU em três níveis.', players: 'Solo vs. 1 ou 3 CPU', rec: () => recWins('domino') },
  { id: 'ludo', name: 'Ludo', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'ludo/ludo.html', accent: '#ff8a7a', bg: '#f5efe1', added: '2026-12-01',
    desc: 'Corra com seus quatro peões até o centro. Tire 6 para sair e capture rivais.', players: '2–4 jogadores', rec: () => recWins('ludo') },
  { id: 'magnata', name: 'Magnata', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'magnata/magnata.html', accent: '#7fd1e6', bg: '#1d3a4a', added: '2026-12-01',
    desc: 'Compre ruas da Vila Aurora, construa casas e hotéis, negocie e cobre aluguel até levar os rivais à falência.', players: '2–4 jogadores', rec: () => recWins('magnata') },
  { id: 'conquista', name: 'Conquista das Eras', cat: 'tabuleiro', tag: 'Estratégia', href: 'conquista/conquista.html', accent: '#f4c542', bg: '#0a2a4a', added: '2026-12-17T12:00',
    desc: 'Guerra de territórios com missão secreta, dados e cartas. Campanha em 6 eras (romanos, vikings, reinos medievais, Napoleão, 1ª e 2ª Guerra), cada uma com regra própria e rivais mais fortes.', players: 'Solo vs. 2–5 CPU',
    rec: () => { const n = storeGet<number>('conquista:recorde', 0); return n ? ['Eras vencidas', n + '/6'] : null; } },
  { id: 'detetive', name: 'Detetive', cat: 'tabuleiro', tag: 'Dedução', href: 'detetive/detetive.html', accent: '#f0c674', bg: '#1f1b2e', added: '2026-12-01',
    desc: 'Uma relíquia sumiu na Vila Aurora. Ande pela cidade, interrogue e descubra quem levou, o quê e onde antes dos rivais.', players: 'Solo vs. 2–5 CPU', rec: () => recWins('detetive') },
  { id: 'roda-do-saber', name: 'Roda do Saber', cat: 'palavras', tag: 'Quiz', href: 'roda-do-saber/roda-do-saber.html', accent: '#8fb8ff', bg: '#1c1a3a', art: 'rodadosaber', added: '2026-12-01',
    desc: 'Gire a roda e responda perguntas de conhecimentos gerais em 6 categorias, em português, inglês ou espanhol. Suba de nível para perguntas mais difíceis, conquiste os 6 selos, duele com um amigo ou encare o Relâmpago.', players: '1–2 jogadores',
    rec: () => recWins('roda-do-saber') || recScore('roda-do-saber', 'Relâmpago') },
  { id: 'forca', name: 'Forca', cat: 'palavras', tag: 'Palavras', href: 'forca/forca.html', accent: '#f6e7b0', bg: '#22303a', added: '2026-12-01',
    desc: 'Adivinhe a palavra letra por letra antes que o boneco seja enforcado. Mais de 1.200 palavras em português, inglês ou espanhol, que ficam mais difíceis a cada nível, ou duelo de palavras secretas com um amigo.', players: '1–2 jogadores', rec: () => recWins('forca') },
  { id: 'palavra-cruzada', name: 'Palavra Cruzada', cat: 'palavras', tag: 'Palavras', href: 'palavra-cruzada/palavra-cruzada.html', accent: '#7ee0c3', bg: '#173238', art: 'palavracruzada', added: '2026-12-01',
    desc: 'Leia as dicas e preencha a grade. Cada cruzada é montada na hora, em português, inglês ou espanhol, com palavras mais difíceis a cada nível.', players: 'Solo', rec: () => recWins('palavra-cruzada') },
  { id: 'quem-sou-eu', name: 'Quem Sou Eu?', cat: 'palavras', tag: 'Adivinhação', href: 'quem-sou-eu/quem-sou-eu.html', accent: '#ffd166', bg: '#3a1f33', art: 'quemsoueu', added: '2026-12-01',
    desc: 'Descubra o bicho, o lugar ou o personagem do folclore com o mínimo de pistas, em português, inglês ou espanhol, ou ponha o celular na testa e jogue com a turma contra o relógio.', players: 'Solo ou em grupo', rec: () => recScore('quem-sou-eu') },
  { id: 'cuca-maluca', name: 'Cuca Maluca', cat: 'palavras', tag: 'Quiz criativo', href: 'cuca-maluca/cuca-maluca.html', accent: '#ff6bcb', bg: '#2a1648', art: 'cucamaluca', added: '2026-12-17T18:00',
    desc: 'Adivinhe filmes, músicas e ditados pelos emojis, rime contra o relógio e desembaralhe ditados. A cada 5 acertos a fase sobe e fica mais difícil. Em português, inglês ou espanhol.', players: '1 jogador', rec: () => recScore('cuca-maluca') },
  { id: 'memoria', name: 'Jogo da Memória', cat: 'quebra-cabeca', tag: 'Memória', href: 'memoria/memoria.html', accent: '#b99cff', bg: '#241a3f', added: '2026-12-02',
    desc: 'Vire as cartas e encontre os pares em quatro tamanhos e quatro temas. Bata seu recorde de tempo, desafie a CPU que nunca esquece ou jogue com um amigo.', players: '1–2 jogadores', rec: () => recWins('memoria') },
  { id: 'docinhos', name: 'Docinhos', cat: 'quebra-cabeca', tag: 'Combinar 3', href: 'docinhos/docinhos.html', accent: '#ff9fb0', bg: '#3a1530', added: '2026-12-02',
    desc: 'Troque doces vizinhos e alinhe três ou mais. Crie listrados, bombons e confetes, cumpra os objetivos de 60 fases ou corra contra o relógio.', players: 'Solo',
    rec: () => { const f = storeGet<number>('docinhos:torre', 1); return f > 1 ? ['Fases', f - 1] : recScore('docinhos'); } },
  { id: 'peca-por-peca', name: 'Peça por Peça', cat: 'quebra-cabeca', tag: 'Quebra-cabeça', href: 'peca-por-peca/peca-por-peca.html', accent: '#ff8fd8', bg: '#241446', art: 'pecaporpeca', added: '2026-12-17T15:00',
    desc: 'Encaixe as peças e revele imagens coloridas: pôr do sol, fundo do mar, balões, espaço e mais. São 36 fases, de 6 a 117 peças, com peças que chegam viradas e quadro sem imagem de fundo nas rodadas finais.', players: 'Solo',
    rec: () => { const f = storeGet<number>('peca-por-peca:recorde', 0); return f ? ['Fases', f] : null; } },
  { id: 'batalha-naval', name: 'Batalha Naval', cat: 'tabuleiro', tag: 'Estratégia naval', href: 'batalha-naval/batalha-naval.html', accent: '#3ee6c1', bg: '#16206b', art: 'batalhanaval', added: '2026-12-18',
    desc: 'Esconda sua frota e cace a do inimigo casa por casa. Campanha de 20 fases em mares diferentes (baía tropical, fiorde gelado, vulcão, abismo, era dos piratas com galeões e caravelas, a Grande Rota dos reis dos mares e um mundo alienígena com naves do futuro) com ilhas, vento, minas, sonar e salvas de artilharia, além do modo livre contra a IA ou com um amigo.', players: '1–2 jogadores',
    rec: () => recWins('batalha-naval') },
  { id: 'sudoku', name: 'Sudoku', cat: 'quebra-cabeca', tag: 'Lógica', href: 'sudoku/sudoku.html', accent: '#ffd23f', bg: '#1c1838', added: '2026-12-17T21:00',
    desc: 'Preencha a grade colorida com 1 a 9 sem repetir na linha, na coluna ou no quadrado. Quatro dificuldades com solução única, anotações, dicas, visual de números, bolinhas ou frutas e um Desafio do dia igual para todo mundo.', players: 'Solo',
    rec: () => recWins('sudoku') },
  { id: 'paciencia', name: 'Paciência', cat: 'cartas', tag: 'Cartas', href: 'paciencia/paciencia.html', accent: '#7fd1a0', bg: '#1f5d45', added: '2026-12-01',
    desc: 'Klondike clássico com arrastar e soltar, compra de 1 ou 3 e desfazer ilimitado.', players: 'Solo',
    rec: () => { const t = storeGet<number | null>('paciencia:melhor', null); return t ? ['Melhor tempo', fmtTime(t)] : null; } },
  { id: 'vinte-e-um', name: '21', cat: 'cartas', tag: 'Cartas', href: 'vinte-e-um/vinte-e-um.html', accent: '#f2d28b', bg: '#145c3c', art: 'vinteeum', added: '2026-12-01',
    desc: 'Blackjack contra a banca: aposte fichas, peça carta, pare ou dobre.', players: 'Solo', rec: () => ['Fichas', storeGet<number>('21:saldo', 1000)] },
  { id: 'mexe-mexe', name: 'Mexe-Mexe', cat: 'cartas', tag: 'Cartas', href: 'mexe-mexe/mexe-mexe.html', accent: '#c9a7ff', bg: '#3b2a52', art: 'mexemexe', added: '2026-12-01',
    desc: 'Baixe trincas e sequências e mexa nos jogos da mesa para se livrar das cartas.', players: '2–4 jogadores', rec: () => recWins('mexe-mexe') },
  { id: 'buraco', name: 'Buraco', cat: 'cartas', tag: 'Cartas', href: 'buraco/buraco.html', accent: '#8fe0a8', bg: '#4a1d2c', added: '2026-12-01',
    desc: 'Baixe sequências com o 2 de curinga, pegue o morto e feche canastras limpas para bater. Lixo aberto ou fechado, no mano a mano ou em duplas.', players: '1 contra 1 ou 2 contra 2', rec: () => recWins('buraco') },
  { id: 'ultima-carta', name: 'Última Carta', cat: 'cartas', tag: 'Cartas', href: 'ultima-carta/ultima-carta.html', accent: '#ff8a5c', bg: '#173f3a', art: 'ultimacarta', added: '2026-12-01',
    desc: 'Combine cor ou número, solte +2, +4 e curingas, acumule castigos e grite "Última!" antes de bater.', players: '2–4 jogadores', rec: () => recWins('ultima-carta') },
  { id: 'truco', name: 'Truco', cat: 'cartas', tag: 'Cartas', href: 'truco/truco.html', accent: '#7cc4ff', bg: '#173a5c', added: '2026-12-01',
    desc: 'Truco paulista com vira e manilhas: peça truco, seis, nove ou doze e blefe contra a CPU, no mano a mano ou em dupla.', players: '1 contra 1 ou 2 contra 2', rec: () => recWins('truco') },
  { id: 'poker', name: 'Poker', cat: 'cartas', tag: "Texas Hold'em", href: 'poker/poker.html', accent: '#ffcf5c', bg: '#1b2440', added: '2026-12-01',
    desc: "Torneio de Texas Hold'em contra a CPU: blinds que sobem, all-in, potes paralelos e rivais que blefam. Fique com todas as fichas da mesa.", players: 'Solo vs. 1, 3 ou 5 CPU', rec: () => recWins('poker') },
  { id: 'super-trunfo', name: 'Super Trunfo', cat: 'cartas', tag: 'Cartas', href: 'super-trunfo/super-trunfo.html', accent: '#f2c14e', bg: '#241a3a', art: 'supertrunfo', added: '2026-12-02',
    desc: 'Homens, anões, elfos e orcs em 32 cartas: escolha o melhor atributo, tome as cartas dos rivais e use o Super Trunfo na hora certa.', players: 'Solo vs. 1–3 CPU', rec: () => recWins('super-trunfo') },
  { id: 'duelo-arcano', name: 'Duelo Arcano', cat: 'cartas', tag: 'Duelo de monstros', href: 'duelo-arcano/duelo-arcano.html', accent: '#b08cff', bg: '#1a1030', art: 'dueloarcano', added: '2026-12-11T20:19',
    desc: 'Duelo de cartas de monstros: invoque feras com ATK e DEF, sacrifique para trazer dragões, ative feitiços, arme ciladas e zere os 8000 PV do rival. Três baralhos: Vulcânico, Marés e Eclipse.', players: 'Solo vs. CPU', rec: () => recWins('duelo-arcano') },
  { id: 'sinuca', name: 'Sinuca', cat: 'esporte', tag: 'Mesa', href: 'sinuca/sinuca.html', accent: '#5fd3a6', bg: '#127a55', added: '2026-12-01',
    desc: 'Bola 8 com física realista. Mire, puxe o taco e encaçape seu grupo.', players: '1–2 jogadores', rec: () => recWins('sinuca') },
  { id: 'pinball', name: 'Pinball', cat: 'arcade', tag: 'Arcade', href: 'pinball/pinball.html', accent: '#ff5fd2', bg: '#120a24', added: '2026-12-01',
    desc: 'Mesa neon com bumpers, rampas de estilingue e multiplicador. Três bolas.', players: 'Solo', rec: () => recScore('pinball') },
  { id: 'serpentes', name: 'Serpentes', cat: 'arcade', tag: 'Arcade', href: 'serpentes/serpentes.html', accent: '#9be15d', bg: '#0e1d17', added: '2026-12-01',
    desc: 'Arena com rivais: coma luzes para crescer, use o turbo e faça os outros baterem no seu corpo.', players: 'Solo', rec: () => recScore('serpentes') },
  { id: 'fatia-tropical', name: 'Fatia Tropical', cat: 'arcade', tag: 'Arcade', href: 'fatia-tropical/fatia-tropical.html', accent: '#ff6b4a', bg: '#0f2f2a', art: 'fatiatropical', added: '2026-12-01',
    desc: 'Deslize para fatiar melancia, manga, abacaxi e maracujá no ar. Faça combos, pegue a carambola dourada e fuja dos ninhos de marimbondo.', players: 'Solo', rec: () => recScore('fatia-tropical') },
  { id: 'bolinha-de-papel', name: 'Bolinha de Papel', cat: 'arcade', tag: 'Pontaria', href: 'bolinha-de-papel/bolinha-de-papel.html', accent: '#8fc7e8', bg: '#2b4257', art: 'bolinhadepapel', added: '2026-12-02',
    desc: 'Arremesse a bolinha na lixeira do escritório, da sala de aula, do depósito, da biblioteca e do terraço. Desconte o vento, desvie dos obstáculos e vença 25 fases.', players: 'Solo',
    rec: () => { const f = storeGet<number>('bolinha-de-papel:torre', 1); return f > 1 ? ['Fases', f - 1] : recScore('bolinha-de-papel'); } },
  { id: 'meu-bichinho', name: 'Meu Bichinho', cat: 'simulacao', tag: 'Bichinho virtual', href: 'meu-bichinho/meu-bichinho.html', accent: '#ffb347', bg: '#25304a', art: 'meubichinho', added: '2026-12-01',
    desc: 'Choque um ovo e cuide do bichinho em tempo real: comida, banho, remédio, soneca e minijogos. Ele cresce e evolui conforme o seu cuidado.', players: 'Solo',
    rec: () => { const a = storeGet<number>('meu-bichinho:recorde', 0); return a ? ['Maior idade', a + (a === 1 ? ' ano' : ' anos')] : null; } },
  { id: 'chapa-quente', name: 'Chapa Quente', cat: 'simulacao', tag: 'Lanchonete', href: 'chapa-quente/chapa-quente.html', accent: '#ffb347', bg: '#3a1f14', art: 'chapaquente', added: '2026-12-02',
    desc: 'Asse a carne no ponto, monte o hambúrguer do jeito que o cliente pediu, sirva com fritas e refri e bata a meta de lucro do dia. Invista nas melhorias e cresça a lanchonete.', players: 'Solo',
    rec: () => { const v = storeGet<number>('chapa-quente:recorde', 0); return v ? ['Maior lucro', 'R$ ' + v.toLocaleString('pt-BR')] : null; } },
  { id: 'fazenda-aurora', name: 'Fazenda Aurora', cat: 'simulacao', tag: 'Fazenda', href: 'fazenda-aurora/fazenda-aurora.html', accent: '#a8d86a', bg: '#2f5a2a', art: 'fazendaaurora', added: '2026-12-02',
    desc: 'Plante, regue e colha, cuide de galinhas, vacas, ovelhas e porcos, fabrique queijo e bolo, compre recursos e venda a produção no mercado.', players: 'Solo',
    rec: () => { const v = storeGet<number>('fazenda-aurora:recorde', 0); return v ? ['Vendas', 'R$ ' + v.toLocaleString('pt-BR')] : null; } },
  { id: 'oficina-turbo', name: 'Oficina Turbo', cat: 'simulacao', tag: 'Oficina mecânica', href: 'oficina-turbo/oficina-turbo.html', accent: '#ffb020', bg: '#2a1b66', art: 'oficinaturbo', added: '2026-12-17T19:01',
    desc: 'Conserte carros, motos e caminhões: troque pneu furado, desamasse, tire a ferrugem, arrume o motor e troque farol e vidro. Restaure clássicos com pintura nova e faça o tuning dos esportivos com rodas, neon, aerofólio e adesivos. Monte o seu veículo na garagem.', players: 'Solo',
    rec: () => { const v = storeGet<number>('oficina-turbo:recorde', 0); return v ? ['Melhor dia', 'R$ ' + v.toLocaleString('pt-BR')] : null; } },
  { id: 'parkour', name: 'Parkour', cat: 'corrida', tag: 'Corrida', href: 'parkour/parkour.html', accent: '#f2a15e', bg: '#2a1830', added: '2026-12-01',
    desc: 'Corra pelos telhados ao entardecer: pule caixotes e vãos, deslize sob canos e escale muros.', players: 'Solo', rec: () => recScore('parkour') },
  { id: 'pulo-do-gato', name: 'Pulo do Gato', cat: 'arcade', tag: 'Plataforma', href: 'pulo-do-gato/pulo-do-gato.html', accent: '#ffb347', bg: '#5db8ec', art: 'pulodogato', added: '2026-12-01',
    desc: 'Plataforma 2D em 4 fases: pise nos bichos, abra caixotes-estrela, cresça com o peixe dourado, cuspa fogo com a pimenta e derrote o Rato Rei.', players: 'Solo', rec: () => recScore('pulo-do-gato') },
  { id: 'kart-maluco', name: 'Kart Maluco', cat: 'corrida', tag: 'Corrida', href: 'kart-maluco/kart-maluco.html', accent: '#ff9f2e', bg: '#4a8534', art: 'kartmaluco', added: '2026-12-01',
    desc: 'Kart com galinha, batata, capivara zen e outros pilotos sem noção: casca de banana, torta na cara e chinelo teleguiado.', players: 'Solo vs. CPU', rec: () => recWins('kart-maluco') },
  { id: 'racha-noturno', name: 'Racha Noturno', cat: 'corrida', tag: 'Corrida de rua', href: 'racha-noturno/racha-noturno.html', accent: '#ff3d7f', bg: '#140c2a', art: 'rachanoturno', added: '2026-12-02',
    desc: 'Racha de rua à noite contra três rivais: costure o trânsito, pegue o vácuo, ganhe nitro nos raspões e cruze a linha em primeiro no Centro, no Porto ou na Serra.', players: 'Solo vs. 3 CPU', rec: () => recWins('racha-noturno') },
  { id: 'loop-turbo', name: 'Loop Turbo', cat: 'corrida', tag: 'Corrida de carrinhos', href: 'loop-turbo/loop-turbo.html', accent: '#ff8a1f', bg: '#1d1450', art: 'loopturbo', added: '2026-12-17',
    desc: 'Carrinhos a mil em pistas de plástico com loopings, saltos e boosters. Faça mortais no ar, ganhe moedas e turbine seu carro na garagem: pintura, modelos, melhorias e habilidades.', players: 'Solo vs. 3 CPU', rec: () => recScore('loop-turbo') },
  { id: 'cidade-sem-lei', name: 'Cidade Sem Lei', cat: 'mundo-aberto', tag: 'Mundo aberto', href: 'cidade-sem-lei/cidade-sem-lei.html', accent: '#ff8fb0', bg: '#2a1840', art: 'cidadesemlei', added: '2026-12-02',
    desc: 'Explore duas cidades 3D a pé, de carro, moto, bicicleta ou helicóptero: 20 missões com recompensa, gangues, casas para comprar, prédios para escalar, táxi, lojas, tiroteio, rádio, dia e noite e polícia com cinco estrelas na sua cola.', players: 'Solo',
    rec: () => { const v = storeGet<number>('cidade-sem-lei:recorde', 0); return v ? ['Total ganho', '$ ' + v.toLocaleString('pt-BR')] : null; } },
  { id: 'terras-do-anel', name: 'Terras do Anel', cat: 'mundo-aberto', tag: 'Mundo aberto', href: 'terras-do-anel/terras-do-anel.html', accent: '#ffd23f', bg: '#2a1a22', art: 'terrasdoanel', added: '2026-12-02',
    desc: 'Fantasia em mundo aberto 3D: 12 missões do Vale Verde à Montanha de Fogo, com espada, arco, cavalo, elfos, anões, orcs, chefes e um Anel que deixa você invisível, mas cobra caro.', players: 'Solo', rec: () => recScore('terras-do-anel', 'Glória') },
  { id: 'sangue-de-dragao', name: 'Sangue de Dragão', cat: 'mundo-aberto', tag: 'Mundo aberto', href: 'sangue-de-dragao/sangue-de-dragao.html', accent: '#ff9a3a', bg: '#2a1014', art: 'sanguededragao', added: '2026-12-02',
    desc: 'Mundo aberto 3D: monte seu dragão, escolha entre os Negros e os Verdes, queime frotas, conquiste castelos, dome feras selvagens e decida a guerra pelo trono em 12 missões.', players: 'Solo', rec: () => recScore('sangue-de-dragao', 'Glória') },
  { id: 'mare-pirata', name: 'Maré Pirata', cat: 'mundo-aberto', tag: 'Mundo aberto', href: 'mare-pirata/mare-pirata.html', accent: '#ffd23f', bg: '#0f3a52', art: 'marepirata', added: '2026-12-05',
    desc: 'Mundo aberto 3D no mar: comece num bote, construa chalupa, brigue e galeão, contrate a tripulação na taverna, saqueie e aborde navios, personalize bandeira e navio, descubra 40 ilhas, relíquias e naufrágios e desenterre tesouros até a Coroa Afogada.', players: 'Solo',
    rec: () => { const v = storeGet<number>('mare-pirata:recorde', 0); return v ? ['Fortuna', v.toLocaleString('pt-BR') + ' de ouro'] : null; } },
  { id: 'ultimo-abrigo', name: 'Último Abrigo', cat: 'sobrevivencia', tag: 'Sobrevivência', href: 'ultimo-abrigo/ultimo-abrigo.html', accent: '#ff8a5a', bg: '#1a1418', art: 'ultimoabrigo', added: '2026-12-06',
    desc: 'Mundo aberto 3D no apocalipse zumbi: revire casas, hospital, delegacia e base militar atrás de comida, água, remédio e sucata, transforme o sítio num forte com muros e torretas, resgate sobreviventes e aguente a horda que chega toda noite.', players: 'Solo',
    rec: () => { const v = storeGet<number>('ultimo-abrigo:recorde', 0); return v ? ['Noites', v] : null; } },
  { id: 'ilha-do-naufrago', name: 'Ilha do Náufrago', cat: 'sobrevivencia', tag: 'Sobrevivência', href: 'ilha-do-naufrago/ilha-do-naufrago.html', accent: '#4ad0e0', bg: '#0e3040', art: 'ilhadonaufrago', added: '2026-12-06',
    desc: 'Mundo aberto 3D numa ilha enorme e deserta: o avião caiu no mar e você precisa coletar, fabricar ferramentas, construir abrigo e fogueira, caçar e pescar, enfrentar onças, cobras, tubarões e a tribo dos mascarados, e acender o sinal no topo do vulcão para ser resgatado.', players: 'Solo',
    rec: () => { const m = storeGet<number>('ilha-do-naufrago:melhor', 0); if (m) return ['Resgate no dia', m]; const v = storeGet<number>('ilha-do-naufrago:recorde', 0); return v > 1 ? ['Dias', v] : null; } },
  { id: 'era-jurassica', name: 'Era Jurássica', cat: 'sobrevivencia', tag: 'Sobrevivência', href: 'era-jurassica/era-jurassica.html', accent: '#ff7a3a', bg: '#2a1440', art: 'erajurassica', added: '2026-12-18T12:00',
    desc: 'Mundo aberto 3D num vale perdido no período jurássico: monte seu personagem, colete, fabrique e sobreviva à fome, à sede e aos predadores. Suba de nível para liberar porrete, boleadeira e zarabatana, dome sete espécies de dinossauros, monte neles e voe de Pteranodonte até o topo do vulcão.', players: 'Solo',
    rec: () => { const v = storeGet<number>('era-jurassica:recorde', 0); return v > 1 ? ['Nível', v] : null; } },
  { id: 'plantao-190', name: 'Plantão 190', cat: 'mundo-aberto', tag: 'Mundo aberto', href: 'plantao-190/plantao-190.html', accent: '#5ab4ff', bg: '#0e1a30', art: 'plantao190', added: '2026-12-11',
    desc: 'Mundo aberto 3D de polícia: atenda denúncias pelo rádio, flagre crimes nas ruas, persiga bandidos de viatura, moto ou a pé, dê voz de prisão, algeme e leve ao presídio. Administre a cadeia para evitar fugas e rebeliões, recapture foragidos e suba de Recruta a Coronel.', players: 'Solo',
    rec: () => { const v = storeGet<number>('plantao-190:recorde', 0); return v ? ['Carreira', v.toLocaleString('pt-BR') + ' pontos'] : null; } },
  { id: 'horizonte-estelar', name: 'Horizonte Estelar', cat: 'mundo-aberto', tag: 'Exploração espacial', href: 'horizonte-estelar/horizonte-estelar.html', accent: '#7affd8', bg: '#120e2a', art: 'horizonteestelar', added: '2026-12-11',
    desc: 'Mundo aberto 3D no espaço: pilote sua nave por 44 sistemas, escaneie e dê nome a mais de 150 planetas, pouse para explorar a pé, catalogue espécies, recupere tecnologias dos Antigos, personalize a nave e o seu traje e enfrente piratas, robôs guardiões e a Sentinela do Núcleo.', players: 'Solo',
    rec: () => { const v = storeGet<number>('horizonte-estelar:recorde', 0); return v ? ['Planetas', v] : null; } },
  { id: 'vale-dos-mimos', name: 'Vale dos Mimos', cat: 'mundo-aberto', tag: 'Captura e batalha', href: 'vale-dos-mimos/vale-dos-mimos.html', accent: '#ff8fd0', bg: '#3a2a6a', art: 'valedosmimos', added: '2026-12-18',
    desc: 'Mundo aberto 3D colorido: monte seu personagem e explore seis biomas atrás de 36 mimos fofinhos. Capture, alimente, dê carinho, evolua e batalhe por turnos. Suba de nível para melhorar suas cápsulas, vença os quatro guardiões e encontre o dragão do arco-íris.', players: 'Solo',
    rec: () => { const v = storeGet<number>('vale-dos-mimos:recorde', 0); return v ? ['Mimodex', v + (v === 1 ? ' espécie' : ' espécies')] : null; } },
  { id: 'linha-de-fogo', name: 'Linha de Fogo', cat: 'tiro', tag: 'Tiro tático', href: 'linha-de-fogo/linha-de-fogo.html', accent: '#ff6b5a', bg: '#14203a', art: 'linhadefogo', added: '2026-12-01',
    desc: 'FPS em rodadas: 6 agentes do folclore com habilidades, 9 mapas coloridos (porto, deserto, selva, neve, vulcão, estação espacial...), loja com 16 armas em 5 categorias e bots no 3 contra 3 ou 5 contra 5.', players: 'Solo vs. bots', rec: () => recWins('linha-de-fogo') },
  { id: 'furia-das-laminas', name: 'Fúria das Lâminas', cat: 'tiro', tag: '18+ · Armas brancas', href: 'furia-das-laminas/furia-das-laminas.html', accent: '#ff2bd6', bg: '#1d1040', art: 'furiadaslaminas', added: '2026-12-17T21:56', adulto: true, demo: true,
    desc: 'Ação 18+ vista de cima: comece com a navalha, junte grana cortando as gangues ao meio e compre facão, katana, adagas, lança, machado, foice, montante e nodachi conforme avança por 3 mapas neon até o chefe. Combos, esquiva, modo Fúria e horda sem fim.', players: 'Solo', rec: () => recScore('furia-das-laminas') },
  { id: 'olho-de-aguia', name: 'Olho de Águia', cat: 'tiro', tag: 'Atirador de elite', href: 'olho-de-aguia/olho-de-aguia.html', accent: '#e9b75f', bg: '#0d1626', art: 'olhodeaguia', added: '2026-12-01',
    desc: 'Sniper de elite em 3D: escolha as solicitações que chegam pelo rádio, encare 30 missões de resgate, busca, proteção, drones e fuga, e use o que ganhar para comprar e melhorar seu fuzil.', players: 'Solo', rec: () => recScore('olho-de-aguia') },
  { id: 'samurai-oni', name: 'Samurai x Oni', cat: 'luta', tag: 'Luta', href: 'samurai-oni/samurai-oni.html', accent: '#e8584a', bg: '#1a0e22', art: 'samuraioni', added: '2026-12-01',
    desc: 'Duelo X1 de espadas: apare golpes, quebre a guarda e suba a Torre dos Onis. Contra a CPU ou em 2 jogadores.', players: '1–2 jogadores', rec: () => recWins('samurai-oni') },
  { id: 'guerreiros-do-ki', name: 'Guerreiros do Ki', cat: 'luta', tag: 'Luta', href: 'guerreiros-do-ki/guerreiros-do-ki.html', accent: '#ffb52e', bg: '#2b1640', art: 'guerreiros', added: '2026-12-01',
    desc: 'Luta aérea com combos, rajadas de Ki, raios especiais, choque de raios e teleporte. Desperte o poder oculto e vença o torneio.', players: '1–2 jogadores', rec: () => recWins('guerreiros-do-ki') },
  { id: 'rei-da-jaula', name: 'Rei da Jaula', cat: 'luta', tag: 'MMA de carreira', href: 'rei-da-jaula/rei-da-jaula.html', accent: '#ff2e63', bg: '#1d0b45', art: 'reidajaula', added: '2026-12-18T19:45',
    desc: 'MMA 3D na jaula, com a torcida colada na grade: crie seu lutador, treine e suba o ranking até o cinturão. Agarre, arremesse na grade, reverta golpes e encha o embalo para soltar o especial do seu estilo.', players: 'Solo',
    rec: () => { const t = storeGet<number>('rei-da-jaula:titulos', 0); return t ? ['Cinturões', t] : recWins('rei-da-jaula'); } },
  { id: 'brasileirao', name: 'Brasileirão de Futebol', cat: 'esporte', tag: 'Futebol', href: 'brasileirao/brasileirao.html', accent: '#ffd23f', bg: '#1f6a34', added: '2026-12-01',
    desc: 'Futebol 3D 11 contra 11 com câmera de TV e os 20 clubes da Série A: faltas, pênaltis, dribles e chutes com efeito. Dispute a temporada ou marque um amistoso.', players: 'Solo',
    rec: () => { const t = storeGet<number>('brasileirao:titulos', 0); return t ? ['Títulos', t] : recWins('brasileirao'); } },
  { id: 'futebol-americano', name: 'Futebol Americano', cat: 'esporte', tag: 'Futebol americano', href: 'futebol-americano/futebol-americano.html', accent: '#f2c200', bg: '#1d4f2c', art: 'futebolamericano', added: '2026-12-11T22:00',
    desc: 'Futebol americano 3D 11 contra 11 com câmera de TV: escolha a jogada a cada descida, lance passes, rompa a linha na corrida e acerte o field goal contra o vento. Temporada com 16 franquias, playoffs e Grande Final, ou amistoso.', players: 'Solo',
    rec: () => { const t = storeGet<number>('futebol-americano:titulos', 0); return t ? ['Títulos', t] : recWins('futebol-americano'); } },
  { id: 'bobsled', name: 'Bobsled', cat: 'esporte', tag: 'Inverno', href: 'bobsled/bobsled.html', accent: '#7cd4ff', bg: '#16304f', added: '2026-12-11T21:01',
    desc: 'Bobsled 3D na Copa do Mundo: escolha entre 16 países, empurre o trenó na largada, pule para dentro e segure a força G nas curvas de três pistas, de dia ou à noite. Bob a 2 ou a 4, em 4 descidas contra a CPU ou no treino.', players: 'Solo vs. CPU',
    rec: () => { const o = storeGet<number>('bobsled:vitorias', 0); return o ? ['Ouros', o] : null; } },
  { id: 'atletismo', name: 'Atletismo', cat: 'esporte', tag: 'Atletismo', href: 'atletismo/atletismo.html', accent: '#ff7a4d', bg: '#7a2e22', added: '2026-12-12T12:46',
    desc: 'Monte seu atleta (pele, cabelo, porte, uniforme, tênis e acessórios), escolha entre 28 países e dispute 100 m, 110 m com barreiras, salto em distância e dardo. Final valendo medalha ou campeonato com as 4 provas.', players: 'Solo vs. CPU',
    rec: () => { const o = storeGet<number>('atletismo:vitorias', 0); return o ? ['Ouros', o] : null; } },
  { id: 'curling', name: 'Curling', cat: 'esporte', tag: 'Inverno', href: 'curling/curling.html', accent: '#ff6b74', bg: '#14304e', added: '2026-12-16T21:03',
    desc: 'Curling 3D no torneio olímpico: mire com a vassoura do capitão, dose o peso, escolha o giro e segure para a equipe varrer. Batidas, guardas e o martelo no último lançamento, contra rivais de 20 países.', players: 'Solo vs. CPU',
    rec: () => { const o = storeGet<number>('curling:vitorias', 0); return o ? ['Ouros', o] : null; } },
  { id: 'hoquei-no-gelo', name: 'Hóquei no gelo', cat: 'esporte', tag: 'Inverno', href: 'hoquei-no-gelo/hoquei-no-gelo.html', accent: '#7cd4ff', bg: '#102a46', art: 'hoquei', added: '2026-12-16T21:04',
    desc: 'Hóquei 3D 3 contra 3 com goleiros e câmera de TV: drible, passe, tranco e chute carregado no ângulo. Torneio com quartas, semi e final, prorrogação com gol de ouro e disputa de pênaltis.', players: 'Solo vs. CPU',
    rec: () => { const o = storeGet<number>('hoquei-no-gelo:vitorias', 0); return o ? ['Ouros', o] : null; } },
  { id: 'esqui', name: 'Esqui', cat: 'esporte', tag: 'Inverno', href: 'esqui/esqui.html', accent: '#ff5f5f', bg: '#1a3d66', added: '2026-12-16T21:05',
    desc: 'Esqui alpino 3D: descida com saltos, slalom gigante e slalom noturno. Faça as curvas entre as portas, agache nas retas e some duas manches contra 11 esquiadores.', players: 'Solo vs. CPU',
    rec: () => { const o = storeGet<number>('esqui:vitorias', 0); return o ? ['Ouros', o] : null; } },
  { id: 'patinacao-velocidade', name: 'Patinação de velocidade', cat: 'esporte', tag: 'Inverno', href: 'patinacao-velocidade/patinacao-velocidade.html', accent: '#ffb347', bg: '#123a5e', art: 'patinacao', added: '2026-12-16T21:06',
    desc: 'Oval de 400 m em 3D: largada no tiro, passadas no ritmo certo, inclinação nas curvas e troca de raia a cada volta. 500, 1000 e 1500 m ou o campeonato completo.', players: 'Solo vs. CPU',
    rec: () => { const o = storeGet<number>('patinacao-velocidade:vitorias', 0); return o ? ['Ouros', o] : null; } },
  { id: 'snowboard', name: 'Snowboard', cat: 'esporte', tag: 'Inverno', href: 'snowboard/snowboard.html', accent: '#ff5fd2', bg: '#2a1f5c', added: '2026-12-16T21:07',
    desc: 'Snowboard 3D no halfpipe e no big air: bombeie para voar alto, combine giros, corks e grabs e pouse limpo para a nota dos juízes. Final com 3 voltas contra 9 riders.', players: 'Solo vs. CPU',
    rec: () => { const o = storeGet<number>('snowboard:vitorias', 0); return o ? ['Ouros', o] : null; } },
  { id: 'fortaleza', name: 'Fortaleza', cat: 'arcade', tag: 'Defesa de castelo', href: 'fortaleza/fortaleza.html', accent: '#f0b44c', bg: '#1b2436', added: '2026-12-14T12:00',
    desc: 'Defenda o castelo dos cercos que chegam de tempo em tempo: atire com o arco, erga torres de arqueiros, canhão, mago e balista, reforce a muralha de madeira até cristal arcano e use magias. Personalize estandarte, emblema, pedra e telhados e resista a 30 ataques com chefes.', players: 'Solo',
    rec: () => { const v = storeGet<number>('fortaleza:recorde', 0); return v ? ['Ataques', v] : null; } },
  { id: 'esquadrao-estelar', name: 'Esquadrão Estelar', cat: 'tiro', tag: 'Espacial', href: 'esquadrao-estelar/esquadrao-estelar.html', accent: '#ffe81f', bg: '#060a1c', art: 'esquadrao', added: '2026-12-01',
    desc: 'Campanha de 10 missões: duelos espaciais, asteroides, minas, naves capitais e a trincheira final. Ganhe estrelas, suba de patente e melhore o caça no hangar.', players: 'Solo', rec: () => recScore('esquadrao-estelar') },
  { id: 'resgate-de-natal', name: 'Resgate de Natal', cat: 'tiro', tag: 'Trenó voador', href: 'resgate-de-natal/resgate-de-natal.html', accent: '#e63946', bg: '#0e2350', art: 'resgatedenatal', added: '2026-12-18T12:00', demo: true,
    desc: 'O Conde Carvão roubou todos os presentes e espalhou pelo mundo. Pilote o trenó do Papai Noel por seis regiões, do Polo Norte à praia da Oceania, recupere os presentes e derrote os chefes do Natal.', players: 'Solo', rec: () => recScore('resgate-de-natal') },
  { id: 'estudio-glamour', name: 'Estúdio Glamour', cat: 'moda', tag: 'Salão de beleza', href: 'estudio-glamour/estudio-glamour.html', accent: '#ff7eb9', bg: '#3a1248', art: 'estudioglamour', added: '2026-12-17T12:00',
    desc: 'Crie a sua personagem do jeito que quiser: tom de pele, olhos, 10 penteados, franjas, maquiagem, vestidos, roupas com estampas, acessórios e cenários. No salão, penteie os nós e monte o visual que cada cliente pediu.', players: 'Solo',
    rec: () => recScore('estudio-glamour') },
  { id: 'jantar-das-amigas', name: 'Jantar das Amigas', cat: 'moda', tag: 'Cozinhar e se arrumar', href: 'jantar-das-amigas/jantar-das-amigas.html', accent: '#ff86c2', bg: '#401848', art: 'jantardasamigas', added: '2026-12-17T10:16',
    desc: 'Monte o seu look para o tema da noite, cozinhe cupcakes, panquecas, pizza, macarrão, brigadeiros e milkshake do jeitinho que cada amiga pediu e sirva o jantar.', players: 'Solo',
    rec: () => recScore('jantar-das-amigas') },
  { id: 'doutora-sorriso', name: 'Doutora Sorriso', cat: 'moda', tag: 'Dentista', href: 'doutora-sorriso/doutora-sorriso.html', accent: '#5fe0d0', bg: '#123a3c', art: 'doutorasorriso', added: '2026-12-17T12:11',
    desc: 'Monte a sua dentista (cabelo, jaleco, pijama com estampa, touca, máscara e nome no crachá) e atenda os pacientes: escove a placa, passe o fio dental, raspe o tártaro, trate cáries com broca, massinha e luz azul, tire dente de leite mole e coloque aparelho.', players: 'Solo',
    rec: () => recScore('doutora-sorriso') },
  { id: 'casa-dos-sonhos', name: 'Casa dos Sonhos', cat: 'moda', tag: 'Decorar a casa', href: 'casa-dos-sonhos/casa-dos-sonhos.html', accent: '#ff7ec0', bg: '#3a1447', art: 'casadossonhos', added: '2026-12-17T14:00',
    desc: 'Arrume e decore quarto, sala, cozinha, banheiro e jardim: mais de 60 móveis, enfeites, plantas e bichinhos em várias cores, papel de parede e piso. Faça faxinas contra o relógio e atenda os pedidos das amigas para ganhar moedas.', players: 'Solo',
    rec: () => recScore('casa-dos-sonhos', 'Beleza') },
  { id: 'doutora-coracao', name: 'Doutora Coração', cat: 'moda', tag: 'Cirurgiã', href: 'doutora-coracao/doutora-coracao.html', accent: '#ff7eb9', bg: '#3a1248', art: 'doutoracoracao', added: '2026-12-17T19:39',
    desc: 'Monte a sua cirurgiã (cabelo, jaleco, pijama cirúrgico com estampa, touca, máscara, estetoscópio e nome no crachá) e opere os pacientes: raio-X, anestesia, bisturi, pinça, laser, choquinho no coração, pontos, gesso e curativo.', players: 'Solo',
    rec: () => recScore('doutora-coracao') },
  { id: 'antes-da-meia-noite', name: 'Antes da Meia-Noite', cat: 'quebra-cabeca', tag: 'Escape', href: 'antes-da-meia-noite/antes-da-meia-noite.html', accent: '#9fc3dc', bg: '#0c141c', art: 'antesdameianoite', added: '2026-12-18T22:00',
    desc: 'Véspera de Ano Novo: alguém te trancou num prédio escuro e a ceia com a família e os amigos começa à meia-noite. Examine cada canto, resolva os enigmas, fuja dos choques e escape a tempo de ver a queima de fogos.', players: 'Solo',
    rec: () => recScore('antes-da-meia-noite') },
  { id: 'role-de-skate', name: 'Rolê de Skate', cat: 'esporte', tag: 'Skate de rua', href: 'role-de-skate/role-de-skate.html', accent: '#ff5fa8', bg: '#2a1a5a', art: 'roledeskate', added: '2026-12-19T21:56', demo: true,
    desc: 'Skate 3D de rua: crie seu skatista, monte e melhore o skate e emende flips, grabs, grinds, manuais e reverts em combos gigantes. Quatro pistas grafitadas, 32 objetivos, campeonatos e sessão de 2 minutos.', players: 'Solo', rec: () => recScore('role-de-skate') },
  { id: 'olha-o-chinelo', name: 'Olha o Chinelo!', cat: 'arcade', tag: 'Pontaria', href: 'olha-o-chinelo/olha-o-chinelo.html', accent: '#ff6fa8', bg: '#3a1650', art: 'olhaochinelo', added: '2026-12-26',
    desc: 'A criançada aprontou! Rabisco na parede, pulo no sofá, mão no pote de biscoito… Jogue o chinelo de pau nos arteiros antes que a casa vire uma bagunça, poupe os bonzinhos e evolua a mãe por 20 fases na sala, cozinha, quintal e festa de aniversário.', players: 'Solo',
    rec: () => { const f = storeGet<number>('olha-o-chinelo:torre', 1); return f > 1 ? ['Fases', f - 1] : recScore('olha-o-chinelo'); } },
  { id: 'bloco-a-bloco', name: 'Bloco a Bloco', cat: 'simulacao', tag: 'Montar com blocos', href: 'bloco-a-bloco/bloco-a-bloco.html', accent: '#ffcf1f', bg: '#1f3a86', art: 'blocoabloco', added: '2026-12-27T18:10', demo: true,
    desc: 'Monte o que quiser em 3D com blocos coloridos: casas, carros, monstros, castelos… Apresente a criação, ganhe moedas e escolha peças novas entre 122 formatos, 28 cores com vidro, metal e neon, 19 cenários, 11 mesas de até 64×64 e 78 encomendas com moedas e peças de brinde.', players: 'Solo',
    rec: () => recScore('bloco-a-bloco', 'Melhor criação') },
  { id: 'todo-mundo-vendo', name: 'Todo Mundo Vendo', cat: 'arcade', tag: 'Reality de provas', href: 'todo-mundo-vendo/todo-mundo-vendo.html', accent: '#ff4d8d', bg: '#3a1c86', art: 'todomundovendo', added: '2026-12-27T11:07', demo: true,
    desc: 'Reality de provas em 3D: crie o seu personagem, more numa casa vigiada com 11 rivais, faça amizades, forme a sua aliança e vote no confessionário. São 10 semanas de provas: vire Chefe da Casa, escape da berlinda e conquiste o público até a final.', players: 'Solo vs. CPU', rec: () => recScore('todo-mundo-vendo') },
];

export type Ranking = { id: string; name: string; key: string; label: string; fmt?: (n: number) => string };

/** Placar online de cada jogo: lido do progresso sincronizado (placares/{chave}/jogadores no Firestore; ver public/shared/conta.js e firebase/firestore.rules). */
const SCORE_GAMES = new Set(['pinball', 'cuca-maluca', 'serpentes', 'parkour', 'pulo-do-gato', 'esquadrao-estelar', 'quem-sou-eu', 'fatia-tropical', 'olho-de-aguia', 'docinhos', 'bolinha-de-papel', 'estudio-glamour', 'jantar-das-amigas', 'doutora-sorriso', 'doutora-coracao', 'resgate-de-natal', 'antes-da-meia-noite', 'role-de-skate', 'olha-o-chinelo', 'todo-mundo-vendo', 'bloco-a-bloco']);
export const RANKINGS: Ranking[] = GAMES.filter(g => g.rec).map(g => {
  if (g.id === 'paciencia') return { id: g.id, name: g.name, key: 'paciencia:melhor', label: 'Melhor tempo', fmt: fmtTime };
  if (g.id === 'vinte-e-um') return { id: g.id, name: g.name, key: '21:saldo', label: 'Fichas' };
  if (g.id === 'meu-bichinho') return { id: g.id, name: g.name, key: 'meu-bichinho:recorde', label: 'Maior idade', fmt: (n: number) => n + (n === 1 ? ' ano' : ' anos') };
  if (g.id === 'chapa-quente') return { id: g.id, name: g.name, key: 'chapa-quente:recorde', label: 'Maior lucro', fmt: (n: number) => 'R$ ' + n.toLocaleString('pt-BR') };
  if (g.id === 'fazenda-aurora') return { id: g.id, name: g.name, key: 'fazenda-aurora:recorde', label: 'Vendas', fmt: (n: number) => 'R$ ' + n.toLocaleString('pt-BR') };
  if (g.id === 'cidade-sem-lei') return { id: g.id, name: g.name, key: 'cidade-sem-lei:recorde', label: 'Total ganho', fmt: (n: number) => '$ ' + n.toLocaleString('pt-BR') };
  if (g.id === 'terras-do-anel') return { id: g.id, name: g.name, key: 'terras-do-anel:recorde', label: 'Glória' };
  if (g.id === 'sangue-de-dragao') return { id: g.id, name: g.name, key: 'sangue-de-dragao:recorde', label: 'Glória' };
  if (g.id === 'ultimo-abrigo') return { id: g.id, name: g.name, key: 'ultimo-abrigo:recorde', label: 'Noites' };
  if (g.id === 'era-jurassica') return { id: g.id, name: g.name, key: 'era-jurassica:recorde', label: 'Nível' };
  if (g.id === 'plantao-190') return { id: g.id, name: g.name, key: 'plantao-190:recorde', label: 'Carreira', fmt: (n: number) => n.toLocaleString('pt-BR') + ' pontos' };
  if (g.id === 'vale-dos-mimos') return { id: g.id, name: g.name, key: 'vale-dos-mimos:recorde', label: 'Mimodex', fmt: (n: number) => n + (n === 1 ? ' espécie' : ' espécies') };
  if (g.id === 'mare-pirata') return { id: g.id, name: g.name, key: 'mare-pirata:recorde', label: 'Fortuna', fmt: (n: number) => n.toLocaleString('pt-BR') + ' de ouro' };
  if (g.id === 'peca-por-peca') return { id: g.id, name: g.name, key: 'peca-por-peca:recorde', label: 'Fases concluídas' };
  if (g.id === 'casa-dos-sonhos') return { id: g.id, name: g.name, key: 'casa-dos-sonhos:recorde', label: 'Beleza da casa' };
  if (g.id === 'fortaleza') return { id: g.id, name: g.name, key: 'fortaleza:recorde', label: 'Ataques vencidos' };
  if (g.id === 'bobsled') return { id: g.id, name: g.name, key: 'bobsled:vitorias', label: 'Ouros' };
  if (g.id === 'atletismo') return { id: g.id, name: g.name, key: 'atletismo:vitorias', label: 'Ouros' };
  if (['curling', 'hoquei-no-gelo', 'esqui', 'patinacao-velocidade', 'snowboard'].includes(g.id)) return { id: g.id, name: g.name, key: g.id + ':vitorias', label: 'Ouros' };
  if (SCORE_GAMES.has(g.id)) return { id: g.id, name: g.name, key: g.id + ':recorde', label: 'Recorde' };
  return { id: g.id, name: g.name, key: g.id + ':vitorias', label: 'Vitórias' };
});

/** Minúsculas e sem acento, para busca tolerante ("paciencia" acha "Paciência"). */
export function fold(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

const catName = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!.name;

export function searchGames(list: Game[], query: string): Game[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return list;
  const scored = list
    .map(g => {
      const name = fold(g.name);
      const hay = fold([g.name, g.tag, g.desc, g.players, catName(g.cat)].join(' '));
      if (!terms.every(t => hay.includes(t))) return null;
      // nome que começa com o termo > nome que contém > só na descrição
      const score = terms.reduce((s, t) => s + (name.startsWith(t) ? 3 : name.includes(t) ? 2 : fold(g.tag).includes(t) ? 1 : 0), 0);
      return { g, score };
    })
    .filter((x): x is { g: Game; score: number } => x !== null);
  return scored.sort((a, b) => b.score - a.score).map(x => x.g);
}

/** Quantos dias um jogo recém-lançado fica como "Novidade". */
export const NOVIDADE_DIAS = 7;

/** Registro de cada jogo no banco (plataforma/config → lancamentos, editado em /painel_admin):
 *  `data` = criação/lançamento (`AAAA-MM-DD` ou `AAAA-MM-DDTHH:mm`, hora local) e `novo` = marcado como novidade.
 *  Jogo sem registro usa o `added` do catálogo e conta como marcado. */
export type Lancamento = { data: string; novo: boolean };
export type Lancamentos = Record<string, Lancamento>;

/** Texto de data (`AAAA-MM-DD` ou `AAAA-MM-DDTHH:mm`) → ms; só data = meia-noite local. */
export function dataTime(s: string): number {
  const t = new Date(s.length === 10 ? s + 'T00:00' : s).getTime();
  return Number.isFinite(t) ? t : 0;
}

/** Agora como `AAAA-MM-DDTHH:mm` (hora local), o formato de `added`. */
export function dataAgora(now = Date.now()): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Data de lançamento do jogo: a registrada no banco, senão a do catálogo. */
export function dataLancamento(g: Game, lanc?: Lancamentos): string {
  return lanc?.[g.id]?.data || g.added;
}

/** Momento de lançamento (ms). */
export function addedTime(g: Game, lanc?: Lancamentos): number {
  return dataTime(dataLancamento(g, lanc));
}

/** Do mais novo para o mais antigo; mesmo momento → quem está mais abaixo no catálogo é o mais novo. */
export function byNewest(list: Game[], lanc?: Lancamentos): Game[] {
  const idx = (g: Game) => GAMES.indexOf(g);
  return [...list].sort((a, b) => addedTime(b, lanc) - addedTime(a, lanc) || idx(b) - idx(a));
}

/** Data dentro da janela de novidade: há no máximo NOVIDADE_DIAS dias (datas futuras não contam até chegarem). */
export function dentroDaNovidade(t: number, now = Date.now()): boolean {
  return t > 0 && t <= now && now - t <= NOVIDADE_DIAS * 86_400_000;
}

/** Marcado como novo (padrão) e lançado há no máximo NOVIDADE_DIAS dias. */
export function isNovidade(g: Game, now = Date.now(), lanc?: Lancamentos): boolean {
  if (lanc?.[g.id]?.novo === false) return false;
  return dentroDaNovidade(addedTime(g, lanc), now);
}

/** Novidades da semana, a mais recente primeiro. Depende do relógio: só chamar no cliente. */
export function novidades(list: Game[] = GAMES, now = Date.now(), lanc?: Lancamentos): Game[] {
  return byNewest(list.filter(g => isNovidade(g, now, lanc)), lanc);
}

/** Quantas vezes cada jogo foi aberto (contado por `Salao.markPlayed`, chave `<id>:aberturas`). */
export function playCounts(): Record<string, number> {
  return Object.fromEntries(GAMES.map(g => [g.id, Number(storeGet<number>(g.id + ':aberturas', 0)) || 0]));
}

/** Jogo mais aberto neste dispositivo/conta, ou null se nada foi jogado ainda. */
export function mostPlayed(counts: Record<string, number>, list: Game[] = GAMES): { game: Game; plays: number } | null {
  let top: { game: Game; plays: number } | null = null;
  for (const g of list) {
    const n = counts[g.id] || 0;
    if (n > 0 && (!top || n > top.plays)) top = { game: g, plays: n };
  }
  return top;
}

/** Total de vitórias registradas em todos os jogos deste dispositivo. */
export function totalWins(): number {
  return GAMES.reduce((sum, g) => sum + (storeGet<number>(g.id + ':vitorias', 0) || 0), 0);
}
