'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { fold } from '@/lib/games';
import {
  ONLINE_MS,
  adminBanimentos,
  adminBanir,
  adminDesbanir,
  adminPresenca,
  adminUsuarios,
  banValendo,
  estaOnline,
  type Banimento,
  type Usuario,
} from '@/lib/plataforma';
import { quando } from './AdminEstatisticas';
import { CloseIcon, SearchIcon, UsersIcon } from './Icons';

/* Aba "Usuários" do painel admin: todas as contas e quem está online (cadastros/{uid}, gravado pelo
   public/shared/conta.js). A lista inteira é lida uma vez; depois, a cada minuto, só quem deu sinal.
   Banir: o admin escolhe o prazo e o motivo (banidos/{uid}); vencido o prazo, a conta volta sozinha. */

type Filtro = 'todos' | 'online' | 'offline' | 'banidos';
const PAGINA = 30;
const RENOVA_MS = 60_000;
const SEMANA_MS = 7 * 86_400_000;
const PROVEDOR: Record<string, string> = { google: 'Google', email: 'Link no e-mail' };

const dataHora = (t: number) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const nomeDe = (u: Usuario) => u.apelido || u.email || 'Sem apelido';

const num = (n: number) => n.toLocaleString('pt-BR');

export default function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[] | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [bans, setBans] = useState<Record<string, Banimento>>({});
  const [erroBan, setErroBan] = useState<string | null>(null);
  const [banindo, setBanindo] = useState<Usuario | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('online');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [agora, setAgora] = useState(() => Date.now());
  const topo = useRef<HTMLUListElement>(null);
  const atual = useRef<Usuario[] | null>(null);
  atual.current = usuarios;

  const atualizar = async () => {
    setCarregando(true);
    setErro(null);
    // À parte: sem as regras novas publicadas, a lista de usuários continua funcionando.
    const banimentos = adminBanimentos().then(
      b => {
        setBans(b);
        setErroBan(null);
      },
      e => setErroBan(`Banimentos indisponíveis. ${e instanceof Error ? e.message : ''}`),
    );
    try {
      setUsuarios(await adminUsuarios());
      await banimentos;
      setAgora(Date.now());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar os usuários.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    atualizar();
    const t = setInterval(async () => {
      const lista = atual.current;
      if (!lista || document.hidden) return;
      try {
        const novos = await adminPresenca(lista.reduce((m, u) => Math.max(m, u.visto || 0), 0));
        setUsuarios(l => {
          const m = new Map((l || []).map(u => [u.uid, u]));
          novos.forEach(u => m.set(u.uid, { ...u, apelido: u.apelido || m.get(u.uid)?.apelido || '' }));
          return [...m.values()];
        });
        setErro(null);
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Não foi possível atualizar quem está online.');
      }
      setAgora(Date.now());
    }, RENOVA_MS);
    return () => clearInterval(t);
  }, []);

  const desbanir = async (u: Usuario) => {
    if (!window.confirm(`Desbanir ${nomeDe(u)}? A conta volta a funcionar normalmente.`)) return;
    setOcupado(u.uid);
    setErroBan(null);
    try {
      await adminDesbanir(u.uid);
      setBans(({ [u.uid]: _, ...resto }) => resto);
    } catch (e) {
      setErroBan(e instanceof Error ? e.message : 'Não foi possível desbanir.');
    } finally {
      setOcupado(null);
    }
  };

  const todos = usuarios || [];
  const nOnline = todos.filter(u => estaOnline(u, agora)).length;
  const nBanidos = todos.filter(u => banValendo(bans[u.uid], agora)).length;
  const recentes = (campo: 'criado' | 'visto') => todos.filter(u => agora - (u[campo] || 0) < SEMANA_MS).length;

  // Online primeiro; depois, o visto mais recentemente.
  const lista = useMemo(() => {
    const q = fold(busca);
    return (usuarios || [])
      .map(u => ({ u, on: estaOnline(u, agora) }))
      .filter(({ u, on }) => (filtro === 'todos' || (filtro === 'banidos' ? banValendo(bans[u.uid], agora) : on === (filtro === 'online'))) && (!q || fold(`${u.apelido} ${u.email} ${u.uid}`).includes(q)))
      .sort((a, b) => Number(b.on) - Number(a.on) || (b.u.visto || 0) - (a.u.visto || 0) || a.u.apelido.localeCompare(b.u.apelido, 'pt-BR'));
  }, [usuarios, bans, busca, filtro, agora]);

  // A lista muda sozinha a cada minuto: se encolher, fica na última página que ainda existe.
  const paginas = Math.max(1, Math.ceil(lista.length / PAGINA));
  const pag = Math.min(pagina, paginas);
  const inicio = (pag - 1) * PAGINA;
  const irPara = (p: number) => {
    setPagina(p);
    topo.current?.scrollIntoView({ block: 'start' });
  };
  const filtrar = (f: Filtro) => {
    setFiltro(f);
    setPagina(1);
  };

  const FILTROS: [Filtro, string, number][] = [
    ['todos', 'Todos', todos.length],
    ['online', 'Online', nOnline],
    ['offline', 'Offline', todos.length - nOnline],
    ['banidos', 'Banidos', nBanidos],
  ];
  const kpis: [string, number, string][] = [
    ['Cadastrados', todos.length, '#8fb8ff'],
    ['Online agora', nOnline, '#9fe58a'],
    ['Ativos em 7 dias', recentes('visto'), '#7ee0c3'],
    ['Novos em 7 dias', recentes('criado'), '#e9b75f'],
  ];

  return (
    <section className="section">
      <div className="section-head">
        <div className="section-title">
          <span className="section-icon" style={{ '--c': '#9fe58a' } as CSSProperties}>
            <UsersIcon size={18} />
          </span>
          <div>
            <h2>Usuários</h2>
            <p>
              Quem tem conta no Miolim (convidados não aparecem). Online = com o site aberto nos últimos {ONLINE_MS / 60_000} minutos; a lista se atualiza sozinha a cada
              minuto. Contas antigas mostram só o apelido até a pessoa voltar ao site.
            </p>
          </div>
        </div>
        <button className="btn ghost admin-small" onClick={atualizar} disabled={carregando}>
          {carregando ? 'Carregando…' : 'Atualizar'}
        </button>
      </div>

      {erro && <p className="admin-alerta">{erro}</p>}
      {erroBan && (
        <p className="admin-alerta" role="alert">
          {erroBan}
        </p>
      )}

      <dl className="hero-stats estat-kpis">
        {kpis.map(([nome, n, cor]) => (
          <div key={nome} style={{ '--c': cor } as CSSProperties}>
            <dt>{nome}</dt>
            <dd>{usuarios ? num(n) : '…'}</dd>
          </div>
        ))}
      </dl>

      <div className="admin-filtros">
        <label className="search admin-busca">
          <SearchIcon size={17} />
          <input
            type="search"
            placeholder="Buscar por apelido ou e-mail…"
            value={busca}
            onChange={e => {
              setBusca(e.target.value);
              setPagina(1);
            }}
            aria-label="Buscar usuário"
            autoComplete="off"
          />
        </label>
        <nav className="tabs admin-tabs" aria-label="Situação">
          {FILTROS.map(([id, nome, n]) => (
            <button
              key={id}
              className="tab"
              aria-pressed={filtro === id}
              onClick={() => filtrar(id)}
              style={{ '--c': 'var(--ink)' } as CSSProperties}
            >
              {nome} {usuarios && <span className="n">{num(n)}</span>}
            </button>
          ))}
        </nav>
      </div>

      {lista.length ? (
        <>
          <ul className="adm-usuarios" ref={topo}>
            {lista.slice(inicio, inicio + PAGINA).map(({ u, on }) => {
              const salvo = bans[u.uid];
              const ban = banValendo(salvo, agora) ? salvo : null;
              return (
              <li key={u.uid} className={`${on ? 'on' : ''}${ban ? ' banido' : ''}`}>
                <span className="adm-usuario-dot" aria-hidden />
                <span className="adm-usuario-quem">
                  <strong>{u.apelido || 'Sem apelido'}</strong>
                  <small>{u.email || (u.visto ? 'Sem e-mail' : 'E-mail aparece quando a pessoa voltar ao site')}</small>
                  {(u.provedor || u.criado) && (
                    <small>
                      {[PROVEDOR[u.provedor], u.criado && `desde ${new Date(u.criado).toLocaleDateString('pt-BR')}`].filter(Boolean).join(' · ')}
                    </small>
                  )}
                  {ban && (
                    <small className="adm-usuario-ban">
                      <b>{ban.ate ? `Banido até ${dataHora(ban.ate)}` : 'Banido permanentemente'}</b> · {ban.motivo}
                    </small>
                  )}
                </span>
                <span className="adm-usuario-estado">
                  <b>{on ? 'Online' : 'Offline'}</b>
                  {!on && <small>{u.visto ? `visto ${quando(new Date(u.visto).toISOString(), agora)}` : 'sem registro'}</small>}
                </span>
                <span className="adm-usuario-acoes">
                  {ban && (
                    <button className="btn ghost admin-small" onClick={() => desbanir(u)} disabled={ocupado === u.uid} aria-label={`Desbanir ${nomeDe(u)}`}>
                      Desbanir
                    </button>
                  )}
                  <button
                    className={`btn ghost admin-small${ban ? '' : ' perigo'}`}
                    onClick={() => setBanindo(u)}
                    disabled={ocupado === u.uid}
                    aria-label={`${ban ? 'Alterar banimento de' : 'Banir'} ${nomeDe(u)}`}
                  >
                    {ban ? 'Alterar' : 'Banir'}
                  </button>
                </span>
              </li>
              );
            })}
          </ul>
          {paginas > 1 && (
            <nav className="adm-paginas" aria-label="Páginas de usuários">
              <button className="btn ghost admin-small" onClick={() => irPara(pag - 1)} disabled={pag === 1}>
                Anterior
              </button>
              <span aria-live="polite">
                Página {num(pag)} de {num(paginas)}
                <small>
                  {num(inicio + 1)}–{num(Math.min(inicio + PAGINA, lista.length))} de {num(lista.length)}
                </small>
              </span>
              <button className="btn ghost admin-small" onClick={() => irPara(pag + 1)} disabled={pag === paginas}>
                Próxima
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="empty admin-empty">
          <UsersIcon size={24} />
          <strong>
            {!usuarios ? (carregando ? 'Carregando…' : 'Lista indisponível') : filtro === 'online' && !busca ? 'Ninguém online agora' : filtro === 'banidos' && !busca ? 'Ninguém banido' : 'Nenhum usuário encontrado'}
          </strong>
          {usuarios && filtro !== 'todos' && (
            <button className="btn ghost admin-small" onClick={() => filtrar('todos')}>
              {busca ? 'Buscar em todos' : 'Ver todos'}
            </button>
          )}
        </div>
      )}

      {banindo && (
        <BanirDialog
          usuario={banindo}
          atual={banValendo(bans[banindo.uid], agora) ? bans[banindo.uid] : null}
          onFechar={() => setBanindo(null)}
          onBanido={b => {
            setBans(l => ({ ...l, [banindo.uid]: b }));
            setAgora(Date.now());
            setErroBan(null);
            setBanindo(null);
          }}
        />
      )}
    </section>
  );
}

type Unidade = 'horas' | 'dias' | 'semanas' | 'meses' | 'permanente';
const UNIDADES: [Unidade, string][] = [
  ['horas', 'Horas'],
  ['dias', 'Dias'],
  ['semanas', 'Semanas'],
  ['meses', 'Meses'],
  ['permanente', 'Permanente'],
];

/** Fim do banimento em ms, contado de agora (0 = permanente). */
function fimDoBan(qtd: number, un: Unidade): number {
  if (un === 'permanente') return 0;
  const d = new Date();
  if (un === 'horas') d.setTime(d.getTime() + qtd * 3_600_000);
  else if (un === 'meses') {
    const dia = d.getDate();
    d.setMonth(d.getMonth() + qtd);
    if (d.getDate() !== dia) d.setDate(0); // 31/01 + 1 mês = último dia de fevereiro
  } else d.setDate(d.getDate() + qtd * (un === 'semanas' ? 7 : 1));
  return d.getTime();
}

/** Prazo (escolhido pelo admin) e motivo do banimento. */
function BanirDialog({ usuario, atual, onFechar, onBanido }: { usuario: Usuario; atual: Banimento | null; onFechar: () => void; onBanido: (b: Banimento) => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [qtd, setQtd] = useState('7');
  const [un, setUn] = useState<Unidade>('dias');
  const [motivo, setMotivo] = useState(atual?.motivo || '');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    dlg.current?.showModal();
  }, []);

  const q = Number(qtd);
  const prazoOk = un === 'permanente' || (Number.isInteger(q) && q >= 1 && q <= 999);
  const pronto = prazoOk && motivo.trim().length >= 3;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!pronto || enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      onBanido(await adminBanir(usuario.uid, motivo, fimDoBan(q, un)));
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível banir.');
      setEnviando(false);
    }
  };

  return (
    <dialog ref={dlg} className="conta" aria-labelledby="banir-t" onClose={onFechar}>
      <form className="conta-body" onSubmit={enviar}>
        <div className="conta-head">
          <h2 id="banir-t">{atual ? 'Alterar banimento' : 'Banir usuário'}</h2>
          <button type="button" className="icon-x" onClick={() => dlg.current?.close()} aria-label="Fechar">
            <CloseIcon size={16} />
          </button>
        </div>
        <p className="conta-hint">
          <b>{nomeDe(usuario)}</b>
          {usuario.apelido && usuario.email ? ` · ${usuario.email}` : ''}
          <br />A conta deixa de salvar progresso e pontuar no ranking. A pessoa vê o prazo e o motivo e ainda pode jogar sem conta. Os placares que já estão no ranking
          continuam lá.
        </p>
        <div className="conta-form">
          <label className="conta-label" htmlFor="banir-qtd">
            Por quanto tempo
          </label>
          <div className="conta-row">
            {un !== 'permanente' && (
              <input id="banir-qtd" type="number" inputMode="numeric" min={1} max={999} step={1} required value={qtd} onChange={e => setQtd(e.target.value)} />
            )}
            <select value={un} onChange={e => setUn(e.target.value as Unidade)} aria-label="Unidade do prazo">
              {UNIDADES.map(([id, nome]) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </select>
          </div>
          <p className="conta-hint" aria-live="polite">
            {!prazoOk ? 'Informe um número inteiro de 1 a 999.' : un === 'permanente' ? 'Sem data para acabar: só volta se você desbanir.' : `Até ${dataHora(fimDoBan(q, un))}.`}
          </p>
        </div>
        <div className="conta-form">
          <label className="conta-label" htmlFor="banir-motivo">
            Motivo <small>(a pessoa vai ler)</small>
          </label>
          <textarea id="banir-motivo" className="teste-campo" required minLength={3} maxLength={300} value={motivo} onChange={e => setMotivo(e.target.value)} />
        </div>
        {erro && (
          <p className="conta-err" role="alert">
            {erro}
          </p>
        )}
        <button className="btn perigo wide" disabled={!pronto || enviando}>
          {enviando ? 'Salvando…' : atual ? 'Salvar novo prazo' : 'Banir'}
        </button>
      </form>
    </dialog>
  );
}
