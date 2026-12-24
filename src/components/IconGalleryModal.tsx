import { useEffect, useMemo, useState } from 'react';
import { Check, Moon, Search, Sun, X } from 'lucide-react';
import {
  getBundledIconCatalog,
  getBundledIconUrlBySlug,
} from '../app-icons/useAppIcons';
import type { Language } from '../types';

interface IconGalleryModalProps {
  open: boolean;
  lang: Language;
  initialDark?: boolean;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<string, { en: string; bn: string }> = {
  all: { en: 'All', bn: 'সব' },
  gaming: { en: 'Gaming', bn: 'গেমিং' },
  'creative-media': { en: 'Creative & Media', bn: 'ক্রিয়েটিভ ও মিডিয়া' },
  browsers: { en: 'Browsers', bn: 'ব্রাউজার' },
  'social-communication': { en: 'Social & Chat', bn: 'সোশ্যাল ও চ্যাট' },
  'productivity-office': { en: 'Office & Notes', bn: 'অফিস ও নোটস' },
  'development-ai': { en: 'Dev & AI', bn: 'ডেভ ও AI' },
  'system-utilities': { en: 'System & OS', bn: 'সিস্টেম ও OS' },
  'apps-services': { en: 'Services', bn: 'সার্ভিস' },
};

const PAGE_STEP = 120;

export function IconGalleryModal({
  open,
  lang,
  initialDark = true,
  onClose,
}: IconGalleryModalProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [previewDark, setPreviewDark] = useState(initialDark);
  const [limit, setLimit] = useState(PAGE_STEP);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const catalog = useMemo(() => (open ? getBundledIconCatalog() : []), [open]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: catalog.length };
    for (const item of catalog) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [catalog]);

  const categoryOrder = useMemo(() => {
    const keys = Object.keys(CATEGORY_LABELS).filter((k) => k === 'all' || categoryCounts[k]);
    for (const k of Object.keys(categoryCounts)) {
      if (!keys.includes(k)) keys.push(k);
    }
    return keys;
  }, [categoryCounts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (q && !item.slug.includes(q) && !item.category.includes(q)) return false;
      return true;
    });
  }, [catalog, activeCategory, query]);

  const visible = useMemo(() => filtered.slice(0, limit), [filtered, limit]);

  useEffect(() => {
    setLimit(PAGE_STEP);
  }, [activeCategory, query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isBn = lang === 'bn';

  const handleCopy = (slug: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(slug).catch(() => {});
    }
    setCopiedSlug(slug);
    window.setTimeout(() => {
      setCopiedSlug((cur) => (cur === slug ? null : cur));
    }, 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-2 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0D1614]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 sm:text-lg">
              {isBn
                ? `আইকন গ্যালারি (${catalog.length}টি)`
                : `Icon Gallery (${catalog.length})`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'যেকোনো আইকনে ক্লিক করলে তার নাম কপি হবে—কোনোটা বদলাতে চাইলে নামটা পাঠিয়ে দিন।'
                : 'Click any icon to copy its slug name so you can tell us which ones to improve.'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewDark((d) => !d)}
              title={isBn ? 'ব্যাকগ্রাউন্ড পরিবর্তন' : 'Toggle preview background'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {previewDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {previewDark ? (isBn ? 'লাইট প্রিভিউ' : 'Light bg') : isBn ? 'ডার্ক প্রিভিউ' : 'Dark bg'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search & Category filters */}
        <div className="space-y-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isBn
                  ? 'আইকন খুঁজুন... (যেমন: chrome, taskmanager, gta, steam)'
                  : 'Search icons... (e.g. chrome, taskmanager, gta, steam)'
              }
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#008477] dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#F5FAF9] dark:focus:border-[#D5FA42]"
            />
          </div>

          <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
            {categoryOrder.map((cat) => {
              const label = CATEGORY_LABELS[cat]?.[lang] || cat;
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#D5FA42] text-[#0B1919] font-semibold'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#25413E] dark:bg-[#0F2120] dark:text-[#A5BFBC] dark:hover:bg-[#193533]'
                  }`}
                >
                  {label} <span className="opacity-75">({categoryCounts[cat] || 0})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid */}
        <div
          className={`flex-1 overflow-y-auto p-3 sm:p-5 ${
            previewDark ? 'bg-[#0B1919]' : 'bg-slate-100'
          }`}
        >
          {visible.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-slate-500">
              {isBn ? 'কোনো আইকন পাওয়া যায়নি।' : 'No matching icons found.'}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8">
                {visible.map((item) => {
                  const url = getBundledIconUrlBySlug(item.slug);
                  const isCopied = copiedSlug === item.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => handleCopy(item.slug)}
                      title={`${item.slug} (${item.category})`}
                      className={`group flex flex-col items-center gap-2 rounded-xl border p-2.5 transition-colors ${
                        previewDark
                          ? 'border-slate-800/80 bg-[#111A18] hover:border-teal-500/60 hover:bg-[#16221F]'
                          : 'border-slate-200 bg-white hover:border-teal-500 hover:bg-teal-50/40'
                      }`}
                    >
                      <div className="relative flex h-10 w-10 items-center justify-center">
                        {url && (
                          <img
                            src={url}
                            alt={item.slug}
                            loading="lazy"
                            draggable={false}
                            className="h-9 w-9 object-contain"
                          />
                        )}
                        {isCopied && (
                          <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-[#D5FA42]/92 text-[#0B1919]">
                            <Check className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`w-full truncate text-center text-[10px] font-medium ${
                          isCopied
                            ? 'text-[#6F8D00] dark:text-[#D5FA42]'
                            : previewDark
                              ? 'text-[#F5FAF9]'
                              : 'text-slate-700'
                        }`}
                      >
                        {isCopied ? (isBn ? 'কপি!' : 'Copied!') : item.slug}
                      </span>
                    </button>
                  );
                })}
              </div>

              {filtered.length > visible.length && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLimit((n) => n + PAGE_STEP)}
                    className="rounded-xl bg-[#D5FA42] px-4 py-2 text-xs font-semibold text-[#0B1919] transition-colors hover:bg-[#E2FF6A]"
                  >
                    {isBn
                      ? `আরও দেখুন (${filtered.length - visible.length}টি বাকি)`
                      : `Load more (${filtered.length - visible.length} remaining)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLimit(filtered.length)}
                    className={`rounded-xl border px-4 py-2 text-xs font-medium ${
                      previewDark
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isBn ? `সবগুলো একসাথে (${filtered.length})` : `Show all (${filtered.length})`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
