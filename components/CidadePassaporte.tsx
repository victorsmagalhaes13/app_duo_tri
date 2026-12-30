'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Avatar } from '@/lib/cidade/avatar';
import { fmtNumero } from '@/lib/cidade/celular';
import { JOGOS_DIA, fmtMoedas, pedagioPago, type Carteira } from '@/lib/cidade/convivencia';
import { Vitrine } from '@/lib/cidade/mundo';
import { CloseIcon } from './Icons';

/* Miolim City — passaporte: um livrinho que abre e fecha na tela. Na primeira página, quem é a pessoa; na outra, o dia dela
   na cidade, com o carimbo do pedágio do patinete. O pagamento fica na carteira (lib/cidade/convivencia.ts). */

/** Tempo de virar a capa e guardar (as transições de .cid-pass, em cidade.css). */
const FECHA_MS = 620;
const data = (ms: number) => new Date(ms).toLocaleDateString('pt-BR');

export function PainelPassaporte({ T, aberto, onGuardado, avatar, apelido, numero, categoria, criado, online, carteira, patinetes, preco, onFechar }: {
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  T: any;
  /** false = sendo fechado: a capa volta e `onGuardado` avisa que já pode sair da página. */
  aberto: boolean; onGuardado: () => void;
  avatar: Avatar; apelido: string; numero: string | null; categoria: string; criado: number | null; online: boolean;
  carteira: Carteira; patinetes: boolean; preco: number; onFechar: () => void;
}) {
  const livro = useRef<HTMLElement>(null), foto = useRef<HTMLDivElement>(null), guardado = useRef(onGuardado);
  guardado.current = onGuardado;
  // Nasce fechado e abre em seguida; fechar no meio volta dali mesmo.
  const [pronto, setPronto] = useState(false);
  useLayoutEffect(() => { void livro.current?.offsetWidth; setPronto(true); }, []);
  useEffect(() => {
    if (aberto) return;
    const t = setTimeout(() => guardado.current(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : FECHA_MS);
    return () => clearTimeout(t);
  }, [aberto]);
  useEffect(() => {
    let v: Vitrine;
    try { v = new Vitrine(T, foto.current!); } catch { return; /* sem outro contexto 3D: fica sem foto */ }
    v.mostrar(avatar); v.foco(true);
    return () => v.fim();
  }, [T, avatar]);

  const pago = pedagioPago(carteira);
  return (
    <section ref={livro} className={'cid-pass' + (pronto && aberto ? ' aberto' : '')} role="dialog" aria-label="Passaporte" aria-hidden={!aberto}>
      <div className="cid-pass-folha">
        <div className="cid-pass-pag">
          <h2>Passaporte</h2>
          <div className="cid-pass-id">
            <div className="cid-pass-foto" ref={foto} role="img" aria-label="Foto do seu avatar" />
            <dl>
              <div><dt>Nome</dt><dd>{apelido}</dd></div>
              <div><dt>Categoria</dt><dd>{categoria}</dd></div>
              {criado ? <div><dt>Conta criada em</dt><dd>{data(criado)}</dd></div> : null}
            </dl>
          </div>
          <dl><div><dt>Número</dt><dd className={numero ? 'cid-pass-num' : ''}>{numero ? fmtNumero(numero) : online ? <>Ainda não gerado. <a href="perfil">Gerar no perfil</a></> : 'Entre com a sua conta para ver o número.'}</dd></div></dl>
        </div>
        <div className="cid-pass-capa" aria-hidden="true">
          <strong>Miolim City</strong>
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="40" strokeWidth="1.2" /><path d="M20 70V48h13v22M33 70V32l11-8 11 8v38M55 70V42h12v28M67 70V54h13v16M14 70h72M40 40h8M40 50h8M40 60h8" /></svg>
          <span>Passaporte</span>
        </div>
      </div>
      <div className="cid-pass-pag">
        <div className="cid-pass-topo"><h2>Hoje na cidade</h2><button className="cid-b" onClick={onFechar} aria-label="Fechar passaporte"><CloseIcon size={16} /></button></div>
        <div className="cid-pass-pedagio">
          <h3>Pedágio do patinete</h3>
          {pago ? (
            <>
              <p className="cid-carimbo"><b>Pedágio pago</b><span>{data(pago.em)}, {new Date(pago.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></p>
              <p>Você pagou {fmtMoedas(pago.valor)}. Devolva e pegue patinetes à vontade até o fim do dia.</p>
            </>
          ) : (
            <p className="cid-pass-vago">{!patinetes ? 'Os patinetes estão fora de serviço agora.' : preco ? `Ainda não pago hoje. Custa ${fmtMoedas(preco)}, uma vez por dia, ao pegar um patinete.` : 'Os patinetes estão gratuitos agora.'}</p>
          )}
        </div>
        <dl className="cid-pass-linhas">
          <div><dt>Saldo</dt><dd>{fmtMoedas(carteira.saldo)}</dd></div>
          <div><dt>Jogos que renderam miocoins</dt><dd>{carteira.jogos} de {JOGOS_DIA}</dd></div>
          <div><dt>Celular</dt><dd>{carteira.celular ? 'Tem' : 'Não tem'}</dd></div>
        </dl>
      </div>
    </section>
  );
}
