/**
 * Kairos ✦ | GRN RUVANTA® — Unified Single-Source-of-Truth Domain Model
 * ---------------------------------------------------------------------------
 * Calendar, Week, Pinboard, and Focus all read & write `PlannerItem` records.
 * Pure domain helpers keep business rules (1 pinned item/day, meeting platform
 * detection, meeting-notes → tasks extraction, calendar layers) decoupled from UI.
 */

export type ProjectKey = 'Estudio' | 'Trabajo' | 'Clientes' | 'Personal' | 'GRN';
export type MeetingPlatform = 'teams' | 'meet' | 'zoom' | 'none';
export type PaperColorKey = 'white' | 'cream' | 'gold' | 'blue' | 'navy';
export type BoardSurface = 'cream' | 'grid' | 'cork';
export type MotionIntensity = 'soft' | 'tactile' | 'reduced';

export interface PlannerItem {
  id: string;
  title: string;
  notes: string;
  date: string; // ISO YYYY-MM-DD
  time: string; // HH:mm or ''
  project: ProjectKey;
  paperColor: PaperColorKey;
  pinnedForDay: boolean; // Max 1 pinned item per ISO date
  completed: boolean;
  priority: boolean;
  meetingUrl: string;
  meetingPlatform: MeetingPlatform;
  prepMinutes: number;
  boardX: number;
  boardY: number;
  zIndex: number;
  estimatedPomodoros: number;
  completedPomodoros: number;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSessionRecord {
  id: string;
  itemId: string | null;
  itemTitle: string;
  project: ProjectKey | 'General';
  durationMinutes: number;
  completedAt: string;
}

export interface FocusState {
  durationMinutes: number; // 1..60
  remainingSeconds: number;
  isRunning: boolean;
  endsAt: number | null; // Epoch ms for reload persistence
  activeItemId: string | null;
  sessionNote: string;
  soundEnabled: boolean;
  completedCount: number;
  recentSessions: FocusSessionRecord[]; // Last 3 completed sessions
}

export interface KairosPlannerState {
  version: number;
  intention: string;
  items: PlannerItem[];
  boardSurface: BoardSurface;
  motionIntensity: MotionIntensity;
  visibleProjects: Record<ProjectKey, boolean>;
  focus: FocusState;
  updatedAt?: string;
}

/**
 * Cloud / External Calendar Adapter Contracts (ready for Firebase, Supabase,
 * Microsoft Graph Teams Calendar, or Google Calendar sync).
 */
export interface StorageAdapter {
  name: string;
  read(): KairosPlannerState | null;
  write(state: KairosPlannerState): boolean;
  clear(): boolean;
}

export interface CalendarProviderContract {
  provider: 'microsoft-graph' | 'google-calendar';
  isConnected: boolean;
  listEvents?: (fromIso: string, toIso: string) => Promise<PlannerItem[]>;
  upsertEvent?: (item: PlannerItem) => Promise<PlannerItem>;
}

export const PROJECTS: Array<{
  id: ProjectKey;
  label: string;
  bg: string;
  text: string;
  dot: string;
}> = [
  { id: 'GRN', label: 'GRN', bg: 'rgba(11, 30, 66, 0.10)', text: '#0B1E42', dot: '#0B1E42' },
  { id: 'Trabajo', label: 'Trabajo', bg: 'rgba(21, 84, 214, 0.11)', text: '#1554D6', dot: '#1554D6' },
  { id: 'Clientes', label: 'Clientes', bg: 'rgba(229, 169, 60, 0.19)', text: '#9A6810', dot: '#E5A93C' },
  { id: 'Estudio', label: 'Estudio', bg: 'rgba(54, 114, 102, 0.13)', text: '#24584E', dot: '#2E7D6B' },
  { id: 'Personal', label: 'Personal', bg: 'rgba(28, 27, 24, 0.08)', text: '#423F38', dot: '#6E6A60' },
];

export const BOARD_SURFACES: Array<{
  id: BoardSurface;
  label: string;
  description: string;
  swatch: string;
}> = [
  { id: 'cream', label: 'Crema Editorial', description: 'Papel algodón #F6F4EC', swatch: '#F6F4EC' },
  { id: 'grid', label: 'Cuadrícula Técnica', description: 'Retícula arquitectónica', swatch: '#DCE7FA' },
  { id: 'cork', label: 'Corcho Clásico', description: 'Tablero táctil de estudio', swatch: '#C79A66' },
];

export const PAPER_COLORS: Array<{
  id: PaperColorKey;
  label: string;
  bg: string;
  text: string;
  border: string;
}> = [
  { id: 'white', label: 'Blanco Puro', bg: '#FFFFFF', text: '#1C1B18', border: 'rgba(28,27,24,0.12)' },
  { id: 'cream', label: 'Papel Crema', bg: '#FBF9F2', text: '#1C1B18', border: 'rgba(229,169,60,0.34)' },
  { id: 'gold', label: 'Dorado Suave', bg: '#FFF6E1', text: '#1C1B18', border: 'rgba(229,169,60,0.52)' },
  { id: 'blue', label: 'Azul Ruvanta', bg: '#EEF4FF', text: '#0B1E42', border: 'rgba(21,84,214,0.28)' },
  { id: 'navy', label: 'Marino Profundo', bg: '#0B1E42', text: '#F6F4EC', border: 'rgba(229,169,60,0.40)' },
];

export const PREP_MINUTE_OPTIONS = [0, 5, 10, 15, 30];

export const DEFAULT_VISIBLE_PROJECTS: Record<ProjectKey, boolean> = {
  Estudio: true,
  Trabajo: true,
  Clientes: true,
  Personal: true,
  GRN: true,
};

export function toDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDateKey(offsetDays: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  return toDateKey(d);
}

export function createId(prefix = 'k'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getProjectMeta(project: string) {
  return (
    PROJECTS.find((p) => p.id === project) || {
      id: 'Trabajo' as ProjectKey,
      label: project || 'Trabajo',
      bg: 'rgba(28, 27, 24, 0.08)',
      text: '#3F3D36',
      dot: '#5C5950',
    }
  );
}

export function getPaperColorMeta(colorId: string) {
  return PAPER_COLORS.find((c) => c.id === colorId) || PAPER_COLORS[0];
}

/**
 * Automatically detects Microsoft Teams, Google Meet, or Zoom from any meeting URL.
 */
export function detectMeetingPlatform(rawUrl = ''): MeetingPlatform {
  const url = String(rawUrl || '').trim().toLowerCase();
  if (!url) return 'none';
  if (url.includes('teams.microsoft.com') || url.includes('teams.live.com')) {
    return 'teams';
  }
  if (url.includes('meet.google.com')) {
    return 'meet';
  }
  if (url.includes('zoom.us') || url.includes('zoom.com') || url.includes('zoomgov.com')) {
    return 'zoom';
  }
  return 'none';
}

export function getMeetingPlatformMeta(platform: MeetingPlatform) {
  switch (platform) {
    case 'teams':
      return {
        id: 'teams',
        label: 'Teams',
        fullLabel: 'Microsoft Teams',
        bg: 'rgba(79, 82, 178, 0.13)',
        text: '#43469E',
        border: 'rgba(79, 82, 178, 0.28)',
      };
    case 'meet':
      return {
        id: 'meet',
        label: 'Meet',
        fullLabel: 'Google Meet',
        bg: 'rgba(24, 128, 92, 0.13)',
        text: '#136B4C',
        border: 'rgba(24, 128, 92, 0.28)',
      };
    case 'zoom':
      return {
        id: 'zoom',
        label: 'Zoom',
        fullLabel: 'Zoom',
        bg: 'rgba(21, 84, 214, 0.13)',
        text: '#1554D6',
        border: 'rgba(21, 84, 214, 0.28)',
      };
    default:
      return null;
  }
}

export function normalizeMeetingUrl(rawUrl = ''): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Computes the preparation reminder time (e.g. 10:00 with 15 min prep -> "09:45").
 */
export function getPrepStartTime(time = '', prepMinutes = 0): string | null {
  if (!time || !prepMinutes || prepMinutes <= 0) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const total = Number(match[1]) * 60 + Number(match[2]) - prepMinutes;
  const normalized = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Normalizes a partial item payload into a complete PlannerItem record.
 */
export function createPlannerItem(partial: Partial<PlannerItem>, indexHint = 0): PlannerItem {
  const now = new Date().toISOString();
  const meetingUrl = String(partial.meetingUrl || '').trim();
  const detected = detectMeetingPlatform(meetingUrl);
  const meetingPlatform: MeetingPlatform =
    partial.meetingPlatform && partial.meetingPlatform !== 'none'
      ? partial.meetingPlatform
      : detected;

  const col = indexHint % 3;
  const row = Math.floor(indexHint / 3);

  return {
    id: partial.id || createId('item'),
    title: String(partial.title || 'Sin título').trim(),
    notes: String(partial.notes || ''),
    date: partial.date || toDateKey(new Date()),
    time: String(partial.time || ''),
    project: (PROJECTS.some((p) => p.id === partial.project)
      ? partial.project
      : 'Trabajo') as ProjectKey,
    paperColor: (PAPER_COLORS.some((c) => c.id === partial.paperColor)
      ? partial.paperColor
      : 'white') as PaperColorKey,
    pinnedForDay: Boolean(partial.pinnedForDay),
    completed: Boolean(partial.completed),
    priority: Boolean(partial.priority),
    meetingUrl,
    meetingPlatform,
    prepMinutes: Math.max(0, Number(partial.prepMinutes) || 0),
    boardX: typeof partial.boardX === 'number' ? partial.boardX : 28 + col * 286,
    boardY: typeof partial.boardY === 'number' ? partial.boardY : 28 + (row % 3) * 222,
    zIndex: typeof partial.zIndex === 'number' ? partial.zIndex : indexHint + 1,
    estimatedPomodoros: Math.max(1, Number(partial.estimatedPomodoros) || 2),
    completedPomodoros: Math.max(0, Number(partial.completedPomodoros) || 0),
    createdAt: partial.createdAt || now,
    updatedAt: partial.updatedAt || now,
  };
}

/**
 * Enforces the Pinvale invariant: AT MOST 1 pinned item per ISO date.
 * When pinning an item, any previously pinned item on the same date is unpinned
 * while remaining intact in the agenda.
 */
export function togglePinForDay(items: PlannerItem[], targetId: string): PlannerItem[] {
  const target = items.find((i) => i.id === targetId);
  if (!target) return items;
  const willPin = !target.pinnedForDay;
  const now = new Date().toISOString();

  return items.map((item) => {
    if (item.id === targetId) {
      return { ...item, pinnedForDay: willPin, updatedAt: now };
    }
    if (willPin && item.date === target.date && item.pinnedForDay) {
      return { ...item, pinnedForDay: false, updatedAt: now };
    }
    return item;
  });
}

/**
 * Enforces max-1-pinned-per-day when updating an item's date or pinnedForDay flag.
 */
export function upsertItemWithPinInvariant(
  items: PlannerItem[],
  updatedItem: PlannerItem
): PlannerItem[] {
  const exists = items.some((i) => i.id === updatedItem.id);
  const nextList = exists
    ? items.map((i) => (i.id === updatedItem.id ? updatedItem : i))
    : [updatedItem, ...items];

  if (!updatedItem.pinnedForDay) return nextList;

  return nextList.map((item) => {
    if (item.id !== updatedItem.id && item.date === updatedItem.date && item.pinnedForDay) {
      return { ...item, pinnedForDay: false };
    }
    return item;
  });
}

/**
 * Extracts actionable tasks from meeting notes (bullets, checkboxes, numbered lines,
 * or "Acción:" / "TODO:" lines) in 1 click.
 */
export function extractTasksFromMeetingNotes(sourceItem: PlannerItem): PlannerItem[] {
  const lines = String(sourceItem.notes || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const actionTitles: string[] = [];
  for (const line of lines) {
    const bulletMatch = /^(?:[-*•]|\[[ xX]?\]|\d+[.)]|(?:TODO|ACCI[OÓ]N|NEXT)\s*:)\s*(.+)$/i.exec(
      line
    );
    if (bulletMatch && bulletMatch[1]) {
      const cleaned = bulletMatch[1].replace(/^\[[ xX]?\]\s*/, '').trim();
      if (cleaned.length >= 3) actionTitles.push(cleaned);
    }
  }

  // Fallback: if user wrote plain sentences without bullets, split non-empty lines
  const candidates = actionTitles.length > 0 ? actionTitles : lines.slice(0, 4);
  const unique = Array.from(new Set(candidates)).slice(0, 6);

  return unique.map((title, idx) =>
    createPlannerItem(
      {
        title,
        notes: `Derivada de reunión: ${sourceItem.title}`,
        date: sourceItem.date,
        time: '',
        project: sourceItem.project,
        paperColor: 'cream',
        pinnedForDay: false,
        completed: false,
        priority: idx === 0,
        meetingUrl: '',
        meetingPlatform: 'none',
        prepMinutes: 0,
        boardX: Math.min(720, sourceItem.boardX + 34 + idx * 24),
        boardY: Math.min(480, sourceItem.boardY + 34 + idx * 26),
      },
      idx
    )
  );
}

/**
 * Curated GRN Ruvanta editorial seed dataset anchored around today's date.
 */
export function createInitialPlannerState(): KairosPlannerState {
  const today = offsetDateKey(0);
  const tomorrow = offsetDateKey(1);
  const dayAfter = offsetDateKey(2);
  const yesterday = offsetDateKey(-1);
  const inFourDays = offsetDateKey(4);

  const seedItems: PlannerItem[] = [
    createPlannerItem(
      {
        id: 'item_seed_1',
        title: 'Definir hoja de ruta editorial Q1 · GRN Ruvanta',
        notes:
          '- Validar tipografías y sistema de movimiento\n- Aprobar entregables de marca\n- Enviar resumen ejecutivo antes de las 17:00',
        date: today,
        time: '09:30',
        project: 'GRN',
        paperColor: 'navy',
        pinnedForDay: true,
        completed: false,
        priority: true,
        meetingUrl: 'https://teams.microsoft.com/l/meetup-join/kairos-grn-q1',
        prepMinutes: 15,
        boardX: 32,
        boardY: 32,
        zIndex: 5,
        estimatedPomodoros: 3,
        completedPomodoros: 1,
      },
      0
    ),
    createPlannerItem(
      {
        id: 'item_seed_2',
        title: 'Revisión de experiencia táctil con cliente',
        notes:
          '- Mostrar deshoje mensual y zoom bajo cristal\n- Confirmar horarios de seguimiento semanal\n- Compartir acceso al prototipo en GitHub Pages',
        date: today,
        time: '12:00',
        project: 'Clientes',
        paperColor: 'gold',
        pinnedForDay: false,
        completed: false,
        priority: true,
        meetingUrl: 'https://meet.google.com/grn-kair-os1',
        prepMinutes: 10,
        boardX: 324,
        boardY: 42,
        zIndex: 4,
        estimatedPomodoros: 2,
        completedPomodoros: 0,
      },
      1
    ),
    createPlannerItem(
      {
        id: 'item_seed_3',
        title: 'Bloque de lectura y arquitectura de diseño',
        notes: 'Principios de diseño editorial: silencio visual, ritmo y foco sostenido.',
        date: today,
        time: '16:00',
        project: 'Estudio',
        paperColor: 'cream',
        pinnedForDay: false,
        completed: true,
        priority: false,
        meetingUrl: '',
        prepMinutes: 0,
        boardX: 616,
        boardY: 56,
        zIndex: 3,
        estimatedPomodoros: 1,
        completedPomodoros: 1,
      },
      2
    ),
    createPlannerItem(
      {
        id: 'item_seed_4',
        title: 'Sincronización de producto y métricas',
        notes:
          '- Revisar adopción PWA móvil\n- Evaluar integración futura con Microsoft Graph y Google Calendar',
        date: tomorrow,
        time: '10:30',
        project: 'Trabajo',
        paperColor: 'blue',
        pinnedForDay: true,
        completed: false,
        priority: true,
        meetingUrl: 'https://zoom.us/j/94827164501',
        prepMinutes: 15,
        boardX: 112,
        boardY: 274,
        zIndex: 2,
        estimatedPomodoros: 2,
        completedPomodoros: 0,
      },
      3
    ),
    createPlannerItem(
      {
        id: 'item_seed_5',
        title: 'Cierre de sprint y limpieza de tablero',
        notes: 'Archivar entregables completados y fijar la prioridad principal del lunes.',
        date: dayAfter,
        time: '11:00',
        project: 'Trabajo',
        paperColor: 'white',
        pinnedForDay: true,
        completed: false,
        priority: false,
        meetingUrl: '',
        prepMinutes: 0,
        boardX: 416,
        boardY: 286,
        zIndex: 1,
        estimatedPomodoros: 2,
        completedPomodoros: 0,
      },
      4
    ),
    createPlannerItem(
      {
        id: 'item_seed_6',
        title: 'Caminata consciente sin pantallas (30 min)',
        notes: 'Desconexión intencional al cierre del día.',
        date: yesterday,
        time: '18:30',
        project: 'Personal',
        paperColor: 'cream',
        pinnedForDay: true,
        completed: true,
        priority: false,
        meetingUrl: '',
        prepMinutes: 0,
        boardX: 48,
        boardY: 36,
        zIndex: 1,
        estimatedPomodoros: 1,
        completedPomodoros: 1,
      },
      5
    ),
    createPlannerItem(
      {
        id: 'item_seed_7',
        title: 'Presentación de avances GRN Ruvanta',
        notes: '- Preparar demo interactiva\n- Documentar tokens de motion',
        date: inFourDays,
        time: '15:00',
        project: 'GRN',
        paperColor: 'white',
        pinnedForDay: true,
        completed: false,
        priority: true,
        meetingUrl: 'https://teams.microsoft.com/l/meetup-join/grn-showcase',
        prepMinutes: 30,
        boardX: 290,
        boardY: 160,
        zIndex: 1,
        estimatedPomodoros: 3,
        completedPomodoros: 0,
      },
      6
    ),
  ];

  const nowMs = Date.now();
  return {
    version: 2,
    intention: 'Proteger el momento oportuno: foco sereno, juntas con propósito y cero ruido.',
    items: seedItems,
    boardSurface: 'cream',
    motionIntensity: 'tactile',
    visibleProjects: { ...DEFAULT_VISIBLE_PROJECTS },
    focus: {
      durationMinutes: 25,
      remainingSeconds: 25 * 60,
      isRunning: false,
      endsAt: null,
      activeItemId: 'item_seed_1',
      sessionNote: 'Cerrar prioridades editoriales antes de la junta de las 12:00.',
      soundEnabled: true,
      completedCount: 2,
      recentSessions: [
        {
          id: 'sess_seed_1',
          itemId: 'item_seed_3',
          itemTitle: 'Bloque de lectura y arquitectura de diseño',
          project: 'Estudio',
          durationMinutes: 25,
          completedAt: new Date(nowMs - 1000 * 60 * 95).toISOString(),
        },
        {
          id: 'sess_seed_2',
          itemId: 'item_seed_1',
          itemTitle: 'Definir hoja de ruta editorial Q1 · GRN Ruvanta',
          project: 'GRN',
          durationMinutes: 30,
          completedAt: new Date(nowMs - 1000 * 60 * 210).toISOString(),
        },
      ],
    },
  };
}
