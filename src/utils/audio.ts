// Safe localStorage helpers for browser and test environments
function safeGetStorage(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function safeSetStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

// Retro Arcade Web Audio API Synthesizer for Gaming Hub
let audioCtx: AudioContext | null = null;
let isMutedGlobal: boolean | null = null;
let volumeGlobal: number | null = null;

function ensurePrefsLoaded() {
  if (isMutedGlobal === null) {
    isMutedGlobal = safeGetStorage('gaming_hub_mute') === 'true';
  }
  if (volumeGlobal === null) {
    const saved = Number(safeGetStorage('gaming_hub_volume'));
    volumeGlobal = Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.7;
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  duration: number,
  gainLevel: number,
  delay = 0
) {
  ensurePrefsLoaded();
  if (isMutedGlobal || !volumeGlobal) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const peak = Math.max(0.001, gainLevel * volumeGlobal);

  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
  if (endFreq !== startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.01, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.01);
}

export const audioService = {
  isMuted() {
    ensurePrefsLoaded();
    return Boolean(isMutedGlobal);
  },

  setMuted(muted: boolean) {
    ensurePrefsLoaded();
    isMutedGlobal = muted;
    safeSetStorage('gaming_hub_mute', String(muted));
  },

  toggleMute() {
    ensurePrefsLoaded();
    const next = !isMutedGlobal;
    this.setMuted(next);
    return next;
  },

  getVolume() {
    ensurePrefsLoaded();
    return volumeGlobal ?? 0.7;
  },

  setVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    volumeGlobal = clamped;
    safeSetStorage('gaming_hub_volume', String(clamped));
  },

  playClick() {
    playTone('square', 520, 260, 0.045, 0.06);
  },

  playMove() {
    playTone('triangle', 280, 460, 0.08, 0.06);
  },

  playRotate() {
    playTone('square', 380, 620, 0.055, 0.05);
  },

  playDrop() {
    playTone('sawtooth', 160, 55, 0.1, 0.11);
  },

  playLineClear(lines = 1) {
    if (lines >= 4) {
      this.playTetris();
      return;
    }
    const base = 330 + lines * 70;
    playTone('square', base, base * 1.25, 0.08, 0.08, 0);
    playTone('square', base * 1.25, base * 1.5, 0.1, 0.08, 0.06);
  },

  playTetris() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => playTone('square', f, f * 1.02, 0.14, 0.08, i * 0.055));
  },

  playEat() {
    playTone('square', 440, 880, 0.06, 0.08, 0);
    playTone('square', 660, 1180, 0.08, 0.06, 0.05);
  },

  playMerge(value = 4) {
    const pitch = Math.min(980, 220 + Math.log2(Math.max(2, value)) * 68);
    playTone('triangle', pitch, pitch * 1.25, 0.09, 0.08);
  },

  playFlip() {
    playTone('triangle', 320, 420, 0.06, 0.05);
  },

  playFlag() {
    playTone('square', 640, 820, 0.05, 0.06);
  },

  playHint() {
    playTone('sine', 523.25, 783.99, 0.12, 0.08, 0);
    playTone('sine', 783.99, 1046.5, 0.16, 0.06, 0.08);
  },

  playError() {
    playTone('sawtooth', 180, 110, 0.14, 0.1, 0);
    playTone('sawtooth', 140, 90, 0.14, 0.08, 0.09);
  },

  playBrickHit(row = 0) {
    const freq = 320 + (5 - Math.min(5, row)) * 90;
    playTone('square', freq, freq * 1.18, 0.055, 0.065);
  },

  playPaddleHit() {
    playTone('triangle', 220, 310, 0.05, 0.08);
  },

  playSimonTone(pad: 0 | 1 | 2 | 3, duration = 0.28) {
    const freqs = [329.63, 261.63, 220.0, 164.81]; // E4, C4, A3, E3
    playTone('square', freqs[pad], freqs[pad], duration, 0.085);
  },

  playSuccess() {
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, idx) => playTone('square', freq, freq, 0.14, 0.05, idx * 0.055));
  },

  playExplosion() {
    ensurePrefsLoaded();
    if (isMutedGlobal || !volumeGlobal) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.45);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32 * volumeGlobal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
    noise.stop(ctx.currentTime + 0.45);
  },

  playWin() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.08, 0.16, 0.24, 0.36, 0.46];
    fanfare.forEach((freq, idx) => {
      playTone('square', freq, freq, idx === fanfare.length - 1 ? 0.38 : 0.12, 0.06, delays[idx]);
    });
  },
};
