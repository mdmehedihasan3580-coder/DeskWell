import type {
  AppCategory,
  AppSettings,
  AppUsageSession,
  DailyStats,
  DeskWellData,
  Reminder,
  ReminderEvent,
  Session,
  SessionTag,
} from '../types';
import { getLocalDateKey } from './time';

export const SCHEMA_VERSION = 3;
export const MAX_SESSION_TAGS = 500;
export const MAX_STORED_APP_ICONS = 100;
export const MAX_EVENTS = 1500;
const STORAGE_KEY = 'deskwell_app_data';

export function capEvents(
  events: ReminderEvent[],
  maxCount: number = MAX_EVENTS
): ReminderEvent[] {
  if (events.length <= maxCount) return events;
  return events.slice(-maxCount);
}

export function capAppIconsRecord(
  icons: Record<string, string>,
  maxCount: number = MAX_STORED_APP_ICONS
): Record<string, string> {
  const entries = Object.entries(icons).filter(
    ([, v]) => typeof v === 'string' && v.startsWith('data:image/')
  );
  if (entries.length <= maxCount) return Object.fromEntries(entries);
  return Object.fromEntries(entries.slice(-maxCount));
}

export function capSessionTags(
  tags: SessionTag[],
  maxCount: number = MAX_SESSION_TAGS
): SessionTag[] {
  if (tags.length <= maxCount) return tags;
  return [...tags].sort((a, b) => a.startTs - b.startTs).slice(-maxCount);
}

export function createDefaultSettings(): AppSettings {
  return {
    language: 'en',
    useBengaliNumerals: true,
    theme: 'dark',
    sound: 'chime',
    soundVolume: 0.55,
    soundMuted: false,
    ambientSoundsEnabled: true,
    idleThresholdMinutes: 5,
    workingHours: {
      enabled: true,
      start: '09:00',
      end: '18:00',
      days: [0, 1, 2, 3, 4, 5, 6],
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
    trackAppUsage: true,
    trackWindowTitles: true,
    nightGuard: {
      enabled: false,
      startTime: '23:00',
      endTime: '06:00',
      eyeIntervalMinutes: 15,
    },
    bedtimeReminder: {
      enabled: false,
      time: '23:30',
    },
    quietDuringFullscreenOrMeetings: true,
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
    appSessions: [],
    appIcons: {},
    sessionTags: [],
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
      days:
        Array.isArray(rawSettings.workingHours?.days) &&
        rawSettings.workingHours.days.length > 0
          ? Array.from(
              new Set(
                rawSettings.workingHours.days.filter(
                  (d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6
                )
              )
            )
          : [0, 1, 2, 3, 4, 5, 6],
    },
    dailyGoals: {
      ...base.settings.dailyGoals,
      ...(rawSettings.dailyGoals ?? {}),
    },
    dnd: {
      ...base.settings.dnd,
      ...(rawSettings.dnd ?? {}),
    },
    nightGuard: {
      enabled: Boolean(rawSettings.nightGuard?.enabled),
      startTime:
        typeof rawSettings.nightGuard?.startTime === 'string' &&
        /^\d{2}:\d{2}$/.test(rawSettings.nightGuard.startTime)
          ? rawSettings.nightGuard.startTime
          : '23:00',
      endTime:
        typeof rawSettings.nightGuard?.endTime === 'string' &&
        /^\d{2}:\d{2}$/.test(rawSettings.nightGuard.endTime)
          ? rawSettings.nightGuard.endTime
          : '06:00',
      eyeIntervalMinutes:
        typeof rawSettings.nightGuard?.eyeIntervalMinutes === 'number'
          ? Math.max(5, Math.min(60, Math.round(rawSettings.nightGuard.eyeIntervalMinutes)))
          : 15,
    },
    bedtimeReminder: {
      enabled: Boolean(rawSettings.bedtimeReminder?.enabled),
      time:
        typeof rawSettings.bedtimeReminder?.time === 'string' &&
        /^\d{2}:\d{2}$/.test(rawSettings.bedtimeReminder.time)
          ? rawSettings.bedtimeReminder.time
          : '23:30',
    },
    quietDuringFullscreenOrMeetings:
      typeof rawSettings.quietDuringFullscreenOrMeetings === 'boolean'
        ? rawSettings.quietDuringFullscreenOrMeetings
        : true,
  };

  // Default existing installs using legacy 'system' (or missing) theme to dark mode once
  if (version < 3 && (!rawSettings.theme || rawSettings.theme === 'system')) {
    settings.theme = 'dark';
  }

  // Sparse appCategories: only keep valid string overrides
  const validCategories = new Set<AppCategory>([
    'creative',
    'coding_ai',
    'communication',
    'browser',
    'entertainment',
    'utility',
  ]);
  if (rawSettings.appCategories && typeof rawSettings.appCategories === 'object') {
    const cleanCats: Record<string, AppCategory> = {};
    for (const [k, v] of Object.entries(rawSettings.appCategories)) {
      if (k && typeof v === 'string' && validCategories.has(v as AppCategory)) {
        cleanCats[k] = v as AppCategory;
      }
    }
    if (Object.keys(cleanCats).length > 0) settings.appCategories = cleanCats;
    else delete settings.appCategories;
  } else {
    delete settings.appCategories;
  }

  // Sparse appDailyLimits: only keep positive minute limits (no limit = omitted)
  if (rawSettings.appDailyLimits && typeof rawSettings.appDailyLimits === 'object') {
    const cleanLimits: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawSettings.appDailyLimits)) {
      if (k && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        cleanLimits[k] = Math.round(Math.min(1440, v));
      }
    }
    if (Object.keys(cleanLimits).length > 0) settings.appDailyLimits = cleanLimits;
    else delete settings.appDailyLimits;
  } else {
    delete settings.appDailyLimits;
  }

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

  const events: ReminderEvent[] = Array.isArray(parsed.events)
    ? capEvents(parsed.events, MAX_EVENTS)
    : [];
  const sessions: Session[] = Array.isArray(parsed.sessions) ? parsed.sessions : [];
  const appSessions: AppUsageSession[] = Array.isArray(parsed.appSessions)
    ? parsed.appSessions.filter(
        (a): a is AppUsageSession =>
          Boolean(a) &&
          typeof a.id === 'string' &&
          typeof a.appName === 'string' &&
          typeof a.date === 'string' &&
          typeof a.startTs === 'number' &&
          typeof a.endTs === 'number'
      )
    : [];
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

  const rawIcons: Record<string, string> = {};
  if (parsed.appIcons && typeof parsed.appIcons === 'object') {
    for (const [k, v] of Object.entries(parsed.appIcons)) {
      if (typeof v === 'string' && v.startsWith('data:image/')) {
        rawIcons[k] = v;
      }
    }
  }
  const appIcons = capAppIconsRecord(rawIcons, MAX_STORED_APP_ICONS);

  const sessionTags: SessionTag[] = Array.isArray(parsed.sessionTags)
    ? capSessionTags(
        parsed.sessionTags.filter(
          (tag): tag is SessionTag =>
            Boolean(tag) &&
            typeof tag.id === 'string' &&
            typeof tag.date === 'string' &&
            typeof tag.startTs === 'number' &&
            typeof tag.endTs === 'number' &&
            tag.endTs > tag.startTs &&
            typeof tag.label === 'string' &&
            tag.label.trim().length > 0
        ),
        MAX_SESSION_TAGS
      )
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    settings,
    reminders,
    events,
    sessions,
    appSessions,
    appIcons,
    sessionTags,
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

/**
 * Merges an imported backup into existing local data without overwriting higher counts
 * or dropping sessions/events from either device.
 */
export function mergeDeskWellData(existing: DeskWellData, imported: DeskWellData): DeskWellData {
  // Deduplicate sessions by id, keeping sorted order
  const sessionMap = new Map<string, Session>();
  for (const s of existing.sessions) sessionMap.set(s.id, s);
  for (const s of imported.sessions) {
    if (!sessionMap.has(s.id)) sessionMap.set(s.id, s);
  }
  const sessions = Array.from(sessionMap.values()).sort((a, b) => a.startTs - b.startTs);

  // Deduplicate app usage sessions by id, keeping sorted order
  const appSessionMap = new Map<string, AppUsageSession>();
  for (const a of existing.appSessions ?? []) appSessionMap.set(a.id, a);
  for (const a of imported.appSessions ?? []) {
    if (!appSessionMap.has(a.id)) appSessionMap.set(a.id, a);
  }
  const appSessions = Array.from(appSessionMap.values()).sort((a, b) => a.startTs - b.startTs);

  // Deduplicate events by id, keeping sorted order
  const eventMap = new Map<string, ReminderEvent>();
  for (const e of existing.events) eventMap.set(e.id, e);
  for (const e of imported.events) {
    if (!eventMap.has(e.id)) eventMap.set(e.id, e);
  }
  const events = capEvents(
    Array.from(eventMap.values()).sort((a, b) => a.timestamp - b.timestamp),
    MAX_EVENTS
  );

  // Keep existing reminders, plus append any new custom reminders not already present
  const existingIds = new Set(existing.reminders.map((r) => r.id));
  const existingCustomNames = new Set(
    existing.reminders.filter((r) => r.custom).map((r) => r.name.trim().toLowerCase())
  );
  const reminders: Reminder[] = [...existing.reminders];
  for (const r of imported.reminders) {
    if (existingIds.has(r.id)) continue;
    if (r.custom && !existingCustomNames.has(r.name.trim().toLowerCase())) {
      reminders.push(r);
      existingIds.add(r.id);
      existingCustomNames.add(r.name.trim().toLowerCase());
    }
  }

  // Merge daily stats per date taking the higher recorded activity/habit counts
  const allDates = new Set<string>([
    ...Object.keys(existing.dailyStats),
    ...Object.keys(imported.dailyStats),
  ]);
  const dailyStats: Record<string, DailyStats> = {};
  for (const date of allDates) {
    const a = existing.dailyStats[date];
    const b = imported.dailyStats[date];
    if (a && !b) {
      dailyStats[date] = a;
    } else if (!a && b) {
      dailyStats[date] = b;
    } else if (a && b) {
      dailyStats[date] = {
        date,
        activeSeconds: Math.max(a.activeSeconds, b.activeSeconds),
        idleSeconds: Math.max(a.idleSeconds, b.idleSeconds),
        breakSeconds: Math.max(a.breakSeconds, b.breakSeconds),
        waterCount: Math.max(a.waterCount, b.waterCount),
        standCount: Math.max(a.standCount, b.standCount),
        eyeBreakCount: Math.max(a.eyeBreakCount, b.eyeBreakCount),
        stretchCount: Math.max(a.stretchCount, b.stretchCount),
        score: Math.max(a.score, b.score),
        mood: a.mood ?? b.mood,
      };
    }
  }

  // Deduplicate session tags by id, keeping capped sorted list
  const tagMap = new Map<string, SessionTag>();
  for (const tag of existing.sessionTags ?? []) tagMap.set(tag.id, tag);
  for (const tag of imported.sessionTags ?? []) {
    if (!tagMap.has(tag.id)) tagMap.set(tag.id, tag);
  }
  const sessionTags = capSessionTags(Array.from(tagMap.values()), MAX_SESSION_TAGS);

  return {
    ...existing,
    schemaVersion: SCHEMA_VERSION,
    reminders,
    events,
    sessions,
    appSessions,
    appIcons: capAppIconsRecord(
      { ...(imported.appIcons ?? {}), ...(existing.appIcons ?? {}) },
      MAX_STORED_APP_ICONS
    ),
    sessionTags,
    dailyStats,
  };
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

const LAST_BACKUP_TS_KEY = 'deskwell_last_backup_ts';
const BACKUP_SNOOZE_UNTIL_KEY = 'deskwell_backup_snooze_until';
const BACKUP_REMINDER_INTERVAL_MS = 14 * 24 * 60 * 60 * 1000;
const BACKUP_MIN_DAYS_DATA = 3;

export function markBackupTimestamp(ts: number = Date.now()): void {
  try {
    window.localStorage.setItem(LAST_BACKUP_TS_KEY, String(ts));
    window.localStorage.removeItem(BACKUP_SNOOZE_UNTIL_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getLastBackupTimestamp(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_BACKUP_TS_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function snoozeBackupReminder(days: number = 7): void {
  try {
    const until = Date.now() + days * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(BACKUP_SNOOZE_UNTIL_KEY, String(until));
  } catch {
    // ignore storage errors
  }
}

export function shouldShowBackupReminder(dailyStatsCount: number, nowTs: number = Date.now()): boolean {
  if (dailyStatsCount < BACKUP_MIN_DAYS_DATA) return false;
  try {
    const snoozeRaw = window.localStorage.getItem(BACKUP_SNOOZE_UNTIL_KEY);
    if (snoozeRaw) {
      const snoozeUntil = Number(snoozeRaw);
      if (Number.isFinite(snoozeUntil) && nowTs < snoozeUntil) return false;
    }
  } catch {
    return false;
  }
  const lastBackup = getLastBackupTimestamp();
  if (lastBackup === null) return true;
  return nowTs - lastBackup >= BACKUP_REMINDER_INTERVAL_MS;
}

