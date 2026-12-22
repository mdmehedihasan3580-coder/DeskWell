import type { AppSettings, DailyStats } from '../types';
import { formatDigits, formatFriendlyDate, getLastNDates } from './time';

interface WeeklyCardInput {
  dailyStats: Record<string, DailyStats>;
  settings: AppSettings;
  waterStreak: number;
  standStreak: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates and downloads a 1200x630 PNG weekly summary card completely offline
 * using HTML5 Canvas 2D.
 */
export function downloadWeeklySummaryCard({
  dailyStats,
  settings,
  waterStreak,
  standStreak,
}: WeeklyCardInput): Promise<void> {
  const lang = settings.language;
  const bn = settings.useBengaliNumerals;
  const isBn = lang === 'bn';
  const fontFamily = isBn
    ? '"Hind Siliguri", "Inter", system-ui, sans-serif'
    : '"Inter", system-ui, sans-serif';

  const dateKeys = getLastNDates(7);
  const weekStats = dateKeys.map((k) => dailyStats[k]).filter(Boolean);
  const divisor = Math.max(1, weekStats.length);

  const totalActiveSec = weekStats.reduce((sum, s) => sum + s.activeSeconds, 0);
  const avgActiveHours = (totalActiveSec / divisor / 3600).toFixed(1);
  const totalWater = weekStats.reduce((sum, s) => sum + s.waterCount, 0);
  const totalStands = weekStats.reduce((sum, s) => sum + s.standCount, 0);
  const totalEyes = weekStats.reduce((sum, s) => sum + s.eyeBreakCount, 0);
  const avgScore = Math.round(
    weekStats.reduce((sum, s) => sum + s.score, 0) / divisor
  );

  const rangeStart = formatFriendlyDate(dateKeys[0], lang, bn, {
    month: 'short',
    day: 'numeric',
  });
  const rangeEnd = formatFriendlyDate(dateKeys[dateKeys.length - 1], lang, bn, {
    month: 'short',
    day: 'numeric',
  });

  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve();

  // Soft calm teal background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0f766e');
  bg.addColorStop(0.55, '#0d9488');
  bg.addColorStop(1, '#0284c7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Decorative soft radial glow
  const glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 420);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(1040, 520, 20, 1040, 520, 380);
  glow2.addColorStop(0, 'rgba(52, 211, 153, 0.25)');
  glow2.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Main frosted white card container
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.fill();

  // Brand header badge
  drawRoundedRect(ctx, 96, 92, 48, 48, 14);
  const logoGrad = ctx.createLinearGradient(96, 92, 144, 140);
  logoGrad.addColorStop(0, '#14b8a6');
  logoGrad.addColorStop(1, '#059669');
  ctx.fillStyle = logoGrad;
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(120, 116, 12, Math.PI * 0.2, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(120, 109);
  ctx.lineTo(120, 116);
  ctx.lineTo(125, 119);
  ctx.stroke();

  // Brand name & title
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 30px ${fontFamily}`;
  ctx.fillText(isBn ? 'ডেস্কওয়েল' : 'DeskWell', 162, 118);

  ctx.fillStyle = '#64748b';
  ctx.font = `500 18px ${fontFamily}`;
  ctx.fillText(
    isBn ? 'সাপ্তাহিক সুস্থতা সারাংশ' : 'Weekly Wellness Summary',
    162,
    144
  );

  // Date range pill top right
  const rangeText = `${rangeStart} – ${rangeEnd}`;
  ctx.font = `600 18px ${fontFamily}`;
  const rangeWidth = ctx.measureText(rangeText).width;
  drawRoundedRect(ctx, width - 96 - rangeWidth - 40, 96, rangeWidth + 40, 44, 22);
  ctx.fillStyle = '#f0fdfa';
  ctx.fill();
  ctx.strokeStyle = '#99f6e4';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#0f766e';
  ctx.fillText(rangeText, width - 96 - rangeWidth - 20, 125);

  // 4 KPI Cards
  const kpis = [
    {
      label: isBn ? 'দৈনিক গড় স্ক্রিন' : 'Avg daily screen',
      value: `${formatDigits(avgActiveHours, lang, bn)}${isBn ? 'ঘ' : 'h'}`,
      color: '#059669',
      bg: '#ecfdf5',
    },
    {
      label: isBn ? 'মোট পানি পান' : 'Total water',
      value: `${formatDigits(totalWater, lang, bn)}`,
      sub: isBn ? 'গ্লাস' : 'glasses',
      color: '#2563eb',
      bg: '#eff6ff',
    },
    {
      label: isBn ? 'মোট উঠে দাঁড়ানো' : 'Stand-ups',
      value: `${formatDigits(totalStands, lang, bn)}`,
      sub: isBn ? 'বার' : 'times',
      color: '#0d9488',
      bg: '#f0fdfa',
    },
    {
      label: isBn ? 'গড় স্বাস্থ্য স্কোর' : 'Avg health score',
      value: `${formatDigits(avgScore, lang, bn)}`,
      sub: '/ 100',
      color: '#0284c7',
      bg: '#f0f9ff',
    },
  ];

  const cardGap = 24;
  const startX = 96;
  const totalInnerW = width - 192;
  const cardW = (totalInnerW - cardGap * 3) / 4;
  const cardY = 196;
  const cardH = 216;

  kpis.forEach((k, i) => {
    const x = startX + i * (cardW + cardGap);
    drawRoundedRect(ctx, x, cardY, cardW, cardH, 22);
    ctx.fillStyle = k.bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = `600 18px ${fontFamily}`;
    ctx.fillText(k.label, x + 26, cardY + 52);

    ctx.fillStyle = k.color;
    ctx.font = `700 56px ${fontFamily}`;
    ctx.fillText(k.value, x + 26, cardY + 132);

    if (k.sub) {
      ctx.fillStyle = '#64748b';
      ctx.font = `500 20px ${fontFamily}`;
      ctx.fillText(k.sub, x + 26, cardY + 172);
    }
  });

  // Footer streak summary strip
  drawRoundedRect(ctx, 96, 452, totalInnerW, 82, 20);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const daysWord = isBn ? 'দিন' : 'days';
  const streakText1 = isBn
    ? `পানি স্ট্রিক: ${formatDigits(waterStreak, lang, bn)} ${daysWord}`
    : `Water streak: ${formatDigits(waterStreak, lang, bn)} ${daysWord}`;
  const streakText2 = isBn
    ? `নড়াচড়া স্ট্রিক: ${formatDigits(standStreak, lang, bn)} ${daysWord}`
    : `Stand streak: ${formatDigits(standStreak, lang, bn)} ${daysWord}`;
  const eyeText = isBn
    ? `চোখের বিরতি: ${formatDigits(totalEyes, lang, bn)} বার`
    : `Eye breaks: ${formatDigits(totalEyes, lang, bn)}`;

  ctx.fillStyle = '#0f172a';
  ctx.font = `600 22px ${fontFamily}`;
  ctx.fillText(`💧  ${streakText1}`, 128, 501);
  ctx.fillText(`🧍  ${streakText2}`, 446, 501);
  ctx.fillText(`👀  ${eyeText}`, 790, 501);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `deskwell-weekly-${dateKeys[dateKeys.length - 1]}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, 'image/png');
  });
}
