import React, { useEffect, useState } from 'react';
import {
  AppWindow,
  BarChart3,
  BellOff,
  BellRing,
  ChevronRight,
  Clock,
  LayoutDashboard,
  Monitor,
  Moon,
  MoreHorizontal,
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

const MOBILE_PRIMARY_IDS: NavPage[] = ['dashboard', 'reminders', 'timeline', 'apps'];
const MOBILE_MORE_IDS: NavPage[] = ['screentime', 'history', 'settings'];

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
  const moreLabel = lang === 'bn' ? 'আরও' : 'More';

  const formattedDate = formatFriendlyDate(todayKey, lang, bnDigits, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const [isDarkActive, setIsDarkActive] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const [moreOpen, setMoreOpen] = useState(false);

  const isMorePageActive = MOBILE_MORE_IDS.includes(activePage);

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

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen]);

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

  const handleMobileNav = (page: NavPage) => {
    setMoreOpen(false);
    onNavigate(page);
  };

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
        {/* Responsive Top Bar (calm & roomy on phones, full controls on desktop) */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2.5 border-b border-slate-200/70 bg-white/85 px-3.5 backdrop-blur-xl dark:border-slate-800/70 dark:bg-[#0E1514]/88 sm:px-5 md:h-16 md:gap-6 md:px-6 lg:px-8">
          {/* Mobile: Brand Logo + Name (+ subtle status dot) | Desktop: Today's date & status */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex min-w-0 items-center gap-2 md:hidden">
              {brandLogo}
              <span className="truncate whitespace-nowrap text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                {t.brandName}
              </span>
              {(settings.isPaused || settings.dnd.enabled) && (
                <span
                  aria-label={settings.isPaused ? t.topbar.pausedStatus : t.topbar.dndActive}
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    settings.isPaused ? 'bg-amber-500' : 'bg-blue-500'
                  }`}
                />
              )}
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

          {/* Right Controls (decluttered on phones — DND also accessible inside More sheet) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Quick Focus / DND button (hidden on narrow phones < sm to keep header spacious) */}
            <button
              type="button"
              onClick={onToggleQuickDnd}
              aria-label={settings.dnd.enabled ? t.dashboard.quickDndOff : t.dashboard.quickDndOn}
              className={`hidden h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors sm:inline-flex sm:px-3 ${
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
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-3.5 pb-24 pt-4 sm:px-5 md:px-6 md:py-7 lg:px-8">
          <div key={activePage} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile "More" Slide-Up Sheet (< md) */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-slate-950/45 backdrop-blur-xs md:hidden"
          onClick={() => setMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={moreLabel}
        >
          <div
            className="w-full rounded-t-3xl border-t border-slate-200/80 bg-white px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl animate-gentle-pop dark:border-slate-800 dark:bg-[#101917]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab handle */}
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300/80 dark:bg-slate-700" />

            <div className="mb-4 flex items-center justify-between px-1">
              <div className="flex items-center gap-3">
                <CountdownRing
                  progress={scoreRatio}
                  size={40}
                  strokeWidth={4}
                  gradientColors={['#0D9488', '#2563EB']}
                >
                  <span className="font-mono-num text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                    {formatDigits(todayStats.score, lang, bnDigits)}
                  </span>
                </CountdownRing>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {t.dashboard.dailySummaryLabel}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formattedDate}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t.common.close}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Secondary Pages */}
            <div className="space-y-2">
              {MOBILE_MORE_IDS.map((id) => {
                const item = NAV_ITEMS.find((n) => n.id === id)!;
                const Icon = item.icon;
                const active = activePage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleMobileNav(id)}
                    className={`flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition-colors ${
                      active
                        ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-200 dark:ring-teal-500/30'
                        : 'bg-slate-50 text-slate-800 hover:bg-slate-100 dark:bg-slate-900/75 dark:text-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm font-medium">
                      <Icon className={`h-5 w-5 ${active ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'}`} />
                      <span>{t.nav[id]}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                );
              })}
            </div>

            {/* Quick Mobile Actions (DND + Pause) */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  onToggleQuickDnd();
                  setMoreOpen(false);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors ${
                  settings.dnd.enabled
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <BellOff className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {settings.dnd.enabled ? t.dashboard.quickDndOff : t.dashboard.quickDndOn}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onTogglePause();
                  setMoreOpen(false);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors ${
                  settings.isPaused
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {settings.isPaused ? (
                  <Play className="h-4 w-4 shrink-0" />
                ) : (
                  <Pause className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">
                  {settings.isPaused ? t.topbar.resume : t.topbar.pause}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar — Clean 5-tab layout with readable full labels (< md) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 bg-white/94 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-xl dark:border-slate-800/85 dark:bg-[#0E1514]/94 md:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_PRIMARY_IDS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activePage === id && !moreOpen;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleMobileNav(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/18 dark:text-teal-300'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-[19px] w-[19px] shrink-0" />
                <span className="max-w-full truncate whitespace-nowrap leading-none">
                  {t.nav[id]}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-[11px] font-medium transition-colors ${
              moreOpen || isMorePageActive
                ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/18 dark:text-teal-300'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <MoreHorizontal className="h-[19px] w-[19px] shrink-0" />
            <span className="max-w-full truncate whitespace-nowrap leading-none">
              {moreLabel}
            </span>
          </button>
        </div>
      </nav>

      {/* Subtle glass Toast Stack (floats above bottom nav on mobile) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-24 left-3.5 right-3.5 z-50 flex flex-col gap-2 md:bottom-5 md:left-auto md:right-5 md:max-w-sm"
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
