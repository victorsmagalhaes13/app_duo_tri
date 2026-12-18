/* Configuração geral da plataforma (jogos desativados, destaques e registro de lançamento dos jogos), editada em /painel_admin.
   Fica no Firestore (documento plataforma/config; regras em firebase/firestore.rules); o public/shared/salao.js lê ao abrir
   qualquer página, guarda em localStorage "duotri-plataforma" e avisa com o evento "duotri:plataforma". */

import { useEffect, useState } from 'react';
import { GAMES, addedTime, novidades, type Game, type Lancamentos } from './games';

/** Anúncios (Google AdSense, public/shared/anuncios.js). ativo = chave geral; banners = faixas no dashboard;
 *  intervalos = anúncio de tela cheia entre partidas/ao sair de um jogo, 1 a cada `frequencia` oportunidades. */
export type Anuncios = { ativo: boolean; banners: boolean; intervalos: boolean; frequencia: number };

/** lancamentos: registro de cada jogo no banco com a data de criação e a marca de "Novo" (ver Lancamento em lib/games.ts).
 *  adultos: jogos para maiores de 18 anos (selo no card; o salao.js mostra o aviso toda vez que o jogo abre). */
export type Plataforma = { desativados: string[]; destaques: string[]; adultos: string[]; lancamentos: Lancamentos; anuncios: Anuncios };

export const MAX_DESTAQUES = 6;
export const FREQUENCIAS = [1, 2, 3, 4, 5, 6, 8, 10];
export const ANUNCIOS_PADRAO: Anuncios = { ativo: false, banners: true, intervalos: true, frequencia: 3 };
/** Antes de o painel salvar a lista, valem os jogos com `adulto: true` no catálogo. */
export const ADULTOS_PADRAO: string[] = GAMES.filter(g => g.adulto).map(g => g.id);
export const PLATAFORMA_VAZIA: Plataforma = { desativados: [], destaques: [], adultos: ADULTOS_PADRAO, lancamentos: {}, anuncios: ANUNCIOS_PADRAO };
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
    anuncios: validaAnuncios(o.anuncios),
  };
}

/** Faixa "Em destaque" do dashboard: novidades (marcadas e lançadas há até NOVIDADE_DIAS dias) primeiro, da mais
 *  recente para a mais antiga, depois os escolhidos no painel, na ordem do painel. Passou de MAX_DESTAQUES, sai
 *  o de lançamento mais antigo (empate: o que está mais no fim). `ativos` = jogos não desativados. */
export function montarDestaques(ativos: Game[], p: Plataforma, now = Date.now()): Game[] {
  const novos = novidades(ativos, now, p.lancamentos);
  const doAdmin = p.destaques.map(id => ativos.find(g => g.id === id)).filter((g): g is Game => !!g);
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
  gravar: (escritas: Escrita[], token?: string) => Promise<unknown>;
  consultar: (pai: string, q: object, token?: string) => Promise<{ id: string; dados: Record<string, unknown> }[]>;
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

export async function adminSalvar(p: Plataforma): Promise<Plataforma> {
  const n = await nuvem();
  const s = await token(n);
  // desativados sem repetidos; destaques sem repetidos, sem jogos desativados, na ordem, no máximo 6
  const desativados = [...new Set(p.desativados.filter(Boolean))];
  const destaques = [...new Set(p.destaques.filter(x => x && !desativados.includes(x)))].slice(0, MAX_DESTAQUES);
  const adultos = [...new Set(p.adultos.filter(Boolean))];
  const lancamentos = validaLancamentos(p.lancamentos);
  const anuncios = validaAnuncios(p.anuncios);
  try {
    await n.gravar([n.escrita('plataforma/config', { desativados, destaques, adultos, lancamentos, anuncios }, { agora: ['atualizado'] })], s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
  const salvo = { desativados, destaques, adultos, lancamentos, anuncios };
  guardaLocal(salvo);
  return salvo;
}
