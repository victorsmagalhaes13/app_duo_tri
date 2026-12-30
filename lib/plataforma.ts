/* Configuração geral da plataforma (jogos desativados, destaques e registro de lançamento dos jogos), editada em /painel_admin.
   Fica no Firestore (documento plataforma/config; regras em firebase/firestore.rules); o public/shared/salao.js lê ao abrir
   qualquer página, guarda em localStorage "duotri-plataforma" e avisa com o evento "duotri:plataforma". */

import { useEffect, useState } from 'react';
import { GAMES, addedTime, dataTime, novidades, type Game, type Lancamentos } from './games';
import type { Avaliacao, PedidoStatus, Voto } from './store';
import { DENUNCIAS } from './cidade/contato';
import { CIDADE_DOC, CIDADE_PADRAO, validaCidade, type CidadeConfig, type Punicao } from './cidade/config';
import { MAX_EVENTOS, SUBCOLECOES, docCompetidor, lerPlacar, paiEvento, type Evento, type Placar } from './cidade/eventos';

/** Anúncios (Google AdSense, public/shared/anuncios.js). ativo = chave geral; banners = faixas no dashboard;
 *  intervalos = anúncio de tela cheia entre partidas/ao sair de um jogo, 1 a cada `frequencia` oportunidades. */
export type Anuncios = { ativo: boolean; banners: boolean; intervalos: boolean; frequencia: number };

/** Fila de lançamento de cada jogo (aba "Lançamentos" do painel admin):
 *  - desenvolvimento: padrão de todo jogo novo; sendo feito e testado. Fora do dashboard e, ao abrir o link, "Jogo em
 *    desenvolvimento" para todos, menos para o admin logado no painel neste navegador (prévia).
 *  - implantacao: publicado mas desativado na vitrine: fora do dashboard, porém quem tiver o link já joga.
 *  - agendado: como implantação até a data de lançamento (lancamentos[id].data); chegou a hora, vira lançado sozinho
 *    (no navegador de cada um, sem servidor), entra como "Novo" e, com `destacar`, fica também em "Em destaque".
 *  - lancado: no dashboard (o liga/desliga de `desativados` só vale para estes). */
export type Fase = 'desenvolvimento' | 'implantacao' | 'agendado' | 'lancado';
export type FaseJogo = { fase: Fase; destacar?: boolean };
export type Fases = Record<string, FaseJogo>;
export const FASES: Fase[] = ['desenvolvimento', 'implantacao', 'agendado', 'lancado'];

/** lancamentos: registro de cada jogo no banco com a data de criação e a marca de "Novo" (ver Lancamento em lib/games.ts).
 *  adultos: jogos para maiores de 18 anos (selo no card; o salao.js mostra o aviso toda vez que o jogo abre).
 *  fases: etapa de cada jogo na fila de lançamento (ver Fase). */
export type Plataforma = { desativados: string[]; destaques: string[]; adultos: string[]; lancamentos: Lancamentos; fases: Fases; anuncios: Anuncios };

export const MAX_DESTAQUES = 6;
export const FREQUENCIAS = [1, 2, 3, 4, 5, 6, 8, 10];
export const ANUNCIOS_PADRAO: Anuncios = { ativo: false, banners: true, intervalos: true, frequencia: 3 };
/** Antes de o painel salvar a lista, valem os jogos com `adulto: true` no catálogo. */
export const ADULTOS_PADRAO: string[] = GAMES.filter(g => g.adulto).map(g => g.id);
export const PLATAFORMA_VAZIA: Plataforma = { desativados: [], destaques: [], adultos: ADULTOS_PADRAO, lancamentos: {}, fases: {}, anuncios: ANUNCIOS_PADRAO };

/* ---------- Dia de lançamento: toda quinta-feira; quinta feriado → quarta ---------- */

export const HORA_LANCAMENTO = 10;
const pad2 = (n: number) => String(n).padStart(2, '0');
const chaveDia = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher). */
function pascoa(ano: number): Date {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

/** Feriados nacionais do Brasil no ano: "AAAA-MM-DD" → nome. Inclui Carnaval e Corpus Christi (sempre numa quinta). */
export function feriados(ano: number): Record<string, string> {
  const out: Record<string, string> = {};
  const fixos: [string, string][] = [
    ['01-01', 'Confraternização Universal'], ['04-21', 'Tiradentes'], ['05-01', 'Dia do Trabalho'],
    ['09-07', 'Independência'], ['10-12', 'Nossa Senhora Aparecida'], ['11-02', 'Finados'],
    ['11-15', 'Proclamação da República'], ['11-20', 'Consciência Negra'], ['12-25', 'Natal'],
  ];
  for (const [md, nome] of fixos) out[`${ano}-${md}`] = nome;
  const p = pascoa(ano);
  const rel = (dias: number, nome: string) => {
    const d = new Date(p.getFullYear(), p.getMonth(), p.getDate() + dias);
    out[chaveDia(d)] = nome;
  };
  rel(-48, 'Carnaval');
  rel(-47, 'Carnaval');
  rel(-2, 'Sexta-feira Santa');
  rel(60, 'Corpus Christi');
  return out;
}

/** Nome do feriado nacional nesse dia, ou null. */
export function feriadoEm(d: Date): string | null {
  return feriados(d.getFullYear())[chaveDia(d)] || null;
}

/** Próximo dia de lançamento depois de `now`, às HORA_LANCAMENTO: a quinta-feira da semana; se a quinta for feriado,
 *  a quarta (e, se a quarta também for, o dia útil anterior). Já passou da hora → a semana seguinte.
 *  `feriado` = nome do feriado que fez o lançamento sair da quinta. */
export function proximoLancamento(now = Date.now()): { data: string; feriado: string | null } {
  const base = new Date(now);
  base.setHours(HORA_LANCAMENTO, 0, 0, 0);
  // quinta-feira desta semana (getDay: 4 = quinta)
  const quinta = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (4 - base.getDay()), HORA_LANCAMENTO);
  for (let semana = 0; semana < 60; semana++) {
    const q = new Date(quinta.getFullYear(), quinta.getMonth(), quinta.getDate() + semana * 7, HORA_LANCAMENTO);
    const feriado = feriadoEm(q);
    const d = new Date(q);
    while (feriadoEm(d) || d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
    if (d.getTime() > now) return { data: `${chaveDia(d)}T${pad2(HORA_LANCAMENTO)}:00`, feriado };
  }
  return { data: `${chaveDia(quinta)}T${pad2(HORA_LANCAMENTO)}:00`, feriado: null };
}

/** Próximo dia de lançamento livre: um jogo por dia. Se o dia de `proximoLancamento` já tem lançamento agendado
 *  (`ocupados` = dias "AAAA-MM-DD"), vai para a semana seguinte, e assim sucessivamente. */
export function lancamentoLivre(ocupados: Iterable<string>, now = Date.now()): { data: string; feriado: string | null } {
  const dias = new Set(Array.from(ocupados, d => d.slice(0, 10)));
  let t = now;
  for (let i = 0; i < 520; i++) {
    const p = proximoLancamento(t);
    if (!dias.has(p.data.slice(0, 10))) return p;
    t = dataTime(p.data);
  }
  return proximoLancamento(now);
}

/** Jogos criados antes da fila de lançamento existir já estavam no ar: sem fase gravada, contam como lançados. */
export const FILA_DESDE = '2026-12-18';

/** Fase gravada no banco, sem olhar o relógio. Sem fase gravada: jogo já registrado em `lancamentos` (de antes da
 *  fila) ou criado antes de FILA_DESDE conta como lançado; jogo que o painel ainda não registrou é novo, então está
 *  em desenvolvimento. Sem registro nenhum (configuração não carregada, modo só-local), tudo conta como lançado.
 *  Mesma regra no salao.js (que não conhece o `added`: lá só vale o registro; o painel grava a fase de todos ao abrir). */
export function faseGravada(id: string, p: Plataforma): Fase {
  const f = p.fases[id]?.fase;
  if (f) return f;
  if (!Object.keys(p.lancamentos).length || p.lancamentos[id]) return 'lancado';
  const g = GAMES.find(x => x.id === id);
  return g && dataTime(g.added) < dataTime(FILA_DESDE) ? 'lancado' : 'desenvolvimento';
}

/** Fase valendo agora: agendado cuja data já chegou = lançado. */
export function faseDe(id: string, p: Plataforma, now = Date.now()): Fase {
  const f = faseGravada(id, p);
  if (f !== 'agendado') return f;
  const d = p.lancamentos[id]?.data;
  return d && dataTime(d) <= now ? 'lancado' : 'agendado';
}

/** Jogos que aparecem no dashboard agora: lançados (inclui agendados que já chegaram) e não desativados. */
export function jogosNoSite(p: Plataforma, now = Date.now()): Game[] {
  return GAMES.filter(g => faseDe(g.id, p, now) === 'lancado' && !p.desativados.includes(g.id));
}

function validaFases(v: unknown): Fases {
  const out: Fases = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [id, x] of Object.entries(v as Record<string, unknown>)) {
    const o = x as { fase?: unknown; destacar?: unknown } | null;
    if (o && FASES.includes(o.fase as Fase)) out[id] = o.destacar === true ? { fase: o.fase as Fase, destacar: true } : { fase: o.fase as Fase };
  }
  return out;
}
const CACHE_KEY = 'duotri-plataforma';

/** IDs do AdSense em public/shared/config.js (anuncios: { adsense, banner }). Sem `adsense`, nada de anúncio. */
export type AnunciosConfig = { adsense: string; banner: string; teste: boolean };
export function anunciosConfig(): AnunciosConfig | null {
  if (typeof window === 'undefined') return null;
  const c = (window as unknown as { DUOTRI_CONFIG?: { anuncios?: Partial<AnunciosConfig> } }).DUOTRI_CONFIG?.anuncios;
  if (!c || typeof c.adsense !== 'string' || !/^ca-pub-\d+$/.test(c.adsense.trim())) return null;
  return { adsense: c.adsense.trim(), banner: String(c.banner || '').trim(), teste: !!c.teste };
}

export function validaAnuncios(v: unknown): Anuncios {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Record<keyof Anuncios, unknown>>;
  const f = Number(o.frequencia);
  return {
    ativo: o.ativo === true,
    banners: o.banners !== false,
    intervalos: o.intervalos !== false,
    frequencia: FREQUENCIAS.includes(f) ? f : ANUNCIOS_PADRAO.frequencia,
  };
}

function validaLancamentos(v: unknown): Lancamentos {
  const out: Lancamentos = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [id, x] of Object.entries(v as Record<string, unknown>)) {
    const o = x as { data?: unknown; novo?: unknown } | null;
    if (o && typeof o.data === 'string' && /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(o.data)) out[id] = { data: o.data, novo: o.novo !== false };
  }
  return out;
}

function valida(p: unknown): Plataforma | null {
  const o = p as Partial<Plataforma> | null;
  if (!o || !Array.isArray(o.desativados) || !Array.isArray(o.destaques)) return null;
  return {
    desativados: o.desativados.map(String),
    destaques: o.destaques.map(String),
    adultos: Array.isArray(o.adultos) ? o.adultos.map(String) : ADULTOS_PADRAO,
    lancamentos: validaLancamentos(o.lancamentos),
    fases: validaFases(o.fases),
    anuncios: validaAnuncios(o.anuncios),
  };
}

/** Faixa "Em destaque" do dashboard: novidades (marcadas e lançadas há até NOVIDADE_DIAS dias) primeiro, da mais
 *  recente para a mais antiga, depois os agendados com "destacar" que já foram lançados e os escolhidos no painel,
 *  na ordem do painel. Passou de MAX_DESTAQUES, sai o de lançamento mais antigo (empate: o que está mais no fim).
 *  `ativos` = jogos no site (jogosNoSite). */
export function montarDestaques(ativos: Game[], p: Plataforma, now = Date.now()): Game[] {
  const novos = novidades(ativos, now, p.lancamentos);
  const agendados = ativos.filter(g => p.fases[g.id]?.fase === 'agendado' && p.fases[g.id]?.destacar);
  const doAdmin = [...agendados, ...p.destaques.map(id => ativos.find(g => g.id === id)).filter((g): g is Game => !!g)];
  const lista = [...new Set([...novos, ...doAdmin])];
  while (lista.length > MAX_DESTAQUES) {
    let i = lista.length - 1;
    for (let j = lista.length - 2; j >= 0; j--) if (addedTime(lista[j], p.lancamentos) < addedTime(lista[i], p.lancamentos)) i = j;
    lista.splice(i, 1);
  }
  return lista;
}

/** Última configuração conhecida neste aparelho (ou null). */
export function plataformaLocal(): Plataforma | null {
  if (typeof window === 'undefined') return null;
  const viva = valida((window as unknown as { Salao?: { plataforma?: unknown } }).Salao?.plataforma);
  if (viva) return viva;
  try {
    return valida(JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'));
  } catch {
    return null;
  }
}

function guardaLocal(p: Plataforma) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(p));
  } catch {
    /* armazenamento indisponível */
  }
  const s = (window as unknown as { Salao?: { plataforma?: unknown } }).Salao;
  if (s) s.plataforma = p;
  window.dispatchEvent(new CustomEvent('duotri:plataforma', { detail: p }));
}

/** Configuração atual, atualizada quando chega a versão do servidor. */
export function usePlataforma(): Plataforma {
  const [p, setP] = useState<Plataforma>(PLATAFORMA_VAZIA);
  useEffect(() => {
    const local = plataformaLocal();
    if (local) setP(local);
    const on = (e: Event) => {
      const v = valida((e as CustomEvent).detail);
      if (v) setP(v);
    };
    window.addEventListener('duotri:plataforma', on);
    return () => window.removeEventListener('duotri:plataforma', on);
  }, []);
  return p;
}

/* ---------- Painel admin ----------
   Login: conta Google ou usuário e-mail/senha do Firebase Auth (API REST), que só é admin se existir o documento
   admins/{uid} no Firestore. Quem garante isso são as regras (firebase/firestore.rules): sem ser
   admin, a gravação de plataforma/config é recusada no servidor. */

type Escrita = unknown;
type Nuvem = {
  ativo: boolean;
  apiKey: string;
  ler: (caminho: string, token?: string) => Promise<Record<string, unknown> | null>;
  escrita: (caminho: string, dados: object, opts?: { mesclar?: boolean; agora?: string[] }) => Escrita;
  apagar: (caminho: string) => Escrita;
  gravar: (escritas: Escrita[], token?: string) => Promise<unknown>;
  consultar: (pai: string, q: object, token?: string) => Promise<{ id: string; dados: Record<string, unknown> }[]>;
  contar: (pai: string, q: object, token?: string) => Promise<number>;
};
type Sessao = { idToken: string; refreshToken: string; exp: number; uid: string; email: string };

export const SESSAO_EXPIRADA = 'Sessão expirada. Entre de novo.';
const SESSAO = 'duotri-admin';

/** Espera o public/shared/nuvem.js (carregado pelo salao.js) por até alguns segundos. */
async function nuvem(): Promise<Nuvem> {
  for (let i = 0; i < 60; i++) {
    const n = (window as unknown as { Salao?: { nuvem?: Nuvem } }).Salao?.nuvem;
    if (n) {
      if (!n.ativo) throw new Error('O Firebase não está configurado em public/shared/config.js.');
      return n;
    }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
}

function erroNuvem(e: unknown): Error {
  const err = e as { code?: string; message?: string };
  if (err?.code === 'rede') return new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
  if (err?.code === 'PERMISSION_DENIED' || err?.code === 'UNAUTHENTICATED')
    return new Error('Sem permissão: confira se esta conta está em admins/ no Firestore e se as regras de firebase/firestore.rules foram publicadas.');
  return e instanceof Error ? e : new Error(String(e));
}

async function authPost(url: string, body: string, tipo: string): Promise<Record<string, string>> {
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': tipo }, body, cache: 'no-store' });
  } catch {
    throw new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
  }
  const j = await res.json().catch(() => null);
  if (!res.ok) {
    const m = String(j?.error?.message || res.status);
    if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL/.test(m)) throw new Error('E-mail ou senha incorretos.');
    if (/TOO_MANY_ATTEMPTS/.test(m)) throw new Error('Muitas tentativas. Aguarde um pouco e tente de novo.');
    if (/USER_DISABLED/.test(m)) throw new Error('Esta conta está desativada no Firebase.');
    if (/OPERATION_NOT_ALLOWED/.test(m)) throw new Error('Ative o login por e-mail/senha no Firebase (Authentication → Sign-in method).');
    if (/TOKEN_EXPIRED|INVALID_REFRESH_TOKEN|USER_NOT_FOUND/.test(m)) throw new Error(SESSAO_EXPIRADA);
    throw new Error(`Erro do servidor (${m}).`);
  }
  return j;
}

/* Prévia do admin: com o painel logado neste navegador, os jogos em desenvolvimento abrem normalmente (o salao.js
   confere esta marca). É só conveniência: os arquivos do site são públicos de qualquer forma. */
const PREVIA = 'duotri-admin-previa';
const PREVIA_MS = 12 * 3_600_000;
/* Último controle da Miolim City lido pelo painel, sem as punições. A sessão do painel só existe na aba dele; com esta
   cópia, a prévia da cidade aberta em outra aba também mostra os eventos. Vale enquanto valer a marca acima. */
const CIDADE_COPIA = 'duotri-cidade-previa';
function copiaCidade(c: CidadeConfig): CidadeConfig {
  try {
    localStorage.setItem(CIDADE_COPIA, JSON.stringify({ ...c, moderacao: {} }));
  } catch {
    /* sem localStorage */
  }
  return c;
}
function cidadeCopiada(): CidadeConfig | null {
  try {
    const v = Number(localStorage.getItem(PREVIA)) > Date.now() ? JSON.parse(localStorage.getItem(CIDADE_COPIA) || 'null') : null;
    return v ? validaCidade(v) : null;
  } catch {
    return null;
  }
}
function marcarPrevia(on: boolean) {
  try {
    if (on) localStorage.setItem(PREVIA, String(Date.now() + PREVIA_MS));
    else [PREVIA, CIDADE_COPIA].forEach(k => localStorage.removeItem(k));
  } catch {
    /* sem localStorage */
  }
}

function lerSessao(): Sessao | null {
  try {
    return JSON.parse(sessionStorage.getItem(SESSAO) || 'null');
  } catch {
    return null;
  }
}
function guardaSessao(s: Sessao | null) {
  try {
    if (s) sessionStorage.setItem(SESSAO, JSON.stringify(s));
    else sessionStorage.removeItem(SESSAO);
  } catch {
    /* sem sessionStorage */
  }
}

/** Token válido da sessão da aba (renova quando perto de expirar). */
async function token(n: Nuvem): Promise<Sessao> {
  const s = lerSessao();
  if (!s) throw new Error(SESSAO_EXPIRADA);
  if (Date.now() < s.exp) return s;
  try {
    const r = await authPost(
      `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(n.apiKey)}`,
      `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refreshToken)}`,
      'application/x-www-form-urlencoded',
    );
    const novo = { ...s, idToken: r.id_token, refreshToken: r.refresh_token, exp: Date.now() + Number(r.expires_in) * 1000 - 60_000 };
    guardaSessao(novo);
    return novo;
  } catch (e) {
    if (e instanceof Error && e.message === SESSAO_EXPIRADA) guardaSessao(null);
    throw e;
  }
}

async function conferirAdmin(n: Nuvem, s: Sessao) {
  let doc: Record<string, unknown> | null;
  try {
    doc = await n.ler('admins/' + s.uid, s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
  if (!doc) throw new Error(`A conta ${s.email} não é admin. No Firestore, crie o documento admins/${s.uid}.`);
  marcarPrevia(true);
}

/** Entra com e-mail e senha de um usuário admin do Firebase. */
export async function adminEntrar(email: string, senha: string): Promise<void> {
  const n = await nuvem();
  const r = await authPost(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(n.apiKey)}`,
    JSON.stringify({ email: email.trim(), password: senha, returnSecureToken: true }),
    'application/json',
  );
  const s: Sessao = { idToken: r.idToken, refreshToken: r.refreshToken, exp: Date.now() + Number(r.expiresIn) * 1000 - 60_000, uid: r.localId, email: r.email };
  await conferirAdmin(n, s);
  guardaSessao(s);
}

/* Login com Google: o SDK do Firebase (já em shared/vendor/, o mesmo do conta.js) abre a janela do Google
   numa instância separada ("admin", sem guardar sessão), e o resto segue pela API REST como no login com senha. */
type FbUser = { uid: string; email: string | null; refreshToken: string; getIdTokenResult: () => Promise<{ token: string; expirationTime: string }> };
type FbAuth = { setPersistence: (p: unknown) => Promise<void>; signInWithPopup: (p: unknown) => Promise<{ user: FbUser }>; signOut: () => Promise<void> };
type FbApp = { name: string; auth: () => FbAuth };
type Firebase = {
  apps: FbApp[];
  initializeApp: (cfg: object, nome: string) => FbApp;
  auth: { GoogleAuthProvider: new () => { setCustomParameters: (p: object) => void }; Auth: { Persistence: { NONE: unknown } } };
};

async function sdkFirebase(): Promise<Firebase> {
  const w = window as unknown as { firebase?: Partial<Firebase>; Salao?: { loadScript: (s: string) => Promise<void> } };
  const pronto = () => (w.firebase?.auth ? (w.firebase as Firebase) : null);
  const ja = () => !!document.querySelector('script[src*="firebase-auth-compat"]');
  // conta.js pode já estar carregando o SDK: espera em vez de carregar de novo.
  for (let i = 0; i < 50 && !pronto() && ja(); i++) await new Promise(r => setTimeout(r, 100));
  if (!pronto()) {
    const S = w.Salao;
    if (!S) throw new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
    if (!w.firebase) await S.loadScript('vendor/firebase-app-compat.js');
    await S.loadScript('vendor/firebase-auth-compat.js');
  }
  const fb = pronto();
  if (!fb) throw new Error('Não foi possível carregar o login do Google.');
  return fb;
}

/** Carrega o SDK antes do clique: a janela do Google só abre sem bloqueio logo depois do toque. */
export function adminPrepararGoogle() {
  sdkFirebase().catch(() => {});
}

/** Entra com a conta Google de um admin (precisa do provedor Google ativo no Firebase e do documento admins/{uid}). */
export async function adminEntrarGoogle(): Promise<boolean> {
  const n = await nuvem();
  const fb = await sdkFirebase();
  const cfg = (window as unknown as { DUOTRI_CONFIG?: { firebase?: object } }).DUOTRI_CONFIG?.firebase;
  if (!cfg) throw new Error('O Firebase não está configurado em public/shared/config.js.');
  const app = fb.apps.find(a => a.name === 'admin') || fb.initializeApp(cfg, 'admin');
  const auth = app.auth();
  let user: FbUser;
  try {
    await auth.setPersistence(fb.auth.Auth.Persistence.NONE);
    const p = new fb.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    user = (await auth.signInWithPopup(p)).user;
  } catch (e) {
    const code = (e as { code?: string }).code || '';
    if (/popup-closed-by-user|cancelled-popup-request/.test(code)) return false;
    if (code === 'auth/popup-blocked') throw new Error('O navegador bloqueou a janela do Google. Libere pop-ups para este site e tente de novo.');
    if (code === 'auth/operation-not-allowed') throw new Error('Ative o login com Google no Firebase (Authentication → Sign-in method).');
    if (code === 'auth/unauthorized-domain') throw new Error('Domínio não autorizado no Firebase (Authentication → Settings → Authorized domains).');
    if (code === 'auth/network-request-failed') throw new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
    throw e instanceof Error ? e : new Error(String(e));
  }
  const t = await user.getIdTokenResult();
  const s: Sessao = { idToken: t.token, refreshToken: user.refreshToken, exp: Date.parse(t.expirationTime) - 60_000, uid: user.uid, email: user.email || '' };
  await auth.signOut().catch(() => {}); // a sessão do painel fica só na aba (sessionStorage), como no login com senha
  await conferirAdmin(n, s);
  guardaSessao(s);
  return true;
}

/** Retoma a sessão salva na aba; null se não houver ou não valer mais. */
export async function adminRetomar(): Promise<string | null> {
  if (!lerSessao()) return null;
  const n = await nuvem();
  try {
    const s = await token(n);
    await conferirAdmin(n, s);
    return s.email;
  } catch (e) {
    guardaSessao(null);
    throw e;
  }
}

export function adminSair() {
  guardaSessao(null);
  marcarPrevia(false);
}

export async function adminCarregar(): Promise<Plataforma> {
  const n = await nuvem();
  let doc: Record<string, unknown> | null;
  try {
    doc = await n.ler('plataforma/config');
  } catch (e) {
    throw erroNuvem(e);
  }
  const p = doc ? valida(doc) : PLATAFORMA_VAZIA; // ainda não salvo nenhuma vez
  if (!p) throw new Error('Resposta inesperada do servidor.');
  guardaLocal(p);
  adminConfigCidade().catch(() => {}); // deixa os eventos prontos para a cidade aberta em outra aba
  return p;
}

/* ---------- Estatísticas (contadas pelo public/shared/salao.js a cada abertura de jogo) ---------- */

/** aberturas/jogadores = desde sempre; ultima = ISO da última abertura; porDia = aberturas por "AAAA-MM-DD" (últimos ESTAT_DIAS dias). */
export type EstatJogo = { aberturas: number; jogadores: number; ultima: string | null; porDia: Record<string, number> };
export type Estatisticas = { jogos: Record<string, EstatJogo>; porDia: Record<string, number> };
export const ESTAT_DIAS = 30;

/** "AAAA-MM-DD" no fuso do aparelho, `atras` dias antes de hoje. */
export function diaLocal(atras = 0, now = Date.now()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - atras);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export async function adminEstatisticas(): Promise<Estatisticas> {
  const n = await nuvem();
  const s = await token(n);
  const desde = diaLocal(ESTAT_DIAS - 1);
  type Doc = { id: string; dados: Record<string, unknown> };
  let totais: Doc[], dias: Doc[];
  try {
    [totais, dias] = await Promise.all([
      n.consultar('', { from: [{ collectionId: 'estatisticas' }] }, s.idToken),
      n.consultar(
        '',
        {
          from: [{ collectionId: 'estatisticas_dia' }],
          where: { fieldFilter: { field: { fieldPath: 'dia' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: desde } } },
        },
        s.idToken,
      ),
    ]);
  } catch (e) {
    throw erroNuvem(e);
  }
  const jogos: Record<string, EstatJogo> = {};
  const de = (id: string) => (jogos[id] ||= { aberturas: 0, jogadores: 0, ultima: null, porDia: {} });
  for (const { id, dados } of totais) {
    const j = de(id);
    j.aberturas = Number(dados.aberturas) || 0;
    j.jogadores = Number(dados.jogadores) || 0;
    j.ultima = typeof dados.ultima === 'string' ? dados.ultima : null;
  }
  const porDia: Record<string, number> = {};
  for (const { dados } of dias) {
    const jogo = String(dados.jogo || ''), dia = String(dados.dia || ''), a = Number(dados.aberturas) || 0;
    if (!jogo || !dia) continue;
    const j = de(jogo);
    j.porDia[dia] = (j.porDia[dia] || 0) + a;
    porDia[dia] = (porDia[dia] || 0) + a;
  }
  return { jogos, porDia };
}

/* ---------- Usuários (aba "Usuários" do painel admin) ----------
   cadastros/{uid} é gravado pelo public/shared/conta.js, que renova "visto" a cada 3 min com a página visível.
   Contas que não voltaram ao site desde que o registro existe só têm perfis/{uid} (apelido): entram com visto = null. */

/** criado e visto em ms (null = ainda sem registro). */
export type Usuario = { uid: string; apelido: string; email: string; provedor: string; criado: number | null; visto: number | null; online: boolean };
/** Visto há menos que isso = online (maior que o intervalo do conta.js, para tolerar atraso). */
export const ONLINE_MS = 5 * 60_000;
export const estaOnline = (u: Usuario, agora: number) => u.online && u.visto !== null && agora - u.visto < ONLINE_MS;

function lerUsuario(uid: string, d: Record<string, unknown>): Usuario {
  return {
    uid,
    apelido: txt(d.apelido),
    email: txt(d.email),
    provedor: txt(d.provedor),
    criado: Number(d.criado) || null,
    visto: Date.parse(txt(d.visto)) || null,
    online: d.online === true,
  };
}

/** Todas as contas com registro ou perfil. */
export async function adminUsuarios(): Promise<Usuario[]> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const [cadastros, perfis] = await Promise.all([
      n.consultar('', { from: [{ collectionId: 'cadastros' }] }, s.idToken),
      n.consultar('', { from: [{ collectionId: 'perfis' }] }, s.idToken),
    ]);
    const todos = new Map(perfis.map(p => [p.id, lerUsuario(p.id, { apelido: p.dados.apelido })]));
    for (const c of cadastros) {
      const u = lerUsuario(c.id, c.dados);
      todos.set(c.id, { ...u, apelido: u.apelido || todos.get(c.id)?.apelido || '' });
    }
    return [...todos.values()];
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Só quem deu sinal depois de `desde` (ms): atualiza a presença sem reler todas as contas. */
export async function adminPresenca(desde: number): Promise<Usuario[]> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const docs = await n.consultar(
      '',
      {
        from: [{ collectionId: 'cadastros' }],
        where: { fieldFilter: { field: { fieldPath: 'visto' }, op: 'GREATER_THAN', value: { timestampValue: new Date(desde).toISOString() } } },
      },
      s.idToken,
    );
    return docs.map(c => lerUsuario(c.id, c.dados));
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Banimento de uma conta (banidos/{uid}). ate = fim em ms, 0 = permanente. Quem impede a conta de gravar são as regras
 *  do Firestore; o conta.js mostra o aviso com o motivo e o prazo. Vencido o prazo, deixa de valer sozinho. */
export type Banimento = { motivo: string; ate: number; desde: string | null };
export const banValendo = (b: Banimento | undefined, agora: number): b is Banimento => !!b && (!b.ate || b.ate > agora);

export async function adminBanimentos(): Promise<Record<string, Banimento>> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const docs = await n.consultar('', { from: [{ collectionId: 'banidos' }] }, s.idToken);
    return Object.fromEntries(docs.map(({ id, dados: d }) => [id, { motivo: txt(d.motivo), ate: Number(d.ate) || 0, desde: quandoIso(d.desde) }]));
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Bane a conta até `ate` (ms; 0 = permanente). Banir de novo troca o prazo e o motivo. */
export async function adminBanir(uid: string, motivo: string, ate: number): Promise<Banimento> {
  const n = await nuvem();
  const s = await token(n);
  if (uid === s.uid) throw new Error('Você não pode banir a própria conta.');
  const dados = { motivo: motivo.trim().slice(0, 300), ate };
  try {
    await n.gravar([n.escrita('banidos/' + uid, dados, { agora: ['desde'] })], s.idToken);
  } catch (e) {
    if ((e as { code?: string })?.code === 'PERMISSION_DENIED')
      throw new Error('O servidor recusou. Contas de admin não podem ser banidas; se não for o caso, publique as regras de firebase/firestore.rules.');
    throw erroNuvem(e);
  }
  return { ...dados, desde: new Date().toISOString() };
}

export async function adminDesbanir(uid: string): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  try {
    await n.gravar([n.apagar('banidos/' + uid)], s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
}

/* ---------- Testadores (aba "Testes" do painel admin) ----------
   O jogador se inscreve no perfil (inscricoes_teste/{uid}); aprovar cria testadores/{uid}, que libera os jogos
   ainda não lançados e o formulário de avaliação (testes/{jogo}/avaliacoes/{uid}). Testador nunca entra no painel:
   o painel só aceita contas em admins/. */

export type Inscricao = {
  uid: string;
  apelido: string;
  email: string;
  motivo: string;
  aparelhos: string;
  status: 'pendente' | 'aprovada' | 'recusada';
  resposta: string;
  criado: string | null;
  atualizado: string | null;
};
export type Testador = { uid: string; apelido: string; email: string; desde: string | null };
export type AvaliacaoAdmin = Avaliacao & { uid: string };
export type ResumoTeste = { n: number; aprovar: number; ajustes: number; reprovar: number; media: number };

const txt = (v: unknown) => (typeof v === 'string' ? v : '');
const quandoIso = (v: unknown) => (typeof v === 'string' && v ? v : null);

export async function adminTestadores(): Promise<{ inscricoes: Inscricao[]; testadores: Testador[] }> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const [ins, tes] = await Promise.all([
      n.consultar('', { from: [{ collectionId: 'inscricoes_teste' }] }, s.idToken),
      n.consultar('', { from: [{ collectionId: 'testadores' }] }, s.idToken),
    ]);
    const inscricoes = ins.map(({ id, dados: d }) => ({
      uid: id,
      apelido: txt(d.apelido),
      email: txt(d.email),
      motivo: txt(d.motivo),
      aparelhos: txt(d.aparelhos),
      status: (['pendente', 'aprovada', 'recusada'].includes(String(d.status)) ? d.status : 'pendente') as Inscricao['status'],
      resposta: txt(d.resposta),
      criado: quandoIso(d.criado),
      atualizado: quandoIso(d.atualizado),
    }));
    const testadores = tes.map(({ id, dados: d }) => ({ uid: id, apelido: txt(d.apelido), email: txt(d.email), desde: quandoIso(d.desde) }));
    inscricoes.sort((a, b) => String(b.atualizado).localeCompare(String(a.atualizado)));
    testadores.sort((a, b) => String(b.desde).localeCompare(String(a.desde)));
    return { inscricoes, testadores };
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Aprova a inscrição: cria testadores/{uid} e marca a inscrição como aprovada (as duas juntas). */
export async function adminAprovarTestador(i: Inscricao): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  try {
    await n.gravar(
      [
        n.escrita('testadores/' + i.uid, { apelido: i.apelido.slice(0, 24), email: i.email.slice(0, 120) }, { agora: ['desde'] }),
        n.escrita('inscricoes_teste/' + i.uid, { status: 'aprovada', resposta: '' }, { mesclar: true, agora: ['atualizado'] }),
      ],
      s.idToken,
    );
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Recusa a inscrição (o jogador vê o recado no perfil e pode se inscrever de novo). */
export async function adminRecusarTestador(i: Inscricao, resposta: string): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  try {
    await n.gravar([n.escrita('inscricoes_teste/' + i.uid, { status: 'recusada', resposta: resposta.trim().slice(0, 300) }, { mesclar: true, agora: ['atualizado'] })], s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Encerra o acesso de um testador (as avaliações que ele já deu ficam). */
export async function adminRevogarTestador(t: Testador, inscricao: Inscricao | undefined, resposta: string): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  const escritas = [n.apagar('testadores/' + t.uid)];
  if (inscricao) escritas.push(n.escrita('inscricoes_teste/' + t.uid, { status: 'recusada', resposta: resposta.trim().slice(0, 300) }, { mesclar: true, agora: ['atualizado'] }));
  try {
    await n.gravar(escritas, s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
}

const VOTOS: Voto[] = ['aprovar', 'ajustes', 'reprovar'];

/** Todas as avaliações de todos os jogos (consulta de grupo em testes/{jogo}/avaliacoes). */
export async function adminAvaliacoes(): Promise<AvaliacaoAdmin[]> {
  const n = await nuvem();
  const s = await token(n);
  let docs: { id: string; dados: Record<string, unknown> }[];
  try {
    docs = await n.consultar('', { from: [{ collectionId: 'avaliacoes', allDescendants: true }] }, s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
  return docs
    .map(({ id, dados: d }) => ({
      uid: id,
      jogo: txt(d.jogo),
      apelido: txt(d.apelido),
      nota: Math.min(5, Math.max(1, Number(d.nota) || 1)),
      voto: (VOTOS.includes(d.voto as Voto) ? d.voto : 'ajustes') as Voto,
      funcionou: txt(d.funcionou),
      problemas: txt(d.problemas),
      temas: Array.isArray(d.temas) ? d.temas.map(String) : [],
      aparelho: txt(d.aparelho),
      tela: txt(d.tela),
      atualizado: txt(d.atualizado),
      liberado: d.liberado === true,
    }))
    .filter(a => a.jogo)
    .sort((a, b) => String(b.atualizado).localeCompare(String(a.atualizado)));
}

/** Reativa o teste para quem já avaliou: a avaliação continua valendo até o testador enviar outra. */
export async function adminReativarTestes(lista: AvaliacaoAdmin[]): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  try {
    for (let i = 0; i < lista.length; i += 400) {
      await n.gravar(
        lista.slice(i, i + 400).map(a => n.escrita(`testes/${a.jogo}/avaliacoes/${a.uid}`, { liberado: true }, { mesclar: true })),
        s.idToken,
      );
    }
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Pedido de um testador para avaliar um jogo específico (pedidos_teste/{uid}/pedidos/{jogo}). */
export type PedidoAdmin = { uid: string; jogo: string; apelido: string; motivo: string; status: PedidoStatus; resposta: string; atualizado: string | null };
const PEDIDO_STATUS: PedidoStatus[] = ['pendente', 'aprovado', 'recusado', 'concluido'];

export async function adminPedidos(): Promise<PedidoAdmin[]> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const docs = await n.consultar('', { from: [{ collectionId: 'pedidos', allDescendants: true }] }, s.idToken);
    return docs
      .map(({ id, dados: d }) => ({
        uid: txt(d.uid),
        jogo: id,
        apelido: txt(d.apelido),
        motivo: txt(d.motivo),
        status: (PEDIDO_STATUS.includes(d.status as PedidoStatus) ? d.status : 'pendente') as PedidoStatus,
        resposta: txt(d.resposta),
        atualizado: quandoIso(d.atualizado),
      }))
      .filter(p => p.uid)
      .sort((a, b) => String(b.atualizado).localeCompare(String(a.atualizado)));
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Aprova ou recusa o pedido. Aprovar também reabre a avaliação antiga do testador naquele jogo, se houver. */
export async function adminResponderPedido(p: PedidoAdmin, aprovar: boolean, resposta = ''): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const escritas = [
      n.escrita(
        `pedidos_teste/${p.uid}/pedidos/${p.jogo}`,
        { status: aprovar ? 'aprovado' : 'recusado', resposta: aprovar ? '' : resposta.trim().slice(0, 300) },
        { mesclar: true, agora: ['atualizado'] },
      ),
    ];
    const avaliacao = `testes/${p.jogo}/avaliacoes/${p.uid}`;
    if (aprovar && (await n.ler(avaliacao, s.idToken))) escritas.push(n.escrita(avaliacao, { liberado: true }, { mesclar: true }));
    await n.gravar(escritas, s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
}

/* ---------- Miolim City (aba "Miolim City" do painel admin) ----------
   plataforma/cidade guarda o controle do mundo e as punições; quem está lá relê a cada 25 s (lib/cidade/rede.ts). */

export type Presente = { uid: string; apelido: string; sala: number; visto: number };

export async function adminCidade(): Promise<{ config: CidadeConfig; presentes: Presente[] }> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const [c, l] = await Promise.all([n.ler(CIDADE_DOC, s.idToken), n.consultar('', { from: [{ collectionId: 'cidade_presentes' }] }, s.idToken)]);
    return {
      config: copiaCidade(validaCidade(c)),
      presentes: l.map(({ id, dados: d }) => ({ uid: id, apelido: txt(d.apelido) || 'Jogador', sala: Number(d.sala) || 1, visto: Date.parse(txt(d.visto)) || 0 })),
    };
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Denúncia entre jogadores da cidade (cidade_denuncias; enviada por lib/cidade/contato.ts). */
export type DenunciaStatus = 'aberta' | 'resolvida' | 'descartada';
export type DenunciaAdmin = { id: string; alvo: string; apelidoAlvo: string; de: string; apelidoDe: string; tipo: string; detalhe: string; status: DenunciaStatus; criado: string | null };

/** As mais recentes primeiro (até 300). */
export async function adminDenuncias(): Promise<DenunciaAdmin[]> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const l = await n.consultar('', { from: [{ collectionId: DENUNCIAS }], orderBy: [{ field: { fieldPath: 'criado' }, direction: 'DESCENDING' }], limit: 300 }, s.idToken);
    return l.map(({ id, dados: d }) => ({
      id, alvo: txt(d.alvo), apelidoAlvo: txt(d.apelidoAlvo) || 'Jogador', de: txt(d.de), apelidoDe: txt(d.apelidoDe) || 'Jogador', tipo: txt(d.tipo), detalhe: txt(d.detalhe),
      status: d.status === 'resolvida' || d.status === 'descartada' ? d.status : 'aberta', criado: quandoIso(d.criado),
    }));
  } catch (e) {
    throw erroNuvem(e);
  }
}
export async function adminResponderDenuncia(id: string, status: DenunciaStatus): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  try {
    await n.gravar([n.escrita(`${DENUNCIAS}/${id}`, { status }, { mesclar: true })], s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
}

/** Só o controle do mundo: é o que a cidade usa na prévia, sem conta da equipe no site. Lê pela sessão do painel; em outra
 *  aba (sem a sessão) ou sem internet, vale a última cópia que o painel deixou neste navegador. */
export async function adminConfigCidade(): Promise<CidadeConfig> {
  try {
    const n = await nuvem();
    const s = await token(n);
    return copiaCidade(validaCidade(await n.ler(CIDADE_DOC, s.idToken)));
  } catch (e) {
    const c = cidadeCopiada();
    if (c) return c;
    throw erroNuvem(e);
  }
}

/** Salva o controle. Punições e eventos valem os que estão no banco (são salvos à parte, na hora). */
export async function adminSalvarCidade(c: CidadeConfig): Promise<CidadeConfig> {
  return gravarCidade(atual => ({ ...c, moderacao: atual.moderacao, eventos: atual.eventos }));
}
/** Expulsa e/ou silencia até a hora dada (ms; 0 = libera). */
export async function adminPunirCidade(p: Presente | { uid: string; apelido: string }, o: Partial<Pick<Punicao, 'expulso' | 'mudo'>>): Promise<CidadeConfig> {
  return gravarCidade(atual => ({ ...atual, moderacao: { ...atual.moderacao, [p.uid]: { expulso: 0, mudo: 0, ...atual.moderacao[p.uid], ...o, apelido: p.apelido } } }), o.expulso ? p.uid : null);
}
/** Cria ou altera um evento (sala de competição). */
export async function adminSalvarEvento(e: Evento): Promise<CidadeConfig> {
  return gravarCidade(atual => {
    if (!atual.eventos[e.id] && Object.keys(atual.eventos).length >= MAX_EVENTOS) throw new Error(`São no máximo ${MAX_EVENTOS} eventos guardados. Apague um antigo para criar outro.`);
    return { ...atual, eventos: { ...atual.eventos, [e.id]: e } };
  });
}
/** Apaga o evento, com o placar, a sala de espera e as partidas. Primeiro ele para de receber partidas; se algo falhar no meio, continua na lista para tentar de novo. */
export async function adminApagarEvento(e: Evento): Promise<CidadeConfig> {
  await adminSalvarEvento({ ...e, cancelado: true });
  const n = await nuvem();
  const s = await token(n);
  try {
    for (const sub of SUBCOLECOES)
      for (;;) {
        const l = await n.consultar(paiEvento(e.id), { from: [{ collectionId: sub }], limit: 400 }, s.idToken);
        if (!l.length) break;
        await n.gravar(l.map(x => n.apagar(`${paiEvento(e.id)}/${sub}/${x.id}`)), s.idToken);
      }
  } catch (err) {
    throw erroNuvem(err);
  }
  return gravarCidade(atual => ({ ...atual, eventos: Object.fromEntries(Object.entries(atual.eventos).filter(([id]) => id !== e.id)) }));
}
export async function adminPlacarEvento(e: Evento): Promise<Placar> {
  const n = await nuvem();
  const s = await token(n);
  try {
    return await lerPlacar(n, s.idToken, e, '', 100);
  } catch (err) {
    throw erroNuvem(err);
  }
}
/** Tira o placar de uma pessoa do evento. */
export async function adminTirarDoEvento(e: Evento, uid: string): Promise<void> {
  const n = await nuvem();
  const s = await token(n);
  try {
    await n.gravar([n.apagar(docCompetidor(e.id, uid))], s.idToken);
  } catch (err) {
    throw erroNuvem(err);
  }
}
async function gravarCidade(f: (atual: CidadeConfig) => CidadeConfig, tirar: string | null = null): Promise<CidadeConfig> {
  const n = await nuvem();
  const s = await token(n);
  try {
    const novo = validaCidade(f(validaCidade(await n.ler(CIDADE_DOC, s.idToken))));
    const agora = Date.now();
    novo.moderacao = Object.fromEntries(Object.entries(novo.moderacao).filter(([, p]) => p.expulso > agora || p.mudo > agora));
    // No padrão, o campo não vai: assim punições e eventos continuam salvando mesmo com as regras do banco ainda na versão sem patinete ou sem local.
    const dados: Partial<CidadeConfig> = { ...novo };
    for (const k of ['patinete', 'local'] as const) if (JSON.stringify(novo[k]) === JSON.stringify(CIDADE_PADRAO[k])) delete dados[k];
    const escritas = [n.escrita(CIDADE_DOC, dados, { agora: ['atualizado'] })];
    if (tirar) escritas.push(n.apagar('cidade_presentes/' + tirar));
    await n.gravar(escritas, s.idToken);
    return copiaCidade(novo);
  } catch (e) {
    throw erroNuvem(e);
  }
}

export function resumoAvaliacoes(lista: Avaliacao[]): ResumoTeste {
  const r: ResumoTeste = { n: lista.length, aprovar: 0, ajustes: 0, reprovar: 0, media: 0 };
  for (const a of lista) r[a.voto]++;
  r.media = lista.length ? lista.reduce((s, a) => s + a.nota, 0) / lista.length : 0;
  return r;
}

export async function adminSalvar(p: Plataforma): Promise<Plataforma> {
  const n = await nuvem();
  const s = await token(n);
  // desativados sem repetidos; destaques sem repetidos, sem jogos desativados ou ainda não lançados, na ordem, no máximo 6
  const fases = validaFases(p.fases);
  const lancamentos = validaLancamentos(p.lancamentos);
  const lancado = (id: string) => faseDe(id, { ...p, fases, lancamentos }) === 'lancado';
  const desativados = [...new Set(p.desativados.filter(Boolean))];
  const destaques = [...new Set(p.destaques.filter(x => x && !desativados.includes(x) && lancado(x)))].slice(0, MAX_DESTAQUES);
  const adultos = [...new Set(p.adultos.filter(Boolean))];
  const anuncios = validaAnuncios(p.anuncios);
  try {
    await n.gravar([n.escrita('plataforma/config', { desativados, destaques, adultos, lancamentos, fases, anuncios }, { agora: ['atualizado'] })], s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
  const salvo = { desativados, destaques, adultos, lancamentos, fases, anuncios };
  guardaLocal(salvo);
  return salvo;
}
