import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AppSettings, DailyStats, Session, SessionType } from '../types';
import { calculateLongestActiveStreak } from '../utils/health';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import {
  formatClockTime,
  formatDigits,
  formatDurationShort,
  formatFriendlyDate,
  getDayStartTs,
  getLocalDateKey,
  shiftDateKey,
} from '../utils/time';

interface TimelinePageProps {
  settings: AppSettings;
  sessions: Session[];
  dailyStats: Record<string, DailyStats>;
  onLoadDemo: () => void;
}

const HOUR_MARKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];

export function TimelinePage({
  settings,
  sessions,
  dailyStats,
  onLoadDemo,
}: TimelinePageProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].timeline;
  const todayKey = getLocalDateKey();

  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [filterType, setFilterType] = useState<'all' | SessionType>('all');
  const [hovered, setHovered] = useState<Session | null>(null);

  const dayStart = getDayStartTs(selectedDate);
  const dayMs = 86_400_000;

  const daySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.date === selectedDate)
        .sort((a, b) => a.startTs - b.startTs),
    [sessions, selectedDate]
  );

  const filteredSessions = useMemo(
    () =>
      filterType === 'all'
        ? daySessions
        : daySessions.filter((s) => s.type === filterType),
    [daySessions, filterType]
  );

  const activeSessions = daySessions.filter((s) => s.type === 'active');
  const firstActivity = activeSessions.length > 0 ? activeSessions[0].startTs : null;
  const lastActivity =
    activeSessions.length > 0 ? activeSessions[activeSessions.length - 1].endTs : null;

  const statsActiveSec =
    dailyStats[selectedDate]?.activeSeconds ??
    activeSessions.reduce((acc, s) => acc + Math.max(0, (s.endTs - s.startTs) / 1000), 0);

  const longestStreakSec = useMemo(
    () => calculateLongestActiveStreak(daySessions),
    [daySessions]
  );

  const exceededLimit =
    settings.screenLimitEnabled && statsActiveSec > settings.dailyScreenLimitHours * 3600;

  const typeLabel = (type: SessionType) =>
    type === 'active' ? t.typeActive : type === 'idle' ? t.typeIdle : t.typeBreak;

  const typeColorClass = (type: SessionType) =>
    type === 'active'
      ? 'bg-emerald-600 dark:bg-emerald-500'
      : type === 'idle'
        ? 'bg-slate-400 dark:bg-slate-500'
        : 'bg-blue-600 dark:bg-blue-500';

  const typeTextClass = (type: SessionType) =>
    type === 'active'
      ? 'text-emerald-700 dark:text-emerald-400'
      : type === 'idle'
        ? 'text-slate-600 dark:text-slate-300'
        : 'text-blue-700 dark:text-blue-400';

  return (
    <div className="space-y-6">
      {/* Header + Date Picker */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
            aria-label={t.prevDay}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            type="date"
            value={selectedDate}
            max={todayKey}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            aria-label={formatFriendlyDate(selectedDate, lang, bn)}
            className="font-mono-num h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            disabled={selectedDate >= todayKey}
            onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
            aria-label={t.nextDay}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t.today}
            </button>
          )}
        </div>
      </div>

      {/* 24-Hour Horizontal Timeline Strip */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-6 dark:border-slate-800/80 dark:bg-[#111A18]/95">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600 dark:bg-emerald-500" />
              {t.legendActive}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-400 dark:bg-slate-500" />
              {t.legendIdle}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
              {t.legendBreak}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-slate-50 timeline-off-pattern dark:border-slate-700 dark:bg-slate-900" />
              {t.legendOff}
            </span>
          </div>

          {settings.screenLimitEnabled && (
            <span
              className={`text-xs font-medium ${
                exceededLimit
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {interpolate(exceededLimit ? t.limitExceeded : t.limitStatusOk, {
                h: formatDigits(settings.dailyScreenLimitHours, lang, bn),
              })}
            </span>
          )}
        </div>

        {/* Bar */}
        <div className="relative h-14 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 timeline-off-pattern dark:border-slate-800 dark:bg-slate-900/60">
          {/* Subtle vertical hour guides */}
          {HOUR_MARKS.slice(1, -1).map((h) => (
            <div
              key={h}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 top-0 w-px bg-slate-200/70 dark:bg-slate-800/80"
              style={{ left: `${(h / 24) * 100}%` }}
            />
          ))}

          {daySessions.map((s) => {
            const leftPct = Math.max(0, Math.min(100, ((s.startTs - dayStart) / dayMs) * 100));
            const rawWidthPct = ((s.endTs - s.startTs) / dayMs) * 100;
            const widthPct = Math.max(0.28, Math.min(100 - leftPct, rawWidthPct));
            return (
              <div
                key={s.id}
                onMouseEnter={() => setHovered(s)}
                onMouseLeave={() => setHovered(null)}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className={`absolute bottom-1.5 top-1.5 rounded-[4px] transition-all duration-150 hover:scale-y-105 hover:opacity-90 ${typeColorClass(s.type)}`}
                title={`${typeLabel(s.type)}: ${formatClockTime(s.startTs, lang, bn)} – ${formatClockTime(s.endTs, lang, bn)}`}
              />
            );
          })}

          {/* Live current-time marker when viewing today */}
          {selectedDate === todayKey && (
            <div
              aria-hidden="true"
              style={{
                left: `${Math.max(0, Math.min(100, ((Date.now() - dayStart) / dayMs) * 100))}%`,
              }}
              className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-teal-600 shadow-[0_0_8px_rgba(13,148,136,0.6)] dark:bg-teal-300"
            />
          )}
        </div>

        {/* Hour Axis */}
        <div className="mt-2 flex items-center justify-between text-[11px] font-mono-num text-slate-400 dark:text-slate-500">
          {HOUR_MARKS.map((h) => (
            <span key={h}>{formatDigits(String(h).padStart(2, '0'), lang, bn)}:00</span>
          ))}
        </div>

        {/* Hover readout strip */}
        <div className="mt-3 min-h-[20px] text-xs text-slate-600 dark:text-slate-300">
          {hovered ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className={`font-semibold ${typeTextClass(hovered.type)}`}>
                {typeLabel(hovered.type)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {formatClockTime(hovered.startTs, lang, bn)} –{' '}
                {formatClockTime(hovered.endTs, lang, bn)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {formatDurationShort((hovered.endTs - hovered.startTs) / 1000, lang, bn)}
              </span>
            </span>
          ) : (
            <span className="text-slate-400 dark:text-slate-500">
              {formatFriendlyDate(selectedDate, lang, bn, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          )}
        </div>
      </section>

      {/* Summary Totals */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.firstActivity}
          </p>
          <p className="font-mono-num mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
            {firstActivity ? formatClockTime(firstActivity, lang, bn) : '—'}
          </p>
        </div>
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.lastActivity}
          </p>
          <p className="font-mono-num mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
            {lastActivity ? formatClockTime(lastActivity, lang, bn) : '—'}
          </p>
        </div>
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.totalActive}
          </p>
          <p className="font-mono-num mt-2 text-xl font-semibold text-emerald-700 dark:text-emerald-400">
            {formatDurationShort(statsActiveSec, lang, bn)}
          </p>
        </div>
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.longestStreak}
          </p>
          <p className="font-mono-num mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
            {formatDurationShort(longestStreakSec, lang, bn)}
          </p>
        </div>
      </section>

      {/* Sessions Table */}
      <section className="surface-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 dark:border-slate-800/80 dark:bg-[#111A18]/95">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.sessionsTableTitle}
          </h2>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {(['all', 'active', 'idle', 'break'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterType(key)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  filterType === key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {key === 'all' ? t.filterAll : typeLabel(key)}
              </button>
            ))}
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {t.noSessionsTitle}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              {t.noSessionsBody}
            </p>
            <button
              type="button"
              onClick={onLoadDemo}
              className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t.loadDemoPrompt}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">{t.colStart}</th>
                  <th className="px-5 py-3">{t.colEnd}</th>
                  <th className="px-5 py-3 text-right">{t.colDuration}</th>
                  <th className="px-5 py-3 text-right">{t.colType}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredSessions.map((s) => (
                  <tr
                    key={s.id}
                    className="h-10 transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <td className="font-mono-num px-5 py-2.5 text-slate-700 dark:text-slate-200">
                      {formatClockTime(s.startTs, lang, bn)}
                    </td>
                    <td className="font-mono-num px-5 py-2.5 text-slate-700 dark:text-slate-200">
                      {formatClockTime(s.endTs, lang, bn)}
                    </td>
                    <td className="font-mono-num px-5 py-2.5 text-right text-slate-700 dark:text-slate-200">
                      {formatDurationShort((s.endTs - s.startTs) / 1000, lang, bn)}
                    </td>
                    <td
                      className={`px-5 py-2.5 text-right text-xs font-medium ${typeTextClass(s.type)}`}
                    >
                      {typeLabel(s.type)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
