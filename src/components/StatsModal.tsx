import React, { useEffect } from 'react';
import { GameStats } from '../utils/stats';

type Props = {
  open: boolean;
  onClose: () => void;
  gameName: string;
  stats: GameStats;
};

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function StatsModal({ open, onClose, gameName, stats }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const winRate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
  const dist = stats.wordleDistribution;
  const maxDist = dist ? Math.max(...dist, 1) : 1;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${gameName} statistics`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal crt-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="crt-modal-header">
          <h2>{`${gameName} // STATS`}</h2>
        </div>

        <div className="stats-grid">
          <StatBox label="PLAYED" value={stats.played} />
          <StatBox label="WIN RATE" value={`${winRate}%`} />
          <StatBox label="STREAK" value={stats.currentStreak} />
          <StatBox label="BEST STRK" value={stats.maxStreak} />
          {typeof stats.bestScore === 'number' && stats.bestScore > 0 && (
            <StatBox label="HI-SCORE" value={stats.bestScore.toLocaleString()} />
          )}
          {typeof stats.bestTime === 'number' && stats.bestTime > 0 && (
            <StatBox label="BEST TIME" value={formatDuration(stats.bestTime)} />
          )}
        </div>

        {dist && (
          <div className="wordle-dist">
            <h4 className="crt-section-label">GUESS DISTRIBUTION</h4>
            <div className="wordle-dist-bars">
              {dist.map((count, i) => (
                <div key={i} className="wordle-dist-row">
                  <span className="wordle-dist-num">{i + 1}</span>
                  <div className="wordle-dist-track">
                    <div
                      className="wordle-dist-fill"
                      style={{ width: `${Math.max(count > 0 ? 12 : 4, (count / maxDist) * 100)}%` }}
                    >
                      <span>{count}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
          <button onClick={onClose} className="btn-primary">
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-box-card">
      <div className="stat-box-val">{value}</div>
      <div className="stat-box-lbl">{label}</div>
    </div>
  );
}
