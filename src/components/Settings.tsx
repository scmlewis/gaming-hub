import React, { useEffect, useRef, useState } from 'react';
import { useArcade } from './ArcadeContext';

type Props = {
  open: boolean;
  onClose: () => void;
  peerHighlight: boolean;
  onTogglePeerHighlight: () => void;
  largeFont: boolean;
  onToggleLargeFont: () => void;
  fixedCellStyle: 'filled' | 'outlined';
  onChangeFixedCellStyle: (style: 'filled' | 'outlined') => void;
  accent: string;
  onChangeAccent: (a: string) => void;
  seed?: string;
  seedInput?: string;
  onSeedInputChange?: (value: string) => void;
  onSeedSubmit?: () => void;
  onShareSeed?: () => void;
  copied?: boolean;
};

const Settings: React.FC<Props> = ({
  open,
  onClose,
  peerHighlight,
  onTogglePeerHighlight,
  largeFont,
  onToggleLargeFont,
  fixedCellStyle,
  onChangeFixedCellStyle,
  accent,
  onChangeAccent,
  seed,
  seedInput,
  onSeedInputChange,
  onSeedSubmit,
  onShareSeed,
  copied,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const { volume, setVolume, crtEnabled, toggleCrt } = useArcade();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function flashStatus(msg: string) {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2600);
  }

  function exportSave() {
    const raw = localStorage.getItem('sudoku-save-v1');
    if (!raw) {
      flashStatus('No saved Sudoku game found.');
      return;
    }
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sudoku-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashStatus('Save exported.');
  }

  function importSave(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = String(e.target?.result ?? '');
        JSON.parse(text);
        localStorage.setItem('sudoku-save-v1', text);
        flashStatus('Save imported. Use Load in-game.');
      } catch {
        flashStatus('Invalid JSON save file.');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal crt-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="crt-modal-header">
          <h2>CONFIG // SUDOKU</h2>
        </div>

        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Accent Section */}
          <div>
            <h4 className="crt-section-label">PHOSPHOR ACCENT</h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn-secondary ${accent === 'blue' ? 'selected' : ''}`}
                onClick={() => onChangeAccent('blue')}
              >
                <span className="theme-swatch theme-swatch-blue" aria-hidden />
                <span>Blue</span>
              </button>
              <button
                type="button"
                className={`btn-secondary ${accent === 'teal' ? 'selected' : ''}`}
                onClick={() => onChangeAccent('teal')}
              >
                <span className="theme-swatch theme-swatch-teal" aria-hidden />
                <span>Teal</span>
              </button>
              <button
                type="button"
                className={`btn-secondary ${accent === 'purple' ? 'selected' : ''}`}
                onClick={() => onChangeAccent('purple')}
              >
                <span className="theme-swatch theme-swatch-purple" aria-hidden />
                <span>Purple</span>
              </button>
            </div>
          </div>

          {/* Display & Sound */}
          <div>
            <h4 className="crt-section-label">CABINET DISPLAY & AUDIO</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={crtEnabled} onChange={toggleCrt} />
                <span>CRT scanlines & phosphor vignette</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ minWidth: 58, fontSize: 13 }}>Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  style={{ flex: 1 }}
                />
                <span style={{ fontSize: 12, minWidth: 34, textAlign: 'right' }}>
                  {Math.round(volume * 100)}%
                </span>
              </label>
            </div>
          </div>

          {/* Gameplay Options */}
          <div>
            <h4 className="crt-section-label">GAMEPLAY</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={peerHighlight} onChange={onTogglePeerHighlight} />
                <span>Enable peer-highlighting</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={largeFont} onChange={onToggleLargeFont} />
                <span>Use larger font for accessibility</span>
              </label>

              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  marginTop: 4,
                  flexWrap: 'wrap',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="radio"
                    name="fixedCellStyle"
                    value="outlined"
                    checked={fixedCellStyle === 'outlined'}
                    onChange={() => onChangeFixedCellStyle('outlined')}
                  />
                  <span>Fixed cells: Outlined</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="radio"
                    name="fixedCellStyle"
                    value="filled"
                    checked={fixedCellStyle === 'filled'}
                    onChange={() => onChangeFixedCellStyle('filled')}
                  />
                  <span>Fixed cells: Filled</span>
                </label>
              </div>
            </div>
          </div>

          {/* Seed Sharing */}
          {onSeedSubmit && (
            <div>
              <h4 className="crt-section-label">PUZZLE SEED</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    value={seedInput}
                    onChange={(e) => onSeedInputChange?.(e.target.value)}
                    placeholder={seed || 'Enter seed...'}
                    className="game-input"
                    style={{ flex: 1, padding: '8px 12px', fontSize: '14px' }}
                    onKeyDown={(e) => e.key === 'Enter' && onSeedSubmit()}
                  />
                  <button
                    type="button"
                    onClick={onSeedSubmit}
                    className="btn-secondary"
                    disabled={!seedInput?.trim()}
                  >
                    Load
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onShareSeed}
                  className="btn-secondary"
                  disabled={!seed}
                  style={{ width: '100%' }}
                >
                  {copied ? '✓ Copied to Clipboard!' : '🔗 Share Current Puzzle'}
                </button>
              </div>
            </div>
          )}

          {/* Save/Load */}
          <div>
            <h4 className="crt-section-label">SAVE DATA</h4>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" onClick={exportSave}>
                Export save
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={(e) => importSave(e.target.files ? e.target.files[0] : null)}
              />
              <button
                type="button"
                className="btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                Import save
              </button>
            </div>
            {statusMsg && (
              <div style={{ color: 'var(--accent)', fontSize: 12, marginTop: 8 }}>{statusMsg}</div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 18, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button
            className="btn-primary"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            type="button"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
