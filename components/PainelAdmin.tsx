'use client';

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import {
  CATEGORIES,
  GAMES,
  NOVIDADE_DIAS,
  addedTime,
  dataAgora,
  dataLancamento,
  dataTime,
  dentroDaNovidade,
  isNovidade,
  novidades,
  searchGames,
  type CategoryId,
  type Game,
  type Lancamentos,
} from '@/lib/games';
import {
  FREQUENCIAS,
  MAX_DESTAQUES,
  PLATAFORMA_VAZIA,
  anunciosConfig,
  type Anuncios,
  type AnunciosConfig,
  SESSAO_EXPIRADA,
  adminCarregar,
  adminEntrar,
  adminEntrarGoogle,
  adminPrepararGoogle,
  adminRetomar,
  adminSair,
  adminSalvar,
  montarDestaques,
  type Plataforma,
} from '@/lib/plataforma';
import { GameArt } from './GameArt';
import { ArrowIcon, CategoryIcon, ChartIcon, ChevronIcon, CloseIcon, GridIcon, LockIcon, MegaphoneIcon, SearchIcon, SparkIcon, StarIcon } from './Icons';
import { Logo } from './Logo';
import { GoogleIcon } from './Conta';
import AdminEstatisticas from './AdminEstatisticas';

/* Painel admin (/painel_admin): sem link no site; o login é um usuário do Firebase listado em
   admins/ e as regras do Firestore conferem isso a cada gravação, então esconder a página aqui
   é só conveniência, não a proteção. */

type Visao = 'todos' | 'ativos' | 'desativados' | 'destaques' | 'novos' | 'adultos';

const DIA = 86_400_000;
const catOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!;
const porId = (id: string) => GAMES.find(g => g.id === id);
const lancTxt = (l: Lancamentos) =>
  Object.keys(l)
    .sort()
    .map(k => `${k}=${l[k].data}/${l[k].novo}`)
    .join();
const igual = (a: Plataforma, b: Plataforma) =>
  a.destaques.join() === b.destaques.join() &&
  [...a.desativados].sort().join() === [...b.desativados].sort().join() &&
  [...a.adultos].sort().join() === [...b.adultos].sort().join() &&
  lancTxt(a.lancamentos) === lancTxt(b.lancamentos) &&
  JSON.stringify(a.anuncios) === JSON.stringify(b.anuncios);
/** 14/12/2026 10:30 (ou só a data, se não houver hora). */
const fmtData = (s: string) => {
  const [d, h] = s.split('T');
  const [a, m, dd] = d.split('-');
  return `${dd}/${m}/${a}${h ? ' ' + h : ''}`;
};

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
  const [aba, setAba] = useState<'gerenciar' | 'estatisticas'>('gerenciar');
  const [agora, setAgora] = useState(() => Date.now());
  // IDs do AdSense em public/shared/config.js (já carregado quando o painel abre: vem antes do nuvem.js)
  const [adsense, setAdsense] = useState<AnunciosConfig | null>(null);

  const sujo = !igual(salvo, rascunho);

  // O "Novo" depende do relógio: atualiza a cada minuto.
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const carregar = async () => {
    const p = await adminCarregar();
    // ids que não existem mais no catálogo são descartados na próxima gravação
    const limpo: Plataforma = {
      ...p,
      desativados: p.desativados.filter(porId),
      destaques: p.destaques.filter(porId),
      adultos: p.adultos.filter(porId),
      lancamentos: Object.fromEntries(Object.entries(p.lancamentos).filter(([id]) => porId(id))),
    };
    // Todo jogo do catálogo fica registrado no banco com a data de criação (o `added` de lib/games.ts).
    const faltando = GAMES.filter(g => !limpo.lancamentos[g.id]);
    const completo: Plataforma = {
      ...limpo,
      lancamentos: { ...limpo.lancamentos, ...Object.fromEntries(faltando.map(g => [g.id, { data: g.added, novo: true }])) },
    };
    setAgora(Date.now());
    setAdsense(anunciosConfig());
    setFase('pronto');
    if (!faltando.length) {
      setSalvo(limpo);
      setRascunho(limpo);
      return;
    }
    try {
      const salvoAgora = await adminSalvar(completo);
      setSalvo(salvoAgora);
      setRascunho(salvoAgora);
      setAviso(faltando.length === 1 ? `${faltando[0].name} registrado no banco com a data de criação.` : `${faltando.length} jogos registrados no banco com a data de criação.`);
    } catch (err) {
      // sem gravar agora: o registro fica como alteração pendente
      setSalvo(limpo);
      setRascunho(completo);
      setErro(err instanceof Error ? err.message : 'Não foi possível registrar os jogos novos.');
    }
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

  // Na tela de login, já carrega o SDK para a janela do Google abrir sem bloqueio.
  useEffect(() => {
    if (fase === 'login') adminPrepararGoogle();
  }, [fase]);

  const entrarGoogle = async () => {
    if (ocupado) return;
    setOcupado(true);
    setErro(null);
    try {
      if (await adminEntrarGoogle()) await carregar();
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
  const adulto = (id: string) => rascunho.adultos.includes(id);

  /* 18+: selo no card e aviso de idade toda vez que o jogo abre (public/shared/salao.js). */
  const alternarAdulto = (id: string) =>
    setRascunho(r => ({ ...r, adultos: r.adultos.includes(id) ? r.adultos.filter(x => x !== id) : [...r.adultos, id] }));

  const alternarAtivo = (id: string) =>
    setRascunho(r =>
      r.desativados.includes(id)
        ? { ...r, desativados: r.desativados.filter(x => x !== id) }
        : { ...r, desativados: [...r.desativados, id], destaques: r.destaques.filter(x => x !== id) },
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

  const mudarAnuncios = (m: Partial<Anuncios>) => setRascunho(r => ({ ...r, anuncios: { ...r.anuncios, ...m } }));
  const an = rascunho.anuncios;

  /* Novidade: jogo marcado como novo e criado há no máximo NOVIDADE_DIAS dias. */
  const ehNovo = (g: Game) => isNovidade(g, agora, rascunho.lancamentos);
  const dataDe = (g: Game) => dataLancamento(g, rascunho.lancamentos);

  const alternarNovo = (g: Game) => {
    const data = dataDe(g);
    if (ehNovo(g)) {
      setRascunho(r => ({ ...r, lancamentos: { ...r.lancamentos, [g.id]: { data, novo: false } } }));
    } else if (dentroDaNovidade(dataTime(data), agora) || dataTime(data) > agora) {
      setRascunho(r => ({ ...r, lancamentos: { ...r.lancamentos, [g.id]: { data, novo: true } } }));
    } else {
      // criado há mais de NOVIDADE_DIAS dias: marcar como novo relança o jogo com a data de agora
      setRascunho(r => ({ ...r, lancamentos: { ...r.lancamentos, [g.id]: { data: dataAgora(agora), novo: true } } }));
      setAviso(`${g.name} relançado hoje: fica como novo por ${NOVIDADE_DIAS} dias.`);
    }
  };

  const mudarData = (g: Game, valor: string) => {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) return;
    setRascunho(r => ({ ...r, lancamentos: { ...r.lancamentos, [g.id]: { data: valor, novo: r.lancamentos[g.id]?.novo ?? true } } }));
  };

  /** "criado hoje · novo por mais 6 dias" */
  const situacao = (g: Game) => {
    const t = addedTime(g, rascunho.lancamentos);
    if (t > agora) return `entra como novo em ${Math.ceil((t - agora) / DIA)} dia(s)`;
    const resta = Math.max(0, NOVIDADE_DIAS * DIA - (agora - t));
    const dias = Math.ceil(resta / DIA);
    const passou = Math.floor((agora - t) / DIA);
    return `${passou === 0 ? 'criado hoje' : passou === 1 ? 'criado ontem' : `criado há ${passou} dias`} · novo por mais ${dias === 1 ? '1 dia' : `${dias} dias`}`;
  };

  const lista = useMemo(() => {
    const achados = searchGames(GAMES, busca);
    const filtrados = achados.filter(g =>
      visao === 'ativos'
        ? ativo(g.id)
        : visao === 'desativados'
          ? !ativo(g.id)
          : visao === 'destaques'
            ? emDestaque(g.id)
            : visao === 'novos'
              ? ehNovo(g)
              : visao === 'adultos'
                ? adulto(g.id)
                : true,
    );
    // sem busca, na ordem das categorias do dashboard
    if (busca.trim()) return filtrados;
    return CATEGORIES.flatMap(c => filtrados.filter(g => g.cat === c.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, visao, rascunho, agora]);

  const nAtivos = GAMES.length - rascunho.desativados.length;
  const destaqueJogos = rascunho.destaques.map(porId).filter((g): g is Game => !!g);
  const ativosJogos = GAMES.filter(g => ativo(g.id));
  const novosJogos = novidades(ativosJogos, agora, rascunho.lancamentos);
  // Como a faixa "Em destaque" vai ficar no site com o rascunho atual.
  const noSite = montarDestaques(ativosJogos, rascunho, agora);
  const nNovos = GAMES.filter(ehNovo).length;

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
              <button type="button" className="btn ghost wide google-btn" disabled={ocupado} onClick={entrarGoogle}>
                <GoogleIcon />
                Entrar com Google
              </button>
              <p className="conta-ou">
                <span>ou com e-mail e senha</span>
              </p>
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
          <p>
            Ligue os anúncios, ative ou desative jogos, marque os novos e escolha até {MAX_DESTAQUES} destaques para o topo do dashboard. Nada muda para os jogadores até
            você salvar.
          </p>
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

      <nav className="tabs admin-tabs admin-abas" aria-label="Seções do painel">
        <button className="tab" aria-pressed={aba === 'gerenciar'} onClick={() => setAba('gerenciar')} style={{ '--c': 'var(--brand)' } as CSSProperties}>
          <GridIcon size={16} /> Gerenciar
        </button>
        <button className="tab" aria-pressed={aba === 'estatisticas'} onClick={() => setAba('estatisticas')} style={{ '--c': '#8fb8ff' } as CSSProperties}>
          <ChartIcon size={16} /> Estatísticas
        </button>
      </nav>

      {aba === 'estatisticas' ? (
        <AdminEstatisticas />
      ) : (
      <>
      {/* ---------- Anúncios (public/shared/anuncios.js + components/Anuncio.tsx) ---------- */}
      <section className="section">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon" style={{ '--c': '#8fb8ff' } as CSSProperties}>
              <MegaphoneIcon size={18} />
            </span>
            <div>
              <h2>Anúncios</h2>
              <p>Google AdSense no site. Desligado, o script do Google nem é carregado. Dentro do app Android os anúncios não aparecem.</p>
            </div>
          </div>
          <label className="admin-switch" title={an.ativo ? 'Desligar anúncios' : 'Ligar anúncios'}>
            <input type="checkbox" role="switch" checked={an.ativo} onChange={() => mudarAnuncios({ ativo: !an.ativo })} aria-label="Anúncios ligados" />
            <span className="admin-switch-ui" aria-hidden />
            <span className="admin-switch-txt">{an.ativo ? 'Ligados' : 'Desligados'}</span>
          </label>
        </div>
        {!adsense ? (
          <p className="admin-alerta">
            Falta o ID do AdSense: preencha <code>anuncios.adsense</code> (ca-pub-…) em <code>public/shared/config.js</code> e publique o site. Até lá,
            nenhum anúncio aparece, mesmo ligado aqui.
          </p>
        ) : (
          adsense.teste && <p className="admin-alerta">Modo de teste ligado em config.js: o Google mostra anúncios de teste, sem gerar receita.</p>
        )}
        <ul className="admin-anuncios">
          <li className={an.ativo ? '' : 'off'}>
            <span className="admin-nome">
              <strong>Faixas no dashboard</strong>
              <small>
                Banner entre os destaques e a lista de jogos e outro no fim da página. Nunca dentro dos jogos.
                {adsense && !adsense.banner && ' Falta o ID do bloco (anuncios.banner) em config.js.'}
              </small>
            </span>
            <label className="admin-switch">
              <input type="checkbox" role="switch" checked={an.banners} disabled={!an.ativo} onChange={() => mudarAnuncios({ banners: !an.banners })} aria-label="Faixas no dashboard" />
              <span className="admin-switch-ui" aria-hidden />
              <span className="admin-switch-txt">{an.banners ? 'Ligadas' : 'Desligadas'}</span>
            </label>
          </li>
          <li className={an.ativo ? '' : 'off'}>
            <span className="admin-nome">
              <strong>Intervalos em tela cheia</strong>
              <small>Ao sair de um jogo para a plataforma e no fim de partida dos jogos que pedem. O Google também limita a frequência.</small>
            </span>
            <span className="admin-acoes">
              <select
                className="admin-select"
                value={an.frequencia}
                disabled={!an.ativo || !an.intervalos}
                onChange={e => mudarAnuncios({ frequencia: Number(e.target.value) })}
                aria-label="Frequência dos intervalos"
              >
                {FREQUENCIAS.map(f => (
                  <option key={f} value={f}>
                    {f === 1 ? 'Toda vez' : `1 a cada ${f}`}
                  </option>
                ))}
              </select>
              <label className="admin-switch">
                <input type="checkbox" role="switch" checked={an.intervalos} disabled={!an.ativo} onChange={() => mudarAnuncios({ intervalos: !an.intervalos })} aria-label="Intervalos em tela cheia" />
                <span className="admin-switch-ui" aria-hidden />
                <span className="admin-switch-txt">{an.intervalos ? 'Ligados' : 'Desligados'}</span>
              </label>
            </span>
          </li>
        </ul>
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
                Marque a estrela na lista abaixo. Os jogos novos (criados há até {NOVIDADE_DIAS} dias) entram sozinhos antes destes, o mais recente
                primeiro. Passou de {MAX_DESTAQUES}, sai o de criação mais antiga.
              </p>
            </div>
          </div>
          <span className="section-count">
            {destaqueJogos.length}/{MAX_DESTAQUES}
          </span>
        </div>
        <div className="admin-preview">
          <span className="admin-preview-titulo">No site:</span>
          {noSite.length ? (
            <ol>
              {noSite.map(g => (
                <li key={g.id} className={novosJogos.includes(g) ? 'novo' : ''}>
                  {novosJogos.includes(g) && <SparkIcon size={11} />} {g.name}
                </li>
              ))}
            </ol>
          ) : (
            <span className="admin-muted">a faixa “Em destaque” não aparece.</span>
          )}
        </div>
        {destaqueJogos.length ? (
          <ol className="admin-destaques">
            {destaqueJogos.map((g, i) => (
              <li key={g.id} style={{ '--accent': g.accent } as CSSProperties} className={noSite.includes(g) ? '' : 'fora'}>
                <span className="admin-pos">{i + 1}</span>
                <GameArt game={g} className="admin-art" />
                <span className="admin-nome">
                  <strong>{g.name}</strong>
                  <small>
                    {catOf(g.cat).name}
                    {!noSite.includes(g) && ' · fora do site (limite de ' + MAX_DESTAQUES + ' com os novos)'}
                  </small>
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
            <span>Nenhum jogo escolhido: só os novos aparecem em “Em destaque”.</span>
          </div>
        )}
      </section>

      {/* ---------- Novidades (registro no banco: data de criação + marca "Novo") ---------- */}
      <section className="section">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon" style={{ '--c': '#7ee0c3' } as CSSProperties}>
              <SparkIcon size={18} />
            </span>
            <div>
              <h2>Novos</h2>
              <p>
                Cada jogo fica registrado no banco com a data de criação. Marcado como “Novo” e criado há até {NOVIDADE_DIAS} dias, ganha o selo e
                entra em “Em destaque”. Marcar um jogo mais antigo o relança com a data de agora; ajuste a data aqui se precisar.
              </p>
            </div>
          </div>
          <span className="section-count">{novosJogos.length}</span>
        </div>
        {nNovos ? (
          <ul className="admin-destaques">
            {GAMES.filter(ehNovo)
              .sort((a, b) => addedTime(b, rascunho.lancamentos) - addedTime(a, rascunho.lancamentos))
              .map(g => (
                <li key={g.id} style={{ '--accent': g.accent } as CSSProperties} className={ativo(g.id) ? '' : 'fora'}>
                  <GameArt game={g} className="admin-art" />
                  <span className="admin-nome">
                    <strong>{g.name}</strong>
                    <small>{ativo(g.id) ? situacao(g) : 'desativado: não aparece no site'}</small>
                  </span>
                  <span className="admin-acoes">
                    <input
                      className="admin-data"
                      type="datetime-local"
                      value={dataDe(g).length === 10 ? dataDe(g) + 'T00:00' : dataDe(g)}
                      onChange={e => mudarData(g, e.target.value)}
                      aria-label={`Data de criação de ${g.name}`}
                    />
                    <button className="icon-x" onClick={() => alternarNovo(g)} aria-label={`Tirar ${g.name} dos novos`}>
                      <CloseIcon size={16} />
                    </button>
                  </span>
                </li>
              ))}
          </ul>
        ) : (
          <div className="empty admin-empty">
            <SparkIcon size={24} />
            <strong>Nenhum jogo novo</strong>
            <span>Use “Novo” na lista abaixo para marcar um jogo.</span>
          </div>
        )}
      </section>

      {/* ---------- Todos os jogos ---------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Jogos</h2>
            <p>
              Jogo desativado some do dashboard e, se alguém abrir o link direto, vê “Jogo indisponível”. Jogo marcado como 18+ ganha o selo no card e
              mostra o aviso de idade toda vez que é aberto, antes de jogar.
            </p>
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
                ['novos', 'Novos', nNovos],
                ['adultos', '18+', rascunho.adultos.length],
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
              const novo = ehNovo(g);
              const maior = adulto(g.id);
              const cat = catOf(g.cat);
              return (
                <li key={g.id} className={on ? '' : 'off'} style={{ '--accent': g.accent, '--c': cat.color } as CSSProperties}>
                  <GameArt game={g} className="admin-art" />
                  <span className="admin-nome">
                    <strong>{g.name}</strong>
                    <small>
                      <CategoryIcon id={g.cat} size={12} /> {cat.name} · {g.tag} · criado em {fmtData(dataDe(g))}
                    </small>
                  </span>
                  <span className="admin-acoes">
                    <button
                      className={`admin-star admin-adulto${maior ? ' on' : ''}`}
                      onClick={() => alternarAdulto(g.id)}
                      aria-pressed={maior}
                      aria-label={`${g.name}: para maiores de 18 anos`}
                      title={maior ? 'Tirar a marca de 18+' : 'Marcar como jogo para maiores de 18 anos (aviso toda vez que abrir)'}
                    >
                      <span className="admin-18">18+</span>
                    </button>
                    <button
                      className={`admin-star admin-novo${novo ? ' on' : ''}`}
                      onClick={() => alternarNovo(g)}
                      aria-pressed={novo}
                      disabled={!on}
                      title={!on ? 'Jogo desativado' : novo ? 'Tirar a marca de novo' : `Marcar como novo por ${NOVIDADE_DIAS} dias`}
                    >
                      <SparkIcon size={15} />
                      <span>Novo</span>
                    </button>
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
      </>
      )}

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
