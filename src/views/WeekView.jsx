import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pin,
  Target,
  GripVertical,
  ArrowRightLeft,
} from 'lucide-react';
import AnimatedCheck from '../components/AnimatedCheck';
import MeetingBadge from '../components/MeetingBadge';
import {
  PROJECTS,
  getProjectMeta,
  toDateKey,
} from '../lib/planner';
import { getWeekDays, formatWeekRangeES } from '../utils/dates';

function WeeklyProgressRing({ completed, total, pinnedCount }) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const size = 80;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);
  const doneAll = total > 0 && completed === total;

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-black/[0.08] bg-white px-4 py-3 shadow-card">
      <div className="relative h-[80px] w-[80px] shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(11, 30, 66, 0.08)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={doneAll ? '#E5A93C' : '#1554D6'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{
              transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display text-base font-bold tabular-nums text-[#0B1E42]">
            {pct}%
          </span>
        </div>
      </div>

      <div>
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-ink-subtle">
          Pulso semanal
        </p>
        <p className="mt-0.5 font-serif text-xl font-bold text-[#0B1E42] tabular-nums">
          {completed} <span className="font-normal text-ink-subtle">/ {total}</span>
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          <span className="text-[#E5A93C] font-bold">✦</span> {pinnedCount}{' '}
          {pinnedCount === 1 ? 'fijada esta semana' : 'fijadas esta semana'}
        </p>
      </div>
    </div>
  );
}

export default function WeekView({
  items,
  visibleProjects,
  onToggleProjectLayer,
  onCreateQuickItem,
  onOpenEditModal,
  onToggleComplete,
  onTogglePinForDay,
  onMoveItemToDate,
  activeItemId,
  onSelectFocusItem,
  onOpenFocusView,
  motionProfile,
}) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [weekOffset, setWeekOffset] = useState(0);
  const [draftsByDay, setDraftsByDay] = useState({});
  const [projectByDay, setProjectByDay] = useState({});

  // Cross-day drag & drop state
  const [draggedItemId, setDraggedItemId] = useState(null);
  const [dropTargetDate, setDropTargetDate] = useState(null);

  // Direct touch reschedule popover per card
  const [rescheduleCardId, setRescheduleCardId] = useState(null);

  const weekDays = useMemo(() => {
    const ref = new Date();
    ref.setDate(ref.getDate() + weekOffset * 7);
    return getWeekDays(ref);
  }, [weekOffset]);

  // Keyboard arrow week navigation
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') setWeekOffset((w) => w - 1);
      if (e.key === 'ArrowRight') setWeekOffset((w) => w + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const visibleItems = useMemo(
    () => items.filter((item) => visibleProjects[item.project] !== false),
    [items, visibleProjects]
  );

  const weekDateSet = useMemo(
    () => new Set(weekDays.map((d) => d.dateKey)),
    [weekDays]
  );

  const weekItems = useMemo(
    () => visibleItems.filter((i) => weekDateSet.has(i.date)),
    [visibleItems, weekDateSet]
  );

  const weekProgress = useMemo(() => {
    const completed = weekItems.filter((i) => i.completed).length;
    const pinnedCount = weekItems.filter((i) => i.pinnedForDay).length;
    return { total: weekItems.length, completed, pinnedCount };
  }, [weekItems]);

  const draggedItem = useMemo(
    () => items.find((i) => i.id === draggedItemId) || null,
    [items, draggedItemId]
  );

  const handleQuickAdd = (e, dateKey) => {
    e.preventDefault();
    const cleaned = (draftsByDay[dateKey] || '').trim();
    if (!cleaned) return;
    onCreateQuickItem({
      title: cleaned,
      date: dateKey,
      project: projectByDay[dateKey] || 'Trabajo',
    });
    setDraftsByDay((prev) => ({ ...prev, [dateKey]: '' }));
  };

  const handleDragStart = (e, item) => {
    setDraggedItemId(item.id);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', item.id);
    } catch {
      // Safari fallback
    }
  };

  const handleDragOverDay = (e, dateKey) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetDate !== dateKey) {
      setDropTargetDate(dateKey);
    }
  };

  const handleDropOnDay = (e, dateKey) => {
    e.preventDefault();
    const id = draggedItemId || e.dataTransfer.getData('text/plain');
    if (id) {
      onMoveItemToDate(id, dateKey);
    }
    setDraggedItemId(null);
    setDropTargetDate(null);
  };

  const handleDragEnd = () => {
    setDraggedItemId(null);
    setDropTargetDate(null);
  };

  return (
    <section className="space-y-6">
      {/* Header + Progress Ring */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#1554D6]">
            ✦ Cuaderno Semanal Interactivo
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#0B1E42]">
            {formatWeekRangeES(weekDays)}
          </h1>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-black/10 bg-white p-1 shadow-sm">
              <button
                id="week-prev-btn"
                type="button"
                onClick={() => setWeekOffset((w) => w - 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#0B1E42] hover:bg-[#F6F4EC] transition"
                aria-label="Semana anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                id="week-current-btn"
                type="button"
                onClick={() => setWeekOffset(0)}
                className="px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#0B1E42] hover:text-[#1554D6] transition"
              >
                Esta semana
              </button>
              <button
                id="week-next-btn"
                type="button"
                onClick={() => setWeekOffset((w) => w + 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#0B1E42] hover:bg-[#F6F4EC] transition"
                aria-label="Semana siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Project Layers (non-destructive opacity toggle) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {PROJECTS.map((proj) => {
                const active = visibleProjects[proj.id] !== false;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => onToggleProjectLayer(proj.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all duration-200 ${
                      active
                        ? 'border-black/10 bg-white text-[#0B1E42] shadow-sm opacity-100'
                        : 'border-dashed border-black/15 bg-[#FAF9F4] text-ink-subtle opacity-45'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: proj.dot }}
                    />
                    {proj.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <WeeklyProgressRing
          completed={weekProgress.completed}
          total={weekProgress.total}
          pinnedCount={weekProgress.pinnedCount}
        />
      </div>

      {/* Notebook Spread Grid (Monday to Sunday) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {weekDays.map((day) => {
          const isToday = day.dateKey === todayKey;
          const isDropTarget =
            dropTargetDate === day.dateKey && draggedItem?.date !== day.dateKey;

          const dayItems = visibleItems
            .filter((i) => i.date === day.dateKey)
            .sort((a, b) => {
              if (a.pinnedForDay !== b.pinnedForDay) return a.pinnedForDay ? -1 : 1;
              if (a.completed !== b.completed) return a.completed ? 1 : -1;
              return (a.time || '99:99').localeCompare(b.time || '99:99');
            });

          const doneCount = dayItems.filter((i) => i.completed).length;

          return (
            <article
              key={day.dateKey}
              onDragOver={(e) => handleDragOverDay(e, day.dateKey)}
              onDragLeave={() => {
                if (dropTargetDate === day.dateKey) setDropTargetDate(null);
              }}
              onDrop={(e) => handleDropOnDay(e, day.dateKey)}
              className={`relative flex flex-col rounded-2xl border bg-white shadow-card transition-all overflow-hidden ${
                isDropTarget
                  ? 'border-[#1554D6] ring-2 ring-[#1554D6]/25 bg-[#EEF4FF]/30'
                  : isToday
                    ? 'border-[#1554D6]/45 ring-2 ring-[#1554D6]/10'
                    : 'border-black/[0.09] hover:border-black/15'
              }`}
            >
              {/* Top Accent Rule */}
              <div
                className="h-1 w-full transition-colors"
                style={{
                  backgroundColor: isDropTarget
                    ? '#E5A93C'
                    : isToday
                      ? '#1554D6'
                      : 'rgba(11, 30, 66, 0.08)',
                }}
              />

              {/* Day Sheet Header */}
              <div className="flex items-end justify-between px-5 pt-4 pb-3 border-b border-black/[0.07]">
                <div className="flex items-baseline gap-3">
                  <span
                    className={`font-serif text-[44px] leading-none font-bold tabular-nums ${
                      isToday ? 'text-[#1554D6]' : 'text-[#0B1E42]'
                    }`}
                  >
                    {String(day.dayNumber).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                      {day.weekdayFull}
                    </p>
                    <p className="text-[11px] text-ink-subtle uppercase tracking-wider">
                      {day.monthShort}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  {isToday && (
                    <span className="rounded-full bg-[#0B1E42] px-2.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                      ✦ Hoy
                    </span>
                  )}
                  <span className="text-[11px] font-medium tabular-nums text-ink-subtle">
                    {doneCount}/{dayItems.length}
                  </span>
                </div>
              </div>

              {/* Ruled Notebook Body with Layout Animations & Ghost Drop Target */}
              <div className="notebook-ruled flex-1 px-3.5 py-3 space-y-2 min-h-[220px]">
                <AnimatePresence initial={false}>
                  {isDropTarget && (
                    <motion.div
                      key="drop-ghost"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={motionProfile.editorial}
                      className="rounded-xl border-2 border-dashed border-[#1554D6]/60 bg-[#EEF4FF]/70 px-3 py-2.5 text-center font-display text-[11px] font-bold text-[#1554D6]"
                    >
                      ✦ Soltar en {day.weekdayFull}
                    </motion.div>
                  )}
                </AnimatePresence>

                {dayItems.length === 0 && !isDropTarget ? (
                  <p className="py-7 text-center text-xs italic text-ink-subtle">
                    Arrastra una tarjeta aquí o anota debajo
                  </p>
                ) : (
                  <AnimatePresence initial={false}>
                    {dayItems.map((item) => {
                      const proj = getProjectMeta(item.project);
                      const isDragging = draggedItemId === item.id;
                      const isFocused = item.id === activeItemId;
                      const showMoveMenu = rescheduleCardId === item.id;

                      return (
                        <motion.div
                          key={item.id}
                          layout={!motionProfile.isReduced}
                          transition={motionProfile.layout}
                          initial={motionProfile.isReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                          animate={{
                            opacity: isDragging ? 0.55 : 1,
                            y: 0,
                            scale: isDragging ? 0.98 : 1,
                          }}
                          exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
                          draggable
                          onDragStart={(e) => handleDragStart(e, item)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onOpenEditModal(item)}
                          className={`group relative cursor-pointer rounded-xl border p-2.5 transition-shadow ${
                            item.pinnedForDay
                              ? 'border-[#E5A93C]/60 bg-[#FFFBF2] shadow-sm'
                              : isFocused
                                ? 'border-[#1554D6]/40 bg-[#EEF4FF]/65'
                                : 'border-black/[0.07] bg-white/95 hover:border-black/15 hover:shadow-card'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <span
                              className="mt-1 hidden sm:inline-flex text-ink-subtle/50 group-hover:text-ink-subtle cursor-grab active:cursor-grabbing"
                              title="Arrastrar a otro día"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <GripVertical className="h-3.5 w-3.5" />
                            </span>

                            <AnimatedCheck
                              size="sm"
                              checked={item.completed}
                              priority={item.priority || item.pinnedForDay}
                              reducedMotion={motionProfile.isReduced}
                              ariaLabel={`Completar ${item.title}`}
                              onToggle={() => onToggleComplete(item.id)}
                            />

                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-[13px] leading-snug ${
                                  item.completed
                                    ? 'text-ink-subtle line-through'
                                    : 'font-medium text-[#1C1B18]'
                                }`}
                              >
                                {item.pinnedForDay && (
                                  <span className="mr-1 text-[#E5A93C] font-bold">✦</span>
                                )}
                                {item.title}
                              </p>

                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                  style={{ backgroundColor: proj.bg, color: proj.text }}
                                >
                                  {proj.label}
                                </span>
                                {item.time && (
                                  <span className="text-[10px] font-medium tabular-nums text-ink-subtle">
                                    {item.time}
                                  </span>
                                )}
                                <MeetingBadge
                                  meetingPlatform={item.meetingPlatform}
                                  meetingUrl={item.meetingUrl}
                                  time={item.time}
                                  prepMinutes={item.prepMinutes}
                                  compact
                                />
                              </div>

                              {/* Action Strip */}
                              <div
                                className="mt-2 flex items-center justify-end gap-1 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <motion.button
                                  type="button"
                                  whileTap={motionProfile.isReduced ? undefined : { scale: 0.85 }}
                                  onClick={() => onTogglePinForDay(item.id)}
                                  className={`rounded p-1 transition ${
                                    item.pinnedForDay
                                      ? 'text-[#E5A93C]'
                                      : 'text-ink-subtle hover:text-[#E5A93C]'
                                  }`}
                                  title="Fijar al frente hoy"
                                >
                                  <Pin className="h-3.5 w-3.5" />
                                </motion.button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setRescheduleCardId((curr) =>
                                      curr === item.id ? null : item.id
                                    )
                                  }
                                  className="rounded p-1 text-ink-subtle hover:text-[#0B1E42]"
                                  title="Reprogramar a otro día (táctil)"
                                >
                                  <ArrowRightLeft className="h-3.5 w-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectFocusItem(item.id);
                                    onOpenFocusView();
                                  }}
                                  className="rounded p-1 text-ink-subtle hover:text-[#1554D6]"
                                  title="Enfocar en Focus"
                                >
                                  <Target className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              {/* Touch-friendly direct day picker */}
                              <AnimatePresence>
                                {showMoveMenu && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.18 }}
                                    onClick={(e) => e.stopPropagation()}
                                    className="mt-2 pt-2 border-t border-black/[0.08] flex flex-wrap gap-1"
                                  >
                                    {weekDays.map((targetDay) => {
                                      const isSame = targetDay.dateKey === item.date;
                                      return (
                                        <button
                                          key={targetDay.dateKey}
                                          type="button"
                                          disabled={isSame}
                                          onClick={() => {
                                            onMoveItemToDate(item.id, targetDay.dateKey);
                                            setRescheduleCardId(null);
                                          }}
                                          className={`rounded-md px-2 py-0.5 text-[10px] font-display font-bold transition ${
                                            isSame
                                              ? 'bg-[#0B1E42] text-white'
                                              : 'bg-[#F6F4EC] text-[#0B1E42] hover:bg-[#1554D6] hover:text-white'
                                          }`}
                                        >
                                          {targetDay.weekdayShort}
                                        </button>
                                      );
                                    })}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>

              {/* Inline Day Composer */}
              <form
                onSubmit={(e) => handleQuickAdd(e, day.dateKey)}
                className="border-t border-black/[0.07] bg-[#FAF9F4]/85 px-3 py-2.5"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={draftsByDay[day.dateKey] || ''}
                    onChange={(e) =>
                      setDraftsByDay((prev) => ({
                        ...prev,
                        [day.dateKey]: e.target.value,
                      }))
                    }
                    placeholder={`Anotar en ${day.weekdayShort}...`}
                    className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:outline-none"
                  />
                  <select
                    value={projectByDay[day.dateKey] || 'Trabajo'}
                    onChange={(e) =>
                      setProjectByDay((prev) => ({
                        ...prev,
                        [day.dateKey]: e.target.value,
                      }))
                    }
                    aria-label="Proyecto"
                    className="rounded-lg border border-black/10 bg-white px-1.5 py-1.5 text-[11px] text-ink-muted focus:border-[#1554D6] focus:outline-none"
                  >
                    {PROJECTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1E42] text-white hover:bg-[#1554D6] transition"
                    aria-label={`Añadir tarea al ${day.weekdayFull}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </article>
          );
        })}
      </div>
    </section>
  );
}
