import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  CalendarDays,
  BookOpen,
  LayoutDashboard,
  Timer,
  SlidersHorizontal,
  MoonStar,
  Video,
  Pin,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { getMeetingPlatformMeta, getProjectMeta } from '../lib/planner';

export default function CommandPalette({
  isOpen,
  items,
  motionProfile,
  onClose,
  onNavigate,
  onNewItem,
  onOpenItem,
  onToggleFocus,
  onOpenWrapUp,
  onOpenSettings,
  isFocusRunning,
}) {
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
      {
        id: 'act-new',
        kind: 'action',
        label: 'Nueva tarea, nota o reunión',
        hint: 'Atajo N',
        icon: Plus,
        run: () => onNewItem(),
      },
      {
        id: 'act-focus-toggle',
        kind: 'action',
        label: isFocusRunning ? 'Pausar temporizador de Enfoque' : 'Iniciar temporizador de Enfoque',
        hint: 'Focus',
        icon: Timer,
        run: () => onToggleFocus(),
      },
      {
        id: 'act-wrapup',
        kind: 'action',
        label: 'Abrir Cierre del Día',
        hint: 'Resumen editorial',
        icon: MoonStar,
        run: () => onOpenWrapUp(),
      },
      {
        id: 'act-nav-calendar',
        kind: 'action',
        label: 'Ir a Calendar (Deshojar mes y Hoy)',
        hint: 'Vista 1',
        icon: CalendarDays,
        run: () => onNavigate('calendar'),
      },
      {
        id: 'act-nav-week',
        kind: 'action',
        label: 'Ir a Week (Cuaderno semanal)',
        hint: 'Vista 2',
        icon: BookOpen,
        run: () => onNavigate('week'),
      },
      {
        id: 'act-nav-board',
        kind: 'action',
        label: 'Ir a Pinboard (Tablero táctil)',
        hint: 'Vista 3',
        icon: LayoutDashboard,
        run: () => onNavigate('board'),
      },
      {
        id: 'act-nav-focus',
        kind: 'action',
        label: 'Ir a Focus (Dial 1–60 min)',
        hint: 'Vista 4',
        icon: Timer,
        run: () => onNavigate('focus'),
      },
      {
        id: 'act-settings',
        kind: 'action',
        label: 'Abrir Ajustes (Motion, Capas y JSON)',
        hint: 'Configuración',
        icon: SlidersHorizontal,
        run: () => onOpenSettings(),
      },
    ],
    [
      isFocusRunning,
      onNewItem,
      onToggleFocus,
      onOpenWrapUp,
      onNavigate,
      onOpenSettings,
    ]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedActions = actions.filter(
      (a) =>
        !q ||
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q)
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
      .map((item) => ({
        id: `item-${item.id}`,
        kind: 'item',
        item,
        label: item.title,
        hint: `${item.project} · ${item.date}${item.time ? ` ${item.time}` : ''}`,
        run: () => onOpenItem(item),
      }));

    return [...matchedActions, ...matchedItems];
  }, [query, actions, items, onOpenItem]);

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
            aria-label="Paleta de comandos Kairos"
            initial={motionProfile.modalCard.initial}
            animate={motionProfile.modalCard.animate}
            exit={motionProfile.modalCard.exit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-[22px] border border-black/15 bg-white shadow-lifted"
          >
            {/* Search input */}
            <div className="flex items-center gap-3 border-b border-black/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 text-[#1554D6] shrink-0" />
              <input
                id="command-palette-input"
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar tareas, reuniones Teams/Meet/Zoom, proyectos o comandos..."
                className="flex-1 bg-transparent text-sm text-[#1C1B18] placeholder:text-ink-subtle focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-ink-subtle hover:bg-black/5 hover:text-[#0B1E42]"
                aria-label="Cerrar paleta"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Result list */}
            <div className="max-h-[54vh] overflow-y-auto p-2 space-y-1">
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-muted">
                  Sin resultados para “{query}”. Pulsa <kbd className="rounded bg-[#F6F4EC] px-1.5 py-0.5 font-mono">N</kbd> para crear un registro nuevo.
                </div>
              ) : (
                results.map((entry, idx) => {
                  const active = idx === selectedIndex;
                  const Icon = entry.icon;
                  const projectMeta =
                    entry.kind === 'item' ? getProjectMeta(entry.item.project) : null;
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
                              backgroundColor: projectMeta?.bg || '#F6F4EC',
                              color: projectMeta?.text || '#0B1E42',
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

            {/* Footer shortcuts guide */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.07] bg-[#FAF9F4] px-4 py-2.5 text-[11px] text-ink-subtle">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  <kbd className="rounded border border-black/15 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    N
                  </kbd>{' '}
                  Nuevo
                </span>
                <span>
                  <kbd className="rounded border border-black/15 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    /
                  </kbd>{' '}
                  Buscar
                </span>
                <span>
                  <kbd className="rounded border border-black/15 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    ← →
                  </kbd>{' '}
                  Navegar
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
