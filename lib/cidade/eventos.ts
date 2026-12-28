/* Miolim City — eventos: salas de competição criadas pelo admin (aba "Miolim City" do painel) na rua "Eventos" da cidade.
   Todo evento é jogador contra jogador. Quem procura adversário entra na sala de espera; os dois mais antigos dela formam uma partida e
   abrem o jogo ao mesmo tempo; quem vence soma 1 vitória, e o placar é por vitórias. Há dois formatos, conforme o jogo:
     direto  um contra o outro na mesma partida, por turnos (DIRETOS; os lances vão por Salao.evento.partida(), em salao.js)
     duelo   os dois jogam ao mesmo tempo por DUELO_MIN minutos e vence a melhor pontuação (DUELOS)
   Os eventos ficam em plataforma/cidade (campo eventos: { id: Evento }), então chegam junto com o controle do mundo.
   No Firestore, dentro de cidade_eventos/{evento}: fila/{uid} (sala de espera), partidas/{id} e competidores/{uid} (placar:
   valor = vitórias, 0 = ainda não venceu). A partida em si é conduzida por public/shared/evento.js, dentro do jogo. */
import { GAMES, RANKINGS, type Game } from '@/lib/games';
import { salao, storeGet, storeSet } from '@/lib/store';

export type Evento = {
  id: string;
  nome: string;
  jogo: string;
  /** "<jogo>:direto" ou, no duelo, a chave do recorde que vale (ex.: "pinball:recorde"). As regras do banco leem o formato daqui. */
  chave: string;
  descricao: string;
  premio: string;
  /** Início e fim em ms. */
  inicio: number;
  fim: number;
  /** Fora da cidade e sem receber placar (o painel marca antes de apagar o evento). */
  cancelado: boolean;
  /** Jogador contra jogador. Evento guardado sem isto é do formato antigo (cada um por si) e não aparece mais na cidade. */
  pvp: boolean;
};
export type Eventos = Record<string, Evento>;
export type EstadoEvento = 'futuro' | 'vivo' | 'fim';

export const MAX_EVENTOS = 20;
/** Salas na rua dos eventos. */
export const SALAS = 6;
export const TEXTO_MAX = { nome: 40, descricao: 200, premio: 80 } as const;
/** Quanto tempo o resultado fica na cidade depois do fim. */
const RESULTADO_MS = 24 * 3_600_000;

/** Tempos usados também em public/shared/evento.js e nas regras do banco: mudou aqui, mude lá. */
export const DUELO_MIN = 8, LANCE_S = 120;

/** Jogos com partida pela rede: usam Salao.evento.partida(). */
const DIRETOS = new Set(['xadrez', 'dama', 'sinuca', 'memoria']);
/** Jogos de recorde com partida curta, em que ninguém larga na frente. Texto = o modo que vale, quando há mais de um. */
const DUELOS: Record<string, string> = {
  pinball: '', serpentes: '', 'pulo-do-gato': '', 'cuca-maluca': '', paciencia: '',
  parkour: 'Vale a corrida normal, não o desafio do dia.', 'fatia-tropical': 'Vale o modo Clássico.', 'bolinha-de-papel': 'Vale o modo 3 vidas.',
  docinhos: 'Vale o modo Contra o relógio.', 'olha-o-chinelo': 'Vale o modo Sem parar.', 'quem-sou-eu': 'Vale o modo Pistas.',
};
export type Formato = 'direto' | 'duelo';
export const formatoDoJogo = (jogo: string): Formato | null => (DIRETOS.has(jogo) ? 'direto' : jogo in DUELOS ? 'duelo' : null);
export const NOME_FORMATO: Record<Formato, string> = { direto: 'Frente a frente', duelo: 'Duelo de pontos' };
export const aceitaEvento = (g: Game) => !!formatoDoJogo(g.id);
export const chaveDoJogo = (jogo: string) => (DIRETOS.has(jogo) ? jogo + ':direto' : jogo in DUELOS ? RANKINGS.find(r => r.id === jogo)?.key || '' : '');

const menorVence = (chave: string) => /:melhor$/.test(chave);
/** Como é a partida, em uma ou duas frases. */
export function comoVence(e: Pick<Evento, 'jogo' | 'chave'>): string {
  if (/:direto$/.test(e.chave)) return `Os dois jogam a mesma partida, com até ${LANCE_S / 60} minutos por lance.`;
  return `Os dois jogam ao mesmo tempo por ${DUELO_MIN} minutos. Vence ${menorVence(e.chave) ? 'o menor tempo' : 'a maior pontuação em uma partida terminada'}. ${DUELOS[e.jogo] || ''}`.trim();
}
export const fmtVitorias = (v: number) => (v === 1 ? '1 vitória' : `${v} vitórias`);
export function validaEventos(v: unknown): Eventos {
  const r: Eventos = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return r;
  const t = (x: unknown, n: number) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
  for (const [id, x] of Object.entries(v as Record<string, Partial<Evento> | null>)) {
    if (!x || !/^[a-z0-9]{4,24}$/.test(id)) continue;
    const inicio = Math.round(Number(x.inicio)), fim = Math.round(Number(x.fim));
    if (!(inicio > 0) || !(fim > inicio) || typeof x.jogo !== 'string' || typeof x.chave !== 'string') continue;
    r[id] = { id, nome: t(x.nome, TEXTO_MAX.nome) || 'Evento', jogo: x.jogo, chave: x.chave, descricao: t(x.descricao, TEXTO_MAX.descricao), premio: t(x.premio, TEXTO_MAX.premio), inicio, fim, cancelado: x.cancelado === true, pvp: x.pvp === true };
  }
  return r;
}

export const estadoEvento = (e: Evento, agora: number): EstadoEvento => (agora < e.inicio ? 'futuro' : agora < e.fim ? 'vivo' : 'fim');

/** Eventos com sala na cidade: ao vivo, depois os próximos, depois os encerrados há menos de 24 h. */
export function eventosNaCidade(evs: Eventos, noSite: Set<string>, agora: number): { e: Evento; estado: EstadoEvento }[] {
  const ordem = { vivo: 0, futuro: 1, fim: 2 };
  return Object.values(evs)
    .filter(e => e.pvp && !e.cancelado && noSite.has(e.jogo) && agora < e.fim + RESULTADO_MS)
    .map(e => ({ e, estado: estadoEvento(e, agora) }))
    .sort((a, b) => ordem[a.estado] - ordem[b.estado] || (a.estado === 'fim' ? b.e.fim - a.e.fim : a.e.inicio - b.e.inicio) || a.e.id.localeCompare(b.e.id))
    .slice(0, SALAS);
}

/* ---------- Textos de horário ---------- */
export const dataHora = (t: number) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
export function falta(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600), m = Math.floor(s / 60), p = (n: number) => String(n).padStart(2, '0');
  if (d) return `${d} ${d > 1 ? 'dias' : 'dia'} e ${h % 24} h`;
  return h ? `${h}:${p(m % 60)}:${p(s % 60)}` : `${m}:${p(s % 60)}`;
}
export function quando(e: Evento, agora: number): string {
  const estado = estadoEvento(e, agora);
  return estado === 'futuro' ? `Começa em ${falta(e.inicio - agora)}` : estado === 'vivo' ? `Termina em ${falta(e.fim - agora)}` : 'Encerrado';
}

/* ---------- Placar ---------- */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Nuvem = {
  ler: (c: string, tk?: string) => Promise<Record<string, any> | null>;
  escrita: (c: string, d: object, o?: { mesclar?: boolean; agora?: string[] }) => any;
  apagar: (c: string) => any;
  gravar: (e: any[], tk?: string) => Promise<any>;
  consultar: (pai: string, q: object, tk?: string) => Promise<{ id: string; dados: Record<string, any> }[]>;
  contar: (pai: string, q: object, tk?: string) => Promise<number>;
};
export type LinhaPlacar = { uid: string; posicao: number; apelido: string; valor: number };
export type Placar = { linhas: LinhaPlacar[]; total: number; eu: LinhaPlacar | null; /** Pessoas na sala de espera agora. */ esperando: number };

export const SUBCOLECOES = ['competidores', 'fila', 'partidas'] as const;
const COLECAO = [{ collectionId: 'competidores' }];
export const paiEvento = (id: string) => 'cidade_eventos/' + id;
export const docCompetidor = (id: string, uid: string) => `${paiEvento(id)}/competidores/${uid}`;
const docFila = (id: string, uid: string) => `${paiEvento(id)}/fila/${uid}`;
const docPartida = (id: string, partida: string) => `${paiEvento(id)}/partidas/${partida}`;
const compara = (op: string, v: number) => ({ fieldFilter: { field: { fieldPath: 'valor' }, op, value: { integerValue: String(v) } } });
/** Quem parou de dar sinal há mais que isto saiu da sala de espera (as regras aceitam até 60 s). */
const ESPERA_MS = 45_000;
const naEspera = (agora: number) => ({ from: [{ collectionId: 'fila' }], where: { fieldFilter: { field: { fieldPath: 'visto' }, op: 'GREATER_THAN', value: { timestampValue: new Date(agora - ESPERA_MS).toISOString() } } }, limit: 60 });

/** Mais vitoriosos do evento e, com `uid`, a posição dessa pessoa. Quem entrou e não venceu conta só no total. */
export async function lerPlacar(n: Nuvem, tk: string, e: Evento, uid = '', limite = 20, agora = Date.now()): Promise<Placar> {
  const pai = paiEvento(e.id);
  const [top, total, espera] = await Promise.all([
    n.consultar(pai, { from: COLECAO, where: compara('GREATER_THAN', 0), orderBy: [{ field: { fieldPath: 'valor' }, direction: 'DESCENDING' }], limit: limite }, tk),
    n.contar(pai, { from: COLECAO }, tk),
    estadoEvento(e, agora) === 'vivo' ? n.consultar(pai, naEspera(agora), tk) : [],
  ]);
  const linhas: LinhaPlacar[] = [];
  top.forEach((d, i) => {
    const valor = Number(d.dados.valor) || 0, antes = linhas[i - 1];
    linhas.push({ uid: d.id, posicao: antes && antes.valor === valor ? antes.posicao : i + 1, apelido: String(d.dados.apelido || 'Jogador').slice(0, 24), valor });
  });
  let eu = linhas.find(l => l.uid === uid) || null;
  if (uid && !eu && top.length === limite) {
    const meu = await n.ler(docCompetidor(e.id, uid), tk), valor = Number(meu?.valor) || 0;
    if (valor > 0) eu = { uid, posicao: (await n.contar(pai, { from: COLECAO, where: compara('GREATER_THAN', valor) }, tk)) + 1, apelido: String(meu?.apelido || ''), valor };
  }
  return { linhas, total, eu, esperando: espera.filter(d => !d.dados.partida).length };
}

/* ---------- Sala de espera ---------- */
const MEUS = 'cidade:eventos';
const codigo = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => (b % 36).toString(36)).join('');

/** Entra na sala de espera do evento (e no placar, com 0 vitórias, na primeira vez). */
export async function entrarNaEspera(n: Nuvem, tk: string, e: Evento, uid: string, apelido: string): Promise<void> {
  // Lista dos eventos de que participou: a exclusão da conta apaga os dados de cada um (conta.js).
  const meus = storeGet<string[]>(MEUS, []);
  if (!Array.isArray(meus) || !meus.includes(e.id)) {
    const l = [...(Array.isArray(meus) ? meus : []), e.id].slice(-200), s = salao()?.store;
    if (s) s.set(MEUS, l); else storeSet(MEUS, l);
  }
  const nome = apelido.slice(0, 24), meu = await n.ler(docCompetidor(e.id, uid), tk), escritas = [n.escrita(docFila(e.id, uid), { apelido: nome, partida: '' }, { agora: ['desde', 'visto'] })];
  if (!meu || meu.apelido !== nome) escritas.push(n.escrita(docCompetidor(e.id, uid), { apelido: nome, valor: Number(meu?.valor) || 0, partida: String(meu?.partida || '') }, { agora: ['atualizado'] }));
  await n.gravar(escritas, tk);
}
export const sairDaEspera = (n: Nuvem, tk: string, e: Evento, uid: string) => n.gravar([n.apagar(docFila(e.id, uid))], tk);
export const sinalNaEspera = (n: Nuvem, tk: string, e: Evento, uid: string) => n.gravar([n.escrita(docFila(e.id, uid), {}, { mesclar: true, agora: ['visto'] })], tk);

export type Espera = { pessoas: { uid: string; apelido: string }[]; /** Id da partida, quando o par já foi formado. */ partida: string };
/** Uma volta da procura. A fila anda por ordem de chegada, de dois em dois: em cada par, o mais antigo cria a partida. */
export async function procurar(n: Nuvem, tk: string, e: Evento, uid: string, agora: number): Promise<Espera> {
  const pai = paiEvento(e.id), l = (await n.consultar(pai, naEspera(agora), tk)).map(x => ({ uid: x.id, apelido: String(x.dados.apelido || 'Jogador').slice(0, 24), partida: String(x.dados.partida || ''), desde: Date.parse(x.dados.desde) || 0 }));
  const minha = l.find(x => x.uid === uid)?.partida ?? String((await n.ler(docFila(e.id, uid), tk))?.partida || '');
  const livres = l.filter(x => !x.partida).sort((a, b) => a.desde - b.desde || a.uid.localeCompare(b.uid)), pessoas = livres.map(x => ({ uid: x.uid, apelido: x.apelido }));
  if (minha) return { pessoas, partida: minha };
  const i = livres.findIndex(x => x.uid === uid), rival = i >= 0 && i % 2 === 0 ? livres[i + 1] : null;
  if (!rival) return { pessoas, partida: '' };
  const id = codigo(), semente = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
  try {
    await n.gravar([
      n.escrita(docPartida(e.id, id), {
        a: uid, b: rival.uid, nomeA: livres[i].apelido, nomeB: rival.apelido, semente, vez: semente % 2 ? 'b' : 'a', lances: [], pontosA: 0, pontosB: 0, fimA: false, fimB: false, empateA: false, empateB: false,
        vencedor: '', motivo: '', creditado: false,
      }, { agora: ['criado'] }),
      ...[uid, rival.uid].map(u => n.escrita(docFila(e.id, u), { partida: id }, { mesclar: true })),
    ], tk);
    return { pessoas, partida: id };
  } catch (err) {
    // Alguém foi chamado para outra partida (ou saiu) no mesmo instante: a próxima volta mostra.
    if (['PERMISSION_DENIED', 'ABORTED', 'NOT_FOUND', 'FAILED_PRECONDITION'].includes((err as { code?: string }).code || '')) return { pessoas, partida: '' };
    throw err;
  }
}

/* ---------- Partida ---------- */
/** Marca gravada na aba ao abrir o jogo por uma partida (campo `evento` de duotri-cidade; lida por salao.js e evento.js). */
export type MarcaEvento = {
  id: string; nome: string; chave: string; direto: boolean; partida: string; lado: 'a' | 'b'; semente: number; uid: string; apelido: string; rival: string;
  /** Fim do evento (ms) e, no duelo, começo e fim da partida (0 até os dois chegarem). */
  ate: number; inicio: number; fim: number;
  /** Duelo: valor que o jogo enxerga na chave e o melhor já feito. */
  valor: number; placar: number;
  /** Relógio do servidor - relógio daqui (ms). */
  desvio: number;
  acabou: boolean;
  /** Voltou pedindo outro adversário: entra de novo na sala de espera. */
  denovo?: boolean;
};

export async function abrirPartida(n: Nuvem, tk: string, e: Evento, partida: string, uid: string, desvio: number): Promise<MarcaEvento | null> {
  const p = await n.ler(docPartida(e.id, partida), tk);
  if (!p || p.vencedor || (p.a !== uid && p.b !== uid)) return null;
  const lado = p.a === uid ? 'a' : 'b';
  const m: MarcaEvento = {
    id: e.id, nome: e.nome, chave: e.chave, direto: /:direto$/.test(e.chave), partida, lado, semente: Number(p.semente) || 0, uid, apelido: String(lado === 'a' ? p.nomeA : p.nomeB), rival: String(lado === 'a' ? p.nomeB : p.nomeA) || 'Jogador',
    ate: e.fim, inicio: 0, fim: 0, valor: 0, placar: 0, desvio, acabou: false,
  };
  gravaAbertas([...abertas().filter(x => x.partida !== partida), { id: m.id, chave: m.chave, partida, lado, uid, apelido: m.apelido, desde: Date.now() }]);
  return m;
}

/* Partidas abertas neste aparelho e ainda não acertadas. Quem fecha o jogo no meio volta à cidade com a partida pendente: ali ela é
   encerrada como desistência, ou a vitória que faltou somar entra no placar. */
type Aberta = Pick<MarcaEvento, 'id' | 'chave' | 'partida' | 'lado' | 'uid' | 'apelido'> & { desde: number };
const ABERTAS = 'duotri-cidade-partidas';
function abertas(): Aberta[] {
  try { const v = JSON.parse(localStorage.getItem(ABERTAS) || '[]'); return Array.isArray(v) ? v.filter(x => x && typeof x.partida === 'string' && Date.now() - x.desde < 24 * 3_600_000) : []; } catch { return []; }
}
function gravaAbertas(l: Aberta[]) { try { localStorage.setItem(ABERTAS, JSON.stringify(l.slice(-20))); } catch { /* sem localStorage */ } }

/** Acerta as partidas pendentes de `uid`. Só chame com a pessoa na cidade, fora de qualquer partida. */
export async function acertarPartidas(n: Nuvem, tk: string, uid: string, agora: number): Promise<void> {
  for (const m of abertas()) {
    if (m.uid !== uid) continue;
    try {
      const doc = docPartida(m.id, m.partida), p = await n.ler(doc, tk), encerra = (vencedor: string, motivo: string) => n.gravar([n.escrita(doc, { vencedor, motivo }, { mesclar: true })], tk);
      let v = String(p?.vencedor || '');
      if (p && !v) {
        const outro = m.lado === 'a' ? 'b' : 'a', x = Number(p.pontosA) || 0, y = Number(p.pontosB) || 0, melhor = (s: number, t: number) => s > 0 && (!t || (menorVence(m.chave) ? s < t : s > t));
        const duelo = !/:direto$/.test(m.chave), tempo = !!p.inicio && agora > Date.parse(p.inicio) + 5000 + DUELO_MIN * 60_000 + 22_000;
        if (!p.inicio) await encerra((v = 'nula'), 'saiu');
        else if (duelo && ((p.fimA && p.fimB) || tempo)) await encerra((v = melhor(x, y) ? 'a' : melhor(y, x) ? 'b' : 'empate'), 'pontos');
        else if (duelo && (m.lado === 'a' ? p.fimA : p.fimB)) continue; // já terminou a parte dele: espera o adversário
        else await encerra((v = outro), 'desistiu');
      }
      if (p && v === m.lado && !p.creditado) {
        const c = docCompetidor(m.id, uid), meu = await n.ler(c, tk);
        await n.gravar([n.escrita(doc, { creditado: true }, { mesclar: true }), n.escrita(c, { apelido: m.apelido, valor: (Number(meu?.valor) || 0) + 1, partida: m.partida }, { agora: ['atualizado'] })], tk);
      }
    } catch (err) {
      if ((err as { code?: string }).code !== 'PERMISSION_DENIED') continue; // sem internet: tenta na próxima volta
      const p = await n.ler(docPartida(m.id, m.partida), tk).catch(() => undefined);
      // Recusado por corrida com o adversário: na próxima volta acerta. Evento apagado ou fora do prazo: desiste.
      if (p === undefined || (p && Date.now() - m.desde < 2 * 3_600_000)) continue;
    }
    gravaAbertas(abertas().filter(x => x.partida !== m.partida));
  }
}

export const jogoDoEvento = (e: Evento) => GAMES.find(g => g.id === e.jogo);