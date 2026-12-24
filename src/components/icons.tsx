import React from 'react';

export type IconName =
  | 'brand'
  | 'sudoku'
  | 'minesweeper'
  | 'game2048'
  | 'wordle'
  | 'nonogram'
  | 'snake'
  | 'sun'
  | 'moon'
  | 'contrast'
  | 'settings'
  | 'volume'
  | 'volumeX'
  | 'tetris'
  | 'breakout'
  | 'simon'
  | 'github'
  | 'trophy'
  | 'chart'
  | 'help'
  | 'crt';

type Props = {
  name: IconName;
  size?: number;
  className?: string;
};

export default function Icon({ name, size = 28, className }: Props) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    className,
    stroke: 'currentColor',
    fill: 'none',
    strokeWidth: 2,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true,
    focusable: false,
  };

  switch (name) {
    case 'brand':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="14" rx="1" />
          <path d="M7 20h10M10 18v2M14 18v2" />
          <path d="M7 11h4M9 9v4" />
          <rect x="14.5" y="9" width="2" height="2" fill="currentColor" stroke="none" />
          <rect x="16.5" y="11" width="2" height="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'sudoku':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" />
          <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
          <rect x="5" y="5" width="2" height="2" fill="currentColor" stroke="none" />
          <rect x="11" y="11" width="2" height="2" fill="currentColor" stroke="none" />
          <rect x="17" y="17" width="2" height="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'minesweeper':
      return (
        <svg {...common}>
          <rect x="7" y="7" width="10" height="10" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 5l-2 2M5 19l2-2M17 19l-2-2" />
          <rect x="9.5" y="9.5" width="2" height="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'game2048':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" />
          <rect x="13" y="3" width="8" height="8" fill="currentColor" fillOpacity="0.35" />
          <rect x="3" y="13" width="8" height="8" fill="currentColor" fillOpacity="0.2" />
          <rect x="13" y="13" width="8" height="8" />
        </svg>
      );
    case 'wordle':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="5" height="6" fill="currentColor" fillOpacity="0.3" />
          <rect x="9.5" y="5" width="5" height="6" />
          <rect x="16" y="5" width="5" height="6" fill="currentColor" fillOpacity="0.65" />
          <rect x="3" y="13" width="5" height="6" />
          <rect x="9.5" y="13" width="5" height="6" fill="currentColor" fillOpacity="0.85" />
          <rect x="16" y="13" width="5" height="6" />
        </svg>
      );
    case 'nonogram':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" />
          <rect x="3" y="3" width="6" height="6" fill="currentColor" stroke="none" />
          <rect x="15" y="3" width="6" height="6" fill="currentColor" stroke="none" />
          <rect x="9" y="9" width="6" height="6" fill="currentColor" stroke="none" />
          <rect x="3" y="15" width="6" height="6" fill="currentColor" stroke="none" />
          <rect x="15" y="15" width="6" height="6" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'snake':
      return (
        <svg {...common}>
          <path d="M4 18h10v-6H8V6h10" strokeWidth={2.5} />
          <rect x="17" y="4.5" width="3" height="3" fill="currentColor" stroke="none" />
          <rect x="4" y="10" width="2.5" height="2.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tetris':
      return (
        <svg {...common}>
          <rect x="3" y="15" width="6" height="6" fill="currentColor" fillOpacity="0.35" />
          <rect x="9" y="15" width="6" height="6" fill="currentColor" fillOpacity="0.6" />
          <rect x="15" y="15" width="6" height="6" fill="currentColor" fillOpacity="0.35" />
          <rect x="9" y="9" width="6" height="6" fill="currentColor" fillOpacity="0.85" />
        </svg>
      );
    case 'breakout':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="5" height="3" fill="currentColor" fillOpacity="0.85" />
          <rect x="9.5" y="4" width="5" height="3" fill="currentColor" fillOpacity="0.55" />
          <rect x="16" y="4" width="5" height="3" fill="currentColor" fillOpacity="0.85" />
          <rect x="3" y="8.5" width="5" height="3" fill="currentColor" fillOpacity="0.45" />
          <rect x="16" y="8.5" width="5" height="3" fill="currentColor" fillOpacity="0.65" />
          <rect x="11" y="13.5" width="3" height="3" fill="currentColor" stroke="none" />
          <rect x="7" y="18.5" width="10" height="2.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'simon':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" fill="currentColor" fillOpacity="0.85" />
          <rect x="13" y="3" width="8" height="8" fill="currentColor" fillOpacity="0.35" />
          <rect x="3" y="13" width="8" height="8" fill="currentColor" fillOpacity="0.35" />
          <rect x="13" y="13" width="8" height="8" fill="currentColor" fillOpacity="0.65" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 4.5l-2 2M4.5 19.5l2-2M17.5 19.5l-2-2" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M21 12.5A8.5 8.5 0 1 1 11.5 3a7 7 0 0 0 9.5 9.5z" />
        </svg>
      );
    case 'contrast':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4v16" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
      );
    case 'volume':
      return (
        <svg {...common}>
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12" />
        </svg>
      );
    case 'volumeX':
      return (
        <svg {...common}>
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M6 4h12v5a6 6 0 0 1-12 0V4z" />
          <path d="M6 6H3v2a3 3 0 0 0 3 3M18 6h3v2a3 3 0 0 1-3 3" />
          <path d="M12 15v4M8 20h8" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...common}>
          <path d="M4 20h16" />
          <rect x="6" y="12" width="3" height="8" fill="currentColor" fillOpacity="0.4" />
          <rect x="10.5" y="6" width="3" height="14" fill="currentColor" fillOpacity="0.7" />
          <rect x="15" y="9" width="3" height="11" fill="currentColor" fillOpacity="0.4" />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" />
          <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 4" />
          <rect x="11" y="16" width="2" height="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'crt':
      return (
        <svg {...common}>
          <rect x="2" y="4" width="20" height="14" />
          <path d="M8 21h8M12 18v3" />
          <path d="M5 8h14M5 11h14M5 14h14" opacity="0.55" />
        </svg>
      );
    case 'github':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
        </svg>
      );
    default:
      return null;
  }
}
