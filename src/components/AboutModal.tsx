import { useEffect, useState } from 'react';
import { ExternalLink, Info, ShieldCheck, X } from 'lucide-react';
import { BUNDLED_ICON_COUNT } from '../app-icons/useAppIcons';
import type { AppSettings } from '../types';
import { TRANSLATIONS } from '../utils/i18n';
import { formatDigits } from '../utils/time';
import { DeskWellLogo } from './DeskWellLogo';

interface AboutModalProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
}

const RELEASE_PANEL_URL = 'https://software-release-panel.vercel.app/';
const FALLBACK_VERSION = '1.0.2';

export function AboutModal({ open, settings, onClose }: AboutModalProps) {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const t = TRANSLATIONS[lang];
  const [appVersion, setAppVersion] = useState<string>(FALLBACK_VERSION);

  const isDesktopApp = Boolean(
    typeof window !== 'undefined' && window.deskwellDesktop?.isDesktop
  );
  const platformLabel =
    typeof window !== 'undefined' && window.deskwellDesktop?.engine === 'rust'
      ? 'Rust Desktop'
      : isDesktopApp
        ? 'Electron Desktop'
        : lang === 'bn'
          ? 'ওয়েব অ্যাপ'
          : 'Web App';

  useEffect(() => {
    if (!open) return;
    const bridge = typeof window !== 'undefined' ? window.deskwellDesktop : undefined;
    let active = true;
    if (bridge?.getAppVersion) {
      bridge
        .getAppVersion()
        .then((ver) => {
          if (active && typeof ver === 'string' && ver.trim()) {
            setAppVersion(ver.trim().replace(/^v/i, ''));
          }
        })
        .catch(() => {});
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const formattedVersion = formatDigits(appVersion, lang, bn);
  const formattedIconCount = formatDigits(BUNDLED_ICON_COUNT, lang, bn);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1919]/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'অ্যাপ সম্পর্কে' : 'About DeskWell'}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl animate-gentle-pop dark:border-[#25413E] dark:bg-[#142B2A]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean flat header with official DeskWell Jade logo */}
        <div className="relative flex flex-col items-center px-6 pb-5 pt-7 text-center">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]"
          >
            <X className="h-4 w-4" />
          </button>

          <DeskWellLogo className="h-16 w-16 rounded-2xl ring-1 ring-black/5 dark:ring-[#25413E]" />

          <h2 className="mt-4 text-xl font-semibold tracking-tight text-[#0B1919] dark:text-[#F5FAF9]">
            {t.brandName}
          </h2>

          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-[#A5BFBC]">
            <span className="font-mono-num font-semibold text-[#008477] dark:text-[#D5FA42]">
              {lang === 'bn' ? `ভার্সন ${formattedVersion}` : `Version ${formattedVersion}`}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-[#25413E]">
              ·
            </span>
            <span>{platformLabel}</span>
          </div>

          <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-600 dark:text-[#A5BFBC]">
            {lang === 'bn'
              ? 'দৈনন্দিন কাজের মাঝে চোখ, পানি ও বিশ্রামের খেয়াল রাখার ১০০% অফলাইন এবং লোকাল-ফার্স্ট সঙ্গী।'
              : 'A calm, 100% offline, local-first companion for screen-time awareness, hydration, posture, and eye breaks.'}
          </p>
        </div>

        {/* Details & More Apps Link */}
        <div className="space-y-3 px-6 pb-6">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs dark:border-[#25413E] dark:bg-[#0F2120]">
            <span className="inline-flex items-center gap-2 font-medium text-[#0B1919] dark:text-[#F5FAF9]">
              <ShieldCheck className="h-4 w-4 text-[#008477] dark:text-[#60E5C6]" />
              <span>{lang === 'bn' ? 'প্রাইভেসি ও স্টোরেজ' : 'Privacy & Storage'}</span>
            </span>
            <span className="font-mono-num text-[11px] font-semibold text-[#6F8D00] dark:text-[#D5FA42]">
              {lang === 'bn'
                ? `১০০% অফলাইন · ${formattedIconCount} আইকন`
                : `100% Offline · ${formattedIconCount} icons`}
            </span>
          </div>

          {/* Developer's More Apps Release Panel Card */}
          <div className="rounded-2xl border border-[#008477]/25 bg-[#008477]/6 p-4 dark:border-[#25413E] dark:bg-[#0F2120]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#008477] dark:text-[#60E5C6]">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>{lang === 'bn' ? 'আমার আরও অ্যাপ' : 'More Apps by Developer'}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-[#A5BFBC]">
              {lang === 'bn'
                ? 'এই লিঙ্কে গেলে আমার বানানো আরও যেসব অ্যাপ আছে, সেগুলো দেখতে এবং সরাসরি ডাউনলোডও করতে পারবেন।'
                : 'Visit this link to explore and download more apps made by me.'}
            </p>
            <a
              href={RELEASE_PANEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D5FA42] px-4 py-2.5 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
            >
              <span className="truncate">
                {lang === 'bn' ? 'আরও অ্যাপ দেখুন ও ডাউনলোড করুন' : 'Browse & Download More Apps'}
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#0B1919]" />
            </a>
            <p className="mt-2 truncate text-center font-mono-num text-[10px] text-slate-500 dark:text-[#A5BFBC]">
              software-release-panel.vercel.app
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#F5FAF9] dark:hover:bg-[#193533]"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
