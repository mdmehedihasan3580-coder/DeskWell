import { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Grid2x2,
  ImagePlus,
  Laptop,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUNDLED_ICON_COUNT,
  isBrowserApp,
  resolveWindowTitleIcons,
} from '../app-icons/useAppIcons';
import type { AppCategory, AppSettings, AppUsageSession } from '../types';
import {
  APP_CATEGORY_LIST,
  CATEGORY_COLORS,
  getAppCategory,
  getAppColor,
  isProductiveCategory,
} from '../utils/appNames';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import { exportAppsReportCsv, exportAppsReportHtml, type AppsReportRow } from '../utils/reports';
import { AppIcon } from './AppIcon';
import { IconGalleryModal } from './IconGalleryModal';
import {
  formatClockTimeWithSeconds,
  formatDigits,
  formatDurationPrecise,
  formatDurationShort,
  formatFriendlyDate,
  getDayStartTs,
  getLocalDateKey,
  shiftDateKey,
} from '../utils/time';

interface CurrentActiveApp {
  appName: string;
  processName: string;
  windowTitle: string;
  startedAt: number;
  iconDataUrl?: string;
}

interface AppsPageProps {
  settings: AppSettings;
  appSessions: AppUsageSession[];
  appIcons?: Record<string, string>;
  customAppIcons?: Record<string, string>;
  nowTs: number;
  hasDesktopAppTracker: boolean;
  currentActiveApp: CurrentActiveApp | null;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSetAppCategory: (appName: string, category: AppCategory) => void;
  onSetAppDailyLimit: (appName: string, minutes: number | null) => void;
  onSetCustomAppIcon?: (appName: string, dataUrl: string | null) => void;
  onAddManual: (input: {
    appName: string;
    windowTitle?: string;
    startTs: number;
    endTs: number;
  }) => void;
  onDeleteSession: (id: string) => void;
  onClearDay: (dateKey: string) => void;
  onLoadDemo: () => void;
}

interface AppSummary {
  appName: string;
  color: string;
  totalSec: number;
  sessionCount: number;
  firstStartTs: number;
  lastEndTs: number;
  longestSec: number;
  lastWindowTitle?: string;
}

type SortMode = 'newest' | 'oldest' | 'longest';

const DAY_MS = 86_400_000;

export function AppsPage({
  settings,
  appSessions,
  appIcons = {},
  customAppIcons = {},
  nowTs,
  hasDesktopAppTracker,
  currentActiveApp,
  onUpdateSettings,
  onSetAppCategory,
  onSetAppDailyLimit,
  onSetCustomAppIcon,
  onAddManual,
  onDeleteSession,
  onClearDay,
  onLoadDemo,
}: AppsPageProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].apps;
  const todayKey = getLocalDateKey(nowTs);

  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [selectedAppFilter, setSelectedAppFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [hoveredStrip, setHoveredStrip] = useState<AppUsageSession | null>(null);
  const [confirmClearDay, setConfirmClearDay] = useState(false);
  const [showIconGallery, setShowIconGallery] = useState(false);
  const [showAllBreakdown, setShowAllBreakdown] = useState(false);
  const [showAllChart, setShowAllChart] = useState(false);
  const [breakdownSearch, setBreakdownSearch] = useState('');
  const [breakdownCategory, setBreakdownCategory] = useState<'all' | AppCategory>('all');
  const iconFileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetAppRef = useRef<string | null>(null);

  // Manual entry drawer state
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualApp, setManualApp] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualStart, setManualStart] = useState('09:00');
  const [manualEnd, setManualEnd] = useState('10:00');
  const [manualError, setManualError] = useState('');

  const trackEnabled = settings.trackAppUsage !== false;
  const titlesEnabled = settings.trackWindowTitles !== false;
  const dayStart = getDayStartTs(selectedDate);

  const openIconUpload = (appName: string) => {
    uploadTargetAppRef.current = appName;
    if (iconFileInputRef.current) {
      iconFileInputRef.current.value = '';
      iconFileInputRef.current.click();
    }
  };

  const handleIconFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetApp = uploadTargetAppRef.current;
    uploadTargetAppRef.current = null;
    if (!file || !targetApp || !onSetCustomAppIcon) return;

    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
    if (isSvg) {
      if (file.size > 64 * 1024) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onSetCustomAppIcon(targetApp, reader.result);
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxSize = 128;
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxSize) * scale));
        const h = Math.max(1, Math.round((img.height || maxSize) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        onSetCustomAppIcon(targetApp, canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleChangeDate = (nextDate: string) => {
    setSelectedDate(nextDate);
    setSelectedAppFilter(null);
    setBreakdownCategory('all');
    setShowAllBreakdown(false);
    setShowAllChart(false);
    setHoveredStrip(null);
    setConfirmClearDay(false);
  };

  const daySessions = useMemo(
    () =>
      appSessions
        .filter((s) => s.date === selectedDate && s.endTs > s.startTs)
        .sort((a, b) => a.startTs - b.startTs),
    [appSessions, selectedDate]
  );

  const totalSec = useMemo(
    () => daySessions.reduce((acc, s) => acc + Math.max(0, (s.endTs - s.startTs) / 1000), 0),
    [daySessions]
  );

  const summaries = useMemo<AppSummary[]>(() => {
    const map = new Map<string, AppSummary>();
    for (const s of daySessions) {
      const durSec = Math.max(0, (s.endTs - s.startTs) / 1000);
      const existing = map.get(s.appName);
      if (existing) {
        existing.totalSec += durSec;
        existing.sessionCount += 1;
        if (s.startTs < existing.firstStartTs) existing.firstStartTs = s.startTs;
        if (s.endTs >= existing.lastEndTs) {
          existing.lastEndTs = s.endTs;
          if (s.windowTitle) existing.lastWindowTitle = s.windowTitle;
        }
        if (durSec > existing.longestSec) existing.longestSec = durSec;
      } else {
        map.set(s.appName, {
          appName: s.appName,
          color: getAppColor(s.appName),
          totalSec: durSec,
          sessionCount: 1,
          firstStartTs: s.startTs,
          lastEndTs: s.endTs,
          longestSec: durSec,
          lastWindowTitle: s.windowTitle,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSec - a.totalSec);
  }, [daySessions]);

  const categoryStats = useMemo(() => {
    const totals: Record<AppCategory, number> = {
      creative: 0,
      coding_ai: 0,
      communication: 0,
      browser: 0,
      entertainment: 0,
      utility: 0,
    };
    let productiveSec = 0;
    for (const item of summaries) {
      const cat = getAppCategory(item.appName, settings.appCategories);
      totals[cat] += item.totalSec;
      if (isProductiveCategory(cat)) productiveSec += item.totalSec;
    }
    const productivePct = totalSec > 0 ? Math.round((productiveSec / totalSec) * 100) : 0;
    const otherSec = Math.max(0, totalSec - productiveSec);
    return {
      totals,
      productiveSec,
      otherSec,
      productivePct,
      otherPct: totalSec > 0 ? 100 - productivePct : 0,
    };
  }, [summaries, settings.appCategories, totalSec]);

  const buildReportRows = (): AppsReportRow[] => {
    const targetSummaries = selectedAppFilter
      ? summaries.filter((s) => s.appName === selectedAppFilter)
      : summaries;
    return targetSummaries.map((item) => {
      const category = getAppCategory(item.appName, settings.appCategories);
      return {
        appName: item.appName,
        category,
        categoryLabel: t.categories[category],
        sessions: daySessions.filter((s) => s.appName === item.appName),
        totalSec: item.totalSec,
        limitMinutes: settings.appDailyLimits?.[item.appName],
      };
    });
  };

  const handleExportCsv = () => {
    exportAppsReportCsv({
      dateKey: selectedDate,
      filterApp: selectedAppFilter,
      rows: buildReportRows(),
      lang,
      useBengaliNumerals: bn,
    });
  };

  const handleExportHtml = () => {
    const rows = buildReportRows();
    const reportTotal = rows.reduce((sum, r) => sum + r.totalSec, 0);
    const prodSec = rows
      .filter((r) => isProductiveCategory(r.category))
      .reduce((sum, r) => sum + r.totalSec, 0);
    exportAppsReportHtml({
      dateKey: selectedDate,
      filterApp: selectedAppFilter,
      rows,
      totalSec: reportTotal,
      productivePct: reportTotal > 0 ? Math.round((prodSec / reportTotal) * 100) : 0,
      lang,
      useBengaliNumerals: bn,
    });
  };

  const topApp = summaries[0] ?? null;
  const longestSession = useMemo<AppUsageSession | null>(() => {
    let best: AppUsageSession | null = null;
    let bestDur = 0;
    for (const s of daySessions) {
      const dur = s.endTs - s.startTs;
      if (dur > bestDur) {
        best = s;
        bestDur = dur;
      }
    }
    return best;
  }, [daySessions]);

  const filteredSummaries = useMemo(() => {
    const q = breakdownSearch.trim().toLowerCase();
    return summaries.filter((item) => {
      if (breakdownCategory !== 'all') {
        const cat = getAppCategory(item.appName, settings.appCategories);
        if (cat !== breakdownCategory) return false;
      }
      if (q && !item.appName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [summaries, breakdownSearch, breakdownCategory, settings.appCategories]);

  const chartData = useMemo(() => {
    const items = showAllChart ? summaries : summaries.slice(0, 5);
    const maxSec = items.reduce((max, item) => Math.max(max, item.totalSec), 0);
    return items.map((item) => ({
      name: item.appName,
      totalSec: item.totalSec,
      color: item.color,
      pct: maxSec > 0 ? (item.totalSec / maxSec) * 100 : 0,
    }));
  }, [summaries, showAllChart]);

  const siteBreakdown = useMemo(() => {
    if (!titlesEnabled) return [];
    const targetBrowser =
      selectedAppFilter && isBrowserApp(selectedAppFilter) ? selectedAppFilter : null;
    const map = new Map<
      string,
      { slug: string; label: string; url: string; totalSec: number; count: number }
    >();
    for (const s of daySessions) {
      if (targetBrowser ? s.appName !== targetBrowser : !isBrowserApp(s.appName)) continue;
      if (!s.windowTitle) continue;
      const [match] = resolveWindowTitleIcons(s.appName, s.windowTitle, 1);
      if (!match) continue;
      const durSec = Math.max(0, (s.endTs - s.startTs) / 1000);
      const existing = map.get(match.slug);
      if (existing) {
        existing.totalSec += durSec;
        existing.count += 1;
      } else {
        map.set(match.slug, {
          slug: match.slug,
          label: match.label,
          url: match.url,
          totalSec: durSec,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSec - a.totalSec);
  }, [daySessions, selectedAppFilter, titlesEnabled]);

  const siteBreakdownTotalSec = useMemo(
    () => siteBreakdown.reduce((sum, s) => sum + s.totalSec, 0),
    [siteBreakdown]
  );

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = daySessions.filter((s) => {
      if (selectedAppFilter && s.appName !== selectedAppFilter) return false;
      if (q) {
        const hay = `${s.appName} ${s.windowTitle ?? ''} ${s.processName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortMode === 'newest') return [...list].sort((a, b) => b.startTs - a.startTs);
    if (sortMode === 'oldest') return [...list].sort((a, b) => a.startTs - b.startTs);
    return [...list].sort((a, b) => b.endTs - b.startTs - (a.endTs - a.startTs));
  }, [daySessions, selectedAppFilter, searchQuery, sortMode]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = manualApp.trim();
    const [sh, sm] = manualStart.split(':').map(Number);
    const [eh, em] = manualEnd.split(':').map(Number);
    if (
      !name ||
      Number.isNaN(sh) ||
      Number.isNaN(sm) ||
      Number.isNaN(eh) ||
      Number.isNaN(em)
    ) {
      setManualError(t.manualInvalid);
      return;
    }
    const startTs = dayStart + (sh * 60 + sm) * 60_000;
    const endTs = dayStart + (eh * 60 + em) * 60_000;
    if (endTs <= startTs) {
      setManualError(t.manualInvalid);
      return;
    }
    onAddManual({
      appName: name,
      windowTitle: manualTitle.trim() || undefined,
      startTs,
      endTs,
    });
    setManualApp('');
    setManualTitle('');
    setManualError('');
    setShowManualForm(false);
  };

  const liveElapsedSec = currentActiveApp
    ? Math.max(0, Math.floor((nowTs - currentActiveApp.startedAt) / 1000))
    : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date Picker */}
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

          <button
            type="button"
            onClick={() => setShowIconGallery(true)}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Grid2x2 className="h-3.5 w-3.5" />
            <span>{lang === 'bn' ? `আইকন (${BUNDLED_ICON_COUNT})` : `Icons (${BUNDLED_ICON_COUNT})`}</span>
          </button>

          {daySessions.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.exportReportCsv}</span>
              </button>
              <button
                type="button"
                onClick={handleExportHtml}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{t.exportReportHtml}</span>
              </button>
            </>
          )}

          {/* Add manual entry button */}
          <button
            type="button"
            onClick={() => setShowManualForm((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-600 px-3 text-xs font-medium text-white shadow-xs transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.addManual}</span>
          </button>
        </div>
      </div>

      {/* Desktop Live Status Strip OR Honest Browser Preview Banner */}
      {hasDesktopAppTracker ? (
        <section className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 dark:border-slate-800/80 dark:bg-[#111A18]/95">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                trackEnabled && !settings.isPaused && currentActiveApp
                  ? 'animate-pulse bg-emerald-500'
                  : 'bg-slate-400'
              }`}
            />
            {currentActiveApp && trackEnabled && !settings.isPaused ? (
              <div className="flex min-w-0 items-center gap-2.5">
                <AppIcon
                  appName={currentActiveApp.appName}
                  iconDataUrl={currentActiveApp.iconDataUrl ?? appIcons[currentActiveApp.appName]}
                  customIconDataUrl={customAppIcons[currentActiveApp.appName]}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {t.liveNow}:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {currentActiveApp.appName}
                    </span>
                    <span className="font-mono-num text-slate-500 dark:text-slate-400">
                      ({formatDurationPrecise(liveElapsedSec, lang, bn)})
                    </span>
                  </div>
                  {titlesEnabled && currentActiveApp.windowTitle && (
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {currentActiveApp.windowTitle}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {trackEnabled ? t.trackingOn : t.trackingOff}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ trackWindowTitles: !titlesEnabled })}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {titlesEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{titlesEnabled ? t.titlesOn : t.titlesOff}</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ trackAppUsage: !trackEnabled })}
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
                trackEnabled
                  ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  : 'bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950'
              }`}
            >
              {trackEnabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{trackEnabled ? t.trackingOn : t.trackingOff}</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-teal-200/70 bg-teal-50/70 px-4 py-3.5 dark:border-teal-900/60 dark:bg-teal-950/30">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-teal-900 dark:text-teal-200">
                {t.desktopNoteTitle}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-teal-800/85 dark:text-teal-200/75">
                {t.desktopNoteBody}
              </p>
            </div>
          </div>
          {daySessions.length === 0 && (
            <button
              type="button"
              onClick={onLoadDemo}
              className="shrink-0 whitespace-nowrap rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-200"
            >
              {t.loadDemo}
            </button>
          )}
        </section>
      )}

      {/* Optional Manual Log Form */}
      {showManualForm && (
        <form
          onSubmit={handleManualSubmit}
          className="surface-card space-y-3 rounded-2xl border border-teal-200/80 bg-white/95 p-4 dark:border-teal-900/60 dark:bg-[#111A18]/95 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.manualTitle}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowManualForm(false);
                setManualError('');
              }}
              aria-label={t.manualCancel}
              className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={manualApp}
              onChange={(e) => setManualApp(e.target.value)}
              placeholder={t.manualAppPlaceholder}
              required
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder={t.manualWindowPlaceholder}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="shrink-0">{t.manualStart}</span>
              <input
                type="time"
                value={manualStart}
                onChange={(e) => setManualStart(e.target.value)}
                required
                className="font-mono-num h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="shrink-0">{t.manualEnd}</span>
              <input
                type="time"
                value={manualEnd}
                onChange={(e) => setManualEnd(e.target.value)}
                required
                className="font-mono-num h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
          {manualError && (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">{manualError}</p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowManualForm(false);
                setManualError('');
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t.manualCancel}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              {t.manualSave}
            </button>
          </div>
        </form>
      )}

      {/* 4 Summary Metric Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.totalAppTime}
          </p>
          <p className="font-mono-num mt-2 text-xl font-semibold text-teal-700 dark:text-teal-300">
            {formatDurationShort(totalSec, lang, bn)}
          </p>
        </div>

        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.appsUsed}
          </p>
          <p className="font-mono-num mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
            {formatDigits(summaries.length, lang, bn)}
          </p>
        </div>

        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.topApp}
          </p>
          <div className="mt-2 flex items-center gap-2">
            {topApp && (
              <AppIcon
                appName={topApp.appName}
                iconDataUrl={appIcons[topApp.appName]}
                customIconDataUrl={customAppIcons[topApp.appName]}
                size="sm"
              />
            )}
            <p className="truncate text-lg font-semibold text-slate-900 dark:text-slate-50">
              {topApp ? topApp.appName : '—'}
            </p>
          </div>
          {topApp && (
            <p className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {formatDurationShort(topApp.totalSec, lang, bn)}
            </p>
          )}
        </div>

        <div className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.longestSession}
          </p>
          <p className="font-mono-num mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
            {longestSession
              ? formatDurationShort((longestSession.endTs - longestSession.startTs) / 1000, lang, bn)
              : '—'}
          </p>
          {longestSession && (
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {longestSession.appName}
            </p>
          )}
        </div>
      </section>

      {daySessions.length === 0 ? (
        <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-10 text-center dark:border-slate-800/80 dark:bg-[#111A18]/95">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {t.noDataTitle}
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            {t.noDataBody}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onLoadDemo}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t.loadDemo}
            </button>
            <button
              type="button"
              onClick={() => setShowManualForm(true)}
              className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              {t.addManual}
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Focus Ratio & Category Distribution Card */}
          <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.focusRatioTitle}
              </h2>
              <div className="font-mono-num flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-teal-700 dark:text-teal-300">
                  {t.productiveLabel}: {formatDigits(categoryStats.productivePct, lang, bn)}% (
                  {formatDurationShort(categoryStats.productiveSec, lang, bn)})
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {t.otherLabel}: {formatDigits(categoryStats.otherPct, lang, bn)}% (
                  {formatDurationShort(categoryStats.otherSec, lang, bn)})
                </span>
              </div>
            </div>

            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              {APP_CATEGORY_LIST.map((cat) => {
                const sec = categoryStats.totals[cat];
                if (sec <= 0 || totalSec <= 0) return null;
                const widthPct = (sec / totalSec) * 100;
                return (
                  <div
                    key={cat}
                    style={{ width: `${widthPct}%`, backgroundColor: CATEGORY_COLORS[cat] }}
                    title={`${t.categories[cat]}: ${formatDurationShort(sec, lang, bn)}`}
                    className="h-full transition-all duration-300"
                  />
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              {APP_CATEGORY_LIST.filter((cat) => categoryStats.totals[cat] > 0).map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                  />
                  <span>{t.categories[cat]}</span>
                  <span className="font-mono-num text-slate-400 dark:text-slate-500">
                    {formatDurationShort(categoryStats.totals[cat], lang, bn)}
                  </span>
                </span>
              ))}
            </div>
          </section>

          {/* Full-Day App Switch Timeline Strip */}
          <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.dayStripTitle}
              </h2>
              <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                {hoveredStrip ? (
                  <>
                    <strong className="text-slate-800 dark:text-slate-100">
                      {hoveredStrip.appName}
                    </strong>{' '}
                    · {formatClockTimeWithSeconds(hoveredStrip.startTs, lang, bn)} –{' '}
                    {formatClockTimeWithSeconds(hoveredStrip.endTs, lang, bn)} ·{' '}
                    {formatDurationPrecise(
                      (hoveredStrip.endTs - hoveredStrip.startTs) / 1000,
                      lang,
                      bn
                    )}
                  </>
                ) : (
                  formatFriendlyDate(selectedDate, lang, bn, {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })
                )}
              </span>
            </div>

            <div className="relative h-10 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 timeline-off-pattern dark:border-slate-800 dark:bg-slate-900/60">
              {daySessions.map((s) => {
                const l = Math.max(0, Math.min(100, ((s.startTs - dayStart) / DAY_MS) * 100));
                const w = Math.max(0.35, Math.min(100 - l, ((s.endTs - s.startTs) / DAY_MS) * 100));
                const dimmed = selectedAppFilter && selectedAppFilter !== s.appName;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`${s.appName} ${formatClockTimeWithSeconds(s.startTs, lang, bn)}`}
                    onMouseEnter={() => setHoveredStrip(s)}
                    onMouseLeave={() => setHoveredStrip(null)}
                    onClick={() =>
                      setSelectedAppFilter((cur) => (cur === s.appName ? null : s.appName))
                    }
                    style={{
                      left: `${l}%`,
                      width: `${w}%`,
                      backgroundColor: getAppColor(s.appName),
                    }}
                    className={`absolute bottom-1 top-1 rounded-[3px] transition-opacity ${
                      dimmed ? 'opacity-20' : 'opacity-90 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>

            <div className="font-mono-num mt-1.5 flex justify-between text-[10px] text-slate-400 dark:text-slate-500">
              <span>{formatDigits('00:00', lang, bn)}</span>
              <span>{formatDigits('06:00', lang, bn)}</span>
              <span>{formatDigits('12:00', lang, bn)}</span>
              <span>{formatDigits('18:00', lang, bn)}</span>
              <span>{formatDigits('24:00', lang, bn)}</span>
            </div>
          </section>

          {/* Breakdown List + Horizontal Bar Chart */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Per-app detailed summary list */}
            <section className="surface-card min-w-0 rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-[#25413E] dark:bg-[#142B2A] lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5FAF9]">
                  {t.breakdownTitle}
                </h2>
                {selectedAppFilter && (
                  <button
                    type="button"
                    onClick={() => setSelectedAppFilter(null)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#008477] hover:bg-[#008477]/10 dark:text-[#60E5C6] dark:hover:bg-[#193533]"
                  >
                    <X className="h-3 w-3" />
                    <span>{t.clearFilter}</span>
                  </button>
                )}
              </div>

              {/* Search & Category Filter */}
              <div className="mb-3.5 space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-[#A5BFBC]" />
                  <input
                    type="text"
                    value={breakdownSearch}
                    onChange={(e) => {
                      setBreakdownSearch(e.target.value);
                      setShowAllBreakdown(false);
                    }}
                    placeholder={lang === 'bn' ? 'অ্যাপের নাম খুঁজুন...' : 'Search apps...'}
                    className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#008477] focus:outline-none dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#F5FAF9] dark:placeholder:text-[#A5BFBC]/60 dark:focus:border-[#D5FA42]"
                  />
                  {breakdownSearch && (
                    <button
                      type="button"
                      onClick={() => setBreakdownSearch('')}
                      aria-label={t.clearFilter}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-[#F5FAF9]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setBreakdownCategory('all');
                      setShowAllBreakdown(false);
                    }}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      breakdownCategory === 'all'
                        ? 'bg-[#D5FA42] text-[#0B1919]'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:bg-[#193533]'
                    }`}
                  >
                    {lang === 'bn' ? 'সব' : 'All'} ({formatDigits(summaries.length, lang, bn)})
                  </button>
                  {APP_CATEGORY_LIST.filter((cat) => categoryStats.totals[cat] > 0).map((cat) => {
                    const active = breakdownCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setBreakdownCategory(cat);
                          setShowAllBreakdown(false);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#D5FA42] text-[#0B1919]'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:bg-[#193533]'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: active ? '#0B1919' : CATEGORY_COLORS[cat] }}
                        />
                        <span>{t.categories[cat]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredSummaries.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-[#A5BFBC]">
                  {lang === 'bn' ? 'মিলে যায় এমন কোনো অ্যাপ পাওয়া যায়নি।' : 'No matching apps found.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(showAllBreakdown ? filteredSummaries : filteredSummaries.slice(0, 5)).map((item) => {
                  const pct = totalSec > 0 ? Math.round((item.totalSec / totalSec) * 100) : 0;
                  const barPct =
                    topApp && topApp.totalSec > 0
                      ? Math.max(4, Math.round((item.totalSec / topApp.totalSec) * 100))
                      : 0;
                  const active = selectedAppFilter === item.appName;
                  const category = getAppCategory(item.appName, settings.appCategories);
                  const limitMin = settings.appDailyLimits?.[item.appName];
                  const hasLimit = typeof limitMin === 'number' && limitMin > 0;
                  const limitSec = hasLimit ? limitMin * 60 : 0;
                  const limitPct = hasLimit ? Math.min(100, (item.totalSec / limitSec) * 100) : 0;
                  const overLimit = hasLimit && item.totalSec >= limitSec;
                  const nearLimit = hasLimit && !overLimit && item.totalSec >= limitSec * 0.8;
                  const presetValue = !hasLimit
                    ? ''
                    : [30, 60, 120, 180, 240].includes(limitMin)
                      ? String(limitMin)
                      : 'custom';

                  return (
                    <div
                      key={item.appName}
                      onClick={() =>
                        setSelectedAppFilter((cur) =>
                          cur === item.appName ? null : item.appName
                        )
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedAppFilter((cur) =>
                            cur === item.appName ? null : item.appName
                          );
                        }
                      }}
                      className={`block w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${
                        overLimit
                          ? 'border-amber-400/80 bg-amber-50/50 dark:border-amber-500/60 dark:bg-amber-950/20'
                          : active
                            ? 'border-[#008477]/60 bg-[#008477]/10 dark:border-[#60E5C6]/50 dark:bg-[#193533]'
                            : 'border-slate-100 bg-slate-50/50 hover:border-slate-200 hover:bg-slate-50 dark:border-[#25413E] dark:bg-[#0F2120]/70 dark:hover:bg-[#193533]/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <AppIcon
                            appName={item.appName}
                            iconDataUrl={appIcons[item.appName]}
                            customIconDataUrl={customAppIcons[item.appName]}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {item.appName}
                              </p>
                              {overLimit && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                                  {t.limitExceededBadge}
                                </span>
                              )}
                            </div>
                            <p className="font-mono-num mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400 sm:truncate">
                              {t.firstActive}: {formatClockTimeWithSeconds(item.firstStartTs, lang, bn)}{' '}
                              · {t.lastActive}: {formatClockTimeWithSeconds(item.lastEndTs, lang, bn)}{' '}
                              ·{' '}
                              {interpolate(t.sessionsCount, {
                                n: formatDigits(item.sessionCount, lang, bn),
                              })}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-50">
                            {formatDurationPrecise(item.totalSec, lang, bn)}
                          </p>
                          <p className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDigits(pct, lang, bn)}% {t.ofDay}
                          </p>
                        </div>
                      </div>

                      {/* Share or Daily Limit progress bar */}
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800">
                        <div
                          style={{
                            width: `${hasLimit ? Math.max(3, limitPct) : barPct}%`,
                            backgroundColor: overLimit
                              ? '#D97706'
                              : nearLimit
                                ? '#F59E0B'
                                : hasLimit
                                  ? '#D5FA42'
                                  : item.color,
                          }}
                          className="h-full rounded-full transition-all duration-300"
                        />
                      </div>

                      {/* Editable Category & Optional Daily Limit ("No limit" supported) */}
                      <div
                        className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: CATEGORY_COLORS[category] }}
                          />
                          <select
                            value={category}
                            aria-label={`${item.appName} ${t.categoryLabel}`}
                            onChange={(e) =>
                              onSetAppCategory(item.appName, e.target.value as AppCategory)
                            }
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:h-6 sm:rounded-md sm:px-1.5"
                          >
                            {APP_CATEGORY_LIST.map((cat) => (
                              <option key={cat} value={cat}>
                                {t.categories[cat]}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="inline-flex flex-wrap items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <span>{t.limitLabel}:</span>
                          <select
                            value={presetValue}
                            aria-label={`${item.appName} ${t.limitLabel}`}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                onSetAppDailyLimit(item.appName, null);
                              } else if (val === 'custom') {
                                onSetAppDailyLimit(item.appName, hasLimit ? limitMin : 45);
                              } else {
                                onSetAppDailyLimit(item.appName, Number(val));
                              }
                            }}
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:h-6 sm:rounded-md sm:px-1.5"
                          >
                            <option value="">{t.noLimit}</option>
                            <option value="30">{formatDigits(30, lang, bn)} {t.limitMinutesUnit}</option>
                            <option value="60">{formatDigits(60, lang, bn)} {t.limitMinutesUnit}</option>
                            <option value="120">{formatDigits(120, lang, bn)} {t.limitMinutesUnit}</option>
                            <option value="180">{formatDigits(180, lang, bn)} {t.limitMinutesUnit}</option>
                            <option value="240">{formatDigits(240, lang, bn)} {t.limitMinutesUnit}</option>
                            <option value="custom">Custom</option>
                          </select>
                          {hasLimit && (
                            <>
                              <input
                                type="number"
                                min={1}
                                max={1440}
                                value={limitMin}
                                aria-label={`${item.appName} ${t.limitCustomPlaceholder}`}
                                onChange={(e) => {
                                  const raw = Number(e.target.value);
                                  if (!e.target.value || raw <= 0) {
                                    onSetAppDailyLimit(item.appName, null);
                                  } else {
                                    onSetAppDailyLimit(item.appName, raw);
                                  }
                                }}
                                className="font-mono-num h-6 w-14 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                              />
                              <button
                                type="button"
                                onClick={() => onSetAppDailyLimit(item.appName, null)}
                                title={t.noLimit}
                                aria-label={t.noLimit}
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                              >
                                <X className="h-3 w-3" />
                              </button>
                              <span
                                className={`font-mono-num text-[10px] font-medium ${
                                  overLimit
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {interpolate(t.limitUsedOf, {
                                  used: formatDurationShort(item.totalSec, lang, bn),
                                  limit: formatDurationShort(limitSec, lang, bn),
                                })}
                              </span>
                            </>
                          )}
                          {onSetCustomAppIcon && (
                            <span className="ml-0.5 inline-flex items-center gap-0.5 border-l border-slate-200 pl-1.5 dark:border-slate-700/80">
                              <button
                                type="button"
                                onClick={() => openIconUpload(item.appName)}
                                title={
                                  lang === 'bn'
                                    ? 'কাস্টম আইকন আপলোড করুন'
                                    : 'Upload custom icon'
                                }
                                aria-label={
                                  lang === 'bn'
                                    ? `${item.appName} কাস্টম আইকন আপলোড করুন`
                                    : `Upload custom icon for ${item.appName}`
                                }
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/80 hover:text-teal-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                              >
                                <ImagePlus className="h-3.5 w-3.5" />
                              </button>
                              {customAppIcons[item.appName] && (
                                <button
                                  type="button"
                                  onClick={() => onSetCustomAppIcon(item.appName, null)}
                                  title={
                                    lang === 'bn'
                                      ? 'ডিফল্ট আইকনে ফিরে যান'
                                      : 'Reset to default icon'
                                  }
                                  aria-label={
                                    lang === 'bn'
                                      ? `${item.appName} ডিফল্ট আইকনে ফিরে যান`
                                      : `Reset icon for ${item.appName}`
                                  }
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-amber-600 transition-colors hover:bg-amber-100/80 dark:text-amber-400 dark:hover:bg-amber-950/60"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                </div>
              )}

              {filteredSummaries.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllBreakdown((prev) => !prev)}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-slate-100 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#D5FA42] dark:hover:bg-[#193533]"
                >
                  {showAllBreakdown ? (
                    <>
                      <span>{lang === 'bn' ? 'কম দেখুন' : 'Show less'}</span>
                      <ChevronUp className="h-4 w-4 shrink-0" />
                    </>
                  ) : (
                    <>
                      <span>
                        {lang === 'bn'
                          ? `আরও দেখুন (${formatDigits(filteredSummaries.length - 5, lang, bn)})`
                          : `See more (${formatDigits(filteredSummaries.length - 5, lang, bn)})`}
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    </>
                  )}
                </button>
              )}
            </section>

            {/* Top Apps Comparison (deterministic horizontal bars) */}
            <section className="surface-card flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-[#25413E] dark:bg-[#142B2A] lg:col-span-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5FAF9]">
                  {t.chartTitle}
                </h2>
                {chartData.length > 0 && (
                  <span className="font-mono-num text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    {formatDurationShort(chartData[0].totalSec, lang, bn)}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-start gap-3">
                {chartData.map((entry) => {
                  const isSelected = selectedAppFilter === entry.name;
                  const sharePct =
                    totalSec > 0 ? Math.round((entry.totalSec / totalSec) * 100) : 0;
                  const widthPct =
                    entry.totalSec > 0 ? Math.max(2, Math.min(100, entry.pct)) : 0;
                  return (
                    <button
                      key={entry.name}
                      type="button"
                      onClick={() =>
                        setSelectedAppFilter((cur) => (cur === entry.name ? null : entry.name))
                      }
                      title={`${entry.name} — ${formatDurationPrecise(entry.totalSec, lang, bn)} (${formatDigits(sharePct, lang, bn)}%)`}
                      className={`group w-full rounded-xl px-2 py-1.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#008477]/10 ring-1 ring-[#008477]/40 dark:bg-[#193533] dark:ring-[#60E5C6]/45'
                          : 'hover:bg-slate-50/90 dark:hover:bg-[#0F2120]'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: entry.color }}
                          />
                          <span className="truncate text-xs font-medium text-slate-700 group-hover:text-slate-900 dark:text-slate-200 dark:group-hover:text-white">
                            {entry.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="font-mono-num text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                            {formatDurationShort(entry.totalSec, lang, bn)}
                          </span>
                          <span className="font-mono-num w-8 text-right text-[10px] text-slate-400 dark:text-slate-500">
                            {formatDigits(sharePct, lang, bn)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/85">
                        <div
                          className="h-full rounded-full transition-[width] duration-300 ease-out"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: entry.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              {summaries.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllChart((prev) => !prev)}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-slate-100 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#D5FA42] dark:hover:bg-[#193533]"
                >
                  {showAllChart ? (
                    <>
                      <span>{lang === 'bn' ? 'কম দেখুন' : 'Show less'}</span>
                      <ChevronUp className="h-4 w-4 shrink-0" />
                    </>
                  ) : (
                    <>
                      <span>
                        {lang === 'bn'
                          ? `আরও দেখুন (${formatDigits(summaries.length - 5, lang, bn)})`
                          : `See more (${formatDigits(summaries.length - 5, lang, bn)})`}
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    </>
                  )}
                </button>
              )}
            </section>
          </div>

          {/* Browser Site Breakdown (shown when window titles are ON and bundled site icons match) */}
          {titlesEnabled && siteBreakdown.length > 0 && (
            <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {lang === 'bn'
                      ? selectedAppFilter && isBrowserApp(selectedAppFilter)
                        ? `${selectedAppFilter} — ওয়েবসাইট বিবরণ`
                        : 'ব্রাউজারের ওয়েবসাইট বিবরণ'
                      : selectedAppFilter && isBrowserApp(selectedAppFilter)
                        ? `${selectedAppFilter} — Site Breakdown`
                        : 'Browser Site Breakdown'}
                  </h2>
                </div>
                <span className="font-mono-num text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {formatDurationShort(siteBreakdownTotalSec, lang, bn)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {siteBreakdown.map((site) => {
                  const maxSec = siteBreakdown[0]?.totalSec || 1;
                  const barPct = Math.max(4, Math.round((site.totalSec / maxSec) * 100));
                  const isFiltered =
                    searchQuery.trim().toLowerCase() === site.label.toLowerCase();
                  return (
                    <button
                      key={site.slug}
                      type="button"
                      onClick={() =>
                        setSearchQuery((cur) =>
                          cur.trim().toLowerCase() === site.label.toLowerCase()
                            ? ''
                            : site.label
                        )
                      }
                      className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition-all ${
                        isFiltered
                          ? 'border-teal-500/70 bg-teal-50/70 dark:border-teal-400/50 dark:bg-teal-950/35'
                          : 'border-slate-100 bg-slate-50/60 hover:border-slate-200 hover:bg-slate-50 dark:border-slate-800/80 dark:bg-slate-900/35 dark:hover:bg-slate-900/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md">
                            <img
                              src={site.url}
                              alt=""
                              className="h-full w-full rounded-[inherit] object-contain"
                              draggable={false}
                            />
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {site.label}
                          </span>
                        </div>
                        <span className="font-mono-num shrink-0 text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {formatDurationShort(site.totalSec, lang, bn)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800">
                        <div
                          style={{ width: `${barPct}%` }}
                          className="h-full rounded-full bg-teal-500 transition-[width] duration-300 dark:bg-teal-400"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Detailed Session Log Table */}
          <section className="surface-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 dark:border-slate-800/80 dark:bg-[#111A18]/95">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.sessionsTitle}
                </h2>
                {selectedAppFilter && (
                  <button
                    type="button"
                    onClick={() => setSelectedAppFilter(null)}
                    className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 dark:bg-teal-950/50 dark:text-teal-300"
                  >
                    <span>{selectedAppFilter}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <div className="relative w-full sm:w-auto">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:h-8 sm:w-52"
                  />
                </div>

                <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
                  {(['newest', 'oldest', 'longest'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSortMode(mode)}
                      className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                        sortMode === mode
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {mode === 'newest'
                        ? t.sortNewest
                        : mode === 'oldest'
                          ? t.sortOldest
                          : t.sortLongest}
                    </button>
                  ))}
                </div>

                {!confirmClearDay ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearDay(true)}
                    className="h-8 rounded-lg border border-slate-200 px-2.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-400 dark:hover:text-rose-400"
                  >
                    {t.clearDay}
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-rose-700 dark:text-rose-400">
                      {t.clearDayConfirm}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearDay(selectedDate);
                        setConfirmClearDay(false);
                      }}
                      className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-700"
                    >
                      {TRANSLATIONS[lang].common.confirm}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearDay(false)}
                      className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      {t.manualCancel}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile stacked session cards (zero horizontal scroll) */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 sm:hidden">
              {filteredSessions.map((s) => {
                const subIcons = titlesEnabled
                  ? resolveWindowTitleIcons(s.appName, s.windowTitle)
                  : [];
                return (
                  <div key={s.id} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="inline-flex shrink-0 items-center gap-1 pt-0.5">
                        <AppIcon
                          appName={s.appName}
                          iconDataUrl={appIcons[s.appName]}
                          customIconDataUrl={customAppIcons[s.appName]}
                          size="sm"
                        />
                        {subIcons.map((sub) => (
                          <span
                            key={sub.slug}
                            className="inline-flex items-center gap-1"
                            title={sub.label}
                          >
                            <Plus
                              className="h-2.5 w-2.5 text-slate-400 dark:text-slate-500"
                              aria-hidden="true"
                            />
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md">
                              <img
                                src={sub.url}
                                alt={sub.label}
                                className="h-full w-full rounded-[inherit] object-contain"
                                draggable={false}
                              />
                            </span>
                          </span>
                        ))}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {s.appName}
                        </p>
                        {titlesEnabled && s.windowTitle && (
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {s.windowTitle}
                          </p>
                        )}
                        <p className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {formatClockTimeWithSeconds(s.startTs, lang, bn)} –{' '}
                          {formatClockTimeWithSeconds(s.endTs, lang, bn)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono-num text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {formatDurationPrecise((s.endTs - s.startTs) / 1000, lang, bn)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        aria-label={t.deleteSession}
                        title={t.deleteSession}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop / tablet full data table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">{t.colApp}</th>
                    <th className="px-5 py-3">{t.colStart}</th>
                    <th className="px-5 py-3">{t.colEnd}</th>
                    <th className="px-5 py-3 text-right">{t.colDuration}</th>
                    <th className="w-10 px-3 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredSessions.map((s) => {
                    const subIcons = titlesEnabled
                      ? resolveWindowTitleIcons(s.appName, s.windowTitle)
                      : [];
                    return (
                      <tr
                        key={s.id}
                        className="group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                      >
                        <td className="px-5 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className="inline-flex shrink-0 items-center gap-1">
                              <AppIcon
                                appName={s.appName}
                                iconDataUrl={appIcons[s.appName]}
                                customIconDataUrl={customAppIcons[s.appName]}
                                size="sm"
                              />
                              {subIcons.map((sub) => (
                                <span
                                  key={sub.slug}
                                  className="inline-flex items-center gap-1"
                                  title={sub.label}
                                >
                                  <Plus
                                    className="h-2.5 w-2.5 text-slate-400 dark:text-slate-500"
                                    aria-hidden="true"
                                  />
                                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md">
                                    <img
                                      src={sub.url}
                                      alt={sub.label}
                                      className="h-full w-full rounded-[inherit] object-contain"
                                      draggable={false}
                                    />
                                  </span>
                                </span>
                              ))}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                {s.appName}
                              </p>
                              {titlesEnabled && s.windowTitle && (
                                <p className="max-w-[300px] truncate text-[11px] text-slate-500 dark:text-slate-400 sm:max-w-[420px]">
                                  {s.windowTitle}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                      <td className="font-mono-num whitespace-nowrap px-5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
                        {formatClockTimeWithSeconds(s.startTs, lang, bn)}
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
                        {formatClockTimeWithSeconds(s.endTs, lang, bn)}
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-5 py-2.5 text-right text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {formatDurationPrecise((s.endTs - s.startTs) / 1000, lang, bn)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          aria-label={t.deleteSession}
                          title={t.deleteSession}
                          className="rounded p-1 text-slate-400 opacity-60 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <input
        ref={iconFileInputRef}
        type="file"
        accept="image/svg+xml,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleIconFileChange}
        aria-hidden="true"
        tabIndex={-1}
      />

      <IconGalleryModal
        open={showIconGallery}
        lang={lang}
        initialDark={settings.theme !== 'light'}
        onClose={() => setShowIconGallery(false)}
      />
    </div>
  );
}
