import { useState, useEffect, useCallback, useRef } from 'react';

export const POMODORO_MODES = {
  focus: {
    id: 'focus',
    label: 'Enfoque',
    shortLabel: '25:00',
    accent: 'var(--brand-primary)',
    description: 'Bloque de concentración profunda sin interrupciones.',
  },
  shortBreak: {
    id: 'shortBreak',
    label: 'Pausa Corta',
    shortLabel: '05:00',
    accent: 'var(--accent-gold)',
    description: 'Respira, hidrátate y descansa la vista 5 minutos.',
  },
  longBreak: {
    id: 'longBreak',
    label: 'Pausa Larga',
    shortLabel: '15:00',
    accent: 'var(--brand-secondary)',
    description: 'Recarga energía tras completar tu ciclo creativo.',
  },
};

/**
 * Synthesize a soft warm bell chime via Web Audio API (no external audio assets).
 */
function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.9);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.95);
    });
  } catch {
    // Audio playback is optional and may be blocked before user gesture
  }
}

export function formatClock(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function usePomodoro(pomodoroConfig, onSessionComplete, onConfigChange) {
  const [mode, setMode] = useState('focus');
  const [isRunning, setIsRunning] = useState(false);

  const getDurationForMode = useCallback(
    (targetMode) => {
      if (targetMode === 'shortBreak') return (pomodoroConfig.shortBreakMinutes || 5) * 60;
      if (targetMode === 'longBreak') return (pomodoroConfig.longBreakMinutes || 15) * 60;
      return (pomodoroConfig.focusMinutes || 25) * 60;
    },
    [
      pomodoroConfig.focusMinutes,
      pomodoroConfig.shortBreakMinutes,
      pomodoroConfig.longBreakMinutes,
    ]
  );

  const [secondsLeft, setSecondsLeft] = useState(() => getDurationForMode('focus'));
  const completeCallbackRef = useRef(onSessionComplete);
  completeCallbackRef.current = onSessionComplete;

  const totalSeconds = getDurationForMode(mode);
  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;

  // Keep secondsLeft aligned when user updates durations while paused
  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(getDurationForMode(mode));
    }
  }, [mode, getDurationForMode, isRunning]);

  // Accurate 1-second tick timer
  useEffect(() => {
    if (!isRunning) return undefined;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setIsRunning(false);
          if (pomodoroConfig.soundEnabled !== false) {
            playGentleChime();
          }
          if (mode === 'focus') {
            completeCallbackRef.current?.();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, mode, pomodoroConfig.soundEnabled]);

  const switchMode = useCallback(
    (nextMode) => {
      setIsRunning(false);
      setMode(nextMode);
      setSecondsLeft(getDurationForMode(nextMode));
    },
    [getDurationForMode]
  );

  const toggleRunning = useCallback(() => {
    setSecondsLeft((prev) => (prev === 0 ? getDurationForMode(mode) : prev));
    setIsRunning((prev) => !prev);
  }, [getDurationForMode, mode]);

  const reset = useCallback(() => {
    setIsRunning(false);
    setSecondsLeft(getDurationForMode(mode));
  }, [getDurationForMode, mode]);

  const completeEarly = useCallback(() => {
    setIsRunning(false);
    if (mode === 'focus') {
      if (pomodoroConfig.soundEnabled !== false) {
        playGentleChime();
      }
      completeCallbackRef.current?.();
      switchMode('shortBreak');
    } else {
      switchMode('focus');
    }
  }, [mode, pomodoroConfig.soundEnabled, switchMode]);

  const updateDuration = useCallback(
    (targetMode, minutes) => {
      const safe = Math.max(1, Math.min(90, Number(minutes) || 25));
      const key =
        targetMode === 'shortBreak'
          ? 'shortBreakMinutes'
          : targetMode === 'longBreak'
            ? 'longBreakMinutes'
            : 'focusMinutes';
      onConfigChange({ [key]: safe });
    },
    [onConfigChange]
  );

  return {
    mode,
    modeMeta: POMODORO_MODES[mode],
    secondsLeft,
    totalSeconds,
    formattedTime: formatClock(secondsLeft),
    progress,
    isRunning,
    switchMode,
    toggleRunning,
    reset,
    completeEarly,
    updateDuration,
  };
}
