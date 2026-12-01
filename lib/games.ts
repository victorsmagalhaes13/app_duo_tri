import { storeGet } from './store';

export type CategoryId = 'tabuleiro' | 'cartas' | 'acao';

export type Category = {
  id: CategoryId;
  name: string;
  blurb: string;
  color: string;
};

export const CATEGORIES: Category[] = [
  { id: 'tabuleiro', name: 'Tabuleiro', blurb: 'Estratégia, dedução e quiz para pensar antes de mexer a peça.', color: '#e9b75f' },
  { id: 'cartas', name: 'Cartas', blurb: 'Baralho na mão: do Truco na mesa à Paciência sem pressa.', color: '#ff7f8e' },
  { id: 'acao', name: 'Ação', blurb: 'Arcade, corrida, luta e esporte em tempo real.', color: '#5ad2e6' },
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
  { id: 'dama', name: 'Dama', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'dama/dama.html', accent: '#d6ab52', bg: '#3b2315',
    desc: 'Dama brasileira com dama voadora, lei da maioria e IA em três níveis.', players: '1–2 jogadores' },
  { id: 'xadrez', name: 'Xadrez', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'xadrez/xadrez.html', accent: '#a9cf8a', bg: '#2c3a24',
    desc: 'Regras completas: roque, en passant, promoção e xeque-mate. IA ajustável.', players: '1–2 jogadores', rec: () => recWins('xadrez') },
  { id: 'ludo', name: 'Ludo', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'ludo/ludo.html', accent: '#ff8a7a', bg: '#f5efe1',
    desc: 'Corra com seus quatro peões até o centro. Tire 6 para sair e capture rivais.', players: '2–4 jogadores', rec: () => recWins('ludo') },
  { id: 'magnata', name: 'Magnata', cat: 'tabuleiro', tag: 'Tabuleiro', href: 'magnata/magnata.html', accent: '#7fd1e6', bg: '#1d3a4a',
    desc: 'Compre ruas da Vila Aurora, construa casas e hotéis, negocie e cobre aluguel até levar os rivais à falência.', players: '2–4 jogadores', rec: () => recWins('magnata') },
  { id: 'detetive', name: 'Detetive', cat: 'tabuleiro', tag: 'Dedução', href: 'detetive/detetive.html', accent: '#f0c674', bg: '#1f1b2e',
    desc: 'Uma relíquia sumiu na Vila Aurora. Ande pela cidade, interrogue e descubra quem levou, o quê e onde antes dos rivais.', players: 'Solo vs. 2–5 CPU', rec: () => recWins('detetive') },
  { id: 'roda-do-saber', name: 'Roda do Saber', cat: 'tabuleiro', tag: 'Quiz', href: 'roda-do-saber/roda-do-saber.html', accent: '#8fb8ff', bg: '#1c1a3a', art: 'rodadosaber',
    desc: 'Gire a roda e responda perguntas de conhecimentos gerais em 6 categorias. Conquiste os 6 selos, duele com um amigo ou encare o Relâmpago.', players: '1–2 jogadores',
    rec: () => recWins('roda-do-saber') || recScore('roda-do-saber', 'Relâmpago') },
  { id: 'paciencia', name: 'Paciência', cat: 'cartas', tag: 'Cartas', href: 'paciencia/paciencia.html', accent: '#7fd1a0', bg: '#1f5d45',
    desc: 'Klondike clássico com arrastar e soltar, compra de 1 ou 3 e desfazer ilimitado.', players: 'Solo',
    rec: () => { const t = storeGet<number | null>('paciencia:melhor', null); return t ? ['Melhor tempo', fmtTime(t)] : null; } },
  { id: 'vinte-e-um', name: '21', cat: 'cartas', tag: 'Cartas', href: 'vinte-e-um/vinte-e-um.html', accent: '#f2d28b', bg: '#145c3c', art: 'vinteeum',
    desc: 'Blackjack contra a banca: aposte fichas, peça carta, pare ou dobre.', players: 'Solo', rec: () => ['Fichas', storeGet<number>('21:saldo', 1000)] },
  { id: 'mexe-mexe', name: 'Mexe-Mexe', cat: 'cartas', tag: 'Cartas', href: 'mexe-mexe/mexe-mexe.html', accent: '#c9a7ff', bg: '#3b2a52', art: 'mexemexe',
    desc: 'Baixe trincas e sequências e mexa nos jogos da mesa para se livrar das cartas.', players: '2–4 jogadores', rec: () => recWins('mexe-mexe') },
  { id: 'ultima-carta', name: 'Última Carta', cat: 'cartas', tag: 'Cartas', href: 'ultima-carta/ultima-carta.html', accent: '#ff8a5c', bg: '#173f3a', art: 'ultimacarta',
    desc: 'Combine cor ou número, solte +2, +4 e curingas, acumule castigos e grite "Última!" antes de bater.', players: '2–4 jogadores', rec: () => recWins('ultima-carta') },
  { id: 'truco', name: 'Truco', cat: 'cartas', tag: 'Cartas', href: 'truco/truco.html', accent: '#7cc4ff', bg: '#173a5c',
    desc: 'Truco paulista com vira e manilhas: peça truco, seis, nove ou doze e blefe contra a CPU, no mano a mano ou em dupla.', players: '1 contra 1 ou 2 contra 2', rec: () => recWins('truco') },
  { id: 'sinuca', name: 'Sinuca', cat: 'acao', tag: 'Mesa', href: 'sinuca/sinuca.html', accent: '#5fd3a6', bg: '#127a55',
    desc: 'Bola 8 com física realista. Mire, puxe o taco e encaçape seu grupo.', players: '1–2 jogadores', rec: () => recWins('sinuca') },
  { id: 'pinball', name: 'Pinball', cat: 'acao', tag: 'Arcade', href: 'pinball/pinball.html', accent: '#ff5fd2', bg: '#120a24',
    desc: 'Mesa neon com bumpers, rampas de estilingue e multiplicador. Três bolas.', players: 'Solo', rec: () => recScore('pinball') },
  { id: 'serpentes', name: 'Serpentes', cat: 'acao', tag: 'Arcade', href: 'serpentes/serpentes.html', accent: '#9be15d', bg: '#0e1d17',
    desc: 'Arena com rivais: coma luzes para crescer, use o turbo e faça os outros baterem no seu corpo.', players: 'Solo', rec: () => recScore('serpentes') },
  { id: 'parkour', name: 'Parkour', cat: 'acao', tag: 'Corrida', href: 'parkour/parkour.html', accent: '#f2a15e', bg: '#2a1830',
    desc: 'Corra pelos telhados ao entardecer: pule caixotes e vãos, deslize sob canos e escale muros.', players: 'Solo', rec: () => recScore('parkour') },
  { id: 'pulo-do-gato', name: 'Pulo do Gato', cat: 'acao', tag: 'Plataforma', href: 'pulo-do-gato/pulo-do-gato.html', accent: '#ffb347', bg: '#5db8ec', art: 'pulodogato',
    desc: 'Plataforma 2D em 4 fases: pise nos bichos, abra caixotes-estrela, cresça com o peixe dourado, cuspa fogo com a pimenta e derrote o Rato Rei.', players: 'Solo', rec: () => recScore('pulo-do-gato') },
  { id: 'kart-maluco', name: 'Kart Maluco', cat: 'acao', tag: 'Corrida', href: 'kart-maluco/kart-maluco.html', accent: '#ff9f2e', bg: '#4a8534', art: 'kartmaluco',
    desc: 'Kart com galinha, batata, capivara zen e outros pilotos sem noção: casca de banana, torta na cara e chinelo teleguiado.', players: 'Solo vs. CPU', rec: () => recWins('kart-maluco') },
  { id: 'linha-de-fogo', name: 'Linha de Fogo', cat: 'acao', tag: 'Tiro tático', href: 'linha-de-fogo/linha-de-fogo.html', accent: '#ff6b5a', bg: '#14203a', art: 'linhadefogo',
    desc: 'FPS em rodadas: 5 agentes com habilidades, 3 mapas, loja de armas e bots no 3 contra 3 ou 5 contra 5.', players: 'Solo vs. bots', rec: () => recWins('linha-de-fogo') },
  { id: 'samurai-oni', name: 'Samurai x Oni', cat: 'acao', tag: 'Luta', href: 'samurai-oni/samurai-oni.html', accent: '#e8584a', bg: '#1a0e22', art: 'samuraioni',
    desc: 'Duelo X1 de espadas: apare golpes, quebre a guarda e suba a Torre dos Onis. Contra a CPU ou em 2 jogadores.', players: '1–2 jogadores', rec: () => recWins('samurai-oni') },
  { id: 'guerreiros-do-ki', name: 'Guerreiros do Ki', cat: 'acao', tag: 'Luta', href: 'guerreiros-do-ki/guerreiros-do-ki.html', accent: '#ffb52e', bg: '#2b1640', art: 'guerreiros',
    desc: 'Luta aérea com combos, rajadas de Ki, raios especiais, choque de raios e teleporte. Desperte o poder oculto e vença o torneio.', players: '1–2 jogadores', rec: () => recWins('guerreiros-do-ki') },
  { id: 'brasileirao', name: 'Brasileirão 2026', cat: 'acao', tag: 'Futebol', href: 'brasileirao/brasileirao.html', accent: '#ffd23f', bg: '#1f6a34',
    desc: 'Futebol 11 contra 11 com os 20 clubes da Série A: dispute a temporada rodada a rodada ou marque um amistoso.', players: 'Solo',
    rec: () => { const t = storeGet<number>('brasileirao:titulos', 0); return t ? ['Títulos', t] : recWins('brasileirao'); } },
  { id: 'esquadrao-estelar', name: 'Esquadrão Estelar', cat: 'acao', tag: 'Espacial', href: 'esquadrao-estelar/esquadrao-estelar.html', accent: '#ffe81f', bg: '#060a1c', art: 'esquadrao',
    desc: 'Pilote um caça da Aliança: derrube a patrulha imperial, cruze o cinturão de asteroides e acerte o torpedo no duto da trincheira.', players: 'Solo', rec: () => recScore('esquadrao-estelar') },
];

export type Ranking = { id: string; name: string; key: string; label: string; fmt?: (n: number) => string };

/** Placar online de cada jogo: lido do progresso sincronizado (ver função `ranking` no Supabase). */
const SCORE_GAMES = new Set(['pinball', 'serpentes', 'parkour', 'pulo-do-gato', 'esquadrao-estelar']);
export const RANKINGS: Ranking[] = GAMES.filter(g => g.rec).map(g => {
  if (g.id === 'paciencia') return { id: g.id, name: g.name, key: 'paciencia:melhor', label: 'Melhor tempo', fmt: fmtTime };
  if (g.id === 'vinte-e-um') return { id: g.id, name: g.name, key: '21:saldo', label: 'Fichas' };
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

/** Total de vitórias registradas em todos os jogos deste dispositivo. */
export function totalWins(): number {
  return GAMES.reduce((sum, g) => sum + (storeGet<number>(g.id + ':vitorias', 0) || 0), 0);
}
