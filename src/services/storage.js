/**
 * Kairos ✦ | GRN RUVANTA® — Isolated Storage Service
 * ---------------------------------------------------------------------------
 * Currently backed by browser `localStorage`.
 * All views and hooks read/write exclusively through this module so you can
 * later swap `localStorageAdapter` for a Firebase Firestore or Supabase
 * adapter without modifying UI components.
 *
 * Future Cloud Adapter Contract:
 *   - loadState(userId?): Promise<KairosState> | KairosState
 *   - saveState(state, userId?): Promise<void> | void
 *   - clearState(userId?): Promise<void> | void
 */

const STORAGE_KEY = 'kairos_grn_ruvanta_state_v1';

export const TASK_TAGS = [
  { id: 'Estrategia', label: 'Estrategia', bg: 'rgba(21, 84, 214, 0.10)', text: '#1554D6' },
  { id: 'Profundo', label: 'Profundo', bg: 'rgba(11, 30, 66, 0.10)', text: '#0B1E42' },
  { id: 'Diseño', label: 'Diseño', bg: 'rgba(229, 169, 60, 0.18)', text: '#9A6810' },
  { id: 'Reunión', label: 'Reunión', bg: 'rgba(28, 27, 24, 0.08)', text: '#3F3D36' },
  { id: 'Personal', label: 'Personal', bg: 'rgba(46, 125, 91, 0.12)', text: '#1F6246' },
];

export const BOARD_SURFACES = [
  {
    id: 'cream',
    label: 'Crema Editorial',
    description: 'Papel algodón #F6F4EC',
  },
  {
    id: 'grid',
    label: 'Cuadrícula Técnica',
    description: 'Retícula arquitectónica',
  },
  {
    id: 'cork',
    label: 'Corcho Clásico',
    description: 'Tablero táctil de estudio',
  },
];

export const NOTE_COLORS = [
  { id: 'white', label: 'Blanco Puro', bg: '#FFFFFF', text: '#1C1B18', border: 'rgba(28,27,24,0.12)' },
  { id: 'cream', label: 'Papel Crema', bg: '#FBF9F2', text: '#1C1B18', border: 'rgba(229,169,60,0.34)' },
  { id: 'gold', label: 'Dorado Suave', bg: '#FFF6E1', text: '#1C1B18', border: 'rgba(229,169,60,0.52)' },
  { id: 'blue', label: 'Azul Ruvanta', bg: '#EEF4FF', text: '#0B1E42', border: 'rgba(21,84,214,0.28)' },
  { id: 'navy', label: 'Marino Profundo', bg: '#0B1E42', text: '#F6F4EC', border: 'rgba(229,169,60,0.38)' },
];

/**
 * Format a Date object as local YYYY-MM-DD string.
 */
export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Shift a date by `offsetDays` from today and return YYYY-MM-DD.
 */
function offsetDateKey(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toDateKey(d);
}

/**
 * Generate a lightweight unique ID (UUID v4 fallback safe for all browsers).
 */
export function createId(prefix = 'k') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Build curated editorial seed data anchored to the user's current week/month.
 */
export function createInitialState() {
  const today = offsetDateKey(0);
  const tomorrow = offsetDateKey(1);
  const dayAfter = offsetDateKey(2);
  const yesterday = offsetDateKey(-1);
  const nextWeek = offsetDateKey(4);

  const firstTaskId = 'task_seed_1';

  return {
    version: 1,
    intention: 'Diseñar días con foco sereno, menos ruido y decisiones deliberadas.',
    tasks: [
      {
        id: firstTaskId,
        title: 'Definir prioridades editoriales del trimestre',
        date: today,
        completed: false,
        priority: 'high',
        tag: 'Estrategia',
        estimatedPomodoros: 3,
        completedPomodoros: 1,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task_seed_2',
        title: 'Revisión tipográfica y sistema visual GRN Ruvanta',
        date: today,
        completed: false,
        priority: 'high',
        tag: 'Diseño',
        estimatedPomodoros: 2,
        completedPomodoros: 0,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task_seed_3',
        title: 'Bloque de lectura profunda sin notificaciones (25m)',
        date: today,
        completed: true,
        priority: 'normal',
        tag: 'Profundo',
        estimatedPomodoros: 1,
        completedPomodoros: 1,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task_seed_4',
        title: 'Sincronización creativa con equipo de marca',
        date: tomorrow,
        completed: false,
        priority: 'normal',
        tag: 'Reunión',
        estimatedPomodoros: 1,
        completedPomodoros: 0,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task_seed_5',
        title: 'Arquitectura de datos para sincronización en nube',
        date: tomorrow,
        completed: false,
        priority: 'high',
        tag: 'Profundo',
        estimatedPomodoros: 4,
        completedPomodoros: 0,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task_seed_6',
        title: 'Cierre de hitos semanales y auditoría de calendario',
        date: dayAfter,
        completed: false,
        priority: 'normal',
        tag: 'Estrategia',
        estimatedPomodoros: 2,
        completedPomodoros: 0,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task_seed_7',
        title: 'Caminata consciente de 30 min al atardecer',
        date: yesterday,
        completed: true,
        priority: 'normal',
        tag: 'Personal',
        estimatedPomodoros: 1,
        completedPomodoros: 1,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task_seed_8',
        title: 'Preparar prototipo interactivo de presentación',
        date: nextWeek,
        completed: false,
        priority: 'high',
        tag: 'Diseño',
        estimatedPomodoros: 3,
        completedPomodoros: 0,
        createdAt: new Date().toISOString(),
      },
    ],
    notes: [
      {
        id: 'note_seed_1',
        title: 'Principio Kairos ✦',
        content:
          'No se trata de llenar cada hora, sino de proteger el momento oportuno para el trabajo que realmente importa.',
        x: 36,
        y: 36,
        color: 'navy',
        tag: 'Manifiesto',
        pinned: true,
        zIndex: 3,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'note_seed_2',
        title: 'Ritual de inicio (09:00)',
        content:
          '1. Elegir 2 prioridades doradas ✦\n2. Cerrar pestañas secundarias\n3. Iniciar primer bloque Pomodoro 25:00.',
        x: 320,
        y: 52,
        color: 'gold',
        tag: 'Hábito',
        pinned: false,
        zIndex: 2,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'note_seed_3',
        title: 'Notas de arquitectura',
        content:
          'Capa services/storage.js lista para migrar de localStorage a Firebase Firestore o Supabase Auth + Postgres.',
        x: 164,
        y: 256,
        color: 'white',
        tag: 'Sistema',
        pinned: false,
        zIndex: 1,
        updatedAt: new Date().toISOString(),
      },
    ],
    boardSurface: 'cream',
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      completedSessions: 2,
      activeTaskId: firstTaskId,
      sessionNote: 'Entregar borrador limpio antes de las 12:30.',
      soundEnabled: true,
    },
  };
}

/**
 * LocalStorage persistence adapter (isolated for effortless cloud migration).
 */
const localStorageAdapter = {
  read() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch (error) {
      console.warn('[Kairos Storage] Could not read localStorage:', error);
      return null;
    }
  },

  write(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('[Kairos Storage] Could not write localStorage:', error);
      return false;
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (error) {
      console.warn('[Kairos Storage] Could not clear localStorage:', error);
      return false;
    }
  },
};

/**
 * Public storage service facade consumed by App.jsx.
 * Replace `adapter` with a Firebase/Supabase client when adding cloud sync.
 */
export const storageService = {
  adapterName: 'localStorage',

  loadState() {
    const fallback = createInitialState();
    const saved = localStorageAdapter.read();
    if (!saved) {
      localStorageAdapter.write(fallback);
      return fallback;
    }

    return {
      ...fallback,
      ...saved,
      tasks: Array.isArray(saved.tasks) ? saved.tasks : fallback.tasks,
      notes: Array.isArray(saved.notes) ? saved.notes : fallback.notes,
      pomodoro: {
        ...fallback.pomodoro,
        ...(saved.pomodoro || {}),
      },
    };
  },

  saveState(state) {
    return localStorageAdapter.write({
      ...state,
      updatedAt: new Date().toISOString(),
    });
  },

  resetState() {
    localStorageAdapter.clear();
    const fresh = createInitialState();
    localStorageAdapter.write(fresh);
    return fresh;
  },

  exportBackup(state) {
    return JSON.stringify(
      {
        brand: 'Kairos ✦ | GRN RUVANTA®',
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  },

  importBackup(jsonText) {
    const parsed = JSON.parse(jsonText);
    const payload = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!payload || !Array.isArray(payload.tasks) || !Array.isArray(payload.notes)) {
      throw new Error('Formato de respaldo Kairos inválido.');
    }
    const merged = {
      ...createInitialState(),
      ...payload,
      pomodoro: {
        ...createInitialState().pomodoro,
        ...(payload.pomodoro || {}),
      },
    };
    localStorageAdapter.write(merged);
    return merged;
  },
};
