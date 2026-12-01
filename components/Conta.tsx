'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { RANKINGS } from '@/lib/games';
import { salao, type ContaAPI, type ContaState, type RankingRow } from '@/lib/store';
import { CloseIcon } from './Icons';

/** Acompanha window.Salao.conta (carregado depois do salao.js). */
function useConta(): [ContaAPI | null, ContaState | null] {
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

const STATUS: Record<ContaState['status'], string> = {
  desligado: 'Desligado',
  iniciando: 'Conectando…',
  ok: 'Sincronizado',
  sincronizando: 'Sincronizando…',
  offline: 'Offline',
  erro: 'Erro ao sincronizar',
};

function quando(t: number | null) {
  if (!t) return 'nunca';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.round(s / 60)} min`;
  return new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function UserIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

export function ContaButton() {
  const [api, st] = useConta();
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  if (!api || !st?.enabled) return null;
  const logado = !!st.user && !st.user.anonimo;
  const label = logado ? st.apelido || 'Minha conta' : 'Entrar';

  return (
    <>
      <button
        className="pill-btn conta-btn"
        onClick={() => {
          dlg.current?.showModal();
          setOpen(true);
        }}
        title={st.user ? `${label} · ${STATUS[st.status]}` : 'Entrar'}
      >
        <UserIcon />
        <span>{label}</span>
        {st.user && <i className={`sync-dot s-${st.status}`} aria-label={STATUS[st.status]} />}
      </button>
      <dialog
        ref={dlg}
        className="conta"
        onClose={() => setOpen(false)}
        onClick={e => {
          if (e.target === dlg.current) dlg.current.close();
        }}
        aria-label="Sua conta"
      >
        {open && <ContaPanel api={api} st={st} onClose={() => dlg.current?.close()} />}
      </dialog>
    </>
  );
}

function ContaPanel({ api, st, onClose }: { api: ContaAPI; st: ContaState; onClose: () => void }) {
  const logado = !!st.user && !st.user.anonimo;
  return (
    <div className="conta-body">
      <div className="conta-head">
        <h2>{logado ? 'Sua conta' : 'Entrar no Duotri'}</h2>
        <button className="icon-x" onClick={onClose} aria-label="Fechar">
          <CloseIcon size={16} />
        </button>
      </div>

      {!st.online && (
        <p className="conta-note">Sem internet. Seu progresso continua salvo neste aparelho e sincroniza quando a conexão voltar.</p>
      )}

      {logado ? <Perfil api={api} st={st} /> : <Login api={api} />}

      {st.user && <Ranking api={api} online={st.online} />}
    </div>
  );
}

function Login({ api }: { api: ContaAPI }) {
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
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
    if (await run(() => api.enviarCodigo(email))) setEnviado(true);
  };
  const confirmar = async (e: FormEvent) => {
    e.preventDefault();
    await run(() => api.confirmarCodigo(email, codigo));
  };

  return (
    <div className="conta-sec">
      <p className="conta-lead">
        Guarde vitórias e recordes na nuvem, continue em outro aparelho e entre no ranking. Sem conta, tudo segue salvo só aqui.
      </p>
      <button className="btn primary wide" disabled={busy} onClick={() => run(api.entrarGoogle)}>
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3zM12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22zM6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14zM12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.8 9.4 6 12 6z" />
        </svg>
        Continuar com Google
      </button>
      <div className="conta-or">
        <span>ou com e-mail</span>
      </div>
      {!enviado ? (
        <form className="conta-form" onSubmit={enviar}>
          <input type="email" required placeholder="voce@email.com" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          <button className="btn ghost" disabled={busy || !email}>
            Receber código
          </button>
        </form>
      ) : (
        <form className="conta-form" onSubmit={confirmar}>
          <p className="conta-hint">
            Enviamos um código para <b>{email}</b>. Digite-o abaixo ou toque no link do e-mail.
          </p>
          <input inputMode="numeric" autoComplete="one-time-code" required placeholder="Código" value={codigo} onChange={e => setCodigo(e.target.value)} maxLength={10} />
          <button className="btn primary" disabled={busy || codigo.replace(/\D/g, '').length < 6}>
            Entrar
          </button>
          <button type="button" className="link-btn" onClick={() => { setEnviado(false); setCodigo(''); }}>
            Usar outro e-mail
          </button>
        </form>
      )}
      {erro && <p className="conta-err">{erro}</p>}
    </div>
  );
}

function Perfil({ api, st }: { api: ContaAPI; st: ContaState }) {
  const [nome, setNome] = useState(st.apelido || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => setNome(st.apelido || ''), [st.apelido]);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.definirApelido(nome);
      setMsg({ ok: true, t: 'Apelido salvo.' });
    } catch (err) {
      setMsg({ ok: false, t: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="conta-sec">
      <form className="conta-form" onSubmit={salvar}>
        <label className="conta-label" htmlFor="apelido">Apelido no ranking</label>
        <div className="conta-row">
          <input id="apelido" value={nome} onChange={e => setNome(e.target.value)} minLength={2} maxLength={24} required />
          <button className="btn ghost" disabled={busy || nome.trim() === (st.apelido || '')}>Salvar</button>
        </div>
      </form>
      {msg && <p className={msg.ok ? 'conta-ok' : 'conta-err'}>{msg.t}</p>}

      <dl className="conta-info">
        {st.user?.email && (
          <div>
            <dt>E-mail</dt>
            <dd>{st.user.email}</dd>
          </div>
        )}
        <div>
          <dt>Progresso</dt>
          <dd>
            <i className={`sync-dot s-${st.status}`} /> {STATUS[st.status]}
            {st.pendentes > 0 && ` · ${st.pendentes} ${st.pendentes === 1 ? 'alteração pendente' : 'alterações pendentes'}`}
            <small>Última sincronização: {quando(st.ultimaSync)}</small>
            {st.status === 'erro' && st.erro && <small className="conta-err">{st.erro}</small>}
          </dd>
        </div>
      </dl>

      <div className="conta-actions">
        <button className="btn ghost" disabled={!st.online || st.status === 'sincronizando'} onClick={() => api.sync()}>
          Sincronizar agora
        </button>
        <button className="btn ghost" onClick={() => api.sair().catch(() => {})}>
          Sair
        </button>
      </div>
    </div>
  );
}

function Ranking({ api, online }: { api: ContaAPI; online: boolean }) {
  const [idx, setIdx] = useState(0);
  const [rows, setRows] = useState<RankingRow[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const r = RANKINGS[idx];

  const load = useCallback(async () => {
    if (!online || !r) return;
    setRows(null);
    setErro(null);
    try {
      setRows(await api.ranking(r.key, 10));
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [api, online, r]);

  useEffect(() => {
    load();
  }, [load]);

  if (!r) return null;
  return (
    <div className="conta-sec">
      <div className="conta-row between">
        <h3>Ranking</h3>
        <select value={idx} onChange={e => setIdx(Number(e.target.value))} aria-label="Jogo do ranking">
          {RANKINGS.map((x, i) => (
            <option key={x.key} value={i}>
              {x.name}
            </option>
          ))}
        </select>
      </div>
      {!online ? (
        <p className="conta-hint">O ranking aparece quando houver internet.</p>
      ) : erro ? (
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
            <li key={x.posicao} className={x.eu ? 'me' : undefined}>
              <span>{x.posicao}</span>
              <span>{x.apelido}{x.eu && ' (você)'}</span>
              <span>{r.fmt ? r.fmt(Number(x.valor)) : Number(x.valor).toLocaleString('pt-BR')}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
