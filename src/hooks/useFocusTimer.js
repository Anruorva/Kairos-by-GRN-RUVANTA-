import { useEffect, useCallback, useRef } from 'react';

/**
 * Soft synthesized bell chime via Web Audio API (offline-safe, zero MP3 assets).
 */
function playFocusChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.13);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.075, now + idx * 0.13 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.13 + 0.85);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.13);
      osc.stop(now + idx * 0.13 + 0.9);
    });
  } catch {
    // Optional chime may be blocked before user interaction
  }
}

export function formatClock(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Reload-persistent 1–60 minute focus timer backed by `endsAt` epoch timestamp
 * in localStorage (`state.focus`), preserving progress across refreshes and
 * recording the last 3 completed sessions.
 */
export function useFocusTimer(focusState, onPatchFocus, onCompleteSession) {
  const onPatchRef = useRef(onPatchFocus);
  const onCompleteRef = useRef(onCompleteSession);
  onPatchRef.current = onPatchFocus;
  onCompleteRef.current = onCompleteSession;

  const durationMinutes = Math.max(1, Math.min(60, Number(focusState.durationMinutes) || 25));
  const totalSeconds = durationMinutes * 60;
  const remainingSeconds = Math.max(0, Math.min(totalSeconds, Number(focusState.remainingSeconds) || 0));
  const isRunning = Boolean(focusState.isRunning);
  const endsAt = typeof focusState.endsAt === 'number' ? focusState.endsAt : null;

  // On mount or while running, synchronize strictly against `endsAt` so reloads keep exact time
  useEffect(() => {
    if (!isRunning || !endsAt) return undefined;

    const syncTick = () => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      if (left <= 0) {
        if (focusState.soundEnabled !== false) {
          playFocusChime();
        }
        onCompleteRef.current?.(durationMinutes);
        return false;
      }
      if (left !== focusState.remainingSeconds) {
        onPatchRef.current({ remainingSeconds: left });
      }
      return true;
    };

    const stillRunning = syncTick();
    if (!stillRunning) return undefined;

    const interval = window.setInterval(() => {
      const ok = syncTick();
      if (!ok) window.clearInterval(interval);
    }, 500);

    return () => window.clearInterval(interval);
  }, [isRunning, endsAt, durationMinutes, focusState.soundEnabled, focusState.remainingSeconds]);

  const setDurationMinutes = useCallback(
    (minutes) => {
      const safe = Math.max(1, Math.min(60, Math.round(Number(minutes) || 25)));
      onPatchRef.current({
        durationMinutes: safe,
        remainingSeconds: safe * 60,
        isRunning: false,
        endsAt: null,
      });
    },
    []
  );

  const toggleRunning = useCallback(() => {
    if (isRunning) {
      const left = endsAt ? Math.max(1, Math.ceil((endsAt - Date.now()) / 1000)) : remainingSeconds;
      onPatchRef.current({
        isRunning: false,
        endsAt: null,
        remainingSeconds: left,
      });
      return;
    }

    const startFrom = remainingSeconds > 0 ? remainingSeconds : totalSeconds;
    onPatchRef.current({
      isRunning: true,
      remainingSeconds: startFrom,
      endsAt: Date.now() + startFrom * 1000,
    });
  }, [isRunning, endsAt, remainingSeconds, totalSeconds]);

  const reset = useCallback(() => {
    onPatchRef.current({
      isRunning: false,
      endsAt: null,
      remainingSeconds: totalSeconds,
    });
  }, [totalSeconds]);

  const completeEarly = useCallback(() => {
    const elapsedSeconds = Math.max(60, totalSeconds - remainingSeconds);
    const loggedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    if (focusState.soundEnabled !== false) {
      playFocusChime();
    }
    onCompleteRef.current?.(loggedMinutes);
  }, [totalSeconds, remainingSeconds, focusState.soundEnabled]);

  const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;

  return {
    durationMinutes,
    totalSeconds,
    remainingSeconds,
    formattedTime: formatClock(remainingSeconds),
    progress,
    isRunning,
    setDurationMinutes,
    toggleRunning,
    reset,
    completeEarly,
  };
}
