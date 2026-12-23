import React from 'react';

type Props = {
  size?: number;
  remainingCounts?: Record<number, number>;
  onPress: (key: number | 'clear' | 'backspace') => void;
};

const vibrate = (ms = 14) => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      // ignore
    }
  }
};

export default function NumericKeypad({ size = 9, remainingCounts, onPress }: Props) {
  const cols = size === 6 ? 6 : 5;
  return (
    <div className="sudoku-mobile-keypad" role="group" aria-label="Number pad">
      <div
        className="sudoku-keypad-numbers"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: size }, (_, i) => i + 1).map((n) => {
          const remaining = remainingCounts?.[n];
          const isComplete = remaining === 0;
          return (
            <button
              key={n}
              type="button"
              className={`sudoku-keypad-number ${isComplete ? 'is-complete' : ''}`}
              onClick={() => {
                vibrate();
                onPress(n);
              }}
              title={typeof remaining === 'number' ? `${remaining} remaining` : `Enter ${n}`}
              aria-label={`Number ${n}`}
            >
              <span className="sudoku-keypad-digit">{n}</span>
              {typeof remaining === 'number' && (
                <span className="sudoku-keypad-count">{remaining}</span>
              )}
            </button>
          );
        })}
        {size === 9 && (
          <button
            type="button"
            className="sudoku-keypad-number sudoku-keypad-clear"
            onClick={() => {
              vibrate();
              onPress('clear');
            }}
            aria-label="Clear cell"
            title="Clear cell"
          >
            ⌫
          </button>
        )}
      </div>
    </div>
  );
}
