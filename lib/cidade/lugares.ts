/* Miolim City — lugares grandes em volta da cidade: shopping, academia, parquinho, parque de diversões e bairro. Cada um é um círculo fora do
   calçadão, no fim de uma rua, como a vila de convivência. Aqui ficam a posição, os treinos e a conta de cada brinquedo; o desenho está
   em lugares3d.ts (shopping, academia, parquinho), parque3d.ts e moradia3d.ts (bairro). Lugar novo = entrada em ZONAS + desenho em `fazLugares` (parque3d.ts).
   Tudo é livre: nada rende nem custa miocoins, fora o que as lojas vendem, os imóveis do bairro (moradia.ts) e as missões do dia (missoes.ts). */

import type { Postura } from './avatar';
import type { Estacao } from './vila';

export type ZonaId = 'shopping' | 'academia' | 'parquinho' | 'parque' | 'bairro';
/** r = raio; giro = ângulo a partir da vila (o lugar vai para o fim da rua mais próxima dele). */
export type Zona = { id: ZonaId; nome: string; cor: string; r: number; giro: number; desc: string };
export const ZONAS: Zona[] = [
  { id: 'shopping', nome: 'Shopping Miolim', cor: '#5ad2e6', r: 36, giro: 1.15, desc: 'Dez lojas e praça de alimentação' },
  { id: 'parquinho', nome: 'Parquinho', cor: '#ffd27a', r: 16, giro: 2.15, desc: 'Balanços, gangorras, escorregador e cama elástica' },
  { id: 'parque', nome: 'Parque de Diversões', cor: '#ff7f8e', r: 42, giro: 3.3, desc: 'Montanha-russa, roda-gigante e mais quatro brinquedos' },
  { id: 'bairro', nome: 'Bairro Miolim', cor: '#b99cff', r: 40, giro: 4.2, desc: 'Casas e prédios à venda e o banco' },
  { id: 'academia', nome: 'Academia Miolim', cor: '#6fdc8c', r: 20, giro: -1.2, desc: 'Esteira, bicicleta, pesos, abdominal e boxe' },
];
export const zona = (id: ZonaId) => ZONAS.find(z => z.id === id)!;

/** `ry` = para onde a entrada olha (a cidade); (px, pz) = onde quem chega aparece. */
export type ZonaPlanta = Zona & { x: number; z: number; ry: number; px: number; pz: number };
export function posicionarZonas(raio: number, vila: number, ruas: number[]): ZonaPlanta[] {
  const volta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  return ZONAS.map(q => {
    const alvo = vila + q.giro, perto = [...ruas].sort((a, b) => Math.abs(volta(a - alvo)) - Math.abs(volta(b - alvo)))[0];
    // Com poucas ruas, a mais próxima pode estar longe demais: fica no ângulo pedido, para dois lugares nunca se encostarem.
    const a = perto !== undefined && Math.abs(volta(perto - alvo)) < 0.23 ? perto : alvo, d = raio + q.r - 6, k = d - q.r + 4;
    return { ...q, x: Math.sin(a) * d, z: Math.cos(a) * d, ry: a + Math.PI, px: Math.sin(a) * k, pz: Math.cos(a) * k };
  });
}

/** Ponto (x, z) de um lugar (+z = entrada) → mundo. */
export const noMundo = (q: { x: number; z: number; ry: number }, x: number, z: number): [number, number] => { const S = Math.sin(q.ry), C = Math.cos(q.ry); return [q.x + x * C + z * S, q.z - x * S + z * C]; };

/** Estação de patinete junto do portal, ao lado da passagem (no parquinho, do lado de fora, onde há espaço): [x, z, para onde olha], em coordenadas do lugar (+z = entrada). */
const ESTACOES: Partial<Record<ZonaId, [number, number, number]>> = { shopping: [-8.5, 23, Math.PI / 4], academia: [10.5, 10, -Math.PI / 4], parque: [13.5, 22, -Math.PI / 4], parquinho: [7, 12, 0], bairro: [10.5, 27, -Math.PI / 4] };
export function estacoesDasZonas(zonas: ZonaPlanta[]): Estacao[] {
  return zonas.flatMap(q => {
    const e = ESTACOES[q.id]; if (!e) return [];
    const [x, z, a] = e, ry = q.ry + a, [wx, wz] = noMundo(q, x, z);
    return [{ x: wx, z: wz, ry, px: wx + Math.sin(ry) * 2.2, pz: wz + Math.cos(ry) * 2.2 }];
  });
}

/* ---------- Treinos da academia ---------- */

export type TreinoId = 'esteira' | 'bicicleta' | 'supino' | 'halteres' | 'abdominal' | 'boxe';
/** reps = segundos de cada repetição, no ritmo da postura (avatar.ts); sem ele, o treino é por tempo e rende `ritmo` `unidade` por segundo. */
export type Treino = { id: TreinoId; nome: string; acao: string; cor: string; postura: Postura; dica: string; reps?: number; ritmo?: number; unidade?: string };
export const TREINOS: Treino[] = [
  { id: 'esteira', nome: 'Esteira', acao: 'Correr na esteira', cor: '#6fdc8c', postura: 'correr', dica: 'Passadas curtas, ombros soltos e olhar para a frente.', ritmo: 2.5, unidade: 'm' },
  { id: 'bicicleta', nome: 'Bicicleta', acao: 'Pedalar', cor: '#5ad2e6', postura: 'pedalar', dica: 'Pedale em ritmo constante e não prenda a respiração.', ritmo: 6, unidade: 'm' },
  { id: 'boxe', nome: 'Saco de boxe', acao: 'Treinar boxe', cor: '#ff7f8e', postura: 'boxe', dica: 'Um golpe de cada vez, e a mão volta para perto do rosto.', ritmo: 1.6, unidade: 'golpes' },
  { id: 'supino', nome: 'Banco de peito', acao: 'Deitar no banco', cor: '#e9b75f', postura: 'supino', dica: 'Desça os pesos devagar e solte o ar na subida.', reps: 3 },
  { id: 'halteres', nome: 'Halteres', acao: 'Pegar os halteres', cor: '#b99cff', postura: 'halteres', dica: 'Um braço por vez, sem balançar o tronco.', reps: 3 },
  { id: 'abdominal', nome: 'Abdominal', acao: 'Fazer abdominal', cor: '#ffd27a', postura: 'abdominal', dica: 'Suba com a força da barriga, não do pescoço.', reps: 3 },
];
export const SERIES = 3, DESCANSO = 20, REPETICOES = [8, 12, 15], MINUTOS = [1, 3, 5];

/* ---------- Brinquedos ---------- */

/** Onde está quem anda no brinquedo: pés em (x, y, z), olhando para `ry`, com o corpo inclinado `incl` (positivo = para a frente). */
export type Mov = { x: number; y: number; z: number; ry: number; incl: number };
/** Lugar que se mexe. `mov` recebe o relógio comum (s) e há quantos segundos a pessoa está nele: cada aparelho faz a mesma conta, e nada
 *  além do lugar escolhido passa pela rede. A pessoa aparece no `mov`, mas para a rede ela fica no ponto (x, z) do Lugar, que por isso é único.
 *  porta = de onde se entra; espera = segundos até dar para entrar (0 = já); dura = sai sozinho depois disso; segue = a câmera acompanha a direção. */
export type Brinquedo = { nome: string; acao: string; porta: { x: number; z: number }; alcance: number; mov: (t: number, dentro: number) => Mov; espera?: (t: number) => number; dura?: number; segue?: boolean };

/** Torre de queda: altura do carrinho no instante `t`. */
export const TORRE = { parada: 7, sobe: 7, topo: 2.5, alto: 18.5, freio: 4.2 };
const CAI = Math.sqrt((2 * (TORRE.alto - TORRE.freio)) / 9.8), FREIA = (2 * TORRE.freio) / (9.8 * CAI), CICLO = TORRE.parada + TORRE.sobe + TORRE.topo + CAI + FREIA;
export function torre(t: number): number {
  let c = t % CICLO;
  if (c < TORRE.parada) return 0;
  c -= TORRE.parada;
  if (c < TORRE.sobe) { const u = c / TORRE.sobe; return TORRE.alto * u * u * (3 - 2 * u); }
  c -= TORRE.sobe;
  if (c < TORRE.topo) return TORRE.alto;
  c -= TORRE.topo;
  if (c < CAI) return TORRE.alto - 4.9 * c * c;
  const u = Math.min(1, (c - CAI) / FREIA);
  return TORRE.freio * (1 - u) * (1 - u);
}
/** Dá para entrar enquanto está parada embaixo, menos no último segundo. */
export const esperaTorre = (t: number) => { const c = t % CICLO; return c < TORRE.parada - 1 ? 0 : Math.ceil(CICLO - c); };
