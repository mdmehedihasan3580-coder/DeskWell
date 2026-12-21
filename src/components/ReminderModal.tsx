import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Play, X } from 'lucide-react';
import type { ActiveBreak, AppSettings, QueuedReminderGroup, Reminder, ReminderAction } from '../types';
import { TRANSLATIONS } from '../utils/i18n';
import { STRETCH_EXERCISES } from '../utils/tips';
import { formatDigits, formatMS } from '../utils/time';
import { CountdownRing } from './CountdownRing';

interface ReminderModalProps {
  group: QueuedReminderGroup | null;
  activeBreak: ActiveBreak | null;
  nowTs: number;
  settings: AppSettings;
  onAction: (reminders: Reminder[], action: ReminderAction, snoozeMinutes?: number) => void;
  onStartBreak: (reminders: Reminder[]) => void;
  onFinishBreak: () => void;
}

export function ReminderModal({
  group,
  activeBreak,
  nowTs,
  settings,
  onAction,
  onStartBreak,
  onFinishBreak,
}: ReminderModalProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].reminderModal;

  const [justDone, setJustDone] = useState(false);
  const doneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setJustDone(false);
    return () => {
      if (doneTimerRef.current) {
        window.clearTimeout(doneTimerRef.current);
        doneTimerRef.current = null;
      }
    };
  }, [group?.triggeredAt]);

  useEffect(() => {
    if (!group && !activeBreak) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeBreak) {
          onFinishBreak();
        } else if (group && !justDone) {
          onAction(group.reminders, 'skipped');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [group, activeBreak, justDone, onFinishBreak, onAction]);

  // Brief, calm completion feedback (non-distracting for work)
  const handleDoneClick = (reminders: Reminder[]) => {
    if (justDone) return;
    setJustDone(true);
    doneTimerRef.current = window.setTimeout(() => {
      onAction(reminders, 'done');
      setJustDone(false);
    }, 650);
  };

  // Guided Break Countdown View
  if (activeBreak) {
    const remainingSec = Math.max(0, Math.ceil((activeBreak.endsAt - nowTs) / 1000));
    const progress =
      activeBreak.durationSeconds > 0
        ? (activeBreak.durationSeconds - remainingSec) / activeBreak.durationSeconds
        : 1;

    const elapsedSec = Math.max(0, activeBreak.durationSeconds - remainingSec);
    const breathPhase = Math.floor(elapsedSec / 4) % 2 === 0 ? t.breatheIn : t.breatheOut;

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-label={activeBreak.title}
      >
        <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white/95 p-6 text-center shadow-2xl backdrop-blur-xl animate-gentle-pop dark:border-slate-800/80 dark:bg-[#101917]/95 sm:p-8">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
            {t.breakTitle}
          </p>
          <div className="relative my-7 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-44 w-44 rounded-full bg-gradient-to-tr from-teal-400/25 via-sky-400/25 to-blue-500/25 blur-xl animate-breathe-halo"
            />
            <CountdownRing
              progress={progress}
              size={156}
              strokeWidth={8}
              gradientColors={['#0D9488', '#2563EB']}
            >
              <span className="font-mono-num text-3xl font-semibold text-slate-900 dark:text-slate-50">
                {formatMS(remainingSec, lang, bn)}
              </span>
              <span className="mt-1 text-xs font-medium text-teal-700 dark:text-teal-300">
                {breathPhase}
              </span>
            </CountdownRing>
          </div>
          <p className="mx-auto max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {activeBreak.message}
          </p>

          {activeBreak.isStretch && (
            <div className="mt-5 grid grid-cols-1 gap-2 text-left sm:grid-cols-2">
              {STRETCH_EXERCISES.slice(0, 2).map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70"
                >
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {lang === 'bn' ? ex.areaBn : ex.areaEn} · {lang === 'bn' ? ex.titleBn : ex.titleEn}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? ex.descBn : ex.descEn}
                  </p>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onFinishBreak}
            className="mt-7 inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            <Check className="h-4 w-4" />
            <span>{t.finishEarly}</span>
          </button>
        </div>
      </div>
    );
  }

  // Due Reminder Modal (handles single or merged close reminders)
  if (!group || group.reminders.length === 0) return null;

  const primary = group.reminders[0];
  const isMerged = group.reminders.length > 1;
  const hasEye = group.reminders.some((r) => r.type === 'eye');
  const hasStretch = group.reminders.some((r) => r.type === 'stretch');
  const hasWater = group.reminders.some((r) => r.type === 'water');
  const hasStand = group.reminders.some((r) => r.type === 'stand');
  const hasBreakEligible = group.reminders.some(
    (r) => r.type === 'stand' || r.type === 'eye' || r.type === 'stretch'
  );

  const heading = isMerged
    ? t.mergedTitle
    : lang === 'bn' && primary.nameBn
      ? primary.nameBn
      : primary.name;

  // Soft pastel ambient top glow matched to the reminder type
  const accentGlow = hasWater
    ? 'from-blue-500/12 via-sky-400/6 to-transparent dark:from-blue-500/18 dark:via-sky-500/8'
    : hasEye
      ? 'from-cyan-500/12 via-teal-400/6 to-transparent dark:from-cyan-500/18 dark:via-teal-500/8'
      : 'from-teal-500/12 via-emerald-400/6 to-transparent dark:from-teal-500/18 dark:via-emerald-500/8';

  const primaryBtnTone = hasWater
    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20'
    : 'bg-teal-600 hover:bg-teal-700 text-white shadow-sm shadow-teal-600/20 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400';

  const emojiBg = hasWater
    ? 'bg-blue-50 dark:bg-blue-500/15'
    : hasEye
      ? 'bg-sky-50 dark:bg-sky-500/15'
      : 'bg-teal-50 dark:bg-teal-500/15';

  const friendlyHint = hasEye
    ? t.eyeRuleHint
    : hasWater
      ? t.waterHint
      : hasStand
        ? t.standHint
        : hasStretch
          ? t.stretchHint
          : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/48 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-[400px] overflow-y-auto rounded-3xl border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-xl animate-gentle-pop dark:border-slate-800/80 dark:bg-[#101917]/95">
        {/* Subtle soft header tint */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${accentGlow}`}
        />

        {justDone ? (
          /* Calm, subtle completion checkmark (closes cleanly after 650ms) */
          <div className="relative flex flex-col items-center justify-center px-6 py-12 text-center animate-gentle-pop">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Check className="h-7 w-7 stroke-[2.5]" />
            </div>
            <p className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-50">
              {t.doneConfirmTitle}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t.doneConfirmSub}
            </p>
          </div>
        ) : (
          <div className="relative p-6">
            {/* Close button top-right */}
            <button
              type="button"
              onClick={() => onAction(group.reminders, 'skipped')}
              aria-label={t.skip}
              className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Centered friendly emoji + heading */}
            <div className="flex flex-col items-center pt-1 text-center">
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow-xs ${emojiBg}`}
                aria-hidden="true"
              >
                {primary.emoji}
              </span>
              <h2
                id="reminder-modal-title"
                className="mt-4 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
              >
                {heading}
              </h2>
              {!isMerged && (
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {primary.type === 'water'
                    ? `${formatDigits(settings.glassSizeMl, lang, bn)} ${TRANSLATIONS[lang].dashboard.mlUnit}`
                    : `${formatDigits(primary.breakDurationSeconds, lang, bn)}s`}
                  {' · '}
                  {formatDigits(primary.intervalMinutes, lang, bn)}{' '}
                  {TRANSLATIONS[lang].settings.minutesUnit}
                </p>
              )}
            </div>

            {/* Friendly short message */}
            {!isMerged && friendlyHint && (
              <p className="mt-3.5 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {friendlyHint}
              </p>
            )}

            {/* Merged reminders list */}
            {isMerged && (
              <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/80 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
                {group.reminders.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="text-lg" aria-hidden="true">
                      {r.emoji}
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {lang === 'bn' && r.nameBn ? r.nameBn : r.name}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {/* Compact stretch cards only when stretch reminder fires */}
            {hasStretch && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {STRETCH_EXERCISES.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl bg-slate-50/90 px-3 py-2 text-xs dark:bg-slate-900/70"
                  >
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {lang === 'bn' ? ex.areaBn : ex.areaEn}
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      {lang === 'bn' ? ex.titleBn : ex.titleEn}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Big, simple Done button + quiet secondary choices */}
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => handleDoneClick(group.reminders)}
                className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.99] ${primaryBtnTone}`}
              >
                <Check className="h-4.5 w-4.5 stroke-[2.5]" />
                <span>{t.done}</span>
              </button>

              {hasBreakEligible && (
                <button
                  type="button"
                  onClick={() => onStartBreak(group.reminders)}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{t.startGuidedBreak}</span>
                </button>
              )}

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => onAction(group.reminders, 'snoozed', 5)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{t.snooze5}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAction(group.reminders, 'snoozed', 10)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{t.snooze10}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAction(group.reminders, 'skipped')}
                  className="inline-flex min-h-[38px] items-center justify-center whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  {t.skip}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
