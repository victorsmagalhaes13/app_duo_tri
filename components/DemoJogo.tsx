'use client';

import { useEffect, useRef, useState } from 'react';
import type { Game } from '@/lib/games';
import { GameArt } from './GameArt';

/** Telinha da faixa "Mistério revelado": o próprio jogo lançado rodando com a IA jogando (`<href>?demo=1`, ver
 *  Salao.demo em public/shared/salao.js), sem som, sem gravar nada e sem aceitar toque. Só para jogos com
 *  `demo: true` em GAMES; nos outros (ou com "reduzir movimento"), fica a arte do card. A arte também cobre a
 *  telinha até a página do jogo carregar, e o jogo só é carregado quando a faixa aparece na tela.
 *  Mouse sobre o bloco (o card inteiro): a demonstração pausa e some, mostrando a capa do jogo; tirou o mouse,
 *  ela volta a rodar de onde parou. */
export function DemoJogo({ game }: { game: Game }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [carregar, setCarregar] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [parado, setParado] = useState(false);

  useEffect(() => {
    setPronto(false);
    const el = ref.current;
    if (!game.demo || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setCarregar(true); io.disconnect(); }
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [game.demo, game.id]);

  // Pausa com o mouse sobre o bloco (o card que contém a telinha).
  useEffect(() => {
    const bloco = ref.current?.closest('.misterio') ?? ref.current;
    if (!bloco || !carregar) return;
    const entra = () => setParado(true);
    const sai = () => setParado(false);
    bloco.addEventListener('mouseenter', entra);
    bloco.addEventListener('mouseleave', sai);
    return () => { bloco.removeEventListener('mouseenter', entra); bloco.removeEventListener('mouseleave', sai); };
  }, [carregar]);

  useEffect(() => {
    if (!pronto) return;
    frame.current?.contentWindow?.postMessage({ salaoDemo: parado ? 'pausar' : 'continuar' }, window.location.origin);
  }, [parado, pronto]);

  // No fragmento (#), não na query: o redirecionamento /x.html → /x do site publicado (vercel.json) pode perder a query,
  // e a página abriria como jogo normal, com o aviso 18+.
  const src = game.href.split('#')[0] + '#demo=1';

  // Só mostra a telinha se a página entrou mesmo no modo demo (Salao.demo); senão fica a capa (nunca o aviso 18+
  // ou o menu de um jogo comum, por exemplo com um salao.js antigo em cache).
  const carregou = () => {
    setTimeout(() => {
      let ok = false;
      try {
        const w = frame.current?.contentWindow as (Window & { Salao?: { demo?: boolean } }) | null | undefined;
        ok = !!w?.Salao?.demo && !w.document.getElementById('duotri-adulto');
      } catch { ok = false; }
      if (ok) setPronto(true);
      else setCarregar(false);
    }, 600);
  };

  return (
    <div ref={ref} className={'misterio-demo' + (game.demo ? ' com-demo' : '') + (pronto ? ' pronto' : '') + (parado ? ' parado' : '')}>
      <GameArt game={game} className="misterio-arte" />
      {carregar && (
        <iframe
          ref={frame}
          src={src}
          title={`Demonstração de ${game.name}`}
          tabIndex={-1}
          aria-hidden="true"
          onLoad={carregou}
        />
      )}
      {pronto && (
        <span className="misterio-ia" aria-hidden="true">
          <i /> IA jogando
        </span>
      )}
    </div>
  );
}
