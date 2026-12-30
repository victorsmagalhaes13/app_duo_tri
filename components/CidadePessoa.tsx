'use client';

import { useState, type FormEvent } from 'react';
import { MAX_DETALHE, MIN_DETALHE_OUTRO, TIPOS_DENUNCIA, nomeCanais, type Bloqueio, type Canais, type TipoDenuncia } from '@/lib/cidade/contato';
import type { Pessoa } from '@/lib/cidade/rede';
import { CloseIcon } from './Icons';

/* Miolim City: contato com outra pessoa (pedido, resposta, bloqueio e denúncia). As regras de quem ouve quem ficam em lib/cidade/rede.ts. */

const NADA: Canais = { chat: false, voz: false };
const algum = (c: Canais) => c.chat || c.voz;
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Situação da pessoa em poucas palavras. */
export function situacao(p: Pessoa, b?: Bloqueio): string {
  if (p.estado === 'conectando') return 'Conectando…';
  if (p.estado === 'falhou') return 'A rede não permitiu conectar vocês dois';
  const l = [
    algum(p.contato) ? `Contato por ${nomeCanais(p.contato)}` : '',
    b ? `${maiuscula(nomeCanais(b))} ${b.chat && b.voz ? 'bloqueados' : b.chat ? 'bloqueado' : 'bloqueada'}` : '',
    p.pedi ? 'Esperando a resposta…' : p.espera ? 'Não aceitou agora' : '',
  ].filter(Boolean);
  return l.join(' · ') || (p.perto ? 'Perto de você' : 'Longe');
}
const rotuloPedir = (p: Pessoa) => (algum(p.contato) ? `Pedir ${nomeCanais(p.pedivel)}` : 'Pedir contato');

export type AcoesPessoa = { pedir: (uid: string) => void; responder: (uid: string, c: Canais) => void; abrir: (p: { uid: string; apelido: string }) => void };

/** Botão de pedir contato, quando dá para pedir. */
export function BotaoPedir({ p, pedir, tecla }: { p: Pessoa; pedir: (uid: string) => void; tecla?: boolean }) {
  if (p.estado !== 'ligado' || !algum(p.pedivel) || p.pediu) return null;
  return <button className="cid-b cheio" disabled={!p.perto || p.pedi || p.espera} title={p.perto ? undefined : 'Chegue mais perto para pedir contato'} onClick={() => pedir(p.uid)}>{rotuloPedir(p)}{tecla && <> <kbd className="kbd" data-k="contato">C</kbd></>}</button>;
}

function Respostas({ p, responder }: { p: Pessoa; responder: AcoesPessoa['responder'] }) {
  const c = p.pediu!;
  return (
    <>
      {c.chat && c.voz ? (
        <>
          <button className="cid-b cheio" onClick={() => responder(p.uid, c)}>Chat e voz</button>
          <button className="cid-b" onClick={() => responder(p.uid, { chat: true, voz: false })}>Só chat</button>
          <button className="cid-b" onClick={() => responder(p.uid, { chat: false, voz: true })}>Só voz</button>
        </>
      ) : <button className="cid-b cheio" onClick={() => responder(p.uid, c)}>Aceitar {nomeCanais(c)}</button>}
      <button className="cid-b" onClick={() => responder(p.uid, NADA)}>Recusar</button>
    </>
  );
}

/** Aviso no alto da tela: quem pediu contato ou, sem pedidos, a pessoa mais próxima. */
export function AvisoPessoa({ pessoas, bloqueios, soPedidos, acoes }: { pessoas: Pessoa[]; bloqueios: Record<string, Bloqueio>; soPedidos: boolean; acoes: AcoesPessoa }) {
  const pedidos = pessoas.filter(p => p.pediu && algum(p.pediu)), q = pedidos[0];
  if (q) return (
    <section className="cid-contato pedido" role="status" key={q.uid}>
      <p><b>{q.apelido}</b> quer conversar por {nomeCanais(q.pediu!)}{pedidos.length > 1 && <small> e mais {pedidos.length - 1} {pedidos.length === 2 ? 'pedido' : 'pedidos'}</small>}</p>
      <span><Respostas p={q} responder={acoes.responder} /><button className="cid-b" onClick={() => acoes.abrir(q)}>Opções</button></span>
    </section>
  );
  const p = soPedidos ? null : pessoas.find(x => x.foco);
  if (!p) return null;
  return (
    <section className="cid-contato" aria-label={`${p.apelido} está perto`}>
      <p><b>{p.apelido}</b> <small>{situacao(p, bloqueios[p.uid])}</small></p>
      <span><BotaoPedir p={p} pedir={acoes.pedir} tecla /><button className="cid-b" onClick={() => acoes.abrir(p)}>Opções</button></span>
    </section>
  );
}

/** Ficha da pessoa: contato, bloqueio e denúncia. Continua valendo depois que ela sai da cidade (`p` ausente). */
export function FichaPessoa({ alvo, p, bloqueio, online, acoes, onEncerrar, onBloquear, onDenunciar, onFechar }: {
  alvo: { uid: string; apelido: string }; p?: Pessoa; bloqueio?: Bloqueio; online: boolean; acoes: AcoesPessoa;
  onEncerrar: () => void; onBloquear: (c: Canais) => void; onDenunciar: (tipo: TipoDenuncia, detalhe: string) => Promise<void>; onFechar: () => void;
}) {
  const b = bloqueio || NADA;
  const [abriu, setAbriu] = useState(false);
  const [tipo, setTipo] = useState<TipoDenuncia | ''>('');
  const [detalhe, setDetalhe] = useState('');
  const [junto, setJunto] = useState(true);
  const [envio, setEnvio] = useState<'' | 'indo' | 'ok'>('');
  const [erro, setErro] = useState('');
  const falta = tipo === 'outro' && detalhe.trim().length < MIN_DETALHE_OUTRO;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!tipo || falta || envio) return;
    setEnvio('indo'); setErro('');
    // O bloqueio não depende do servidor: vale na hora, mesmo que o envio falhe.
    if (junto) onBloquear({ chat: true, voz: true });
    try { await onDenunciar(tipo, detalhe); setEnvio('ok'); }
    catch (x) { setErro((x as Error).message); setEnvio(''); }
  };
  const linha = (k: 'chat' | 'voz', nome: string) => (
    <li><span><b>{nome}</b><small>{b[k] ? (k === 'chat' ? 'Bloqueado' : 'Bloqueada') : k === 'chat' ? 'Mensagens de texto' : 'Microfone'}</small></span>
      <button className="cid-b" aria-label={`${b[k] ? 'Desbloquear' : 'Bloquear'} ${nome.toLowerCase()}`} onClick={() => onBloquear({ chat: b.chat, voz: b.voz, [k]: !b[k] })}>{b[k] ? 'Desbloquear' : 'Bloquear'}</button></li>
  );
  return (
    <aside className="cid-gaveta cid-ficha" aria-label={`Opções de ${alvo.apelido}`}>
      <div className="cid-gaveta-topo"><h2>{alvo.apelido}</h2><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <p className="cid-ficha-sit" role="status">{p ? situacao(p, bloqueio) : 'Não está na sua sala agora'}</p>
      {p && (p.pediu && algum(p.pediu) ? (
        <><p>Pediu para conversar por {nomeCanais(p.pediu)}. O que você aceita?</p><div className="cid-ficha-b"><Respostas p={p} responder={acoes.responder} /></div></>
      ) : (
        <div className="cid-ficha-b">
          <BotaoPedir p={p} pedir={acoes.pedir} />
          {algum(p.contato) && <button className="cid-b" onClick={onEncerrar}>Encerrar contato</button>}
        </div>
      ))}

      <h3>Bloquear</h3>
      <ul className="cid-gente">{linha('chat', 'Chat')}{linha('voz', 'Voz')}</ul>
      {!b.chat && !b.voz && <button className="cid-b cid-ficha-larga" onClick={() => onBloquear({ chat: true, voz: true })}>Bloquear chat e voz</button>}
      <p className="cid-nota">Com o bloqueio, a conversa acaba e os pedidos dessa pessoa não aparecem mais. No celular, bloquear o chat esconde as mensagens dela, e bloquear a voz, as ligações. Ela não é avisada do bloqueio.</p>

      <h3>Denunciar</h3>
      {envio === 'ok' ? <p className="cid-ficha-ok" role="status">Denúncia enviada. A equipe do Miolim vai analisar.</p>
        : !online ? <p className="cid-nota">Entre no site com sua conta para denunciar.</p>
        : !abriu ? <button className="cid-b cid-ficha-larga perigo" onClick={() => setAbriu(true)}>Denunciar {alvo.apelido}</button> : (
          <form onSubmit={enviar}>
            <fieldset><legend>O que aconteceu?</legend>
              {TIPOS_DENUNCIA.map(([id, nome]) => <label key={id}><input type="radio" name="tipo" value={id} checked={tipo === id} onChange={() => setTipo(id)} />{nome}</label>)}
            </fieldset>
            <label className="cid-ficha-txt">{tipo === 'outro' ? 'Conte o que aconteceu' : 'Detalhes (opcional)'}
              <textarea value={detalhe} maxLength={MAX_DETALHE} rows={3} onChange={e => setDetalhe(e.target.value)} />
            </label>
            {!(b.chat && b.voz) && <label><input type="checkbox" checked={junto} onChange={e => setJunto(e.target.checked)} />Bloquear também o chat e a voz</label>}
            {erro && <p className="cid-ficha-erro" role="alert">{erro}</p>}
            <div className="cid-ficha-b">
              <button className="cid-b cheio" disabled={!tipo || falta || envio === 'indo'}>{envio === 'indo' ? 'Enviando…' : 'Enviar denúncia'}</button>
              <button type="button" className="cid-b" onClick={() => setAbriu(false)}>Cancelar</button>
            </div>
            <p className="cid-nota">Só a equipe vê a denúncia, com o seu apelido. A pessoa denunciada não é avisada.</p>
          </form>
        )}
    </aside>
  );
}
