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

  // Deep Jade Dark background
  ctx.fillStyle = '#0B1919';
  ctx.fillRect(0, 0, width, height);

  // Main Jade Dark surface card container
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 28);
  ctx.fillStyle = '#142B2A';
  ctx.fill();
  ctx.strokeStyle = '#25413E';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand header badge (matches exact DeskWell Jade SVG)
  const logoX = 96;
  const logoY = 92;
  const logoSize = 52;
  ctx.save();
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 12);
  ctx.clip();
  ctx.fillStyle = '#008477';
  ctx.fillRect(logoX, logoY, logoSize, logoSize);
  const s = logoSize / 100;
  ctx.translate(logoX, logoY);
  ctx.scale(s, s);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // Arc center matching M36 23.8418 A31 31 0 1 0 64 23.8418
  const cy = 23.8418 + Math.sqrt(31 * 31 - 14 * 14);
  const aStart = Math.atan2(23.8418 - cy, 36 - 50);
  const aEnd = Math.atan2(23.8418 - cy, 64 - 50);
  ctx.arc(50, cy, 31, aStart, aEnd, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(32, 40);
  ctx.lineTo(50, 51.5);
  ctx.lineTo(68, 40);
  ctx.moveTo(50, 51.5);
  ctx.lineTo(50, 67);
  ctx.stroke();
  ctx.fillStyle = '#D5FA42';
  ctx.beginPath();
  ctx.arc(50, 20, 6.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Brand name & title
  ctx.fillStyle = '#F5FAF9';
  ctx.font = `700 30px ${fontFamily}`;
  ctx.fillText(isBn ? 'ডেস্কওয়েল' : 'DeskWell', 166, 118);

  ctx.fillStyle = '#A5BFBC';
  ctx.font = `500 18px ${fontFamily}`;
  ctx.fillText(
    isBn ? 'সাপ্তাহিক সুস্থতা সারাংশ' : 'Weekly Wellness Summary',
    166,
    144
  );

  // Date range badge top right
  const rangeText = `${rangeStart} – ${rangeEnd}`;
  ctx.font = `600 18px ${fontFamily}`;
  const rangeWidth = ctx.measureText(rangeText).width;
  drawRoundedRect(ctx, width - 96 - rangeWidth - 40, 96, rangeWidth + 40, 44, 12);
  ctx.fillStyle = '#0B1919';
  ctx.fill();
  ctx.strokeStyle = '#25413E';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#60E5C6';
  ctx.fillText(rangeText, width - 96 - rangeWidth - 20, 125);

  // 4 KPI Cards
  const kpis = [
    {
      label: isBn ? 'দৈনিক গড় স্ক্রিন' : 'Avg daily screen',
      value: `${formatDigits(avgActiveHours, lang, bn)}${isBn ? 'ঘ' : 'h'}`,
      color: '#60E5C6',
    },
    {
      label: isBn ? 'মোট পানি পান' : 'Total water',
      value: `${formatDigits(totalWater, lang, bn)}`,
      sub: isBn ? 'গ্লাস' : 'glasses',
      color: '#60E5C6',
    },
    {
      label: isBn ? 'মোট উঠে দাঁড়ানো' : 'Stand-ups',
      value: `${formatDigits(totalStands, lang, bn)}`,
      sub: isBn ? 'বার' : 'times',
      color: '#60E5C6',
    },
    {
      label: isBn ? 'গড় স্বাস্থ্য স্কোর' : 'Avg health score',
      value: `${formatDigits(avgScore, lang, bn)}`,
      sub: '/ 100',
      color: '#D5FA42',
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
    drawRoundedRect(ctx, x, cardY, cardW, cardH, 20);
    ctx.fillStyle = '#0B1919';
    ctx.fill();
    ctx.strokeStyle = i === 3 ? 'rgba(213, 250, 66, 0.35)' : '#25413E';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#A5BFBC';
    ctx.font = `600 18px ${fontFamily}`;
    ctx.fillText(k.label, x + 26, cardY + 52);

    ctx.fillStyle = k.color;
    ctx.font = `700 56px ${fontFamily}`;
    ctx.fillText(k.value, x + 26, cardY + 132);

    if (k.sub) {
      ctx.fillStyle = '#A5BFBC';
      ctx.font = `500 20px ${fontFamily}`;
      ctx.fillText(k.sub, x + 26, cardY + 172);
    }
  });

  // Footer streak summary strip
  drawRoundedRect(ctx, 96, 452, totalInnerW, 82, 18);
  ctx.fillStyle = '#0B1919';
  ctx.fill();
  ctx.strokeStyle = '#25413E';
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

  ctx.fillStyle = '#F5FAF9';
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
