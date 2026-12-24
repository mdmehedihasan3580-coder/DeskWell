import React, { useEffect, useState } from 'react';
import {
  AppWindow,
  BarChart3,
  BellOff,
  BellRing,
  ChevronRight,
  Clock,
  Info,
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
import { DeskWellLogo } from './DeskWellLogo';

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
  onOpenAbout?: () => void;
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
  onOpenAbout,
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

  const brandLogo = <DeskWellLogo className="h-8 w-8 rounded-xl md:h-9 md:w-9" />;

  const handleMobileNav = (page: NavPage) => {
    setMoreOpen(false);
    onNavigate(page);
  };

  return (
    <div className="flex min-h-screen overflow-x-clip bg-[#F3F7F6] text-[#0B1919] transition-colors dark:bg-[#0B1919] dark:text-[#F5FAF9]">
      {/* Desktop Left Sidebar (hidden on mobile < md) */}
      <aside
        aria-label="Primary navigation"
        className="sticky top-0 hidden h-screen w-[224px] shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-[#25413E] dark:bg-[#142B2A] md:flex lg:w-[252px]"
      >
        <div className="flex h-16 items-center gap-3 px-5">
          {brandLogo}
          <span className="whitespace-nowrap text-[17px] font-semibold tracking-tight text-[#0B1919] dark:text-[#F5FAF9]">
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
                className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#008477]/12 text-[#008477] ring-1 ring-inset ring-[#008477]/20 dark:bg-[#60E5C6]/15 dark:text-[#60E5C6] dark:ring-[#60E5C6]/25'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-[#008477] dark:text-[#60E5C6]' : ''
                  }`}
                />
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-slate-200/80 p-4 dark:border-[#25413E]">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex w-full items-center gap-3 rounded-xl border border-transparent bg-slate-50/90 p-3 text-left transition-colors hover:bg-slate-100 dark:border-[#25413E] dark:bg-[#0F2120] dark:hover:bg-[#193533]"
          >
            <CountdownRing
              progress={scoreRatio}
              size={44}
              strokeWidth={4}
              colorClass="stroke-[#9DC211] dark:stroke-[#D5FA42]"
            >
              <span className="font-mono-num text-[11px] font-semibold text-[#0B1919] dark:text-[#D5FA42]">
                {formatDigits(todayStats.score, lang, bnDigits)}
              </span>
            </CountdownRing>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                {t.dashboard.dailySummaryLabel}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-[#A5BFBC]">
                {settings.isPaused
                  ? t.topbar.pausedStatus
                  : settings.dnd.enabled && settings.dnd.untilTs
                    ? `${t.topbar.dndActive} · ${formatClockTime(settings.dnd.untilTs, lang, bnDigits)}`
                    : `${settings.workingHours.start} – ${settings.workingHours.end}`}
              </p>
            </div>
          </button>

          {onOpenAbout && (
            <button
              type="button"
              onClick={onOpenAbout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100/80 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]"
            >
              <Info className="h-4 w-4 shrink-0" />
              <span className="truncate">{lang === 'bn' ? 'অ্যাপ সম্পর্কে' : 'About'}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Responsive Top Bar (calm & roomy on phones, full controls on desktop) */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2.5 border-b border-slate-200/80 bg-white/95 px-3.5 backdrop-blur-md dark:border-[#25413E] dark:bg-[#142B2A] sm:px-5 md:h-16 md:gap-6 md:px-6 lg:px-8">
          {/* Mobile: Brand Logo + Name (+ subtle status dot) | Desktop: Today's date & status */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex min-w-0 items-center gap-2 md:hidden">
              {brandLogo}
              <span className="truncate whitespace-nowrap text-[15px] font-semibold tracking-tight text-[#0B1919] dark:text-[#F5FAF9]">
                {t.brandName}
              </span>
              {(settings.isPaused || settings.dnd.enabled) && (
                <span
                  aria-label={settings.isPaused ? t.topbar.pausedStatus : t.topbar.dndActive}
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    settings.isPaused ? 'bg-[#D5FA42]' : 'bg-[#60E5C6]'
                  }`}
                />
              )}
            </div>

            <div className="hidden min-w-0 items-center gap-3 md:flex">
              <p className="truncate text-sm font-medium text-[#0B1919] dark:text-[#F5FAF9]">
                {formattedDate}
              </p>
              {settings.isPaused && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-[#25413E]">
                    ·
                  </span>
                  <span className="whitespace-nowrap text-xs font-medium text-amber-700 dark:text-[#D5FA42]">
                    {t.topbar.pausedStatus}
                  </span>
                </>
              )}
              {settings.dnd.enabled && settings.dnd.untilTs && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-[#25413E]">
                    ·
                  </span>
                  <span className="whitespace-nowrap text-xs font-medium text-[#008477] dark:text-[#D5FA42]">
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
                  ? 'bg-[#008477] text-white dark:bg-[#D5FA42] dark:text-[#0B1919]'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#F5FAF9] dark:hover:bg-[#193533]'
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
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors sm:px-3.5 ${
                settings.isPaused
                  ? 'bg-[#D5FA42] text-[#0B1919] hover:bg-[#E2FF6A]'
                  : 'border border-[#D5FA42]/55 bg-[#D5FA42]/12 text-[#0B1919] hover:bg-[#D5FA42]/22 dark:border-[#D5FA42]/50 dark:bg-[#D5FA42]/15 dark:text-[#D5FA42] dark:hover:bg-[#D5FA42]/25'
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
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0B1919] dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]"
            >
              {isDarkActive ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Language segmented control */}
            <div
              role="group"
              aria-label={t.settings.languageLabel}
              className="flex shrink-0 items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-[#25413E] dark:bg-[#0F2120]"
            >
              <button
                type="button"
                onClick={() => onToggleLanguage('bn')}
                className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors sm:px-2.5 sm:text-xs ${
                  lang === 'bn'
                    ? 'bg-[#D5FA42] text-[#0B1919] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
                }`}
              >
                {lang === 'bn' ? 'বাংলা' : 'বাং'}
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors sm:px-2.5 sm:text-xs ${
                  lang === 'en'
                    ? 'bg-[#D5FA42] text-[#0B1919] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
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
            className="w-full rounded-t-3xl border-t border-slate-200/80 bg-white px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl animate-gentle-pop dark:border-[#25413E] dark:bg-[#142B2A]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab handle */}
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300/80 dark:bg-[#25413E]" />

            <div className="mb-4 flex items-center justify-between px-1">
              <div className="flex items-center gap-3">
                <CountdownRing
                  progress={scoreRatio}
                  size={40}
                  strokeWidth={4}
                  colorClass="stroke-[#9DC211] dark:stroke-[#D5FA42]"
                >
                  <span className="font-mono-num text-[11px] font-semibold text-[#0B1919] dark:text-[#D5FA42]">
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
                        ? 'bg-[#D5FA42]/15 text-[#0B1919] ring-1 ring-[#9DC211]/45 dark:bg-[#D5FA42]/12 dark:text-[#D5FA42] dark:ring-[#D5FA42]/35'
                        : 'bg-slate-50 text-slate-800 hover:bg-slate-100 dark:bg-[#0F2120] dark:text-[#F5FAF9] dark:hover:bg-[#193533]'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm font-medium">
                      <Icon className={`h-5 w-5 ${active ? 'text-[#6F8D00] dark:text-[#D5FA42]' : 'text-slate-500 dark:text-[#A5BFBC]'}`} />
                      <span>{t.nav[id]}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                );
              })}

              {onOpenAbout && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenAbout();
                  }}
                  className="flex w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-3.5 text-left text-slate-800 transition-colors hover:bg-slate-100 dark:bg-slate-900/75 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-3 text-sm font-medium">
                    <Info className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                    <span>{lang === 'bn' ? 'অ্যাপ সম্পর্কে' : 'About'}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              )}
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
                    ? 'bg-[#008477] text-white dark:bg-[#60E5C6] dark:text-[#0B1919]'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-[#25413E] dark:bg-[#0B1919] dark:text-[#F5FAF9]'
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
                    ? 'bg-[#D5FA42] text-[#0B1919]'
                    : 'border border-[#D5FA42]/55 bg-[#D5FA42]/12 text-[#0B1919] dark:border-[#D5FA42]/50 dark:bg-[#D5FA42]/15 dark:text-[#D5FA42]'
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
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 bg-white/95 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-[#25413E] dark:bg-[#142B2A] md:hidden"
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
                    ? 'bg-[#008477]/12 text-[#008477] dark:bg-[#60E5C6]/15 dark:text-[#60E5C6]'
                    : 'text-slate-500 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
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
                ? 'bg-[#008477]/12 text-[#008477] dark:bg-[#60E5C6]/15 dark:text-[#60E5C6]'
                : 'text-slate-500 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:text-[#F5FAF9]'
            }`}
          >
            <MoreHorizontal className="h-[19px] w-[19px] shrink-0" />
            <span className="max-w-full truncate whitespace-nowrap leading-none">
              {moreLabel}
            </span>
          </button>
        </div>
      </nav>

      {/* Subtle Toast Stack (floats above bottom nav on mobile) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-24 left-3.5 right-3.5 z-50 flex flex-col gap-2 md:bottom-5 md:left-auto md:right-5 md:max-w-sm"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-[#0B1919] shadow-lg animate-toast-in dark:border-[#25413E] dark:bg-[#142B2A] dark:text-[#F5FAF9]"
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
                    className="whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold text-[#008477] transition-colors hover:bg-[#008477]/10 dark:text-[#D5FA42] dark:hover:bg-[#D5FA42]/10"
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
