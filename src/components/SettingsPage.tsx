import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Database,
  Download,
  Gamepad2,
  Grid2x2,
  Info,
  Laptop,
  Maximize2,
  Moon,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { BUNDLED_ICON_COUNT } from '../app-icons/useAppIcons';
import type { NotifPermission } from '../hooks/useNotifications';
import type { AppSettings, SoundPreset, ThemeMode } from '../types';
import { TRANSLATIONS } from '../utils/i18n';
import {
  playEyeRestCompleteSound,
  playReminderSound,
  playWaterPourSound,
} from '../utils/sound';
import { formatDigits, getLocalDateKey } from '../utils/time';
import { markBackupTimestamp, triggerDownload } from '../utils/storage';
import { ConfirmDialog } from './ConfirmDialog';
import { IconGalleryModal } from './IconGalleryModal';
import { StorageLocationControl } from './StorageLocationControl';

interface SettingsPageProps {
  settings: AppSettings;
  permission: NotifPermission;
  usingNativeIdleApi: boolean;
  nightGuardActiveNow?: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRequestPermission: () => Promise<NotifPermission>;
  onSendTestNotification: () => void;
  onLoadDemo: () => void;
  onResetDefaults: () => void;
  onRestartOnboarding: () => void;
  getBackupJSON: () => string;
  onImportJson: (jsonText: string, mode?: 'merge' | 'replace') => boolean;
  onShowToast?: (message: string, tone?: 'teal' | 'blue' | 'neutral') => void;
  onOpenAbout?: () => void;
}

export function SettingsPage({
  settings,
  permission,
  nightGuardActiveNow = false,
  onUpdateSettings,
  onRequestPermission,
  onSendTestNotification,
  onLoadDemo,
  onResetDefaults,
  onRestartOnboarding,
  getBackupJSON,
  onImportJson,
  onShowToast,
  onOpenAbout,
}: SettingsPageProps) {
  const lang = settings.language;
  const t = TRANSLATIONS[lang].settings;
  const remT = TRANSLATIONS[lang].reminders;
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [uninstallModalOpen, setUninstallModalOpen] = useState(false);
  const [backupError, setBackupError] = useState('');
  const [uninstallError, setUninstallError] = useState('');
  const [uninstallBusy, setUninstallBusy] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showIconGallery, setShowIconGallery] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const isDesktopApp = Boolean(
    typeof window !== 'undefined' && window.deskwellDesktop?.isDesktop
  );
  const [autoStartEnabled, setAutoStartEnabled] = useState<boolean | null>(null);
  const [appVersion, setAppVersion] = useState<string | null>(null);

  useEffect(() => {
    const bridge = window.deskwellDesktop;
    let active = true;
    const refreshAutoStart = () => {
      if (!bridge?.getAutoStart) return;
      bridge
        .getAutoStart()
        .then((val) => {
          if (active) setAutoStartEnabled(Boolean(val));
        })
        .catch(() => {
          if (active) setAutoStartEnabled(false);
        });
    };
    refreshAutoStart();
    window.addEventListener('focus', refreshAutoStart);
    if (bridge?.getAppVersion) {
      bridge
        .getAppVersion()
        .then((ver) => {
          if (active && typeof ver === 'string' && ver.trim()) {
            setAppVersion(ver.trim());
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
      window.removeEventListener('focus', refreshAutoStart);
    };
  }, []);

  const handleToggleAutoStart = async () => {
    const bridge = window.deskwellDesktop;
    if (!bridge?.setAutoStart) return;
    const next = !(autoStartEnabled ?? false);
    setAutoStartEnabled(next);
    try {
      const actual = await bridge.setAutoStart(next);
      setAutoStartEnabled(Boolean(actual));
    } catch {
      setAutoStartEnabled(!next);
    }
  };

  const handleKeepForBackup = async (): Promise<boolean> => {
    setBackupError('');
    const fileName = `DeskWell-Backup-${getLocalDateKey()}.json`;
    const json = getBackupJSON();
    const bridge = typeof window !== 'undefined' ? window.deskwellDesktop : undefined;
    if (bridge?.saveBackupFile) {
      try {
        const res = await bridge.saveBackupFile(json, fileName);
        if (res.canceled) return false;
        if (!res.ok) {
          setBackupError(res.error || 'Could not save backup file.');
          return false;
        }
        markBackupTimestamp();
        onShowToast?.(t.keepBackupSavedToast, 'teal');
        return true;
      } catch {
        setBackupError('Could not save backup file.');
        return false;
      }
    }
    triggerDownload(fileName, json, 'application/json');
    markBackupTimestamp();
    onShowToast?.(t.keepBackupSavedToast, 'teal');
    return true;
  };

  const handleImportClick = async () => {
    setBackupError('');
    const bridge = typeof window !== 'undefined' ? window.deskwellDesktop : undefined;
    if (bridge?.openBackupFile) {
      try {
        const res = await bridge.openBackupFile();
        if (res.canceled) return;
        if (!res.ok || !res.content) {
          setBackupError(t.importDataError);
          return;
        }
        const ok = onImportJson(res.content, 'replace');
        if (!ok) setBackupError(t.importDataError);
      } catch {
        setBackupError(t.importDataError);
      }
      return;
    }
    importInputRef.current?.click();
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupError('');
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportJson(text, 'replace');
      if (!ok) setBackupError(t.importDataError);
    };
    reader.onerror = () => setBackupError(t.importDataError);
    reader.readAsText(file, 'utf-8');
  };

  const handleRunUninstall = async (saveBackupFirst: boolean) => {
    const bridge = typeof window !== 'undefined' ? window.deskwellDesktop : undefined;
    if (!bridge?.uninstallApp) return;
    setUninstallError('');
    setUninstallBusy(true);
    try {
      if (saveBackupFirst) {
        const saved = await handleKeepForBackup();
        if (!saved) {
          setUninstallBusy(false);
          return;
        }
      }
      const res = await bridge.uninstallApp();
      if (!res.ok) {
        setUninstallError(res.error || t.uninstallErrorMsg);
        setUninstallBusy(false);
      }
    } catch {
      setUninstallError(t.uninstallErrorMsg);
      setUninstallBusy(false);
    }
  };

  const notifDescription = isDesktopApp
    ? t.desktopPopupNotifNote
    : permission === 'granted'
      ? t.notifGranted
      : permission === 'denied'
        ? t.notifDenied
        : permission === 'unsupported'
          ? t.notifUnsupported
          : t.notifDefault;

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
          {t.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
      </div>

      {/* 0. Windows Desktop Auto-Start (only shown inside the packaged .exe) */}
      {isDesktopApp && (
        <section className="surface-card rounded-2xl border border-teal-200/70 bg-white p-5 dark:border-[#25413E] dark:bg-[#142B2A] sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Laptop className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.desktopAutoStartTitle}
                </h2>
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                {t.desktopAutoStartLabel}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t.desktopAutoStartDesc}
              </p>
              <p className="mt-2 text-xs font-medium text-teal-700 dark:text-teal-400">
                ✓ {t.desktopIdleActiveNote}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(autoStartEnabled)}
              aria-label={t.desktopAutoStartLabel}
              disabled={autoStartEnabled === null}
              onClick={() => {
                void handleToggleAutoStart();
              }}
              className={`relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                autoStartEnabled
                  ? 'bg-[#D5FA42]'
                  : 'bg-slate-300 dark:bg-[#25413E]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                  autoStartEnabled ? 'translate-x-6 bg-[#0B1919]' : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 border-t border-teal-200/60 pt-4 dark:border-teal-900/50">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {TRANSLATIONS[lang].onboarding.storageTitle}
            </h3>
            <p className="mb-3 mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {TRANSLATIONS[lang].onboarding.storageDesc}
            </p>
            <StorageLocationControl
              lang={lang}
              useBengaliNumerals={settings.useBengaliNumerals}
              compact
            />
          </div>
        </section>
      )}

      {/* 1. Simple Essentials: Language & Theme */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.appearanceTitle}
        </h2>
        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {t.languageLabel}
            </span>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => onUpdateSettings({ language: 'bn' })}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  lang === 'bn'
                    ? 'bg-[#D5FA42] text-[#0B1919] shadow-xs'
                    : 'text-slate-600 dark:text-[#A5BFBC]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ language: 'en' })}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  lang === 'en'
                    ? 'bg-[#D5FA42] text-[#0B1919] shadow-xs'
                    : 'text-slate-600 dark:text-[#A5BFBC]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 last:pb-0">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {t.themeLabel}
            </span>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    settings.theme === mode
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {mode === 'light'
                    ? t.themeLight
                    : mode === 'dark'
                      ? t.themeDark
                      : t.themeSystem}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Simple Daily Goals */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.goalsTitle}
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.waterGoalLabel}
            </span>
            <input
              type="number"
              min={1}
              max={24}
              value={settings.dailyGoals.water}
              onChange={(e) =>
                onUpdateSettings({
                  dailyGoals: {
                    ...settings.dailyGoals,
                    water: Math.max(1, Number(e.target.value) || 8),
                  },
                })
              }
              className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.glassSizeLabel}
            </span>
            <input
              type="number"
              min={100}
              max={1000}
              step={25}
              value={settings.glassSizeMl}
              onChange={(e) =>
                onUpdateSettings({
                  glassSizeMl: Math.max(100, Number(e.target.value) || 250),
                })
              }
              className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <span className="mt-1.5 block text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8]">
              {lang === 'bn'
                ? `${formatDigits(settings.dailyGoals.water, lang, settings.useBengaliNumerals)} × ${formatDigits(settings.glassSizeMl, lang, settings.useBengaliNumerals)} মি.লি. = ${formatDigits(((settings.dailyGoals.water * settings.glassSizeMl) / 1000).toFixed(2), lang, settings.useBengaliNumerals)} লিটার / দিন`
                : `${settings.dailyGoals.water} × ${settings.glassSizeMl} ml = ${((settings.dailyGoals.water * settings.glassSizeMl) / 1000).toFixed(2)} L / day`}
            </span>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.standGoalLabel}
            </span>
            <input
              type="number"
              min={1}
              max={30}
              value={settings.dailyGoals.stand}
              onChange={(e) =>
                onUpdateSettings({
                  dailyGoals: {
                    ...settings.dailyGoals,
                    stand: Math.max(1, Number(e.target.value) || 8),
                  },
                })
              }
              className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.eyeGoalLabel}
            </span>
            <input
              type="number"
              min={1}
              max={40}
              value={settings.dailyGoals.eye}
              onChange={(e) =>
                onUpdateSettings({
                  dailyGoals: {
                    ...settings.dailyGoals,
                    eye: Math.max(1, Number(e.target.value) || 12),
                  },
                })
              }
              className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        </div>
      </section>

      {/* 3. Sound & Alerts (clean side-by-side) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.soundTitle}
          </h2>
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                {t.defaultSoundLabel}
              </span>
              <select
                value={settings.sound}
                onChange={(e) => onUpdateSettings({ sound: e.target.value as SoundPreset })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="chime">{remT.soundOptions.chime}</option>
                <option value="bell">{remT.soundOptions.bell}</option>
                <option value="soft">{remT.soundOptions.soft}</option>
                <option value="none">{remT.soundOptions.none}</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>{t.volumeLabel}</span>
                <span className="font-mono-num">{Math.round(settings.soundVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.soundVolume}
                onChange={(e) =>
                  onUpdateSettings({ soundVolume: Number(e.target.value), soundMuted: false })
                }
                className="mt-1.5 w-full accent-teal-600"
              />
            </div>

            <div className="flex items-start justify-between gap-3 rounded-xl bg-slate-50/80 p-3 dark:bg-slate-900/55">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t.ambientSoundsLabel}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.ambientSoundsDesc}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.ambientSoundsEnabled !== false}
                aria-label={t.ambientSoundsLabel}
                onClick={() =>
                  onUpdateSettings({
                    ambientSoundsEnabled: settings.ambientSoundsEnabled === false,
                  })
                }
                className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  settings.ambientSoundsEnabled !== false
                    ? 'bg-[#D5FA42]'
                    : 'bg-slate-300 dark:bg-[#25413E]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full shadow-xs transition-transform ${
                    settings.ambientSoundsEnabled !== false
                      ? 'translate-x-5 bg-[#0B1919]'
                      : 'translate-x-0.5 bg-white'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={settings.soundMuted}
                  onChange={(e) => onUpdateSettings({ soundMuted: e.target.checked })}
                  className="h-4 w-4 accent-teal-600"
                />
                <span>{t.muteAllLabel}</span>
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    playWaterPourSound(settings.soundVolume, false)
                  }
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50/80 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>{t.previewWaterSound}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    playEyeRestCompleteSound(settings.soundVolume, false)
                  }
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50/80 px-2.5 py-1.5 text-[11px] font-medium text-teal-700 hover:bg-teal-100 dark:border-teal-800/70 dark:bg-teal-950/40 dark:text-teal-300"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>{t.previewEyeSound}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    playReminderSound(settings.sound, settings.soundVolume, false)
                  }
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>{t.previewSound}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="surface-card flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.notificationsTitle}
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {notifDescription}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {permission === 'default' && (
              <button
                type="button"
                onClick={() => {
                  void onRequestPermission();
                }}
                className="rounded-xl bg-[#D5FA42] px-4 py-2 text-sm font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
              >
                {t.enableNotif}
              </button>
            )}
            <button
              type="button"
              onClick={onSendTestNotification}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t.testNotif}
            </button>
          </div>
        </section>
      </div>

      {/* 3.25 Night / Eye-Strain Guard */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <Moon className="h-4 w-4 text-[#008477] dark:text-[#D5FA42]" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5FAF9]">
                {t.nightGuardTitle}
              </h2>
              {nightGuardActiveNow && (
                <span className="rounded-md border border-[#D5FA42]/40 bg-[#D5FA42]/15 px-2 py-0.5 text-[11px] font-semibold text-[#0B1919] dark:text-[#D5FA42]">
                  {t.nightGuardActiveNow}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {t.nightGuardDesc}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.nightGuard?.enabled)}
            aria-label={t.nightGuardToggle}
            onClick={() =>
              onUpdateSettings({
                nightGuard: {
                  enabled: !settings.nightGuard?.enabled,
                  startTime: settings.nightGuard?.startTime ?? '23:00',
                  endTime: settings.nightGuard?.endTime ?? '06:00',
                  eyeIntervalMinutes: settings.nightGuard?.eyeIntervalMinutes ?? 15,
                },
              })
            }
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              settings.nightGuard?.enabled
                ? 'bg-[#D5FA42]'
                : 'bg-slate-300 dark:bg-[#25413E]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                settings.nightGuard?.enabled
                  ? 'translate-x-6 bg-[#0B1919]'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.nightGuardStart}
            </span>
            <input
              type="time"
              value={settings.nightGuard?.startTime ?? '23:00'}
              onChange={(e) =>
                onUpdateSettings({
                  nightGuard: {
                    enabled: Boolean(settings.nightGuard?.enabled),
                    startTime: e.target.value || '23:00',
                    endTime: settings.nightGuard?.endTime ?? '06:00',
                    eyeIntervalMinutes: settings.nightGuard?.eyeIntervalMinutes ?? 15,
                  },
                })
              }
              className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.nightGuardEnd}
            </span>
            <input
              type="time"
              value={settings.nightGuard?.endTime ?? '06:00'}
              onChange={(e) =>
                onUpdateSettings({
                  nightGuard: {
                    enabled: Boolean(settings.nightGuard?.enabled),
                    startTime: settings.nightGuard?.startTime ?? '23:00',
                    endTime: e.target.value || '06:00',
                    eyeIntervalMinutes: settings.nightGuard?.eyeIntervalMinutes ?? 15,
                  },
                })
              }
              className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.nightGuardEyeInterval}
            </span>
            <input
              type="number"
              min={5}
              max={60}
              value={settings.nightGuard?.eyeIntervalMinutes ?? 15}
              onChange={(e) =>
                onUpdateSettings({
                  nightGuard: {
                    enabled: Boolean(settings.nightGuard?.enabled),
                    startTime: settings.nightGuard?.startTime ?? '23:00',
                    endTime: settings.nightGuard?.endTime ?? '06:00',
                    eyeIntervalMinutes: Math.max(5, Math.min(60, Number(e.target.value) || 15)),
                  },
                })
              }
              className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        </div>
      </section>

      {/* 3.4 Quiet During Gaming */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <div className="flex items-center gap-2">
              <Gamepad2 className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'গেমিং-এর সময় সাইলেন্ট মোড' : 'Quiet During Gaming'}
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {lang === 'bn'
                ? 'কোনো গেম চালু থাকলে রিমাইন্ডারগুলো চুপচাপ অপেক্ষা করবে এবং গেম বন্ধ করার পর আবার স্বাভাবিকভাবে চালু হবে।'
                : 'Automatically holds reminders silently while a recognized game is in the foreground, then resumes once you exit.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.quietDuringGaming)}
            aria-label={lang === 'bn' ? 'গেমিং-এর সময় সাইলেন্ট মোড' : 'Quiet During Gaming'}
            onClick={() =>
              onUpdateSettings({ quietDuringGaming: !settings.quietDuringGaming })
            }
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              settings.quietDuringGaming
                ? 'bg-[#D5FA42]'
                : 'bg-slate-300 dark:bg-[#25413E]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                settings.quietDuringGaming
                  ? 'translate-x-6 bg-[#0B1919]'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>

        {/* Fullscreen & Meeting Auto-Silent */}
        <div className="mt-5 flex flex-wrap items-start justify-between gap-4 border-t border-slate-100 pt-5 dark:border-slate-800/80">
          <div className="min-w-0 max-w-2xl">
            <div className="flex items-center gap-2">
              <Maximize2 className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn'
                  ? 'ফুলস্ক্রিন ও মিটিংয়ে সাইলেন্ট মোড'
                  : 'Quiet in Fullscreen & Meetings'}
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {lang === 'bn'
                ? 'ফুলস্ক্রিন ভিডিও/প্রেজেন্টেশন অথবা মিটিং কল (Zoom, Teams, Google Meet, Webex) চালু থাকলে রিমাইন্ডার চুপচাপ অপেক্ষা করবে।'
                : 'Silently holds reminders while a fullscreen window or active meeting app (Zoom, Teams, Google Meet, Webex) is in the foreground.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.quietDuringFullscreenOrMeetings !== false}
            aria-label={
              lang === 'bn'
                ? 'ফুলস্ক্রিন ও মিটিংয়ে সাইলেন্ট মোড'
                : 'Quiet in Fullscreen & Meetings'
            }
            onClick={() =>
              onUpdateSettings({
                quietDuringFullscreenOrMeetings:
                  settings.quietDuringFullscreenOrMeetings === false,
              })
            }
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              settings.quietDuringFullscreenOrMeetings !== false
                ? 'bg-[#D5FA42]'
                : 'bg-slate-300 dark:bg-[#25413E]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                settings.quietDuringFullscreenOrMeetings !== false
                  ? 'translate-x-6 bg-[#0B1919]'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>

        {/* Bedtime / Wind-Down Reminder */}
        <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800/80">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 max-w-2xl">
              <div className="flex items-center gap-2">
                <Moon className="h-4.5 w-4.5 text-[#7C9A0C] dark:text-[#D5FA42]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'bn'
                    ? 'ঘুমানোর প্রস্তুতি রিমাইন্ডার'
                    : 'Bedtime Wind-Down Reminder'}
                </h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'প্রতি রাতে নির্ধারিত সময়ে স্ক্রিন ছেড়ে বিশ্রাম নেওয়ার জন্য একবার শান্তভাবে মনে করিয়ে দেবে।'
                  : 'Sends one gentle notification each night when it is time to wrap up screen use and rest.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.bedtimeReminder?.enabled)}
              aria-label={
                lang === 'bn'
                  ? 'ঘুমানোর প্রস্তুতি রিমাইন্ডার'
                  : 'Bedtime Wind-Down Reminder'
              }
              onClick={() =>
                onUpdateSettings({
                  bedtimeReminder: {
                    time: settings.bedtimeReminder?.time ?? '23:30',
                    enabled: !settings.bedtimeReminder?.enabled,
                  },
                })
              }
              className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                settings.bedtimeReminder?.enabled
                  ? 'bg-[#D5FA42]'
                  : 'bg-slate-300 dark:bg-[#25413E]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                  settings.bedtimeReminder?.enabled
                    ? 'translate-x-6 bg-[#0B1919]'
                    : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{lang === 'bn' ? 'রিমাইন্ডারের সময়' : 'Reminder time'}</span>
              <input
                type="time"
                value={settings.bedtimeReminder?.time ?? '23:30'}
                disabled={!settings.bedtimeReminder?.enabled}
                onChange={(e) =>
                  onUpdateSettings({
                    bedtimeReminder: {
                      enabled: Boolean(settings.bedtimeReminder?.enabled),
                      time: e.target.value || '23:30',
                    },
                  })
                }
                className="font-mono-num rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </div>
        </div>
      </section>

      {/* 3.5 Backup, Restore & Uninstall */}
      <section className="surface-card rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800/80 dark:bg-[#111A18]/95 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.backupSectionTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {t.backupSectionDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void handleKeepForBackup();
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#D5FA42] px-4 py-2 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.keepBackupBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void handleImportClick();
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{t.importDataBtn}</span>
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFileChange}
              className="hidden"
            />
          </div>
        </div>

        {backupError && (
          <p className="mt-2.5 text-xs font-medium text-amber-700 dark:text-amber-400">
            {backupError}
          </p>
        )}

        {isDesktopApp && window.deskwellDesktop?.uninstallApp && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800/80">
            <div className="min-w-0 max-w-2xl">
              <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                {t.uninstallSectionTitle}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t.uninstallSectionDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setUninstallError('');
                setUninstallModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.uninstallBtn}</span>
            </button>
          </div>
        )}
      </section>

      {/* 4. Collapsible More Options (keeps everyday view super simple!) */}
      <section className="surface-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 dark:border-slate-800/80 dark:bg-[#111A18]/95">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/40 sm:px-6"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.advancedTitle}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.advancedDesc}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">
            <span className="hidden sm:inline">
              {showAdvanced ? t.hideAdvanced : t.showAdvanced}
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                showAdvanced ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {showAdvanced && (
          <div className="space-y-6 border-t border-slate-100 p-5 dark:border-slate-800/80 sm:p-6">
            {/* Bengali numerals & Volume */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {t.bengaliNumeralsLabel}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.bengaliNumeralsDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.useBengaliNumerals}
                  aria-label={t.bengaliNumeralsLabel}
                  onClick={() =>
                    onUpdateSettings({ useBengaliNumerals: !settings.useBengaliNumerals })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    settings.useBengaliNumerals
                      ? 'bg-[#D5FA42]'
                      : 'bg-slate-300 dark:bg-[#25413E]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                      settings.useBengaliNumerals
                        ? 'translate-x-6 bg-[#0B1919]'
                        : 'translate-x-1 bg-white'
                    }`}
                  />
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t.volumeLabel}
                  </span>
                  <span className="font-mono-num text-xs text-slate-500">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) =>
                    onUpdateSettings({ soundVolume: Number(e.target.value), soundMuted: false })
                  }
                  className="mt-2 w-full accent-teal-600"
                />
              </div>
            </div>

            {/* Idle & Screen Limit */}
            <div className="grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 dark:border-slate-800/80 md:grid-cols-3">
              <label className="block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t.idleThresholdLabel} ({t.minutesUnit})
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={settings.idleThresholdMinutes}
                  onChange={(e) =>
                    onUpdateSettings({
                      idleThresholdMinutes: Math.max(1, Number(e.target.value) || 5),
                    })
                  }
                  className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t.screenLimitHoursLabel}
                </span>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={settings.dailyScreenLimitHours}
                  onChange={(e) =>
                    onUpdateSettings({
                      dailyScreenLimitHours: Math.max(1, Number(e.target.value) || 8),
                    })
                  }
                  className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </label>

              <div className="flex items-center justify-between gap-3 md:pt-6">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t.screenLimitToggle}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.screenLimitEnabled}
                  aria-label={t.screenLimitToggle}
                  onClick={() =>
                    onUpdateSettings({ screenLimitEnabled: !settings.screenLimitEnabled })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    settings.screenLimitEnabled
                      ? 'bg-[#D5FA42]'
                      : 'bg-slate-300 dark:bg-[#25413E]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full shadow-xs transition-transform ${
                      settings.screenLimitEnabled
                        ? 'translate-x-6 bg-[#0B1919]'
                        : 'translate-x-1 bg-white'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Data & Reset */}
            <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.dataTitle}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#D5FA42] px-4 py-2 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t.loadDemoBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowIconGallery(true)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Grid2x2 className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'bn'
                      ? `সব আইকন দেখুন (${BUNDLED_ICON_COUNT})`
                      : `Preview icons (${BUNDLED_ICON_COUNT})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onRestartOnboarding}
                  className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {t.restartOnboarding}
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.resetDefaultsBtn}</span>
                </button>
              </div>
            </div>

            {/* Desktop App Packaging Guide (only shown in browser / web preview) */}
            {!isDesktopApp && (
              <div className="border-t border-slate-100 pt-5 dark:border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t.desktopGuideTitle}
                  </h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {t.desktopGuideDesc}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {t.desktopPoints.wrapperTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {t.desktopPoints.wrapperDesc}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {t.desktopPoints.uptimeTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {t.desktopPoints.uptimeDesc}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {t.desktopPoints.trayTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {t.desktopPoints.trayDesc}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {t.desktopPoints.autostartTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {t.desktopPoints.autostartDesc}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {onOpenAbout ? (
        <button
          type="button"
          onClick={onOpenAbout}
          className="surface-card flex w-full items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/95 px-5 py-4 text-left transition-colors hover:border-teal-300/80 hover:bg-teal-50/40 dark:border-slate-800/80 dark:bg-[#111A18]/95 dark:hover:border-teal-800/70 dark:hover:bg-teal-950/25 sm:px-6"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <Info className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'অ্যাপ সম্পর্কে' : 'About DeskWell'}
              </p>
              <p className="mt-0.5 truncate font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                v{appVersion || '1.0.2'} ·{' '}
                {window.deskwellDesktop?.engine === 'rust'
                  ? 'Rust'
                  : isDesktopApp
                    ? 'Electron'
                    : 'Web'}{' '}
                · {lang === 'bn' ? 'ভার্সন ও আরও অ্যাপ দেখুন' : 'Version & more apps'}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {lang === 'bn' ? 'খুলুন' : 'Open'}
          </span>
        </button>
      ) : (
        appVersion && (
          <p className="pt-1 text-center font-mono-num text-[11px] text-slate-400 dark:text-slate-500">
            DeskWell v{appVersion} ·{' '}
            {window.deskwellDesktop?.engine === 'rust'
              ? 'Rust'
              : isDesktopApp
                ? 'Electron'
                : 'Web'}{' '}
            · 100% Offline
          </p>
        )
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        title={t.resetConfirmTitle}
        body={t.resetConfirmBody}
        confirmLabel={t.resetDefaultsBtn}
        cancelLabel={TRANSLATIONS[lang].common.cancel}
        onConfirm={() => {
          onResetDefaults();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Uninstall Confirmation Modal with Keep for Backup Option */}
      {uninstallModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={t.uninstallModalTitle}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#111A18]">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {t.uninstallModalTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {t.uninstallModalBody}
                </p>
              </div>
            </div>

            {uninstallError && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {uninstallError}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                disabled={uninstallBusy}
                onClick={() => {
                  void handleRunUninstall(true);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D5FA42] px-4 py-2.5 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A] disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>{t.uninstallWithBackupBtn}</span>
              </button>
              <button
                type="button"
                disabled={uninstallBusy}
                onClick={() => {
                  void handleRunUninstall(false);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                <span>{t.uninstallDeleteAllBtn}</span>
              </button>
              <button
                type="button"
                disabled={uninstallBusy}
                onClick={() => setUninstallModalOpen(false)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                {TRANSLATIONS[lang].common.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      <IconGalleryModal
        open={showIconGallery}
        lang={lang}
        initialDark={settings.theme !== 'light'}
        onClose={() => setShowIconGallery(false)}
      />
    </div>
  );
}
