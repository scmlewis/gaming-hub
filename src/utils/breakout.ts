export type Brick = {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
  points: number;
};

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
};

export const CANVAS_W = 480;
export const CANVAS_H = 520;
export const PADDLE_W = 92;
export const PADDLE_H = 12;
export const BALL_R = 7;

export const ROW_COLORS = ['#ff4d79', '#ff8a3d', '#ffb000', '#38ff9c', '#00e5ff', '#b388ff'];

export function createLevelBricks(level: number): Brick[] {
  const rows = Math.min(6, 4 + Math.floor((level - 1) / 2));
  const cols = 8;
  const padX = 18;
  const topOffset = 52;
  const gap = 6;
  const brickW = (CANVAS_W - padX * 2 - gap * (cols - 1)) / cols;
  const brickH = 18;

  const bricks: Brick[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Alternate reinforced bricks on higher levels
      const hp = level >= 2 && r < Math.min(2, level - 1) ? 2 : 1;
      const color = ROW_COLORS[r % ROW_COLORS.length];
      bricks.push({
        x: padX + c * (brickW + gap),
        y: topOffset + r * (brickH + gap),
        w: brickW,
        h: brickH,
        hp,
        maxHp: hp,
        color,
        points: (rows - r) * 10 * hp,
      });
    }
  }
  return bricks;
}

export function getBallSpeed(level: number): number {
  return Math.min(440, 270 + (level - 1) * 32);
}
