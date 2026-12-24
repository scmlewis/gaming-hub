import React, { useEffect, useRef } from 'react';
import { GameId } from '../utils/stats';

type Props = {
  gameId: GameId;
  color: string;
};

export default function GamePreview({ gameId, color }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const W = canvas.width;
    const H = canvas.height;
    let rafId = 0;

    function draw(t: number) {
      if (!ctx) return;
      ctx.fillStyle = '#040807';
      ctx.fillRect(0, 0, W, H);

      // Faint CRT dot grid
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let x = 8; x < W; x += 12) {
        for (let y = 8; y < H; y += 12) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      if (gameId === 'tetris') {
        const blocks = [
          { x: 24, y: 38, w: 12, h: 12, c: '#00e5ff' },
          { x: 38, y: 38, w: 12, h: 12, c: '#00e5ff' },
          { x: 52, y: 38, w: 12, h: 12, c: '#00e5ff' },
          { x: 66, y: 38, w: 12, h: 12, c: '#ffb000' },
          { x: 118, y: 38, w: 12, h: 12, c: '#ff4d79' },
          { x: 132, y: 38, w: 12, h: 12, c: '#ff4d79' },
          { x: 132, y: 24, w: 12, h: 12, c: '#b388ff' },
          { x: 186, y: 38, w: 12, h: 12, c: '#38ff9c' },
          { x: 200, y: 38, w: 12, h: 12, c: '#38ff9c' },
        ];
        blocks.forEach((b) => {
          ctx.fillStyle = b.c;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        });
        const dropY = ((t / 45) % 28) + 4;
        ctx.fillStyle = '#b388ff';
        ctx.fillRect(88, dropY, 10, 10);
        ctx.fillRect(99, dropY, 10, 10);
        ctx.fillRect(110, dropY, 10, 10);
        ctx.fillRect(99, dropY - 11, 10, 10);
      } else if (gameId === 'snake') {
        const segCount = 7;
        const step = t / 180;
        for (let i = segCount - 1; i >= 0; i--) {
          const sx = ((step * 18 - i * 11) % (W + 40)) - 20;
          const sy = 27 + Math.sin(step * 0.7 - i * 0.45) * 10;
          ctx.fillStyle = i === 0 ? '#8ef5ff' : color;
          ctx.globalAlpha = i === 0 ? 1 : 0.45 + (1 - i / segCount) * 0.45;
          ctx.fillRect(sx, sy - 5, 9, 9);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ff4d79';
        const pulse = 3 + Math.sin(t / 160) * 1.2;
        ctx.fillRect(W - 36 - pulse / 2, 24 - pulse / 2, 6 + pulse, 6 + pulse);
      } else if (gameId === 'wordle') {
        const states = ['#38ff9c', '#ffb000', '#2a3330', '#38ff9c', '#38ff9c'];
        const letters = ['R', 'E', 'T', 'R', 'O'];
        for (let i = 0; i < 5; i++) {
          const x = 44 + i * 32;
          const pulse = Math.floor((t / 350) % 5) === i ? -2 : 0;
          ctx.fillStyle = states[i];
          ctx.fillRect(x, 14 + pulse, 26, 26);
          ctx.fillStyle = i === 2 ? '#c5d6ce' : '#06120c';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(letters[i], x + 13, 27 + pulse);
        }
      } else if (gameId === 'game2048') {
        const vals = [2, 4, 16, 64, 256];
        const bgs = ['#3a3326', '#5e4b2a', '#a86416', '#e08200', '#ffb000'];
        for (let i = 0; i < 5; i++) {
          const x = 22 + i * 42;
          const lift = Math.floor((t / 400) % 5) === i ? -2 : 0;
          ctx.fillStyle = bgs[i];
          ctx.fillRect(x, 13 + lift, 34, 28);
          ctx.fillStyle = i >= 3 ? '#1a0f00' : '#fff4db';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(vals[i]), x + 17, 27 + lift);
        }
      } else if (gameId === 'minesweeper') {
        const size = 14;
        const cols = 12;
        const offsetX = 22;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < cols; c++) {
            const idx = r * cols + c;
            const revealed = (idx * 7) % 3 !== 0;
            const isFlag = idx === 5 || idx === 19 || idx === 28;
            ctx.fillStyle = revealed ? '#121917' : '#252f2c';
            ctx.fillRect(offsetX + c * (size + 2), 4 + r * (size + 2), size, size);
            if (isFlag) {
              ctx.fillStyle = '#ff4d79';
              ctx.fillRect(offsetX + c * (size + 2) + 4, 4 + r * (size + 2) + 3, 6, 8);
            } else if (revealed && idx % 4 === 0) {
              ctx.fillStyle = idx % 8 === 0 ? '#00e5ff' : '#38ff9c';
              ctx.font = 'bold 9px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(
                String((idx % 3) + 1),
                offsetX + c * (size + 2) + 7,
                4 + r * (size + 2) + 7
              );
            }
          }
        }
      } else if (gameId === 'sudoku') {
        const startX = 64;
        const nums = ['5', '·', '3', '·', '7', '1', '·', '4', '9'];
        ctx.strokeStyle = 'rgba(124, 156, 255, 0.35)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 9; i++) {
          const x = startX + i * 13;
          ctx.strokeRect(x, 12, 13, 14);
          ctx.strokeRect(x, 28, 13, 14);
          const highlight = Math.floor((t / 450) % 9) === i;
          if (highlight) {
            ctx.fillStyle = 'rgba(124, 156, 255, 0.25)';
            ctx.fillRect(x, 12, 13, 14);
          }
          ctx.fillStyle = highlight ? '#ffffff' : '#7c9cff';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nums[i], x + 6.5, 19);
        }
      } else if (gameId === 'nonogram') {
        const heart = ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'];
        const startX = 94;
        const pulse = 0.72 + Math.sin(t / 260) * 0.25;
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            const on = heart[r][c] === 'X';
            ctx.fillStyle = on ? color : 'rgba(255,255,255,0.06)';
            ctx.globalAlpha = on ? pulse : 1;
            ctx.fillRect(startX + c * 9, 5 + r * 9, 7, 7);
          }
        }
        ctx.globalAlpha = 1;
      } else if (gameId === 'breakout') {
        const cols = 8;
        const bw = 22;
        const gap = 4;
        const ox = 18;
        const rowColors = ['#ff4d79', '#ffb000', '#38ff9c'];
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < cols; c++) {
            if ((r + c) % 7 === 0) continue;
            ctx.fillStyle = rowColors[r];
            ctx.fillRect(ox + c * (bw + gap), 6 + r * 8, bw, 6);
          }
        }
        const px = 90 + Math.sin(t / 450) * 65;
        ctx.fillStyle = '#ffb066';
        ctx.fillRect(px, 44, 46, 5);
        const bx = 113 + Math.sin(t / 320) * 70;
        const by = 28 + Math.abs(Math.sin(t / 240)) * 13;
        ctx.fillStyle = '#fff6e0';
        ctx.fillRect(bx - 3, by - 3, 6, 6);
      } else if (gameId === 'simon') {
        const pads = ['#38ff9c', '#ff4d79', '#ffb000', '#00e5ff'];
        const lit = Math.floor(t / 450) % 4;
        for (let i = 0; i < 4; i++) {
          const x = 44 + i * 40;
          ctx.fillStyle = pads[i];
          ctx.globalAlpha = i === lit ? 1 : 0.25;
          ctx.fillRect(x, 12, 30, 30);
        }
        ctx.globalAlpha = 1;
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    }

    draw(0);
    return () => cancelAnimationFrame(rafId);
  }, [gameId, color]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={54}
      className="game-card-preview"
      aria-hidden="true"
    />
  );
}
