'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CATEGORIES, GAMES, mostPlayed, newestGame, playCounts, searchGames, totalWins, type CategoryId, type Game, type GameRecord } from '@/lib/games';
import { salao, sfx, storeGet, storeSet } from '@/lib/store';
import { ApelidoButton } from './Apelido';
import { GameArt } from './GameArt';
import { GameCard } from './GameCard';
import { ArrowIcon, CategoryIcon, ClockIcon, CloseIcon, FlameIcon, GridIcon, PlayIcon, SearchIcon, SoundIcon, SparkIcon } from './Icons';
import { Logo } from './Logo';

type Filter = 'todos' | CategoryId;
const FILTERS: Filter[] = ['todos', ...CATEGORIES.map(c => c.id)];

/** Sugestão estável por dia, para quem ainda não jogou nada. */
function dailyPick(): Game {
  const day = Math.floor(Date.now() / 86_400_000);
  return GAMES[day % GAMES.length];
}

export default function Dashboard() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('todos');
  const [mounted, setMounted] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, GameRecord>>({});
  const [wins, setWins] = useState(0);
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [soundOn, setSoundOn] = useState(true);
  const searchRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  // Dados salvos no dispositivo: só existem no navegador, então são lidos após montar.
  const loadLocal = useCallback(() => {
    setRecent(storeGet<string[]>('recentes', []).filter(id => GAMES.some(g => g.id === id)));
    setRecords(Object.fromEntries(GAMES.map(g => [g.id, g.rec ? g.rec() : null])));
    setWins(totalWins());
    setPlays(playCounts());
    setSoundOn(storeGet('som', true));
  }, []);

  useEffect(() => {
    const f = storeGet<string>('hub:filtro', 'todos');
    if ((FILTERS as string[]).includes(f)) setFilter(f as Filter);
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setQuery(q);
    loadLocal();
    setMounted(true);
    // voltar de um jogo pelo botão "voltar" do navegador restaura a página do cache
    window.addEventListener('pageshow', loadLocal);
    // progresso que chegou da nuvem (public/shared/conta.js)
    window.addEventListener('duotri:dados', loadLocal);
    return () => {
      window.removeEventListener('pageshow', loadLocal);
      window.removeEventListener('duotri:dados', loadLocal);
    };
  }, [loadLocal]);

  // "/" ou Ctrl+K focam a busca; Esc limpa.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Autofill do navegador dispara keydown sem `key` — ignora.
      if (typeof e.key !== 'string') return;
      const typing = document.activeElement instanceof HTMLInputElement;
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const matches = useMemo(() => searchGames(GAMES, query), [query]);
  const searching = query.trim().length > 0;

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { todos: matches.length, tabuleiro: 0, cartas: 0, acao: 0, 'mundo-aberto': 0 };
    matches.forEach(g => c[g.cat]++);
    return c;
  }, [matches]);

  const visible = filter === 'todos' ? matches : matches.filter(g => g.cat === filter);

  const pickFilter = (f: Filter) => {
    setFilter(f);
    storeSet('hub:filtro', f);
    sfx('tick');
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    const api = salao();
    if (api) api.setSound(next);
    else storeSet('som', next);
  };

  const scrollToGames = () => {
    toolbarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const playRandom = () => {
    const pool = visible.length ? visible : GAMES;
    const g = pool[Math.floor(Math.random() * pool.length)];
    sfx('dice');
    setTimeout(() => (window.location.href = g.href), 180);
  };

  const lastId = recent[0];
  const featured = mounted ? GAMES.find(g => g.id === lastId) || dailyPick() : null;
  const recentGames = recent.map(id => GAMES.find(g => g.id === id)!).slice(0, 6);
  const catOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!;
  const newest = newestGame();
  const top = mounted ? mostPlayed(plays) : null;

  const renderGrid = (list: Game[]) => (
    <div className="grid">
      {list.map((g, i) => (
        <GameCard
          key={g.id}
          game={g}
          index={i}
          record={records[g.id] ?? null}
          lastPlayed={mounted && lastId === g.id}
          isNew={newest.id === g.id}
          isTop={top?.game.id === g.id}
        />
      ))}
    </div>
  );

  const spotlight = (g: Game, kind: 'top' | 'new', label: string, note: string) => (
    <a key={kind} className={`spot ${kind}`} href={g.href} style={{ '--accent': g.accent } as CSSProperties}>
      <GameArt game={g} className="spot-art" />
      <span className="spot-info">
        <span className="spot-label">
          {kind === 'top' ? <FlameIcon size={13} /> : <SparkIcon size={13} />} {label}
        </span>
        <strong>{g.name}</strong>
        <small>{note}</small>
      </span>
      <span className="spot-go" aria-hidden>
        <ArrowIcon size={16} />
      </span>
    </a>
  );

  return (
    <div className="shell">
      <header className="nav">
        <Logo />
        <div className="nav-actions">
          <span className="nav-note">Tudo no navegador · sem instalar</span>
          <button className="pill-btn" onClick={toggleSound} aria-pressed={soundOn} title={soundOn ? 'Desligar som' : 'Ligar som'}>
            <SoundIcon on={soundOn} size={16} />
            <span>{soundOn ? 'Som ligado' : 'Som desligado'}</span>
          </button>
          {/* Contas desligadas por enquanto (contas: false em public/shared/config.js); para voltar, usar <ContaButton /> */}
          <ApelidoButton />
        </div>
      </header>

      {/* ---------- Destaque ---------- */}
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="dot" /> {GAMES.length} jogos · {CATEGORIES.length} mesas
          </p>
          <h1>
            Escolha a mesa.
            <br />
            <span className="grad">A partida já começou.</span>
          </h1>
          <p className="lead">
            Tabuleiro, cartas, ação e mundo aberto num só lugar. Jogue contra a IA ou chame alguém para dividir a tela — seus recordes ficam salvos neste dispositivo.
          </p>
          <div className="hero-cta">
            <button className="btn primary" onClick={scrollToGames}>
              <GridIcon size={17} /> Ver todos os jogos
            </button>
            <button className="btn ghost" onClick={playRandom}>
              <PlayIcon size={15} /> Jogo surpresa
            </button>
          </div>
          <dl className="hero-stats">
            {CATEGORIES.map(c => (
              <div key={c.id} style={{ '--c': c.color } as CSSProperties}>
                <dt>
                  <CategoryIcon id={c.id} size={14} /> {c.name}
                </dt>
                <dd>{GAMES.filter(g => g.cat === c.id).length}</dd>
              </div>
            ))}
            <div style={{ '--c': '#9fe58a' } as CSSProperties}>
              <dt>Vitórias</dt>
              <dd>{mounted ? wins : '–'}</dd>
            </div>
          </dl>
        </div>

        <div className="feature-slot">
          {featured ? (
            <a className="feature" href={featured.href} style={{ '--accent': featured.accent } as CSSProperties}>
              <GameArt game={featured} className="feature-art" />
              <div className="feature-info">
                <span className="feature-label">
                  {lastId ? (
                    <>
                      <ClockIcon size={13} /> Continue de onde parou
                    </>
                  ) : (
                    'Sugestão do dia'
                  )}
                </span>
                <strong>{featured.name}</strong>
                <span className="feature-sub">
                  {catOf(featured.cat).name} · {featured.tag}
                </span>
                <span className="feature-go">
                  {lastId ? 'Continuar' : 'Jogar agora'} <ArrowIcon size={15} />
                </span>
              </div>
            </a>
          ) : (
            <div className="feature skeleton" />
          )}
        </div>
      </section>

      {/* ---------- Busca + categorias ---------- */}
      <div className="toolbar" ref={toolbarRef}>
        <label className="search">
          <SearchIcon size={18} />
          <input
            ref={searchRef}
            type="search"
            placeholder="Buscar jogo… ex.: luta, cartas, solo"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') {
                setQuery('');
                (e.target as HTMLInputElement).blur();
              }
              if (e.key === 'Enter' && visible[0]) window.location.href = visible[0].href;
            }}
            aria-label="Buscar jogo"
            autoComplete="off"
            spellCheck={false}
          />
          {query ? (
            <button className="clear" onClick={() => { setQuery(''); searchRef.current?.focus(); }} aria-label="Limpar busca">
              <CloseIcon size={15} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </label>

        <nav className="tabs" aria-label="Categorias">
          {FILTERS.map(f => {
            const cat = f === 'todos' ? null : catOf(f);
            return (
              <button
                key={f}
                className="tab"
                aria-pressed={filter === f}
                onClick={() => pickFilter(f)}
                style={{ '--c': cat ? cat.color : 'var(--ink)' } as CSSProperties}
              >
                {cat ? <CategoryIcon id={cat.id} size={15} /> : <GridIcon size={15} />}
                {cat ? cat.name : 'Todos'}
                <span className="n">{counts[f]}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ---------- Conteúdo ---------- */}
      <main className="content">
        {searching ? (
          <section className="section">
            <div className="section-head">
              <div>
                <h2>Resultados para “{query.trim()}”</h2>
                <p>
                  {visible.length} {visible.length === 1 ? 'jogo encontrado' : 'jogos encontrados'}
                  {filter !== 'todos' && ` em ${catOf(filter).name}`}
                  {visible.length > 0 && ' · Enter abre o primeiro'}
                </p>
              </div>
            </div>
            {visible.length ? (
              renderGrid(visible)
            ) : (
              <div className="empty">
                <SearchIcon size={28} />
                <strong>Nenhum jogo com esse nome por aqui.</strong>
                <span>
                  {filter !== 'todos' && counts.todos > 0
                    ? `Há ${counts.todos} resultado(s) em outras categorias.`
                    : 'Tente outro termo, como “cartas”, “corrida” ou “solo”.'}
                </span>
                <div className="empty-actions">
                  {filter !== 'todos' && counts.todos > 0 && (
                    <button className="btn ghost" onClick={() => pickFilter('todos')}>Buscar em todas</button>
                  )}
                  <button className="btn ghost" onClick={() => setQuery('')}>Limpar busca</button>
                </div>
              </div>
            )}
          </section>
        ) : (
          <>
            {filter === 'todos' && (
              <section className="section spots" aria-label="Destaques">
                {top && spotlight(top.game, 'top', 'Mais jogado', `${catOf(top.game.cat).name} · ${top.plays} ${top.plays === 1 ? 'partida aberta' : 'partidas abertas'}`)}
                {spotlight(newest, 'new', 'Novidade', `${catOf(newest.cat).name} · ${newest.tag} · acabou de chegar`)}
              </section>
            )}

            {filter === 'todos' && recentGames.length > 1 && (
              <section className="section">
                <div className="section-head">
                  <div className="section-title">
                    <span className="section-icon" style={{ '--c': 'var(--ink)' } as CSSProperties}>
                      <ClockIcon size={18} />
                    </span>
                    <div>
                      <h2>Jogados recentemente</h2>
                      <p>Volte direto para a mesa.</p>
                    </div>
                  </div>
                </div>
                <div className="recent-row">
                  {recentGames.map(g => (
                    <a key={g.id} className="recent" href={g.href} style={{ '--accent': g.accent } as CSSProperties}>
                      <GameArt game={g} className="recent-art" />
                      <span>
                        <strong>{g.name}</strong>
                        <small>{catOf(g.cat).name}</small>
                      </span>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {CATEGORIES.filter(c => filter === 'todos' || filter === c.id).map(c => {
              const list = GAMES.filter(g => g.cat === c.id);
              return (
                <section key={c.id} className="section" id={c.id} style={{ '--c': c.color } as CSSProperties}>
                  <div className="section-head">
                    <div className="section-title">
                      <span className="section-icon">
                        <CategoryIcon id={c.id} size={20} />
                      </span>
                      <div>
                        <h2>{c.name}</h2>
                        <p>{c.blurb}</p>
                      </div>
                    </div>
                    <span className="section-count">
                      {list.length} {list.length === 1 ? 'jogo' : 'jogos'}
                    </span>
                  </div>
                  {renderGrid(list)}
                </section>
              );
            })}
          </>
        )}
      </main>

      <footer className="foot">
        <Logo />
        <span>Tudo roda no navegador, sem instalação. Recordes ficam salvos neste dispositivo.</span>
      </footer>
    </div>
  );
}
