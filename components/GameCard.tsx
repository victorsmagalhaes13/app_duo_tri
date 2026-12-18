import type { CSSProperties } from 'react';
import type { Game, GameRecord } from '@/lib/games';
import { GameArt } from './GameArt';
import { ArrowIcon, FlameIcon, SparkIcon, TrophyIcon, UsersIcon } from './Icons';

type Props = {
  game: Game;
  record: GameRecord;
  lastPlayed: boolean;
  /** jogo lançado mais recentemente */
  isNew?: boolean;
  /** jogo mais jogado */
  isTop?: boolean;
  index: number;
  /** marcado como 18+ no painel admin */
  isAdulto?: boolean;
};

export function GameCard({ game, record, lastPlayed, isNew, isTop, index, isAdulto }: Props) {
  const highlight = isTop ? 'top' : isNew ? 'new' : undefined;
  return (
    <a
      className="game"
      data-destaque={highlight}
      href={game.href}
      style={{ '--accent': game.accent, animationDelay: `${Math.min(index, 12) * 35}ms` } as CSSProperties}
    >
      <div className="game-art">
        {(isNew || isTop || lastPlayed || isAdulto) && (
          <div className="badges">
            {isAdulto && <span className="badge adulto" title="Para maiores de 18 anos">18+</span>}
            {isTop && <span className="badge top"><FlameIcon size={12} /> Mais jogado</span>}
            {isNew && <span className="badge new"><SparkIcon size={12} /> Novo</span>}
            {lastPlayed && <span className="badge">Último jogado</span>}
          </div>
        )}
        <GameArt game={game} />
      </div>
      <div className="game-body">
        <div className="game-head">
          <h3>{game.name}</h3>
          <span className="tag">{game.tag}</span>
        </div>
        <p>{game.desc}</p>
        <div className="game-meta">
          {record ? (
            <span className="meta-item rec">
              <TrophyIcon size={14} /> {record[0]} <b>{record[1]}</b>
            </span>
          ) : (
            <span className="meta-item">
              <UsersIcon size={14} /> {game.players}
            </span>
          )}
          <span className="play">
            Jogar <ArrowIcon size={14} />
          </span>
        </div>
      </div>
    </a>
  );
}
