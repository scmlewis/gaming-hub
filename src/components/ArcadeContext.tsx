import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { audioService } from '../utils/audio';

export type PhosphorTheme = 'green' | 'amber' | 'cyan' | 'synth';

type ToastItem = {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
};

type ArcadeContextValue = {
  crtEnabled: boolean;
  toggleCrt: () => void;
  phosphor: PhosphorTheme;
  setPhosphor: (theme: PhosphorTheme) => void;
  muted: boolean;
  toggleMute: () => void;
  volume: number;
  setVolume: (v: number) => void;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
};

const CRT_KEY = 'gaming_hub_crt';
const PHOSPHOR_KEY = 'gaming_hub_phosphor';
const VALID_PHOSPHORS: PhosphorTheme[] = ['green', 'amber', 'cyan', 'synth'];

function readBoolStorage(key: string, fallback: boolean): boolean {
  try {
    const val = window.localStorage.getItem(key);
    if (val === null) return fallback;
    return val === 'true';
  } catch {
    return fallback;
  }
}

function readPhosphor(): PhosphorTheme {
  try {
    const val = window.localStorage.getItem(PHOSPHOR_KEY);
    if (val && VALID_PHOSPHORS.includes(val as PhosphorTheme)) {
      return val as PhosphorTheme;
    }
  } catch {
    // ignore
  }
  return 'green';
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

const ArcadeContext = createContext<ArcadeContextValue>({
  crtEnabled: true,
  toggleCrt: () => {},
  phosphor: 'green',
  setPhosphor: () => {},
  muted: false,
  toggleMute: () => {},
  volume: 0.7,
  setVolume: () => {},
  showToast: () => {},
});

export function ArcadeProvider({ children }: { children: React.ReactNode }) {
  const [crtEnabled, setCrtEnabled] = useState<boolean>(() => readBoolStorage(CRT_KEY, true));
  const [phosphor, setPhosphorState] = useState<PhosphorTheme>(() => readPhosphor());
  const [muted, setMuted] = useState<boolean>(() => audioService.isMuted());
  const [volume, setVolumeState] = useState<number>(() => audioService.getVolume());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.setAttribute('data-crt', crtEnabled ? 'on' : 'off');
    document.documentElement.setAttribute('data-phosphor', phosphor);
    writeStorage(CRT_KEY, String(crtEnabled));
    writeStorage(PHOSPHOR_KEY, phosphor);
  }, [crtEnabled, phosphor]);

  const toggleCrt = useCallback(() => {
    setCrtEnabled((prev) => !prev);
  }, []);

  const setPhosphor = useCallback((theme: PhosphorTheme) => {
    setPhosphorState(theme);
  }, []);

  const toggleMute = useCallback(() => {
    const next = audioService.toggleMute();
    setMuted(next);
  }, []);

  const setVolume = useCallback((v: number) => {
    audioService.setVolume(v);
    setVolumeState(v);
    if (v > 0 && audioService.isMuted()) {
      audioService.setMuted(false);
      setMuted(false);
    }
  }, []);

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  }, []);

  return (
    <ArcadeContext.Provider
      value={{
        crtEnabled,
        toggleCrt,
        phosphor,
        setPhosphor,
        muted,
        toggleMute,
        volume,
        setVolume,
        showToast,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className="crt-toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`crt-toast crt-toast-${t.tone}`}>
              {t.message}
            </div>
          ))}
        </div>
      )}
    </ArcadeContext.Provider>
  );
}

export function useArcade() {
  return useContext(ArcadeContext);
}
