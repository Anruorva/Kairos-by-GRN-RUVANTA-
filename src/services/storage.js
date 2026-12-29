/**
 * Kairos ✦ | GRN RUVANTA® — Storage Adapter Layer (v3)
 * ---------------------------------------------------------------------------
 * Seamless localStorage persistence with automatic migration from v1/v2 state
 * and full JSON export/import backup. Isolated for future Firebase / Supabase
 * or Microsoft Graph / Google Calendar sync.
 */

import {
  BOARD_SURFACES,
  DEFAULT_CATEGORIES,
  DEFAULT_VISIBLE_PROJECTS,
  PAPER_COLORS,
  PROJECTS,
  buildDefaultVisibleProjects,
  createId,
  createInitialPlannerState,
  createPlannerItem,
  detectMeetingPlatform,
  toDateKey,
} from '../lib/planner';

const STORAGE_KEY_V3 = 'kairos_grn_ruvanta_state_v3';
const STORAGE_KEY_V2 = 'kairos_grn_ruvanta_state_v2';
const STORAGE_KEY_V1 = 'kairos_grn_ruvanta_state_v1';

export {
  BOARD_SURFACES,
  DEFAULT_CATEGORIES,
  DEFAULT_VISIBLE_PROJECTS,
  PAPER_COLORS,
  PROJECTS,
  createId,
  toDateKey,
};

function detectBrowserLocale() {
  try {
    const lang = (navigator.language || 'es').toLowerCase();
    return lang.startsWith('en') ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

function normalizeState(raw) {
  const defaultLocale = raw?.locale === 'en' || raw?.locale === 'es' ? raw.locale : detectBrowserLocale();
  const fallback = createInitialPlannerState(defaultLocale);
  if (!raw || typeof raw !== 'object') return fallback;

  // Migrate v1 `{ tasks, notes }` if imported
  let rawItems = Array.isArray(raw.items) ? raw.items : null;
  if (!rawItems && (Array.isArray(raw.tasks) || Array.isArray(raw.notes))) {
    rawItems = [
      ...(Array.isArray(raw.tasks)
        ? raw.tasks.map((t, idx) =>
            createPlannerItem(
              {
                id: t.id,
                title: t.title,
                date: t.date,
                completed: t.completed,
                priority: t.priority === 'high',
                project: 'Trabajo',
              },
              idx
            )
          )
        : []),
      ...(Array.isArray(raw.notes)
        ? raw.notes.map((n, idx) =>
            createPlannerItem(
              {
                id: n.id,
                title: n.title,
                notes: n.content,
                paperColor: n.color,
                boardX: n.x,
                boardY: n.y,
                project: 'Personal',
              },
              idx + 10
            )
          )
        : []),
    ];
  }

  const normalizedItems = Array.isArray(rawItems)
    ? rawItems.map((item, idx) => {
        const clean = createPlannerItem(item, idx);
        return {
          ...clean,
          meetingPlatform: detectMeetingPlatform(clean.meetingUrl),
        };
      })
    : fallback.items;

  // Enforce max 1 pinned item per ISO date
  const seenPinnedDates = new Set();
  const sanitizedItems = normalizedItems.map((item) => {
    if (!item.pinnedForDay) return item;
    if (seenPinnedDates.has(item.date)) return { ...item, pinnedForDay: false };
    seenPinnedDates.add(item.date);
    return item;
  });

  const categories =
    Array.isArray(raw.categories) && raw.categories.length > 0
      ? raw.categories
      : fallback.categories;

  const focusRaw = raw.focus || {};
  const durationMinutes = Math.max(1, Math.min(60, Number(focusRaw.durationMinutes) || 25));

  return {
    ...fallback,
    ...raw,
    version: 4,
    locale: raw.locale === 'en' ? 'en' : 'es',
    theme: ['editorial', 'midnight', 'ivory', 'terracotta'].includes(raw.theme)
      ? raw.theme
      : fallback.theme,
    weekStartsOn: raw.weekStartsOn === 'sun' ? 'sun' : 'mon',
    calendarDensity: raw.calendarDensity === 'compact' ? 'compact' : 'editorial',
    bannerMode: raw.bannerMode === 'minimal' ? 'minimal' : 'artwork',
    customBanners:
      raw.customBanners && typeof raw.customBanners === 'object' ? raw.customBanners : {},
    userName: typeof raw.userName === 'string' ? raw.userName : '',
    categories,
    items: sanitizedItems,
    postIts: Array.isArray(raw.postIts) ? raw.postIts : fallback.postIts,
    goldenNote:
      raw.goldenNote && typeof raw.goldenNote === 'object'
        ? {
            ...fallback.goldenNote,
            ...raw.goldenNote,
            reminders: Array.isArray(raw.goldenNote.reminders)
              ? raw.goldenNote.reminders
              : fallback.goldenNote.reminders,
          }
        : fallback.goldenNote,
    holidaySettings:
      raw.holidaySettings && typeof raw.holidaySettings === 'object'
        ? {
            ...fallback.holidaySettings,
            ...raw.holidaySettings,
            countries:
              Array.isArray(raw.holidaySettings.countries) && raw.holidaySettings.countries.length > 0
                ? raw.holidaySettings.countries
                : fallback.holidaySettings.countries,
          }
        : fallback.holidaySettings,
    clockWeather:
      raw.clockWeather && typeof raw.clockWeather === 'object'
        ? {
            ...fallback.clockWeather,
            ...raw.clockWeather,
            clocks: Array.isArray(raw.clockWeather.clocks)
              ? raw.clockWeather.clocks
              : fallback.clockWeather.clocks,
            weatherCity:
              raw.clockWeather.weatherCity && typeof raw.clockWeather.weatherCity === 'object'
                ? raw.clockWeather.weatherCity
                : fallback.clockWeather.weatherCity,
          }
        : fallback.clockWeather,
    habits: Array.isArray(raw.habits) ? raw.habits : fallback.habits,
    inbox: Array.isArray(raw.inbox) ? raw.inbox : fallback.inbox,
    countdowns: Array.isArray(raw.countdowns) ? raw.countdowns : fallback.countdowns,
    moodByDate: raw.moodByDate && typeof raw.moodByDate === 'object' ? raw.moodByDate : fallback.moodByDate,
    boardSurface: ['cream', 'grid', 'cork'].includes(raw.boardSurface)
      ? raw.boardSurface
      : fallback.boardSurface,
    motionIntensity: ['soft', 'tactile', 'reduced'].includes(raw.motionIntensity)
      ? raw.motionIntensity
      : fallback.motionIntensity,
    visibleProjects: {
      ...buildDefaultVisibleProjects(categories),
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
      const rawV3 = window.localStorage.getItem(STORAGE_KEY_V3);
      if (rawV3) return JSON.parse(rawV3);

      const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) return JSON.parse(rawV2);

      const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) return JSON.parse(rawV1);

      return null;
    } catch (error) {
      console.warn('[Kairos Storage] Failed reading localStorage:', error);
      return null;
    }
  },

  write(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('[Kairos Storage] Failed writing localStorage:', error);
      return false;
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY_V3);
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
    const state = saved
      ? normalizeState(saved)
      : createInitialPlannerState(detectBrowserLocale());
    localStorageAdapter.write(state);
    return state;
  },

  saveState(state) {
    return localStorageAdapter.write({
      ...state,
      updatedAt: new Date().toISOString(),
    });
  },

  resetState(locale = 'es') {
    localStorageAdapter.clear();
    const fresh = createInitialPlannerState(locale);
    localStorageAdapter.write(fresh);
    return fresh;
  },

  exportBackup(state) {
    return JSON.stringify(
      {
        brand: 'Kairos ✦ | GRN RUVANTA®',
        schemaVersion: 3,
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
    if (!payload || (!Array.isArray(payload.items) && !Array.isArray(payload.tasks))) {
      throw new Error('Invalid Kairos backup format.');
    }
    const normalized = normalizeState(payload);
    localStorageAdapter.write(normalized);
    return normalized;
  },
};
