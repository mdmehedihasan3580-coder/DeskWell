import { useMemo, useState } from 'react';
import { BellOff, Lightbulb, Pencil, Play, Plus, Trash2, Volume2, X } from 'lucide-react';
import type { AppSettings, Reminder, ReminderEvent, SoundPreset } from '../types';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import { playReminderSound } from '../utils/sound';
import { STRETCH_EXERCISES } from '../utils/tips';
import { formatClockTime, formatDigits } from '../utils/time';
import { ConfirmDialog } from './ConfirmDialog';

interface RemindersPageProps {
  settings: AppSettings;
  reminders: Reminder[];
  events: ReminderEvent[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateReminder: (id: string, patch: Partial<Reminder>) => void;
  onAddCustom: (input: {
    name: string;
    emoji: string;
    intervalMinutes: number;
    snoozeMinutes: number;
    dailyGoal: number;
    breakDurationSeconds: number;
  }) => void;
  onDeleteReminder: (id: string) => void;
  onSetDnd: (mode: '30m' | '1h' | 'tomorrow' | 'off') => void;
  onTriggerNow: (reminder: Reminder) => void;
}

const EMOJI_CHOICES = ['🌿', '🧘', '☕', '🍎', '🫁', '🚶', '🪑', '✨'];
const WEEKDAYS = [
  { day: 0, en: 'Sun', bn: 'রবি' },
  { day: 1, en: 'Mon', bn: 'সোম' },
  { day: 2, en: 'Tue', bn: 'মঙ্গল' },
  { day: 3, en: 'Wed', bn: 'বুধ' },
  { day: 4, en: 'Thu', bn: 'বৃহ' },
  { day: 5, en: 'Fri', bn: 'শুক্র' },
  { day: 6, en: 'Sat', bn: 'শনি' },
];

export function RemindersPage({
  settings,
  reminders,
  events,
  onUpdateSettings,
  onUpdateReminder,
  onAddCustom,
  onDeleteReminder,
  onSetDnd,
  onTriggerNow,
}: RemindersPageProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].reminders;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Reminder | null>(null);

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🌿');
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [snoozeMinutes, setSnoozeMinutes] = useState(5);
  const [dailyGoal, setDailyGoal] = useState(4);
  const [breakDurationSeconds, setBreakDurationSeconds] = useState(60);

  const builtIn = reminders.filter((r) => !r.custom);
  const custom = reminders.filter((r) => r.custom);
  const recentEvents = [...events].sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);

  const activeDays = useMemo(() => {
    const raw = settings.workingHours.days;
    return Array.isArray(raw) && raw.length > 0 ? raw : [0, 1, 2, 3, 4, 5, 6];
  }, [settings.workingHours.days]);

  const toggleWorkingDay = (day: number) => {
    const exists = activeDays.includes(day);
    if (exists && activeDays.length <= 1) return;
    const nextDays = exists
      ? activeDays.filter((d) => d !== day)
      : [...activeDays, day].sort((a, b) => a - b);
    onUpdateSettings({
      workingHours: {
        ...settings.workingHours,
        days: nextDays,
      },
    });
  };

  const mostSkippedInsight = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const counts = new Map<string, number>();
    for (const ev of events) {
      if (ev.action !== 'skipped' || ev.timestamp < cutoff) continue;
      counts.set(ev.reminderId, (counts.get(ev.reminderId) ?? 0) + 1);
    }
    let topId: string | null = null;
    let topCount = 0;
    for (const [id, count] of counts.entries()) {
      if (count > topCount) {
        topId = id;
        topCount = count;
      }
    }
    if (!topId || topCount < 2) return null;
    const reminder = reminders.find((r) => r.id === topId);
    if (!reminder) return null;
    return { reminder, count: topCount };
  }, [events, reminders]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setEmoji('🌿');
    setIntervalMinutes(60);
    setSnoozeMinutes(5);
    setDailyGoal(4);
    setBreakDurationSeconds(60);
    setFormOpen(true);
  };

  const openEdit = (rem: Reminder) => {
    setEditing(rem);
    setName(rem.name);
    setEmoji(rem.emoji);
    setIntervalMinutes(rem.intervalMinutes);
    setSnoozeMinutes(rem.snoozeMinutes);
    setDailyGoal(rem.dailyGoal);
    setBreakDurationSeconds(rem.breakDurationSeconds);
    setFormOpen(true);
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editing) {
      const nextGoal = Math.max(1, Number(dailyGoal) || 1);
      onUpdateReminder(editing.id, {
        name: name.trim(),
        emoji,
        intervalMinutes: Math.max(5, Number(intervalMinutes) || 30),
        snoozeMinutes: Math.max(1, Number(snoozeMinutes) || 5),
        dailyGoal: nextGoal,
        breakDurationSeconds: Math.max(10, Number(breakDurationSeconds) || 30),
      });
      if (editing.type === 'water' || editing.type === 'stand' || editing.type === 'eye' || editing.type === 'stretch') {
        onUpdateSettings({
          dailyGoals: {
            ...settings.dailyGoals,
            [editing.type]: nextGoal,
          },
        });
      }
    } else {
      onAddCustom({
        name: name.trim(),
        emoji,
        intervalMinutes: Math.max(5, Number(intervalMinutes) || 60),
        snoozeMinutes: Math.max(1, Number(snoozeMinutes) || 5),
        dailyGoal: Math.max(1, Number(dailyGoal) || 4),
        breakDurationSeconds: Math.max(10, Number(breakDurationSeconds) || 60),
      });
    }
    setFormOpen(false);
  };

  const renderReminderRow = (r: Reminder) => (
    <div
      key={r.id}
      className="flex flex-col gap-3.5 p-4 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/30 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl dark:bg-slate-800/80"
          aria-hidden="true"
        >
          {r.emoji}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'bn' && r.nameBn ? r.nameBn : r.name}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {interpolate(t.everyMinutes, { m: formatDigits(r.intervalMinutes, lang, bn) })}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {interpolate(t.snoozeMinutes, { m: formatDigits(r.snoozeMinutes, lang, bn) })}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {r.type === 'water'
                ? interpolate(t.glassSize, { ml: formatDigits(settings.glassSizeMl, lang, bn) })
                : interpolate(t.breakSeconds, { s: formatDigits(r.breakDurationSeconds, lang, bn) })}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {interpolate(t.dailyGoal, {
                g: formatDigits(
                  r.type === 'water'
                    ? settings.dailyGoals.water
                    : r.type === 'stand'
                      ? settings.dailyGoals.stand
                      : r.type === 'eye'
                        ? settings.dailyGoals.eye
                        : r.dailyGoal,
                  lang,
                  bn
                ),
              })}
            </span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:justify-end">
        {/* Per-reminder sound selector */}
        <select
          aria-label={`${t.soundLabel}: ${r.name}`}
          value={r.sound}
          onChange={(e) => {
            const nextSound = e.target.value as SoundPreset;
            onUpdateReminder(r.id, { sound: nextSound });
            playReminderSound(nextSound, settings.soundVolume, settings.soundMuted);
          }}
          className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:h-8 sm:flex-none"
        >
          <option value="chime">{t.soundOptions.chime}</option>
          <option value="bell">{t.soundOptions.bell}</option>
          <option value="soft">{t.soundOptions.soft}</option>
          <option value="none">{t.soundOptions.none}</option>
        </select>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onTriggerNow(r)}
            title={t.triggerNow}
            aria-label={`${t.triggerNow}: ${r.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-teal-300 sm:h-8 sm:w-8"
          >
            <Play className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => openEdit(r)}
            title={t.edit}
            aria-label={`${t.edit}: ${r.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 sm:h-8 sm:w-8"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          {r.custom && (
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              title={t.delete}
              aria-label={`${t.delete}: ${r.name}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 sm:h-8 sm:w-8"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Enable/disable switch */}
          <button
            type="button"
            role="switch"
            aria-checked={r.enabled}
            aria-label={r.name}
            onClick={() => onUpdateReminder(r.id, { enabled: !r.enabled })}
            className={`relative ml-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              r.enabled ? 'bg-[#D5FA42]' : 'bg-slate-300 dark:bg-[#25413E]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                r.enabled ? 'translate-x-6 bg-[#0B1919]' : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{t.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#D5FA42] px-4 py-2.5 text-sm font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A] sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          <span>{t.addCustom}</span>
        </button>
      </div>

      {/* Smart Rules & Do Not Disturb */}
      <section className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.smartRulesTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t.workingHoursDesc}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.workingHours.enabled}
              aria-label={t.workingHoursLabel}
              onClick={() =>
                onUpdateSettings({
                  workingHours: {
                    ...settings.workingHours,
                    enabled: !settings.workingHours.enabled,
                  },
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                settings.workingHours.enabled
                  ? 'bg-[#D5FA42]'
                  : 'bg-slate-300 dark:bg-[#25413E]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                  settings.workingHours.enabled
                    ? 'translate-x-6 bg-[#0B1919]'
                    : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 sm:flex-row sm:items-center sm:gap-2 sm:text-sm sm:font-normal sm:text-slate-700 sm:dark:text-slate-200">
              <span>{t.startTime}</span>
              <input
                type="time"
                value={settings.workingHours.start}
                disabled={!settings.workingHours.enabled}
                onChange={(e) =>
                  onUpdateSettings({
                    workingHours: { ...settings.workingHours, start: e.target.value },
                  })
                }
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 sm:w-auto sm:py-1.5"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 sm:flex-row sm:items-center sm:gap-2 sm:text-sm sm:font-normal sm:text-slate-700 sm:dark:text-slate-200">
              <span>{t.endTime}</span>
              <input
                type="time"
                value={settings.workingHours.end}
                disabled={!settings.workingHours.enabled}
                onChange={(e) =>
                  onUpdateSettings({
                    workingHours: { ...settings.workingHours, end: e.target.value },
                  })
                }
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 sm:w-auto sm:py-1.5"
              />
            </label>
          </div>

          <div className="mt-4">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {lang === 'bn' ? 'সক্রিয় দিনসমূহ' : 'Active Days'}
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WEEKDAYS.map((wd) => {
                const selected = activeDays.includes(wd.day);
                return (
                  <button
                    key={wd.day}
                    type="button"
                    disabled={!settings.workingHours.enabled}
                    aria-pressed={selected}
                    onClick={() => toggleWorkingDay(wd.day)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-45 ${
                      selected
                        ? 'border-[#D5FA42] bg-[#D5FA42] text-[#0B1919]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:bg-[#193533]'
                    }`}
                  >
                    {lang === 'bn' ? wd.bn : wd.en}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-4 border-t border-slate-100 pt-3.5 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {t.idleResetNote}
          </p>
        </div>

        {/* Do Not Disturb Panel */}
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <BellOff className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.dndTitle}
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.dndDesc}</p>

          {settings.dnd.enabled && settings.dnd.untilTs && (
            <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-400">
              {interpolate(t.dndUntil, {
                time: formatClockTime(settings.dnd.untilTs, lang, bn),
              })}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSetDnd('30m')}
              className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t.dnd30m}
            </button>
            <button
              type="button"
              onClick={() => onSetDnd('1h')}
              className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t.dnd1h}
            </button>
            <button
              type="button"
              onClick={() => onSetDnd('tomorrow')}
              className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t.dndTomorrow}
            </button>
            {settings.dnd.enabled && (
              <button
                type="button"
                onClick={() => onSetDnd('off')}
                className="whitespace-nowrap rounded-lg bg-[#D5FA42] px-3 py-1.5 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
              >
                {t.dndOff}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Most-Skipped Reminder Insight (7-day local analytics) */}
      {mostSkippedInsight && (
        <section className="surface-card flex flex-col gap-3 rounded-2xl border border-[#D5FA42]/30 bg-white/95 p-4 dark:border-[#D5FA42]/25 dark:bg-[#142B2A] sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D5FA42]/15 text-[#7C9A0C] dark:text-[#D5FA42]">
              <Lightbulb className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-[#F5FAF9]">
                {lang === 'bn'
                  ? `গত ৭ দিনে "${mostSkippedInsight.reminder.nameBn || mostSkippedInsight.reminder.name}" সবচেয়ে বেশি স্কিপ করা হয়েছে (${formatDigits(mostSkippedInsight.count, lang, bn)} বার)`
                  : `"${mostSkippedInsight.reminder.name}" was skipped most often in the last 7 days (${mostSkippedInsight.count} times)`}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-[#A5BFBC]">
                {lang === 'bn'
                  ? 'এই রিমাইন্ডারের ব্যবধান একটু বাড়িয়ে দিলে এটি মেনে চলা আরও সহজ হতে পারে।'
                  : 'Consider increasing its interval slightly so it fits your workflow better.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openEdit(mostSkippedInsight.reminder)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#D5FA42] px-3.5 py-2 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{lang === 'bn' ? 'সময় পরিবর্তন করুন' : 'Adjust Interval'}</span>
          </button>
        </section>
      )}

      {/* Built-in Reminders */}
      <section className="surface-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 dark:border-slate-800/80 dark:bg-[#111A18]/95">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.builtInTitle}
          </h2>
          <button
            type="button"
            onClick={() =>
              playReminderSound(settings.sound, settings.soundVolume, settings.soundMuted)
            }
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{t.testSound}</span>
          </button>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {builtIn.map(renderReminderRow)}
        </div>
      </section>

      {/* Custom Reminders */}
      <section className="surface-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 dark:border-slate-800/80 dark:bg-[#111A18]/95">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.customTitle}
          </h2>
        </div>
        {custom.length === 0 ? (
          <div className="p-8 text-center">
            <p className="mx-auto max-w-md text-sm text-slate-500 dark:text-slate-400">
              {t.noCustomYet}
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.addCustom}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {custom.map(renderReminderRow)}
          </div>
        )}
      </section>

      {/* Stretch Guide + Recent Activity Log */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.stretchGuideTitle}
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
            {STRETCH_EXERCISES.map((ex) => (
              <div key={ex.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {lang === 'bn' ? ex.areaBn : ex.areaEn} ·{' '}
                  <span className="font-normal text-slate-600 dark:text-slate-300">
                    {lang === 'bn' ? ex.titleBn : ex.titleEn}
                  </span>
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? ex.descBn : ex.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.recentLogTitle}
          </h2>
          {recentEvents.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              {t.noEventsYet}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentEvents.map((ev) => {
                const rem = reminders.find((r) => r.id === ev.reminderId);
                const label = rem
                  ? lang === 'bn' && rem.nameBn
                    ? rem.nameBn
                    : rem.name
                  : ev.reminderType;
                const actionLabel =
                  ev.action === 'done'
                    ? t.actionDone
                    : ev.action === 'snoozed'
                      ? t.actionSnoozed
                      : t.actionSkipped;
                const actionTone =
                  ev.action === 'done'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : ev.action === 'snoozed'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-slate-500 dark:text-slate-400';
                return (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <span className="truncate text-slate-700 dark:text-slate-200">
                      {rem ? `${rem.emoji} ` : ''}
                      {label}
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-xs">
                      <span className={`font-medium ${actionTone}`}>{actionLabel}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span className="font-mono-num text-slate-500 dark:text-slate-400">
                        {formatClockTime(ev.timestamp, lang, bn)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Create / Edit Reminder Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={submitForm}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl animate-gentle-pop dark:border-slate-800/80 dark:bg-[#101917]/95 sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                {editing ? t.editTitle : t.createTitle}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label={t.cancel}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {!editing && (
                <div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.presetsTitle}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      { emoji: '🪑', label: t.presetPosture, interval: 45, breakSec: 30 },
                      { emoji: '🍵', label: t.presetTea, interval: 120, breakSec: 300 },
                      { emoji: '🍽️', label: t.presetLunch, interval: 240, breakSec: 600 },
                      { emoji: '🤲', label: t.presetWrist, interval: 60, breakSec: 45 },
                      { emoji: '🌙', label: t.presetWindDown, interval: 180, breakSec: 300 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setName(preset.label);
                          setEmoji(preset.emoji);
                          setIntervalMinutes(preset.interval);
                          setBreakDurationSeconds(preset.breakSec);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:bg-teal-950/40"
                      >
                        <span aria-hidden="true">{preset.emoji}</span>
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.nameLabel}
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </label>

              <div>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.emojiLabel}
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {EMOJI_CHOICES.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmoji(em)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border text-lg transition-colors ${
                        emoji === em
                          ? 'border-[#9DC211] bg-[#D5FA42]/18 dark:border-[#D5FA42] dark:bg-[#D5FA42]/15'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.intervalLabel}
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={360}
                    value={intervalMinutes}
                    onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                    className="font-mono-num mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.snoozeLabel}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={snoozeMinutes}
                    onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                    className="font-mono-num mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.goalLabel}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={dailyGoal}
                    onChange={(e) => setDailyGoal(Number(e.target.value))}
                    className="font-mono-num mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.breakLengthLabel}
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={900}
                    value={breakDurationSeconds}
                    onChange={(e) => setBreakDurationSeconds(Number(e.target.value))}
                    className="font-mono-num mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#D5FA42] px-4 py-2 text-sm font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.deleteConfirmTitle}
        body={interpolate(t.deleteConfirmBody, { name: deleteTarget?.name ?? '' })}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        destructive
        onConfirm={() => {
          if (deleteTarget) onDeleteReminder(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
