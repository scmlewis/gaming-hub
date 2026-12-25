import { describe, it, expect, beforeEach } from 'vitest';
import { createBag, createEmptyBoard, createTetromino, getKickOffsets } from '../tetris';
import { createInitialSnake, isOppositeDirection, moveSnake } from '../snake';
import { computeClues, generatePuzzle, isLineSolved } from '../nonogram';
import { createLevelBricks, getBallSpeed } from '../breakout';
import { getPlaybackInterval, nextPad, SIMON_PADS } from '../simon';
import {
  getAchievements,
  getArcadeRank,
  getStats,
  recordGame,
  recordScore,
  recordWordleWin,
} from '../stats';

describe('tetris utils', () => {
  it('createBag returns all 7 unique tetrominoes', () => {
    const bag = createBag();
    expect(bag).toHaveLength(7);
    expect(new Set(bag).size).toBe(7);
  });

  it('getKickOffsets returns offsets including origin', () => {
    expect(getKickOffsets('T')[0]).toEqual({ x: 0, y: 0 });
    expect(getKickOffsets('I').length).toBeGreaterThanOrEqual(5);
  });

  it('createTetromino centers piece on empty board', () => {
    const t = createTetromino('T');
    expect(t.position.y).toBe(0);
    expect(createEmptyBoard().length).toBe(20);
  });
});

describe('snake utils', () => {
  it('isOppositeDirection blocks direct reversal', () => {
    expect(isOppositeDirection('UP', 'DOWN')).toBe(true);
    expect(isOppositeDirection('LEFT', 'RIGHT')).toBe(true);
    expect(isOppositeDirection('UP', 'LEFT')).toBe(false);
  });

  it('moveSnake wraps around walls when enabled', () => {
    const snake = [{ x: 0, y: 5 }];
    const res = moveSnake(snake, 'LEFT', { x: 9, y: 9 }, 10, 10, true);
    expect(res.gameOver).toBe(false);
    expect(res.snake[0]).toEqual({ x: 9, y: 5 });
  });

  it('createInitialSnake starts with 3 segments', () => {
    expect(createInitialSnake(20, 20)).toHaveLength(3);
  });
});

describe('nonogram utils', () => {
  it('computeClues and isLineSolved agree', () => {
    const clues = computeClues([true, true, false, true, false]);
    expect(clues).toEqual([2, 1]);
    expect(isLineSolved(['filled', 'filled', 'marked', 'filled', 'empty'], clues)).toBe(true);
    expect(isLineSolved(['filled', 'empty', 'empty', 'filled', 'empty'], clues)).toBe(false);
  });

  it('generatePuzzle produces valid square puzzle', () => {
    const p = generatePuzzle(5);
    expect(p.size).toBe(5);
    expect(p.solution).toHaveLength(5);
    expect(p.rowClues).toHaveLength(5);
    expect(p.colClues).toHaveLength(5);
  });
});

describe('stats utils', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  it('tracks streaks accurately and resets on loss', () => {
    recordGame('sudoku', true);
    recordGame('sudoku', true);
    expect(getStats('sudoku').currentStreak).toBe(2);
    recordGame('sudoku', false);
    expect(getStats('sudoku').currentStreak).toBe(0);
    expect(getStats('sudoku').maxStreak).toBe(2);
  });

  it('records best score and wordle distribution', () => {
    recordScore('tetris', 2500);
    expect(getStats('tetris').bestScore).toBe(2500);
    recordWordleWin(3);
    expect(getStats('wordle').wordleDistribution?.[2]).toBe(1);
    const blockBuster = getAchievements().find((a) => a.id === 'tetris-pro');
    expect(blockBuster?.unlocked).toBe(true);
  });
});

describe('breakout utils', () => {
  it('createLevelBricks builds level grids and scales speed', () => {
    const lvl1 = createLevelBricks(1);
    const lvl3 = createLevelBricks(3);
    expect(lvl1.length).toBeGreaterThan(0);
    expect(lvl3.length).toBeGreaterThanOrEqual(lvl1.length);
    expect(lvl3.some((b) => b.maxHp === 2)).toBe(true);
    expect(getBallSpeed(3)).toBeGreaterThan(getBallSpeed(1));
  });
});

describe('simon utils', () => {
  it('has 4 pads and speeds up on higher rounds', () => {
    expect(SIMON_PADS).toHaveLength(4);
    expect(getPlaybackInterval(8)).toBeLessThan(getPlaybackInterval(1));
    const pad = nextPad([0, 0]);
    expect(pad).not.toBe(0);
  });
});

describe('arcade rank', () => {
  it('computes XP and level from recorded activity', () => {
    recordGame('simon', true);
    const rank = getArcadeRank();
    expect(rank.xp).toBeGreaterThan(0);
    expect(rank.level).toBeGreaterThanOrEqual(1);
    expect(rank.title.length).toBeGreaterThan(0);
  });
});
