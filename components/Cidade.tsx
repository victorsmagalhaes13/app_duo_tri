'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from 'react';
import ART from '@/lib/art';
import { CATEGORIES, GAMES, fold } from '@/lib/games';
import { adminConfigCidade, adminPlacarEvento, jogosNoSite, plataformaLocal, PLATAFORMA_VAZIA } from '@/lib/plataforma';
import { salao, sfx, storeGet, storeSet } from '@/lib/store';
import { AVATAR_F, AVATAR_M, CORES, GESTOS, OPCOES, avatarSurpresa, validaAvatar, type Avatar, type CampoCor, type CampoOpcao, type Gesto } from '@/lib/cidade/avatar';
import { CIDADE_PADRAO, VOLTA, useAcessoCidade, type CidadeConfig } from '@/lib/cidade/config';
import {
  NOME_FORMATO, abrirPartida, acertarPartidas, comoVence, dataHora, entrarNaEspera, estadoEvento, eventosNaCidade, fmtVitorias, formatoDoJogo, jogoDoEvento, lerPlacar, procurar, quando, sairDaEspera, sinalNaEspera,
  type Espera, type EstadoEvento, type Evento, type MarcaEvento, type Placar,
} from '@/lib/cidade/eventos';
import { CHAVE_BLOQUEIOS, denunciar, gravarContatos, nomeCanais, validaBloqueios, type Bloqueios, type Canais, type TipoDenuncia } from '@/lib/cidade/contato';
import { CHAVE_CARTEIRA, ITENS, LOJAS, MODO_NENHUM, MORDIDAS, fmtMoedas, ganharJogo, lerCarteira, pagar, pagarPedagio, pedagio, pedagioPago, pegarRaro, receberMissao, receberSequencia, sequencia, type Carteira, type ItemId, type LojaId, type Modo } from '@/lib/cidade/convivencia';
import type { Alvo } from '@/lib/cidade/celular';
import { horaEm, turno } from '@/lib/cidade/clima';
import { atividade } from '@/lib/cidade/jardins';
import type { ZonaId } from '@/lib/cidade/lugares';
import { comprarImovel, depositar, guardarAcessorio, guardarItem, guardarNoCofre, imovel, pegarDoCofre, pegarItem, sacar, usarAcessorio, type ImovelId } from '@/lib/cidade/moradia';
import { CHAVE_MISSOES, feito, lerProgresso, missoesDoDia, type Progresso } from '@/lib/cidade/missoes';
import { Ligacao, type Chamada } from '@/lib/cidade/ligacao';
import { Mundo, Vitrine, type Acao, type Estande, type EventosMundo, type RuaCidade, type SalaCidade } from '@/lib/cidade/mundo';
import { MAX_FALA, Rede, type EstadoRede, type Pessoa, type Pose } from '@/lib/cidade/rede';
import { AppEventos, AppJogos, AppLojas } from './CidadeApps';
import { CartaoLigacao, PainelCelular, useCelular, type Aparelho } from './CidadeCelular';
import { PainelPassaporte } from './CidadePassaporte';
import { PainelAtividade } from './CidadeJardins';
import { BotaoClima, CorpoClima, PainelClima, resumoClima, useClima, useSomDaChuva } from './CidadeClima';
import { PainelCaixa, PainelImovel, type AcoesCasa } from './CidadeMoradia';
import { AvisoPessoa, BotaoPedir, FichaPessoa, situacao } from './CidadePessoa';
import { AppCarteira, BarraAcao, Moeda, PainelLoja, PainelMoedas, type Hoje } from './CidadeVila';
import { GameArt } from './GameArt';
import { CloseIcon, SearchIcon } from './Icons';
import { LogoMark } from './Logo';

/* Miolim City: avatar + cidade 3D onde cada jogo é um estande. Fluxo: confere o acesso → monta o avatar → cidade.
   Quem volta de um jogo aberto por um estande cai direto na frente dele (marca VOLTA na sessão da aba); os demais chegam na vila de convivência. */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Janela = Window & {
  THREE?: any; __testeCidade?: any;
  DUOTRI_CONFIG?: { cidade?: { ice?: RTCIceServer[] } };
  Salao?: { loadScript: (s: string) => Promise<void>; nuvem?: any; teclas?: any; status?: any; toast?: (m: string, ms?: number) => void };
};
const jan = () => window as unknown as Janela;
const CHAVE_AVATAR = 'cidade:avatar';
const ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
const ACOES = [
  ['frente', 'Andar para frente', 'KeyW', 'ArrowUp'], ['tras', 'Andar para trás', 'KeyS', 'ArrowDown'], ['esquerda', 'Esquerda', 'KeyA', 'ArrowLeft'], ['direita', 'Direita', 'KeyD', 'ArrowRight'],
  ['correr', 'Correr', 'ShiftLeft', 'ShiftRight'], ['pular', 'Pular', 'Space'], ['jogar', 'Entrar, sentar ou comprar', 'KeyE'], ['patinete', 'Patinete', 'KeyF'], ['usar', 'Comer ou beber', 'KeyQ'], ['conversar', 'Conversar', 'Enter'], ['microfone', 'Microfone', 'KeyV'], ['contato', 'Pedir contato', 'KeyC'], ['celular', 'Celular', 'KeyT'], ['mapa', 'Mapa', 'KeyM'], ['passaporte', 'Passaporte', 'KeyP'],
  ...GESTOS.slice(0, 10).map(([, nome], i) => ['g' + (i + 1), nome, 'Digit' + ((i + 1) % 10)]),
];

const P = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const IC = {
  mapa: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  gente: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M18.5 14.5A7 7 0 0 1 22 21',
  avatar: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM4 22a8 8 0 0 1 16 0',
  mic: 'M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zM5 11a7 7 0 0 0 14 0M12 18v4',
  mudo: 'M9 9v3a3 3 0 0 0 5 2.2M15 10V5a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11 5.7M19 11a7 7 0 0 1-.6 2.8M12 18v4M3 3l18 18',
  sair: 'M10 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5M16 17l5-5-5-5M21 12H9',
  teclas: 'M2 8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
  som: 'M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
  semsom: 'M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6',
  gesto: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01',
  fala: 'M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z',
  celular: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  passaporte: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 13.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM9 18h6',
  enviar: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  menu: 'M4 6h16M4 12h16M4 18h16',
};

/** Celular, tablet ou janela pequena: os botões ficam no menu e a conversa fica recolhida, para sobrar tela para andar. */
const COMPACTO = '(max-width: 760px), (max-height: 540px), (pointer: coarse) and (max-width: 1100px)';
const ouveCompacto = (f: () => void) => { const m = matchMedia(COMPACTO); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
const useCompacto = () => useSyncExternalStore(ouveCompacto, () => matchMedia(COMPACTO).matches, () => false);

const nuncaJogou = (id: string) => !(Number(storeGet<number>(id + ':aberturas', 0)) > 0);

type Volta = { jogo: string; evento?: MarcaEvento };
/** Estande (ou sala de evento) de onde o jogador saiu, se está voltando de um jogo. */
function estandeDeVolta(): Volta | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(VOLTA) || 'null');
    return v && typeof v.jogo === 'string' ? v : null;
  } catch {
    return null;
  }
}
const gravaVolta = (jogo: string | null, evento?: MarcaEvento) => {
  try {
    if (jogo) sessionStorage.setItem(VOLTA, JSON.stringify({ jogo, evento }));
    else sessionStorage.removeItem(VOLTA);
  } catch { /* sem sessionStorage: volta para a vila */ }
};

export default function Cidade() {
  const { acesso, admin, api, conta } = useAcessoCidade();
  const [three, setThree] = useState<any>(null);
  const [erro, setErro] = useState(false);
  const [avatar, setAvatar] = useState<Avatar | null>(null);
  const [novo, setNovo] = useState(true);
  const [tela, setTela] = useState<'avatar' | 'cidade'>('avatar');
  const [volta, setVolta] = useState<Volta | null>(null);
  // Acesso conferido uma vez basta para a tela; perder a permissão depois é tratado pela rede (regras do banco).
  const [liberado, setLiberado] = useState<'online' | 'previa' | null>(null);

  useEffect(() => {
    if (acesso === 'online' || (acesso === 'previa' && !liberado)) setLiberado(acesso);
    if (acesso === 'nao' && conta?.ban) setLiberado(null);
  }, [acesso, liberado, conta?.ban]);

  useEffect(() => {
    if (!liberado || three) return;
    const salvo = storeGet<unknown>(CHAVE_AVATAR, null), v = estandeDeVolta();
    setNovo(!salvo);
    setAvatar(validaAvatar(salvo));
    setVolta(v);
    if (v && salvo) setTela('cidade');
    const S = jan().Salao!;
    Promise.all([jan().THREE ? null : S.loadScript('vendor/three.min.js'), S.teclas ? null : S.loadScript('teclas.js')])
      .then(() => {
        S.teclas.definir({ jogo: 'cidade', acoes: ACOES });
        setThree(jan().THREE);
      })
      .catch(() => setErro(true));
  }, [liberado, three]);

  // Voltou pelo botão do navegador com a página guardada: abre de novo, já no estande.
  useEffect(() => {
    const f = (e: PageTransitionEvent) => e.persisted && location.reload();
    window.addEventListener('pageshow', f);
    return () => window.removeEventListener('pageshow', f);
  }, []);

  if (!liberado) {
    return acesso === 'nao' ? (
      <main className="cid-centro">
        <LogoMark size={54} />
        <h1>Página não encontrada</h1>
        <a className="btn primary" href="./">Ver todos os jogos</a>
      </main>
    ) : (
      <main className="cid-centro" aria-busy="true"><span className="cid-gira"><LogoMark size={54} /></span></main>
    );
  }
  if (erro) return (
    <main className="cid-centro"><h1>Não foi possível abrir a cidade</h1><p>Confira a internet e tente de novo.</p><button className="btn primary" onClick={() => location.reload()}>Tentar de novo</button></main>
  );
  if (!three || !avatar) return <main className="cid-centro" aria-busy="true"><span className="cid-gira"><LogoMark size={54} /></span><p>Abrindo a Miolim City…</p></main>;

  return (
    <>
      <link rel="stylesheet" href="/shared/salao.css" />
      {tela === 'avatar' ? (
        <Editor T={three} inicial={avatar} novo={novo} onPronto={a => { storeGrava(a); setAvatar(a); setNovo(false); setTela('cidade'); sfx('power'); }} />
      ) : (
        <Mapa3D T={three} avatar={avatar} onAvatar={a => { storeGrava(a); setAvatar(a); }} online={liberado === 'online'} admin={admin} api={api} uid={conta?.user?.id || ''} apelido={conta?.apelido || conta?.convidado || 'Você'} volta={volta} ban={!!conta?.ban} />
      )}
    </>
  );
}
function storeGrava(a: Avatar) {
  const s = salao()?.store;
  if (s) s.set(CHAVE_AVATAR, a);
  else storeSet(CHAVE_AVATAR, a);
}

/* ================= Editor de avatar ================= */

const ABAS: { id: string; nome: string; rosto?: boolean; partes: { campo?: CampoOpcao; cor?: CampoCor; nome: string; se?: (a: Avatar) => boolean }[] }[] = [
  { id: 'corpo', nome: 'Corpo', partes: [{ campo: 'corpo', nome: 'Avatar' }, { cor: 'pele', nome: 'Tom de pele' }] },
  { id: 'cabelo', nome: 'Cabelo', rosto: true, partes: [{ campo: 'cabelo', nome: 'Corte' }, { cor: 'corCabelo', nome: 'Cor do cabelo' }] },
  { id: 'rosto', nome: 'Rosto', rosto: true, partes: [{ campo: 'olhos', nome: 'Olhos' }, { cor: 'corOlhos', nome: 'Cor dos olhos' }, { campo: 'boca', nome: 'Boca' }, { campo: 'barba', nome: 'Barba' }] },
  { id: 'roupa', nome: 'Roupa', partes: [
    { campo: 'topo', nome: 'Parte de cima' }, { cor: 'corTopo', nome: 'Cor de cima' }, { campo: 'baixo', nome: 'Parte de baixo', se: a => a.topo !== 'vestido' }, { cor: 'corBaixo', nome: 'Cor de baixo', se: a => a.topo !== 'vestido' },
    { campo: 'calcado', nome: 'Calçado' }, { cor: 'corCalcado', nome: 'Cor do calçado' },
  ] },
  { id: 'extras', nome: 'Acessórios', partes: [{ campo: 'cabeca', nome: 'Cabeça' }, { campo: 'oculos', nome: 'Óculos' }, { campo: 'costas', nome: 'Costas' }, { cor: 'corExtra', nome: 'Cor dos acessórios' }] },
];

function Editor({ T, inicial, novo, parte, onPronto, onCancelar }: { T: any; inicial: Avatar; novo?: boolean; /** Aba em que abre. */ parte?: string; onPronto: (a: Avatar) => void; onCancelar?: () => void }) {
  const [a, setA] = useState(inicial);
  const [aba, setAba] = useState(() => ABAS.find(x => x.id === parte) || ABAS[0]);
  const palco = useRef<HTMLDivElement>(null);
  const vitrine = useRef<Vitrine | null>(null);
  useEffect(() => {
    const v = (vitrine.current = new Vitrine(T, palco.current!));
    return () => v.fim();
  }, [T]);
  useEffect(() => vitrine.current?.mostrar(a), [a]);
  useEffect(() => vitrine.current?.foco(!!aba.rosto), [aba]);

  const troca = (k: CampoOpcao | CampoCor, v: string) => {
    sfx('tick');
    // Ainda não mexeu em nada: trocar de corpo traz o visual padrão dele.
    if (k === 'corpo' && [AVATAR_F, AVATAR_M].some(p => JSON.stringify(p) === JSON.stringify(a))) setA(v === 'm' ? AVATAR_M : AVATAR_F);
    else setA({ ...a, [k]: v });
  };
  return (
    <main className="cid-editor">
      <div className="cid-vitrine" ref={palco}>
        <header className="cid-editor-topo">
          {onCancelar ? <button className="cid-b" onClick={onCancelar}><CloseIcon size={16} /> Cancelar</button> : <a className="cid-b" href="./"><P d={IC.sair} size={16} /> Sair</a>}
        </header>
        <p className="cid-dica-giro">Arraste para girar</p>
      </div>
      <section className="cid-painel" aria-label="Personalizar avatar">
        <div className="cid-painel-topo">
          <h1>{onCancelar ? 'Seu avatar' : <>Miolim <em>City</em></>}</h1>
          <p>{novo ? 'Crie seu avatar para entrar na cidade.' : 'Mude o que quiser. Fica salvo para a próxima vez.'}</p>
        </div>
        <div className="cid-abas" role="tablist">
          {ABAS.map(x => <button key={x.id} role="tab" aria-selected={aba === x} onClick={() => { setAba(x); sfx('tick'); }}>{x.nome}</button>)}
        </div>
        <div className="cid-opcoes" role="tabpanel">
          {aba.partes.filter(p => !p.se || p.se(a)).map(p => (
            <fieldset key={p.nome}>
              <legend>{p.nome}</legend>
              {p.campo ? (
                <div className="cid-chips">{(OPCOES[p.campo] as [string, string][]).map(([id, nome]) => <button key={id} aria-pressed={a[p.campo!] === id} onClick={() => troca(p.campo!, id)}>{nome}</button>)}</div>
              ) : (
                <div className="cid-cores">{CORES[p.cor!].map((c, i) => <button key={c} style={{ '--c': c } as CSSProperties} aria-pressed={a[p.cor!] === c} aria-label={`${p.nome} ${i + 1}`} onClick={() => troca(p.cor!, c)} />)}</div>
              )}
            </fieldset>
          ))}
        </div>
        <div className="cid-painel-pe">
          <button className="cid-b grande" onClick={() => { sfx('dice'); setA(avatarSurpresa(a.corpo)); vitrine.current?.gesto('festejar'); }}>Surpresa</button>
          <button className="cid-b grande cheio" onClick={() => onPronto(a)}>{onCancelar ? 'Salvar avatar' : 'Entrar na cidade'}</button>
        </div>
      </section>
    </main>
  );
}

/* ================= Cidade ================= */

const EM_PE: Parameters<EventosMundo['modo']>[0] = { sentado: false, patinete: false, postura: null, atividade: null, brinquedo: null };
const AVISO_MS = 5000; // o sumiço em .cid-chat li.aviso (cidade.css) acompanha este tempo
type Linha = { n: number; quem: string; texto: string; tipo: 'eu' | 'outro' | 'aviso' };

function Mapa3D({ T, avatar, onAvatar, online, admin, api, uid, apelido, volta, ban }: {
  T: any; avatar: Avatar; onAvatar: (a: Avatar) => void; online: boolean; admin: boolean; api: any; uid: string; apelido: string; volta: Volta | null; ban: boolean;
}) {
  const palco = useRef<HTMLDivElement>(null), rotulos = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null), log = useRef<HTMLOListElement>(null);
  const mundo = useRef<Mundo | null>(null), rede = useRef<Rede | null>(null), indo = useRef(false), seq = useRef(0);
  const [cfg, setCfg] = useState<CidadeConfig>(CIDADE_PADRAO);
  const [pronta, setPronta] = useState(false);
  const [semControle, setSemControle] = useState(false); // não deu para ler o controle: eventos não aparecem
  const [falhou, setFalhou] = useState(false);
  const [perto, setPerto] = useState<Estande | null>(null);
  const [estado, setEstado] = useState<{ e: EstadoRede | 'solo'; motivo?: string }>({ e: online ? 'entrando' : 'solo' });
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [mic, setMic] = useState(false);
  const [painel, setPainel] = useState<'mapa' | 'gente' | 'gestos' | 'evento' | 'pessoa' | 'loja' | 'caixa' | 'imovel' | 'moedas' | 'celular' | 'passaporte' | 'atividade' | 'clima' | 'menu' | null>(null);
  const compacto = useCompacto(), [conversando, setConversando] = useState(false), [naoLidas, setNaoLidas] = useState(0);
  const chatNaTela = !compacto || conversando, chatRef = useRef(chatNaTela); chatRef.current = chatNaTela;
  useEffect(() => { if (chatNaTela) setNaoLidas(0); }, [chatNaTela]);
  useEffect(() => { if (!compacto) setPainel(p => (p === 'menu' ? null : p)); }, [compacto]);
  const [soloFechado, setSoloFechado] = useState('');
  const [editando, setEditando] = useState(false), [parteEditor, setParteEditor] = useState<string>();
  useEffect(() => { if (!editando) setParteEditor(undefined); }, [editando]);
  const [texto, setTexto] = useState('');
  const [avisoFechado, setAvisoFechado] = useState('');
  const [som, setSom] = useState(true);
  const [entrada, setEntrada] = useState(0); // muda para reconectar

  // Avisos (chegou, saiu, foi jogar...) somem sozinhos, na ordem em que entraram; a conversa fica.
  const anota = useCallback((quem: string, t: string, tipo: Linha['tipo']) => {
    const n = ++seq.current;
    setLinhas(l => [...l.slice(-39), { n, quem, texto: t, tipo }]);
    if (tipo === 'outro' && !chatRef.current) setNaoLidas(x => x + 1);
    if (tipo === 'aviso') setTimeout(() => setLinhas(l => l.filter(x => x.n !== n)), AVISO_MS);
  }, []);
  const avisa = useCallback((quem: string, t: string) => { anota(quem, t, 'aviso'); jan().Salao?.toast?.(quem + ' ' + t, 3500); }, [anota]);

  /* ---------- Contato, bloqueio e denúncia ---------- */
  const [alvo, setAlvo] = useState<{ uid: string; apelido: string } | null>(null);
  const [sairam, setSairam] = useState<{ uid: string; apelido: string }[]>([]); // ainda dá para bloquear ou denunciar quem acabou de sair
  const [bloqueios, setBloqueios] = useState<Bloqueios>(() => validaBloqueios(storeGet(CHAVE_BLOQUEIOS, null)));
  const bloqueiosRef = useRef(bloqueios); bloqueiosRef.current = bloqueios;
  useEffect(() => { rede.current?.definirBloqueios(bloqueios); }, [bloqueios]);
  // Bloqueios feitos em outro aparelho chegam com a sincronização da conta.
  useEffect(() => api?.onChange?.(() => {
    const n = validaBloqueios(storeGet(CHAVE_BLOQUEIOS, null));
    setBloqueios(a => (JSON.stringify(a) === JSON.stringify(n) ? a : n));
  }), [api]);
  const bloquear = useCallback((p: { uid: string; apelido: string }, c: Canais) => {
    const n = validaBloqueios({ ...validaBloqueios(storeGet(CHAVE_BLOQUEIOS, null)), [p.uid]: { ...c, apelido: p.apelido } }), s = salao()?.store;
    if (s) s.set(CHAVE_BLOQUEIOS, n); else storeSet(CHAVE_BLOQUEIOS, n);
    setBloqueios(n);
  }, []);
  const enviarDenuncia = useCallback(async (p: { uid: string; apelido: string }, tipo: TipoDenuncia, detalhe: string) => {
    try { await denunciar(jan().Salao!.nuvem, await api.token(), { uid, apelido }, p, tipo, detalhe); }
    catch (e) {
      const c = (e as { code?: string }).code;
      throw new Error(c === 'PERMISSION_DENIED' ? 'O servidor não aceitou a denúncia. Tente de novo mais tarde.' : 'Não foi possível enviar. Confira a internet e tente de novo.');
    }
  }, [api, uid, apelido]);
  const acoesPessoa = useMemo(() => ({
    pedir: (u: string) => { rede.current?.pedir(u); sfx('tick'); },
    responder: (u: string, c: Canais) => {
      rede.current?.responderContato(u, c); sfx('tick');
      if (c.voz && !micRef.current) jan().Salao?.toast?.('Para falar por voz, ligue o microfone.', 3500);
    },
    abrir: (p: { uid: string; apelido: string }) => { setAlvo({ uid: p.uid, apelido: p.apelido }); setPainel('pessoa'); sfx('tick'); },
  }), []);

  /* ---------- Convivência: moedas, item na mão, sentar e patinete ---------- */
  const [acao, setAcao] = useState<Acao | null>(null);
  const [corpo, setCorpo] = useState(EM_PE);
  const corpoRef = useRef(corpo); corpoRef.current = corpo;
  const [loja, setLoja] = useState<LojaId | null>(null), [casa, setCasa] = useState<ImovelId | null>(null);
  const [carteira, setCarteira] = useState<Carteira>(() => lerCarteira(storeGet(CHAVE_CARTEIRA, null)));
  const maoRef = useRef<ItemId | null>(carteira.mao);
  useEffect(() => api?.onChange?.(() => {
    const n = lerCarteira(storeGet(CHAVE_CARTEIRA, null));
    setCarteira(a => (JSON.stringify(a) === JSON.stringify(n) ? a : n));
  }), [api]);
  // Virou o dia com a cidade aberta: chegam as moedas do dia e o pedágio volta a ser cobrado.
  useEffect(() => {
    const i = setInterval(() => { const n = lerCarteira(storeGet(CHAVE_CARTEIRA, null)); setCarteira(a => (JSON.stringify(a) === JSON.stringify(n) ? a : n)); }, 30_000);
    return () => clearInterval(i);
  }, []);
  /** Muda a carteira a partir do que está guardado (null = não dá; nada muda). */
  const mexer = useCallback((f: (c: Carteira) => Carteira | null) => {
    const n = f(lerCarteira(storeGet(CHAVE_CARTEIRA, null))), s = salao()?.store;
    if (!n) return false;
    if (s) s.set(CHAVE_CARTEIRA, n); else storeSet(CHAVE_CARTEIRA, n);
    setCarteira(n);
    return true;
  }, []);

  /* ---------- Missões do dia ---------- */
  const [progresso, setProgresso] = useState<Progresso>(() => lerProgresso(storeGet(CHAVE_MISSOES, null), carteira.dia));
  const lerFeitos = useCallback((dia: string) => setProgresso(a => { const n = lerProgresso(storeGet(CHAVE_MISSOES, null), dia); return JSON.stringify(a) === JSON.stringify(n) ? a : n; }), []);
  useEffect(() => { lerFeitos(carteira.dia); return api?.onChange?.(() => lerFeitos(carteira.dia)); }, [api, carteira.dia, lerFeitos]);
  const semPedagio = cfg.patinete.ativo && !cfg.patinete.cobrar, escondidos = cfg.ocultos.join();
  const missoes = useMemo(() => {
    const jogos = jogosNoSite(plataformaLocal() || PLATAFORMA_VAZIA).filter(g => !escondidos.split(',').includes(g.id));
    return missoesDoDia(carteira.dia, { ruas: [...new Set(jogos.map(g => g.cat as string))], inedito: jogos.some(g => nuncaJogou(g.id)), patinete: semPedagio }, progresso.marcas);
  }, [carteira.dia, escondidos, semPedagio, progresso.marcas]);
  const missoesRef = useRef(missoes); missoesRef.current = missoes;
  /** Anota o que a pessoa fez, só quando conta para uma missão de hoje que ainda falta. */
  const marcar = useCallback((...novas: string[]) => {
    const p = lerProgresso(storeGet(CHAVE_MISSOES, null), lerCarteira(storeGet(CHAVE_CARTEIRA, null)).dia), faltam = missoesRef.current.filter(m => feito(m, p.marcas) < m.meta);
    const valem = novas.filter(x => !p.marcas.includes(x) && faltam.some(m => m.conta(x)));
    if (!valem.length) return;
    const n = { ...p, marcas: [...p.marcas, ...valem] }, s = salao()?.store, pronta = faltam.find(m => feito(m, n.marcas) >= m.meta);
    if (s) s.set(CHAVE_MISSOES, n); else storeSet(CHAVE_MISSOES, n);
    setProgresso(n);
    if (pronta) { sfx('score'); jan().Salao?.toast?.(`Missão cumprida: ${pronta.nome}. Receba em Seus miocoins.`, 4500); }
  }, []);
  const hoje: Hoje = {
    missoes: missoes.map(m => ({ id: m.id, nome: m.nome, meta: m.meta, feito: feito(m, progresso.marcas), paga: carteira.pagas.includes(m.id) })),
    onMissao: id => { if (mexer(c => receberMissao(c, id))) sfx('coin'); },
    onSequencia: () => { if (mexer(receberSequencia)) sfx('coin'); },
  };
  const aReceber = hoje.missoes.filter(m => m.feito >= m.meta && !m.paga).length + (sequencia(carteira).recebido ? 0 : 1);
  // Onde a pessoa passa e o que faz com o corpo (gestos e jogos são anotados nas próprias ações).
  useEffect(() => {
    const i = setInterval(() => {
      const m = mundo.current;
      if (!m) return;
      const { x, z } = m.eu, onde = m.planta.zonas.filter(q => Math.hypot(x - q.x, z - q.z) < q.r - 2).map(q => 'zona:' + q.id);
      if (Math.hypot(x, z) < 20) onde.push('praca');
      if (onde.length) marcar(...onde);
    }, 1000);
    return () => clearInterval(i);
  }, [marcar]);
  useEffect(() => { if (corpo.patinete) marcar('patinete'); if (corpo.brinquedo) marcar('brinquedo'); else if (corpo.sentado && !corpo.atividade) marcar('sentar'); }, [corpo, marcar]);

  /* ---------- Celular: mensagens e ligações ---------- */
  const [conversa, setConversa] = useState<Alvo | null>(null);
  const [chamada, setChamada] = useState<Chamada | null>(null);
  const ligacao = useRef<Ligacao | null>(null);
  const temCelular = useRef(carteira.celular); temCelular.current = carteira.celular;
  const conversaRef = useRef(''); conversaRef.current = painel === 'celular' ? conversa?.uid || '' : '';
  const cel = useCelular({
    online, api, uid, bloqueios, aberto: painel === 'celular',
    aoChegar: (l, primeira) => {
      const fora = l.filter(m => m.de !== conversaRef.current);
      const toca = (s: string) => { if (!celRef.current.ajustes.silencioso) sfx(s); };
      if (!fora.length) { toca('chip'); return; }
      const m = fora.sort((a, b) => b.quando - a.quando)[0], quem = celRef.current.agenda[m.de]?.nome || m.nome;
      toca('coin');
      if (!temCelular.current) avisa('Você', 'recebeu mensagem. Compre um celular na convivência para ler.');
      else if (primeira || fora.length > 1) avisa('Celular:', fora.length === 1 ? `1 mensagem nova de ${quem}.` : `${fora.length} mensagens novas.`);
      else avisa(quem, m.tipo === 'perdida' ? 'ligou para você.' : 'mandou uma mensagem no celular.');
    },
  });
  const celRef = useRef(cel); celRef.current = cel;
  const erroNaTela = (e: unknown) => { sfx('error'); jan().Salao?.toast?.((e as Error).message, 5000); };
  /** Em ligação, quem está perto não ouve: o microfone da cidade desliga. */
  const calaMic = () => { rede.current?.desligarMic(); setMic(false); mundo.current?.micMeu(false); };
  const ligar = async (a: Alvo) => {
    const l = ligacao.current;
    if (!l) return erroNaTela(new Error('Espere entrar na cidade para ligar.'));
    if (!cfgRef.current.voz) return erroNaTela(new Error('A voz está desligada na cidade.'));
    if (rede.current?.mudo(uid)) return erroNaTela(new Error('Você está silenciado pela equipe.'));
    calaMic();
    try { await l.ligar(a); } catch (e) { erroNaTela(await cel.explica(e, a)); }
  };
  const atender = async () => { calaMic(); try { await ligacao.current?.atender(); } catch (e) { erroNaTela(e); } };
  // O que aparece na mão: o celular em uso, o livro do jardim da leitura, os halteres da academia ou o item comprado (que espera no yoga, no descanso e nos treinos).
  const naMao: ItemId | null = carteira.celular && (chamada || painel === 'celular') ? 'celular' : corpo.atividade === 'leitura' ? 'livro' : corpo.atividade === 'halteres' || corpo.atividade === 'supino' ? 'halter' : corpo.postura ? null : carteira.mao;
  maoRef.current = naMao;

  // Quem está aqui agora: serve para pôr todos de volta quando o mundo é refeito.
  const gente = useRef(new Map<string, { nome: string; avatar: Avatar; pose: Pose; modo: Modo }>());

  /* Ruas = categorias; estandes = jogos no ar. Quem está em desenvolvimento ou homologação não aparece. */
  const ruasDe = useCallback((ocultos: string[]): RuaCidade[] => {
    const jogos = jogosNoSite(plataformaLocal() || PLATAFORMA_VAZIA).filter(g => !ocultos.includes(g.id));
    return CATEGORIES.map(c => ({ id: c.id, nome: c.name, cor: c.color, jogos: jogos.filter(g => g.cat === c.id).map(g => ({ id: g.id, nome: g.name, cor: g.accent, fundo: g.bg, svg: ART[g.art || g.id]?.() || '' })) }));
  }, []);

  // O controle do admin vem antes do mundo: a planta depende dos jogos ocultos.
  useEffect(() => {
    let vivo = true;
    setSom(storeGet('som', true));
    (async () => {
      let c = CIDADE_PADRAO;
      if (online) try { c = await Rede.lerConfig(jan().Salao!.nuvem, await api.token()); if (vivo) setSemControle(false); } catch { if (vivo) setSemControle(true); /* a entrada na rede mostra o motivo */ }
      // Prévia: sem conta da equipe no site, vale a sessão do painel admin ou, em outra aba, a cópia que ele deixou.
      else try { c = await adminConfigCidade(); if (vivo) setSemControle(false); } catch { if (vivo) setSemControle(true); }
      if (vivo) { setCfg(c); setPronta(true); }
    })();
    // Na prévia não há rede para reler o controle: evento criado, mudado ou apagado chega por aqui.
    const i = online ? 0 : window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const c = await adminConfigCidade();
        if (vivo) { setCfg(a => (JSON.stringify(a) === JSON.stringify(c) ? a : c)); setSemControle(false); }
      } catch { /* sem sessão ou sem internet: fica o último controle lido */ }
    }, 25_000);
    return () => { vivo = false; clearInterval(i); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, api]);

  const ocultos = cfg.ocultos.join();
  useEffect(() => {
    if (!pronta) return;
    let m: Mundo;
    const antes = mundo.current?.eu;
    try {
      m = new Mundo(T, palco.current!, rotulos.current!, ruasDe(ocultos ? ocultos.split(',') : []), avatarRef.current, apelido, {
        perto: setPerto,
        sala: setSalaId,
        acao: setAcao,
        modo: setCorpo,
        mover: (x, z, ry, v, ar) => rede.current?.mover(x, z, ry, v, ar),
        distancia: (u, d) => rede.current?.distancia(u, d),
        som: (n, f) => salao()?.sfx(n, f),
      }, antes ? null : volta?.jogo);
    } catch { setFalhou(true); return; }
    // Estande novo ou escondido pelo admin: o mundo é refeito, cada um continua onde estava e as conexões não caem.
    if (antes) Object.assign(m.eu, { x: antes.x, z: antes.z, ry: antes.ry });
    gente.current.forEach((g, u) => { m.entrou(u, g.nome, g.avatar, g.pose); m.pose(u, g.pose); m.modo(u, g.modo); });
    m.micMeu(micRef.current);
    mundo.current = m;
    m.configurar(cfgRef.current);
    m.segurar(maoRef.current);
    if (corpoRef.current.patinete) m.montar(true); else setCorpo(EM_PE);
    if (jan().__testeCidade) Object.assign(jan().__testeCidade, { mundo: m, rede });
    return () => { m.fim(); };
    // O apelido e o avatar mudam sem refazer o mundo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [T, pronta, ocultos]);
  const avatarRef = useRef(avatar); avatarRef.current = avatar;
  const cfgRef = useRef(cfg); cfgRef.current = cfg;
  const micRef = useRef(mic); micRef.current = mic;
  useEffect(() => { mundo.current?.configurar(cfg); }, [cfg]);

  // Placas dos imóveis da pessoa. Vem depois do efeito que cria o mundo, para valer também quando ele é refeito.
  const meusImoveis = Object.keys(carteira.imoveis).join();
  useEffect(() => { mundo.current?.moradias(meusImoveis ? (meusImoveis.split(',') as ImovelId[]) : []); }, [meusImoveis, T, pronta, ocultos]);

  // Hora e clima do lugar escolhido pelo admin. Também depois do efeito que cria o mundo.
  const agora = useCallback(() => rede.current?.agora() ?? Date.now(), []);
  const clima = useClima(agora, cfg.periodo, cfg.local, pronta);
  useEffect(() => { mundo.current?.tempoDaCidade(clima.ceu); }, [clima.ceu, T, pronta, ocultos]);
  useSomDaChuva(clima.ceu.chuva, som);

  // Rede: entra depois que o mundo existe. Refeita só ao reconectar.
  useEffect(() => {
    if (!pronta || !online || !uid || falhou) return;
    const N = gente.current; N.clear();
    const r = new Rede(jan().Salao!.nuvem, () => api.token(), { uid, apelido: apelido.slice(0, 24), avatar: avatarRef.current, admin }, jan().DUOTRI_CONFIG?.cidade?.ice || ICE, bloqueiosRef.current, {
      entrou: (u, n, a, p) => { N.set(u, { nome: n, avatar: a, pose: p, modo: MODO_NENHUM }); mundo.current?.entrou(u, n, a, p); anota(n, 'chegou à cidade', 'aviso'); salao()?.sfx('chip'); },
      saiu: (u, jogo) => { mundo.current?.saiu(u); const q = { uid: u, apelido: N.get(u)?.nome || 'Jogador' }; setSairam(l => [q, ...l.filter(x => x.uid !== u)].slice(0, 5)); anota(N.get(u)?.nome || 'Alguém', jogo ? `foi jogar ${jogo}` : 'saiu', 'aviso'); N.delete(u); },
      pose: (u, p) => { const g = N.get(u); if (g) g.pose = p; mundo.current?.pose(u, p); },
      avatar: (u, a) => { const g = N.get(u); if (g) g.avatar = a; mundo.current?.trocaAvatar(u, a); },
      fala: (u, n, t) => { mundo.current?.fala(u, t); anota(n, t, 'outro'); salao()?.sfx('move', 0.4); },
      gesto: (u, g) => mundo.current?.gesto(u, g),
      modo: (u, m) => { const g = N.get(u); if (g) g.modo = m; mundo.current?.modo(u, m); },
      pessoas: setPessoas,
      estado: (e, motivo) => { setEstado({ e, motivo }); if (e === 'fora') setMic(false); },
      config: c => { setSemControle(false); setCfg(a => (JSON.stringify(a) === JSON.stringify(c) ? a : c)); },
      contato: (u, n, o, c) => {
        if (o === 'pediu') { anota(n, 'quer conversar por ' + nomeCanais(c), 'aviso'); salao()?.sfx('score'); return; }
        avisa(n, o === 'aceitou' ? `aceitou conversar por ${nomeCanais(c)}.${c.voz && !micRef.current ? ' Ligue o microfone para falar.' : ''}`
          : o === 'recusou' ? 'não aceitou conversar agora.' : o === 'semResposta' ? 'não respondeu ao pedido.' : `encerrou a conversa por ${nomeCanais(c)}.`);
        if (o === 'aceitou') salao()?.sfx('chip');
      },
      micCaiu: () => { setMic(false); mundo.current?.micMeu(false); jan().Salao?.toast?.('Seu microfone foi desligado.'); },
      ligacao: s => {
        const b = bloqueiosRef.current[s.de], nome = celRef.current.agenda[s.de]?.nome || s.nome, pode = temCelular.current && !b?.voz && r.config.voz && !r.mudo(s.de);
        if (s.tipo === 'ligar' && !temCelular.current && !b?.voz) avisa(nome, 'tentou ligar. Compre um celular na convivência para atender.');
        lig.recebe(s, pode, nome);
      },
      saindo: () => lig.desligar(),
    });
    const lig = new Ligacao(r, () => celRef.current.eu, jan().DUOTRI_CONFIG?.cidade?.ice || ICE, {
      mudou: c => { if (ligacao.current === lig || !c) setChamada(c); },
      aviso: t => jan().Salao?.toast?.(t, 5000),
      perdida: a => { celRef.current.enviar(a, 'perdida', '').catch(() => {}); },
    });
    ligacao.current = lig;
    rede.current = r;
    r.entrar();
    const tchau = () => { r.sair(); };
    window.addEventListener('pagehide', tchau);
    return () => { window.removeEventListener('pagehide', tchau); rede.current = null; r.sair(); if (ligacao.current === lig) ligacao.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronta, online, uid, falhou, entrada]);
  useEffect(() => { if (ban) rede.current?.sair(); }, [ban]);
  // Vem depois dos efeitos que criam o mundo e a rede, para valer também quando eles são refeitos.
  useEffect(() => {
    mundo.current?.segurar(naMao);
    rede.current?.modo({ ...corpo, item: naMao });
  }, [corpo, naMao, pronta, online, uid, falhou, entrada]);

  // A equipe desligou a voz, ou silenciou ou retirou um dos dois: a ligação acaba.
  useEffect(() => {
    const c = ligacao.current?.chamada, r = rede.current;
    if (!c || !r || (cfg.voz && !r.mudo(uid) && !r.mudo(c.com.uid) && !((cfg.moderacao[c.com.uid]?.expulso || 0) > r.agora()))) return;
    ligacao.current!.desligar();
    jan().Salao?.toast?.('A ligação foi encerrada pela equipe.', 4000);
  }, [cfg, uid]);

  /* ---------- Eventos (salas de competição) ---------- */
  const [eventos, setEventos] = useState<{ e: Evento; estado: EstadoEvento }[]>([]);
  const [placares, setPlacares] = useState<Record<string, Placar>>({});
  const [salaId, setSalaId] = useState<string | null>(null);
  const [vendo, setVendo] = useState<string | null>(null);
  const [dispensado, setDispensado] = useState('');
  const voltaEvento = useRef(volta?.evento?.id || null);
  // Começo e fim valem pelo relógio: confere a cada segundo e só redesenha quando algum evento muda de situação.
  useEffect(() => {
    const f = () => {
      const noSite = new Set(jogosNoSite(plataformaLocal() || PLATAFORMA_VAZIA).map(g => g.id)), n = eventosNaCidade(cfg.eventos, noSite, agora());
      setEventos(a => (JSON.stringify(a) === JSON.stringify(n) ? a : n));
    };
    f();
    const i = setInterval(f, 1000);
    return () => clearInterval(i);
  }, [cfg.eventos, agora]);

  const lerPlacares = useCallback(async (l: Evento[]) => {
    const n = jan().Salao?.nuvem;
    if (!n || !l.length || document.hidden) return;
    try {
      const tk = online ? await api.token() : '', r = await Promise.all(l.map(async e => [e.id, online ? await lerPlacar(n, tk, e, uid, 20, agora()) : await adminPlacarEvento(e)] as const));
      setPlacares(a => { const b = { ...a, ...Object.fromEntries(r) }; return JSON.stringify(a) === JSON.stringify(b) ? a : b; });
    } catch { /* sem internet agora: tenta na próxima volta */ }
  }, [online, api, uid, agora]);
  // Telões: todos ao mudar um evento e a cada minuto; a sala em que a pessoa está (ou abriu), a cada 10 s.
  useEffect(() => {
    if (!pronta) return;
    lerPlacares(eventos.filter(x => x.estado !== 'futuro').map(x => x.e));
    const i = setInterval(() => lerPlacares(eventos.filter(x => x.estado === 'vivo').map(x => x.e)), 60_000);
    return () => clearInterval(i);
  }, [eventos, lerPlacares, pronta]);
  const foco = eventos.find(x => x.e.id === (vendo || salaId)), focoVivo = foco?.estado === 'vivo' ? foco.e : null;
  useEffect(() => {
    if (!focoVivo) return;
    lerPlacares([focoVivo]);
    const i = setInterval(() => lerPlacares([focoVivo]), 10_000);
    return () => clearInterval(i);
  }, [focoVivo, lerPlacares]);

  // Salas do mundo 3D: vem depois do efeito que cria o mundo, para valer também quando ele é refeito.
  useEffect(() => {
    const m = mundo.current;
    if (!m || !pronta) return;
    m.eventos(eventos.flatMap(({ e, estado }): SalaCidade[] => {
      const g = jogoDoEvento(e), p = placares[e.id];
      if (!g) return [];
      return [{
        id: e.id, nome: e.nome, estado, jogo: { id: g.id, nome: g.name, cor: g.accent, fundo: g.bg, svg: ART[g.art || g.id]?.() || '' },
        quando: estado === 'futuro' ? `Começa ${dataHora(e.inicio)}` : estado === 'vivo' ? `Ao vivo até ${dataHora(e.fim)}` : 'Evento encerrado',
        rotulo: p?.esperando ? `${p.esperando} na sala de espera` : p?.total ? quantos(p.total) : e.premio ? `Prêmio: ${e.premio}` : NOME_FORMATO[formatoDoJogo(e.jogo) || 'duelo'], carregou: !!p,
        linhas: (p?.linhas || []).slice(0, 5).map(l => ({ posicao: l.posicao, nome: l.apelido, valor: fmtVitorias(l.valor), eu: l.uid === uid })),
      }];
    }), semControle);
    if (voltaEvento.current && eventos.length) { m.irParaEvento(voltaEvento.current); voltaEvento.current = null; }
  }, [eventos, placares, uid, pronta, ocultos, T, semControle]);

  /* Sala de espera: a pessoa continua andando e conversando pela cidade enquanto o adversário não chega. */
  const [espera, setEspera] = useState<{ e: Evento; desde: number } | null>(null);
  const [fila, setFila] = useState<Espera['pessoas']>([]);
  const [achou, setAchou] = useState('');
  const esperar = useCallback((e: Evento) => {
    if (indo.current) return;
    if (!online || !jan().Salao?.nuvem) { jan().Salao?.toast?.('Entre no site com uma conta de admin ou testador para jogar.', 4000); return; }
    if (estadoEvento(e, agora()) !== 'vivo') return;
    sfx('power');
    setFila([]);
    setEspera(a => (a?.e.id === e.id ? a : { e, desde: Date.now() }));
  }, [online, agora]);
  const esperaRef = useRef(espera); esperaRef.current = espera;
  const deixarEspera = useCallback(async () => {
    const x = esperaRef.current, n = jan().Salao?.nuvem;
    setEspera(null);
    if (x && n) try { await sairDaEspera(n, await api.token(), x.e, uid); } catch { /* sem sinal, a entrada vence sozinha */ }
  }, [api, uid]);

  const esperaId = espera?.e.id;
  useEffect(() => {
    const x = esperaRef.current, n = jan().Salao?.nuvem;
    if (!x || !n) return;
    const e = x.e, g = jogoDoEvento(e)!;
    let vivo = true, dentro = false, sinal = 0, t = 0;
    const volta = async () => {
      try {
        const tk = await api.token();
        if (!vivo) return;
        if (!dentro) { await entrarNaEspera(n, tk, e, uid, apelido); dentro = true; sinal = Date.now(); }
        else if (Date.now() - sinal > 10_000) { await sinalNaEspera(n, tk, e, uid); sinal = Date.now(); }
        if (!vivo) { sairDaEspera(n, tk, e, uid).catch(() => {}); return; }
        const r = await procurar(n, tk, e, uid, agora());
        if (!vivo && !r.partida) return;
        setFila(r.pessoas);
        if (r.partida) {
          const m = await abrirPartida(n, tk, e, r.partida, uid, rede.current?.desvio || 0);
          if (!m || !vivo) dentro = false; // a partida foi cancelada antes de abrir: volta para a fila
          else {
            indo.current = true;
            setAchou(m.rival); sfx('score');
            gravaVolta(g.id, m);
            await new Promise(ok => setTimeout(ok, 1600));
            document.documentElement.classList.add('cid-saindo');
            await Promise.all([rede.current?.sair(g.name), new Promise(ok => setTimeout(ok, 260))]);
            location.href = g.href;
            return;
          }
        }
      } catch (err) {
        if ((err as { code?: string }).code === 'PERMISSION_DENIED' && vivo) {
          setEspera(null);
          jan().Salao?.toast?.('O servidor não aceitou sua entrada: o evento pode ter acabado ou mudado.', 5000);
          return;
        }
        /* sem internet agora: tenta na próxima volta */
      }
      if (vivo) t = window.setTimeout(volta, 2500);
    };
    volta();
    return () => { vivo = false; clearTimeout(t); };
    // O evento e o apelido são os de quando a pessoa entrou na espera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esperaId, api, uid]);
  // O evento acabou (ou foi alterado) enquanto a pessoa esperava.
  useEffect(() => {
    if (!espera || achou || eventos.some(x => x.e.id === espera.e.id && x.estado === 'vivo')) return;
    if (!eventos.length && !cfg.eventos[espera.e.id]?.pvp) return void deixarEspera();
    if (estadoEvento(cfg.eventos[espera.e.id] || espera.e, agora()) !== 'vivo') { deixarEspera(); jan().Salao?.toast?.('O evento acabou.', 4000); }
  }, [eventos, espera, achou, cfg.eventos, agora, deixarEspera]);

  // Partidas deixadas para trás: fecha as abandonadas e soma a vitória que faltou.
  useEffect(() => {
    if (!pronta || !online || !uid) return;
    const f = async () => { const n = jan().Salao?.nuvem; if (n && !indo.current && !document.hidden) try { await acertarPartidas(n, await api.token(), uid, agora()); } catch { /* tenta na próxima */ } };
    f();
    const i = setInterval(f, 20_000);
    return () => clearInterval(i);
  }, [pronta, online, uid, api, agora]);
  // Voltou da partida pedindo outro adversário.
  const denovo = useRef(volta?.evento?.denovo ? volta.evento.id : null);
  useEffect(() => {
    const x = denovo.current && eventos.find(y => y.e.id === denovo.current);
    if (!x || !pronta) return;
    denovo.current = null;
    esperar(x.e);
  }, [eventos, pronta, esperar]);

  /* ---------- Ações ---------- */
  const jogar = useCallback(async (e: Estande | null) => {
    const g = e && GAMES.find(x => x.id === e.jogo.id);
    if (!g || indo.current) return;
    indo.current = true;
    sfx('power');
    gravaVolta(g.id);
    mexer(ganharJogo);
    marcar('jogo:' + g.id, 'rua:' + g.cat, ...(nuncaJogou(g.id) ? ['inedito'] : []));
    deixarEspera();
    document.documentElement.classList.add('cid-saindo');
    await Promise.all([rede.current?.sair(g.name), new Promise(ok => setTimeout(ok, 260))]);
    location.href = g.href;
  }, [deixarEspera, mexer, marcar]);
  // Voltou por bfcache ou a navegação falhou: destrava.
  useEffect(() => () => document.documentElement.classList.remove('cid-saindo'), []);

  const sair = async () => { indo.current = true; gravaVolta(null); gravarContatos(uid, null); await Promise.all([deixarEspera(), rede.current?.sair()]); location.href = './'; };
  const gesto = useCallback((g: Gesto) => { mundo.current?.gesto(null, g); rede.current?.gesto(g); marcar('gesto:' + g); setPainel(null); }, [marcar]);
  const alternaMic = useCallback(async () => {
    const r = rede.current;
    if (!r) return;
    if (ligacao.current?.chamada) { jan().Salao?.toast?.('Você está em uma ligação. Desligue para falar com quem está perto.', 3500); return; }
    if (mic) { r.desligarMic(); setMic(false); mundo.current?.micMeu(false); return; }
    try { await r.ligarMic(); setMic(true); mundo.current?.micMeu(true); jan().Salao?.toast?.('Microfone ligado: só ouve você quem está perto e aceitou falar por voz.'); }
    catch (e) { jan().Salao?.toast?.((e as Error).message, 4000); }
  }, [mic]);
  const falar = (e: FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    campo.current?.blur();
    if (!t) return;
    setTexto('');
    const n = rede.current ? rede.current.falar(t) : 0;
    if (n < 0) { anota('', cfg.chat ? 'Você está silenciado pela equipe.' : 'O chat está desligado agora.', 'aviso'); return; }
    mundo.current?.fala(null, t);
    anota(apelido, t, 'eu');
    if (!n) anota('', aoLado.length ? 'Ninguém recebeu. Peça contato a quem está perto para conversar.' : 'Ninguém por perto. Chegue perto de alguém e peça contato.', 'aviso');
  };
  const avisar = (t: string) => jan().Salao?.toast?.(t, 3500), preco = pedagio(cfg);
  const pegarPatinete = () => {
    const m = mundo.current;
    if (!m) return;
    if (corpo.patinete) { m.montar(false); sfx('tick'); return; }
    if (!cfg.patinete.ativo) return avisar('Os patinetes estão fora de serviço agora.');
    if (acao?.tipo !== 'estacao') return avisar('Pegue um patinete nas estações da praça, da convivência, do shopping, da academia, dos parques e do bairro.');
    const jaPago = !!pedagioPago(lerCarteira(storeGet(CHAVE_CARTEIRA, null)));
    if (preco && !jaPago && !mexer(c => pagarPedagio(c, preco))) { sfx('error'); return avisar(`O pedágio custa ${fmtMoedas(preco)} e você tem ${fmtMoedas(carteira.saldo)}.`); }
    m.montar(true); sfx('power');
    avisar(preco ? (jaPago ? 'Pedágio de hoje já pago. Boa volta!' : `Pedágio pago: ${fmtMoedas(preco)}. Fica no seu passaporte e vale até o fim do dia.`) : 'Patinete gratuito. Boa volta!');
  };
  const agir = () => {
    const m = mundo.current;
    if (!m) return;
    if (corpo.sentado) { m.levantar(); sfx('tick'); }
    else if (acao?.tipo === 'sentar') { if (m.sentar()) { sfx(acao.brinquedo ? 'power' : 'tick'); if (acao.atividade) setPainel('atividade'); } }
    else if (acao?.tipo === 'estacao') pegarPatinete();
    else if (acao?.tipo === 'caixa') { sfx('tick'); setPainel(painel === 'caixa' ? null : 'caixa'); }
    else if (acao?.tipo === 'imovel') { sfx('tick'); setCasa(acao.imovel); setPainel(painel === 'imovel' ? null : 'imovel'); }
    else if (acao?.tipo === 'loja') {
      sfx('tick');
      const l = LOJAS.find(x => x.id === acao.loja);
      if (!l?.itens.length) { setPainel(null); setParteEditor(l?.aba); setEditando(true); }
      else if (painel === 'loja') setPainel(null);
      else { setLoja(acao.loja); setPainel('loja'); }
    }
  };
  const comprar = (id: ItemId) => {
    if (ITENS[id].unico) {
      if (mexer(c => { const n = c.celular ? null : pagar(c, ITENS[id].preco); return n && { ...n, celular: true }; })) { sfx('power'); setConversa(null); setPainel('celular'); }
      else sfx('error');
      return;
    }
    if (ITENS[id].raro) {
      const tinha = carteira.raros.includes(id);
      if (!mexer(c => pegarRaro(c, id))) return sfx('error');
      sfx(tinha ? 'tick' : 'power'); setPainel(null);
      if (!tinha) avisar(`${ITENS[id].nome} fica com você. Guarde e pegue de novo em Seus miocoins.`);
      return;
    }
    if (mexer(c => { const n = pagar(c, ITENS[id].preco); return n && { ...n, mao: id, usos: 0 }; })) { sfx('coin'); setPainel(null); }
    else sfx('error');
  };
  /* Banco e moradia (lib/cidade/moradia.ts) */
  const faz = (som: string, f: (c: Carteira) => Carteira | null) => { const ok = mexer(f); sfx(ok ? som : 'error'); return ok; };
  const vestir = (a: Avatar) => { onAvatar(a); mundo.current?.trocaAvatar(null, a); rede.current?.trocarAvatar(a); };
  /** Acessório que sai do avatar e entra na casa, ou o contrário: os dois mudam juntos. */
  const trocaAcessorio = (f: (c: Carteira) => { c: Carteira; a: Avatar } | null) => { let a: Avatar | null = null; if (faz('tick', c => { const r = f(c); a = r && r.a; return r && r.c; }) && a) vestir(a); };
  const acoesCasa = (id: ImovelId): AcoesCasa => ({
    comprar: () => { if (faz('power', c => comprarImovel(c, id))) avisar(`Compra feita: ${imovel(id).nome}. Guarde itens, acessórios e miocoins aqui.`); },
    guardarMoedas: n => faz('coin', c => guardarNoCofre(c, id, n)), pegarMoedas: n => faz('coin', c => pegarDoCofre(c, id, n)),
    guardarItem: () => faz('tick', c => guardarItem(c, id)), pegarItem: n => faz('tick', c => pegarItem(c, id, n)),
    guardarAcessorio: k => trocaAcessorio(c => guardarAcessorio(c, id, avatar, k)), usarAcessorio: n => trocaAcessorio(c => usarAcessorio(c, id, avatar, n)),
  });
  const largar = () => { mexer(c => ({ ...c, mao: null, usos: 0 })); sfx('tick'); };
  const comendo = useRef(false);
  const usar = () => {
    const id = carteira.mao;
    if (!id || !ITENS[id].come || comendo.current || corpo.atividade) return;
    comendo.current = true;
    mundo.current?.gesto(null, 'comer'); rede.current?.gesto('comer'); sfx('chip');
    setTimeout(() => {
      comendo.current = false;
      mexer(c => (c.mao !== id ? null : c.usos + 1 >= MORDIDAS ? { ...c, mao: null, usos: 0 } : { ...c, usos: c.usos + 1 }));
    }, 1250);
  };
  // Saiu de perto do balcão: o cardápio fecha.
  useEffect(() => { if (painel === 'loja' && (acao?.tipo !== 'loja' || acao.loja !== loja)) setPainel(null); }, [painel, acao, loja]);
  // O mesmo no caixa eletrônico e na porta de casa.
  useEffect(() => { if ((painel === 'caixa' && acao?.tipo !== 'caixa') || (painel === 'imovel' && (acao?.tipo !== 'imovel' || acao.imovel !== casa))) setPainel(null); }, [painel, acao, casa]);
  // Levantou: a tela da atividade fecha.
  useEffect(() => { if (painel === 'atividade' && !corpo.atividade) setPainel(null); }, [painel, corpo.atividade]);
  useEffect(() => { log.current?.scrollTo({ top: 1e6 }); }, [linhas, chatNaTela]);

  useEffect(() => { if (mundo.current) { mundo.current.pausado = editando || painel === 'mapa'; mundo.current.soltaTeclas(); } }, [editando, painel]);
  useEffect(() => { mundo.current?.telaEmbaixo(painel === 'atividade'); }, [painel]);
  const sala = eventos.find(x => x.e.id === salaId) || null, aberto = painel === 'evento' ? eventos.find(x => x.e.id === vendo) : null;
  const verSala = (id: string) => { setVendo(id); setPainel('evento'); sfx('tick'); };
  useEffect(() => { if (painel !== 'evento') setVendo(null); }, [painel]);
  const anuncio = !espera && eventos.find(x => x.estado === 'vivo' && x.e.id !== salaId && x.e.id !== dispensado);
  // Tirar o celular do bolso abre sempre na tela inicial.
  const abreCelular = () => { if (painel !== 'celular') setConversa(null); setPainel(painel === 'celular' ? null : 'celular'); sfx('tick'); };
  // Fechado, o aparelho ainda fica na página até acabar de descer para o bolso.
  const [foneNaTela, setFoneNaTela] = useState(false), foneAberto = painel === 'celular' && carteira.celular;
  if (foneAberto && !foneNaTela) setFoneNaTela(true);
  const abrePassaporte = () => { setPainel(painel === 'passaporte' ? null : 'passaporte'); sfx('move'); };
  // Igual ao celular: fechado, fica na página até a capa virar de volta.
  const [passNaTela, setPassNaTela] = useState(false);
  if (painel === 'passaporte' && !passNaTela) setPassNaTela(true);
  const trocaSom = () => { const v = !som; setSom(v); salao()?.setSound(v); };
  /** Leva a pessoa a um lugar da cidade e guarda o que estiver aberto. */
  const viajar = (f: (m: Mundo) => void) => { if (mundo.current) f(mundo.current); sfx('whoosh'); setPainel(null); };
  const acoes = useRef<Record<string, () => void>>({});
  acoes.current = {
    KeyE: () => (sala ? (sala.estado === 'vivo' && online && espera?.e.id !== sala.e.id ? esperar(sala.e) : verSala(sala.e.id)) : perto ? jogar(perto) : agir()), KeyF: pegarPatinete, KeyQ: usar, KeyV: () => cfg.voz && alternaMic(), KeyC: () => { const p = pessoas.find(x => x.foco); if (p) acoesPessoa.pedir(p.uid); }, KeyT: abreCelular, KeyP: abrePassaporte, KeyM: () => setPainel(p => (p === 'mapa' ? null : 'mapa')), Enter: () => { setConversando(true); setTimeout(() => campo.current?.focus()); },
    ...Object.fromEntries(GESTOS.slice(0, 10).map(([g], i) => ['Digit' + ((i + 1) % 10), () => gesto(g)])),
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (e.key === 'Escape') { if (alvo === campo.current) campo.current?.blur(); setPainel(null); return; }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || editando || alvo?.closest?.('input,textarea,select') || (e.code === 'Enter' && alvo?.closest?.('button,a'))) return;
      const g = acoes.current[e.code];
      if (g) { e.preventDefault(); g(); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [editando]);

  const ligados = pessoas.filter(p => p.estado === 'ligado'), aoLado = ligados.filter(p => p.perto), comChat = aoLado.filter(p => p.contato.chat);
  const aqui = new Set(pessoas.map(p => p.uid)), foraSaiu = sairam.filter(p => !aqui.has(p.uid)), foraBloq = Object.entries(bloqueios).filter(([u]) => !aqui.has(u) && !foraSaiu.some(p => p.uid === u));
  const jogo = perto && GAMES.find(g => g.id === perto.jogo.id);

  // Tab segurada: status do personagem (Salao.status, em salao.js).
  const statusRef = useRef<() => object>(() => ({}));
  statusRef.current = () => ({
    titulo: apelido,
    linhas: [
      [`Hora em ${clima.local.nome}`, `${horaEm(clima.local, clima.t)}, ${turno(clima.local, clima.t).toLowerCase()}`], ...(clima.atual ? [['Clima', resumoClima(clima)]] : []),
      ['Pessoas na cidade', ligados.length + 1], ['Perto de você', aoLado.length], ['Contatos no chat', comChat.length],
      ['Microfone', mic ? 'Ligado' : 'Desligado'], ['Miocoins', carteira.saldo], ['No banco', carteira.banco], ['Missões de hoje', `${hoje.missoes.filter(m => m.feito >= m.meta).length} de ${hoje.missoes.length}`], ...(carteira.celular ? [['Mensagens novas', cel.novas]] : []),
      ...(carteira.mao ? [['Na mão', ITENS[carteira.mao].nome]] : []),
      ...(pedagioPago(carteira) ? [['Pedágio do patinete', 'Pago hoje']] : []),
      ...(corpo.atividade ? [['Atividade', atividade(corpo.atividade).nome]] : []),
      ...(corpo.brinquedo ? [['Brinquedo', corpo.brinquedo]] : []),
      ...(corpo.patinete ? [['Transporte', 'Patinete elétrico']] : []),
      ...(sala ? [['Sala', sala.e.nome]] : jogo ? [['Estande', jogo.name]] : []),
      ...(espera ? [['Esperando adversário', espera.e.nome]] : []),
    ],
  });
  useEffect(() => {
    const s = jan().Salao?.status;
    s?.definir(() => statusRef.current());
    return () => s?.definir(null);
  }, []);

  const listaGente = (
    <>
      <ul className="cid-gente">
        <li><span><b>{apelido}</b><small>Você{mic ? ' · microfone ligado' : ''}</small></span></li>
        {pessoas.map(p => (
          <li key={p.uid}>
            <span><b>{p.apelido}</b><small>{situacao(p, bloqueios[p.uid])}</small></span>
            <span className="cid-gente-b">{p.perto && <BotaoPedir p={p} pedir={acoesPessoa.pedir} />}<button className="cid-b" onClick={() => acoesPessoa.abrir(p)}>Opções</button></span>
          </li>
        ))}
      </ul>
      {foraSaiu.length > 0 && <><h3>Saíram há pouco</h3><ul className="cid-gente">{foraSaiu.map(p => <li key={p.uid}><span><b>{p.apelido}</b></span><button className="cid-b" onClick={() => acoesPessoa.abrir(p)}>Opções</button></li>)}</ul></>}
      {foraBloq.length > 0 && <><h3>Bloqueados</h3><ul className="cid-gente">{foraBloq.map(([u, b]) => <li key={u}><span><b>{b.apelido}</b><small>{nomeCanais(b)}</small></span><button className="cid-b" onClick={() => acoesPessoa.abrir({ uid: u, apelido: b.apelido })}>Opções</button></li>)}</ul></>}
      <p className="cid-nota">Chat e voz só funcionam com quem aceitou o contato e está a até {cfg.alcance} metros. Essas conversas não são gravadas pelo Miolim. As mensagens do celular ficam guardadas até você apagar.</p>
    </>
  );
  const textoSolo = semControle
    ? 'Modo prévia: os eventos não puderam ser carregados. Entre no site com uma conta de admin ou testador, ou entre no painel admin neste navegador.'
    : 'Modo prévia: só você. Para competir e encontrar outras pessoas, entre no site com uma conta de admin ou testador.';
  const paraReceber = aReceber ? `, ${aReceber} ${aReceber === 1 ? 'recompensa' : 'recompensas'} para receber` : '';
  const abre = (p: typeof painel) => { setPainel(p); sfx('tick'); };
  const botaoMic = <button type="button" className={'cid-b mic' + (mic ? ' on' : '')} onClick={alternaMic} disabled={!cfg.voz || estado.e !== 'online'} aria-pressed={mic} title={!cfg.voz ? 'A voz está desligada' : mic ? 'Desligar microfone' : 'Falar por voz com quem aceitou o contato'} aria-label="Microfone"><P d={mic ? IC.mic : IC.mudo} /></button>;
  const aparelho: Aparelho = { atender, desligar: () => ligacao.current?.desligar(), mudo: () => ligacao.current?.alternaMudo() };

  if (falhou) return <main className="cid-centro"><h1>Este aparelho não conseguiu abrir o 3D</h1><p>Ative a aceleração gráfica do navegador ou tente em outro aparelho.</p><a className="btn primary" href="./">Ver todos os jogos</a></main>;

  return (
    <main className={'cid' + (compacto ? ' compacto' : '') + (chatNaTela ? '' : ' sem-chat')}>
      <div className="cid-palco" ref={palco} onPointerDown={() => { if (compacto && (painel === 'menu' || painel === 'gestos')) setPainel(null); }}><div className="cid-rotulos" ref={rotulos} /></div>

      {compacto ? (
      <header className="cid-topo">
        <nav className="cid-botoes" aria-label="Cidade">
          {mic && !conversando && botaoMic}
          <button className="cid-b cid-cel-b" onClick={() => { if (painel === 'menu') setPainel(null); setConversando(!conversando); sfx('tick'); }} aria-expanded={conversando} aria-label={naoLidas ? `Conversa: ${naoLidas} mensagens novas` : 'Conversa'}><P d={IC.fala} />{naoLidas > 0 && <i>{naoLidas > 99 ? '99+' : naoLidas}</i>}</button>
          <button className="cid-b cid-cel-b" onClick={() => abre(painel === 'menu' ? null : 'menu')} aria-expanded={painel === 'menu'} aria-label={`Menu${cel.novas ? `: ${cel.novas} mensagens novas no celular` : ''}${paraReceber}`}><P d={IC.menu} /><b>Menu</b>{cel.novas + aReceber > 0 && <i>{cel.novas + aReceber > 99 ? '99+' : cel.novas + aReceber}</i>}</button>
        </nav>
      </header>
      ) : (
      <header className="cid-topo">
        <div className="cid-marca"><LogoMark size={34} /><span><strong>Miolim <em>City</em></strong><small>Em desenvolvimento</small></span>
          <button className="cid-b cid-moedas cid-cel-b" onClick={() => setPainel(painel === 'moedas' ? null : 'moedas')} aria-expanded={painel === 'moedas'} title="Seus miocoins e missões" aria-label={`Seus miocoins: ${carteira.saldo}${paraReceber}`}><Moeda size={18} /><b>{carteira.saldo}</b>{aReceber > 0 && <i>{aReceber}</i>}</button>
          <button className="cid-b" onClick={abrePassaporte} aria-expanded={painel === 'passaporte'} title="Passaporte" aria-label="Passaporte"><P d={IC.passaporte} /></button>
          <BotaoClima c={clima} aberto={painel === 'clima'} onAbrir={() => { setPainel(painel === 'clima' ? null : 'clima'); sfx('tick'); }} /></div>
        <nav className="cid-botoes" aria-label="Cidade">
          <button className="cid-b" onClick={() => setPainel(painel === 'gente' ? null : 'gente')} aria-expanded={painel === 'gente'} title="Pessoas na cidade"><P d={IC.gente} /><b>{ligados.length + 1}</b></button>
          <button className="cid-b cid-cel-b" onClick={abreCelular} aria-expanded={painel === 'celular'} title="Celular" aria-label={cel.novas ? `Celular: ${cel.novas} mensagens novas` : 'Celular'}><P d={IC.celular} />{cel.novas > 0 && <i>{cel.novas > 99 ? '99+' : cel.novas}</i>}</button>
          <button className="cid-b" onClick={() => setPainel(painel === 'mapa' ? null : 'mapa')} aria-expanded={painel === 'mapa'} title="Mapa"><P d={IC.mapa} /><span>Mapa</span></button>
          <button className="cid-b" onClick={() => { setPainel(null); setEditando(true); }} title="Seu avatar"><P d={IC.avatar} /><span>Avatar</span></button>
          <button className="cid-b so-teclado" data-teclas-btn title="Configurar teclas" aria-label="Configurar teclas"><P d={IC.teclas} /></button>
          <button className="cid-b" onClick={trocaSom} aria-pressed={som} title={som ? 'Desligar som' : 'Ligar som'} aria-label={som ? 'Desligar som' : 'Ligar som'}><P d={som ? IC.som : IC.semsom} /></button>
          <button className="cid-b" onClick={sair} title="Sair da cidade"><P d={IC.sair} /><span>Sair</span></button>
        </nav>
      </header>
      )}
      {compacto && painel === 'menu' && (
        <nav className="cid-gaveta cid-menu" aria-label="Menu da cidade">
          <button className="cid-b" onClick={() => abre('mapa')}><P d={IC.mapa} size={22} />Mapa</button>
          <button className="cid-b" onClick={() => abre('gente')}><P d={IC.gente} size={22} />Pessoas ({ligados.length + 1})</button>
          <button className="cid-b cid-cel-b" onClick={abreCelular}><P d={IC.celular} size={22} />Celular{cel.novas > 0 && <i>{cel.novas > 99 ? '99+' : cel.novas}</i>}</button>
          <button className="cid-b cid-cel-b" onClick={() => abre('moedas')} aria-label={`Seus miocoins: ${carteira.saldo}${paraReceber}`}><Moeda size={22} />{carteira.saldo}{aReceber > 0 && <i>{aReceber}</i>}</button>
          <button className="cid-b" onClick={abrePassaporte}><P d={IC.passaporte} size={22} />Passaporte</button>
          <BotaoClima c={clima} aberto={false} onAbrir={() => abre('clima')} />
          <button className="cid-b" onClick={() => abre('gestos')}><P d={IC.gesto} size={22} />Gestos</button>
          <button className="cid-b" onClick={() => { setPainel(null); setEditando(true); }}><P d={IC.avatar} size={22} />Avatar</button>
          <button className="cid-b" onClick={trocaSom} aria-pressed={som} aria-label={som ? 'Desligar som' : 'Ligar som'}><P d={som ? IC.som : IC.semsom} size={22} />{som ? 'Com som' : 'Sem som'}</button>
          <button className="cid-b so-teclado" data-teclas-btn><P d={IC.teclas} size={22} />Teclas</button>
          <button className="cid-b" onClick={sair}><P d={IC.sair} size={22} />Sair</button>
        </nav>
      )}

      <div className="cid-avisos">
        <AvisoPessoa pessoas={pessoas} bloqueios={bloqueios} soPedidos={!!painel} acoes={acoesPessoa} />
        {cfg.aviso && avisoFechado !== cfg.aviso && <p className="cid-aviso admin" role="status"><b>Aviso</b> {cfg.aviso}<button onClick={() => setAvisoFechado(cfg.aviso)} aria-label="Fechar aviso"><CloseIcon size={14} /></button></p>}
        {espera && !painel && sala?.e.id !== espera.e.id && (
          <p className="cid-aviso evento" role="status"><b>{espera.e.nome}:</b> procurando adversário <Decorrido desde={espera.desde} />
            <button className="texto" onClick={() => verSala(espera.e.id)}>Ver sala de espera</button>
            <button onClick={deixarEspera} aria-label="Sair da sala de espera"><CloseIcon size={14} /></button>
          </p>
        )}
        {anuncio && !painel && (
          <p className="cid-aviso evento" role="status"><b>Evento ao vivo:</b> {anuncio.e.nome}
            <button className="texto" onClick={() => { mundo.current?.irParaEvento(anuncio.e.id); sfx('whoosh'); }}>Ir para a sala</button>
            <button onClick={() => setDispensado(anuncio.e.id)} aria-label="Fechar aviso do evento"><CloseIcon size={14} /></button>
          </p>
        )}
        {estado.e === 'entrando' && <p className="cid-aviso" role="status">Procurando outras pessoas…</p>}
        {estado.e === 'solo' && soloFechado !== textoSolo && <p className="cid-aviso" role="status">{textoSolo}<button onClick={() => setSoloFechado(textoSolo)} aria-label="Fechar aviso"><CloseIcon size={14} /></button></p>}
        {estado.e === 'fora' && <p className="cid-aviso" role="status">{estado.motivo || 'Você está sozinho na cidade.'}<button className="texto" onClick={() => setEntrada(n => n + 1)}>Tentar de novo</button></p>}
      </div>

      {sala && !painel && <CartaoEvento key={sala.e.id} e={sala.e} placar={placares[sala.e.id]} agora={agora} online={online} espera={espera?.e.id === sala.e.id ? espera.desde : 0} onVer={() => verSala(sala.e.id)} onEsperar={() => esperar(sala.e)} onDeixar={deixarEspera} />}
      {aberto && <SalaEvento e={aberto.e} placar={placares[aberto.e.id]} agora={agora} online={online} uid={uid} espera={espera?.e.id === aberto.e.id ? espera.desde : 0} fila={fila} onFechar={() => setPainel(null)} onEsperar={() => esperar(aberto.e)} onDeixar={deixarEspera} />}
      {achou && <div className="cid-achou" role="alertdialog" aria-label="Adversário encontrado"><p>Adversário encontrado</p><h2>{apelido} <i>contra</i> {achou}</h2><p>Abrindo o jogo…</p></div>}
      {jogo && !sala && !painel && (
        <section className="cid-jogo" style={{ '--accent': jogo.accent } as CSSProperties} aria-live="polite">
          <GameArt game={jogo} className="cid-jogo-art" />
          <div><strong>{jogo.name}</strong><small>{jogo.players}</small><p>{jogo.desc}</p></div>
          <button className="cid-b grande cheio" onClick={() => jogar(perto)}>Jogar <kbd className="kbd">E</kbd></button>
        </section>
      )}

      {!jogo && !sala && !painel && <BarraAcao acao={acao} sentado={corpo.sentado} brinquedo={corpo.brinquedo} atividade={corpo.atividade} onAtividade={() => { setPainel('atividade'); sfx('tick'); }} patinete={corpo.patinete} carteira={carteira} preco={preco} onAgir={agir} onPatinete={pegarPatinete} onUsar={usar} onLargar={largar} />}

      <section className="cid-chat" aria-label="Conversa com quem está perto">
        {chatNaTela && <><ol ref={log} aria-live="polite">{linhas.map(l => <li key={l.n} className={l.tipo}>{l.quem && <b>{l.quem}</b>} {l.texto}</li>)}</ol>
        <form onSubmit={falar}>
          {online && botaoMic}
          <input ref={campo} value={texto} maxLength={MAX_FALA} onChange={e => setTexto(e.target.value)} disabled={!cfg.chat} autoComplete="off" enterKeyHint="send" aria-label="Mensagem"
            placeholder={!cfg.chat ? 'Chat desligado' : comChat.length ? `Falar com ${comChat.length === 1 ? comChat[0].apelido : comChat.length + ' pessoas'}…` : aoLado.length ? 'Sem contato ainda' : 'Ninguém perto'} />
          <button className="cid-b enviar" aria-label="Enviar" disabled={!texto.trim()}><P d={IC.enviar} /></button>
          <button type="button" className="cid-b" onClick={() => setPainel(painel === 'gestos' ? null : 'gestos')} aria-expanded={painel === 'gestos'} title="Gestos" aria-label="Gestos"><P d={IC.gesto} /></button>
        </form></>}
        {painel === 'gestos' && <div className="cid-gestos" role="group" aria-label="Gestos">{GESTOS.map(([g, n], i) => <button key={g} className="cid-b" onClick={() => gesto(g)}>{n}{i < 10 && <kbd className="kbd">{(i + 1) % 10}</kbd>}</button>)}</div>}
      </section>

      <Toque mundo={mundo} />

      {painel === 'gente' && (
        <aside className="cid-gaveta" aria-label="Pessoas na cidade">
          <div className="cid-gaveta-topo"><h2>Na cidade</h2><button className="cid-b" onClick={() => setPainel(null)} aria-label="Fechar"><CloseIcon size={16} /></button></div>
          {listaGente}
        </aside>
      )}
      {painel === 'pessoa' && alvo && <FichaPessoa key={alvo.uid} alvo={alvo} p={pessoas.find(p => p.uid === alvo.uid)} bloqueio={bloqueios[alvo.uid]} online={online} acoes={acoesPessoa}
        onEncerrar={() => rede.current?.encerrarContato(alvo.uid)} onBloquear={c => bloquear(alvo, c)} onDenunciar={(t, d) => enviarDenuncia(alvo, t, d)} onFechar={() => setPainel(null)} />}
      {chamada && !(painel === 'celular' && carteira.celular) && <CartaoLigacao c={chamada} silencioso={cel.ajustes.silencioso} {...aparelho} />}
      {(painel === 'celular' || foneNaTela) && <PainelCelular aberto={painel === 'celular'} onGuardado={() => setFoneNaTela(false)} tem={carteira.celular} online={online} cel={cel} chat={cfg.chat} voz={cfg.voz} chamada={chamada} ligacao={aparelho} bloqueios={bloqueios} alvo={conversa} onAlvo={setConversa} onLigar={ligar} onOpcoes={acoesPessoa.abrir}
        som={som} onSom={trocaSom} clima={resumoClima(clima)} local={clima.local} aoVivo={eventos.find(x => x.estado === 'vivo')?.e.nome || ''} onLoja={() => viajar(m => m.irParaVila('celulares'))} onAvatar={() => { setPainel(null); setEditando(true); }} onFechar={() => { setPainel(null); sfx('tick'); }}
        telas={{
          jogos: mundo.current && <AppJogos mundo={mundo.current} destaque={cfg.destaque} onIr={id => viajar(m => m.irPara(id))} />,
          eventos: <AppEventos eventos={eventos} placares={placares} semDados={semControle} onIr={id => viajar(m => m.irParaEvento(id))} onVer={verSala} />,
          lojas: <AppLojas onIr={id => viajar(m => m.irParaVila(id))} meus={carteira.imoveis} onImovel={id => viajar(m => m.irParaImovel(id))} />,
          pessoas: listaGente,
          clima: <CorpoClima c={clima} />,
          carteira: <AppCarteira hoje={hoje} onRaro={comprar} carteira={carteira} patinetes={cfg.patinete.ativo} preco={preco} onVila={() => viajar(m => m.irParaVila())} onCaixa={() => viajar(m => m.irParaCaixa())} onUsar={() => { setPainel(null); usar(); }} onLargar={largar} />,
          gestos: <div className="cid-app-gestos">{GESTOS.map(([g, n]) => <button key={g} className="cid-b" onClick={() => gesto(g)}>{n}</button>)}</div>,
          mapa: mundo.current && <><div className="cid-ficha-b"><button className="cid-b" onClick={() => viajar(m => m.irParaVila())}>Ir para a vila</button><button className="cid-b" onClick={() => viajar(m => m.irParaPraca())}>Ir para a praça</button></div><MapaCidade mundo={mundo.current} destaque={cfg.destaque} onFechar={() => setPainel(null)} /></>,
        }} />}
      {passNaTela && <PainelPassaporte T={T} aberto={painel === 'passaporte'} onGuardado={() => setPassNaTela(false)} avatar={avatar} apelido={apelido} numero={cel.eu?.numero || null} categoria={!online ? 'Visitante' : admin ? 'Equipe Miolim' : 'Testador'} criado={api?.state?.().user?.criado || null} online={online}
        carteira={carteira} patinetes={cfg.patinete.ativo} preco={preco} onFechar={abrePassaporte} />}
      {corpo.atividade && <PainelAtividade key={corpo.atividade} id={corpo.atividade} aberto={painel === 'atividade'} onPostura={p => mundo.current?.posar(p)} onLevantar={agir} onFechar={() => { setPainel(null); sfx('tick'); }} />}
      {painel === 'loja' && loja && <PainelLoja id={loja} carteira={carteira} onComprar={comprar} onFechar={() => setPainel(null)} />}
      {painel === 'caixa' && <PainelCaixa carteira={carteira} onDepositar={n => faz('coin', c => depositar(c, n))} onSacar={n => faz('coin', c => sacar(c, n))} onFechar={() => setPainel(null)} />}
      {painel === 'imovel' && casa && <PainelImovel key={casa} id={casa} carteira={carteira} avatar={avatar} acoes={acoesCasa(casa)} onFechar={() => setPainel(null)} />}
      {painel === 'moedas' && <PainelMoedas hoje={hoje} onRaro={comprar} carteira={carteira} patinetes={cfg.patinete.ativo} preco={preco} onVila={() => viajar(m => m.irParaVila())} onCaixa={() => viajar(m => m.irParaCaixa())} onFechar={() => setPainel(null)} />}
      {painel === 'clima' && <PainelClima c={clima} onFechar={() => setPainel(null)} />}
      {painel === 'mapa' && mundo.current && <MapaPainel mundo={mundo.current} destaque={cfg.destaque} onFechar={() => setPainel(null)} />}
      {editando && <div className="cid-editor-capa"><Editor T={T} inicial={avatar} parte={parteEditor} onCancelar={() => setEditando(false)} onPronto={a => { vestir(a); setEditando(false); sfx('score'); }} /></div>}
    </main>
  );
}

/** Joystick e botões, só em tela de toque (CSS). */
function Toque({ mundo }: { mundo: { current: Mundo | null } }) {
  const base = useRef<HTMLDivElement>(null), bola = useRef<HTMLSpanElement>(null), dedo = useRef<number | null>(null);
  const [corre, setCorre] = useState(false);
  const move = (x: number, y: number) => {
    const r = base.current!.getBoundingClientRect(), m = r.width / 2;
    let dx = (x - r.left - m) / m, dy = (y - r.top - m) / m;
    const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
    bola.current!.style.transform = `translate(${dx * m * 0.6}px,${dy * m * 0.6}px)`;
    mundo.current?.toque(Math.abs(dx) < 0.12 ? 0 : dx, Math.abs(dy) < 0.12 ? 0 : -dy);
  };
  const solta = () => { dedo.current = null; bola.current!.style.transform = ''; mundo.current?.toque(0, 0); };
  return (
    <div className="cid-toque">
      <div className="cid-joy" ref={base} aria-hidden="true"
        onPointerDown={e => { dedo.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX, e.clientY); }}
        onPointerMove={e => { if (dedo.current === e.pointerId) move(e.clientX, e.clientY); }} onPointerUp={solta} onPointerCancel={solta}><span ref={bola} /></div>
      <div className="cid-toque-b">
        <button className="cid-b" aria-pressed={corre} onClick={() => { mundo.current?.correr(!corre); setCorre(!corre); }}>Correr</button>
        <button className="cid-b" onPointerDown={() => mundo.current?.pular()}>Pular</button>
      </div>
    </div>
  );
}

/* ================= Salas de evento ================= */

/** Hora do servidor, renovada a cada segundo (para as contagens). */
function useRelogio(agora: () => number) {
  const [t, setT] = useState(agora);
  useEffect(() => { const i = setInterval(() => setT(agora()), 1000); return () => clearInterval(i); }, [agora]);
  return t;
}
const quantos = (n: number) => (n === 1 ? '1 participante' : `${n} participantes`);

/** Tempo de espera, em minutos e segundos. */
function Decorrido({ desde }: { desde: number }) {
  const t = useRelogio(Date.now), s = Math.max(0, Math.floor((t - desde) / 1000));
  return <span className="cid-decorrido" aria-hidden="true">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}

type PropsEspera = { e: Evento; placar?: Placar; agora: () => number; online: boolean; /** Quando entrou na espera deste evento (0 = não está nela). */ espera: number; onEsperar: () => void; onDeixar: () => void };
function CartaoEvento({ e, placar, agora, online, espera, onVer, onEsperar, onDeixar }: PropsEspera & { onVer: () => void }) {
  const t = useRelogio(agora), g = jogoDoEvento(e);
  if (!g) return null;
  const vivo = estadoEvento(e, t) === 'vivo';
  return (
    <section className="cid-jogo cid-evento" style={{ '--accent': g.accent } as CSSProperties} aria-label={`Sala do evento ${e.nome}`}>
      <GameArt game={g} className="cid-jogo-art" />
      <div>
        <strong>{e.nome}</strong>
        <small>{g.name} · <span className="cid-tempo">{quando(e, t)}</span></small>
        <p>{espera ? <>Procurando adversário <Decorrido desde={espera} /></> : placar?.esperando ? (placar.esperando === 1 ? '1 pessoa esperando adversário agora.' : `${placar.esperando} pessoas na sala de espera.`) : placar?.eu ? `Você está em ${placar.eu.posicao}º, com ${fmtVitorias(placar.eu.valor)}.` : comoVence(e)}</p>
      </div>
      <span className="cid-evento-b">
        <button className="cid-b" onClick={onVer}>{espera ? 'Ver sala' : 'Placar'}</button>
        {vivo && online && (espera ? <button className="cid-b" onClick={onDeixar}>Sair da espera</button> : <button className="cid-b cheio" onClick={onEsperar}>Jogar <kbd className="kbd">E</kbd></button>)}
      </span>
    </section>
  );
}

function SalaEvento({ e, placar, agora, online, uid, espera, fila, onFechar, onEsperar, onDeixar }: PropsEspera & { uid: string; fila: Espera['pessoas']; onFechar: () => void }) {
  const t = useRelogio(agora), g = jogoDoEvento(e), estado = estadoEvento(e, t);
  if (!g) return null;
  const linhas = placar ? [...placar.linhas, ...(placar.eu && !placar.linhas.some(l => l.uid === placar.eu!.uid) ? [placar.eu] : [])] : [];
  return (
    <aside className="cid-gaveta cid-sala" aria-label={`Evento ${e.nome}`}>
      <div className="cid-gaveta-topo"><h2>{e.nome}</h2><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <p className={'cid-sala-tempo ' + estado}>{quando(e, t)}</p>
      <dl>
        <div><dt>Jogo</dt><dd>{g.name}</dd></div>
        <div><dt>Horário</dt><dd>{dataHora(e.inicio)} até {dataHora(e.fim)}</dd></div>
        <div><dt>{NOME_FORMATO[formatoDoJogo(e.jogo) || 'duelo']}</dt><dd>{comoVence(e)} Cada partida vencida vale 1 no placar, e dá para jogar quantas quiser até o fim.</dd></div>
        {e.premio && <div><dt>Prêmio</dt><dd>{e.premio}</dd></div>}
      </dl>
      {e.descricao && <p className="cid-sala-desc">{e.descricao}</p>}
      {estado === 'vivo' && online && (espera ? (
        <section className="cid-espera" aria-label="Sala de espera">
          <p role="status"><b>{fila.length > 1 ? 'Formando os pares' : 'Esperando um adversário'}</b> <Decorrido desde={espera} /></p>
          <ul>{(fila.length ? fila : [{ uid, apelido: 'Você' }]).map(p => <li key={p.uid} className={p.uid === uid ? 'eu' : ''}>{p.uid === uid ? 'Você' : p.apelido}</li>)}</ul>
          <small>O jogo abre sozinho quando alguém chegar. Você pode andar pela cidade enquanto espera.</small>
          <button className="cid-b" onClick={onDeixar}>Sair da sala de espera</button>
        </section>
      ) : (
        <button className="cid-b grande cheio cid-sala-ir" onClick={onEsperar}>{placar?.esperando ? `Jogar agora: ${placar.esperando} esperando` : 'Entrar na sala de espera'}</button>
      ))}
      <h3>{estado === 'fim' ? 'Resultado' : 'Placar'}{placar && placar.total > 0 && <small>{quantos(placar.total)}</small>}</h3>
      {linhas.length ? (
        <ol className="cid-placar">{linhas.map(l => <li key={l.uid} className={(l.posicao < 4 ? 'p' + l.posicao : '') + (placar?.eu?.uid === l.uid ? ' eu' : '')}><i>{l.posicao}</i><b>{l.apelido}</b><span>{fmtVitorias(l.valor)}</span></li>)}</ol>
      ) : (
        <p className="cid-nota">{estado === 'futuro' ? 'O placar abre quando o evento começar.' : !placar ? 'Carregando o placar…' : estado === 'vivo' ? 'Ninguém venceu ainda. Seja o primeiro!' : 'Ninguém venceu neste evento.'}</p>
      )}
    </aside>
  );
}

type PropsMapa = { mundo: Mundo; destaque: string; onFechar: () => void };
function MapaPainel(p: PropsMapa) {
  const vai = (f: () => void) => { f(); sfx('whoosh'); p.onFechar(); };
  return (
    <aside className="cid-gaveta larga" aria-label="Mapa da cidade">
      <div className="cid-gaveta-topo"><h2>Mapa</h2><button className="cid-b" onClick={() => vai(() => p.mundo.irParaVila())}>Ir para a vila</button><button className="cid-b" onClick={() => vai(() => p.mundo.irParaPraca())}>Ir para a praça</button><button className="cid-b" onClick={p.onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <MapaCidade {...p} />
    </aside>
  );
}
/** Mapa com busca: na gaveta (tecla M) e no app Mapa do celular, onde a pessoa continua andando. */
function MapaCidade({ mundo, destaque, onFechar }: PropsMapa) {
  const [, tic] = useState(0);
  useEffect(() => { const i = setInterval(() => tic(n => n + 1), 500); return () => clearInterval(i); }, []);
  const [busca, setBusca] = useState('');
  const { estandes, ruas, raio, vila, lojas, estacoes, jardins, zonas, imoveis, caixas } = mundo.planta, eu = mundo.eu, q = fold(busca);
  const lista = useMemo(() => estandes.filter(e => !q || fold(e.jogo.nome).includes(q)), [estandes, q]);
  const salas = mundo.ondeEventos(), vistas = salas.filter(s => !q || fold(s.nome).includes(q));
  const irSala = (id: string) => { mundo.irParaEvento(id); sfx('whoosh'); onFechar(); };
  const irVila = (id?: LojaId) => { mundo.irParaVila(id); sfx('whoosh'); onFechar(); };
  const irZona = (id: ZonaId) => { mundo.irParaZona(id); sfx('whoosh'); onFechar(); };
  const achadas = lojas.filter(l => !q || fold(l.loja.nome).includes(q)), naVila = achadas.filter(l => !l.loja.onde), casas = imoveis.filter(i => !q || fold(i.imovel.nome + ' casas predios').includes(q)), bancos = caixas.map((c, i) => ({ c, i })).filter(({ c }) => !q || fold(c.nome + ' caixa eletronico banco').includes(q)), grandes = zonas.map(z => ({ z, inteiro: !q || fold(z.nome + ' ' + z.desc).includes(q), lojas: achadas.filter(l => l.loja.onde === z.id), casas: z.id === 'bairro' ? casas : [] })).filter(g => g.inteiro || g.lojas.length || g.casas.length), vilaBusca = !q || naVila.length > 0 || fold('Convivência').includes(q);
  const irCasa = (id: ImovelId) => { mundo.irParaImovel(id); sfx('whoosh'); onFechar(); }, irCaixa = (i: number) => { mundo.irParaCaixa(i); sfx('whoosh'); onFechar(); };
  const irJardim = (i: number) => { mundo.irParaJardim(i); sfx('whoosh'); onFechar(); };
  // Dois jardins de cada: o segundo leva o número.
  const verdes = jardins.map((j, i) => ({ j, i, cor: atividade(j.tipo).cor, nome: atividade(j.tipo).nome + (jardins.findIndex(x => x.tipo === j.tipo) < i ? ' 2' : '') })), nosJardins = verdes.filter(v => !q || fold(v.nome).includes(q) || fold('Jardins atividades').includes(q));
  // A vila e os lugares grandes ficam fora do círculo da cidade: o quadro do mapa cresce até eles.
  const fora = [vila, ...zonas], x0 = Math.min(-raio, ...fora.map(v => v.x - v.r)) - 1, z0 = Math.min(-raio, ...fora.map(v => v.z - v.r)) - 1, larg = Math.max(raio, ...fora.map(v => v.x + v.r)) + 1 - x0, alt = Math.max(raio, ...fora.map(v => v.z + v.r)) + 1 - z0;
  const ir = (id: string) => { mundo.irPara(id); sfx('whoosh'); onFechar(); };
  return (
    <div className="cid-mapa">
      <svg viewBox={`${x0} ${z0} ${larg} ${alt}`} role="img" aria-label="Você e os estandes no mapa">
        <circle r={raio - 1} fill="#15665c" stroke="#ff7f8e" strokeWidth="1.2" />
        <circle cx={vila.x} cy={vila.z} r={vila.r} fill="#b57f60" stroke="#9fe58a" strokeWidth="1.2" onClick={() => irVila()} style={{ cursor: 'pointer' }}><title>Convivência</title></circle>
        {zonas.map(v => <circle key={v.id} cx={v.x} cy={v.z} r={v.r} fill="#3d3480" stroke={v.cor} strokeWidth="1.8" opacity={q && !grandes.some(g => g.z === v) ? 0.2 : 1} onClick={() => irZona(v.id)} style={{ cursor: 'pointer' }}><title>{v.nome}</title></circle>)}
        {ruas.map(r => <line key={r.id} x1={Math.sin(r.ang) * 20} y1={Math.cos(r.ang) * 20} x2={Math.sin(r.ang) * r.fim} y2={Math.cos(r.ang) * r.fim} stroke="#4a41a0" strokeWidth="11" />)}
        <circle r="27" fill="#4b41a5" stroke="#e9b75f" strokeWidth="1.2" /><circle r="5.5" fill="#5ad2e6" />
        {estandes.map(e => <rect key={e.jogo.id} x={e.x - 2.6} y={e.z - 2.6} width="5.2" height="5.2" rx="1.4" fill={e.cor} opacity={q && !lista.includes(e) ? 0.2 : 1} stroke={e.jogo.id === destaque ? '#fff' : 'none'} strokeWidth="1.2" onClick={() => ir(e.jogo.id)} style={{ cursor: 'pointer' }}><title>{e.jogo.nome}</title></rect>)}
        {salas.map(s => <circle key={s.id} cx={s.x} cy={s.z} r="5" fill={s.cor} opacity={q && !vistas.includes(s) ? 0.2 : 1} stroke={s.estado === 'vivo' ? '#fff' : 'none'} strokeWidth="1.4" onClick={() => irSala(s.id)} style={{ cursor: 'pointer' }}><title>{s.nome}</title></circle>)}
        {lojas.map(l => <rect key={l.loja.id} x={l.x - 3.4} y={l.z - 3.4} width="6.8" height="6.8" rx="1.8" fill={l.loja.cor} opacity={q && !achadas.includes(l) ? 0.2 : 1} onClick={() => irVila(l.loja.id)} style={{ cursor: 'pointer' }}><title>{l.loja.nome}</title></rect>)}
        {imoveis.map(i => <path key={i.imovel.id} transform={`translate(${i.x} ${i.z})`} d="M-3.6 3.6V-1L0-4.4 3.6-1V3.6Z" fill={i.imovel.cor} opacity={q && !casas.includes(i) ? 0.2 : 1} onClick={() => irCasa(i.imovel.id)} style={{ cursor: 'pointer' }}><title>{i.imovel.nome}</title></path>)}
        {caixas.map((c, i) => <rect key={i} x={c.x - 2} y={c.z - 2} width="4" height="4" fill="#ffd27a" stroke="#171338" strokeWidth="0.8" onClick={() => irCaixa(i)} style={{ cursor: 'pointer' }}><title>Caixa eletrônico: {c.nome}</title></rect>)}
        {verdes.map(v => <circle key={v.i} cx={v.j.x} cy={v.j.z} r="4.4" fill="#3fb98a" stroke={v.cor} strokeWidth="1.6" opacity={q && !nosJardins.includes(v) ? 0.2 : 1} onClick={() => irJardim(v.i)} style={{ cursor: 'pointer' }}><title>{v.nome}</title></circle>)}
        {estacoes.map((e, i) => <circle key={i} cx={e.x} cy={e.z} r="2.4" fill="#6fdc8c" stroke="#171338" strokeWidth="0.8"><title>Estação de patinete</title></circle>)}
        <g transform={`translate(${eu.x} ${eu.z}) rotate(${(-eu.ry * 180) / Math.PI})`}><path d="M0 6 L4.4 -4.4 L0 -2 L-4.4 -4.4Z" fill="#fff" stroke="#171338" strokeWidth="1" /></g>
      </svg>
      <div className="cid-mapa-lista">
        <label className="cid-busca"><SearchIcon size={16} /><input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar jogo, loja ou lugar" aria-label="Buscar jogo, loja, lugar ou evento na cidade" /></label>
        <ul>
          {vilaBusca && <li><h3 style={{ color: '#9fe58a' }}>Convivência</h3><button onClick={() => irVila()}>Entrada da vila</button>{naVila.map(l => <button key={l.loja.id} onClick={() => irVila(l.loja.id)}>{l.loja.nome}</button>)}</li>}
          {grandes.map(g => <li key={g.z.id}><h3 style={{ color: g.z.cor }}>{g.z.nome}</h3><button onClick={() => irZona(g.z.id)}>Entrada</button>{g.lojas.map(l => <button key={l.loja.id} onClick={() => irVila(l.loja.id)}>{l.loja.nome}</button>)}{g.casas.map(i => <button key={i.imovel.id} onClick={() => irCasa(i.imovel.id)}>{i.imovel.nome}</button>)}</li>)}
          {bancos.length > 0 && <li><h3 style={{ color: '#ffd27a' }}>Caixas eletrônicos</h3>{bancos.map(({ c, i }) => <button key={i} onClick={() => irCaixa(i)}>{c.nome}</button>)}</li>}
          {nosJardins.length > 0 && <li><h3 style={{ color: '#7fe0b4' }}>Jardins</h3>{nosJardins.map(v => <button key={v.i} onClick={() => irJardim(v.i)}>{v.nome}</button>)}</li>}
          {vistas.length > 0 && <li><h3 style={{ color: '#f7f2ff' }}>Eventos</h3>{vistas.map(s => <button key={s.id} onClick={() => irSala(s.id)}>{s.nome}{s.estado === 'vivo' ? ' · ao vivo' : s.estado === 'fim' ? ' · encerrado' : ''}</button>)}</li>}
          {ruas.map(r => { const l = lista.filter(e => e.rua === r.id); return l.length ? <li key={r.id}><h3 style={{ color: r.cor }}>{r.nome}</h3>{l.map(e => <button key={e.jogo.id} onClick={() => ir(e.jogo.id)}>{e.jogo.nome}</button>)}</li> : null; })}
        </ul>
        {!lista.length && !vistas.length && !nosJardins.length && !grandes.length && !bancos.length && !vilaBusca && <p className="cid-nota">Nada com esse nome na cidade.</p>}
      </div>
    </div>
  );
}
