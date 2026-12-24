export type SimonPad = 0 | 1 | 2 | 3;

export const SIMON_PADS: Array<{ id: SimonPad; label: string; key: string; color: string }> = [
  { id: 0, label: '1', key: 'Q', color: '#38ff9c' },
  { id: 1, label: '2', key: 'W', color: '#ff4d79' },
  { id: 2, label: '3', key: 'A', color: '#ffb000' },
  { id: 3, label: '4', key: 'S', color: '#00e5ff' },
];

export function nextPad(prev?: SimonPad[]): SimonPad {
  const pick = Math.floor(Math.random() * 4) as SimonPad;
  // Slightly reduce long identical streaks for fun audio variety
  if (
    prev &&
    prev.length >= 2 &&
    prev[prev.length - 1] === pick &&
    prev[prev.length - 2] === pick
  ) {
    return ((pick + 1 + Math.floor(Math.random() * 3)) % 4) as SimonPad;
  }
  return pick;
}

export function getPlaybackInterval(round: number): number {
  return Math.max(260, 620 - round * 28);
}
