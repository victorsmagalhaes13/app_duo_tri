'use client';

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { CATEGORIES, GAMES, NOVIDADE_DIAS, searchGames, type CategoryId, type Game } from '@/lib/games';
import {
  MAX_DESTAQUES,
  PLATAFORMA_VAZIA,
  SESSAO_EXPIRADA,
  adminCarregar,
  adminEntrar,
  adminRetomar,
  adminSair,
  adminSalvar,
  type Plataforma,
} from '@/lib/plataforma';
import { GameArt } from './GameArt';
import { ArrowIcon, CategoryIcon, ChevronIcon, CloseIcon, LockIcon, SearchIcon, StarIcon } from './Icons';
import { Logo } from './Logo';

/* Painel admin (/painel_admin): sem link no site; o login é um usuário do Firebase listado em
   admins/ e as regras do Firestore conferem isso a cada gravação, então esconder a página aqui
   é só conveniência, não a proteção. */

type Visao = 'todos' | 'ativos' | 'desativados' | 'destaques';

const catOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!;
const porId = (id: string) => GAMES.find(g => g.id === id);
const igual = (a: Plataforma, b: Plataforma) =>
  a.destaques.join() === b.destaques.join() && [...a.desativados].sort().join() === [...b.desativados].sort().join();

export default function PainelAdmin() {
  const [fase, setFase] = useState<'inicio' | 'login' | 'pronto'>('inicio');
  const [email, setEmail] = useState('');
  const [digitada, setDigitada] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvo, setSalvo] = useState<Plataforma>(PLATAFORMA_VAZIA);
  const [rascunho, setRascunho] = useState<Plataforma>(PLATAFORMA_VAZIA);
  const [busca, setBusca] = useState('');
  const [visao, setVisao] = useState<Visao>('todos');

  const sujo = !igual(salvo, rascunho);

  const carregar = async () => {
    const p = await adminCarregar();
    // ids que não existem mais no catálogo são descartados na próxima gravação
    const limpo = { desativados: p.desativados.filter(porId), destaques: p.destaques.filter(porId) };
    setSalvo(limpo);
    setRascunho(limpo);
    setFase('pronto');
  };

  // Sessão da aba: volta direto ao painel ao recarregar a página.
  useEffect(() => {
    adminRetomar()
      .then(e => (e ? carregar() : setFase('login')))
      .catch(e => {
        adminSair();
        if (e instanceof Error && e.message) setErro(e.message);
        setFase('login');
      });
  }, []);

  // Não perder alterações ao fechar a aba.
  useEffect(() => {
    if (!sujo) return;
    const fn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [sujo]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !digitada || ocupado) return;
    setOcupado(true);
    setErro(null);
    try {
      await adminEntrar(email, digitada);
      await carregar();
      setDigitada('');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setOcupado(false);
    }
  };

  const sair = () => {
    if (sujo && !confirm('Sair sem salvar as alterações?')) return;
    adminSair();
    setErro(null);
    setSalvo(PLATAFORMA_VAZIA);
    setRascunho(PLATAFORMA_VAZIA);
    setFase('login');
  };

  const salvar = async () => {
    setOcupado(true);
    setErro(null);
    try {
      const p = await adminSalvar(rascunho);
      setSalvo(p);
      setRascunho(p);
      setAviso('Alterações publicadas na plataforma.');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setOcupado(false);
    }
  };

  /* ---------- Edição do rascunho ---------- */

  const ativo = (id: string) => !rascunho.desativados.includes(id);
  const emDestaque = (id: string) => rascunho.destaques.includes(id);

  const alternarAtivo = (id: string) =>
    setRascunho(r =>
      r.desativados.includes(id)
        ? { ...r, desativados: r.desativados.filter(x => x !== id) }
        : { desativados: [...r.desativados, id], destaques: r.destaques.filter(x => x !== id) },
    );

  const alternarDestaque = (id: string) => {
    if (emDestaque(id)) {
      setRascunho(r => ({ ...r, destaques: r.destaques.filter(x => x !== id) }));
    } else if (!ativo(id)) {
      setAviso('Ative o jogo antes de colocá-lo em destaque.');
    } else if (rascunho.destaques.length >= MAX_DESTAQUES) {
      setAviso(`Máximo de ${MAX_DESTAQUES} destaques. Remova um para incluir outro.`);
    } else {
      setRascunho(r => ({ ...r, destaques: [...r.destaques, id] }));
    }
  };

  const mover = (i: number, d: -1 | 1) =>
    setRascunho(r => {
      const j = i + d;
      if (j < 0 || j >= r.destaques.length) return r;
      const dst = [...r.destaques];
      [dst[i], dst[j]] = [dst[j], dst[i]];
      return { ...r, destaques: dst };
    });

  const todosAtivos = () => setRascunho(r => ({ ...r, desativados: [] }));

  const lista = useMemo(() => {
    const achados = searchGames(GAMES, busca);
    const filtrados = achados.filter(g =>
      visao === 'ativos' ? ativo(g.id) : visao === 'desativados' ? !ativo(g.id) : visao === 'destaques' ? emDestaque(g.id) : true,
    );
    // sem busca, na ordem das categorias do dashboard
    if (busca.trim()) return filtrados;
    return CATEGORIES.flatMap(c => filtrados.filter(g => g.cat === c.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, visao, rascunho]);

  const nAtivos = GAMES.length - rascunho.desativados.length;
  const destaqueJogos = rascunho.destaques.map(porId).filter((g): g is Game => !!g);

  /* ---------- Telas ---------- */

  if (fase !== 'pronto') {
    return (
      <div className="admin-login">
        <form className="admin-login-box" onSubmit={entrar}>
          <Logo />
          <div className="admin-login-head">
            <span className="admin-lock">
              <LockIcon size={20} />
            </span>
            <div>
              <h1>Painel admin</h1>
              <p>Gerencie os jogos e os destaques da plataforma.</p>
            </div>
          </div>
          {fase === 'inicio' ? (
            <p className="admin-muted">Verificando sessão…</p>
          ) : (
            <>
              <label className="admin-label" htmlFor="admin-email">
                E-mail
              </label>
              <div className="admin-senha">
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  required
                />
              </div>
              <label className="admin-label" htmlFor="admin-senha">
                Senha
              </label>
              <div className="admin-senha">
                <input
                  id="admin-senha"
                  type={verSenha ? 'text' : 'password'}
                  value={digitada}
                  onChange={e => setDigitada(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button type="button" className="admin-link" onClick={() => setVerSenha(v => !v)}>
                  {verSenha ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              {erro && <p className="admin-err" role="alert">{erro}</p>}
              <button className="btn primary wide" disabled={ocupado || !email || !digitada}>
                {ocupado ? 'Entrando…' : 'Entrar'}
              </button>
            </>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="shell admin">
      <header className="nav">
        <Logo />
        <div className="nav-actions">
          <span className="admin-pill">
            <LockIcon size={14} /> Admin
          </span>
          <a className="pill-btn" href="./" target="_blank" rel="noopener">
            <span>Ver site</span> <ArrowIcon size={14} />
          </a>
          <button className="pill-btn" onClick={sair}>
            <span>Sair</span> <CloseIcon size={14} />
          </button>
        </div>
      </header>

      <section className="admin-head">
        <div>
          <h1>Painel admin</h1>
          <p>Ative ou desative jogos e escolha até {MAX_DESTAQUES} destaques para o topo do dashboard. Nada muda para os jogadores até você salvar.</p>
        </div>
        <dl className="hero-stats admin-stats">
          <div style={{ '--c': '#9fe58a' } as CSSProperties}>
            <dt>Ativos</dt>
            <dd>
              {nAtivos}/{GAMES.length}
            </dd>
          </div>
          <div style={{ '--c': '#ff7f8e' } as CSSProperties}>
            <dt>Desativados</dt>
            <dd>{rascunho.desativados.length}</dd>
          </div>
          <div style={{ '--c': '#e9b75f' } as CSSProperties}>
            <dt>Destaques</dt>
            <dd>
              {rascunho.destaques.length}/{MAX_DESTAQUES}
            </dd>
          </div>
        </dl>
      </section>

      {/* ---------- Destaques (ordem do dashboard) ---------- */}
      <section className="section">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon" style={{ '--c': '#e9b75f' } as CSSProperties}>
              <StarIcon size={18} filled />
            </span>
            <div>
              <h2>Em destaque</h2>
              <p>
                Aparecem nesta ordem no topo da página principal. Marque a estrela na lista abaixo. Jogos lançados há menos de {NOVIDADE_DIAS} dias
                entram sozinhos antes destes (o mais novo primeiro), dentro do limite de {MAX_DESTAQUES}.
              </p>
            </div>
          </div>
          <span className="section-count">
            {destaqueJogos.length}/{MAX_DESTAQUES}
          </span>
        </div>
        {destaqueJogos.length ? (
          <ol className="admin-destaques">
            {destaqueJogos.map((g, i) => (
              <li key={g.id} style={{ '--accent': g.accent } as CSSProperties}>
                <span className="admin-pos">{i + 1}</span>
                <GameArt game={g} className="admin-art" />
                <span className="admin-nome">
                  <strong>{g.name}</strong>
                  <small>{catOf(g.cat).name}</small>
                </span>
                <span className="admin-acoes">
                  <button className="icon-x" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${g.name}`}>
                    <ChevronIcon size={16} dir="up" />
                  </button>
                  <button className="icon-x" onClick={() => mover(i, 1)} disabled={i === destaqueJogos.length - 1} aria-label={`Descer ${g.name}`}>
                    <ChevronIcon size={16} dir="down" />
                  </button>
                  <button className="icon-x" onClick={() => alternarDestaque(g.id)} aria-label={`Tirar ${g.name} dos destaques`}>
                    <CloseIcon size={16} />
                  </button>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="empty admin-empty">
            <StarIcon size={24} />
            <strong>Nenhum destaque</strong>
            <span>Sem destaques, a faixa “Em destaque” não aparece no dashboard.</span>
          </div>
        )}
      </section>

      {/* ---------- Todos os jogos ---------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Jogos</h2>
            <p>Jogo desativado some do dashboard e, se alguém abrir o link direto, vê “Jogo indisponível”.</p>
          </div>
          {rascunho.desativados.length > 0 && (
            <button className="btn ghost admin-small" onClick={todosAtivos}>
              Ativar todos
            </button>
          )}
        </div>

        <div className="admin-filtros">
          <label className="search admin-busca">
            <SearchIcon size={17} />
            <input type="search" placeholder="Buscar jogo…" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar jogo" autoComplete="off" />
          </label>
          <nav className="tabs admin-tabs" aria-label="Filtrar jogos">
            {(
              [
                ['todos', 'Todos', GAMES.length],
                ['ativos', 'Ativos', nAtivos],
                ['desativados', 'Desativados', rascunho.desativados.length],
                ['destaques', 'Destaques', rascunho.destaques.length],
              ] as [Visao, string, number][]
            ).map(([v, nome, n]) => (
              <button key={v} className="tab" aria-pressed={visao === v} onClick={() => setVisao(v)} style={{ '--c': 'var(--ink)' } as CSSProperties}>
                {nome} <span className="n">{n}</span>
              </button>
            ))}
          </nav>
        </div>

        {lista.length ? (
          <ul className="admin-lista">
            {lista.map(g => {
              const on = ativo(g.id);
              const star = emDestaque(g.id);
              const cat = catOf(g.cat);
              return (
                <li key={g.id} className={on ? '' : 'off'} style={{ '--accent': g.accent, '--c': cat.color } as CSSProperties}>
                  <GameArt game={g} className="admin-art" />
                  <span className="admin-nome">
                    <strong>{g.name}</strong>
                    <small>
                      <CategoryIcon id={g.cat} size={12} /> {cat.name} · {g.tag}
                    </small>
                  </span>
                  <span className="admin-acoes">
                    <button
                      className={`admin-star${star ? ' on' : ''}`}
                      onClick={() => alternarDestaque(g.id)}
                      aria-pressed={star}
                      disabled={!on}
                      title={!on ? 'Jogo desativado' : star ? 'Tirar dos destaques' : 'Colocar em destaque'}
                    >
                      <StarIcon size={17} filled={star} />
                      <span>{star ? `Destaque ${rascunho.destaques.indexOf(g.id) + 1}` : 'Destacar'}</span>
                    </button>
                    <label className="admin-switch" title={on ? 'Desativar jogo' : 'Ativar jogo'}>
                      <input type="checkbox" role="switch" checked={on} onChange={() => alternarAtivo(g.id)} aria-label={`${g.name} ativo`} />
                      <span className="admin-switch-ui" aria-hidden />
                      <span className="admin-switch-txt">{on ? 'Ativo' : 'Desativado'}</span>
                    </label>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty admin-empty">
            <SearchIcon size={24} />
            <strong>Nenhum jogo encontrado</strong>
          </div>
        )}
      </section>

      {/* ---------- Barra de gravação ---------- */}
      <div className={`admin-bar${sujo || erro || aviso ? ' show' : ''}`} role="status">
        <span className={erro ? 'admin-err' : aviso && !sujo ? 'admin-ok' : ''}>
          {erro || (sujo ? 'Alterações não salvas' : aviso) || ''}
          {aviso && sujo && <small> · {aviso}</small>}
        </span>
        {sujo && (
          <span className="admin-bar-btns">
            <button className="btn ghost" onClick={() => { setRascunho(salvo); setErro(null); }} disabled={ocupado}>
              Descartar
            </button>
            <button className="btn primary" onClick={salvar} disabled={ocupado}>
              {ocupado ? 'Salvando…' : 'Salvar'}
            </button>
          </span>
        )}
        {erro === SESSAO_EXPIRADA && (
          <button className="btn ghost" onClick={sair}>
            Entrar de novo
          </button>
        )}
      </div>
    </div>
  );
}
