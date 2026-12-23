import { useMemo, useState } from 'react';
import { Laptop } from 'lucide-react';
import type { AppSettings, AppUsageSession, DailyStats, Session } from '../types';
import { TRANSLATIONS } from '../utils/i18n';
import { getLastNDates, getLocalDateKey } from '../utils/time';
import { WeeklyScreenTimeCard } from './WeeklyScreenTimeCard';

interface ScreenTimePageProps {
  settings: AppSettings;
  dailyStats: Record<string, DailyStats>;
  sessions: Session[];
  appSessions: AppUsageSession[];
  appIcons?: Record<string, string>;
  nowTs: number;
  hasDesktopAppTracker: boolean;
  onSetAppDailyLimit: (appName: string, minutes: number | null) => void;
  onLoadDemo: () => void;
}

export function ScreenTimePage({
  settings,
  dailyStats,
  sessions,
  appSessions,
  appIcons = {},
  nowTs,
  hasDesktopAppTracker,
  onSetAppDailyLimit,
  onLoadDemo,
}: ScreenTimePageProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].screenTime;
  const todayKey = getLocalDateKey(nowTs);

  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [selectedAppFilter, setSelectedAppFilter] = useState<string | null>(null);

  const hasAnyRecentData = useMemo(() => {
    const recent = new Set(getLastNDates(7, todayKey));
    for (const dk of recent) {
      const st = dailyStats[dk];
      if (st && (st.activeSeconds > 0 || st.idleSeconds > 0 || st.breakSeconds > 0)) {
        return true;
      }
    }
    return appSessions.some((s) => recent.has(s.date)) || sessions.some((s) => recent.has(s.date));
  }, [dailyStats, appSessions, sessions, todayKey]);

  const handleSelectDate = (nextDate: string) => {
    setSelectedDate(nextDate);
    setSelectedAppFilter(null);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>

        {!hasAnyRecentData && (
          <button
            type="button"
            onClick={onLoadDemo}
            className="whitespace-nowrap rounded-lg border border-teal-300 bg-white px-3.5 py-2 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-200 dark:hover:bg-teal-950/50"
          >
            {t.loadDemo}
          </button>
        )}
      </div>

      {!hasDesktopAppTracker && !hasAnyRecentData && (
        <section className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-teal-200/70 bg-teal-50/70 px-4 py-3.5 dark:border-teal-900/60 dark:bg-teal-950/30">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300" />
            <p className="text-xs leading-relaxed text-teal-900/90 dark:text-teal-200/85">
              {t.emptyNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadDemo}
            className="shrink-0 whitespace-nowrap rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-200"
          >
            {t.loadDemo}
          </button>
        </section>
      )}

      <WeeklyScreenTimeCard
        selectedDate={selectedDate}
        todayKey={todayKey}
        lang={lang}
        useBengaliNumerals={bn}
        dailyStats={dailyStats}
        sessions={sessions}
        appSessions={appSessions}
        appIcons={appIcons}
        appDailyLimits={settings.appDailyLimits}
        selectedAppFilter={selectedAppFilter}
        onSelectDate={handleSelectDate}
        onSelectApp={setSelectedAppFilter}
        onSetAppDailyLimit={onSetAppDailyLimit}
      />
    </div>
  );
}
