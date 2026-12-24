import React, { useCallback, useEffect, useRef, useState } from 'react';
import GameLayout from '../components/GameLayout';
import Icon from '../components/icons';
import StatsModal from '../components/StatsModal';
import ShareButton from '../components/ShareButton';
import { STORAGE_KEYS } from '../constants';
import { audioService } from '../utils/audio';
import { getStats, recordGame, recordScore } from '../utils/stats';
import { SIMON_PADS, SimonPad, getPlaybackInterval, nextPad } from '../utils/simon';

type Phase = 'idle' | 'showing' | 'input' | 'over';

export default function SimonPage() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [round, setRound] = useState(0);
  const [bestRound, setBestRound] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SIMON_BEST);
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [activePad, setActivePad] = useState<SimonPad | null>(null);
  const [strictMode, setStrictMode] = useState(false);
  const [statusText, setStatusText] = useState('PRESS START');
  const [statsOpen, setStatsOpen] = useState(false);

  const sequenceRef = useRef<SimonPad[]>([]);
  const inputIdxRef = useRef(0);
  const phaseRef = useRef<Phase>('idle');
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const flashPad = useCallback(
    (pad: SimonPad, durationMs: number) => {
      setActivePad(pad);
      audioService.playSimonTone(pad, Math.max(0.14, durationMs / 1000));
      schedule(() => setActivePad((cur) => (cur === pad ? null : cur)), durationMs);
    },
    [schedule]
  );

  const playSequence = useCallback(
    (seq: SimonPad[]) => {
      clearTimers();
      phaseRef.current = 'showing';
      setPhase('showing');
      setStatusText('WATCH & LISTEN...');
      const step = getPlaybackInterval(seq.length);

      seq.forEach((pad, idx) => {
        schedule(() => flashPad(pad, step * 0.62), 360 + idx * step);
      });

      schedule(() => {
        inputIdxRef.current = 0;
        phaseRef.current = 'input';
        setPhase('input');
        setStatusText('YOUR TURN');
      }, 360 + seq.length * step + 120);
    },
    [clearTimers, flashPad, schedule]
  );

  const updateBest = useCallback((val: number) => {
    setBestRound((prev) => {
      if (val > prev) {
        try {
          localStorage.setItem(STORAGE_KEYS.SIMON_BEST, String(val));
        } catch {
          // ignore
        }
        recordScore('simon', val);
        return val;
      }
      return prev;
    });
  }, []);

  const startNewGame = useCallback(() => {
    clearTimers();
    const first = nextPad();
    sequenceRef.current = [first];
    setRound(1);
    playSequence([first]);
  }, [clearTimers, playSequence]);

  const handlePadPress = useCallback(
    (pad: SimonPad) => {
      if (phaseRef.current !== 'input') return;
      flashPad(pad, 200);

      const expected = sequenceRef.current[inputIdxRef.current];
      if (pad !== expected) {
        audioService.playError();
        if (!strictMode && sequenceRef.current.length > 0) {
          setStatusText('TRY AGAIN!');
          phaseRef.current = 'showing';
          setPhase('showing');
          schedule(() => playSequence(sequenceRef.current), 700);
        } else {
          phaseRef.current = 'over';
          setPhase('over');
          setStatusText(`GAME OVER — ROUND ${sequenceRef.current.length}`);
          recordScore('simon', Math.max(0, sequenceRef.current.length - 1));
          recordGame('simon', false);
        }
        return;
      }

      inputIdxRef.current += 1;
      if (inputIdxRef.current >= sequenceRef.current.length) {
        const clearedRound = sequenceRef.current.length;
        updateBest(clearedRound);
        if (clearedRound >= 6) {
          recordGame('simon', true);
        }
        const nextSeq = [...sequenceRef.current, nextPad(sequenceRef.current)];
        sequenceRef.current = nextSeq;
        setRound(nextSeq.length);
        phaseRef.current = 'showing';
        setPhase('showing');
        setStatusText('NICE!');
        schedule(() => playSequence(nextSeq), 620);
      }
    },
    [flashPad, playSequence, schedule, strictMode, updateBest]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const map: Record<string, SimonPad> = {
        '1': 0,
        q: 0,
        Q: 0,
        '2': 1,
        w: 1,
        W: 1,
        '3': 2,
        a: 2,
        A: 2,
        '4': 3,
        s: 3,
        S: 3,
      };
      if (e.key in map) {
        handlePadPress(map[e.key]);
      } else if (e.key === ' ' && (phaseRef.current === 'idle' || phaseRef.current === 'over')) {
        e.preventDefault();
        startNewGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePadPress, startNewGame]);

  return (
    <GameLayout title="Simon" color="#38ff9c" icon={<Icon name="simon" />}>
      <div className="game-toolbar">
        <div className="toolbar-group">
          <div className="stat-box-card" style={{ padding: '6px 14px' }}>
            <div className="stat-box-lbl">ROUND</div>
            <div className="stat-box-val" style={{ fontSize: 18 }}>
              {round}
            </div>
          </div>
          <div className="stat-box-card" style={{ padding: '6px 14px' }}>
            <div className="stat-box-lbl">BEST</div>
            <div className="stat-box-val" style={{ fontSize: 18 }}>
              {bestRound}
            </div>
          </div>
        </div>
        <div className="toolbar-group">
          <button
            type="button"
            onClick={() => setStrictMode((v) => !v)}
            className={`btn-secondary ${strictMode ? 'selected' : ''}`}
          >
            {strictMode ? 'Strict: ON' : 'Strict: OFF'}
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
          <button type="button" onClick={startNewGame} className="btn-primary">
            {phase === 'idle' ? 'Start' : 'Restart'}
          </button>
        </div>
      </div>

      <div
        style={{
          fontFamily: 'var(--font-pixel)',
          fontSize: 12,
          color:
            phase === 'over' ? '#ff4d79' : phase === 'input' ? '#38ff9c' : 'var(--text-secondary)',
          marginBottom: 18,
          minHeight: 20,
        }}
      >
        {statusText}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 14,
          maxWidth: 360,
          margin: '0 auto 20px',
        }}
      >
        {SIMON_PADS.map((pad) => {
          const isLit = activePad === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              onClick={() => handlePadPress(pad.id)}
              disabled={phase === 'showing' || phase === 'idle'}
              aria-label={`Simon pad ${pad.label}`}
              style={{
                aspectRatio: '1 / 1',
                borderRadius: 10,
                border: `2px solid ${pad.color}`,
                background: isLit ? pad.color : `${pad.color}22`,
                boxShadow: isLit
                  ? `0 0 34px ${pad.color}, inset 0 0 20px rgba(255,255,255,0.45)`
                  : `inset 0 0 18px ${pad.color}18`,
                color: isLit ? '#04120b' : pad.color,
                fontFamily: 'var(--font-mono)',
                fontSize: 18,
                fontWeight: 800,
                cursor: phase === 'input' ? 'pointer' : 'default',
                transform: isLit ? 'scale(0.97)' : 'scale(1)',
                transition: 'transform 0.08s ease, background 0.08s ease, box-shadow 0.08s ease',
              }}
            >
              <div>{pad.label}</div>
              <div style={{ fontSize: 11, opacity: 0.72, marginTop: 4 }}>[{pad.key}]</div>
            </button>
          );
        })}
      </div>

      {phase === 'over' && (
        <div className="game-message lost" style={{ marginBottom: 14 }}>
          Reached Round {round}
          <div style={{ marginTop: 8, display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button type="button" onClick={startNewGame} className="btn-primary">
              Play Again
            </button>
            <ShareButton text={`Simon Says: Reached Round ${round} | Best: ${bestRound}`} />
          </div>
        </div>
      )}

      <div className="game-instructions">
        <p>Tap pads or press 1-4 / Q W A S • Strict ON ends immediately on a mistake</p>
      </div>

      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        gameName="Simon Says"
        stats={getStats('simon')}
      />
    </GameLayout>
  );
}
