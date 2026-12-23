import React from 'react';
import { Link } from 'react-router-dom';
import { useArcade } from './ArcadeContext';
import Icon from './icons';

type Props = {
  title: string;
  children: React.ReactNode;
  color?: string;
  icon?: React.ReactNode;
};

export default function GameLayout({ title, children, color = '#38ff9c', icon }: Props) {
  const { crtEnabled, toggleCrt, muted, toggleMute } = useArcade();

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
      : '56, 255, 156';
  };

  return (
    <div
      className="game-layout"
      style={
        {
          '--game-accent': color,
          '--game-accent-rgb': hexToRgb(color),
          '--accent': color,
          '--accent-glow': `${color}44`,
        } as React.CSSProperties
      }
    >
      <header className="game-header">
        <Link to="/" className="back-button" aria-label="Back to home">
          <span className="back-icon">◀</span>
          <span className="back-text">ARCADE</span>
        </Link>

        <h1 className="game-title">
          {icon && <span className="game-title-icon">{icon}</span>}
          <span className="game-title-text">{title}</span>
        </h1>

        <div className="game-header-controls">
          <button
            type="button"
            onClick={toggleCrt}
            className={`btn-icon btn-icon-sm ${crtEnabled ? 'is-active' : ''}`}
            aria-label={crtEnabled ? 'Disable CRT scanlines' : 'Enable CRT scanlines'}
            aria-pressed={crtEnabled}
            title={crtEnabled ? 'CRT FX: ON' : 'CRT FX: OFF'}
          >
            <Icon name="crt" size={16} />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="btn-icon btn-icon-sm"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Audio: OFF' : 'Audio: ON'}
          >
            <Icon name={muted ? 'volumeX' : 'volume'} size={16} />
          </button>
        </div>
      </header>

      <main className="game-content">
        <div className="crt-screen-frame">{children}</div>
      </main>
    </div>
  );
}
