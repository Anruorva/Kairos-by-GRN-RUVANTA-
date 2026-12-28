import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  GripHorizontal,
  Trash2,
  Copy,
  LayoutGrid,
  Magnet,
  Pin,
} from 'lucide-react';
import { BOARD_SURFACES, NOTE_COLORS } from '../services/storage';

const NOTE_WIDTH = 258;
const NOTE_MIN_HEIGHT = 186;
const GRID_STEP = 24;

function getColorMeta(colorId) {
  return NOTE_COLORS.find((c) => c.id === colorId) || NOTE_COLORS[0];
}

export default function BoardView({
  notes,
  boardSurface,
  onChangeSurface,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onDuplicateNote,
  onBringToFront,
  onTidyNotes,
}) {
  const boardRef = useRef(null);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [dragging, setDragging] = useState(null); // { id, offsetX, offsetY }

  const surfaceClass =
    boardSurface === 'grid'
      ? 'board-surface-grid'
      : boardSurface === 'cork'
        ? 'board-surface-cork'
        : 'board-surface-cream';

  const handlePointerDown = (e, note) => {
    // Only start drag on primary pointer button
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();

    const boardEl = boardRef.current;
    if (!boardEl) return;
    const rect = boardEl.getBoundingClientRect();

    onBringToFront(note.id);
    setDragging({
      id: note.id,
      offsetX: e.clientX - rect.left - note.x,
      offsetY: e.clientY - rect.top - note.y,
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

      onUpdateNote(dragging.id, { x: nextX, y: nextY });
    };

    const handleUp = () => {
      setDragging(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragging, snapToGrid, onUpdateNote]);

  const handleCreateNote = () => {
    const boardWidth = boardRef.current?.clientWidth || 760;
    const cols = Math.max(1, Math.floor((boardWidth - 40) / (NOTE_WIDTH + 20)));
    const idx = notes.length;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = Math.min(Math.max(24, 28 + col * 280), Math.max(24, boardWidth - NOTE_WIDTH - 24));
    const y = 28 + (row % 3) * 210 + (idx % 2) * 14;

    onAddNote({ x, y });
  };

  const handleAutoTidy = () => {
    const boardWidth = boardRef.current?.clientWidth || 840;
    onTidyNotes(boardWidth, NOTE_WIDTH);
  };

  return (
    <section className="animate-kairos-in space-y-5">
      {/* Board Header & Surface Selector */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#1554D6]">
            ✦ Estudio de Ideas
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#0B1E42]">
            Tablero Editorial
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Arrastra notas libremente sobre el lienzo y cambia la superficie según tu flujo mental.
          </p>
        </div>

        {/* Surface Switcher + Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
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
                    style={{
                      backgroundColor:
                        surface.id === 'cork'
                          ? '#C79A66'
                          : surface.id === 'grid'
                            ? '#DCE7FA'
                            : '#F6F4EC',
                    }}
                  />
                  <span>{surface.label}</span>
                </button>
              );
            })}
          </div>

          <button
            id="board-snap-toggle"
            type="button"
            onClick={() => setSnapToGrid((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              snapToGrid
                ? 'border-[#1554D6] bg-[#EEF4FF] text-[#1554D6]'
                : 'border-black/10 bg-white text-ink-muted hover:text-[#0B1E42]'
            }`}
            title="Imán a cuadrícula (24px)"
          >
            <Magnet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Imán</span>
          </button>

          <button
            id="board-tidy-btn"
            type="button"
            onClick={handleAutoTidy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-ink-muted hover:border-[#0B1E42] hover:text-[#0B1E42] transition"
            title="Ordenar notas automáticamente"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ordenar</span>
          </button>

          <button
            id="board-add-note-btn"
            type="button"
            onClick={handleCreateNote}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1554D6] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1044B2] active:scale-[0.99] transition"
          >
            <Plus className="h-4 w-4" />
            Nueva nota
          </button>
        </div>
      </div>

      {/* Interactive Drag & Drop Canvas */}
      <div
        ref={boardRef}
        id="kairos-board-canvas"
        className={`relative min-h-[600px] sm:min-h-[650px] w-full overflow-hidden rounded-[22px] border border-black/12 transition-colors duration-300 ${surfaceClass}`}
      >
        {/* Subtle Canvas Watermark */}
        <div
          className={`pointer-events-none absolute bottom-4 right-5 select-none font-display text-[10px] font-bold uppercase tracking-[0.22em] ${
            boardSurface === 'cork' ? 'text-[#2D1A09]/55' : 'text-[#0B1E42]/25'
          }`}
        >
          KAIROS ✦ · {BOARD_SURFACES.find((s) => s.id === boardSurface)?.label}
        </div>

        {notes.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <div className="rounded-2xl border border-black/10 bg-white/90 backdrop-blur-sm px-6 py-7 shadow-card max-w-sm">
              <p className="text-2xl text-[#E5A93C]">✦</p>
              <h2 className="mt-2 font-serif text-xl font-bold text-[#0B1E42]">
                Lienzo listo para tus ideas
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Crea tu primera nota y arrástrala donde prefieras sobre el tablero.
              </p>
              <button
                type="button"
                onClick={handleCreateNote}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E42] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1554D6] transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Crear nota
              </button>
            </div>
          </div>
        )}

        {notes.map((note) => {
          const palette = getColorMeta(note.color);
          const isNavy = note.color === 'navy';
          const isBeingDragged = dragging?.id === note.id;

          return (
            <div
              key={note.id}
              style={{
                transform: `translate3d(${note.x}px, ${note.y}px, 0) ${
                  isBeingDragged ? 'scale(1.02) rotate(-0.6deg)' : 'scale(1)'
                }`,
                width: NOTE_WIDTH,
                minHeight: NOTE_MIN_HEIGHT,
                zIndex: isBeingDragged ? 999 : note.zIndex || 1,
                backgroundColor: palette.bg,
                color: palette.text,
                borderColor: palette.border,
                transition: isBeingDragged
                  ? 'box-shadow 0.15s ease'
                  : 'box-shadow 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              onPointerDown={() => onBringToFront(note.id)}
              className={`absolute left-0 top-0 flex flex-col rounded-2xl border p-4 ${
                isBeingDragged ? 'shadow-lifted' : 'shadow-card hover:shadow-editorial'
              }`}
            >
              {/* Corkboard Brass Pushpin */}
              {boardSurface === 'cork' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full border border-[#8A5A10] bg-gradient-to-br from-[#F7D07A] to-[#C8881D] shadow-md"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                </span>
              )}

              {/* Drag Handle & Note Actions */}
              <div
                onPointerDown={(e) => handlePointerDown(e, note)}
                className={`mb-2.5 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing touch-none select-none pb-2 border-b ${
                  isNavy ? 'border-white/15' : 'border-black/[0.07]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <GripHorizontal
                    className={`h-4 w-4 ${isNavy ? 'text-white/50' : 'text-ink-subtle'}`}
                  />
                  <input
                    type="text"
                    value={note.tag || ''}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateNote(note.id, { tag: e.target.value })}
                    placeholder="Etiqueta"
                    maxLength={18}
                    className={`w-24 bg-transparent font-display text-[10px] font-bold uppercase tracking-[0.14em] focus:outline-none ${
                      isNavy
                        ? 'text-[#E5A93C] placeholder:text-white/35'
                        : 'text-[#1554D6] placeholder:text-ink-subtle'
                    }`}
                  />
                </div>

                <div
                  className="flex items-center gap-0.5"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                    className={`rounded-md p-1 transition ${
                      note.pinned
                        ? 'text-[#E5A93C]'
                        : isNavy
                          ? 'text-white/45 hover:text-[#E5A93C]'
                          : 'text-ink-subtle hover:text-[#E5A93C]'
                    }`}
                    title={note.pinned ? 'Quitar destacado ✦' : 'Destacar nota ✦'}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateNote(note.id)}
                    className={`rounded-md p-1 transition ${
                      isNavy
                        ? 'text-white/45 hover:text-white'
                        : 'text-ink-subtle hover:text-[#0B1E42]'
                    }`}
                    title="Duplicar nota"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    className={`rounded-md p-1 transition ${
                      isNavy
                        ? 'text-white/45 hover:text-red-300'
                        : 'text-ink-subtle hover:text-red-600'
                    }`}
                    title="Eliminar nota"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Editable Title */}
              <input
                type="text"
                value={note.title}
                onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
                placeholder="Título de la nota..."
                className={`w-full bg-transparent font-serif text-base font-bold leading-snug focus:outline-none ${
                  isNavy
                    ? 'text-white placeholder:text-white/40'
                    : 'text-[#0B1E42] placeholder:text-ink-subtle'
                }`}
              />

              {/* Editable Content */}
              <textarea
                value={note.content}
                onChange={(e) => onUpdateNote(note.id, { content: e.target.value })}
                placeholder="Escribe una idea, referencia o boceto..."
                rows={4}
                className={`mt-2 w-full flex-1 resize-none bg-transparent text-[13px] leading-relaxed focus:outline-none ${
                  isNavy
                    ? 'text-[#F6F4EC]/90 placeholder:text-white/35'
                    : 'text-[#1C1B18]/85 placeholder:text-ink-subtle'
                }`}
              />

              {/* Color Swatches Footer */}
              <div
                className={`mt-3 flex items-center justify-between pt-2.5 border-t ${
                  isNavy ? 'border-white/12' : 'border-black/[0.06]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {NOTE_COLORS.map((swatch) => {
                    const selected = note.color === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => onUpdateNote(note.id, { color: swatch.id })}
                        aria-label={`Color ${swatch.label}`}
                        title={swatch.label}
                        className={`h-4 w-4 rounded-full border transition-transform ${
                          selected
                            ? 'scale-125 ring-2 ring-[#E5A93C] ring-offset-1'
                            : 'hover:scale-110'
                        }`}
                        style={{
                          backgroundColor: swatch.bg,
                          borderColor: swatch.id === 'navy' ? '#E5A93C' : 'rgba(28,27,24,0.24)',
                        }}
                      />
                    );
                  })}
                </div>

                {note.pinned && (
                  <span className="font-display text-[10px] font-bold text-[#E5A93C]">
                    ✦ Fija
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
