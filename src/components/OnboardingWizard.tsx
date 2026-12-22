import { useRef, useState } from 'react';
import { Bell, Check, ChevronLeft, ChevronRight, HardDrive, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import type { NotifPermission } from '../hooks/useNotifications';
import type { AppSettings, Language, Reminder } from '../types';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import { formatDigits } from '../utils/time';
import { StorageLocationControl } from './StorageLocationControl';

interface OnboardingWizardProps {
  open: boolean;
  settings: AppSettings;
  reminders: Reminder[];
  permission: NotifPermission;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleReminder: (id: string, enabled: boolean) => void;
  onRequestPermission: () => Promise<NotifPermission>;
  onImportBackup?: (jsonText: string) => boolean;
  onComplete: () => void;
}

const TOTAL_STEPS = 4;

export function OnboardingWizard({
  open,
  settings,
  reminders,
  permission,
  onUpdateSettings,
  onToggleReminder,
  onRequestPermission,
  onImportBackup,
  onComplete,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang].onboarding;

  if (!open) return null;

  const handleImportClick = async () => {
    if (!onImportBackup) return;
    setImportError('');
    const bridge = typeof window !== 'undefined' ? window.deskwellDesktop : undefined;
    if (bridge?.openBackupFile) {
      try {
        const res = await bridge.openBackupFile();
        if (res.canceled) return;
        if (!res.ok || !res.content) {
          setImportError(TRANSLATIONS[lang].settings.importDataError);
          return;
        }
        const ok = onImportBackup(res.content);
        if (ok) onComplete();
        else setImportError(TRANSLATIONS[lang].settings.importDataError);
      } catch {
        setImportError(TRANSLATIONS[lang].settings.importDataError);
      }
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportBackup) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportBackup(text);
      if (ok) onComplete();
      else setImportError(TRANSLATIONS[lang].settings.importDataError);
    };
    reader.onerror = () => setImportError(TRANSLATIONS[lang].settings.importDataError);
    reader.readAsText(file, 'utf-8');
  };

  const builtIn = reminders.filter((r) => !r.custom);

  const selectLanguage = (nextLang: Language) => {
    onUpdateSettings({ language: nextLang });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.welcomeTitle}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl animate-gentle-pop dark:border-slate-800/80 dark:bg-[#101917]/95 sm:p-7">
        {/* Progress bar & step count */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {interpolate(t.stepOf, {
              step: formatDigits(step, lang, bn),
              total: formatDigits(TOTAL_STEPS, lang, bn),
            })}
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`h-1.5 w-7 rounded-full transition-colors ${
                  n <= step
                    ? 'bg-teal-600 dark:bg-teal-400'
                    : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Welcome Message + Language */}
        {step === 1 && (
          <div className="mt-6">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-600/20">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  {t.welcomeBadge}
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  {t.welcomeTitle}
                </h2>
              </div>
            </div>

            <p className="mt-3.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.welcomeDesc}
            </p>

            <ul className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs text-slate-700 dark:border-slate-800/80 dark:bg-slate-900/50 dark:text-slate-200">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>{t.welcomeHighlight1}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>{t.welcomeHighlight2}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>{t.welcomeHighlight3}</span>
              </li>
            </ul>

            <p className="mt-5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.chooseLangLabel}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => selectLanguage('bn')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                  lang === 'bn'
                    ? 'border-teal-600 bg-teal-50/70 dark:border-teal-400 dark:bg-teal-500/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  বাংলা
                </span>
                <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  ডেস্কওয়েল
                </span>
              </button>
              <button
                type="button"
                onClick={() => selectLanguage('en')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                  lang === 'en'
                    ? 'border-teal-600 bg-teal-50/70 dark:border-teal-400 dark:bg-teal-500/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  English
                </span>
                <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  DeskWell
                </span>
              </button>
            </div>

            {lang === 'bn' && (
              <label className="mt-3.5 flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-sm dark:border-slate-800">
                <span className="text-slate-700 dark:text-slate-200">
                  {TRANSLATIONS.bn.settings.bengaliNumeralsLabel}
                </span>
                <input
                  type="checkbox"
                  checked={settings.useBengaliNumerals}
                  onChange={(e) => onUpdateSettings({ useBengaliNumerals: e.target.checked })}
                  className="h-4 w-4 accent-teal-600"
                />
              </label>
            )}

            {onImportBackup && (
              <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {t.importBackupHint}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void handleImportClick();
                    }}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-teal-950/50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t.importBackupBtn}</span>
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {importError && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    {importError}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Data & Cache Storage Location */}
        {step === 2 && (
          <div className="mt-6">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {t.storageTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.storageDesc}
            </p>
            <div className="mt-5">
              <StorageLocationControl lang={lang} useBengaliNumerals={bn} />
            </div>
          </div>
        )}

        {/* Step 3: Reminders */}
        {step === 3 && (
          <div className="mt-6">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {t.step2Title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.step2Desc}
            </p>

            <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {builtIn.map((r) => (
                <label
                  key={r.id}
                  className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl" aria-hidden="true">
                      {r.emoji}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {lang === 'bn' && r.nameBn ? r.nameBn : r.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {interpolate(TRANSLATIONS[lang].reminders.everyMinutes, {
                          m: formatDigits(r.intervalMinutes, lang, bn),
                        })}
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={(e) => onToggleReminder(r.id, e.target.checked)}
                    className="h-4 w-4 accent-teal-600"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Notifications */}
        {step === 4 && (
          <div className="mt-6">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {t.step3Title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.step3Desc}
            </p>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t.notifWhy}
                </p>
              </div>
            </div>

            <div className="mt-5">
              {permission === 'granted' ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <Check className="h-4 w-4" />
                  <span>{t.notifAllowedMsg}</span>
                </div>
              ) : permission === 'denied' || permission === 'unsupported' ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  {t.notifDeniedMsg}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void onRequestPermission();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                >
                  <Bell className="h-4 w-4" />
                  <span>{t.allowNotif}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Footer navigation */}
        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t.back}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="whitespace-nowrap rounded-lg px-2 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {t.skipForNow}
            </button>
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : s === 2 ? 3 : 4))}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <span>{t.next}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <Check className="h-4 w-4" />
              <span>{t.finish}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
