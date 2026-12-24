import React, { useCallback, useEffect, useRef, useState } from 'react';
import GameLayout from '../components/GameLayout';
import Icon from '../components/icons';
import DevPanel, { DevButton, DevInfo, DevSection } from '../components/DevPanel';
import Confetti from '../components/Confetti';
import StatsModal from '../components/StatsModal';
import ShareButton from '../components/ShareButton';
import { STORAGE_KEYS } from '../constants';
import { recordGame, recordScore, getStats } from '../utils/stats';
import { audioService } from '../utils/audio';
import {
  Point,
  Direction,
  createInitialSnake,
  generateFood,
  isOppositeDirection,
  moveSnake,
  getSpeed,
} from '../utils/snake';

const GRID_ROWS = 20;
const GRID_COLS = 20;
const CELL_PX = 22;

export default function SnakePage() {
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SNAKE_BEST);
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [wrapWalls, setWrapWalls] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [paused, setPaused] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [bonusActive, setBonusActive] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snakeRef = useRef<Point[]>(createInitialSnake(GRID_ROWS, GRID_COLS));
  const foodRef = useRef<Point>(generateFood(snakeRef.current, GRID_ROWS, GRID_COLS));
  const bonusRef = useRef<{ pos: Point; ticksLeft: number } | null>(null);
  const dirRef = useRef<Direction>('RIGHT');
  const dirQueueRef = useRef<Direction[]>([]);
  const scoreRef = useRef(0);
  const bestScoreRef = useRef(bestScore);
  const wrapWallsRef = useRef(wrapWalls);
  const statusRef = useRef<'playing' | 'paused' | 'over' | 'won'>('playing');
  const lastMoveTimeRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    bestScoreRef.current = bestScore;
  }, [bestScore]);

  useEffect(() => {
    wrapWallsRef.current = wrapWalls;
  }, [wrapWalls]);

  const drawCanvas = useCallback((now: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = GRID_COLS * CELL_PX;
    const h = GRID_ROWS * CELL_PX;

    // Dark phosphor screen backdrop
    ctx.fillStyle = '#050b09';
    ctx.fillRect(0, 0, w, h);

    // Subtle CRT grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= GRID_COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL_PX + 0.5, 0);
      ctx.lineTo(x * CELL_PX + 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y <= GRID_ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL_PX + 0.5);
      ctx.lineTo(w, y * CELL_PX + 0.5);
      ctx.stroke();
    }

    // Pulse food
    const pulse = 0.78 + Math.sin(now / 150) * 0.16;
    const food = foodRef.current;
    ctx.save();
    ctx.shadowColor = '#ff4d79';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff4d79';
    const fx = food.x * CELL_PX + CELL_PX / 2;
    const fy = food.y * CELL_PX + CELL_PX / 2;
    const fr = CELL_PX * 0.36 * pulse;
    ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    ctx.restore();

    // Bonus golden fruit
    const bonus = bonusRef.current;
    if (bonus) {
      const bp = 0.8 + Math.sin(now / 90) * 0.2;
      ctx.save();
      ctx.shadowColor = '#ffb000';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#ffb000';
      const bx = bonus.pos.x * CELL_PX + CELL_PX / 2;
      const by = bonus.pos.y * CELL_PX + CELL_PX / 2;
      const br = CELL_PX * 0.4 * bp;
      ctx.beginPath();
      ctx.moveTo(bx, by - br);
      ctx.lineTo(bx + br, by);
      ctx.lineTo(bx, by + br);
      ctx.lineTo(bx - br, by);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Snake body
    const snake = snakeRef.current;
    for (let i = snake.length - 1; i >= 0; i--) {
      const seg = snake[i];
      const isHead = i === 0;
      const pad = isHead ? 1 : 2;
      const sx = seg.x * CELL_PX + pad;
      const sy = seg.y * CELL_PX + pad;
      const ss = CELL_PX - pad * 2;

      if (isHead) {
        ctx.save();
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#8ef5ff';
        ctx.fillRect(sx, sy, ss, ss);
        ctx.restore();

        // Retro pixel eyes facing direction
        ctx.fillStyle = '#041216';
        const d = dirRef.current;
        if (d === 'RIGHT') {
          ctx.fillRect(sx + ss - 6, sy + 4, 3, 3);
          ctx.fillRect(sx + ss - 6, sy + ss - 7, 3, 3);
        } else if (d === 'LEFT') {
          ctx.fillRect(sx + 3, sy + 4, 3, 3);
          ctx.fillRect(sx + 3, sy + ss - 7, 3, 3);
        } else if (d === 'UP') {
          ctx.fillRect(sx + 4, sy + 3, 3, 3);
          ctx.fillRect(sx + ss - 7, sy + 3, 3, 3);
        } else {
          ctx.fillRect(sx + 4, sy + ss - 6, 3, 3);
          ctx.fillRect(sx + ss - 7, sy + ss - 6, 3, 3);
        }
      } else {
        const ratio = 1 - i / Math.max(snake.length, 1);
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(0, 229, 255, ${0.45 + ratio * 0.5})`
            : `rgba(56, 255, 156, ${0.38 + ratio * 0.45})`;
        ctx.fillRect(sx, sy, ss, ss);
      }
    }
  }, []);

  const queueDirection = useCallback((newDir: Direction) => {
    const lastPlanned =
      dirQueueRef.current.length > 0
        ? dirQueueRef.current[dirQueueRef.current.length - 1]
        : dirRef.current;
    if (newDir !== lastPlanned && !isOppositeDirection(newDir, lastPlanned)) {
      if (dirQueueRef.current.length < 2) {
        dirQueueRef.current.push(newDir);
      }
    }
  }, []);

  const triggerHaptic = (ms: number) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  };

  const addScore = useCallback((pts: number) => {
    const next = scoreRef.current + pts;
    scoreRef.current = next;
    setScore(next);
    if (next > bestScoreRef.current) {
      bestScoreRef.current = next;
      setBestScore(next);
      try {
        localStorage.setItem(STORAGE_KEYS.SNAKE_BEST, String(next));
      } catch {
        // ignore
      }
      recordScore('snake', next);
    }
  }, []);

  const startNewGame = useCallback(() => {
    const initial = createInitialSnake(GRID_ROWS, GRID_COLS);
    snakeRef.current = initial;
    foodRef.current = generateFood(initial, GRID_ROWS, GRID_COLS);
    bonusRef.current = null;
    dirRef.current = 'RIGHT';
    dirQueueRef.current = [];
    scoreRef.current = 0;
    statusRef.current = 'playing';
    lastMoveTimeRef.current = 0;

    setBonusActive(false);
    setScore(0);
    setGameOver(false);
    setWon(false);
    setPaused(false);
    setShowConfetti(false);
    setShaking(false);
  }, []);

  // Single decoupled requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;

    const loop = (timestamp: number) => {
      if (statusRef.current === 'playing') {
        const speed = getSpeed(scoreRef.current);
        if (timestamp - lastMoveTimeRef.current >= speed) {
          lastMoveTimeRef.current = timestamp;

          if (dirQueueRef.current.length > 0) {
            dirRef.current = dirQueueRef.current.shift()!;
          }

          const result = moveSnake(
            snakeRef.current,
            dirRef.current,
            foodRef.current,
            GRID_ROWS,
            GRID_COLS,
            wrapWallsRef.current
          );

          if (result.gameOver) {
            statusRef.current = 'over';
            setGameOver(true);
            setShaking(true);
            window.setTimeout(() => setShaking(false), 240);
            recordScore('snake', scoreRef.current);
            recordGame('snake', false);
            audioService.playExplosion();
          } else {
            snakeRef.current = result.snake;

            // Bonus fruit check
            const head = result.snake[0];
            if (bonusRef.current) {
              if (head.x === bonusRef.current.pos.x && head.y === bonusRef.current.pos.y) {
                addScore(3);
                audioService.playSuccess();
                triggerHaptic(18);
                bonusRef.current = null;
                setBonusActive(false);
              } else {
                bonusRef.current.ticksLeft -= 1;
                if (bonusRef.current.ticksLeft <= 0) {
                  bonusRef.current = null;
                  setBonusActive(false);
                }
              }
            }

            if (result.ate) {
              addScore(1);
              audioService.playEat();
              triggerHaptic(10);

              if (result.snake.length >= GRID_ROWS * GRID_COLS) {
                statusRef.current = 'won';
                setWon(true);
                setShowConfetti(true);
                recordScore('snake', scoreRef.current);
                recordGame('snake', true);
                audioService.playWin();
              } else {
                const nextFood = generateFood(
                  result.snake,
                  GRID_ROWS,
                  GRID_COLS,
                  bonusRef.current ? [bonusRef.current.pos] : undefined
                );
                foodRef.current = nextFood;

                // Spawn golden bonus fruit every 5th score
                if (!bonusRef.current && scoreRef.current > 0 && scoreRef.current % 5 === 0) {
                  bonusRef.current = {
                    pos: generateFood(result.snake, GRID_ROWS, GRID_COLS, [nextFood]),
                    ticksLeft: 28,
                  };
                  setBonusActive(true);
                }
              }
            }
          }
        }
      }

      drawCanvas(timestamp);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [addScore, drawCanvas]);

  // Keyboard controls
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        if (statusRef.current === 'playing') {
          statusRef.current = 'paused';
          setPaused(true);
        } else if (statusRef.current === 'paused') {
          statusRef.current = 'playing';
          setPaused(false);
        }
        return;
      }
      if (statusRef.current !== 'playing') return;

      const keyMap: Record<string, Direction> = {
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
        w: 'UP',
        W: 'UP',
        s: 'DOWN',
        S: 'DOWN',
        a: 'LEFT',
        A: 'LEFT',
        d: 'RIGHT',
        D: 'RIGHT',
      };
      const newDir = keyMap[e.key];
      if (newDir) queueDirection(newDir);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [queueDirection]);

  function handleTouchStart(e: React.TouchEvent) {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24 || statusRef.current !== 'playing') return;

    if (Math.abs(dx) > Math.abs(dy)) {
      queueDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      queueDirection(dy > 0 ? 'DOWN' : 'UP');
    }
  }

  const speed = getSpeed(score);
  const speedLevel = Math.floor((145 - speed) / 9) + 1;

  return (
    <GameLayout title="Snake" color="#00e5ff" icon={<Icon name="snake" />}>
      <Confetti active={showConfetti} />

      <div className="snake-header">
        <div className="snake-scores">
          <div className="snake-score-box">
            <div className="snake-score-label">SCORE</div>
            <div className="snake-score-value">{score}</div>
          </div>
          <div className="snake-score-box">
            <div className="snake-score-label">BEST</div>
            <div className="snake-score-value">{bestScore}</div>
          </div>
          <div className="snake-score-box">
            <div className="snake-score-label">LVL</div>
            <div className="snake-score-value">{speedLevel}</div>
          </div>
        </div>
        <div className="snake-controls">
          <button
            type="button"
            onClick={() => setWrapWalls((w) => !w)}
            className={`btn-secondary ${wrapWalls ? 'selected' : ''}`}
            title="Toggle wrap-around walls"
          >
            {wrapWalls ? 'Wrap: ON' : 'Wrap: OFF'}
          </button>
          <button
            type="button"
            onClick={() => setStatsOpen(true)}
            className="btn-icon"
            aria-label="View statistics"
            title="Statistics"
          >
            <Icon name="chart" size={18} />
          </button>
          {!gameOver && !won && (
            <button
              type="button"
              onClick={() => {
                const next = !paused;
                setPaused(next);
                statusRef.current = next ? 'paused' : 'playing';
              }}
              className="btn-secondary"
            >
              {paused ? '▶' : '⏸'}
            </button>
          )}
          <button type="button" onClick={startNewGame} className="btn-primary">
            New Game
          </button>
        </div>
      </div>

      {bonusActive && (
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: '#ffb000',
            marginBottom: 8,
            fontWeight: 700,
          }}
        >
          ◆ GOLDEN FRUIT ACTIVE (+3 PTS) ◆
        </div>
      )}

      {(gameOver || won) && (
        <div className={`game-message ${gameOver ? 'lost' : 'won'}`}>
          {gameOver ? 'GAME OVER' : '🎉 PERFECT CLEAR!'}
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              gap: 8,
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button onClick={startNewGame} className="btn-primary">
              Try Again
            </button>
            <ShareButton text={`Snake Score: ${score} | Best: ${bestScore}`} />
          </div>
        </div>
      )}

      <div className="snake-grid-container">
        <div
          className={`snake-grid-wrapper ${shaking ? 'arcade-shake' : ''}`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{
            border: '2px solid rgba(0, 229, 255, 0.45)',
            boxShadow: '0 0 24px rgba(0, 229, 255, 0.18)',
            borderRadius: 6,
            overflow: 'hidden',
            position: 'relative',
            touchAction: 'none',
          }}
        >
          <canvas
            ref={canvasRef}
            width={GRID_COLS * CELL_PX}
            height={GRID_ROWS * CELL_PX}
            style={{
              display: 'block',
              width: '100%',
              maxWidth: GRID_COLS * CELL_PX,
              height: 'auto',
            }}
            aria-label="Snake game board"
          />
          {paused && (
            <div className="snake-paused-overlay">
              <div className="snake-paused-text">PAUSED</div>
            </div>
          )}
        </div>
      </div>

      <div className="snake-dpad mobile-only" role="group" aria-label="Snake directional pad">
        <div className="snake-dpad-row">
          <button
            type="button"
            className="snake-dpad-btn"
            aria-label="Move up"
            onTouchStart={(e) => {
              e.preventDefault();
              queueDirection('UP');
            }}
            onClick={() => queueDirection('UP')}
          >
            ▲
          </button>
        </div>
        <div className="snake-dpad-row">
          <button
            type="button"
            className="snake-dpad-btn"
            aria-label="Move left"
            onTouchStart={(e) => {
              e.preventDefault();
              queueDirection('LEFT');
            }}
            onClick={() => queueDirection('LEFT')}
          >
            ◀
          </button>
          <button
            type="button"
            className="snake-dpad-btn"
            aria-label="Move down"
            onTouchStart={(e) => {
              e.preventDefault();
              queueDirection('DOWN');
            }}
            onClick={() => queueDirection('DOWN')}
          >
            ▼
          </button>
          <button
            type="button"
            className="snake-dpad-btn"
            aria-label="Move right"
            onTouchStart={(e) => {
              e.preventDefault();
              queueDirection('RIGHT');
            }}
            onClick={() => queueDirection('RIGHT')}
          >
            ▶
          </button>
        </div>
      </div>

      <div className="game-instructions">
        <p>Arrow keys or WASD to move • Space/P to pause • Swipe on mobile • ◆ = +3 bonus</p>
      </div>

      <DevPanel title="Snake Dev Tools">
        <DevSection title="Game Info">
          <DevInfo label="Score" value={score} />
          <DevInfo label="Best" value={bestScore} />
          <DevInfo label="Length" value={snakeRef.current.length} />
          <DevInfo label="Speed" value={`${speed}ms`} />
          <DevInfo label="Wrap" value={wrapWalls ? 'ON' : 'OFF'} />
        </DevSection>
        <DevSection title="Actions">
          <div className="dev-actions">
            <DevButton onClick={() => addScore(5)} variant="success">
              ➕ Add 5 Points
            </DevButton>
            <DevButton
              onClick={() => {
                statusRef.current = 'over';
                setGameOver(true);
              }}
              variant="danger"
            >
              💥 Force Game Over
            </DevButton>
            <DevButton onClick={startNewGame} variant="default">
              🔄 Reset Game
            </DevButton>
          </div>
        </DevSection>
      </DevPanel>

      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        gameName="Snake"
        stats={getStats('snake')}
      />
    </GameLayout>
  );
}
