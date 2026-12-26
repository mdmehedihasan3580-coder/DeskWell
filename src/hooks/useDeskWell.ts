import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveBreak,
  AppCategory,
  AppSettings,
  AppUsageSession,
  DailyMood,
  DeskWellData,
  QueuedReminderGroup,
  Reminder,
  ReminderAction,
  ReminderEvent,
  ReminderPopupPayload,
  Session,
  SessionTag,
  SessionType,
  ToastMessage,
} from '../types';
import {
  getBundledAppIconUrl,
  isBundledGamingApp,
  isDeskWellApp,
} from '../app-icons/useAppIcons';
import { formatFriendlyAppName, getDefaultAppCategory } from '../utils/appNames';
import { generateDemoData } from '../utils/demoData';
import { calculateHealthScore } from '../utils/health';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import {
  playActionTick,
  playEyeRestCompleteSound,
  playGoalReachedSound,
  playReminderSound,
  playStandChime,
  playWaterPourSound,
} from '../utils/sound';
import {
  capAppIconsRecord,
  capEvents,
  capSessionTags,
  createDefaultReminders,
  createDefaultSettings,
  createEmptyDailyStats,
  createInitialData,
  exportDataAsCSV,
  exportDataAsJSON,
  localStorageAdapter,
  MAX_EVENTS,
  MAX_SESSION_TAGS,
  MAX_STORED_APP_ICONS,
  mergeDeskWellData,
  parseImportedJSON,
  triggerDownload,
} from '../utils/storage';
import {
  getLocalDateKey,
  getTomorrowStartTs,
  isWithinTimeWindow,
  isWithinWorkingHours,
  splitRangeByMidnight,
} from '../utils/time';
import { useIdleDetector } from './useIdleDetector';
import { useNotifications } from './useNotifications';
import { useTabLock } from './useTabLock';

// If delta between ticks exceeds this threshold, treat as laptop sleep / closed app.
// Using 5 minutes avoids silently discarding activity during OS/WebView2 background timer throttling.
const SLEEP_GAP_MS = 5 * 60_000;
// Keep active-app attribution tight so sleep gaps don't inflate the last open app.
const APP_POLL_GAP_MS = 90_000;
// Merge reminders due within this window so two popups never fire simultaneously
const MERGE_WINDOW_MS = 120_000;
// Keep rolling raw sessions for 45 days to stay well inside localStorage quotas
const MAX_SESSION_DAYS = 45;
const BEDTIME_STORAGE_KEY = 'deskwell_last_bedtime_date';

const MEETING_APP_REGEX = /\b(zoom|microsoft teams|teams|webex|skype|gotomeeting|ciscocollabhost|bluejeans)\b/i;
const MEETING_TITLE_REGEX =
  /\b(google meet|meet\.google\.com|zoom meeting|teams meeting|microsoft teams|jitsi meet|whatsapp (voice|video)?\s*call|messenger call|discord call|webex meeting|huddle)\b/i;

function isMeetingOrCallActive(appName?: string, processName?: string, windowTitle?: string): boolean {
  const appText = `${appName ?? ''} ${processName ?? ''}`;
  if (appText.trim() && MEETING_APP_REGEX.test(appText)) {
    return true;
  }
  if (windowTitle && MEETING_TITLE_REGEX.test(windowTitle)) {
    return true;
  }
  return false;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildReminderPopupPayload(
  merged: Reminder[],
  settings: AppSettings,
  force = false
): ReminderPopupPayload {
  const lang = settings.language;
  const tm = TRANSLATIONS[lang].reminderModal;
  const primary = merged[0];
  const isMerged = merged.length > 1;
  const hasWater = merged.some((r) => r.type === 'water');
  const hasEye = merged.some((r) => r.type === 'eye');
  const hasStand = merged.some((r) => r.type === 'stand');
  const hasStretch = merged.some((r) => r.type === 'stretch');
  const hasBreakEligible = merged.some(
    (r) => r.type === 'stand' || r.type === 'eye' || r.type === 'stretch'
  );
  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  const title = isMerged
    ? tm.mergedTitle
    : lang === 'bn' && primary.nameBn
      ? primary.nameBn
      : primary.name;

  const meta = isMerged
    ? undefined
    : primary.type === 'water'
      ? `${settings.glassSizeMl} ${TRANSLATIONS[lang].dashboard.mlUnit} · ${primary.intervalMinutes} ${TRANSLATIONS[lang].settings.minutesUnit}`
      : `${primary.breakDurationSeconds}s · ${primary.intervalMinutes} ${TRANSLATIONS[lang].settings.minutesUnit}`;

  const hint = isMerged
    ? undefined
    : hasEye
      ? tm.eyeRuleHint
      : hasWater
        ? tm.waterHint
        : hasStand
          ? tm.standHint
          : hasStretch
            ? tm.stretchHint
            : undefined;

  return {
    brandName: TRANSLATIONS[lang].brandName,
    emoji: primary.emoji || '💧',
    title,
    meta,
    hint,
    accent: hasWater ? 'water' : hasEye ? 'eye' : 'default',
    isDark,
    hasBreakEligible,
    force,
    items: merged.map((r) => ({
      emoji: r.emoji,
      label: lang === 'bn' && r.nameBn ? r.nameBn : r.name,
    })),
    labels: {
      done: tm.done,
      startBreak: tm.startGuidedBreak,
      snooze5: tm.snooze5,
      snooze10: tm.snooze10,
      skip: tm.skip,
      doneTitle: tm.doneConfirmTitle,
      doneSub: tm.doneConfirmSub,
    },
  };
}

/**
 * Appends a [startTs, endTs] interval to sessions, splitting cleanly across midnight
 * and merging contiguous intervals of the same type on the same day.
 */
function appendSessionInterval(
  sessions: Session[],
  startTs: number,
  endTs: number,
  type: SessionType
): Session[] {
  const segments = splitRangeByMidnight(startTs, endTs);
  if (segments.length === 0) return sessions;

  const next = [...sessions];
  for (const seg of segments) {
    const last = next[next.length - 1];
    if (
      last &&
      last.date === seg.date &&
      last.type === type &&
      seg.startTs - last.endTs <= 10_000
    ) {
      next[next.length - 1] = {
        ...last,
        endTs: seg.endTs,
      };
    } else {
      next.push({
        id: makeId('sess'),
        date: seg.date,
        startTs: seg.startTs,
        endTs: seg.endTs,
        type,
      });
    }
  }

  return next;
}

function pruneOldSessions(sessions: Session[], now: number): Session[] {
  const cutoff = now - MAX_SESSION_DAYS * 86_400_000;
  return sessions.filter((s) => s.endTs >= cutoff);
}

/**
 * Appends a [startTs, endTs] active-app interval, splitting cleanly across midnight
 * and merging consecutive polls for the same app within a 15s grace window.
 */
function appendAppSessionInterval(
  appSessions: AppUsageSession[],
  appName: string,
  processName: string,
  windowTitle: string,
  startTs: number,
  endTs: number
): AppUsageSession[] {
  const segments = splitRangeByMidnight(startTs, endTs);
  if (segments.length === 0) return appSessions;

  const next = [...appSessions];
  for (const seg of segments) {
    const last = next[next.length - 1];
    if (
      last &&
      last.date === seg.date &&
      last.appName === appName &&
      seg.startTs - last.endTs <= 15_000
    ) {
      next[next.length - 1] = {
        ...last,
        endTs: seg.endTs,
        windowTitle: windowTitle || last.windowTitle,
      };
    } else {
      next.push({
        id: makeId('app'),
        date: seg.date,
        appName,
        processName,
        windowTitle: windowTitle || undefined,
        startTs: seg.startTs,
        endTs: seg.endTs,
      });
    }
  }
  return next;
}

function pruneOldAppSessions(appSessions: AppUsageSession[], now: number): AppUsageSession[] {
  const cutoff = now - MAX_SESSION_DAYS * 86_400_000;
  return appSessions.filter((s) => s.endTs >= cutoff);
}

export function useDeskWell() {
  const [data, setData] = useState<DeskWellData>(() => localStorageAdapter.load());
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [reminderQueue, setReminderQueue] = useState<QueuedReminderGroup[]>([]);
  const [activeBreak, setActiveBreak] = useState<ActiveBreak | null>(null);
  const [waterPulseTick, setWaterPulseTick] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [currentActiveApp, setCurrentActiveApp] = useState<{
    appName: string;
    processName: string;
    windowTitle: string;
    startedAt: number;
    iconDataUrl?: string;
  } | null>(null);

  const { isLeader, takeLeadership } = useTabLock();
  const { isIdle, usingNativeApi } = useIdleDetector(data.settings.idleThresholdMinutes);
  const notifications = useNotifications();
  const hasDesktopAppTracker = Boolean(
    typeof window !== 'undefined' && window.deskwellDesktop?.getActiveApp
  );

  const lastIdleStartRef = useRef<number | null>(null);
  const lastAppPollRef = useRef<{
    appName: string;
    processName: string;
    windowTitle: string;
    isFullscreen?: boolean;
    ts: number;
  } | null>(null);
  const notifiedAppLimitsRef = useRef<Set<string>>(new Set());
  const iconExtractAttemptedRef = useRef<Set<string>>(new Set());
  const latestDataRef = useRef<DeskWellData>(data);
  const dataDirtyRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);
  const lastSessionPruneRef = useRef<number>(0);
  const lastAppPruneRef = useRef<number>(0);
  const activeBreakRef = useRef<ActiveBreak | null>(null);
  const isIdleRef = useRef<boolean>(false);
  const isLeaderRef = useRef<boolean>(true);
  const queueRef = useRef<QueuedReminderGroup[]>([]);
  const notificationsRef = useRef(notifications);
  const pushToastRef = useRef<(
    text: string,
    tone?: ToastMessage['tone'],
    undo?: { label: string; onUndo: () => void }
  ) => void>(() => {});
  const baseTitleRef = useRef<string>(
    typeof document !== 'undefined' ? document.title : 'DeskWell'
  );

  latestDataRef.current = data;
  activeBreakRef.current = activeBreak;
  isIdleRef.current = isIdle;
  isLeaderRef.current = isLeader;
  queueRef.current = reminderQueue;
  notificationsRef.current = notifications;

  const pushToast = useCallback(
    (
      text: string,
      tone: ToastMessage['tone'] = 'teal',
      undo?: { label: string; onUndo: () => void }
    ) => {
      const id = makeId('toast');
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, text, tone, undoLabel: undo?.label, onUndo: undo?.onUndo },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, undo ? 4500 : 3200);
    },
    []
  );
  pushToastRef.current = pushToast;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist to storage in calm 15s batches (cuts JSON stringify & SSD writes by ~93%)
  // while flushing immediately on hide / close / pagehide so zero data is ever lost.
  useEffect(() => {
    dataDirtyRef.current = true;
    if (saveTimerRef.current === null) {
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        if (dataDirtyRef.current) {
          dataDirtyRef.current = false;
          localStorageAdapter.save(latestDataRef.current);
        }
      }, 15_000);
    }
  }, [data]);

  useEffect(() => {
    const flushNow = () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (dataDirtyRef.current) {
        dataDirtyRef.current = false;
        localStorageAdapter.save(latestDataRef.current);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    return () => {
      flushNow();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
    };
  }, []);

  // Apply theme & language attribute on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-lang', data.settings.language);
    root.setAttribute('lang', data.settings.language);

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const shouldDark =
        data.settings.theme === 'dark' ||
        (data.settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', shouldDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [data.settings.theme, data.settings.language]);

  // Flash browser tab title while a reminder is waiting in the background
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (reminderQueue.length === 0) {
      document.title = baseTitleRef.current;
      return;
    }
    const group = reminderQueue[0];
    const primary = group.reminders[0];
    if (!primary) return;
    const lang = data.settings.language;
    const label =
      group.reminders.length > 1
        ? TRANSLATIONS[lang].reminderModal.mergedTitle
        : lang === 'bn' && primary.nameBn
          ? primary.nameBn
          : primary.name;
    document.title = `${primary.emoji} ${label} — ${TRANSLATIONS[lang].brandName}`;
    return () => {
      document.title = baseTitleRef.current;
    };
  }, [reminderQueue, data.settings.language]);

  // Helper to update today's health score whenever stats or events change
  const recomputeDayScore = useCallback(
    (state: DeskWellData, dateKey: string): DeskWellData => {
      const stats = state.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
      const dayEvents = state.events.filter((e) => e.date === dateKey);
      const score = calculateHealthScore(stats, dayEvents, state.settings);
      return {
        ...state,
        dailyStats: {
          ...state.dailyStats,
          [dateKey]: { ...stats, score },
        },
      };
    },
    []
  );

  // Core timestamp-based heartbeat engine (works reliably in background tabs & after sleep)
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      if (
        typeof document === 'undefined' ||
        document.visibilityState === 'visible' ||
        activeBreakRef.current !== null
      ) {
        setNowTs(now);
      }

      // Only the leader tab advances session time and fires reminders
      if (!isLeaderRef.current) return;

      // Track continuous idle duration for smart auto-reset
      if (isIdleRef.current) {
        if (lastIdleStartRef.current === null) {
          lastIdleStartRef.current = now;
        }
      } else {
        lastIdleStartRef.current = null;
      }

      setData((prev) => {
        let next = prev;
        const deltaMs = now - prev.lastTickTs;

        // Clock moved backwards (system clock change): realign safely without negative time
        if (deltaMs < 0) {
          return {
            ...prev,
            lastTickTs: now,
            reminders: prev.reminders.map((r) => ({
              ...r,
              lastFiredAt: Math.min(r.lastFiredAt, now),
              snoozedUntil: r.snoozedUntil && r.snoozedUntil > now + 86_400_000 ? null : r.snoozedUntil,
            })),
          };
        }

        // Expire Do Not Disturb if time passed
        if (
          next.settings.dnd.enabled &&
          next.settings.dnd.untilTs &&
          next.settings.dnd.untilTs <= now
        ) {
          next = {
            ...next,
            settings: {
              ...next.settings,
              dnd: { enabled: false, untilTs: null },
            },
          };
        }

        const todayKey = getLocalDateKey(now);
        if (!next.dailyStats[todayKey]) {
          next = {
            ...next,
            dailyStats: {
              ...next.dailyStats,
              [todayKey]: createEmptyDailyStats(todayKey),
            },
          };
        }

        // Sleep / wake gap: don't credit laptop-closed hours as active time;
        // reset reminder timers whose interval elapsed while away
        if (deltaMs > SLEEP_GAP_MS) {
          const resetReminders = next.reminders.map((r) => {
            if (deltaMs >= r.intervalMinutes * 60_000) {
              return { ...r, lastFiredAt: now, snoozedUntil: null };
            }
            return r;
          });
          return {
            ...next,
            reminders: resetReminders,
            lastTickTs: now,
          };
        }

        // Advance active/idle/break elapsed time from real timestamps
        if (!next.settings.isPaused && deltaMs >= 500) {
          const sessionType: SessionType = activeBreakRef.current
            ? 'break'
            : isIdleRef.current
              ? 'idle'
              : 'active';

          const segments = splitRangeByMidnight(prev.lastTickTs, now);
          const updatedStats = { ...next.dailyStats };
          for (const seg of segments) {
            const sec = (seg.endTs - seg.startTs) / 1000;
            const cur = updatedStats[seg.date] ?? createEmptyDailyStats(seg.date);
            updatedStats[seg.date] = {
              ...cur,
              activeSeconds: cur.activeSeconds + (sessionType === 'active' ? sec : 0),
              idleSeconds: cur.idleSeconds + (sessionType === 'idle' ? sec : 0),
              breakSeconds: cur.breakSeconds + (sessionType === 'break' ? sec : 0),
            };
          }

          const appendedSessions = appendSessionInterval(
            next.sessions,
            prev.lastTickTs,
            now,
            sessionType
          );
          const shouldPruneSessions = now - lastSessionPruneRef.current >= 3_600_000;
          const updatedSessions = shouldPruneSessions
            ? (() => {
                lastSessionPruneRef.current = now;
                return pruneOldSessions(appendedSessions, now);
              })()
            : appendedSessions;

          next = {
            ...next,
            sessions: updatedSessions,
            dailyStats: updatedStats,
            lastTickTs: now,
          };
        } else if (next.settings.isPaused) {
          next = { ...next, lastTickTs: now };
        }

        // Smart rule: if user was idle longer than a reminder interval, auto-reset that timer
        if (isIdleRef.current && lastIdleStartRef.current !== null) {
          const idleDurationMs = now - lastIdleStartRef.current;
          let changed = false;
          const resetRems = next.reminders.map((r) => {
            if (idleDurationMs >= r.intervalMinutes * 60_000 && r.lastFiredAt < now - 30_000) {
              changed = true;
              return { ...r, lastFiredAt: now, snoozedUntil: null };
            }
            return r;
          });
          if (changed) {
            next = { ...next, reminders: resetRems };
          }
        }

        // Evaluate due reminders only when active, unpaused, onboarded, not in DND, not on break
        const inWorkingHours =
          !next.settings.workingHours.enabled ||
          isWithinWorkingHours(
            now,
            next.settings.workingHours.start,
            next.settings.workingHours.end,
            next.settings.workingHours.days
          );
        const gamingQuiet =
          Boolean(next.settings.quietDuringGaming) &&
          Boolean(lastAppPollRef.current?.appName && isBundledGamingApp(lastAppPollRef.current.appName));
        const fullscreenOrMeetingQuiet =
          next.settings.quietDuringFullscreenOrMeetings !== false &&
          Boolean(
            lastAppPollRef.current?.isFullscreen ||
              isMeetingOrCallActive(
                lastAppPollRef.current?.appName,
                lastAppPollRef.current?.processName,
                lastAppPollRef.current?.windowTitle
              )
          );
        const canFire =
          next.settings.onboardingCompleted &&
          !next.settings.isPaused &&
          !next.settings.dnd.enabled &&
          !gamingQuiet &&
          !fullscreenOrMeetingQuiet &&
          !isIdleRef.current &&
          !activeBreakRef.current &&
          inWorkingHours;

        // Once-per-day Bedtime / Wind-Down reminder (gentle notification + toast within 2h window)
        const bedtime = next.settings.bedtimeReminder;
        if (
          bedtime?.enabled &&
          bedtime.time &&
          next.settings.onboardingCompleted &&
          !next.settings.isPaused &&
          !next.settings.dnd.enabled &&
          !fullscreenOrMeetingQuiet &&
          !isIdleRef.current
        ) {
          const [bh, bm] = bedtime.time.split(':').map(Number);
          if (!Number.isNaN(bh) && !Number.isNaN(bm)) {
            const dNow = new Date(now);
            const nowMin = dNow.getHours() * 60 + dNow.getMinutes();
            const targetMin = bh * 60 + bm;
            const diffMin = (nowMin - targetMin + 1440) % 1440;
            if (diffMin >= 0 && diffMin < 120) {
              const todayDateKey = getLocalDateKey(now);
              let lastSent = '';
              try {
                lastSent = window.localStorage.getItem(BEDTIME_STORAGE_KEY) || '';
              } catch {
                lastSent = '';
              }
              if (lastSent !== todayDateKey) {
                try {
                  window.localStorage.setItem(BEDTIME_STORAGE_KEY, todayDateKey);
                } catch {
                  // Ignore storage errors
                }
                const lang = next.settings.language;
                const title =
                  lang === 'bn' ? '🌙 ঘুমানোর প্রস্তুতি নেওয়ার সময়' : '🌙 Time to Wind Down';
                const body =
                  lang === 'bn'
                    ? 'আজকের কাজ গুছিয়ে নিন এবং চোখ ও মনকে বিশ্রাম দিন।'
                    : 'Wrap up your screen time and give your eyes and mind calm rest.';
                window.setTimeout(() => {
                  playReminderSound('soft', next.settings.soundVolume, next.settings.soundMuted);
                  notificationsRef.current.sendNotification(title, body);
                  pushToastRef.current(title, 'teal');
                }, 0);
              }
            }
          }
        }

        if (canFire && queueRef.current.length === 0) {
          const ng = next.settings.nightGuard;
          const nightGuardOn =
            Boolean(ng?.enabled) &&
            isWithinTimeWindow(now, ng?.startTime ?? '23:00', ng?.endTime ?? '06:00');
          const effectiveIntervalMin = (rem: Reminder) =>
            nightGuardOn && rem.type === 'eye'
              ? Math.min(rem.intervalMinutes, ng?.eyeIntervalMinutes ?? 15)
              : rem.intervalMinutes;

          const dueCandidates = next.reminders.filter((r) => {
            if (!r.enabled) return false;
            const dueTs = r.snoozedUntil ?? r.lastFiredAt + effectiveIntervalMin(r) * 60_000;
            return now >= dueTs;
          });

          if (dueCandidates.length > 0) {
            // Merge any other enabled reminders coming due very shortly so popups don't pile up
            const dueIds = new Set(dueCandidates.map((r) => r.id));
            const merged = next.reminders.filter((r) => {
              if (!r.enabled) return false;
              if (dueIds.has(r.id)) return true;
              const dueTs = r.snoozedUntil ?? r.lastFiredAt + effectiveIntervalMin(r) * 60_000;
              return dueTs - now <= MERGE_WINDOW_MS;
            });

            // Push into queue (defer side effects outside setData via setTimeout)
            window.setTimeout(() => {
              const group: QueuedReminderGroup = {
                reminders: merged,
                triggeredAt: now,
              };
              setReminderQueue((q) => (q.length === 0 ? [group] : q));

              const primary = merged[0];
              const soundPreset = primary.sound !== 'none' ? primary.sound : next.settings.sound;
              playReminderSound(
                soundPreset,
                next.settings.soundVolume,
                next.settings.soundMuted
              );

              const lang = next.settings.language;
              const title =
                merged.length > 1
                  ? TRANSLATIONS[lang].reminderModal.mergedTitle
                  : lang === 'bn' && primary.nameBn
                    ? primary.nameBn
                    : primary.name;
              const body = merged
                .map((r) => `${r.emoji} ${lang === 'bn' && r.nameBn ? r.nameBn : r.name}`)
                .join(' · ');

              if (window.deskwellDesktop?.showReminderPopup) {
                window.deskwellDesktop.showReminderPopup(
                  buildReminderPopupPayload(merged, next.settings)
                );
              } else {
                notificationsRef.current.sendNotification(title, body);
              }
            }, 0);

            // Immediately push lastFiredAt forward so it cannot re-fire every second while modal is open
            next = {
              ...next,
              reminders: next.reminders.map((r) =>
                merged.some((m) => m.id === r.id)
                  ? { ...r, lastFiredAt: now, snoozedUntil: null }
                  : r
              ),
            };
          }
        }

        return next;
      });
    };

    const id = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    const unsubscribeResume = window.deskwellDesktop?.onSystemResume?.(() => {
      tick();
    });
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
      unsubscribeResume?.();
    };
  }, []);

  // Real active-app tracking loop (Desktop Electron & Rust, 100% offline local storage)
  const trackAppUsageEnabled = data.settings.trackAppUsage !== false;
  const trackWindowTitlesEnabled = data.settings.trackWindowTitles !== false;
  useEffect(() => {
    const getActiveApp = window.deskwellDesktop?.getActiveApp;
    if (!getActiveApp) return;

    let cancelled = false;

    const pollApp = async () => {
      if (cancelled || !isLeaderRef.current) return;
      if (data.settings.isPaused || !trackAppUsageEnabled || isIdleRef.current || activeBreakRef.current) {
        lastAppPollRef.current = null;
        setCurrentActiveApp(null);
        return;
      }

      try {
        const info = await getActiveApp();
        if (cancelled) return;
        const now = Date.now();
        if (!info || (!info.processName && !info.appName)) {
          lastAppPollRef.current = null;
          setCurrentActiveApp(null);
          return;
        }

        const appName = formatFriendlyAppName(info.processName || info.appName);
        const processName = info.processName || info.appName;
        const windowTitle = trackWindowTitlesEnabled ? (info.windowTitle || '').trim() : '';
        const iconDataUrl = info.iconDataUrl;

        // If no bundled SVG exists and no OS icon is cached yet (e.g. Rust mode for Steam games / custom EXEs),
        // extract the real executable icon once in the background and cache it persistently.
        const getExeIcon = window.deskwellDesktop?.getExeIcon;
        if (
          !iconDataUrl &&
          info.exePath &&
          typeof getExeIcon === 'function' &&
          !isDeskWellApp(appName) &&
          !getBundledAppIconUrl(appName) &&
          !latestDataRef.current.appIcons?.[appName]
        ) {
          const exeKey = info.exePath.toLowerCase();
          if (!iconExtractAttemptedRef.current.has(exeKey)) {
            iconExtractAttemptedRef.current.add(exeKey);
            void getExeIcon(info.exePath)
              .then((extracted) => {
                if (cancelled || !extracted) return;
                setData((prev) =>
                  prev.appIcons?.[appName] === extracted
                    ? prev
                    : {
                        ...prev,
                        appIcons: capAppIconsRecord(
                          { ...(prev.appIcons ?? {}), [appName]: extracted },
                          MAX_STORED_APP_ICONS
                        ),
                      }
                );
                setCurrentActiveApp((cur) =>
                  cur && cur.appName === appName ? { ...cur, iconDataUrl: extracted } : cur
                );
              })
              .catch(() => {});
          }
        }

        const prevPoll = lastAppPollRef.current;
        if (prevPoll && now > prevPoll.ts && now - prevPoll.ts <= APP_POLL_GAP_MS) {
          let limitHitInfo: { app: string; limitMin: number } | null = null;
          setData((prev) => {
            const appendedAppSessions = appendAppSessionInterval(
              prev.appSessions ?? [],
              prevPoll.appName,
              prevPoll.processName,
              prevPoll.windowTitle,
              prevPoll.ts,
              now
            );
            const shouldPruneApps = now - lastAppPruneRef.current >= 3_600_000;
            const nextAppSessions = shouldPruneApps
              ? (() => {
                  lastAppPruneRef.current = now;
                  return pruneOldAppSessions(appendedAppSessions, now);
                })()
              : appendedAppSessions;

            // Piggyback per-app daily limit check onto existing poll loop (zero extra timers)
            const limitMin = prev.settings.appDailyLimits?.[prevPoll.appName];
            if (limitMin && limitMin > 0) {
              const todayDate = getLocalDateKey(now);
              const alertKey = `${todayDate}:${prevPoll.appName}`;
              if (!notifiedAppLimitsRef.current.has(alertKey)) {
                let totalSec = 0;
                for (const s of nextAppSessions) {
                  if (s.date === todayDate && s.appName === prevPoll.appName) {
                    totalSec += Math.max(0, (s.endTs - s.startTs) / 1000);
                  }
                }
                if (totalSec >= limitMin * 60) {
                  notifiedAppLimitsRef.current.add(alertKey);
                  limitHitInfo = { app: prevPoll.appName, limitMin };
                }
              }
            }

            const needIconSave =
              Boolean(iconDataUrl) && prev.appIcons?.[appName] !== iconDataUrl;
            return {
              ...prev,
              appSessions: nextAppSessions,
              appIcons:
                needIconSave && iconDataUrl
                  ? capAppIconsRecord(
                      { ...(prev.appIcons ?? {}), [appName]: iconDataUrl },
                      MAX_STORED_APP_ICONS
                    )
                  : prev.appIcons,
            };
          });

          window.setTimeout(() => {
            if (!limitHitInfo) return;
            const lang = latestDataRef.current.settings.language;
            const msg = interpolate(TRANSLATIONS[lang].apps.limitReachedToast, {
              app: limitHitInfo.app,
              m: String(limitHitInfo.limitMin),
            });
            pushToastRef.current(msg, 'amber');
            notificationsRef.current.sendNotification(TRANSLATIONS[lang].brandName, msg);
          }, 0);
        } else if (iconDataUrl) {
          setData((prev) =>
            prev.appIcons?.[appName] === iconDataUrl
              ? prev
              : {
                  ...prev,
                  appIcons: capAppIconsRecord(
                    { ...(prev.appIcons ?? {}), [appName]: iconDataUrl },
                    MAX_STORED_APP_ICONS
                  ),
                }
          );
        }

        lastAppPollRef.current = {
          appName,
          processName,
          windowTitle,
          isFullscreen: Boolean(info.isFullscreen),
          ts: now,
        };
        setCurrentActiveApp((cur) =>
          cur && cur.appName === appName
            ? {
                appName,
                processName,
                windowTitle,
                startedAt: cur.startedAt,
                iconDataUrl: iconDataUrl ?? cur.iconDataUrl,
              }
            : { appName, processName, windowTitle, startedAt: now, iconDataUrl }
        );
      } catch {
        // Ignore transient OS polling errors
      }
    };

    void pollApp();
    const interval = window.setInterval(() => {
      void pollApp();
    }, 3_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [data.settings.isPaused, trackAppUsageEnabled, trackWindowTitlesEnabled]);

  // Auto-finish break when its countdown ends
  useEffect(() => {
    if (!activeBreak) return;
    if (nowTs >= activeBreak.endsAt) {
      const finished = activeBreak;
      setActiveBreak(null);
      const ambientOn = data.settings.ambientSoundsEnabled !== false;
      if (ambientOn) {
        playEyeRestCompleteSound(data.settings.soundVolume, data.settings.soundMuted);
      } else {
        playActionTick(data.settings.soundVolume, data.settings.soundMuted);
      }
      pushToast(TRANSLATIONS[data.settings.language].reminderModal.breakComplete, 'blue');

      // Log associated break reminders as done
      if (finished.reminderIds.length > 0) {
        setData((prev) => {
          const now = Date.now();
          const dateKey = getLocalDateKey(now);
          const curStats = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
          let nextStats = { ...curStats };
          const newEvents: ReminderEvent[] = [];

          for (const remId of finished.reminderIds) {
            const rem = prev.reminders.find((r) => r.id === remId);
            if (!rem) continue;
            newEvents.push({
              id: makeId('ev'),
              reminderId: rem.id,
              reminderType: rem.type,
              timestamp: now,
              action: 'done',
              date: dateKey,
            });
            if (rem.type === 'stand') nextStats.standCount += 1;
            if (rem.type === 'water') nextStats.waterCount += 1;
            if (rem.type === 'eye') nextStats.eyeBreakCount += 1;
            if (rem.type === 'stretch') nextStats.stretchCount += 1;
          }

          return recomputeDayScore(
            {
              ...prev,
              reminders: prev.reminders.map((r) =>
                finished.reminderIds.includes(r.id)
                  ? { ...r, lastFiredAt: now, snoozedUntil: null }
                  : r
              ),
              events: capEvents([...prev.events, ...newEvents], MAX_EVENTS),
              dailyStats: {
                ...prev.dailyStats,
                [dateKey]: nextStats,
              },
            },
            dateKey
          );
        });
      }
    }
  }, [activeBreak, nowTs, data.settings.ambientSoundsEnabled, data.settings.soundVolume, data.settings.soundMuted, data.settings.language, pushToast, recomputeDayScore]);

  // Actions
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        workingHours: patch.workingHours
          ? { ...prev.settings.workingHours, ...patch.workingHours }
          : prev.settings.workingHours,
        dailyGoals: patch.dailyGoals
          ? { ...prev.settings.dailyGoals, ...patch.dailyGoals }
          : prev.settings.dailyGoals,
        dnd: patch.dnd ? { ...prev.settings.dnd, ...patch.dnd } : prev.settings.dnd,
        bedtimeReminder: patch.bedtimeReminder
          ? {
              ...(prev.settings.bedtimeReminder ?? { enabled: false, time: '23:30' }),
              ...patch.bedtimeReminder,
            }
          : prev.settings.bedtimeReminder,
      },
    }));
  }, []);

  const togglePause = useCallback(() => {
    setData((prev) => {
      const nextPaused = !prev.settings.isPaused;
      const now = Date.now();
      const lang = prev.settings.language;
      window.setTimeout(() => {
        pushToast(
          nextPaused
            ? TRANSLATIONS[lang].dashboard.trackingPausedToast
            : TRANSLATIONS[lang].dashboard.trackingResumedToast,
          'neutral'
        );
      }, 0);
      const pausedAt = prev.settings.pausedAtTs;
      const pauseDurationMs =
        !nextPaused && pausedAt && now > pausedAt ? now - pausedAt : 0;

      return {
        ...prev,
        lastTickTs: now,
        settings: {
          ...prev.settings,
          isPaused: nextPaused,
          pausedAtTs: nextPaused ? now : null,
        },
        // Shift reminder baselines forward by the paused duration so short pauses preserve countdown progress
        reminders: nextPaused
          ? prev.reminders
          : pauseDurationMs > 0
            ? prev.reminders.map((r) => ({
                ...r,
                lastFiredAt: Math.min(now, r.lastFiredAt + pauseDurationMs),
                snoozedUntil: r.snoozedUntil ? r.snoozedUntil + pauseDurationMs : null,
              }))
            : prev.reminders,
      };
    });
  }, [pushToast]);

  const setDndDuration = useCallback((mode: '30m' | '1h' | 'tomorrow' | 'off') => {
    const now = Date.now();
    if (mode === 'off') {
      updateSettings({ dnd: { enabled: false, untilTs: null } });
      return;
    }
    const untilTs =
      mode === '30m'
        ? now + 30 * 60_000
        : mode === '1h'
          ? now + 60 * 60_000
          : getTomorrowStartTs(now);
    updateSettings({ dnd: { enabled: true, untilTs } });
  }, [updateSettings]);

  const logReminderAction = useCallback(
    (reminderList: Reminder[], action: ReminderAction, snoozeMinutes?: number) => {
      const now = Date.now();
      const dateKey = getLocalDateKey(now);

      setData((prev) => {
        const curStats = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
        const nextStats = { ...curStats };
        const newEvents: ReminderEvent[] = [];
        const ids = new Set(reminderList.map((r) => r.id));

        for (const r of reminderList) {
          newEvents.push({
            id: makeId('ev'),
            reminderId: r.id,
            reminderType: r.type,
            timestamp: now,
            action,
            date: dateKey,
          });
          if (action === 'done') {
            if (r.type === 'water') nextStats.waterCount += 1;
            if (r.type === 'stand') nextStats.standCount += 1;
            if (r.type === 'eye') nextStats.eyeBreakCount += 1;
            if (r.type === 'stretch') nextStats.stretchCount += 1;
          }
        }

        const nextReminders = prev.reminders.map((r) => {
          if (!ids.has(r.id)) return r;
          if (action === 'snoozed') {
            const mins = snoozeMinutes ?? r.snoozeMinutes;
            return { ...r, snoozedUntil: now + mins * 60_000 };
          }
          return { ...r, lastFiredAt: now, snoozedUntil: null };
        });

        return recomputeDayScore(
          {
            ...prev,
            reminders: nextReminders,
            events: capEvents([...prev.events, ...newEvents], MAX_EVENTS),
            dailyStats: {
              ...prev.dailyStats,
              [dateKey]: nextStats,
            },
          },
          dateKey
        );
      });

      if (action === 'done') {
        const hasWater = reminderList.some((r) => r.type === 'water');
        const hasStand = reminderList.some((r) => r.type === 'stand');
        const hasEye = reminderList.some((r) => r.type === 'eye');
        const ambientOn = data.settings.ambientSoundsEnabled !== false;
        const curDay = data.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);

        const hitWaterGoal =
          hasWater && curDay.waterCount < data.settings.dailyGoals.water && curDay.waterCount + 1 >= data.settings.dailyGoals.water;
        const hitStandGoal =
          hasStand && curDay.standCount < data.settings.dailyGoals.stand && curDay.standCount + 1 >= data.settings.dailyGoals.stand;
        const hitEyeGoal =
          hasEye && curDay.eyeBreakCount < data.settings.dailyGoals.eye && curDay.eyeBreakCount + 1 >= data.settings.dailyGoals.eye;

        if (hitWaterGoal || hitStandGoal || hitEyeGoal) {
          playGoalReachedSound(data.settings.soundVolume, data.settings.soundMuted);
          const lang = data.settings.language;
          const msg = hitWaterGoal
            ? TRANSLATIONS[lang].dashboard.waterGoalHitToast
            : hitStandGoal
              ? TRANSLATIONS[lang].dashboard.standGoalHitToast
              : TRANSLATIONS[lang].dashboard.eyeGoalHitToast;
          window.setTimeout(() => pushToast(msg, 'teal'), 80);
        } else if (ambientOn && hasWater) {
          playWaterPourSound(data.settings.soundVolume, data.settings.soundMuted);
        } else if (ambientOn && hasEye) {
          playEyeRestCompleteSound(data.settings.soundVolume, data.settings.soundMuted);
        } else if (ambientOn && hasStand) {
          playStandChime(data.settings.soundVolume, data.settings.soundMuted);
        } else {
          playActionTick(data.settings.soundVolume, data.settings.soundMuted);
        }

        if (hasWater) {
          setWaterPulseTick((n) => n + 1);
        }
      }

      window.deskwellDesktop?.hideReminderPopup?.();
      setReminderQueue((prev) => prev.slice(1));
    },
    [
      recomputeDayScore,
      data.dailyStats,
      data.settings.dailyGoals,
      data.settings.language,
      data.settings.ambientSoundsEnabled,
      data.settings.soundVolume,
      data.settings.soundMuted,
      pushToast,
    ]
  );

  const decrementWater = useCallback(() => {
    const dateKey = getLocalDateKey();
    setData((prev) => {
      const cur = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
      if (cur.waterCount <= 0) return prev;
      return recomputeDayScore(
        {
          ...prev,
          dailyStats: {
            ...prev.dailyStats,
            [dateKey]: { ...cur, waterCount: cur.waterCount - 1 },
          },
        },
        dateKey
      );
    });
  }, [recomputeDayScore]);

  const setWaterCount = useCallback(
    (count: number) => {
      const target = Math.max(0, Math.round(count));
      const dateKey = getLocalDateKey();
      setData((prev) => {
        const cur = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
        if (cur.waterCount === target) return prev;
        return recomputeDayScore(
          {
            ...prev,
            dailyStats: {
              ...prev.dailyStats,
              [dateKey]: { ...cur, waterCount: target },
            },
          },
          dateKey
        );
      });
    },
    [recomputeDayScore]
  );

  const decrementStand = useCallback(() => {
    const dateKey = getLocalDateKey();
    setData((prev) => {
      const cur = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
      if (cur.standCount <= 0) return prev;
      return recomputeDayScore(
        {
          ...prev,
          dailyStats: {
            ...prev.dailyStats,
            [dateKey]: { ...cur, standCount: cur.standCount - 1 },
          },
        },
        dateKey
      );
    });
  }, [recomputeDayScore]);

  const decrementEyeBreak = useCallback(() => {
    const dateKey = getLocalDateKey();
    setData((prev) => {
      const cur = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
      if (cur.eyeBreakCount <= 0) return prev;
      return recomputeDayScore(
        {
          ...prev,
          dailyStats: {
            ...prev.dailyStats,
            [dateKey]: { ...cur, eyeBreakCount: cur.eyeBreakCount - 1 },
          },
        },
        dateKey
      );
    });
  }, [recomputeDayScore]);

  const setTodayMood = useCallback((mood: DailyMood) => {
    const dateKey = getLocalDateKey();
    setData((prev) => {
      const cur = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
      return {
        ...prev,
        dailyStats: {
          ...prev.dailyStats,
          [dateKey]: { ...cur, mood },
        },
      };
    });
  }, []);

  const quickLogWater = useCallback(() => {
    const waterRem = data.reminders.find((r) => r.type === 'water');
    if (waterRem) {
      logReminderAction([waterRem], 'done');
    } else {
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      setData((prev) => {
        const cur = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
        return recomputeDayScore(
          {
            ...prev,
            dailyStats: {
              ...prev.dailyStats,
              [dateKey]: { ...cur, waterCount: cur.waterCount + 1 },
            },
          },
          dateKey
        );
      });
      setWaterPulseTick((n) => n + 1);
    }
    const lang = data.settings.language;
    pushToast(TRANSLATIONS[lang].dashboard.waterLoggedToast, 'blue', {
      label: TRANSLATIONS[lang].dashboard.undo,
      onUndo: () => {
        decrementWater();
        pushToast(TRANSLATIONS[lang].dashboard.undoneToast, 'neutral');
      },
    });
  }, [data.reminders, data.settings.language, logReminderAction, pushToast, recomputeDayScore, decrementWater]);

  const quickLogStand = useCallback(() => {
    const standRem = data.reminders.find((r) => r.type === 'stand');
    if (standRem) {
      logReminderAction([standRem], 'done');
    }
    const lang = data.settings.language;
    pushToast(TRANSLATIONS[lang].dashboard.standLoggedToast, 'teal', {
      label: TRANSLATIONS[lang].dashboard.undo,
      onUndo: () => {
        decrementStand();
        pushToast(TRANSLATIONS[lang].dashboard.undoneToast, 'neutral');
      },
    });
  }, [data.reminders, data.settings.language, logReminderAction, pushToast, decrementStand]);

  const quickLogEyeBreak = useCallback(() => {
    const eyeRem = data.reminders.find((r) => r.type === 'eye');
    if (eyeRem) {
      logReminderAction([eyeRem], 'done');
    } else {
      const dateKey = getLocalDateKey();
      setData((prev) => {
        const cur = prev.dailyStats[dateKey] ?? createEmptyDailyStats(dateKey);
        return recomputeDayScore(
          {
            ...prev,
            dailyStats: {
              ...prev.dailyStats,
              [dateKey]: { ...cur, eyeBreakCount: cur.eyeBreakCount + 1 },
            },
          },
          dateKey
        );
      });
    }
    const lang = data.settings.language;
    pushToast(TRANSLATIONS[lang].dashboard.eyeLoggedToast, 'blue', {
      label: TRANSLATIONS[lang].dashboard.undo,
      onUndo: () => {
        decrementEyeBreak();
        pushToast(TRANSLATIONS[lang].dashboard.undoneToast, 'neutral');
      },
    });
  }, [data.reminders, data.settings.language, logReminderAction, pushToast, recomputeDayScore, decrementEyeBreak]);

  const startBreak = useCallback(
    (reminderList: Reminder[] = [], customDurationSec?: number) => {
      const now = Date.now();
      const lang = data.settings.language;
      const t = TRANSLATIONS[lang].reminderModal;
      const isEye = reminderList.some((r) => r.type === 'eye');
      const isStretch = reminderList.some((r) => r.type === 'stretch');
      const durationSeconds =
        customDurationSec ??
        Math.max(
          20,
          ...reminderList.map((r) => r.breakDurationSeconds || 120),
          reminderList.length === 0 ? 120 : 20
        );

      window.deskwellDesktop?.hideReminderPopup?.();
      setReminderQueue((prev) => prev.slice(reminderList.length > 0 ? 1 : 0));
      setActiveBreak({
        reminderIds: reminderList.map((r) => r.id),
        title: t.breakTitle,
        message: isStretch
          ? t.breakMessageStretch
          : isEye
            ? t.breakMessageEye
            : t.breakMessageDefault,
        durationSeconds,
        startedAt: now,
        endsAt: now + durationSeconds * 1000,
        isStretch,
        isEyeRest: isEye,
      });
    },
    [data.settings.language]
  );

  const finishBreakEarly = useCallback(() => {
    if (!activeBreak) return;
    const remIds = activeBreak.reminderIds;
    setActiveBreak(null);
    if (remIds.length > 0) {
      const matched = data.reminders.filter((r) => remIds.includes(r.id));
      if (matched.length > 0) {
        logReminderAction(matched, 'done');
      }
    } else if (data.settings.ambientSoundsEnabled !== false) {
      playEyeRestCompleteSound(data.settings.soundVolume, data.settings.soundMuted);
    }
    pushToast(TRANSLATIONS[data.settings.language].reminderModal.breakComplete, 'blue');
  }, [
    activeBreak,
    data.reminders,
    data.settings.language,
    data.settings.ambientSoundsEnabled,
    data.settings.soundVolume,
    data.settings.soundMuted,
    logReminderAction,
    pushToast,
  ]);

  const triggerReminderNow = useCallback(
    (reminder: Reminder, forcePopup = false) => {
      setReminderQueue([{ reminders: [reminder], triggeredAt: Date.now() }]);
      const soundPreset = reminder.sound !== 'none' ? reminder.sound : data.settings.sound;
      playReminderSound(soundPreset, data.settings.soundVolume, data.settings.soundMuted);
      if (forcePopup && window.deskwellDesktop?.showReminderPopup) {
        window.deskwellDesktop.showReminderPopup(
          buildReminderPopupPayload([reminder], data.settings, true)
        );
      }
    },
    [data.settings]
  );

  const updateReminder = useCallback((id: string, patch: Partial<Reminder>) => {
    setData((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, []);

  const addCustomReminder = useCallback(
    (input: {
      name: string;
      emoji: string;
      intervalMinutes: number;
      snoozeMinutes: number;
      dailyGoal: number;
      breakDurationSeconds: number;
    }) => {
      const now = Date.now();
      const newRem: Reminder = {
        id: makeId('rem-custom'),
        type: 'custom',
        enabled: true,
        intervalMinutes: Math.max(5, input.intervalMinutes),
        snoozeMinutes: Math.max(1, input.snoozeMinutes),
        breakDurationSeconds: Math.max(10, input.breakDurationSeconds),
        dailyGoal: Math.max(1, input.dailyGoal),
        lastFiredAt: now,
        snoozedUntil: null,
        sound: data.settings.sound,
        custom: true,
        emoji: input.emoji || '🌿',
        name: input.name.trim(),
      };
      setData((prev) => ({
        ...prev,
        reminders: [...prev.reminders, newRem],
      }));
    },
    [data.settings.sound]
  );

  const deleteReminder = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  }, []);

  const addManualAppSession = useCallback(
    (input: { appName: string; windowTitle?: string; startTs: number; endTs: number }) => {
      const cleanedName = input.appName.trim();
      if (!cleanedName || input.endTs <= input.startTs) return;
      const friendly = formatFriendlyAppName(cleanedName);
      const segments = splitRangeByMidnight(input.startTs, input.endTs);
      if (segments.length === 0) return;

      const entries: AppUsageSession[] = segments.map((seg) => ({
        id: makeId('app-manual'),
        date: seg.date,
        appName: friendly,
        processName: cleanedName,
        windowTitle: input.windowTitle?.trim() || undefined,
        startTs: seg.startTs,
        endTs: seg.endTs,
      }));

      setData((prev) => ({
        ...prev,
        appSessions: pruneOldAppSessions(
          [...(prev.appSessions ?? []), ...entries].sort((a, b) => a.startTs - b.startTs),
          Date.now()
        ),
      }));
    },
    []
  );

  const deleteAppSession = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      appSessions: (prev.appSessions ?? []).filter((a) => a.id !== id),
    }));
  }, []);

  const clearAppSessionsForDate = useCallback((dateKey: string) => {
    setData((prev) => ({
      ...prev,
      appSessions: (prev.appSessions ?? []).filter((a) => a.date !== dateKey),
    }));
  }, []);

  const setAppCategory = useCallback((appName: string, category: AppCategory) => {
    const cleanName = appName.trim();
    if (!cleanName) return;
    setData((prev) => {
      const nextMap = { ...(prev.settings.appCategories ?? {}) };
      if (category === getDefaultAppCategory(cleanName)) {
        delete nextMap[cleanName];
      } else {
        nextMap[cleanName] = category;
      }
      const nextSettings: AppSettings = { ...prev.settings };
      if (Object.keys(nextMap).length > 0) nextSettings.appCategories = nextMap;
      else delete nextSettings.appCategories;
      return { ...prev, settings: nextSettings };
    });
  }, []);

  const setAppDailyLimit = useCallback((appName: string, minutes: number | null) => {
    const cleanName = appName.trim();
    if (!cleanName) return;
    setData((prev) => {
      const nextMap = { ...(prev.settings.appDailyLimits ?? {}) };
      if (minutes === null || !Number.isFinite(minutes) || minutes <= 0) {
        delete nextMap[cleanName];
        notifiedAppLimitsRef.current.delete(`${getLocalDateKey()}:${cleanName}`);
      } else {
        nextMap[cleanName] = Math.round(Math.min(1440, minutes));
        // Re-arm alert if user raised the limit
        notifiedAppLimitsRef.current.delete(`${getLocalDateKey()}:${cleanName}`);
      }
      const nextSettings: AppSettings = { ...prev.settings };
      if (Object.keys(nextMap).length > 0) nextSettings.appDailyLimits = nextMap;
      else delete nextSettings.appDailyLimits;
      return { ...prev, settings: nextSettings };
    });
  }, []);

  const setCustomAppIcon = useCallback((appName: string, dataUrl: string | null) => {
    const cleanName = appName.trim();
    if (!cleanName) return;
    setData((prev) => {
      const nextMap = { ...(prev.customAppIcons ?? {}) };
      if (!dataUrl) {
        delete nextMap[cleanName];
      } else {
        nextMap[cleanName] = dataUrl;
      }
      return {
        ...prev,
        customAppIcons: Object.keys(nextMap).length > 0 ? nextMap : undefined,
      };
    });
  }, []);

  const addSessionTag = useCallback(
    (input: { date: string; startTs: number; endTs: number; label: string }) => {
      const label = input.label.trim().slice(0, 80);
      if (!label || input.endTs <= input.startTs) return;
      const newTag: SessionTag = {
        id: makeId('tag'),
        date: input.date,
        startTs: input.startTs,
        endTs: input.endTs,
        label,
      };
      setData((prev) => ({
        ...prev,
        sessionTags: capSessionTags([...(prev.sessionTags ?? []), newTag], MAX_SESSION_TAGS),
      }));
    },
    []
  );

  const deleteSessionTag = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      sessionTags: (prev.sessionTags ?? []).filter((tag) => tag.id !== id),
    }));
  }, []);

  const loadDemoData = useCallback(() => {
    setData((prev) => generateDemoData(prev.settings, prev.reminders));
    pushToast(TRANSLATIONS[data.settings.language].settings.demoLoadedToast, 'teal');
  }, [data.settings.language, pushToast]);

  const resetDefaults = useCallback(() => {
    const now = Date.now();
    setData((prev) => {
      const defaults = createDefaultSettings();
      return {
        ...prev,
        settings: {
          ...defaults,
          language: prev.settings.language,
          onboardingCompleted: true,
        },
        reminders: createDefaultReminders(now),
      };
    });
    pushToast(TRANSLATIONS[data.settings.language].settings.resetDefaultsBtn, 'neutral');
  }, [data.settings.language, pushToast]);

  const clearAllData = useCallback(() => {
    localStorageAdapter.clear();
    const fresh = createInitialData();
    fresh.settings.language = data.settings.language;
    fresh.settings.onboardingCompleted = true;
    setData(fresh);
    setReminderQueue([]);
    setActiveBreak(null);
    pushToast(TRANSLATIONS[data.settings.language].history.clearedToast, 'neutral');
  }, [data.settings.language, pushToast]);

  const getBackupJSON = useCallback(() => exportDataAsJSON(data), [data]);

  const exportJSON = useCallback(() => {
    const json = exportDataAsJSON(data);
    triggerDownload(`deskwell-backup-${getLocalDateKey()}.json`, json, 'application/json');
  }, [data]);

  const exportCSV = useCallback(() => {
    const csv = exportDataAsCSV(data);
    triggerDownload(`deskwell-history-${getLocalDateKey()}.csv`, csv, 'text/csv;charset=utf-8');
  }, [data]);

  const importJSON = useCallback(
    (jsonText: string, mode: 'merge' | 'replace' = 'replace') => {
      try {
        const imported = parseImportedJSON(jsonText);
        if (mode === 'merge') {
          setData((prev) => mergeDeskWellData(prev, imported));
          pushToast(TRANSLATIONS[data.settings.language].history.importMergeSuccess, 'teal');
        } else {
          setData(imported);
          pushToast(TRANSLATIONS[data.settings.language].history.importSuccess, 'teal');
        }
        return true;
      } catch {
        pushToast(TRANSLATIONS[data.settings.language].history.importError, 'amber');
        return false;
      }
    },
    [data.settings.language, pushToast]
  );

  // Keep refs fresh so Electron tray & popup IPC listeners only subscribe once
  const trayHandlersRef = useRef({ quickLogWater, quickLogStand, togglePause });
  trayHandlersRef.current = { quickLogWater, quickLogStand, togglePause };

  const popupActionRef = useRef({ logReminderAction, startBreak });
  popupActionRef.current = { logReminderAction, startBreak };

  useEffect(() => {
    const unsubscribeTray = window.deskwellDesktop?.onTrayAction?.((action) => {
      if (action === 'water') trayHandlersRef.current.quickLogWater();
      else if (action === 'stand') trayHandlersRef.current.quickLogStand();
      else if (action === 'toggle-pause') trayHandlersRef.current.togglePause();
    });
    const unsubscribePopup = window.deskwellDesktop?.onReminderAction?.((msg) => {
      const current = queueRef.current[0];
      if (!current || current.reminders.length === 0) return;
      if (msg.action === 'start-break') {
        popupActionRef.current.startBreak(current.reminders);
      } else {
        popupActionRef.current.logReminderAction(
          current.reminders,
          msg.action,
          msg.snoozeMinutes
        );
      }
    });
    return () => {
      unsubscribeTray?.();
      unsubscribePopup?.();
    };
  }, []);

  const todayKey = getLocalDateKey(nowTs);
  const todayStats = useMemo(
    () => data.dailyStats[todayKey] ?? createEmptyDailyStats(todayKey),
    [data.dailyStats, todayKey]
  );

  const inWorkingHoursNow = useMemo(
    () =>
      !data.settings.workingHours.enabled ||
      isWithinWorkingHours(
        nowTs,
        data.settings.workingHours.start,
        data.settings.workingHours.end,
        data.settings.workingHours.days
      ),
    [data.settings.workingHours, nowTs]
  );

  const nightGuardActiveNow = useMemo(() => {
    const ng = data.settings.nightGuard;
    if (!ng?.enabled) return false;
    return isWithinTimeWindow(nowTs, ng.startTime, ng.endTime);
  }, [data.settings.nightGuard, nowTs]);

  return {
    data,
    todayKey,
    todayStats,
    nowTs,
    isIdle,
    usingNativeApi,
    hasDesktopAppTracker,
    currentActiveApp,
    isLeader,
    takeLeadership,
    inWorkingHoursNow,
    nightGuardActiveNow,
    reminderQueue,
    activeBreak,
    waterPulseTick,
    toasts,
    pushToast,
    dismissToast,
    notifications,
    updateSettings,
    togglePause,
    setDndDuration,
    logReminderAction,
    quickLogWater,
    decrementWater,
    setWaterCount,
    quickLogStand,
    decrementStand,
    quickLogEyeBreak,
    decrementEyeBreak,
    setTodayMood,
    startBreak,
    finishBreakEarly,
    triggerReminderNow,
    updateReminder,
    addCustomReminder,
    deleteReminder,
    addManualAppSession,
    deleteAppSession,
    clearAppSessionsForDate,
    setAppCategory,
    setAppDailyLimit,
    setCustomAppIcon,
    addSessionTag,
    deleteSessionTag,
    loadDemoData,
    resetDefaults,
    clearAllData,
    getBackupJSON,
    exportJSON,
    exportCSV,
    importJSON,
  };
}
