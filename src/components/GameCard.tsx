import React from 'react';
import { Link } from 'react-router-dom';
import GamePreview from './GamePreview';
import { GameId } from '../utils/stats';

type Props = {
  id?: GameId;
  title: string;
  description: string;
  category?: string;
  meta?: string;
  icon: React.ReactNode;
  to: string;
  color: string;
};

export default function GameCard({
  id,
  title,
  description,
  category,
  meta,
  icon,
  to,
  color,
}: Props) {
  return (
    <Link
      to={to}
      className="game-card"
      style={
        {
          '--card-accent': color,
          '--card-glow': `${color}36`,
        } as React.CSSProperties
      }
    >
      <div className="game-card-top">
        <div className="game-card-icon">{icon}</div>
        {category && <span className="game-card-category">{category}</span>}
      </div>
      {id && <GamePreview gameId={id} color={color} />}
      <div className="game-card-content">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="game-card-meta">
        <span>{meta || 'READY TO PLAY'}</span>
        <span className="game-card-play">PLAY ▶</span>
      </div>
    </Link>
  );
}
