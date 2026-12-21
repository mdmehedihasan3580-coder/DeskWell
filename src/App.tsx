import { useEffect, useState } from 'react';
import { DashboardPage } from './components/DashboardPage';
import { HistoryPage } from './components/HistoryPage';
import { Layout } from './components/Layout';
import { OnboardingWizard } from './components/OnboardingWizard';
import { ReminderModal } from './components/ReminderModal';
import { RemindersPage } from './components/RemindersPage';
import { SettingsPage } from './components/SettingsPage';
import { TimelinePage } from './components/TimelinePage';
import { useDeskWell } from './hooks/useDeskWell';
import type { NavPage } from './types';
import { TRANSLATIONS } from './utils/i18n';

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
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
  }, [settings.onboardingCompleted, hasOpenOverlay, quickLogWater, quickLogStand, startBreak, togglePause]);

  const handleToggleTheme = () => {
    const isDarkNow = document.documentElement.classList.contains('dark');
    dw.updateSettings({ theme: isDarkNow ? 'light' : 'dark' });
  };

  const handleToggleQuickDnd = () => {
    dw.setDndDuration(settings.dnd.enabled ? 'off' : '30m');
  };

  const handleTestNotification = () => {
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
            waterPulseTick={dw.waterPulseTick}
            onLogWater={dw.quickLogWater}
            onDecrementWater={dw.decrementWater}
            onSetWaterCount={dw.setWaterCount}
            onLogStand={dw.quickLogStand}
            onDecrementStand={dw.decrementStand}
            onLogEyeBreak={dw.quickLogEyeBreak}
            onDecrementEyeBreak={dw.decrementEyeBreak}
            onSetMood={dw.setTodayMood}
            onStartBreak={() => dw.startBreak([], 120)}
            onTriggerReminder={dw.triggerReminderNow}
            onNavigate={setActivePage}
          />
        )}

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
            onLoadDemo={dw.loadDemoData}
          />
        )}

        {activePage === 'history' && (
          <HistoryPage
            settings={settings}
            dailyStats={dw.data.dailyStats}
            sessions={dw.data.sessions}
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
            onUpdateSettings={dw.updateSettings}
            onRequestPermission={dw.notifications.requestPermission}
            onSendTestNotification={handleTestNotification}
            onLoadDemo={dw.loadDemoData}
            onResetDefaults={dw.resetDefaults}
            onRestartOnboarding={() => dw.updateSettings({ onboardingCompleted: false })}
          />
        )}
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

      {/* First-Run 3-Step Onboarding Wizard */}
      <OnboardingWizard
        open={!settings.onboardingCompleted}
        settings={settings}
        reminders={dw.data.reminders}
        permission={dw.notifications.permission}
        onUpdateSettings={dw.updateSettings}
        onToggleReminder={(id, enabled) => dw.updateReminder(id, { enabled })}
        onRequestPermission={dw.notifications.requestPermission}
        onComplete={() => dw.updateSettings({ onboardingCompleted: true })}
      />
    </>
  );
}
