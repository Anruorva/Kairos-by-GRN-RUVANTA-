import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Target,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { TASK_TAGS, toDateKey } from '../services/storage';
import { getWeekDays, formatWeekRangeES } from '../utils/dates';

function getTagStyle(tagId) {
  return (
    TASK_TAGS.find((t) => t.id === tagId) || {
      label: tagId || 'General',
      bg: 'rgba(28,27,24,0.08)',
      text: '#3F3D36',
    }
  );
}

/**
 * Circular weekly progress ring for the notebook header.
 */
function WeeklyProgressRing({ completed, total, priorityCompleted }) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const size = 82;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);
  const isComplete = total > 0 && completed === total;

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-black/[0.08] bg-white px-4 py-3 shadow-card">
      <div className="relative h-[82px] w-[82px] shrink-0">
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
            stroke={isComplete ? '#E5A93C' : '#1554D6'}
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
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-lg font-bold tabular-nums text-[#0B1E42]">
            {pct}%
          </span>
        </div>
      </div>

      <div>
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-ink-subtle">
          Progreso semanal
        </p>
        <p className="mt-0.5 font-serif text-xl font-bold text-[#0B1E42] tabular-nums">
          {completed} <span className="text-ink-subtle font-normal">/ {total}</span>
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          <span className="text-[#E5A93C] font-bold">✦</span> {priorityCompleted}{' '}
          {priorityCompleted === 1 ? 'prioridad lograda' : 'prioridades logradas'}
        </p>
      </div>
    </div>
  );
}

export default function WeekView({
  tasks,
  onAddTask,
  onToggleTask,
  onTogglePriority,
  onDeleteTask,
  onMoveTaskToDate,
  activeTaskId,
  onSelectFocusTask,
  onOpenFocusView,
}) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [weekOffset, setWeekOffset] = useState(0);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [draftsByDay, setDraftsByDay] = useState({});
  const [tagByDay, setTagByDay] = useState({});

  const weekDays = useMemo(() => {
    const ref = new Date();
    ref.setDate(ref.getDate() + weekOffset * 7);
    return getWeekDays(ref);
  }, [weekOffset]);

  const weekDateSet = useMemo(
    () => new Set(weekDays.map((d) => d.dateKey)),
    [weekDays]
  );

  const weekTasks = useMemo(
    () => tasks.filter((t) => weekDateSet.has(t.date)),
    [tasks, weekDateSet]
  );

  const weekProgress = useMemo(() => {
    const completed = weekTasks.filter((t) => t.completed).length;
    const priorityCompleted = weekTasks.filter(
      (t) => t.completed && t.priority === 'high'
    ).length;
    return {
      total: weekTasks.length,
      completed,
      priorityCompleted,
    };
  }, [weekTasks]);

  const handleQuickAdd = (e, dateKey) => {
    e.preventDefault();
    const title = (draftsByDay[dateKey] || '').trim();
    if (!title) return;
    onAddTask({
      title,
      date: dateKey,
      tag: tagByDay[dateKey] || 'Estrategia',
      priority: activeFilter === 'PRIORITY' ? 'high' : 'normal',
    });
    setDraftsByDay((prev) => ({ ...prev, [dateKey]: '' }));
  };

  return (
    <section className="animate-kairos-in space-y-6">
      {/* Notebook Header + Weekly Progress Ring */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#1554D6]">
            ✦ Cuaderno Editorial Semanal
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#0B1E42]">
            {formatWeekRangeES(weekDays)}
          </h1>

          {/* Week switcher & tag filters */}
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

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveFilter('ALL')}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  activeFilter === 'ALL'
                    ? 'bg-[#0B1E42] text-white'
                    : 'bg-white border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                }`}
              >
                Todas
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('PRIORITY')}
                className={`rounded-full px-3 py-1 text-xs font-display font-bold transition ${
                  activeFilter === 'PRIORITY'
                    ? 'bg-[#E5A93C] text-[#0B1E42]'
                    : 'bg-white border border-black/10 text-[#9A6810] hover:border-[#E5A93C]'
                }`}
              >
                ✦ Prioridades
              </button>
              {TASK_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    setActiveFilter((curr) => (curr === tag.id ? 'ALL' : tag.id))
                  }
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    activeFilter === tag.id
                      ? 'ring-2 ring-[#0B1E42]/70 font-semibold'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: tag.bg, color: tag.text }}
                >
                  {tag.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <WeeklyProgressRing
          completed={weekProgress.completed}
          total={weekProgress.total}
          priorityCompleted={weekProgress.priorityCompleted}
        />
      </div>

      {/* Notebook Spread Grid (Monday to Sunday) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {weekDays.map((day, idx) => {
          const isToday = day.dateKey === todayKey;
          const nextDayKey = weekDays[idx + 1]?.dateKey;

          const dayTasks = tasks
            .filter((t) => t.date === day.dateKey)
            .filter((t) => {
              if (activeFilter === 'ALL') return true;
              if (activeFilter === 'PRIORITY') return t.priority === 'high';
              return t.tag === activeFilter;
            })
            .sort((a, b) => {
              if (a.completed !== b.completed) return a.completed ? 1 : -1;
              if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
              return 0;
            });

          const doneCount = dayTasks.filter((t) => t.completed).length;

          return (
            <article
              key={day.dateKey}
              className={`relative flex flex-col rounded-2xl border bg-white shadow-card transition-all overflow-hidden ${
                isToday
                  ? 'border-[#1554D6]/45 ring-2 ring-[#1554D6]/12'
                  : 'border-black/[0.09] hover:border-black/15'
              }`}
            >
              {/* Notebook top editorial accent rule */}
              <div
                className="h-1 w-full"
                style={{
                  backgroundColor: isToday ? '#1554D6' : 'rgba(11, 30, 66, 0.08)',
                }}
              />

              {/* Day Sheet Header with Large Editorial Numeral */}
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
                    {doneCount}/{dayTasks.length}
                  </span>
                </div>
              </div>

              {/* Ruled Notebook Body */}
              <div className="notebook-ruled flex-1 px-4 py-3 space-y-2 min-h-[210px]">
                {dayTasks.length === 0 ? (
                  <p className="py-6 text-center text-xs italic text-ink-subtle">
                    Espacio disponible para intención diaria
                  </p>
                ) : (
                  dayTasks.map((task) => {
                    const tag = getTagStyle(task.tag);
                    const isFocused = task.id === activeTaskId;

                    return (
                      <div
                        key={task.id}
                        className={`group flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition ${
                          isFocused
                            ? 'bg-[#EEF4FF]/80 ring-1 ring-[#1554D6]/25'
                            : 'bg-white/85 hover:bg-[#FAF9F4]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition ${
                            task.completed
                              ? 'border-[#1554D6] bg-[#1554D6] text-white'
                              : task.priority === 'high'
                                ? 'border-[#E5A93C] bg-[#FFFDF7]'
                                : 'border-black/25 bg-white hover:border-[#1554D6]'
                          }`}
                          aria-label={`Completar ${task.title}`}
                        >
                          {task.completed && <Check className="h-3 w-3 stroke-[2.8]" />}
                        </button>

                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13.5px] leading-snug ${
                              task.completed
                                ? 'text-ink-subtle line-through'
                                : 'font-medium text-[#1C1B18]'
                            }`}
                          >
                            {task.priority === 'high' && !task.completed && (
                              <span className="mr-1 text-[#E5A93C]">✦</span>
                            )}
                            {task.title}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span
                              className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium"
                              style={{ backgroundColor: tag.bg, color: tag.text }}
                            >
                              {tag.label}
                            </span>

                            <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition">
                              <button
                                type="button"
                                onClick={() => onTogglePriority(task.id)}
                                className={`rounded p-1 text-[11px] ${
                                  task.priority === 'high'
                                    ? 'text-[#E5A93C]'
                                    : 'text-ink-subtle hover:text-[#E5A93C]'
                                }`}
                                title="Prioridad ✦"
                              >
                                ✦
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectFocusTask(task.id);
                                  onOpenFocusView();
                                }}
                                className="rounded p-1 text-ink-subtle hover:text-[#1554D6]"
                                title="Enfocar en Pomodoro"
                              >
                                <Target className="h-3.5 w-3.5" />
                              </button>
                              {nextDayKey && !task.completed && (
                                <button
                                  type="button"
                                  onClick={() => onMoveTaskToDate(task.id, nextDayKey)}
                                  className="rounded p-1 text-ink-subtle hover:text-[#0B1E42]"
                                  title="Posponer al día siguiente"
                                >
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteTask(task.id)}
                                className="rounded p-1 text-ink-subtle hover:text-red-600"
                                title="Eliminar"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Inline Day Composer */}
              <form
                onSubmit={(e) => handleQuickAdd(e, day.dateKey)}
                className="border-t border-black/[0.07] bg-[#FAF9F4]/80 px-3.5 py-2.5"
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
                    value={tagByDay[day.dateKey] || 'Estrategia'}
                    onChange={(e) =>
                      setTagByDay((prev) => ({
                        ...prev,
                        [day.dateKey]: e.target.value,
                      }))
                    }
                    aria-label="Etiqueta"
                    className="rounded-lg border border-black/10 bg-white px-1.5 py-1.5 text-[11px] text-ink-muted focus:border-[#1554D6] focus:outline-none"
                  >
                    {TASK_TAGS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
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
