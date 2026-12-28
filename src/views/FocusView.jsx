import React, { useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Check,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  Sparkles,
} from 'lucide-react';
import PomodoroDial from '../components/PomodoroDial';
import { POMODORO_MODES } from '../hooks/usePomodoro';
import { TASK_TAGS, toDateKey } from '../services/storage';

function getTagStyle(tagId) {
  return (
    TASK_TAGS.find((t) => t.id === tagId) || {
      label: tagId || 'General',
      bg: 'rgba(28,27,24,0.08)',
      text: '#3F3D36',
    }
  );
}

export default function FocusView({
  tasks,
  pomodoro,
  pomodoroConfig,
  onUpdatePomodoroConfig,
  onSelectFocusTask,
  onToggleTask,
  onAddTask,
}) {
  const [quickTitle, setQuickTitle] = useState('');

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === pomodoroConfig.activeTaskId) || null,
    [tasks, pomodoroConfig.activeTaskId]
  );

  const pendingTasks = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed)
        .sort((a, b) => {
          if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
          return a.date.localeCompare(b.date);
        }),
    [tasks]
  );

  const completedSessions = pomodoroConfig.completedSessions || 0;
  const totalFocusMinutes = completedSessions * (pomodoroConfig.focusMinutes || 25);

  const currentModeMinutes =
    pomodoro.mode === 'shortBreak'
      ? pomodoroConfig.shortBreakMinutes || 5
      : pomodoro.mode === 'longBreak'
        ? pomodoroConfig.longBreakMinutes || 15
        : pomodoroConfig.focusMinutes || 25;

  const handleQuickAddAndFocus = (e) => {
    e.preventDefault();
    const cleaned = quickTitle.trim();
    if (!cleaned) return;
    const created = onAddTask({
      title: cleaned,
      date: toDateKey(new Date()),
      tag: 'Profundo',
      priority: 'high',
    });
    if (created?.id) {
      onSelectFocusTask(created.id);
    }
    setQuickTitle('');
  };

  return (
    <section className="animate-kairos-in space-y-6">
      {/* Focus Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#1554D6]">
            ✦ Estudio de Enfoque Profundo
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#0B1E42]">
            Time with intention.
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-black/10 bg-white px-3.5 py-2 shadow-card flex items-center gap-3">
            <div>
              <p className="text-[10px] font-display font-bold uppercase tracking-wider text-ink-subtle">
                Sesiones ✦
              </p>
              <p className="font-display text-base font-bold tabular-nums text-[#0B1E42]">
                {completedSessions}
              </p>
            </div>
            <div className="h-6 w-px bg-black/10" />
            <div>
              <p className="text-[10px] font-display font-bold uppercase tracking-wider text-ink-subtle">
                Tiempo profundo
              </p>
              <p className="font-display text-base font-bold tabular-nums text-[#1554D6]">
                {totalFocusMinutes} min
              </p>
            </div>
          </div>

          <button
            id="focus-sound-toggle"
            type="button"
            onClick={() =>
              onUpdatePomodoroConfig({
                soundEnabled: pomodoroConfig.soundEnabled === false,
              })
            }
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-black/10 bg-white text-[#0B1E42] shadow-card hover:border-[#1554D6] hover:text-[#1554D6] transition"
            title={
              pomodoroConfig.soundEnabled === false
                ? 'Activar campana al terminar'
                : 'Silenciar campana'
            }
            aria-label="Alternar sonido"
          >
            {pomodoroConfig.soundEnabled === false ? (
              <VolumeX className="h-4 w-4 text-ink-subtle" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Two-Column Focus Studio */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Large Pomodoro Chronometer Stage */}
        <div className="editorial-card lg:col-span-7 p-6 sm:p-8 flex flex-col items-center">
          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Modo Pomodoro"
            className="inline-flex flex-wrap justify-center gap-1 rounded-2xl bg-[#F6F4EC] p-1.5 border border-black/[0.07]"
          >
            {Object.values(POMODORO_MODES).map((item) => {
              const active = pomodoro.mode === item.id;
              return (
                <button
                  key={item.id}
                  id={`focus-mode-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => pomodoro.switchMode(item.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-display font-bold uppercase tracking-wider transition ${
                    active
                      ? 'bg-[#0B1E42] text-white shadow-sm'
                      : 'text-ink-muted hover:text-[#0B1E42]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Large Dial */}
          <div className="my-7">
            <PomodoroDial
              formattedTime={pomodoro.formattedTime}
              progress={pomodoro.progress}
              mode={pomodoro.mode}
              modeLabel={pomodoro.modeMeta.label}
              isRunning={pomodoro.isRunning}
              completedSessions={completedSessions}
              size="hero"
            />
          </div>

          {/* Subtle Duration Stepper (when paused) */}
          <div className="mb-6 flex items-center gap-3 text-xs text-ink-muted">
            <button
              type="button"
              disabled={pomodoro.isRunning || currentModeMinutes <= 1}
              onClick={() =>
                pomodoro.updateDuration(
                  pomodoro.mode,
                  Math.max(1, currentModeMinutes - (pomodoro.mode === 'focus' ? 5 : 1))
                )
              }
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#1554D6] disabled:opacity-35 transition"
              aria-label="Reducir duración"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="font-medium tabular-nums">
              Duración: <strong className="text-[#0B1E42]">{currentModeMinutes} min</strong>
            </span>
            <button
              type="button"
              disabled={pomodoro.isRunning || currentModeMinutes >= 90}
              onClick={() =>
                pomodoro.updateDuration(
                  pomodoro.mode,
                  Math.min(90, currentModeMinutes + (pomodoro.mode === 'focus' ? 5 : 1))
                )
              }
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#1554D6] disabled:opacity-35 transition"
              aria-label="Aumentar duración"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
            <button
              id="focus-reset-btn"
              type="button"
              onClick={pomodoro.reset}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-black/12 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#0B1E42] transition"
              aria-label="Reiniciar temporizador"
              title="Reiniciar"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              id="focus-toggle-btn"
              type="button"
              onClick={pomodoro.toggleRunning}
              className="flex-1 min-w-[180px] inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-[#1554D6] px-6 font-display text-sm font-bold uppercase tracking-[0.14em] text-white shadow-editorial hover:bg-[#1044B2] active:scale-[0.99] transition"
            >
              {pomodoro.isRunning ? (
                <>
                  <Pause className="h-5 w-5" />
                  Pausar bloque
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 fill-current" />
                  Iniciar enfoque
                </>
              )}
            </button>

            <button
              id="focus-complete-cycle-btn"
              type="button"
              onClick={pomodoro.completeEarly}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-black/12 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#E5A93C] hover:text-[#9A6810] transition"
              aria-label="Completar y pasar al siguiente ciclo"
              title="Completar ciclo y avanzar"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-5 text-center text-xs text-ink-muted max-w-sm">
            {pomodoro.modeMeta.description}
          </p>
        </div>

        {/* Active Task Card & Task Selector */}
        <div className="lg:col-span-5 space-y-5">
          {/* Active Task Spotlight Card */}
          <div className="relative overflow-hidden rounded-[20px] bg-[#0B1E42] p-6 text-[#F6F4EC] shadow-editorial">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5A93C]">
                <Sparkles className="h-3.5 w-3.5" />
                Tarea Activa
              </span>
              {activeTask && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/85">
                  {activeTask.tag}
                </span>
              )}
            </div>

            {activeTask ? (
              <div className="mt-3">
                <h2
                  className={`font-serif text-2xl font-bold leading-snug ${
                    activeTask.completed ? 'line-through text-white/55' : 'text-white'
                  }`}
                >
                  {activeTask.title}
                </h2>

                {/* Session progress dots */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/12">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white/70">Bloques:</span>
                    <div className="flex items-center gap-1.5">
                      {Array.from({
                        length: Math.max(
                          activeTask.estimatedPomodoros || 2,
                          activeTask.completedPomodoros || 0
                        ),
                      }).map((_, i) => {
                        const filled = i < (activeTask.completedPomodoros || 0);
                        return (
                          <span
                            key={i}
                            className={`text-sm leading-none ${
                              filled ? 'text-[#E5A93C]' : 'text-white/25'
                            }`}
                          >
                            {filled ? '✦' : '○'}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    id="focus-complete-active-task"
                    type="button"
                    onClick={() => onToggleTask(activeTask.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                      activeTask.completed
                        ? 'bg-[#E5A93C] text-[#0B1E42]'
                        : 'bg-white/12 text-white hover:bg-[#E5A93C] hover:text-[#0B1E42]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    {activeTask.completed ? 'Completada ✦' : 'Marcar lograda'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 py-3">
                <p className="font-serif text-xl font-bold text-white/90">
                  Ninguna tarea seleccionada
                </p>
                <p className="mt-1 text-xs text-white/65">
                  Elige una prioridad de tu lista inferior o crea una intención dedicada.
                </p>
              </div>
            )}

            {/* Session Concrete Outcome Note */}
            <div className="mt-4 pt-4 border-t border-white/12">
              <label
                htmlFor="focus-session-note"
                className="block font-display text-[10px] font-bold uppercase tracking-[0.16em] text-white/60"
              >
                Resultado deseado de este bloque
              </label>
              <input
                id="focus-session-note"
                type="text"
                value={pomodoroConfig.sessionNote || ''}
                onChange={(e) =>
                  onUpdatePomodoroConfig({ sessionNote: e.target.value })
                }
                placeholder="Ej. Cerrar borrador y revisar detalles finales..."
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:border-[#E5A93C] focus:outline-none"
              />
            </div>
          </div>

          {/* Pending Tasks Picker */}
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif text-lg font-bold text-[#0B1E42]">
                Cola de enfoque
              </h3>
              <span className="text-xs font-medium text-ink-subtle tabular-nums">
                {pendingTasks.length} pendientes
              </span>
            </div>

            <form onSubmit={handleQuickAddAndFocus} className="mb-3.5 flex gap-2">
              <input
                id="focus-quick-task-input"
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Nueva tarea para enfocar ahora..."
                className="flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] placeholder:text-ink-subtle focus:border-[#1554D6] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-xl bg-[#0B1E42] px-3 py-2 text-white hover:bg-[#1554D6] transition"
                aria-label="Crear y enfocar tarea"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-0.5">
              {pendingTasks.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  ✦ Todas tus tareas están completadas.
                </p>
              ) : (
                pendingTasks.map((task) => {
                  const selected = task.id === pomodoroConfig.activeTaskId;
                  const tag = getTagStyle(task.tag);

                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onSelectFocusTask(task.id)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                        selected
                          ? 'border-[#1554D6] bg-[#EEF4FF]/70 ring-1 ring-[#1554D6]/20'
                          : 'border-black/[0.07] bg-[#FAF9F4]/60 hover:bg-white hover:border-black/15'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#1C1B18]">
                          {task.priority === 'high' && (
                            <span className="mr-1.5 text-[#E5A93C]">✦</span>
                          )}
                          {task.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{ backgroundColor: tag.bg, color: tag.text }}
                          >
                            {tag.label}
                          </span>
                          <span className="text-[10px] text-ink-subtle tabular-nums">
                            {task.date}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider ${
                          selected
                            ? 'bg-[#1554D6] text-white'
                            : 'bg-black/[0.05] text-ink-muted'
                        }`}
                      >
                        {selected ? 'Activa' : 'Elegir'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Editorial Brand Signature */}
      <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-black/[0.07]">
        <div className="flex items-center gap-2.5">
          <img
            src="./brand/kairos-mark.png"
            alt="Kairos ✦"
            className="h-5 w-5 object-contain"
          />
          <span className="font-serif italic text-xs text-ink-muted">
            Kairos ✦ — Time with intention.
          </span>
        </div>
        <div className="flex items-center gap-2 opacity-85">
          <img
            src="./brand/grn-ruvanta-mark.png"
            alt="GRN Ruvanta"
            className="h-5 w-5 object-contain"
          />
          <img
            src="./brand/grn-ruvanta-wordmark.png"
            alt="GRN RUVANTA®"
            className="h-3.5 w-auto object-contain"
          />
        </div>
      </footer>
    </section>
  );
}
