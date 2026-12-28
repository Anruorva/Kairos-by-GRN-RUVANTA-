import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Play,
  Pause,
  Pin,
  Target,
  ArrowUpRight,
  Pencil,
  MoonStar,
  GripHorizontal,
  X,
  ListChecks,
  Video,
} from 'lucide-react';
import AnimatedCheck from '../components/AnimatedCheck';
import MeetingBadge from '../components/MeetingBadge';
import {
  PROJECTS,
  getPaperColorMeta,
  getProjectMeta,
  toDateKey,
} from '../lib/planner';
import {
  MONTHS_ES,
  WEEKDAYS_SHORT_MON,
  buildMonthGrid,
  formatLongDateES,
  parseDateKey,
} from '../utils/dates';

/**
 * Animated SVG Progress Ring for the "Hoy" panel.
 */
function TodayProgressRing({ completed, total }) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const size = 68;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);
  const doneAll = total > 0 && completed === total;

  return (
    <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(11, 30, 66, 0.09)"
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
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{
            transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.25s ease',
          }}
        />
      </svg>
      <span className="absolute font-display text-sm font-bold tabular-nums text-[#0B1E42]">
        {pct}%
      </span>
    </div>
  );
}

export default function CalendarView({
  items,
  visibleProjects,
  onToggleProjectLayer,
  intention,
  onUpdateIntention,
  onCreateQuickItem,
  onOpenNewItemModal,
  onOpenEditModal,
  onToggleComplete,
  onTogglePinForDay,
  onConvertNotesToTasks,
  activeItemId,
  onSelectFocusItem,
  onOpenFocusView,
  onOpenWrapUp,
  focusTimer,
  motionProfile,
}) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), dir: 1 };
  });
  const [zoomedDateKey, setZoomedDateKey] = useState(null);
  const [todayFilter, setTodayFilter] = useState('all'); // 'all' | 'pinned' | 'meetings' | 'pending'

  // TearSheet drag state (interactive top-edge peel)
  const tearStartRef = useRef(null);
  const [tearOffset, setTearOffset] = useState({ x: 0, y: 0, active: false });

  // Inline quick-add inside DayZoom or Hoy
  const [quickTitle, setQuickTitle] = useState('');
  const [quickProject, setQuickProject] = useState('Trabajo');

  // Inline banner intention editing
  const [editingIntention, setEditingIntention] = useState(false);
  const [intentionDraft, setIntentionDraft] = useState(intention);

  const visibleItems = useMemo(
    () => items.filter((item) => visibleProjects[item.project] !== false),
    [items, visibleProjects]
  );

  const monthCells = useMemo(
    () => buildMonthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month]
  );

  const itemsByDate = useMemo(() => {
    const map = {};
    for (const item of visibleItems) {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => {
        if (a.pinnedForDay !== b.pinnedForDay) return a.pinnedForDay ? -1 : 1;
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.time || '99:99').localeCompare(b.time || '99:99');
      });
    }
    return map;
  }, [visibleItems]);

  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;

  const monthStats = useMemo(() => {
    const prefix = `${monthKey}-`;
    const inMonth = visibleItems.filter((i) => i.date.startsWith(prefix));
    const completed = inMonth.filter((i) => i.completed).length;
    const meetings = inMonth.filter((i) => i.meetingPlatform !== 'none').length;
    const pct = inMonth.length > 0 ? Math.round((completed / inMonth.length) * 100) : 0;
    return { total: inMonth.length, completed, meetings, pct };
  }, [visibleItems, monthKey]);

  const todayAllItems = useMemo(() => itemsByDate[todayKey] || [], [itemsByDate, todayKey]);
  const todayCompletedCount = useMemo(
    () => todayAllItems.filter((i) => i.completed).length,
    [todayAllItems]
  );

  const filteredTodayItems = useMemo(() => {
    return todayAllItems.filter((item) => {
      if (todayFilter === 'pinned') return item.pinnedForDay;
      if (todayFilter === 'meetings') return item.meetingPlatform !== 'none';
      if (todayFilter === 'pending') return !item.completed;
      return true;
    });
  }, [todayAllItems, todayFilter]);

  const zoomedDayItems = useMemo(
    () => (zoomedDateKey ? itemsByDate[zoomedDateKey] || [] : []),
    [itemsByDate, zoomedDateKey]
  );

  const activeItem = useMemo(
    () => items.find((i) => i.id === activeItemId) || null,
    [items, activeItemId]
  );

  const goPrevMonth = () => {
    setCursor((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11, dir: -1 }
        : { year: prev.year, month: prev.month - 1, dir: -1 }
    );
  };

  const goNextMonth = () => {
    setCursor((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0, dir: 1 }
        : { year: prev.year, month: prev.month + 1, dir: 1 }
    );
  };

  const goToday = () => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth(), dir: 1 });
  };

  // Keyboard arrow month tear navigation when no modal/input is focused
  useEffect(() => {
    const onKey = (e) => {
      if (zoomedDateKey) {
        if (e.key === 'Escape') setZoomedDateKey(null);
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') goPrevMonth();
      if (e.key === 'ArrowRight') goNextMonth();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomedDateKey]);

  // TearSheet interactive pointer peel handlers
  const handleTearPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    tearStartRef.current = { x: e.clientX, y: e.clientY };
    setTearOffset({ x: 0, y: 0, active: true });
  };

  useEffect(() => {
    if (!tearOffset.active) return undefined;

    const onMove = (e) => {
      if (!tearStartRef.current) return;
      const dx = Math.max(-140, Math.min(140, e.clientX - tearStartRef.current.x));
      const dy = Math.max(0, Math.min(110, e.clientY - tearStartRef.current.y));
      setTearOffset({ x: dx, y: dy, active: true });
    };

    const onUp = (e) => {
      if (tearStartRef.current) {
        const dx = e.clientX - tearStartRef.current.x;
        const dy = e.clientY - tearStartRef.current.y;
        if (dy > 58 || dx < -72) {
          goNextMonth();
        } else if (dx > 72) {
          goPrevMonth();
        }
      }
      tearStartRef.current = null;
      setTearOffset({ x: 0, y: 0, active: false });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [tearOffset.active]);

  const handleSaveIntention = (e) => {
    e.preventDefault();
    if (intentionDraft.trim()) onUpdateIntention(intentionDraft.trim());
    setEditingIntention(false);
  };

  const handleQuickAdd = (e, dateKey) => {
    e.preventDefault();
    const cleaned = quickTitle.trim();
    if (!cleaned) return;
    onCreateQuickItem({
      title: cleaned,
      date: dateKey,
      project: quickProject,
    });
    setQuickTitle('');
  };

  const tearCurlStyle =
    tearOffset.active && !motionProfile.isReduced
      ? {
          transform: `translate3d(${tearOffset.x * 0.35}px, ${tearOffset.y * 0.45}px, 0) rotate(${
            tearOffset.x * 0.025 - tearOffset.y * 0.02
          }deg)`,
          transition: 'none',
        }
      : {
          transform: 'none',
          transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        };

  return (
    <section className="space-y-6">
      {/* Editorial Top Banner */}
      <div
        className="relative overflow-hidden rounded-[22px] px-6 py-6 sm:px-8 sm:py-7 text-[#F6F4EC] shadow-editorial"
        style={{
          background: 'linear-gradient(125deg, #0B1E42 0%, #102B5E 62%, #1554D6 100%)',
        }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-full w-72 opacity-20"
          viewBox="0 0 280 200"
          fill="none"
        >
          <circle cx="220" cy="40" r="112" stroke="#E5A93C" strokeWidth="1" />
          <circle cx="220" cy="40" r="72" stroke="#F6F4EC" strokeWidth="0.75" strokeDasharray="4 6" />
          <path d="M220 12V68M192 40H248" stroke="#E5A93C" strokeWidth="1" />
        </svg>

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.2em] text-[#E5A93C]">
              <span>✦</span>
              <span>Calendario Deshojable · {MONTHS_ES[cursor.month]} {cursor.year}</span>
            </div>

            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {MONTHS_ES[cursor.month]}{' '}
              <span className="font-normal text-[#F6F4EC]/70">{cursor.year}</span>
            </h1>

            {editingIntention ? (
              <form onSubmit={handleSaveIntention} className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={intentionDraft}
                  onChange={(e) => setIntentionDraft(e.target.value)}
                  maxLength={140}
                  autoFocus
                  className="w-full sm:w-[420px] rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#E5A93C] px-3 py-1.5 font-display text-xs font-bold text-[#0B1E42]"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIntentionDraft(intention);
                    setEditingIntention(false);
                  }}
                  className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white/80"
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIntentionDraft(intention);
                  setEditingIntention(true);
                }}
                className="group mt-2.5 inline-flex items-center gap-2 text-left text-sm sm:text-[15px] text-[#F6F4EC]/85 hover:text-white transition"
              >
                <span className="italic">“{intention}”</span>
                <Pencil className="h-3.5 w-3.5 opacity-55 group-hover:opacity-100 text-[#E5A93C] shrink-0" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-white/15 bg-white/10 backdrop-blur-sm px-4 py-2.5">
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
                Mes actual
              </p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-serif text-2xl font-bold tabular-nums text-white">
                  {monthStats.pct}%
                </span>
                <span className="text-xs text-white/75 tabular-nums">
                  {monthStats.completed}/{monthStats.total}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5A93C]/35 bg-[#E5A93C]/15 px-4 py-2.5">
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#E5A93C]">
                ✦ Reuniones
              </p>
              <p className="mt-0.5 font-serif text-2xl font-bold tabular-nums text-white">
                {monthStats.meetings}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Layers Bar (Non-destructive smooth visibility toggles) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-ink-subtle">
            Capas:
          </span>
          {PROJECTS.map((proj) => {
            const active = visibleProjects[proj.id] !== false;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => onToggleProjectLayer(proj.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 ${
                  active
                    ? 'border-black/10 bg-white text-[#0B1E42] shadow-sm opacity-100'
                    : 'border-dashed border-black/15 bg-[#FAF9F4] text-ink-subtle opacity-50'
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

        <button
          type="button"
          onClick={() => onOpenNewItemModal(todayKey)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1554D6] px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1044B2] transition"
        >
          <Plus className="h-3.5 w-3.5" />
          Nuevo registro
        </button>
      </div>

      {/* Split Layout: TearSheet Calendar (8 cols) + "Hoy" Side Panel (4 cols) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* TearSheet Monthly Calendar */}
        <div className="xl:col-span-8 relative">
          {/* Paper Stack Back Layer (gives physical calendar pad depth) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 -bottom-2 top-3 rounded-[20px] border border-black/[0.08] bg-[#FAF9F4]"
          />

          <div style={tearCurlStyle} className="relative z-10">
            {/* Top Tear Perforation Strip (Drag down or sideways to tear month!) */}
            <div
              id="calendar-tear-strip"
              onPointerDown={handleTearPointerDown}
              className="group relative flex items-center justify-between rounded-t-[20px] border border-b-0 border-black/10 bg-[#0B1E42] px-4 py-2.5 text-[#F6F4EC] cursor-grab active:cursor-grabbing select-none touch-none"
              title="Arrastra hacia abajo o a los lados para deshojar el mes"
            >
              <div className="flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#E5A93C]">
                <GripHorizontal className="h-4 w-4 opacity-75 group-hover:opacity-100" />
                <span>Deshojar mes</span>
              </div>

              <span className="hidden sm:inline text-[11px] text-white/65">
                {tearOffset.active
                  ? tearOffset.y > 58 || tearOffset.x < -72
                    ? '✦ Suelta para pasar al siguiente mes'
                    : tearOffset.x > 72
                      ? '✦ Suelta para volver al mes anterior'
                      : 'Arrastra un poco más...'
                  : 'Arrastra la franja o usa ← →'}
              </span>

              <div
                className="flex items-center gap-1"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <button
                  id="calendar-prev-month"
                  type="button"
                  onClick={goPrevMonth}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-[#1554D6] transition"
                  aria-label="Mes anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  id="calendar-today-btn"
                  type="button"
                  onClick={goToday}
                  className="rounded-lg bg-white/10 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#E5A93C] hover:text-[#0B1E42] transition"
                >
                  Hoy
                </button>
                <button
                  id="calendar-next-month"
                  type="button"
                  onClick={goNextMonth}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-[#1554D6] transition"
                  aria-label="Siguiente mes"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Perforation Divider */}
            <div className="h-2.5 border-x border-black/10 bg-white kairos-perforation" />

            {/* Animated TearSheet Month Page */}
            <div className="relative overflow-hidden rounded-b-[20px] border border-t-0 border-black/10 bg-white shadow-editorial">
              <AnimatePresence mode="popLayout" custom={cursor.dir} initial={false}>
                <motion.div
                  key={monthKey}
                  custom={cursor.dir}
                  variants={motionProfile.tearSheetVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="p-3.5 sm:p-5 bg-white"
                >
                  {/* Weekday Headers */}
                  <div className="grid grid-cols-7 gap-1.5 mb-2">
                    {WEEKDAYS_SHORT_MON.map((day) => (
                      <div
                        key={day}
                        className="py-1 text-center font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ink-subtle"
                      >
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* 42-day grid */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {monthCells.map((cell) => {
                      const dayItems = itemsByDate[cell.dateKey] || [];
                      const pinnedItem = dayItems.find((i) => i.pinnedForDay);
                      const hasMeeting = dayItems.some((i) => i.meetingPlatform !== 'none');
                      const isToday = cell.dateKey === todayKey;

                      return (
                        <motion.button
                          key={cell.dateKey}
                          layoutId={
                            motionProfile.isReduced ? undefined : `day-cell-${cell.dateKey}`
                          }
                          type="button"
                          onClick={() => setZoomedDateKey(cell.dateKey)}
                          className={`group relative flex min-h-[72px] sm:min-h-[104px] flex-col justify-between rounded-xl border p-1.5 sm:p-2 text-left transition-colors ${
                            isToday
                              ? 'border-[#1554D6]/55 bg-[#EEF4FF]/45 ring-1 ring-[#1554D6]/20'
                              : cell.inCurrentMonth
                                ? 'border-black/[0.07] bg-white hover:border-[#1554D6]/45 hover:bg-[#FAF9F4]'
                                : 'border-transparent bg-[#F6F4EC]/55 text-ink-subtle'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full gap-1">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-display text-xs font-bold tabular-nums ${
                                isToday
                                  ? 'bg-[#0B1E42] text-white'
                                  : cell.inCurrentMonth
                                    ? 'text-[#1C1B18]'
                                    : 'text-ink-subtle/70'
                              }`}
                            >
                              {cell.dayNumber}
                            </span>

                            <div className="flex items-center gap-1">
                              {hasMeeting && (
                                <Video className="h-3 w-3 text-[#1554D6]" />
                              )}
                              {pinnedItem && (
                                <span
                                  className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#E5A93C] text-[9px] text-[#0B1E42] shadow-sm"
                                  title={`Fijada: ${pinnedItem.title}`}
                                >
                                  ✦
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Mobile dots */}
                          <div className="mt-1 flex sm:hidden flex-wrap gap-1">
                            {dayItems.slice(0, 4).map((it) => {
                              const proj = getProjectMeta(it.project);
                              return (
                                <span
                                  key={it.id}
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{
                                    backgroundColor: it.completed
                                      ? 'rgba(28,27,24,0.2)'
                                      : it.pinnedForDay
                                        ? '#E5A93C'
                                        : proj.dot,
                                  }}
                                />
                              );
                            })}
                          </div>

                          {/* Desktop pinned-first preview */}
                          <div className="hidden sm:flex flex-col gap-1 w-full mt-1.5">
                            {dayItems.slice(0, 2).map((it) => {
                              const proj = getProjectMeta(it.project);
                              return (
                                <div
                                  key={it.id}
                                  className={`truncate rounded-md px-1.5 py-0.5 text-[10.5px] font-medium leading-tight ${
                                    it.completed
                                      ? 'bg-black/[0.04] text-ink-subtle line-through'
                                      : it.pinnedForDay
                                        ? 'bg-[#FFF5DC] text-[#7A510B] ring-1 ring-[#E5A93C]/50'
                                        : ''
                                  }`}
                                  style={
                                    !it.completed && !it.pinnedForDay
                                      ? { backgroundColor: proj.bg, color: proj.text }
                                      : undefined
                                  }
                                >
                                  {it.pinnedForDay ? '✦ ' : ''}
                                  {it.time ? `${it.time} ` : ''}
                                  {it.title}
                                </div>
                              );
                            })}
                            {dayItems.length > 2 && (
                              <span className="px-1 text-[10px] font-medium text-ink-subtle">
                                +{dayItems.length - 2} más
                              </span>
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Side Panel: "Hoy" (Animated Progress Ring, Staggered Filters, Persistent Focus Strip & Day Wrap-Up) */}
        <aside className="xl:col-span-4 space-y-4">
          {/* "Hoy" Editorial Card */}
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-black/[0.08]">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#1554D6]">
                  ✦ Panel Diario
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#0B1E42]">Hoy</h2>
                <p className="text-xs text-ink-muted capitalize">
                  {formatLongDateES(todayKey)}
                </p>
              </div>
              <TodayProgressRing
                completed={todayCompletedCount}
                total={todayAllItems.length}
              />
            </div>

            {/* Filter Pills with Smooth Stagger */}
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'Todas' },
                { id: 'pinned', label: '✦ Fijada' },
                { id: 'meetings', label: 'Reuniones' },
                { id: 'pending', label: 'Pendientes' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTodayFilter(f.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    todayFilter === f.id
                      ? 'bg-[#0B1E42] text-white'
                      : 'bg-[#FAF9F4] text-ink-muted hover:text-[#0B1E42]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Quick Add for Today */}
            <form onSubmit={(e) => handleQuickAdd(e, todayKey)} className="mt-3.5 flex gap-1.5">
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Añadir a Hoy..."
                className="min-w-0 flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none"
              />
              <select
                value={quickProject}
                onChange={(e) => setQuickProject(e.target.value)}
                aria-label="Proyecto"
                className="rounded-xl border border-black/12 bg-[#FAF9F4] px-2 py-2 text-[11px] text-ink-muted focus:border-[#1554D6] focus:outline-none"
              >
                {PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1E42] text-white hover:bg-[#1554D6] transition"
                aria-label="Añadir tarea hoy"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            {/* Staggered Today Items */}
            <motion.div
              key={todayFilter}
              variants={motionProfile.listContainer}
              initial="hidden"
              animate="visible"
              className="mt-4 space-y-2 max-h-[320px] overflow-y-auto pr-0.5"
            >
              {filteredTodayItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-black/15 bg-[#FAF9F4] px-4 py-6 text-center">
                  <p className="text-sm text-[#E5A93C]">✦</p>
                  <p className="mt-1 text-xs font-medium text-[#0B1E42]">
                    Sin elementos en este filtro
                  </p>
                </div>
              ) : (
                filteredTodayItems.map((item) => {
                  const proj = getProjectMeta(item.project);
                  return (
                    <motion.div
                      key={item.id}
                      layout={!motionProfile.isReduced}
                      variants={motionProfile.listItem}
                      onClick={() => onOpenEditModal(item)}
                      className={`group cursor-pointer rounded-xl border p-3 transition ${
                        item.pinnedForDay
                          ? 'border-[#E5A93C]/55 bg-[#FFFBF2]'
                          : 'border-black/[0.07] bg-[#FAF9F4]/65 hover:bg-white hover:border-black/15'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <AnimatedCheck
                          checked={item.completed}
                          priority={item.priority || item.pinnedForDay}
                          reducedMotion={motionProfile.isReduced}
                          ariaLabel={`Completar ${item.title}`}
                          onToggle={() => onToggleComplete(item.id)}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <p
                              className={`text-[13px] leading-snug ${
                                item.completed
                                  ? 'text-ink-subtle line-through'
                                  : 'font-medium text-[#1C1B18]'
                              }`}
                            >
                              {item.title}
                            </p>

                            <motion.button
                              type="button"
                              whileTap={motionProfile.isReduced ? undefined : { scale: 0.85 }}
                              animate={
                                item.pinnedForDay && !motionProfile.isReduced
                                  ? { scale: [1, 1.24, 1], rotate: [0, -14, 0] }
                                  : {}
                              }
                              transition={motionProfile.pinPop}
                              onClick={(e) => {
                                e.stopPropagation();
                                onTogglePinForDay(item.id);
                              }}
                              className={`shrink-0 rounded-md p-1 transition ${
                                item.pinnedForDay
                                  ? 'bg-[#E5A93C]/20 text-[#B8801C]'
                                  : 'text-ink-subtle opacity-60 hover:opacity-100 hover:text-[#E5A93C]'
                              }`}
                              title="Fijar al frente hoy (máx. 1 por día)"
                            >
                              <Pin className="h-3.5 w-3.5" />
                            </motion.button>
                          </div>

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
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </motion.div>

            {/* Cierre del Día CTA */}
            <button
              id="open-day-wrapup-btn"
              type="button"
              onClick={onOpenWrapUp}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#0B1E42]/15 bg-[#F6F4EC] px-4 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B1E42] hover:bg-[#0B1E42] hover:text-[#E5A93C] transition"
            >
              <MoonStar className="h-3.5 w-3.5" />
              Cierre del Día
            </button>
          </div>

          {/* Persistent Focus Mini-Dial Card */}
          <div className="editorial-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#1554D6]">
                  {focusTimer.isRunning ? '✦ Enfoque en curso' : 'Dial de Enfoque'}
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-[#0B1E42]">
                  {activeItem ? activeItem.title : 'Sin tarea asignada'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenFocusView}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B1E42]/5 px-2.5 py-1.5 text-xs font-medium text-[#0B1E42] hover:bg-[#1554D6] hover:text-white transition shrink-0"
              >
                Focus
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#FAF9F4] border border-black/[0.06] px-3.5 py-2.5">
              <span className="font-display text-2xl font-bold tabular-nums text-[#0B1E42]">
                {focusTimer.formattedTime}
              </span>
              <button
                type="button"
                onClick={focusTimer.toggleRunning}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1554D6] px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
              >
                {focusTimer.isRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pausar
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> Iniciar
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* DayZoom "Bajo Cristal" Modal (Shared-Element Transition + Pin 1-per-day) */}
      <AnimatePresence>
        {zoomedDateKey && (
          <motion.div
            key="dayzoom-backdrop"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E42]/42 backdrop-blur-md p-3 sm:p-6"
            initial={motionProfile.backdrop.initial}
            animate={motionProfile.backdrop.animate}
            exit={motionProfile.backdrop.exit}
            onClick={() => setZoomedDateKey(null)}
          >
            <motion.div
              key="dayzoom-sheet"
              layoutId={
                motionProfile.isReduced ? undefined : `day-cell-${zoomedDateKey}`
              }
              transition={motionProfile.editorial}
              role="dialog"
              aria-modal="true"
              aria-label={`Zoom de día ${zoomedDateKey}`}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl overflow-hidden rounded-[24px] border border-white/60 bg-[#F6F4EC]/95 backdrop-blur-xl shadow-lifted"
            >
              {/* Glass Lens Top Bar */}
              <div className="flex items-start justify-between gap-4 bg-[#0B1E42] px-6 py-5 text-[#F6F4EC]">
                <div className="flex items-baseline gap-3.5">
                  <span className="font-serif text-5xl font-bold tabular-nums text-[#E5A93C] leading-none">
                    {String(parseDateKey(zoomedDateKey).getDate()).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-white/65">
                      ✦ Vista bajo cristal
                    </p>
                    <h3 className="mt-0.5 font-serif text-xl font-bold text-white capitalize">
                      {formatLongDateES(zoomedDateKey)}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const target = zoomedDateKey;
                      setZoomedDateKey(null);
                      onOpenNewItemModal(target);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1554D6] px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
                  >
                    <Plus className="h-3.5 w-3.5" /> Nuevo
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomedDateKey(null)}
                    className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition"
                    aria-label="Cerrar zoom de día"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <p className="text-xs text-ink-muted">
                  Toca la chincheta dorada <span className="text-[#E5A93C] font-bold">✦</span> para anclar{' '}
                  <strong className="text-[#0B1E42]">1 nota al frente</strong> en este día (las demás permanecen ordenadas en la agenda).
                </p>

                {zoomedDayItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/15 bg-white/80 py-10 text-center">
                    <p className="text-xl text-[#E5A93C]">✦</p>
                    <p className="mt-1 font-serif text-lg font-bold text-[#0B1E42]">
                      Día despejado
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Agrega una tarea, nota o reunión para esta fecha.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {zoomedDayItems.map((item) => {
                      const proj = getProjectMeta(item.project);
                      const paper = getPaperColorMeta(item.paperColor);
                      const isNavy = item.paperColor === 'navy';

                      return (
                        <motion.div
                          key={item.id}
                          layout={!motionProfile.isReduced}
                          transition={motionProfile.layout}
                          style={{
                            backgroundColor: item.pinnedForDay ? paper.bg : '#FFFFFF',
                            color: item.pinnedForDay ? paper.text : '#1C1B18',
                            borderColor: item.pinnedForDay ? '#E5A93C' : 'rgba(28,27,24,0.1)',
                          }}
                          className={`rounded-2xl border p-4 shadow-card transition ${
                            item.pinnedForDay ? 'ring-2 ring-[#E5A93C]/30' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <AnimatedCheck
                              checked={item.completed}
                              priority={item.priority || item.pinnedForDay}
                              reducedMotion={motionProfile.isReduced}
                              ariaLabel={`Completar ${item.title}`}
                              onToggle={() => onToggleComplete(item.id)}
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setZoomedDateKey(null);
                                    onOpenEditModal(item);
                                  }}
                                  className="text-left"
                                >
                                  <p
                                    className={`font-serif text-base font-bold leading-snug ${
                                      item.completed ? 'line-through opacity-60' : ''
                                    }`}
                                  >
                                    {item.title}
                                  </p>
                                </button>

                                <motion.button
                                  type="button"
                                  whileTap={motionProfile.isReduced ? undefined : { scale: 0.84 }}
                                  animate={
                                    item.pinnedForDay && !motionProfile.isReduced
                                      ? { scale: [1, 1.28, 1], rotate: [0, -16, 0] }
                                      : {}
                                  }
                                  transition={motionProfile.pinPop}
                                  onClick={() => onTogglePinForDay(item.id)}
                                  className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider transition ${
                                    item.pinnedForDay
                                      ? 'bg-[#E5A93C] text-[#0B1E42] shadow-sm'
                                      : isNavy
                                        ? 'bg-white/10 text-white/75 hover:bg-[#E5A93C] hover:text-[#0B1E42]'
                                        : 'bg-[#F6F4EC] text-ink-muted hover:bg-[#FFF5DC] hover:text-[#9A6810]'
                                  }`}
                                >
                                  <Pin className="h-3 w-3" />
                                  {item.pinnedForDay ? 'Al frente ✦' : 'Fijar'}
                                </motion.button>
                              </div>

                              {item.notes && (
                                <p
                                  className={`mt-1.5 whitespace-pre-line text-xs leading-relaxed ${
                                    item.pinnedForDay && isNavy
                                      ? 'text-white/80'
                                      : 'text-ink-muted'
                                  }`}
                                >
                                  {item.notes}
                                </p>
                              )}

                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                    style={{ backgroundColor: proj.bg, color: proj.text }}
                                  >
                                    {proj.label}
                                  </span>
                                  {item.time && (
                                    <span className="text-[11px] font-medium tabular-nums opacity-75">
                                      {item.time}
                                    </span>
                                  )}
                                  <MeetingBadge
                                    meetingPlatform={item.meetingPlatform}
                                    meetingUrl={item.meetingUrl}
                                    time={item.time}
                                    prepMinutes={item.prepMinutes}
                                  />
                                </div>

                                <div className="flex items-center gap-1">
                                  {item.notes.trim().length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => onConvertNotesToTasks(item)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#FFF6E1] px-2 py-1 text-[10px] font-display font-bold text-[#8C5E0B] hover:bg-[#E5A93C] hover:text-[#0B1E42] transition"
                                      title="Convertir líneas de notas en tareas"
                                    >
                                      <ListChecks className="h-3 w-3" />
                                      Notas → Tareas
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectFocusItem(item.id);
                                      setZoomedDateKey(null);
                                      onOpenFocusView();
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#1554D6]/10 px-2 py-1 text-[10px] font-display font-bold text-[#1554D6] hover:bg-[#1554D6] hover:text-white transition"
                                  >
                                    <Target className="h-3 w-3" />
                                    Focus
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
