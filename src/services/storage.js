/**
 * Kairos ✦ | GRN RUVANTA® — Storage Adapter Layer
 * ---------------------------------------------------------------------------
 * Wraps `localStorage` around the unified `KairosPlannerState` defined in
 * `src/lib/planner.ts`, including seamless migration from legacy v1 state and
 * JSON export/import backup. Swap `localStorageAdapter` with a Firebase or
 * Supabase adapter without touching any React views.
 */

import {
  BOARD_SURFACES,
  DEFAULT_VISIBLE_PROJECTS,
  PAPER_COLORS,
  PROJECTS,
  createId,
  createInitialPlannerState,
  createPlannerItem,
  detectMeetingPlatform,
  toDateKey,
} from '../lib/planner';

const STORAGE_KEY_V2 = 'kairos_grn_ruvanta_state_v2';
const STORAGE_KEY_V1 = 'kairos_grn_ruvanta_state_v1';

export {
  BOARD_SURFACES,
  DEFAULT_VISIBLE_PROJECTS,
  PAPER_COLORS,
  PROJECTS,
  createId,
  toDateKey,
};

function mapLegacyTagToProject(tag) {
  switch (tag) {
    case 'Estrategia':
      return 'GRN';
    case 'Diseño':
      return 'Clientes';
    case 'Profundo':
      return 'Estudio';
    case 'Personal':
      return 'Personal';
    default:
      return 'Trabajo';
  }
}

/**
 * Migrates legacy v1 `{ tasks, notes, pomodoro }` records into unified v2 `items[]`.
 */
function migrateV1State(legacy) {
  const base = createInitialPlannerState();
  const migratedItems = [];
  const pinnedDates = new Set();

  if (Array.isArray(legacy.tasks)) {
    legacy.tasks.forEach((task, idx) => {
      const date = task.date || toDateKey(new Date());
      const shouldPin = task.priority === 'high' && !pinnedDates.has(date);
      if (shouldPin) pinnedDates.add(date);

      migratedItems.push(
        createPlannerItem(
          {
            id: task.id || createId('item'),
            title: task.title || 'Tarea migrada',
            notes: task.notes || '',
            date,
            time: '',
            project: mapLegacyTagToProject(task.tag),
            paperColor: task.priority === 'high' ? 'gold' : 'white',
            pinnedForDay: shouldPin,
            completed: Boolean(task.completed),
            priority: task.priority === 'high',
            estimatedPomodoros: task.estimatedPomodoros || 2,
            completedPomodoros: task.completedPomodoros || 0,
            createdAt: task.createdAt,
          },
          idx
        )
      );
    });
  }

  if (Array.isArray(legacy.notes)) {
    legacy.notes.forEach((note, idx) => {
      migratedItems.push(
        createPlannerItem(
          {
            id: note.id || createId('item'),
            title: note.title || 'Nota de tablero',
            notes: note.content || '',
            date: toDateKey(new Date()),
            time: '',
            project: 'GRN',
            paperColor: note.color || 'cream',
            pinnedForDay: false,
            completed: false,
            priority: Boolean(note.pinned),
            boardX: typeof note.x === 'number' ? note.x : 36 + idx * 40,
            boardY: typeof note.y === 'number' ? note.y : 36 + idx * 40,
            zIndex: note.zIndex || idx + 1,
          },
          migratedItems.length
        )
      );
    });
  }

  return {
    ...base,
    intention: legacy.intention || base.intention,
    items: migratedItems.length > 0 ? migratedItems : base.items,
    boardSurface: legacy.boardSurface || base.boardSurface,
    focus: {
      ...base.focus,
      durationMinutes: legacy.pomodoro?.focusMinutes || 25,
      remainingSeconds: (legacy.pomodoro?.focusMinutes || 25) * 60,
      activeItemId: legacy.pomodoro?.activeTaskId || migratedItems[0]?.id || null,
      sessionNote: legacy.pomodoro?.sessionNote || base.focus.sessionNote,
      soundEnabled: legacy.pomodoro?.soundEnabled !== false,
      completedCount: legacy.pomodoro?.completedSessions || 0,
    },
  };
}

function normalizeState(raw) {
  const fallback = createInitialPlannerState();
  if (!raw || typeof raw !== 'object') return fallback;

  // Support importing either v2 or legacy v1 payloads
  if (!Array.isArray(raw.items) && (Array.isArray(raw.tasks) || Array.isArray(raw.notes))) {
    return migrateV1State(raw);
  }

  const normalizedItems = Array.isArray(raw.items)
    ? raw.items.map((item, idx) => {
        const clean = createPlannerItem(item, idx);
        return {
          ...clean,
          meetingPlatform: detectMeetingPlatform(clean.meetingUrl),
        };
      })
    : fallback.items;

  // Enforce max 1 pinned item per ISO date during load/import
  const seenPinnedDates = new Set();
  const sanitizedItems = normalizedItems.map((item) => {
    if (!item.pinnedForDay) return item;
    if (seenPinnedDates.has(item.date)) {
      return { ...item, pinnedForDay: false };
    }
    seenPinnedDates.add(item.date);
    return item;
  });

  const focusRaw = raw.focus || {};
  const durationMinutes = Math.max(1, Math.min(60, Number(focusRaw.durationMinutes) || 25));

  return {
    ...fallback,
    ...raw,
    version: 2,
    items: sanitizedItems,
    boardSurface: ['cream', 'grid', 'cork'].includes(raw.boardSurface)
      ? raw.boardSurface
      : fallback.boardSurface,
    motionIntensity: ['soft', 'tactile', 'reduced'].includes(raw.motionIntensity)
      ? raw.motionIntensity
      : fallback.motionIntensity,
    visibleProjects: {
      ...DEFAULT_VISIBLE_PROJECTS,
      ...(raw.visibleProjects || {}),
    },
    focus: {
      ...fallback.focus,
      ...focusRaw,
      durationMinutes,
      remainingSeconds:
        typeof focusRaw.remainingSeconds === 'number'
          ? Math.max(0, Math.min(durationMinutes * 60, Math.floor(focusRaw.remainingSeconds)))
          : durationMinutes * 60,
      isRunning: Boolean(focusRaw.isRunning),
      endsAt: typeof focusRaw.endsAt === 'number' ? focusRaw.endsAt : null,
      recentSessions: Array.isArray(focusRaw.recentSessions)
        ? focusRaw.recentSessions.slice(0, 3)
        : fallback.focus.recentSessions,
    },
  };
}

const localStorageAdapter = {
  name: 'localStorage',

  read() {
    try {
      const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) return JSON.parse(rawV2);

      const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) return migrateV1State(JSON.parse(rawV1));

      return null;
    } catch (error) {
      console.warn('[Kairos Storage] Failed reading localStorage:', error);
      return null;
    }
  },

  write(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('[Kairos Storage] Failed writing localStorage:', error);
      return false;
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY_V2);
      return true;
    } catch (error) {
      console.warn('[Kairos Storage] Failed clearing localStorage:', error);
      return false;
    }
  },
};

export const storageService = {
  adapterName: localStorageAdapter.name,

  loadState() {
    const saved = localStorageAdapter.read();
    const state = saved ? normalizeState(saved) : createInitialPlannerState();
    localStorageAdapter.write(state);
    return state;
  },

  saveState(state) {
    return localStorageAdapter.write({
      ...state,
      updatedAt: new Date().toISOString(),
    });
  },

  resetState() {
    localStorageAdapter.clear();
    const fresh = createInitialPlannerState();
    localStorageAdapter.write(fresh);
    return fresh;
  },

  exportBackup(state) {
    return JSON.stringify(
      {
        brand: 'Kairos ✦ | GRN RUVANTA®',
        schemaVersion: 2,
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
    if (
      !payload ||
      (!Array.isArray(payload.items) && !Array.isArray(payload.tasks))
    ) {
      throw new Error('Formato de respaldo Kairos inválido.');
    }
    const normalized = normalizeState(payload);
    localStorageAdapter.write(normalized);
    return normalized;
  },
};
