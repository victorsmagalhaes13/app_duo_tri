'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  CHAVE_AGENDA, CHAVE_AJUSTES, CHAVE_LIDAS, DIGITOS, FUNDOS, MAX_AGENDA, MAX_MENSAGEM, apagarConversa, conversas, enviarMensagem, fmtNumero, juntarMensagens, lerMensagens, permitidas, procurarNumero, soNumero, validaAgenda, validaAjustes, validaLidas,
  type Agenda, type Ajustes, type Alvo, type Conversa, type Lidas, type Mensagem, type NuvemCelular,
} from '@/lib/cidade/celular';
import { diaEm, horaEm, type Local } from '@/lib/cidade/clima';
import type { Bloqueio, Bloqueios } from '@/lib/cidade/contato';
import { ITENS, fmtMoedas } from '@/lib/cidade/convivencia';
import type { Chamada } from '@/lib/cidade/ligacao';
import { salao, sfx, storeGet, storeSet, type ContaAPI } from '@/lib/store';
import { CloseIcon } from './Icons';

/* Miolim City — celular: o aparelho (tela inicial, apps, botões) e os apps de conversa: telefone, mensagens, contatos e ajustes.
   Os apps que falam da cidade ficam em CidadeApps.tsx. Dados em lib/cidade/celular.ts; a voz, em ligacao.ts. */

const nuvem = () => (window as unknown as { Salao?: { nuvem?: NuvemCelular } }).Salao?.nuvem;
const grava = (k: string, v: unknown) => { const s = salao()?.store; if (s) s.set(k, v); else storeSet(k, v); };
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const RAPIDO_MS = 4000, CALMO_MS = 10_000, SEM_REGRAS_MS = 60_000;

/** Estado do celular enquanto a pessoa está na cidade. `aoChegar`: mensagens novas (ou as não lidas, na primeira leitura). */
export function useCelular({ online, api, uid, bloqueios, aberto, aoChegar }: {
  online: boolean; api: ContaAPI | null; uid: string; bloqueios: Bloqueios; aberto: boolean; aoChegar: (l: Mensagem[], primeira: boolean) => void;
}) {
  const [eu, setEu] = useState<Alvo | null>(null);
  const [todas, setTodas] = useState<Mensagem[]>([]);
  const [agenda, setAgenda] = useState<Agenda>(() => validaAgenda(storeGet(CHAVE_AGENDA, null)));
  const [lidas, setLidas] = useState<Lidas>(() => validaLidas(storeGet(CHAVE_LIDAS, null)));
  const [ajustes, setAjustes] = useState<Ajustes>(() => validaAjustes(storeGet(CHAVE_AJUSTES, null)));
  const [fora, setFora] = useState(false); // regras do banco ainda não publicadas
  const lista = useRef(todas), chegou = useRef(aoChegar), abertoRef = useRef(aberto), bloq = useRef(bloqueios);
  chegou.current = aoChegar; abertoRef.current = aberto; bloq.current = bloqueios;

  // Número, apelido, agenda, lidas e ajustes acompanham a conta (podem mudar em outro aparelho).
  useEffect(() => {
    if (!api) return;
    const f = () => {
      const s = api.state(), n = uid && s.user?.id === uid && s.passaporte && s.apelido ? { uid, nome: s.apelido, numero: s.passaporte } : null;
      setEu(a => (igual(a, n) ? a : n));
      const g = validaAgenda(storeGet(CHAVE_AGENDA, null)), l = validaLidas(storeGet(CHAVE_LIDAS, null));
      setAgenda(a => (igual(a, g) ? a : g)); setLidas(a => (igual(a, l) ? a : l));
      const j = validaAjustes(storeGet(CHAVE_AJUSTES, null)); setAjustes(a => (igual(a, j) ? a : j));
    };
    f();
    if (online) api.passaporte?.atualizar().then(f).catch(() => {});
    return api.onChange(f);
  }, [api, uid, online]);

  const poe = useCallback((novas: Mensagem[]) => {
    const n = juntarMensagens(lista.current, novas);
    if (n !== lista.current) { lista.current = n; setTodas(n); }
  }, []);

  // Leitura da caixa: rápida com o celular na mão, calma no resto do tempo.
  useEffect(() => {
    lista.current = []; setTodas([]);
    if (!online || !uid || !api?.token) return;
    let vivo = true, t = 0, primeira = true;
    const volta = async () => {
      let ms = abertoRef.current ? RAPIDO_MS : CALMO_MS;
      if (!document.hidden) try {
        const antes = lista.current, l = await lerMensagens(nuvem()!, await api.token!(), uid, antes.length ? antes[antes.length - 1].quando : 0);
        if (!vivo) return;
        setFora(false);
        const tinha = new Set(antes.map(m => m.id)), visto = validaLidas(storeGet(CHAVE_LIDAS, null));
        const novas = permitidas(l, bloq.current).filter(m => m.de !== uid && !tinha.has(m.id) && m.quando > (visto[m.de] || 0));
        poe(l);
        if (novas.length) chegou.current(novas, primeira);
        primeira = false;
      } catch (e) {
        if ((e as { code?: string }).code === 'PERMISSION_DENIED' && vivo) { setFora(true); ms = SEM_REGRAS_MS; }
        /* sem internet agora: tenta na próxima volta */
      }
      if (vivo) t = window.setTimeout(volta, ms);
    };
    volta();
    return () => { vivo = false; clearTimeout(t); };
  }, [online, uid, api, poe]);

  const lista2 = useMemo(() => conversas(uid, permitidas(todas, bloqueios), agenda, lidas), [uid, todas, bloqueios, agenda, lidas]);
  const mudaAgenda = useCallback((f: (a: Agenda) => Agenda) => {
    const n = validaAgenda(f(validaAgenda(storeGet(CHAVE_AGENDA, null))));
    grava(CHAVE_AGENDA, n); setAgenda(n);
  }, []);
  // O contato trocou de número e escreveu do novo.
  useEffect(() => {
    const l = lista2.filter(c => c.salvo && agenda[c.uid] && c.numero !== agenda[c.uid].numero);
    if (l.length) mudaAgenda(a => ({ ...a, ...Object.fromEntries(l.map(c => [c.uid, { nome: a[c.uid]?.nome || c.nome, numero: c.numero, em: Date.now() }])) }));
  }, [lista2, agenda, mudaAgenda]);

  const token = useCallback(async () => {
    if (!online || !api?.token || !nuvem()) throw new Error('Entre no site com uma conta de admin ou testador para usar o celular.');
    return api.token();
  }, [online, api]);
  /** Erro do servidor em palavras. O caso comum de recusa é o número ter sido trocado. */
  const explica = useCallback(async (e: unknown, para: Alvo) => {
    const c = (e as { code?: string }).code;
    if (!c) return e as Error;
    if (c !== 'PERMISSION_DENIED') return new Error('Sem conexão com o servidor. Tente de novo.');
    const dono = await procurarNumero(nuvem()!, await token(), para.numero).catch(() => undefined);
    return new Error(dono === null || (dono && dono.uid !== para.uid) ? `O número ${fmtNumero(para.numero)} não existe mais. Peça o número novo para ${para.nome}.` : 'O servidor não aceitou agora. Tente de novo mais tarde.');
  }, [token]);

  return {
    eu, agenda, ajustes, fora, conversas: lista2, novas: lista2.reduce((s, c) => s + c.novas, 0), explica,
    procurar: async (numero: string) => {
      const tk = await token();
      try { return await procurarNumero(nuvem()!, tk, numero); } catch { throw new Error('Não foi possível procurar agora. Tente de novo.'); }
    },
    enviar: async (para: Alvo, tipo: Mensagem['tipo'], texto: string) => {
      const tk = await token();
      if (!eu) throw new Error('Seu número do passaporte ainda não foi gerado. Gere no seu perfil.');
      try { poe([await enviarMensagem(nuvem()!, tk, eu, para, tipo, texto)]); } catch (e) { throw await explica(e, para); }
    },
    salvar: (c: Alvo) => mudaAgenda(a => ({ ...a, [c.uid]: { nome: c.nome.trim() || 'Jogador', numero: c.numero, em: Date.now() } })),
    ajustar: (p: Partial<Ajustes>) => { const n = validaAjustes({ ...validaAjustes(storeGet(CHAVE_AJUSTES, null)), ...p }); grava(CHAVE_AJUSTES, n); setAjustes(n); },
    remover: (u: string) => mudaAgenda(a => { const { [u]: _, ...resto } = a; return resto; }),
    ler: (c: Conversa) => {
      const n = validaLidas({ ...validaLidas(storeGet(CHAVE_LIDAS, null)), [c.uid]: c.mensagens[c.mensagens.length - 1].quando });
      grava(CHAVE_LIDAS, n); setLidas(n);
    },
    apagar: async (u: string) => {
      const tk = await token();
      try { await apagarConversa(nuvem()!, tk, uid, u); } catch { throw new Error('Não foi possível apagar agora. Tente de novo.'); }
      lista.current = lista.current.filter(m => m.de !== u && m.para !== u); setTodas(lista.current);
    },
  };
}
export type Celular = ReturnType<typeof useCelular>;

/* ---------- Tela ---------- */

/** O celular inteiro anda na hora da cidade, a do lugar que ela segue. */
const hora = (l: Local, t: number) => {
  const dia = (x: number) => new Date(x).toLocaleDateString('pt-BR', { timeZone: l.fuso });
  return new Date(t).toLocaleString('pt-BR', { timeZone: l.fuso, hour: '2-digit', minute: '2-digit', ...(dia(t) === dia(Date.now()) ? {} : { day: '2-digit', month: '2-digit' }) });
};
const resumo = (m: Mensagem, uid: string) => (m.tipo === 'perdida' ? (m.de === uid ? 'Você ligou e não foi atendido' : 'Ligação perdida') : (m.de === uid ? 'Você: ' : '') + m.texto);

/* Apps. Os quatro do rodapé ficam sempre à mão; os outros, na grade. App novo = entrada aqui + conteúdo em PainelCelular (ou em `telas`, montada em Cidade.tsx). */
export type TelaCidade = 'jogos' | 'eventos' | 'lojas' | 'pessoas' | 'carteira' | 'gestos' | 'mapa' | 'clima';
type AppId = TelaCidade | 'telefone' | 'mensagens' | 'contatos' | 'ajustes';
type AppInfo = { id: AppId | 'avatar'; nome: string; cor: string; tinta?: string; d: string };
const APPS: AppInfo[] = [
  { id: 'jogos', nome: 'Jogos', cor: '#ff7f8e', tinta: '#2b0a10', d: 'M7 7h10a5 5 0 0 1 5 5v2.5a3 3 0 0 1-5.4 1.8L15.5 15h-7l-1.1 1.3A3 3 0 0 1 2 14.5V12a5 5 0 0 1 5-5zM7.5 9.5v4M5.5 11.5h4M15.5 10.5h.01M18 12.5h.01' },
  { id: 'eventos', nome: 'Eventos', cor: '#e9b75f', tinta: '#14110a', d: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 15v5M8 20h8' },
  { id: 'lojas', nome: 'Lojas', cor: '#5ad2e6', tinta: '#06222a', d: 'M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4' },
  { id: 'pessoas', nome: 'Pessoas', cor: '#b99cff', tinta: '#1c0f3d', d: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M18.5 14.5A7 7 0 0 1 22 21' },
  { id: 'carteira', nome: 'Carteira', cor: '#8a5f18', d: 'M4 6h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11v2M20 11h-5a2 2 0 0 0 0 4h5' },
  { id: 'clima', nome: 'Clima', cor: '#8fc7ff', tinta: '#0a2036', d: 'M8 19h9a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 12.2 3.4 3.4 0 0 0 8 19zM5.500 9.500A4 4 0 0 1 12 5.200M8.500 1.500v1M3 3.700l.8.8M1.500 9h1' },
  { id: 'gestos', nome: 'Gestos', cor: '#ffd27a', tinta: '#14110a', d: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01' },
  { id: 'avatar', nome: 'Avatar', cor: '#ffb38a', tinta: '#3a1508', d: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM4 22a8 8 0 0 1 16 0' },
  { id: 'ajustes', nome: 'Ajustes', cor: '#5b6078', d: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
];
const RODAPE: AppInfo[] = [
  { id: 'telefone', nome: 'Telefone', cor: '#6fdc8c', tinta: '#08210f', d: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z' },
  { id: 'mensagens', nome: 'Mensagens', cor: '#3f7bf0', d: 'M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z' },
  { id: 'contatos', nome: 'Contatos', cor: '#f7f2ff', tinta: '#3f2fa8', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM3 7h4M3 12h4M3 17h4M13 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9.5 17a3.5 3.5 0 0 1 7 0' },
  { id: 'mapa', nome: 'Mapa', cor: '#15665c', d: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14' },
];
const FONE = RODAPE[0].d, BALAO = RODAPE[1].d;
const Traco = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** Redesenha a cada `ms` (relógio e duração da ligação). */
function useTique(ms: number) {
  const [, tic] = useState(0);
  useEffect(() => { const i = setInterval(() => tic(n => n + 1), ms); return () => clearInterval(i); }, [ms]);
}
function Hora({ l }: { l: Local }) { useTique(5000); return <time>{horaEm(l, Date.now())}</time>; }

export type Aparelho = { atender: () => void; desligar: () => void; mudo: () => void };

/** Tempo de apagar a tela e voltar ao bolso (as transições de .cid-fone, em cidade.css). */
const GUARDA_MS = 520;

export function PainelCelular({ aberto, onGuardado, tem, online, cel, chat, voz, chamada, bloqueios, alvo, telas, clima, local, aoVivo, som, onSom, ligacao, onAlvo, onLigar, onOpcoes, onLoja, onAvatar, onFechar }: {
  /** false = sendo guardado: a tela apaga, o aparelho desce e `onGuardado` avisa que já pode sair da página. */
  aberto: boolean; onGuardado: () => void;
  tem: boolean; online: boolean; cel: Celular; chat: boolean; voz: boolean; chamada: Chamada | null; bloqueios: Record<string, Bloqueio>;
  /** Conversa aberta. */
  alvo: Alvo | null; onAlvo: (a: Alvo | null) => void;
  /** Conteúdo dos apps que falam da cidade. */
  telas: Record<TelaCidade, ReactNode>;
  /** Tempo de agora no lugar que a cidade segue ('' = sem previsão). */
  clima: string; local: Local;
  /** Nome do evento acontecendo agora. */
  aoVivo: string; som: boolean; onSom: () => void; ligacao: Aparelho;
  onLigar: (a: Alvo) => void; onOpcoes: (p: { uid: string; apelido: string }) => void; onLoja: () => void; onAvatar: () => void; onFechar: () => void;
}) {
  const [app, setApp] = useState<AppId | null>(alvo ? 'mensagens' : null);
  const [semTela, setSemTela] = useState(false); // ligação em segundo plano
  const estado = chamada?.estado;
  useEffect(() => { if (!estado || estado === 'tocando') setSemTela(false); }, [estado]);
  // Nasce no bolso (fora da tela, apagado) e sobe em seguida. São transições: guardar no meio da subida volta dali mesmo.
  const fone = useRef<HTMLElement>(null), guardado = useRef(onGuardado), alvoRef = useRef(alvo);
  guardado.current = onGuardado; alvoRef.current = alvo;
  const [pronto, setPronto] = useState(false);
  useLayoutEffect(() => { void fone.current?.offsetWidth; setPronto(true); }, []);
  useEffect(() => {
    if (aberto) { setApp(alvoRef.current ? 'mensagens' : null); return; }
    const t = setTimeout(() => guardado.current(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : GUARDA_MS);
    return () => clearTimeout(t);
  }, [aberto]);
  if (!tem) return (
    <aside className="cid-gaveta cid-cel" aria-label="Celular">
      <div className="cid-gaveta-topo"><h2>Celular</h2><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      {cel.novas > 0 && <p className="cid-cel-novas" role="status">{cel.novas === 1 ? 'Há 1 mensagem esperando você.' : `Há ${cel.novas} mensagens esperando você.`}</p>}
      <p>Você ainda não tem um celular. Com ele dá para salvar contatos, mandar mensagens, ligar para quem estiver em qualquer lugar da cidade e usar os apps de jogos, eventos, lojas e mapa.</p>
      <button className="cid-b grande cheio cid-sala-ir" onClick={onLoja}>Ir para a loja</button>
      <p className="cid-nota">Custa {fmtMoedas(ITENS.celular.preco)} e você compra uma vez só.</p>
    </aside>
  );

  const abre = (id: AppId | 'avatar') => { if (id === 'avatar') return onAvatar(); onAlvo(null); setApp(id); sfx('tick'); };
  const naLigacao = !!chamada && !semTela, podeLigar = online && voz && !chamada;
  const inicio = () => { sfx('tick'); if (naLigacao) { setSemTela(true); return; } onAlvo(null); setApp(null); };
  const voltar = () => { sfx('tick'); if (naLigacao) setSemTela(true); else if (alvo) onAlvo(null); else setApp(null); };
  const info = [...APPS, ...RODAPE].find(a => a.id === app);
  const icone = (a: AppInfo) => {
    const n = a.id === 'mensagens' ? cel.novas : 0;
    return (
      <button key={a.id} className="cid-icone" onClick={() => abre(a.id)} aria-label={n ? `${a.nome}: ${n} não lidas` : a.nome}>
        <span style={{ background: a.cor, color: a.tinta || '#fff' }}><Traco d={a.d} size={28} />{n > 0 ? <i>{n > 99 ? '99+' : n}</i> : a.id === 'eventos' && aoVivo ? <i className="ponto" /> : null}</span>{a.nome}
      </button>
    );
  };
  const numero = <p className="cid-cel-numero">{cel.eu ? <>Seu número <b>{fmtNumero(cel.eu.numero)}</b></> : online ? <>Seu número ainda não foi gerado. <a href="perfil">Gerar no perfil</a></> : 'Entre no site com uma conta de admin ou testador para mandar mensagens e ligar.'}</p>;
  const fora = cel.fora && <p className="cid-ficha-erro" role="status">O celular está fora de serviço agora. Se você é da equipe, publique as regras de firebase/firestore.rules.</p>;
  const contatos = Object.entries(cel.agenda).map(([uid, c]) => ({ uid, ...c })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const conteudo = () => {
    switch (app) {
      case null: return null;
      case 'telefone': return <AppTelefone {...{ cel, online, voz, bloqueios, onLigar, numero, fora, local }} pode={podeLigar} />;
      case 'mensagens': return (
        <>
          {fora}
          {!online && numero}
          <button className="cid-b cid-ficha-larga" onClick={() => abre('contatos')}>Nova mensagem</button>
          {cel.conversas.length ? (
            <ul className="cid-cel-lista">
              {cel.conversas.map(c => { const u = c.mensagens[c.mensagens.length - 1]; return (
                <li key={c.uid}><button onClick={() => onAlvo({ uid: c.uid, nome: c.nome, numero: c.numero })}>
                  <b>{c.nome}</b><time>{hora(local, u.quando)}</time><span>{resumo(u, cel.eu?.uid || '')}</span>{c.novas > 0 && <i aria-label={`${c.novas} não lidas`}>{c.novas}</i>}
                </button></li>
              ); })}
            </ul>
          ) : <p className="cid-nota">Nenhuma conversa ainda. Procure alguém pelo número do passaporte para mandar a primeira.</p>}
        </>
      );
      case 'contatos': return (
        <>
          {numero}{fora}
          <NovoContato cel={cel} online={online} voz={podeLigar} cheio={contatos.length >= MAX_AGENDA} onConversa={onAlvo} onLigar={onLigar} />
          {contatos.length > 0 && <h3>Salvos</h3>}
          <ul className="cid-gente">
            {contatos.map(c => (
              <li key={c.uid}><span><b>{c.nome}</b><small>{fmtNumero(c.numero)}</small></span>
                <span className="cid-gente-b"><button className="cid-b" title="Mensagem" aria-label={`Mandar mensagem para ${c.nome}`} onClick={() => onAlvo(c)}><Traco d={BALAO} /></button><button className="cid-b" title="Ligar" aria-label={`Ligar para ${c.nome}`} disabled={!podeLigar || !!bloqueios[c.uid]?.voz} onClick={() => onLigar(c)}><Traco d={FONE} /></button></span></li>
            ))}
          </ul>
        </>
      );
      case 'ajustes': return (
        <>
          {numero}
          <h3>Papel de parede</h3>
          <div className="cid-fundos">{FUNDOS.map(([id, nome]) => <button key={id} aria-pressed={cel.ajustes.fundo === id} onClick={() => { cel.ajustar({ fundo: id }); sfx('tick'); }}><span className={'cid-fundo-' + id} />{nome}</button>)}</div>
          <h3>Som</h3>
          <Chave nome="Modo silencioso" texto="Mensagens e ligações chegam sem som" on={cel.ajustes.silencioso} onTroca={() => { cel.ajustar({ silencioso: !cel.ajustes.silencioso }); sfx('tick'); }} />
          <Chave nome="Som da cidade" texto="Vale também para os jogos" on={som} onTroca={onSom} />
          <p className="cid-nota">Para bloquear alguém, abra a conversa com a pessoa ou o app Pessoas.</p>
        </>
      );
      default: return telas[app];
    }
  };

  return (
    <aside ref={fone} className={'cid-fone' + (aberto && pronto ? ' na-mao' : '')} inert={!aberto} aria-label="Celular">
      <div className={'cid-fone-tela cid-fundo-' + cel.ajustes.fundo}>
        <div className="cid-fone-barra">
          <Hora l={local} />
          {chamada && semTela && <button onClick={() => setSemTela(false)}>Voltar à ligação</button>}
          <span>{cel.ajustes.silencioso && 'Silencioso'} {online ? <svg width="17" height="13" viewBox="0 0 17 13" role="img" aria-label="Com sinal"><path d="M1 9h2.5v4H1zM5 6.5h2.5V13H5zM9 3.5h2.5V13H9zM13 0h2.5v13H13z" fill="currentColor" /></svg> : 'Sem sinal'}</span>
        </div>
        {naLigacao ? <TelaLigacao c={chamada!} silencioso={cel.ajustes.silencioso} {...ligacao} />
          : alvo ? <TelaConversa key={alvo.uid} {...{ cel, chat, voz, online, alvo, onLigar, onOpcoes, local }} emLigacao={!!chamada} bloqueio={bloqueios[alvo.uid]} onVoltar={() => onAlvo(null)} />
          : app ? <section key={app} className="cid-app cid-cel" aria-label={info!.nome}><h2>{info!.nome}</h2>{conteudo()}</section>
          : (
            <div className="cid-inicio">
              <div className="cid-inicio-topo">
                <p className="cid-inicio-hora"><Hora l={local} /><span>{diaEm(local, Date.now())}</span>{clima && <span>{clima}</span>}</p>
                {cel.novas > 0 && <button className="cid-inicio-nota" onClick={() => abre('mensagens')}><b>Mensagens</b>{cel.novas === 1 ? '1 mensagem nova' : `${cel.novas} mensagens novas`}</button>}
                {aoVivo && <button className="cid-inicio-nota" onClick={() => abre('eventos')}><b>Evento ao vivo</b>{aoVivo}</button>}
              </div>
              <div className="cid-icones">{APPS.map(icone)}</div>
              <div className="cid-icones rodape">{RODAPE.map(icone)}</div>
            </div>
          )}
        <nav className="cid-fone-nav" aria-label="Botões do celular">
          <button onClick={voltar} disabled={!app && !naLigacao} aria-label="Voltar" title="Voltar"><Traco d="M15 5l-7 7 7 7" size={22} /></button>
          <button onClick={inicio} aria-label="Tela inicial" title="Tela inicial"><Traco d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" size={22} /></button>
          <button onClick={onFechar} aria-label="Guardar o celular" title="Guardar o celular"><CloseIcon size={20} /></button>
        </nav>
      </div>
    </aside>
  );
}

function Chave({ nome, texto, on, onTroca }: { nome: string; texto: string; on: boolean; onTroca: () => void }) {
  return <button className="cid-chave" role="switch" aria-checked={on} onClick={onTroca}><span><b>{nome}</b><small>{texto}</small></span><i aria-hidden="true" /></button>;
}

const TECLADO = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'apaga'];

function AppTelefone({ local, cel, online, voz, pode, bloqueios, onLigar, numero, fora }: {
  local: Local; cel: Celular; online: boolean; voz: boolean; pode: boolean; bloqueios: Record<string, Bloqueio>; onLigar: (a: Alvo) => void; numero: ReactNode; fora: ReactNode;
}) {
  const [aba, setAba] = useState<'teclado' | 'perdidas'>('teclado');
  const [n, setN] = useState('');
  const [busca, setBusca] = useState(false);
  const [erro, setErro] = useState('');
  const viva = useRef(true);
  useEffect(() => { viva.current = true; return () => { viva.current = false; }; }, []);
  const salvo = Object.entries(cel.agenda).find(([, c]) => c.numero === n);
  const poe = (v: string) => { setN(soNumero(v)); setErro(''); };
  const chamar = async (e: FormEvent) => {
    e.preventDefault();
    if (n.length < DIGITOS || busca || !pode) return;
    if (n === cel.eu?.numero) return setErro('Este é o seu número.');
    setBusca(true); setErro('');
    try {
      const a = await cel.procurar(n);
      if (!viva.current) return;
      if (!a) setErro('Ninguém tem este número. Confira e tente de novo.');
      else if (bloqueios[a.uid]?.voz) setErro('Você bloqueou a voz desta pessoa.');
      else onLigar({ ...a, nome: cel.agenda[a.uid]?.nome || a.nome });
    } catch (x) { if (viva.current) setErro((x as Error).message); }
    if (viva.current) setBusca(false);
  };
  const eu = cel.eu?.uid;
  const perdidas = cel.conversas.flatMap(c => c.mensagens.filter(m => m.tipo === 'perdida').map(m => ({ m, c }))).sort((a, b) => b.m.quando - a.m.quando).slice(0, 40);
  return (
    <>
      <div className="cid-abas" role="tablist">
        <button role="tab" aria-selected={aba === 'teclado'} onClick={() => { setAba('teclado'); sfx('tick'); }}>Teclado</button>
        <button role="tab" aria-selected={aba === 'perdidas'} onClick={() => { setAba('perdidas'); sfx('tick'); }}>Não atendidas</button>
      </div>
      {fora}
      {aba === 'teclado' ? (
        <form className="cid-disca" onSubmit={chamar}>
          {!cel.eu && numero}
          {/* inputMode none: em tela de toque valem as teclas daqui, não o teclado do aparelho. */}
          <input inputMode="none" autoComplete="off" value={fmtNumero(n)} placeholder="0000-0000" aria-label="Número do passaporte" onChange={e => poe(e.target.value)} />
          <p role="status">{erro || salvo?.[1].nome || (online && !voz ? 'A voz está desligada na cidade.' : '')}</p>
          <div className="cid-disca-t">{TECLADO.map((t, i) => (t ? <button key={i} type="button" aria-label={t === 'apaga' ? 'Apagar' : t} disabled={t === 'apaga' && !n} onClick={() => { poe(t === 'apaga' ? n.slice(0, -1) : n + t); sfx('tick'); }}>{t === 'apaga' ? <Traco d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7zM12 9.5l5 5M17 9.5l-5 5" size={22} /> : t}</button> : <span key={i} />))}</div>
          <button className="cid-b grande atende" disabled={!pode || busca || n.length < DIGITOS}><Traco d={FONE} /> {busca ? 'Procurando…' : 'Ligar'}</button>
        </form>
      ) : perdidas.length ? (
        <ul className="cid-gente">
          {perdidas.map(({ m, c }) => (
            <li key={m.id}><span><b>{c.nome}</b><small>{m.de === eu ? 'Você ligou' : 'Ligou para você'}, {hora(local, m.quando)}</small></span>
              <button className="cid-b" title="Ligar" aria-label={`Ligar para ${c.nome}`} disabled={!pode || !!bloqueios[c.uid]?.voz} onClick={() => onLigar({ uid: c.uid, nome: c.nome, numero: c.numero })}><Traco d={FONE} /></button></li>
          ))}
        </ul>
      ) : <p className="cid-nota">Nenhuma ligação sem resposta.</p>}
    </>
  );
}

function NovoContato({ cel, online, voz, cheio, onConversa, onLigar }: { cel: Celular; online: boolean; voz: boolean; cheio: boolean; onConversa: (a: Alvo) => void; onLigar: (a: Alvo) => void }) {
  const [numero, setNumero] = useState('');
  const [achado, setAchado] = useState<Alvo | null>(null);
  const [nome, setNome] = useState('');
  const [busca, setBusca] = useState(false);
  const [erro, setErro] = useState('');
  const procurar = async (e: FormEvent) => {
    e.preventDefault();
    if (numero.length < DIGITOS || busca) return;
    setErro(''); setAchado(null);
    if (numero === cel.eu?.numero) return setErro('Este é o seu número.');
    setBusca(true);
    try {
      const a = await cel.procurar(numero);
      if (a) { setAchado(a); setNome(cel.agenda[a.uid]?.nome || a.nome); } else setErro('Ninguém tem este número. Confira e tente de novo.');
    } catch (x) { setErro((x as Error).message); }
    setBusca(false);
  };
  const salvo = achado && cel.agenda[achado.uid], mudou = achado && (!salvo || salvo.numero !== achado.numero || salvo.nome !== nome.trim());
  return (
    <>
      <form className="cid-cel-form" onSubmit={procurar}>
        <label htmlFor="cid-cel-n">Número do passaporte</label>
        <div><input id="cid-cel-n" inputMode="numeric" autoComplete="off" placeholder="1234-5678" value={fmtNumero(numero)} disabled={!online} onChange={e => { setNumero(soNumero(e.target.value)); setErro(''); setAchado(null); }} />
          <button className="cid-b cheio" disabled={!online || busca || numero.length < DIGITOS}>{busca ? 'Procurando…' : 'Procurar'}</button></div>
        {erro && <p className="cid-ficha-erro" role="alert">{erro}</p>}
      </form>
      {achado && (
        <form className="cid-cel-form cid-cel-achado" onSubmit={e => { e.preventDefault(); cel.salvar({ ...achado, nome }); sfx('score'); }}>
          <p role="status">Este número é de <b>{achado.nome}</b>.</p>
          <label htmlFor="cid-cel-nome">Salvar como</label>
          <div><input id="cid-cel-nome" value={nome} maxLength={24} autoComplete="off" onChange={e => setNome(e.target.value)} />
            <button className="cid-b cheio" disabled={!mudou || !nome.trim() || (cheio && !salvo)}>{!mudou ? 'Salvo' : cheio && !salvo ? 'Agenda cheia' : 'Salvar'}</button></div>
          <div className="cid-ficha-b"><button type="button" className="cid-b" onClick={() => onConversa({ ...achado, nome: salvo?.nome || achado.nome })}>Mensagem</button><button type="button" className="cid-b" disabled={!voz} onClick={() => onLigar({ ...achado, nome: salvo?.nome || achado.nome })}>Ligar</button></div>
        </form>
      )}
    </>
  );
}

function TelaConversa({ local, cel, chat, voz, online, emLigacao, alvo, bloqueio, onLigar, onOpcoes, onVoltar }: {
  local: Local; cel: Celular; chat: boolean; voz: boolean; online: boolean; emLigacao: boolean; alvo: Alvo; bloqueio?: Bloqueio; onLigar: (a: Alvo) => void; onOpcoes: (p: { uid: string; apelido: string }) => void; onVoltar: () => void;
}) {
  const conv = cel.conversas.find(c => c.uid === alvo.uid), salvo = cel.agenda[alvo.uid], eu = cel.eu?.uid;
  const a: Alvo = { uid: alvo.uid, nome: salvo?.nome || conv?.nome || alvo.nome, numero: salvo?.numero || alvo.numero };
  const [texto, setTexto] = useState('');
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState('');
  const [mais, setMais] = useState(false);
  const [nome, setNome] = useState(a.nome);
  const [certeza, setCerteza] = useState(false);
  const fim = useRef<HTMLOListElement>(null), campo = useRef<HTMLInputElement>(null);
  const msgs = conv?.mensagens || [], ultima = msgs[msgs.length - 1]?.id;
  useEffect(() => { fim.current?.scrollTo({ top: 1e6 }); }, [ultima, mais]);
  useEffect(() => { if (conv?.novas) cel.ler(conv); }, [conv, cel]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t || indo) return;
    setIndo(true); setErro('');
    try { await cel.enviar(a, 'texto', t); setTexto(''); sfx('move'); } catch (x) { setErro((x as Error).message); }
    setIndo(false);
    campo.current?.focus();
  };
  const apagar = async () => {
    if (!certeza) return setCerteza(true);
    setIndo(true);
    try { await cel.apagar(a.uid); onVoltar(); } catch (x) { setErro((x as Error).message); setIndo(false); setCerteza(false); }
  };
  const trava = !online ? 'Entre com sua conta para escrever' : bloqueio?.chat ? 'Você bloqueou o chat desta pessoa' : !chat ? 'O chat está desligado agora' : '';
  return (
    <section className="cid-app cid-cel conversa" aria-label={`Conversa com ${a.nome}`}>
      <div className="cid-gaveta-topo">
        <h2>{a.nome}<small>{fmtNumero(a.numero)}</small></h2>
        <button className="cid-b cheio" title="Ligar" aria-label={`Ligar para ${a.nome}`} disabled={!online || !voz || emLigacao || !!bloqueio?.voz} onClick={() => onLigar(a)}><Traco d={FONE} /></button>
      </div>
      <div className="cid-ficha-b">
        {!salvo && <button className="cid-b" onClick={() => { cel.salvar(a); setNome(a.nome); sfx('score'); }}>Salvar contato</button>}
        <button className="cid-b" aria-expanded={mais} onClick={() => { setMais(!mais); setCerteza(false); }}>{salvo ? 'Editar contato' : 'Mais'}</button>
        <button className="cid-b" onClick={() => onOpcoes({ uid: a.uid, apelido: a.nome })}>Bloquear ou denunciar</button>
      </div>
      {mais && (
        <div className="cid-cel-mais">
          {salvo && (
            <form className="cid-cel-form" onSubmit={e => { e.preventDefault(); cel.salvar({ ...a, nome }); setMais(false); sfx('tick'); }}>
              <label htmlFor="cid-cel-ed">Nome do contato</label>
              <div><input id="cid-cel-ed" value={nome} maxLength={24} autoComplete="off" onChange={e => setNome(e.target.value)} /><button className="cid-b cheio" disabled={!nome.trim() || nome.trim() === salvo.nome}>Salvar</button></div>
            </form>
          )}
          <div className="cid-ficha-b">
            {salvo && <button className="cid-b perigo" onClick={() => { cel.remover(a.uid); setMais(false); }}>Remover contato</button>}
            {msgs.length > 0 && <button className="cid-b perigo" disabled={indo} onClick={apagar}>{certeza ? 'Apagar de vez' : 'Apagar conversa'}</button>}
          </div>
          {certeza && <p className="cid-nota">Apaga as mensagens só do seu celular. A outra pessoa continua com as dela.</p>}
        </div>
      )}
      <ol ref={fim} className="cid-cel-msgs" aria-live="polite">
        {msgs.map(m => <li key={m.id} className={(m.de === eu ? 'eu' : '') + (m.tipo === 'perdida' ? ' perdida' : '')}>{m.tipo === 'perdida' ? resumo(m, eu || '') : m.texto}<time>{hora(local, m.quando)}</time></li>)}
        {!msgs.length && <li className="vazio">Mande a primeira mensagem. Se {a.nome} não estiver na cidade, ela aparece quando a pessoa voltar.</li>}
      </ol>
      {erro && <p className="cid-ficha-erro" role="alert">{erro}</p>}
      <form className="cid-cel-form" onSubmit={enviar}>
        <div><input ref={campo} value={texto} maxLength={MAX_MENSAGEM} autoComplete="off" enterKeyHint="send" disabled={!!trava} placeholder={trava || 'Mensagem'} aria-label="Mensagem" onChange={e => setTexto(e.target.value)} />
          <button className="cid-b cheio" disabled={!!trava || indo || !texto.trim()}>{indo ? 'Enviando…' : 'Enviar'}</button></div>
      </form>
    </section>
  );
}

const SITUACAO: Record<Chamada['estado'], string> = { chamando: 'Chamando…', tocando: 'está ligando para você', conectando: 'Conectando…', falando: 'Em ligação' };
const duracao = (desde: number) => { const s = Math.max(0, Math.floor((Date.now() - desde) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** Toque de quem recebe (menos no silencioso); para quem liga, um sinal discreto. */
function useToque(estado: Chamada['estado'], silencioso: boolean) {
  useEffect(() => {
    const som = estado === 'tocando' ? (silencioso ? '' : 'score') : estado === 'chamando' ? 'chip' : '';
    if (!som) return;
    sfx(som);
    const j = setInterval(() => sfx(som), estado === 'tocando' ? 1600 : 2600);
    return () => clearInterval(j);
  }, [estado, silencioso]);
}
type PropsLigacao = Aparelho & { c: Chamada; silencioso: boolean };
const BotoesLigacao = ({ c, atender, desligar, mudo }: Omit<PropsLigacao, 'silencioso'>) => (
  <div>
    {c.estado === 'tocando' && <button className="cid-b atende" onClick={atender}>Atender</button>}
    {c.estado === 'falando' && <button className="cid-b" aria-pressed={c.mudo} onClick={mudo}>{c.mudo ? 'Ligar microfone' : 'Ficar mudo'}</button>}
    <button className="cid-b desliga" onClick={desligar}>{c.estado === 'tocando' ? 'Recusar' : c.estado === 'chamando' ? 'Cancelar' : 'Desligar'}</button>
  </div>
);

/** Ligação na tela do celular. */
function TelaLigacao({ c, silencioso, ...b }: PropsLigacao) {
  useTique(1000); useToque(c.estado, silencioso);
  return (
    <section className={'cid-chamada ' + c.estado} role={c.estado === 'tocando' ? 'alertdialog' : undefined} aria-label={`Ligação: ${c.com.nome}`}>
      <span className="cid-chamada-foto" aria-hidden="true">{c.com.nome.charAt(0).toUpperCase()}</span>
      <h2>{c.com.nome}</h2>
      <p role="status">{SITUACAO[c.estado]}</p>
      {c.estado === 'falando' ? <time aria-hidden="true">{duracao(c.desde)}</time> : <small>{fmtNumero(c.com.numero)}</small>}
      <BotoesLigacao c={c} {...b} />
    </section>
  );
}

/** Ligação em andamento com o celular guardado: fica por cima de tudo. */
export function CartaoLigacao({ c, silencioso, ...b }: PropsLigacao) {
  useTique(1000); useToque(c.estado, silencioso);
  return (
    <section className={'cid-ligacao ' + c.estado} role={c.estado === 'tocando' ? 'alertdialog' : 'status'} aria-label={`Ligação: ${c.com.nome}`}>
      <p><b>{c.com.nome}</b> <span>{SITUACAO[c.estado]}</span>{c.estado === 'falando' && <time aria-hidden="true"> {duracao(c.desde)}</time>}</p>
      <BotoesLigacao c={c} {...b} />
    </section>
  );
}
