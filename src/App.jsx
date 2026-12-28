import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, LayoutGroup, motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  BookOpen,
  LayoutDashboard,
  Timer,
  Smartphone,
  SlidersHorizontal,
  Search,
  Plus,
} from 'lucide-react';
import CalendarView from './views/CalendarView';
import WeekView from './views/WeekView';
import BoardView from './views/BoardView';
import FocusView from './views/FocusView';
import ItemModal from './components/ItemModal';
import CommandPalette from './components/CommandPalette';
import SettingsModal from './components/SettingsModal';
import DayWrapUpModal from './components/DayWrapUpModal';
import {
  DEFAULT_VISIBLE_PROJECTS,
  createId,
  createPlannerItem,
  detectMeetingPlatform,
  extractTasksFromMeetingNotes,
  toDateKey,
  togglePinForDay,
  upsertItemWithPinInvariant,
} from './lib/planner';
import { getMotionProfile } from './lib/motion';
import { storageService } from './services/storage';
import { useFocusTimer } from './hooks/useFocusTimer';

const NAV_ITEMS = [
  {
    id: 'calendar',
    label: 'Calendar',
    shortLabel: 'Mes',
    description: 'Deshojar mes y Hoy',
    icon: CalendarDays,
  },
  {
    id: 'week',
    label: 'Week',
    shortLabel: 'Semana',
    description: 'Retícula y arrastre',
    icon: BookOpen,
  },
  {
    id: 'board',
    label: 'Pinboard',
    shortLabel: 'Tablero',
    description: 'Notas y superficies',
    icon: LayoutDashboard,
  },
  {
    id: 'focus',
    label: 'Focus',
    shortLabel: 'Enfoque',
    description: 'Dial 1–60 min',
    icon: Timer,
  },
];

function getInitialViewFromHash() {
  const hash = window.location.hash.replace('#', '').trim();
  if (NAV_ITEMS.some((item) => item.id === hash)) {
    return hash;
  }
  return 'calendar';
}

export default function App() {
  const [state, setState] = useState(() => storageService.loadState());
  const [activeView, setActiveView] = useState(getInitialViewFromHash);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [toast, setToast] = useState('');
  const [prefersReducedOS, setPrefersReducedOS] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );

  // Modals & Overlays
  const [itemModalState, setItemModalState] = useState({
    open: false,
    item: null,
    defaultDate: toDateKey(new Date()),
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);

  const importInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Persist every unified state change to localStorage adapter
  useEffect(() => {
    storageService.saveState(state);
  }, [state]);

  // Listen to OS prefers-reduced-motion changes & sync [data-motion] attribute
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const listener = (e) => setPrefersReducedOS(e.matches);
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, []);

  const effectiveMotionIntensity = prefersReducedOS
    ? 'reduced'
    : state.motionIntensity || 'tactile';

  useEffect(() => {
    document.documentElement.dataset.motion = effectiveMotionIntensity;
  }, [effectiveMotionIntensity]);

  const motionProfile = useMemo(
    () => getMotionProfile(effectiveMotionIntensity),
    [effectiveMotionIntensity]
  );

  // Sync URL hash with PWA shortcuts
  useEffect(() => {
    const onHashChange = () => setActiveView(getInitialViewFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((viewId) => {
    setActiveView(viewId);
    if (window.location.hash !== `#${viewId}`) {
      window.history.replaceState(null, '', `#${viewId}`);
    }
  }, []);

  // Capture PWA install prompt
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
  };

  // --- Unified PlannerItem Actions (shared by Calendar, Week, Pinboard, Focus) ---
  const openNewItemModal = useCallback((dateKey) => {
    setItemModalState({
      open: true,
      item: null,
      defaultDate: dateKey || toDateKey(new Date()),
    });
  }, []);

  const openEditModal = useCallback((item) => {
    setItemModalState({
      open: true,
      item,
      defaultDate: item?.date || toDateKey(new Date()),
    });
  }, []);

  const handleSaveItem = useCallback((draft) => {
    setState((prev) => {
      const normalized = createPlannerItem(
        {
          ...draft,
          meetingPlatform: detectMeetingPlatform(draft.meetingUrl),
          updatedAt: new Date().toISOString(),
        },
        prev.items.length
      );

      const nextItems = upsertItemWithPinInvariant(prev.items, normalized);
      return {
        ...prev,
        items: nextItems,
        focus: {
          ...prev.focus,
          activeItemId: prev.focus.activeItemId || normalized.id,
        },
      };
    });
  }, []);

  const handleCreateQuickItem = useCallback(({ title, date, project = 'Trabajo', priority = false }) => {
    const created = createPlannerItem({
      title,
      date: date || toDateKey(new Date()),
      project,
      priority,
      paperColor: priority ? 'gold' : 'white',
    });

    setState((prev) => ({
      ...prev,
      items: [created, ...prev.items],
      focus: {
        ...prev.focus,
        activeItemId: prev.focus.activeItemId || created.id,
      },
    }));
    return created;
  }, []);

  const handleUpdateItem = useCallback((itemId, patch) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id !== itemId) return item;
        const nextUrl = patch.meetingUrl !== undefined ? patch.meetingUrl : item.meetingUrl;
        return {
          ...item,
          ...patch,
          meetingPlatform:
            patch.meetingUrl !== undefined
              ? detectMeetingPlatform(nextUrl)
              : item.meetingPlatform,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const handleToggleComplete = useCallback((itemId) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? { ...item, completed: !item.completed, updatedAt: new Date().toISOString() }
          : item
      ),
    }));
  }, []);

  const handleTogglePinForDay = useCallback((itemId) => {
    setState((prev) => ({
      ...prev,
      items: togglePinForDay(prev.items, itemId),
    }));
  }, []);

  const handleDeleteItem = useCallback((itemId) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
      focus:
        prev.focus.activeItemId === itemId
          ? { ...prev.focus, activeItemId: null }
          : prev.focus,
    }));
  }, []);

  const handleMoveItemToDate = useCallback((itemId, nextDateKey) => {
    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target || target.date === nextDateKey) return prev;
      const moved = {
        ...target,
        date: nextDateKey,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        items: upsertItemWithPinInvariant(prev.items, moved),
      };
    });
  }, []);

  const handleMovePendingToTomorrow = useCallback(
    (fromDateKey, toDateKeyStr) => {
      let movedCount = 0;
      setState((prev) => {
        const nextItems = prev.items.map((item) => {
          if (item.date === fromDateKey && !item.completed) {
            movedCount += 1;
            return {
              ...item,
              date: toDateKeyStr,
              pinnedForDay: false,
              updatedAt: new Date().toISOString(),
            };
          }
          return item;
        });
        return { ...prev, items: nextItems };
      });
      if (movedCount > 0) {
        showToast(`✦ ${movedCount} pendientes movidos a mañana.`);
      }
    },
    [showToast]
  );

  const handleConvertNotesToTasks = useCallback(
    (sourceItem) => {
      const derived = extractTasksFromMeetingNotes(sourceItem);
      if (derived.length === 0) return 0;
      setState((prev) => ({
        ...prev,
        items: [...derived, ...prev.items],
      }));
      showToast(`✦ ${derived.length} tareas generadas desde notas de reunión.`);
      return derived.length;
    },
    [showToast]
  );

  // --- Pinboard Layout Helpers ---
  const handleBringToFront = useCallback((itemId) => {
    setState((prev) => {
      const maxZ = prev.items.reduce((acc, i) => Math.max(acc, i.zIndex || 1), 1);
      const current = prev.items.find((i) => i.id === itemId);
      if (!current || current.zIndex === maxZ) return prev;
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? { ...i, zIndex: maxZ + 1 } : i)),
      };
    });
  }, []);

  const handleTidyBoard = useCallback((boardWidth, cardWidth) => {
    const gap = 22;
    const cols = Math.max(1, Math.floor((boardWidth - 36) / (cardWidth + gap)));
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        return {
          ...item,
          boardX: 24 + col * (cardWidth + gap),
          boardY: 24 + row * 226,
        };
      }),
    }));
  }, []);

  // --- Calendar Layers & Preferences ---
  const handleToggleProjectLayer = useCallback((projectId) => {
    setState((prev) => ({
      ...prev,
      visibleProjects: {
        ...prev.visibleProjects,
        [projectId]: prev.visibleProjects[projectId] === false,
      },
    }));
  }, []);

  const handleShowAllLayers = useCallback(() => {
    setState((prev) => ({
      ...prev,
      visibleProjects: { ...DEFAULT_VISIBLE_PROJECTS },
    }));
  }, []);

  const handleChangeMotionIntensity = useCallback((intensity) => {
    setState((prev) => ({ ...prev, motionIntensity: intensity }));
  }, []);

  // --- Persistent Focus Engine ---
  const handlePatchFocus = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      focus: { ...prev.focus, ...patch },
    }));
  }, []);

  const handleSelectFocusItem = useCallback((itemId) => {
    setState((prev) => ({
      ...prev,
      focus: { ...prev.focus, activeItemId: itemId },
    }));
  }, []);

  const handleCompleteFocusSession = useCallback(
    (minutesLogged) => {
      setState((prev) => {
        const active = prev.items.find((i) => i.id === prev.focus.activeItemId);
        const sessionRecord = {
          id: createId('sess'),
          itemId: active?.id || null,
          itemTitle: active?.title || 'Bloque de enfoque libre',
          project: active?.project || 'Estudio',
          durationMinutes: minutesLogged || prev.focus.durationMinutes || 25,
          completedAt: new Date().toISOString(),
        };

        const durationSec = (prev.focus.durationMinutes || 25) * 60;
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.id === prev.focus.activeItemId
              ? { ...i, completedPomodoros: (i.completedPomodoros || 0) + 1 }
              : i
          ),
          focus: {
            ...prev.focus,
            isRunning: false,
            endsAt: null,
            remainingSeconds: durationSec,
            completedCount: (prev.focus.completedCount || 0) + 1,
            recentSessions: [sessionRecord, ...(prev.focus.recentSessions || [])].slice(0, 3),
          },
        };
      });
      showToast(`✦ Sesión de ${minutesLogged} min registrada en tu historial.`);
    },
    [showToast]
  );

  const focusTimer = useFocusTimer(
    state.focus,
    handlePatchFocus,
    handleCompleteFocusSession
  );

  // Sync tab title with live focus timer
  useEffect(() => {
    if (focusTimer.isRunning) {
      document.title = `${focusTimer.formattedTime} · Kairos ✦ | GRN RUVANTA®`;
    } else {
      document.title = 'Kairos ✦ | GRN RUVANTA® — Time with intention.';
    }
  }, [focusTimer.isRunning, focusTimer.formattedTime]);

  // --- Global Keyboard Shortcuts: Ctrl/Cmd + K, /, N ---
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((open) => !open);
        return;
      }

      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;
      if (isTyping || commandOpen || itemModalState.open || settingsOpen || wrapUpOpen) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setCommandOpen(true);
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openNewItemModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, itemModalState.open, settingsOpen, wrapUpOpen, openNewItemModal]);

  // --- JSON Backup / Restore ---
  const handleExportBackup = () => {
    const json = storageService.exportBackup(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kairos-ruvanta-backup-${toDateKey(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado.');
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = storageService.importBackup(String(reader.result || ''));
        setState(imported);
        showToast('Respaldo JSON restaurado correctamente.');
      } catch {
        showToast('El archivo JSON no tiene un formato Kairos válido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    if (window.confirm('¿Restablecer los datos iniciales de Kairos ✦?')) {
      setState(storageService.resetState());
      showToast('Espacio restablecido.');
    }
  };

  const todayPendingCount = useMemo(() => {
    const today = toDateKey(new Date());
    return state.items.filter(
      (i) => i.date === today && !i.completed && state.visibleProjects[i.project] !== false
    ).length;
  }, [state.items, state.visibleProjects]);

  return (
    <MotionConfig reducedMotion={effectiveMotionIntensity === 'reduced' ? 'always' : 'user'}>
      <LayoutGroup>
        <div className="editorial-canvas min-h-screen flex flex-col lg:flex-row">
          {/* Desktop Left Editorial Sidebar */}
          <aside className="hidden lg:flex lg:w-[272px] lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1E42] text-[#F6F4EC] border-r border-white/10 z-30">
            {/* Official Brand Header */}
            <div className="px-5 pt-6 pb-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F6F4EC] p-1.5 shadow-sm ring-1 ring-[#E5A93C]/35">
                  <img
                    src="./brand/kairos-mark.png"
                    alt="Kairos ✦"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display text-[15px] font-bold tracking-tight text-white">
                      Kairos <span className="text-[#E5A93C]">✦</span>
                    </span>
                    <span className="text-white/30 font-light">|</span>
                    <span className="font-display text-[10px] font-bold tracking-[0.12em] text-white/85 uppercase">
                      GRN RUVANTA®
                    </span>
                  </div>
                  <p className="mt-0.5 font-serif italic text-[11px] text-[#F6F4EC]/65">
                    Time with intention.
                  </p>
                </div>
              </div>

              {/* Quick Command Palette & Create Buttons */}
              <div className="mt-4 flex items-center gap-2">
                <button
                  id="sidebar-cmd-btn"
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  className="flex-1 inline-flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs text-white/75 hover:bg-white/12 hover:text-white transition"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-3.5 w-3.5 text-[#E5A93C]" />
                    Buscar...
                  </span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/70">
                    ⌘K
                  </kbd>
                </button>

                <button
                  id="sidebar-new-item-btn"
                  type="button"
                  onClick={() => openNewItemModal()}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5A93C] text-[#0B1E42] hover:brightness-105 transition"
                  title="Nuevo registro (atajo N)"
                  aria-label="Nuevo registro"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            {/* Primary Navigation */}
            <nav aria-label="Navegación principal" className="flex-1 px-4 py-5 space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-desktop-${item.id}`}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`group w-full flex items-center justify-between rounded-xl px-3.5 py-3 text-left transition-all ${
                      active
                        ? 'bg-[#1554D6] text-white shadow-sm'
                        : 'text-[#F6F4EC]/75 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`h-[18px] w-[18px] ${
                          active ? 'text-[#E5A93C]' : 'text-white/60 group-hover:text-white'
                        }`}
                      />
                      <div>
                        <p className="font-display text-xs font-bold uppercase tracking-[0.1em]">
                          {item.label}
                        </p>
                        <p
                          className={`text-[11px] ${
                            active ? 'text-white/80' : 'text-white/45'
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {item.id === 'calendar' && todayPendingCount > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-display text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#E5A93C]/20 text-[#E5A93C]'
                        }`}
                      >
                        {todayPendingCount}
                      </span>
                    )}

                    {item.id === 'focus' && focusTimer.isRunning && (
                      <span className="rounded-full bg-[#E5A93C] px-2 py-0.5 font-display text-[10px] font-bold tabular-nums text-[#0B1E42]">
                        {focusTimer.formattedTime}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Live Focus Pill when running outside Focus */}
            {focusTimer.isRunning && activeView !== 'focus' && (
              <div className="mx-4 mb-3 rounded-xl border border-[#E5A93C]/40 bg-[#E5A93C]/12 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                    ✦ Focus activo
                  </span>
                  <span className="font-display text-sm font-bold tabular-nums text-white">
                    {focusTimer.formattedTime}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('focus')}
                  className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-[11px] font-medium text-white hover:bg-white/20 transition"
                >
                  Volver a Focus
                </button>
              </div>
            )}

            {/* Sidebar Footer: Official GRN RUVANTA® Signature + Settings + PWA Install */}
            <div className="px-4 py-4 border-t border-white/10 space-y-2.5">
              {installPromptEvent && (
                <button
                  id="pwa-install-btn-desktop"
                  type="button"
                  onClick={handleInstallPwa}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5A93C] px-3 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#0B1E42] hover:brightness-105 transition"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Instalar PWA
                </button>
              )}

              <button
                id="sidebar-settings-btn"
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="w-full inline-flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs text-white/80 hover:bg-white/12 hover:text-white transition"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#E5A93C]" />
                  Ajustes & Respaldo
                </span>
                <span className="font-display text-[9px] font-bold uppercase tracking-wider text-white/55">
                  {effectiveMotionIntensity}
                </span>
              </button>

              <div className="flex items-center justify-between gap-2.5 rounded-xl bg-[#F6F4EC] px-3 py-2.5 shadow-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="./brand/grn-ruvanta-mark.png"
                    alt="GRN Ruvanta"
                    className="h-6 w-6 shrink-0 object-contain"
                  />
                  <img
                    src="./brand/grn-ruvanta-wordmark.png"
                    alt="GRN RUVANTA®"
                    className="h-3.5 w-auto max-w-[140px] object-contain"
                  />
                </div>
                <span className="text-xs text-[#E5A93C] font-bold shrink-0">✦</span>
              </div>
            </div>
          </aside>

          {/* Hidden JSON Import Input */}
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportBackup}
            className="hidden"
          />

          {/* Mobile Top Header */}
          <header className="lg:hidden sticky top-0 z-30 bg-[#0B1E42]/95 backdrop-blur-md text-[#F6F4EC] border-b border-white/10 px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F6F4EC] p-1 shadow-sm ring-1 ring-[#E5A93C]/35">
                  <img
                    src="./brand/kairos-mark.png"
                    alt="Kairos ✦"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm font-bold tracking-tight text-white">
                      Kairos <span className="text-[#E5A93C]">✦</span>
                    </span>
                    <span className="text-white/30">|</span>
                    <span className="font-display text-[10px] font-bold tracking-[0.14em] text-white/85 uppercase truncate">
                      GRN RUVANTA®
                    </span>
                  </div>
                  <p className="font-serif italic text-[11px] text-white/65 leading-tight">
                    Time with intention.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {focusTimer.isRunning && (
                  <button
                    type="button"
                    onClick={() => navigateTo('focus')}
                    className="rounded-full bg-[#E5A93C] px-2.5 py-1 font-display text-[10px] font-bold tabular-nums text-[#0B1E42]"
                  >
                    ✦ {focusTimer.formattedTime}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white"
                  aria-label="Buscar o comandos"
                >
                  <Search className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white"
                  aria-label="Ajustes"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openNewItemModal()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5A93C] text-[#0B1E42]"
                  aria-label="Nuevo registro"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Workspace Stage */}
          <main className="flex-1 lg:pl-[272px] pb-24 lg:pb-10">
            <div className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6 lg:px-9 lg:py-8">
              {/* Desktop Top Editorial Utility Strip */}
              <div className="hidden lg:flex items-center justify-between mb-6 pb-4 border-b border-black/[0.07]">
                <div className="flex items-center gap-2.5 text-xs text-ink-muted">
                  <img
                    src="./brand/kairos-mark.png"
                    alt="Kairos ✦"
                    className="h-6 w-6 object-contain"
                  />
                  <span className="font-display font-bold uppercase tracking-[0.16em] text-[#0B1E42]">
                    Kairos <span className="text-[#E5A93C]">✦</span> | GRN RUVANTA®
                  </span>
                  <span className="text-black/20">·</span>
                  <span className="font-serif italic">Time with intention.</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-ink-muted">
                  <span className="hidden xl:inline-flex items-center gap-2 text-[11px] text-ink-subtle">
                    <kbd className="rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                      N
                    </kbd>{' '}
                    Nuevo
                    <kbd className="rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                      /
                    </kbd>{' '}
                    Buscar
                    <kbd className="rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                      ⌘K
                    </kbd>
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/[0.08] px-3 py-1 font-medium text-[#0B1E42] shadow-sm">
                    <span className="text-[#E5A93C]">✦</span>
                    {state.focus.completedCount || 0} sesiones
                  </span>

                  <div className="flex items-center gap-1.5 pl-2 border-l border-black/10 opacity-85">
                    <img
                      src="./brand/grn-ruvanta-mark.png"
                      alt="GRN Ruvanta"
                      className="h-5 w-5 object-contain"
                    />
                    <img
                      src="./brand/grn-ruvanta-wordmark.png"
                      alt="GRN RUVANTA®"
                      className="h-3 w-auto object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Active View with Controlled Crossfade Transition */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeView}
                  initial={motionProfile.isReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={motionProfile.isReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={motionProfile.editorial}
                >
                  {activeView === 'calendar' && (
                    <CalendarView
                      items={state.items}
                      visibleProjects={state.visibleProjects}
                      onToggleProjectLayer={handleToggleProjectLayer}
                      intention={state.intention}
                      onUpdateIntention={(val) =>
                        setState((prev) => ({ ...prev, intention: val }))
                      }
                      onCreateQuickItem={handleCreateQuickItem}
                      onOpenNewItemModal={openNewItemModal}
                      onOpenEditModal={openEditModal}
                      onToggleComplete={handleToggleComplete}
                      onTogglePinForDay={handleTogglePinForDay}
                      onConvertNotesToTasks={handleConvertNotesToTasks}
                      activeItemId={state.focus.activeItemId}
                      onSelectFocusItem={handleSelectFocusItem}
                      onOpenFocusView={() => navigateTo('focus')}
                      onOpenWrapUp={() => setWrapUpOpen(true)}
                      focusTimer={focusTimer}
                      motionProfile={motionProfile}
                    />
                  )}

                  {activeView === 'week' && (
                    <WeekView
                      items={state.items}
                      visibleProjects={state.visibleProjects}
                      onToggleProjectLayer={handleToggleProjectLayer}
                      onCreateQuickItem={handleCreateQuickItem}
                      onOpenEditModal={openEditModal}
                      onToggleComplete={handleToggleComplete}
                      onTogglePinForDay={handleTogglePinForDay}
                      onMoveItemToDate={handleMoveItemToDate}
                      activeItemId={state.focus.activeItemId}
                      onSelectFocusItem={handleSelectFocusItem}
                      onOpenFocusView={() => navigateTo('focus')}
                      motionProfile={motionProfile}
                    />
                  )}

                  {activeView === 'board' && (
                    <BoardView
                      items={state.items}
                      visibleProjects={state.visibleProjects}
                      boardSurface={state.boardSurface}
                      onChangeSurface={(surface) =>
                        setState((prev) => ({ ...prev, boardSurface: surface }))
                      }
                      onOpenNewItemModal={openNewItemModal}
                      onOpenEditModal={openEditModal}
                      onUpdateItem={handleUpdateItem}
                      onToggleComplete={handleToggleComplete}
                      onTogglePinForDay={handleTogglePinForDay}
                      onBringToFront={handleBringToFront}
                      onTidyBoard={handleTidyBoard}
                      motionProfile={motionProfile}
                    />
                  )}

                  {activeView === 'focus' && (
                    <FocusView
                      items={state.items}
                      focusTimer={focusTimer}
                      focusState={state.focus}
                      onPatchFocus={handlePatchFocus}
                      onSelectFocusItem={handleSelectFocusItem}
                      onToggleComplete={handleToggleComplete}
                      onCreateQuickItem={handleCreateQuickItem}
                      onOpenEditModal={openEditModal}
                      motionProfile={motionProfile}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>

          {/* Mobile Bottom Navigation Bar */}
          <nav
            aria-label="Navegación móvil"
            className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur-md px-2 pt-2 pb-safe shadow-[0_-6px_24px_-12px_rgba(11,30,66,0.2)]"
          >
            <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-mobile-${item.id}`}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 transition ${
                      active ? 'text-[#1554D6]' : 'text-ink-subtle hover:text-[#0B1E42]'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                        active ? 'bg-[#EEF4FF]' : ''
                      }`}
                    >
                      <Icon className="h-[19px] w-[19px]" />
                    </span>
                    <span
                      className={`mt-0.5 font-display text-[10px] tracking-wide ${
                        active ? 'font-bold text-[#0B1E42]' : 'font-semibold'
                      }`}
                    >
                      {item.shortLabel}
                    </span>
                    {active && (
                      <span className="absolute -top-2 h-0.5 w-8 rounded-full bg-[#E5A93C]" />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Unified Modals & Overlays */}
          <ItemModal
            isOpen={itemModalState.open}
            item={itemModalState.item}
            defaultDate={itemModalState.defaultDate}
            motionProfile={motionProfile}
            onClose={() => setItemModalState((s) => ({ ...s, open: false }))}
            onSave={handleSaveItem}
            onDelete={handleDeleteItem}
            onConvertNotesToTasks={handleConvertNotesToTasks}
            onFocusItem={(id) => {
              handleSelectFocusItem(id);
              navigateTo('focus');
            }}
          />

          <CommandPalette
            isOpen={commandOpen}
            items={state.items}
            motionProfile={motionProfile}
            onClose={() => setCommandOpen(false)}
            onNavigate={navigateTo}
            onNewItem={() => openNewItemModal()}
            onOpenItem={openEditModal}
            onToggleFocus={focusTimer.toggleRunning}
            onOpenWrapUp={() => setWrapUpOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            isFocusRunning={focusTimer.isRunning}
          />

          <SettingsModal
            isOpen={settingsOpen}
            motionIntensity={state.motionIntensity}
            motionProfile={motionProfile}
            visibleProjects={state.visibleProjects}
            onChangeMotionIntensity={handleChangeMotionIntensity}
            onToggleProjectLayer={handleToggleProjectLayer}
            onShowAllLayers={handleShowAllLayers}
            onExportBackup={handleExportBackup}
            onTriggerImport={() => importInputRef.current?.click()}
            onResetDemo={handleResetDemo}
            storageNotice={toast}
            onClose={() => setSettingsOpen(false)}
          />

          <DayWrapUpModal
            isOpen={wrapUpOpen}
            items={state.items}
            recentSessions={state.focus.recentSessions}
            motionProfile={motionProfile}
            onMovePendingToTomorrow={handleMovePendingToTomorrow}
            onClose={() => setWrapUpOpen(false)}
          />

          {/* Floating Editorial Toast */}
          <AnimatePresence>
            {toast && (
              <motion.div
                key="kairos-toast"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.22 }}
                className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-xl border border-[#E5A93C]/45 bg-[#0B1E42] px-4 py-2.5 text-xs font-medium text-[#F6F4EC] shadow-lifted"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
