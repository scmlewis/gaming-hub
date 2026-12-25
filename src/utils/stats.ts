// Game statistics, achievements, and backup tracking with localStorage persistence

export type GameId =
  | 'sudoku'
  | 'minesweeper'
  | 'game2048'
  | 'wordle'
  | 'snake'
  | 'tetris'
  | 'nonogram'
  | 'breakout'
  | 'simon';

export type GameStats = {
  played: number;
  won: number;
  currentStreak: number;
  maxStreak: number;
  lastPlayed: string; // ISO date string
  bestScore?: number;
  bestTime?: number; // seconds (lower is better)
  wordleDistribution?: [number, number, number, number, number, number];
};

export type AllStats = Record<GameId, GameStats>;

export type Achievement = {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
};

const STATS_KEY = 'gaming_hub_stats';
const RECENT_KEY = 'gaming_hub_last_game';
const GAME_IDS: GameId[] = [
  'sudoku',
  'minesweeper',
  'game2048',
  'wordle',
  'snake',
  'tetris',
  'nonogram',
  'breakout',
  'simon',
];

function getDefaultStats(): GameStats {
  return {
    played: 0,
    won: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastPlayed: '',
    bestScore: 0,
    bestTime: 0,
  };
}

function getDefaultAllStats(): AllStats {
  return {
    sudoku: getDefaultStats(),
    minesweeper: getDefaultStats(),
    game2048: getDefaultStats(),
    wordle: { ...getDefaultStats(), wordleDistribution: [0, 0, 0, 0, 0, 0] },
    snake: getDefaultStats(),
    tetris: getDefaultStats(),
    nonogram: getDefaultStats(),
    breakout: getDefaultStats(),
    simon: getDefaultStats(),
  };
}

function safeRead(key: string): string | null {
  try {
    return typeof window !== 'undefined' && window.localStorage
      ? window.localStorage.getItem(key)
      : null;
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

function loadStats(): AllStats {
  const defaults = getDefaultAllStats();
  try {
    const raw = safeRead(STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const merged = getDefaultAllStats();
      for (const id of GAME_IDS) {
        if (parsed[id] && typeof parsed[id] === 'object') {
          merged[id] = { ...defaults[id], ...parsed[id] };
        }
      }
      return merged;
    }
  } catch {
    // ignore corrupt data
  }
  return defaults;
}

function saveStats(stats: AllStats) {
  safeWrite(STATS_KEY, JSON.stringify(stats));
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isToday(dateStr: string): boolean {
  if (!dateStr) return false;
  return isSameCalendarDay(new Date(dateStr), new Date());
}

function isYesterday(dateStr: string): boolean {
  if (!dateStr) return false;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return isSameCalendarDay(new Date(dateStr), yesterday);
}

export function recordGame(game: GameId, won: boolean) {
  const stats = loadStats();
  const entry = stats[game];
  const previousLastPlayed = entry.lastPlayed;
  const today = new Date().toISOString();

  entry.played += 1;
  entry.lastPlayed = today;

  if (won) {
    entry.won += 1;
    // Continue streak if previous play was yesterday or today (or if already on a streak today)
    if (
      entry.currentStreak > 0 &&
      (isYesterday(previousLastPlayed) || isToday(previousLastPlayed))
    ) {
      entry.currentStreak += 1;
    } else {
      entry.currentStreak = 1;
    }
    entry.maxStreak = Math.max(entry.maxStreak, entry.currentStreak);
  } else {
    entry.currentStreak = 0;
  }

  stats[game] = entry;
  saveStats(stats);
  setRecentGame(game);
}

export function recordScore(game: GameId, score: number) {
  const stats = loadStats();
  const entry = stats[game];
  if (!entry.bestScore || score > entry.bestScore) {
    entry.bestScore = score;
    stats[game] = entry;
    saveStats(stats);
  }
}

export function recordBestTime(game: GameId, seconds: number) {
  if (seconds <= 0) return;
  const stats = loadStats();
  const entry = stats[game];
  if (!entry.bestTime || seconds < entry.bestTime) {
    entry.bestTime = seconds;
    stats[game] = entry;
    saveStats(stats);
  }
}

export function recordWordleWin(guessCount: number) {
  const stats = loadStats();
  const dist: [number, number, number, number, number, number] = stats.wordle.wordleDistribution
    ? [...stats.wordle.wordleDistribution]
    : [0, 0, 0, 0, 0, 0];
  const idx = Math.max(0, Math.min(5, guessCount - 1));
  dist[idx] += 1;
  stats.wordle.wordleDistribution = dist;
  saveStats(stats);
}

export function getStats(game: GameId): GameStats {
  return loadStats()[game];
}

export function getAllStats(): AllStats {
  return loadStats();
}

export function getWinRate(game: GameId): number {
  const s = loadStats()[game];
  if (s.played === 0) return 0;
  return Math.round((s.won / s.played) * 100);
}

export function getTotalGamesPlayed(): number {
  const all = loadStats();
  return GAME_IDS.reduce((sum, id) => sum + all[id].played, 0);
}

export function getTotalWins(): number {
  const all = loadStats();
  return GAME_IDS.reduce((sum, id) => sum + all[id].won, 0);
}

export function getBestStreak(): number {
  const all = loadStats();
  return Math.max(...GAME_IDS.map((id) => all[id].maxStreak), 0);
}

export type ArcadeRank = {
  xp: number;
  level: number;
  title: string;
  progressPct: number;
  nextXp: number;
};

const RANK_TITLES = [
  'ROOKIE',
  'COIN OP',
  'CHALLENGER',
  'HIGH SCORER',
  'ARCADE ACE',
  'QUARTER MASTER',
  'CRT LEGEND',
];

export function getArcadeRank(): ArcadeRank {
  const all = loadStats();
  const totalPlayed = GAME_IDS.reduce((sum, id) => sum + all[id].played, 0);
  const totalWins = GAME_IDS.reduce((sum, id) => sum + all[id].won, 0);
  const maxStreak = Math.max(...GAME_IDS.map((id) => all[id].maxStreak), 0);
  const unlockedAch = getAchievements().filter((a) => a.unlocked).length;

  const xp = totalPlayed * 15 + totalWins * 40 + maxStreak * 25 + unlockedAch * 60;
  const step = 200;
  const level = Math.floor(xp / step) + 1;
  const nextXp = level * step;
  const progressPct = Math.round(((xp % step) / step) * 100);
  const title = RANK_TITLES[Math.min(level - 1, RANK_TITLES.length - 1)];

  return { xp, level, title, progressPct, nextXp };
}

export function getRecentGame(): GameId | null {
  const raw = safeRead(RECENT_KEY);
  return GAME_IDS.includes(raw as GameId) ? (raw as GameId) : null;
}

export function setRecentGame(game: GameId) {
  safeWrite(RECENT_KEY, game);
}

export function getAchievements(): Achievement[] {
  const all = loadStats();
  const totalPlayed = GAME_IDS.reduce((sum, id) => sum + all[id].played, 0);
  const totalWon = GAME_IDS.reduce((sum, id) => sum + all[id].won, 0);
  const uniquePlayed = GAME_IDS.filter((id) => all[id].played > 0).length;
  const maxStreak = Math.max(...GAME_IDS.map((id) => all[id].maxStreak), 0);

  return [
    {
      id: 'first-credit',
      title: 'Insert Coin',
      description: 'Play your very first arcade game.',
      icon: '🕹️',
      unlocked: totalPlayed >= 1,
    },
    {
      id: 'first-victory',
      title: 'High Score!',
      description: 'Win any game for the first time.',
      icon: '🏆',
      unlocked: totalWon >= 1,
    },
    {
      id: 'arcade-hopper',
      title: 'Cabinet Hopper',
      description: 'Try at least 4 different games.',
      icon: '🎮',
      unlocked: uniquePlayed >= 4,
    },
    {
      id: 'completionist',
      title: 'Full Arcade Pass',
      description: 'Play all 9 arcade cabinets.',
      icon: '👾',
      unlocked: uniquePlayed >= GAME_IDS.length,
    },
    {
      id: 'streak-3',
      title: 'On Fire',
      description: 'Reach a 3-win streak in any game.',
      icon: '🔥',
      unlocked: maxStreak >= 3,
    },
    {
      id: 'veteran',
      title: 'Quarter Master',
      description: 'Play 25 total rounds.',
      icon: '⚡',
      unlocked: totalPlayed >= 25,
    },
    {
      id: 'tetris-pro',
      title: 'Block Buster',
      description: 'Score 2,000+ in Tetris.',
      icon: '🧱',
      unlocked: (all.tetris.bestScore ?? 0) >= 2000,
    },
    {
      id: 'snake-ace',
      title: 'Viper Pilot',
      description: 'Score 15+ in Snake.',
      icon: '🐍',
      unlocked: (all.snake.bestScore ?? 0) >= 15,
    },
    {
      id: 'puzzle-master',
      title: '2048 Club',
      description: 'Win a game of 2048.',
      icon: '💎',
      unlocked: all.game2048.won >= 1,
    },
    {
      id: 'word-smith',
      title: 'Lexicon Hero',
      description: 'Win 3 games of Wordle.',
      icon: '🔤',
      unlocked: all.wordle.won >= 3,
    },
    {
      id: 'brick-breaker',
      title: 'Wall Breaker',
      description: 'Score 500+ in Breakout.',
      icon: '🧱',
      unlocked: (all.breakout.bestScore ?? 0) >= 500,
    },
    {
      id: 'simon-master',
      title: 'Echo Memory',
      description: 'Reach round 6 in Simon Says.',
      icon: '🎵',
      unlocked: (all.simon.bestScore ?? 0) >= 6,
    },
  ];
}

export function exportAllData(): string {
  const data: Record<string, string | null> = {};
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key) {
          data[key] = window.localStorage.getItem(key);
        }
      }
    }
  } catch {
    // ignore
  }
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export function importAllData(jsonText: string): boolean {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.data !== 'object') {
      return false;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      for (const [k, v] of Object.entries(parsed.data)) {
        if (typeof v === 'string') {
          window.localStorage.setItem(k, v);
        }
      }
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
