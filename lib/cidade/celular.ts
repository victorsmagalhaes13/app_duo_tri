/* Miolim City — celular: agenda e mensagens (as ligações ficam em ligacao.ts).
   O número é o do passaporte da conta (Salao.conta.passaporte, gerado no login por conta.js): só acha alguém quem tem o número.
   Mensagens: cidade_celular/{uid}/mensagens/{id}, a caixa de cada conta. Quem envia grava a mesma mensagem nas duas caixas, então
   ela espera por quem está fora; cada um apaga só a sua cópia. Ligação que ninguém atendeu vira uma mensagem "perdida".
   Agenda em Salao.store "cidade:agenda" e até onde cada conversa foi lida em "cidade:lidas" (as duas vão para a conta).
   Bloqueio (cidade:bloqueios): a conversa some e o que a pessoa mandar não aparece, sem ela saber. */

import type { Bloqueios } from './contato';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type NuvemCelular = {
  ler: (c: string, tk?: string) => Promise<Record<string, any> | null>;
  escrita: (c: string, d: object, o?: { agora?: string[] }) => unknown;
  apagar: (c: string) => unknown;
  gravar: (e: unknown[], tk?: string) => Promise<any[][]>;
  consultar: (pai: string, q: object, tk?: string) => Promise<{ id: string; dados: Record<string, any> }[]>;
};

/* ---------- Número ---------- */
export const DIGITOS = 8;
/** Só os algarismos do que foi digitado. */
export const soNumero = (s: string) => s.replace(/\D/g, '').slice(0, DIGITOS);
/** 12345678 → 1234-5678 */
export const fmtNumero = (n: string) => (n.length > 4 ? n.slice(0, 4) + '-' + n.slice(4) : n);

/** Quem você pode chamar: a conta e o número com que você a encontra. */
export type Alvo = { uid: string; nome: string; numero: string };

/** De quem é o número (null = de ninguém). */
export async function procurarNumero(n: NuvemCelular, tk: string, numero: string): Promise<Alvo | null> {
  if (!/^[1-9]\d{7}$/.test(numero)) return null;
  const d = await n.ler('passaportes/' + numero, tk);
  return d && typeof d.uid === 'string' ? { uid: d.uid, nome: String(d.apelido || 'Jogador').slice(0, 24), numero } : null;
}

/* ---------- Agenda ---------- */
export const CHAVE_AGENDA = 'cidade:agenda', CHAVE_LIDAS = 'cidade:lidas';
export const MAX_AGENDA = 200;
/** em = quando o número foi gravado (ms): mensagem mais nova vinda de outro número da mesma pessoa atualiza a agenda. */
export type Agenda = Record<string, { nome: string; numero: string; em: number }>;
/** Hora (ms) da última mensagem lida de cada pessoa. */
export type Lidas = Record<string, number>;

const entradas = (v: unknown) => Object.entries((v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, any>);
export function validaAgenda(v: unknown): Agenda {
  return Object.fromEntries(entradas(v).filter(([, c]) => c && /^\d{8}$/.test(c.numero)).map(([uid, c]) => [uid, { nome: String(c.nome || 'Jogador').slice(0, 24), numero: String(c.numero), em: Number(c.em) || 0 }] as const).slice(0, MAX_AGENDA));
}
export function validaLidas(v: unknown): Lidas {
  return Object.fromEntries(entradas(v).filter(([, t]) => Number.isFinite(t)).sort((a, b) => b[1] - a[1]).slice(0, 300));
}

/* ---------- Ajustes do aparelho ---------- */
export const CHAVE_AJUSTES = 'cidade:celular';
/** Papéis de parede: o desenho de cada um é .cid-fundo-<id>, em cidade.css. */
export const FUNDOS = [['entardecer', 'Entardecer'], ['noite', 'Noite'], ['mar', 'Mar'], ['mata', 'Mata'], ['doce', 'Doce']] as const;
export type FundoId = (typeof FUNDOS)[number][0];
/** silencioso = mensagens e ligações chegam sem som. */
export type Ajustes = { fundo: FundoId; silencioso: boolean };
export function validaAjustes(v: unknown): Ajustes {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Ajustes>;
  return { fundo: FUNDOS.find(([id]) => id === o.fundo)?.[0] || 'entardecer', silencioso: o.silencioso === true };
}

/* ---------- Mensagens ---------- */
export const MAX_MENSAGEM = 300;
/** Mensagens guardadas na tela: as mais recentes. */
const MAX_LISTA = 200;
/** Uma gravação pode aparecer na consulta um pouco depois de outra mais nova: cada leitura volta este tanto. */
const FOLGA_MS = 5000;
export type Mensagem = { id: string; de: string; para: string; nome: string; nomePara: string; num: string; numPara: string; tipo: 'texto' | 'perdida'; texto: string; quando: number };

const caixa = (uid: string) => 'cidade_celular/' + uid;
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => (b % 36).toString(36)).join('');
const deBanco = (x: { id: string; dados: Record<string, any> }): Mensagem => ({
  id: x.id, de: String(x.dados.de), para: String(x.dados.para), nome: String(x.dados.nome || 'Jogador'), nomePara: String(x.dados.nomePara || ''), num: String(x.dados.num || ''), numPara: String(x.dados.numPara || ''),
  tipo: x.dados.tipo === 'perdida' ? 'perdida' : 'texto', texto: String(x.dados.texto || ''), quando: Date.parse(String(x.dados.criado)) || 0,
});

/** As últimas mensagens da caixa, ou só as que chegaram depois de `desde` (ms). */
export async function lerMensagens(n: NuvemCelular, tk: string, uid: string, desde = 0, limite = MAX_LISTA): Promise<Mensagem[]> {
  const campo = { fieldPath: 'criado' };
  const l = await n.consultar(caixa(uid), {
    from: [{ collectionId: 'mensagens' }], orderBy: [{ field: campo, direction: 'DESCENDING' }], limit: limite,
    ...(desde ? { where: { fieldFilter: { field: campo, op: 'GREATER_THAN', value: { timestampValue: new Date(desde - FOLGA_MS).toISOString() } } } } : {}),
  }, tk);
  return l.map(deBanco);
}
/** Junta sem repetir, da mais antiga para a mais nova. Sem novidade devolve a mesma lista. */
export function juntarMensagens(a: Mensagem[], novas: Mensagem[]): Mensagem[] {
  const tem = new Set(a.map(m => m.id)), l = novas.filter(m => !tem.has(m.id));
  return l.length ? [...a, ...l].sort((x, y) => x.quando - y.quando).slice(-MAX_LISTA) : a;
}

/** Envia para as duas caixas numa gravação só. `eu.nome` é o apelido que está no passaporte. */
export async function enviarMensagem(n: NuvemCelular, tk: string, eu: Alvo, para: Alvo, tipo: Mensagem['tipo'], texto: string): Promise<Mensagem> {
  const id = novoId(), d = { de: eu.uid, para: para.uid, nome: eu.nome, nomePara: para.nome.slice(0, 24), num: eu.numero, numPara: para.numero, tipo, texto };
  const r = await n.gravar([para.uid, eu.uid].map(u => n.escrita(`${caixa(u)}/mensagens/${id}`, d, { agora: ['criado'] })), tk);
  return { ...d, id, quando: Date.parse(String(r?.[0]?.[0])) || Date.now() };
}
export async function apagarMensagens(n: NuvemCelular, tk: string, uid: string, ids: string[]) {
  for (let i = 0; i < ids.length; i += 300) await n.gravar(ids.slice(i, i + 300).map(id => n.apagar(`${caixa(uid)}/mensagens/${id}`)), tk);
}
/** Apaga da sua caixa tudo o que trocou com a pessoa. Ela continua com a cópia dela. */
export async function apagarConversa(n: NuvemCelular, tk: string, uid: string, outro: string) {
  for (const campo of ['de', 'para'])
    for (;;) {
      const l = await n.consultar(caixa(uid), { from: [{ collectionId: 'mensagens' }], limit: 300, where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: { stringValue: outro } } } }, tk);
      if (!l.length) break;
      await apagarMensagens(n, tk, uid, l.map(x => x.id));
    }
}

/* ---------- Conversas ---------- */
export type Conversa = Alvo & { mensagens: Mensagem[]; novas: number; salvo: boolean };
const barrada = (m: Mensagem, b: Bloqueios) => !!(m.tipo === 'perdida' ? b[m.de]?.voz : b[m.de]?.chat);
export const permitidas = (l: Mensagem[], b: Bloqueios) => l.filter(m => !barrada(m, b));

/** Agrupa por pessoa, da conversa mais recente para a mais antiga, com o número mais atual que se conhece dela. */
export function conversas(uid: string, l: Mensagem[], agenda: Agenda, lidas: Lidas): Conversa[] {
  const m = new Map<string, Conversa>();
  for (const x of l) {
    const meu = x.de === uid, outro = meu ? x.para : x.de, salvo = agenda[outro];
    let c = m.get(outro);
    if (!c) m.set(outro, (c = { uid: outro, nome: salvo?.nome || '', numero: salvo?.numero || '', mensagens: [], novas: 0, salvo: !!salvo }));
    c.mensagens.push(x);
    if (!salvo) c.numero = meu ? x.numPara : x.num;
    else if (!meu && x.quando > salvo.em) c.numero = x.num;
    if (!salvo) { if (!meu) c.nome = x.nome; else if (!c.nome) c.nome = x.nomePara || 'Jogador'; }
    if (!meu && x.quando > (lidas[outro] || 0)) c.novas++;
  }
  return [...m.values()].sort((a, b) => b.mensagens[b.mensagens.length - 1].quando - a.mensagens[a.mensagens.length - 1].quando);
}
/** Quantas mensagens recebidas ainda não foram lidas. */
export const naoLidas = (uid: string, l: Mensagem[], lidas: Lidas) => l.filter(m => m.de !== uid && m.quando > (lidas[m.de] || 0)).length;
