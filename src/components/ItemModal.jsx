import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Pin,
  Video,
  ExternalLink,
  ListChecks,
  Trash2,
  Target,
  Clock,
  Calendar,
  Sparkles,
} from 'lucide-react';
import {
  PAPER_COLORS,
  PREP_MINUTE_OPTIONS,
  PROJECTS,
  detectMeetingPlatform,
  getMeetingPlatformMeta,
  getPrepStartTime,
  normalizeMeetingUrl,
  toDateKey,
} from '../lib/planner';

export default function ItemModal({
  isOpen,
  item, // null for create mode
  defaultDate,
  motionProfile,
  onClose,
  onSave,
  onDelete,
  onConvertNotesToTasks,
  onFocusItem,
}) {
  const isEditing = Boolean(item?.id);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(defaultDate || toDateKey(new Date()));
  const [time, setTime] = useState('');
  const [project, setProject] = useState('Trabajo');
  const [paperColor, setPaperColor] = useState('white');
  const [pinnedForDay, setPinnedForDay] = useState(false);
  const [priority, setPriority] = useState(false);
  const [meetingUrl, setMeetingUrl] = useState('');
  const [prepMinutes, setPrepMinutes] = useState(0);
  const [convertFeedback, setConvertFeedback] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setConvertFeedback('');
    if (item) {
      setTitle(item.title || '');
      setNotes(item.notes || '');
      setDate(item.date || defaultDate || toDateKey(new Date()));
      setTime(item.time || '');
      setProject(item.project || 'Trabajo');
      setPaperColor(item.paperColor || 'white');
      setPinnedForDay(Boolean(item.pinnedForDay));
      setPriority(Boolean(item.priority));
      setMeetingUrl(item.meetingUrl || '');
      setPrepMinutes(Number(item.prepMinutes) || 0);
    } else {
      setTitle('');
      setNotes('');
      setDate(defaultDate || toDateKey(new Date()));
      setTime('');
      setProject('Trabajo');
      setPaperColor('white');
      setPinnedForDay(false);
      setPriority(false);
      setMeetingUrl('');
      setPrepMinutes(0);
    }
  }, [isOpen, item, defaultDate]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const detectedPlatform = useMemo(() => detectMeetingPlatform(meetingUrl), [meetingUrl]);
  const platformMeta = useMemo(
    () => getMeetingPlatformMeta(detectedPlatform),
    [detectedPlatform]
  );
  const prepStart = useMemo(
    () => getPrepStartTime(time, prepMinutes),
    [time, prepMinutes]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) return;

    onSave({
      ...(item || {}),
      title: cleanedTitle,
      notes,
      date: date || toDateKey(new Date()),
      time,
      project,
      paperColor,
      pinnedForDay,
      priority,
      meetingUrl: meetingUrl.trim(),
      meetingPlatform: detectedPlatform,
      prepMinutes: Number(prepMinutes) || 0,
    });
    onClose();
  };

  const handleExtractNotes = () => {
    if (!notes.trim()) return;
    const baseRecord = {
      ...(item || {}),
      id: item?.id || 'draft',
      title: title.trim() || 'Reunión',
      notes,
      date: date || toDateKey(new Date()),
      project,
      boardX: item?.boardX ?? 80,
      boardY: item?.boardY ?? 80,
    };
    const count = onConvertNotesToTasks(baseRecord);
    if (count > 0) {
      setConvertFeedback(`✦ Se crearon ${count} ${count === 1 ? 'tarea' : 'tareas'} desde tus notas.`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="item-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E42]/45 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
          initial={motionProfile.backdrop.initial}
          animate={motionProfile.backdrop.animate}
          exit={motionProfile.backdrop.exit}
          onClick={onClose}
        >
          <motion.div
            key="item-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-modal-heading"
            initial={motionProfile.modalCard.initial}
            animate={motionProfile.modalCard.animate}
            exit={motionProfile.modalCard.exit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-[22px] border border-black/12 bg-white shadow-lifted my-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[#0B1E42] px-6 py-4 text-[#F6F4EC]">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5A93C]">
                  ✦ {isEditing ? 'Editar registro Kairos' : 'Nuevo registro unificado'}
                </p>
                <h2 id="item-modal-heading" className="font-serif text-xl font-bold text-white">
                  {isEditing ? 'Detalle & Gestión' : 'Nota, Tarea o Reunión'}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                {isEditing && onFocusItem && (
                  <button
                    type="button"
                    onClick={() => {
                      onFocusItem(item.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1554D6] transition"
                    title="Abrir en Focus"
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Enfocar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Title + Pin Toggle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="item-title-input"
                    className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-ink-subtle"
                  >
                    Título
                  </label>
                  <div className="flex items-center gap-1.5">
                    <motion.button
                      type="button"
                      whileTap={motionProfile.isReduced ? undefined : { scale: 0.94 }}
                      animate={pinnedForDay && !motionProfile.isReduced ? { scale: [1, 1.12, 1] } : {}}
                      transition={motionProfile.pinPop}
                      onClick={() => setPinnedForDay((p) => !p)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider transition ${
                        pinnedForDay
                          ? 'bg-[#E5A93C] text-[#0B1E42] shadow-sm'
                          : 'border border-black/12 bg-[#FAF9F4] text-ink-muted hover:border-[#E5A93C]'
                      }`}
                      title="Máximo 1 nota fijada al frente por día"
                    >
                      <Pin className="h-3 w-3" />
                      {pinnedForDay ? 'Fijada del día ✦' : 'Fijar hoy'}
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => setPriority((p) => !p)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider transition ${
                        priority
                          ? 'bg-[#0B1E42] text-[#E5A93C]'
                          : 'border border-black/12 bg-[#FAF9F4] text-ink-muted hover:border-[#0B1E42]'
                      }`}
                    >
                      ✦ Prioridad
                    </button>
                  </div>
                </div>

                <input
                  id="item-title-input"
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Revisión de proyecto o sesión con cliente..."
                  className="w-full rounded-xl border border-black/15 bg-[#FAF9F4] px-3.5 py-2.5 text-sm font-medium text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Date, Time, Project */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="item-date-input"
                    className="mb-1 flex items-center gap-1 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ink-subtle"
                  >
                    <Calendar className="h-3 w-3" /> Fecha
                  </label>
                  <input
                    id="item-date-input"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs font-medium text-[#1C1B18] focus:border-[#1554D6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="item-time-input"
                    className="mb-1 flex items-center gap-1 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ink-subtle"
                  >
                    <Clock className="h-3 w-3" /> Hora
                  </label>
                  <input
                    id="item-time-input"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs font-medium text-[#1C1B18] focus:border-[#1554D6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="item-project-select"
                    className="mb-1 block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ink-subtle"
                  >
                    Proyecto / Capa
                  </label>
                  <select
                    id="item-project-select"
                    value={project}
                    onChange={(e) => setProject(e.target.value)}
                    className="w-full rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs font-medium text-[#1C1B18] focus:border-[#1554D6] focus:bg-white focus:outline-none"
                  >
                    {PROJECTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Paper Color Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/[0.08] bg-[#FAF9F4] px-3.5 py-2.5">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ink-subtle">
                  Papel de tarjeta
                </span>
                <div className="flex items-center gap-2">
                  {PAPER_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPaperColor(c.id)}
                      title={c.label}
                      aria-label={`Papel ${c.label}`}
                      className={`h-5 w-5 rounded-full border transition-transform ${
                        paperColor === c.id
                          ? 'scale-125 ring-2 ring-[#E5A93C] ring-offset-1'
                          : 'hover:scale-110'
                      }`}
                      style={{
                        backgroundColor: c.bg,
                        borderColor: c.id === 'navy' ? '#E5A93C' : 'rgba(28,27,24,0.28)',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Meetings Management Layer (Teams / Google Meet / Zoom) */}
              <div className="rounded-2xl border border-black/10 bg-[#F6F4EC]/75 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B1E42]">
                    <Video className="h-3.5 w-3.5 text-[#1554D6]" />
                    Reunión (Teams · Meet · Zoom)
                  </span>

                  {platformMeta && (
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-full border px-2 py-0.5 font-display text-[10px] font-bold"
                        style={{
                          backgroundColor: platformMeta.bg,
                          color: platformMeta.text,
                          borderColor: platformMeta.border,
                        }}
                      >
                        Detectado: {platformMeta.fullLabel}
                      </span>
                      <a
                        href={normalizeMeetingUrl(meetingUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#1554D6] px-2.5 py-0.5 font-display text-[10px] font-bold uppercase text-white hover:bg-[#1044B2] transition"
                      >
                        Unirse <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  )}
                </div>

                <input
                  id="item-meeting-url"
                  type="url"
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  placeholder="https://teams.microsoft.com/... | https://meet.google.com/... | https://zoom.us/..."
                  className="w-full rounded-xl border border-black/12 bg-white px-3 py-2 text-xs text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-ink-muted">
                    Margen de preparación:{' '}
                    {prepStart && (
                      <strong className="text-[#0B1E42]">inicio {prepStart}</strong>
                    )}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {PREP_MINUTE_OPTIONS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setPrepMinutes(mins)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          prepMinutes === mins
                            ? 'bg-[#0B1E42] text-white'
                            : 'bg-white border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                        }`}
                      >
                        {mins === 0 ? 'Sin prep' : `${mins}m`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Notes + 1-Click Meeting Notes -> Tasks */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="item-notes-textarea"
                    className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-ink-subtle"
                  >
                    Notas y acuerdos (usa “- ” para crear tareas)
                  </label>
                  {notes.trim().length > 0 && (
                    <button
                      id="convert-notes-to-tasks-btn"
                      type="button"
                      onClick={handleExtractNotes}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5A93C]/50 bg-[#FFF6E1] px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-[#8C5E0B] hover:bg-[#E5A93C] hover:text-[#0B1E42] transition"
                    >
                      <ListChecks className="h-3.5 w-3.5" />
                      Notas → Tareas
                    </button>
                  )}
                </div>

                <textarea
                  id="item-notes-textarea"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={'- Enviar minuta al equipo\n- Confirmar entrega el jueves\n- Revisar pendientes en Focus'}
                  className="w-full rounded-xl border border-black/12 bg-[#FAF9F4] px-3.5 py-2.5 text-xs leading-relaxed text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none"
                />

                {convertFeedback && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1554D6]">
                    <Sparkles className="h-3.5 w-3.5 text-[#E5A93C]" />
                    {convertFeedback}
                  </p>
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/[0.08]">
                {isEditing && onDelete ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(item.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                ) : (
                  <span className="text-[11px] text-ink-subtle">
                    Sincronizado en Calendar, Week, Pinboard y Focus
                  </span>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-black/12 px-4 py-2 text-xs font-medium text-ink-muted hover:text-[#0B1E42] transition"
                  >
                    Cancelar
                  </button>
                  <button
                    id="item-modal-save-btn"
                    type="submit"
                    className="rounded-xl bg-[#1554D6] px-5 py-2 font-display text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1044B2] transition"
                  >
                    {isEditing ? 'Guardar cambios' : 'Crear registro'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
