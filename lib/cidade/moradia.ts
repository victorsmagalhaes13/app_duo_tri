/* Miolim City — moradia e banco: casas e prédios à venda no Bairro Miolim, o que cabe em cada um (itens, acessórios do avatar e um cofre
   com limite) e a conta no banco, mexida só nos caixas eletrônicos. Tudo fica dentro da carteira ("cidade:carteira", convivencia.ts), para
   compra, depósito e saque mudarem num passo só. O mesmo imóvel pode ser de várias pessoas: cada uma vê e abre só o seu.
   O desenho 3D está em moradia3d.ts e as telas em CidadeMoradia.tsx. Imóvel novo = entrada em IMOVEIS e VAGAS + desenho em `fazBairro`. */

import { OPCOES, type Avatar } from './avatar';
import { ITENS, MORDIDAS, TETO, itemOk, type Carteira, type ItemId } from './convivencia';
import { noMundo, type ZonaPlanta } from './lugares';

export type ImovelId = 'casinha' | 'sobrado' | 'mansao' | 'predinho' | 'residencial' | 'torre';
/** espacos = quantos itens e acessórios cabem, somados; cofre = até quantos miocoins ficam guardados ali. */
export type Imovel = { id: ImovelId; nome: string; tipo: 'casa' | 'predio'; cor: string; preco: number; espacos: number; cofre: number; desc: string };
export const IMOVEIS: Imovel[] = [
  { id: 'casinha', nome: 'Casinha', tipo: 'casa', cor: '#ff7f8e', preco: 250, espacos: 8, cofre: 300, desc: 'Pequena e aconchegante, boa para começar.' },
  { id: 'sobrado', nome: 'Sobrado', tipo: 'casa', cor: '#5ad2e6', preco: 600, espacos: 14, cofre: 800, desc: 'Dois andares com varanda.' },
  { id: 'mansao', nome: 'Casa com piscina', tipo: 'casa', cor: '#e9b75f', preco: 1400, espacos: 24, cofre: 2000, desc: 'Casa ampla, com piscina na frente.' },
  { id: 'predinho', nome: 'Prédio Jardim', tipo: 'predio', cor: '#6fdc8c', preco: 1000, espacos: 18, cofre: 1500, desc: 'Quatro andares e varandas floridas.' },
  { id: 'residencial', nome: 'Edifício Aurora', tipo: 'predio', cor: '#b99cff', preco: 2200, espacos: 32, cofre: 4000, desc: 'Sete andares com terraço.' },
  { id: 'torre', nome: 'Torre Horizonte', tipo: 'predio', cor: '#7fa8ff', preco: 4500, espacos: 48, cofre: 9000, desc: 'O prédio mais alto do bairro.' },
];
export const imovel = (id: ImovelId) => IMOVEIS.find(i => i.id === id)!;

/** Acessório tirado do avatar, com a cor que tinha. */
export type CampoAcessorio = 'cabeca' | 'oculos' | 'costas';
export type Acessorio = { campo: CampoAcessorio; id: string; cor: string };
export const CAMPOS_ACESSORIO: CampoAcessorio[] = ['cabeca', 'oculos', 'costas'];
const NOME_OCULOS: Record<string, string> = { redondo: 'Óculos redondos', escuro: 'Óculos escuros' };
export const nomeAcessorio = (a: { campo: CampoAcessorio; id: string }) => (a.campo === 'oculos' && NOME_OCULOS[a.id]) || (OPCOES[a.campo] as [string, string][]).find(o => o[0] === a.id)?.[1] || '';
/** usos = mordidas já dadas no lanche guardado. */
export type Guardado = { id: ItemId; usos: number };
export type Casa = { itens: Guardado[]; acessorios: Acessorio[]; cofre: number };
export type Imoveis = Partial<Record<ImovelId, Casa>>;

export const TETO_BANCO = 999_999;
const inteiro = (v: unknown, max: number) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.floor(Number(v)))) : 0);
const lista = (v: unknown) => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []) as Record<string, unknown>[];
export const lerBanco = (v: unknown) => inteiro(v, TETO_BANCO);
export function lerImoveis(v: unknown): Imoveis {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, r: Imoveis = {};
  for (const i of IMOVEIS) {
    const c = o[i.id] as Partial<Record<keyof Casa, unknown>> | undefined;
    if (!c || typeof c !== 'object') continue;
    const itens = lista(c.itens).flatMap((x): Guardado[] => { const id = itemOk(x.id); return id && guardavel(id) ? [{ id, usos: ITENS[id].come ? inteiro(x.usos, MORDIDAS - 1) : 0 }] : []; }).slice(0, i.espacos);
    const acessorios = lista(c.acessorios).flatMap((x): Acessorio[] => { const a = x as Acessorio; return CAMPOS_ACESSORIO.includes(a.campo) && a.id !== 'nada' && nomeAcessorio(a) ? [{ campo: a.campo, id: a.id, cor: String(a.cor).slice(0, 7) }] : []; }).slice(0, i.espacos - itens.length);
    r[i.id] = { itens, acessorios, cofre: inteiro(c.cofre, i.cofre) };
  }
  return r;
}

/* ---------- Banco ---------- */
/** Quanto dá para depositar e sacar agora (a carteira também tem teto). */
export const maxDeposito = (c: Carteira) => Math.min(c.saldo, TETO_BANCO - c.banco);
export const maxSaque = (c: Carteira) => Math.min(c.banco, TETO - c.saldo);
const valido = (n: number, max: number) => Number.isInteger(n) && n > 0 && n <= max;
export const depositar = (c: Carteira, n: number): Carteira | null => (valido(n, maxDeposito(c)) ? { ...c, saldo: c.saldo - n, banco: c.banco + n } : null);
export const sacar = (c: Carteira, n: number): Carteira | null => (valido(n, maxSaque(c)) ? { ...c, saldo: c.saldo + n, banco: c.banco - n } : null);

/* ---------- Imóveis ---------- */
/** Paga com o que está na carteira e, se faltar, com a conta do banco. null = já é seu ou não há moedas. */
export function comprarImovel(c: Carteira, id: ImovelId): Carteira | null {
  const p = imovel(id).preco, daMao = Math.min(c.saldo, p);
  if (c.imoveis[id] || c.saldo + c.banco < p) return null;
  return { ...c, saldo: c.saldo - daMao, banco: c.banco - (p - daMao), imoveis: { ...c.imoveis, [id]: { itens: [], acessorios: [], cofre: 0 } } };
}
export const ocupados = (k: Casa) => k.itens.length + k.acessorios.length;
export const temEspaco = (id: ImovelId, k: Casa) => ocupados(k) < imovel(id).espacos;
export const noCofre = (c: Carteira) => Object.values(c.imoveis).reduce((s, k) => s + (k?.cofre || 0), 0);
const muda = (c: Carteira, id: ImovelId, k: Casa, resto: Partial<Carteira> = {}): Carteira => ({ ...c, ...resto, imoveis: { ...c.imoveis, [id]: k } });

export const maxGuardar = (c: Carteira, id: ImovelId) => Math.min(c.saldo, imovel(id).cofre - (c.imoveis[id]?.cofre || 0));
export const maxPegar = (c: Carteira, id: ImovelId) => Math.min(c.imoveis[id]?.cofre || 0, TETO - c.saldo);
export function guardarNoCofre(c: Carteira, id: ImovelId, n: number): Carteira | null {
  const k = c.imoveis[id];
  return k && valido(n, maxGuardar(c, id)) ? muda(c, id, { ...k, cofre: k.cofre + n }, { saldo: c.saldo - n }) : null;
}
export function pegarDoCofre(c: Carteira, id: ImovelId, n: number): Carteira | null {
  const k = c.imoveis[id];
  return k && valido(n, maxPegar(c, id)) ? muda(c, id, { ...k, cofre: k.cofre - n }, { saldo: c.saldo + n }) : null;
}

/** Raridade, celular e item emprestado não vão para o baú: a pessoa já os tem sempre à disposição. */
export const guardavel = (i: ItemId) => !ITENS[i].raro && !ITENS[i].unico && !ITENS[i].emprestado;
/** Guarda no baú o que está na mão. */
export function guardarItem(c: Carteira, id: ImovelId): Carteira | null {
  const k = c.imoveis[id];
  return k && c.mao && guardavel(c.mao) && temEspaco(id, k) ? muda(c, id, { ...k, itens: [...k.itens, { id: c.mao, usos: c.usos }] }, { mao: null, usos: 0 }) : null;
}
/** Pega o item `n` do baú; o que estava na mão entra no lugar dele. */
export function pegarItem(c: Carteira, id: ImovelId, n: number): Carteira | null {
  const k = c.imoveis[id], x = k?.itens[n];
  if (!k || !x) return null;
  const itens = k.itens.filter((_, i) => i !== n);
  if (c.mao && guardavel(c.mao)) itens.splice(n, 0, { id: c.mao, usos: c.usos });
  return muda(c, id, { ...k, itens }, { mao: x.id, usos: x.usos });
}

/** Tira o acessório do avatar e guarda. */
export function guardarAcessorio(c: Carteira, id: ImovelId, a: Avatar, campo: CampoAcessorio): { c: Carteira; a: Avatar } | null {
  const k = c.imoveis[id];
  return k && a[campo] !== 'nada' && temEspaco(id, k) ? { c: muda(c, id, { ...k, acessorios: [...k.acessorios, { campo, id: a[campo], cor: a.corExtra }] }), a: { ...a, [campo]: 'nada' } } : null;
}
/** Veste o acessório `n`; o que a pessoa usava no mesmo lugar entra no armário. A cor é uma só para todos os acessórios, então a guardada
 *  só volta se não há outro em uso. */
export function usarAcessorio(c: Carteira, id: ImovelId, a: Avatar, n: number): { c: Carteira; a: Avatar } | null {
  const k = c.imoveis[id], x = k?.acessorios[n];
  if (!k || !x) return null;
  const acessorios = k.acessorios.filter((_, i) => i !== n), so = CAMPOS_ACESSORIO.every(f => f === x.campo || a[f] === 'nada');
  if (a[x.campo] !== 'nada') acessorios.splice(n, 0, { campo: x.campo, id: a[x.campo], cor: a.corExtra });
  return { c: muda(c, id, { ...k, acessorios }), a: { ...a, [x.campo]: x.id, corExtra: so ? x.cor : a.corExtra } };
}

/* ---------- Onde ficam ---------- */
/** No bairro, em coordenadas do lugar (+z = entrada): [x, z, para onde a porta olha, metros do centro até quem está na porta]. */
export const VAGAS: Record<ImovelId, [number, number, number, number]> = {
  casinha: [-17, 17, Math.PI / 2, 4.9], sobrado: [-18, 4, Math.PI / 2, 5.4], mansao: [-19, -11, Math.PI / 2, 5.4],
  predinho: [18, 3.5, -Math.PI / 2, 5.9], residencial: [18, -10.5, -Math.PI / 2, 5.9], torre: [0, -27, 0, 6.4],
};
/** Agência do banco: centro e para onde olha. */
export const AGENCIA: [number, number, number] = [18, 17.5, -Math.PI / 2];
export type ImovelMundo = { imovel: Imovel; x: number; z: number; px: number; pz: number; ry: number };
export function imoveisDoBairro(zonas: ZonaPlanta[]): ImovelMundo[] {
  const q = zonas.find(z => z.id === 'bairro');
  return q ? IMOVEIS.map(i => { const [x, z, a, d] = VAGAS[i.id], [wx, wz] = noMundo(q, x, z), [px, pz] = noMundo(q, x + Math.sin(a) * d, z + Math.cos(a) * d); return { imovel: i, x: wx, z: wz, px, pz, ry: q.ry + a }; }) : [];
}

/** Caixa eletrônico: de costas para (x, z), com quem usa em (px, pz). */
export type Caixa = { nome: string; x: number; z: number; ry: number; px: number; pz: number };
const caixaEm = (nome: string, x: number, z: number, ry: number): Caixa => ({ nome, x, z, ry, px: x + Math.sin(ry) * 1.7, pz: z + Math.cos(ry) * 1.7 });
const [ax, az, aa] = AGENCIA;
/** [zona, nome, x, z, para onde olha]. */
const NAS_ZONAS: [ZonaPlanta['id'], string, number, number, number][] = [
  ['bairro', 'Banco Miolim', ax - 3.9, az - 3.1, aa], ['bairro', 'Banco Miolim 2', ax - 3.9, az + 3.1, aa], ['shopping', 'Shopping', 8.5, 23, -Math.PI / 4], ['parque', 'Parque de Diversões', 0, -8.5, 0],
];
/** Todos os caixas: na praça (nos ângulos `praca`), na entrada da vila e nos lugares grandes. */
export function espalharCaixas(praca: number[], vila: { x: number; z: number; ry: number }, zonas: ZonaPlanta[]): Caixa[] {
  const [vx, vz] = noMundo(vila, 10, 23);
  return [
    ...praca.map((a, i) => caixaEm(i ? `Praça da fonte ${i + 1}` : 'Praça da fonte', Math.sin(a) * 23, Math.cos(a) * 23, a + Math.PI)),
    caixaEm('Convivência', vx, vz, vila.ry + Math.PI + 0.52),
    ...NAS_ZONAS.flatMap(([id, nome, x, z, a]) => { const q = zonas.find(v => v.id === id); if (!q) return []; const [wx, wz] = noMundo(q, x, z); return [caixaEm(nome, wx, wz, q.ry + a)]; }),
  ];
}
