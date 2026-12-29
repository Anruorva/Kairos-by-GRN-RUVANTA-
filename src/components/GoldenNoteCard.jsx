import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Trash2, X, Sparkles } from 'lucide-react';
import { createId } from '../lib/planner';

/**
 * Refined Top-Bar Golden Note Emblem ("Nota Dorada ✦").
 * - Minimal antique-gold icon trigger in the top bar (zero sidebar clutter).
 * - Hover shows a delicate floating gold preview card on desktop.
 * - Click opens the clean floating Golden Note popover/modal to edit & check reminders.
 */
export default function GoldenNoteTrigger({
  locale = 'es',
  goldenNote,
  onUpdateGoldenNote,
  motionProfile,
}) {
  const isEn = locale === 'en';
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [newReminder, setNewReminder] = useState('');
  const wrapperRef = useRef(null);

  const reminders = goldenNote?.reminders || [];
  const pendingCount = reminders.filter((r) => !r.done).length;
  const hasNoteContent = Boolean((goldenNote?.content || '').trim());

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const handleAddReminder = (e) => {
    e.preventDefault();
    const cleaned = newReminder.trim();
    if (!cleaned) return;
    onUpdateGoldenNote({
      reminders: [
        ...reminders,
        { id: createId('grem'), text: cleaned, done: false },
      ],
    });
    setNewReminder('');
  };

  const handleToggleReminder = (id) => {
    onUpdateGoldenNote({
      reminders: reminders.map((r) => (r.id === id ? { ...r, done: !r.done } : r)),
    });
  };

  const handleDeleteReminder = (id) => {
    onUpdateGoldenNote({
      reminders: reminders.filter((r) => r.id !== id),
    });
  };

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Minimal Gold Foil Icon Button */}
      <button
        id="topbar-golden-note-btn"
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={isEn ? 'Golden Note' : 'Nota Dorada'}
        title={isEn ? 'Golden Note ✦' : 'Nota Dorada ✦'}
        className={`relative inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-all ${
          open
            ? 'border-[#C8881D] bg-[#E5A93C] text-[#0B1E42] shadow-sm'
            : 'border-[#E5A93C]/65 bg-[#FFF8E4] text-[#9A6810] hover:border-[#E5A93C] hover:bg-[#FDECC2] hover:text-[#0B1E42]'
        }`}
      >
        <Sparkles className="h-3.5 w-3.5" />
        {pendingCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#0B1E42] px-1 font-display text-[8.5px] font-bold tabular-nums text-[#E5A93C]">
            {pendingCount}
          </span>
        )}
      </button>

      {/* Delicate Hover Preview (Desktop only, when closed) */}
      <AnimatePresence>
        {hovered && !open && (hasNoteContent || pendingCount > 0) && (
          <motion.div
            key="gold-hover-preview"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:block pointer-events-none absolute right-0 top-11 z-50 w-64 overflow-hidden rounded-2xl border border-[#E5A93C]/70 p-3.5 shadow-lifted"
            style={{
              background: 'linear-gradient(155deg, #FFFDF5 0%, #FDF1CE 100%)',
              color: '#0B1E42',
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1"
              style={{
                background: 'linear-gradient(90deg, #C8881D, #E5A93C, #F7D47A)',
              }}
            />
            <p className="font-display text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#8A5A10]">
              ✦ {goldenNote?.title || (isEn ? 'Golden Note' : 'Nota Dorada')}
            </p>
            {hasNoteContent && (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#0B1E42]/85">
                {goldenNote.content}
              </p>
            )}
            {pendingCount > 0 && (
              <p className="mt-2 text-[10.5px] font-medium text-[#8A5A10]">
                {pendingCount}{' '}
                {isEn
                  ? pendingCount === 1
                    ? 'reminder awaiting'
                    : 'reminders awaiting'
                  : pendingCount === 1
                    ? 'recordatorio pendiente'
                    : 'recordatorios pendientes'}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Floating Gold Popover */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="gold-popover"
            role="dialog"
            aria-label={isEn ? 'Golden Note' : 'Nota Dorada'}
            initial={
              motionProfile?.isReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 8, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              motionProfile?.isReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 6, scale: 0.97 }
            }
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-11 z-50 w-[calc(100vw-24px)] sm:w-[340px] overflow-hidden rounded-2xl border border-[#E5A93C] p-4 shadow-lifted"
            style={{
              background:
                'linear-gradient(155deg, #FFFBF0 0%, #FDEEC7 60%, #F9E2A8 100%)',
              color: '#0B1E42',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
              style={{
                background:
                  'linear-gradient(90deg, #C8881D 0%, #E5A93C 50%, #F7D47A 75%, #C8881D 100%)',
              }}
            />

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="h-3.5 w-3.5 text-[#9A6810] shrink-0" />
                <input
                  type="text"
                  value={goldenNote?.title || ''}
                  onChange={(e) => onUpdateGoldenNote({ title: e.target.value })}
                  className="min-w-0 flex-1 bg-transparent font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B1E42] placeholder:text-[#0B1E42]/45 focus:outline-none"
                  placeholder={isEn ? 'GOLDEN REMINDER ✦' : 'NOTA DORADA ✦'}
                />
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-[#0B1E42]/60 hover:bg-[#0B1E42]/10 hover:text-[#0B1E42] transition"
                aria-label={isEn ? 'Close' : 'Cerrar'}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <textarea
              value={goldenNote?.content || ''}
              onChange={(e) => onUpdateGoldenNote({ content: e.target.value })}
              rows={3}
              placeholder={
                isEn
                  ? 'Write what you must never forget...'
                  : 'Escribe aquí lo que no quieres olvidar...'
              }
              className="mt-2.5 w-full resize-none rounded-xl border border-[#C8881D]/25 bg-white/70 px-3 py-2 text-xs leading-relaxed text-[#0B1E42] placeholder:text-[#0B1E42]/45 focus:border-[#0B1E42] focus:bg-white focus:outline-none"
            />

            <div className="mt-2.5 space-y-1.5 max-h-[160px] overflow-y-auto pr-0.5">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="group flex items-start gap-2 rounded-lg bg-white/65 px-2.5 py-1.5 border border-[#C8881D]/15"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleReminder(rem.id)}
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                      rem.done
                        ? 'border-[#0B1E42] bg-[#0B1E42] text-[#E5A93C]'
                        : 'border-[#9A6810]/60 bg-white hover:border-[#0B1E42]'
                    }`}
                    aria-label={rem.text}
                  >
                    {rem.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </button>
                  <span
                    className={`min-w-0 flex-1 text-xs leading-snug ${
                      rem.done ? 'line-through text-[#0B1E42]/45' : 'font-medium text-[#0B1E42]'
                    }`}
                  >
                    {rem.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteReminder(rem.id)}
                    className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 rounded p-0.5 text-[#0B1E42]/45 hover:text-red-700 transition"
                    aria-label={isEn ? 'Delete' : 'Eliminar'}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddReminder} className="mt-2.5 flex items-center gap-1.5">
              <input
                type="text"
                value={newReminder}
                onChange={(e) => setNewReminder(e.target.value)}
                placeholder={isEn ? '+ Quick gold reminder...' : '+ Recordatorio dorado...'}
                className="min-w-0 flex-1 rounded-lg border border-[#C8881D]/30 bg-white/80 px-2.5 py-1.5 text-xs text-[#0B1E42] placeholder:text-[#0B1E42]/45 focus:border-[#0B1E42] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1E42] text-[#E5A93C] hover:bg-[#1554D6] hover:text-white transition"
                aria-label={isEn ? 'Add' : 'Añadir'}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
