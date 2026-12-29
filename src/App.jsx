import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, LayoutGroup, motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  BookOpen,
  LayoutDashboard,
  Timer,
  Wrench,
  Smartphone,
  SlidersHorizontal,
  Search,
  Plus,
  Sparkles,
} from 'lucide-react';
import CalendarView from './views/CalendarView';
import WeekView from './views/WeekView';
import BoardView from './views/BoardView';
import FocusView from './views/FocusView';
import ToolsView from './views/ToolsView';
import ItemModal from './components/ItemModal';
import CommandPalette from './components/CommandPalette';
import SettingsModal from './components/SettingsModal';
import DayWrapUpModal from './components/DayWrapUpModal';
import GoldenNoteCard from './components/GoldenNoteCard';
import WorldClockWeatherBar from './components/WorldClockWeatherBar';
import {
  buildDefaultVisibleProjects,
  createId,
  createPlannerItem,
  detectMeetingPlatform,
  extractTasksFromMeetingNotes,
  toDateKey,
  togglePinForDay,
  upsertItemWithPinInvariant,
} from './lib/planner';
import { getMotionProfile } from './lib/motion';
import { getCopy } from './lib/i18n';
import { downloadIcsCalendar } from './lib/icsExport';
import { ambientAudio } from './lib/ambientAudio';
import { storageService } from './services/storage';
import { useFocusTimer } from './hooks/useFocusTimer';

const VALID_VIEWS = ['calendar', 'week', 'board', 'focus', 'tools'];

function getInitialViewFromHash() {
  const hash = window.location.hash.replace('#', '').trim();
  if (VALID_VIEWS.includes(hash)) return hash;
  return 'calendar';
}

export default function App() {
  const [state, setState] = useState(() => storageService.loadState());
  const [activeView, setActiveView] = useState(getInitialViewFromHash);
  const [activeMonthIndex, setActiveMonthIndex] = useState(() => new Date().getMonth());
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [toast, setToast] = useState('');
  const [ambientMode, setAmbientMode] = useState('off');
  const [ambientVolume, setAmbientVolume] = useState(0.25);

  const [prefersReducedOS, setPrefersReducedOS] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );

  // Modals
  const [itemModalState, setItemModalState] = useState({
    open: false,
    item: null,
    defaultDate: toDateKey(new Date()),
    prefillTitle: '',
    sourceInboxId: null,
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const [goldenModalOpen, setGoldenModalOpen] = useState(false);

  const importInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const locale = state.locale === 'en' ? 'en' : 'es';
  const t = useMemo(() => getCopy(locale), [locale]);

  const navItems = useMemo(
    () => [
      { id: 'calendar', label: t.nav.calendar, shortLabel: t.nav.calendarShort, description: t.nav.calendarDesc, icon: CalendarDays },
      { id: 'week', label: t.nav.week, shortLabel: t.nav.weekShort, description: t.nav.weekDesc, icon: BookOpen },
      { id: 'board', label: t.nav.board, shortLabel: t.nav.boardShort, description: t.nav.boardDesc, icon: LayoutDashboard },
      { id: 'focus', label: t.nav.focus, shortLabel: t.nav.focusShort, description: t.nav.focusDesc, icon: Timer },
      { id: 'tools', label: t.nav.tools, shortLabel: t.nav.toolsShort, description: t.nav.toolsDesc, icon: Wrench },
    ],
    [t]
  );

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Persist state on every update
  useEffect(() => {
    storageService.saveState(state);
  }, [state]);

  // Sync HTML attributes: theme, motion intensity, and language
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
    document.documentElement.dataset.theme = state.theme || 'editorial';
    document.documentElement.lang = locale;
  }, [effectiveMotionIntensity, state.theme, locale]);

  // Clean up ambient audio on unmount
  useEffect(() => () => ambientAudio.stop(), []);

  const motionProfile = useMemo(
    () => getMotionProfile(effectiveMotionIntensity),
    [effectiveMotionIntensity]
  );

  // Sync URL hash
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

  // PWA install prompt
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

  // Ambient Soundscape Controls
  const handleSelectAmbient = useCallback((mode) => {
    setAmbientMode(mode);
    ambientAudio.play(mode);
  }, []);

  const handleChangeAmbientVolume = useCallback((vol) => {
    setAmbientVolume(vol);
    ambientAudio.setVolume(vol);
  }, []);

  // --- Unified PlannerItem Actions ---
  const openNewItemModal = useCallback((dateKey, prefillTitle = '', sourceInboxId = null) => {
    setItemModalState({
      open: true,
      item: null,
      defaultDate: dateKey || toDateKey(new Date()),
      prefillTitle,
      sourceInboxId,
    });
  }, []);

  const openEditModal = useCallback((item) => {
    setItemModalState({
      open: true,
      item,
      defaultDate: item?.date || toDateKey(new Date()),
      prefillTitle: '',
      sourceInboxId: null,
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
      const nextInbox = itemModalState.sourceInboxId
        ? prev.inbox.filter((n) => n.id !== itemModalState.sourceInboxId)
        : prev.inbox;

      return {
        ...prev,
        items: nextItems,
        inbox: nextInbox,
        focus: {
          ...prev.focus,
          activeItemId: prev.focus.activeItemId || normalized.id,
        },
      };
    });
  }, [itemModalState.sourceInboxId]);

  const handleCreateQuickItem = useCallback(
    ({ title, date, project = 'Personal', priority = false }) => {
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
    },
    []
  );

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
      const moved = { ...target, date: nextDateKey, updatedAt: new Date().toISOString() };
      return {
        ...prev,
        items: upsertItemWithPinInvariant(prev.items, moved),
      };
    });
  }, []);

  const handleMovePendingToTomorrow = useCallback(
    (fromDateKey, toDateKeyStr) => {
      let movedCount = 0;
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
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
        }),
      }));
      if (movedCount > 0) {
        showToast(
          locale === 'en'
            ? `✦ Moved ${movedCount} open items to tomorrow.`
            : `✦ ${movedCount} pendientes movidos a mañana.`
        );
      }
    },
    [locale, showToast]
  );

  const handleConvertNotesToTasks = useCallback(
    (sourceItem) => {
      const derived = extractTasksFromMeetingNotes(sourceItem);
      if (derived.length === 0) return 0;
      setState((prev) => ({
        ...prev,
        items: [...derived, ...prev.items],
      }));
      showToast(
        locale === 'en'
          ? `✦ Created ${derived.length} tasks from meeting notes.`
          : `✦ ${derived.length} tareas generadas desde tus notas.`
      );
      return derived.length;
    },
    [locale, showToast]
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

  // --- Habits, Inbox, Countdowns, Mood & Templates ---
  const handleAddHabit = useCallback(({ title, icon }) => {
    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: createId('hab'),
          title,
          icon: icon || '✦',
          color: '#1554D6',
          completedDates: [],
        },
      ],
    }));
  }, []);

  const handleToggleHabitDate = useCallback((habitId, dateKey) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const list = h.completedDates || [];
        const exists = list.includes(dateKey);
        return {
          ...h,
          completedDates: exists ? list.filter((d) => d !== dateKey) : [...list, dateKey],
        };
      }),
    }));
  }, []);

  const handleDeleteHabit = useCallback((habitId) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  }, []);

  const handleAddInbox = useCallback((text) => {
    setState((prev) => ({
      ...prev,
      inbox: [
        { id: createId('inb'), text, createdAt: new Date().toISOString() },
        ...prev.inbox,
      ],
    }));
  }, []);

  const handleDeleteInbox = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      inbox: prev.inbox.filter((n) => n.id !== id),
    }));
  }, []);

  const handlePromoteInboxToToday = useCallback(
    (note) => {
      const created = createPlannerItem({
        title: note.text,
        date: toDateKey(new Date()),
        project: state.categories[0]?.id || 'Personal',
      });
      setState((prev) => ({
        ...prev,
        items: [created, ...prev.items],
        inbox: prev.inbox.filter((n) => n.id !== note.id),
      }));
      showToast(
        locale === 'en' ? '✦ Added to Today’s agenda.' : '✦ Enviado a tu agenda de Hoy.'
      );
    },
    [state.categories, locale, showToast]
  );

  const handleScheduleInboxItem = useCallback(
    (note) => {
      openNewItemModal(toDateKey(new Date()), note.text, note.id);
    },
    [openNewItemModal]
  );

  const handleAddCountdown = useCallback(({ title, targetDate, emoji }) => {
    setState((prev) => ({
      ...prev,
      countdowns: [
        ...prev.countdowns,
        {
          id: createId('cnt'),
          title,
          targetDate,
          emoji: emoji || '✦',
          accent: '#1554D6',
        },
      ],
    }));
  }, []);

  const handleDeleteCountdown = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      countdowns: prev.countdowns.filter((c) => c.id !== id),
    }));
  }, []);

  const handleSetMoodForDate = useCallback((dateKey, moodId) => {
    setState((prev) => ({
      ...prev,
      moodByDate: { ...prev.moodByDate, [dateKey]: moodId },
    }));
  }, []);

  const handleApplyDayTemplate = useCallback(
    (tpl, targetDate) => {
      const generated = tpl.items.map((entry, idx) =>
        createPlannerItem(
          {
            title: locale === 'en' ? entry.titleEn : entry.titleEs,
            date: targetDate,
            time: entry.time,
            project: entry.project,
            paperColor: entry.paperColor,
            priority: entry.priority,
          },
          idx
        )
      );
      setState((prev) => ({
        ...prev,
        items: [...generated, ...prev.items],
      }));
      showToast(
        locale === 'en'
          ? `✦ Applied "${tpl.titleEn}" (${generated.length} items).`
          : `✦ Plantilla "${tpl.titleEs}" aplicada (${generated.length} elementos).`
      );
    },
    [locale, showToast]
  );

  // --- Customization & Category Management ---
  const handleAddCategory = useCallback(({ label, dot, bg, text }) => {
    const id = createId('cat');
    const newCat = { id, labelEs: label, labelEn: label, dot, bg, text };
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
      visibleProjects: { ...prev.visibleProjects, [id]: true },
    }));
  }, []);

  const handleDeleteCategory = useCallback((catId) => {
    setState((prev) => {
      const remaining = prev.categories.filter((c) => c.id !== catId);
      if (remaining.length === 0) return prev;
      const fallbackId = remaining[0].id;
      return {
        ...prev,
        categories: remaining,
        items: prev.items.map((i) =>
          i.project === catId ? { ...i, project: fallbackId } : i
        ),
      };
    });
  }, []);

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
      visibleProjects: buildDefaultVisibleProjects(prev.categories),
    }));
  }, []);

  // --- Post-its, Golden Note, Holidays & Clock/Weather Handlers ---
  const handleAddPostIt = useCallback(
    ({ date, text, tone = 'gold-foil' }) => {
      const tilts = [-1.4, -0.7, 0.8, 1.3, -1.0];
      const tilt = tilts[Math.floor(Math.random() * tilts.length)];
      setState((prev) => ({
        ...prev,
        postIts: [
          {
            id: createId('postit'),
            date: date || toDateKey(new Date()),
            text,
            tone,
            tilt,
            createdAt: new Date().toISOString(),
          },
          ...(prev.postIts || []),
        ],
      }));
      showToast(locale === 'en' ? '✦ Post-it stuck to calendar.' : '✦ Post-it pegado en el calendario.');
    },
    [locale, showToast]
  );

  const handleUpdatePostIt = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      postIts: (prev.postIts || []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const handleDeletePostIt = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      postIts: (prev.postIts || []).filter((p) => p.id !== id),
    }));
  }, []);

  const handleUpdateGoldenNote = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      goldenNote: {
        ...prev.goldenNote,
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const handleUpdateHolidaySettings = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      holidaySettings: { ...prev.holidaySettings, ...patch },
    }));
  }, []);

  const handleUpdateClockWeather = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      clockWeather: { ...prev.clockWeather, ...patch },
    }));
  }, []);

  // --- Persistent Focus Timer ---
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
          itemTitle:
            active?.title ||
            (prev.locale === 'en' ? 'Open focus block' : 'Bloque de enfoque libre'),
          project: active?.project || prev.categories[0]?.id || 'Estudio',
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
      showToast(
        locale === 'en'
          ? `✦ Logged ${minutesLogged}m focus session.`
          : `✦ Sesión de ${minutesLogged} min registrada.`
      );
    },
    [locale, showToast]
  );

  const focusTimer = useFocusTimer(
    state.focus,
    handlePatchFocus,
    handleCompleteFocusSession
  );

  useEffect(() => {
    if (focusTimer.isRunning) {
      document.title = `${focusTimer.formattedTime} · Kairos ✦ | GRN RUVANTA®`;
    } else {
      document.title = 'Kairos ✦ | GRN RUVANTA® — Time with intention.';
    }
  }, [focusTimer.isRunning, focusTimer.formattedTime]);

  // --- Global Keyboard Shortcuts ---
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

  // --- Export / Import ---
  const handleExportIcs = () => {
    downloadIcsCalendar(state.items, `kairos-agenda-${toDateKey(new Date())}.ics`);
    showToast(
      locale === 'en'
        ? 'Calendar exported (.ics) for Apple/Google/Outlook.'
        : 'Agenda exportada (.ics) para Apple, Google y Outlook.'
    );
  };

  const handleExportBackup = () => {
    const json = storageService.exportBackup(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kairos-ruvanta-backup-${toDateKey(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(locale === 'en' ? 'JSON backup downloaded.' : 'Respaldo JSON descargado.');
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = storageService.importBackup(String(reader.result || ''));
        setState(imported);
        showToast(locale === 'en' ? 'Backup restored!' : 'Respaldo restaurado correctamente.');
      } catch {
        showToast(locale === 'en' ? 'Invalid JSON file.' : 'Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    const msg =
      locale === 'en'
        ? 'Reset Kairos ✦ to initial starter data?'
        : '¿Restablecer los datos iniciales de Kairos ✦?';
    if (window.confirm(msg)) {
      setState(storageService.resetState(locale));
      showToast(locale === 'en' ? 'Workspace reset.' : 'Espacio restablecido.');
    }
  };

  const toggleLocale = useCallback(() => {
    setState((prev) => ({ ...prev, locale: prev.locale === 'en' ? 'es' : 'en' }));
  }, []);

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
                    {t.brandTagline}
                  </p>
                </div>
              </div>

              {/* Search + New + Language Toggle */}
              <div className="mt-4 flex items-center gap-1.5">
                <button
                  id="sidebar-cmd-btn"
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  className="flex-1 inline-flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-2 text-xs text-white/75 hover:bg-white/12 hover:text-white transition"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Search className="h-3.5 w-3.5 text-[#E5A93C] shrink-0" />
                    <span className="truncate">{t.common.search}</span>
                  </span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] text-white/70">
                    ⌘K
                  </kbd>
                </button>

                <button
                  id="sidebar-lang-toggle"
                  type="button"
                  onClick={toggleLocale}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] px-2.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#E5A93C] hover:bg-white/15 transition"
                  title="Switch language ES / EN"
                >
                  {locale.toUpperCase()}
                </button>

                <button
                  id="sidebar-new-item-btn"
                  type="button"
                  onClick={() => openNewItemModal()}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5A93C] text-[#0B1E42] hover:brightness-105 transition"
                  title={`${t.common.newRecordFull} (N)`}
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            {/* 5-View Primary Navigation */}
            <nav aria-label="Main navigation" className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-desktop-${item.id}`}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`group w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-all ${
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

                    {item.id === 'tools' && state.inbox.length > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-display text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-white/10 text-white/75'
                        }`}
                      >
                        {state.inbox.length}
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

            {/* Persistent Unforgettable Gold Foil Note Card (Always Visible in Sidebar) */}
            <div className="px-3.5 pb-3">
              <GoldenNoteCard
                locale={locale}
                goldenNote={state.goldenNote}
                onUpdateGoldenNote={handleUpdateGoldenNote}
                variant="sidebar"
                onExpand={() => setGoldenModalOpen(true)}
                motionProfile={motionProfile}
              />
            </div>

            {focusTimer.isRunning && activeView !== 'focus' && (
              <div className="mx-4 mb-3 rounded-xl border border-[#E5A93C]/40 bg-[#E5A93C]/12 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                    ✦ {t.common.activeFocus}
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
                  {t.common.backToFocus}
                </button>
              </div>
            )}

            {/* Sidebar Footer */}
            <div className="px-4 py-4 border-t border-white/10 space-y-2.5">
              {installPromptEvent && (
                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5A93C] px-3 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#0B1E42] hover:brightness-105 transition"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  {t.common.installPwa}
                </button>
              )}

              <button
                id="sidebar-settings-btn"
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="w-full inline-flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs text-white/85 hover:bg-white/12 hover:text-white transition"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#E5A93C] shrink-0" />
                  <span className="truncate">{t.common.settings}</span>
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

          {/* Hidden JSON Import */}
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportBackup}
            className="hidden"
          />

          {/* Mobile Top Header */}
          <header className="lg:hidden sticky top-0 z-30 bg-[#0B1E42]/95 backdrop-blur-md text-[#F6F4EC] border-b border-white/10 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F6F4EC] p-1 shadow-sm ring-1 ring-[#E5A93C]/35">
                  <img
                    src="./brand/kairos-mark.png"
                    alt="Kairos ✦"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-display text-sm font-bold tracking-tight text-white">
                      Kairos <span className="text-[#E5A93C]">✦</span>
                    </span>
                    <span className="text-white/30">|</span>
                    <span className="font-display text-[9.5px] font-bold tracking-[0.12em] text-white/85 uppercase truncate">
                      GRN RUVANTA®
                    </span>
                  </div>
                  <p className="font-serif italic text-[10.5px] text-white/65 leading-tight">
                    {t.brandTagline}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Persistent Golden Note Trigger on Mobile */}
                <button
                  type="button"
                  onClick={() => setGoldenModalOpen(true)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5A93C] bg-[#FFF6DE] px-2 font-display text-[10px] font-bold text-[#0B1E42] shadow-sm"
                  aria-label={locale === 'en' ? 'Open Golden Note' : 'Abrir Nota Dorada'}
                  title={locale === 'en' ? 'Golden Note ✦' : 'Nota Dorada ✦'}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#9A6810]" />
                  <span className="tabular-nums">
                    {(state.goldenNote?.reminders || []).filter((r) => !r.done).length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleLocale}
                  className="inline-flex h-8 items-center justify-center rounded-lg bg-white/10 px-2 font-display text-[10px] font-bold text-[#E5A93C]"
                  aria-label="Switch language"
                >
                  {locale.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white"
                  aria-label={t.common.search}
                >
                  <Search className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white"
                  aria-label={t.common.settings}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openNewItemModal()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5A93C] text-[#0B1E42]"
                  aria-label={t.common.newRecord}
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Workspace Stage */}
          <main className="flex-1 lg:pl-[272px] pb-24 lg:pb-10">
            <div className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6 lg:px-9 lg:py-8">
              {/* Desktop Editorial Utility Strip */}
              <div className="hidden lg:flex items-center justify-between mb-4 pb-3.5 border-b border-black/[0.07]">
                <div className="flex items-center gap-2.5 text-xs text-ink-muted">
                  <img src="./brand/kairos-mark.png" alt="Kairos ✦" className="h-6 w-6 object-contain" />
                  <span className="font-display font-bold uppercase tracking-[0.16em] text-[#0B1E42]">
                    Kairos <span className="text-[#E5A93C]">✦</span> | GRN RUVANTA®
                  </span>
                  <span className="text-black/20">·</span>
                  <span className="font-serif italic">{t.brandTagline}</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-ink-muted">
                  <div className="inline-flex rounded-full border border-black/10 bg-white p-0.5 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, locale: 'es' }))}
                      className={`rounded-full px-2.5 py-0.5 font-display text-[10px] font-bold transition ${
                        locale === 'es' ? 'bg-[#0B1E42] text-[#E5A93C]' : 'text-ink-subtle hover:text-[#0B1E42]'
                      }`}
                    >
                      ES
                    </button>
                    <button
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, locale: 'en' }))}
                      className={`rounded-full px-2.5 py-0.5 font-display text-[10px] font-bold transition ${
                        locale === 'en' ? 'bg-[#0B1E42] text-[#E5A93C]' : 'text-ink-subtle hover:text-[#0B1E42]'
                      }`}
                    >
                      EN
                    </button>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/[0.08] px-3 py-1 font-medium text-[#0B1E42] shadow-sm">
                    <span className="text-[#E5A93C]">✦</span>
                    {state.focus.completedCount || 0} {t.common.sessions}
                  </span>

                  <div className="flex items-center gap-1.5 pl-2 border-l border-black/10 opacity-85">
                    <img src="./brand/grn-ruvanta-mark.png" alt="GRN Ruvanta" className="h-5 w-5 object-contain" />
                    <img
                      src="./brand/grn-ruvanta-wordmark.png"
                      alt="GRN RUVANTA®"
                      className="h-3 w-auto object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Live Timezone, World Clocks, Live Weather & Current Season Ribbon */}
              <WorldClockWeatherBar
                locale={locale}
                clockWeather={state.clockWeather}
                hemisphere={state.holidaySettings?.hemisphere || 'north'}
                onUpdateClockWeather={handleUpdateClockWeather}
              />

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
                      locale={locale}
                      userName={state.userName}
                      weekStartsOn={state.weekStartsOn}
                      calendarDensity={state.calendarDensity}
                      onChangeDensity={(d) => setState((p) => ({ ...p, calendarDensity: d }))}
                      bannerMode={state.bannerMode}
                      customBanners={state.customBanners}
                      categories={state.categories}
                      items={state.items}
                      postIts={state.postIts}
                      onAddPostIt={handleAddPostIt}
                      onUpdatePostIt={handleUpdatePostIt}
                      onDeletePostIt={handleDeletePostIt}
                      holidaySettings={state.holidaySettings}
                      onUpdateHolidaySettings={handleUpdateHolidaySettings}
                      habits={state.habits}
                      moodByDate={state.moodByDate}
                      onSetMoodForDate={handleSetMoodForDate}
                      onToggleHabitDate={handleToggleHabitDate}
                      visibleProjects={state.visibleProjects}
                      onToggleProjectLayer={handleToggleProjectLayer}
                      intention={state.intention}
                      onUpdateIntention={(val) => setState((p) => ({ ...p, intention: val }))}
                      onCreateQuickItem={handleCreateQuickItem}
                      onOpenNewItemModal={(d) => openNewItemModal(d)}
                      onOpenEditModal={openEditModal}
                      onToggleComplete={handleToggleComplete}
                      onTogglePinForDay={handleTogglePinForDay}
                      onConvertNotesToTasks={handleConvertNotesToTasks}
                      activeItemId={state.focus.activeItemId}
                      onSelectFocusItem={handleSelectFocusItem}
                      onOpenFocusView={() => navigateTo('focus')}
                      onOpenWrapUp={() => setWrapUpOpen(true)}
                      onOpenSettings={() => setSettingsOpen(true)}
                      onVisibleMonthChange={setActiveMonthIndex}
                      focusTimer={focusTimer}
                      motionProfile={motionProfile}
                    />
                  )}

                  {activeView === 'week' && (
                    <WeekView
                      locale={locale}
                      weekStartsOn={state.weekStartsOn}
                      categories={state.categories}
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
                      locale={locale}
                      categories={state.categories}
                      items={state.items}
                      visibleProjects={state.visibleProjects}
                      boardSurface={state.boardSurface}
                      onChangeSurface={(s) => setState((p) => ({ ...p, boardSurface: s }))}
                      onOpenNewItemModal={() => openNewItemModal()}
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
                      locale={locale}
                      categories={state.categories}
                      items={state.items}
                      focusTimer={focusTimer}
                      focusState={state.focus}
                      onPatchFocus={handlePatchFocus}
                      onSelectFocusItem={handleSelectFocusItem}
                      onToggleComplete={handleToggleComplete}
                      onCreateQuickItem={handleCreateQuickItem}
                      onOpenEditModal={openEditModal}
                      ambientMode={ambientMode}
                      ambientVolume={ambientVolume}
                      onSelectAmbient={handleSelectAmbient}
                      onChangeAmbientVolume={handleChangeAmbientVolume}
                      motionProfile={motionProfile}
                    />
                  )}

                  {activeView === 'tools' && (
                    <ToolsView
                      locale={locale}
                      habits={state.habits}
                      inbox={state.inbox}
                      countdowns={state.countdowns}
                      onAddHabit={handleAddHabit}
                      onToggleHabitDate={handleToggleHabitDate}
                      onDeleteHabit={handleDeleteHabit}
                      onAddInbox={handleAddInbox}
                      onPromoteInboxToToday={handlePromoteInboxToToday}
                      onScheduleInboxItem={handleScheduleInboxItem}
                      onDeleteInbox={handleDeleteInbox}
                      onAddCountdown={handleAddCountdown}
                      onDeleteCountdown={handleDeleteCountdown}
                      onApplyDayTemplate={handleApplyDayTemplate}
                      onExportIcs={handleExportIcs}
                      onExportJson={handleExportBackup}
                      ambientMode={ambientMode}
                      ambientVolume={ambientVolume}
                      onSelectAmbient={handleSelectAmbient}
                      onChangeAmbientVolume={handleChangeAmbientVolume}
                      motionProfile={motionProfile}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>

          {/* 5-Tab Mobile Bottom Navigation Bar */}
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur-md px-1.5 pt-2 pb-safe shadow-[0_-6px_24px_-12px_rgba(11,30,66,0.2)]"
          >
            <div className="mx-auto grid max-w-md grid-cols-5 gap-0.5">
              {navItems.map((item) => {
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
                      className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                        active ? 'bg-[#EEF4FF]' : ''
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span
                      className={`mt-0.5 font-display text-[9.5px] tracking-wide ${
                        active ? 'font-bold text-[#0B1E42]' : 'font-semibold'
                      }`}
                    >
                      {item.shortLabel}
                    </span>
                    {active && (
                      <span className="absolute -top-2 h-0.5 w-7 rounded-full bg-[#E5A93C]" />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Modals & Overlays */}
          <ItemModal
            isOpen={itemModalState.open}
            locale={locale}
            categories={state.categories}
            item={itemModalState.item}
            defaultDate={itemModalState.defaultDate}
            prefillTitle={itemModalState.prefillTitle}
            motionProfile={motionProfile}
            onClose={() =>
              setItemModalState((s) => ({ ...s, open: false, prefillTitle: '', sourceInboxId: null }))
            }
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
            locale={locale}
            categories={state.categories}
            items={state.items}
            motionProfile={motionProfile}
            onClose={() => setCommandOpen(false)}
            onNavigate={navigateTo}
            onNewItem={() => openNewItemModal()}
            onOpenItem={openEditModal}
            onToggleFocus={focusTimer.toggleRunning}
            onToggleLocale={toggleLocale}
            onOpenWrapUp={() => setWrapUpOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            isFocusRunning={focusTimer.isRunning}
          />

          <SettingsModal
            isOpen={settingsOpen}
            locale={locale}
            onChangeLocale={(loc) => setState((p) => ({ ...p, locale: loc }))}
            userName={state.userName}
            onChangeUserName={(name) => setState((p) => ({ ...p, userName: name }))}
            weekStartsOn={state.weekStartsOn}
            onChangeWeekStart={(ws) => setState((p) => ({ ...p, weekStartsOn: ws }))}
            theme={state.theme}
            onChangeTheme={(th) => setState((p) => ({ ...p, theme: th }))}
            bannerMode={state.bannerMode}
            onChangeBannerMode={(bm) => setState((p) => ({ ...p, bannerMode: bm }))}
            activeMonthIndex={activeMonthIndex}
            customBanners={state.customBanners}
            onSetCustomBanner={(key, dataUrl) => {
              setState((p) => ({
                ...p,
                bannerMode: 'artwork',
                customBanners: { ...p.customBanners, [key]: dataUrl },
              }));
              showToast(locale === 'en' ? '✦ Custom month artwork saved.' : '✦ Portada personalizada guardada.');
            }}
            onClearCustomBanner={(key) => {
              setState((p) => {
                const next = { ...p.customBanners };
                delete next[key];
                return { ...p, customBanners: next };
              });
            }}
            holidaySettings={state.holidaySettings}
            onUpdateHolidaySettings={handleUpdateHolidaySettings}
            categories={state.categories}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            motionIntensity={state.motionIntensity}
            motionProfile={motionProfile}
            visibleProjects={state.visibleProjects}
            onChangeMotionIntensity={(m) => setState((p) => ({ ...p, motionIntensity: m }))}
            onToggleProjectLayer={handleToggleProjectLayer}
            onShowAllLayers={handleShowAllLayers}
            onExportBackup={handleExportBackup}
            onExportIcs={handleExportIcs}
            onTriggerImport={() => importInputRef.current?.click()}
            onResetDemo={handleResetDemo}
            storageNotice={toast}
            onClose={() => setSettingsOpen(false)}
          />

          <DayWrapUpModal
            isOpen={wrapUpOpen}
            locale={locale}
            items={state.items}
            recentSessions={state.focus.recentSessions}
            motionProfile={motionProfile}
            onMovePendingToTomorrow={handleMovePendingToTomorrow}
            onClose={() => setWrapUpOpen(false)}
          />

          {goldenModalOpen && (
            <GoldenNoteCard
              locale={locale}
              goldenNote={state.goldenNote}
              onUpdateGoldenNote={handleUpdateGoldenNote}
              variant="modal"
              onClose={() => setGoldenModalOpen(false)}
              motionProfile={motionProfile}
            />
          )}

          {/* Floating Toast */}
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
