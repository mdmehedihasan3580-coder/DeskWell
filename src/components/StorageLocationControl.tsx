import { useEffect, useState } from 'react';
import { FolderOpen, HardDrive, RefreshCw, RotateCcw } from 'lucide-react';
import type { DesktopStorageInfo, Language } from '../types';
import { interpolate, TRANSLATIONS } from '../utils/i18n';
import { formatDigits } from '../utils/time';

interface StorageLocationControlProps {
  lang: Language;
  useBengaliNumerals: boolean;
  compact?: boolean;
}

function formatBytesGB(bytes: number, lang: Language, bn: boolean): string {
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) {
    return `${formatDigits(gb.toFixed(1), lang, bn)} GB`;
  }
  const mb = Math.max(0, bytes / (1024 * 1024));
  return `${formatDigits(Math.round(mb), lang, bn)} MB`;
}

export function StorageLocationControl({
  lang,
  useBengaliNumerals,
  compact = false,
}: StorageLocationControlProps) {
  const t = TRANSLATIONS[lang].onboarding;
  const bridge = typeof window !== 'undefined' ? window.deskwellDesktop : undefined;
  const supportsDesktopStorage = Boolean(bridge?.getStorageInfo && bridge?.chooseStorageFolder);

  const [info, setInfo] = useState<DesktopStorageInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsRestart, setNeedsRestart] = useState(false);
  const [reusedExisting, setReusedExisting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!bridge?.getStorageInfo) return;
    let active = true;
    bridge
      .getStorageInfo()
      .then((res) => {
        if (active && res) setInfo(res);
      })
      .catch(() => {
        // Ignore
      });
    return () => {
      active = false;
    };
  }, [bridge]);

  const handleChoose = async () => {
    if (!bridge?.chooseStorageFolder) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await bridge.chooseStorageFolder();
      if (res.canceled) return;
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not update folder.');
        return;
      }
      const latest = bridge.getStorageInfo ? await bridge.getStorageInfo() : null;
      if (latest) setInfo(latest);
      if (res.requiresRestart) {
        setNeedsRestart(true);
        setReusedExisting(Boolean(res.reusedExisting));
      }
    } catch {
      setErrorMsg('Could not update folder.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!bridge?.resetStorageFolder) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await bridge.resetStorageFolder();
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not reset folder.');
        return;
      }
      const latest = bridge.getStorageInfo ? await bridge.getStorageInfo() : null;
      if (latest) setInfo(latest);
      if (res.requiresRestart) {
        setNeedsRestart(true);
        setReusedExisting(Boolean(res.reusedExisting));
      }
    } catch {
      setErrorMsg('Could not reset folder.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpen = () => {
    void bridge?.openStorageFolder?.();
  };

  const handleRelaunch = () => {
    bridge?.relaunchApp?.();
  };

  if (!supportsDesktopStorage) {
    return (
      <div className="rounded-xl border border-[#25413E]/20 bg-[#008477]/6 p-4 dark:border-[#25413E] dark:bg-[#0F2120]">
        <div className="flex items-start gap-3">
          <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#008477] dark:text-[#60E5C6]" />
          <p className="text-xs leading-relaxed text-slate-700 dark:text-[#A5BFBC]">
            {t.storageWebNote}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <HardDrive className="h-3.5 w-3.5 text-[#008477] dark:text-[#60E5C6]" />
            <span>{t.storageCurrentLabel}</span>
          </span>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="font-medium text-[#008477] dark:text-[#D5FA42]">
              {info?.isCustom ? t.storageCustomBadge : t.storageDefaultBadge}
            </span>
            {typeof info?.freeBytes === 'number' && info.freeBytes >= 0 && (
              <span className="font-mono-num text-slate-500 dark:text-slate-400">
                ·{' '}
                {interpolate(t.storageFreeSpace, {
                  size: formatBytesGB(info.freeBytes, lang, useBengaliNumerals),
                })}
              </span>
            )}
          </div>
        </div>
        <p className="font-mono-num mt-1.5 break-all text-xs text-slate-800 dark:text-slate-100">
          {info?.dataDir ?? '…'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleChoose();
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D5FA42] px-3.5 py-2 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A] disabled:opacity-50"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span>{t.storageChooseBtn}</span>
        </button>

        <button
          type="button"
          onClick={handleOpen}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <span>{t.storageOpenBtn}</span>
        </button>

        {info?.isCustom && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleReset();
            }}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t.storageResetBtn}</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-400">{errorMsg}</p>
      )}

      {needsRestart && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <span>{reusedExisting ? t.storageExistingReusedHint : t.storageRestartHint}</span>
          <button
            type="button"
            onClick={handleRelaunch}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-700"
          >
            <RefreshCw className="h-3 w-3" />
            <span>{t.storageRestartBtn}</span>
          </button>
        </div>
      )}
    </div>
  );
}
