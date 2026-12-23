import React, { useState } from 'react';

type Props = {
  text: string;
  label?: string;
};

export default function ShareButton({ text, label = 'Share' }: Props) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  function fallbackCopy(value: string): boolean {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  function handleShare() {
    const done = (ok: boolean) => {
      setStatus(ok ? 'copied' : 'error');
      setTimeout(() => setStatus('idle'), 2000);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => done(true))
        .catch(() => done(fallbackCopy(text)));
    } else {
      done(fallbackCopy(text));
    }
  }

  return (
    <button onClick={handleShare} className="btn-secondary" style={{ fontSize: '13px' }}>
      {status === 'copied' ? '✓ Copied!' : status === 'error' ? 'Copy failed' : label}
    </button>
  );
}
