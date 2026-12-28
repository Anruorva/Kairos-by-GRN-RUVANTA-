import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  GripHorizontal,
  LayoutGrid,
  Magnet,
  Pin,
  Maximize2,
  Calendar,
} from 'lucide-react';
import AnimatedCheck from '../components/AnimatedCheck';
import MeetingBadge from '../components/MeetingBadge';
import {
  BOARD_SURFACES,
  PAPER_COLORS,
  PROJECTS,
  getPaperColorMeta,
  getProjectMeta,
} from '../lib/planner';

const NOTE_WIDTH = 266;
const NOTE_MIN_HEIGHT = 194;
const GRID_STEP = 24;

export default function BoardView({
  items,
  visibleProjects,
  boardSurface,
  onChangeSurface,
  onOpenNewItemModal,
  onOpenEditModal,
  onUpdateItem,
  onToggleComplete,
  onTogglePinForDay,
  onBringToFront,
  onTidyBoard,
  motionProfile,
}) {
  const boardRef = useRef(null);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pinned' | 'completed' | 'meetings'
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [dragging, setDragging] = useState(null); // { id, offsetX, offsetY }

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (visibleProjects[item.project] === false) return false;
      if (projectFilter !== 'ALL' && item.project !== projectFilter) return false;
      if (statusFilter === 'pinned') return item.pinnedForDay;
      if (statusFilter === 'completed') return item.completed;
      if (statusFilter === 'meetings') return item.meetingPlatform !== 'none';
      return true;
    });
  }, [items, visibleProjects, projectFilter, statusFilter]);

  const handlePointerDown = (e, item) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const boardEl = boardRef.current;
    if (!boardEl) return;
    const rect = boardEl.getBoundingClientRect();

    onBringToFront(item.id);
    setDragging({
      id: item.id,
      offsetX: e.clientX - rect.left - item.boardX,
      offsetY: e.clientY - rect.top - item.boardY,
    });
  };

  useEffect(() => {
    if (!dragging) return undefined;

    const handleMove = (e) => {
      const boardEl = boardRef.current;
      if (!boardEl) return;
      const rect = boardEl.getBoundingClientRect();

      let nextX = e.clientX - rect.left - dragging.offsetX;
      let nextY = e.clientY - rect.top - dragging.offsetY;

      if (snapToGrid) {
        nextX = Math.round(nextX / GRID_STEP) * GRID_STEP;
        nextY = Math.round(nextY / GRID_STEP) * GRID_STEP;
      }

      const maxX = Math.max(16, rect.width - NOTE_WIDTH - 16);
      const maxY = Math.max(16, rect.height - NOTE_MIN_HEIGHT - 16);

      nextX = Math.max(12, Math.min(maxX, Math.round(nextX)));
      nextY = Math.max(12, Math.min(maxY, Math.round(nextY)));

      onUpdateItem(dragging.id, { boardX: nextX, boardY: nextY });
    };

    const handleUp = () => setDragging(null);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragging, snapToGrid, onUpdateItem]);

  const handleTidy = () => {
    const boardWidth = boardRef.current?.clientWidth || 860;
    onTidyBoard(boardWidth, NOTE_WIDTH);
  };

  return (
    <section className="space-y-5">
      {/* Header & Surface Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#1554D6]">
            ✦ Pinboard Unificado
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#0B1E42]">
            Tablero Editorial
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Las mismas notas, tareas y reuniones de tu agenda: arrastra, filtra por proyecto o abre el detalle.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-mode Background Selector */}
          <div
            role="radiogroup"
            aria-label="Selector de fondo del tablero"
            className="inline-flex flex-wrap items-center rounded-xl border border-black/10 bg-white p-1 shadow-sm"
          >
            {BOARD_SURFACES.map((surface) => {
              const active = boardSurface === surface.id;
              return (
                <button
                  key={surface.id}
                  id={`board-surface-${surface.id}`}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeSurface(surface.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[#0B1E42] text-white shadow-sm'
                      : 'text-ink-muted hover:text-[#0B1E42] hover:bg-[#F6F4EC]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: surface.swatch }}
                  />
                  <span>{surface.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSnapToGrid((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              snapToGrid
                ? 'border-[#1554D6] bg-[#EEF4FF] text-[#1554D6]'
                : 'border-black/10 bg-white text-ink-muted hover:text-[#0B1E42]'
            }`}
            title="Imán a cuadrícula 24px"
          >
            <Magnet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Imán</span>
          </button>

          <button
            type="button"
            onClick={handleTidy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-ink-muted hover:border-[#0B1E42] hover:text-[#0B1E42] transition"
            title="Ordenar tarjetas en retícula"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ordenar</span>
          </button>

          <button
            id="board-add-note-btn"
            type="button"
            onClick={() => onOpenNewItemModal()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1554D6] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1044B2] transition"
          >
            <Plus className="h-4 w-4" />
            Nueva nota
          </button>
        </div>
      </div>

      {/* Filter Bar (Status + Project) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'Todas' },
            { id: 'pinned', label: '✦ Fijadas' },
            { id: 'completed', label: 'Completadas' },
            { id: 'meetings', label: 'Reuniones' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                statusFilter === tab.id
                  ? 'bg-[#0B1E42] text-white'
                  : 'bg-white border border-black/10 text-ink-muted hover:text-[#0B1E42]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProjectFilter('ALL')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              projectFilter === 'ALL'
                ? 'bg-[#1554D6] text-white'
                : 'bg-white border border-black/10 text-ink-muted hover:text-[#0B1E42]'
            }`}
          >
            Todos los proyectos
          </button>
          {PROJECTS.map((proj) => {
            const active = projectFilter === proj.id;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() =>
                  setProjectFilter((curr) => (curr === proj.id ? 'ALL' : proj.id))
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'ring-2 ring-[#0B1E42]/70 font-semibold'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: proj.bg, color: proj.text }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: proj.dot }}
                />
                {proj.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Flicker-Free Crossfade Surface Canvas */}
      <div
        ref={boardRef}
        id="kairos-board-canvas"
        className="relative min-h-[610px] sm:min-h-[660px] w-full overflow-hidden rounded-[22px] border border-black/12"
      >
        {/* 3 Stacked Surface Layers for Smooth Opacity Crossfade (Zero Flicker) */}
        <div
          aria-hidden="true"
          className="board-surface-layer board-surface-cream"
          style={{ opacity: boardSurface === 'cream' ? 1 : 0 }}
        />
        <div
          aria-hidden="true"
          className="board-surface-layer board-surface-grid"
          style={{ opacity: boardSurface === 'grid' ? 1 : 0 }}
        />
        <div
          aria-hidden="true"
          className="board-surface-layer board-surface-cork"
          style={{ opacity: boardSurface === 'cork' ? 1 : 0 }}
        />

        {/* Watermark */}
        <div
          className={`pointer-events-none absolute bottom-4 right-5 z-10 select-none font-display text-[10px] font-bold uppercase tracking-[0.22em] transition-colors ${
            boardSurface === 'cork' ? 'text-[#2D1A09]/60' : 'text-[#0B1E42]/28'
          }`}
        >
          KAIROS ✦ · {BOARD_SURFACES.find((s) => s.id === boardSurface)?.label} ·{' '}
          {filteredItems.length} tarjetas
        </div>

        {filteredItems.length === 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-6 text-center">
            <div className="rounded-2xl border border-black/10 bg-white/92 backdrop-blur-sm px-6 py-7 shadow-card max-w-sm">
              <p className="text-2xl text-[#E5A93C]">✦</p>
              <h2 className="mt-2 font-serif text-xl font-bold text-[#0B1E42]">
                Sin tarjetas en este filtro
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Cambia los filtros o crea una nueva nota directamente sobre el tablero.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewItemModal()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E42] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1554D6] transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Nueva tarjeta
              </button>
            </div>
          </div>
        )}

        {filteredItems.map((item) => {
          const palette = getPaperColorMeta(item.paperColor);
          const proj = getProjectMeta(item.project);
          const isNavy = item.paperColor === 'navy';
          const isBeingDragged = dragging?.id === item.id;

          return (
            <div
              key={item.id}
              style={{
                transform: `translate3d(${item.boardX}px, ${item.boardY}px, 0) ${
                  isBeingDragged && !motionProfile.isReduced
                    ? 'scale(1.028) rotate(-0.8deg)'
                    : 'scale(1)'
                }`,
                width: NOTE_WIDTH,
                minHeight: NOTE_MIN_HEIGHT,
                zIndex: isBeingDragged ? 999 : item.zIndex || 1,
                backgroundColor: palette.bg,
                color: palette.text,
                borderColor: item.pinnedForDay ? '#E5A93C' : palette.border,
                transition: isBeingDragged
                  ? 'box-shadow 140ms ease'
                  : 'box-shadow 220ms cubic-bezier(0.22,1,0.36,1), transform 240ms cubic-bezier(0.22,1,0.36,1)',
              }}
              onPointerDown={() => onBringToFront(item.id)}
              className={`absolute left-0 top-0 flex flex-col rounded-2xl border p-4 ${
                isBeingDragged
                  ? 'shadow-lifted'
                  : item.pinnedForDay
                    ? 'shadow-editorial ring-2 ring-[#E5A93C]/35'
                    : 'shadow-card hover:shadow-editorial'
              }`}
            >
              {/* Tactile Brass Pushpin on Cork or when Pinned */}
              {(boardSurface === 'cork' || item.pinnedForDay) && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full border border-[#8A5A10] bg-gradient-to-br from-[#F7D07A] to-[#C8881D] shadow-md"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white/85" />
                </span>
              )}

              {/* Drag Handle Bar */}
              <div
                onPointerDown={(e) => handlePointerDown(e, item)}
                className={`mb-2.5 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing touch-none select-none pb-2 border-b ${
                  isNavy ? 'border-white/15' : 'border-black/[0.07]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <GripHorizontal
                    className={`h-4 w-4 shrink-0 ${isNavy ? 'text-white/50' : 'text-ink-subtle'}`}
                  />
                  <span
                    className="truncate rounded-full px-2 py-0.5 font-display text-[9.5px] font-bold uppercase tracking-wider"
                    style={
                      isNavy
                        ? { backgroundColor: 'rgba(229,169,60,0.2)', color: '#E5A93C' }
                        : { backgroundColor: proj.bg, color: proj.text }
                    }
                  >
                    {proj.label}
                  </span>
                </div>

                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <motion.button
                    type="button"
                    whileTap={motionProfile.isReduced ? undefined : { scale: 0.85 }}
                    animate={
                      item.pinnedForDay && !motionProfile.isReduced
                        ? { scale: [1, 1.24, 1], rotate: [0, -14, 0] }
                        : {}
                    }
                    transition={motionProfile.pinPop}
                    onClick={() => onTogglePinForDay(item.id)}
                    className={`rounded-md p-1 transition ${
                      item.pinnedForDay
                        ? 'text-[#E5A93C]'
                        : isNavy
                          ? 'text-white/45 hover:text-[#E5A93C]'
                          : 'text-ink-subtle hover:text-[#E5A93C]'
                    }`}
                    title="Fijar al frente para su día (máx. 1)"
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </motion.button>

                  <button
                    type="button"
                    onClick={() => onOpenEditModal(item)}
                    className={`rounded-md p-1 transition ${
                      isNavy
                        ? 'text-white/50 hover:text-white'
                        : 'text-ink-subtle hover:text-[#1554D6]'
                    }`}
                    title="Abrir detalle en modal"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Card Body (click title to open clean animated modal) */}
              <div className="flex items-start gap-2.5">
                <AnimatedCheck
                  size="sm"
                  checked={item.completed}
                  priority={item.priority || item.pinnedForDay}
                  reducedMotion={motionProfile.isReduced}
                  ariaLabel={`Completar ${item.title}`}
                  onToggle={() => onToggleComplete(item.id)}
                />
                <button
                  type="button"
                  onClick={() => onOpenEditModal(item)}
                  className="min-w-0 flex-1 text-left"
                >
                  <h3
                    className={`font-serif text-[15px] font-bold leading-snug ${
                      item.completed ? 'line-through opacity-55' : ''
                    } ${isNavy ? 'text-white' : 'text-[#0B1E42]'}`}
                  >
                    {item.title}
                  </h3>
                </button>
              </div>

              {item.notes && (
                <button
                  type="button"
                  onClick={() => onOpenEditModal(item)}
                  className={`mt-2 line-clamp-3 text-left text-xs leading-relaxed ${
                    isNavy ? 'text-[#F6F4EC]/80' : 'text-ink-muted'
                  }`}
                >
                  {item.notes}
                </button>
              )}

              {/* Meeting Badge + Date */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-medium tabular-nums ${
                    isNavy ? 'text-white/60' : 'text-ink-subtle'
                  }`}
                >
                  <Calendar className="h-3 w-3" />
                  {item.date}
                  {item.time ? ` · ${item.time}` : ''}
                </span>
                <MeetingBadge
                  meetingPlatform={item.meetingPlatform}
                  meetingUrl={item.meetingUrl}
                  time={item.time}
                  prepMinutes={item.prepMinutes}
                  compact
                />
              </div>

              {/* Paper Swatches Footer */}
              <div
                className={`mt-auto pt-3 flex items-center justify-between border-t mt-3 ${
                  isNavy ? 'border-white/12' : 'border-black/[0.06]'
                }`}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1.5">
                  {PAPER_COLORS.map((swatch) => (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => onUpdateItem(item.id, { paperColor: swatch.id })}
                      aria-label={`Color ${swatch.label}`}
                      title={swatch.label}
                      className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                        item.paperColor === swatch.id
                          ? 'scale-125 ring-2 ring-[#E5A93C] ring-offset-1'
                          : 'hover:scale-110'
                      }`}
                      style={{
                        backgroundColor: swatch.bg,
                        borderColor: swatch.id === 'navy' ? '#E5A93C' : 'rgba(28,27,24,0.24)',
                      }}
                    />
                  ))}
                </div>

                {item.pinnedForDay && (
                  <span className="font-display text-[9.5px] font-bold uppercase tracking-wider text-[#E5A93C]">
                    ✦ Fijada
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
