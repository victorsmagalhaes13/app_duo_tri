'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { CATEGORIES, GAMES, RANKINGS, searchGames, type Game, type GameRecord } from '@/lib/games';
import { fmtNumero } from '@/lib/cidade/celular';
import { CHAVE_CARTEIRA, fmtMoedas, lerCarteira, pedagioPago } from '@/lib/cidade/convivencia';
import { MAX_FAVORITOS, useFavoritos, type Favoritos } from '@/lib/favoritos';
import { faseDe, jogosNoSite, usePlataforma, type Fase } from '@/lib/plataforma';
import { jogosParaTestar, useMinhasAvaliacoes } from '@/lib/testes';
import { sfx, storeGet, type ContaAPI, type ContaState, type PedidoStatus, type Posicao, type Voto } from '@/lib/store';
import { estaLogado, fmtValor, GoogleIcon, Login, quando, RankingJogo, STATUS, useConta } from './Conta';
import { GameArt } from './GameArt';
import { ArrowIcon, CloseIcon, FlaskIcon, SearchIcon, StarIcon, TrophyIcon } from './Icons';
import { LinksLegais } from './Legal';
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

      <footer className="foot">
        <LinksLegais />
      </footer>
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

  // Testador aprovado ganha a aba "Testes" (perfil#testes abre direto nela).
  const testador = st.teste?.status === 'aprovado';
  const [aba, setAba] = useState<'perfil' | 'testes'>('perfil');
  useEffect(() => {
    if (window.location.hash === '#testes') setAba('testes');
  }, []);
  useEffect(() => {
    api.testes?.atualizar().catch(() => {});
  }, [api]);
  const abaAtual = testador ? aba : 'perfil';
  const irAba = (a: 'perfil' | 'testes') => {
    setAba(a);
    try {
      history.replaceState(history.state, '', a === 'testes' ? '#testes' : location.pathname + location.search);
    } catch {
      /* sem history */
    }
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

      {testador && (
        <nav className="tabs perfil-abas" aria-label="Seções do perfil">
          <button className="tab" aria-pressed={abaAtual === 'perfil'} onClick={() => irAba('perfil')} style={{ '--c': 'var(--brand)' } as CSSProperties}>
            <TrophyIcon size={15} /> Perfil
          </button>
          <button className="tab" aria-pressed={abaAtual === 'testes'} onClick={() => irAba('testes')} style={{ '--c': '#7ee0c3' } as CSSProperties}>
            <FlaskIcon size={15} /> Testes
          </button>
        </nav>
      )}

      {abaAtual === 'testes' ? (
        <TestesAba api={api} st={st} />
      ) : (
        <>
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

          {api.passaporte && <Passaporte api={api} st={st} />}
          <Conta api={api} st={st} />
          {!testador && <SejaTestador api={api} st={st} />}
        </div>
      </div>
        </>
      )}
    </>
  );
}

const dataHora = (iso: string | null | undefined) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
};

/** Inscrição no programa de testadores: o admin aprova ou recusa no painel. */
function SejaTestador({ api, st }: { api: ContaAPI; st: ContaState }) {
  const t = st.teste;
  const [motivo, setMotivo] = useState('');
  const [aparelhos, setAparelhos] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  if (!api.testes || !t) return null; // ainda não lido (ou offline na primeira vez)

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api.testes!.inscrever({ motivo, aparelhos });
      setMsg({ ok: true, t: 'Inscrição enviada. Você vê a resposta aqui no perfil.' });
      setMotivo('');
      sfx('tick');
    } catch (err) {
      setMsg({ ok: false, t: (err as Error).message });
      sfx('error');
    } finally {
      setBusy(false);
    }
  };
  const cancelar = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.testes!.cancelar();
    } catch (err) {
      setMsg({ ok: false, t: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="perfil-card conta teste-card" aria-labelledby="perfil-teste-t">
      <div className="perfil-sec-head">
        <h2 id="perfil-teste-t">
          <FlaskIcon size={16} /> Seja testador
        </h2>
      </div>
      {t.status === 'pendente' ? (
        <>
          <p className="conta-hint">
            Sua inscrição está em análise desde {dataHora(t.inscricao?.criado)}. Quando for aprovada, aparece a aba <b>Testes</b> aqui no perfil.
          </p>
          <button className="btn ghost" disabled={busy || !st.online} onClick={cancelar}>
            Cancelar inscrição
          </button>
        </>
      ) : (
        <>
          <p className="conta-hint">
            Testadores jogam os jogos novos antes de todo mundo e ajudam a decidir se estão prontos para lançar: dão nota, apontam problemas e aprovam ou
            reprovam. A equipe do Miolim analisa cada inscrição.
          </p>
          {t.status === 'recusado' && (
            <p className="conta-err">
              Sua última inscrição não foi aprovada{t.resposta ? `: “${t.resposta}”` : '.'} Você pode se inscrever de novo.
            </p>
          )}
          <form className="conta-form" onSubmit={enviar}>
            <label className="conta-label" htmlFor="teste-motivo">
              Por que você quer testar?
            </label>
            <textarea
              id="teste-motivo"
              className="teste-campo"
              value={motivo}
              onChange={e => setMotivo(e.target.value)}
              minLength={10}
              maxLength={600}
              rows={3}
              required
              placeholder="Que jogos você curte, quanto tempo joga por semana…"
            />
            <label className="conta-label" htmlFor="teste-aparelhos">
              Em que aparelhos você joga? <small>(opcional)</small>
            </label>
            <input id="teste-aparelhos" value={aparelhos} onChange={e => setAparelhos(e.target.value)} maxLength={120} placeholder="Ex.: celular Android, PC com teclado" />
            <button className="btn primary" disabled={busy || !st.online || motivo.trim().length < 10}>
              {busy ? 'Enviando…' : t.status === 'recusado' ? 'Inscrever de novo' : 'Quero ser testador'}
            </button>
          </form>
          {!st.online && <p className="conta-hint">Sem internet: a inscrição precisa de conexão.</p>}
        </>
      )}
      {msg && <p className={msg.ok ? 'conta-ok' : 'conta-err'}>{msg.t}</p>}
    </section>
  );
}

const VOTO_NOME: Record<Voto, string> = { aprovar: 'Aprovado', ajustes: 'Precisa de ajustes', reprovar: 'Reprovado' };
const FASE_TESTE: Record<Fase, string> = { desenvolvimento: 'Em desenvolvimento', implantacao: 'Quase pronto', agendado: 'Lançamento marcado', lancado: 'Lançado' };

const PEDIDO_NOME: Record<PedidoStatus, string> = { pendente: 'Em análise', aprovado: 'Aprovado: já pode avaliar', recusado: 'Não aprovado', concluido: 'Avaliado' };
const PEDIDO_COR: Record<PedidoStatus, string> = { pendente: ' v-ajustes', aprovado: ' v-aprovar', recusado: ' v-reprovar', concluido: '' };

/** O testador pede para avaliar um jogo específico (já lançado, ou em homologação que ele já avaliou); o admin aprova no painel. */
function PedirAvaliacao({ api, st, fechados }: { api: ContaAPI; st: ContaState; fechados: Game[] }) {
  const plataforma = usePlataforma();
  const [busca, setBusca] = useState('');
  const [jogo, setJogo] = useState<Game | null>(null);
  const [motivo, setMotivo] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const pedidos = useMemo(() => st.teste?.pedidos || [], [st.teste?.pedidos]);
  const sugestoes = useMemo(() => {
    if (!busca.trim()) return [];
    const abertos = new Set(pedidos.filter(p => p.status === 'pendente' || p.status === 'aprovado').map(p => p.jogo));
    return searchGames([...fechados, ...jogosNoSite(plataforma)].filter(g => !abertos.has(g.id)), busca).slice(0, 8);
  }, [busca, pedidos, fechados, plataforma]);

  const executar = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, t: ok });
      sfx('tick');
      return true;
    } catch (err) {
      setMsg({ ok: false, t: (err as Error).message });
      sfx('error');
      return false;
    } finally {
      setBusy(false);
    }
  };
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!jogo) return;
    if (await executar(() => api.testes!.pedir(jogo.id, motivo), `Pedido enviado: ${jogo.name}. A resposta aparece aqui.`)) {
      setJogo(null);
      setMotivo('');
      setBusca('');
    }
  };

  return (
    <section className="perfil-card conta" aria-labelledby="perfil-pedir-t">
      <div className="perfil-sec-head">
        <h2 id="perfil-pedir-t">
          <StarIcon size={16} /> Pedir para avaliar um jogo
        </h2>
      </div>
      <p className="conta-hint">
        Quer avaliar um jogo específico, mesmo já lançado? Faça o pedido. Se a equipe aprovar, o botão <b>Avaliar</b> aparece naquele jogo para você enviar uma avaliação.
      </p>
      {jogo ? (
        <form className="conta-form" onSubmit={enviar}>
          <label className="conta-label" htmlFor="pedir-motivo">
            Por que você quer avaliar {jogo.name}? <small>(opcional)</small>
          </label>
          <textarea
            id="pedir-motivo"
            className="teste-campo"
            value={motivo}
            onChange={e => setMotivo(e.target.value)}
            maxLength={300}
            rows={3}
            autoFocus
            placeholder="Ex.: encontrei um problema, tenho uma sugestão…"
          />
          <div className="teste-pedir-acoes">
            <button className="btn primary" disabled={busy || !st.online}>
              {busy ? 'Enviando…' : 'Enviar pedido'}
            </button>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => setJogo(null)}>
              Escolher outro
            </button>
          </div>
        </form>
      ) : (
        <div className="fav-busca">
          <label className="fav-busca-campo">
            <SearchIcon size={16} />
            <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar jogo para avaliar…" aria-label="Buscar jogo para avaliar" autoComplete="off" spellCheck={false} />
          </label>
          {sugestoes.length > 0 ? (
            <ul className="fav-sugestoes">
              {sugestoes.map(g => (
                <li key={g.id} style={{ '--accent': g.accent } as CSSProperties}>
                  <button
                    type="button"
                    onClick={() => {
                      setJogo(g);
                      setMsg(null);
                    }}
                  >
                    {g.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            busca.trim() && <p className="conta-hint">Nenhum jogo disponível com esse nome. Se você já fez o pedido, ele está na lista abaixo.</p>
          )}
        </div>
      )}
      {!st.online && <p className="conta-hint">Sem internet: o pedido precisa de conexão.</p>}
      {msg && (
        <p className={msg.ok ? 'conta-ok' : 'conta-err'} role="status">
          {msg.t}
        </p>
      )}
      {pedidos.length > 0 && (
        <ul className="perfil-lista teste-lista" aria-label="Seus pedidos">
          {pedidos.map(p => {
            const g = GAMES.find(x => x.id === p.jogo);
            if (!g) return null;
            return (
              <li key={p.jogo}>
                <span className="perfil-jogo">
                  <GameArt game={g} className="perfil-art" />
                  <span className="perfil-jogo-info">
                    <strong>{g.name}</strong>
                    <small className={'teste-sua' + PEDIDO_COR[p.status]}>{PEDIDO_NOME[p.status]}</small>
                    {p.status === 'recusado' && p.resposta && <small className="teste-resposta">“{p.resposta}”</small>}
                  </span>
                </span>
                {p.status === 'pendente' && (
                  <button
                    type="button"
                    className="btn ghost teste-avaliar"
                    disabled={busy || !st.online}
                    onClick={() => executar(() => api.testes!.cancelarPedido(p.jogo), 'Pedido cancelado.')}
                    aria-label={`Cancelar o pedido de ${g.name}`}
                  >
                    Cancelar
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Aba "Testes" (só testador aprovado): os jogos em homologação, os lançados com pedido aprovado e a avaliação de cada um. */
function TestesAba({ api, st }: { api: ContaAPI; st: ContaState }) {
  const plataforma = usePlataforma();
  const jogos = useMemo(() => jogosParaTestar(plataforma, st.teste?.pedidos), [plataforma, st.teste?.pedidos]);
  const { minhas, erro } = useMinhasAvaliacoes(api, jogos.map(g => g.id).join());
  const fechados = useMemo(() => jogos.filter(g => minhas[g.id] && !minhas[g.id]!.liberado), [jogos, minhas]);
  const feitas = fechados.length;

  return (
    <>
    <section className="perfil-card teste-aba" aria-labelledby="perfil-testes-t">
      <div className="perfil-sec-head">
        <h2 id="perfil-testes-t">
          <FlaskIcon size={16} /> Jogos para testar
        </h2>
        <small>{jogos.length ? `${feitas} de ${jogos.length} avaliados` : ''}</small>
      </div>
      <p className="conta-hint">
        Aqui ficam os jogos em homologação, que ainda não foram lançados nem aparecem no dashboard, e os já lançados que você pediu para avaliar e a equipe aprovou. Jogue e procure problemas: depois de 2 minutos de jogo, o botão <b>Avaliar</b> (no
        rodapé da tela do jogo) libera para dar nota, contar o que achou e dizer se está pronto. Enviada a avaliação, o teste de um jogo em homologação fecha e só volta se a equipe reativar; o jogo já lançado continua aberto para jogar.
      </p>
      {erro && <p className="conta-err">{erro}</p>}
      {!jogos.length ? (
        <p className="conta-hint">Nenhum jogo em teste agora. Assim que chegar um novo, ele aparece aqui.</p>
      ) : (
        <ul className="perfil-lista teste-lista">
          {jogos.map(g => {
            const a = minhas[g.id];
            const fechado = !!a && !a.liberado;
            return (
              <li key={g.id} className={fechado ? 'fechado' : undefined} style={{ '--accent': g.accent } as CSSProperties}>
                <a className="perfil-jogo" href={fechado ? undefined : g.href} aria-disabled={fechado || undefined} title={fechado ? 'Você já avaliou este jogo' : `Jogar ${g.name}`}>
                  <GameArt game={g} className="perfil-art" />
                  <span className="perfil-jogo-info">
                    <strong>{g.name}</strong>
                    <small>
                      {catNome(g)} · {FASE_TESTE[faseDe(g.id, plataforma)]}
                    </small>
                    <small className={'teste-sua' + (a ? ' v-' + a.voto : '')}>
                      {a === undefined ? '…' : a ? `Sua avaliação: ${VOTO_NOME[a.voto]} · ${'★'.repeat(a.nota)}` : 'Ainda não avaliado'}
                    </small>
                  </span>
                </a>
                {fechado ? (
                  <button type="button" className="btn ghost teste-avaliar" disabled>
                    Já avaliado
                  </button>
                ) : (
                  <a className="btn ghost teste-avaliar" href={g.href}>
                    {a ? 'Testar de novo' : 'Jogar e avaliar'}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
    <PedirAvaliacao api={api} st={st} fechados={fechados} />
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

/** Número do passaporte: gerado sozinho no login; aqui dá para gerar (se faltou) ou trocar por outro. */
function Passaporte({ api, st }: { api: ContaAPI; st: ContaState }) {
  const [certeza, setCerteza] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => {
    api.passaporte!.atualizar().catch(() => {});
  }, [api]);
  const numero = st.passaporte;
  const daCidade = st.teste?.status === 'aprovado' || !!st.teste?.admin;
  const pedagio = daCidade ? pedagioPago(lerCarteira(storeGet(CHAVE_CARTEIRA, null))) : null;

  const gerar = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const n = await api.passaporte!.gerar();
      setMsg({ ok: true, t: `Número gerado: ${fmtNumero(n)}.` });
      sfx('score');
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message });
      sfx('error');
    } finally {
      setBusy(false);
      setCerteza(false);
    }
  };

  return (
    <section className="perfil-card conta" aria-labelledby="perfil-pass-t">
      <div className="perfil-sec-head">
        <h2 id="perfil-pass-t">Passaporte</h2>
      </div>
      {numero ? (
        <p className="perfil-passaporte">{fmtNumero(numero)}</p>
      ) : (
        <p className="conta-hint">{numero === null ? 'Sua conta ainda não tem um número de passaporte.' : st.online ? 'Carregando o número…' : 'Sem internet: o número aparece quando a conexão voltar.'}</p>
      )}
      <p className="conta-hint">
        É o número da sua conta no Miolim. {daCidade ? 'Na Miolim City, é com ele que outra pessoa salva seu contato no celular, manda mensagem e liga para você.' : 'Quem tiver o número pode encontrar o seu apelido.'}
      </p>
      {pedagio && <p className="conta-ok">Pedágio do patinete pago hoje: {fmtMoedas(pedagio.valor)}.</p>}
      {certeza ? (
        <>
          <p className="conta-hint">
            <b>Trocar de número?</b> O {fmtNumero(numero || '')} deixa de funcionar, e quem salvou você vai precisar do novo.
          </p>
          <div className="conta-row">
            <button type="button" className="btn primary" disabled={busy || !st.online} onClick={gerar}>
              {busy ? 'Gerando…' : 'Trocar número'}
            </button>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => setCerteza(false)}>
              Cancelar
            </button>
          </div>
        </>
      ) : (
        <button type="button" className={numero ? 'btn ghost' : 'btn primary'} disabled={busy || !st.online || numero === undefined} onClick={numero ? () => setCerteza(true) : gerar}>
          {busy ? 'Gerando…' : numero ? 'Gerar outro número' : 'Gerar número do passaporte'}
        </button>
      )}
      {msg && (
        <p className={msg.ok ? 'conta-ok' : 'conta-err'} role="status">
          {msg.t}
        </p>
      )}
    </section>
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
      {api.excluir && <ExcluirConta api={api} st={st} />}
    </section>
  );
}

/** Excluir a conta e os dados dela na nuvem (LGPD e exigência da Play Store). */
function ExcluirConta({ api, st }: { api: ContaAPI; st: ContaState }) {
  const [aberto, setAberto] = useState(false);
  const [aparelho, setAparelho] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [link, setLink] = useState<'nao' | 'pedir' | 'enviado'>('nao');
  const email = st.user?.email;

  const excluir = async () => {
    setBusy(true);
    setErro(null);
    try {
      await api.excluir!({ chaves: RANKINGS.map(r => r.key), jogos: GAMES.map(g => g.id), aparelho });
      window.location.replace('./');
    } catch (e) {
      if ((e as { code?: string }).code === 'reentrar') setLink('pedir');
      setErro((e as Error).message);
      setBusy(false);
    }
  };
  const pedirLink = async () => {
    setBusy(true);
    setErro(null);
    try {
      await api.enviarLink(email!);
      setLink('enviado');
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!aberto) {
    return (
      <button type="button" className="link-btn" onClick={() => setAberto(true)}>
        Excluir minha conta
      </button>
    );
  }
  return (
    <div className="conta-sec" role="group" aria-label="Excluir conta">
      <p className="conta-hint">
        <b>Excluir sua conta?</b> Apaga de vez o login, o apelido, o progresso na nuvem, seus placares no ranking, o número do passaporte, as mensagens do celular da Miolim City e os dados de testador. Não dá para desfazer.
      </p>
      <label className="conta-check">
        <input type="checkbox" checked={aparelho} onChange={e => setAparelho(e.target.checked)} disabled={busy} />
        Apagar também o progresso salvo neste aparelho
      </label>
      {erro && (
        <p className="conta-err" role="alert">
          {erro}
        </p>
      )}
      {link === 'enviado' && (
        <p className="conta-ok" role="status">
          Link enviado para {email}. Abra neste aparelho, volte ao perfil e exclua a conta em até 4 minutos.
        </p>
      )}
      <div className="conta-row between">
        <button type="button" className="btn ghost" disabled={busy} onClick={() => (setAberto(false), setLink('nao'), setErro(null))}>
          Cancelar
        </button>
        {link === 'nao' ? (
          <button type="button" className="btn perigo" disabled={busy || !st.online} onClick={excluir}>
            {busy ? 'Excluindo…' : 'Excluir de vez'}
          </button>
        ) : (
          link === 'pedir' &&
          email && (
            <button type="button" className="btn primary" disabled={busy || !st.online} onClick={pedirLink}>
              {busy ? 'Enviando…' : 'Enviar link de confirmação'}
            </button>
          )
        )}
      </div>
    </div>
  );
}
