import React, { useEffect } from 'react';
import { getAchievements } from '../utils/stats';

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function AchievementsModal({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const achievements = getAchievements();
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Arcade achievements"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal crt-modal achievements-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="crt-modal-header">
          <h2>TROPHY CABINET</h2>
          <span className="crt-badge">
            {unlockedCount}/{achievements.length} UNLOCKED
          </span>
        </div>

        <div className="achievements-grid">
          {achievements.map((a) => (
            <div key={a.id} className={`achievement-card ${a.unlocked ? 'unlocked' : 'locked'}`}>
              <div className="achievement-icon" aria-hidden="true">
                {a.unlocked ? a.icon : '🔒'}
              </div>
              <div className="achievement-info">
                <div className="achievement-title">{a.title}</div>
                <div className="achievement-desc">{a.description}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
          <button onClick={onClose} className="btn-primary">
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
