import type { Language } from '../types';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

/**
 * Formats numbers using Bengali numerals when enabled and language is Bengali.
 */
export function formatDigits(
  value: string | number,
  lang: Language,
  useBengaliNumerals: boolean
): string {
  const str = String(value);
  if (lang !== 'bn' || !useBengaliNumerals) return str;
  return str.replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

/**
 * Returns local calendar date key YYYY-MM-DD for a given timestamp.
 */
export function getLocalDateKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns epoch ms for local start-of-day (00:00:00.000) of YYYY-MM-DD.
 */
export function getDayStartTs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

/**
 * Returns epoch ms for local end-of-day (next day 00:00:00.000) of YYYY-MM-DD.
 */
export function getDayEndTs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d + 1, 0, 0, 0, 0).getTime();
}

/**
 * Shifts a YYYY-MM-DD date key by deltaDays.
 */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays, 12, 0, 0, 0);
  return getLocalDateKey(dt.getTime());
}

/**
 * Returns array of YYYY-MM-DD strings ending on endDateKey.
 */
export function getLastNDates(n: number, endDateKey: string = getLocalDateKey()): string[] {
  const list: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    list.push(shiftDateKey(endDateKey, -i));
  }
  return list;
}

/**
 * Splits a [startTs, endTs] range across local midnight boundaries.
 */
export function splitRangeByMidnight(
  startTs: number,
  endTs: number
): Array<{ date: string; startTs: number; endTs: number }> {
  if (endTs <= startTs) return [];
  const segments: Array<{ date: string; startTs: number; endTs: number }> = [];
  let cursor = startTs;

  while (cursor < endTs) {
    const date = getLocalDateKey(cursor);
    const nextMidnight = getDayEndTs(date);
    const segEnd = Math.min(endTs, nextMidnight);
    if (segEnd > cursor) {
      segments.push({ date, startTs: cursor, endTs: segEnd });
    }
    cursor = nextMidnight;
  }

  return segments;
}

/**
 * Formats seconds as HH:MM:SS.
 */
export function formatHMS(
  totalSeconds: number,
  lang: Language = 'en',
  useBengaliNumerals = false
): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const raw = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return formatDigits(raw, lang, useBengaliNumerals);
}

/**
 * Formats seconds as compact MM:SS.
 */
export function formatMS(
  totalSeconds: number,
  lang: Language = 'en',
  useBengaliNumerals = false
): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const raw = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return formatDigits(raw, lang, useBengaliNumerals);
}

/**
 * Formats seconds as human-readable duration (e.g. "2h 14m" or "18m" or "45s").
 */
export function formatDurationShort(
  totalSeconds: number,
  lang: Language = 'en',
  useBengaliNumerals = false
): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (lang === 'bn') {
    if (hrs > 0) {
      return mins > 0
        ? `${formatDigits(hrs, lang, useBengaliNumerals)}ঘ ${formatDigits(mins, lang, useBengaliNumerals)}মি`
        : `${formatDigits(hrs, lang, useBengaliNumerals)}ঘ`;
    }
    if (mins > 0) {
      return `${formatDigits(mins, lang, useBengaliNumerals)}মি`;
    }
    return `${formatDigits(secs, lang, useBengaliNumerals)}সে`;
  }

  if (hrs > 0) {
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }
  if (mins > 0) {
    return `${mins}m`;
  }
  return `${secs}s`;
}

/**
 * Formats seconds in a calm long form matching Digital Wellbeing views
 * (e.g. "4 hr, 27 min", "30 minutes", "45 seconds").
 */
export function formatDurationLong(
  totalSeconds: number,
  lang: Language = 'en',
  useBengaliNumerals = false
): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (lang === 'bn') {
    if (hrs > 0) {
      const hPart = `${formatDigits(hrs, lang, useBengaliNumerals)} ঘণ্টা`;
      return mins > 0
        ? `${hPart}, ${formatDigits(mins, lang, useBengaliNumerals)} মিনিট`
        : hPart;
    }
    if (mins > 0) {
      return `${formatDigits(mins, lang, useBengaliNumerals)} মিনিট`;
    }
    return `${formatDigits(secs, lang, useBengaliNumerals)} সেকেন্ড`;
  }

  if (hrs > 0) {
    return mins > 0 ? `${hrs} hr, ${mins} min` : `${hrs} hr`;
  }
  if (mins > 0) {
    return mins === 1 ? '1 minute' : `${mins} minutes`;
  }
  if (secs === 0) return '0 min';
  return `${secs} sec`;
}

/**
 * Formats seconds with second-level precision (e.g. "1h 12m 04s", "4m 18s", "23s").
 */
export function formatDurationPrecise(
  totalSeconds: number,
  lang: Language = 'en',
  useBengaliNumerals = false
): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (lang === 'bn') {
    const parts: string[] = [];
    if (hrs > 0) parts.push(`${formatDigits(hrs, lang, useBengaliNumerals)}ঘ`);
    if (mins > 0 || hrs > 0) parts.push(`${formatDigits(mins, lang, useBengaliNumerals)}মি`);
    parts.push(`${formatDigits(secs, lang, useBengaliNumerals)}সে`);
    return parts.join(' ');
  }

  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs}h`);
  if (mins > 0 || hrs > 0) parts.push(`${mins}m`);
  parts.push(`${secs}s`);
  return parts.join(' ');
}

/**
 * Formats a timestamp as local clock time (e.g. "09:45 AM").
 */
export function formatClockTime(
  ts: number,
  lang: Language = 'en',
  useBengaliNumerals = false
): string {
  const d = new Date(ts);
  const formatted = d.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return lang === 'bn' && !useBengaliNumerals
    ? formatted.replace(/[০-৯]/g, (ch) => String(BENGALI_DIGITS.indexOf(ch)))
    : formatted;
}

/**
 * Formats a timestamp as local clock time including seconds (e.g. "09:45:12 AM").
 */
export function formatClockTimeWithSeconds(
  ts: number,
  lang: Language = 'en',
  useBengaliNumerals = false
): string {
  const d = new Date(ts);
  const formatted = d.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return lang === 'bn' && !useBengaliNumerals
    ? formatted.replace(/[০-৯]/g, (ch) => String(BENGALI_DIGITS.indexOf(ch)))
    : formatted;
}

/**
 * Formats a YYYY-MM-DD key as a friendly localized date.
 */
export function formatFriendlyDate(
  dateKey: string,
  lang: Language = 'en',
  useBengaliNumerals = false,
  options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }
): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  const raw = dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', options);
  if (lang === 'bn' && !useBengaliNumerals) {
    return raw.replace(/[০-৯]/g, (ch) => String(BENGALI_DIGITS.indexOf(ch)));
  }
  return raw;
}

/**
 * Parses "HH:mm" into minutes since midnight.
 */
export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Checks whether a timestamp falls within configured working hours and optional active weekdays (0=Sun..6=Sat).
 * Handles overnight ranges (e.g. 22:00 - 06:00) cleanly.
 */
export function isWithinWorkingHours(
  ts: number,
  start: string,
  end: string,
  days?: number[]
): boolean {
  const d = new Date(ts);
  if (Array.isArray(days) && days.length > 0 && !days.includes(d.getDay())) {
    return false;
  }
  const nowMin = d.getHours() * 60 + d.getMinutes();
  const startMin = parseTimeToMinutes(start);
  const endMin = parseTimeToMinutes(end);

  if (startMin === endMin) return true;
  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  return nowMin >= startMin || nowMin < endMin;
}

/**
 * Checks whether a timestamp falls within a local HH:mm–HH:mm window (supports midnight wraparound).
 */
export function isWithinTimeWindow(ts: number, startHHMM: string, endHHMM: string): boolean {
  return isWithinWorkingHours(ts, startHHMM, endHHMM);
}

/**
 * Returns epoch ms for tomorrow at 00:00:00 local time.
 */
export function getTomorrowStartTs(now: number = Date.now()): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0).getTime();
}
