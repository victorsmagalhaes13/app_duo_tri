'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CATEGORIES, GAMES, searchGames, type CategoryId } from '@/lib/games';
import { ESTAT_DIAS, adminEstatisticas, diaLocal, type EstatJogo, type Estatisticas } from '@/lib/plataforma';
import { GameArt } from './GameArt';
import { CategoryIcon, ChartIcon, ClockIcon, SearchIcon, UsersIcon } from './Icons';

/* Aba "Estatísticas" do painel admin: quantas vezes cada jogo foi aberto (contado pelo
   public/shared/salao.js em estatisticas/{id} e estatisticas_dia/{dia}_{id}). */

type Periodo = 'hoje' | '7' | '30' | 'sempre';
const PERIODOS: [Periodo, string][] = [
  ['hoje', 'Hoje'],
  ['7', '7 dias'],
  ['30', `${ESTAT_DIAS} dias`],
  ['sempre', 'Desde o início'],
];

const catOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!;
const num = (n: number) => n.toLocaleString('pt-BR');
const VAZIO: EstatJogo = { aberturas: 0, jogadores: 0, ultima: null, porDia: {} };

/** "há 5 min", "há 3 h", "ontem", "12/12/2026" */
export function quando(iso: string | null, agora: number) {
  if (!iso) return 'nunca';
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 'nunca';
  const min = Math.floor((agora - t) / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  if (h < 48) return 'ontem';
  return new Date(t).toLocaleDateString('pt-BR');
}

export default function AdminEstatisticas() {
  const [dados, setDados] = useState<Estatisticas | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>('7');
  const [busca, setBusca] = useState('');
  const [agora, setAgora] = useState(() => Date.now());

  const atualizar = async () => {
    setCarregando(true);
    setErro(null);
    try {
      setDados(await adminEstatisticas());
      setAgora(Date.now());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar as estatísticas.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    atualizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dias do período, do mais antigo para hoje.
  const diasDe = (p: Periodo) => (p === 'hoje' ? 1 : p === '7' ? 7 : ESTAT_DIAS);
  const ultimosDias = useMemo(() => Array.from({ length: ESTAT_DIAS }, (_, i) => diaLocal(ESTAT_DIAS - 1 - i, agora)), [agora]);

  const contar = (e: EstatJogo, p: Periodo) => {
    if (p === 'sempre') return e.aberturas;
    return ultimosDias.slice(-diasDe(p)).reduce((s, d) => s + (e.porDia[d] || 0), 0);
  };

  const est = (id: string) => dados?.jogos[id] || VAZIO;
  const total = (p: Periodo) => GAMES.reduce((s, g) => s + contar(est(g.id), p), 0);

  const lista = useMemo(() => {
    const achados = searchGames(GAMES, busca);
    return achados
      .map(g => ({ g, n: contar(est(g.id), periodo), e: est(g.id) }))
      .sort((a, b) => b.n - a.n || b.e.aberturas - a.e.aberturas || a.g.name.localeCompare(b.g.name, 'pt-BR'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, busca, periodo, ultimosDias]);

  const maior = Math.max(1, ...lista.map(x => x.n));
  const grafico = ultimosDias.map(d => ({ d, n: dados?.porDia[d] || 0 }));
  const maiorDia = Math.max(1, ...grafico.map(x => x.n));
  const nJogados = GAMES.filter(g => est(g.id).aberturas > 0).length;
  const jogadores = GAMES.reduce((s, g) => s + est(g.id).jogadores, 0);

  return (
    <>
      <section className="section">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon" style={{ '--c': '#8fb8ff' } as CSSProperties}>
              <ChartIcon size={18} />
            </span>
            <div>
              <h2>Estatísticas</h2>
              <p>
                Cada abertura de um jogo conta uma vez (também offline: é enviada quando a internet voltar). “Jogadores” são navegadores ou aparelhos
                diferentes que abriram o jogo.
              </p>
            </div>
          </div>
          <button className="btn ghost admin-small" onClick={atualizar} disabled={carregando}>
            {carregando ? 'Carregando…' : 'Atualizar'}
          </button>
        </div>

        {erro && <p className="admin-alerta">{erro}</p>}

        <dl className="hero-stats estat-kpis">
          <div style={{ '--c': '#9fe58a' } as CSSProperties}>
            <dt>Hoje</dt>
            <dd>{dados ? num(total('hoje')) : '…'}</dd>
          </div>
          <div style={{ '--c': '#7ee0c3' } as CSSProperties}>
            <dt>7 dias</dt>
            <dd>{dados ? num(total('7')) : '…'}</dd>
          </div>
          <div style={{ '--c': '#8fb8ff' } as CSSProperties}>
            <dt>{ESTAT_DIAS} dias</dt>
            <dd>{dados ? num(total('30')) : '…'}</dd>
          </div>
          <div style={{ '--c': '#e9b75f' } as CSSProperties}>
            <dt>Total</dt>
            <dd>{dados ? num(total('sempre')) : '…'}</dd>
          </div>
          <div style={{ '--c': '#ff7f8e' } as CSSProperties}>
            <dt>Jogos abertos</dt>
            <dd>
              {dados ? nJogados : '…'}/{GAMES.length}
            </dd>
          </div>
        </dl>

        <figure className="estat-grafico" aria-label={`Aberturas por dia nos últimos ${ESTAT_DIAS} dias`}>
          <figcaption>Aberturas por dia · últimos {ESTAT_DIAS} dias</figcaption>
          <div className="estat-barras">
            {grafico.map(({ d, n }) => (
              <span key={d} title={`${d.split('-').reverse().join('/')}: ${num(n)} ${n === 1 ? 'abertura' : 'aberturas'}`}>
                <i style={{ height: `${(n / maiorDia) * 100}%` }} />
              </span>
            ))}
          </div>
          <div className="estat-eixo">
            <span>{ultimosDias[0].split('-').reverse().slice(0, 2).join('/')}</span>
            <span>hoje</span>
          </div>
        </figure>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Por jogo</h2>
            <p>
              Ordenado pelas aberturas no período. {dados && `${num(jogadores)} jogadores somando todos os jogos.`}
            </p>
          </div>
        </div>

        <div className="admin-filtros">
          <label className="search admin-busca">
            <SearchIcon size={17} />
            <input type="search" placeholder="Buscar jogo…" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar jogo" autoComplete="off" />
          </label>
          <nav className="tabs admin-tabs" aria-label="Período">
            {PERIODOS.map(([p, nome]) => (
              <button key={p} className="tab" aria-pressed={periodo === p} onClick={() => setPeriodo(p)} style={{ '--c': 'var(--ink)' } as CSSProperties}>
                {nome}
              </button>
            ))}
          </nav>
        </div>

        {lista.length ? (
          <ol className="estat-lista">
            {lista.map(({ g, n, e }, i) => {
              const cat = catOf(g.cat);
              return (
                <li key={g.id} className={n ? '' : 'zero'} style={{ '--accent': g.accent, '--c': cat.color } as CSSProperties}>
                  <span className="estat-pos">{i + 1}</span>
                  <GameArt game={g} className="admin-art" />
                  <span className="admin-nome">
                    <strong>{g.name}</strong>
                    <small>
                      <CategoryIcon id={g.cat} size={12} /> {cat.name}
                    </small>
                    <span className="estat-barra" aria-hidden>
                      <i style={{ width: `${(n / maior) * 100}%` }} />
                    </span>
                  </span>
                  <span className="estat-nums">
                    <strong title="Aberturas no período">{dados ? num(n) : '…'}</strong>
                    <small>
                      {periodo !== 'sempre' && <span title="Aberturas desde o início">{num(e.aberturas)} no total</span>}
                      <span title="Jogadores (navegadores/aparelhos) diferentes">
                        <UsersIcon size={12} /> {num(e.jogadores)}
                      </span>
                      <span title="Última abertura">
                        <ClockIcon size={12} /> {quando(e.ultima, agora)}
                      </span>
                    </small>
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="empty admin-empty">
            <SearchIcon size={24} />
            <strong>Nenhum jogo encontrado</strong>
          </div>
        )}
      </section>
    </>
  );
}
