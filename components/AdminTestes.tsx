'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { GAMES, type Game } from '@/lib/games';
import {
  adminAprovarTestador,
  adminAvaliacoes,
  adminPedidos,
  adminReativarTestes,
  adminRecusarTestador,
  adminResponderPedido,
  adminRevogarTestador,
  adminTestadores,
  faseDe,
  resumoAvaliacoes,
  type AvaliacaoAdmin,
  type Fase,
  type Inscricao,
  type PedidoAdmin,
  type Plataforma,
  type ResumoTeste,
  type Testador,
} from '@/lib/plataforma';
import type { PedidoStatus, Voto } from '@/lib/store';
import { GameArt } from './GameArt';
import { ChevronIcon, FlaskIcon, StarIcon, UsersIcon } from './Icons';

/* Aba "Testes" do painel admin: inscrições para testador (inscricoes_teste/), testadores aprovados
   (testadores/), pedidos deles para avaliar um jogo específico (pedidos_teste/) e as avaliações de cada jogo (testes/{jogo}/avaliacoes/). Testador não tem acesso ao
   painel: aqui só entra conta listada em admins/. */

export const VOTO_INFO: Record<Voto, { nome: string; cor: string }> = {
  aprovar: { nome: 'Aprovado', cor: '#9fe58a' },
  ajustes: { nome: 'Precisa de ajustes', cor: '#e9b75f' },
  reprovar: { nome: 'Reprovado', cor: '#ff7f8e' },
};
const FASE_NOME: Record<Fase, string> = { desenvolvimento: 'Em desenvolvimento', implantacao: 'Homologação', agendado: 'Agendamento e implantação', lancado: 'Lançado' };
const PEDIDO_NOME: Record<PedidoStatus, string> = { pendente: 'Em análise', aprovado: 'Aprovado, aguardando a avaliação', recusado: 'Recusado', concluido: 'Avaliado' };
const nomeJogo = (id: string) => GAMES.find(g => g.id === id)?.name || id;
const dataBr = (iso: string | null | undefined) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
};

/** "3 aprovaram · 1 pediu ajustes · ★ 4,2" */
export function ResumoChip({ r }: { r: ResumoTeste }) {
  if (!r.n) return <span className="adm-teste-resumo vazio">Sem avaliações</span>;
  return (
    <span className="adm-teste-resumo" title={`${r.n} ${r.n === 1 ? 'avaliação' : 'avaliações'}`}>
      {r.aprovar > 0 && <b style={{ '--c': VOTO_INFO.aprovar.cor } as CSSProperties}>{r.aprovar} ✓</b>}
      {r.ajustes > 0 && <b style={{ '--c': VOTO_INFO.ajustes.cor } as CSSProperties}>{r.ajustes} ajustes</b>}
      {r.reprovar > 0 && <b style={{ '--c': VOTO_INFO.reprovar.cor } as CSSProperties}>{r.reprovar} ✗</b>}
      <span>
        <StarIcon size={12} filled /> {r.media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
      </span>
    </span>
  );
}

export default function AdminTestes({ plataforma }: { plataforma: Plataforma }) {
  const [inscricoes, setInscricoes] = useState<Inscricao[]>([]);
  const [testadores, setTestadores] = useState<Testador[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoAdmin[]>([]);
  const [pedidos, setPedidos] = useState<PedidoAdmin[]>([]);
  const [verRespondidos, setVerRespondidos] = useState(false);
  const [carregado, setCarregado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [recado, setRecado] = useState<Record<string, string>>({});
  const [aberto, setAberto] = useState<string | null>(null);
  const [verRecusadas, setVerRecusadas] = useState(false);

  const atualizar = async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [t, a] = await Promise.all([adminTestadores(), adminAvaliacoes()]);
      setInscricoes(t.inscricoes);
      setTestadores(t.testadores);
      setAvaliacoes(a);
      setCarregado(true);
      // À parte: sem as regras novas publicadas, o resto da aba continua funcionando.
      setPedidos(await adminPedidos());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar os testes.');
    } finally {
      setCarregando(false);
    }
  };
  useEffect(() => {
    atualizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const acao = async (chave: string, fn: () => Promise<void>) => {
    setOcupado(chave);
    setErro(null);
    try {
      await fn();
      await atualizar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setOcupado(null);
    }
  };

  const ehTestador = (uid: string) => testadores.some(t => t.uid === uid);
  /** E-mail de quem pediu; o apelido só entra se a conta não tiver e-mail registrado. */
  const emailDe = (uid: string, apelido: string) =>
    testadores.find(t => t.uid === uid)?.email || inscricoes.find(i => i.uid === uid)?.email || apelido || 'sem e-mail';
  const pendentes = inscricoes.filter(i => i.status === 'pendente' && !ehTestador(i.uid));
  const recusadas = inscricoes.filter(i => i.status === 'recusada' && !ehTestador(i.uid));

  const pedidosPendentes = pedidos.filter(p => p.status === 'pendente' && ehTestador(p.uid));
  const pedidosRespondidos = pedidos.filter(p => p.status !== 'pendente');

  // Jogos: os que estão na fila (ainda não lançados) primeiro, depois os já lançados que têm avaliações.
  const jogos = useMemo(() => {
    const porJogo = new Map<string, AvaliacaoAdmin[]>();
    for (const a of avaliacoes) porJogo.set(a.jogo, [...(porJogo.get(a.jogo) || []), a]);
    const lista: { g: Game; fase: Fase; av: AvaliacaoAdmin[]; r: ResumoTeste }[] = [];
    for (const g of GAMES) {
      const fase = faseDe(g.id, plataforma);
      const av = porJogo.get(g.id) || [];
      if (fase === 'lancado' && !av.length) continue;
      lista.push({ g, fase, av, r: resumoAvaliacoes(av) });
    }
    return lista.sort((a, b) => Number(a.fase === 'lancado') - Number(b.fase === 'lancado') || b.av.length - a.av.length || a.g.name.localeCompare(b.g.name, 'pt-BR'));
  }, [avaliacoes, plataforma]);

  return (
    <>
      <section className="section">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon" style={{ '--c': '#7ee0c3' } as CSSProperties}>
              <FlaskIcon size={18} />
            </span>
            <div>
              <h2>Testes</h2>
              <p>
                Jogadores com conta pedem para ser testadores no perfil. Aprovado, o testador ganha a aba “Testes” no perfil, joga os jogos em
                homologação e avalia cada um. Também pode pedir para avaliar um jogo específico, mesmo já lançado, e você aprova aqui. Ele não tem acesso a este painel. O voto é só uma opinião: quem avança a fila continua sendo você, na aba Lançamentos.
              </p>
            </div>
          </div>
          <button className="btn ghost admin-small" onClick={atualizar} disabled={carregando}>
            {carregando ? 'Carregando…' : 'Atualizar'}
          </button>
        </div>

        {erro && <p className="admin-alerta">{erro}</p>}

        <dl className="hero-stats estat-kpis">
          <div style={{ '--c': '#e9b75f' } as CSSProperties}>
            <dt>Inscrições</dt>
            <dd>{carregado ? pendentes.length : '…'}</dd>
          </div>
          <div style={{ '--c': '#ffb3d1' } as CSSProperties}>
            <dt>Pedidos</dt>
            <dd>{carregado ? pedidosPendentes.length : '…'}</dd>
          </div>
          <div style={{ '--c': '#7ee0c3' } as CSSProperties}>
            <dt>Testadores</dt>
            <dd>{carregado ? testadores.length : '…'}</dd>
          </div>
          <div style={{ '--c': '#8fb8ff' } as CSSProperties}>
            <dt>Avaliações</dt>
            <dd>{carregado ? avaliacoes.length : '…'}</dd>
          </div>
        </dl>
      </section>

      {/* ---------- Inscrições em análise ---------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Inscrições em análise</h2>
            <p>Aprove para liberar a aba “Testes” no perfil do jogador. Ao recusar, ele vê o seu recado e pode se inscrever de novo.</p>
          </div>
        </div>
        {!carregado ? (
          <p className="conta-hint">{carregando ? 'Carregando…' : '—'}</p>
        ) : !pendentes.length ? (
          <p className="conta-hint">Nenhuma inscrição esperando resposta.</p>
        ) : (
          <ul className="adm-teste-cards">
            {pendentes.map(i => (
              <li key={i.uid}>
                <div className="adm-teste-quem">
                  <strong>{emailDe(i.uid, i.apelido)}</strong>
                  <small>{dataBr(i.atualizado || i.criado)}</small>
                </div>
                <p className="adm-teste-texto">{i.motivo}</p>
                {i.aparelhos && (
                  <p className="adm-teste-meta">
                    <b>Aparelhos:</b> {i.aparelhos}
                  </p>
                )}
                <input
                  className="adm-teste-recado"
                  value={recado[i.uid] || ''}
                  onChange={e => setRecado(r => ({ ...r, [i.uid]: e.target.value }))}
                  maxLength={300}
                  placeholder="Recado ao recusar (opcional)"
                  aria-label={`Recado para ${emailDe(i.uid, i.apelido)} ao recusar`}
                />
                <div className="adm-teste-acoes">
                  <button className="btn primary admin-small" disabled={!!ocupado} onClick={() => acao('ok' + i.uid, () => adminAprovarTestador(i))}>
                    {ocupado === 'ok' + i.uid ? 'Aprovando…' : 'Aprovar'}
                  </button>
                  <button className="btn ghost admin-small" disabled={!!ocupado} onClick={() => acao('no' + i.uid, () => adminRecusarTestador(i, recado[i.uid] || ''))}>
                    {ocupado === 'no' + i.uid ? 'Recusando…' : 'Recusar'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {recusadas.length > 0 && (
          <div className="adm-teste-hist">
            <button className="btn ghost admin-small" onClick={() => setVerRecusadas(v => !v)} aria-expanded={verRecusadas}>
              <ChevronIcon size={14} dir={verRecusadas ? 'up' : 'down'} /> Recusadas ({recusadas.length})
            </button>
            {verRecusadas && (
              <ul className="adm-teste-linhas">
                {recusadas.map(i => (
                  <li key={i.uid}>
                    <strong>{emailDe(i.uid, i.apelido)}</strong>
                    <small>
                      {dataBr(i.atualizado)}
                      {i.resposta && ` · “${i.resposta}”`}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* ---------- Pedidos para avaliar um jogo específico ---------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Pedidos de avaliação</h2>
            <p>
              Testadores que querem avaliar um jogo específico, mesmo já lançado. Aprovado, o botão “Avaliar” aparece naquele jogo só para ele e vale uma
              avaliação. Se ele já tinha avaliado o jogo, a nova avaliação substitui a anterior.
            </p>
          </div>
        </div>
        {!carregado ? (
          <p className="conta-hint">{carregando ? 'Carregando…' : '—'}</p>
        ) : !pedidosPendentes.length ? (
          <p className="conta-hint">Nenhum pedido esperando resposta.</p>
        ) : (
          <ul className="adm-teste-cards">
            {pedidosPendentes.map(p => {
              const k = 'pedido:' + p.uid + ':' + p.jogo;
              const quem = emailDe(p.uid, p.apelido);
              return (
                <li key={k}>
                  <div className="adm-teste-quem">
                    <strong>{nomeJogo(p.jogo)}</strong>
                    <small>
                      {FASE_NOME[faseDe(p.jogo, plataforma)]} · pedido de {quem} · {dataBr(p.atualizado)}
                    </small>
                  </div>
                  {p.motivo && <p className="adm-teste-texto">{p.motivo}</p>}
                  <input
                    className="adm-teste-recado"
                    value={recado[k] || ''}
                    onChange={e => setRecado(r => ({ ...r, [k]: e.target.value }))}
                    maxLength={300}
                    placeholder="Recado ao recusar (opcional)"
                    aria-label={`Recado para ${quem} ao recusar ${nomeJogo(p.jogo)}`}
                  />
                  <div className="adm-teste-acoes">
                    <button className="btn primary admin-small" disabled={!!ocupado} onClick={() => acao('ok' + k, () => adminResponderPedido(p, true))}>
                      {ocupado === 'ok' + k ? 'Aprovando…' : 'Aprovar'}
                    </button>
                    <button className="btn ghost admin-small" disabled={!!ocupado} onClick={() => acao('no' + k, () => adminResponderPedido(p, false, recado[k]))}>
                      {ocupado === 'no' + k ? 'Recusando…' : 'Recusar'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {pedidosRespondidos.length > 0 && (
          <div className="adm-teste-hist">
            <button className="btn ghost admin-small" onClick={() => setVerRespondidos(v => !v)} aria-expanded={verRespondidos}>
              <ChevronIcon size={14} dir={verRespondidos ? 'up' : 'down'} /> Respondidos ({pedidosRespondidos.length})
            </button>
            {verRespondidos && (
              <ul className="adm-teste-linhas">
                {pedidosRespondidos.map(p => (
                  <li key={p.uid + ':' + p.jogo}>
                    <strong>{nomeJogo(p.jogo)}</strong>
                    <small>
                      {emailDe(p.uid, p.apelido)} · {PEDIDO_NOME[p.status]} · {dataBr(p.atualizado)}
                      {p.status === 'recusado' && p.resposta && ` · “${p.resposta}”`}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* ---------- Avaliações por jogo ---------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Avaliações por jogo</h2>
            <p>
              Os jogos que ainda não foram lançados (os testadores veem só os em homologação) e os já lançados que receberam avaliações. Quem já avaliou não joga
              o teste de novo até você reativar; a avaliação antiga continua aqui até ele enviar outra.
            </p>
          </div>
        </div>
        {!jogos.length ? (
          <p className="conta-hint">Nenhum jogo em teste agora.</p>
        ) : (
          <ul className="adm-teste-jogos">
            {jogos.map(({ g, fase, av, r }) => {
              const on = aberto === g.id;
              const emTeste = fase === 'implantacao';
              const fechadas = av.filter(a => !a.liberado && ehTestador(a.uid));
              return (
                <li key={g.id} style={{ '--accent': g.accent } as CSSProperties}>
                  <button type="button" className="adm-teste-jogo" onClick={() => setAberto(on ? null : g.id)} aria-expanded={on} disabled={!av.length}>
                    <GameArt game={g} className="admin-art" />
                    <span className="admin-nome">
                      <strong>{g.name}</strong>
                      <small>{FASE_NOME[fase]}</small>
                    </span>
                    <ResumoChip r={r} />
                    {av.length > 0 && <ChevronIcon size={16} dir={on ? 'up' : 'down'} />}
                  </button>
                  {on && emTeste && fechadas.length > 1 && (
                    <button type="button" className="btn ghost admin-small adm-teste-todos" disabled={!!ocupado} onClick={() => acao('rt' + g.id, () => adminReativarTestes(fechadas))}>
                      {ocupado === 'rt' + g.id ? 'Reativando…' : `Reativar teste para todos (${fechadas.length})`}
                    </button>
                  )}
                  {on && (
                    <ul className="adm-teste-avs">
                      {av.map(a => (
                        <li key={a.uid}>
                          <div className="adm-teste-av-head">
                            <b className="adm-teste-voto" style={{ '--c': VOTO_INFO[a.voto].cor } as CSSProperties}>
                              {VOTO_INFO[a.voto].nome}
                            </b>
                            <span className="adm-teste-estrelas" aria-label={`${a.nota} de 5 estrelas`}>
                              {'★'.repeat(a.nota)}
                              <i>{'★'.repeat(5 - a.nota)}</i>
                            </span>
                            <small>
                              {a.apelido || 'Testador'}
                              {!ehTestador(a.uid) && ' (ex-testador)'} · {dataBr(a.atualizado)}
                            </small>
                            {emTeste &&
                              ehTestador(a.uid) &&
                              (a.liberado ? (
                                <small className="adm-teste-liberado">Teste reativado</small>
                              ) : (
                                <button
                                  type="button"
                                  className="btn ghost admin-small adm-teste-reativar"
                                  disabled={!!ocupado}
                                  onClick={() => acao('rt' + g.id + a.uid, () => adminReativarTestes([a]))}
                                >
                                  {ocupado === 'rt' + g.id + a.uid ? 'Reativando…' : 'Reativar teste'}
                                </button>
                              ))}
                          </div>
                          {!!a.temas?.length && (
                            <p className="adm-teste-temas">
                              {a.temas.map(t => (
                                <span key={t}>{t}</span>
                              ))}
                            </p>
                          )}
                          {a.funcionou && (
                            <p className="adm-teste-texto">
                              <b>Funcionou:</b> {a.funcionou}
                            </p>
                          )}
                          {a.problemas && (
                            <p className="adm-teste-texto">
                              <b>Problemas:</b> {a.problemas}
                            </p>
                          )}
                          <p className="adm-teste-meta">
                            {[a.aparelho, a.tela].filter(Boolean).join(' · ')}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ---------- Testadores ---------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>
              <UsersIcon size={16} /> Testadores
            </h2>
            <p>Encerrar o acesso tira a aba “Testes” do perfil e fecha os jogos em desenvolvimento para ele. As avaliações que ele já deu continuam aqui.</p>
          </div>
        </div>
        {!carregado ? (
          <p className="conta-hint">{carregando ? 'Carregando…' : '—'}</p>
        ) : !testadores.length ? (
          <p className="conta-hint">Ninguém aprovado ainda.</p>
        ) : (
          <ul className="adm-teste-linhas">
            {testadores.map(t => {
              const n = avaliacoes.filter(a => a.uid === t.uid).length;
              return (
                <li key={t.uid}>
                  <span className="adm-teste-quem">
                    <strong>{t.apelido || 'Testador'}</strong>
                    <small>
                      {t.email} · desde {dataBr(t.desde)} · {n} {n === 1 ? 'avaliação' : 'avaliações'}
                    </small>
                  </span>
                  <button
                    className="btn ghost admin-small"
                    disabled={!!ocupado}
                    onClick={() => {
                      if (!window.confirm(`Encerrar o acesso de testador de ${t.apelido || t.email}?`)) return;
                      acao('rv' + t.uid, () => adminRevogarTestador(t, inscricoes.find(i => i.uid === t.uid), 'Seu acesso de testador foi encerrado.'));
                    }}
                  >
                    {ocupado === 'rv' + t.uid ? 'Encerrando…' : 'Encerrar acesso'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
