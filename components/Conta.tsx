'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RANKINGS, type Ranking } from '@/lib/games';
import { salao, type ContaAPI, type ContaState, type RankingRow } from '@/lib/store';
import { CloseIcon } from './Icons';

/** Acompanha window.Salao.conta (carregado depois do salao.js). */
export function useConta(): [ContaAPI | null, ContaState | null] {
  const [api, setApi] = useState<ContaAPI | null>(null);
  const [st, setSt] = useState<ContaState | null>(null);
  useEffect(() => {
    let off: (() => void) | undefined;
    const attach = () => {
      const c = salao()?.conta;
      if (!c || off) return;
      setApi(c);
      setSt(c.state());
      off = c.onChange(setSt);
    };
    attach();
    window.addEventListener('duotri:conta', attach);
    return () => {
      window.removeEventListener('duotri:conta', attach);
      off?.();
    };
  }, []);
  return [api, st];
}

/** Entrou com Google ou link no e-mail (só essas contas aparecem no ranking). */
export const estaLogado = (st: ContaState | null) => !!st?.user && !st.user.anonimo;

export const STATUS: Record<ContaState['status'], string> = {
  desligado: 'Desligado',
  iniciando: 'Conectando…',
  ok: 'Sincronizado',
  sincronizando: 'Sincronizando…',
  offline: 'Offline',
  erro: 'Erro ao sincronizar',
};

export function quando(t: number | null | undefined) {
  if (!t) return 'nunca';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.round(s / 60)} min`;
  return new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function UserIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

/** "G" do Google (cores oficiais da marca, exigidas no botão de login). */
export function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Topo do dashboard: logado = atalho para o perfil; senão, "Entrar" (Google, link no e-mail ou sem conta com apelido). */
export function ContaButton() {
  const [api, st] = useConta();
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const logado = estaLogado(st);

  // Entrou (Google/link): fecha o painel de entrada.
  useEffect(() => {
    if (logado) dlg.current?.close();
  }, [logado]);

  if (!api || !st) return null;

  if (logado) {
    return (
      // Link relativo, como o resto do site (funciona em subpasta e no app nativo).
      <a className="pill-btn conta-btn apelido-btn" href="perfil" title={`Meu perfil · ${STATUS[st.status]}`}>
        <UserIcon />
        <span>{st.apelido || 'Meu perfil'}</span>
        <i className={`sync-dot s-${st.status}`} aria-label={STATUS[st.status]} />
      </a>
    );
  }

  const label = st.convidado || 'Entrar';
  return (
    <>
      <button
        className="pill-btn conta-btn apelido-btn"
        onClick={() => {
          dlg.current?.showModal();
          setOpen(true);
        }}
        title={st.convidado ? `${st.convidado} (convidado) · Entrar` : 'Entrar'}
      >
        <UserIcon />
        <span>{label}</span>
      </button>
      <dialog
        ref={dlg}
        className="conta"
        onClose={() => setOpen(false)}
        onClick={e => {
          if (e.target === dlg.current) dlg.current.close();
        }}
        aria-label="Entrar"
      >
        {open && <EntrarPanel api={api} st={st} onClose={() => dlg.current?.close()} />}
      </dialog>
    </>
  );
}

function EntrarPanel({ api, st, onClose }: { api: ContaAPI; st: ContaState; onClose: () => void }) {
  return (
    <div className="conta-body">
      <div className="conta-head">
        <h2>{st.enabled ? 'Entrar no Miolim' : 'Seu apelido'}</h2>
        <button className="icon-x" onClick={onClose} aria-label="Fechar">
          <CloseIcon size={16} />
        </button>
      </div>
      {st.enabled && !st.online && <p className="conta-note">Sem internet. Dá para jogar sem conta e entrar depois: o progresso deste aparelho vai junto.</p>}
      {st.enabled && <Login api={api} erroConta={st.erro} />}
      <Convidado api={api} st={st} onPronto={onClose} />
    </div>
  );
}

/** Entrar com Google ou com link no e-mail. */
export function Login({ api, erroConta }: { api: ContaAPI; erroConta: string | null }) {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErro(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setErro((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (await run(() => api.enviarLink(email))) setEnviado(true);
  };

  return (
    <div className="conta-sec">
      <p className="conta-lead">Com conta você entra no ranking, guarda vitórias e recordes na nuvem e continua em outro aparelho.</p>
      {api.google && api.entrarGoogle && !enviado && (
        <button type="button" className="btn ghost wide google-btn" disabled={busy} onClick={() => run(async () => void (await api.entrarGoogle!()))}>
          <GoogleIcon />
          Entrar com Google
        </button>
      )}
      {!enviado ? (
        <form className="conta-form" onSubmit={enviar}>
          <label className="conta-label" htmlFor="conta-email">
            Ou receba um link de entrada no e-mail
          </label>
          <div className="conta-row">
            <input id="conta-email" type="email" required placeholder="voce@email.com" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            <button className="btn primary" disabled={busy || !email}>
              Enviar link
            </button>
          </div>
        </form>
      ) : (
        <div className="conta-form">
          <p className="conta-hint">
            Enviamos um link para <b>{email}</b>. Abra o e-mail neste aparelho e toque no link para entrar. O progresso deste aparelho vai junto.
          </p>
          <button type="button" className="link-btn" onClick={() => setEnviado(false)}>
            Usar outro e-mail
          </button>
        </div>
      )}
      <p className="conta-hint conta-legal">
        Ao entrar, você concorda com os <a href="termos">Termos de Uso</a> e confirma que leu a <a href="privacidade">Política de Privacidade</a>. Menor de 18 anos? Entre
        com a autorização de um responsável.
      </p>
      {(erro || (!enviado && erroConta)) && <p className="conta-err">{erro || erroConta}</p>}
    </div>
  );
}

/** Jogar sem conta: só um apelido, guardado neste navegador. Não entra no ranking. */
function Convidado({ api, st, onPronto }: { api: ContaAPI; st: ContaState; onPronto: () => void }) {
  const [nome, setNome] = useState(st.convidado || '');
  const [erro, setErro] = useState<string | null>(null);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    try {
      api.definirConvidado?.(nome);
      onPronto();
    } catch (err) {
      setErro((err as Error).message);
    }
  };

  return (
    <div className="conta-sec solto">
      {st.enabled && (
        <p className="conta-ou">
          <span>ou jogue sem conta</span>
        </p>
      )}
      <form className="conta-form" onSubmit={salvar}>
        <label className="conta-label" htmlFor="conta-convidado">
          Apelido
        </label>
        <div className="conta-row">
          <input
            id="conta-convidado"
            autoComplete="off"
            required
            minLength={2}
            maxLength={24}
            placeholder="Como quer ser chamado?"
            value={nome}
            onChange={e => setNome(e.target.value)}
          />
          <button className="btn ghost" disabled={nome.trim().length < 2 || nome.trim() === (st.convidado || '')}>
            {st.convidado ? 'Salvar' : 'Jogar'}
          </button>
        </div>
      </form>
      <p className="conta-hint">
        {st.enabled
          ? 'Sem conta, o progresso fica só neste aparelho e você não aparece no ranking.'
          : 'O apelido e o progresso ficam só neste aparelho.'}
      </p>
      {erro && <p className="conta-err">{erro}</p>}
    </div>
  );
}

export const fmtValor = (r: Ranking, v: number) => (r.fmt ? r.fmt(Number(v)) : Number(v).toLocaleString('pt-BR'));

/** Top 10 de um jogo (com a posição de quem pergunta, se estiver fora do top). */
export function RankingJogo({ api, idx, setIdx }: { api: ContaAPI; idx: number; setIdx: (i: number) => void }) {
  const [rows, setRows] = useState<RankingRow[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const r = RANKINGS[idx];

  useEffect(() => {
    if (!r) return;
    let vivo = true;
    setRows(null);
    setErro(null);
    api
      .ranking(r.key, 10)
      .then(x => vivo && setRows(x))
      .catch(e => vivo && setErro((e as Error).message));
    return () => {
      vivo = false;
    };
  }, [api, r]);

  if (!r) return null;
  return (
    <>
      <select className="rank-jogo" value={idx} onChange={e => setIdx(Number(e.target.value))} aria-label="Jogo do ranking">
        {RANKINGS.map((x, i) => (
          <option key={x.key} value={i}>
            {x.name}
          </option>
        ))}
      </select>
      {erro ? (
        <p className="conta-err">{erro}</p>
      ) : !rows ? (
        <p className="conta-hint">Carregando…</p>
      ) : rows.length === 0 ? (
        <p className="conta-hint">Ninguém pontuou ainda. Seja o primeiro!</p>
      ) : (
        <ol className="rank">
          <li className="rank-head">
            <span>#</span>
            <span>Jogador</span>
            <span>{r.label}</span>
          </li>
          {rows.map(x => (
            <li key={x.posicao + (x.eu ? '-eu' : '')} className={x.eu ? 'me' : undefined}>
              <span>{x.posicao}</span>
              <span>
                {x.apelido}
                {x.eu && ' (você)'}
              </span>
              <span>{fmtValor(r, x.valor)}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
