/* Miolim City — espaço de convivência: lojas, lanchonetes, itens de mão, moedas da cidade e o pedágio do patinete.
   As moedas só existem na cidade: não são compradas nem têm valor em dinheiro. A carteira fica em Salao.store
   ("cidade:carteira", vai para a conta). O desenho 3D fica em vila.ts e itens3d.ts. */

import type { Postura } from './avatar';
import type { CidadeConfig } from './config';
import type { ZonaId } from './lugares';
import { lerBanco, lerImoveis, type Imoveis } from './moradia';

export type ItemId = 'hamburguer' | 'batata' | 'refrigerante' | 'cafe' | 'bolo' | 'suco' | 'sorvete' | 'milkshake' | 'pipoca' | 'balao' | 'flor' | 'pelucia' | 'varinha' | 'bandeira' | 'bola' | 'celular' | 'livro'
  | 'revista' | 'raquete' | 'skate' | 'violao' | 'pandeiro' | 'microfone' | 'camera' | 'controle' | 'filhote' | 'aquario' | 'pirulito' | 'algodao' | 'chocolate' | 'pizza' | 'esfirra' | 'acai' | 'maca' | 'agua' | 'halter'
  | 'lanterna' | 'trofeu' | 'drone' | 'guitarra' | 'dragao';
/** come = acaba depois de MORDIDAS usos; unico = compra uma vez só e fica com a pessoa (não ocupa a mão); emprestado = só aparece na mão durante uma atividade dos jardins ou da academia, não se compra nem se guarda; raro = compra uma vez, vai para a mão e fica em `raros` da carteira para usar de novo quando quiser; os outros ficam na mão até a pessoa guardar. */
export type Item = { nome: string; preco: number; come?: 'Comer' | 'Beber'; unico?: boolean; emprestado?: boolean; raro?: boolean };
export const ITENS: Record<ItemId, Item> = {
  hamburguer: { nome: 'Hambúrguer', preco: 8, come: 'Comer' },
  batata: { nome: 'Batata frita', preco: 5, come: 'Comer' },
  refrigerante: { nome: 'Refrigerante', preco: 4, come: 'Beber' },
  cafe: { nome: 'Café', preco: 4, come: 'Beber' },
  bolo: { nome: 'Fatia de bolo', preco: 6, come: 'Comer' },
  suco: { nome: 'Suco de laranja', preco: 5, come: 'Beber' },
  sorvete: { nome: 'Sorvete', preco: 5, come: 'Comer' },
  milkshake: { nome: 'Milk-shake', preco: 7, come: 'Beber' },
  pipoca: { nome: 'Pipoca', preco: 4, come: 'Comer' },
  balao: { nome: 'Balão', preco: 5 },
  flor: { nome: 'Flor', preco: 3 },
  pelucia: { nome: 'Ursinho de pelúcia', preco: 15 },
  varinha: { nome: 'Varinha de luz', preco: 10 },
  bandeira: { nome: 'Bandeira do Miolim', preco: 6 },
  bola: { nome: 'Bola', preco: 8 },
  celular: { nome: 'Celular', preco: 40, unico: true },
  livro: { nome: 'Livro', preco: 0, emprestado: true },
  revista: { nome: 'Revista em quadrinhos', preco: 6 },
  raquete: { nome: 'Raquete', preco: 12 },
  skate: { nome: 'Skate', preco: 18 },
  violao: { nome: 'Violão', preco: 25 },
  pandeiro: { nome: 'Pandeiro', preco: 10 },
  microfone: { nome: 'Microfone', preco: 12 },
  camera: { nome: 'Câmera', preco: 20 },
  controle: { nome: 'Controle de videogame', preco: 15 },
  filhote: { nome: 'Cachorrinho', preco: 30 },
  aquario: { nome: 'Peixinho no aquário', preco: 14 },
  pirulito: { nome: 'Pirulito', preco: 3, come: 'Comer' },
  algodao: { nome: 'Algodão-doce', preco: 5, come: 'Comer' },
  chocolate: { nome: 'Barra de chocolate', preco: 5, come: 'Comer' },
  pizza: { nome: 'Fatia de pizza', preco: 7, come: 'Comer' },
  esfirra: { nome: 'Esfirra', preco: 5, come: 'Comer' },
  acai: { nome: 'Açaí', preco: 7, come: 'Comer' },
  maca: { nome: 'Maçã do amor', preco: 5, come: 'Comer' },
  agua: { nome: 'Garrafa de água', preco: 2, come: 'Beber' },
  halter: { nome: 'Halteres', preco: 0, emprestado: true },
  lanterna: { nome: 'Lanterna mágica', preco: 150, raro: true },
  trofeu: { nome: 'Troféu de cristal', preco: 220, raro: true },
  drone: { nome: 'Drone', preco: 300, raro: true },
  guitarra: { nome: 'Guitarra dourada', preco: 380, raro: true },
  dragao: { nome: 'Dragãozinho', preco: 500, raro: true },
};
export const MORDIDAS = 3;
export const itemOk = (v: unknown): ItemId | null => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(ITENS, v) ? (v as ItemId) : null);

export type LojaId = 'celulares' | 'moda' | 'presentes' | 'brinquedos' | 'burger' | 'cafe' | 'sorveteria'
  | 'livraria' | 'esportes' | 'musica' | 'tech' | 'pet' | 'doces' | 'salao' | 'otica' | 'pizzaria' | 'acai' | 'delicias' | 'fit';
/** Na vila, na ordem em que ficam no arco, da esquerda para a direita de quem chega; no shopping, na ordem de `vagas` (lugares3d.ts, dez no
    total). Sem itens = abre o editor de avatar, na parte `aba`. onde = sem ele, na vila. */
export type Loja = { id: LojaId; nome: string; tipo: 'loja' | 'lanchonete'; cor: string; itens: ItemId[]; aba?: 'cabelo' | 'extras'; onde?: ZonaId };
export const LOJAS: Loja[] = [
  { id: 'celulares', nome: 'Miolim Celulares', tipo: 'loja', cor: '#7fa8ff', itens: ['celular'] },
  { id: 'brinquedos', nome: 'Brinquedos', tipo: 'loja', cor: '#5ad2e6', itens: ['varinha', 'bandeira', 'bola', 'lanterna'] },
  { id: 'presentes', nome: 'Presentes', tipo: 'loja', cor: '#b99cff', itens: ['flor', 'balao', 'pelucia', 'trofeu'] },
  { id: 'moda', nome: 'Moda Miolim', tipo: 'loja', cor: '#ff7f8e', itens: [] },
  { id: 'burger', nome: 'Miolim Burger', tipo: 'lanchonete', cor: '#e9b75f', itens: ['hamburguer', 'batata', 'refrigerante'] },
  { id: 'cafe', nome: 'Café da Vila', tipo: 'lanchonete', cor: '#c98a5a', itens: ['cafe', 'bolo', 'suco'] },
  { id: 'sorveteria', nome: 'Sorveteria', tipo: 'lanchonete', cor: '#6fdc8c', itens: ['sorvete', 'milkshake', 'pipoca'] },
  { id: 'livraria', nome: 'Livraria', tipo: 'loja', cor: '#e9b75f', itens: ['revista'], onde: 'shopping' },
  { id: 'esportes', nome: 'Miolim Esportes', tipo: 'loja', cor: '#6fdc8c', itens: ['bola', 'raquete', 'skate'], onde: 'shopping' },
  { id: 'musica', nome: 'Casa da Música', tipo: 'loja', cor: '#b99cff', itens: ['violao', 'pandeiro', 'microfone', 'guitarra'], onde: 'shopping' },
  { id: 'pizzaria', nome: 'Pizzaria', tipo: 'lanchonete', cor: '#ff6b4a', itens: ['pizza', 'esfirra', 'refrigerante'], onde: 'shopping' },
  { id: 'acai', nome: 'Açaí e Sucos', tipo: 'lanchonete', cor: '#a06be0', itens: ['acai', 'suco', 'agua'], onde: 'shopping' },
  { id: 'doces', nome: 'Doce Miolim', tipo: 'lanchonete', cor: '#ff8fb0', itens: ['pirulito', 'chocolate', 'bolo'], onde: 'shopping' },
  { id: 'tech', nome: 'Miolim Tech', tipo: 'loja', cor: '#7fa8ff', itens: ['camera', 'controle', 'drone'], onde: 'shopping' },
  { id: 'pet', nome: 'Mundo Pet', tipo: 'loja', cor: '#ffb36b', itens: ['filhote', 'aquario', 'dragao'], onde: 'shopping' },
  { id: 'salao', nome: 'Salão de Beleza', tipo: 'loja', cor: '#ff7f8e', itens: [], aba: 'cabelo', onde: 'shopping' },
  { id: 'otica', nome: 'Ótica e Acessórios', tipo: 'loja', cor: '#5ad2e6', itens: [], aba: 'extras', onde: 'shopping' },
  { id: 'delicias', nome: 'Delícias do Parque', tipo: 'lanchonete', cor: '#ff8fb0', itens: ['algodao', 'maca', 'pipoca'], onde: 'parque' },
  { id: 'fit', nome: 'Bar Fit', tipo: 'lanchonete', cor: '#6fdc8c', itens: ['agua', 'suco', 'acai'], onde: 'academia' },
];

/* ---------- Carteira ---------- */
export const CHAVE_CARTEIRA = 'cidade:carteira';
export const MOEDAS_INICIO = 60, MOEDAS_DIA = 30, MOEDAS_JOGO = 10, JOGOS_DIA = 5;
/** Máximo que dá para carregar; o resto vai para o cofre de casa ou para o banco (moradia.ts). */
export const TETO = 9999;
/** mao = item na mão (não se perde ao entrar num jogo); jogos = quantos já renderam moedas no dia; celular = já comprou o seu; pedagio = o carimbo do passaporte: dia do último pagamento, quanto foi e quando (ms);
 *  raros = raridades compradas; pagas = missões de hoje já recebidas (missoes.ts); seq = bônus de sequência: em que dia dos 7 está e quando recebeu;
 *  banco = saldo da conta, só pelos caixas eletrônicos; imoveis = casas e prédios da pessoa, com o que há dentro (moradia.ts). */
export type Carteira = { saldo: number; dia: string; jogos: number; mao: ItemId | null; usos: number; celular: boolean; pedagio: Pedagio | null; raros: ItemId[]; pagas: string[]; seq: Sequencia | null; banco: number; imoveis: Imoveis };
export type Pedagio = { dia: string; valor: number; em: number };
export type Sequencia = { n: number; dia: string };
/** MOEDAS_TODAS = extra ao receber a última missão do dia; BONUS_SEQ = do 1º ao 7º dia, e recomeça. */
export const MISSOES_DIA = 3, MOEDAS_MISSAO = 5, MOEDAS_TODAS = 10, BONUS_SEQ = [2, 4, 6, 8, 10, 12, 15];

export const hojeLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inteiro = (v: unknown, max: number) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.floor(Number(v)))) : 0);

function lerPedagio(v: unknown): Pedagio | null {
  const p = v as Partial<Pedagio> | null;
  return p && typeof p === 'object' && typeof p.dia === 'string' ? { dia: p.dia, valor: inteiro(p.valor, TETO), em: inteiro(p.em, Number.MAX_SAFE_INTEGER) } : null;
}

const lista = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
function lerSeq(v: unknown): Sequencia | null {
  const s = v as Partial<Sequencia> | null, n = s && typeof s === 'object' ? inteiro(s.n, BONUS_SEQ.length) : 0;
  return n && typeof s!.dia === 'string' ? { n, dia: s!.dia } : null;
}

/** Carteira de hoje, já com as moedas do dia. Só calcula: quem grava é cada compra ou ganho, para um aparelho novo não
 *  passar por cima da carteira da conta antes de ela chegar. */
export function lerCarteira(v: unknown, hoje = hojeLocal()): Carteira {
  if (!v || typeof v !== 'object') return { saldo: MOEDAS_INICIO, dia: hoje, jogos: 0, mao: null, usos: 0, celular: false, pedagio: null, raros: [], pagas: [], seq: null, banco: 0, imoveis: {} };
  const o = v as Partial<Carteira>, naMao = itemOk(o.mao), mao = naMao && !ITENS[naMao].unico && !ITENS[naMao].emprestado ? naMao : null, novo = typeof o.dia !== 'string' || o.dia < hoje;
  return {
    saldo: Math.min(TETO, inteiro(o.saldo, TETO) + (novo ? MOEDAS_DIA : 0)), dia: novo ? hoje : o.dia!, jogos: novo ? 0 : inteiro(o.jogos, JOGOS_DIA), mao, usos: mao ? inteiro(o.usos, MORDIDAS - 1) : 0, celular: o.celular === true, pedagio: lerPedagio(o.pedagio),
    raros: [...new Set(lista(o.raros).filter(x => { const i = itemOk(x); return i && ITENS[i].raro; }))] as ItemId[], pagas: novo ? [] : [...new Set(lista(o.pagas))].slice(0, MISSOES_DIA), seq: lerSeq(o.seq), banco: lerBanco(o.banco), imoveis: lerImoveis(o.imoveis),
  };
}
/** Tira o valor da carteira, ou null se não há moedas para isso. */
export const pagar = (c: Carteira, preco: number): Carteira | null => (c.saldo >= preco ? { ...c, saldo: c.saldo - preco } : null);
/** Abriu um jogo por um estande. */
export const ganharJogo = (c: Carteira): Carteira => (c.jogos >= JOGOS_DIA ? c : { ...c, jogos: c.jogos + 1, saldo: Math.min(TETO, c.saldo + MOEDAS_JOGO) });
const somar = (c: Carteira, n: number): Carteira => ({ ...c, saldo: Math.min(TETO, c.saldo + n) });
/** Quanto rende receber mais uma missão hoje: a última traz o extra. */
export const valorMissao = (c: Carteira) => MOEDAS_MISSAO + (c.pagas.length === MISSOES_DIA - 1 ? MOEDAS_TODAS : 0);
/** Paga uma missão cumprida, uma vez só por dia. */
export const receberMissao = (c: Carteira, id: string): Carteira | null => (c.pagas.includes(id) || c.pagas.length >= MISSOES_DIA ? null : { ...somar(c, valorMissao(c)), pagas: [...c.pagas, id] });
/** Bônus de sequência: o dia (1 a 7) de hoje e se já foi recebido. Faltar um dia não zera, só espera. */
export function sequencia(c: Carteira): { n: number; recebido: boolean } {
  const recebido = !!c.seq && c.seq.dia >= c.dia;
  return { n: recebido ? c.seq!.n : ((c.seq?.n || 0) % BONUS_SEQ.length) + 1, recebido };
}
export function receberSequencia(c: Carteira): Carteira | null {
  const { n, recebido } = sequencia(c);
  return recebido ? null : { ...somar(c, BONUS_SEQ[n - 1]), seq: { n, dia: c.dia } };
}
/** Compra a raridade (ou só a põe na mão, se já é da pessoa); null = não há moedas. */
export function pegarRaro(c: Carteira, id: ItemId): Carteira | null {
  if (c.raros.includes(id)) return { ...c, mao: id, usos: 0 };
  const n = pagar(c, ITENS[id].preco);
  return n && { ...n, mao: id, usos: 0, raros: [...c.raros, id] };
}
export const fmtMoedas =(n: number) => (n === 1 ? '1 miocoin' : `${n} miocoins`);

/* ---------- Patinete ---------- */
/** Valor do pedágio do dia (0 = gratuito). */
export const pedagio = (c: CidadeConfig) => (c.patinete.cobrar ? c.patinete.preco : 0);
/** O pedágio de hoje, se já foi pago (devolver o patinete não apaga). */
export const pedagioPago = (c: Carteira) => (c.pedagio?.dia === c.dia ? c.pedagio : null);
/** Cobra o pedágio uma vez por dia: já pago, a carteira volta igual; null = não há moedas. */
export function pagarPedagio(c: Carteira, preco: number): Carteira | null {
  if (!preco || pedagioPago(c)) return c;
  const n = pagar(c, preco);
  return n && { ...n, pedagio: { dia: c.dia, valor: preco, em: Date.now() } };
}

/** O que os outros veem além da posição: sentado (ou em outro lugar de atividade, com `postura`), de patinete e o que está na mão. */
export type Modo = { sentado: boolean; patinete: boolean; postura: Postura | null; item: ItemId | null };
export const MODO_NENHUM: Modo = { sentado: false, patinete: false, postura: null, item: null };
