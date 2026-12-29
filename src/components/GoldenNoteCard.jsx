import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Trash2, Maximize2, X, Sparkles } from 'lucide-react';
import { createId } from '../lib/planner';

/**
 * Persistent GRN RUVANTA® Gold Foil Reminder Card ("Nota Dorada ✦").
 * Always anchored in the sidebar on desktop and accessible via a dedicated gold
 * header trigger on mobile so critical reminders are never forgotten.
 */
export default function GoldenNoteCard({
  locale = 'es',
  goldenNote,
  onUpdateGoldenNote,
  variant = 'sidebar', // 'sidebar' | 'modal'
  onExpand,
  onClose,
  motionProfile,
}) {
  const isEn = locale === 'en';
  const [newReminder, setNewReminder] = useState('');

  const reminders = goldenNote?.reminders || [];
  const pendingCount = reminders.filter((r) => !r.done).length;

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

  const cardInner = (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[#E5A93C] shadow-editorial ${
        variant === 'sidebar' ? 'p-3.5' : 'p-5 sm:p-6'
      }`}
      style={{
        background:
          'linear-gradient(155deg, #FFF9E7 0%, #FDECC2 56%, #F8DF9E 100%)',
        color: '#0B1E42',
      }}
    >
      {/* Metallic Gold Foil Top Strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
        style={{
          background:
            'linear-gradient(90deg, #C8881D 0%, #E5A93C 45%, #F7D47A 70%, #C8881D 100%)',
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="h-3.5 w-3.5 text-[#9A6810] shrink-0" />
          <input
            type="text"
            value={goldenNote?.title || ''}
            onChange={(e) => onUpdateGoldenNote({ title: e.target.value })}
            aria-label={isEn ? 'Golden note title' : 'Título de nota dorada'}
            className="min-w-0 flex-1 bg-transparent font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B1E42] placeholder:text-[#0B1E42]/45 focus:outline-none"
            placeholder={isEn ? 'GOLDEN REMINDER ✦' : 'NOTA DORADA ✦'}
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {pendingCount > 0 && (
            <span className="rounded-full bg-[#0B1E42] px-1.5 py-0.5 font-display text-[9px] font-bold tabular-nums text-[#E5A93C]">
              {pendingCount}
            </span>
          )}
          {variant === 'sidebar' && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="rounded-md p-1 text-[#0B1E42]/65 hover:bg-[#0B1E42]/10 hover:text-[#0B1E42] transition"
              title={isEn ? 'Expand Golden Note' : 'Ampliar Nota Dorada'}
              aria-label={isEn ? 'Expand' : 'Ampliar'}
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          )}
          {variant === 'modal' && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-[#0B1E42]/70 hover:bg-[#0B1E42]/10 hover:text-[#0B1E42] transition"
              aria-label={isEn ? 'Close' : 'Cerrar'}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Unforgettable Gold Note Body */}
      <textarea
        value={goldenNote?.content || ''}
        onChange={(e) => onUpdateGoldenNote({ content: e.target.value })}
        rows={variant === 'sidebar' ? 2 : 4}
        placeholder={
          isEn
            ? 'Write what you must never forget...'
            : 'Escribe aquí lo que no quieres olvidar...'
        }
        className={`mt-2 w-full resize-none rounded-xl border border-[#C8881D]/25 bg-white/60 px-2.5 py-2 leading-relaxed text-[#0B1E42] placeholder:text-[#0B1E42]/45 focus:border-[#0B1E42] focus:bg-white/85 focus:outline-none ${
          variant === 'sidebar' ? 'text-[11.5px]' : 'text-sm'
        }`}
      />

      {/* Golden Quick Reminders List */}
      <div
        className={`mt-2.5 space-y-1.5 ${
          variant === 'sidebar' ? 'max-h-[104px]' : 'max-h-[220px]'
        } overflow-y-auto pr-0.5`}
      >
        {reminders.map((rem) => (
          <div
            key={rem.id}
            className="group flex items-start gap-2 rounded-lg bg-white/55 px-2 py-1.5 border border-[#C8881D]/15"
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
              className={`min-w-0 flex-1 leading-snug ${
                variant === 'sidebar' ? 'text-[11px]' : 'text-xs'
              } ${rem.done ? 'line-through text-[#0B1E42]/45' : 'font-medium text-[#0B1E42]'}`}
            >
              {rem.text}
            </span>
            <button
              type="button"
              onClick={() => handleDeleteReminder(rem.id)}
              className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 rounded p-0.5 text-[#0B1E42]/50 hover:text-red-700 transition"
              aria-label={isEn ? 'Remove' : 'Eliminar'}
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Add Golden Reminder Input */}
      <form onSubmit={handleAddReminder} className="mt-2.5 flex items-center gap-1.5">
        <input
          type="text"
          value={newReminder}
          onChange={(e) => setNewReminder(e.target.value)}
          placeholder={isEn ? '+ Quick gold reminder...' : '+ Recordatorio dorado...'}
          className="min-w-0 flex-1 rounded-lg border border-[#C8881D]/30 bg-white/75 px-2.5 py-1.5 text-[11px] text-[#0B1E42] placeholder:text-[#0B1E42]/45 focus:border-[#0B1E42] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1E42] text-[#E5A93C] hover:bg-[#1554D6] hover:text-white transition"
          aria-label={isEn ? 'Add reminder' : 'Añadir recordatorio'}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </form>

      {/* Subtle GRN Gold Seal */}
      <div className="mt-2 flex items-center justify-between text-[9px] font-display font-bold uppercase tracking-[0.16em] text-[#8A5A10]/80">
        <span>✦ {isEn ? 'Always in sight' : 'Siempre visible'}</span>
        <span>KAIROS · GRN</span>
      </div>
    </div>
  );

  if (variant === 'sidebar') {
    return cardInner;
  }

  return (
    <AnimatePresence>
      <motion.div
        key="golden-modal-backdrop"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E42]/50 backdrop-blur-sm p-4"
        initial={motionProfile?.backdrop?.initial || { opacity: 0 }}
        animate={motionProfile?.backdrop?.animate || { opacity: 1 }}
        exit={motionProfile?.backdrop?.exit || { opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          key="golden-modal-card"
          role="dialog"
          aria-modal="true"
          initial={motionProfile?.modalCard?.initial || { opacity: 0, scale: 0.96 }}
          animate={motionProfile?.modalCard?.animate || { opacity: 1, scale: 1 }}
          exit={motionProfile?.modalCard?.exit || { opacity: 0, scale: 0.97 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md"
        >
          {cardInner}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
