/* Miolim City — espaço de convivência: lojas, lanchonetes, itens de mão, moedas da cidade e o pedágio do patinete.
   As moedas só existem na cidade: não são compradas nem têm valor em dinheiro. A carteira fica em Salao.store
   ("cidade:carteira", vai para a conta). O desenho 3D fica em vila.ts e itens3d.ts. */

import type { CidadeConfig } from './config';

export type ItemId = 'hamburguer' | 'batata' | 'refrigerante' | 'cafe' | 'bolo' | 'suco' | 'sorvete' | 'milkshake' | 'pipoca' | 'balao' | 'flor' | 'pelucia' | 'varinha' | 'bandeira' | 'bola' | 'celular';
/** come = acaba depois de MORDIDAS usos; unico = compra uma vez só e fica com a pessoa (não ocupa a mão); os outros ficam na mão até a pessoa guardar. */
export type Item = { nome: string; preco: number; come?: 'Comer' | 'Beber'; unico?: boolean };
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
};
export const MORDIDAS = 3;
export const itemOk = (v: unknown): ItemId | null => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(ITENS, v) ? (v as ItemId) : null);

export type LojaId = 'celulares' | 'moda' | 'presentes' | 'brinquedos' | 'burger' | 'cafe' | 'sorveteria';
/** Na ordem em que ficam no arco, da esquerda para a direita de quem chega. Sem itens = abre o editor de avatar. */
export type Loja = { id: LojaId; nome: string; tipo: 'loja' | 'lanchonete'; cor: string; itens: ItemId[] };
export const LOJAS: Loja[] = [
  { id: 'celulares', nome: 'Miolim Celulares', tipo: 'loja', cor: '#7fa8ff', itens: ['celular'] },
  { id: 'brinquedos', nome: 'Brinquedos', tipo: 'loja', cor: '#5ad2e6', itens: ['varinha', 'bandeira', 'bola'] },
  { id: 'presentes', nome: 'Presentes', tipo: 'loja', cor: '#b99cff', itens: ['flor', 'balao', 'pelucia'] },
  { id: 'moda', nome: 'Moda Miolim', tipo: 'loja', cor: '#ff7f8e', itens: [] },
  { id: 'burger', nome: 'Miolim Burger', tipo: 'lanchonete', cor: '#e9b75f', itens: ['hamburguer', 'batata', 'refrigerante'] },
  { id: 'cafe', nome: 'Café da Vila', tipo: 'lanchonete', cor: '#c98a5a', itens: ['cafe', 'bolo', 'suco'] },
  { id: 'sorveteria', nome: 'Sorveteria', tipo: 'lanchonete', cor: '#6fdc8c', itens: ['sorvete', 'milkshake', 'pipoca'] },
];

/* ---------- Carteira ---------- */
export const CHAVE_CARTEIRA = 'cidade:carteira';
export const MOEDAS_INICIO = 60, MOEDAS_DIA = 30, MOEDAS_JOGO = 10, JOGOS_DIA = 5;
const TETO = 9999;
/** mao = item na mão (não se perde ao entrar num jogo); jogos = quantos já renderam moedas no dia; celular = já comprou o seu; pedagio = o carimbo do passaporte: dia do último pagamento, quanto foi e quando (ms). */
export type Carteira = { saldo: number; dia: string; jogos: number; mao: ItemId | null; usos: number; celular: boolean; pedagio: Pedagio | null };
export type Pedagio = { dia: string; valor: number; em: number };

export const hojeLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inteiro = (v: unknown, max: number) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.floor(Number(v)))) : 0);

function lerPedagio(v: unknown): Pedagio | null {
  const p = v as Partial<Pedagio> | null;
  return p && typeof p === 'object' && typeof p.dia === 'string' ? { dia: p.dia, valor: inteiro(p.valor, TETO), em: inteiro(p.em, Number.MAX_SAFE_INTEGER) } : null;
}

/** Carteira de hoje, já com as moedas do dia. Só calcula: quem grava é cada compra ou ganho, para um aparelho novo não
 *  passar por cima da carteira da conta antes de ela chegar. */
export function lerCarteira(v: unknown, hoje = hojeLocal()): Carteira {
  if (!v || typeof v !== 'object') return { saldo: MOEDAS_INICIO, dia: hoje, jogos: 0, mao: null, usos: 0, celular: false, pedagio: null };
  const o = v as Partial<Carteira>, naMao = itemOk(o.mao), mao = naMao && !ITENS[naMao].unico ? naMao : null, novo = typeof o.dia !== 'string' || o.dia < hoje;
  return {
    saldo: Math.min(TETO, inteiro(o.saldo, TETO) + (novo ? MOEDAS_DIA : 0)), dia: novo ? hoje : o.dia!, jogos: novo ? 0 : inteiro(o.jogos, JOGOS_DIA), mao, usos: mao ? inteiro(o.usos, MORDIDAS - 1) : 0, celular: o.celular === true, pedagio: lerPedagio(o.pedagio),
  };
}
/** Tira o valor da carteira, ou null se não há moedas para isso. */
export const pagar = (c: Carteira, preco: number): Carteira | null => (c.saldo >= preco ? { ...c, saldo: c.saldo - preco } : null);
/** Abriu um jogo por um estande. */
export const ganharJogo = (c: Carteira): Carteira => (c.jogos >= JOGOS_DIA ? c : { ...c, jogos: c.jogos + 1, saldo: Math.min(TETO, c.saldo + MOEDAS_JOGO) });
export const fmtMoedas = (n: number) => (n === 1 ? '1 miocoin' : `${n} miocoins`);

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

/** O que os outros veem além da posição: sentado, de patinete e o que está na mão. */
export type Modo = { sentado: boolean; patinete: boolean; item: ItemId | null };
export const MODO_NENHUM: Modo = { sentado: false, patinete: false, item: null };
