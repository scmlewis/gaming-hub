import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import GameCard from '../components/GameCard';
import Icon from '../components/icons';
import AchievementsModal from '../components/AchievementsModal';
import { PhosphorTheme, useArcade } from '../components/ArcadeContext';
import {
  GameId,
  exportAllData,
  getAchievements,
  getAllStats,
  getArcadeRank,
  getBestStreak,
  getRecentGame,
  getTotalGamesPlayed,
  getTotalWins,
  importAllData,
} from '../utils/stats';

type Category = 'ALL' | 'PUZZLE' | 'REFLEX' | 'WORD';

type GameDef = {
  id: GameId;
  title: string;
  category: Exclude<Category, 'ALL'>;
  description: string;
  icon: React.ReactNode;
  to: string;
  color: string;
};

const GAMES: GameDef[] = [
  {
    id: 'tetris',
    title: 'Tetris',
    category: 'REFLEX',
    description: '7-bag randomizer, SRS kicks, hold piece, ghost preview, and line-clear combos.',
    icon: <Icon name="tetris" />,
    to: '/tetris',
    color: '#b388ff',
  },
  {
    id: 'snake',
    title: 'Snake',
    category: 'REFLEX',
    description: 'Smooth CRT canvas snake with input buffering, wrap mode, and golden bonus fruit.',
    icon: <Icon name="snake" />,
    to: '/snake',
    color: '#00e5ff',
  },
  {
    id: 'wordle',
    title: 'Wordle',
    category: 'WORD',
    description: 'Guess the 5-letter word in 6 tries across EN, FR, or ES with daily challenges.',
    icon: <Icon name="wordle" />,
    to: '/wordle',
    color: '#38ff9c',
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    category: 'PUZZLE',
    description: 'Classic 6×6 & 9×9 logic grids with notes, hints, undo/redo, and shareable seeds.',
    icon: <Icon name="sudoku" />,
    to: '/sudoku',
    color: '#7c9cff',
  },
  {
    id: 'minesweeper',
    title: 'Minesweeper',
    category: 'PUZZLE',
    description: 'First-click safety, chord clicking, custom boards up to 50×50, and flag mode.',
    icon: <Icon name="minesweeper" />,
    to: '/minesweeper',
    color: '#ff4d79',
  },
  {
    id: 'game2048',
    title: '2048',
    category: 'PUZZLE',
    description: 'Slide and merge tiles with 5 phosphor themes, move undo, and AI strategy hints.',
    icon: <Icon name="game2048" />,
    to: '/2048',
    color: '#ffb000',
  },
  {
    id: 'nonogram',
    title: 'Nonogram',
    category: 'PUZZLE',
    description:
      'Reveal pixel art with row & column clues, drag-to-fill, undo, and clue strikethrough.',
    icon: <Icon name="nonogram" />,
    to: '/nonogram',
    color: '#ff66c4',
  },
  {
    id: 'breakout',
    title: 'Breakout',
    category: 'REFLEX',
    description: 'Smash neon bricks with angle control, particle bursts, and multi-hit levels.',
    icon: <Icon name="breakout" />,
    to: '/breakout',
    color: '#ff8a3d',
  },
  {
    id: 'simon',
    title: 'Simon Says',
    category: 'REFLEX',
    description: 'Follow the glowing chiptune sequence as speed ramps up. Optional strict mode!',
    icon: <Icon name="simon" />,
    to: '/simon',
    color: '#38ff9c',
  },
];

export default function Home() {
  const {
    crtEnabled,
    toggleCrt,
    phosphor,
    setPhosphor,
    muted,
    toggleMute,
    volume,
    setVolume,
    showToast,
  } = useArcade();
  const [category, setCategory] = useState<Category>('ALL');
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const importRef = useRef<HTMLInputElement>(null);

  const statsSnapshot = useMemo(() => {
    void refreshTick;
    const all = getAllStats();
    const totalPlayed = getTotalGamesPlayed();
    const totalWins = getTotalWins();
    const bestStreak = getBestStreak();
    const recentId = getRecentGame();
    const achievements = getAchievements();
    const unlocked = achievements.filter((a) => a.unlocked).length;
    const rank = getArcadeRank();
    return {
      all,
      totalPlayed,
      totalWins,
      bestStreak,
      recentId,
      unlocked,
      totalAch: achievements.length,
      rank,
    };
  }, [refreshTick]);

  const filteredGames = useMemo(() => {
    if (category === 'ALL') return GAMES;
    return GAMES.filter((g) => g.category === category);
  }, [category]);

  const recentGame = GAMES.find((g) => g.id === statsSnapshot.recentId);

  function formatMeta(game: GameDef): string {
    const s = statsSnapshot.all[game.id];
    if (s.bestScore && s.bestScore > 0) return `HI ${s.bestScore.toLocaleString()}`;
    if (s.played > 0) return `${s.played} PLAYED · ${s.won} WON`;
    return 'INSERT COIN';
  }

  function handleExportBackup() {
    const json = exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gaming-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Arcade backup exported!', 'success');
  }

  function handleImportBackup(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const ok = importAllData(String(e.target?.result ?? ''));
      if (ok) {
        setRefreshTick((t) => t + 1);
        showToast('Backup restored!', 'success');
      } else {
        showToast('Invalid backup file.', 'error');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="home-page">
      {/* Top Arcade Status Bar */}
      <nav className="arcade-topbar" aria-label="Arcade controls">
        <div className="arcade-status">
          <span className="status-dot" aria-hidden="true" />
          <span>SYS.READY // FREE PLAY</span>
        </div>
        <div className="arcade-topbar-actions">
          <div className="phosphor-swatches" role="group" aria-label="Phosphor color theme">
            {(
              [
                { id: 'green', color: '#38ff9c', label: 'Green phosphor' },
                { id: 'amber', color: '#ffb000', label: 'Amber terminal' },
                { id: 'cyan', color: '#00e5ff', label: 'Cyber cyan' },
                { id: 'synth', color: '#ff66c4', label: 'Synthwave pink' },
              ] as Array<{ id: PhosphorTheme; color: string; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`phosphor-dot ${phosphor === opt.id ? 'active' : ''}`}
                style={{ backgroundColor: opt.color, color: opt.color }}
                onClick={() => setPhosphor(opt.id)}
                aria-label={opt.label}
                aria-pressed={phosphor === opt.id}
                title={opt.label}
              />
            ))}
          </div>
          <button type="button" className="topbar-chip" onClick={() => setAchievementsOpen(true)}>
            <Icon name="trophy" size={14} />
            <span>
              {statsSnapshot.unlocked}/{statsSnapshot.totalAch}
            </span>
          </button>
          <button
            type="button"
            className={`topbar-chip ${crtEnabled ? 'is-active' : ''}`}
            onClick={toggleCrt}
            aria-pressed={crtEnabled}
          >
            <Icon name="crt" size={14} />
            <span>CRT {crtEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <div className="volume-control-inline" title={`SFX Volume: ${Math.round(volume * 100)}%`}>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              style={{
                background: 'transparent',
                border: 'none',
                color: muted ? 'var(--text-tertiary)' : 'var(--accent)',
                cursor: 'pointer',
                display: 'inline-flex',
                padding: 0,
              }}
            >
              <Icon name={muted ? 'volumeX' : 'volume'} size={14} />
            </button>
            <input
              type="range"
              className="volume-slider"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="SFX volume"
            />
          </div>
        </div>
      </nav>

      {/* Marquee Header */}
      <header className="home-header">
        <div className="home-brand">
          <span className="brand-icon">
            <Icon name="brand" size={44} />
          </span>
          <h1>GAMING HUB</h1>
        </div>
        <p className="home-tagline">
          {GAMES.length} classic cabinets tuned for retro phosphor play
          <span className="crt-blink">_</span>
        </p>
      </header>

      {/* Telemetry Strip */}
      <section className="arcade-telemetry" aria-label="Player statistics">
        <div className="telemetry-card">
          <span className="telemetry-label">ROUNDS PLAYED</span>
          <span className="telemetry-value">{statsSnapshot.totalPlayed}</span>
        </div>
        <div className="telemetry-card">
          <span className="telemetry-label">TOTAL WINS</span>
          <span className="telemetry-value">{statsSnapshot.totalWins}</span>
        </div>
        <div className="telemetry-card">
          <span className="telemetry-label">BEST STREAK</span>
          <span className="telemetry-value">{statsSnapshot.bestStreak}</span>
        </div>
        <div className="telemetry-card xp-card">
          <div className="xp-head">
            <span className="telemetry-label">
              LVL {statsSnapshot.rank.level} · {statsSnapshot.rank.title}
            </span>
            <span className="xp-nums">
              {statsSnapshot.rank.xp}/{statsSnapshot.rank.nextXp} XP
            </span>
          </div>
          <div className="xp-track">
            <div className="xp-fill" style={{ width: `${statsSnapshot.rank.progressPct}%` }} />
          </div>
        </div>
        {recentGame ? (
          <Link to={recentGame.to} className="telemetry-card continue-link">
            <span className="telemetry-label">CONTINUE PLAYING</span>
            <span className="continue-title">{recentGame.title.toUpperCase()} ▶</span>
          </Link>
        ) : (
          <Link to="/tetris" className="telemetry-card continue-link">
            <span className="telemetry-label">QUICK START</span>
            <span className="continue-title">TETRIS ▶</span>
          </Link>
        )}
      </section>

      {/* Filter Tabs */}
      <div className="cabinet-filters">
        <div className="filter-tabs" role="tablist" aria-label="Filter games">
          {(['ALL', 'REFLEX', 'PUZZLE', 'WORD'] as Category[]).map((cat) => (
            <button
              key={cat}
              role="tab"
              aria-selected={category === cat}
              type="button"
              className={`filter-tab ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <span className="cabinet-count">
          {filteredGames.length} / {GAMES.length} CABINETS
        </span>
      </div>

      {/* Games Grid */}
      <section className="games-grid">
        {filteredGames.map((game) => (
          <GameCard
            key={game.id}
            id={game.id}
            title={game.title}
            description={game.description}
            category={game.category}
            meta={formatMeta(game)}
            icon={game.icon}
            to={game.to}
            color={game.color}
          />
        ))}
      </section>

      {/* Footer with Backup Controls */}
      <footer className="home-footer">
        <div className="footer-links">
          <button type="button" className="footer-link" onClick={handleExportBackup}>
            <span>Export Backup</span>
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(e) => handleImportBackup(e.target.files ? e.target.files[0] : null)}
          />
          <button type="button" className="footer-link" onClick={() => importRef.current?.click()}>
            <span>Import Backup</span>
          </button>
          <a
            href="https://github.com/scmlewis/gaming-hub"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
          >
            <Icon name="github" size={16} />
            <span>Source Code</span>
          </a>
        </div>
        <p className="footer-tech">CRT ARCADE EDITION • BUILT WITH REACT + TYPESCRIPT</p>
      </footer>

      <AchievementsModal open={achievementsOpen} onClose={() => setAchievementsOpen(false)} />
    </div>
  );
}
