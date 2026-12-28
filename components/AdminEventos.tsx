'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Game } from '@/lib/games';
import { adminApagarEvento, adminPlacarEvento, adminSalvarEvento, adminTirarDoEvento } from '@/lib/plataforma';
import type { CidadeConfig } from '@/lib/cidade/config';
import {
  MAX_EVENTOS, NOME_FORMATO, SALAS, TEXTO_MAX, aceitaEvento, chaveDoJogo, comoVence, dataHora, estadoEvento, fmtVitorias, formatoDoJogo, jogoDoEvento, quando, type Evento, type Placar,
} from '@/lib/cidade/eventos';
import { GameArt } from './GameArt';

/* Parte "Eventos" da aba "Miolim City" do painel admin: cria, altera, encerra e apaga as salas de competição, e mostra o placar.
   Cada ação é salva na hora (não passa pela barra "Salvar" do controle do mundo). */

type Faz = (f: () => Promise<CidadeConfig>) => Promise<boolean>;
const HORA = 3_600_000, MAX_DIAS = 31;
const p2 = (n: number) => String(n).padStart(2, '0');
const paraCampo = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => (b % 36).toString(36)).join('');
type Rascunho = { id: string; nome: string; jogo: string; inicio: string; fim: string; premio: string; descricao: string };

export default function AdminEventos({ config, jogos, ocupado, faz }: { config: CidadeConfig; jogos: Game[]; ocupado: boolean; faz: Faz }) {
  const [agora, setAgora] = useState(() => Date.now());
  const [r, setR] = useState<Rascunho | null>(null);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t); }, []);

  const aceitos = useMemo(() => jogos.filter(aceitaEvento), [jogos]);
  const ordem = { vivo: 0, futuro: 1, fim: 2 };
  const lista = Object.values(config.eventos)
    .map(e => ({ e, estado: estadoEvento(e, agora) }))
    .sort((a, b) => ordem[a.estado] - ordem[b.estado] || (a.estado === 'fim' ? b.e.fim - a.e.fim : a.e.inicio - b.e.inicio));
  const naCidade = lista.filter(x => x.estado !== 'fim' && x.e.pvp && !x.e.cancelado).length;

  const antes = r ? config.eventos[r.id] : undefined;
  // Já começou: trocar o jogo ou o início misturaria placares diferentes.
  const travado = !!antes && antes.inicio <= agora;

  const novo = () => {
    const h = Math.ceil((Date.now() + 5 * 60_000) / HORA) * HORA;
    setErro('');
    setR({ id: novoId(), nome: '', jogo: '', inicio: paraCampo(h), fim: paraCampo(h + 2 * HORA), premio: '', descricao: '' });
  };
  const editar = (e: Evento) => { setErro(''); setR({ id: e.id, nome: e.nome, jogo: e.jogo, inicio: paraCampo(e.inicio), fim: paraCampo(e.fim), premio: e.premio, descricao: e.descricao }); };
  const muda = (o: Partial<Rascunho>) => { setErro(''); setR(a => a && { ...a, ...o }); };

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!r) return;
    const inicio = travado ? antes!.inicio : new Date(r.inicio).getTime(), fim = new Date(r.fim).getTime(), t = Date.now();
    const problema = r.nome.trim().length < 3 ? 'Dê um nome ao evento, com pelo menos 3 letras.'
      : !r.jogo ? 'Escolha o jogo da competição.'
      : !Number.isFinite(inicio) || !Number.isFinite(fim) ? 'Preencha o início e o fim.'
      : fim < inicio + 5 * 60_000 ? 'O fim precisa ser pelo menos 5 minutos depois do início.'
      : fim <= t ? 'O fim precisa ser no futuro.'
      : fim - inicio > MAX_DIAS * 24 * HORA ? `Um evento dura no máximo ${MAX_DIAS} dias.` : '';
    if (problema) { setErro(problema); return; }
    const e: Evento = { id: r.id, nome: r.nome.trim(), jogo: r.jogo, chave: chaveDoJogo(r.jogo), premio: r.premio.trim(), descricao: r.descricao.trim(), inicio, fim, cancelado: false, pvp: true };
    if (await faz(() => adminSalvarEvento(e))) setR(null);
  };
  const encerrar = (e: Evento) => window.confirm(`Encerrar "${e.nome}" agora? Ninguém mais entra na sala de espera, e as partidas em andamento ainda terminam e contam.`) && faz(() => adminSalvarEvento({ ...e, fim: Date.now() }));
  const comecar = (e: Evento) => window.confirm(`Começar "${e.nome}" agora?`) && faz(() => adminSalvarEvento({ ...e, inicio: Date.now() }));
  const apagar = async (e: Evento) => {
    if (!window.confirm(`Apagar "${e.nome}" e o placar dele? Não dá para desfazer.`)) return;
    if (await faz(() => adminApagarEvento(e)) && r?.id === e.id) setR(null);
  };

  return (
    <>
      <div className="adm-ev-topo">
        <h3 className="adm-cid-t">Eventos <span className="admin-muted">{lista.length} de {MAX_EVENTOS}</span></h3>
        {!r && <button className="btn primary admin-small" onClick={novo} disabled={ocupado || lista.length >= MAX_EVENTOS}>Criar evento</button>}
      </div>
      <p className="admin-muted">Cada evento abre uma sala na rua “Eventos” da cidade, com telão e placar. Quem entra espera um adversário, e os dois jogam um contra o outro. O placar conta as vitórias de cada um até o horário final e fica na cidade por mais 24 horas.</p>

      {r && (
        <form className="adm-ev-form" onSubmit={salvar}>
          <label>Nome do evento<input value={r.nome} maxLength={TEXTO_MAX.nome} onChange={e => muda({ nome: e.target.value })} placeholder="Ex.: Copa Pinball de verão" autoFocus /></label>
          <label>Jogo
            <select value={r.jogo} disabled={travado} onChange={e => muda({ jogo: e.target.value })}>
              <option value="">Escolha o jogo</option>
              {(['direto', 'duelo'] as const).map(f => { const l = aceitos.filter(g => formatoDoJogo(g.id) === f); return l.length ? <optgroup key={f} label={NOME_FORMATO[f]}>{l.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</optgroup> : null; })}
            </select>
            <small>{travado ? 'O evento já começou: o jogo e o início não mudam mais.' : r.jogo ? comoVence({ jogo: r.jogo, chave: chaveDoJogo(r.jogo) }) : 'Só entram jogos em que dá para enfrentar outra pessoa.'}</small>
          </label>
          <label>Início<input type="datetime-local" value={r.inicio} disabled={travado} onChange={e => muda({ inicio: e.target.value })} /></label>
          <label>Fim<input type="datetime-local" value={r.fim} onChange={e => muda({ fim: e.target.value })} /></label>
          <label>Prêmio (opcional)<input value={r.premio} maxLength={TEXTO_MAX.premio} onChange={e => muda({ premio: e.target.value })} placeholder="Ex.: destaque no recado da cidade" /></label>
          <label>Descrição (opcional)<input value={r.descricao} maxLength={TEXTO_MAX.descricao} onChange={e => muda({ descricao: e.target.value })} placeholder="Regras extras ou um convite" /></label>
          {erro && <p className="admin-alerta" role="alert">{erro}</p>}
          <div className="adm-ev-form-b">
            <button type="button" className="btn ghost admin-small" onClick={() => setR(null)} disabled={ocupado}>Cancelar</button>
            <button className="btn primary admin-small" disabled={ocupado}>{ocupado ? 'Salvando…' : antes ? 'Salvar evento' : 'Criar evento'}</button>
          </div>
        </form>
      )}

      {naCidade > SALAS && <p className="admin-alerta">A rua tem {SALAS} salas. Os eventos mais distantes aparecem quando uma sala vagar.</p>}
      {lista.length > 0 && (
        <ul className="adm-ev-lista">
          {lista.map(({ e, estado }) => {
            const g = jogoDoEvento(e), fora = !jogos.some(x => x.id === e.jogo);
            return (
              <li key={e.id} className={estado}>
                {g && <GameArt game={g} className="admin-art" />}
                <span className="admin-nome">
                  <strong>{e.nome}</strong>
                  <small>{g?.name || e.jogo} · {dataHora(e.inicio)} até {dataHora(e.fim)}</small>
                  <small className="adm-ev-estado">{e.cancelado ? 'Exclusão incompleta: apague de novo' : !e.pvp ? 'Formato antigo, sem adversário: não aparece na cidade. Apague e crie de novo.' : fora ? 'O jogo não está no ar: a sala não aparece' : estado === 'vivo' ? `Ao vivo · ${quando(e, agora).toLowerCase()}` : quando(e, agora)}</small>
                </span>
                <span className="adm-ev-acoes">
                  {e.pvp && estado !== 'futuro' && <button className="btn ghost admin-small" aria-expanded={aberto === e.id} onClick={() => setAberto(aberto === e.id ? null : e.id)}>{aberto === e.id ? 'Fechar placar' : 'Placar'}</button>}
                  {e.pvp && !e.cancelado && estado === 'futuro' && <button className="btn ghost admin-small" disabled={ocupado} onClick={() => comecar(e)}>Começar agora</button>}
                  {e.pvp && !e.cancelado && estado !== 'fim' && <button className="btn ghost admin-small" disabled={ocupado} onClick={() => editar(e)}>Editar</button>}
                  {e.pvp && !e.cancelado && estado === 'vivo' && <button className="btn ghost admin-small" disabled={ocupado} onClick={() => encerrar(e)}>Encerrar</button>}
                  <button className="btn ghost admin-small perigo" disabled={ocupado} onClick={() => apagar(e)}>Apagar</button>
                </span>
                {aberto === e.id && <PlacarAdmin e={e} vivo={estado === 'vivo'} />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function PlacarAdmin({ e, vivo }: { e: Evento; vivo: boolean }) {
  const [p, setP] = useState<Placar | null>(null);
  const [erro, setErro] = useState('');
  const ler = useCallback(async () => {
    try { setP(await adminPlacarEvento(e)); setErro(''); } catch (x) { setErro(x instanceof Error ? x.message : 'Não foi possível ler o placar.'); }
    // O evento é o mesmo enquanto o id não muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e.id]);
  useEffect(() => {
    ler();
    if (!vivo) return;
    const t = setInterval(() => !document.hidden && ler(), 15_000);
    return () => clearInterval(t);
  }, [ler, vivo]);
  const tirar = async (uid: string, nome: string) => {
    if (!window.confirm(`Tirar o placar de ${nome}?${vivo ? ' A pessoa volta a zero e pode vencer de novo; para impedir, retire-a da cidade.' : ''}`)) return;
    try { await adminTirarDoEvento(e, uid); await ler(); } catch (x) { setErro(x instanceof Error ? x.message : 'Não foi possível tirar.'); }
  };
  return (
    <div className="adm-ev-placar">
      {erro && <p className="admin-alerta" role="alert">{erro}</p>}
      {!p ? !erro && <p className="admin-muted">Carregando…</p> : (
        <>
          <p className="admin-muted">{p.total === 1 ? '1 participante' : `${p.total} participantes`}{p.total > p.linhas.length && p.linhas.length < 100 ? `, ${p.total - p.linhas.length} sem vitória` : ''}{p.esperando > 0 ? ` · ${p.esperando} na sala de espera` : ''}</p>
          <ol>{p.linhas.map(l => <li key={l.uid}><b>{l.posicao}º</b><span>{l.apelido}</span><strong>{fmtVitorias(l.valor)}</strong><button className="btn ghost admin-small" onClick={() => tirar(l.uid, l.apelido)} aria-label={`Tirar ${l.apelido}`}>Tirar</button></li>)}</ol>
        </>
      )}
    </div>
  );
}
