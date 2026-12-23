export type CellState = 'empty' | 'filled' | 'marked';
export type Board = CellState[][];
export type Puzzle = {
  solution: boolean[][];
  rowClues: number[][];
  colClues: number[][];
  size: number;
  name?: string;
};

type PresetArt = { name: string; rows: string[] };

const PRESETS_5X5: PresetArt[] = [
  {
    name: 'Heart',
    rows: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],
  },
  {
    name: 'Space Bug',
    rows: ['X...X', '.XXX.', 'XX.XX', 'XXXXX', 'X...X'],
  },
  {
    name: 'Ghost',
    rows: ['.XXX.', 'X.X.X', 'XXXXX', 'XXXXX', 'X.X.X'],
  },
  {
    name: 'Diamond',
    rows: ['..X..', '.XXX.', 'XXXXX', '.XXX.', '..X..'],
  },
  {
    name: 'Smiley',
    rows: ['.X.X.', '.X.X.', '.....', 'X...X', '.XXX.'],
  },
  {
    name: 'Arrow',
    rows: ['..X..', '..XX.', 'XXXXX', '..XX.', '..X..'],
  },
];

const PRESETS_10X10: PresetArt[] = [
  {
    name: 'Arcade Invader',
    rows: [
      '..X....X..',
      '...X..X...',
      '..XXXXXX..',
      '.XX.XX.XX.',
      'XXXXXXXXXX',
      'X.XXXXXX.X',
      'X.X....X.X',
      '...XX.X...',
      '..X....X..',
      '..........',
    ],
  },
  {
    name: 'Retro Mushroom',
    rows: [
      '...XXXX...',
      '..X..XXX..',
      '.XX..XXXX.',
      'XXXXXXXXXX',
      'X.XX.XX.XX',
      'XXXXXXXXXX',
      '...XXXX...',
      '..X.XX.X..',
      '..XXXXXX..',
      '...XXXX...',
    ],
  },
  {
    name: 'Pixel Star',
    rows: [
      '....XX....',
      '....XX....',
      '...XXXX...',
      'XXXXXXXXXX',
      '.XXXXXXXX.',
      '..XXXXXX..',
      '..XX..XX..',
      '.XX....XX.',
      '.X......X.',
      '..........',
    ],
  },
];

function parsePreset(preset: PresetArt): Puzzle {
  const solution = preset.rows.map((r) => r.split('').map((ch) => ch === 'X'));
  const size = solution.length;
  const rowClues = solution.map((row) => computeClues(row));
  const colClues: number[][] = [];
  for (let c = 0; c < size; c++) {
    colClues.push(computeClues(solution.map((row) => row[c])));
  }
  return { solution, rowClues, colClues, size, name: preset.name };
}

export function computeClues(line: boolean[]): number[] {
  const clues: number[] = [];
  let count = 0;
  for (const cell of line) {
    if (cell) {
      count++;
    } else if (count > 0) {
      clues.push(count);
      count = 0;
    }
  }
  if (count > 0) clues.push(count);
  return clues.length > 0 ? clues : [0];
}

export function isLineSolved(line: CellState[], targetClues: number[]): boolean {
  const actual = computeClues(line.map((c) => c === 'filled'));
  if (actual.length !== targetClues.length) return false;
  return actual.every((v, i) => v === targetClues[i]);
}

export function generatePuzzle(size: number): Puzzle {
  // Prefer curated named pixel-art puzzles when available
  if (size === 5 && Math.random() < 0.75) {
    const pick = PRESETS_5X5[Math.floor(Math.random() * PRESETS_5X5.length)];
    return parsePreset(pick);
  }
  if (size === 10 && Math.random() < 0.75) {
    const pick = PRESETS_10X10[Math.floor(Math.random() * PRESETS_10X10.length)];
    return parsePreset(pick);
  }

  // Fallback random generator ensuring at least one filled cell per line
  const solution: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => Math.random() < 0.52)
  );
  for (let r = 0; r < size; r++) {
    if (solution[r].every((v) => !v)) {
      solution[r][Math.floor(Math.random() * size)] = true;
    }
  }

  const rowClues = solution.map((row) => computeClues(row));
  const colClues: number[][] = [];
  for (let c = 0; c < size; c++) {
    const col = solution.map((row) => row[c]);
    colClues.push(computeClues(col));
  }

  return { solution, rowClues, colClues, size };
}

export function createEmptyBoard(size: number): Board {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 'empty' as CellState)
  );
}

export function checkWin(board: Board, solution: boolean[][]): boolean {
  for (let r = 0; r < solution.length; r++) {
    for (let c = 0; c < solution[r].length; c++) {
      const isFilled = board[r][c] === 'filled';
      if (isFilled !== solution[r][c]) return false;
    }
  }
  return true;
}

export function getHint(board: Board, solution: boolean[][]): { row: number; col: number } | null {
  const candidates: { row: number; col: number }[] = [];
  for (let r = 0; r < solution.length; r++) {
    for (let c = 0; c < solution[r].length; c++) {
      if (solution[r][c] && board[r][c] !== 'filled') {
        candidates.push({ row: r, col: c });
      }
    }
  }
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
