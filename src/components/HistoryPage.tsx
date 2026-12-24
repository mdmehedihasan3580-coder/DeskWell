import { useMemo, useRef, useState } from 'react';
import {
  Award,
  Download,
  Flame,
  Footprints,
  Image as ImageIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppSettings, AppUsageSession, DailyStats, Session } from '../types';
import {
  calculateStreak,
  computeWeeklyInsights,
  evaluateBadges,
} from '../utils/health';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import { markBackupTimestamp } from '../utils/storage';
import { formatDigits, formatDurationShort, formatFriendlyDate, getLastNDates, shiftDateKey } from '../utils/time';
import { downloadWeeklySummaryCard } from '../utils/weeklyCard';
import { ConfirmDialog } from './ConfirmDialog';

interface HistoryPageProps {
  settings: AppSettings;
  dailyStats: Record<string, DailyStats>;
  sessions: Session[];
  appSessions?: AppUsageSession[];
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string, mode?: 'merge' | 'replace') => boolean;
  onClearAll: () => void;
  onLoadDemo: () => void;
}

export function HistoryPage({
  settings,
  dailyStats,
  sessions,
  appSessions = [],
  onExportCsv,
  onExportJson,
  onImportJson,
  onClearAll,
  onLoadDemo,
}: HistoryPageProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].history;

  const [range, setRange] = useState<'week' | 'month'>('week');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [pendingImportText, setPendingImportText] = useState<string | null>(null);
  const [cardSaved, setCardSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const tooltipStyle = useMemo(
    () => ({
      borderRadius: '10px',
      border: isDark ? '1px solid #25413E' : '1px solid #CBD5E1',
      backgroundColor: isDark ? '#142B2A' : '#FFFFFF',
      color: isDark ? '#F5FAF9' : '#0B1919',
      fontSize: '12px',
    }),
    [isDark]
  );

  const daysCount = range === 'week' ? 7 : 30;
  const dateKeys = useMemo(() => getLastNDates(daysCount), [daysCount]);

  const chartData = useMemo(
    () =>
      dateKeys.map((d) => {
        const s = dailyStats[d];
        return {
          date: d,
          label: formatFriendlyDate(
            d,
            lang,
            bn,
            range === 'week' ? { weekday: 'short' } : { month: 'short', day: 'numeric' }
          ),
          activeHours: s ? Number((s.activeSeconds / 3600).toFixed(2)) : 0,
          idleHours: s ? Number((s.idleSeconds / 3600).toFixed(2)) : 0,
          water: s ? s.waterCount : 0,
          stands: s ? s.standCount : 0,
        };
      }),
    [dateKeys, dailyStats, lang, bn, range]
  );

  const hasAnyData = useMemo(
    () =>
      chartData.some((d) => d.activeHours > 0 || d.water > 0 || d.stands > 0),
    [chartData]
  );

  const waterStreak = useMemo(
    () => calculateStreak(dailyStats, (s) => s.waterCount >= settings.dailyGoals.water),
    [dailyStats, settings.dailyGoals.water]
  );
  const standStreak = useMemo(
    () => calculateStreak(dailyStats, (s) => s.standCount >= settings.dailyGoals.stand),
    [dailyStats, settings.dailyGoals.stand]
  );

  const badges = useMemo(
    () => evaluateBadges(dailyStats, sessions, settings),
    [dailyStats, sessions, settings]
  );

  const insights = useMemo(() => computeWeeklyInsights(dailyStats), [dailyStats]);

  const weekComparison = useMemo(() => {
    const thisWeekDates = getLastNDates(7);
    const lastWeekEnd = shiftDateKey(thisWeekDates[0], -1);
    const lastWeekDates = getLastNDates(7, lastWeekEnd);
    const thisSet = new Set(thisWeekDates);
    const lastSet = new Set(lastWeekDates);

    const agg = (dates: string[]) => {
      let activeSec = 0;
      let water = 0;
      let stands = 0;
      let eye = 0;
      let scoreSum = 0;
      let scoreDays = 0;
      for (const d of dates) {
        const s = dailyStats[d];
        if (!s) continue;
        activeSec += s.activeSeconds;
        water += s.waterCount;
        stands += s.standCount;
        eye += s.eyeBreakCount;
        if (s.activeSeconds > 0 || s.waterCount > 0 || s.standCount > 0 || s.eyeBreakCount > 0) {
          scoreSum += s.score;
          scoreDays += 1;
        }
      }
      return {
        activeSec,
        water,
        stands,
        eye,
        avgScore: scoreDays > 0 ? Math.round(scoreSum / scoreDays) : 0,
      };
    };

    const cur = agg(thisWeekDates);
    const prev = agg(lastWeekDates);

    const appDeltaMap = new Map<string, { appName: string; curSec: number; prevSec: number }>();
    for (const s of appSessions) {
      const durSec = Math.max(0, (s.endTs - s.startTs) / 1000);
      if (durSec <= 0) continue;
      if (thisSet.has(s.date)) {
        const entry = appDeltaMap.get(s.appName) ?? { appName: s.appName, curSec: 0, prevSec: 0 };
        entry.curSec += durSec;
        appDeltaMap.set(s.appName, entry);
      } else if (lastSet.has(s.date)) {
        const entry = appDeltaMap.get(s.appName) ?? { appName: s.appName, curSec: 0, prevSec: 0 };
        entry.prevSec += durSec;
        appDeltaMap.set(s.appName, entry);
      }
    }

    const topAppChanges = Array.from(appDeltaMap.values())
      .map((entry) => ({
        ...entry,
        deltaSec: entry.curSec - entry.prevSec,
      }))
      .sort((a, b) => Math.abs(b.deltaSec) - Math.abs(a.deltaSec))
      .slice(0, 4);

    return { cur, prev, topAppChanges };
  }, [dailyStats, appSessions]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        try {
          JSON.parse(reader.result);
          setPendingImportText(reader.result);
        } catch {
          onImportJson(reader.result, 'replace');
        }
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleSaveWeeklyCard = async () => {
    await downloadWeeklySummaryCard({
      dailyStats,
      settings,
      waterStreak,
      standStreak,
    });
    setCardSaved(true);
    window.setTimeout(() => setCardSaved(false), 2600);
  };

  const insightSentence = !insights.hasComparison || insights.activeChangePercent === null
    ? t.insightNoCompare
    : insights.activeChangePercent < 0
      ? interpolate(t.insightLessSat, {
          pct: formatDigits(Math.abs(insights.activeChangePercent), lang, bn),
          thisH: formatDigits(insights.thisWeekActiveHours, lang, bn),
          lastH: formatDigits(insights.lastWeekActiveHours, lang, bn),
        })
      : insights.activeChangePercent > 0
        ? interpolate(t.insightMoreSat, {
            pct: formatDigits(insights.activeChangePercent, lang, bn),
            thisH: formatDigits(insights.thisWeekActiveHours, lang, bn),
            lastH: formatDigits(insights.lastWeekActiveHours, lang, bn),
          })
        : interpolate(t.insightSameSat, {
            thisH: formatDigits(insights.thisWeekActiveHours, lang, bn),
          });

  const badgeText = (id: string) => {
    const map = t.badges as Record<string, { title: string; desc: string }>;
    return map[id] ?? { title: id, desc: '' };
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header + Range Segmented Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{t.subtitle}</p>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#25413E] dark:bg-[#0F2120] sm:flex sm:items-center">
          <button
            type="button"
            onClick={() => setRange('week')}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:py-1.5 ${
              range === 'week'
                ? 'bg-white text-[#0B1919] shadow-xs dark:bg-[#60E5C6] dark:text-[#0B1919]'
                : 'text-slate-600 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
            }`}
          >
            {t.weekly}
          </button>
          <button
            type="button"
            onClick={() => setRange('month')}
            className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              range === 'month'
                ? 'bg-white text-[#0B1919] shadow-xs dark:bg-[#60E5C6] dark:text-[#0B1919]'
                : 'text-slate-600 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
            }`}
          >
            {t.monthly}
          </button>
        </div>
      </div>

      {/* Weekly Summary Insight + Streaks */}
      <section className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 surface-card lg:col-span-6">
          <h2 className="text-sm font-semibold text-[#008477] dark:text-[#60E5C6]">
            {t.insightsTitle}
          </h2>
          <p className="mt-2.5 text-lg font-medium leading-snug text-slate-900 dark:text-slate-50">
            {insightSentence}
          </p>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {interpolate(t.insightAvgSummary, {
              water: formatDigits(insights.thisWeekAvgWater, lang, bn),
              stand: formatDigits(insights.thisWeekAvgStands, lang, bn),
              score: formatDigits(insights.thisWeekAvgScore, lang, bn),
            })}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 surface-card">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-medium">{t.waterStreak}</span>
              <Flame className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
            </div>
            <div className="mt-4">
              <p className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-50 sm:text-3xl">
                {formatDigits(waterStreak, lang, bn)}{' '}
                <span className="text-xs font-normal text-slate-400 sm:text-sm">{t.daysUnit}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.goalLabel}: {formatDigits(settings.dailyGoals.water, lang, bn)}{' '}
                {TRANSLATIONS[lang].dashboard.glassesUnit}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 surface-card">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-medium">{t.standStreak}</span>
              <Footprints className="h-4 w-4 text-[#9DC211] dark:text-[#D5FA42]" />
            </div>
            <div className="mt-4">
              <p className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-50 sm:text-3xl">
                {formatDigits(standStreak, lang, bn)}{' '}
                <span className="text-xs font-normal text-slate-400 sm:text-sm">{t.daysUnit}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.goalLabel}: {formatDigits(settings.dailyGoals.stand, lang, bn)}{' '}
                {TRANSLATIONS[lang].dashboard.timesUnit}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* This Week vs Last Week Comparison Card */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.compareTitle}
          </h2>
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#008477] dark:bg-[#60E5C6]" />
              {t.compareThisWeek}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600" />
              {t.compareLastWeek}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            {
              key: 'active',
              label: t.compareActiveTime,
              cur: formatDurationShort(weekComparison.cur.activeSec, lang, bn),
              prev: formatDurationShort(weekComparison.prev.activeSec, lang, bn),
              delta: weekComparison.cur.activeSec - weekComparison.prev.activeSec,
              deltaText: formatDurationShort(
                Math.abs(weekComparison.cur.activeSec - weekComparison.prev.activeSec),
                lang,
                bn
              ),
              higherIsBetter: false,
            },
            {
              key: 'water',
              label: t.compareWater,
              cur: formatDigits(weekComparison.cur.water, lang, bn),
              prev: formatDigits(weekComparison.prev.water, lang, bn),
              delta: weekComparison.cur.water - weekComparison.prev.water,
              deltaText: formatDigits(Math.abs(weekComparison.cur.water - weekComparison.prev.water), lang, bn),
              higherIsBetter: true,
            },
            {
              key: 'stands',
              label: t.compareStands,
              cur: formatDigits(weekComparison.cur.stands, lang, bn),
              prev: formatDigits(weekComparison.prev.stands, lang, bn),
              delta: weekComparison.cur.stands - weekComparison.prev.stands,
              deltaText: formatDigits(Math.abs(weekComparison.cur.stands - weekComparison.prev.stands), lang, bn),
              higherIsBetter: true,
            },
            {
              key: 'eye',
              label: t.compareEyeBreaks,
              cur: formatDigits(weekComparison.cur.eye, lang, bn),
              prev: formatDigits(weekComparison.prev.eye, lang, bn),
              delta: weekComparison.cur.eye - weekComparison.prev.eye,
              deltaText: formatDigits(Math.abs(weekComparison.cur.eye - weekComparison.prev.eye), lang, bn),
              higherIsBetter: true,
            },
            {
              key: 'score',
              label: t.compareScore,
              cur: formatDigits(weekComparison.cur.avgScore, lang, bn),
              prev: formatDigits(weekComparison.prev.avgScore, lang, bn),
              delta: weekComparison.cur.avgScore - weekComparison.prev.avgScore,
              deltaText: formatDigits(Math.abs(weekComparison.cur.avgScore - weekComparison.prev.avgScore), lang, bn),
              higherIsBetter: true,
            },
          ].map((m) => {
            const isPositive = m.delta > 0;
            const isGood = m.delta === 0 ? null : m.higherIsBetter ? m.delta > 0 : m.delta < 0;
            return (
              <div
                key={m.key}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800/80 dark:bg-slate-900/45"
              >
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {m.label}
                </p>
                <p className="font-mono-num mt-1.5 text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {m.cur}
                </p>
                <div className="font-mono-num mt-1 flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-slate-400 dark:text-slate-500">
                    {t.compareLastWeek}: {m.prev}
                  </span>
                  {m.delta !== 0 && (
                    <span
                      className={`font-semibold ${
                        isGood
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {isPositive ? '↑' : '↓'} {m.deltaText}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Top Changed Apps Across the Two Weeks */}
        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800/80">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {t.compareTopAppsTitle}
          </p>
          {weekComparison.topAppChanges.length === 0 ? (
            <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
              {t.compareNoApps}
            </p>
          ) : (
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {weekComparison.topAppChanges.map((item) => {
                const up = item.deltaSec >= 0;
                return (
                  <div
                    key={item.appName}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs dark:border-slate-800/70 dark:bg-slate-900/35"
                  >
                    <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                      {item.appName}
                    </span>
                    <span className="font-mono-num shrink-0 text-slate-500 dark:text-slate-400">
                      {formatDurationShort(item.curSec, lang, bn)} vs{' '}
                      {formatDurationShort(item.prevSec, lang, bn)}{' '}
                      <strong
                        className={
                          up
                            ? 'text-teal-700 dark:text-teal-300'
                            : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        ({up ? '↑' : '↓'} {formatDurationShort(Math.abs(item.deltaSec), lang, bn)})
                      </strong>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Charts */}
      {!hasAnyData ? (
        <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-8 text-center dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-10">
          <p className="text-base font-medium text-slate-800 dark:text-slate-200">
            {t.emptyChartsTitle}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {t.emptyChartsBody}
          </p>
          <button
            type="button"
            onClick={onLoadDemo}
            className="mt-5 rounded-xl bg-[#D5FA42] px-5 py-2.5 text-sm font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
          >
            {TRANSLATIONS[lang].settings.loadDemoBtn}
          </button>
        </section>
      ) : (
        <div className="space-y-5">
          {/* Screen Time Chart */}
          <section className="surface-card rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-[#25413E] dark:bg-[#142B2A]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                {t.screenTimeChart}
              </h2>
              <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-[#A5BFBC]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#008477] dark:bg-[#60E5C6]" />
                  {t.activeHours}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#9DC211] dark:bg-[#D5FA42]" />
                  {lang === 'bn' ? 'সর্বশেষ' : 'Latest'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-400 dark:bg-[#3A5A56]" />
                  {t.idleHours}
                </span>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,191,188,0.18)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#A5BFBC' }}
                    axisLine={false}
                    tickLine={false}
                    interval={range === 'month' ? 3 : 0}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#A5BFBC' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(96,229,198,0.08)' }}
                    contentStyle={tooltipStyle}
                  />
                  <Bar
                    dataKey="activeHours"
                    name={t.activeHours}
                    stackId="a"
                    radius={[0, 0, 4, 4]}
                  >
                    {chartData.map((_, idx) => (
                      <Cell
                        key={`st-${idx}`}
                        fill={idx === chartData.length - 1 ? '#D5FA42' : '#60E5C6'}
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="idleHours"
                    name={t.idleHours}
                    stackId="a"
                    fill="#3A5A56"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Water & Stand-ups side-by-side */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="surface-card rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-[#25413E] dark:bg-[#142B2A]">
              <h2 className="mb-4 text-base font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                {t.waterChart}
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,191,188,0.18)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#A5BFBC' }}
                      axisLine={false}
                      tickLine={false}
                      interval={range === 'month' ? 4 : 0}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#A5BFBC' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(56,189,248,0.10)' }}
                      contentStyle={tooltipStyle}
                    />
                    <ReferenceLine
                      y={settings.dailyGoals.water}
                      stroke="#38BDF8"
                      strokeDasharray="4 4"
                    />
                    <Bar
                      dataKey="water"
                      name={t.glasses}
                      radius={[6, 6, 0, 0]}
                    >
                      {chartData.map((_, idx) => (
                        <Cell
                          key={`w-${idx}`}
                          fill={idx === chartData.length - 1 ? '#38BDF8' : '#0EA5E9'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="surface-card rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-[#25413E] dark:bg-[#142B2A]">
              <h2 className="mb-4 text-base font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                {t.standChart}
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,191,188,0.18)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#A5BFBC' }}
                      axisLine={false}
                      tickLine={false}
                      interval={range === 'month' ? 4 : 0}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#A5BFBC' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(96,229,198,0.08)' }}
                      contentStyle={tooltipStyle}
                    />
                    <ReferenceLine
                      y={settings.dailyGoals.stand}
                      stroke="#D5FA42"
                      strokeDasharray="4 4"
                    />
                    <Bar
                      dataKey="stands"
                      name={t.standUps}
                      radius={[6, 6, 0, 0]}
                    >
                      {chartData.map((_, idx) => (
                        <Cell
                          key={`s-${idx}`}
                          fill={idx === chartData.length - 1 ? '#D5FA42' : '#008477'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Achievements / Badges */}
      <section className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 surface-card">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.badgesTitle}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => {
            const info = badgeText(b.id);
            const pct = Math.round((b.progress / Math.max(1, b.target)) * 100);
            return (
              <div
                key={b.id}
                className={`rounded-xl border p-4 transition-colors ${
                  b.unlocked
                    ? 'border-[#9DC211]/50 bg-[#D5FA42]/10 dark:border-[#D5FA42]/35 dark:bg-[#D5FA42]/8'
                    : 'border-slate-200/80 bg-slate-50/40 dark:border-[#25413E] dark:bg-[#0F2120]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <Award
                    className={`h-5 w-5 shrink-0 ${
                      b.unlocked
                        ? 'text-[#6F8D00] dark:text-[#D5FA42]'
                        : 'text-slate-400 dark:text-[#A5BFBC]/50'
                    }`}
                  />
                  <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {formatDigits(b.progress, lang, bn)}/{formatDigits(b.target, lang, bn)}
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {info.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {info.desc}
                </p>
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#25413E]">
                  <div
                    className={`h-full rounded-full ${
                      b.unlocked ? 'bg-[#9DC211] dark:bg-[#D5FA42]' : 'bg-slate-400 dark:bg-[#3A5A56]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Export / Import / Clear Data */}
      <section className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 surface-card">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.dataControlsTitle}
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveWeeklyCard}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50/80 px-4 py-2 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-100/80 dark:border-teal-800/70 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-900/50"
          >
            <ImageIcon className="h-4 w-4" />
            <span>{cardSaved ? t.weeklyCardDownloaded : t.exportWeeklyCard}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onExportCsv();
              markBackupTimestamp();
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            <span>{t.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onExportJson();
              markBackupTimestamp();
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            <span>{t.exportJson}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" />
            <span>{t.importJson}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/30 sm:ml-auto"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.clearAll}</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={clearConfirmOpen}
        title={t.clearConfirmTitle}
        body={t.clearConfirmBody}
        confirmLabel={t.clearAll}
        cancelLabel={TRANSLATIONS[lang].common.cancel}
        destructive
        onConfirm={() => {
          onClearAll();
          setClearConfirmOpen(false);
        }}
        onCancel={() => setClearConfirmOpen(false)}
      />

      {pendingImportText !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingImportText(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-2xl backdrop-blur-xl animate-gentle-pop dark:border-slate-800/80 dark:bg-[#101917]/95"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              {t.importChoiceTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.importChoiceBody}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onImportJson(pendingImportText, 'merge');
                  setPendingImportText(null);
                }}
                className="w-full rounded-xl bg-[#D5FA42] px-4 py-2.5 text-sm font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
              >
                {t.importMergeBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  onImportJson(pendingImportText, 'replace');
                  setPendingImportText(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.importReplaceBtn}
              </button>
              <button
                type="button"
                onClick={() => setPendingImportText(null)}
                className="w-full rounded-xl px-4 py-2 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                {TRANSLATIONS[lang].common.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
