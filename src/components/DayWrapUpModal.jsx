import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, CheckCircle2, Clock, Video, Sparkles } from 'lucide-react';
import { offsetDateKey, toDateKey } from '../lib/planner';
import { formatLongDateES } from '../utils/dates';

const APHORISMS = [
  'Lo esencial no compite por atención: ocupa su lugar con claridad.',
  'Cerrar el día con orden es regalarle silencio creativo al mañana.',
  'Menos urgencia aparente, más decisiones deliberadas.',
];

export default function DayWrapUpModal({
  isOpen,
  items,
  recentSessions,
  motionProfile,
  onMovePendingToTomorrow,
  onClose,
}) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const tomorrowKey = useMemo(() => offsetDateKey(1), []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const summary = useMemo(() => {
    const todayItems = items.filter((i) => i.date === todayKey);
    const completed = todayItems.filter((i) => i.completed);
    const pending = todayItems.filter((i) => !i.completed);
    const meetings = todayItems.filter((i) => i.meetingPlatform !== 'none');
    const focusMinutes = (recentSessions || [])
      .filter((s) => s.completedAt?.startsWith(todayKey))
      .reduce((acc, s) => acc + (Number(s.durationMinutes) || 0), 0);
    const pct = todayItems.length > 0 ? Math.round((completed.length / todayItems.length) * 100) : 0;

    return { todayItems, completed, pending, meetings, focusMinutes, pct };
  }, [items, recentSessions, todayKey]);

  const aphorism = APHORISMS[new Date().getDate() % APHORISMS.length];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="wrapup-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E42]/55 backdrop-blur-md p-4"
          initial={motionProfile.backdrop.initial}
          animate={motionProfile.backdrop.animate}
          exit={motionProfile.backdrop.exit}
          onClick={onClose}
        >
          <motion.div
            key="wrapup-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wrapup-heading"
            initial={motionProfile.modalCard.initial}
            animate={motionProfile.modalCard.animate}
            exit={motionProfile.modalCard.exit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-[24px] border border-[#E5A93C]/35 bg-[#F6F4EC] shadow-lifted"
          >
            {/* Editorial Deep Navy Top Sheet */}
            <div className="relative bg-[#0B1E42] px-7 py-6 text-[#F6F4EC]">
              <button
                type="button"
                onClick={onClose}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white transition"
                aria-label="Cerrar resumen"
              >
                <X className="h-4 w-4" />
              </button>

              <p className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5A93C]">
                ✦ Cierre del Día · Kairos
              </p>
              <h2
                id="wrapup-heading"
                className="mt-1.5 font-serif text-3xl font-bold text-white capitalize"
              >
                {formatLongDateES(todayKey)}
              </h2>
              <p className="mt-2.5 font-serif italic text-sm text-[#F6F4EC]/80">
                “{aphorism}”
              </p>
            </div>

            {/* Playfair KPI Summary */}
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 text-center shadow-card">
                  <CheckCircle2 className="mx-auto h-4 w-4 text-[#1554D6]" />
                  <p className="mt-1.5 font-serif text-3xl font-bold tabular-nums text-[#0B1E42]">
                    {summary.completed.length}
                    <span className="text-base font-normal text-ink-subtle">
                      /{summary.todayItems.length}
                    </span>
                  </p>
                  <p className="mt-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-ink-subtle">
                    Completadas
                  </p>
                </div>

                <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 text-center shadow-card">
                  <Clock className="mx-auto h-4 w-4 text-[#E5A93C]" />
                  <p className="mt-1.5 font-serif text-3xl font-bold tabular-nums text-[#0B1E42]">
                    {summary.focusMinutes}
                    <span className="text-sm font-normal text-ink-subtle">m</span>
                  </p>
                  <p className="mt-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-ink-subtle">
                    Enfoque hoy
                  </p>
                </div>

                <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 text-center shadow-card">
                  <Video className="mx-auto h-4 w-4 text-[#0B1E42]" />
                  <p className="mt-1.5 font-serif text-3xl font-bold tabular-nums text-[#0B1E42]">
                    {summary.meetings.length}
                  </p>
                  <p className="mt-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-ink-subtle">
                    Reuniones
                  </p>
                </div>
              </div>

              {/* Completed Highlights */}
              {summary.completed.length > 0 && (
                <div className="rounded-2xl border border-black/[0.07] bg-white p-4">
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#1554D6]">
                    ✦ Logros registrados
                  </p>
                  <ul className="mt-2 space-y-1.5 max-h-28 overflow-y-auto">
                    {summary.completed.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2 text-xs text-[#1C1B18]"
                      >
                        <span className="text-[#E5A93C] font-bold">✦</span>
                        <span className="truncate">{item.title}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pending Rollover Action */}
              {summary.pending.length > 0 ? (
                <div className="rounded-2xl border border-[#E5A93C]/40 bg-[#FFFBF2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-xs font-bold text-[#0B1E42]">
                      {summary.pending.length}{' '}
                      {summary.pending.length === 1 ? 'pendiente sin cerrar' : 'pendientes sin cerrar'}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Puedes moverlos a mañana ({tomorrowKey}) con un clic para empezar limpio.
                    </p>
                  </div>
                  <button
                    id="wrapup-rollover-btn"
                    type="button"
                    onClick={() => {
                      onMovePendingToTomorrow(todayKey, tomorrowKey);
                      onClose();
                    }}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1E42] px-4 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#E5A93C] hover:bg-[#1554D6] hover:text-white transition"
                  >
                    Pasar a mañana
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#1554D6]/20 bg-[#EEF4FF]/70 p-4 flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-[#E5A93C] shrink-0" />
                  <p className="text-xs font-medium text-[#0B1E42]">
                    Día cerrado al 100%. Todo lo planeado para hoy quedó resuelto.
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#1554D6] px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
                >
                  Finalizar jornada
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
