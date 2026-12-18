'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { CATEGORIES, GAMES, RANKINGS, searchGames, type Game, type GameRecord } from '@/lib/games';
import { MAX_FAVORITOS, useFavoritos, type Favoritos } from '@/lib/favoritos';
import { jogosNoSite, usePlataforma } from '@/lib/plataforma';
import { sfx, storeGet, type ContaAPI, type ContaState, type Posicao } from '@/lib/store';
import { estaLogado, fmtValor, GoogleIcon, Login, quando, RankingJogo, STATUS, useConta } from './Conta';
import { GameArt } from './GameArt';
import { ArrowIcon, CloseIcon, SearchIcon, StarIcon, TrophyIcon } from './Icons';
import { Logo } from './Logo';
import { Pager } from './Pager';

/** "Meus jogos": passou disto, a lista vira páginas. */
const JOGOS_POR_PAGINA = 10;

/** Um jogo que o jogador já abriu ou pontuou (neste aparelho + o que veio da nuvem). */
type Jogado = { game: Game; vezes: number; rec: GameRecord; rank: number };

function lerJogados(): Jogado[] {
  const recentes = storeGet<string[]>('recentes', []);
  return GAMES.map(game => {
    const rank = RANKINGS.findIndex(r => r.id === game.id);
    const vezes = Number(storeGet<number>(game.id + ':aberturas', 0)) || 0;
    // Jogou = abriu, está nos recentes ou tem placar salvo (o `rec` de alguns jogos tem valor inicial, ex.: fichas do 21).
    const jogou = vezes > 0 || recentes.includes(game.id) || (rank >= 0 && storeGet<unknown>(RANKINGS[rank].key, null) != null);
    return { game, vezes, rank, jogou, rec: jogou && game.rec ? game.rec() : null };
  })
    .filter(j => j.jogou)
    .sort((a, b) => b.vezes - a.vezes || a.game.name.localeCompare(b.game.name, 'pt-BR'));
}

const catNome = (g: Game) => CATEGORIES.find(c => c.id === g.cat)?.name ?? '';
const n = (v: number) => v.toLocaleString('pt-BR');
const data = (t: number | null | undefined) => (t ? new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');

/** /perfil: tudo da conta do jogador, os jogos que joga e jogou e a posição dele no ranking de cada um. */
export default function Perfil() {
  const [api, st] = useConta();
  const logado = estaLogado(st);

  return (
    <div className="shell perfil">
      <header className="nav">
        <Logo />
        <div className="nav-actions">
          <a className="pill-btn perfil-voltar" href="./">
            <ArrowIcon size={14} />
            <span>Todos os jogos</span>
          </a>
        </div>
      </header>

      {!api || !st || st.status === 'iniciando' ? (
        <p className="conta-hint perfil-vazio">Carregando…</p>
      ) : !st.enabled ? (
        <section className="perfil-card perfil-vazio">
          <h1>Perfil</h1>
          <p className="conta-lead">As contas estão desligadas nesta versão do Miolim. Seu progresso fica salvo só neste aparelho.</p>
        </section>
      ) : !logado ? (
        <section className="perfil-card perfil-entrar conta">
          <h1>Entre para ver seu perfil</h1>
          <p className="conta-lead">
            O perfil e o ranking são só para quem entra com uma conta.
            {st.convidado && (
              <>
                {' '}
                Agora você está jogando como <b>{st.convidado}</b> (convidado), sem aparecer no ranking.
              </>
            )}
          </p>
          <Login api={api} erroConta={st.erro} />
        </section>
      ) : (
        <PerfilLogado api={api} st={st} />
      )}
    </div>
  );
}

function PerfilLogado({ api, st }: { api: ContaAPI; st: ContaState }) {
  const [jogados, setJogados] = useState<Jogado[]>([]);
  const [posicoes, setPosicoes] = useState<Record<string, Posicao> | null>(null);
  const [erroPos, setErroPos] = useState<string | null>(null);
  const [rankIdx, setRankIdx] = useState(0);
  const [pagina, setPagina] = useState(1);
  const rankRef = useRef<HTMLElement>(null);
  const jogosRef = useRef<HTMLElement>(null);
  const user = st.user!;
  const fav = useFavoritos();
  const [avisoFav, setAvisoFav] = useState(false);
  const alternarFav = (id: string) => {
    const ok = fav.alternar(id);
    setAvisoFav(!ok);
    sfx(ok ? 'tick' : 'error');
  };

  const recarregar = useCallback(() => setJogados(lerJogados()), []);
  useEffect(() => {
    recarregar();
    window.addEventListener('duotri:dados', recarregar);
    window.addEventListener('pageshow', recarregar);
    return () => {
      window.removeEventListener('duotri:dados', recarregar);
      window.removeEventListener('pageshow', recarregar);
    };
  }, [recarregar]);

  // Posição no ranking de cada jogo em que já pontuou (sincroniza antes de ler).
  useEffect(() => {
    if (!st.online || !api.posicoes) return;
    let vivo = true;
    setErroPos(null);
    api
      .posicoes(RANKINGS.map(r => r.key))
      .then(p => {
        if (!vivo) return;
        setPosicoes(Object.fromEntries(p.map(x => [x.key, x])));
        recarregar(); // a sincronização pode ter trazido progresso de outro aparelho
      })
      .catch(e => vivo && setErroPos((e as Error).message));
    return () => {
      vivo = false;
    };
  }, [api, st.online, recarregar]);

  // Ranking aberto por padrão: o jogo mais jogado que tem ranking.
  const padrao = useMemo(() => jogados.find(j => j.rank >= 0)?.rank ?? -1, [jogados]);
  const escolheu = useRef(false);
  useEffect(() => {
    if (!escolheu.current && padrao >= 0) setRankIdx(padrao);
  }, [padrao]);

  const verRanking = (i: number) => {
    escolheu.current = true;
    setRankIdx(i);
    rankRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const paginas = Math.max(1, Math.ceil(jogados.length / JOGOS_POR_PAGINA));
  const pag = Math.min(pagina, paginas); // a lista pode encolher ao recarregar
  const naPagina = jogados.slice((pag - 1) * JOGOS_POR_PAGINA, pag * JOGOS_POR_PAGINA);
  const irPagina = (p: number) => {
    if (p < 1 || p > paginas || p === pag) return;
    setPagina(p);
    jogosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const totalVezes = jogados.reduce((s, j) => s + j.vezes, 0);
  const vitorias = GAMES.reduce((s, g) => s + (Number(storeGet<number>(g.id + ':vitorias', 0)) || 0), 0);
  const lista = posicoes ? Object.values(posicoes) : [];
  const melhor = lista.reduce<Posicao | null>((m, p) => (!m || p.posicao < m.posicao ? p : m), null);
  const podios = lista.filter(p => p.posicao <= 3).length;
  const nome = st.apelido || 'Jogador';

  return (
    <>
      <section className="perfil-card perfil-topo">
        <div className="perfil-avatar" aria-hidden="true">
          {nome.trim().charAt(0).toUpperCase()}
        </div>
        <div className="perfil-id">
          <p className="perfil-rotulo">Seu perfil</p>
          <h1>{nome}</h1>
          <p className="perfil-meta">
            {user.provedor === 'google' ? (
              <span className="perfil-chip">
                <GoogleIcon size={13} /> Conta Google
              </span>
            ) : (
              <span className="perfil-chip">Link no e-mail</span>
            )}
            {user.email && <span>{user.email}</span>}
          </p>
        </div>
        <div className="perfil-acoes">
          <button className="btn ghost" disabled={!st.online || st.status === 'sincronizando'} onClick={() => api.sync()}>
            Sincronizar
          </button>
          <button className="btn ghost" onClick={() => api.sair().catch(() => {})}>
            Sair
          </button>
        </div>
      </section>

      <section className="perfil-stats" aria-label="Resumo">
        <Stat v={n(jogados.length)} l={jogados.length === 1 ? 'jogo jogado' : 'jogos jogados'} />
        <Stat v={n(totalVezes)} l={totalVezes === 1 ? 'partida aberta' : 'partidas abertas'} />
        <Stat v={n(vitorias)} l={vitorias === 1 ? 'vitória' : 'vitórias'} />
        <Stat v={n(lista.length)} l={lista.length === 1 ? 'jogo no ranking' : 'jogos no ranking'} />
        <Stat v={melhor ? `#${n(melhor.posicao)}` : '—'} l="melhor posição" />
        <Stat v={n(podios)} l={podios === 1 ? 'pódio (top 3)' : 'pódios (top 3)'} />
      </section>

      <FavoritosCard fav={fav} jogados={jogados} alternar={alternarFav} cheioAviso={avisoFav} />

      <div className="perfil-grid">
        <section ref={jogosRef} className="perfil-card perfil-jogos" aria-labelledby="perfil-jogos-t">
          <div className="perfil-sec-head">
            <h2 id="perfil-jogos-t">Meus jogos</h2>
            <small>{jogados.length ? 'Do mais jogado para o menos jogado' : ''}</small>
          </div>
          {!jogados.length ? (
            <p className="conta-hint">
              Você ainda não jogou nada. <a href="./">Escolha um jogo</a> e ele aparece aqui.
            </p>
          ) : (
            <>
              {erroPos && <p className="conta-err">{erroPos}</p>}
              {!st.online && <p className="conta-hint">Sem internet: as posições no ranking aparecem quando a conexão voltar.</p>}
              <ul className="perfil-lista">
                {naPagina.map(j => {
                  const r = j.rank >= 0 ? RANKINGS[j.rank] : null;
                  const pos = r && posicoes ? posicoes[r.key] : undefined;
                  return (
                    <li key={j.game.id} style={{ '--accent': j.game.accent } as CSSProperties}>
                      <a className="perfil-jogo" href={j.game.href} title={`Jogar ${j.game.name}`}>
                        <GameArt game={j.game} className="perfil-art" />
                        <span className="perfil-jogo-info">
                          <strong>{j.game.name}</strong>
                          <small>
                            {catNome(j.game)}
                            {j.vezes > 0 && ` · ${n(j.vezes)} ${j.vezes === 1 ? 'vez' : 'vezes'}`}
                            {j.rec && ` · ${j.rec[0]}: ${j.rec[1]}`}
                          </small>
                        </span>
                      </a>
                      <FavBotao fav={fav} game={j.game} alternar={alternarFav} />
                      {r ? (
                        <button type="button" className={'perfil-pos' + (pos && pos.posicao <= 3 ? ' podio' : '')} onClick={() => verRanking(j.rank)} title={`Ver ranking de ${r.name}`}>
                          {pos ? (
                            <>
                              <b>#{n(pos.posicao)}</b>
                              <small>de {n(pos.total)}</small>
                            </>
                          ) : (
                            <small>{posicoes || !st.online ? 'Sem placar' : '…'}</small>
                          )}
                        </button>
                      ) : (
                        <span className="perfil-pos sem">
                          <small>Sem ranking</small>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <Pager page={pag} total={jogados.length} size={JOGOS_POR_PAGINA} onGo={irPagina} label="Páginas de Meus jogos" />
            </>
          )}
        </section>

        <div className="perfil-lado">
          <section ref={rankRef} className="perfil-card conta" aria-labelledby="perfil-rank-t">
            <div className="perfil-sec-head">
              <h2 id="perfil-rank-t">
                <TrophyIcon size={16} /> Ranking
              </h2>
              {pos(posicoes, rankIdx) && <small>Você: {pos(posicoes, rankIdx)}</small>}
            </div>
            {!st.online ? <p className="conta-hint">O ranking aparece quando houver internet.</p> : <RankingJogo api={api} idx={rankIdx} setIdx={setRankIdx} />}
          </section>

          <Conta api={api} st={st} />
        </div>
      </div>
    </>
  );
}

function pos(posicoes: Record<string, Posicao> | null, idx: number) {
  const r = RANKINGS[idx];
  const p = r && posicoes?.[r.key];
  return p ? `#${n(p.posicao)} de ${n(p.total)} · ${fmtValor(r, p.valor)}` : null;
}

/** Estrela de favorito ao lado de um jogo (marca/desmarca). */
function FavBotao({ fav, game, alternar }: { fav: Favoritos; game: Game; alternar: (id: string) => void }) {
  const on = fav.tem(game.id);
  const bloqueado = !on && fav.cheio;
  return (
    <button
      type="button"
      className={'fav-btn' + (on ? ' on' : '')}
      aria-pressed={on}
      onClick={() => alternar(game.id)}
      title={on ? `Tirar ${game.name} dos favoritos` : bloqueado ? `Limite de ${MAX_FAVORITOS} favoritos: tire um para colocar outro` : `Colocar ${game.name} nos favoritos`}
      aria-label={on ? `Tirar ${game.name} dos favoritos` : `Colocar ${game.name} nos favoritos`}
      data-bloqueado={bloqueado || undefined}
    >
      <StarIcon size={18} filled={on} />
    </button>
  );
}

/** Favoritos: até MAX_FAVORITOS jogos, mostrados no dashboard acima das categorias. */
function FavoritosCard({ fav, jogados, alternar, cheioAviso }: { fav: Favoritos; jogados: Jogado[]; alternar: (id: string) => void; cheioAviso: boolean }) {
  const plataforma = usePlataforma();
  const ativos = useMemo(() => jogosNoSite(plataforma), [plataforma]);
  const [busca, setBusca] = useState('');
  const cardRef = useRef<HTMLElement>(null);
  // Vindo do "Editar" do dashboard (perfil#perfil-fav-t): o card só existe depois do login carregar.
  useEffect(() => {
    if (window.location.hash === '#perfil-fav-t') cardRef.current?.scrollIntoView({ block: 'start' });
  }, []);
  const escolhidos = fav.ids.map(id => GAMES.find(g => g.id === id)).filter((g): g is Game => !!g);
  // Sem busca, sugere os jogos que ele mais joga; com busca, procura em todos os jogos do site.
  const sugestoes = useMemo(() => {
    const base = busca.trim() ? searchGames(ativos, busca) : jogados.map(j => j.game).filter(g => ativos.some(a => a.id === g.id));
    return base.filter(g => !fav.ids.includes(g.id)).slice(0, 8);
  }, [busca, ativos, jogados, fav.ids]);

  return (
    <section ref={cardRef} className="perfil-card fav-card" aria-labelledby="perfil-fav-t">
      <div className="perfil-sec-head">
        <h2 id="perfil-fav-t">
          <StarIcon size={16} filled /> Favoritos
        </h2>
        <small>
          {escolhidos.length} de {MAX_FAVORITOS} · aparecem no topo da lista de jogos
        </small>
      </div>

      <ol className="fav-slots">
        {Array.from({ length: MAX_FAVORITOS }, (_, i) => {
          const g = escolhidos[i];
          if (!g) {
            return (
              <li key={'vazio' + i} className="fav-slot vazio">
                <StarIcon size={18} />
                <small>Vazio</small>
              </li>
            );
          }
          return (
            <li key={g.id} className="fav-slot" style={{ '--accent': g.accent } as CSSProperties}>
              <a href={g.href} title={`Jogar ${g.name}`}>
                <GameArt game={g} className="fav-art" />
                <strong>{g.name}</strong>
              </a>
              <div className="fav-slot-acoes">
                <button type="button" onClick={() => fav.mover(g.id, -1)} disabled={i === 0} aria-label={`Mover ${g.name} para antes`} title="Mover para antes">
                  <ArrowIcon size={13} />
                </button>
                <button type="button" onClick={() => fav.mover(g.id, 1)} disabled={i === escolhidos.length - 1} aria-label={`Mover ${g.name} para depois`} title="Mover para depois">
                  <ArrowIcon size={13} />
                </button>
                <button type="button" onClick={() => alternar(g.id)} aria-label={`Tirar ${g.name} dos favoritos`} title="Tirar dos favoritos">
                  <CloseIcon size={13} />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {fav.cheio ? (
        <p className={cheioAviso ? 'conta-err' : 'conta-hint'}>Você já tem {MAX_FAVORITOS} favoritos. Tire um para colocar outro.</p>
      ) : (
        <div className="fav-busca">
          <label className="fav-busca-campo">
            <SearchIcon size={16} />
            <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar jogo para favoritar…" aria-label="Buscar jogo para favoritar" autoComplete="off" spellCheck={false} />
          </label>
          {sugestoes.length > 0 ? (
            <ul className="fav-sugestoes">
              {sugestoes.map(g => (
                <li key={g.id} style={{ '--accent': g.accent } as CSSProperties}>
                  <button type="button" onClick={() => alternar(g.id)} title={`Colocar ${g.name} nos favoritos`}>
                    <StarIcon size={14} /> {g.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="conta-hint">{busca.trim() ? 'Nenhum jogo com esse nome.' : 'Busque um jogo ou use a estrela em “Meus jogos”.'}</p>
          )}
        </div>
      )}
    </section>
  );
}

function Stat({ v, l }: { v: string; l: string }) {
  return (
    <div className="perfil-stat">
      <b>{v}</b>
      <span>{l}</span>
    </div>
  );
}

/** Dados da conta: apelido do ranking, e-mail, datas e sincronização. */
function Conta({ api, st }: { api: ContaAPI; st: ContaState }) {
  const [nome, setNome] = useState(st.apelido || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => setNome(st.apelido || ''), [st.apelido]);
  const user = st.user!;

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.definirApelido(nome);
      setMsg({ ok: true, t: 'Apelido salvo. Ele já aparece no ranking.' });
    } catch (err) {
      setMsg({ ok: false, t: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="perfil-card conta" aria-labelledby="perfil-conta-t">
      <div className="perfil-sec-head">
        <h2 id="perfil-conta-t">Conta</h2>
      </div>
      <form className="conta-form" onSubmit={salvar}>
        <label className="conta-label" htmlFor="perfil-apelido">
          Apelido no ranking
        </label>
        <div className="conta-row">
          <input id="perfil-apelido" value={nome} onChange={e => setNome(e.target.value)} minLength={2} maxLength={24} required />
          <button className="btn ghost" disabled={busy || !st.online || nome.trim() === (st.apelido || '')}>
            Salvar
          </button>
        </div>
      </form>
      {msg && <p className={msg.ok ? 'conta-ok' : 'conta-err'}>{msg.t}</p>}

      <dl className="conta-info">
        {user.email && (
          <div>
            <dt>E-mail</dt>
            <dd>{user.email}</dd>
          </div>
        )}
        <div>
          <dt>Entrada</dt>
          <dd>{user.provedor === 'google' ? 'Conta Google' : 'Link no e-mail'}</dd>
        </div>
        <div>
          <dt>Membro desde</dt>
          <dd>{data(user.criado)}</dd>
        </div>
        <div>
          <dt>Último login</dt>
          <dd>{quando(user.ultimoLogin)}</dd>
        </div>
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
    </section>
  );
}
