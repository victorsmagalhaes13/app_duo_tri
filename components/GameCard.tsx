import type { CSSProperties } from 'react';
import type { Game, GameRecord } from '@/lib/games';
import { GameArt } from './GameArt';
import { ArrowIcon, TrophyIcon, UsersIcon } from './Icons';

type Props = {
  game: Game;
  record: GameRecord;
  lastPlayed: boolean;
  index: number;
};

export function GameCard({ game, record, lastPlayed, index }: Props) {
  return (
    <a
      className="game"
      href={game.href}
      style={{ '--accent': game.accent, animationDelay: `${Math.min(index, 12) * 35}ms` } as CSSProperties}
    >
      <div className="game-art">
        {lastPlayed && <span className="badge">Último jogado</span>}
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
