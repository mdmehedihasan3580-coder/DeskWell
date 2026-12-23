import { useEffect, useRef, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import type { AppSettings } from '../types';
import { TRANSLATIONS } from '../utils/i18n';
import { playReminderSound } from '../utils/sound';
import { formatDigits, formatMS } from '../utils/time';
import { CountdownRing } from './CountdownRing';

interface FocusTimerCardProps {
  settings: AppSettings;
  onStartBreak: (durationSec?: number) => void;
}

interface PersistedFocusState {
  durationMin: number;
  remainingSec: number;
  endsAtTs: number | null;
  completed: boolean;
}

const STORAGE_KEY = 'deskwell_focus_timer';
const PRESET_MINUTES = [15, 25, 50] as const;

function loadFocusState(): PersistedFocusState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { durationMin: 25, remainingSec: 25 * 60, endsAtTs: null, completed: false };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedFocusState>;
    const durationMin =
      typeof parsed.durationMin === 'number' && parsed.durationMin > 0 ? parsed.durationMin : 25;
    if (typeof parsed.endsAtTs === 'number' && parsed.endsAtTs > 0) {
      const rem = Math.max(0, Math.ceil((parsed.endsAtTs - Date.now()) / 1000));
      if (rem === 0) {
        return { durationMin, remainingSec: 0, endsAtTs: null, completed: true };
      }
      return { durationMin, remainingSec: rem, endsAtTs: parsed.endsAtTs, completed: false };
    }
    const remainingSec =
      typeof parsed.remainingSec === 'number' && parsed.remainingSec >= 0
        ? parsed.remainingSec
        : durationMin * 60;
    return {
      durationMin,
      remainingSec,
      endsAtTs: null,
      completed: Boolean(parsed.completed) && remainingSec === 0,
    };
  } catch {
    return { durationMin: 25, remainingSec: 25 * 60, endsAtTs: null, completed: false };
  }
}

export function FocusTimerCard({ settings, onStartBreak }: FocusTimerCardProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].dashboard;

  const [state, setState] = useState<PersistedFocusState>(() => loadFocusState());
  const soundRef = useRef({
    sound: settings.sound,
    volume: settings.soundVolume,
    muted: settings.soundMuted,
  });
  soundRef.current = {
    sound: settings.sound,
    volume: settings.soundVolume,
    muted: settings.soundMuted,
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!state.endsAtTs) return;
    const endsAt = state.endsAtTs;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (rem <= 0) {
        setState((prev) => ({ ...prev, remainingSec: 0, endsAtTs: null, completed: true }));
        const { sound, volume, muted } = soundRef.current;
        playReminderSound(sound === 'none' ? 'chime' : sound, volume, muted);
      } else {
        setState((prev) =>
          prev.remainingSec === rem ? prev : { ...prev, remainingSec: rem }
        );
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [state.endsAtTs]);

  const isRunning = state.endsAtTs !== null;
  const totalSec = state.durationMin * 60;
  const progress = totalSec > 0 ? Math.max(0, Math.min(1, 1 - state.remainingSec / totalSec)) : 0;

  const selectPreset = (mins: number) => {
    setState({
      durationMin: mins,
      remainingSec: mins * 60,
      endsAtTs: null,
      completed: false,
    });
  };

  const toggleStartPause = () => {
    if (isRunning) {
      const rem = Math.max(0, Math.ceil(((state.endsAtTs ?? Date.now()) - Date.now()) / 1000));
      setState((prev) => ({ ...prev, remainingSec: rem, endsAtTs: null }));
    } else {
      const startSec = state.remainingSec > 0 ? state.remainingSec : state.durationMin * 60;
      setState((prev) => ({
        ...prev,
        remainingSec: startSec,
        endsAtTs: Date.now() + startSec * 1000,
        completed: false,
      }));
    }
  };

  const resetTimer = () => {
    setState((prev) => ({
      durationMin: prev.durationMin,
      remainingSec: prev.durationMin * 60,
      endsAtTs: null,
      completed: false,
    }));
  };

  return (
    <section className="surface-card flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
      <div className="flex items-center gap-3.5 sm:gap-5">
        <CountdownRing
          progress={state.completed ? 1 : progress}
          size={88}
          strokeWidth={7}
          gradientColors={state.completed ? ['#059669', '#10B981'] : ['#0D9488', '#0284C7']}
          pulse={isRunning}
        >
          <span className="font-mono-num text-base font-semibold text-slate-900 dark:text-slate-50">
            {formatMS(state.remainingSec, lang, bn)}
          </span>
        </CountdownRing>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.focusTitle}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {state.completed ? t.focusComplete : t.focusSubtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {PRESET_MINUTES.map((mins) => {
              const active = state.durationMin === mins && !isRunning;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => selectPreset(mins)}
                  className={`rounded-lg border px-2.5 py-1 font-mono-num text-xs font-medium transition-colors ${
                    active
                      ? 'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-200'
                      : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:border-teal-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-teal-700'
                  }`}
                >
                  {formatDigits(mins, lang, bn)}
                  {t.focusMinutesShort}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        {state.completed ? (
          <button
            type="button"
            onClick={() => {
              resetTimer();
              onStartBreak(300);
            }}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-4 text-xs font-medium text-white shadow-sm shadow-teal-600/20 transition-all hover:-translate-y-0.5 sm:flex-none"
          >
            <Coffee className="h-4 w-4" />
            <span>{t.focusBreakBtn}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleStartPause}
            className={`inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-medium transition-all sm:flex-none ${
              isRunning
                ? 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                : 'bg-gradient-to-r from-teal-600 to-emerald-500 text-white shadow-sm shadow-teal-600/20 hover:-translate-y-0.5'
            }`}
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{isRunning ? t.focusPause : t.focusStart}</span>
          </button>
        )}

        <button
          type="button"
          onClick={resetTimer}
          aria-label={t.focusReset}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/80 text-slate-600 transition-colors hover:bg-white hover:text-slate-900 dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
