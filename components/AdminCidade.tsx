'use client';

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CATEGORIES, fold } from '@/lib/games';
import { adminCidade, adminPunirCidade, adminSalvarCidade, jogosNoSite, type Plataforma, type Presente } from '@/lib/plataforma';
import { estadoEvento } from '@/lib/cidade/eventos';
import { LOCAIS, diaEm, horaEm, localDe, utcEm } from '@/lib/cidade/clima';
import { CIDADE_PADRAO, LIMITES, PERIODOS, PERMANENTE, type CidadeConfig, type Periodo } from '@/lib/cidade/config';
import AdminDenuncias from './AdminDenuncias';
import AdminEventos from './AdminEventos';
import { GameArt } from './GameArt';
import { BoltIcon, FlagIcon, GlobeIcon, GridIcon, SearchIcon, SparkIcon, TrophyIcon, UsersIcon } from './Icons';

/* Aba "Miolim City" do painel admin: eventos (AdminEventos), abre e fecha a cidade, quem entra, chat, voz, ambiente, recado, estandes e quem está
   lá agora (expulsar e silenciar), cada assunto numa subaba. Fica em plataforma/cidade; quem está na cidade recebe a mudança em até 25 s. */

const RENOVA_MS = 30_000, SUMIU_MS = 100_000;
const PRAZOS: [string, number][] = [['15 minutos', 15 * 60_000], ['1 hora', 3_600_000], ['1 dia', 86_400_000], ['7 dias', 7 * 86_400_000], ['30 dias', 30 * 86_400_000], ['Permanente', Infinity]];
const ate = (t: number) => (t >= PERMANENTE ? 'permanentemente' : 'até ' + new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
type Parte = 'pessoas' | 'denuncias' | 'eventos' | 'patinetes' | 'mundo' | 'estandes';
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
  const [parte, setParte] = useState<Parte>('pessoas');
  const [abertas, setAbertas] = useState(0);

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
  const duracao = PRAZOS[prazo][1] === Infinity ? 'permanentemente' : 'por ' + PRAZOS[prazo][0];
  const punir = async (p: { uid: string; apelido: string }, o: { expulso?: number; mudo?: number }) => {
    if (o.expulso && !window.confirm(`Retirar ${p.apelido} da cidade ${duracao}?`)) return false;
    const foi = await faz(() => adminPunirCidade(p, o));
    if (foi && o.expulso) setPresentes(l => l.filter(x => x.uid !== p.uid));
    return foi;
  };

  const dentro = presentes.filter(p => agora - p.visto < SUMIU_MS).sort((a, b) => a.sala - b.sala || a.apelido.localeCompare(b.apelido, 'pt-BR'));
  const punidos = Object.entries(c.moderacao).filter(([, p]) => p.expulso > agora || p.mudo > agora);
  const jogos = useMemo(() => jogosNoSite(plataforma), [plataforma]);
  const lista = jogos.filter(g => !busca || fold(g.name).includes(fold(busca)));
  const fim = () => Math.min(PERMANENTE, Date.now() + PRAZOS[prazo][1]);
  const naCidade = jogos.filter(g => !c.ocultos.includes(g.id)).length;
  const eventos = Object.values(c.eventos).filter(e => estadoEvento(e, agora) !== 'fim').length;
  const partes = [
    { id: 'pessoas', nome: 'Pessoas', Icone: UsersIcon, cor: '#9fe58a', n: dentro.length },
    { id: 'denuncias', nome: 'Denúncias', Icone: FlagIcon, cor: '#ff7f8e', n: abertas },
    { id: 'eventos', nome: 'Eventos', Icone: TrophyIcon, cor: '#e9b75f', n: eventos },
    { id: 'patinetes', nome: 'Patinetes', Icone: BoltIcon, cor: '#6fdc8c', n: 0 },
    { id: 'mundo', nome: 'Controle do mundo', Icone: SparkIcon, cor: '#8fb8ff', n: 0 },
    { id: 'estandes', nome: 'Estandes', Icone: GridIcon, cor: '#b99cff', n: 0 },
  ] as const;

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
          <nav className="tabs admin-tabs admin-abas" aria-label="Seções da Miolim City">
            {partes.map(({ id, nome, Icone, cor, n }) => (
              <button key={id} className="tab" aria-pressed={parte === id} onClick={() => setParte(id)} style={{ '--c': cor } as CSSProperties}>
                <Icone size={16} /> {nome} {n > 0 && <span className="n">{n}</span>}
              </button>
            ))}
          </nav>

          {(parte === 'pessoas' || parte === 'denuncias') && (
            <label className="adm-cid-prazo">
              Retirar ou silenciar por
              <select className="admin-select" value={prazo} onChange={e => setPrazo(Number(e.target.value))}>{PRAZOS.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select>
            </label>
          )}

          {/* As partes ficam montadas (só escondidas): trocar de subaba não perde o evento que está sendo escrito nem a contagem de denúncias. */}
          <div className="adm-cid-parte" hidden={parte !== 'pessoas'}>
            <h3 className="adm-cid-t">Agora na cidade <span className="admin-muted">{dentro.length}</span></h3>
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
                        {p.expulso > agora && <small>Fora da cidade {ate(p.expulso)}</small>}
                        {p.mudo > agora && <small>Silenciado {ate(p.mudo)}</small>}
                      </span>
                      <span className="adm-usuario-acoes"><button className="btn ghost admin-small" disabled={ocupado} onClick={() => punir({ uid, apelido: p.apelido }, { expulso: 0, mudo: 0 })}>Liberar</button></span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="adm-cid-parte" hidden={parte !== 'denuncias'}>
            <AdminDenuncias onAbertas={setAbertas} config={c} agora={agora} duracao={duracao} ocupado={ocupado} onSilenciar={p => punir(p, { mudo: fim() })} onRetirar={p => punir(p, { expulso: fim() })} />
          </div>

          <div className="adm-cid-parte" hidden={parte !== 'eventos'}>
            <AdminEventos config={c} jogos={jogos} ocupado={ocupado} faz={f => faz(f)} />
          </div>

          <div className="adm-cid-parte" hidden={parte !== 'patinetes'}>
            <h3 className="adm-cid-t">Patinetes elétricos</h3>
            <p className="admin-muted">Ficam nas estações da praça, da convivência, do shopping, da academia, do parquinho, do parque de diversões e do bairro. O pedágio é pago em miocoins, a moeda da cidade, que não valem dinheiro: cada pessoa começa com 60, ganha 30 por dia e 10 por jogo aberto em um estande, além das missões do dia e do bônus de sequência.</p>
            <ul className="admin-anuncios">
              {chave('Patinetes', 'Desligado, as estações ficam fora de serviço e quem está andando desce.', c.patinete.ativo, ativo => muda({ patinete: { ...c.patinete, ativo } }), 'Em serviço', 'Fora de serviço')}
              <li>
                <span className="admin-nome"><strong>Pedágio</strong><small>{c.patinete.cobrar ? `Cada patinete custa ${c.patinete.preco} miocoin${c.patinete.preco === 1 ? '' : 's'}.` : 'Todos andam de graça.'}</small></span>
                <span className="adm-cid-pedagio" role="group" aria-label="Pedágio do patinete">
                  <button type="button" className={'btn admin-small ' + (c.patinete.cobrar ? 'primary' : 'ghost')} aria-pressed={c.patinete.cobrar} onClick={() => muda({ patinete: { ...c.patinete, cobrar: true } })}>Cobrar pedágio</button>
                  <button type="button" className={'btn admin-small ' + (c.patinete.cobrar ? 'ghost' : 'primary')} aria-pressed={!c.patinete.cobrar} onClick={() => muda({ patinete: { ...c.patinete, cobrar: false } })}>Deixar gratuito</button>
                </span>
              </li>
              {c.patinete.cobrar && (
                <li>
                  <span className="admin-nome"><strong>Valor do pedágio</strong><small>Cobrado uma vez por dia de cada pessoa. Pago, fica no passaporte dela e vale para todos os patinetes até o fim do dia.</small></span>
                  <label className="adm-cid-faixa">
                    <input type="range" min={LIMITES.preco[0]} max={LIMITES.preco[1]} value={c.patinete.preco} onChange={e => muda({ patinete: { ...c.patinete, preco: Number(e.target.value) } })} aria-label="Valor do pedágio" />
                    <b>{c.patinete.preco} {c.patinete.preco === 1 ? 'miocoin' : 'miocoins'}</b>
                  </label>
                </li>
              )}
            </ul>
          </div>

          <div className="adm-cid-parte" hidden={parte !== 'mundo'}>
            <h3 className="adm-cid-t">Controle do mundo</h3>
            <ul className="admin-anuncios">
              {chave('Cidade', 'Fechada, todos saem e só admins entram.', c.ativa, ativa => muda({ ativa }), 'Aberta', 'Fechada')}
              {chave('Testadores', 'Desligado, a cidade fica só para admins.', c.acesso === 'equipe', v => muda({ acesso: v ? 'equipe' : 'admins' }), 'Entram', 'Não entram')}
              {chave('Chat', 'Mensagens de texto entre pessoas próximas que aceitaram o contato.', c.chat, chat => muda({ chat }))}
              {chave('Voz', 'Microfone entre pessoas próximas que aceitaram o contato. Desligar corta quem está falando.', c.voz, voz => muda({ voz }))}
              {numero('Alcance da conversa', 'Distância em que o chat e a voz chegam.', 'alcance', 'm')}
              {numero('Pessoas por sala', 'Encheu, a próxima pessoa abre outra sala. Muita gente junta pesa em celulares.', 'maxSala', 'pessoas')}
              <li>
                <span className="admin-nome"><strong>Ambiente</strong><small>{c.periodo === 'real' ? 'O céu segue o horário, o sol e o clima do lugar escolhido, com chuva quando chove lá.' : 'Céu fixo para todos, sem chuva. O relógio da cidade continua na hora do lugar escolhido.'}</small></span>
                <select className="admin-select" value={c.periodo} onChange={e => muda({ periodo: e.target.value as Periodo })} aria-label="Ambiente">{PERIODOS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
              </li>
              <li>
                <span className="admin-nome"><strong>Fuso horário e clima</strong><small>Agora em {localDe(c.local).nome}: {horaEm(localDe(c.local), agora)}, {diaEm(localDe(c.local), agora)}. A cidade mostra a hora e busca o clima atual desse lugar.</small></span>
                <select className="admin-select" value={c.local} onChange={e => muda({ local: e.target.value })} aria-label="Fuso horário e clima">
                  {[true, false].map(br => <optgroup key={String(br)} label={br ? 'Brasil' : 'Outros países'}>{LOCAIS.filter(l => (l.pais === 'Brasil') === br).map(l => <option key={l.id} value={l.id}>{l.nome}{br ? '' : `, ${l.pais}`} ({utcEm(l, agora)})</option>)}</optgroup>)}
                </select>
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
          </div>

          <div className="adm-cid-parte" hidden={parte !== 'estandes'}>
            <h3 className="adm-cid-t">Estandes <span className="admin-muted">{naCidade} de {jogos.length}</span></h3>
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
          </div>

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
