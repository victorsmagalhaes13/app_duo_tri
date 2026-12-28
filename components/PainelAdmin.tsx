'use client';

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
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
  faseDe,
  faseGravada,
  feriadoEm,
  jogosNoSite,
  proximoLancamento,
  lancamentoLivre,
  montarDestaques,
  type Fase,
  type Fases,
  type Plataforma,
  adminAvaliacoes,
  resumoAvaliacoes,
  type ResumoTeste,
} from '@/lib/plataforma';
import { GameArt } from './GameArt';
import { ArrowIcon, CategoryIcon, ChartIcon, ChevronIcon, ClockIcon, CloseIcon, FlagIcon, FlaskIcon, GlobeIcon, GridIcon, LockIcon, MegaphoneIcon, PlayIcon, SearchIcon, SparkIcon, StarIcon, UsersIcon } from './Icons';
import { Logo } from './Logo';
import { GoogleIcon } from './Conta';
import AdminCidade from './AdminCidade';
import AdminEstatisticas from './AdminEstatisticas';
import AdminTestes, { ResumoChip } from './AdminTestes';
import AdminUsuarios from './AdminUsuarios';

/* Painel admin (/painel_admin): sem link no site; o login é um usuário do Firebase listado em
   admins/ e as regras do Firestore conferem isso a cada gravação, então esconder a página aqui
   é só conveniência, não a proteção. */

type Visao = 'todos' | 'ativos' | 'desativados' | 'fila' | 'destaques' | 'novos' | 'adultos';

const DIA = 86_400_000;
const catOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!;
const porId = (id: string) => GAMES.find(g => g.id === id);
const lancTxt = (l: Lancamentos) =>
  Object.keys(l)
    .sort()
    .map(k => `${k}=${l[k].data}/${l[k].novo}`)
    .join();
const fasesTxt = (f: Fases) =>
  Object.keys(f)
    .sort()
    .map(k => `${k}=${f[k].fase}/${!!f[k].destacar}`)
    .join();
const igual = (a: Plataforma, b: Plataforma) =>
  a.destaques.join() === b.destaques.join() &&
  [...a.desativados].sort().join() === [...b.desativados].sort().join() &&
  [...a.adultos].sort().join() === [...b.adultos].sort().join() &&
  lancTxt(a.lancamentos) === lancTxt(b.lancamentos) &&
  fasesTxt(a.fases) === fasesTxt(b.fases) &&
  JSON.stringify(a.anuncios) === JSON.stringify(b.anuncios);
/** Nome e cor de cada etapa da fila de lançamento. */
const FASE_INFO: Record<Fase, { nome: string; cor: string }> = {
  desenvolvimento: { nome: 'Em desenvolvimento', cor: '#b99cff' },
  implantacao: { nome: 'Homologação', cor: '#8fb8ff' },
  agendado: { nome: 'Agendamento e implantação', cor: '#e9b75f' },
  lancado: { nome: 'Lançado', cor: '#9fe58a' },
};
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** "quinta, 24/12/2026 10:00" */
const fmtDia = (s: string) => `${SEMANA[new Date(dataTime(s)).getDay()]}, ${fmtData(s)}`;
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
  const [aba, setAba] = useState<'gerenciar' | 'lancamentos' | 'testes' | 'usuarios' | 'estatisticas' | 'cidade'>('gerenciar');
  // Data escolhida para agendar cada jogo em implantação (antes de clicar em "Agendar").
  const [agenda, setAgenda] = useState<Record<string, { data: string; destacar: boolean }>>({});
  const [agora, setAgora] = useState(() => Date.now());
  // IDs do AdSense em public/shared/config.js (já carregado quando o painel abre: vem antes do nuvem.js)
  const [adsense, setAdsense] = useState<AnunciosConfig | null>(null);

  const sujo = !igual(salvo, rascunho);

  // Resumo das avaliações dos testadores, mostrado em cada jogo da aba Lançamentos (lido ao abrir a aba).
  const [testes, setTestes] = useState<Record<string, ResumoTeste> | null>(null);
  useEffect(() => {
    if (fase !== 'pronto' || aba !== 'lancamentos') return;
    let vivo = true;
    adminAvaliacoes()
      .then(lista => {
        if (!vivo) return;
        const por: Record<string, typeof lista> = {};
        for (const a of lista) (por[a.jogo] ||= []).push(a);
        setTestes(Object.fromEntries(Object.entries(por).map(([id, av]) => [id, resumoAvaliacoes(av)])));
      })
      .catch(() => {}); // sem as regras novas publicadas: a fila funciona sem o resumo
    return () => {
      vivo = false;
    };
  }, [fase, aba]);
  const verTestes = () => setAba('testes');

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
      fases: Object.fromEntries(Object.entries(p.fases).filter(([id]) => porId(id))),
    };
    const agoraMs = Date.now();
    // Fila de lançamento: todo jogo fica com a fase gravada. Jogo novo (ainda sem registro) entra em desenvolvimento;
    // os que já estavam no ar antes da fila, como lançados (regra de faseGravada).
    const fases: Fases = Object.fromEntries(GAMES.map(g => [g.id, limpo.fases[g.id] || { fase: faseGravada(g.id, limpo) }]));
    // Agendado cuja data chegou já está no ar para todos: vira "lançado" de vez; com "destacar", entra nos destaques.
    let destaques = limpo.destaques;
    const chegaram = GAMES.filter(g => fases[g.id].fase === 'agendado' && faseDe(g.id, { ...limpo, fases }, agoraMs) === 'lancado');
    for (const g of chegaram) {
      if (fases[g.id].destacar && !destaques.includes(g.id)) destaques = [g.id, ...destaques];
      fases[g.id] = { fase: 'lancado' };
    }
    // Todo jogo do catálogo fica registrado no banco com a data de criação (o `added` de lib/games.ts).
    const faltando = GAMES.filter(g => !limpo.lancamentos[g.id]);
    const completo: Plataforma = {
      ...limpo,
      destaques,
      fases,
      lancamentos: { ...limpo.lancamentos, ...Object.fromEntries(faltando.map(g => [g.id, { data: g.added, novo: true }])) },
    };
    setAgora(agoraMs);
    setAdsense(anunciosConfig());
    setFase('pronto');
    if (igual(limpo, completo)) {
      setSalvo(limpo);
      setRascunho(limpo);
      return;
    }
    try {
      const salvoAgora = await adminSalvar(completo);
      setSalvo(salvoAgora);
      setRascunho(salvoAgora);
      const msgs = [
        faltando.length === 1
          ? `${faltando[0].name} registrado em desenvolvimento.`
          : faltando.length > 1
            ? `${faltando.length} jogos registrados no banco.`
            : '',
        chegaram.length ? `Lançamento agendado concluído: ${chegaram.map(g => g.name).join(', ')}.` : '',
      ].filter(Boolean);
      setAviso(msgs.join(' ') || 'Fila de lançamento registrada no banco.');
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

  /** Fase valendo agora (agendado com a data passada = lançado). */
  const faseAgora = (id: string) => faseDe(id, rascunho, agora);
  const lancado = (id: string) => faseAgora(id) === 'lancado';
  /** No dashboard: lançado e não desativado. */
  const ativo = (id: string) => lancado(id) && !rascunho.desativados.includes(id);
  const emDestaque = (id: string) => rascunho.destaques.includes(id);

  /* ---------- Fila de lançamento (aba "Lançamentos") ---------- */

  /** Muda a fase; fora do ar o jogo sai dos destaques e da lista de desativados (o liga/desliga é só dos lançados). */
  const mudarFase = (id: string, f: Plataforma['fases'][string], lanc?: { data: string; novo: boolean }) =>
    setRascunho(r => {
      const sai = f.fase !== 'lancado';
      return {
        ...r,
        fases: { ...r.fases, [id]: f },
        lancamentos: lanc ? { ...r.lancamentos, [id]: lanc } : r.lancamentos,
        desativados: r.desativados.filter(x => x !== id),
        destaques: sai ? r.destaques.filter(x => x !== id) : r.destaques,
      };
    });

  const implantar = (g: Game) => {
    mudarFase(g.id, { fase: 'implantacao' });
    setAviso(`${g.name} em homologação: fora do dashboard, mas quem tiver o link já joga.`);
  };
  const voltarDesenvolvimento = (g: Game) => mudarFase(g.id, { fase: 'desenvolvimento' });
  const lancarAgora = (g: Game) => {
    mudarFase(g.id, { fase: 'lancado' }, { data: dataAgora(agora), novo: true });
    setAviso(`${g.name} lançado agora: entra no dashboard como novo por ${NOVIDADE_DIAS} dias.`);
  };
  // Padrão: próxima quinta-feira livre às HORA_LANCAMENTO (quinta feriado → quarta), em destaque. Um lançamento por
  // dia: quinta já agendada (ou sugerida a um jogo acima na fila) → a quinta seguinte, e assim sucessivamente.
  const proximo = proximoLancamento(agora);
  const diasAgendados = () =>
    GAMES.filter(g => faseAgora(g.id) === 'agendado')
      .map(g => rascunho.lancamentos[g.id]?.data || '')
      .filter(Boolean);
  const sugestoes = (() => {
    const ocupados = diasAgendados();
    for (const a of Object.values(agenda)) ocupados.push(a.data);
    const out: Record<string, string> = {};
    for (const g of GAMES) {
      if (faseAgora(g.id) !== 'implantacao' || agenda[g.id]) continue;
      out[g.id] = lancamentoLivre(ocupados, agora).data;
      ocupados.push(out[g.id]);
    }
    return out;
  })();
  const proximoLivre = lancamentoLivre(diasAgendados(), agora);
  const agendaDe = (g: Game) => agenda[g.id] || { data: sugestoes[g.id] || proximoLivre.data, destacar: true };
  const agendar = (g: Game) => {
    const a = agendaDe(g);
    const ocupado = diasAgendados().some(d => d.slice(0, 10) === a.data.slice(0, 10));
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(a.data) || dataTime(a.data) <= agora) {
      setAviso('Escolha uma data e hora no futuro (ou use “Lançar agora”).');
      return;
    }
    mudarFase(g.id, a.destacar ? { fase: 'agendado', destacar: true } : { fase: 'agendado' }, { data: a.data, novo: true });
    const feriado = feriadoEm(new Date(dataTime(a.data)));
    setAviso(
      `${g.name} agendado para ${fmtDia(a.data)}.${feriado ? ` Atenção: é feriado (${feriado}).` : ''}${
        ocupado ? ' Atenção: esse dia já tinha outro lançamento.' : ''
      }`,
    );
    // A data escolhida à mão sai da agenda: os outros jogos em implantação recalculam a próxima quinta livre.
    setAgenda(s => {
      const resto = { ...s };
      delete resto[g.id];
      return resto;
    });
  };
  const cancelarAgendamento = (g: Game) => mudarFase(g.id, { fase: 'implantacao' });
  const mudarAgendado = (g: Game, m: { data?: string; destacar?: boolean }) =>
    setRascunho(r => {
      const atual = r.fases[g.id];
      const destacar = m.destacar ?? !!atual?.destacar;
      const data = m.data && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(m.data) ? m.data : r.lancamentos[g.id]?.data || g.added;
      return {
        ...r,
        fases: { ...r.fases, [g.id]: destacar ? { fase: 'agendado', destacar: true } : { fase: 'agendado' } },
        lancamentos: { ...r.lancamentos, [g.id]: { data, novo: true } },
      };
    });
  /** Lançado volta para implantação (sai do dashboard; o link continua funcionando). */
  const recolher = (g: Game) => {
    mudarFase(g.id, { fase: 'implantacao' });
    setAviso(`${g.name} voltou para homologação: saiu do dashboard.`);
  };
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
      setAviso(lancado(id) ? 'Ative o jogo antes de colocá-lo em destaque.' : 'Lance o jogo (aba Lançamentos) antes de colocá-lo em destaque.');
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
  const ehNovo = (g: Game) => lancado(g.id) && isNovidade(g, agora, rascunho.lancamentos);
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
          ? lancado(g.id) && !ativo(g.id)
          : visao === 'fila'
            ? !lancado(g.id)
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

  const ativosJogos = jogosNoSite(rascunho, agora);
  const nAtivos = ativosJogos.length;
  const nDesativados = GAMES.filter(g => lancado(g.id) && rascunho.desativados.includes(g.id)).length;
  const porFase = (f: Fase) => GAMES.filter(g => faseAgora(g.id) === f);
  const emDev = porFase('desenvolvimento');
  const emImplantacao = porFase('implantacao');
  const agendados = porFase('agendado').sort((a, b) => addedTime(a, rascunho.lancamentos) - addedTime(b, rascunho.lancamentos));
  // Implantação na ordem da data escolhida/sugerida (a fila de quem pega a próxima quinta livre).
  const emImplantacaoOrdem = [...emImplantacao].sort((a, b) => dataTime(agendaDe(a).data) - dataTime(agendaDe(b).data));
  /** Nova ordem da lista: as datas (já em ordem) ficam no lugar e passam para os jogos na ordem nova. */
  const permutar = (lista: Game[], de: number, para: number) => {
    const nova = [...lista];
    const [g] = nova.splice(de, 1);
    nova.splice(para, 0, g);
    return nova;
  };
  const reordenarAgendados = (de: number, para: number) => {
    const datas = agendados.map(dataDe);
    const nova = permutar(agendados, de, para);
    setRascunho(r => {
      const lancamentos = { ...r.lancamentos };
      nova.forEach((g, i) => (lancamentos[g.id] = { data: datas[i], novo: true }));
      return { ...r, lancamentos };
    });
    setAviso(`${agendados[de].name} agora lança em ${fmtDia(datas[para])}.`);
  };
  const reordenarImplantacao = (de: number, para: number) => {
    const datas = emImplantacaoOrdem.map(g => agendaDe(g).data);
    const nova = permutar(emImplantacaoOrdem, de, para);
    setAgenda(s => {
      const out = { ...s };
      nova.forEach((g, i) => (out[g.id] = { ...agendaDe(g), data: datas[i] }));
      return out;
    });
  };
  const nFila = emDev.length + emImplantacao.length + agendados.length;
  // Lançados nos últimos NOVIDADE_DIAS dias (para recolher se algo der errado).
  const recentes = GAMES.filter(g => lancado(g.id) && dentroDaNovidade(addedTime(g, rascunho.lancamentos), agora)).sort(
    (a, b) => addedTime(b, rascunho.lancamentos) - addedTime(a, rascunho.lancamentos),
  );
  const destaqueJogos = rascunho.destaques.map(porId).filter((g): g is Game => !!g);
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
          <div style={{ '--c': '#b99cff' } as CSSProperties}>
            <dt>Na fila</dt>
            <dd>{nFila}</dd>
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
        <button className="tab" aria-pressed={aba === 'lancamentos'} onClick={() => setAba('lancamentos')} style={{ '--c': '#b99cff' } as CSSProperties}>
          <FlagIcon size={16} /> Lançamentos {nFila > 0 && <span className="n">{nFila}</span>}
        </button>
        <button className="tab" aria-pressed={aba === 'testes'} onClick={() => setAba('testes')} style={{ '--c': '#7ee0c3' } as CSSProperties}>
          <FlaskIcon size={16} /> Testes
        </button>
        <button className="tab" aria-pressed={aba === 'usuarios'} onClick={() => setAba('usuarios')} style={{ '--c': '#9fe58a' } as CSSProperties}>
          <UsersIcon size={16} /> Usuários
        </button>
        <button className="tab" aria-pressed={aba === 'cidade'} onClick={() => setAba('cidade')} style={{ '--c': '#ff7f8e' } as CSSProperties}>
          <GlobeIcon size={15} /> Miolim City
        </button>
        <button className="tab" aria-pressed={aba === 'estatisticas'} onClick={() => setAba('estatisticas')} style={{ '--c': '#8fb8ff' } as CSSProperties}>
          <ChartIcon size={16} /> Estatísticas
        </button>
      </nav>

      {aba === 'cidade' ? (
        <AdminCidade plataforma={salvo} />
      ) : aba === 'estatisticas' ? (
        <AdminEstatisticas />
      ) : aba === 'usuarios' ? (
        <AdminUsuarios />
      ) : aba === 'testes' ? (
        <AdminTestes plataforma={salvo} />
      ) : aba === 'lancamentos' ? (
        <>
          {/* ---------- Fila de lançamento: desenvolvimento → homologação → agendamento e implantação → lançado ---------- */}
          <section className="section">
            <div className="section-head">
              <div className="section-title">
                <span className="section-icon" style={{ '--c': '#b99cff' } as CSSProperties}>
                  <FlagIcon size={18} />
                </span>
                <div>
                  <h2>Fila de lançamento</h2>
                  <p>Todo jogo novo entra em desenvolvimento e avança por aqui. Nada muda para os jogadores até você salvar.</p>
                </div>
              </div>
            </div>
            <p className="admin-alerta fila-proximo">
              <ClockIcon size={15} /> Lançamentos saem toda quinta-feira (quinta feriado → quarta). Próximo:{' '}
              <strong>{fmtDia(proximo.data)}</strong>
              {proximo.feriado && ` (a quinta é feriado: ${proximo.feriado})`}.
              {proximoLivre.data !== proximo.data && (
                <>
                  {' '}Um lançamento por dia: a próxima data livre é <strong>{fmtDia(proximoLivre.data)}</strong>.
                </>
              )}
            </p>
            <ol className="fila-etapas">
              {(['desenvolvimento', 'implantacao', 'agendado', 'lancado'] as Fase[]).map((f, i) => (
                <li key={f} style={{ '--c': FASE_INFO[f].cor } as CSSProperties}>
                  <span className="fila-num">{i + 1}</span>
                  <span>
                    <strong>
                      {FASE_INFO[f].nome}{' '}
                      <em>{f === 'lancado' ? nAtivos : f === 'desenvolvimento' ? emDev.length : f === 'implantacao' ? emImplantacao.length : agendados.length}</em>
                    </strong>
                    <small>
                      {f === 'desenvolvimento'
                        ? 'Sendo feito e testado. Só o admin (com o painel logado neste navegador) vê e joga.'
                        : f === 'implantacao'
                          ? 'Publicado, mas desativado no dashboard. Os testadores aprovados jogam e avaliam; quem tiver o link também joga.'
                          : f === 'agendado'
                            ? 'Entra no ar sozinho na data marcada (padrão: a próxima quinta), como novo e em destaque.'
                            : 'No dashboard para todos.'}
                    </small>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <FilaSecao
            titulo="Em desenvolvimento"
            cor={FASE_INFO.desenvolvimento.cor}
            vazio="Nenhum jogo em desenvolvimento. Jogo novo criado no catálogo aparece aqui."
            jogos={emDev}
            testes={testes}
            verTestes={verTestes}
            info={g => `criado em ${fmtData(dataDe(g))} · só o admin vê`}
            render={g => (
              <span className="admin-acoes">
                <JogarLink g={g} />
                <button className="btn primary admin-small" onClick={() => implantar(g)}>
                  Homologar <ArrowIcon size={14} />
                </button>
              </span>
            )}
          />

          <FilaSecao
            titulo="Homologação"
            cor={FASE_INFO.implantacao.cor}
            vazio="Nenhum jogo em homologação."
            jogos={emImplantacaoOrdem}
            reordenar={reordenarImplantacao}
            testes={testes}
            verTestes={verTestes}
            info={() => 'fora do dashboard · em teste pelos testadores · o link já funciona para todos'}
            render={g => {
              const a = agendaDe(g);
              return (
                <>
                  <span className="admin-acoes fila-agendar">
                    <JogarLink g={g} />
                    <button className="icon-x" onClick={() => voltarDesenvolvimento(g)} title="Voltar para desenvolvimento" aria-label={`Voltar ${g.name} para desenvolvimento`}>
                      <ChevronIcon size={16} dir="left" />
                    </button>
                    <input
                      className="admin-data"
                      type="datetime-local"
                      value={a.data}
                      min={dataAgora(agora)}
                      onChange={e => setAgenda(s => ({ ...s, [g.id]: { ...a, data: e.target.value } }))}
                      aria-label={`Data de lançamento de ${g.name}`}
                    />
                    <button
                      className={`admin-star${a.destacar ? ' on' : ''}`}
                      onClick={() => setAgenda(s => ({ ...s, [g.id]: { ...a, destacar: !a.destacar } }))}
                      aria-pressed={a.destacar}
                      title="Colocar em “Em destaque” quando lançar"
                    >
                      <StarIcon size={15} filled={a.destacar} />
                      <span>Destacar</span>
                    </button>
                    <button className="btn primary admin-small" onClick={() => agendar(g)}>
                      <ClockIcon size={14} /> Agendar e implantar
                    </button>
                    <button className="btn ghost admin-small" onClick={() => lancarAgora(g)}>
                      Lançar agora
                    </button>
                  </span>
                </>
              );
            }}
          />

          <FilaSecao
            titulo="Agendamento e implantação"
            cor={FASE_INFO.agendado.cor}
            vazio="Nenhum lançamento agendado."
            jogos={agendados}
            reordenar={reordenarAgendados}
            testes={testes}
            verTestes={verTestes}
            info={g => {
              const falta = addedTime(g, rascunho.lancamentos) - agora;
              const quando =
                falta >= DIA ? `${Math.ceil(falta / DIA)} dia(s)` : falta >= 3_600_000 ? `${Math.ceil(falta / 3_600_000)} h` : `${Math.max(1, Math.ceil(falta / 60_000))} min`;
              return `${fmtDia(dataDe(g))} · em ${quando}${rascunho.fases[g.id]?.destacar ? ' · em destaque' : ''} · o link já funciona`;
            }}
            render={g => {
              const destacar = !!rascunho.fases[g.id]?.destacar;
              return (
                <>
                  <span className="admin-acoes fila-agendar">
                    <JogarLink g={g} />
                    <input
                      className="admin-data"
                      type="datetime-local"
                      value={dataDe(g).length === 10 ? dataDe(g) + 'T00:00' : dataDe(g)}
                      onChange={e => mudarAgendado(g, { data: e.target.value })}
                      aria-label={`Data de lançamento de ${g.name}`}
                    />
                    <button
                      className={`admin-star${destacar ? ' on' : ''}`}
                      onClick={() => mudarAgendado(g, { destacar: !destacar })}
                      aria-pressed={destacar}
                      title="Colocar em “Em destaque” quando lançar"
                    >
                      <StarIcon size={15} filled={destacar} />
                      <span>Destacar</span>
                    </button>
                    <button className="btn ghost admin-small" onClick={() => lancarAgora(g)}>
                      Lançar agora
                    </button>
                    <button className="icon-x" onClick={() => cancelarAgendamento(g)} title="Cancelar agendamento" aria-label={`Cancelar agendamento de ${g.name}`}>
                      <CloseIcon size={16} />
                    </button>
                  </span>
                </>
              );
            }}
          />

          <FilaSecao
            titulo={`Lançados nos últimos ${NOVIDADE_DIAS} dias`}
            cor={FASE_INFO.lancado.cor}
            vazio="Nenhum lançamento recente."
            jogos={recentes}
            info={g => `lançado em ${fmtData(dataDe(g))}${rascunho.desativados.includes(g.id) ? ' · desativado' : ''}`}
            render={g => (
              <span className="admin-acoes">
                <JogarLink g={g} />
                <button className="btn ghost admin-small" onClick={() => recolher(g)} title="Tirar do dashboard (o link continua funcionando)">
                  Voltar para homologação
                </button>
              </span>
            )}
          />
        </>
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
              Jogo desativado some do dashboard e, se alguém abrir o link direto, vê “Jogo indisponível”. Jogos ainda não lançados mostram a etapa
              da fila (avance na aba Lançamentos). Jogo marcado como 18+ ganha o selo no card e mostra o aviso de idade toda vez que é aberto, antes
              de jogar.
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
                ['desativados', 'Desativados', nDesativados],
                ['fila', 'Na fila', nFila],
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
              const fase = faseAgora(g.id);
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
                      title={!on ? (fase === 'lancado' ? 'Jogo desativado' : 'Ainda não lançado') : novo ? 'Tirar a marca de novo' : `Marcar como novo por ${NOVIDADE_DIAS} dias`}
                    >
                      <SparkIcon size={15} />
                      <span>Novo</span>
                    </button>
                    <button
                      className={`admin-star${star ? ' on' : ''}`}
                      onClick={() => alternarDestaque(g.id)}
                      aria-pressed={star}
                      disabled={!on}
                      title={!on ? (fase === 'lancado' ? 'Jogo desativado' : 'Ainda não lançado') : star ? 'Tirar dos destaques' : 'Colocar em destaque'}
                    >
                      <StarIcon size={17} filled={star} />
                      <span>{star ? `Destaque ${rascunho.destaques.indexOf(g.id) + 1}` : 'Destacar'}</span>
                    </button>
                    {fase === 'lancado' ? (
                      <label className="admin-switch" title={on ? 'Desativar jogo' : 'Ativar jogo'}>
                        <input type="checkbox" role="switch" checked={on} onChange={() => alternarAtivo(g.id)} aria-label={`${g.name} ativo`} />
                        <span className="admin-switch-ui" aria-hidden />
                        <span className="admin-switch-txt">{on ? 'Ativo' : 'Desativado'}</span>
                      </label>
                    ) : (
                      <button
                        className="fila-chip"
                        style={{ '--c': FASE_INFO[fase].cor } as CSSProperties}
                        onClick={() => setAba('lancamentos')}
                        title="Fora do dashboard: avance a etapa na aba Lançamentos"
                      >
                        {FASE_INFO[fase].nome}
                      </button>
                    )}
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

/** Abre o jogo numa aba nova (em desenvolvimento, só abre para o admin: o painel logado marca a prévia). */
function JogarLink({ g }: { g: Game }) {
  return (
    <a className="icon-x" href={`./${g.href}`} target="_blank" rel="noopener" title={`Jogar ${g.name}`} aria-label={`Jogar ${g.name}`}>
      <PlayIcon size={15} />
    </a>
  );
}

/** Uma etapa da fila na aba "Lançamentos". */
function FilaSecao({
  titulo,
  cor,
  vazio,
  jogos,
  info,
  render,
  reordenar,
  testes,
  verTestes,
}: {
  titulo: string;
  cor: string;
  vazio: string;
  jogos: Game[];
  info: (g: Game) => string;
  render: (g: Game) => ReactNode;
  /** Resumo das avaliações dos testadores de cada jogo (null enquanto carrega). */
  testes?: Record<string, ResumoTeste> | null;
  verTestes?: () => void;
  /** Com ele, cada linha ganha alça de arrastar e setas para mudar a ordem. */
  reordenar?: (de: number, para: number) => void;
}) {
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [alvo, setAlvo] = useState<number | null>(null);
  const soltar = () => {
    if (reordenar && arrastando !== null && alvo !== null && alvo !== arrastando) reordenar(arrastando, alvo);
    setArrastando(null);
    setAlvo(null);
  };
  return (
    <section className="section">
      <div className="section-head">
        <div className="section-title">
          <span className="section-icon fila-dot" style={{ '--c': cor } as CSSProperties} />
          <h2>{titulo}</h2>
        </div>
        <span className="section-count">{jogos.length}</span>
      </div>
      {jogos.length ? (
        <ul className="admin-destaques fila-lista">
          {jogos.map((g, i) => (
            <li
              key={g.id}
              style={{ '--accent': g.accent } as CSSProperties}
              className={
                reordenar && arrastando !== null
                  ? i === arrastando
                    ? 'fila-arrastando'
                    : i === alvo
                      ? alvo < arrastando
                        ? 'fila-alvo-acima'
                        : 'fila-alvo-abaixo'
                      : undefined
                  : undefined
              }
              onDragOver={
                reordenar && arrastando !== null
                  ? e => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (alvo !== i) setAlvo(i);
                    }
                  : undefined
              }
              onDrop={
                reordenar
                  ? e => {
                      e.preventDefault();
                      soltar();
                    }
                  : undefined
              }
            >
              {reordenar && jogos.length > 1 && (
                <span className="fila-ordem">
                  <span
                    className="fila-alca"
                    draggable
                    title="Arraste para mudar a ordem (as datas ficam no lugar e trocam de jogo)"
                    aria-hidden
                    onDragStart={e => {
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', g.id);
                      const li = e.currentTarget.closest('li');
                      if (li) e.dataTransfer.setDragImage(li, 20, 20);
                      setArrastando(i);
                    }}
                    onDragEnd={() => {
                      setArrastando(null);
                      setAlvo(null);
                    }}
                  >
                    ⋮⋮
                  </span>
                  <button className="icon-x" onClick={() => reordenar(i, i - 1)} disabled={i === 0} aria-label={`Antecipar ${g.name}`}>
                    <ChevronIcon size={14} dir="up" />
                  </button>
                  <button className="icon-x" onClick={() => reordenar(i, i + 1)} disabled={i === jogos.length - 1} aria-label={`Adiar ${g.name}`}>
                    <ChevronIcon size={14} dir="down" />
                  </button>
                </span>
              )}
              <GameArt game={g} className="admin-art" />
              <span className="admin-nome">
                <strong>{g.name}</strong>
                <small>{info(g)}</small>
                {testes?.[g.id] && (
                  <button type="button" className="fila-testes" onClick={verTestes} title="Ver as avaliações na aba Testes">
                    <ResumoChip r={testes[g.id]} />
                  </button>
                )}
              </span>
              {render(g)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-muted">{vazio}</p>
      )}
    </section>
  );
}
