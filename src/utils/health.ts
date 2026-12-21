import type {
  AppSettings,
  BadgeInfo,
  DailyStats,
  ReminderEvent,
  Session,
} from '../types';
import { getLastNDates, getLocalDateKey, shiftDateKey } from './time';

/**
 * Computes today's health score (0-100) from completed vs skipped reminders
 * plus gentle weighting toward daily water and movement goals.
 */
export function calculateHealthScore(
  stats: DailyStats,
  dayEvents: ReminderEvent[],
  settings: AppSettings
): number {
  const doneCount = dayEvents.filter((e) => e.action === 'done').length;
  const skippedCount = dayEvents.filter((e) => e.action === 'skipped').length;
  const totalDecisions = doneCount + skippedCount;

  // Base adherence score from completed vs skipped reminders
  const adherence =
    totalDecisions > 0 ? (doneCount / totalDecisions) * 100 : 80;

  // Goal progress component (caps cleanly at 100)
  const waterRatio = Math.min(1, stats.waterCount / Math.max(1, settings.dailyGoals.water));
  const standRatio = Math.min(1, stats.standCount / Math.max(1, settings.dailyGoals.stand));
  const eyeRatio = Math.min(1, stats.eyeBreakCount / Math.max(1, settings.dailyGoals.eye));
  const goalScore = (waterRatio * 0.4 + standRatio * 0.35 + eyeRatio * 0.25) * 100;

  // Screen limit soft penalty if exceeded
  const limitSeconds = settings.dailyScreenLimitHours * 3600;
  const overLimitPenalty =
    settings.screenLimitEnabled && stats.activeSeconds > limitSeconds
      ? Math.min(15, Math.round(((stats.activeSeconds - limitSeconds) / 3600) * 8))
      : 0;

  const blended =
    totalDecisions > 0 ? adherence * 0.65 + goalScore * 0.35 : goalScore * 0.6 + 40;

  return Math.max(0, Math.min(100, Math.round(blended - overLimitPenalty)));
}

/**
 * Calculates longest continuous active sitting streak in seconds for a given day's sessions.
 */
export function calculateLongestActiveStreak(sessions: Session[]): number {
  const sorted = [...sessions].sort((a, b) => a.startTs - b.startTs);
  let longest = 0;
  let current = 0;
  let lastEnd = 0;

  for (const s of sorted) {
    if (s.type === 'active') {
      const gap = lastEnd > 0 ? s.startTs - lastEnd : 0;
      if (current > 0 && gap <= 60_000) {
        current += Math.max(0, (s.endTs - s.startTs) / 1000);
      } else {
        current = Math.max(0, (s.endTs - s.startTs) / 1000);
      }
      lastEnd = s.endTs;
      if (current > longest) longest = current;
    } else if (s.type === 'break' || s.type === 'idle') {
      if (s.endTs - s.startTs >= 30_000) {
        current = 0;
        lastEnd = 0;
      }
    }
  }

  return Math.round(longest);
}

/**
 * Calculates consecutive-day streak meeting a daily goal threshold.
 * If today has not reached the goal yet, checks starting from yesterday so streaks don't vanish at 9 AM.
 */
export function calculateStreak(
  dailyStats: Record<string, DailyStats>,
  predicate: (stats: DailyStats) => boolean,
  todayKey: string = getLocalDateKey()
): number {
  let cursor = todayKey;
  const todayStats = dailyStats[cursor];
  if (!todayStats || !predicate(todayStats)) {
    cursor = shiftDateKey(todayKey, -1);
  }

  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const entry = dailyStats[cursor];
    if (entry && predicate(entry)) {
      streak++;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Evaluates simple achievements/badges from history data.
 */
export function evaluateBadges(
  dailyStats: Record<string, DailyStats>,
  sessions: Session[],
  settings: AppSettings
): BadgeInfo[] {
  const waterStreak = calculateStreak(
    dailyStats,
    (s) => s.waterCount >= settings.dailyGoals.water
  );
  const standStreak = calculateStreak(
    dailyStats,
    (s) => s.standCount >= settings.dailyGoals.stand
  );
  const totalEyeBreaks = Object.values(dailyStats).reduce(
    (sum, s) => sum + s.eyeBreakCount,
    0
  );
  const totalWater = Object.values(dailyStats).reduce(
    (sum, s) => sum + s.waterCount,
    0
  );
  const highScoreDays = Object.values(dailyStats).filter((s) => s.score >= 85).length;

  // Early bird: any active session started before 8:00 AM
  const earlyBird = sessions.some((s) => {
    if (s.type !== 'active') return false;
    return new Date(s.startTs).getHours() < 8;
  });

  return [
    {
      id: 'water_streak_7',
      unlocked: waterStreak >= 7,
      progress: Math.min(7, waterStreak),
      target: 7,
    },
    {
      id: 'stand_streak_5',
      unlocked: standStreak >= 5,
      progress: Math.min(5, standStreak),
      target: 5,
    },
    {
      id: 'early_bird',
      unlocked: earlyBird,
      progress: earlyBird ? 1 : 0,
      target: 1,
    },
    {
      id: 'eye_saver',
      unlocked: totalEyeBreaks >= 25,
      progress: Math.min(25, totalEyeBreaks),
      target: 25,
    },
    {
      id: 'hydration_hero',
      unlocked: totalWater >= 50,
      progress: Math.min(50, totalWater),
      target: 50,
    },
    {
      id: 'consistent_balance',
      unlocked: highScoreDays >= 5,
      progress: Math.min(5, highScoreDays),
      target: 5,
    },
  ];
}

export interface WeeklyInsights {
  thisWeekActiveHours: number;
  lastWeekActiveHours: number;
  activeChangePercent: number | null;
  thisWeekAvgWater: number;
  thisWeekAvgStands: number;
  thisWeekAvgScore: number;
  hasComparison: boolean;
}

/**
 * Generates plain-language metrics comparing the last 7 days to the prior 7 days.
 */
export function computeWeeklyInsights(
  dailyStats: Record<string, DailyStats>,
  todayKey: string = getLocalDateKey()
): WeeklyInsights {
  const thisWeekDates = getLastNDates(7, todayKey);
  const lastWeekDates = getLastNDates(7, shiftDateKey(todayKey, -7));

  const sumField = (dates: string[], fn: (s: DailyStats) => number) =>
    dates.reduce((acc, d) => acc + (dailyStats[d] ? fn(dailyStats[d]) : 0), 0);

  const countDays = (dates: string[]) =>
    dates.filter((d) => dailyStats[d] && (dailyStats[d].activeSeconds > 0 || dailyStats[d].waterCount > 0)).length;

  const thisActiveSec = sumField(thisWeekDates, (s) => s.activeSeconds);
  const lastActiveSec = sumField(lastWeekDates, (s) => s.activeSeconds);
  const thisDays = Math.max(1, countDays(thisWeekDates));
  const lastDays = countDays(lastWeekDates);

  const activeChangePercent =
    lastDays > 0 && lastActiveSec > 0
      ? Math.round(((thisActiveSec - lastActiveSec) / lastActiveSec) * 100)
      : null;

  return {
    thisWeekActiveHours: Number((thisActiveSec / 3600).toFixed(1)),
    lastWeekActiveHours: Number((lastActiveSec / 3600).toFixed(1)),
    activeChangePercent,
    thisWeekAvgWater: Number((sumField(thisWeekDates, (s) => s.waterCount) / thisDays).toFixed(1)),
    thisWeekAvgStands: Number((sumField(thisWeekDates, (s) => s.standCount) / thisDays).toFixed(1)),
    thisWeekAvgScore: Math.round(sumField(thisWeekDates, (s) => s.score) / thisDays),
    hasComparison: lastDays >= 2 && lastActiveSec > 0,
  };
}
