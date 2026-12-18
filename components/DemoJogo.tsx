'use client';

import { useEffect, useRef, useState } from 'react';
import type { Game } from '@/lib/games';
import { GameArt } from './GameArt';

/** Telinha da faixa "Mistério revelado": o próprio jogo lançado rodando com a IA jogando (`<href>?demo=1`, ver
 *  Salao.demo em public/shared/salao.js), sem som, sem gravar nada e sem aceitar toque. Só para jogos com
 *  `demo: true` em GAMES; nos outros (ou com "reduzir movimento"), fica a arte do card. A arte também cobre a
 *  telinha até a página do jogo carregar, e o jogo só é carregado quando a faixa aparece na tela. */
export function DemoJogo({ game }: { game: Game }) {
  const ref = useRef<HTMLDivElement>(null);
  const [carregar, setCarregar] = useState(false);
  const [pronto, setPronto] = useState(false);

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

  const src = game.href + (game.href.includes('?') ? '&' : '?') + 'demo=1';

  return (
    <div ref={ref} className={'misterio-demo' + (game.demo ? ' com-demo' : '') + (pronto ? ' pronto' : '')}>
      <GameArt game={game} className="misterio-arte" />
      {carregar && (
        <iframe
          src={src}
          title={`Demonstração de ${game.name}`}
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => setTimeout(() => setPronto(true), 600)}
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
