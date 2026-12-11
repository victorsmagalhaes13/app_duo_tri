/* Configuração geral da plataforma (jogos desativados e destaques), editada em /painel_admin.
   Fica no Firestore (documento plataforma/config; regras em firebase/firestore.rules); o public/shared/salao.js lê ao abrir
   qualquer página, guarda em localStorage "duotri-plataforma" e avisa com o evento "duotri:plataforma". */

import { useEffect, useState } from 'react';

export type Plataforma = { desativados: string[]; destaques: string[] };

export const MAX_DESTAQUES = 6;
export const PLATAFORMA_VAZIA: Plataforma = { desativados: [], destaques: [] };
const CACHE_KEY = 'duotri-plataforma';

function valida(p: unknown): Plataforma | null {
  const o = p as Partial<Plataforma> | null;
  if (!o || !Array.isArray(o.desativados) || !Array.isArray(o.destaques)) return null;
  return { desativados: o.desativados.map(String), destaques: o.destaques.map(String) };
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
   Login: usuário e-mail/senha do Firebase Auth (API REST), que só é admin se existir o documento
   admins/{uid} no Firestore. Quem garante isso são as regras (firebase/firestore.rules): sem ser
   admin, a gravação de plataforma/config é recusada no servidor. */

type Escrita = unknown;
type Nuvem = {
  ativo: boolean;
  apiKey: string;
  ler: (caminho: string, token?: string) => Promise<Record<string, unknown> | null>;
  escrita: (caminho: string, dados: object, opts?: { mesclar?: boolean; agora?: string[] }) => Escrita;
  gravar: (escritas: Escrita[], token?: string) => Promise<unknown>;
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

export async function adminSalvar(p: Plataforma): Promise<Plataforma> {
  const n = await nuvem();
  const s = await token(n);
  // desativados sem repetidos; destaques sem repetidos, sem jogos desativados, na ordem, no máximo 6
  const desativados = [...new Set(p.desativados.filter(Boolean))];
  const destaques = [...new Set(p.destaques.filter(x => x && !desativados.includes(x)))].slice(0, MAX_DESTAQUES);
  try {
    await n.gravar([n.escrita('plataforma/config', { desativados, destaques }, { agora: ['atualizado'] })], s.idToken);
  } catch (e) {
    throw erroNuvem(e);
  }
  const salvo = { desativados, destaques };
  guardaLocal(salvo);
  return salvo;
}
