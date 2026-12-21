export type Language = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark' | 'system';
export type SoundPreset = 'chime' | 'bell' | 'soft' | 'none';
export type BuiltInReminderType = 'stand' | 'water' | 'eye' | 'stretch';
export type ReminderType = BuiltInReminderType | 'custom';
export type ReminderAction = 'done' | 'snoozed' | 'skipped';
export type SessionType = 'active' | 'idle' | 'break';
export type NavPage = 'dashboard' | 'reminders' | 'timeline' | 'history' | 'settings';

export interface WorkingHours {
  enabled: boolean;
  start: string; // HH:mm
  end: string; // HH:mm
}

export interface DndState {
  enabled: boolean;
  untilTs: number | null; // epoch ms, null if off
}

export interface AppSettings {
  language: Language;
  useBengaliNumerals: boolean;
  theme: ThemeMode;
  sound: SoundPreset;
  soundVolume: number; // 0 to 1
  soundMuted: boolean;
  idleThresholdMinutes: number;
  workingHours: WorkingHours;
  dailyScreenLimitHours: number;
  screenLimitEnabled: boolean;
  glassSizeMl: number;
  dailyGoals: {
    water: number;
    stand: number;
    eye: number;
    stretch: number;
  };
  dnd: DndState;
  onboardingCompleted: boolean;
  isPaused: boolean;
  pausedAtTs?: number | null;
}

export interface Reminder {
  id: string;
  type: ReminderType;
  enabled: boolean;
  intervalMinutes: number;
  snoozeMinutes: number;
  breakDurationSeconds: number;
  dailyGoal: number;
  lastFiredAt: number; // epoch ms used as baseline for next due time
  snoozedUntil: number | null; // epoch ms if currently snoozed
  sound: SoundPreset;
  custom: boolean;
  emoji: string;
  name: string;
  nameBn?: string;
}

export interface ReminderEvent {
  id: string;
  reminderId: string;
  reminderType: ReminderType;
  timestamp: number; // epoch ms
  action: ReminderAction;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface Session {
  id: string;
  date: string; // YYYY-MM-DD local date
  startTs: number; // epoch ms
  endTs: number; // epoch ms
  type: SessionType;
}

export type DailyMood = 'fresh' | 'okay' | 'tired';

export interface DailyStats {
  date: string; // YYYY-MM-DD
  activeSeconds: number;
  idleSeconds: number;
  breakSeconds: number;
  waterCount: number;
  standCount: number;
  eyeBreakCount: number;
  stretchCount: number;
  score: number; // 0-100
  mood?: DailyMood;
}

export interface DeskWellData {
  schemaVersion: number;
  settings: AppSettings;
  reminders: Reminder[];
  events: ReminderEvent[];
  sessions: Session[];
  dailyStats: Record<string, DailyStats>;
  lastTickTs: number;
}

export interface ActiveBreak {
  reminderIds: string[];
  title: string;
  message: string;
  durationSeconds: number;
  startedAt: number;
  endsAt: number;
  isStretch: boolean;
  isEyeRest: boolean;
}

export interface QueuedReminderGroup {
  reminders: Reminder[];
  triggeredAt: number;
}

export interface BadgeInfo {
  id: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'teal' | 'blue' | 'amber' | 'neutral';
  undoLabel?: string;
  onUndo?: () => void;
}

export interface DeskWellDesktopBridge {
  isDesktop: boolean;
  platform?: string;
  getIdleTimeSeconds: () => Promise<number>;
  getSystemUptimeSeconds: () => Promise<number>;
  getAutoStart: () => Promise<boolean>;
  setAutoStart: (enabled: boolean) => Promise<boolean>;
  onSystemResume?: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    deskwellDesktop?: DeskWellDesktopBridge;
  }
}
