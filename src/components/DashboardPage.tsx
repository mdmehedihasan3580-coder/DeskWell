import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Coffee,
  Database,
  Droplets,
  Eye,
  Footprints,
  Monitor,
  Moon,
  Minus,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import type { AppSettings, DailyMood, DailyStats, NavPage, Reminder, Session } from '../types';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import { getLastBackupTimestamp, shouldShowBackupReminder, snoozeBackupReminder } from '../utils/storage';
import { HEALTH_TIPS } from '../utils/tips';
import {
  formatDigits,
  formatDurationShort,
  formatHMS,
  formatMS,
  getDayStartTs,
  getLocalDateKey,
} from '../utils/time';
import { CountdownRing } from './CountdownRing';
import { FocusTimerCard } from './FocusTimerCard';

interface DashboardPageProps {
  settings: AppSettings;
  todayStats: DailyStats;
  sessions: Session[];
  reminders: Reminder[];
  nowTs: number;
  inWorkingHoursNow: boolean;
  nightGuardActiveNow?: boolean;
  waterPulseTick: number;
  onLogWater: () => void;
  onDecrementWater: () => void;
  onSetWaterCount: (count: number) => void;
  onLogStand: () => void;
  onDecrementStand: () => void;
  onLogEyeBreak: () => void;
  onDecrementEyeBreak: () => void;
  onSetMood: (mood: DailyMood) => void;
  onStartBreak: (durationSec?: number) => void;
  onTriggerReminder: (reminder: Reminder) => void;
  onNavigate: (page: NavPage) => void;
  dailyStatsCount?: number;
  onOpenShortcuts?: () => void;
}

export function DashboardPage({
  settings,
  todayStats,
  sessions,
  reminders,
  nowTs,
  inWorkingHoursNow,
  nightGuardActiveNow = false,
  waterPulseTick,
  onLogWater,
  onDecrementWater,
  onSetWaterCount,
  onLogStand,
  onDecrementStand,
  onLogEyeBreak,
  onDecrementEyeBreak,
  onSetMood,
  onStartBreak,
  onTriggerReminder,
  onNavigate,
  dailyStatsCount = 0,
  onOpenShortcuts,
}: DashboardPageProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].dashboard;
  const todayKey = getLocalDateKey(nowTs);
  const dayStart = getDayStartTs(todayKey);
  const dayMs = 86_400_000;

  const [tipIndex, setTipIndex] = useState<number>(() =>
    Math.floor((Date.now() / 60_000) % HEALTH_TIPS.length)
  );
  const [pcUptimeSec, setPcUptimeSec] = useState<number | null>(null);
  const [backupDismissed, setBackupDismissed] = useState(false);

  const showBackupBanner = useMemo(() => {
    if (backupDismissed) return false;
    return shouldShowBackupReminder(dailyStatsCount, nowTs);
  }, [backupDismissed, dailyStatsCount, nowTs]);
  const lastBackupTs = showBackupBanner ? getLastBackupTimestamp() : null;
  const daysSinceBackup = lastBackupTs
    ? Math.max(14, Math.floor((nowTs - lastBackupTs) / 86_400_000))
    : null;

  useEffect(() => {
    const bridge = window.deskwellDesktop;
    if (!bridge?.getSystemUptimeSeconds) return;
    let active = true;
    const poll = () => {
      bridge
        .getSystemUptimeSeconds()
        .then((sec) => {
          if (active && typeof sec === 'number' && sec >= 0) {
            setPcUptimeSec(sec);
          }
        })
        .catch(() => {});
    };
    poll();
    const timer = window.setInterval(poll, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const hour = new Date(nowTs).getHours();
  const greeting =
    hour < 12 ? t.greetingMorning : hour < 17 ? t.greetingAfternoon : t.greetingEvening;

  const totalScreenSeconds = todayStats.activeSeconds + todayStats.idleSeconds;
  const activeShare =
    totalScreenSeconds > 0
      ? Math.round((todayStats.activeSeconds / totalScreenSeconds) * 100)
      : 0;
  const idleShare = totalScreenSeconds > 0 ? 100 - activeShare : 0;

  const limitSeconds = settings.dailyScreenLimitHours * 3600;
  const overLimit =
    settings.screenLimitEnabled && todayStats.activeSeconds > limitSeconds;

  const enabledReminders = useMemo(
    () => reminders.filter((r) => r.enabled),
    [reminders]
  );

  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === todayKey),
    [sessions, todayKey]
  );

  const nowPercent = Math.max(0, Math.min(100, ((nowTs - dayStart) / dayMs) * 100));

  const tip = HEALTH_TIPS[tipIndex % HEALTH_TIPS.length];

  const waterGoal = Math.max(1, settings.dailyGoals.water);
  const standGoal = Math.max(1, settings.dailyGoals.stand);
  const eyeGoal = Math.max(1, settings.dailyGoals.eye);

  const waterPct = Math.min(100, Math.round((todayStats.waterCount / waterGoal) * 100));
  const standPct = Math.min(100, Math.round((todayStats.standCount / standGoal) * 100));
  const eyePct = Math.min(100, Math.round((todayStats.eyeBreakCount / eyeGoal) * 100));

  // Show up to 10 interactive glass dots on the water card
  const visualGlasses = Math.min(10, waterGoal);

  const ringColor = (_type: Reminder['type']): string => {
    return 'stroke-[#9DC211] dark:stroke-[#D5FA42]';
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Dynamic Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div>
          <p className="text-xs font-medium text-[#008477] dark:text-[#60E5C6]">
            {greeting}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#0B1919] dark:text-[#F5FAF9] sm:text-[28px]">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#A5BFBC] sm:text-sm">
            {t.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('timeline')}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-[#008477] hover:text-[#008477] dark:border-[#25413E] dark:bg-[#142B2A] dark:text-[#F5FAF9] dark:hover:border-[#60E5C6] dark:hover:text-[#60E5C6]"
        >
          <span>{t.viewTimeline}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Subtle Night Eye-Strain Guard indicator (shown only when actively running) */}
      {nightGuardActiveNow && (
        <div className="flex items-center gap-2 rounded-xl border border-[#D5FA42]/35 bg-[#D5FA42]/10 px-3.5 py-2 text-xs font-medium text-[#0B1919] dark:border-[#D5FA42]/30 dark:bg-[#142B2A] dark:text-[#D5FA42]">
          <Moon className="h-3.5 w-3.5 shrink-0" />
          <span>{t.nightGuardActiveBadge}</span>
        </div>
      )}

      {/* Gentle offline local backup reminder (after 14+ days with >=3 days data) */}
      {showBackupBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-[#0B1919] dark:border-[#25413E] dark:bg-[#142B2A] dark:text-[#F5FAF9]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D5FA42]/20 text-[#6F8D00] dark:bg-[#D5FA42]/15 dark:text-[#D5FA42]">
              <Database className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                {lang === 'bn' ? 'লোকাল ব্যাকআপ নিয়ে রাখুন' : 'Keep a local backup'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-[#A5BFBC]">
                {daysSinceBackup !== null
                  ? lang === 'bn'
                    ? `শেষ ব্যাকআপ নেওয়া হয়েছে ${formatDigits(daysSinceBackup, lang, bn)} দিন আগে। ডেটা নিরাপদ রাখতে সেটিংস থেকে ব্যাকআপ ডাউনলোড করুন।`
                    : `Last backup was ${daysSinceBackup} days ago. Download a backup copy from Settings to keep your history safe.`
                  : lang === 'bn'
                    ? 'আপনার ডেটা শুধু এই ডিভাইসেই থাকে। নিরাপদ রাখতে সেটিংস থেকে একটি ব্যাকআপ কপি নামিয়ে রাখুন।'
                    : 'Your data stays only on this device. Save a backup copy from Settings anytime.'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="rounded-xl bg-[#D5FA42] px-3 py-1.5 text-[11px] font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
            >
              {lang === 'bn' ? 'ব্যাকআপ নিন' : 'Back up'}
            </button>
            <button
              type="button"
              onClick={() => {
                snoozeBackupReminder(7);
                setBackupDismissed(true);
              }}
              aria-label={lang === 'bn' ? '৭ দিনের জন্য বন্ধ করুন' : 'Remind me in 7 days'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Screen-time limit warning */}
      {overLimit && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#D5FA42]/50 bg-[#D5FA42]/12 p-4 text-[#0B1919] dark:border-[#D5FA42]/40 dark:bg-[#D5FA42]/10 dark:text-[#F5FAF9]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#008477] dark:text-[#D5FA42]" />
          <div>
            <p className="text-sm font-semibold">{t.limitWarningTitle}</p>
            <p className="mt-0.5 text-sm text-slate-700 dark:text-[#A5BFBC]">
              {interpolate(t.limitWarningBody, {
                hours: formatDigits(settings.dailyScreenLimitHours, lang, bn),
              })}
            </p>
          </div>
        </div>
      )}

      {/* Hero Bento Row */}
      <section className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        {/* Live Screen Time + Health Score Gauge + Mini Live Timeline */}
        <div className="surface-card relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#25413E] dark:bg-[#142B2A] sm:p-6 lg:col-span-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="w-full min-w-0 sm:w-auto">
              <p className="text-xs font-medium text-slate-500 dark:text-[#A5BFBC]">
                {t.screenTimeToday}
              </p>
              <p
                className="font-mono-num mt-1.5 text-[34px] font-semibold tracking-tight text-[#0B1919] dark:text-[#F5FAF9] sm:mt-2 sm:text-5xl"
                aria-live="off"
              >
                {formatHMS(totalScreenSeconds, lang, bn)}
              </p>

              {/* Inline compact split stats (clean 2x2 grid on phones) */}
              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-x-5">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-[#A5BFBC]">
                  <span className="h-2 w-2 rounded-full bg-[#008477] dark:bg-[#60E5C6]" />
                  {t.activeTime}{' '}
                  <strong className="font-mono-num font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                    {formatDurationShort(todayStats.activeSeconds, lang, bn)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-[#A5BFBC]">
                  <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-[#3A5A56]" />
                  {t.idleTime}{' '}
                  <strong className="font-mono-num font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                    {formatDurationShort(todayStats.idleSeconds, lang, bn)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-[#A5BFBC]">
                  <span className="h-2 w-2 rounded-full bg-[#9DC211] dark:bg-[#D5FA42]" />
                  {t.breakTime}{' '}
                  <strong className="font-mono-num font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                    {formatDurationShort(todayStats.breakSeconds, lang, bn)}
                  </strong>
                </span>
                {pcUptimeSec !== null && (
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-[#A5BFBC]">
                    <Monitor className="h-3.5 w-3.5 text-[#008477] dark:text-[#60E5C6]" />
                    {t.pcUptimeLabel}{' '}
                    <strong className="font-mono-num font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                      {formatDurationShort(pcUptimeSec, lang, bn)}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            {/* Radial Health Score Gauge */}
            <div className="flex items-center gap-4 self-center sm:self-auto">
              <CountdownRing
                progress={todayStats.score / 100}
                size={98}
                strokeWidth={8}
                colorClass="stroke-[#9DC211] dark:stroke-[#D5FA42]"
              >
                <span className="font-mono-num text-2xl font-semibold text-[#0B1919] dark:text-[#D5FA42]">
                  {formatDigits(todayStats.score, lang, bn)}
                </span>
                <span className="text-[10px] font-medium text-slate-500 dark:text-[#A5BFBC]">
                  {t.healthScoreLabel}
                </span>
              </CountdownRing>
            </div>
          </div>

          {/* Active vs Idle smooth ratio / daily limit bar */}
          <div className="mt-6 flex h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#25413E]">
            <div
              className="h-full bg-[#9DC211] transition-all duration-700 dark:bg-[#D5FA42]"
              style={{ width: `${activeShare}%` }}
            />
            <div
              className="h-full bg-slate-300 transition-all duration-700 dark:bg-[#3A5A56]"
              style={{ width: `${idleShare}%` }}
            />
          </div>

          {settings.screenLimitEnabled && (
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#A5BFBC]">
              <span>{t.limitProgressLabel}</span>
              <span
                className={`font-mono-num font-medium ${
                  overLimit ? 'text-amber-700 dark:text-[#D5FA42]' : 'text-[#0B1919] dark:text-[#D5FA42]'
                }`}
              >
                {formatDurationShort(todayStats.activeSeconds, lang, bn)} /{' '}
                {formatDigits(settings.dailyScreenLimitHours, lang, bn)}
                {TRANSLATIONS[lang].settings.hoursUnit} (
                {formatDigits(
                  Math.min(999, Math.round((todayStats.activeSeconds / Math.max(1, limitSeconds)) * 100)),
                  lang,
                  bn
                )}
                %)
              </span>
            </div>
          )}

          {/* Mini Live 24-Hour Rhythm Strip (click opens full Timeline) */}
          <button
            type="button"
            onClick={() => onNavigate('timeline')}
            className="group mt-5 block w-full text-left"
          >
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#A5BFBC]">
              <span className="font-medium group-hover:text-[#008477] dark:group-hover:text-[#60E5C6]">
                {t.miniTimelineTitle}
              </span>
              <span className="font-mono-num">
                {formatDigits('00:00', lang, bn)} – {formatDigits('24:00', lang, bn)}
              </span>
            </div>
            <div className="relative h-4 w-full overflow-hidden rounded-md border border-slate-200/80 bg-slate-50 timeline-off-pattern transition-colors group-hover:border-[#008477]/50 dark:border-[#25413E] dark:bg-[#0F2120] dark:group-hover:border-[#60E5C6]/50">
              {todaySessions.map((s) => {
                const leftPct = Math.max(0, Math.min(100, ((s.startTs - dayStart) / dayMs) * 100));
                const widthPct = Math.max(
                  0.35,
                  Math.min(100 - leftPct, ((s.endTs - s.startTs) / dayMs) * 100)
                );
                const color =
                  s.type === 'active'
                    ? 'bg-[#008477] dark:bg-[#60E5C6]'
                    : s.type === 'idle'
                      ? 'bg-slate-400/75 dark:bg-[#3A5A56]'
                      : 'bg-[#9DC211] dark:bg-[#D5FA42]';
                return (
                  <span
                    key={s.id}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute bottom-0 top-0 ${color}`}
                  />
                );
              })}
              {/* Current time hairline */}
              <span
                aria-hidden="true"
                style={{ left: `${nowPercent}%` }}
                className="absolute bottom-0 top-0 w-0.5 bg-[#008477] dark:bg-[#D5FA42]"
              />
            </div>
          </button>
        </div>

        {/* Modern Tactile Quick Actions Card */}
        <div className="surface-card flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#25413E] dark:bg-[#142B2A] sm:p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
              {t.quickActionsTitle}
            </h2>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:mt-4 sm:flex sm:flex-col">
            <button
              type="button"
              onClick={onLogWater}
              className="group relative flex w-full items-center justify-center overflow-hidden whitespace-nowrap rounded-xl bg-[#0284C7] px-3 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-[#0B1919] dark:hover:bg-[#38BDF8] sm:justify-between sm:px-4 sm:text-sm"
            >
              <span className="inline-flex min-w-0 items-center gap-2 sm:gap-2.5">
                <Droplets className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.drankWater}</span>
              </span>
              <kbd className="hidden rounded bg-black/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold sm:inline-block">
                W
              </kbd>
              {waterPulseTick > 0 && (
                <span
                  key={waterPulseTick}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-6 text-base animate-water-drop sm:right-10"
                >
                  💧
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onLogStand}
              className="group flex w-full items-center justify-center whitespace-nowrap rounded-xl bg-[#008477]/12 px-3 py-3 text-xs font-semibold text-[#008477] ring-1 ring-inset ring-[#008477]/20 transition-colors hover:bg-[#008477]/18 dark:bg-[#008477] dark:text-[#F5FAF9] dark:ring-0 dark:hover:bg-[#009688] sm:justify-between sm:px-4 sm:text-sm"
            >
              <span className="inline-flex min-w-0 items-center gap-2 sm:gap-2.5">
                <Footprints className="h-4 w-4 shrink-0 text-[#6F8D00] dark:text-[#D5FA42]" />
                <span className="truncate">{t.stoodUp}</span>
              </span>
              <kbd className="hidden rounded bg-black/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold dark:bg-white/15 sm:inline-block">
                S
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => onStartBreak(120)}
              className="col-span-2 flex w-full items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-[#0B1919] transition-colors hover:bg-white dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#F5FAF9] dark:hover:bg-[#193533] sm:justify-between sm:text-sm"
            >
              <span className="inline-flex items-center gap-2 sm:gap-2.5">
                <Coffee className="h-4 w-4 shrink-0 text-[#008477] dark:text-[#D5FA42]" />
                <span>{t.startBreak}</span>
              </span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-slate-500 dark:border-[#25413E] dark:bg-[#142B2A] dark:text-[#A5BFBC] sm:inline-block">
                B
              </kbd>
            </button>
          </div>

          <div className="mt-4 hidden items-center justify-between gap-2 md:flex">
            <p className="text-[11px] text-slate-400 dark:text-[#A5BFBC]/80">
              {t.shortcutHint}
            </p>
            {onOpenShortcuts && (
              <button
                type="button"
                onClick={onOpenShortcuts}
                title={lang === 'bn' ? 'কিবোর্ড শর্টকাট দেখুন (?)' : 'View keyboard shortcuts (?)'}
                aria-label={lang === 'bn' ? 'কিবোর্ড শর্টকাট দেখুন' : 'View keyboard shortcuts'}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 font-mono-num text-[10px] font-semibold text-slate-600 transition-colors hover:border-[#008477]/40 hover:text-[#008477] dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#D5FA42] dark:hover:bg-[#193533]"
              >
                ?
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Next Reminder Countdown Rings */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.nextReminders}
            </h2>
            {(settings.isPaused || settings.dnd.enabled || !inWorkingHoursNow) && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                ·{' '}
                {settings.isPaused
                  ? t.pausedLabel
                  : settings.dnd.enabled
                    ? t.dndOn
                    : t.outsideHours}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reminders')}
            className="whitespace-nowrap text-xs font-medium text-[#008477] hover:text-[#00695E] dark:text-[#60E5C6] dark:hover:text-[#D5FA42]"
          >
            {t.manageReminders}
          </button>
        </div>

        {enabledReminders.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.noEnabledReminders}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {enabledReminders.map((r) => {
              const totalMs = r.intervalMinutes * 60_000;
              const targetTs = r.snoozedUntil ?? r.lastFiredAt + totalMs;
              const remainMs = Math.max(0, targetTs - nowTs);
              const remainSec = Math.ceil(remainMs / 1000);
              const progress = Math.max(0, Math.min(1, 1 - remainMs / totalMs));
              const isNear = remainSec <= 60 && !settings.isPaused && !settings.dnd.enabled;

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onTriggerReminder(r)}
                  className={`surface-interactive flex flex-col items-center rounded-xl border px-2.5 py-4 text-center sm:px-3 sm:py-5 ${
                    isNear
                      ? 'border-[#D5FA42]/60 bg-[#D5FA42]/8 dark:border-[#D5FA42]/50 dark:bg-[#D5FA42]/8'
                      : 'border-slate-100 bg-slate-50/70 dark:border-[#25413E] dark:bg-[#0F2120]'
                  }`}
                >
                  <CountdownRing
                    progress={progress}
                    size={86}
                    strokeWidth={6}
                    colorClass={
                      isNear ? 'stroke-[#9DC211] dark:stroke-[#D5FA42]' : ringColor(r.type)
                    }
                    pulse={isNear}
                  >
                    <span
                      className={`font-mono-num text-sm font-semibold ${
                        isNear
                          ? 'text-[#008477] dark:text-[#D5FA42]'
                          : 'text-[#0B1919] dark:text-[#F5FAF9]'
                      }`}
                    >
                      {remainSec === 0 ? '00:00' : formatMS(remainSec, lang, bn)}
                    </span>
                    <span className="mt-0.5 text-[10px] text-slate-500 dark:text-[#A5BFBC]">
                      {r.snoozedUntil
                        ? t.snoozedTag
                        : remainSec === 0
                          ? t.dueNow
                          : t.inLabel}
                    </span>
                  </CountdownRing>
                  <p className="mt-3 line-clamp-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                    <span className="mr-1.5" aria-hidden="true">
                      {r.emoji}
                    </span>
                    {lang === 'bn' && r.nameBn ? r.nameBn : r.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {formatDigits(r.intervalMinutes, lang, bn)}{' '}
                    {TRANSLATIONS[lang].settings.minutesUnit}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Offline Focus Timer (Pomodoro) */}
      <FocusTimerCard settings={settings} onStartBreak={onStartBreak} />

      {/* Progress Cards + Interactive Water Glasses + Tip */}
      <section className="grid grid-cols-1 gap-3.5 sm:gap-5 md:grid-cols-2 lg:grid-cols-4">
        {/* Water Progress with interactive mini glasses */}
        <div className="surface-card surface-interactive rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium">
              <Droplets className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>{t.waterLabel}</span>
            </span>
            <div className="flex items-center gap-1.5 sm:gap-1">
              <button
                type="button"
                disabled={todayStats.waterCount <= 0}
                onClick={onDecrementWater}
                aria-label="Remove one glass"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] sm:h-6 sm:w-6 sm:rounded-md"
              >
                <Minus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
              </button>
              <button
                type="button"
                onClick={onLogWater}
                aria-label={t.drankWater}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#0284C7]/35 bg-[#0284C7]/10 text-[#0284C7] transition-colors hover:bg-[#0284C7]/20 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8] dark:hover:bg-[#38BDF8]/25 sm:h-6 sm:w-6 sm:rounded-md"
              >
                <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
              </button>
            </div>
          </div>
          <p className="font-mono-num mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {formatDigits(todayStats.waterCount, lang, bn)}
            <span className="ml-1 text-sm font-normal text-slate-400">
              / {formatDigits(waterGoal, lang, bn)} {t.glassesUnit}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {formatDigits(todayStats.waterCount * settings.glassSizeMl, lang, bn)} {t.mlUnit}
            <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
            <span className="font-mono-num whitespace-nowrap font-medium text-[#0284C7] dark:text-[#38BDF8]">
              {formatDigits(
                ((todayStats.waterCount * settings.glassSizeMl) / 1000).toFixed(2),
                lang,
                bn
              )}{' '}
              / {formatDigits(((waterGoal * settings.glassSizeMl) / 1000).toFixed(2), lang, bn)}{' '}
              {lang === 'bn' ? 'লি.' : 'L'}
            </span>
          </p>

          {/* Interactive mini glass array (tap any glass to set exact count, or tap last filled to undo) */}
          <div className="mt-3.5 flex flex-wrap gap-1.5" aria-label={t.tapGlassHint}>
            {Array.from({ length: visualGlasses }).map((_, idx) => {
              const targetCount = idx + 1;
              const filled = idx < todayStats.waterCount;
              const handleGlassTap = () => {
                if (todayStats.waterCount === targetCount) {
                  onSetWaterCount(idx);
                } else {
                  onSetWaterCount(targetCount);
                }
              };
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={handleGlassTap}
                  title={t.tapGlassHint}
                  aria-label={`${t.drankWater} (${targetCount}/${waterGoal})`}
                  aria-pressed={filled}
                  className={`h-5 w-3.5 rounded-[3px] border transition-colors ${
                    filled
                      ? 'border-[#0284C7] bg-[#0EA5E9] dark:border-[#38BDF8] dark:bg-[#38BDF8]'
                      : 'border-slate-200 bg-slate-100 hover:border-[#0EA5E9]/60 dark:border-[#25413E] dark:bg-[#0F2120] dark:hover:border-[#38BDF8]/60'
                  }`}
                />
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-[#A5BFBC]">
            <span>{t.tapGlassHint}</span>
            <span className="font-mono-num font-medium text-[#0284C7] dark:text-[#38BDF8]">
              {formatDigits(waterPct, lang, bn)}%
            </span>
          </div>
        </div>

        {/* Stand-up Progress */}
        <div className="surface-card surface-interactive flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#25413E] dark:bg-[#142B2A] sm:p-5">
          <div>
            <div className="flex items-center justify-between text-slate-500 dark:text-[#A5BFBC]">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                <Footprints className="h-4 w-4 text-[#9DC211] dark:text-[#D5FA42]" />
                <span>{t.standLabel}</span>
              </span>
              <div className="flex items-center gap-1.5 sm:gap-1">
                <button
                  type="button"
                  disabled={todayStats.standCount <= 0}
                  onClick={onDecrementStand}
                  aria-label="Remove one stand-up"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] sm:h-6 sm:w-6 sm:rounded-md"
                >
                  <Minus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                </button>
                <button
                  type="button"
                  onClick={onLogStand}
                  aria-label={t.stoodUp}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#008477]/25 bg-[#008477]/10 text-[#008477] transition-colors hover:bg-[#008477]/20 dark:border-[#60E5C6]/40 dark:bg-[#60E5C6]/15 dark:text-[#60E5C6] sm:h-6 sm:w-6 sm:rounded-md"
                >
                  <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                </button>
              </div>
            </div>
            <p className="font-mono-num mt-3 text-2xl font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
              {formatDigits(todayStats.standCount, lang, bn)}
              <span className="ml-1 text-sm font-normal text-slate-400 dark:text-[#A5BFBC]">
                / {formatDigits(standGoal, lang, bn)} {t.timesUnit}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#A5BFBC]">
              {formatDigits(standPct, lang, bn)}%
            </p>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#25413E]">
            <div
              className="h-full rounded-full bg-[#008477] transition-all duration-700 dark:bg-[#60E5C6]"
              style={{ width: `${standPct}%` }}
            />
          </div>
        </div>

        {/* Eye Breaks Progress */}
        <div className="surface-card surface-interactive flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#25413E] dark:bg-[#142B2A] sm:p-5">
          <div>
            <div className="flex items-center justify-between text-slate-500 dark:text-[#A5BFBC]">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                <Eye className="h-4 w-4 text-[#008477] dark:text-[#D5FA42]" />
                <span>{t.eyeLabel}</span>
              </span>
              <div className="flex items-center gap-1.5 sm:gap-1">
                <button
                  type="button"
                  disabled={todayStats.eyeBreakCount <= 0}
                  onClick={onDecrementEyeBreak}
                  aria-label="Remove one eye break"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] sm:h-6 sm:w-6 sm:rounded-md"
                >
                  <Minus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                </button>
                <button
                  type="button"
                  onClick={onLogEyeBreak}
                  aria-label={t.eyeLabel}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#008477]/25 bg-[#008477]/10 text-[#008477] transition-colors hover:bg-[#008477]/20 dark:border-[#D5FA42]/40 dark:bg-[#D5FA42]/12 dark:text-[#D5FA42] sm:h-6 sm:w-6 sm:rounded-md"
                >
                  <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                </button>
              </div>
            </div>
            <p className="font-mono-num mt-3 text-2xl font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
              {formatDigits(todayStats.eyeBreakCount, lang, bn)}
              <span className="ml-1 text-sm font-normal text-slate-400 dark:text-[#A5BFBC]">
                / {formatDigits(eyeGoal, lang, bn)} {t.timesUnit}
              </span>
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500 dark:text-[#A5BFBC]">
                {formatDigits(eyePct, lang, bn)}%
              </p>
              <button
                type="button"
                onClick={() => onStartBreak(20)}
                className="whitespace-nowrap rounded-md border border-[#008477]/25 bg-[#008477]/10 px-2 py-0.5 text-[10px] font-semibold text-[#008477] transition-colors hover:bg-[#008477]/15 dark:border-[#60E5C6]/35 dark:bg-[#60E5C6]/12 dark:text-[#60E5C6]"
              >
                {t.quickEyeBreakLabel}
              </button>
            </div>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#25413E]">
            <div
              className="h-full rounded-full bg-[#008477] transition-all duration-700 dark:bg-[#60E5C6]"
              style={{ width: `${eyePct}%` }}
            />
          </div>
        </div>

        {/* Tip of the Moment */}
        <div className="surface-card flex flex-col justify-between rounded-2xl border border-[#008477]/25 bg-[#008477]/5 p-5 dark:border-[#25413E] dark:bg-[#142B2A]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#008477] dark:text-[#D5FA42]">
                {t.tipTitle} · {lang === 'bn' ? tip.categoryBn : tip.categoryEn}
              </span>
              <button
                type="button"
                onClick={() => setTipIndex((i) => (i + 1) % HEALTH_TIPS.length)}
                aria-label={t.nextTip}
                className="rounded-lg p-1.5 text-[#008477] transition-colors hover:bg-black/5 dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-[#F5FAF9]">
              {lang === 'bn' ? tip.textBn : tip.textEn}
            </p>
          </div>
        </div>
      </section>

      {/* Simple 1-tap Daily Check-in */}
      <section className="surface-card flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:flex-row sm:items-center sm:p-5">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.moodTitle}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {todayStats.mood === 'tired'
              ? t.moodTiredHint
              : todayStats.mood
                ? t.moodSavedHint
                : t.scoreSubtitle}
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          {(
            [
              { id: 'fresh', emoji: '😊', label: t.moodFresh },
              { id: 'okay', emoji: '🙂', label: t.moodOkay },
              { id: 'tired', emoji: '😴', label: t.moodTired },
            ] as const
          ).map((item) => {
            const active = todayStats.mood === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSetMood(item.id)}
                className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border px-2 py-2 text-[11px] font-medium transition-all sm:flex-none sm:gap-1.5 sm:px-3.5 sm:text-xs ${
                  active
                    ? 'border-[#008477] bg-[#008477]/12 text-[#008477] dark:border-[#D5FA42] dark:bg-[#D5FA42]/15 dark:text-[#D5FA42]'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]'
                }`}
              >
                <span aria-hidden="true">{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
