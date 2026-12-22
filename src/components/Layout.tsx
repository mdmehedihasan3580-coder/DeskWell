import React, { useEffect, useState } from 'react';
import {
  AppWindow,
  BarChart3,
  BellOff,
  BellRing,
  Clock,
  LayoutDashboard,
  Monitor,
  Moon,
  Pause,
  Play,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { AppSettings, DailyStats, Language, NavPage, ToastMessage } from '../types';
import { TRANSLATIONS } from '../utils/i18n';
import { formatClockTime, formatDigits, formatFriendlyDate } from '../utils/time';
import { CountdownRing } from './CountdownRing';

interface LayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  settings: AppSettings;
  todayStats: DailyStats;
  todayKey: string;
  isLeader: boolean;
  onTakeLeadership: () => void;
  onTogglePause: () => void;
  onToggleQuickDnd: () => void;
  onToggleLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  toasts: ToastMessage[];
  onDismissToast: (id: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavPage; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'reminders', icon: BellRing },
  { id: 'timeline', icon: Clock },
  { id: 'apps', icon: AppWindow },
  { id: 'screentime', icon: Monitor },
  { id: 'history', icon: BarChart3 },
  { id: 'settings', icon: Settings },
];

export function Layout({
  activePage,
  onNavigate,
  settings,
  todayStats,
  todayKey,
  isLeader,
  onTakeLeadership,
  onTogglePause,
  onToggleQuickDnd,
  onToggleLanguage,
  onToggleTheme,
  toasts,
  onDismissToast,
  children,
}: LayoutProps) {
  const t = TRANSLATIONS[settings.language];
  const lang = settings.language;
  const bnDigits = settings.useBengaliNumerals;

  const formattedDate = formatFriendlyDate(todayKey, lang, bnDigits, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const [isDarkActive, setIsDarkActive] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDarkActive(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [settings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    const syncPeriod = () => {
      const hour = new Date().getHours();
      const period = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'evening';
      root.setAttribute('data-period', period);
    };
    syncPeriod();
    const interval = window.setInterval(syncPeriod, 5 * 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const scoreRatio = Math.max(0, Math.min(1, todayStats.score / 100));

  const brandLogo = (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm shadow-teal-600/25 md:h-9 md:w-9">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3C7.5 3 4 6.5 4 11c0 4.5 3.5 8 8 8s8-3.5 8-8"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M12 7v4l3 2"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 4.5c0 1.8-1.4 3.2-3 3.2 0-1.8 1.2-3.2 3-3.2Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-clip text-slate-900 transition-colors dark:text-slate-100">
      {/* Desktop Left Sidebar (hidden on mobile < md) */}
      <aside
        aria-label="Primary navigation"
        className="sticky top-0 hidden h-screen w-[224px] shrink-0 flex-col border-r border-slate-200/75 bg-white/80 backdrop-blur-xl dark:border-slate-800/75 dark:bg-[#0E1514]/85 md:flex lg:w-[252px]"
      >
        <div className="flex h-16 items-center gap-3 px-5">
          {brandLogo}
          <span className="whitespace-nowrap text-[17px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t.brandName}
          </span>
        </div>

        <nav className="mt-3 flex-1 space-y-1 px-3">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-teal-500/12 to-emerald-500/8 text-teal-800 shadow-[inset_0_0_0_1px_rgba(13,148,136,0.18)] dark:from-teal-500/20 dark:to-emerald-500/10 dark:text-teal-300 dark:shadow-[inset_0_0_0_1px_rgba(45,212,191,0.2)]'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/55 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 ${
                    active ? 'text-teal-700 dark:text-teal-300' : 'group-hover:scale-105'
                  }`}
                />
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-slate-200/70 p-4 dark:border-slate-800/70">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex w-full items-center gap-3 rounded-xl bg-slate-50/90 p-3 text-left transition-colors hover:bg-slate-100 dark:bg-slate-900/65 dark:hover:bg-slate-800/80"
          >
            <CountdownRing
              progress={scoreRatio}
              size={44}
              strokeWidth={4}
              gradientColors={['#0D9488', '#2563EB']}
            >
              <span className="font-mono-num text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                {formatDigits(todayStats.score, lang, bnDigits)}
              </span>
            </CountdownRing>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                {t.dashboard.dailySummaryLabel}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {settings.isPaused
                  ? t.topbar.pausedStatus
                  : settings.dnd.enabled && settings.dnd.untilTs
                    ? `${t.topbar.dndActive} · ${formatClockTime(settings.dnd.untilTs, lang, bnDigits)}`
                    : `${settings.workingHours.start} – ${settings.workingHours.end}`}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Responsive Top Bar (compact on mobile, roomy on desktop) */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur-xl dark:border-slate-800/70 dark:bg-[#0E1514]/80 md:h-16 md:gap-6 md:px-6 lg:px-8">
          {/* Mobile: Brand Logo + Name | Desktop: Today's date & status */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex items-center gap-2 md:hidden">
              {brandLogo}
              <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                {t.brandName}
              </span>
            </div>

            <div className="hidden min-w-0 items-center gap-3 md:flex">
              <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                {formattedDate}
              </p>
              {settings.isPaused && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="whitespace-nowrap text-xs font-medium text-amber-700 dark:text-amber-400">
                    {t.topbar.pausedStatus}
                  </span>
                </>
              )}
              {settings.dnd.enabled && settings.dnd.untilTs && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="whitespace-nowrap text-xs font-medium text-blue-700 dark:text-blue-400">
                    {t.topbar.dndActive}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right Controls (auto-compact on mobile so nothing ever wraps or overflows) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Quick Focus / DND button (text on sm+, icon-only on narrow phones) */}
            <button
              type="button"
              onClick={onToggleQuickDnd}
              aria-label={settings.dnd.enabled ? t.dashboard.quickDndOff : t.dashboard.quickDndOn}
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors sm:px-3 ${
                settings.dnd.enabled
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'border border-slate-200/90 bg-white/80 text-slate-700 hover:bg-slate-50 dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <BellOff className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">
                {settings.dnd.enabled ? t.dashboard.quickDndOff : t.dashboard.quickDndOn}
              </span>
            </button>

            {/* Pause / Resume button */}
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={settings.isPaused ? t.topbar.resume : t.topbar.pause}
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors sm:px-3.5 ${
                settings.isPaused
                  ? 'bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400'
                  : 'border border-slate-200/90 bg-white/80 text-slate-700 hover:bg-slate-50 dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {settings.isPaused ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {settings.isPaused ? t.topbar.resume : t.topbar.pause}
              </span>
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={settings.theme === 'dark' ? t.settings.themeLight : t.settings.themeDark}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/90 bg-white/80 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {isDarkActive ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Language segmented control */}
            <div
              role="group"
              aria-label={t.settings.languageLabel}
              className="flex shrink-0 items-center rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5 dark:border-slate-700/80 dark:bg-slate-900/80"
            >
              <button
                type="button"
                onClick={() => onToggleLanguage('bn')}
                className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                  lang === 'bn'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {lang === 'bn' ? 'বাংলা' : 'বাং'}
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </header>

        {/* Secondary tab notice */}
        {!isLeader && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900 backdrop-blur-sm dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 md:px-6 lg:px-8">
            <span>{t.topbar.secondaryTabNotice}</span>
            <button
              type="button"
              onClick={onTakeLeadership}
              className="whitespace-nowrap rounded-md border border-amber-300 bg-white px-3 py-1 font-medium text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-900"
            >
              {t.topbar.takeControl}
            </button>
          </div>
        )}

        {/* Viewport content (extra bottom padding on mobile for bottom tab bar) */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-24 pt-5 sm:px-5 md:px-6 md:py-7 lg:px-8">
          <div key={activePage} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (only visible < md) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 bg-white/90 px-1.5 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0E1514]/92 md:hidden"
      >
        <div className="grid grid-cols-7 gap-0.5">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-colors ${
                  active
                    ? 'bg-teal-50/90 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="max-w-full truncate whitespace-nowrap leading-tight">
                  {t.nav[id]}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle glass Toast Stack (floats above bottom nav on mobile) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 left-4 right-4 z-50 flex flex-col gap-2 md:bottom-5 md:left-auto md:right-5 md:max-w-sm"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/95 px-4 py-3 text-sm font-medium text-slate-800 shadow-xl backdrop-blur-md animate-toast-in dark:border-slate-700/80 dark:bg-[#141F1C]/95 dark:text-slate-100"
            >
              <span className="min-w-0 flex-1">{toast.text}</span>
              <div className="flex shrink-0 items-center gap-1.5">
                {toast.onUndo && toast.undoLabel && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onUndo?.();
                      onDismissToast(toast.id);
                    }}
                    className="whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-500/15"
                  >
                    {toast.undoLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDismissToast(toast.id)}
                  aria-label={t.common.close}
                  className="shrink-0 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
