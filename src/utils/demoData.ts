import type { AppSettings, AppUsageSession, DailyStats, DeskWellData, Reminder, ReminderEvent, Session } from '../types';
import { SCHEMA_VERSION } from './storage';
import { getDayStartTs, getLocalDateKey, shiftDateKey } from './time';

/**
 * Generates realistic 30-day demo data (working-hours sessions, water/stand/eye/stretch events)
 * so charts, timelines, streaks, and badges can be previewed immediately.
 */
export function generateDemoData(
  currentSettings: AppSettings,
  currentReminders: Reminder[]
): DeskWellData {
  const now = Date.now();
  const today = getLocalDateKey(now);
  const sessions: Session[] = [];
  const appSessions: AppUsageSession[] = [];
  const events: ReminderEvent[] = [];
  const dailyStats: Record<string, DailyStats> = {};

  const demoApps: Array<{ appName: string; processName: string; titles: string[] }> = [
    {
      appName: 'Antigravity',
      processName: 'Antigravity',
      titles: ['DeskWell Workspace — Agent Session', 'Timeline Feature Refactor'],
    },
    {
      appName: 'ChatGPT',
      processName: 'ChatGPT',
      titles: ['Video Script Ideas', 'Color Grading Notes'],
    },
    {
      appName: 'Claude',
      processName: 'Claude',
      titles: ['Editing Workflow Checklist', 'Caption Translation'],
    },
    {
      appName: 'Premiere Pro',
      processName: 'Adobe Premiere Pro',
      titles: ['Client_Highlight_v4.prproj', 'YouTube_Vlog_Cut.prproj', 'Shorts_Edit_Final.prproj'],
    },
    {
      appName: 'Google Chrome',
      processName: 'chrome',
      titles: ['YouTube Studio — Channel analytics', 'Motion Array — Assets', 'DeskWell Research'],
    },
    {
      appName: 'VS Code',
      processName: 'Code',
      titles: ['TimelinePage.tsx — DeskWell', 'AppsPage.tsx — DeskWell', 'main.cjs — DeskWell'],
    },
    {
      appName: 'After Effects',
      processName: 'AfterFX',
      titles: ['Lower_Third_Pack.aep', 'Logo_Intro_Render.aep'],
    },
    {
      appName: 'Figma',
      processName: 'Figma',
      titles: ['Thumbnail Concepts', 'UI Dashboard System'],
    },
    {
      appName: 'Spotify',
      processName: 'Spotify',
      titles: ['Deep Focus Instrumentals', 'Lo-Fi Beats'],
    },
    {
      appName: 'Discord',
      processName: 'Discord',
      titles: ['#editor-feedback — Creative Team'],
    },
    {
      appName: 'WhatsApp',
      processName: 'WhatsApp',
      titles: ['Client Revisions'],
    },
    {
      appName: 'File Explorer',
      processName: 'explorer',
      titles: ['D:\\Projects\\Exports'],
    },
  ];

  // Deterministic pseudo-random helper for consistent realistic numbers
  let seed = 4207;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let offset = 29; offset >= 0; offset--) {
    const dateKey = shiftDateKey(today, -offset);
    const dayStart = getDayStartTs(dateKey);
    const dObj = new Date(dayStart + 12 * 3600_000);
    const isWeekend = dObj.getDay() === 0 || dObj.getDay() === 6;
    const isToday = offset === 0;

    // Slight downward trend in sitting hours over the last week for meaningful comparison insights
    const workFactor = offset < 7 ? 0.84 : 1.0;

    // Build realistic daytime sessions
    let cursorHour = isWeekend ? 10.5 : (offset % 6 === 2 ? 7.6 : 9.0 + rand() * 0.4);
    const endHourLimit = isToday
      ? Math.max(cursorHour + 1, Math.min(18, new Date(now).getHours() + new Date(now).getMinutes() / 60))
      : (isWeekend ? 14.5 + rand() * 1.5 : 17.2 + rand() * 1.3 * workFactor);

    let activeSec = 0;
    let idleSec = 0;
    let breakSec = 0;

    let cursorTs = dayStart + Math.floor(cursorHour * 3600_000);
    const dayCapTs = Math.min(now - 5_000, dayStart + Math.floor(endHourLimit * 3600_000));

    let segIndex = 0;
    while (cursorTs < dayCapTs - 300_000) {
      // Active block (25-55 min)
      const activeDurMin = Math.round(25 + rand() * 30);
      const segEnd = Math.min(dayCapTs, cursorTs + activeDurMin * 60_000);
      const durSec = Math.round((segEnd - cursorTs) / 1000);
      if (durSec > 60) {
        sessions.push({
          id: `demo-s-${dateKey}-${segIndex++}`,
          date: dateKey,
          startTs: cursorTs,
          endTs: segEnd,
          type: 'active',
        });
        activeSec += durSec;

        // Split each active block into 1–3 realistic app usage slices
        let appCursor = cursorTs;
        let appSliceIdx = 0;
        while (appCursor < segEnd - 25_000) {
          const picked = demoApps[Math.floor(rand() * demoApps.length)];
          const sliceMs = Math.min(
            segEnd - appCursor,
            Math.round((5 + rand() * 20) * 60_000 + rand() * 48_000)
          );
          const sliceEnd = segEnd - (appCursor + sliceMs) < 25_000 ? segEnd : appCursor + sliceMs;
          const title = picked.titles[Math.floor(rand() * picked.titles.length)];
          appSessions.push({
            id: `demo-app-${dateKey}-${segIndex}-${appSliceIdx++}`,
            date: dateKey,
            appName: picked.appName,
            processName: picked.processName,
            windowTitle: title,
            startTs: appCursor,
            endTs: sliceEnd,
          });
          appCursor = sliceEnd;
        }
      }
      cursorTs = segEnd;
      if (cursorTs >= dayCapTs - 120_000) break;

      // Alternate between short break and idle pause (longer lunch break midday)
      const currentHour = (cursorTs - dayStart) / 3600_000;
      const isLunch = currentHour >= 12.8 && currentHour <= 13.8 && segIndex % 2 === 0;
      const pauseType: 'break' | 'idle' = isLunch || rand() > 0.45 ? 'idle' : 'break';
      const pauseDurMin = isLunch
        ? Math.round(35 + rand() * 20)
        : pauseType === 'break'
          ? Math.round(2 + rand() * 5)
          : Math.round(6 + rand() * 12);

      const pEnd = Math.min(dayCapTs, cursorTs + pauseDurMin * 60_000);
      const pDurSec = Math.round((pEnd - cursorTs) / 1000);
      if (pDurSec > 30) {
        sessions.push({
          id: `demo-p-${dateKey}-${segIndex++}`,
          date: dateKey,
          startTs: cursorTs,
          endTs: pEnd,
          type: pauseType,
        });
        if (pauseType === 'idle') idleSec += pDurSec;
        else breakSec += pDurSec;
      }
      cursorTs = pEnd;
    }

    // Create water, stand, eye, stretch counts (ensure recent 7-day water streak & 5-day stand streak)
    const waterGoal = currentSettings.dailyGoals.water;
    const standGoal = currentSettings.dailyGoals.stand;
    const waterCount = offset < 8 && !isToday
      ? waterGoal + Math.floor(rand() * 2)
      : isToday
        ? Math.max(3, Math.floor(waterGoal * 0.65))
        : Math.max(3, waterGoal - 2 + Math.floor(rand() * 4));

    const standCount = offset < 6 && !isToday
      ? standGoal + Math.floor(rand() * 2)
      : isToday
        ? Math.max(3, Math.floor(standGoal * 0.65))
        : Math.max(3, standGoal - 2 + Math.floor(rand() * 4));

    const eyeBreakCount = isToday
      ? Math.max(4, Math.round(6 + rand() * 3))
      : Math.max(4, Math.round(8 + rand() * 7));

    const stretchCount = isToday ? 2 : Math.max(1, Math.round(2 + rand() * 3));

    // Add representative reminder events
    let evIdx = 0;
    const pushEvents = (type: 'water' | 'stand' | 'eye' | 'stretch', remId: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const ts = dayStart + Math.floor((9 + (i * 8) / Math.max(1, count)) * 3600_000);
        if (ts > now) continue;
        events.push({
          id: `demo-e-${dateKey}-${type}-${evIdx++}`,
          reminderId: remId,
          reminderType: type,
          timestamp: ts,
          action: 'done',
          date: dateKey,
        });
      }
      // Occasional skipped reminder for realistic health scores
      if (rand() > 0.55) {
        const ts = dayStart + Math.floor((14 + rand() * 2) * 3600_000);
        if (ts <= now) {
          events.push({
            id: `demo-e-${dateKey}-${type}-skip-${evIdx++}`,
            reminderId: remId,
            reminderType: type,
            timestamp: ts,
            action: 'skipped',
            date: dateKey,
          });
        }
      }
    };

    pushEvents('water', 'rem-water', waterCount);
    pushEvents('stand', 'rem-stand', standCount);
    pushEvents('eye', 'rem-eye', Math.min(eyeBreakCount, 12));
    pushEvents('stretch', 'rem-stretch', stretchCount);

    const dayEvents = events.filter((e) => e.date === dateKey);
    const done = dayEvents.filter((e) => e.action === 'done').length;
    const skipped = dayEvents.filter((e) => e.action === 'skipped').length;
    const score = Math.max(
      52,
      Math.min(100, Math.round(((done / Math.max(1, done + skipped)) * 0.68 + Math.min(1, waterCount / Math.max(1, waterGoal)) * 0.32) * 100))
    );

    dailyStats[dateKey] = {
      date: dateKey,
      activeSeconds: activeSec,
      idleSeconds: idleSec,
      breakSeconds: breakSec,
      waterCount,
      standCount,
      eyeBreakCount,
      stretchCount,
      score,
    };
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      ...currentSettings,
      onboardingCompleted: true,
    },
    reminders: currentReminders.map((r) => ({
      ...r,
      lastFiredAt: now,
      snoozedUntil: null,
    })),
    events,
    sessions,
    appSessions,
    dailyStats,
    lastTickTs: now,
  };
}
