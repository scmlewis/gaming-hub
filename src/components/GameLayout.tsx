import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useArcade } from './ArcadeContext';
import Icon from './icons';

type Props = {
  title: string;
  children: React.ReactNode;
  color?: string;
  icon?: React.ReactNode;
};

const CONTROLS_BY_GAME: Record<string, { desktop: string[]; mobile: string[]; tip: string }> = {
  Tetris: {
    desktop: [
      '← / → : Move',
      '↓ : Soft drop',
      'Space : Hard drop',
      '↑ / X : Rotate CW',
      'Z : Rotate CCW',
      'C : Hold piece',
      'P : Pause',
    ],
    mobile: ['Use touch buttons below the board', 'Tap board to rotate, swipe down to hard drop'],
    tip: 'Clear 4 lines at once for a Tetris bonus and screen shake!',
  },
  Snake: {
    desktop: ['Arrow keys / WASD : Steer', 'Space / P : Pause'],
    mobile: ['Swipe on the board or use the D-pad below'],
    tip: 'Golden diamond fruit (◆) appears every 5 points for +3 bonus!',
  },
  Breakout: {
    desktop: ['← / → or A / D : Move paddle', 'Mouse : Follow pointer', 'Space / P : Pause'],
    mobile: ['Drag left/right anywhere on the CRT board'],
    tip: 'Hit the ball near the paddle edges for sharper bounce angles.',
  },
  Simon: {
    desktop: ['1–4 or Q / W / A / S : Hit pads', 'Space : Start / Restart'],
    mobile: ['Tap each glowing pad in order'],
    tip: 'Strict Mode ends the run immediately on a single mistake.',
  },
  Wordle: {
    desktop: ['A–Z : Type letter', 'Enter : Submit guess', 'Backspace : Delete'],
    mobile: ['Tap the on-screen keyboard'],
    tip: 'Switch between EN, FR, and ES or toggle Daily mode anytime.',
  },
  Sudoku: {
    desktop: ['Click cell + type 1–9 (or 1–6)', 'Backspace / Delete : Clear'],
    mobile: ['Tap a cell, then use the number pad below'],
    tip: 'Clicking a filled digit highlights every matching number on the board.',
  },
  Minesweeper: {
    desktop: ['Left-click : Reveal cell', 'Right-click : Flag mine', 'Middle-click : Chord reveal'],
    mobile: ['Tap to reveal, long-press to flag, or toggle Flag Mode'],
    tip: 'Your first click is always guaranteed safe!',
  },
  '2048': {
    desktop: ['Arrow keys : Slide tiles'],
    mobile: ['Swipe in any direction on the board'],
    tip: 'Use Undo to test moves or Hint for an AI strategy suggestion.',
  },
  Nonogram: {
    desktop: ['Left-click / drag : Fill cell', 'Right-click / drag : Mark ✕'],
    mobile: ['Tap or drag to fill; use Mark mode or long-press for ✕'],
    tip: 'Satisfied row and column clues automatically strike through.',
  },
};

export default function GameLayout({ title, children, color = '#38ff9c', icon }: Props) {
  const { crtEnabled, toggleCrt, muted, toggleMute } = useArcade();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!helpOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [helpOpen]);

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
      : '56, 255, 156';
  };

  const help = CONTROLS_BY_GAME[title];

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
          {help && (
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="btn-icon btn-icon-sm"
              aria-label="Controls and help"
              title="Controls & Help"
            >
              <Icon name="help" size={16} />
            </button>
          )}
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

      {helpOpen && help && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} controls`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpOpen(false);
          }}
        >
          <div
            className="modal crt-modal"
            onMouseDown={(e) => e.stopPropagation()}
            style={{ textAlign: 'left' }}
          >
            <div className="crt-modal-header">
              <h2>{`${title.toUpperCase()} // MANUAL`}</h2>
            </div>
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <h4 className="crt-section-label">DESKTOP CONTROLS</h4>
                <ul
                  style={{
                    listStyle: 'none',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  {help.desktop.map((line) => (
                    <li key={line}>▸ {line}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="crt-section-label">MOBILE / TOUCH</h4>
                <ul
                  style={{
                    listStyle: 'none',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  {help.mobile.map((line) => (
                    <li key={line}>▸ {line}</li>
                  ))}
                </ul>
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  padding: '8px 10px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 4,
                  color: 'var(--accent)',
                }}
              >
                TIP: {help.tip}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" onClick={() => setHelpOpen(false)} className="btn-primary">
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
