'use client';

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CATEGORIES, fold } from '@/lib/games';
import { adminCidade, adminPunirCidade, adminSalvarCidade, jogosNoSite, type Plataforma, type Presente } from '@/lib/plataforma';
import { CIDADE_PADRAO, LIMITES, PERIODOS, type CidadeConfig, type Periodo } from '@/lib/cidade/config';
import AdminDenuncias from './AdminDenuncias';
import AdminEventos from './AdminEventos';
import { GameArt } from './GameArt';
import { GlobeIcon, SearchIcon, UsersIcon } from './Icons';

/* Aba "Miolim City" do painel admin: eventos (AdminEventos), abre e fecha a cidade, quem entra, chat, voz, ambiente, recado, estandes e quem está
   lá agora (expulsar e silenciar). Fica em plataforma/cidade; quem está na cidade recebe a mudança em até 25 s. */

const RENOVA_MS = 30_000, SUMIU_MS = 100_000;
const PRAZOS: [string, number][] = [['15 minutos', 15 * 60_000], ['1 hora', 3_600_000], ['1 dia', 86_400_000], ['7 dias', 7 * 86_400_000], ['30 dias', 30 * 86_400_000]];
const ate = (t: number) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir.');

export default function AdminCidade({ plataforma }: { plataforma: Plataforma }) {
  const [salvo, setSalvo] = useState<CidadeConfig | null>(null);
  const [c, setC] = useState<CidadeConfig>(CIDADE_PADRAO);
  const [presentes, setPresentes] = useState<Presente[]>([]);
  const [agora, setAgora] = useState(() => Date.now());
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [prazo, setPrazo] = useState(1);
  const [busca, setBusca] = useState('');

  const ler = useCallback(async (inicio: boolean) => {
    try {
      const r = await adminCidade();
      setPresentes(r.presentes);
      setAgora(Date.now());
      setErro(null);
      setSalvo(r.config);
      // Relendo sozinho, não mexe no que o admin está editando: só punições e eventos, salvos à parte, mudam por fora.
      setC(a => (inicio ? r.config : { ...a, moderacao: r.config.moderacao, eventos: r.config.eventos }));
    } catch (e) {
      setErro(msg(e));
    }
  }, []);
  useEffect(() => {
    ler(true);
    const t = setInterval(() => !document.hidden && ler(false), RENOVA_MS);
    return () => clearInterval(t);
  }, [ler]);

  const muda = (o: Partial<CidadeConfig>) => { setC(a => ({ ...a, ...o })); setOk(false); };
  const semMod = (x: CidadeConfig | null) => JSON.stringify({ ...x, moderacao: 0, eventos: 0 });
  const sujo = !!salvo && semMod(salvo) !== semMod(c);

  const faz = async (f: () => Promise<CidadeConfig>, inteiro = false) => {
    setOcupado(true);
    setErro(null);
    try {
      const n = await f();
      setSalvo(n);
      setC(a => (inteiro ? n : { ...a, moderacao: n.moderacao, eventos: n.eventos }));
      return true;
    } catch (e) {
      setErro(msg(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const salvar = async () => { if (await faz(() => adminSalvarCidade(c), true)) { setOk(true); setTimeout(() => setOk(false), 2500); } };
  const punir = async (p: { uid: string; apelido: string }, o: { expulso?: number; mudo?: number }) => {
    if (o.expulso && !window.confirm(`Retirar ${p.apelido} da cidade por ${PRAZOS[prazo][0]}?`)) return false;
    const foi = await faz(() => adminPunirCidade(p, o));
    if (foi && o.expulso) setPresentes(l => l.filter(x => x.uid !== p.uid));
    return foi;
  };

  const dentro = presentes.filter(p => agora - p.visto < SUMIU_MS).sort((a, b) => a.sala - b.sala || a.apelido.localeCompare(b.apelido, 'pt-BR'));
  const punidos = Object.entries(c.moderacao).filter(([, p]) => p.expulso > agora || p.mudo > agora);
  const jogos = useMemo(() => jogosNoSite(plataforma), [plataforma]);
  const lista = jogos.filter(g => !busca || fold(g.name).includes(fold(busca)));
  const fim = () => Date.now() + PRAZOS[prazo][1];

  const chave = (nome: string, sub: string, v: boolean, on: (v: boolean) => void, sim = 'Ligado', nao = 'Desligado') => (
    <li>
      <span className="admin-nome"><strong>{nome}</strong><small>{sub}</small></span>
      <label className="admin-switch">
        <input type="checkbox" checked={v} onChange={e => on(e.target.checked)} aria-label={nome} />
        <span className="admin-switch-ui" aria-hidden />
        <span className="admin-switch-txt">{v ? sim : nao}</span>
      </label>
    </li>
  );
  const numero = (nome: string, sub: string, k: 'alcance' | 'maxSala', un: string) => (
    <li>
      <span className="admin-nome"><strong>{nome}</strong><small>{sub}</small></span>
      <label className="adm-cid-faixa">
        <input type="range" min={LIMITES[k][0]} max={LIMITES[k][1]} value={c[k]} onChange={e => muda({ [k]: Number(e.target.value) })} aria-label={nome} />
        <b>{c[k]} {un}</b>
      </label>
    </li>
  );

  return (
    <section className="section">
      <div className="section-head">
        <div className="section-title">
          <span className="section-icon" style={{ '--c': '#ff7f8e' } as CSSProperties}><GlobeIcon size={18} /></span>
          <div>
            <h2>Miolim City</h2>
            <p>Em desenvolvimento: só admins e testadores veem e entram. Quem está na cidade recebe suas mudanças em até 25 segundos.</p>
          </div>
        </div>
        <a className="btn ghost admin-small" href="miolim-city">Abrir a cidade</a>
      </div>

      {erro && <p className="admin-alerta" role="alert">{erro}</p>}
      {!salvo ? (!erro && <p className="admin-muted">Carregando…</p>) : (
        <>
          <h3 className="adm-cid-t">Agora na cidade <span className="admin-muted">{dentro.length}</span></h3>
          <label className="adm-cid-prazo">
            Retirar ou silenciar por
            <select className="admin-select" value={prazo} onChange={e => setPrazo(Number(e.target.value))}>{PRAZOS.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select>
          </label>
          {dentro.length ? (
            <ul className="adm-usuarios">
              {dentro.map(p => {
                const mudo = (c.moderacao[p.uid]?.mudo || 0) > agora;
                return (
                  <li key={p.uid} className="on">
                    <span className="adm-usuario-dot" aria-hidden />
                    <span className="adm-usuario-quem"><strong>{p.apelido}</strong><small>Sala {p.sala}{mudo ? ' · silenciado' : ''}</small></span>
                    <span className="adm-usuario-acoes">
                      <button className="btn ghost admin-small" disabled={ocupado} onClick={() => punir(p, { mudo: mudo ? 0 : fim() })}>{mudo ? 'Devolver a voz' : 'Silenciar'}</button>
                      <button className="btn ghost admin-small perigo" disabled={ocupado} onClick={() => punir(p, { expulso: fim() })}>Retirar</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty admin-empty"><UsersIcon size={24} /><strong>Ninguém na cidade agora</strong></div>
          )}

          {punidos.length > 0 && (
            <>
              <h3 className="adm-cid-t">Punições valendo</h3>
              <ul className="adm-usuarios">
                {punidos.map(([uid, p]) => (
                  <li key={uid}>
                    <span className="adm-usuario-quem">
                      <strong>{p.apelido || uid}</strong>
                      {p.expulso > agora && <small>Fora da cidade até {ate(p.expulso)}</small>}
                      {p.mudo > agora && <small>Silenciado até {ate(p.mudo)}</small>}
                    </span>
                    <span className="adm-usuario-acoes"><button className="btn ghost admin-small" disabled={ocupado} onClick={() => punir({ uid, apelido: p.apelido }, { expulso: 0, mudo: 0 })}>Liberar</button></span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <AdminDenuncias config={c} agora={agora} prazo={PRAZOS[prazo][0]} ocupado={ocupado} onSilenciar={p => punir(p, { mudo: fim() })} onRetirar={p => punir(p, { expulso: fim() })} />

          <AdminEventos config={c} jogos={jogos} ocupado={ocupado} faz={f => faz(f)} />

          <h3 className="adm-cid-t">Controle do mundo</h3>
          <ul className="admin-anuncios">
            {chave('Cidade', 'Fechada, todos saem e só admins entram.', c.ativa, ativa => muda({ ativa }), 'Aberta', 'Fechada')}
            {chave('Testadores', 'Desligado, a cidade fica só para admins.', c.acesso === 'equipe', v => muda({ acesso: v ? 'equipe' : 'admins' }), 'Entram', 'Não entram')}
            {chave('Chat', 'Mensagens de texto entre pessoas próximas que aceitaram o contato.', c.chat, chat => muda({ chat }))}
            {chave('Voz', 'Microfone entre pessoas próximas que aceitaram o contato. Desligar corta quem está falando.', c.voz, voz => muda({ voz }))}
            {numero('Alcance da conversa', 'Distância em que o chat e a voz chegam.', 'alcance', 'm')}
            {numero('Pessoas por sala', 'Encheu, a próxima pessoa abre outra sala. Muita gente junta pesa em celulares.', 'maxSala', 'pessoas')}
            <li>
              <span className="admin-nome"><strong>Ambiente</strong><small>Céu e luz da cidade para todos.</small></span>
              <select className="admin-select" value={c.periodo} onChange={e => muda({ periodo: e.target.value as Periodo })} aria-label="Ambiente">{PERIODOS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
            </li>
            {chave('Festa', 'Chuva de confete nas cores do Miolim.', c.festa, festa => muda({ festa }))}
            <li>
              <span className="admin-nome"><strong>Estande em destaque</strong><small>Um feixe de luz mostra o estande de longe.</small></span>
              <select className="admin-select" value={c.destaque} onChange={e => muda({ destaque: e.target.value })} aria-label="Estande em destaque">
                <option value="">Nenhum</option>
                {jogos.filter(g => !c.ocultos.includes(g.id)).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </li>
          </ul>
          <label className="adm-cid-aviso">
            <strong>Recado para quem está na cidade</strong>
            <input value={c.aviso} maxLength={200} onChange={e => muda({ aviso: e.target.value })} placeholder="Ex.: hoje às 20h tem campeonato na rua dos arcades" />
          </label>

          <h3 className="adm-cid-t">Estandes <span className="admin-muted">{jogos.length - jogos.filter(g => c.ocultos.includes(g.id)).length} de {jogos.length}</span></h3>
          <p className="admin-muted">Todo jogo lançado e ativo ganha um estande. Desligar aqui tira só da cidade; o jogo continua no dashboard.</p>
          <div className="admin-filtros">
            <label className="search admin-busca"><SearchIcon size={17} /><input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar estande…" aria-label="Buscar estande" /></label>
          </div>
          <ul className="admin-lista">
            {lista.map(g => {
              const on = !c.ocultos.includes(g.id);
              return (
                <li key={g.id} className={on ? '' : 'off'} style={{ '--accent': g.accent } as CSSProperties}>
                  <GameArt game={g} className="admin-art" />
                  <span className="admin-nome"><strong>{g.name}</strong><small>{CATEGORIES.find(x => x.id === g.cat)?.name}</small></span>
                  <label className="admin-switch">
                    <input type="checkbox" checked={on} onChange={() => muda({ ocultos: on ? [...c.ocultos, g.id] : c.ocultos.filter(x => x !== g.id), destaque: on && c.destaque === g.id ? '' : c.destaque })} aria-label={`Estande de ${g.name}`} />
                    <span className="admin-switch-ui" aria-hidden />
                    <span className="admin-switch-txt">{on ? 'Na cidade' : 'Escondido'}</span>
                  </label>
                </li>
              );
            })}
          </ul>

          <div className={'admin-bar' + (sujo || ok ? ' show' : '')} role="status">
            {sujo ? <span>Alterações na Miolim City <small>ainda não salvas</small></span> : <span className="admin-ok">Salvo</span>}
            <span className="admin-bar-btns">
              {sujo && <button className="btn ghost" disabled={ocupado} onClick={() => setC(salvo)}>Descartar</button>}
              {sujo && <button className="btn primary" disabled={ocupado} onClick={salvar}>{ocupado ? 'Salvando…' : 'Salvar'}</button>}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
