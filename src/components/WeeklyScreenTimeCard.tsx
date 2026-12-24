import { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Hourglass, X } from 'lucide-react';
import type { AppUsageSession, DailyStats, Language, Session } from '../types';
import { getAppColor } from '../utils/appNames';
import { TRANSLATIONS } from '../utils/i18n';
import {
  formatDigits,
  formatDurationLong,
  formatDurationShort,
  formatFriendlyDate,
  getLastNDates,
  shiftDateKey,
} from '../utils/time';
import { AppIcon } from './AppIcon';

type MetricMode = 'screen' | 'pc_on' | 'apps';

interface WeeklyScreenTimeCardProps {
  selectedDate: string;
  todayKey: string;
  lang: Language;
  useBengaliNumerals: boolean;
  dailyStats: Record<string, DailyStats>;
  sessions: Session[];
  appSessions: AppUsageSession[];
  appIcons?: Record<string, string>;
  appDailyLimits?: Record<string, number>;
  selectedAppFilter: string | null;
  onSelectDate: (dateKey: string) => void;
  onSelectApp: (appName: string | null) => void;
  onSetAppDailyLimit: (appName: string, minutes: number | null) => void;
}

interface DaySummaryRow {
  date: string;
  weekdayShort: string;
  fullLabel: string;
  screenSec: number;
  pcOnSec: number;
  appSec: number;
  metricSec: number;
  topAppName: string | null;
}

interface DayAppItem {
  appName: string;
  color: string;
  totalSec: number;
}

const PRESET_LIMITS = [30, 60, 120, 180, 240];

export function WeeklyScreenTimeCard({
  selectedDate,
  todayKey,
  lang,
  useBengaliNumerals: bn,
  dailyStats,
  sessions,
  appSessions,
  appIcons = {},
  appDailyLimits = {},
  selectedAppFilter,
  onSelectDate,
  onSelectApp,
  onSetAppDailyLimit,
}: WeeklyScreenTimeCardProps) {
  const t = TRANSLATIONS[lang].apps;
  const [mode, setMode] = useState<MetricMode>('pc_on');
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [editingLimitApp, setEditingLimitApp] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [showAllApps, setShowAllApps] = useState(false);

  // Anchor the 7-day rolling window so it ends on today by default,
  // and shifts backward seamlessly if the user picks an older date.
  const [windowEndDate, setWindowEndDate] = useState<string>(todayKey);

  const effectiveWindowEnd = useMemo(() => {
    const startOfWindow = shiftDateKey(windowEndDate, -6);
    if (selectedDate > todayKey) return todayKey;
    if (selectedDate > windowEndDate) return selectedDate;
    if (selectedDate < startOfWindow) return shiftDateKey(selectedDate, 6) > todayKey ? todayKey : shiftDateKey(selectedDate, 6);
    return windowEndDate > todayKey ? todayKey : windowEndDate;
  }, [windowEndDate, selectedDate, todayKey]);

  const dateKeys = useMemo(
    () => getLastNDates(7, effectiveWindowEnd),
    [effectiveWindowEnd]
  );

  // Index app seconds per date and per app in a single O(N) pass for low RAM & fast renders
  const { appTotalsByDate, appsListByDate } = useMemo(() => {
    const dateSet = new Set(dateKeys);
    const byDateTotal = new Map<string, number>();
    const byDateApp = new Map<string, Map<string, number>>();

    for (const s of appSessions) {
      if (!dateSet.has(s.date) || s.endTs <= s.startTs) continue;
      const durSec = (s.endTs - s.startTs) / 1000;
      byDateTotal.set(s.date, (byDateTotal.get(s.date) ?? 0) + durSec);

      let appMap = byDateApp.get(s.date);
      if (!appMap) {
        appMap = new Map<string, number>();
        byDateApp.set(s.date, appMap);
      }
      appMap.set(s.appName, (appMap.get(s.appName) ?? 0) + durSec);
    }

    const sortedByDate = new Map<string, DayAppItem[]>();
    for (const dk of dateKeys) {
      const appMap = byDateApp.get(dk);
      if (!appMap) {
        sortedByDate.set(dk, []);
        continue;
      }
      const list: DayAppItem[] = Array.from(appMap.entries())
        .map(([appName, totalSec]) => ({
          appName,
          color: getAppColor(appName),
          totalSec,
        }))
        .sort((a, b) => b.totalSec - a.totalSec);
      sortedByDate.set(dk, list);
    }

    return { appTotalsByDate: byDateTotal, appsListByDate: sortedByDate };
  }, [appSessions, dateKeys]);

  // Fallback session totals per date in case dailyStats is missing/older than live sessions
  const sessionTotalsByDate = useMemo(() => {
    const dateSet = new Set(dateKeys);
    const map = new Map<string, { active: number; totalOn: number }>();
    for (const s of sessions) {
      if (!dateSet.has(s.date) || s.endTs <= s.startTs) continue;
      const durSec = (s.endTs - s.startTs) / 1000;
      const cur = map.get(s.date) ?? { active: 0, totalOn: 0 };
      if (s.type === 'active') cur.active += durSec;
      cur.totalOn += durSec;
      map.set(s.date, cur);
    }
    return map;
  }, [sessions, dateKeys]);

  const days = useMemo<DaySummaryRow[]>(() => {
    return dateKeys.map((dk) => {
      const stats = dailyStats[dk];
      const sess = sessionTotalsByDate.get(dk);
      const appSec = appTotalsByDate.get(dk) ?? 0;

      const screenSec = Math.max(stats?.activeSeconds ?? 0, sess?.active ?? 0);
      const statsOnSec = stats
        ? stats.activeSeconds + stats.idleSeconds + stats.breakSeconds
        : 0;
      const pcOnSec = Math.max(statsOnSec, sess?.totalOn ?? 0, appSec);

      const resolvedScreen = screenSec > 0 ? screenSec : appSec;
      const metricSec =
        mode === 'screen' ? resolvedScreen : mode === 'pc_on' ? pcOnSec : appSec;

      const topApp = appsListByDate.get(dk)?.[0] ?? null;

      return {
        date: dk,
        weekdayShort: formatFriendlyDate(dk, lang, bn, { weekday: 'short' }),
        fullLabel: formatFriendlyDate(dk, lang, bn, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
        screenSec: resolvedScreen,
        pcOnSec,
        appSec,
        metricSec,
        topAppName: topApp?.appName ?? null,
      };
    });
  }, [dateKeys, dailyStats, sessionTotalsByDate, appTotalsByDate, appsListByDate, mode, lang, bn]);

  // Selected day data (falls back gracefully if selectedDate is outside window)
  const activeDayRow =
    days.find((d) => d.date === selectedDate) ?? days[days.length - 1];
  const inspectedRow =
    (hoveredDate ? days.find((d) => d.date === hoveredDate) : null) ?? activeDayRow;

  const selectedDayApps = useMemo(() => {
    const inWindow = appsListByDate.get(selectedDate);
    if (inWindow) return inWindow;
    const map = new Map<string, number>();
    for (const s of appSessions) {
      if (s.date !== selectedDate || s.endTs <= s.startTs) continue;
      map.set(s.appName, (map.get(s.appName) ?? 0) + (s.endTs - s.startTs) / 1000);
    }
    return Array.from(map.entries())
      .map(([appName, totalSec]) => ({
        appName,
        color: getAppColor(appName),
        totalSec,
      }))
      .sort((a, b) => b.totalSec - a.totalSec);
  }, [appsListByDate, appSessions, selectedDate]);

  const weeklyTotalSec = useMemo(
    () => days.reduce((sum, d) => sum + d.metricSec, 0),
    [days]
  );
  const activeDayCount = useMemo(
    () => days.filter((d) => d.metricSec > 0).length,
    [days]
  );
  const weeklyAvgSec = activeDayCount > 0 ? weeklyTotalSec / activeDayCount : 0;

  // Clean integer-hour Y-axis scale (0h..5h default like screenshot, grows cleanly if user sits longer)
  const { maxHours, gridTicks } = useMemo(() => {
    const peakSec = days.reduce((m, d) => Math.max(m, d.metricSec), 0);
    const peakHrs = peakSec / 3600;
    let ceilHrs = Math.max(5, Math.ceil(peakHrs));
    let step = 1;
    if (ceilHrs > 12) {
      step = 4;
      ceilHrs = Math.ceil(ceilHrs / 4) * 4;
    } else if (ceilHrs > 7) {
      step = 2;
      ceilHrs = Math.ceil(ceilHrs / 2) * 2;
    }
    const ticks: number[] = [];
    for (let h = 0; h <= ceilHrs; h += step) {
      ticks.push(h);
    }
    return { maxHours: ceilHrs, gridTicks: ticks };
  }, [days]);

  const modeLabel =
    mode === 'screen'
      ? t.modeScreenTime
      : mode === 'pc_on'
        ? t.modePcOnTime
        : t.modeAppTime;

  const handleStepDay = (delta: number) => {
    const next = shiftDateKey(selectedDate, delta);
    if (next > todayKey) return;
    setEditingLimitApp(null);
    onSelectDate(next);
    const windowStart = shiftDateKey(effectiveWindowEnd, -6);
    if (next < windowStart) {
      setWindowEndDate(shiftDateKey(effectiveWindowEnd, -1));
    } else if (next > effectiveWindowEnd) {
      setWindowEndDate(next > todayKey ? todayKey : next);
    }
  };

  const handleJumpToday = () => {
    setEditingLimitApp(null);
    setWindowEndDate(todayKey);
    onSelectDate(todayKey);
  };

  const topAppSec = selectedDayApps[0]?.totalSec ?? 0;

  return (
    <section className="surface-card rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#25413E] dark:bg-[#142B2A] sm:p-6">
      {/* Top Bar: title + centered mode selector + compact 7-day summary */}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
            {t.weeklyTitle}
          </h2>
          <p className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-[#A5BFBC]">
            {t.weeklyTotalLabel}:{' '}
            <strong className="font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
              {formatDurationShort(weeklyTotalSec, lang, bn)}
            </strong>{' '}
            · {t.weeklyAvgLabel}:{' '}
            <strong className="font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
              {formatDurationShort(weeklyAvgSec, lang, bn)}
            </strong>
          </p>
        </div>

        {/* Mode Dropdown matching the Digital Wellbeing "Screen time ▾" button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setModeMenuOpen((v) => !v)}
            aria-expanded={modeMenuOpen}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#008477]/25 bg-[#008477]/10 px-4 text-xs font-semibold text-[#008477] transition-colors hover:bg-[#008477]/15 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#60E5C6] dark:hover:bg-[#193533]"
          >
            <span>{modeLabel}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${modeMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {modeMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setModeMenuOpen(false)}
                aria-hidden="true"
              />
              <div
                className="absolute right-0 z-20 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
                role="menu"
              >
                {(['screen', 'pc_on', 'apps'] as MetricMode[]).map((m) => {
                  const label =
                    m === 'screen'
                      ? t.modeScreenTime
                      : m === 'pc_on'
                        ? t.modePcOnTime
                        : t.modeAppTime;
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMode(m);
                        setModeMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-200'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{label}</span>
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Big Centered Duration + Date */}
      <div className="mt-5 text-center">
        <p className="font-mono-num text-3xl font-semibold tracking-tight text-[#0B1919] dark:text-[#F5FAF9] sm:text-4xl">
          {formatDurationLong(inspectedRow?.metricSec ?? 0, lang, bn)}
        </p>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-[#A5BFBC]">
          {inspectedRow?.fullLabel}
          {inspectedRow?.date === todayKey && (
            <span className="ml-1.5 rounded bg-[#008477]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#008477] dark:bg-[#D5FA42]/18 dark:text-[#D5FA42]">
              {t.weeklyTodayTag}
            </span>
          )}
        </p>
      </div>

      {/* 7-Day Interactive Vertical Bar Chart (Zero-dependency, ultra-lightweight) */}
      <div className="mt-6 select-none">
        <div className="relative h-44 w-full pr-9 sm:h-48">
          {/* Horizontal hour gridlines with right-aligned labels */}
          {gridTicks.map((tickHour) => {
            const bottomPct = (tickHour / maxHours) * 100;
            return (
              <div
                key={tickHour}
                style={{ bottom: `${bottomPct}%` }}
                className="pointer-events-none absolute inset-x-0 flex items-center"
              >
                <div className="h-px flex-1 bg-slate-200/80 dark:bg-[#25413E]" />
                <span className="font-mono-num ml-2 w-7 text-right text-[11px] text-slate-400 dark:text-[#A5BFBC]">
                  {formatDigits(tickHour, lang, bn)}
                  {t.weeklyHourUnit}
                </span>
              </div>
            );
          })}

          {/* 7 clickable bar columns */}
          <div className="relative z-10 grid h-full grid-cols-7 items-end gap-1.5 px-0.5 sm:gap-3.5 sm:px-3">
            {days.map((day, dayIndex) => {
              const isSelected = day.date === selectedDate;
              const isHovered = day.date === hoveredDate;
              const isLatest = day.date === todayKey || dayIndex === days.length - 1;
              const heightPct =
                day.metricSec > 0
                  ? Math.max(3, Math.min(100, (day.metricSec / (maxHours * 3600)) * 100))
                  : 0;
              const tooltipText = `${day.fullLabel}: ${formatDurationLong(day.metricSec, lang, bn)}${
                day.topAppName ? ` · ${day.topAppName}` : ''
              }`;

              return (
                <button
                  key={day.date}
                  type="button"
                  title={tooltipText}
                  aria-label={tooltipText}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredDate(day.date)}
                  onMouseLeave={() => setHoveredDate(null)}
                  onFocus={() => setHoveredDate(day.date)}
                  onBlur={() => setHoveredDate(null)}
                  onClick={() => {
                    setEditingLimitApp(null);
                    onSelectDate(day.date);
                  }}
                  className="group flex h-full w-full flex-col items-center justify-end focus:outline-none"
                >
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[44px] rounded-t-md transition-all duration-200 sm:rounded-t-lg ${
                      isLatest
                        ? 'bg-[#D5FA42] ring-1 ring-[#008477]/20 dark:bg-[#D5FA42] dark:ring-0'
                        : isSelected
                          ? 'bg-[#008477] dark:bg-[#60E5C6]'
                          : isHovered
                            ? 'bg-[#008477]/75 dark:bg-[#60E5C6]/80'
                            : 'bg-[#008477]/35 dark:bg-[#60E5C6]/45'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Weekday labels row (matches bar container width for exact alignment) */}
        <div className="mt-2 pr-9">
          <div className="grid grid-cols-7 gap-2 px-1 sm:gap-3.5 sm:px-3">
            {days.map((day, dayIndex) => {
              const isSelected = day.date === selectedDate;
              const isLatest = day.date === todayKey || dayIndex === days.length - 1;
              return (
                <button
                  key={`lbl-${day.date}`}
                  type="button"
                  onClick={() => {
                    setEditingLimitApp(null);
                    onSelectDate(day.date);
                  }}
                  className={`truncate text-center text-[11px] transition-colors ${
                    isLatest
                      ? 'font-semibold text-[#008477] dark:text-[#D5FA42]'
                      : isSelected
                        ? 'font-semibold text-[#008477] dark:text-[#60E5C6]'
                        : 'font-medium text-slate-500 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
                  }`}
                >
                  {day.weekdayShort}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Date Stepper Bar (< Sun, Dec 13 >) */}
      <div className="mt-5 flex items-center justify-between border-y border-slate-100 py-2.5 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => handleStepDay(-1)}
          aria-label={t.prevDay}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleJumpToday}
          title={selectedDate !== todayKey ? t.weeklyBackToToday : undefined}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-1 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <span>
            {formatFriendlyDate(selectedDate, lang, bn, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </span>
          {selectedDate !== todayKey && (
            <span className="text-[11px] font-medium text-[#008477] dark:text-[#60E5C6]">
              ({t.today})
            </span>
          )}
        </button>

        <button
          type="button"
          disabled={selectedDate >= todayKey}
          onClick={() => handleStepDay(1)}
          aria-label={t.nextDay}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Selected Day Ranked App Activity List (Most Used -> Least Used) */}
      <div className="mt-3">
        {selectedDayApps.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.weeklyNoAppsDay}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {(showAllApps ? selectedDayApps : selectedDayApps.slice(0, 5)).map((app, index) => {
              const isFiltered = selectedAppFilter === app.appName;
              const limitMin = appDailyLimits[app.appName];
              const hasLimit = typeof limitMin === 'number' && limitMin > 0;
              const overLimit = hasLimit && app.totalSec >= limitMin * 60;
              const barPct =
                topAppSec > 0 ? Math.max(4, Math.round((app.totalSec / topAppSec) * 100)) : 0;
              const isEditingLimit = editingLimitApp === app.appName;

              return (
                <li key={app.appName} className="py-1">
                  <div
                    className={`flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors ${
                      isFiltered
                        ? 'bg-[#008477]/10 dark:bg-[#193533]'
                        : 'hover:bg-slate-50/90 dark:hover:bg-[#0F2120]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectApp(isFiltered ? null : app.appName)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <AppIcon
                        appName={app.appName}
                        iconDataUrl={appIcons[app.appName]}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {app.appName}
                          </span>
                          {index === 0 && (
                            <span className="rounded bg-teal-100/90 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-950/80 dark:text-teal-300">
                              {t.weeklyMostUsedBadge}
                            </span>
                          )}
                          {overLimit && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                              {t.limitExceededBadge}
                            </span>
                          )}
                        </div>
                        <p className="font-mono-num mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {formatDurationLong(app.totalSec, lang, bn)}
                          {hasLimit && (
                            <span className="ml-2 text-[11px] text-slate-400 dark:text-slate-500">
                              · {formatDurationShort(limitMin * 60, lang, bn)} {t.limitLabel}
                            </span>
                          )}
                        </p>
                        <div className="mt-1.5 h-1 w-full max-w-[260px] overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: overLimit ? '#D97706' : app.color,
                            }}
                            className="h-full rounded-full transition-all duration-300"
                          />
                        </div>
                      </div>
                    </button>

                    {/* Right Hourglass Quick-Limit Trigger (matching screenshot) */}
                    <div className="flex shrink-0 items-center border-l border-slate-200/80 pl-3 dark:border-slate-700/80">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingLimitApp((cur) => (cur === app.appName ? null : app.appName))
                        }
                        title={t.weeklyLimitTooltip}
                        aria-label={`${app.appName} ${t.weeklyLimitTooltip}`}
                        aria-expanded={isEditingLimit}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                          overLimit
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : hasLimit || isEditingLimit
                              ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        <Hourglass className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Compact Inline Limit Editor (supports "No limit" + presets + custom minutes) */}
                  {isEditingLimit && (
                    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2 text-xs dark:border-[#25413E] dark:bg-[#0F2120] sm:ml-12 sm:mr-2">
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {t.weeklySetLimitLabel}:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSetAppDailyLimit(app.appName, null);
                          setEditingLimitApp(null);
                        }}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                          !hasLimit
                            ? 'bg-[#008477] text-white dark:bg-[#60E5C6] dark:text-[#0B1919]'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
                        }`}
                      >
                        {t.noLimit}
                      </button>
                      {PRESET_LIMITS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            onSetAppDailyLimit(app.appName, m);
                            setEditingLimitApp(null);
                          }}
                          className={`font-mono-num rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                            limitMin === m
                              ? 'bg-[#008477] text-white dark:bg-[#60E5C6] dark:text-[#0B1919]'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
                          }`}
                        >
                          {formatDurationShort(m * 60, lang, bn)}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        placeholder={t.limitCustomPlaceholder}
                        value={hasLimit ? limitMin : ''}
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          if (!e.target.value || raw <= 0) {
                            onSetAppDailyLimit(app.appName, null);
                          } else {
                            onSetAppDailyLimit(app.appName, Math.min(1440, raw));
                          }
                        }}
                        className="font-mono-num h-7 w-16 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingLimitApp(null)}
                        aria-label={TRANSLATIONS[lang].common.close}
                        className="ml-auto rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {selectedDayApps.length > 5 && (
          <button
            type="button"
            onClick={() => setShowAllApps((prev) => !prev)}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-slate-100 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#D5FA42] dark:hover:bg-[#193533]"
          >
            {showAllApps ? (
              <>
                <span>{lang === 'bn' ? 'কম দেখুন' : 'Show less'}</span>
                <ChevronUp className="h-4 w-4 shrink-0" />
              </>
            ) : (
              <>
                <span>
                  {lang === 'bn'
                    ? `আরও দেখুন (${formatDigits(selectedDayApps.length - 5, lang, bn)})`
                    : `See more (${formatDigits(selectedDayApps.length - 5, lang, bn)})`}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0" />
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
