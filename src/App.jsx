import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  BookOpen,
  LayoutDashboard,
  Timer,
  Download,
  Upload,
  RotateCcw,
  Smartphone,
  HardDrive,
} from 'lucide-react';
import CalendarView from './views/CalendarView';
import WeekView from './views/WeekView';
import BoardView from './views/BoardView';
import FocusView from './views/FocusView';
import { createId, storageService, toDateKey } from './services/storage';
import { usePomodoro } from './hooks/usePomodoro';

const NAV_ITEMS = [
  {
    id: 'calendar',
    label: 'Calendario',
    shortLabel: 'Mes',
    description: 'Mensual y Hoy',
    icon: CalendarDays,
  },
  {
    id: 'week',
    label: 'Semana',
    shortLabel: 'Semana',
    description: 'Cuaderno semanal',
    icon: BookOpen,
  },
  {
    id: 'board',
    label: 'Tablero',
    shortLabel: 'Tablero',
    description: 'Notas arrastrables',
    icon: LayoutDashboard,
  },
  {
    id: 'focus',
    label: 'Enfoque',
    shortLabel: 'Enfoque',
    description: 'Estudio Pomodoro',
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
  const [storageNotice, setStorageNotice] = useState('');
  const importInputRef = useRef(null);

  // Persist every state change through the isolated storage adapter
  useEffect(() => {
    storageService.saveState(state);
  }, [state]);

  // Keep hash synchronized with PWA shortcuts & browser history
  useEffect(() => {
    const onHashChange = () => {
      setActiveView(getInitialViewFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((viewId) => {
    setActiveView(viewId);
    if (window.location.hash !== `#${viewId}`) {
      window.history.replaceState(null, '', `#${viewId}`);
    }
  }, []);

  // Capture PWA beforeinstallprompt for 1-click installation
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

  // --- Task Actions ---
  const handleAddTask = useCallback(({ title, date, tag = 'Estrategia', priority = 'normal' }) => {
    const newTask = {
      id: createId('task'),
      title,
      date: date || toDateKey(new Date()),
      completed: false,
      priority,
      tag,
      estimatedPomodoros: 2,
      completedPomodoros: 0,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      pomodoro: {
        ...prev.pomodoro,
        activeTaskId: prev.pomodoro.activeTaskId || newTask.id,
      },
    }));
    return newTask;
  }, []);

  const handleToggleTask = useCallback((taskId) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  }, []);

  const handleTogglePriority = useCallback((taskId) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, priority: t.priority === 'high' ? 'normal' : 'high' }
          : t
      ),
    }));
  }, []);

  const handleDeleteTask = useCallback((taskId) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      pomodoro:
        prev.pomodoro.activeTaskId === taskId
          ? { ...prev.pomodoro, activeTaskId: null }
          : prev.pomodoro,
    }));
  }, []);

  const handleMoveTaskToDate = useCallback((taskId, nextDateKey) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, date: nextDateKey } : t
      ),
    }));
  }, []);

  // --- Editorial Intention Action ---
  const handleUpdateIntention = useCallback((nextIntention) => {
    setState((prev) => ({ ...prev, intention: nextIntention }));
  }, []);

  // --- Board Actions ---
  const handleChangeSurface = useCallback((surfaceId) => {
    setState((prev) => ({ ...prev, boardSurface: surfaceId }));
  }, []);

  const handleAddNote = useCallback(({ x = 36, y = 36 }) => {
    setState((prev) => {
      const maxZ = prev.notes.reduce((acc, n) => Math.max(acc, n.zIndex || 1), 1);
      const nextNote = {
        id: createId('note'),
        title: 'Nueva idea ✦',
        content: '',
        x,
        y,
        color: 'white',
        tag: 'Nota',
        pinned: false,
        zIndex: maxZ + 1,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        notes: [...prev.notes, nextNote],
      };
    });
  }, []);

  const handleUpdateNote = useCallback((noteId, patch) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? { ...n, ...patch, updatedAt: new Date().toISOString() }
          : n
      ),
    }));
  }, []);

  const handleDeleteNote = useCallback((noteId) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
  }, []);

  const handleDuplicateNote = useCallback((noteId) => {
    setState((prev) => {
      const target = prev.notes.find((n) => n.id === noteId);
      if (!target) return prev;
      const maxZ = prev.notes.reduce((acc, n) => Math.max(acc, n.zIndex || 1), 1);
      const clone = {
        ...target,
        id: createId('note'),
        x: target.x + 28,
        y: target.y + 28,
        zIndex: maxZ + 1,
        updatedAt: new Date().toISOString(),
      };
      return { ...prev, notes: [...prev.notes, clone] };
    });
  }, []);

  const handleBringToFront = useCallback((noteId) => {
    setState((prev) => {
      const maxZ = prev.notes.reduce((acc, n) => Math.max(acc, n.zIndex || 1), 1);
      const current = prev.notes.find((n) => n.id === noteId);
      if (!current || current.zIndex === maxZ) return prev;
      return {
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId ? { ...n, zIndex: maxZ + 1 } : n
        ),
      };
    });
  }, []);

  const handleTidyNotes = useCallback((boardWidth, noteWidth) => {
    const gap = 22;
    const cols = Math.max(1, Math.floor((boardWidth - 36) / (noteWidth + gap)));
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        return {
          ...n,
          x: 24 + col * (noteWidth + gap),
          y: 24 + row * 224,
        };
      }),
    }));
  }, []);

  // --- Pomodoro Actions ---
  const handleUpdatePomodoroConfig = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      pomodoro: { ...prev.pomodoro, ...patch },
    }));
  }, []);

  const handleSelectFocusTask = useCallback((taskId) => {
    setState((prev) => ({
      ...prev,
      pomodoro: { ...prev.pomodoro, activeTaskId: taskId },
    }));
  }, []);

  const handlePomodoroSessionComplete = useCallback(() => {
    setState((prev) => {
      const activeId = prev.pomodoro.activeTaskId;
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === activeId
            ? { ...t, completedPomodoros: (t.completedPomodoros || 0) + 1 }
            : t
        ),
        pomodoro: {
          ...prev.pomodoro,
          completedSessions: (prev.pomodoro.completedSessions || 0) + 1,
        },
      };
    });
  }, []);

  const pomodoro = usePomodoro(
    state.pomodoro,
    handlePomodoroSessionComplete,
    handleUpdatePomodoroConfig
  );

  // Update browser tab title dynamically when Pomodoro is running
  useEffect(() => {
    if (pomodoro.isRunning) {
      document.title = `${pomodoro.formattedTime} · Kairos ✦ | GRN RUVANTA®`;
    } else {
      document.title = 'Kairos ✦ | GRN RUVANTA® — Time with intention.';
    }
  }, [pomodoro.isRunning, pomodoro.formattedTime]);

  // --- Backup / Restore Helpers (LocalStorage utility) ---
  const flashNotice = (msg) => {
    setStorageNotice(msg);
    window.setTimeout(() => setStorageNotice(''), 3200);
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
    flashNotice('Respaldo JSON descargado.');
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = storageService.importBackup(String(reader.result || ''));
        setState(imported);
        flashNotice('Respaldo restaurado correctamente.');
      } catch {
        flashNotice('Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    if (window.confirm('¿Restablecer los datos iniciales de Kairos ✦?')) {
      setState(storageService.resetState());
      flashNotice('Espacio restablecido.');
    }
  };

  const todayPendingCount = useMemo(() => {
    const today = toDateKey(new Date());
    return state.tasks.filter((t) => t.date === today && !t.completed).length;
  }, [state.tasks]);

  return (
    <div className="editorial-canvas min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Left Editorial Sidebar */}
      <aside className="hidden lg:flex lg:w-[272px] lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1E42] text-[#F6F4EC] border-r border-white/10 z-30">
        {/* Brand Header */}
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
        </div>

        {/* Main Navigation */}
        <nav aria-label="Navegación principal" className="flex-1 px-4 py-6 space-y-1.5">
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

                {item.id === 'focus' && pomodoro.isRunning && (
                  <span className="rounded-full bg-[#E5A93C] px-2 py-0.5 font-display text-[10px] font-bold tabular-nums text-[#0B1E42]">
                    {pomodoro.formattedTime}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Live Pomodoro Mini Strip (when running outside FocusView) */}
        {pomodoro.isRunning && activeView !== 'focus' && (
          <div className="mx-4 mb-4 rounded-xl border border-[#E5A93C]/35 bg-[#E5A93C]/12 p-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                ✦ En curso
              </span>
              <span className="font-display text-sm font-bold tabular-nums text-white">
                {pomodoro.formattedTime}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('focus')}
              className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-[11px] font-medium text-white hover:bg-white/20 transition"
            >
              Abrir modo Enfoque
            </button>
          </div>
        )}

        {/* Sidebar Footer: GRN RUVANTA® Signature, PWA Install & Storage Controls */}
        <div className="px-4 py-4 border-t border-white/10 space-y-3">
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

          {/* Official GRN RUVANTA® Brand Badge */}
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

          <div className="flex items-center justify-between px-1 text-[11px] text-white/55">
            <span className="inline-flex items-center gap-1.5">
              <HardDrive className="h-3.5 w-3.5 text-[#E5A93C]" />
              LocalStorage activo
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleExportBackup}
                className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white transition"
                title="Exportar respaldo JSON"
                aria-label="Exportar respaldo"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white transition"
                title="Importar respaldo JSON"
                aria-label="Importar respaldo"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-[#E5A93C] transition"
                title="Restablecer datos iniciales"
                aria-label="Restablecer datos"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {storageNotice && (
            <p className="px-1 text-[11px] text-[#E5A93C]">{storageNotice}</p>
          )}
        </div>
      </aside>

      {/* Hidden file input for JSON restore */}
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

          <div className="flex items-center gap-2 shrink-0">
            {pomodoro.isRunning && (
              <button
                type="button"
                onClick={() => navigateTo('focus')}
                className="rounded-full bg-[#E5A93C] px-2.5 py-1 font-display text-[11px] font-bold tabular-nums text-[#0B1E42]"
              >
                ✦ {pomodoro.formattedTime}
              </button>
            )}
            {installPromptEvent && (
              <button
                id="pwa-install-btn-mobile"
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1554D6] px-2.5 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-white"
              >
                <Smartphone className="h-3 w-3" />
                Instalar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 lg:pl-[272px] pb-24 lg:pb-10">
        <div className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6 lg:px-9 lg:py-8">
          {/* Desktop Subtle Top Utility Strip */}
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

            <div className="flex items-center gap-3.5 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/[0.08] px-3 py-1 font-medium text-[#0B1E42] shadow-sm">
                <span className="text-[#E5A93C]">✦</span>
                {state.pomodoro.completedSessions || 0} sesiones enfocadas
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

          {activeView === 'calendar' && (
            <CalendarView
              tasks={state.tasks}
              intention={state.intention}
              onUpdateIntention={handleUpdateIntention}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onTogglePriority={handleTogglePriority}
              onDeleteTask={handleDeleteTask}
              activeTaskId={state.pomodoro.activeTaskId}
              onSelectFocusTask={handleSelectFocusTask}
              onOpenFocusView={() => navigateTo('focus')}
              pomodoro={pomodoro}
              completedSessions={state.pomodoro.completedSessions || 0}
            />
          )}

          {activeView === 'week' && (
            <WeekView
              tasks={state.tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onTogglePriority={handleTogglePriority}
              onDeleteTask={handleDeleteTask}
              onMoveTaskToDate={handleMoveTaskToDate}
              activeTaskId={state.pomodoro.activeTaskId}
              onSelectFocusTask={handleSelectFocusTask}
              onOpenFocusView={() => navigateTo('focus')}
            />
          )}

          {activeView === 'board' && (
            <BoardView
              notes={state.notes}
              boardSurface={state.boardSurface}
              onChangeSurface={handleChangeSurface}
              onAddNote={handleAddNote}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onDuplicateNote={handleDuplicateNote}
              onBringToFront={handleBringToFront}
              onTidyNotes={handleTidyNotes}
            />
          )}

          {activeView === 'focus' && (
            <FocusView
              tasks={state.tasks}
              pomodoro={pomodoro}
              pomodoroConfig={state.pomodoro}
              onUpdatePomodoroConfig={handleUpdatePomodoroConfig}
              onSelectFocusTask={handleSelectFocusTask}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
            />
          )}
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
    </div>
  );
}
