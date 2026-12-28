import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Trash2,
  Check,
  Sparkles,
  CalendarPlus,
  ArrowUpRight,
  Download,
  CalendarCheck,
  Flame,
  Inbox,
  TimerReset,
  Layers,
} from 'lucide-react';
import AmbientSoundBar from '../components/AmbientSoundBar';
import {
  DAY_TEMPLATES,
  computeHabitStreak,
  daysUntilDate,
  offsetDateKey,
  toDateKey,
} from '../lib/planner';
import { getLastNDays } from '../utils/dates';
import { getCopy } from '../lib/i18n';

const HABIT_ICONS = ['✦', '💧', '🌿', '📖', '🏃', '🧘', '✍️', '🎯'];
const COUNTDOWN_EMOJIS = ['✦', '✈️', '🎓', '🏛️', '🎉', '🚀', '🌿'];

export default function ToolsView({
  locale = 'es',
  habits,
  inbox,
  countdowns,
  onAddHabit,
  onToggleHabitDate,
  onDeleteHabit,
  onAddInbox,
  onPromoteInboxToToday,
  onScheduleInboxItem,
  onDeleteInbox,
  onAddCountdown,
  onDeleteCountdown,
  onApplyDayTemplate,
  onExportIcs,
  onExportJson,
  ambientMode,
  ambientVolume,
  onSelectAmbient,
  onChangeAmbientVolume,
  motionProfile,
}) {
  const t = getCopy(locale);
  const tt = t.tools;
  const last7Days = useMemo(() => getLastNDays(7, locale), [locale]);

  // Habit composer
  const [habitTitle, setHabitTitle] = useState('');
  const [habitIcon, setHabitIcon] = useState('✦');

  // Inbox composer
  const [inboxDraft, setInboxDraft] = useState('');

  // Countdown composer
  const [cdTitle, setCdTitle] = useState('');
  const [cdDate, setCdDate] = useState(() => offsetDateKey(14));
  const [cdEmoji, setCdEmoji] = useState('✦');

  const overallConsistency = useMemo(() => {
    if (!habits.length) return 0;
    const totalSlots = habits.length * 7;
    const dateSet = new Set(last7Days.map((d) => d.dateKey));
    let done = 0;
    for (const h of habits) {
      for (const dk of h.completedDates || []) {
        if (dateSet.has(dk)) done += 1;
      }
    }
    return Math.round((done / totalSlots) * 100);
  }, [habits, last7Days]);

  const handleCreateHabit = (e) => {
    e.preventDefault();
    const cleaned = habitTitle.trim();
    if (!cleaned) return;
    onAddHabit({ title: cleaned, icon: habitIcon });
    setHabitTitle('');
  };

  const handleCreateInbox = (e) => {
    e.preventDefault();
    const cleaned = inboxDraft.trim();
    if (!cleaned) return;
    onAddInbox(cleaned);
    setInboxDraft('');
  };

  const handleCreateCountdown = (e) => {
    e.preventDefault();
    const cleaned = cdTitle.trim();
    if (!cleaned || !cdDate) return;
    onAddCountdown({ title: cleaned, targetDate: cdDate, emoji: cdEmoji });
    setCdTitle('');
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#1554D6]">
            ✦ {tt.eyebrow}
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#0B1E42]">
            {tt.title}
          </h1>
          <p className="mt-1 text-sm text-ink-muted max-w-2xl">{tt.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="tools-export-ics-btn"
            type="button"
            onClick={onExportIcs}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E42] px-4 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#E5A93C] shadow-sm hover:bg-[#1554D6] hover:text-white transition"
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            {tt.exportIcsBtn}
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#0B1E42] hover:border-[#1554D6] transition"
          >
            <Download className="h-3.5 w-3.5" />
            {tt.exportJsonBtn}
          </button>
        </div>
      </div>

      {/* Main Editorial Bento Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* 1. Daily Habit Tracker (7-Day Matrix + Streaks) */}
        <div className="editorial-card xl:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#E5A93C]" />
                <h2 className="font-serif text-2xl font-bold text-[#0B1E42]">
                  {tt.habitsTitle}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{tt.habitsSubtitle}</p>
            </div>

            <div className="rounded-xl bg-[#F6F4EC] border border-black/[0.07] px-3.5 py-2 text-right">
              <p className="font-display text-[9.5px] font-bold uppercase tracking-wider text-ink-subtle">
                7d {tt.consistency}
              </p>
              <p className="font-serif text-xl font-bold tabular-nums text-[#1554D6]">
                {overallConsistency}%
              </p>
            </div>
          </div>

          {/* 7-day Habit Table */}
          <div className="overflow-x-auto">
            <div className="min-w-[460px] space-y-2">
              <div className="grid grid-cols-[1fr_repeat(7,36px)_64px_28px] items-center gap-1.5 px-2 text-center">
                <span />
                {last7Days.map((day) => (
                  <div key={day.dateKey} className="flex flex-col items-center">
                    <span className="font-display text-[9.5px] font-bold uppercase text-ink-subtle">
                      {day.weekdayShort}
                    </span>
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                        day.isToday ? 'bg-[#0B1E42] text-[#E5A93C]' : 'text-ink-muted'
                      }`}
                    >
                      {day.dayNumber}
                    </span>
                  </div>
                ))}
                <span className="font-display text-[9.5px] font-bold uppercase text-ink-subtle">
                  {tt.streak}
                </span>
                <span />
              </div>

              {habits.map((habit) => {
                const doneSet = new Set(habit.completedDates || []);
                const streak = computeHabitStreak(habit.completedDates || []);

                return (
                  <div
                    key={habit.id}
                    className="grid grid-cols-[1fr_repeat(7,36px)_64px_28px] items-center gap-1.5 rounded-xl border border-black/[0.07] bg-[#FAF9F4]/80 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <span className="text-sm shrink-0">{habit.icon || '✦'}</span>
                      <span className="truncate text-xs font-medium text-[#0B1E42]">
                        {habit.title}
                      </span>
                    </div>

                    {last7Days.map((day) => {
                      const checked = doneSet.has(day.dateKey);
                      return (
                        <motion.button
                          key={day.dateKey}
                          type="button"
                          whileTap={motionProfile.isReduced ? undefined : { scale: 0.86 }}
                          onClick={() => onToggleHabitDate(habit.id, day.dateKey)}
                          aria-label={`${habit.title} ${day.dateKey}`}
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                            checked
                              ? 'border-transparent text-white shadow-sm'
                              : day.isToday
                                ? 'border-[#1554D6]/35 bg-white hover:border-[#1554D6]'
                                : 'border-black/10 bg-white/80 hover:border-black/25'
                          }`}
                          style={
                            checked
                              ? { backgroundColor: habit.color || '#1554D6' }
                              : undefined
                          }
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                        </motion.button>
                      );
                    })}

                    <div className="text-center">
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF6E1] px-2 py-0.5 font-display text-[10px] font-bold tabular-nums text-[#9A6810]">
                        ✦ {streak}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      className="rounded p-1 text-ink-subtle hover:text-red-600 transition"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Habit Form */}
          <form onSubmit={handleCreateHabit} className="pt-2 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-black/10 bg-[#FAF9F4] p-1">
              {HABIT_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setHabitIcon(ic)}
                  className={`h-7 w-7 rounded-lg text-xs transition ${
                    habitIcon === ic ? 'bg-[#0B1E42] text-[#E5A93C]' : 'hover:bg-white'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              placeholder={tt.addHabitPlaceholder}
              className="min-w-[180px] flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#1554D6] px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.common.newRecord}
            </button>
          </form>
        </div>

        {/* 2. Quick Capture Inbox (Brain Dump) */}
        <div className="editorial-card xl:col-span-5 p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-[#1554D6]" />
                <h2 className="font-serif text-2xl font-bold text-[#0B1E42]">
                  {tt.inboxTitle}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{tt.inboxSubtitle}</p>
            </div>
            <span className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5 font-display text-[10px] font-bold tabular-nums text-[#1554D6]">
              {inbox.length}
            </span>
          </div>

          <form onSubmit={handleCreateInbox} className="flex gap-2">
            <input
              id="tools-inbox-input"
              type="text"
              value={inboxDraft}
              onChange={(e) => setInboxDraft(e.target.value)}
              placeholder={tt.inboxPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3.5 py-2.5 text-xs text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1E42] text-white hover:bg-[#1554D6] transition"
              aria-label="Añadir al inbox"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
            {inbox.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/15 bg-[#FAF9F4] py-8 text-center text-xs text-ink-muted">
                {tt.inboxEmpty}
              </div>
            ) : (
              inbox.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-black/[0.07] bg-[#FAF9F4]/80 p-3 flex flex-col gap-2"
                >
                  <p className="text-xs leading-relaxed text-[#1C1B18]">{note.text}</p>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPromoteInboxToToday(note)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1554D6]/10 px-2.5 py-1 font-display text-[10px] font-bold text-[#1554D6] hover:bg-[#1554D6] hover:text-white transition"
                    >
                      <ArrowUpRight className="h-3 w-3" />
                      {tt.sendToToday}
                    </button>
                    <button
                      type="button"
                      onClick={() => onScheduleInboxItem(note)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FFF6E1] px-2.5 py-1 font-display text-[10px] font-bold text-[#9A6810] hover:bg-[#E5A93C] hover:text-[#0B1E42] transition"
                    >
                      <CalendarPlus className="h-3 w-3" />
                      {tt.schedule}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteInbox(note.id)}
                      className="rounded-lg p-1 text-ink-subtle hover:text-red-600 transition"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 3. Milestones & Countdowns */}
        <div className="editorial-card xl:col-span-6 p-5 sm:p-6 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <TimerReset className="h-4 w-4 text-[#E5A93C]" />
              <h2 className="font-serif text-2xl font-bold text-[#0B1E42]">
                {tt.countdownsTitle}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">{tt.countdownsSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {countdowns.map((cd) => {
              const diff = daysUntilDate(cd.targetDate);
              const label =
                diff === 0
                  ? tt.todayBadge
                  : diff < 0
                    ? tt.passedBadge
                    : `${diff} ${diff === 1 ? tt.dayLeft : tt.daysLeft}`;

              return (
                <div
                  key={cd.id}
                  className="group relative rounded-2xl border border-black/[0.08] bg-[#FAF9F4] p-4 flex flex-col justify-between"
                >
                  <button
                    type="button"
                    onClick={() => onDeleteCountdown(cd.id)}
                    className="absolute right-2.5 top-2.5 rounded p-1 text-ink-subtle opacity-0 group-hover:opacity-100 hover:text-red-600 transition"
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>

                  <span className="text-lg">{cd.emoji || '✦'}</span>
                  <div className="mt-2">
                    <p
                      className="font-serif text-2xl font-bold tabular-nums leading-tight"
                      style={{ color: cd.accent || '#0B1E42' }}
                    >
                      {label}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#0B1E42] line-clamp-2">
                      {cd.title}
                    </p>
                    <p className="mt-1 text-[10px] tabular-nums text-ink-subtle">
                      {cd.targetDate}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleCreateCountdown} className="flex flex-wrap items-center gap-2 pt-1">
            <select
              value={cdEmoji}
              onChange={(e) => setCdEmoji(e.target.value)}
              aria-label="Emoji"
              className="rounded-xl border border-black/12 bg-[#FAF9F4] px-2 py-2 text-xs"
            >
              {COUNTDOWN_EMOJIS.map((em) => (
                <option key={em} value={em}>
                  {em}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={cdTitle}
              onChange={(e) => setCdTitle(e.target.value)}
              placeholder={tt.addCountdownPlaceholder}
              className="min-w-[140px] flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] focus:border-[#1554D6] focus:bg-white focus:outline-none"
            />
            <input
              type="date"
              value={cdDate}
              onChange={(e) => setCdDate(e.target.value)}
              className="rounded-xl border border-black/12 bg-[#FAF9F4] px-2.5 py-2 text-xs text-[#1C1B18] focus:border-[#1554D6] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#0B1E42] px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#1554D6] transition"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* 4. One-Click Day Templates + Offline Ambient Soundscape */}
        <div className="xl:col-span-6 space-y-5">
          <div className="editorial-card p-5 sm:p-6 space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#1554D6]" />
                <h2 className="font-serif text-2xl font-bold text-[#0B1E42]">
                  {tt.templatesTitle}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{tt.templatesSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DAY_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-2xl border border-black/[0.08] bg-[#FAF9F4] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base">{tpl.emoji}</span>
                      <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#0B1E42]">
                        {locale === 'en' ? tpl.titleEn : tpl.titleEs}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                      {locale === 'en' ? tpl.descEn : tpl.descEs}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyDayTemplate(tpl, toDateKey(new Date()))}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-black/12 px-3 py-2 font-display text-[10px] font-bold uppercase tracking-wider text-[#0B1E42] hover:bg-[#1554D6] hover:text-white hover:border-[#1554D6] transition"
                  >
                    <Sparkles className="h-3 w-3 text-[#E5A93C]" />
                    {tt.applyToday}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Offline Ambient Soundscape Mixer */}
          <div className="editorial-card p-5 space-y-2.5">
            <h3 className="font-serif text-xl font-bold text-[#0B1E42]">
              {tt.soundTitle}
            </h3>
            <p className="text-xs text-ink-muted">{tt.soundSubtitle}</p>
            <AmbientSoundBar
              locale={locale}
              activeSound={ambientMode}
              volume={ambientVolume}
              onSelectSound={onSelectAmbient}
              onChangeVolume={onChangeAmbientVolume}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
