import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  Check,
  Target,
  ArrowUpRight,
  Pencil,
} from 'lucide-react';
import PomodoroDial from '../components/PomodoroDial';
import { TASK_TAGS, toDateKey } from '../services/storage';
import {
  MONTHS_ES,
  WEEKDAYS_SHORT_MON,
  buildMonthGrid,
  formatLongDateES,
} from '../utils/dates';

function getTagStyle(tagId) {
  return (
    TASK_TAGS.find((t) => t.id === tagId) || {
      label: tagId || 'General',
      bg: 'rgba(28,27,24,0.08)',
      text: '#3F3D36',
    }
  );
}

export default function CalendarView({
  tasks,
  intention,
  onUpdateIntention,
  onAddTask,
  onToggleTask,
  onTogglePriority,
  onDeleteTask,
  activeTaskId,
  onSelectFocusTask,
  onOpenFocusView,
  pomodoro,
  completedSessions,
}) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Quick-add form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTag, setNewTaskTag] = useState('Estrategia');
  const [newTaskPriority, setNewTaskPriority] = useState('normal');

  // Inline editable editorial intention in banner
  const [editingIntention, setEditingIntention] = useState(false);
  const [intentionDraft, setIntentionDraft] = useState(intention);

  const monthCells = useMemo(
    () => buildMonthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month]
  );

  // Index tasks by YYYY-MM-DD
  const tasksByDate = useMemo(() => {
    const map = {};
    for (const task of tasks) {
      if (!map[task.date]) map[task.date] = [];
      map[task.date].push(task);
    }
    return map;
  }, [tasks]);

  // Monthly statistics for top banner
  const monthStats = useMemo(() => {
    const prefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-`;
    const inMonth = tasks.filter((t) => t.date.startsWith(prefix));
    const completed = inMonth.filter((t) => t.completed).length;
    const priorityCount = inMonth.filter((t) => t.priority === 'high' && !t.completed).length;
    const pct = inMonth.length > 0 ? Math.round((completed / inMonth.length) * 100) : 0;
    return { total: inMonth.length, completed, priorityCount, pct };
  }, [tasks, cursor.year, cursor.month]);

  const panelTasks = useMemo(() => {
    const list = tasksByDate[selectedDateKey] || [];
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
      return 0;
    });
  }, [tasksByDate, selectedDateKey]);

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) || null,
    [tasks, activeTaskId]
  );

  const isViewingToday = selectedDateKey === todayKey;

  const handlePrevMonth = () => {
    setCursor((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    );
  };

  const handleNextMonth = () => {
    setCursor((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    );
  };

  const handleGoToday = () => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDateKey(todayKey);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask({
      title: trimmed,
      date: selectedDateKey,
      tag: newTaskTag,
      priority: newTaskPriority,
    });
    setNewTaskTitle('');
    setNewTaskPriority('normal');
  };

  const handleSaveIntention = (e) => {
    e.preventDefault();
    const cleaned = intentionDraft.trim();
    if (cleaned) {
      onUpdateIntention(cleaned);
    }
    setEditingIntention(false);
  };

  return (
    <section className="animate-kairos-in space-y-6">
      {/* Editorial Top Banner */}
      <div
        className="relative overflow-hidden rounded-[20px] px-6 py-6 sm:px-8 sm:py-7 text-[#F6F4EC] shadow-editorial"
        style={{
          background:
            'linear-gradient(125deg, #0B1E42 0%, #0F2B5E 62%, #1554D6 100%)',
        }}
      >
        {/* Subtle geometric editorial lines */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-full w-72 opacity-20"
          viewBox="0 0 280 200"
          fill="none"
        >
          <circle cx="220" cy="40" r="110" stroke="#E5A93C" strokeWidth="1" />
          <circle cx="220" cy="40" r="72" stroke="#F6F4EC" strokeWidth="0.75" strokeDasharray="4 6" />
          <path d="M220 12V68M192 40H248" stroke="#E5A93C" strokeWidth="1" />
        </svg>

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.2em] text-[#E5A93C]">
              <span>✦</span>
              <span>Planificador Editorial · {MONTHS_ES[cursor.month]} {cursor.year}</span>
            </div>

            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {MONTHS_ES[cursor.month]}{' '}
              <span className="font-normal text-[#F6F4EC]/70">{cursor.year}</span>
            </h1>

            {editingIntention ? (
              <form onSubmit={handleSaveIntention} className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  id="banner-intention-input"
                  type="text"
                  value={intentionDraft}
                  onChange={(e) => setIntentionDraft(e.target.value)}
                  maxLength={140}
                  autoFocus
                  className="w-full sm:w-[420px] rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93C] focus:outline-none"
                  placeholder="Escribe tu intención editorial del mes..."
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#E5A93C] px-3 py-1.5 text-xs font-display font-bold text-[#0B1E42] hover:brightness-105 transition"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIntentionDraft(intention);
                    setEditingIntention(false);
                  }}
                  className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 transition"
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <button
                type="button"
                id="edit-intention-btn"
                onClick={() => {
                  setIntentionDraft(intention);
                  setEditingIntention(true);
                }}
                className="group mt-2.5 inline-flex items-center gap-2 text-left text-sm sm:text-[15px] text-[#F6F4EC]/85 hover:text-white transition"
                title="Haz clic para editar tu intención"
              >
                <span className="italic">“{intention}”</span>
                <Pencil className="h-3.5 w-3.5 opacity-50 group-hover:opacity-100 text-[#E5A93C] shrink-0 transition" />
              </button>
            )}
          </div>

          {/* Monthly Metrics Strip */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-white/15 bg-white/10 backdrop-blur-sm px-4 py-2.5">
              <p className="text-[10px] font-display font-bold uppercase tracking-[0.14em] text-white/70">
                Progreso del mes
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-xl font-bold tabular-nums text-white">
                  {monthStats.pct}%
                </span>
                <span className="text-xs text-white/75 tabular-nums">
                  {monthStats.completed}/{monthStats.total} tareas
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5A93C]/35 bg-[#E5A93C]/15 px-4 py-2.5">
              <p className="text-[10px] font-display font-bold uppercase tracking-[0.14em] text-[#E5A93C]">
                ✦ Prioridades activas
              </p>
              <p className="mt-1 font-display text-xl font-bold tabular-nums text-white">
                {monthStats.priorityCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout: Monthly Calendar + "Hoy" Side Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Interactive Monthly Calendar */}
        <div className="editorial-card xl:col-span-8 p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                id="calendar-prev-month"
                type="button"
                onClick={handlePrevMonth}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#1554D6] hover:text-[#1554D6] transition"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                id="calendar-today-btn"
                type="button"
                onClick={handleGoToday}
                className="rounded-lg border border-black/10 bg-[#FAF9F4] px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider text-[#0B1E42] hover:border-[#1554D6] hover:text-[#1554D6] transition"
              >
                Hoy
              </button>
              <button
                id="calendar-next-month"
                type="button"
                onClick={handleNextMonth}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#1554D6] hover:text-[#1554D6] transition"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <h2 className="ml-2 font-display text-base sm:text-lg font-bold text-[#0B1E42]">
                {MONTHS_ES[cursor.month]} {cursor.year}
              </h2>
            </div>

            <div className="flex items-center gap-4 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#E5A93C] font-bold">✦</span> Prioridad
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1554D6]" /> Tarea
              </span>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {WEEKDAYS_SHORT_MON.map((dayLabel) => (
              <div
                key={dayLabel}
                className="py-1.5 text-center font-display text-[11px] font-bold uppercase tracking-[0.14em] text-ink-subtle"
              >
                {dayLabel}
              </div>
            ))}
          </div>

          {/* 42-Day Month Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              const dayTasks = tasksByDate[cell.dateKey] || [];
              const pendingTasks = dayTasks.filter((t) => !t.completed);
              const hasPriority = pendingTasks.some((t) => t.priority === 'high');
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  className={`group relative flex min-h-[68px] sm:min-h-[96px] flex-col justify-between rounded-xl border p-1.5 sm:p-2.5 text-left transition-all duration-150 ${
                    isSelected
                      ? 'border-[#1554D6] bg-[#EEF4FF]/65 ring-2 ring-[#1554D6]/20'
                      : isToday
                        ? 'border-[#E5A93C]/65 bg-[#FFFBF2]'
                        : cell.inCurrentMonth
                          ? 'border-black/[0.07] bg-white hover:border-[#1554D6]/40 hover:bg-[#FAF9F4]'
                          : 'border-transparent bg-[#F6F4EC]/55 text-ink-subtle hover:bg-[#F6F4EC]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-xs sm:text-[13px] font-display font-bold tabular-nums transition ${
                        isToday
                          ? 'bg-[#0B1E42] text-white'
                          : isSelected
                            ? 'bg-[#1554D6] text-white'
                            : cell.inCurrentMonth
                              ? 'text-[#1C1B18]'
                              : 'text-ink-subtle/70'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    {hasPriority && (
                      <span
                        className="text-xs text-[#E5A93C] leading-none"
                        title="Contiene tarea prioritaria"
                      >
                        ✦
                      </span>
                    )}
                  </div>

                  {/* Desktop mini task previews / Mobile dots */}
                  <div className="mt-1.5 w-full space-y-1">
                    {/* Mobile compact indicators */}
                    <div className="flex sm:hidden flex-wrap items-center gap-1">
                      {dayTasks.slice(0, 4).map((t) => (
                        <span
                          key={t.id}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: t.completed
                              ? 'rgba(28,27,24,0.2)'
                              : t.priority === 'high'
                                ? '#E5A93C'
                                : '#1554D6',
                          }}
                        />
                      ))}
                    </div>

                    {/* Desktop task chips */}
                    <div className="hidden sm:flex flex-col gap-1">
                      {dayTasks.slice(0, 2).map((t) => (
                        <div
                          key={t.id}
                          className={`truncate rounded px-1.5 py-0.5 text-[11px] leading-tight font-medium ${
                            t.completed
                              ? 'bg-black/[0.04] text-ink-subtle line-through'
                              : t.priority === 'high'
                                ? 'bg-[#FFF5DC] text-[#7A510B]'
                                : 'bg-[#1554D6]/10 text-[#0B1E42]'
                          }`}
                        >
                          {t.priority === 'high' && !t.completed ? '✦ ' : ''}
                          {t.title}
                        </div>
                      ))}
                      {dayTasks.length > 2 && (
                        <span className="px-1 text-[10px] font-medium text-ink-subtle">
                          +{dayTasks.length - 2} más
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Side Panel: "Hoy" (Tasks + Pomodoro 25:00 Dial) */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Compact Pomodoro 25:00 Dial Card */}
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#1554D6]">
                  Dial Pomodoro
                </p>
                <h2 className="font-serif text-lg font-bold text-[#0B1E42]">
                  Ritmo de Enfoque
                </h2>
              </div>
              <button
                id="calendar-open-focus-btn"
                type="button"
                onClick={onOpenFocusView}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B1E42]/5 px-2.5 py-1.5 text-xs font-medium text-[#0B1E42] hover:bg-[#1554D6] hover:text-white transition"
              >
                <span>Enfoque</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col items-center py-2">
              <PomodoroDial
                formattedTime={pomodoro.formattedTime}
                progress={pomodoro.progress}
                mode={pomodoro.mode}
                modeLabel={pomodoro.modeMeta.label}
                isRunning={pomodoro.isRunning}
                completedSessions={completedSessions}
                size="compact"
              />

              {/* Active task pill */}
              <div className="mt-3 w-full rounded-xl bg-[#F6F4EC] border border-black/[0.06] px-3 py-2 text-center">
                <p className="text-[10px] font-display font-bold uppercase tracking-[0.14em] text-ink-subtle">
                  Tarea activa
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-[#0B1E42]">
                  {activeTask ? activeTask.title : 'Selecciona una tarea para enfocar'}
                </p>
              </div>

              {/* Compact Dial Controls */}
              <div className="mt-3.5 flex items-center gap-2.5 w-full">
                <button
                  id="calendar-pomodoro-toggle"
                  type="button"
                  onClick={pomodoro.toggleRunning}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1554D6] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1044B2] active:scale-[0.99] transition"
                >
                  {pomodoro.isRunning ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      Iniciar
                    </>
                  )}
                </button>
                <button
                  id="calendar-pomodoro-reset"
                  type="button"
                  onClick={pomodoro.reset}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white text-ink-muted hover:border-[#0B1E42] hover:text-[#0B1E42] transition"
                  aria-label="Reiniciar Pomodoro"
                  title="Reiniciar"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* "Hoy" (or Selected Day) Task Panel */}
          <div className="editorial-card p-5">
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-black/[0.08]">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-2xl font-bold text-[#0B1E42]">
                    {isViewingToday ? 'Hoy' : 'Agenda del día'}
                  </h2>
                  {isViewingToday && (
                    <span className="rounded-full bg-[#E5A93C]/20 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#9A6810]">
                      ✦ Activo
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-ink-muted capitalize">
                  {formatLongDateES(selectedDateKey)}
                </p>
              </div>

              {!isViewingToday && (
                <button
                  type="button"
                  onClick={handleGoToday}
                  className="rounded-lg border border-[#1554D6]/30 bg-[#EEF4FF] px-2.5 py-1 text-[11px] font-display font-bold text-[#1554D6] hover:bg-[#1554D6] hover:text-white transition"
                >
                  Volver a Hoy
                </button>
              )}
            </div>

            {/* Quick Add Task Composer */}
            <form onSubmit={handleCreateTask} className="mt-4 space-y-2.5">
              <div className="flex gap-2">
                <input
                  id="calendar-new-task-input"
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Añadir intención o tarea..."
                  className="flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3.5 py-2.5 text-sm text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none transition"
                />
                <button
                  id="calendar-add-task-btn"
                  type="submit"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1E42] text-white hover:bg-[#1554D6] transition"
                  aria-label="Añadir tarea"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {TASK_TAGS.map((tag) => {
                    const selected = newTaskTag === tag.id;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => setNewTaskTag(tag.id)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                          selected
                            ? 'ring-1 ring-[#0B1E42] font-semibold'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: tag.bg, color: tag.text }}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setNewTaskPriority((p) => (p === 'high' ? 'normal' : 'high'))
                  }
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-display font-bold transition ${
                    newTaskPriority === 'high'
                      ? 'bg-[#E5A93C] text-[#0B1E42]'
                      : 'border border-black/10 bg-[#FAF9F4] text-ink-muted hover:border-[#E5A93C]'
                  }`}
                >
                  <span>✦</span> Prioridad
                </button>
              </div>
            </form>

            {/* Task Checklist */}
            <div className="mt-4 space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
              {panelTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-black/15 bg-[#FAF9F4] px-4 py-7 text-center">
                  <p className="text-lg text-[#E5A93C]">✦</p>
                  <p className="mt-1 text-sm font-medium text-[#0B1E42]">
                    Día en blanco y sereno
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Agrega hasta 3 prioridades intencionales arriba.
                  </p>
                </div>
              ) : (
                panelTasks.map((task) => {
                  const tagStyle = getTagStyle(task.tag);
                  const isActiveFocus = task.id === activeTaskId;

                  return (
                    <div
                      key={task.id}
                      className={`group flex items-start gap-2.5 rounded-xl border p-3 transition ${
                        isActiveFocus
                          ? 'border-[#1554D6]/45 bg-[#EEF4FF]/45'
                          : 'border-black/[0.07] bg-[#FAF9F4]/65 hover:bg-white hover:border-black/15'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          task.completed
                            ? 'border-[#1554D6] bg-[#1554D6] text-white'
                            : task.priority === 'high'
                              ? 'border-[#E5A93C] bg-white hover:bg-[#FFF6E1]'
                              : 'border-black/25 bg-white hover:border-[#1554D6]'
                        }`}
                        aria-label={`Marcar "${task.title}" como ${
                          task.completed ? 'pendiente' : 'completada'
                        }`}
                      >
                        {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm leading-snug ${
                            task.completed
                              ? 'text-ink-subtle line-through'
                              : 'font-medium text-[#1C1B18]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{ backgroundColor: tagStyle.bg, color: tagStyle.text }}
                          >
                            {tagStyle.label}
                          </span>
                          {task.priority === 'high' && (
                            <span className="rounded-full bg-[#E5A93C]/20 px-2 py-0.5 text-[10px] font-display font-bold text-[#9A6810]">
                              ✦ Prioridad
                            </span>
                          )}
                          {isActiveFocus && (
                            <span className="rounded-full bg-[#1554D6]/12 px-2 py-0.5 text-[10px] font-semibold text-[#1554D6]">
                              En enfoque
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition">
                        <button
                          type="button"
                          onClick={() => onTogglePriority(task.id)}
                          className={`rounded-md p-1.5 text-xs transition ${
                            task.priority === 'high'
                              ? 'text-[#E5A93C]'
                              : 'text-ink-subtle hover:text-[#E5A93C]'
                          }`}
                          title="Alternar prioridad ✦"
                        >
                          ✦
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectFocusTask(task.id)}
                          className={`rounded-md p-1.5 transition ${
                            isActiveFocus
                              ? 'text-[#1554D6]'
                              : 'text-ink-subtle hover:text-[#1554D6]'
                          }`}
                          title="Asignar a Pomodoro"
                        >
                          <Target className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="rounded-md p-1.5 text-ink-subtle hover:text-red-600 transition"
                          title="Eliminar tarea"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
