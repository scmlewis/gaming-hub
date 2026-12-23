import React, { useCallback, useEffect, useRef, useState } from 'react';
import GameLayout from '../components/GameLayout';
import Icon from '../components/icons';
import DevPanel, { DevInfo, DevSection } from '../components/DevPanel';
import Confetti from '../components/Confetti';
import StatsModal from '../components/StatsModal';
import ShareButton from '../components/ShareButton';
import { STORAGE_KEYS } from '../constants';
import { recordGame, recordScore, getStats } from '../utils/stats';
import { audioService } from '../utils/audio';
import {
  Board,
  Tetromino,
  TetrominoType,
  BOARD_WIDTH,
  BOARD_HEIGHT,
  PIECE_COLORS,
  createBag,
  createEmptyBoard,
  createTetromino,
  rotatePiece,
  getKickOffsets,
  isValidPosition,
  placePiece,
  clearLines,
  getGhostPosition,
  checkGameOver,
  LINE_SCORES,
} from '../utils/tetris';
import '../styles/tetris.css';

type GameState = 'idle' | 'playing' | 'paused' | 'over';

function calculateLevel(linesCleared: number, startLevel: number): number {
  return startLevel + Math.floor(linesCleared / 10);
}

function getDropInterval(level: number): number {
  return Math.max(55, 800 - (level - 1) * 55);
}

export default function TetrisPage() {
  const [board, setBoard] = useState<Board>(createEmptyBoard());
  const [currentPiece, setCurrentPiece] = useState<Tetromino | null>(null);
  const [nextQueue, setNextQueue] = useState<Tetromino[]>([]);
  const [holdPiece, setHoldPiece] = useState<Tetromino | null>(null);
  const [canHold, setCanHold] = useState(true);
  const [gameState, setGameState] = useState<GameState>('idle');
  const [score, setScore] = useState(0);
  const [linesCleared, setLinesCleared] = useState(0);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [bestScore, setBestScore] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TETRIS_BEST);
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [showConfetti, setShowConfetti] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  const dropIntervalRef = useRef<number | null>(null);
  const boardRef = useRef<Board>(createEmptyBoard());
  const pieceRef = useRef<Tetromino | null>(null);
  const bagRef = useRef<TetrominoType[]>([]);
  const nextQueueRef = useRef<Tetromino[]>([]);
  const holdPieceRef = useRef<TetrominoType | null>(null);
  const canHoldRef = useRef(true);
  const scoreRef = useRef(0);
  const linesRef = useRef(0);
  const levelRef = useRef(1);
  const comboRef = useRef(0);
  const bestScoreRef = useRef(bestScore);
  const gameStateRef = useRef<GameState>('idle');
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    bestScoreRef.current = bestScore;
  }, [bestScore]);

  const triggerHaptic = useCallback((ms: number) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 220);
  }, []);

  const drawFromBag = useCallback((): Tetromino => {
    if (bagRef.current.length === 0) {
      bagRef.current = createBag();
    }
    const type = bagRef.current.pop()!;
    return createTetromino(type);
  }, []);

  const fillQueue = useCallback(() => {
    while (nextQueueRef.current.length < 3) {
      nextQueueRef.current.push(drawFromBag());
    }
    setNextQueue([...nextQueueRef.current]);
  }, [drawFromBag]);

  const clearDropInterval = useCallback(() => {
    if (dropIntervalRef.current !== null) {
      clearInterval(dropIntervalRef.current);
      dropIntervalRef.current = null;
    }
  }, []);

  const updateScore = useCallback((points: number) => {
    scoreRef.current += points;
    setScore(scoreRef.current);
    if (scoreRef.current > bestScoreRef.current) {
      bestScoreRef.current = scoreRef.current;
      setBestScore(scoreRef.current);
      try {
        localStorage.setItem(STORAGE_KEYS.TETRIS_BEST, String(scoreRef.current));
      } catch {
        // ignore storage error
      }
      recordScore('tetris', scoreRef.current);
    }
  }, []);

  const spawnNextPiece = useCallback((): Tetromino => {
    fillQueue();
    const next = nextQueueRef.current.shift()!;
    fillQueue();
    pieceRef.current = next;
    setCurrentPiece(next);
    canHoldRef.current = true;
    setCanHold(true);
    return next;
  }, [fillQueue]);

  const lockPiece = useCallback(() => {
    const piece = pieceRef.current;
    if (!piece) return;

    const color = PIECE_COLORS[piece.type];
    const newBoard = placePiece(boardRef.current, piece.shape, piece.position, color);
    const { board: clearedBoard, linesCleared: cleared } = clearLines(newBoard);

    if (cleared > 0) {
      comboRef.current += 1;
      setCombo(comboRef.current);

      const newLines = linesRef.current + cleared;
      linesRef.current = newLines;
      setLinesCleared(newLines);

      const newLevel = calculateLevel(newLines, 1);
      levelRef.current = newLevel;
      setLevel(newLevel);

      const baseScore = LINE_SCORES[Math.min(cleared, 4)] * levelRef.current;
      const comboBonus = comboRef.current > 1 ? 50 * (comboRef.current - 1) * levelRef.current : 0;
      updateScore(baseScore + comboBonus);

      audioService.playLineClear(cleared);
      if (cleared === 4) {
        setShowConfetti(true);
        triggerShake();
        window.setTimeout(() => setShowConfetti(false), 1800);
      }
    } else {
      comboRef.current = 0;
      setCombo(0);
      audioService.playDrop();
    }

    boardRef.current = clearedBoard;
    setBoard(clearedBoard);

    // Check game over against the actual upcoming piece from the queue
    fillQueue();
    const upcoming = nextQueueRef.current[0];
    if (checkGameOver(clearedBoard, upcoming.shape, upcoming.position)) {
      setGameState('over');
      gameStateRef.current = 'over';
      clearDropInterval();
      recordScore('tetris', scoreRef.current);
      recordGame('tetris', false);
      audioService.playExplosion();
      triggerShake();
      return;
    }

    spawnNextPiece();
  }, [clearDropInterval, fillQueue, spawnNextPiece, triggerShake, updateScore]);

  const movePiece = useCallback((dx: number, dy: number): boolean => {
    const piece = pieceRef.current;
    if (!piece) return false;
    const newPos = { x: piece.position.x + dx, y: piece.position.y + dy };
    if (isValidPosition(boardRef.current, piece.shape, newPos)) {
      const updated = { ...piece, position: newPos };
      pieceRef.current = updated;
      setCurrentPiece(updated);
      if (dy === 0) audioService.playClick();
      return true;
    }
    return false;
  }, []);

  const rotate = useCallback((dir: 1 | -1) => {
    const piece = pieceRef.current;
    if (!piece || piece.type === 'O') return;
    const rotated = rotatePiece(piece.shape, dir);
    const kicks = getKickOffsets(piece.type);
    for (const kick of kicks) {
      const newPos = { x: piece.position.x + kick.x, y: piece.position.y + kick.y };
      if (isValidPosition(boardRef.current, rotated, newPos)) {
        const updated = { shape: rotated, position: newPos, type: piece.type };
        pieceRef.current = updated;
        setCurrentPiece(updated);
        audioService.playRotate();
        return;
      }
    }
  }, []);

  const rotateCW = useCallback(() => rotate(1), [rotate]);
  const rotateCCW = useCallback(() => rotate(-1), [rotate]);

  const hardDrop = useCallback(() => {
    const piece = pieceRef.current;
    if (!piece) return;
    const ghost = getGhostPosition(boardRef.current, piece.shape, piece.position);
    const dropDistance = ghost.y - piece.position.y;
    updateScore(dropDistance * 2);
    const dropped = { ...piece, position: ghost };
    pieceRef.current = dropped;
    setCurrentPiece(dropped);
    triggerHaptic(15);
    triggerShake();
    lockPiece();
  }, [lockPiece, triggerHaptic, triggerShake, updateScore]);

  const softDrop = useCallback(() => {
    if (movePiece(0, 1)) {
      updateScore(1);
    }
  }, [movePiece, updateScore]);

  const holdCurrentPiece = useCallback(() => {
    if (!canHoldRef.current) return;
    const piece = pieceRef.current;
    if (!piece) return;

    canHoldRef.current = false;
    setCanHold(false);

    const prevHeldType = holdPieceRef.current;
    holdPieceRef.current = piece.type;
    setHoldPiece(createTetromino(piece.type));

    if (prevHeldType) {
      const fresh = createTetromino(prevHeldType);
      pieceRef.current = fresh;
      setCurrentPiece(fresh);
    } else {
      spawnNextPiece();
    }
    audioService.playMove();
  }, [spawnNextPiece]);

  const startDropInterval = useCallback(() => {
    clearDropInterval();
    const interval = getDropInterval(levelRef.current);
    dropIntervalRef.current = window.setInterval(() => {
      if (gameStateRef.current !== 'playing') return;
      const piece = pieceRef.current;
      if (!piece) return;
      if (
        isValidPosition(boardRef.current, piece.shape, {
          x: piece.position.x,
          y: piece.position.y + 1,
        })
      ) {
        const next = { ...piece, position: { x: piece.position.x, y: piece.position.y + 1 } };
        pieceRef.current = next;
        setCurrentPiece(next);
      } else {
        lockPiece();
      }
    }, interval);
  }, [clearDropInterval, lockPiece]);

  const startNewGame = useCallback(() => {
    clearDropInterval();
    const emptyBoard = createEmptyBoard();
    boardRef.current = emptyBoard;
    setBoard(emptyBoard);
    scoreRef.current = 0;
    linesRef.current = 0;
    levelRef.current = 1;
    comboRef.current = 0;
    setScore(0);
    setLinesCleared(0);
    setLevel(1);
    setCombo(0);
    setShowConfetti(false);

    bagRef.current = createBag();
    nextQueueRef.current = [];
    holdPieceRef.current = null;
    setHoldPiece(null);
    canHoldRef.current = true;
    setCanHold(true);

    fillQueue();
    const first = nextQueueRef.current.shift()!;
    fillQueue();
    pieceRef.current = first;
    setCurrentPiece(first);

    setGameState('playing');
    gameStateRef.current = 'playing';

    window.setTimeout(() => {
      startDropInterval();
    }, 80);
  }, [clearDropInterval, fillQueue, startDropInterval]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (gameStateRef.current !== 'playing' && gameStateRef.current !== 'paused') return;

      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (gameStateRef.current === 'playing') {
          setGameState('paused');
          gameStateRef.current = 'paused';
          clearDropInterval();
        } else if (gameStateRef.current === 'paused') {
          setGameState('playing');
          gameStateRef.current = 'playing';
          startDropInterval();
        }
        return;
      }

      if (gameStateRef.current !== 'playing') return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          movePiece(-1, 0);
          break;
        case 'ArrowRight':
          e.preventDefault();
          movePiece(1, 0);
          break;
        case 'ArrowDown':
          e.preventDefault();
          softDrop();
          break;
        case 'ArrowUp':
        case 'x':
        case 'X':
          e.preventDefault();
          rotateCW();
          break;
        case 'z':
        case 'Z':
          e.preventDefault();
          rotateCCW();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          holdCurrentPiece();
          break;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    movePiece,
    softDrop,
    rotateCW,
    rotateCCW,
    hardDrop,
    holdCurrentPiece,
    clearDropInterval,
    startDropInterval,
  ]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (gameStateRef.current !== 'playing') return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStartRef.current || gameStateRef.current !== 'playing') return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;
      const elapsed = Date.now() - touchStartRef.current.time;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      touchStartRef.current = null;

      if (absDx < 15 && absDy < 15 && elapsed < 300) {
        rotateCW();
        triggerHaptic(5);
        return;
      }
      if (dy > 60 && absDy > absDx) {
        hardDrop();
        return;
      }
      if (absDx > absDy && absDx > 30) {
        movePiece(dx > 0 ? 1 : -1, 0);
      } else if (absDy > absDx && absDy > 30 && dy < 0) {
        softDrop();
      }
    },
    [movePiece, softDrop, rotateCW, hardDrop, triggerHaptic]
  );

  useEffect(() => {
    if (gameState === 'playing') {
      startDropInterval();
    }
  }, [level, gameState, startDropInterval]);

  useEffect(() => {
    if (gameState === 'paused') {
      clearDropInterval();
    }
  }, [gameState, clearDropInterval]);

  useEffect(() => {
    return () => clearDropInterval();
  }, [clearDropInterval]);

  const displayBoard = (() => {
    const merged = board.map((row) => [...row]);

    if (currentPiece && gameState === 'playing') {
      const ghost = getGhostPosition(board, currentPiece.shape, currentPiece.position);
      const ghostColor = PIECE_COLORS[currentPiece.type] + '38';
      for (let r = 0; r < currentPiece.shape.length; r++) {
        for (let c = 0; c < currentPiece.shape[r].length; c++) {
          if (currentPiece.shape[r][c]) {
            const x = ghost.x + c;
            const y = ghost.y + r;
            if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH && merged[y][x] === null) {
              merged[y][x] = ghostColor;
            }
          }
        }
      }
    }

    if (currentPiece && (gameState === 'playing' || gameState === 'paused')) {
      const color = PIECE_COLORS[currentPiece.type];
      for (let r = 0; r < currentPiece.shape.length; r++) {
        for (let c = 0; c < currentPiece.shape[r].length; c++) {
          if (currentPiece.shape[r][c]) {
            const x = currentPiece.position.x + c;
            const y = currentPiece.position.y + r;
            if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
              merged[y][x] = color;
            }
          }
        }
      }
    }

    return merged;
  })();

  const renderPreview = (piece: Tetromino | null, size = 4) => {
    if (!piece) return <div className="tetris-preview-empty" />;
    const previewBoard: (string | null)[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => null)
    );
    const offsetX = Math.floor((size - piece.shape[0].length) / 2);
    const offsetY = Math.floor((size - piece.shape.length) / 2);
    const color = PIECE_COLORS[piece.type];

    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (piece.shape[r][c]) {
          const y = offsetY + r;
          const x = offsetX + c;
          if (y >= 0 && y < size && x >= 0 && x < size) {
            previewBoard[y][x] = color;
          }
        }
      }
    }

    return (
      <div className="tetris-preview-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {previewBoard.flat().map((cell, i) => (
          <div
            key={i}
            className={`tetris-preview-cell ${cell ? 'filled' : ''}`}
            style={cell ? { backgroundColor: cell, boxShadow: `0 0 6px ${cell}88` } : undefined}
          />
        ))}
      </div>
    );
  };

  return (
    <GameLayout title="Tetris" color="#b388ff" icon={<Icon name="tetris" />}>
      <Confetti active={showConfetti} />

      <div className="tetris-toolbar">
        <div className="toolbar-group">
          <button
            onClick={() => setStatsOpen(true)}
            className="btn-icon"
            aria-label="View statistics"
            title="Statistics"
          >
            <Icon name="chart" size={18} />
          </button>
          {(gameState === 'playing' || gameState === 'paused') && (
            <button
              onClick={() => {
                if (gameState === 'playing') {
                  setGameState('paused');
                  gameStateRef.current = 'paused';
                  clearDropInterval();
                } else {
                  setGameState('playing');
                  gameStateRef.current = 'playing';
                  startDropInterval();
                }
              }}
              className="btn-secondary"
            >
              {gameState === 'paused' ? 'Resume' : 'Pause'}
            </button>
          )}
          <button onClick={startNewGame} className="btn-primary">
            {gameState === 'idle' ? 'Start Game' : 'New Game'}
          </button>
        </div>
      </div>

      {gameState === 'idle' && (
        <div className="tetris-idle-screen">
          <div className="tetris-idle-icon">🕹️</div>
          <h2>PRESS START</h2>
          <p>7-bag randomizer • SRS kicks • Hold & 3-piece preview</p>
          <button onClick={startNewGame} className="btn-primary tetris-start-btn">
            Start Game
          </button>
          {bestScore > 0 && (
            <p className="tetris-idle-best">HI-SCORE: {bestScore.toLocaleString()}</p>
          )}
        </div>
      )}

      {(gameState === 'playing' || gameState === 'paused' || gameState === 'over') && (
        <div className={`tetris-container ${shaking ? 'arcade-shake' : ''}`}>
          <div className="tetris-side-panel tetris-left-panel">
            <div className="tetris-score-box">
              <div className="tetris-score-label">HOLD</div>
              {renderPreview(holdPiece, 4)}
              {!canHold && <div className="tetris-hold-locked">Locked</div>}
            </div>
            {combo > 1 && (
              <div className="tetris-score-box" style={{ borderColor: '#38ff9c' }}>
                <div className="tetris-score-label">COMBO</div>
                <div className="tetris-score-value" style={{ color: '#38ff9c' }}>
                  ×{combo}
                </div>
              </div>
            )}
          </div>

          <div className="tetris-board-wrapper">
            <div
              className={`tetris-board ${gameState === 'paused' ? 'paused' : ''}`}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {displayBoard.map((row, r) =>
                row.map((cell, c) => (
                  <div
                    key={`${r}-${c}`}
                    className={`tetris-cell ${cell ? 'filled' : ''} ${
                      cell && cell.length > 7 ? 'ghost' : ''
                    }`}
                    style={
                      cell
                        ? {
                            backgroundColor: cell,
                            boxShadow:
                              cell.length <= 7
                                ? `inset 0 0 0 1px rgba(255,255,255,0.28)`
                                : undefined,
                          }
                        : undefined
                    }
                  />
                ))
              )}
            </div>
            {gameState === 'paused' && (
              <div className="tetris-pause-overlay">
                <div className="tetris-pause-text">PAUSED</div>
              </div>
            )}
          </div>

          <div className="tetris-side-panel tetris-right-panel">
            <div className="tetris-score-box">
              <div className="tetris-score-label">NEXT</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {nextQueue.slice(0, 3).map((p, idx) => (
                  <div
                    key={idx}
                    style={{
                      opacity: idx === 0 ? 1 : 0.72,
                      transform: idx === 0 ? 'none' : 'scale(0.86)',
                    }}
                  >
                    {renderPreview(p, 4)}
                  </div>
                ))}
              </div>
            </div>
            <div className="tetris-score-box">
              <div className="tetris-score-label">SCORE</div>
              <div className="tetris-score-value">{score.toLocaleString()}</div>
            </div>
            <div className="tetris-score-box">
              <div className="tetris-score-label">LEVEL</div>
              <div className="tetris-score-value">{level}</div>
            </div>
            <div className="tetris-score-box">
              <div className="tetris-score-label">LINES</div>
              <div className="tetris-score-value">{linesCleared}</div>
            </div>
            <div className="tetris-score-box">
              <div className="tetris-score-label">BEST</div>
              <div className="tetris-score-value">{bestScore.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      {gameState === 'over' && (
        <div className="game-message lost">
          GAME OVER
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
              Play Again
            </button>
            <ShareButton
              text={`Tetris Score: ${score} | Level: ${level} | Lines: ${linesCleared}`}
            />
          </div>
        </div>
      )}

      <div className="game-instructions">
        <p>
          <span className="desktop-only">
            ← → Move • ↓ Soft Drop • Space Hard Drop • ↑/X Rotate CW • Z Rotate CCW • C Hold • P
            Pause
          </span>
          <span className="mobile-only">
            ◀ ▶ Move • ▼ Soft Drop • ↻ Rotate • ⤓ Hard Drop • Hold to swap piece
          </span>
        </p>
      </div>

      {(gameState === 'playing' || gameState === 'paused') && (
        <div className="tetris-mobile-controls mobile-only">
          <div className="tetris-mobile-row">
            <button
              className="tetris-mobile-btn"
              onTouchStart={(e) => {
                e.preventDefault();
                movePiece(-1, 0);
              }}
              aria-label="Move left"
            >
              ◀
            </button>
            <button
              className="tetris-mobile-btn"
              onTouchStart={(e) => {
                e.preventDefault();
                softDrop();
              }}
              aria-label="Soft drop"
            >
              ▼
            </button>
            <button
              className="tetris-mobile-btn"
              onTouchStart={(e) => {
                e.preventDefault();
                movePiece(1, 0);
              }}
              aria-label="Move right"
            >
              ▶
            </button>
          </div>
          <div className="tetris-mobile-row">
            <button
              className={`tetris-mobile-btn tetris-mobile-hold ${!canHold ? 'disabled' : ''}`}
              onTouchStart={(e) => {
                e.preventDefault();
                holdCurrentPiece();
              }}
              disabled={!canHold}
              aria-label="Hold piece"
            >
              Hold
            </button>
            <button
              className="tetris-mobile-btn tetris-mobile-rotate"
              onTouchStart={(e) => {
                e.preventDefault();
                rotateCW();
                triggerHaptic(5);
              }}
              aria-label="Rotate"
            >
              ↻
            </button>
            <button
              className="tetris-mobile-btn tetris-mobile-drop"
              onTouchStart={(e) => {
                e.preventDefault();
                hardDrop();
              }}
              aria-label="Hard drop"
            >
              ⤓
            </button>
          </div>
        </div>
      )}

      <p className="tetris-mobile-note mobile-only">
        Best played with a keyboard for precise control
      </p>

      <DevPanel title="Tetris Dev Tools">
        <DevSection title="Game Info">
          <DevInfo label="Score" value={score} />
          <DevInfo label="Level" value={level} />
          <DevInfo label="Lines" value={linesCleared} />
          <DevInfo label="State" value={gameState} />
          <DevInfo label="Best" value={bestScore} />
          <DevInfo label="Drop Interval" value={`${getDropInterval(level)}ms`} />
        </DevSection>
        <DevSection title="Actions">
          <div className="dev-actions">
            <button onClick={() => updateScore(1000)} className="btn-secondary">
              Add 1000 Points
            </button>
            <button onClick={startNewGame} className="btn-secondary">
              Reset Game
            </button>
          </div>
        </DevSection>
      </DevPanel>

      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        gameName="Tetris"
        stats={getStats('tetris')}
      />
    </GameLayout>
  );
}
