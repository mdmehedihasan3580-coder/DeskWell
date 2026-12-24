import { lazy, Suspense, useEffect, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { DashboardPage } from './components/DashboardPage';
import { Layout } from './components/Layout';
import { ReminderModal } from './components/ReminderModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { useDeskWell } from './hooks/useDeskWell';
import type { NavPage } from './types';
import { TRANSLATIONS } from './utils/i18n';

const RemindersPage = lazy(() =>
  import('./components/RemindersPage').then((m) => ({ default: m.RemindersPage }))
);
const TimelinePage = lazy(() =>
  import('./components/TimelinePage').then((m) => ({ default: m.TimelinePage }))
);
const AppsPage = lazy(() =>
  import('./components/AppsPage').then((m) => ({ default: m.AppsPage }))
);
const ScreenTimePage = lazy(() =>
  import('./components/ScreenTimePage').then((m) => ({ default: m.ScreenTimePage }))
);
const HistoryPage = lazy(() =>
  import('./components/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const SettingsPage = lazy(() =>
  import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const OnboardingWizard = lazy(() =>
  import('./components/OnboardingWizard').then((m) => ({ default: m.OnboardingWizard }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[240px] items-center justify-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [aboutOpen, setAboutOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const dw = useDeskWell();

  const { settings } = dw.data;

  const {
    quickLogWater,
    quickLogStand,
    startBreak,
    togglePause,
    reminderQueue,
    activeBreak,
  } = dw;

  const hasOpenOverlay = reminderQueue.length > 0 || activeBreak !== null;

  // Global keyboard shortcuts (disabled while typing in inputs or modals)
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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!settings.onboardingCompleted || hasOpenOverlay) return;

      if (e.key === '?') {
        e.preventDefault();
        setAboutOpen(false);
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (aboutOpen || shortcutsOpen) return;

      const key = e.key.toLowerCase();
      if (key === 'w') {
        e.preventDefault();
        quickLogWater();
      } else if (key === 's') {
        e.preventDefault();
        quickLogStand();
      } else if (key === 'b') {
        e.preventDefault();
        startBreak([], 120);
      } else if (key === 'p') {
        e.preventDefault();
        togglePause();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.onboardingCompleted, hasOpenOverlay, aboutOpen, shortcutsOpen, quickLogWater, quickLogStand, startBreak, togglePause]);

  const handleToggleTheme = () => {
    const isDarkNow = document.documentElement.classList.contains('dark');
    dw.updateSettings({ theme: isDarkNow ? 'light' : 'dark' });
  };

  const handleToggleQuickDnd = () => {
    dw.setDndDuration(settings.dnd.enabled ? 'off' : '30m');
  };

  const handleTestNotification = () => {
    if (window.deskwellDesktop?.isDesktop && dw.data.reminders[0]) {
      dw.triggerReminderNow(dw.data.reminders[0], true);
      return;
    }
    const lang = settings.language;
    const sent = dw.notifications.sendNotification(
      TRANSLATIONS[lang].brandName,
      lang === 'bn'
        ? 'এটি একটি পরীক্ষামূলক ডেস্কওয়েল রিমাইন্ডার!'
        : 'This is a test reminder from DeskWell!'
    );
    if (!sent && dw.data.reminders[0]) {
      dw.triggerReminderNow(dw.data.reminders[0]);
    }
  };

  return (
    <>
      <Layout
        activePage={activePage}
        onNavigate={setActivePage}
        settings={settings}
        todayStats={dw.todayStats}
        todayKey={dw.todayKey}
        isLeader={dw.isLeader}
        onTakeLeadership={dw.takeLeadership}
        onTogglePause={dw.togglePause}
        onToggleQuickDnd={handleToggleQuickDnd}
        onToggleLanguage={(language) => dw.updateSettings({ language })}
        onToggleTheme={handleToggleTheme}
        onOpenAbout={() => setAboutOpen(true)}
        toasts={dw.toasts}
        onDismissToast={dw.dismissToast}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            settings={settings}
            todayStats={dw.todayStats}
            sessions={dw.data.sessions}
            reminders={dw.data.reminders}
            nowTs={dw.nowTs}
            inWorkingHoursNow={dw.inWorkingHoursNow}
            nightGuardActiveNow={dw.nightGuardActiveNow}
            waterPulseTick={dw.waterPulseTick}
            onLogWater={dw.quickLogWater}
            onDecrementWater={dw.decrementWater}
            onSetWaterCount={dw.setWaterCount}
            onLogStand={dw.quickLogStand}
            onDecrementStand={dw.decrementStand}
            onLogEyeBreak={dw.quickLogEyeBreak}
            onDecrementEyeBreak={dw.decrementEyeBreak}
            onSetMood={dw.setTodayMood}
            onStartBreak={(durationSec) => {
              if (durationSec === 20) {
                const eyeRem = dw.data.reminders.find((r) => r.type === 'eye');
                dw.startBreak(eyeRem ? [eyeRem] : [], 20);
              } else {
                dw.startBreak([], durationSec ?? 120);
              }
            }}
            onTriggerReminder={dw.triggerReminderNow}
            onNavigate={setActivePage}
            dailyStatsCount={Object.keys(dw.data.dailyStats).length}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        )}

        <Suspense fallback={<PageFallback />}>
          {activePage === 'reminders' && (
            <RemindersPage
              settings={settings}
              reminders={dw.data.reminders}
              events={dw.data.events}
              onUpdateSettings={dw.updateSettings}
              onUpdateReminder={dw.updateReminder}
              onAddCustom={dw.addCustomReminder}
              onDeleteReminder={dw.deleteReminder}
              onSetDnd={dw.setDndDuration}
              onTriggerNow={dw.triggerReminderNow}
            />
          )}

          {activePage === 'timeline' && (
            <TimelinePage
              settings={settings}
              sessions={dw.data.sessions}
              dailyStats={dw.data.dailyStats}
              sessionTags={dw.data.sessionTags ?? []}
              onAddTag={dw.addSessionTag}
              onDeleteTag={dw.deleteSessionTag}
              onLoadDemo={dw.loadDemoData}
            />
          )}

          {activePage === 'apps' && (
            <AppsPage
              settings={settings}
              appSessions={dw.data.appSessions ?? []}
              appIcons={dw.data.appIcons ?? {}}
              customAppIcons={dw.data.customAppIcons ?? {}}
              nowTs={dw.nowTs}
              hasDesktopAppTracker={dw.hasDesktopAppTracker}
              currentActiveApp={dw.currentActiveApp}
              onUpdateSettings={dw.updateSettings}
              onSetAppCategory={dw.setAppCategory}
              onSetAppDailyLimit={dw.setAppDailyLimit}
              onSetCustomAppIcon={dw.setCustomAppIcon}
              onAddManual={dw.addManualAppSession}
              onDeleteSession={dw.deleteAppSession}
              onClearDay={dw.clearAppSessionsForDate}
              onLoadDemo={dw.loadDemoData}
            />
          )}

          {activePage === 'screentime' && (
            <ScreenTimePage
              settings={settings}
              dailyStats={dw.data.dailyStats}
              sessions={dw.data.sessions}
              appSessions={dw.data.appSessions ?? []}
              appIcons={{ ...(dw.data.appIcons ?? {}), ...(dw.data.customAppIcons ?? {}) }}
              nowTs={dw.nowTs}
              hasDesktopAppTracker={dw.hasDesktopAppTracker}
              onSetAppDailyLimit={dw.setAppDailyLimit}
              onLoadDemo={dw.loadDemoData}
            />
          )}

          {activePage === 'history' && (
            <HistoryPage
              settings={settings}
              dailyStats={dw.data.dailyStats}
              sessions={dw.data.sessions}
              appSessions={dw.data.appSessions ?? []}
              onExportCsv={dw.exportCSV}
              onExportJson={dw.exportJSON}
              onImportJson={dw.importJSON}
              onClearAll={dw.clearAllData}
              onLoadDemo={dw.loadDemoData}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              settings={settings}
              permission={dw.notifications.permission}
              usingNativeIdleApi={dw.usingNativeApi}
              nightGuardActiveNow={dw.nightGuardActiveNow}
              onUpdateSettings={dw.updateSettings}
              onRequestPermission={dw.notifications.requestPermission}
              onSendTestNotification={handleTestNotification}
              onLoadDemo={dw.loadDemoData}
              onResetDefaults={dw.resetDefaults}
              onRestartOnboarding={() => dw.updateSettings({ onboardingCompleted: false })}
              getBackupJSON={dw.getBackupJSON}
              onImportJson={dw.importJSON}
              onShowToast={dw.pushToast}
              onOpenAbout={() => setAboutOpen(true)}
            />
          )}
        </Suspense>
      </Layout>

      {/* Active Reminder / Guided Break Overlay */}
      <ReminderModal
        group={dw.reminderQueue[0] ?? null}
        activeBreak={dw.activeBreak}
        nowTs={dw.nowTs}
        settings={settings}
        onAction={dw.logReminderAction}
        onStartBreak={(reminders) => dw.startBreak(reminders)}
        onFinishBreak={dw.finishBreakEarly}
      />

      {/* First-Run 4-Step Onboarding Wizard */}
      {!settings.onboardingCompleted && (
        <Suspense fallback={null}>
          <OnboardingWizard
            open
            settings={settings}
            reminders={dw.data.reminders}
            permission={dw.notifications.permission}
            onUpdateSettings={dw.updateSettings}
            onToggleReminder={(id, enabled) => dw.updateReminder(id, { enabled })}
            onRequestPermission={dw.notifications.requestPermission}
            onImportBackup={(jsonText) => dw.importJSON(jsonText, 'replace')}
            onComplete={() => {
              dw.updateSettings({ onboardingCompleted: true });
              dw.pushToast(TRANSLATIONS[settings.language].onboarding.welcomeToast, 'teal');
            }}
          />
        </Suspense>
      )}
      {/* About DeskWell Popup */}
      <AboutModal
        open={aboutOpen}
        settings={settings}
        onClose={() => setAboutOpen(false)}
      />
      {/* Keyboard Shortcuts Cheat-Sheet Popup */}
      <ShortcutsModal
        open={shortcutsOpen}
        settings={settings}
        onClose={() => setShortcutsOpen(false)}
      />
    </>
  );
}
