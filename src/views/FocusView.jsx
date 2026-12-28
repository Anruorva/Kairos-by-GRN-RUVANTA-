import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Check,
  Volume2,
  VolumeX,
  Plus,
  Sparkles,
  History,
  ShieldCheck,
} from 'lucide-react';
import InteractiveFocusDial from '../components/InteractiveFocusDial';
import MeetingBadge from '../components/MeetingBadge';
import { getProjectMeta, toDateKey } from '../lib/planner';

const PRESET_MINUTES = [15, 25, 45, 60];

function formatSessionTime(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function FocusView({
  items,
  focusTimer,
  focusState,
  onPatchFocus,
  onSelectFocusItem,
  onToggleComplete,
  onCreateQuickItem,
  onOpenEditModal,
  motionProfile,
}) {
  const [quickTitle, setQuickTitle] = useState('');

  const activeItem = useMemo(
    () => items.find((i) => i.id === focusState.activeItemId) || null,
    [items, focusState.activeItemId]
  );

  const pendingItems = useMemo(
    () =>
      items
        .filter((i) => !i.completed)
        .sort((a, b) => {
          if (a.pinnedForDay !== b.pinnedForDay) return a.pinnedForDay ? -1 : 1;
          if (a.priority !== b.priority) return a.priority ? -1 : 1;
          return a.date.localeCompare(b.date);
        }),
    [items]
  );

  const recentSessions = focusState.recentSessions || [];
  const totalRecentMinutes = recentSessions.reduce(
    (sum, s) => sum + (Number(s.durationMinutes) || 0),
    0
  );

  // Keyboard arrow control for 1–60m dial while FocusView is open & paused
  useEffect(() => {
    const onKey = (e) => {
      if (focusTimer.isRunning) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const step = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowRight') {
        focusTimer.setDurationMinutes(focusTimer.durationMinutes + step);
      } else if (e.key === 'ArrowLeft') {
        focusTimer.setDurationMinutes(focusTimer.durationMinutes - step);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusTimer]);

  const handleQuickAddAndFocus = (e) => {
    e.preventDefault();
    const cleaned = quickTitle.trim();
    if (!cleaned) return;
    const created = onCreateQuickItem({
      title: cleaned,
      date: toDateKey(new Date()),
      project: 'Estudio',
      priority: true,
    });
    if (created?.id) onSelectFocusItem(created.id);
    setQuickTitle('');
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#1554D6]">
            ✦ Estudio de Enfoque Persistente
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#0B1E42]">
            Time with intention.
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-black/10 bg-white px-3.5 py-2 shadow-card flex items-center gap-3">
            <div>
              <p className="font-display text-[9.5px] font-bold uppercase tracking-wider text-ink-subtle">
                Sesiones ✦
              </p>
              <p className="font-serif text-lg font-bold tabular-nums text-[#0B1E42]">
                {focusState.completedCount || 0}
              </p>
            </div>
            <div className="h-6 w-px bg-black/10" />
            <div>
              <p className="font-display text-[9.5px] font-bold uppercase tracking-wider text-ink-subtle">
                Últimas 3
              </p>
              <p className="font-serif text-lg font-bold tabular-nums text-[#1554D6]">
                {totalRecentMinutes}m
              </p>
            </div>
          </div>

          <button
            id="focus-sound-toggle"
            type="button"
            onClick={() =>
              onPatchFocus({ soundEnabled: focusState.soundEnabled === false })
            }
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-black/10 bg-white text-[#0B1E42] shadow-card hover:border-[#1554D6] hover:text-[#1554D6] transition"
            title={
              focusState.soundEnabled === false
                ? 'Activar campana al finalizar'
                : 'Silenciar campana'
            }
            aria-label="Alternar sonido"
          >
            {focusState.soundEnabled === false ? (
              <VolumeX className="h-4 w-4 text-ink-subtle" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Two-column Focus Studio */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Interactive 1–60 Minute Rotating Dial Stage */}
        <div className="editorial-card lg:col-span-7 p-6 sm:p-8 flex flex-col items-center">
          {/* Quick Presets */}
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-[#F6F4EC] p-1.5 border border-black/[0.07]">
            {PRESET_MINUTES.map((mins) => {
              const active = focusTimer.durationMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  disabled={focusTimer.isRunning}
                  onClick={() => focusTimer.setDurationMinutes(mins)}
                  className={`rounded-xl px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition disabled:opacity-45 ${
                    active
                      ? 'bg-[#0B1E42] text-[#E5A93C] shadow-sm'
                      : 'text-ink-muted hover:text-[#0B1E42]'
                  }`}
                >
                  {mins} min
                </button>
              );
            })}
          </div>

          {/* 1–60m Tactile Dial */}
          <div className="my-6">
            <InteractiveFocusDial
              durationMinutes={focusTimer.durationMinutes}
              formattedTime={focusTimer.formattedTime}
              progress={focusTimer.progress}
              isRunning={focusTimer.isRunning}
              completedCount={focusState.completedCount || 0}
              reducedMotion={motionProfile.isReduced}
              onChangeDuration={focusTimer.setDurationMinutes}
            />
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
            <button
              id="focus-reset-btn"
              type="button"
              onClick={focusTimer.reset}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-black/12 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#0B1E42] transition"
              aria-label="Reiniciar dial"
              title="Reiniciar"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              id="focus-toggle-btn"
              type="button"
              onClick={focusTimer.toggleRunning}
              className="flex-1 min-w-[180px] inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-[#1554D6] px-6 font-display text-sm font-bold uppercase tracking-[0.14em] text-white shadow-editorial hover:bg-[#1044B2] active:scale-[0.99] transition"
            >
              {focusTimer.isRunning ? (
                <>
                  <Pause className="h-5 w-5" />
                  Pausar bloque
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 fill-current" />
                  Iniciar ({focusTimer.durationMinutes}m)
                </>
              )}
            </button>

            <button
              id="focus-complete-cycle-btn"
              type="button"
              onClick={focusTimer.completeEarly}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-black/12 bg-[#FAF9F4] text-[#0B1E42] hover:border-[#E5A93C] hover:text-[#9A6810] transition"
              aria-label="Registrar sesión completada"
              title="Registrar sesión completada ahora"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1554D6]" />
            {focusTimer.isRunning
              ? 'Sesión protegida en localStorage: sobrevive si recargas la página.'
              : 'Arrastra la perilla dorada o usa ← / → (Shift ±5 min) para elegir entre 1 y 60 min.'}
          </p>
        </div>

        {/* Right Column: Active Task Spotlight + Last 3 Sessions + Queue */}
        <div className="lg:col-span-5 space-y-5">
          {/* Active Task Spotlight */}
          <div className="relative overflow-hidden rounded-[20px] bg-[#0B1E42] p-6 text-[#F6F4EC] shadow-editorial">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5A93C]">
                <Sparkles className="h-3.5 w-3.5" />
                Tarea Activa
              </span>
              {activeItem && (
                <button
                  type="button"
                  onClick={() => onOpenEditModal(activeItem)}
                  className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/85 hover:bg-white/20 transition"
                >
                  {activeItem.project} · Editar
                </button>
              )}
            </div>

            {activeItem ? (
              <div className="mt-3">
                <h2
                  className={`font-serif text-2xl font-bold leading-snug ${
                    activeItem.completed ? 'line-through text-white/55' : 'text-white'
                  }`}
                >
                  {activeItem.title}
                </h2>

                {activeItem.meetingPlatform !== 'none' && (
                  <div className="mt-3">
                    <MeetingBadge
                      meetingPlatform={activeItem.meetingPlatform}
                      meetingUrl={activeItem.meetingUrl}
                      time={activeItem.time}
                      prepMinutes={activeItem.prepMinutes}
                    />
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/12">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white/70">Ciclos:</span>
                    <div className="flex items-center gap-1.5">
                      {Array.from({
                        length: Math.max(
                          activeItem.estimatedPomodoros || 2,
                          activeItem.completedPomodoros || 0
                        ),
                      }).map((_, i) => {
                        const filled = i < (activeItem.completedPomodoros || 0);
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
                    onClick={() => onToggleComplete(activeItem.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                      activeItem.completed
                        ? 'bg-[#E5A93C] text-[#0B1E42]'
                        : 'bg-white/12 text-white hover:bg-[#E5A93C] hover:text-[#0B1E42]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    {activeItem.completed ? 'Lograda ✦' : 'Marcar lograda'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 py-2">
                <p className="font-serif text-xl font-bold text-white/90">
                  Ninguna tarea seleccionada
                </p>
                <p className="mt-1 text-xs text-white/65">
                  Elige un elemento de la cola o crea uno nuevo debajo.
                </p>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-white/12">
              <label
                htmlFor="focus-session-note"
                className="block font-display text-[10px] font-bold uppercase tracking-[0.16em] text-white/60"
              >
                Intención concreta de este bloque
              </label>
              <input
                id="focus-session-note"
                type="text"
                value={focusState.sessionNote || ''}
                onChange={(e) => onPatchFocus({ sessionNote: e.target.value })}
                placeholder="Ej. Entregar minuta limpia antes de la reunión..."
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:border-[#E5A93C] focus:outline-none"
              />
            </div>
          </div>

          {/* Historial de las últimas 3 sesiones */}
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#1554D6]" />
                <h3 className="font-serif text-lg font-bold text-[#0B1E42]">
                  Últimas 3 sesiones
                </h3>
              </div>
              <span className="font-display text-[10px] font-bold uppercase tracking-wider text-ink-subtle">
                Historial
              </span>
            </div>

            {recentSessions.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-muted">
                Aún no completas un bloque. Tu historial aparecerá aquí.
              </p>
            ) : (
              <div className="space-y-2">
                {recentSessions.slice(0, 3).map((sess) => {
                  const proj = getProjectMeta(sess.project);
                  return (
                    <div
                      key={sess.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.07] bg-[#FAF9F4] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#0B1E42]">
                          <span className="mr-1.5 text-[#E5A93C]">✦</span>
                          {sess.itemTitle}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{ backgroundColor: proj.bg, color: proj.text }}
                          >
                            {proj.label}
                          </span>
                          <span className="text-[10px] tabular-nums text-ink-subtle">
                            {formatSessionTime(sess.completedAt)}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 font-serif text-base font-bold tabular-nums text-[#1554D6]">
                        {sess.durationMinutes}m
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pending Focus Queue */}
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif text-lg font-bold text-[#0B1E42]">
                Cola de enfoque
              </h3>
              <span className="text-xs font-medium text-ink-subtle tabular-nums">
                {pendingItems.length} pendientes
              </span>
            </div>

            <form onSubmit={handleQuickAddAndFocus} className="mb-3 flex gap-2">
              <input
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

            <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-0.5">
              {pendingItems.map((item) => {
                const selected = item.id === focusState.activeItemId;
                const proj = getProjectMeta(item.project);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectFocusItem(item.id)}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-[#1554D6] bg-[#EEF4FF]/70 ring-1 ring-[#1554D6]/20'
                        : 'border-black/[0.07] bg-[#FAF9F4]/60 hover:bg-white hover:border-black/15'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#1C1B18]">
                        {item.pinnedForDay && <span className="mr-1 text-[#E5A93C]">✦</span>}
                        {item.title}
                      </p>
                      <span
                        className="mt-1 inline-block rounded-full px-2 py-0.5 text-[9.5px] font-medium"
                        style={{ backgroundColor: proj.bg, color: proj.text }}
                      >
                        {proj.label}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-display text-[9.5px] font-bold uppercase ${
                        selected ? 'bg-[#1554D6] text-white' : 'bg-black/[0.05] text-ink-muted'
                      }`}
                    >
                      {selected ? 'Activa' : 'Elegir'}
                    </span>
                  </button>
                );
              })}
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
