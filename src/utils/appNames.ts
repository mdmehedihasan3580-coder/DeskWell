/**
 * Maps raw OS executable/process names to clean, readable app names and consistent colors.
 * 100% offline — zero network requests or icon CDN fetches.
 */

import type { AppCategory } from '../types';

const FRIENDLY_NAMES: Record<string, string> = {
  // AI Apps & Assistants
  antigravity: 'Antigravity',
  'google antigravity': 'Antigravity',
  'antigravity ide': 'Antigravity',
  chatgpt: 'ChatGPT',
  openai: 'ChatGPT',
  'chatgpt desktop': 'ChatGPT',
  claude: 'Claude',
  anthropic: 'Claude',
  'claude desktop': 'Claude',
  gemini: 'Gemini',
  'google gemini': 'Gemini',
  perplexity: 'Perplexity',
  deepseek: 'DeepSeek',
  copilot: 'Copilot',
  'microsoft copilot': 'Copilot',
  windsurf: 'Windsurf',
  ollama: 'Ollama',
  'lm studio': 'LM Studio',
  lmstudio: 'LM Studio',
  // Browsers & Dev Tools
  chrome: 'Google Chrome',
  'google chrome': 'Google Chrome',
  msedge: 'Microsoft Edge',
  edge: 'Microsoft Edge',
  firefox: 'Firefox',
  brave: 'Brave Browser',
  opera: 'Opera',
  code: 'VS Code',
  'visual studio code': 'VS Code',
  cursor: 'Cursor',
  devenv: 'Visual Studio',
  // Creative & Video Editing
  'adobe premiere pro': 'Premiere Pro',
  'premiere pro': 'Premiere Pro',
  afterfx: 'After Effects',
  photoshop: 'Photoshop',
  illustrator: 'Illustrator',
  'adobe media encoder': 'Media Encoder',
  resolve: 'DaVinci Resolve',
  blender: 'Blender',
  figma: 'Figma',
  canva: 'Canva',
  capcut: 'CapCut',
  audacity: 'Audacity',
  obs64: 'OBS Studio',
  obs: 'OBS Studio',
  // Media, Chat & Productivity
  vlc: 'VLC Media Player',
  spotify: 'Spotify',
  discord: 'Discord',
  whatsapp: 'WhatsApp',
  'whatsapp.root': 'WhatsApp',
  telegram: 'Telegram',
  slack: 'Slack',
  teams: 'Microsoft Teams',
  'ms-teams': 'Microsoft Teams',
  zoom: 'Zoom',
  winword: 'Microsoft Word',
  excel: 'Microsoft Excel',
  powerpnt: 'PowerPoint',
  onenote: 'OneNote',
  outlook: 'Outlook',
  notion: 'Notion',
  obsidian: 'Obsidian',
  notepad: 'Notepad',
  'notepad++': 'Notepad++',
  explorer: 'File Explorer',
  windowsterminal: 'Windows Terminal',
  powershell: 'PowerShell',
  pwsh: 'PowerShell',
  cmd: 'Command Prompt',
  taskmgr: 'Task Manager',
  deskwell: 'DeskWell',
  'deskwell-rust': 'DeskWell (Rust)',
  'deskwell (rust)': 'DeskWell (Rust)',
  deskwellrust: 'DeskWell (Rust)',
  electron: 'DeskWell',
  finder: 'Finder',
  safari: 'Safari',
  terminal: 'Terminal',
  iterm2: 'iTerm2',
  steam: 'Steam',
  steamwebhelper: 'Steam',
  steamservice: 'Steam',
  gameoverlayui: 'Steam',
  phoneexperiencehost: 'Phone Link',
  yourphone: 'Phone Link',
  'phone link': 'Phone Link',
  dellhost: 'Dell Host',
  'dell host': 'Dell Host',
  'dell.techhub': 'Dell TechHub',
  dellsupportassist: 'Dell SupportAssist',
  mydell: 'MyDell',
};

const APP_COLOR_MAP: Record<string, string> = {
  // AI Apps
  Antigravity: '#4285F4',
  ChatGPT: '#10A37F',
  Claude: '#D97757',
  Gemini: '#4F46E5',
  Perplexity: '#20808D',
  DeepSeek: '#4D6BFE',
  Copilot: '#0EA5E9',
  Windsurf: '#0B9E8A',
  Ollama: '#1E293B',
  'LM Studio': '#7C3AED',
  // Dev & Browsers
  'VS Code': '#007ACC',
  Cursor: '#1E293B',
  'Visual Studio': '#68217A',
  'Google Chrome': '#0D9488',
  'Microsoft Edge': '#0078D7',
  Firefox: '#FF7139',
  'Brave Browser': '#FB542B',
  Opera: '#FF1B2D',
  // Creative
  'Premiere Pro': '#9999FF',
  'After Effects': '#9999FF',
  Photoshop: '#31A8FF',
  Illustrator: '#FF9A00',
  'Media Encoder': '#9999FF',
  'DaVinci Resolve': '#DC2626',
  Blender: '#EA7600',
  Figma: '#A259FF',
  Canva: '#00C4CC',
  CapCut: '#0F172A',
  'OBS Studio': '#302E31',
  // Media, Chat & System
  'VLC Media Player': '#FF8800',
  Spotify: '#1DB954',
  Discord: '#5865F2',
  WhatsApp: '#25D366',
  Telegram: '#26A5E4',
  Slack: '#611F69',
  'Microsoft Teams': '#5059C9',
  Zoom: '#2D8CFF',
  'Microsoft Word': '#2B579A',
  'Microsoft Excel': '#217346',
  PowerPoint: '#D24726',
  Notion: '#1E293B',
  Obsidian: '#7C3AED',
  'File Explorer': '#EAB308',
  'Windows Terminal': '#1E293B',
  PowerShell: '#012456',
  Steam: '#171A21',
  'Phone Link': '#0EA5E9',
  'Dell Host': '#007DB8',
  'Dell TechHub': '#007DB8',
  'Dell SupportAssist': '#007DB8',
  MyDell: '#007DB8',
  DeskWell: '#0D9488',
  'DeskWell (Rust)': '#0D9488',
};

const FALLBACK_COLORS = [
  '#0D9488',
  '#2563EB',
  '#7C3AED',
  '#0891B2',
  '#DB2777',
  '#D97706',
  '#16A34A',
  '#4F46E5',
  '#DC2626',
  '#0F766E',
  '#EA580C',
  '#6366F1',
];

export function formatFriendlyAppName(rawProcessName: string): string {
  const cleaned = rawProcessName.replace(/\.exe$/i, '').trim();
  if (!cleaned) return 'Unknown App';
  const key = cleaned.toLowerCase();
  if (FRIENDLY_NAMES[key]) return FRIENDLY_NAMES[key];

  // Title-case raw process name cleanly
  return cleaned
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getAppColor(appName: string): string {
  if (APP_COLOR_MAP[appName]) return APP_COLOR_MAP[appName];
  let hash = 0;
  for (let i = 0; i < appName.length; i++) {
    hash = (hash * 31 + appName.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

export const APP_CATEGORY_LIST: readonly AppCategory[] = [
  'creative',
  'coding_ai',
  'communication',
  'browser',
  'entertainment',
  'utility',
] as const;

export const CATEGORY_COLORS: Record<AppCategory, string> = {
  creative: '#8B5CF6',
  coding_ai: '#0D9488',
  communication: '#2563EB',
  browser: '#0891B2',
  entertainment: '#F59E0B',
  utility: '#64748B',
};

const DEFAULT_CATEGORY_MAP: Record<string, AppCategory> = {
  // Creative & Video
  'premiere pro': 'creative',
  'after effects': 'creative',
  photoshop: 'creative',
  illustrator: 'creative',
  'media encoder': 'creative',
  'davinci resolve': 'creative',
  blender: 'creative',
  figma: 'creative',
  canva: 'creative',
  capcut: 'creative',
  audacity: 'creative',
  'obs studio': 'creative',
  // Coding & AI
  'vs code': 'coding_ai',
  cursor: 'coding_ai',
  'visual studio': 'coding_ai',
  antigravity: 'coding_ai',
  chatgpt: 'coding_ai',
  claude: 'coding_ai',
  gemini: 'coding_ai',
  perplexity: 'coding_ai',
  deepseek: 'coding_ai',
  copilot: 'coding_ai',
  windsurf: 'coding_ai',
  ollama: 'coding_ai',
  'lm studio': 'coding_ai',
  'windows terminal': 'coding_ai',
  powershell: 'coding_ai',
  'command prompt': 'coding_ai',
  terminal: 'coding_ai',
  iterm2: 'coding_ai',
  'notepad++': 'coding_ai',
  notion: 'coding_ai',
  obsidian: 'coding_ai',
  'microsoft word': 'coding_ai',
  'microsoft excel': 'coding_ai',
  powerpoint: 'coding_ai',
  onenote: 'coding_ai',
  // Communication
  discord: 'communication',
  whatsapp: 'communication',
  telegram: 'communication',
  slack: 'communication',
  'microsoft teams': 'communication',
  zoom: 'communication',
  outlook: 'communication',
  'phone link': 'communication',
  // Browser
  'google chrome': 'browser',
  'microsoft edge': 'browser',
  firefox: 'browser',
  'brave browser': 'browser',
  opera: 'browser',
  safari: 'browser',
  // Entertainment
  spotify: 'entertainment',
  'vlc media player': 'entertainment',
  steam: 'entertainment',
  youtube: 'entertainment',
  netflix: 'entertainment',
};

export function getDefaultAppCategory(appName: string): AppCategory {
  const key = appName.trim().toLowerCase();
  if (DEFAULT_CATEGORY_MAP[key]) return DEFAULT_CATEGORY_MAP[key];
  if (/(premiere|afterfx|photoshop|illustrator|resolve|blender|figma|canva|capcut|obs)/.test(key)) {
    return 'creative';
  }
  if (/(code|cursor|studio|terminal|powershell|git|python|node|gpt|claude|gemini|deepseek|copilot|ollama)/.test(key)) {
    return 'coding_ai';
  }
  if (/(chrome|edge|firefox|brave|opera|safari|browser)/.test(key)) {
    return 'browser';
  }
  if (/(discord|whatsapp|telegram|slack|teams|zoom|mail|outlook|messenger)/.test(key)) {
    return 'communication';
  }
  if (/(steam|game|spotify|vlc|netflix|youtube|twitch|music|movie|player)/.test(key)) {
    return 'entertainment';
  }
  return 'utility';
}

export function getAppCategory(
  appName: string,
  overrides?: Record<string, AppCategory>
): AppCategory {
  const override = overrides?.[appName];
  if (override && APP_CATEGORY_LIST.includes(override)) return override;
  return getDefaultAppCategory(appName);
}

export function isProductiveCategory(category: AppCategory): boolean {
  return category === 'creative' || category === 'coding_ai';
}

