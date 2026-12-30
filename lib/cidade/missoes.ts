/* Miolim City — missões diárias: três por dia (um jogo, um lugar e uma ação), escolhidas pela data, sem sorteio nem servidor.
   O que a pessoa fez hoje vira uma marca em "cidade:missoes"; o pagamento fica na carteira (`receberMissao`, em convivencia.ts), e só
   quando ela toca em "Receber". Missão nova = entrada em LUGARES, ACOES ou `deJogo` + a marca correspondente em Cidade.tsx. */

import { CATEGORIES } from '@/lib/games';
import { ZONAS } from './lugares';

export const CHAVE_MISSOES = 'cidade:missoes';
/** Marcas do dia: "rua:<categoria>", "jogo:<id>", "inedito", "praca", "zona:<id>", "patinete", "brinquedo", "sentar", "gesto:<id>". */
export type Progresso = { dia: string; marcas: string[] };
/** conta = as marcas que valem para ela (cada marca diferente soma 1); meta = quantas faltam para terminar. */
export type Missao = { id: string; nome: string; meta: number; conta: (marca: string) => boolean };
/** ruas = categorias com jogo na cidade; inedito = ainda há jogo que a pessoa nunca abriu; patinete = dá para andar sem pagar. */
export type Contexto = { ruas: string[]; inedito: boolean; patinete: boolean };

const igual = (m: string) => (x: string) => x === m, comeca = (p: string) => (x: string) => x.startsWith(p);
type Opcao = Missao & { pode?: (c: Contexto) => boolean };

const INEDITO: Opcao = { id: 'inedito', nome: 'Abra em um estande um jogo que você nunca jogou', meta: 1, conta: igual('inedito'), pode: c => c.inedito };
const DOIS: Opcao = { id: 'dois', nome: 'Abra 2 jogos diferentes em estandes', meta: 2, conta: comeca('jogo:') };
/** Uma rua por dia, com as duas gerais no meio. */
const deJogo: Opcao[] = CATEGORIES.flatMap((c, i): Opcao[] => [
  { id: 'rua:' + c.id, nome: `Abra um jogo da rua ${c.name}`, meta: 1, conta: igual('rua:' + c.id), pode: x => x.ruas.includes(c.id) },
  ...(i % 4 === 1 ? [INEDITO] : i % 4 === 3 ? [DOIS] : []),
]);
const LUGARES: Opcao[] = [
  ...ZONAS.map((z): Opcao => ({ id: 'zona:' + z.id, nome: `Visite: ${z.nome}`, meta: 1, conta: igual('zona:' + z.id) })),
  { id: 'praca', nome: 'Passe pela praça da fonte', meta: 1, conta: igual('praca') },
];
const ACOES: Opcao[] = [
  { id: 'patinete', nome: 'Dê uma volta de patinete', meta: 1, conta: igual('patinete'), pode: c => c.patinete },
  { id: 'gestos', nome: 'Faça 3 gestos diferentes', meta: 3, conta: comeca('gesto:') },
  { id: 'brinquedo', nome: 'Ande em um brinquedo do parque ou do parquinho', meta: 1, conta: igual('brinquedo') },
  { id: 'sentar', nome: 'Sente-se em um banco, mesa ou pufe', meta: 1, conta: igual('sentar') },
];

/** As três de hoje. A que não dá para cumprir agora cede a vez à seguinte da lista, menos se já foi cumprida. */
export function missoesDoDia(dia: string, c: Contexto, marcas: string[]): Missao[] {
  const n = Math.floor(Date.parse(dia + 'T00:00:00Z') / 864e5) || 0;
  return [deJogo, LUGARES, ACOES].map(l => {
    for (let i = 0; i < l.length; i++) { const m = l[(n + i) % l.length]; if (!m.pode || m.pode(c) || feito(m, marcas) >= m.meta) return m; }
    return l.find(m => !m.pode)!;
  });
}
export const feito = (m: Missao, marcas: string[]) => Math.min(m.meta, marcas.filter(m.conta).length);

/** O que foi feito no dia pedido; de outro dia, nada. */
export function lerProgresso(v: unknown, dia: string): Progresso {
  const o = v as Partial<Progresso> | null;
  return { dia, marcas: o && typeof o === 'object' && o.dia === dia && Array.isArray(o.marcas) ? [...new Set(o.marcas.filter((x): x is string => typeof x === 'string'))].slice(0, 60) : [] };
}
