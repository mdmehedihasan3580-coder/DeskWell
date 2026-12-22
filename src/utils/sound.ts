import type { SoundPreset } from '../types';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a gentle synthesized reminder tone using Web Audio API.
 * Requires no external audio assets and works offline / inside Electron or Tauri.
 */
export function playReminderSound(
  preset: SoundPreset,
  volume: number = 0.45,
  muted: boolean = false
): void {
  if (muted || preset === 'none' || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gainLevel = Math.min(0.4, Math.max(0.02, volume * 0.35));

  if (preset === 'chime') {
    const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(gainLevel, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.7);
    });
  } else if (preset === 'bell') {
    const freqs = [440, 880];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const peak = i === 0 ? gainLevel : gainLevel * 0.25;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  } else if (preset === 'soft') {
    const notes = [392, 493.88]; // G4 B4
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.2);
      gain.gain.setValueAtTime(0.0001, now + i * 0.2);
      gain.gain.linearRampToValueAtTime(gainLevel * 0.75, now + i * 0.2 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.2 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.2);
      osc.stop(now + i * 0.2 + 0.6);
    });
  }
}

/**
 * Plays a subtle positive pop when logging water or completing a break.
 */
export function playActionTick(volume: number = 0.25, muted: boolean = false): void {
  if (muted || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(587.33, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.min(0.18, volume * 0.2), now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.25);
}

/**
 * Plays a soft, soothing water-pouring swoosh followed by two delicate droplet plinks.
 * Synthesized offline via Web Audio API with zero external audio files.
 */
export function playWaterPourSound(volume: number = 0.5, muted: boolean = false): void {
  if (muted || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const level = Math.min(0.32, Math.max(0.03, volume * 0.3));

  // Filtered noise simulating a gentle stream pouring into a glass
  const duration = 0.55;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-ish smoothing for warmth
    last = (last + 0.08 * white) / 1.08;
    data[i] = last * 2.8;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(2.6, now);
  filter.frequency.setValueAtTime(480, now);
  filter.frequency.exponentialRampToValueAtTime(1280, now + 0.42);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.linearRampToValueAtTime(level * 0.65, now + 0.09);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + duration + 0.02);

  // Two delicate water-droplet plinks
  const drops = [
    { delay: 0.16, start: 620, end: 1120, peak: level * 0.42 },
    { delay: 0.34, start: 780, end: 1380, peak: level * 0.34 },
  ];
  for (const drop of drops) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(drop.start, now + drop.delay);
    osc.frequency.exponentialRampToValueAtTime(drop.end, now + drop.delay + 0.085);
    g.gain.setValueAtTime(0.0001, now + drop.delay);
    g.gain.linearRampToValueAtTime(drop.peak, now + drop.delay + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + drop.delay + 0.17);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + drop.delay);
    osc.stop(now + drop.delay + 0.2);
  }
}

/**
 * Plays a warm, uplifting soft two-note chime when logging a stand-up break.
 */
export function playStandChime(volume: number = 0.5, muted: boolean = false): void {
  if (muted || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const level = Math.min(0.28, Math.max(0.02, volume * 0.26));
  const notes = [392.0, 523.25]; // G4 -> C5

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const start = now + i * 0.11;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(level * (i === 0 ? 0.75 : 1), start + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.6);
  });
}

/**
 * Plays a serene, airy harmonic chord swell when completing a guided eye rest or break.
 */
export function playEyeRestCompleteSound(volume: number = 0.5, muted: boolean = false): void {
  if (muted || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const level = Math.min(0.22, Math.max(0.02, volume * 0.2));
  // Soft Fmaj7 airy voicing
  const chord = [349.23, 440.0, 523.25, 659.25];

  chord.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const start = now + i * 0.09;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(level * (i === 0 ? 0.9 : 0.72), start + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 1.85);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.95);
  });
}

/**
 * Plays a gentle celebratory arpeggio when a daily goal (water, stand, eye) is reached.
 */
export function playGoalReachedSound(volume: number = 0.5, muted: boolean = false): void {
  if (muted || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const level = Math.min(0.26, Math.max(0.02, volume * 0.24));
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const start = now + i * 0.085;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(level * 0.85, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.8);
  });
}
