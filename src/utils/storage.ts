import type { AppSettings, DailyStats, DeskWellData, Reminder, ReminderEvent, Session } from '../types';
import { getLocalDateKey } from './time';

export const SCHEMA_VERSION = 2;
const STORAGE_KEY = 'deskwell_app_data';

export function createDefaultSettings(): AppSettings {
  return {
    language: 'en',
    useBengaliNumerals: true,
    theme: 'system',
    sound: 'chime',
    soundVolume: 0.55,
    soundMuted: false,
    idleThresholdMinutes: 5,
    workingHours: {
      enabled: true,
      start: '09:00',
      end: '18:00',
    },
    dailyScreenLimitHours: 8,
    screenLimitEnabled: true,
    glassSizeMl: 250,
    dailyGoals: {
      water: 8,
      stand: 8,
      eye: 12,
      stretch: 4,
    },
    dnd: {
      enabled: false,
      untilTs: null,
    },
    onboardingCompleted: false,
    isPaused: false,
  };
}

export function createDefaultReminders(now: number = Date.now()): Reminder[] {
  return [
    {
      id: 'rem-stand',
      type: 'stand',
      enabled: true,
      intervalMinutes: 45,
      snoozeMinutes: 5,
      breakDurationSeconds: 120,
      dailyGoal: 8,
      lastFiredAt: now,
      snoozedUntil: null,
      sound: 'chime',
      custom: false,
      emoji: '🧍',
      name: 'Stand up and move',
      nameBn: 'উঠে দাঁড়ান ও হাঁটুন',
    },
    {
      id: 'rem-water',
      type: 'water',
      enabled: true,
      intervalMinutes: 60,
      snoozeMinutes: 10,
      breakDurationSeconds: 30,
      dailyGoal: 8,
      lastFiredAt: now,
      snoozedUntil: null,
      sound: 'soft',
      custom: false,
      emoji: '💧',
      name: 'Drink water',
      nameBn: 'পানি পান করুন',
    },
    {
      id: 'rem-eye',
      type: 'eye',
      enabled: true,
      intervalMinutes: 20,
      snoozeMinutes: 5,
      breakDurationSeconds: 20,
      dailyGoal: 12,
      lastFiredAt: now,
      snoozedUntil: null,
      sound: 'bell',
      custom: false,
      emoji: '👀',
      name: 'Eye rest (20-20-20)',
      nameBn: 'চোখের বিশ্রাম (২০-২০-২০)',
    },
    {
      id: 'rem-stretch',
      type: 'stretch',
      enabled: true,
      intervalMinutes: 90,
      snoozeMinutes: 10,
      breakDurationSeconds: 120,
      dailyGoal: 4,
      lastFiredAt: now,
      snoozedUntil: null,
      sound: 'chime',
      custom: false,
      emoji: '🤸',
      name: 'Stretch break',
      nameBn: 'স্ট্রেচ বিরতি',
    },
  ];
}

export function createEmptyDailyStats(date: string): DailyStats {
  return {
    date,
    activeSeconds: 0,
    idleSeconds: 0,
    breakSeconds: 0,
    waterCount: 0,
    standCount: 0,
    eyeBreakCount: 0,
    stretchCount: 0,
    score: 100,
  };
}

export function createInitialData(now: number = Date.now()): DeskWellData {
  const today = getLocalDateKey(now);
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: createDefaultSettings(),
    reminders: createDefaultReminders(now),
    events: [],
    sessions: [],
    dailyStats: {
      [today]: createEmptyDailyStats(today),
    },
    lastTickTs: now,
  };
}

/**
 * Migrates older stored payloads safely up to SCHEMA_VERSION.
 * Structured as a pure function so it works with Electron/Tauri storage backends too.
 */
export function migrateData(raw: unknown): DeskWellData {
  const now = Date.now();
  const base = createInitialData(now);

  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const parsed = raw as Partial<DeskWellData> & { schemaVersion?: number };
  const version = typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1;

  // Deep merge settings to guarantee new fields always exist
  const rawSettings = (parsed.settings ?? {}) as Partial<AppSettings>;
  const settings: AppSettings = {
    ...base.settings,
    ...rawSettings,
    workingHours: {
      ...base.settings.workingHours,
      ...(rawSettings.workingHours ?? {}),
    },
    dailyGoals: {
      ...base.settings.dailyGoals,
      ...(rawSettings.dailyGoals ?? {}),
    },
    dnd: {
      ...base.settings.dnd,
      ...(rawSettings.dnd ?? {}),
    },
  };

  // Clear expired DND automatically on migration/load
  if (settings.dnd.enabled && settings.dnd.untilTs && settings.dnd.untilTs <= now) {
    settings.dnd = { enabled: false, untilTs: null };
  }

  // Merge reminders cleanly
  let reminders: Reminder[] = Array.isArray(parsed.reminders) && parsed.reminders.length > 0
    ? parsed.reminders.map((r) => ({
        ...r,
        lastFiredAt: typeof r.lastFiredAt === 'number' ? r.lastFiredAt : now,
        snoozedUntil: typeof r.snoozedUntil === 'number' ? r.snoozedUntil : null,
        sound: r.sound ?? settings.sound,
        breakDurationSeconds:
          typeof r.breakDurationSeconds === 'number'
            ? r.breakDurationSeconds
            : r.type === 'eye'
              ? 20
              : r.type === 'water'
                ? 30
                : 120,
      }))
    : createDefaultReminders(now);

  // v1 -> v2 migration: ensure built-in reminder IDs have Bengali labels and valid types
  if (version < 2) {
    const defaultsById = new Map(createDefaultReminders(now).map((d) => [d.id, d]));
    reminders = reminders.map((r) => {
      const def = defaultsById.get(r.id);
      if (def && !r.custom) {
        return { ...r, nameBn: r.nameBn ?? def.nameBn };
      }
      return r;
    });
  }

  const events: ReminderEvent[] = Array.isArray(parsed.events) ? parsed.events : [];
  const sessions: Session[] = Array.isArray(parsed.sessions) ? parsed.sessions : [];
  const rawStats = (parsed.dailyStats && typeof parsed.dailyStats === 'object') ? parsed.dailyStats : {};
  const dailyStats: Record<string, DailyStats> = {};

  for (const [k, v] of Object.entries(rawStats)) {
    if (v && typeof v === 'object') {
      dailyStats[k] = {
        ...createEmptyDailyStats(k),
        ...v,
        date: k,
      };
    }
  }

  const today = getLocalDateKey(now);
  if (!dailyStats[today]) {
    dailyStats[today] = createEmptyDailyStats(today);
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    settings,
    reminders,
    events,
    sessions,
    dailyStats,
    lastTickTs: typeof parsed.lastTickTs === 'number' ? parsed.lastTickTs : now,
  };
}

/**
 * Storage adapter interface. Swap this object to integrate Electron electron-store
 * or Tauri plugin-store without modifying application hooks or components.
 */
export interface StorageAdapter {
  load(): DeskWellData;
  save(data: DeskWellData): void;
  clear(): void;
}

export const localStorageAdapter: StorageAdapter = {
  load(): DeskWellData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialData();
      const parsed = JSON.parse(raw);
      return migrateData(parsed);
    } catch {
      return createInitialData();
    }
  },
  save(data: DeskWellData): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },
  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};

export function exportDataAsJSON(data: DeskWellData): string {
  return JSON.stringify(
    {
      ...data,
      exportedAt: new Date().toISOString(),
      app: 'DeskWell',
    },
    null,
    2
  );
}

export function exportDataAsCSV(data: DeskWellData): string {
  const headers = [
    'date',
    'active_minutes',
    'idle_minutes',
    'break_minutes',
    'water_glasses',
    'stand_ups',
    'eye_breaks',
    'stretch_breaks',
    'health_score',
  ];

  const rows = Object.values(data.dailyStats)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((s) =>
      [
        s.date,
        Math.round(s.activeSeconds / 60),
        Math.round(s.idleSeconds / 60),
        Math.round(s.breakSeconds / 60),
        s.waterCount,
        s.standCount,
        s.eyeBreakCount,
        s.stretchCount,
        s.score,
      ].join(',')
    );

  return [headers.join(','), ...rows].join('\n');
}

export function parseImportedJSON(jsonText: string): DeskWellData {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup format');
  }
  return migrateData(parsed);
}

export function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
