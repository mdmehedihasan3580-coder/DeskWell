/**
 * Zero-dependency offline work report exporters (UTF-8 BOM CSV + clean printable HTML).
 */

import type { AppCategory, AppUsageSession, Language, SessionTag } from '../types';
import { formatClockTimeWithSeconds, formatDurationPrecise } from './time';
import { triggerDownload } from './storage';

const UTF8_BOM = '\uFEFF';

function saveGeneratedFile(
  filename: string,
  content: string,
  mimeType: string,
  filters: Array<{ name: string; extensions: string[] }>
): void {
  const saveNative =
    typeof window !== 'undefined' ? window.deskwellDesktop?.saveTextFile : undefined;
  if (saveNative) {
    void saveNative(content, filename, filters).catch(() => {
      triggerDownload(filename, content, mimeType);
    });
    return;
  }
  triggerDownload(filename, content, mimeType);
}

function csvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string | number | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface AppsReportRow {
  appName: string;
  category: AppCategory;
  categoryLabel: string;
  sessions: AppUsageSession[];
  totalSec: number;
  limitMinutes?: number;
}

export function exportAppsReportCsv(params: {
  dateKey: string;
  filterApp?: string | null;
  rows: AppsReportRow[];
  lang: Language;
  useBengaliNumerals: boolean;
}): void {
  const { dateKey, filterApp, rows, lang, useBengaliNumerals } = params;
  const header = [
    'Date',
    'App',
    'Category',
    'Start Time',
    'End Time',
    'Duration (min)',
    'Duration (formatted)',
    'Window Title',
  ];
  const lines: string[] = [header.map(csvCell).join(',')];

  for (const row of rows) {
    for (const s of row.sessions) {
      const durSec = Math.max(0, (s.endTs - s.startTs) / 1000);
      lines.push(
        [
          dateKey,
          row.appName,
          row.categoryLabel,
          formatClockTimeWithSeconds(s.startTs, lang, useBengaliNumerals),
          formatClockTimeWithSeconds(s.endTs, lang, useBengaliNumerals),
          (durSec / 60).toFixed(2),
          formatDurationPrecise(durSec, lang, useBengaliNumerals),
          s.windowTitle ?? '',
        ]
          .map(csvCell)
          .join(',')
      );
    }
  }

  const suffix = filterApp ? `-${filterApp.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : '';
  saveGeneratedFile(
    `deskwell-work-report-${dateKey}${suffix}.csv`,
    UTF8_BOM + lines.join('\r\n'),
    'text/csv;charset=utf-8',
    [{ name: 'CSV File', extensions: ['csv'] }]
  );
}

export function exportAppsReportHtml(params: {
  dateKey: string;
  filterApp?: string | null;
  rows: AppsReportRow[];
  totalSec: number;
  productivePct: number;
  lang: Language;
  useBengaliNumerals: boolean;
}): void {
  const { dateKey, filterApp, rows, totalSec, productivePct, lang, useBengaliNumerals } = params;
  const isBn = lang === 'bn';
  const title = isBn ? 'ডেস্কওয়েল কাজের রিপোর্ট' : 'DeskWell Work Report';
  const sub = filterApp
    ? `${dateKey} · ${filterApp}`
    : dateKey;

  const summaryRows = rows
    .map((r) => {
      const dur = formatDurationPrecise(r.totalSec, lang, useBengaliNumerals);
      const mins = (r.totalSec / 60).toFixed(1);
      const share = totalSec > 0 ? Math.round((r.totalSec / totalSec) * 100) : 0;
      return `<tr>
        <td>${escapeHtml(r.appName)}</td>
        <td>${escapeHtml(r.categoryLabel)}</td>
        <td class="num">${escapeHtml(r.sessions.length)}</td>
        <td class="num">${escapeHtml(mins)}m</td>
        <td class="num">${escapeHtml(dur)}</td>
        <td class="num">${escapeHtml(share)}%</td>
      </tr>`;
    })
    .join('');

  const detailRows = rows
    .flatMap((r) =>
      r.sessions.map((s) => {
        const durSec = Math.max(0, (s.endTs - s.startTs) / 1000);
        return `<tr>
          <td>${escapeHtml(r.appName)}</td>
          <td class="num">${escapeHtml(formatClockTimeWithSeconds(s.startTs, lang, useBengaliNumerals))}</td>
          <td class="num">${escapeHtml(formatClockTimeWithSeconds(s.endTs, lang, useBengaliNumerals))}</td>
          <td class="num">${escapeHtml(formatDurationPrecise(durSec, lang, useBengaliNumerals))}</td>
          <td class="muted">${escapeHtml(s.windowTitle ?? '—')}</td>
        </tr>`;
      })
    )
    .join('');

  const html = buildPrintableHtml({
    title,
    subtitle: sub,
    lang,
    summaryCards: [
      { label: isBn ? 'মোট সময়' : 'Total Time', value: formatDurationPrecise(totalSec, lang, useBengaliNumerals) },
      { label: isBn ? 'মোট অ্যাপ' : 'Apps', value: String(rows.length) },
      { label: isBn ? 'ফোকাস রেশিও' : 'Focus Ratio', value: `${productivePct}%` },
    ],
    bodyHtml: `
      <h2>${isBn ? 'অ্যাপভিত্তিক সারসংক্ষেপ' : 'Summary by App'}</h2>
      <table>
        <thead><tr>
          <th>${isBn ? 'অ্যাপ' : 'App'}</th>
          <th>${isBn ? 'ক্যাটাগরি' : 'Category'}</th>
          <th class="num">${isBn ? 'সেশন' : 'Sessions'}</th>
          <th class="num">${isBn ? 'মিনিট' : 'Minutes'}</th>
          <th class="num">${isBn ? 'মোট সময়' : 'Duration'}</th>
          <th class="num">${isBn ? 'শেয়ার' : 'Share'}</th>
        </tr></thead>
        <tbody>${summaryRows}</tbody>
      </table>
      <h2>${isBn ? 'সেশন তালিকা' : 'Session Log'}</h2>
      <table>
        <thead><tr>
          <th>${isBn ? 'অ্যাপ' : 'App'}</th>
          <th class="num">${isBn ? 'শুরু' : 'Start'}</th>
          <th class="num">${isBn ? 'শেষ' : 'End'}</th>
          <th class="num">${isBn ? 'স্থিতিকাল' : 'Duration'}</th>
          <th>${isBn ? 'উইন্ডো / ফাইল' : 'Window / File'}</th>
        </tr></thead>
        <tbody>${detailRows}</tbody>
      </table>`,
  });

  const suffix = filterApp ? `-${filterApp.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : '';
  saveGeneratedFile(
    `deskwell-work-report-${dateKey}${suffix}.html`,
    html,
    'text/html;charset=utf-8',
    [{ name: 'HTML Report', extensions: ['html'] }]
  );
}

export interface TimelineSelectionReportParams {
  dateKey: string;
  startTs: number;
  endTs: number;
  totalSec: number;
  activeSec: number;
  idleSec: number;
  breakSec: number;
  offSec: number;
  matchingTags: SessionTag[];
  lang: Language;
  useBengaliNumerals: boolean;
}

export function exportTimelineSelectionCsv(p: TimelineSelectionReportParams): void {
  const { dateKey, startTs, endTs, totalSec, activeSec, idleSec, breakSec, offSec, matchingTags, lang, useBengaliNumerals } = p;
  const rows: Array<Array<string | number>> = [
    ['Date', 'Start', 'End', 'Total (min)', 'Active (min)', 'Idle (min)', 'Break (min)', 'Off (min)', 'Tags'],
    [
      dateKey,
      formatClockTimeWithSeconds(startTs, lang, useBengaliNumerals),
      formatClockTimeWithSeconds(endTs, lang, useBengaliNumerals),
      (totalSec / 60).toFixed(2),
      (activeSec / 60).toFixed(2),
      (idleSec / 60).toFixed(2),
      (breakSec / 60).toFixed(2),
      (offSec / 60).toFixed(2),
      matchingTags.map((t) => t.label).join(' | '),
    ],
  ];

  const csv = UTF8_BOM + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  saveGeneratedFile(
    `deskwell-timeline-report-${dateKey}.csv`,
    csv,
    'text/csv;charset=utf-8',
    [{ name: 'CSV File', extensions: ['csv'] }]
  );
}

export function exportTimelineSelectionHtml(p: TimelineSelectionReportParams): void {
  const { dateKey, startTs, endTs, totalSec, activeSec, idleSec, breakSec, offSec, matchingTags, lang, useBengaliNumerals } = p;
  const isBn = lang === 'bn';
  const tagsHtml = matchingTags.length
    ? `<h2>${isBn ? 'নোট ও ট্যাগ' : 'Saved Notes & Tags'}</h2>
       <table><thead><tr><th>${isBn ? 'ট্যাগ' : 'Tag'}</th><th class="num">${isBn ? 'সময়' : 'Range'}</th></tr></thead>
       <tbody>${matchingTags
         .map(
           (tag) =>
             `<tr><td>${escapeHtml(tag.label)}</td><td class="num">${escapeHtml(
               formatClockTimeWithSeconds(tag.startTs, lang, useBengaliNumerals)
             )} – ${escapeHtml(
               formatClockTimeWithSeconds(tag.endTs, lang, useBengaliNumerals)
             )}</td></tr>`
         )
         .join('')}</tbody></table>`
    : '';

  const html = buildPrintableHtml({
    title: isBn ? 'ডেস্কওয়েল টাইমলাইন সিলেকশন রিপোর্ট' : 'DeskWell Timeline Selection Report',
    subtitle: `${dateKey} · ${formatClockTimeWithSeconds(startTs, lang, useBengaliNumerals)} – ${formatClockTimeWithSeconds(endTs, lang, useBengaliNumerals)}`,
    lang,
    summaryCards: [
      { label: isBn ? 'মোট সময়' : 'Total', value: formatDurationPrecise(totalSec, lang, useBengaliNumerals) },
      { label: isBn ? 'অ্যাক্টিভ' : 'Active', value: formatDurationPrecise(activeSec, lang, useBengaliNumerals) },
      { label: isBn ? 'আইডল' : 'Idle', value: formatDurationPrecise(idleSec, lang, useBengaliNumerals) },
      { label: isBn ? 'ব্রেক' : 'Break', value: formatDurationPrecise(breakSec, lang, useBengaliNumerals) },
    ],
    bodyHtml: `
      <h2>${isBn ? 'বিস্তারিত বিভাজন' : 'Breakdown'}</h2>
      <table>
        <thead><tr>
          <th>${isBn ? 'ধরন' : 'Metric'}</th>
          <th class="num">${isBn ? 'মিনিট' : 'Minutes'}</th>
          <th class="num">${isBn ? 'সময়' : 'Duration'}</th>
        </tr></thead>
        <tbody>
          <tr><td>${isBn ? 'অ্যাক্টিভ' : 'Active'}</td><td class="num">${(activeSec / 60).toFixed(2)}m</td><td class="num">${escapeHtml(formatDurationPrecise(activeSec, lang, useBengaliNumerals))}</td></tr>
          <tr><td>${isBn ? 'আইডল' : 'Idle'}</td><td class="num">${(idleSec / 60).toFixed(2)}m</td><td class="num">${escapeHtml(formatDurationPrecise(idleSec, lang, useBengaliNumerals))}</td></tr>
          <tr><td>${isBn ? 'ব্রেক' : 'Break'}</td><td class="num">${(breakSec / 60).toFixed(2)}m</td><td class="num">${escapeHtml(formatDurationPrecise(breakSec, lang, useBengaliNumerals))}</td></tr>
          <tr><td>${isBn ? 'বন্ধ / অফলাইন' : 'Off / Away'}</td><td class="num">${(offSec / 60).toFixed(2)}m</td><td class="num">${escapeHtml(formatDurationPrecise(offSec, lang, useBengaliNumerals))}</td></tr>
        </tbody>
      </table>
      ${tagsHtml}`,
  });

  saveGeneratedFile(
    `deskwell-timeline-report-${dateKey}.html`,
    html,
    'text/html;charset=utf-8',
    [{ name: 'HTML Report', extensions: ['html'] }]
  );
}

function buildPrintableHtml(params: {
  title: string;
  subtitle: string;
  lang: Language;
  summaryCards: Array<{ label: string; value: string }>;
  bodyHtml: string;
}): string {
  const cards = params.summaryCards
    .map(
      (c) =>
        `<div class="card"><div class="label">${escapeHtml(c.label)}</div><div class="val">${escapeHtml(c.value)}</div></div>`
    )
    .join('');

  return `<!doctype html>
<html lang="${escapeHtml(params.lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(params.title)}</title>
<style>
  body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0f172a;max-width:960px;margin:32px auto;padding:0 20px;line-height:1.5;background:#fff}
  header{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:2px solid #0d9488;padding-bottom:14px;margin-bottom:22px}
  h1{font-size:22px;margin:0}
  .sub{font-size:13px;color:#475569;margin-top:4px}
  .btn{background:#0d9488;color:#fff;border:0;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:24px}
  .card{border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;background:#f8fafc}
  .label{font-size:12px;color:#64748b}
  .val{font-size:18px;font-weight:700;margin-top:4px;font-variant-numeric:tabular-nums}
  h2{font-size:15px;margin:22px 0 8px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:left}
  th{background:#f1f5f9;font-weight:600;font-size:12px;color:#334155}
  .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
  .muted{color:#64748b;max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  footer{margin-top:28px;font-size:11px;color:#94a3b8;text-align:center}
  @media print{.btn{display:none}body{margin:10px auto}}
</style>
</head>
<body>
  <header>
    <div><h1>${escapeHtml(params.title)}</h1><div class="sub">${escapeHtml(params.subtitle)}</div></div>
    <button class="btn" onclick="window.print()">${params.lang === 'bn' ? 'প্রিন্ট / PDF' : 'Print / PDF'}</button>
  </header>
  <div class="grid">${cards}</div>
  ${params.bodyHtml}
  <footer>DeskWell · 100% Offline Local Report · ${escapeHtml(new Date().toLocaleString())}</footer>
</body>
</html>`;
}
