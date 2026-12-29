import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StickyNote, X, Trash2, Plus } from 'lucide-react';
import { POSTIT_TONES, getPostItToneMeta } from '../lib/planner';

/**
 * Compact formal GRN Ruvanta Post-it stuck directly inside a calendar day cell.
 * Animated tactile stick-on entrance + delicate paper curl corner.
 */
export function MiniCalendarPostIt({ postIt, reducedMotion = false }) {
  const tone = getPostItToneMeta(postIt.tone);

  return (
    <motion.div
      layout={!reducedMotion}
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 1.14, y: -8, rotate: (postIt.tilt || -1) * 2.5 }
      }
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
        rotate: reducedMotion ? 0 : postIt.tilt || -0.8,
      }}
      exit={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.9, y: -6, rotate: 6, transition: { duration: 0.18 } }
      }
      whileHover={reducedMotion ? undefined : { y: -2, rotate: 0, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      style={{
        backgroundColor: tone.bg,
        color: tone.text,
        borderColor: tone.border,
      }}
      className="relative overflow-hidden rounded-[6px] border px-1.5 pt-1.5 pb-1 shadow-sm"
    >
      {/* Top branded adhesive strip */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{ backgroundColor: tone.strip }}
      />
      <p className="truncate text-[10px] font-medium leading-tight pr-2">
        <span className="text-[#E5A93C] mr-0.5 font-bold">✦</span>
        {postIt.text}
      </p>
      {/* Subtle folded corner */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-2 w-2"
        style={{
          background: `linear-gradient(135deg, ${tone.fold} 50%, rgba(255,255,255,0.65) 50%)`,
        }}
      />
    </motion.div>
  );
}

/**
 * Full formal executive GRN RUVANTA® Post-it card displayed inside DayZoom
 * and Calendar Post-it tray, with paper fold, subtle tilt, tone picker, and peel-off exit.
 */
export function FormalPostItCard({
  postIt,
  locale = 'es',
  reducedMotion = false,
  onUpdate,
  onDelete,
}) {
  const tone = getPostItToneMeta(postIt.tone);
  const isNavy = postIt.tone === 'navy';

  return (
    <motion.div
      layout={!reducedMotion}
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 1.09, y: -12, rotate: (postIt.tilt || -1) * 2.4 }
      }
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
        rotate: reducedMotion ? 0 : postIt.tilt || -0.8,
      }}
      exit={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.92, y: -14, rotate: 8, transition: { duration: 0.22 } }
      }
      whileHover={reducedMotion ? undefined : { y: -3, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      style={{
        backgroundColor: tone.bg,
        color: tone.text,
        borderColor: tone.border,
      }}
      className="relative overflow-hidden rounded-xl border p-3.5 pt-4 shadow-editorial"
    >
      {/* Executive adhesive top strip */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1.5"
        style={{ backgroundColor: tone.strip }}
      />

      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`font-display text-[9px] font-bold uppercase tracking-[0.18em] ${
            isNavy ? 'text-[#E5A93C]' : 'text-[#0B1E42]/65'
          }`}
        >
          ✦ KAIROS · GRN RUVANTA®
        </span>
        <button
          type="button"
          onClick={() => onDelete(postIt.id)}
          className={`rounded p-1 transition ${
            isNavy
              ? 'text-white/55 hover:text-red-300'
              : 'text-[#0B1E42]/45 hover:text-red-600'
          }`}
          title={locale === 'en' ? 'Peel off Post-it' : 'Despegar Post-it'}
          aria-label="Delete Post-it"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <textarea
        value={postIt.text}
        onChange={(e) => onUpdate(postIt.id, { text: e.target.value })}
        rows={2}
        className={`w-full resize-none bg-transparent text-xs font-medium leading-relaxed focus:outline-none ${
          isNavy ? 'text-[#F6F4EC] placeholder:text-white/40' : 'text-[#0B1E42] placeholder:text-ink-subtle'
        }`}
      />

      {/* Formal tone switcher */}
      <div className="mt-2 flex items-center justify-between pr-4">
        <div className="flex items-center gap-1.5">
          {POSTIT_TONES.map((sw) => (
            <button
              key={sw.id}
              type="button"
              onClick={() => onUpdate(postIt.id, { tone: sw.id })}
              title={locale === 'en' ? sw.labelEn : sw.labelEs}
              className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                postIt.tone === sw.id
                  ? 'scale-125 ring-2 ring-[#E5A93C] ring-offset-1'
                  : 'hover:scale-110'
              }`}
              style={{
                backgroundColor: sw.bg,
                borderColor: sw.strip,
              }}
            />
          ))}
        </div>
        <span className="text-[9.5px] opacity-55 tabular-nums">{postIt.date}</span>
      </div>

      {/* Tactile folded corner */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-4 w-4"
        style={{
          background: `linear-gradient(135deg, ${tone.fold} 49%, rgba(246,244,236,0.9) 51%)`,
        }}
      />
    </motion.div>
  );
}

/**
 * Quick Formal Post-it Modal to stick a branded note onto any calendar date.
 */
export function QuickPostItModal({
  isOpen,
  locale = 'es',
  defaultDate,
  motionProfile,
  onAddPostIt,
  onClose,
}) {
  const isEn = locale === 'en';
  const [date, setDate] = useState(defaultDate);
  const [text, setText] = useState('');
  const [tone, setTone] = useState('gold-foil');

  React.useEffect(() => {
    if (isOpen) {
      setDate(defaultDate);
      setText('');
      setTone('gold-foil');
    }
  }, [isOpen, defaultDate]);

  const selectedTone = getPostItToneMeta(tone);
  const isNavy = tone === 'navy';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddPostIt({
      date,
      text: text.trim(),
      tone,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="postit-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E42]/45 backdrop-blur-sm p-4"
          initial={motionProfile.backdrop.initial}
          animate={motionProfile.backdrop.animate}
          exit={motionProfile.backdrop.exit}
          onClick={onClose}
        >
          <motion.div
            key="postit-modal-card"
            role="dialog"
            aria-modal="true"
            initial={
              motionProfile.isReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.08, y: -16, rotate: -2 }
            }
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            exit={
              motionProfile.isReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            transition={motionProfile.editorial}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: selectedTone.bg,
              color: selectedTone.text,
              borderColor: selectedTone.border,
            }}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border p-5 pt-6 shadow-lifted"
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-2"
              style={{ backgroundColor: selectedTone.strip }}
            />

            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <StickyNote className="h-4 w-4 text-[#E5A93C]" />
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em]">
                  ✦ {isEn ? 'Editorial Post-it · GRN' : 'Post-it Editorial · GRN'}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 opacity-70 hover:opacity-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block font-display text-[9.5px] font-bold uppercase tracking-wider opacity-70 mb-1">
                  {isEn ? 'Calendar Date' : 'Fecha en calendario'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none ${
                    isNavy
                      ? 'border-white/20 bg-white/10 text-white'
                      : 'border-black/15 bg-white/85 text-[#0B1E42]'
                  }`}
                />
              </div>

              <div>
                <label className="block font-display text-[9.5px] font-bold uppercase tracking-wider opacity-70 mb-1">
                  {isEn ? 'Formal note' : 'Nota breve'}
                </label>
                <textarea
                  autoFocus
                  required
                  rows={3}
                  maxLength={160}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. Executive briefing at 10:00 AM...'
                      : 'Ej. Confirmar entrega con dirección antes de mediodía...'
                  }
                  className={`w-full resize-none rounded-xl border px-3 py-2 text-sm font-medium focus:outline-none ${
                    isNavy
                      ? 'border-white/20 bg-white/10 text-white placeholder:text-white/40'
                      : 'border-black/15 bg-white/85 text-[#0B1E42] placeholder:text-ink-subtle'
                  }`}
                />
              </div>

              {/* Branded Tone Selector */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {POSTIT_TONES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setTone(sw.id)}
                      title={isEn ? sw.labelEn : sw.labelEs}
                      className={`h-5 w-5 rounded-full border-2 transition-transform ${
                        tone === sw.id ? 'scale-125 ring-2 ring-[#E5A93C] ring-offset-1' : 'hover:scale-110'
                      }`}
                      style={{
                        backgroundColor: sw.bg,
                        borderColor: sw.strip,
                      }}
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E42] px-4 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#E5A93C] hover:bg-[#1554D6] hover:text-white transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {isEn ? 'Stick note' : 'Pegar nota'}
                </button>
              </div>
            </form>

            {/* Folded corner */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 h-5 w-5"
              style={{
                background: `linear-gradient(135deg, ${selectedTone.fold} 49%, rgba(11,30,66,0.18) 51%)`,
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
