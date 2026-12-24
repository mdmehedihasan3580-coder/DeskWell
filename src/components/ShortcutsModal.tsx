import { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';
import type { AppSettings } from '../types';
import { TRANSLATIONS } from '../utils/i18n';

interface ShortcutsModalProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
}

interface ShortcutRow {
  keys: string[];
  labelEn: string;
  labelBn: string;
}

const GLOBAL_SHORTCUTS: ShortcutRow[] = [
  { keys: ['W'], labelEn: 'Log a glass of water', labelBn: 'এক গ্লাস পানি লগ করুন' },
  { keys: ['S'], labelEn: 'Log a stand-up break', labelBn: 'উঠে দাঁড়ানো লগ করুন' },
  { keys: ['B'], labelEn: 'Start a 2-minute break', labelBn: '২ মিনিটের বিরতি শুরু করুন' },
  { keys: ['P'], labelEn: 'Pause or resume tracking', labelBn: 'ট্র্যাকিং বিরতি বা চালু করুন' },
  { keys: ['?'], labelEn: 'Open this shortcuts guide', labelBn: 'এই শর্টকাট গাইডটি খুলুন' },
  { keys: ['Esc'], labelEn: 'Close open popup or dialog', labelBn: 'খোলা পপআপ বা ডায়ালগ বন্ধ করুন' },
];

const TIMELINE_SHORTCUTS: ShortcutRow[] = [
  { keys: ['Space'], labelEn: 'Hold & drag to pan timeline', labelBn: 'চেপে ধরে ড্র্যাগ করে টাইমলাইন সরান' },
  { keys: ['Esc'], labelEn: 'Clear selected time range', labelBn: 'সিলেক্ট করা সময়সীমা মুছে ফেলুন' },
];

export function ShortcutsModal({ open, settings, onClose }: ShortcutsModalProps) {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const renderGroup = (title: string, rows: ShortcutRow[]) => (
    <div>
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#A5BFBC]">
        {title}
      </h3>
      <div className="divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 dark:divide-[#25413E] dark:border-[#25413E] dark:bg-[#0F2120]">
        {rows.map((row) => (
          <div
            key={`${row.keys.join('-')}-${row.labelEn}`}
            className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
          >
            <span className="text-[#0B1919] dark:text-[#F5FAF9]">
              {lang === 'bn' ? row.labelBn : row.labelEn}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {row.keys.map((k) => (
                <kbd
                  key={k}
                  className="inline-flex min-w-[26px] items-center justify-center rounded-lg border border-slate-200 bg-white px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#0B1919] dark:border-[#25413E] dark:bg-[#142B2A] dark:text-[#D5FA42]"
                >
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1919]/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'কিবোর্ড শর্টকাট' : 'Keyboard Shortcuts'}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl animate-gentle-pop dark:border-[#25413E] dark:bg-[#142B2A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-6 py-4 dark:border-[#25413E]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#D5FA42]/20 text-[#6F8D00] dark:bg-[#D5FA42]/15 dark:text-[#D5FA42]">
              <Keyboard className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#0B1919] dark:text-[#F5FAF9]">
                {lang === 'bn' ? 'কিবোর্ড শর্টকাট' : 'Keyboard Shortcuts'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-[#A5BFBC]">
                {lang === 'bn' ? 'ইনপুট বক্সের বাইরে কাজ করে' : 'Active outside text inputs'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1919] dark:text-[#A5BFBC] dark:hover:bg-[#193533] dark:hover:text-[#F5FAF9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {renderGroup(lang === 'bn' ? 'সব পেজে' : 'Everywhere', GLOBAL_SHORTCUTS)}
          {renderGroup(lang === 'bn' ? 'টাইমলাইন পেজে' : 'Timeline View', TIMELINE_SHORTCUTS)}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-[#D5FA42] px-4 py-2 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
