import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Hand,
  Maximize2,
  MousePointer2,
  Tag,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AppSettings, DailyStats, Session, SessionTag, SessionType } from '../types';
import { calculateLongestActiveStreak } from '../utils/health';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import { exportTimelineSelectionCsv, exportTimelineSelectionHtml } from '../utils/reports';
import {
  formatClockTime,
  formatClockTimeWithSeconds,
  formatDigits,
  formatDurationPrecise,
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
  sessionTags?: SessionTag[];
  onAddTag?: (input: { date: string; startTs: number; endTs: number; label: string }) => void;
  onDeleteTag?: (id: string) => void;
  onLoadDemo: () => void;
}

const DAY_MS = 86_400_000;
const MIN_VIEW_MS = 10_000; // Maximum zoom shows 10 seconds across the bar (1s tick precision)

// Candidate tick intervals from 3 hours all the way down to 1 second
const TICK_STEPS = [
  10_800_000, // 3h
  3_600_000,  // 1h
  1_800_000,  // 30m
  900_000,    // 15m
  300_000,    // 5m
  60_000,     // 1m
  30_000,     // 30s
  10_000,     // 10s
  5_000,      // 5s
  1_000,      // 1s
];

const ZOOM_PRESETS = [
  { id: '24h', labelEn: '24h', labelBn: '২৪ঘ', spanMs: DAY_MS },
  { id: '6h', labelEn: '6h', labelBn: '৬ঘ', spanMs: 6 * 3_600_000 },
  { id: '1h', labelEn: '1h', labelBn: '১ঘ', spanMs: 3_600_000 },
  { id: '10m', labelEn: '10m', labelBn: '১০মি', spanMs: 10 * 60_000 },
  { id: '1m', labelEn: '1m', labelBn: '১মি', spanMs: 60_000 },
  { id: '10s', labelEn: '10s', labelBn: '১০সে', spanMs: 10_000 },
] as const;

function clampWindow(startMs: number, endMs: number): [number, number] {
  const span = Math.max(MIN_VIEW_MS, Math.min(DAY_MS, endMs - startMs));
  let s = startMs;
  if (s < 0) s = 0;
  if (s + span > DAY_MS) s = DAY_MS - span;
  return [s, s + span];
}

function formatTickLabel(
  offsetMs: number,
  stepMs: number,
  lang: AppSettings['language'],
  bn: boolean
): string {
  const totalSec = Math.round(offsetMs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  if (stepMs < 60_000) {
    return formatDigits(`${hh}:${mm}:${ss}`, lang, bn);
  }
  return formatDigits(`${hh}:${mm}`, lang, bn);
}

export function TimelinePage({
  settings,
  sessions,
  dailyStats,
  sessionTags = [],
  onAddTag,
  onDeleteTag,
  onLoadDemo,
}: TimelinePageProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].timeline;
  const todayKey = getLocalDateKey();

  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [filterType, setFilterType] = useState<'all' | SessionType>('all');
  const [hovered, setHovered] = useState<Session | null>(null);
  const [selectedBarId, setSelectedBarId] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState('');

  // Zoom viewport stored as offsets in ms relative to dayStart [0, DAY_MS]
  const [viewRange, setViewRange] = useState<[number, number]>([0, DAY_MS]);
  // Premiere Pro-style drag range selection stored as offsets in ms relative to dayStart
  const [selectionRange, setSelectionRange] = useState<[number, number] | null>(null);
  const [interactionMode, setInteractionMode] = useState<'select' | 'pan'>('select');
  const [cursorOffsetMs, setCursorOffsetMs] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragKind, setDragKind] = useState<'select' | 'pan' | 'resize-start' | 'resize-end' | null>(null);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLDivElement | null>(null);
  const justDraggedRef = useRef(false);
  const spaceHeldRef = useRef(false);
  const dragRef = useRef<{
    kind: 'select' | 'pan' | 'resize-start' | 'resize-end';
    pointerId: number;
    startX: number;
    anchorOffsetMs: number;
    fixedOffsetMs: number;
    initialStart: number;
    initialEnd: number;
    moved: boolean;
  } | null>(null);

  const [viewStart, viewEnd] = viewRange;
  const viewSpan = viewEnd - viewStart;
  const isZoomed = viewSpan < DAY_MS - 1;
  const zoomFactor = DAY_MS / viewSpan;

  const dayStart = getDayStartTs(selectedDate);

  // Reset zoom & selection cleanly when switching dates
  const handleChangeDate = useCallback((nextDate: string) => {
    setSelectedDate(nextDate);
    setViewRange([0, DAY_MS]);
    setSelectionRange(null);
    setSelectedBarId(null);
    setCursorOffsetMs(null);
  }, []);

  // Keyboard shortcuts: Escape clears selection, hold Space to temporarily pan
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setSelectionRange(null);
      } else if (e.code === 'Space' && isZoomed) {
        if (target?.tagName !== 'BUTTON' && target?.tagName !== 'A') {
          e.preventDefault();
        }
        spaceHeldRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceHeldRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isZoomed]);

  const daySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.date === selectedDate)
        .sort((a, b) => a.startTs - b.startTs),
    [sessions, selectedDate]
  );

  const dayTags = useMemo(
    () =>
      sessionTags
        .filter((tag) => tag.date === selectedDate)
        .sort((a, b) => a.startTs - b.startTs),
    [sessionTags, selectedDate]
  );

  const selectedBar = useMemo(
    () => (selectedBarId ? daySessions.find((s) => s.id === selectedBarId) ?? null : null),
    [daySessions, selectedBarId]
  );
  const activeInspect = hovered ?? selectedBar;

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

  // Pick cleanest tick interval for the current zoom span
  const tickStep = useMemo(() => {
    for (const step of TICK_STEPS) {
      const count = viewSpan / step;
      if (count >= 4 && count <= 10) return step;
    }
    return viewSpan > 10_800_000 ? 10_800_000 : 1_000;
  }, [viewSpan]);

  const ticks = useMemo(() => {
    const list: number[] = [];
    const firstTick = Math.ceil(viewStart / tickStep) * tickStep;
    for (let ms = firstTick; ms <= viewEnd + 1; ms += tickStep) {
      if (ms >= 0 && ms <= DAY_MS) list.push(ms);
    }
    return list;
  }, [viewStart, viewEnd, tickStep]);

  // Smooth zoom around an anchor offset (defaults to current viewport center)
  const zoomAround = useCallback(
    (newSpanMs: number, anchorOffsetMs?: number) => {
      setViewRange(([curStart, curEnd]) => {
        const curSpan = curEnd - curStart;
        const clampedSpan = Math.max(MIN_VIEW_MS, Math.min(DAY_MS, newSpanMs));
        const anchor =
          anchorOffsetMs !== undefined ? anchorOffsetMs : (curStart + curEnd) / 2;
        const ratio = curSpan > 0 ? (anchor - curStart) / curSpan : 0.5;
        const nextStart = anchor - ratio * clampedSpan;
        return clampWindow(nextStart, nextStart + clampedSpan);
      });
    },
    []
  );

  // Determine best center point when picking a zoom preset button
  const getPreferredAnchorOffset = useCallback((): number => {
    if (selectedBar) {
      return (selectedBar.startTs + selectedBar.endTs) / 2 - dayStart;
    }
    if (selectedDate === todayKey) {
      return Math.max(0, Math.min(DAY_MS, Date.now() - dayStart));
    }
    if (firstActivity !== null && lastActivity !== null) {
      return (firstActivity + lastActivity) / 2 - dayStart;
    }
    return DAY_MS / 2;
  }, [selectedBar, selectedDate, todayKey, dayStart, firstActivity, lastActivity]);

  const applyPresetSpan = useCallback(
    (spanMs: number) => {
      if (spanMs >= DAY_MS) {
        setViewRange([0, DAY_MS]);
        return;
      }
      const anchor = getPreferredAnchorOffset();
      const [s, e] = clampWindow(anchor - spanMs / 2, anchor + spanMs / 2);
      setViewRange([s, e]);
    },
    [getPreferredAnchorOffset]
  );

  const zoomToSelection = useCallback(() => {
    if (!selectionRange) return;
    const [selS, selE] = selectionRange;
    const dur = Math.max(2_000, selE - selS);
    const pad = Math.max(1_000, dur * 0.12);
    setViewRange(clampWindow(selS - pad, selE + pad));
  }, [selectionRange]);

  const zoomToSession = useCallback(
    (s: Session) => {
      setSelectedBarId(s.id);
      const dur = Math.max(2_000, s.endTs - s.startTs);
      const pad = Math.max(1_500, dur * 0.25);
      const targetStart = s.startTs - dayStart - pad;
      const targetEnd = s.endTs - dayStart + pad;
      setViewRange(clampWindow(targetStart, targetEnd));
    },
    [dayStart]
  );

  // Attach non-passive wheel listener so scrolling zooms smoothly without scrolling the page
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;

      // Shift+wheel or dominant horizontal wheel pans left/right when zoomed in
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        const delta = e.shiftKey ? e.deltaY : e.deltaX;
        if (delta === 0) return;
        e.preventDefault();
        setViewRange(([s, en]) => {
          const shift = (delta / rect.width) * (en - s) * 0.8;
          return clampWindow(s + shift, en + shift);
        });
        return;
      }

      if (e.deltaY === 0) return;
      e.preventDefault();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const factor = e.deltaY < 0 ? 0.72 : 1.38;
      setViewRange(([s, en]) => {
        const curSpan = en - s;
        const anchor = s + ratio * curSpan;
        const nextSpan = Math.max(MIN_VIEW_MS, Math.min(DAY_MS, curSpan * factor));
        const nextStart = anchor - ratio * nextSpan;
        return clampWindow(nextStart, nextStart + nextSpan);
      });
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const clientXToOffsetMs = useCallback(
    (clientX: number): number => {
      const el = trackRef.current;
      if (!el) return viewStart;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return viewStart;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return Math.max(0, Math.min(DAY_MS, Math.round((viewStart + ratio * viewSpan) / 1000) * 1000));
    },
    [viewStart, viewSpan]
  );

  // Pointer drag handlers: drag to select range (default), edge handles to resize, or pan
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const isMiddleMouse = e.pointerType === 'mouse' && e.button === 1;
    const isLeftButton = e.pointerType !== 'mouse' || e.button === 0;
    if (!isMiddleMouse && !isLeftButton) return;

    const shouldPan =
      isZoomed && (isMiddleMouse || spaceHeldRef.current || interactionMode === 'pan');

    if (isMiddleMouse) e.preventDefault();

    const offsetMs = clientXToOffsetMs(e.clientX);
    const kind: 'select' | 'pan' = shouldPan ? 'pan' : 'select';

    dragRef.current = {
      kind,
      pointerId: e.pointerId,
      startX: e.clientX,
      anchorOffsetMs: offsetMs,
      fixedOffsetMs: offsetMs,
      initialStart: viewStart,
      initialEnd: viewEnd,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setDragKind(kind);
  };

  const handleResizeHandleDown = (
    edge: 'start' | 'end',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!selectionRange) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const kind = edge === 'start' ? 'resize-start' : 'resize-end';
    const fixedOffsetMs = edge === 'start' ? selectionRange[1] : selectionRange[0];
    dragRef.current = {
      kind,
      pointerId: e.pointerId,
      startX: e.clientX,
      anchorOffsetMs: edge === 'start' ? selectionRange[0] : selectionRange[1],
      fixedOffsetMs,
      initialStart: viewStart,
      initialEnd: viewEnd,
      moved: true,
    };
    trackEl.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setDragKind(kind);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let liveOffsetMs = viewStart;
    if (rect.width > 0) {
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      liveOffsetMs = viewStart + ratio * viewSpan;
      setCursorOffsetMs(liveOffsetMs);
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 4) {
      drag.moved = true;
    }

    if (drag.kind === 'pan') {
      if (rect.width > 0 && drag.moved) {
        const span = drag.initialEnd - drag.initialStart;
        const offsetDelta = -(dx / rect.width) * span;
        setViewRange(clampWindow(drag.initialStart + offsetDelta, drag.initialEnd + offsetDelta));
      }
      return;
    }

    if (drag.kind === 'select') {
      if (!drag.moved) return;
      const currentMs = Math.max(0, Math.min(DAY_MS, Math.round(liveOffsetMs / 1000) * 1000));
      const a = Math.min(drag.anchorOffsetMs, currentMs);
      const b = Math.max(drag.anchorOffsetMs, currentMs);
      if (b - a >= 1000) {
        setSelectionRange([a, b]);
      } else {
        // Ensure visible sliver down to 1 second while dragging quickly
        setSelectionRange([a, Math.min(DAY_MS, a + 1000)]);
      }
      return;
    }

    if (drag.kind === 'resize-start' || drag.kind === 'resize-end') {
      const currentMs = Math.max(0, Math.min(DAY_MS, Math.round(liveOffsetMs / 1000) * 1000));
      const a = Math.min(drag.fixedOffsetMs, currentMs);
      const b = Math.max(drag.fixedOffsetMs, currentMs);
      if (b - a >= 1000) {
        setSelectionRange([a, b]);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    const wasMoved = drag.moved;
    const wasSelect = drag.kind === 'select';
    dragRef.current = null;
    setIsDragging(false);
    setDragKind(null);

    if (wasMoved) {
      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 0);
    } else if (wasSelect) {
      // Plain click on empty track clears any active selection
      const target = e.target as HTMLElement | null;
      const clickedBar = target?.closest('[data-session-bar="true"]');
      if (!clickedBar) {
        setSelectionRange(null);
      }
    }
  };

  const handlePointerLeave = () => {
    if (!isDragging) {
      setCursorOffsetMs(null);
    }
  };

  const handleMinimapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = minimapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const anchor = ratio * DAY_MS;
    setViewRange(clampWindow(anchor - viewSpan / 2, anchor + viewSpan / 2));
  };

  const visibleSessions = useMemo(() => {
    const rangeStartTs = dayStart + viewStart;
    const rangeEndTs = dayStart + viewEnd;
    return daySessions.filter((s) => s.endTs >= rangeStartTs && s.startTs <= rangeEndTs);
  }, [daySessions, dayStart, viewStart, viewEnd]);

  // Exact clipped breakdown for the Premiere Pro-style selection range
  const selectionStats = useMemo(() => {
    if (!selectionRange) return null;
    const [selStartOffset, selEndOffset] = selectionRange;
    const startTs = dayStart + selStartOffset;
    const endTs = dayStart + selEndOffset;
    const totalSec = Math.max(0, (endTs - startTs) / 1000);
    let activeSec = 0;
    let idleSec = 0;
    let breakSec = 0;
    let segmentCount = 0;

    for (const s of daySessions) {
      const oStart = Math.max(startTs, s.startTs);
      const oEnd = Math.min(endTs, s.endTs);
      if (oEnd > oStart) {
        const durSec = (oEnd - oStart) / 1000;
        segmentCount += 1;
        if (s.type === 'active') activeSec += durSec;
        else if (s.type === 'idle') idleSec += durSec;
        else breakSec += durSec;
      }
    }

    const accountedSec = activeSec + idleSec + breakSec;
    const offSec = Math.max(0, totalSec - accountedSec);
    const denom = Math.max(1, totalSec);

    return {
      startTs,
      endTs,
      totalSec,
      activeSec,
      idleSec,
      breakSec,
      offSec,
      segmentCount,
      activePct: Math.min(100, (activeSec / denom) * 100),
      idlePct: Math.min(100, (idleSec / denom) * 100),
      breakPct: Math.min(100, (breakSec / denom) * 100),
      offPct: Math.min(100, (offSec / denom) * 100),
    };
  }, [selectionRange, dayStart, daySessions]);

  const typeLabel = (type: SessionType) =>
    type === 'active' ? t.typeActive : type === 'idle' ? t.typeIdle : t.typeBreak;

  const typeColorClass = (type: SessionType) =>
    type === 'active'
      ? 'bg-[#008477] dark:bg-[#60E5C6]'
      : type === 'idle'
        ? 'bg-slate-400 dark:bg-[#A5BFBC]/45'
        : 'bg-lime-500 dark:bg-[#D5FA42]';

  const typeTextClass = (type: SessionType) =>
    type === 'active'
      ? 'text-[#008477] dark:text-[#60E5C6]'
      : type === 'idle'
        ? 'text-slate-600 dark:text-[#A5BFBC]'
        : 'text-lime-700 dark:text-[#D5FA42]';

  const zoomReadout =
    zoomFactor >= 10
      ? `${formatDigits(Math.round(zoomFactor), lang, bn)}×`
      : `${formatDigits(zoomFactor.toFixed(1).replace(/\.0$/, ''), lang, bn)}×`;

  const showSecondsInHeader = viewSpan <= 10 * 60_000;
  const cursorLeftPct =
    cursorOffsetMs !== null && cursorOffsetMs >= viewStart && cursorOffsetMs <= viewEnd
      ? ((cursorOffsetMs - viewStart) / viewSpan) * 100
      : null;

  return (
    <div className="space-y-6">
      {/* Header + Date Picker */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleChangeDate(shiftDateKey(selectedDate, -1))}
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
              if (e.target.value) handleChangeDate(e.target.value);
            }}
            aria-label={formatFriendlyDate(selectedDate, lang, bn)}
            className="font-mono-num h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            disabled={selectedDate >= todayKey}
            onClick={() => handleChangeDate(shiftDateKey(selectedDate, 1))}
            aria-label={t.nextDay}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => handleChangeDate(todayKey)}
              className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t.today}
            </button>
          )}
        </div>
      </div>

      {/* Zoomable 24-Hour-to-Second Timeline */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        {/* Legend + Limit status */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#008477] dark:bg-[#60E5C6]" />
              {t.legendActive}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-400 dark:bg-[#A5BFBC]/45" />
              {t.legendIdle}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-lime-500 dark:bg-[#D5FA42]" />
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

        {/* Zoom & Interaction Mode Toolbar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 dark:border-slate-800/80 dark:bg-slate-900/55">
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            {/* Select / Pan Toggle */}
            <div className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setInteractionMode('select')}
                title={t.modeSelect}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  interactionMode === 'select'
                    ? 'bg-[#D5FA42] text-[#0B1919]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
                }`}
              >
                <MousePointer2 className={`h-3 w-3 ${interactionMode === 'select' ? 'text-[#0B1919]' : 'text-[#6F8D00] dark:text-[#D5FA42]'}`} />
                <span>{t.modeSelect}</span>
              </button>
              <button
                type="button"
                onClick={() => setInteractionMode('pan')}
                disabled={!isZoomed}
                title={t.modePan}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                  interactionMode === 'pan' && isZoomed
                    ? 'bg-[#D5FA42] text-[#0B1919]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
                }`}
              >
                <Hand className={`h-3 w-3 ${interactionMode === 'pan' && isZoomed ? 'text-[#0B1919]' : ''}`} />
                <span>{t.modePan}</span>
              </button>
            </div>

            <div className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {ZOOM_PRESETS.map((preset) => {
                const active = Math.abs(viewSpan - preset.spanMs) / preset.spanMs < 0.08;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPresetSpan(preset.spanMs)}
                    className={`font-mono-num whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#D5FA42] text-[#0B1919] shadow-xs'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]'
                    }`}
                  >
                    {lang === 'bn' ? preset.labelBn : preset.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono-num mr-1 hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:inline">
              {showSecondsInHeader
                ? `${formatClockTimeWithSeconds(dayStart + viewStart, lang, bn)} – ${formatClockTimeWithSeconds(dayStart + viewEnd, lang, bn)}`
                : `${formatTickLabel(viewStart, 60_000, lang, bn)} – ${formatTickLabel(viewEnd, 60_000, lang, bn)}`}
            </span>
            <span className="font-mono-num rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700">
              {zoomReadout}
            </span>
            <button
              type="button"
              onClick={() => zoomAround(viewSpan * 1.6)}
              disabled={!isZoomed}
              aria-label={t.zoomOut}
              title={t.zoomOut}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => zoomAround(viewSpan / 1.8)}
              disabled={viewSpan <= MIN_VIEW_MS + 1}
              aria-label={t.zoomIn}
              title={t.zoomIn}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            {isZoomed && (
              <button
                type="button"
                onClick={() => setViewRange([0, DAY_MS])}
                aria-label={t.resetZoom}
                title={t.resetZoom}
                className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Maximize2 className="h-3 w-3" />
                <span className="hidden sm:inline">{t.resetZoom}</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Interactive Zoomable Track */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className={`relative h-[72px] w-full touch-none select-none overflow-hidden rounded-xl border border-slate-200 bg-slate-50 timeline-off-pattern dark:border-slate-800 dark:bg-slate-900/60 sm:h-16 ${
            dragKind === 'resize-start' || dragKind === 'resize-end'
              ? 'cursor-ew-resize'
              : interactionMode === 'pan' && isZoomed
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-crosshair'
          }`}
        >
          {/* Adaptive Vertical Tick Guides */}
          {ticks.map((ms) => {
            const leftPct = ((ms - viewStart) / viewSpan) * 100;
            if (leftPct < 0 || leftPct > 100) return null;
            return (
              <div
                key={ms}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 top-0 w-px bg-slate-200/80 dark:bg-slate-800"
                style={{ left: `${leftPct}%` }}
              />
            );
          })}

          {/* Saved Range Tag Pins along the top edge of the track */}
          {dayTags.map((tag) => {
            const sOff = tag.startTs - dayStart;
            const eOff = tag.endTs - dayStart;
            if (eOff < viewStart || sOff > viewEnd) return null;
            const visS = Math.max(viewStart, sOff);
            const visE = Math.min(viewEnd, eOff);
            const leftPct = ((visS - viewStart) / viewSpan) * 100;
            const widthPct = Math.max(0.5, ((visE - visS) / viewSpan) * 100);
            return (
              <div
                key={tag.id}
                title={`${tag.label} (${formatClockTimeWithSeconds(tag.startTs, lang, bn)} – ${formatClockTimeWithSeconds(tag.endTs, lang, bn)})`}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className="pointer-events-none absolute top-0 z-10 h-1.5 rounded-b bg-violet-500/85 dark:bg-violet-400/85"
              />
            );
          })}

          {/* Visible Session Bars */}
          {visibleSessions.map((s) => {
            const startOffset = s.startTs - dayStart;
            const endOffset = s.endTs - dayStart;
            const clampedStart = Math.max(viewStart, startOffset);
            const clampedEnd = Math.min(viewEnd, endOffset);
            const leftPct = ((clampedStart - viewStart) / viewSpan) * 100;
            const rawWidthPct = ((clampedEnd - clampedStart) / viewSpan) * 100;
            const widthPct = Math.max(0.28, Math.min(100 - leftPct, rawWidthPct));
            return (
              <div
                key={s.id}
                data-session-bar="true"
                role="button"
                tabIndex={0}
                onMouseEnter={() => {
                  if (!isDragging) setHovered(s);
                }}
                onMouseLeave={() => setHovered(null)}
                onClick={() => {
                  if (justDraggedRef.current) return;
                  setSelectedBarId((prev) => (prev === s.id ? null : s.id));
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  zoomToSession(s);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedBarId((prev) => (prev === s.id ? null : s.id));
                  }
                }}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className={`absolute bottom-2 top-2 rounded-[4px] transition-opacity duration-150 hover:opacity-90 ${
                  selectedBarId === s.id ? 'ring-2 ring-slate-900/70 dark:ring-white/85' : ''
                } ${typeColorClass(s.type)}`}
                title={`${typeLabel(s.type)}: ${formatClockTimeWithSeconds(s.startTs, lang, bn)} – ${formatClockTimeWithSeconds(s.endTs, lang, bn)}`}
              />
            );
          })}

          {/* Premiere Pro-Style Selection Overlay with Draggable Edge Handles */}
          {selectionRange &&
            (() => {
              const [selStart, selEnd] = selectionRange;
              if (selEnd < viewStart || selStart > viewEnd) return null;
              const visStart = Math.max(viewStart, selStart);
              const visEnd = Math.min(viewEnd, selEnd);
              const leftPct = ((visStart - viewStart) / viewSpan) * 100;
              const widthPct = Math.max(0.4, ((visEnd - visStart) / viewSpan) * 100);
              const startVisible = selStart >= viewStart && selStart <= viewEnd;
              const endVisible = selEnd >= viewStart && selEnd <= viewEnd;
              return (
                <>
                  {/* Subtle dim outside selected region */}
                  {leftPct > 0 && (
                    <div
                      aria-hidden="true"
                      style={{ left: 0, width: `${leftPct}%` }}
                      className="pointer-events-none absolute bottom-0 top-0 z-10 bg-slate-900/12 dark:bg-black/35"
                    />
                  )}
                  {leftPct + widthPct < 100 && (
                    <div
                      aria-hidden="true"
                      style={{ left: `${leftPct + widthPct}%`, right: 0 }}
                      className="pointer-events-none absolute bottom-0 top-0 z-10 bg-slate-900/12 dark:bg-black/35"
                    />
                  )}
                  {/* Highlighted Selection Band */}
                  <div
                    aria-hidden="true"
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className="pointer-events-none absolute bottom-0 top-0 z-20 border-y-2 border-[#9DC211] bg-[#D5FA42]/18 dark:border-[#D5FA42] dark:bg-[#D5FA42]/16"
                  />
                  {/* Left Resize Handle */}
                  {startVisible && (
                    <div
                      onPointerDown={(e) => handleResizeHandleDown('start', e)}
                      style={{ left: `${leftPct}%` }}
                      className="group absolute bottom-0 top-0 z-30 flex w-3 -translate-x-1/2 cursor-ew-resize items-center justify-center"
                    >
                      <span className="h-full w-0.5 bg-[#9DC211] dark:bg-[#D5FA42]" />
                      <span className="pointer-events-none absolute h-5 w-1.5 rounded-full bg-[#9DC211] shadow-sm ring-1 ring-white/80 dark:bg-[#D5FA42] dark:ring-[#0B1919]/70" />
                    </div>
                  )}
                  {/* Right Resize Handle */}
                  {endVisible && (
                    <div
                      onPointerDown={(e) => handleResizeHandleDown('end', e)}
                      style={{ left: `${leftPct + widthPct}%` }}
                      className="group absolute bottom-0 top-0 z-30 flex w-3 -translate-x-1/2 cursor-ew-resize items-center justify-center"
                    >
                      <span className="h-full w-0.5 bg-[#9DC211] dark:bg-[#D5FA42]" />
                      <span className="pointer-events-none absolute h-5 w-1.5 rounded-full bg-[#9DC211] shadow-sm ring-1 ring-white/80 dark:bg-[#D5FA42] dark:ring-[#0B1919]/70" />
                    </div>
                  )}
                </>
              );
            })()}

          {/* Live current-time marker when viewing today */}
          {selectedDate === todayKey &&
            (() => {
              const nowOffset = Date.now() - dayStart;
              if (nowOffset < viewStart || nowOffset > viewEnd) return null;
              const leftPct = ((nowOffset - viewStart) / viewSpan) * 100;
              return (
                <div
                  aria-hidden="true"
                  style={{ left: `${leftPct}%` }}
                  className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-[#9DC211] dark:bg-[#D5FA42]"
                />
              );
            })()}

          {/* Exact-Second Cursor Playhead Hairline */}
          {cursorLeftPct !== null && (
            <div
              aria-hidden="true"
              style={{ left: `${cursorLeftPct}%` }}
              className="pointer-events-none absolute bottom-0 top-0 z-20 w-px bg-slate-900/65 dark:bg-white/70"
            />
          )}
        </div>

        {/* Adaptive Tick Labels (3h → 1h → 30m → 15m → 5m → 1m → 30s → 10s → 5s → 1s) */}
        <div className="relative mt-2 h-4 w-full font-mono-num text-[10px] text-slate-400 dark:text-slate-500 sm:text-[11px]">
          {ticks.map((ms) => {
            const leftPct = ((ms - viewStart) / viewSpan) * 100;
            if (leftPct < 2 || leftPct > 98) return null;
            return (
              <span
                key={ms}
                style={{ left: `${leftPct}%` }}
                className="absolute -translate-x-1/2 whitespace-nowrap"
              >
                {formatTickLabel(ms, tickStep, lang, bn)}
              </span>
            );
          })}
          {/* Live exact-second cursor timestamp chip */}
          {cursorOffsetMs !== null && cursorLeftPct !== null && (
            <span
              style={{
                left: `${Math.max(8, Math.min(92, cursorLeftPct))}%`,
              }}
              className="absolute -top-0.5 z-20 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm dark:bg-teal-400 dark:text-slate-950"
            >
              {formatClockTimeWithSeconds(dayStart + cursorOffsetMs, lang, bn)}
            </span>
          )}
        </div>

        {/* Full-Day Minimap Navigator (shown only when zoomed in) */}
        {isZoomed && (
          <div className="mt-3">
            <div
              ref={minimapRef}
              onClick={handleMinimapClick}
              title={t.resetZoom}
              className="relative h-3 w-full cursor-pointer overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
            >
              {daySessions.map((s) => {
                const l = Math.max(0, Math.min(100, ((s.startTs - dayStart) / DAY_MS) * 100));
                const w = Math.max(0.3, Math.min(100 - l, ((s.endTs - s.startTs) / DAY_MS) * 100));
                return (
                  <span
                    key={s.id}
                    style={{ left: `${l}%`, width: `${w}%` }}
                    className={`absolute bottom-0 top-0 opacity-75 ${typeColorClass(s.type)}`}
                  />
                );
              })}
              {/* Selection Range Indicator inside Minimap */}
              {selectionRange && (
                <div
                  style={{
                    left: `${(selectionRange[0] / DAY_MS) * 100}%`,
                    width: `${Math.max(0.8, ((selectionRange[1] - selectionRange[0]) / DAY_MS) * 100)}%`,
                  }}
                  className="pointer-events-none absolute bottom-0 top-0 bg-[#D5FA42]/45"
                />
              )}
              {/* Current Zoom Window Highlight */}
              <div
                style={{
                  left: `${(viewStart / DAY_MS) * 100}%`,
                  width: `${Math.max(1.2, (viewSpan / DAY_MS) * 100)}%`,
                }}
                className="pointer-events-none absolute bottom-0 top-0 rounded-full border border-[#9DC211] bg-[#D5FA42]/18 dark:border-[#D5FA42] dark:bg-[#D5FA42]/20"
              />
            </div>
          </div>
        )}

        {/* Hover / Tap readout strip with exact second timestamps */}
        <div className="mt-3 min-h-[20px] text-xs text-slate-600 dark:text-slate-300">
          {activeInspect ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className={`font-semibold ${typeTextClass(activeInspect.type)}`}>
                {typeLabel(activeInspect.type)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {formatClockTimeWithSeconds(activeInspect.startTs, lang, bn)} –{' '}
                {formatClockTimeWithSeconds(activeInspect.endTs, lang, bn)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num font-medium text-slate-800 dark:text-slate-100">
                {formatDurationPrecise((activeInspect.endTs - activeInspect.startTs) / 1000, lang, bn)}
              </span>
              <button
                type="button"
                onClick={() => zoomToSession(activeInspect)}
                className="ml-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#6F8D00] hover:bg-[#D5FA42]/15 dark:text-[#D5FA42] dark:hover:bg-[#D5FA42]/12"
              >
                {t.jumpToSession}
              </button>
            </span>
          ) : (
            <span className="flex flex-wrap items-center justify-between gap-2 text-slate-400 dark:text-slate-500">
              <span>
                {formatFriendlyDate(selectedDate, lang, bn, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
              <span className="text-[11px]">{t.zoomHint}</span>
            </span>
          )}
        </div>
      </section>

      {/* Drag-Selection Range Breakdown Panel */}
      {selectionStats && (
        <section className="surface-card rounded-2xl border-2 border-[#9DC211]/55 bg-white p-5 dark:border-[#D5FA42]/45 dark:bg-[#142B2A] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6F8D00] dark:text-[#D5FA42]">
                {t.selectionTitle}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-base font-semibold text-slate-900 dark:text-slate-50 sm:text-lg">
                  {formatClockTimeWithSeconds(selectionStats.startTs, lang, bn)} –{' '}
                  {formatClockTimeWithSeconds(selectionStats.endTs, lang, bn)}
                </span>
                <span className="font-mono-num rounded-md bg-[#D5FA42]/18 px-2 py-0.5 text-xs font-semibold text-[#0B1919] dark:bg-[#D5FA42]/16 dark:text-[#D5FA42]">
                  {interpolate(t.selectionMinutes, {
                    m: formatDigits(
                      selectionStats.totalSec >= 60
                        ? (selectionStats.totalSec / 60).toFixed(1).replace(/\.0$/, '')
                        : (selectionStats.totalSec / 60).toFixed(2),
                      lang,
                      bn
                    ),
                  })}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ·{' '}
                  {interpolate(t.selectionSegments, {
                    n: formatDigits(selectionStats.segmentCount, lang, bn),
                  })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={zoomToSelection}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200 dark:hover:bg-teal-900/50"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                <span>{t.selectionZoomBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectionRange(null)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
                <span>{t.selectionClearBtn}</span>
              </button>
            </div>
          </div>

          {/* 4 Breakdown Cards */}
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.selectionTotal}
              </p>
              <p className="font-mono-num mt-1.5 text-lg font-semibold text-slate-900 dark:text-slate-50">
                {formatDurationPrecise(selectionStats.totalSec, lang, bn)}
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {interpolate(t.selectionMinutes, {
                  m: formatDigits(
                    selectionStats.totalSec >= 60
                      ? (selectionStats.totalSec / 60).toFixed(1).replace(/\.0$/, '')
                      : (selectionStats.totalSec / 60).toFixed(2),
                    lang,
                    bn
                  ),
                })}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/55 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/25">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  {t.legendActive}
                </span>
                <span className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatDigits(Math.round(selectionStats.activePct), lang, bn)}%
                </span>
              </div>
              <p className="font-mono-num mt-1.5 text-lg font-semibold text-emerald-800 dark:text-emerald-300">
                {formatDurationPrecise(selectionStats.activeSec, lang, bn)}
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                {interpolate(t.selectionMinutes, {
                  m: formatDigits((selectionStats.activeSec / 60).toFixed(1).replace(/\.0$/, ''), lang, bn),
                })}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-100/65 p-3.5 dark:border-slate-700/70 dark:bg-slate-800/45">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-400" />
                  {t.legendIdle}
                </span>
                <span className="font-mono-num font-semibold text-slate-600 dark:text-slate-300">
                  {formatDigits(Math.round(selectionStats.idlePct), lang, bn)}%
                </span>
              </div>
              <p className="font-mono-num mt-1.5 text-lg font-semibold text-slate-800 dark:text-slate-100">
                {formatDurationPrecise(selectionStats.idleSec, lang, bn)}
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {interpolate(t.selectionMinutes, {
                  m: formatDigits((selectionStats.idleSec / 60).toFixed(1).replace(/\.0$/, ''), lang, bn),
                })}
              </p>
            </div>

            <div className="rounded-xl border border-lime-300/70 bg-lime-50/55 p-3.5 dark:border-[#D5FA42]/30 dark:bg-[#D5FA42]/10">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-lime-800 dark:text-[#D5FA42]">
                  <span className="h-2 w-2 rounded-full bg-lime-500 dark:bg-[#D5FA42]" />
                  {t.legendBreak}
                </span>
                <span className="font-mono-num font-semibold text-lime-700 dark:text-[#D5FA42]">
                  {formatDigits(Math.round(selectionStats.breakPct), lang, bn)}%
                </span>
              </div>
              <p className="font-mono-num mt-1.5 text-lg font-semibold text-lime-800 dark:text-[#D5FA42]">
                {formatDurationPrecise(selectionStats.breakSec, lang, bn)}
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] text-lime-700/80 dark:text-[#A5BFBC]">
                {interpolate(t.selectionMinutes, {
                  m: formatDigits((selectionStats.breakSec / 60).toFixed(1).replace(/\.0$/, ''), lang, bn),
                })}
              </p>
            </div>
          </div>

          {/* Proportional Distribution Strip */}
          <div className="mt-3.5">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 timeline-off-pattern dark:bg-[#0B1919]">
              {selectionStats.activePct > 0 && (
                <div
                  style={{ width: `${selectionStats.activePct}%` }}
                  className="bg-[#008477] dark:bg-[#60E5C6]"
                />
              )}
              {selectionStats.idlePct > 0 && (
                <div
                  style={{ width: `${selectionStats.idlePct}%` }}
                  className="bg-slate-400 dark:bg-[#A5BFBC]/45"
                />
              )}
              {selectionStats.breakPct > 0 && (
                <div
                  style={{ width: `${selectionStats.breakPct}%` }}
                  className="bg-lime-500 dark:bg-[#D5FA42]"
                />
              )}
            </div>
            {selectionStats.offSec >= 1 && (
              <p className="font-mono-num mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t.selectionOff}: {formatDurationPrecise(selectionStats.offSec, lang, bn)} (
                {formatDigits(Math.round(selectionStats.offPct), lang, bn)}%)
              </p>
            )}
          </div>

          {/* Save Range Tag / Note + Export Selection Report */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800/80">
            {onAddTag && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const label = tagDraft.trim();
                  if (!label) return;
                  onAddTag({
                    date: selectedDate,
                    startTs: selectionStats.startTs,
                    endTs: selectionStats.endTs,
                    label,
                  });
                  setTagDraft('');
                }}
                className="flex min-w-[240px] flex-1 items-center gap-2"
              >
                <Tag className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
                <input
                  type="text"
                  maxLength={80}
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  placeholder={t.tagPlaceholder}
                  className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={!tagDraft.trim()}
                  className="h-8 whitespace-nowrap rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-40 dark:bg-violet-500 dark:text-slate-950"
                >
                  {t.saveTagBtn}
                </button>
              </form>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.exportLabel}:
              </span>
              <button
                type="button"
                onClick={() => {
                  const matchingTags = dayTags.filter(
                    (tag) =>
                      tag.endTs >= selectionStats.startTs &&
                      tag.startTs <= selectionStats.endTs
                  );
                  exportTimelineSelectionCsv({
                    dateKey: selectedDate,
                    startTs: selectionStats.startTs,
                    endTs: selectionStats.endTs,
                    totalSec: selectionStats.totalSec,
                    activeSec: selectionStats.activeSec,
                    idleSec: selectionStats.idleSec,
                    breakSec: selectionStats.breakSec,
                    offSec: selectionStats.offSec,
                    matchingTags,
                    lang,
                    useBengaliNumerals: bn,
                  });
                }}
                className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Download className="h-3 w-3" />
                <span>{t.exportSelectionCsv}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const matchingTags = dayTags.filter(
                    (tag) =>
                      tag.endTs >= selectionStats.startTs &&
                      tag.startTs <= selectionStats.endTs
                  );
                  exportTimelineSelectionHtml({
                    dateKey: selectedDate,
                    startTs: selectionStats.startTs,
                    endTs: selectionStats.endTs,
                    totalSec: selectionStats.totalSec,
                    activeSec: selectionStats.activeSec,
                    idleSec: selectionStats.idleSec,
                    breakSec: selectionStats.breakSec,
                    offSec: selectionStats.offSec,
                    matchingTags,
                    lang,
                    useBengaliNumerals: bn,
                  });
                }}
                className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <FileText className="h-3 w-3" />
                <span>{t.exportSelectionHtml}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Saved Range Tags / Notes for Selected Day */}
      {dayTags.length > 0 && (
        <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95">
          <div className="mb-3 flex items-center gap-2">
            <Tag className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.savedTagsTitle}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {dayTags.map((tag) => {
              const sOff = Math.max(0, tag.startTs - dayStart);
              const eOff = Math.min(DAY_MS, tag.endTs - dayStart);
              const durSec = Math.max(0, (tag.endTs - tag.startTs) / 1000);
              return (
                <div
                  key={tag.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200/80 bg-violet-50/70 px-3 py-1.5 text-xs dark:border-violet-900/60 dark:bg-violet-950/30"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectionRange([sOff, eOff]);
                      const pad = Math.max(1_000, (eOff - sOff) * 0.15);
                      setViewRange(clampWindow(sOff - pad, eOff + pad));
                    }}
                    className="flex flex-wrap items-center gap-1.5 text-left font-medium text-violet-900 hover:underline dark:text-violet-200"
                  >
                    <span className="font-semibold">{tag.label}</span>
                    <span className="font-mono-num text-[11px] text-violet-700/80 dark:text-violet-300/80">
                      {formatClockTime(tag.startTs, lang, bn)} –{' '}
                      {formatClockTime(tag.endTs, lang, bn)} (
                      {formatDurationShort(durSec, lang, bn)})
                    </span>
                  </button>
                  {onDeleteTag && (
                    <button
                      type="button"
                      onClick={() => onDeleteTag(tag.id)}
                      aria-label={t.deleteTag}
                      title={t.deleteTag}
                      className="rounded p-0.5 text-violet-500 hover:bg-violet-200/70 hover:text-rose-700 dark:hover:bg-violet-900/60 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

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

      {/* Selected Day Habits Strip */}
      {dailyStats[selectedDate] && (
        <section className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-5 py-3.5 text-xs dark:border-slate-800/80 dark:bg-[#111A18]/95">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {t.dayHabitsTitle}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
            <span>
              💧 <strong className="font-mono-num text-slate-900 dark:text-slate-100">{formatDigits(dailyStats[selectedDate].waterCount, lang, bn)}</strong>{' '}
              {TRANSLATIONS[lang].dashboard.glassesUnit}
            </span>
            <span>
              🧍 <strong className="font-mono-num text-slate-900 dark:text-slate-100">{formatDigits(dailyStats[selectedDate].standCount, lang, bn)}</strong>{' '}
              {TRANSLATIONS[lang].dashboard.timesUnit}
            </span>
            <span>
              👀 <strong className="font-mono-num text-slate-900 dark:text-slate-100">{formatDigits(dailyStats[selectedDate].eyeBreakCount, lang, bn)}</strong>{' '}
              {TRANSLATIONS[lang].dashboard.timesUnit}
            </span>
            <span>
              ✨ <strong className="font-mono-num text-teal-700 dark:text-teal-300">{formatDigits(dailyStats[selectedDate].score, lang, bn)}</strong>/100
            </span>
          </div>
        </section>
      )}

      {/* Sessions Table (click any row to zoom directly to that session) */}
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
                    onClick={() => zoomToSession(s)}
                    title={t.jumpToSession}
                    className={`h-10 cursor-pointer transition-colors hover:bg-teal-50/50 dark:hover:bg-teal-950/30 ${
                      selectedBarId === s.id ? 'bg-teal-50/70 dark:bg-teal-950/40' : ''
                    }`}
                  >
                    <td className="font-mono-num whitespace-nowrap px-5 py-2.5 text-slate-700 dark:text-slate-200">
                      {formatClockTimeWithSeconds(s.startTs, lang, bn)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-5 py-2.5 text-slate-700 dark:text-slate-200">
                      {formatClockTimeWithSeconds(s.endTs, lang, bn)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-5 py-2.5 text-right text-slate-700 dark:text-slate-200">
                      {formatDurationPrecise((s.endTs - s.startTs) / 1000, lang, bn)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-5 py-2.5 text-right text-xs font-medium ${typeTextClass(s.type)}`}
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
