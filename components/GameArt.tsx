import { memo } from 'react';
import ART from '@/lib/art';
import type { Game } from '@/lib/games';

/** Arte SVG do jogo (gerada a partir de strings estáticas em lib/art.js). */
export const GameArt = memo(function GameArt({ game, className }: { game: Game; className?: string }) {
  const draw = ART[game.art || game.id];
  return (
    <div
      className={'art ' + (className || '')}
      style={{ background: game.bg }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: draw ? draw() : '' }}
    />
  );
});
