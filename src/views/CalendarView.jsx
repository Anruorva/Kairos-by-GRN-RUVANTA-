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
  Image as ImageIcon,
  Check,
  Rows3,
  LayoutGrid,
  StickyNote,
  Sparkles,
  Flag,
} from 'lucide-react';
import AnimatedCheck from '../components/AnimatedCheck';
import MeetingBadge from '../components/MeetingBadge';
import {
  FormalPostItCard,
  MiniCalendarPostIt,
  QuickPostItModal,
} from '../components/CalendarPostIt';
import {
  DAILY_MOODS,
  daysUntilDate,
  getCategoryMeta,
  getPaperColorMeta,
  toDateKey,
} from '../lib/planner';
import {
  HOLIDAY_COUNTRIES,
  buildHolidaysMapForYear,
} from '../lib/holidays';
import {
  buildMonthGrid,
  formatLongDate,
  getMonthNames,
  getWeekdayHeaders,
  parseDateKey,
} from '../utils/dates';
import { getCopy, getMonthPlate, getTimeGreeting } from '../lib/i18n';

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

function getHolidayChipStyle(holiday) {
  if (holiday.kind === 'statutory') {
    return {
      bg: '#0B1E42',
      text: '#F6F4EC',
      tagEs: 'De ley',
      tagEn: 'Statutory',
    };
  }
  if (holiday.kind === 'liturgical') {
    return {
      bg: 'rgba(11, 30, 66, 0.12)',
      text: '#0B1E42',
      tagEs: 'Litúrgico',
      tagEn: 'Liturgical',
    };
  }
  if (holiday.kind === 'season') {
    return {
      bg: 'rgba(46, 125, 107, 0.15)',
      text: '#1D5B4C',
      tagEs: 'Estación',
      tagEn: 'Season',
    };
  }
  return {
    bg: 'rgba(229, 169, 60, 0.22)',
    text: '#7D5107',
    tagEs: 'Cultural',
    tagEn: 'Observance',
  };
}

export default function CalendarView({
  locale = 'es',
  userName = '',
  weekStartsOn = 'mon',
  calendarDensity = 'editorial',
  onChangeDensity,
  bannerMode = 'artwork',
  customBanners = {},
  categories,
  items,
  postIts = [],
  onAddPostIt,
  onUpdatePostIt,
  onDeletePostIt,
  holidaySettings,
  onUpdateHolidaySettings,
  habits = [],
  moodByDate = {},
  onSetMoodForDate,
  onToggleHabitDate,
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
  onOpenSettings,
  onVisibleMonthChange,
  focusTimer,
  motionProfile,
}) {
  const isEn = locale === 'en';
  const t = getCopy(locale);
  const tc = t.calendar;
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const monthNames = useMemo(() => getMonthNames(locale), [locale]);
  const weekdayHeaders = useMemo(
    () => getWeekdayHeaders(locale, weekStartsOn),
    [locale, weekStartsOn]
  );

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), dir: 1 };
  });
  const [zoomedDateKey, setZoomedDateKey] = useState(null);
  const [todayFilter, setTodayFilter] = useState('all');
  const [postItModal, setPostItModal] = useState({ open: false, date: todayKey });

  useEffect(() => {
    onVisibleMonthChange?.(cursor.month);
  }, [cursor.month, onVisibleMonthChange]);

  const tearStartRef = useRef(null);
  const [tearOffset, setTearOffset] = useState({ x: 0, y: 0, active: false });

  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState(categories[0]?.id || 'Personal');

  const [editingIntention, setEditingIntention] = useState(false);
  const [intentionDraft, setIntentionDraft] = useState(intention);

  const monthPlate = useMemo(() => getMonthPlate(cursor.month), [cursor.month]);
  const bannerImageSrc = customBanners[String(cursor.month)] || monthPlate.art;

  // Build deterministic Holidays + Semana Santa + Miércoles de Ceniza + Seasons for visible year & adjacent years
  const holidaysByDate = useMemo(() => {
    const opts = holidaySettings || {
      countries: ['MX'],
      includeObservances: true,
      includeLiturgical: true,
      includeSeasons: true,
      hemisphere: 'north',
    };
    return {
      ...buildHolidaysMapForYear(cursor.year - 1, opts),
      ...buildHolidaysMapForYear(cursor.year, opts),
      ...buildHolidaysMapForYear(cursor.year + 1, opts),
    };
  }, [cursor.year, holidaySettings]);

  // Upcoming next 3 holidays / Semana Santa / Ash Wednesday / Seasons from today
  const upcomingMilestones = useMemo(() => {
    const nowYear = new Date().getFullYear();
    const opts = holidaySettings || {
      countries: ['MX'],
      includeObservances: true,
      includeLiturgical: true,
      includeSeasons: true,
      hemisphere: 'north',
    };
    const merged = {
      ...buildHolidaysMapForYear(nowYear, opts),
      ...buildHolidaysMapForYear(nowYear + 1, opts),
    };
    const flat = [];
    for (const [dateKey, list] of Object.entries(merged)) {
      if (dateKey >= todayKey) {
        for (const ev of list) flat.push(ev);
      }
    }
    flat.sort((a, b) => a.date.localeCompare(b.date));
    return flat.slice(0, 4);
  }, [holidaySettings, todayKey]);

  const visibleItems = useMemo(
    () => items.filter((item) => visibleProjects[item.project] !== false),
    [items, visibleProjects]
  );

  const monthCells = useMemo(
    () => buildMonthGrid(cursor.year, cursor.month, weekStartsOn),
    [cursor.year, cursor.month, weekStartsOn]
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

  const postItsByDate = useMemo(() => {
    const map = {};
    for (const p of postIts) {
      if (!map[p.date]) map[p.date] = [];
      map[p.date].push(p);
    }
    return map;
  }, [postIts]);

  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;

  const monthStats = useMemo(() => {
    const prefix = `${monthKey}-`;
    const inMonth = visibleItems.filter((i) => i.date.startsWith(prefix));
    const completed = inMonth.filter((i) => i.completed).length;
    const meetings = inMonth.filter((i) => i.meetingPlatform !== 'none').length;
    const pct = inMonth.length > 0 ? Math.round((completed / inMonth.length) * 100) : 0;
    return { total: inMonth.length, completed, meetings, pct };
  }, [visibleItems, monthKey]);

  const todayHabitsDone = useMemo(
    () => habits.filter((h) => (h.completedDates || []).includes(todayKey)).length,
    [habits, todayKey]
  );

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
  const zoomedDayHolidays = useMemo(
    () => (zoomedDateKey ? holidaysByDate[zoomedDateKey] || [] : []),
    [holidaysByDate, zoomedDateKey]
  );
  const zoomedDayPostIts = useMemo(
    () => (zoomedDateKey ? postItsByDate[zoomedDateKey] || [] : []),
    [postItsByDate, zoomedDateKey]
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
      project: quickCategory,
    });
    setQuickTitle('');
  };

  const toggleCountry = (code) => {
    const current = holidaySettings?.countries || ['MX'];
    const exists = current.includes(code);
    const next = exists
      ? current.length > 1
        ? current.filter((c) => c !== code)
        : current
      : [...current, code];
    onUpdateHolidaySettings({ countries: next });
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

  const greeting = getTimeGreeting(locale);
  const currentMood = moodByDate[todayKey] || '';
  const activeCountries = holidaySettings?.countries || ['MX'];

  return (
    <section className="space-y-5">
      {/* Collector's GRN RUVANTA® Monthly Editorial Artwork Plate */}
      <div
        className="relative overflow-hidden rounded-[24px] min-h-[212px] sm:min-h-[238px] text-[#F6F4EC] shadow-editorial border border-[#0B1E42]/15"
        style={{
          background:
            bannerMode === 'minimal'
              ? 'linear-gradient(125deg, #0B1E42 0%, #102B5E 62%, #1554D6 100%)'
              : '#0B1E42',
        }}
      >
        {bannerMode !== 'minimal' && (
          <AnimatePresence mode="wait">
            <motion.img
              key={bannerImageSrc}
              src={bannerImageSrc}
              alt={`${monthNames[cursor.month]} — GRN Ruvanta Editorial`}
              initial={{ opacity: 0, scale: motionProfile.isReduced ? 1 : 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: motionProfile.isReduced ? 0.16 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
            />
          </AnimatePresence>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              bannerMode === 'minimal'
                ? 'radial-gradient(circle at 88% 22%, rgba(229,169,60,0.22), transparent 52%)'
                : 'linear-gradient(96deg, rgba(11,30,66,0.93) 0%, rgba(11,30,66,0.78) 46%, rgba(11,30,66,0.28) 76%, rgba(11,30,66,0.12) 100%)',
          }}
        />

        <button
          type="button"
          onClick={onOpenSettings}
          title={tc.customBannerTip}
          className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#0B1E42]/55 backdrop-blur-md px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-white/90 hover:border-[#E5A93C] hover:text-[#E5A93C] transition"
        >
          <ImageIcon className="h-3 w-3" />
          <span className="hidden sm:inline">{isEn ? 'Artwork' : 'Portada'}</span>
        </button>

        <div className="relative z-10 flex h-full flex-col justify-between gap-5 px-6 py-6 sm:px-8 sm:py-7 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-display font-bold uppercase tracking-[0.2em] text-[#E5A93C]">
              <span>✦</span>
              <span>
                {tc.editionPrefix} NO. {monthPlate.roman} ·{' '}
                {isEn ? monthPlate.themeEn : monthPlate.themeEs}
              </span>
            </div>

            {userName && (
              <p className="mt-1.5 text-xs font-medium text-white/75">
                {greeting}, <strong className="text-white">{userName}</strong>
              </p>
            )}

            <h1 className="mt-1 font-serif text-4xl sm:text-[44px] font-bold tracking-tight text-white leading-[1.08]">
              {monthNames[cursor.month]}{' '}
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
                  className="w-full sm:w-[400px] rounded-lg border border-white/25 bg-[#0B1E42]/70 backdrop-blur-sm px-3 py-1.5 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#E5A93C] px-3 py-1.5 font-display text-xs font-bold text-[#0B1E42]"
                >
                  {t.common.save}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIntentionDraft(intention);
                    setEditingIntention(false);
                  }}
                  className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white/80"
                >
                  {t.common.cancel}
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIntentionDraft(intention);
                  setEditingIntention(true);
                }}
                className="group mt-2.5 inline-flex items-center gap-2 text-left text-sm sm:text-[15px] text-[#F6F4EC]/90 hover:text-white transition"
              >
                <span className="font-serif italic">“{intention}”</span>
                <Pencil className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 text-[#E5A93C] shrink-0" />
              </button>
            )}

            <p className="mt-2 text-[11px] text-white/60">
              — {isEn ? monthPlate.quoteEn : monthPlate.quoteEs}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-2xl border border-white/20 bg-[#0B1E42]/65 backdrop-blur-md px-4 py-2.5">
              <p className="font-display text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/75">
                {tc.monthProgress}
              </p>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-serif text-2xl font-bold tabular-nums text-white">
                  {monthStats.pct}%
                </span>
                <span className="text-[11px] text-white/75 tabular-nums">
                  {monthStats.completed}/{monthStats.total}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5A93C]/40 bg-[#0B1E42]/65 backdrop-blur-md px-4 py-2.5">
              <p className="font-display text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#E5A93C]">
                ✦ {t.common.meetings}
              </p>
              <p className="mt-0.5 font-serif text-2xl font-bold tabular-nums text-white">
                {monthStats.meetings}
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-[#0B1E42]/65 backdrop-blur-md px-4 py-2.5">
              <p className="font-display text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/75">
                {tc.habitsToday}
              </p>
              <p className="mt-0.5 font-serif text-2xl font-bold tabular-nums text-white">
                {todayHabitsDone}
                <span className="text-sm font-normal text-white/65">/{habits.length}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls Bar: Categories, Countries/Holidays, Post-it CTA & Density */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-ink-subtle">
              {t.common.layers}:
            </span>
            {categories.map((cat) => {
              const active = visibleProjects[cat.id] !== false;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onToggleProjectLayer(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 ${
                    active
                      ? 'border-black/10 bg-white text-[#0B1E42] shadow-sm opacity-100'
                      : 'border-dashed border-black/15 bg-[#FAF9F4] text-ink-subtle opacity-45'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.dot }} />
                  {isEn ? cat.labelEn : cat.labelEs}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-black/10 bg-white p-0.5 shadow-sm">
              <button
                type="button"
                onClick={() => onChangeDensity('editorial')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                  calendarDensity === 'editorial'
                    ? 'bg-[#0B1E42] text-white'
                    : 'text-ink-muted hover:text-[#0B1E42]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tc.densityEditorial}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeDensity('compact')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                  calendarDensity === 'compact'
                    ? 'bg-[#0B1E42] text-white'
                    : 'text-ink-muted hover:text-[#0B1E42]'
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tc.densityCompact}</span>
              </button>
            </div>

            <button
              id="calendar-add-postit-btn"
              type="button"
              onClick={() => setPostItModal({ open: true, date: todayKey })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5A93C] bg-[#FFF6DE] px-3 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#0B1E42] shadow-sm hover:bg-[#E5A93C] transition"
            >
              <StickyNote className="h-3.5 w-3.5 text-[#9A6810]" />
              + Post-it
            </button>

            <button
              type="button"
              onClick={() => onOpenNewItemModal(todayKey)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1554D6] px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1044B2] transition"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.common.newRecordFull}
            </button>
          </div>
        </div>

        {/* Multi-Country Holidays, Semana Santa & Seasons Quick Bar */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-black/[0.07] bg-white/80 px-3 py-2">
          <span className="inline-flex items-center gap-1 mr-1 font-display text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-subtle">
            <Flag className="h-3 w-3 text-[#1554D6]" />
            {isEn ? 'Holidays:' : 'Festivos:'}
          </span>
          {HOLIDAY_COUNTRIES.map((c) => {
            const active = activeCountries.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCountry(c.id)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#0B1E42] text-white shadow-sm'
                    : 'bg-[#FAF9F4] border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                }`}
              >
                {c.flag} {c.id}
              </button>
            );
          })}

          <span className="mx-1 h-4 w-px bg-black/10" />

          <button
            type="button"
            onClick={() =>
              onUpdateHolidaySettings({
                includeObservances: !holidaySettings?.includeObservances,
              })
            }
            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition ${
              holidaySettings?.includeObservances
                ? 'bg-[#FFF5DC] border border-[#E5A93C]/50 text-[#7D5107]'
                : 'bg-[#FAF9F4] text-ink-subtle opacity-60'
            }`}
          >
            {isEn ? 'Cultural' : 'No de ley'}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateHolidaySettings({
                includeLiturgical: !holidaySettings?.includeLiturgical,
              })
            }
            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition ${
              holidaySettings?.includeLiturgical
                ? 'bg-[#EEF4FF] border border-[#1554D6]/30 text-[#0B1E42]'
                : 'bg-[#FAF9F4] text-ink-subtle opacity-60'
            }`}
          >
            ✝ {isEn ? 'Holy Week & Ash Wed' : 'Semana Santa y Ceniza'}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateHolidaySettings({
                includeSeasons: !holidaySettings?.includeSeasons,
              })
            }
            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition ${
              holidaySettings?.includeSeasons
                ? 'bg-[#E6F4F0] border border-[#2E7D6B]/30 text-[#1D5B4C]'
                : 'bg-[#FAF9F4] text-ink-subtle opacity-60'
            }`}
          >
            🌿 {isEn ? 'Seasons' : 'Estaciones'}
          </button>
        </div>
      </div>

      {/* Split Layout: TearSheet Calendar (8 cols) + Rich "Hoy" Panel (4 cols) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-8 relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 -bottom-2 top-3 rounded-[20px] border border-black/[0.08] bg-[#FAF9F4]"
          />

          <div style={tearCurlStyle} className="relative z-10">
            <div
              id="calendar-tear-strip"
              onPointerDown={handleTearPointerDown}
              className="group relative flex items-center justify-between rounded-t-[20px] border border-b-0 border-black/10 bg-[#0B1E42] px-4 py-2.5 text-[#F6F4EC] cursor-grab active:cursor-grabbing select-none touch-none"
            >
              <div className="flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#E5A93C]">
                <GripHorizontal className="h-4 w-4 opacity-75 group-hover:opacity-100" />
                <span>{tc.tearStrip}</span>
              </div>

              <span className="hidden sm:inline text-[11px] text-white/65">
                {tearOffset.active
                  ? tearOffset.y > 58 || tearOffset.x < -72
                    ? tc.tearReleaseNext
                    : tearOffset.x > 72
                      ? tc.tearReleasePrev
                      : tc.tearMore
                  : tc.tearHint}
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
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  id="calendar-today-btn"
                  type="button"
                  onClick={goToday}
                  className="rounded-lg bg-white/10 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#E5A93C] hover:text-[#0B1E42] transition"
                >
                  {t.common.today}
                </button>
                <button
                  id="calendar-next-month"
                  type="button"
                  onClick={goNextMonth}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-[#1554D6] transition"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="h-2.5 border-x border-black/10 bg-white kairos-perforation" />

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
                  <div className="grid grid-cols-7 gap-1.5 mb-2">
                    {weekdayHeaders.map((day) => (
                      <div
                        key={day}
                        className="py-1 text-center font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ink-subtle"
                      >
                        {day}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {monthCells.map((cell) => {
                      const dayItems = itemsByDate[cell.dateKey] || [];
                      const dayHolidays = holidaysByDate[cell.dateKey] || [];
                      const dayPostIts = postItsByDate[cell.dateKey] || [];
                      const doneCount = dayItems.filter((i) => i.completed).length;
                      const dayPct =
                        dayItems.length > 0
                          ? Math.round((doneCount / dayItems.length) * 100)
                          : 0;
                      const pinnedItem = dayItems.find((i) => i.pinnedForDay);
                      const hasMeeting = dayItems.some((i) => i.meetingPlatform !== 'none');
                      const hasStatutory = dayHolidays.some((h) => h.kind === 'statutory');
                      const moodId = moodByDate[cell.dateKey];
                      const moodObj = moodId ? DAILY_MOODS.find((m) => m.id === moodId) : null;
                      const isToday = cell.dateKey === todayKey;

                      return (
                        <motion.div
                          key={cell.dateKey}
                          layoutId={
                            motionProfile.isReduced ? undefined : `day-cell-${cell.dateKey}`
                          }
                          role="button"
                          tabIndex={0}
                          onClick={() => setZoomedDateKey(cell.dateKey)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setZoomedDateKey(cell.dateKey);
                            }
                          }}
                          className={`group relative flex flex-col justify-between rounded-xl border p-1.5 sm:p-2 text-left transition-colors overflow-hidden cursor-pointer ${
                            calendarDensity === 'compact'
                              ? 'min-h-[66px] sm:min-h-[86px]'
                              : 'min-h-[82px] sm:min-h-[122px]'
                          } ${
                            isToday
                              ? 'border-[#1554D6]/60 bg-[#EEF4FF]/45 ring-1 ring-[#1554D6]/20'
                              : hasStatutory && cell.inCurrentMonth
                                ? 'border-[#0B1E42]/25 bg-[#F4F7FC]'
                                : cell.inCurrentMonth
                                  ? cell.isWeekend
                                    ? 'border-black/[0.06] bg-[#FAF7EE]/70 hover:border-[#1554D6]/40'
                                    : 'border-black/[0.07] bg-white hover:border-[#1554D6]/45 hover:bg-[#FAF9F4]'
                                  : 'border-transparent bg-[#F6F4EC]/50 text-ink-subtle opacity-70'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full gap-1">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-display text-xs font-bold tabular-nums ${
                                isToday
                                  ? 'bg-[#0B1E42] text-white'
                                  : hasStatutory && cell.inCurrentMonth
                                    ? 'bg-[#1554D6] text-white'
                                    : cell.inCurrentMonth
                                      ? 'text-[#1C1B18]'
                                      : 'text-ink-subtle/70'
                              }`}
                            >
                              {cell.dayNumber}
                            </span>

                            <div className="flex items-center gap-0.5">
                              {/* Quick stick Post-it on hover */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPostItModal({ open: true, date: cell.dateKey });
                                }}
                                title={isEn ? 'Stick Post-it' : 'Pegar Post-it'}
                                className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 rounded p-0.5 text-[#9A6810] hover:bg-[#FFF5DC] transition"
                              >
                                <StickyNote className="h-3 w-3" />
                              </button>
                              {moodObj && (
                                <span className="hidden sm:inline text-[10px] leading-none">
                                  {moodObj.emoji}
                                </span>
                              )}
                              {hasMeeting && <Video className="h-3 w-3 text-[#1554D6]" />}
                              {pinnedItem && (
                                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#E5A93C] text-[9px] text-[#0B1E42] shadow-sm">
                                  ✦
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Mobile compact indicators */}
                          <div className="mt-1 flex sm:hidden flex-wrap gap-1">
                            {dayHolidays.slice(0, 1).map((h, i) => (
                              <span
                                key={`mh-${i}`}
                                className="h-1.5 w-3 rounded-full"
                                style={{
                                  backgroundColor:
                                    h.kind === 'statutory' ? '#0B1E42' : '#E5A93C',
                                }}
                              />
                            ))}
                            {dayPostIts.slice(0, 1).map((p) => (
                              <span
                                key={p.id}
                                className="h-2 w-2 rounded-[2px] border border-[#C8881D] bg-[#FFF5DC]"
                              />
                            ))}
                            {dayItems.slice(0, 3).map((it) => {
                              const cat = getCategoryMeta(it.project, categories, locale);
                              return (
                                <span
                                  key={it.id}
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{
                                    backgroundColor: it.completed
                                      ? 'rgba(28,27,24,0.2)'
                                      : it.pinnedForDay
                                        ? '#E5A93C'
                                        : cat.dot,
                                  }}
                                />
                              );
                            })}
                          </div>

                          {/* Desktop holidays + formal animated Post-its + task chips */}
                          <div className="hidden sm:flex flex-col gap-1 w-full mt-1 pb-1">
                            {dayHolidays.slice(0, 1).map((h, idx) => {
                              const st = getHolidayChipStyle(h);
                              return (
                                <div
                                  key={`hol-${idx}`}
                                  style={{ backgroundColor: st.bg, color: st.text }}
                                  className="truncate rounded px-1.5 py-0.5 font-display text-[9.5px] font-bold leading-tight"
                                  title={isEn ? h.nameEn : h.nameEs}
                                >
                                  {h.emoji || h.flag || h.badge || '✦'}{' '}
                                  {isEn ? h.nameEn : h.nameEs}
                                </div>
                              );
                            })}

                            <AnimatePresence initial={false}>
                              {dayPostIts
                                .slice(0, calendarDensity === 'compact' ? 1 : 2)
                                .map((postIt) => (
                                  <MiniCalendarPostIt
                                    key={postIt.id}
                                    postIt={postIt}
                                    reducedMotion={motionProfile.isReduced}
                                  />
                                ))}
                            </AnimatePresence>

                            {dayItems
                              .slice(
                                0,
                                Math.max(
                                  0,
                                  (calendarDensity === 'compact' ? 1 : 2) -
                                    Math.min(1, dayPostIts.length)
                                )
                              )
                              .map((it) => {
                                const cat = getCategoryMeta(it.project, categories, locale);
                                return (
                                  <div
                                    key={it.id}
                                    className={`truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-tight ${
                                      it.completed
                                        ? 'bg-black/[0.04] text-ink-subtle line-through'
                                        : it.pinnedForDay
                                          ? 'bg-[#FFF5DC] text-[#7A510B] ring-1 ring-[#E5A93C]/50'
                                          : ''
                                    }`}
                                    style={
                                      !it.completed && !it.pinnedForDay
                                        ? { backgroundColor: cat.bg, color: cat.text }
                                        : undefined
                                    }
                                  >
                                    {it.pinnedForDay ? '✦ ' : ''}
                                    {it.time ? `${it.time} ` : ''}
                                    {it.title}
                                  </div>
                                );
                              })}

                            {dayItems.length + dayPostIts.length + dayHolidays.length > 3 && (
                              <span className="px-1 text-[9.5px] font-medium text-ink-subtle">
                                +{dayItems.length + dayPostIts.length + dayHolidays.length - 3}{' '}
                                {tc.more}
                              </span>
                            )}
                          </div>

                          {dayItems.length > 0 && (
                            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/[0.05]">
                              <div
                                className="h-full transition-all duration-300"
                                style={{
                                  width: `${dayPct}%`,
                                  backgroundColor: dayPct === 100 ? '#E5A93C' : '#1554D6',
                                }}
                              />
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Rich Side Panel: "Hoy", Upcoming Holidays & Persistent Focus */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-black/[0.08]">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#1554D6]">
                  ✦ {tc.dailyPanel}
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#0B1E42]">
                  {t.common.today}
                </h2>
                <p className="text-xs text-ink-muted capitalize">
                  {formatLongDate(todayKey, locale)}
                </p>
              </div>
              <TodayProgressRing
                completed={todayCompletedCount}
                total={todayAllItems.length}
              />
            </div>

            {/* Today's Mood Pulse */}
            <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl bg-[#FAF9F4] border border-black/[0.06] px-3 py-2">
              <span className="font-display text-[9.5px] font-bold uppercase tracking-wider text-ink-subtle">
                {tc.energyLabel}
              </span>
              <div className="flex items-center gap-1">
                {DAILY_MOODS.map((m) => {
                  const active = currentMood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSetMoodForDate(todayKey, m.id)}
                      title={isEn ? m.labelEn : m.labelEs}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
                        active
                          ? 'bg-[#0B1E42] text-[#E5A93C] shadow-sm'
                          : 'text-ink-muted hover:bg-white'
                      }`}
                    >
                      <span>{m.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Habit Pills */}
            {habits.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {habits.slice(0, 4).map((h) => {
                  const done = (h.completedDates || []).includes(todayKey);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onToggleHabitDate(h.id, todayKey)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition ${
                        done
                          ? 'border-transparent bg-[#1554D6] text-white'
                          : 'border-black/10 bg-white text-ink-muted hover:border-[#1554D6]'
                      }`}
                    >
                      {done ? <Check className="h-3 w-3" /> : <span>{h.icon}</span>}
                      <span className="max-w-[110px] truncate">{h.title}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Filter Pills */}
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: t.common.all },
                { id: 'pinned', label: `✦ ${t.common.pinned}` },
                { id: 'meetings', label: t.common.meetings },
                { id: 'pending', label: t.common.pending },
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

            <form onSubmit={(e) => handleQuickAdd(e, todayKey)} className="mt-3 flex gap-1.5">
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder={tc.addTodayPlaceholder}
                className="min-w-0 flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none"
              />
              <select
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                aria-label="Category"
                className="rounded-xl border border-black/12 bg-[#FAF9F4] px-2 py-2 text-[11px] text-ink-muted focus:border-[#1554D6] focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isEn ? c.labelEn : c.labelEs}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1E42] text-white hover:bg-[#1554D6] transition"
                aria-label={t.common.newRecord}
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            <motion.div
              key={todayFilter}
              variants={motionProfile.listContainer}
              initial="hidden"
              animate="visible"
              className="mt-3.5 space-y-2 max-h-[260px] overflow-y-auto pr-0.5"
            >
              {filteredTodayItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-black/15 bg-[#FAF9F4] px-4 py-6 text-center">
                  <p className="text-sm text-[#E5A93C]">✦</p>
                  <p className="mt-1 text-xs font-medium text-[#0B1E42]">
                    {tc.noItemsFilter}
                  </p>
                </div>
              ) : (
                filteredTodayItems.map((item) => {
                  const cat = getCategoryMeta(item.project, categories, locale);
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
                          ariaLabel={item.title}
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
                            >
                              <Pin className="h-3.5 w-3.5" />
                            </motion.button>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                              style={{ backgroundColor: cat.bg, color: cat.text }}
                            >
                              {cat.label}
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
                              joinLabel={t.common.join}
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

            <button
              id="open-day-wrapup-btn"
              type="button"
              onClick={onOpenWrapUp}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#0B1E42]/15 bg-[#F6F4EC] px-4 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B1E42] hover:bg-[#0B1E42] hover:text-[#E5A93C] transition"
            >
              <MoonStar className="h-3.5 w-3.5" />
              {tc.dayWrapUp}
            </button>
          </div>

          {/* Upcoming Holidays, Semana Santa & Seasons Mini-Card */}
          {upcomingMilestones.length > 0 && (
            <div className="editorial-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B1E42]">
                  <Sparkles className="h-3.5 w-3.5 text-[#E5A93C]" />
                  {isEn ? 'Upcoming Holidays & Dates' : 'Próximos Festivos y Fechas'}
                </span>
              </div>

              <div className="space-y-1.5">
                {upcomingMilestones.map((ev, idx) => {
                  const st = getHolidayChipStyle(ev);
                  const diff = daysUntilDate(ev.date);
                  return (
                    <button
                      key={`${ev.date}-${idx}`}
                      type="button"
                      onClick={() => setZoomedDateKey(ev.date)}
                      className="w-full flex items-center justify-between gap-2 rounded-xl border border-black/[0.06] bg-[#FAF9F4] px-3 py-2 text-left hover:border-[#1554D6]/35 hover:bg-white transition"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0B1E42]">
                          {ev.emoji || ev.flag || ev.badge || '✦'}{' '}
                          {isEn ? ev.nameEn : ev.nameEs}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span
                            className="rounded px-1.5 py-0.5 font-display text-[9px] font-bold uppercase"
                            style={{ backgroundColor: st.bg, color: st.text }}
                          >
                            {isEn ? st.tagEn : st.tagEs}
                          </span>
                          <span className="text-[10px] tabular-nums text-ink-subtle">
                            {ev.date}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 font-display text-[11px] font-bold tabular-nums text-[#1554D6]">
                        {diff === 0 ? t.common.today : `${diff}d`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Persistent Focus Mini-Dial */}
          <div className="editorial-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#1554D6]">
                  {focusTimer.isRunning ? `✦ ${tc.focusRunning}` : tc.focusDial}
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-[#0B1E42]">
                  {activeItem ? activeItem.title : tc.noActiveTask}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenFocusView}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B1E42]/5 px-2.5 py-1.5 text-xs font-medium text-[#0B1E42] hover:bg-[#1554D6] hover:text-white transition shrink-0"
              >
                {t.common.focus}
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
                    <Pause className="h-3.5 w-3.5" /> {tc.pause}
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> {tc.start}
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* DayZoom "Bajo Cristal" Modal (Now with Holidays, Seasons & Formal Animated Post-its!) */}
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
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-[24px] border border-white/60 bg-[#F6F4EC]/95 backdrop-blur-xl shadow-lifted"
            >
              <div className="flex items-start justify-between gap-4 bg-[#0B1E42] px-6 py-5 text-[#F6F4EC]">
                <div className="flex items-baseline gap-3.5">
                  <span className="font-serif text-5xl font-bold tabular-nums text-[#E5A93C] leading-none">
                    {String(parseDateKey(zoomedDateKey).getDate()).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-white/65">
                      ✦ {tc.dayZoomLabel}
                    </p>
                    <h3 className="mt-0.5 font-serif text-xl font-bold text-white capitalize">
                      {formatLongDate(zoomedDateKey, locale)}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPostItModal({ open: true, date: zoomedDateKey })}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#E5A93C] px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#0B1E42] hover:brightness-105 transition"
                  >
                    <StickyNote className="h-3.5 w-3.5" /> + Post-it
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = zoomedDateKey;
                      setZoomedDateKey(null);
                      onOpenNewItemModal(target);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1554D6] px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
                  >
                    <Plus className="h-3.5 w-3.5" /> {t.common.newRecord}
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomedDateKey(null)}
                    className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition"
                    aria-label={t.common.close}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4 max-h-[72vh] overflow-y-auto">
                {/* Holidays / Semana Santa / Season Banner for this Date */}
                {zoomedDayHolidays.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {zoomedDayHolidays.map((h, idx) => {
                      const st = getHolidayChipStyle(h);
                      return (
                        <div
                          key={`zh-${idx}`}
                          style={{ backgroundColor: st.bg, color: st.text }}
                          className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-sm"
                        >
                          <span>{h.emoji || h.flag || h.badge || '✦'}</span>
                          <span>{isEn ? h.nameEn : h.nameEs}</span>
                          <span className="rounded bg-black/10 px-1.5 py-0.5 font-display text-[9px] uppercase tracking-wider">
                            {isEn ? st.tagEn : st.tagEs}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Formal Animated GRN Ruvanta Post-its for this Date */}
                {zoomedDayPostIts.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#8A5A10]">
                      ✦ {isEn ? 'Editorial Post-its on this day' : 'Post-its Editoriales de este día'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <AnimatePresence initial={false}>
                        {zoomedDayPostIts.map((postIt) => (
                          <FormalPostItCard
                            key={postIt.id}
                            postIt={postIt}
                            locale={locale}
                            reducedMotion={motionProfile.isReduced}
                            onUpdate={onUpdatePostIt}
                            onDelete={onDeletePostIt}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                )}

                <p className="text-xs text-ink-muted">{tc.dayZoomHint}</p>

                {zoomedDayItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/15 bg-white/80 py-8 text-center">
                    <p className="text-xl text-[#E5A93C]">✦</p>
                    <p className="mt-1 font-serif text-lg font-bold text-[#0B1E42]">
                      {tc.clearDay}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{tc.clearDayDesc}</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {zoomedDayItems.map((item) => {
                      const cat = getCategoryMeta(item.project, categories, locale);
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
                              ariaLabel={item.title}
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
                                  {item.pinnedForDay ? tc.pinFront : tc.pin}
                                </motion.button>
                              </div>

                              {item.notes && (
                                <p
                                  className={`mt-1.5 whitespace-pre-line text-xs leading-relaxed ${
                                    item.pinnedForDay && isNavy ? 'text-white/80' : 'text-ink-muted'
                                  }`}
                                >
                                  {item.notes}
                                </p>
                              )}

                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                    style={{ backgroundColor: cat.bg, color: cat.text }}
                                  >
                                    {cat.label}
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
                                    joinLabel={t.common.join}
                                  />
                                </div>

                                <div className="flex items-center gap-1">
                                  {item.notes.trim().length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => onConvertNotesToTasks(item)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#FFF6E1] px-2 py-1 text-[10px] font-display font-bold text-[#8C5E0B] hover:bg-[#E5A93C] hover:text-[#0B1E42] transition"
                                    >
                                      <ListChecks className="h-3 w-3" />
                                      {t.common.notesToTasks}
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
                                    {t.common.focus}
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

      {/* Formal Animated Quick Post-it Modal */}
      <QuickPostItModal
        isOpen={postItModal.open}
        locale={locale}
        defaultDate={postItModal.date}
        motionProfile={motionProfile}
        onAddPostIt={onAddPostIt}
        onClose={() => setPostItModal((s) => ({ ...s, open: false }))}
      />
    </section>
  );
}
