export type Language = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark' | 'system';
export type SoundPreset = 'chime' | 'bell' | 'soft' | 'none';
export type BuiltInReminderType = 'stand' | 'water' | 'eye' | 'stretch';
export type ReminderType = BuiltInReminderType | 'custom';
export type ReminderAction = 'done' | 'snoozed' | 'skipped';
export type SessionType = 'active' | 'idle' | 'break';
export type NavPage = 'dashboard' | 'reminders' | 'timeline' | 'apps' | 'screentime' | 'history' | 'settings';

export interface WorkingHours {
  enabled: boolean;
  start: string; // HH:mm
  end: string; // HH:mm
  days?: number[]; // 0 (Sun) – 6 (Sat); defaults to all days when omitted
}

export interface BedtimeReminderSettings {
  enabled: boolean;
  time: string; // HH:mm
}

export type AppCategory =
  | 'creative'
  | 'coding_ai'
  | 'communication'
  | 'browser'
  | 'entertainment'
  | 'utility';

export interface NightGuardSettings {
  enabled: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  eyeIntervalMinutes: number;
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
  ambientSoundsEnabled?: boolean;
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
  trackAppUsage?: boolean;
  trackWindowTitles?: boolean;
  appCategories?: Record<string, AppCategory>;
  appDailyLimits?: Record<string, number>;
  nightGuard?: NightGuardSettings;
  bedtimeReminder?: BedtimeReminderSettings;
  quietDuringGaming?: boolean;
  quietDuringFullscreenOrMeetings?: boolean;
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

export interface AppUsageSession {
  id: string;
  date: string; // YYYY-MM-DD local date
  appName: string; // Friendly app name (e.g. "VS Code", "Google Chrome")
  processName?: string; // Raw executable/process name
  windowTitle?: string; // Last seen window title (when enabled)
  startTs: number; // epoch ms
  endTs: number; // epoch ms
}

export interface ActiveAppInfo {
  appName: string;
  processName: string;
  windowTitle: string;
  exePath?: string;
  iconDataUrl?: string;
  isFullscreen?: boolean;
}

export interface SessionTag {
  id: string;
  date: string; // YYYY-MM-DD local date
  startTs: number; // epoch ms
  endTs: number; // epoch ms
  label: string;
}

export interface DeskWellData {
  schemaVersion: number;
  settings: AppSettings;
  reminders: Reminder[];
  events: ReminderEvent[];
  sessions: Session[];
  appSessions?: AppUsageSession[];
  appIcons?: Record<string, string>;
  customAppIcons?: Record<string, string>;
  sessionTags?: SessionTag[];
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

export type TrayAction = 'water' | 'stand' | 'toggle-pause';

export interface ReminderPopupPayload {
  brandName: string;
  emoji: string;
  title: string;
  meta?: string;
  hint?: string;
  accent: 'water' | 'eye' | 'default';
  isDark: boolean;
  hasBreakEligible: boolean;
  force?: boolean;
  items?: Array<{ emoji: string; label: string }>;
  labels: {
    done: string;
    startBreak: string;
    snooze5: string;
    snooze10: string;
    skip: string;
    doneTitle: string;
    doneSub: string;
  };
}

export interface DesktopStorageInfo {
  dataDir: string;
  defaultDataDir: string;
  isCustom: boolean;
  freeBytes?: number | null;
}

export interface DesktopStorageChangeResult {
  ok: boolean;
  canceled?: boolean;
  error?: string;
  dataDir?: string;
  isCustom?: boolean;
  requiresRestart?: boolean;
  reusedExisting?: boolean;
}

export interface DesktopBackupSaveResult {
  ok: boolean;
  canceled?: boolean;
  error?: string;
  filePath?: string;
}

export interface DesktopBackupOpenResult {
  ok: boolean;
  canceled?: boolean;
  error?: string;
  filePath?: string;
  content?: string;
}

export interface DesktopUninstallInfo {
  isWindows: boolean;
  isPackaged: boolean;
  hasUninstaller: boolean;
  isPortable: boolean;
  dataDir: string;
  defaultDataDir: string;
}

export interface DesktopUninstallResult {
  ok: boolean;
  mode?: 'installer' | 'portable';
  error?: string;
}

export interface DeskWellDesktopBridge {
  isDesktop: boolean;
  engine?: 'electron' | 'rust';
  platform?: string;
  getIdleTimeSeconds: () => Promise<number>;
  getSystemUptimeSeconds: () => Promise<number>;
  getActiveApp?: () => Promise<ActiveAppInfo | null>;
  getExeIcon?: (exePath: string) => Promise<string | null>;
  getAutoStart: () => Promise<boolean>;
  setAutoStart: (enabled: boolean) => Promise<boolean>;
  getStorageInfo?: () => Promise<DesktopStorageInfo>;
  chooseStorageFolder?: () => Promise<DesktopStorageChangeResult>;
  resetStorageFolder?: () => Promise<DesktopStorageChangeResult>;
  openStorageFolder?: () => Promise<boolean>;
  relaunchApp?: () => void;
  getAppVersion?: () => Promise<string>;
  saveBackupFile?: (
    content: string,
    defaultFileName: string
  ) => Promise<DesktopBackupSaveResult>;
  saveTextFile?: (
    content: string,
    defaultFileName: string,
    filters?: Array<{ name: string; extensions: string[] }>
  ) => Promise<DesktopBackupSaveResult>;
  openBackupFile?: () => Promise<DesktopBackupOpenResult>;
  getUninstallInfo?: () => Promise<DesktopUninstallInfo>;
  uninstallApp?: () => Promise<DesktopUninstallResult>;
  onSystemResume?: (callback: () => void) => () => void;
  onTrayAction?: (callback: (action: TrayAction) => void) => () => void;
  showReminderPopup?: (payload: ReminderPopupPayload) => void;
  hideReminderPopup?: () => void;
  onReminderAction?: (
    callback: (msg: { action: ReminderAction | 'start-break'; snoozeMinutes?: number }) => void
  ) => () => void;
}

declare global {
  interface Window {
    deskwellDesktop?: DeskWellDesktopBridge;
  }
}
