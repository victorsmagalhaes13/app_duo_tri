'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { addedTime, CATEGORIES, GAMES, mostPlayed, novidades as novidadesDe, playCounts, searchGames, totalWins, type CategoryId, type Game, type GameRecord, type Lancamentos } from '@/lib/games';
import { jogosNoSite, montarDestaques, usePlataforma } from '@/lib/plataforma';
import { salao, sfx, storeGet, storeSet, type Visitas } from '@/lib/store';
import { Anuncio } from './Anuncio';
import { BoasVindas } from './BoasVindas';
import { CidadeConvite } from './CidadeConvite';
import { AvisoCookies } from './Cookies';
import { LinksLegais } from './Legal';
import { ContaButton, estaLogado, useConta } from './Conta';
import { useFavoritos } from '@/lib/favoritos';
import { SLOGAN } from '@/lib/marca';
import { jogosParaTestar, useMinhasAvaliacoes } from '@/lib/testes';
import { GameArt } from './GameArt';
import { GameCard } from './GameCard';
import { JogoMisterioso } from './JogoMisterioso';
import { ArrowIcon, CategoryIcon, ClockIcon, CloseIcon, FlameIcon, FlaskIcon, GridIcon, PlayIcon, SearchIcon, SoundIcon, SparkIcon, StarIcon } from './Icons';
import { Logo } from './Logo';
import { Pager } from './Pager';

type Filter = 'todos' | CategoryId;
const FILTERS: Filter[] = ['todos', ...CATEGORIES.map(c => c.id)];

/** Regra da página: no máximo esta quantidade de jogos listados por vez, somando todas as seções. */
const PAGE_SIZE = 20;

/** Sugestão estável por dia, para quem ainda não jogou nada. */
function dailyPick(list: Game[]): Game | null {
  const day = Math.floor(Date.now() / 86_400_000);
  return list.length ? list[day % list.length] : null;
}

/** "lançado hoje", "lançado ontem", "lançado há 3 dias". */
function lancadoHa(g: Game, lanc?: Lancamentos): string {
  const dia = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000; };
  const n = Math.max(0, Math.round(dia(Date.now()) - dia(addedTime(g, lanc))));
  return n === 0 ? 'lançado hoje' : n === 1 ? 'lançado ontem' : `lançado há ${n} dias`;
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
  const [visitas, setVisitas] = useState<Visitas | null>(null);
  const [page, setPage] = useState(1);
  const [tabEdges, setTabEdges] = useState({ start: false, end: false });
  const searchRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  // Âncora fora da barra (que é sticky): scrollIntoView na própria barra grudada não rola.
  const gamesTopRef = useRef<HTMLDivElement>(null);
  const scrollOnPage = useRef(false);
  const tabsRef = useRef<HTMLElement>(null);

  // Jogos desativados, fila de lançamento e destaques escolhidos em /painel_admin (lib/plataforma.ts).
  const plataforma = usePlataforma();
  const [contaApi, conta] = useConta();
  const logado = estaLogado(conta);
  const favoritos = useFavoritos();
  // Novidades: jogos lançados há menos de NOVIDADE_DIAS dias (lib/games.ts), a mais nova primeiro.
  // Dependem do relógio do visitante, então só depois de montar (o site é estático). A cada minuto, para o
  // lançamento agendado entrar na hora.
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    setAgora(Date.now());
    const id = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  // Só jogos lançados (em desenvolvimento, implantação ou agendados ficam fora) e não desativados.
  const ativos = useMemo(() => jogosNoSite(plataforma, agora ?? Date.now()), [plataforma, agora]);
  // Data e marca de "Novo" vêm do registro no banco (plataforma.lancamentos), com o `added` do catálogo como reserva.
  const novidades = useMemo(() => (agora === null ? [] : novidadesDe(ativos, agora, plataforma.lancamentos)), [ativos, agora, plataforma]);
  // "Em destaque": novidades primeiro (a mais recente é a 1ª), depois os do painel admin; até 6, sai o mais antigo.
  const destaques = useMemo(() => (agora === null ? [] : montarDestaques(ativos, plataforma, agora)), [plataforma, ativos, agora]);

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

  // Contador geral de visitas (public/shared/salao.js); sem internet/config, o card não aparece.
  useEffect(() => {
    const atual = salao()?.visitas;
    if (atual) setVisitas(atual);
    const onVisitas = (e: Event) => setVisitas((e as CustomEvent<Visitas>).detail);
    window.addEventListener('duotri:visitas', onVisitas);
    return () => window.removeEventListener('duotri:visitas', onVisitas);
  }, []);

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

  const matches = useMemo(() => searchGames(ativos, query), [ativos, query]);
  const searching = query.trim().length > 0;

  const counts = useMemo(() => {
    const c = Object.fromEntries(FILTERS.map(f => [f, 0])) as Record<Filter, number>;
    c.todos = matches.length;
    matches.forEach(g => c[g.cat]++);
    return c;
  }, [matches]);

  const visible = filter === 'todos' ? matches : matches.filter(g => g.cat === filter);

  // Lista plana do que aparece na página (na ordem das seções), para paginar no total.
  const listed = useMemo(
    () => (searching ? visible : CATEGORIES.filter(c => filter === 'todos' || filter === c.id).flatMap(c => ativos.filter(g => g.cat === c.id))),
    [searching, visible, filter, ativos],
  );
  const pages = Math.max(1, Math.ceil(listed.length / PAGE_SIZE));
  const curPage = Math.min(page, pages);
  const pageGames = listed.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE);

  // Trocar filtro ou busca volta para a primeira página.
  useEffect(() => setPage(1), [filter, query]);

  // Abas: mostra as setas só quando há o que rolar (celular) e mantém a aba ativa à vista.
  const updateTabEdges = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setTabEdges({ start: el.scrollLeft > 4, end: el.scrollLeft < max - 4 });
  }, []);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    updateTabEdges();
    el.addEventListener('scroll', updateTabEdges, { passive: true });
    const ro = new ResizeObserver(updateTabEdges);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', updateTabEdges);
      ro.disconnect();
    };
  }, [updateTabEdges]);

  useEffect(() => {
    const el = tabsRef.current;
    const active = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !active || el.scrollWidth <= el.clientWidth) return;
    const left = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    el.scrollTo({ left, behavior: mounted ? 'smooth' : 'auto' });
  }, [filter, mounted]);

  const scrollTabs = (dir: 1 | -1) => {
    const el = tabsRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' });
  };

  const pickFilter = (f: Filter) => {
    setFilter(f);
    storeSet('hub:filtro', f);
    sfx('tick');
  };

  const goToPage = (p: number) => {
    if (p < 1 || p > pages || p === curPage) return;
    scrollOnPage.current = true;
    setPage(p);
    sfx('tick');
  };

  // Ao trocar de página, sobe até a busca/categorias depois que a nova página renderizou.
  useEffect(() => {
    if (!scrollOnPage.current) return;
    scrollOnPage.current = false;
    gamesTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [curPage]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    const api = salao();
    if (api) api.setSound(next);
    else storeSet('som', next);
  };

  const scrollToGames = () => {
    gamesTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Botões do cabeçalho: levam a uma seção da página. As de dentro da lista só existem em "Todos", sem busca e
  // na 1ª página, então a lista volta para esse estado antes; e param abaixo da barra de busca, que fica fixa.
  const irPara = (id: string, naLista = false) => {
    sfx('tick');
    if (naLista) {
      flushSync(() => {
        setQuery('');
        setFilter('todos');
        setPage(1);
      });
      storeSet('hub:filtro', 'todos');
    }
    const el = document.getElementById(id);
    if (!el) return;
    const folga = naLista ? (toolbarRef.current?.offsetHeight ?? 0) + 16 : 16;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - folga, behavior: 'smooth' });
  };

  const playRandom = () => {
    const pool = visible.length ? visible : ativos;
    const g = pool[Math.floor(Math.random() * pool.length)];
    if (!g) return;
    sfx('dice');
    setTimeout(() => (window.location.href = g.href), 180);
  };

  const lastId = recent[0];
  const featured = mounted ? ativos.find(g => g.id === lastId) || dailyPick(ativos) : null;
  const continuar = !!featured && featured.id === lastId;
  const recentGames = recent.map(id => ativos.find(g => g.id === id)).filter((g): g is Game => !!g).slice(0, 6);
  const nCategorias = CATEGORIES.filter(c => ativos.some(g => g.cat === c.id)).length;
  const catOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!;
  const newest = novidades[0] ?? null;
  const novos = new Set(novidades.map(g => g.id));
  const top = mounted ? mostPlayed(plays, ativos) : null;
  // Favoritos (escolhidos no /perfil): só para quem entrou com uma conta.
  const favGames = logado ? favoritos.ids.map(id => ativos.find(g => g.id === id)).filter((g): g is Game => !!g) : [];
  // Testador aprovado: os jogos em homologação e os lançados que ele pediu e o admin liberou, para jogar e avaliar (o resto da página não muda).
  const testador = logado && conta?.teste?.status === 'aprovado';
  const paraTestar = useMemo(
    () => (testador ? jogosParaTestar(plataforma, conta?.teste?.pedidos, agora ?? Date.now()) : []),
    [testador, plataforma, conta?.teste?.pedidos, agora],
  );
  // Já avaliado = fechado, até o admin reativar o teste.
  const { minhas: avaliados } = useMinhasAvaliacoes(contaApi, paraTestar.map(g => g.id).join());
  const testeFechado = (id: string) => !!avaliados[id] && !avaliados[id]!.liberado;

  const renderGrid = (list: Game[]) => (
    <div className="grid">
      {list.map((g, i) => (
        <GameCard
          key={g.id}
          game={g}
          index={i}
          record={records[g.id] ?? null}
          lastPlayed={mounted && lastId === g.id}
          isNew={novos.has(g.id)}
          isTop={top?.game.id === g.id}
          isAdulto={plataforma.adultos.includes(g.id)}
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
      <header className="nav com-links">
        <Logo />
        <nav className="nav-links" aria-label="Seções da página">
          {destaques.length > 0 && (
            <button className="nav-link ambar" onClick={() => irPara('destaques')}>
              <StarIcon size={15} /> Destaques
            </button>
          )}
          {logado && (
            <button className="nav-link coral" onClick={() => irPara('favoritos')}>
              <StarIcon size={15} filled /> Favoritos
            </button>
          )}
          <button className="nav-link ciano" onClick={() => { sfx('tick'); scrollToGames(); }}>
            <GridIcon size={15} /> Jogos
          </button>
          {newest && (
            <button className="nav-link ambar" onClick={() => irPara('novidades', true)}>
              <SparkIcon size={15} /> Novidades
            </button>
          )}
          {recentGames.length > 1 && (
            <button className="nav-link coral" onClick={() => irPara('recentes', true)}>
              <ClockIcon size={15} /> Recentes
            </button>
          )}
        </nav>
        <div className="nav-actions">
          <button className="pill-btn" onClick={toggleSound} aria-pressed={soundOn} title={soundOn ? 'Desligar som' : 'Ligar som'}>
            <SoundIcon on={soundOn} size={16} />
            <span>{soundOn ? 'Som ligado' : 'Som desligado'}</span>
          </button>
          <ContaButton />
        </div>
      </header>

      {/* ---------- Em destaque (novidades da semana + escolhidos em /painel_admin, até 6) ---------- */}
      {destaques.length > 0 && (
        <section id="destaques" className="destaques" aria-labelledby="destaques-titulo">
          <h2 id="destaques-titulo" className="destaques-titulo">
            <StarIcon size={15} filled /> Em destaque
          </h2>
          <div className="destaques-row">
            {destaques.map(g => (
              <a key={g.id} className="destaque" href={g.href} style={{ '--accent': g.accent } as CSSProperties}>
                {novos.has(g.id) && (
                  <span className="destaque-novo">
                    <SparkIcon size={11} /> Novo
                  </span>
                )}
                <GameArt game={g} className="destaque-art" />
                <span className="destaque-info">
                  <strong>{g.name}</strong>
                  <small>{catOf(g.cat).name} · {g.tag}</small>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Jogo misterioso: contagem até o próximo lançamento, sem revelar o jogo; 24h depois do
           lançamento, mostra o jogo lançado ---------- */}
      <JogoMisterioso plataforma={plataforma} />

      {/* ---------- Miolim City: em desenvolvimento, só admins e testadores veem ---------- */}
      <CidadeConvite />

      {/* ---------- Destaque ---------- */}
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="dot" /> {ativos.length} jogos
          </p>
          <h1>
            {SLOGAN.inicio}
            <br />
            <span className="grad">{SLOGAN.fim}</span>
          </h1>
          <p className="lead">
            Tabuleiro, cartas, quiz, arcade, corrida, luta, tiro, esporte, simulação e mundo aberto num só lugar. Jogue contra a IA ou chame alguém para dividir a tela — seus recordes ficam salvos neste dispositivo.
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
            <div style={{ '--c': '#e9b75f' } as CSSProperties}>
              <dt>
                <GridIcon size={14} /> Jogos
              </dt>
              <dd>{ativos.length}</dd>
            </div>
            <div style={{ '--c': '#8fb8ff' } as CSSProperties}>
              <dt>Categorias</dt>
              <dd>{nCategorias}</dd>
            </div>
            <div style={{ '--c': '#9fe58a' } as CSSProperties}>
              <dt>Vitórias</dt>
              <dd>{mounted ? wins : '–'}</dd>
            </div>
            {visitas && (
              <div
                style={{ '--c': '#b9a4ff' } as CSSProperties}
                title={`${visitas.total.toLocaleString('pt-BR')} visitas de ${visitas.visitantes.toLocaleString('pt-BR')} ${visitas.visitantes === 1 ? 'visitante' : 'visitantes'}`}
              >
                <dt>Visitas</dt>
                <dd>{visitas.total.toLocaleString('pt-BR')}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="feature-slot">
          {featured ? (
            <a className="feature" href={featured.href} style={{ '--accent': featured.accent } as CSSProperties}>
              <GameArt game={featured} className="feature-art" />
              <div className="feature-info">
                <span className="feature-label">
                  {continuar ? (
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
                  {continuar ? 'Continuar' : 'Jogar agora'} <ArrowIcon size={15} />
                </span>
              </div>
            </a>
          ) : (
            <div className="feature skeleton" />
          )}
        </div>
      </section>

      {/* ---------- Favoritos do jogador logado (até 6, escolhidos no /perfil), acima das categorias ---------- */}
      {logado && (
        <section id="favoritos" className="favoritos" aria-labelledby="favoritos-titulo">
          <div className="favoritos-head">
            <h2 id="favoritos-titulo" className="destaques-titulo">
              <StarIcon size={15} filled /> Seus favoritos
            </h2>
            <a className="favoritos-editar" href="perfil#perfil-fav-t">
              {favGames.length ? 'Editar' : 'Escolher favoritos'} <ArrowIcon size={13} />
            </a>
          </div>
          {favGames.length ? (
            <div className="destaques-row">
              {favGames.map(g => (
                <a key={g.id} className="destaque" href={g.href} style={{ '--accent': g.accent } as CSSProperties}>
                  <GameArt game={g} className="destaque-art" />
                  <span className="destaque-info">
                    <strong>{g.name}</strong>
                    <small>{catOf(g.cat).name} · {g.tag}</small>
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <p className="favoritos-vazio">Marque até 6 jogos como favoritos no seu perfil e eles ficam aqui, à mão.</p>
          )}
        </section>
      )}

      {/* ---------- Testador aprovado: jogos em homologação ---------- */}
      {paraTestar.length > 0 && (
        <section className="favoritos para-testar" aria-labelledby="testar-titulo">
          <div className="favoritos-head">
            <h2 id="testar-titulo" className="destaques-titulo">
              <FlaskIcon size={15} /> Para testar
            </h2>
            <a className="favoritos-editar" href="perfil#testes">
              Suas avaliações <ArrowIcon size={13} />
            </a>
          </div>
          <div className="destaques-row">
            {paraTestar.map(g => (
              <a
                key={g.id}
                className={'destaque' + (testeFechado(g.id) ? ' fechado' : '')}
                href={testeFechado(g.id) ? undefined : g.href}
                aria-disabled={testeFechado(g.id) || undefined}
                style={{ '--accent': g.accent } as CSSProperties}
              >
                <GameArt game={g} className="destaque-art" />
                <span className="destaque-info">
                  <strong>{g.name}</strong>
                  <small>{testeFechado(g.id) ? 'Já avaliado por você' : `${catOf(g.cat).name} · ${ativos.includes(g) ? 'pedido aprovado' : 'versão de teste'}`}</small>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Busca + categorias ---------- */}
      <div ref={gamesTopRef} aria-hidden="true" style={{ height: 0 }} />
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

        <div className={`tabs-wrap${tabEdges.start ? ' has-prev' : ''}${tabEdges.end ? ' has-next' : ''}`}>
        <button className="tabs-arrow prev" onClick={() => scrollTabs(-1)} aria-label="Categorias anteriores" tabIndex={-1} hidden={!tabEdges.start}>
          <ArrowIcon size={15} />
        </button>
        <nav className="tabs" aria-label="Categorias" ref={tabsRef}>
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
        <button className="tabs-arrow next" onClick={() => scrollTabs(1)} aria-label="Mais categorias" tabIndex={-1} hidden={!tabEdges.end}>
          <ArrowIcon size={15} />
        </button>
        </div>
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
              renderGrid(pageGames)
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
            {filter === 'todos' && curPage === 1 && (
              <section id="novidades" className="section spots" aria-label="Destaques">
                {top && spotlight(top.game, 'top', 'Mais jogado', `${catOf(top.game.cat).name} · ${top.plays} ${top.plays === 1 ? 'partida aberta' : 'partidas abertas'}`)}
                {newest && spotlight(newest, 'new', 'Novidade', `${catOf(newest.cat).name} · ${newest.tag} · ${lancadoHa(newest, plataforma.lancamentos)}`)}
              </section>
            )}

            {filter === 'todos' && curPage === 1 && recentGames.length > 1 && (
              <section id="recentes" className="section">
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

            {/* Anúncio (ligado/desligado no /painel_admin) entre os destaques e a lista de jogos */}
            <Anuncio anuncios={plataforma.anuncios} posicao="meio" />

            {CATEGORIES.filter(c => filter === 'todos' || filter === c.id).map(c => {
              const all = ativos.filter(g => g.cat === c.id);
              const list = pageGames.filter(g => g.cat === c.id);
              if (!list.length) return null;
              const cont = all.indexOf(list[0]) > 0;
              return (
                <section key={c.id} className="section" id={c.id} style={{ '--c': c.color } as CSSProperties}>
                  <div className="section-head">
                    <div className="section-title">
                      <span className="section-icon">
                        <CategoryIcon id={c.id} size={20} />
                      </span>
                      <div>
                        <h2>
                          {c.name}
                          {cont && <span className="section-cont"> (continuação)</span>}
                        </h2>
                        <p>{c.blurb}</p>
                      </div>
                    </div>
                    <span className="section-count">
                      {list.length < all.length
                        ? `${all.indexOf(list[0]) + 1}–${all.indexOf(list[list.length - 1]) + 1} de ${all.length}`
                        : `${all.length} ${all.length === 1 ? 'jogo' : 'jogos'}`}
                    </span>
                  </div>
                  {renderGrid(list)}
                </section>
              );
            })}
          </>
        )}

        <Pager page={curPage} total={listed.length} size={PAGE_SIZE} onGo={goToPage} label="Páginas de jogos" />

        <Anuncio anuncios={plataforma.anuncios} posicao="rodape" />
      </main>

      <footer className="foot">
        <Logo />
        <span><b>{SLOGAN.completo}</b> Tudo roda no navegador, sem instalação. Recordes ficam salvos neste dispositivo.</span>
        <LinksLegais />
      </footer>

      <AvisoCookies ativo={plataforma.anuncios.ativo} />

      {/* Aviso de entrada: jogos gratuitos + novidades (uma vez por dia) */}
      <BoasVindas novidades={novidades} total={ativos.length} pronto={mounted && agora !== null} />

    </div>
  );
}
