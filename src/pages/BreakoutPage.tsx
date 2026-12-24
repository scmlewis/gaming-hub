import React, { useCallback, useEffect, useRef, useState } from 'react';
import GameLayout from '../components/GameLayout';
import Icon from '../components/icons';
import Confetti from '../components/Confetti';
import StatsModal from '../components/StatsModal';
import ShareButton from '../components/ShareButton';
import { STORAGE_KEYS } from '../constants';
import { audioService } from '../utils/audio';
import { getStats, recordGame, recordScore } from '../utils/stats';
import {
  BALL_R,
  Brick,
  CANVAS_H,
  CANVAS_W,
  PADDLE_H,
  PADDLE_W,
  Particle,
  createLevelBricks,
  getBallSpeed,
} from '../utils/breakout';

type Status = 'idle' | 'playing' | 'paused' | 'over';

export default function BreakoutPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [bestScore, setBestScore] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BREAKOUT_BEST);
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [shaking, setShaking] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const statusRef = useRef<Status>('idle');
  const scoreRef = useRef(0);
  const bestScoreRef = useRef(bestScore);
  const levelRef = useRef(1);
  const livesRef = useRef(3);
  const bricksRef = useRef<Brick[]>(createLevelBricks(1));
  const particlesRef = useRef<Particle[]>([]);
  const paddleXRef = useRef((CANVAS_W - PADDLE_W) / 2);
  const ballRef = useRef({ x: CANVAS_W / 2, y: CANVAS_H - 58, vx: 170, vy: -220 });
  const keysRef = useRef({ left: false, right: false });

  useEffect(() => {
    bestScoreRef.current = bestScore;
  }, [bestScore]);

  const addScore = useCallback((pts: number) => {
    const next = scoreRef.current + pts;
    scoreRef.current = next;
    setScore(next);
    if (next > bestScoreRef.current) {
      bestScoreRef.current = next;
      setBestScore(next);
      try {
        localStorage.setItem(STORAGE_KEYS.BREAKOUT_BEST, String(next));
      } catch {
        // ignore
      }
      recordScore('breakout', next);
    }
  }, []);

  const resetBallOnPaddle = useCallback((lvl: number) => {
    const speed = getBallSpeed(lvl);
    const angle = (Math.random() * 0.5 - 0.25) * Math.PI;
    ballRef.current = {
      x: paddleXRef.current + PADDLE_W / 2,
      y: CANVAS_H - 46,
      vx: Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
    };
  }, []);

  const spawnParticles = (x: number, y: number, color: string, count = 10) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 160;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.25,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  };

  const triggerShake = useCallback(() => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 220);
  }, []);

  const startNewGame = useCallback(() => {
    scoreRef.current = 0;
    levelRef.current = 1;
    livesRef.current = 3;
    bricksRef.current = createLevelBricks(1);
    particlesRef.current = [];
    paddleXRef.current = (CANVAS_W - PADDLE_W) / 2;
    resetBallOnPaddle(1);
    statusRef.current = 'playing';

    setScore(0);
    setLevel(1);
    setLives(3);
    setShowConfetti(false);
    setStatus('playing');
  }, [resetBallOnPaddle]);

  const togglePause = useCallback(() => {
    if (statusRef.current === 'playing') {
      statusRef.current = 'paused';
      setStatus('paused');
    } else if (statusRef.current === 'paused') {
      statusRef.current = 'playing';
      setStatus('playing');
    }
  }, []);

  const movePaddleToClientX = useCallback((clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const x = (clientX - rect.left) * scaleX - PADDLE_W / 2;
    paddleXRef.current = Math.max(0, Math.min(CANVAS_W - PADDLE_W, x));
  }, []);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');

      if (statusRef.current === 'playing') {
        // Keyboard paddle movement
        const paddleSpeed = 420;
        if (keysRef.current.left) {
          paddleXRef.current = Math.max(0, paddleXRef.current - paddleSpeed * dt);
        }
        if (keysRef.current.right) {
          paddleXRef.current = Math.min(CANVAS_W - PADDLE_W, paddleXRef.current + paddleSpeed * dt);
        }

        const ball = ballRef.current;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // Walls
        if (ball.x - BALL_R <= 0) {
          ball.x = BALL_R;
          ball.vx = Math.abs(ball.vx);
          audioService.playClick();
        } else if (ball.x + BALL_R >= CANVAS_W) {
          ball.x = CANVAS_W - BALL_R;
          ball.vx = -Math.abs(ball.vx);
          audioService.playClick();
        }
        if (ball.y - BALL_R <= 0) {
          ball.y = BALL_R;
          ball.vy = Math.abs(ball.vy);
          audioService.playClick();
        }

        // Paddle collision
        const paddleY = CANVAS_H - 28;
        if (
          ball.vy > 0 &&
          ball.y + BALL_R >= paddleY &&
          ball.y - BALL_R <= paddleY + PADDLE_H &&
          ball.x >= paddleXRef.current - BALL_R &&
          ball.x <= paddleXRef.current + PADDLE_W + BALL_R
        ) {
          const hitNorm = (ball.x - (paddleXRef.current + PADDLE_W / 2)) / (PADDLE_W / 2);
          const angle = Math.max(-1, Math.min(1, hitNorm)) * (Math.PI * 0.36);
          const speed = getBallSpeed(levelRef.current);
          ball.vx = Math.sin(angle) * speed;
          ball.vy = -Math.cos(angle) * speed;
          ball.y = paddleY - BALL_R;
          audioService.playPaddleHit();
        }

        // Brick collisions
        const bricks = bricksRef.current;
        for (let i = bricks.length - 1; i >= 0; i--) {
          const b = bricks[i];
          if (
            ball.x + BALL_R >= b.x &&
            ball.x - BALL_R <= b.x + b.w &&
            ball.y + BALL_R >= b.y &&
            ball.y - BALL_R <= b.y + b.h
          ) {
            const overlapLeft = ball.x + BALL_R - b.x;
            const overlapRight = b.x + b.w - (ball.x - BALL_R);
            const overlapTop = ball.y + BALL_R - b.y;
            const overlapBottom = b.y + b.h - (ball.y - BALL_R);
            const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
            if (minOverlap === overlapLeft || minOverlap === overlapRight) {
              ball.vx = -ball.vx;
            } else {
              ball.vy = -ball.vy;
            }

            b.hp -= 1;
            const rowApprox = Math.floor((b.y - 52) / 24);
            audioService.playBrickHit(rowApprox);
            spawnParticles(ball.x, ball.y, b.color, b.hp <= 0 ? 12 : 6);

            if (b.hp <= 0) {
              addScore(b.points);
              bricks.splice(i, 1);
            } else {
              addScore(5);
            }
            break;
          }
        }

        // Level clear
        if (bricks.length === 0) {
          levelRef.current += 1;
          setLevel(levelRef.current);
          bricksRef.current = createLevelBricks(levelRef.current);
          addScore(100);
          resetBallOnPaddle(levelRef.current);
          setShowConfetti(true);
          window.setTimeout(() => setShowConfetti(false), 1600);
          audioService.playWin();
          recordGame('breakout', true);
        }

        // Miss ball
        if (ball.y - BALL_R > CANVAS_H) {
          livesRef.current -= 1;
          setLives(livesRef.current);
          triggerShake();
          if (livesRef.current <= 0) {
            statusRef.current = 'over';
            setStatus('over');
            recordScore('breakout', scoreRef.current);
            recordGame('breakout', false);
            audioService.playExplosion();
          } else {
            audioService.playError();
            resetBallOnPaddle(levelRef.current);
          }
        }
      }

      // Update particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particlesRef.current.splice(i, 1);
      }

      // Render CRT Canvas
      if (ctx) {
        ctx.fillStyle = '#050908';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Subtle background grid
        ctx.strokeStyle = 'rgba(255, 138, 61, 0.06)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= CANVAS_W; x += 30) {
          ctx.beginPath();
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, CANVAS_H);
          ctx.stroke();
        }

        // Bricks
        for (const b of bricksRef.current) {
          ctx.save();
          ctx.fillStyle = b.color;
          ctx.globalAlpha = b.hp === 1 && b.maxHp === 2 ? 0.58 : 1;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(b.x, b.y, b.w, 3);
          if (b.hp === 2) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
          }
          ctx.restore();
        }

        // Paddle
        const paddleY = CANVAS_H - 28;
        ctx.save();
        ctx.shadowColor = '#ff8a3d';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffb066';
        ctx.fillRect(paddleXRef.current, paddleY, PADDLE_W, PADDLE_H);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(paddleXRef.current + 6, paddleY + 2, PADDLE_W - 12, 2);
        ctx.restore();

        // Ball
        const ball = ballRef.current;
        ctx.save();
        ctx.shadowColor = '#fff6e0';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#fff6e0';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Particles
        for (const p of particlesRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life * 2);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [addScore, resetBallOnPaddle, triggerShake]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = true;
      } else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (statusRef.current === 'idle' || statusRef.current === 'over') {
          startNewGame();
        } else {
          togglePause();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startNewGame, togglePause]);

  return (
    <GameLayout title="Breakout" color="#ff8a3d" icon={<Icon name="breakout" />}>
      <Confetti active={showConfetti} />

      <div className="game-toolbar">
        <div className="toolbar-group">
          <div className="stat-box-card" style={{ padding: '6px 12px' }}>
            <div className="stat-box-lbl">SCORE</div>
            <div className="stat-box-val" style={{ fontSize: 16 }}>
              {score.toLocaleString()}
            </div>
          </div>
          <div className="stat-box-card" style={{ padding: '6px 12px' }}>
            <div className="stat-box-lbl">BEST</div>
            <div className="stat-box-val" style={{ fontSize: 16 }}>
              {bestScore.toLocaleString()}
            </div>
          </div>
          <div className="stat-box-card" style={{ padding: '6px 12px' }}>
            <div className="stat-box-lbl">LVL</div>
            <div className="stat-box-val" style={{ fontSize: 16 }}>
              {level}
            </div>
          </div>
          <div className="stat-box-card" style={{ padding: '6px 12px' }}>
            <div className="stat-box-lbl">LIVES</div>
            <div className="stat-box-val" style={{ fontSize: 15, color: '#ff4d79' }}>
              {'♥'.repeat(Math.max(0, lives))}
            </div>
          </div>
        </div>
        <div className="toolbar-group">
          <button
            type="button"
            onClick={() => setStatsOpen(true)}
            className="btn-icon"
            aria-label="View statistics"
            title="Statistics"
          >
            <Icon name="chart" size={18} />
          </button>
          {(status === 'playing' || status === 'paused') && (
            <button type="button" onClick={togglePause} className="btn-secondary">
              {status === 'paused' ? 'Resume' : 'Pause'}
            </button>
          )}
          <button type="button" onClick={startNewGame} className="btn-primary">
            {status === 'idle' ? 'Start' : 'New Game'}
          </button>
        </div>
      </div>

      {status === 'over' && (
        <div className="game-message lost" style={{ marginBottom: 12 }}>
          GAME OVER — SCORE {score.toLocaleString()}
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              gap: 8,
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button type="button" onClick={startNewGame} className="btn-primary">
              Play Again
            </button>
            <ShareButton text={`Breakout Score: ${score} | Level: ${level}`} />
          </div>
        </div>
      )}

      <div
        className={shaking ? 'arcade-shake' : ''}
        style={{
          position: 'relative',
          display: 'inline-block',
          width: '100%',
          maxWidth: `min(${CANVAS_W}px, calc((100dvh - 210px) * 0.92))`,
          border: '2px solid rgba(255, 138, 61, 0.5)',
          borderRadius: 6,
          overflow: 'hidden',
          boxShadow: '0 0 24px rgba(255, 138, 61, 0.18)',
          touchAction: 'none',
          overscrollBehavior: 'none',
        }}
        onMouseMove={(e) => {
          if (statusRef.current === 'playing') movePaddleToClientX(e.clientX);
        }}
        onTouchStart={(e) => {
          if (statusRef.current === 'playing' && e.touches[0]) {
            movePaddleToClientX(e.touches[0].clientX);
          }
        }}
        onTouchMove={(e) => {
          if (statusRef.current === 'playing' && e.touches[0]) {
            movePaddleToClientX(e.touches[0].clientX);
          }
        }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          style={{ display: 'block', width: '100%', height: 'auto' }}
          aria-label="Breakout game board"
        />
        {status === 'idle' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(5, 9, 8, 0.72)',
              gap: 14,
              padding: 16,
            }}
          >
            <h2 style={{ fontFamily: 'var(--font-pixel)', fontSize: 18, color: '#ff8a3d' }}>
              BREAKOUT
            </h2>
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              Move mouse, drag, or use ← → keys
            </p>
            <button type="button" onClick={startNewGame} className="btn-primary">
              INSERT COIN / START
            </button>
          </div>
        )}
        {status === 'paused' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(5, 9, 8, 0.65)',
              fontFamily: 'var(--font-pixel)',
              fontSize: 20,
              color: '#ff8a3d',
            }}
          >
            PAUSED
          </div>
        )}
      </div>

      <div className="game-instructions">
        <p>← → / A D / Mouse / Touch drag to move paddle • Space / P to pause</p>
      </div>

      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        gameName="Breakout"
        stats={getStats('breakout')}
      />
    </GameLayout>
  );
}
