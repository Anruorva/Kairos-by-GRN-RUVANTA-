/**
 * Kairos ✦ | GRN RUVANTA® — Unified Personal & Editorial Domain Model (v3)
 * ---------------------------------------------------------------------------
 * Single source of truth for Calendar, Week, Pinboard, Focus, and Toolkit.
 * Built for anyone (students, creatives, founders, everyday life) with full
 * bilingual ES/EN support, customizable categories, habits, inbox, countdowns,
 * meeting intelligence (Teams/Meet/Zoom), and cloud-ready contracts.
 */

export type LocaleKey = 'es' | 'en';
export type ThemePresetKey = 'editorial' | 'midnight' | 'ivory' | 'terracotta';
export type WeekStartKey = 'mon' | 'sun';
export type CalendarDensityKey = 'editorial' | 'compact';
export type BannerModeKey = 'artwork' | 'minimal';
export type MeetingPlatform = 'teams' | 'meet' | 'zoom' | 'none';
export type PaperColorKey = 'white' | 'cream' | 'gold' | 'blue' | 'navy';
export type BoardSurface = 'cream' | 'grid' | 'cork';
export type MotionIntensity = 'soft' | 'tactile' | 'reduced';
export type DailyMoodKey = 'great' | 'good' | 'calm' | 'busy';

export interface CategoryConfig {
  id: string;
  labelEs: string;
  labelEn: string;
  dot: string;
  bg: string;
  text: string;
}

export interface PlannerItem {
  id: string;
  title: string;
  notes: string;
  date: string; // ISO YYYY-MM-DD
  time: string; // HH:mm or ''
  project: string; // Matches CategoryConfig.id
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

export interface HabitItem {
  id: string;
  title: string;
  icon: string;
  color: string;
  completedDates: string[]; // ISO YYYY-MM-DD list
}

export interface InboxNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface CountdownEvent {
  id: string;
  title: string;
  targetDate: string; // ISO YYYY-MM-DD
  emoji: string;
  accent: string;
}

export interface FocusSessionRecord {
  id: string;
  itemId: string | null;
  itemTitle: string;
  project: string;
  durationMinutes: number;
  completedAt: string;
}

export interface FocusState {
  durationMinutes: number; // 1..60
  remainingSeconds: number;
  isRunning: boolean;
  endsAt: number | null;
  activeItemId: string | null;
  sessionNote: string;
  soundEnabled: boolean;
  completedCount: number;
  recentSessions: FocusSessionRecord[]; // Last 3 completed sessions
}

export type PostItToneKey = 'gold-foil' | 'cream' | 'blue' | 'navy' | 'ivory';

export interface CalendarPostItItem {
  id: string;
  date: string; // ISO YYYY-MM-DD
  text: string;
  tone: PostItToneKey;
  tilt: number; // subtle editorial tilt in degrees (-1.6..1.6)
  createdAt: string;
}

export interface GoldenReminder {
  id: string;
  text: string;
  done: boolean;
}

export interface GoldenNoteState {
  title: string;
  content: string;
  reminders: GoldenReminder[];
  updatedAt: string;
}

export interface HolidaySettings {
  countries: string[]; // e.g. ['MX', 'US']
  includeObservances: boolean;
  includeLiturgical: boolean; // Semana Santa + Miércoles de Ceniza
  includeSeasons: boolean; // Equinoccios y Solsticios
  hemisphere: 'north' | 'south';
}

export interface ClockWeatherSettings {
  use24h: boolean;
  clocks: string[]; // preset IDs from WORLD_CLOCK_PRESETS
  weatherCity: {
    name: string;
    lat: number;
    lon: number;
    country: string;
  };
  tempUnit: 'C' | 'F';
}

export interface KairosPlannerState {
  version: number;
  locale: LocaleKey;
  theme: ThemePresetKey;
  weekStartsOn: WeekStartKey;
  calendarDensity: CalendarDensityKey;
  bannerMode: BannerModeKey;
  customBanners: Record<string, string>; // key: '0'..'11' -> dataURL
  userName: string;
  intention: string;
  categories: CategoryConfig[];
  items: PlannerItem[];
  postIts: CalendarPostItItem[];
  goldenNote: GoldenNoteState;
  holidaySettings: HolidaySettings;
  clockWeather: ClockWeatherSettings;
  habits: HabitItem[];
  inbox: InboxNote[];
  countdowns: CountdownEvent[];
  moodByDate: Record<string, DailyMoodKey>;
  boardSurface: BoardSurface;
  motionIntensity: MotionIntensity;
  visibleProjects: Record<string, boolean>;
  focus: FocusState;
  updatedAt?: string;
}

export const POSTIT_TONES: Array<{
  id: PostItToneKey;
  labelEs: string;
  labelEn: string;
  bg: string;
  strip: string;
  text: string;
  border: string;
  fold: string;
}> = [
  {
    id: 'gold-foil',
    labelEs: 'Oro Destello',
    labelEn: 'Gold Foil',
    bg: '#FFF6DE',
    strip: '#E5A93C',
    text: '#0B1E42',
    border: 'rgba(229, 169, 60, 0.52)',
    fold: '#EBD399',
  },
  {
    id: 'cream',
    labelEs: 'Crema Editorial',
    labelEn: 'Editorial Cream',
    bg: '#FAF7EE',
    strip: '#0B1E42',
    text: '#1C1B18',
    border: 'rgba(11, 30, 66, 0.16)',
    fold: '#E4DEC9',
  },
  {
    id: 'blue',
    labelEs: 'Azul Ruvanta',
    labelEn: 'Ruvanta Blue',
    bg: '#EDF3FF',
    strip: '#1554D6',
    text: '#0B1E42',
    border: 'rgba(21, 84, 214, 0.28)',
    fold: '#C8DAFC',
  },
  {
    id: 'navy',
    labelEs: 'Marino Ejecutivo',
    labelEn: 'Executive Navy',
    bg: '#0B1E42',
    strip: '#E5A93C',
    text: '#F6F4EC',
    border: 'rgba(229, 169, 60, 0.45)',
    fold: '#193569',
  },
  {
    id: 'ivory',
    labelEs: 'Marfil Seda',
    labelEn: 'Silk Ivory',
    bg: '#FFFFFF',
    strip: '#1C1B18',
    text: '#1C1B18',
    border: 'rgba(28, 27, 24, 0.14)',
    fold: '#E6E4DC',
  },
];

export const THEME_PRESETS: Array<{
  id: ThemePresetKey;
  labelEs: string;
  labelEn: string;
  previewBg: string;
  previewAccent: string;
  previewSecondary: string;
}> = [
  {
    id: 'editorial',
    labelEs: 'Crema Editorial',
    labelEn: 'Editorial Cream',
    previewBg: '#F6F4EC',
    previewAccent: '#1554D6',
    previewSecondary: '#0B1E42',
  },
  {
    id: 'midnight',
    labelEs: 'Nocturno Marino',
    labelEn: 'Midnight Navy',
    previewBg: '#0E192E',
    previewAccent: '#E5A93C',
    previewSecondary: '#1554D6',
  },
  {
    id: 'ivory',
    labelEs: 'Marfil Galería',
    labelEn: 'Gallery Ivory',
    previewBg: '#FAF9F5',
    previewAccent: '#1554D6',
    previewSecondary: '#1C1B18',
  },
  {
    id: 'terracotta',
    labelEs: 'Estudio Cálido',
    labelEn: 'Warm Atelier',
    previewBg: '#F4EDE2',
    previewAccent: '#B86A2A',
    previewSecondary: '#0B1E42',
  },
];

export const DEFAULT_CATEGORIES: CategoryConfig[] = [
  {
    id: 'Personal',
    labelEs: 'Personal',
    labelEn: 'Personal',
    dot: '#6E6A60',
    bg: 'rgba(28, 27, 24, 0.08)',
    text: '#423F38',
  },
  {
    id: 'Trabajo',
    labelEs: 'Trabajo',
    labelEn: 'Work',
    dot: '#1554D6',
    bg: 'rgba(21, 84, 214, 0.11)',
    text: '#1554D6',
  },
  {
    id: 'Estudio',
    labelEs: 'Estudio',
    labelEn: 'Study',
    dot: '#2E7D6B',
    bg: 'rgba(46, 125, 107, 0.13)',
    text: '#215E50',
  },
  {
    id: 'Clientes',
    labelEs: 'Proyectos',
    labelEn: 'Projects',
    dot: '#E5A93C',
    bg: 'rgba(229, 169, 60, 0.19)',
    text: '#9A6810',
  },
  {
    id: 'Salud',
    labelEs: 'Bienestar',
    labelEn: 'Wellness',
    dot: '#2F855A',
    bg: 'rgba(47, 133, 90, 0.13)',
    text: '#226644',
  },
  {
    id: 'GRN',
    labelEs: 'GRN',
    labelEn: 'GRN',
    dot: '#0B1E42',
    bg: 'rgba(11, 30, 66, 0.10)',
    text: '#0B1E42',
  },
];

// Keep `PROJECTS` export for compatibility with any helper
export const PROJECTS = DEFAULT_CATEGORIES;

export const CATEGORY_COLOR_SWATCHES = [
  { dot: '#1554D6', bg: 'rgba(21, 84, 214, 0.11)', text: '#1554D6' },
  { dot: '#0B1E42', bg: 'rgba(11, 30, 66, 0.11)', text: '#0B1E42' },
  { dot: '#E5A93C', bg: 'rgba(229, 169, 60, 0.20)', text: '#9A6810' },
  { dot: '#2E7D6B', bg: 'rgba(46, 125, 107, 0.13)', text: '#215E50' },
  { dot: '#B85D3B', bg: 'rgba(184, 93, 59, 0.13)', text: '#8C4124' },
  { dot: '#6D4C9E', bg: 'rgba(109, 76, 158, 0.13)', text: '#543680' },
];

export const BOARD_SURFACES: Array<{
  id: BoardSurface;
  labelEs: string;
  labelEn: string;
  swatch: string;
}> = [
  { id: 'cream', labelEs: 'Crema Editorial', labelEn: 'Editorial Cream', swatch: '#F6F4EC' },
  { id: 'grid', labelEs: 'Cuadrícula Técnica', labelEn: 'Technical Grid', swatch: '#DCE7FA' },
  { id: 'cork', labelEs: 'Corcho Clásico', labelEn: 'Classic Cork', swatch: '#C79A66' },
];

export const PAPER_COLORS: Array<{
  id: PaperColorKey;
  labelEs: string;
  labelEn: string;
  bg: string;
  text: string;
  border: string;
}> = [
  { id: 'white', labelEs: 'Blanco Puro', labelEn: 'Pure White', bg: '#FFFFFF', text: '#1C1B18', border: 'rgba(28,27,24,0.12)' },
  { id: 'cream', labelEs: 'Papel Crema', labelEn: 'Cream Paper', bg: '#FBF9F2', text: '#1C1B18', border: 'rgba(229,169,60,0.34)' },
  { id: 'gold', labelEs: 'Dorado Suave', labelEn: 'Soft Gold', bg: '#FFF6E1', text: '#1C1B18', border: 'rgba(229,169,60,0.52)' },
  { id: 'blue', labelEs: 'Azul Ruvanta', labelEn: 'Ruvanta Blue', bg: '#EEF4FF', text: '#0B1E42', border: 'rgba(21,84,214,0.28)' },
  { id: 'navy', labelEs: 'Marino Profundo', labelEn: 'Deep Navy', bg: '#0B1E42', text: '#F6F4EC', border: 'rgba(229,169,60,0.40)' },
];

export const DAY_TEMPLATES = [
  {
    id: 'tpl-study',
    emoji: '📚',
    titleEs: 'Día de Estudio',
    titleEn: 'Study Day',
    descEs: 'Lectura profunda, práctica activa y repaso final',
    descEn: 'Deep reading, active practice, and end-of-day review',
    items: [
      { titleEs: 'Bloque de lectura y apuntes clave', titleEn: 'Deep reading & key notes block', time: '09:00', project: 'Estudio', paperColor: 'cream' as PaperColorKey, priority: true },
      { titleEs: 'Práctica / ejercicios sin distracciones', titleEn: 'Distraction-free practice session', time: '11:30', project: 'Estudio', paperColor: 'blue' as PaperColorKey, priority: false },
      { titleEs: 'Repaso breve y preparar mañana', titleEn: 'Quick recap & prep tomorrow', time: '17:00', project: 'Estudio', paperColor: 'white' as PaperColorKey, priority: false },
    ],
  },
  {
    id: 'tpl-work',
    emoji: '✦',
    titleEs: 'Jornada Enfocada',
    titleEn: 'Focused Workday',
    descEs: '1 prioridad dorada, sincronización y cierre limpio',
    descEn: '1 golden priority, team sync, and clean wrap-up',
    items: [
      { titleEs: 'Entregable principal del día (Deep Work)', titleEn: 'Main deliverable of the day (Deep Work)', time: '09:00', project: 'Trabajo', paperColor: 'gold' as PaperColorKey, priority: true },
      { titleEs: 'Revisión de correos y acuerdos', titleEn: 'Inbox triage & follow-ups', time: '13:00', project: 'Trabajo', paperColor: 'white' as PaperColorKey, priority: false },
      { titleEs: 'Cierre de pendientes y agenda de mañana', titleEn: 'Close open loops & plan tomorrow', time: '17:30', project: 'Trabajo', paperColor: 'cream' as PaperColorKey, priority: false },
    ],
  },
  {
    id: 'tpl-weekend',
    emoji: '🌿',
    titleEs: 'Reset de Fin de Semana',
    titleEn: 'Weekend Reset',
    descEs: 'Orden del hogar, descanso consciente y planeación',
    descEn: 'Home reset, mindful recharge, and next-week prep',
    items: [
      { titleEs: 'Desayuno sin prisa y caminata', titleEn: 'Slow morning & mindful walk', time: '09:30', project: 'Salud', paperColor: 'cream' as PaperColorKey, priority: false },
      { titleEs: 'Orden de espacio y compras esenciales', titleEn: 'Tidy workspace & essential groceries', time: '12:00', project: 'Personal', paperColor: 'white' as PaperColorKey, priority: false },
      { titleEs: 'Revisar semana entrante en Kairos ✦', titleEn: 'Preview upcoming week in Kairos ✦', time: '18:00', project: 'Personal', paperColor: 'gold' as PaperColorKey, priority: true },
    ],
  },
  {
    id: 'tpl-travel',
    emoji: '✈️',
    titleEs: 'Checklist de Viaje',
    titleEn: 'Travel Prep',
    descEs: 'Documentos, equipaje, reservas y respaldos',
    descEn: 'Documents, packing, bookings, and offline backups',
    items: [
      { titleEs: 'Confirmar pases de abordar y hospedaje', titleEn: 'Confirm boarding passes & lodging', time: '10:00', project: 'Personal', paperColor: 'blue' as PaperColorKey, priority: true },
      { titleEs: 'Empacar cargadores, adaptadores y básicos', titleEn: 'Pack chargers, adapters & essentials', time: '15:00', project: 'Personal', paperColor: 'cream' as PaperColorKey, priority: false },
      { titleEs: 'Dejar mensajes de ausencia y respaldo offline', titleEn: 'Set out-of-office & offline backup', time: '18:00', project: 'Trabajo', paperColor: 'white' as PaperColorKey, priority: false },
    ],
  },
];

export const DAILY_MOODS: Array<{ id: DailyMoodKey; emoji: string; labelEs: string; labelEn: string }> = [
  { id: 'great', emoji: '✦', labelEs: 'En flujo', labelEn: 'In flow' },
  { id: 'good', emoji: '☀️', labelEs: 'Claro', labelEn: 'Clear' },
  { id: 'calm', emoji: '🌿', labelEs: 'Sereno', labelEn: 'Calm' },
  { id: 'busy', emoji: '⚡', labelEs: 'Intenso', labelEn: 'Busy' },
];

export const PREP_MINUTE_OPTIONS = [0, 5, 10, 15, 30];

export function buildDefaultVisibleProjects(categories: CategoryConfig[] = DEFAULT_CATEGORIES) {
  const map: Record<string, boolean> = {};
  for (const cat of categories) {
    map[cat.id] = true;
  }
  return map;
}

export const DEFAULT_VISIBLE_PROJECTS = buildDefaultVisibleProjects(DEFAULT_CATEGORIES);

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

export function getCategoryMeta(
  categoryId: string,
  categories: CategoryConfig[] = DEFAULT_CATEGORIES,
  locale: LocaleKey = 'es'
) {
  const found =
    categories.find((c) => c.id === categoryId) ||
    DEFAULT_CATEGORIES.find((c) => c.id === categoryId);

  if (found) {
    return {
      ...found,
      label: locale === 'en' ? found.labelEn : found.labelEs,
    };
  }
  return {
    id: categoryId || 'Personal',
    label: categoryId || (locale === 'en' ? 'Personal' : 'Personal'),
    labelEs: categoryId || 'Personal',
    labelEn: categoryId || 'Personal',
    dot: '#5C5950',
    bg: 'rgba(28, 27, 24, 0.08)',
    text: '#3F3D36',
  };
}

// Backwards-compatible alias
export function getProjectMeta(project: string, categories?: CategoryConfig[], locale: LocaleKey = 'es') {
  return getCategoryMeta(project, categories || DEFAULT_CATEGORIES, locale);
}

export function getPaperColorMeta(colorId: string) {
  return PAPER_COLORS.find((c) => c.id === colorId) || PAPER_COLORS[0];
}

export function detectMeetingPlatform(rawUrl = ''): MeetingPlatform {
  const url = String(rawUrl || '').trim().toLowerCase();
  if (!url) return 'none';
  if (url.includes('teams.microsoft.com') || url.includes('teams.live.com')) return 'teams';
  if (url.includes('meet.google.com')) return 'meet';
  if (url.includes('zoom.us') || url.includes('zoom.com') || url.includes('zoomgov.com')) return 'zoom';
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

export function computeHabitStreak(completedDates: string[]): number {
  const set = new Set(completedDates || []);
  let streak = 0;
  const today = new Date();
  // Count backwards from today (or yesterday if not checked yet today)
  let offset = set.has(toDateKey(today)) ? 0 : -1;
  while (true) {
    const key = offsetDateKey(offset, today);
    if (set.has(key)) {
      streak += 1;
      offset -= 1;
    } else {
      break;
    }
  }
  return streak;
}

export function daysUntilDate(targetDateIso: string): number {
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = targetDateIso.split('-').map(Number);
  const targetMid = new Date(y, m - 1, d).getTime();
  return Math.round((targetMid - todayMid) / (1000 * 60 * 60 * 24));
}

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
    project: String(partial.project || 'Personal'),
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

  const candidates = actionTitles.length > 0 ? actionTitles : lines.slice(0, 4);
  const unique = Array.from(new Set(candidates)).slice(0, 6);

  return unique.map((title, idx) =>
    createPlannerItem(
      {
        title,
        notes: `↳ ${sourceItem.title}`,
        date: sourceItem.date,
        time: '',
        project: sourceItem.project,
        paperColor: 'cream',
        pinnedForDay: false,
        completed: false,
        priority: idx === 0,
        boardX: Math.min(720, sourceItem.boardX + 34 + idx * 24),
        boardY: Math.min(480, sourceItem.boardY + 34 + idx * 26),
      },
      idx
    )
  );
}

export function createInitialPlannerState(locale: LocaleKey = 'es'): KairosPlannerState {
  const today = offsetDateKey(0);
  const tomorrow = offsetDateKey(1);
  const dayAfter = offsetDateKey(2);
  const yesterday = offsetDateKey(-1);
  const inFourDays = offsetDateKey(4);
  const inTwelveDays = offsetDateKey(12);
  const inThirtyDays = offsetDateKey(30);

  const seedItems: PlannerItem[] = [
    createPlannerItem(
      {
        id: 'item_seed_1',
        title:
          locale === 'en'
            ? 'Define top 3 intentions for this week'
            : 'Definir mis 3 prioridades clave de la semana',
        notes:
          locale === 'en'
            ? '- Block 1 hour of deep work\n- Confirm schedule with team\n- Protect evening rest'
            : '- Proteger 1 hora de enfoque sin interrupciones\n- Confirmar horarios clave\n- Cerrar pendientes antes de las 18:00',
        date: today,
        time: '09:30',
        project: 'Trabajo',
        paperColor: 'navy',
        pinnedForDay: true,
        completed: false,
        priority: true,
        meetingUrl: 'https://teams.microsoft.com/l/meetup-join/kairos-weekly-sync',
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
        title:
          locale === 'en'
            ? 'Project check-in call'
            : 'Sesión de revisión de proyecto',
        notes:
          locale === 'en'
            ? '- Share progress highlights\n- Align next milestone date\n- Send quick recap notes'
            : '- Compartir avances principales\n- Acordar fecha de entrega\n- Enviar minuta breve',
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
        title:
          locale === 'en'
            ? '25-minute reading & learning block'
            : 'Bloque de lectura y aprendizaje (25 min)',
        notes:
          locale === 'en'
            ? 'Take concise notes on key ideas to revisit on Sunday.'
            : 'Resumir las 3 ideas más útiles del capítulo.',
        date: today,
        time: '16:00',
        project: 'Estudio',
        paperColor: 'cream',
        pinnedForDay: false,
        completed: true,
        priority: false,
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
        title:
          locale === 'en'
            ? 'Workshop / study group call'
            : 'Llamada de seguimiento y taller',
        notes: '- Preparar dudas principales\n- Definir siguiente paso',
        date: tomorrow,
        time: '10:30',
        project: 'Estudio',
        paperColor: 'blue',
        pinnedForDay: true,
        completed: false,
        priority: true,
        meetingUrl: 'https://zoom.us/j/94827164501',
        prepMinutes: 15,
        boardX: 112,
        boardY: 274,
        zIndex: 2,
      },
      3
    ),
    createPlannerItem(
      {
        id: 'item_seed_5',
        title:
          locale === 'en'
            ? 'Walk & recharge outdoors (30 min)'
            : 'Caminata y pausa al aire libre (30 min)',
        notes: 'Sin teléfono durante media hora.',
        date: yesterday,
        time: '18:30',
        project: 'Salud',
        paperColor: 'cream',
        pinnedForDay: true,
        completed: true,
        priority: false,
        boardX: 416,
        boardY: 286,
        zIndex: 1,
      },
      4
    ),
    createPlannerItem(
      {
        id: 'item_seed_6',
        title:
          locale === 'en'
            ? 'Organize personal finances & errands'
            : 'Organizar finanzas personales y pendientes de casa',
        notes: 'Revisar presupuesto mensual y recordatorios.',
        date: dayAfter,
        time: '11:00',
        project: 'Personal',
        paperColor: 'white',
        pinnedForDay: true,
        completed: false,
        priority: false,
        boardX: 48,
        boardY: 36,
        zIndex: 1,
      },
      5
    ),
  ];

  const habits: HabitItem[] = [
    {
      id: 'hab_1',
      title: locale === 'en' ? 'Hydrate 2L water' : 'Hidratación 2L',
      icon: '💧',
      color: '#1554D6',
      completedDates: [offsetDateKey(-3), offsetDateKey(-2), offsetDateKey(-1), today],
    },
    {
      id: 'hab_2',
      title: locale === 'en' ? 'Move body 30m' : 'Movimiento 30 min',
      icon: '🌿',
      color: '#2E7D6B',
      completedDates: [offsetDateKey(-2), offsetDateKey(-1)],
    },
    {
      id: 'hab_3',
      title: locale === 'en' ? 'Read 20 minutes' : 'Leer 20 minutos',
      icon: '📖',
      color: '#E5A93C',
      completedDates: [offsetDateKey(-4), offsetDateKey(-3), offsetDateKey(-2), offsetDateKey(-1), today],
    },
    {
      id: 'hab_4',
      title: locale === 'en' ? 'Plan tomorrow night' : 'Planear mañana en 5 min',
      icon: '✦',
      color: '#0B1E42',
      completedDates: [offsetDateKey(-1)],
    },
  ];

  const inbox: InboxNote[] = [
    {
      id: 'inb_1',
      text:
        locale === 'en'
          ? 'Gift idea or book recommendation to pick up this weekend'
          : 'Libro o idea pendiente para revisar el fin de semana',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'inb_2',
      text:
        locale === 'en'
          ? 'Export my weekly plan to Apple/Google Calendar (.ics)'
          : 'Exportar mi agenda semanal a Apple o Google Calendar (.ics)',
      createdAt: new Date().toISOString(),
    },
  ];

  const countdowns: CountdownEvent[] = [
    {
      id: 'cnt_1',
      title: locale === 'en' ? 'Monthly Milestone' : 'Meta del Mes',
      targetDate: inFourDays,
      emoji: '✦',
      accent: '#E5A93C',
    },
    {
      id: 'cnt_2',
      title: locale === 'en' ? 'Personal Break / Trip' : 'Escapada / Descanso',
      targetDate: inTwelveDays,
      emoji: '✈️',
      accent: '#1554D6',
    },
    {
      id: 'cnt_3',
      title: locale === 'en' ? 'Next Big Project' : 'Siguiente Gran Entrega',
      targetDate: inThirtyDays,
      emoji: '🏛️',
      accent: '#0B1E42',
    },
  ];

  const postIts: CalendarPostItItem[] = [
    {
      id: 'postit_seed_1',
      date: today,
      text:
        locale === 'en'
          ? 'Review key priorities before 11:00 AM'
          : 'Revisar acuerdos clave antes de las 11:00 AM',
      tone: 'gold-foil',
      tilt: -1.1,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'postit_seed_2',
      date: tomorrow,
      text:
        locale === 'en'
          ? 'Confirm call links & prep notes'
          : 'Confirmar enlaces y minuta de mañana',
      tone: 'blue',
      tilt: 0.9,
      createdAt: new Date().toISOString(),
    },
  ];

  const goldenNote: GoldenNoteState = {
    title: locale === 'en' ? 'Golden Reminder ✦' : 'Nota Dorada ✦',
    content:
      locale === 'en'
        ? 'Keep what matters most always in sight — urgent reminders, key dates, or your core intention.'
        : 'Guarda aquí lo que nunca debes olvidar: recordatorios clave, fechas críticas o tu prioridad central.',
    reminders: [
      {
        id: 'grem_1',
        text: locale === 'en' ? 'Confirm important deadlines this week' : 'Confirmar entregas importantes esta semana',
        done: false,
      },
      {
        id: 'grem_2',
        text: locale === 'en' ? 'Protect 1 distraction-free focus block' : 'Proteger 1 bloque de enfoque sin interrupciones',
        done: false,
      },
    ],
    updatedAt: new Date().toISOString(),
  };

  const holidaySettings: HolidaySettings = {
    countries: ['MX'],
    includeObservances: true,
    includeLiturgical: true,
    includeSeasons: true,
    hemisphere: 'north',
  };

  const clockWeather: ClockWeatherSettings = {
    use24h: false,
    clocks: ['mx-cdmx', 'us-ny', 'es-mad'],
    weatherCity: {
      name: 'Ciudad de México',
      lat: 19.4326,
      lon: -99.1332,
      country: 'MX',
    },
    tempUnit: 'C',
  };

  const nowMs = Date.now();
  return {
    version: 4,
    locale,
    theme: 'editorial',
    weekStartsOn: 'mon',
    calendarDensity: 'editorial',
    bannerMode: 'artwork',
    customBanners: {},
    userName: '',
    intention:
      locale === 'en'
        ? 'Protect the right moment: calm focus, purposeful days, and zero noise.'
        : 'Proteger el momento oportuno: foco sereno, días con propósito y cero ruido.',
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    items: seedItems,
    postIts,
    goldenNote,
    holidaySettings,
    clockWeather,
    habits,
    inbox,
    countdowns,
    moodByDate: { [today]: 'great' },
    boardSurface: 'cream',
    motionIntensity: 'tactile',
    visibleProjects: buildDefaultVisibleProjects(DEFAULT_CATEGORIES),
    focus: {
      durationMinutes: 25,
      remainingSeconds: 25 * 60,
      isRunning: false,
      endsAt: null,
      activeItemId: 'item_seed_1',
      sessionNote:
        locale === 'en'
          ? 'Finish top priority cleanly before noon.'
          : 'Cerrar prioridad principal antes del mediodía.',
      soundEnabled: true,
      completedCount: 2,
      recentSessions: [
        {
          id: 'sess_seed_1',
          itemId: 'item_seed_3',
          itemTitle:
            locale === 'en'
              ? '25-minute reading & learning block'
              : 'Bloque de lectura y aprendizaje (25 min)',
          project: 'Estudio',
          durationMinutes: 25,
          completedAt: new Date(nowMs - 1000 * 60 * 95).toISOString(),
        },
        {
          id: 'sess_seed_2',
          itemId: 'item_seed_1',
          itemTitle:
            locale === 'en'
              ? 'Define top 3 intentions for this week'
              : 'Definir mis 3 prioridades clave de la semana',
          project: 'Trabajo',
          durationMinutes: 30,
          completedAt: new Date(nowMs - 1000 * 60 * 210).toISOString(),
        },
      ],
    },
  };
}

export function getPostItToneMeta(toneId: string) {
  return POSTIT_TONES.find((t) => t.id === toneId) || POSTIT_TONES[0];
}
