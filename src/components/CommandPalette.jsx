import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  CalendarDays,
  BookOpen,
  LayoutDashboard,
  Timer,
  Wrench,
  SlidersHorizontal,
  MoonStar,
  Globe,
  Video,
  Pin,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { getCategoryMeta, getMeetingPlatformMeta } from '../lib/planner';
import { getCopy } from '../lib/i18n';

export default function CommandPalette({
  isOpen,
  locale = 'es',
  categories,
  items,
  motionProfile,
  onClose,
  onNavigate,
  onNewItem,
  onOpenItem,
  onToggleFocus,
  onToggleLocale,
  onOpenWrapUp,
  onOpenSettings,
  isFocusRunning,
}) {
  const t = getCopy(locale);
  const tc = t.command;
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const actions = useMemo(
    () => [
      { id: 'act-new', kind: 'action', label: tc.newAction, hint: 'N', icon: Plus, run: () => onNewItem() },
      {
        id: 'act-focus-toggle',
        kind: 'action',
        label: isFocusRunning ? tc.toggleFocusPause : tc.toggleFocusStart,
        hint: 'Focus',
        icon: Timer,
        run: () => onToggleFocus(),
      },
      { id: 'act-wrapup', kind: 'action', label: tc.openWrapUp, hint: '✦', icon: MoonStar, run: () => onOpenWrapUp() },
      { id: 'act-lang', kind: 'action', label: tc.switchLang, hint: 'ES / EN', icon: Globe, run: () => onToggleLocale() },
      { id: 'act-nav-cal', kind: 'action', label: tc.goCalendar, hint: '1', icon: CalendarDays, run: () => onNavigate('calendar') },
      { id: 'act-nav-week', kind: 'action', label: tc.goWeek, hint: '2', icon: BookOpen, run: () => onNavigate('week') },
      { id: 'act-nav-board', kind: 'action', label: tc.goBoard, hint: '3', icon: LayoutDashboard, run: () => onNavigate('board') },
      { id: 'act-nav-focus', kind: 'action', label: tc.goFocus, hint: '4', icon: Timer, run: () => onNavigate('focus') },
      { id: 'act-nav-tools', kind: 'action', label: tc.goTools, hint: '5', icon: Wrench, run: () => onNavigate('tools') },
      { id: 'act-settings', kind: 'action', label: tc.openSettings, hint: '⚙', icon: SlidersHorizontal, run: () => onOpenSettings() },
    ],
    [tc, isFocusRunning, onNewItem, onToggleFocus, onOpenWrapUp, onToggleLocale, onNavigate, onOpenSettings]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedActions = actions.filter(
      (a) => !q || a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
    );

    const matchedItems = items
      .filter((item) => {
        if (!q) return item.pinnedForDay || item.meetingPlatform !== 'none';
        return (
          item.title.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q) ||
          item.project.toLowerCase().includes(q) ||
          item.date.includes(q) ||
          item.meetingPlatform.includes(q)
        );
      })
      .slice(0, 7)
      .map((item) => {
        const cat = getCategoryMeta(item.project, categories, locale);
        return {
          id: `item-${item.id}`,
          kind: 'item',
          item,
          label: item.title,
          hint: `${cat.label} · ${item.date}${item.time ? ` ${item.time}` : ''}`,
          run: () => onOpenItem(item),
        };
      });

    return [...matchedActions, ...matchedItems];
  }, [query, actions, items, categories, locale, onOpenItem]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((idx) => (results.length ? (idx + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((idx) =>
          results.length ? (idx - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        results[selectedIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, results, selectedIndex, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cmd-backdrop"
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#0B1E42]/45 backdrop-blur-sm px-3 pt-[10vh] sm:pt-[13vh]"
          initial={motionProfile.backdrop.initial}
          animate={motionProfile.backdrop.animate}
          exit={motionProfile.backdrop.exit}
          onClick={onClose}
        >
          <motion.div
            key="cmd-card"
            role="dialog"
            aria-modal="true"
            initial={motionProfile.modalCard.initial}
            animate={motionProfile.modalCard.animate}
            exit={motionProfile.modalCard.exit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-[22px] border border-black/15 bg-white shadow-lifted"
          >
            <div className="flex items-center gap-3 border-b border-black/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 text-[#1554D6] shrink-0" />
              <input
                id="command-palette-input"
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tc.placeholder}
                className="flex-1 bg-transparent text-sm text-[#1C1B18] placeholder:text-ink-subtle focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-ink-subtle hover:bg-black/5 hover:text-[#0B1E42]"
                aria-label={t.common.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[54vh] overflow-y-auto p-2 space-y-1">
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-muted">
                  {tc.noResults} “{query}”. {tc.pressN}
                </div>
              ) : (
                results.map((entry, idx) => {
                  const active = idx === selectedIndex;
                  const Icon = entry.icon;
                  const cat =
                    entry.kind === 'item'
                      ? getCategoryMeta(entry.item.project, categories, locale)
                      : null;
                  const meetingMeta =
                    entry.kind === 'item'
                      ? getMeetingPlatformMeta(entry.item.meetingPlatform)
                      : null;

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        entry.run();
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                        active
                          ? 'bg-[#EEF4FF] text-[#0B1E42]'
                          : 'text-[#1C1B18] hover:bg-[#FAF9F4]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {entry.kind === 'action' && Icon ? (
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              active ? 'bg-[#1554D6] text-white' : 'bg-[#F6F4EC] text-[#0B1E42]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: cat?.bg || '#F6F4EC',
                              color: cat?.text || '#0B1E42',
                            }}
                          >
                            {meetingMeta ? (
                              <Video className="h-3.5 w-3.5" />
                            ) : entry.item?.pinnedForDay ? (
                              <Pin className="h-3.5 w-3.5 text-[#E5A93C]" />
                            ) : (
                              <span className="text-xs font-bold">✦</span>
                            )}
                          </span>
                        )}

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{entry.label}</p>
                          <p className="truncate text-[11px] text-ink-subtle">{entry.hint}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {meetingMeta && (
                          <span
                            className="rounded-full px-2 py-0.5 font-display text-[10px] font-bold"
                            style={{ backgroundColor: meetingMeta.bg, color: meetingMeta.text }}
                          >
                            {meetingMeta.label}
                          </span>
                        )}
                        {active && <CornerDownLeft className="h-3.5 w-3.5 text-[#1554D6]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.07] bg-[#FAF9F4] px-4 py-2.5 text-[11px] text-ink-subtle">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  <kbd className="rounded border border-black/15 bg-white px-1.5 py-0.5 font-mono text-[10px]">N</kbd> {t.common.newRecord}
                </span>
                <span>
                  <kbd className="rounded border border-black/15 bg-white px-1.5 py-0.5 font-mono text-[10px]">/</kbd> {t.common.search}
                </span>
              </div>
              <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#0B1E42]">
                Kairos ✦ Cmd+K
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
