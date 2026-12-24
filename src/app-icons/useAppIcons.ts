/**
 * Offline bundled SVG app icon pack for DeskWell.
 * Raw vector SVG strings live in 8 categorized JSON files inside ./categories/
 * so GitHub sync stays fast while keeping 100% lossless vector quality.
 * Zero network requests, zero external CDN dependencies.
 */

const categoryModules = import.meta.glob('./categories/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, Record<string, string>>;

// Map icon slug -> raw <svg>...</svg> markup and category across all category files
const RAW_SVG_BY_SLUG: Record<string, string> = {};
const CATEGORY_BY_SLUG: Record<string, string> = {};
for (const [filePath, icons] of Object.entries(categoryModules)) {
  if (!icons || typeof icons !== 'object') continue;
  const match = filePath.match(/\/([^/]+)\.json$/);
  const category = match ? match[1] : 'other';
  for (const [slug, svg] of Object.entries(icons)) {
    if (typeof svg === 'string' && svg.trim().startsWith('<svg')) {
      const key = slug.toLowerCase();
      RAW_SVG_BY_SLUG[key] = svg;
      CATEGORY_BY_SLUG[key] = category;
    }
  }
}

const SVG_DATA_URL_CACHE: Record<string, string> = {};

function getSvgDataUrl(slug: string): string | null {
  const raw = RAW_SVG_BY_SLUG[slug];
  if (!raw) return null;
  if (!SVG_DATA_URL_CACHE[slug]) {
    SVG_DATA_URL_CACHE[slug] = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`;
  }
  return SVG_DATA_URL_CACHE[slug];
}

export const BUNDLED_ICON_COUNT = Object.keys(RAW_SVG_BY_SLUG).length;

export interface BundledIconEntry {
  slug: string;
  category: string;
}

export function getBundledIconCatalog(): BundledIconEntry[] {
  return Object.keys(RAW_SVG_BY_SLUG)
    .sort()
    .map((slug) => ({ slug, category: CATEGORY_BY_SLUG[slug] || 'other' }));
}

export function getBundledIconUrlBySlug(slug: string): string | null {
  return getSvgDataUrl(slug.toLowerCase());
}

// Friendly names, Windows executable names, and common aliases -> SVG slug
const APP_ALIASES: Record<string, string> = {
  // DeskWell
  deskwell: 'deskwell',
  'deskwell-rust': 'deskwell',
  'deskwell (rust)': 'deskwell',
  deskwellrust: 'deskwell',
  'ডেস্কওয়েল': 'deskwell',
  electron: 'deskwell',

  // AI Assistants
  antigravity: 'antigravity',
  'google antigravity': 'antigravity',
  'antigravity ide': 'antigravity',
  chatgpt: 'chatgpt',
  openai: 'chatgpt',
  'chatgpt desktop': 'chatgpt',
  claude: 'claude',
  anthropic: 'claude',
  'claude desktop': 'claude',
  'claude code': 'claudecode',
  claudecode: 'claudecode',
  gemini: 'googlegemini',
  'google gemini': 'googlegemini',
  perplexity: 'perplexity',
  deepseek: 'deepseek',
  copilot: 'microsoftcopilot',
  'microsoft copilot': 'microsoftcopilot',
  'github copilot': 'githubcopilot',
  windsurf: 'windsurf',
  ollama: 'ollama',
  cursor: 'cursor',
  poe: 'poe',
  grammarly: 'grammarly',
  'hugging face': 'huggingface',
  huggingface: 'huggingface',

  // Browsers
  chrome: 'googlechrome',
  'google chrome': 'googlechrome',
  msedge: 'microsoftedge',
  edge: 'microsoftedge',
  'microsoft edge': 'microsoftedge',
  firefox: 'firefox',
  'mozilla firefox': 'firefox',
  brave: 'brave',
  'brave browser': 'brave',
  opera: 'opera',
  'opera gx': 'operagx',
  operagx: 'operagx',
  safari: 'safari',
  vivaldi: 'vivaldi',
  arc: 'arc',
  tor: 'torbrowser',
  'tor browser': 'torbrowser',
  duckduckgo: 'duckduckgo',

  // Dev & Coding
  code: 'visualstudiocode',
  'vs code': 'visualstudiocode',
  vscode: 'visualstudiocode',
  'visual studio code': 'visualstudiocode',
  devenv: 'visualstudio',
  'visual studio': 'visualstudio',
  'android studio': 'androidstudio',
  studio64: 'androidstudio',
  intellij: 'intellijidea',
  'intellij idea': 'intellijidea',
  idea64: 'intellijidea',
  pycharm: 'pycharm',
  pycharm64: 'pycharm',
  webstorm: 'webstorm',
  phpstorm: 'phpstorm',
  sublime: 'sublimetext',
  'sublime text': 'sublimetext',
  subl: 'sublimetext',
  vim: 'vim',
  gvim: 'vim',
  neovim: 'neovim',
  nvim: 'neovim',
  git: 'git',
  'git bash': 'gitforwindows',
  github: 'github',
  gitlab: 'gitlab',
  postman: 'postman',
  insomnia: 'insomnia',
  docker: 'docker',
  'docker desktop': 'docker',
  kubernetes: 'kubernetes',
  node: 'nodedotjs',
  nodejs: 'nodedotjs',
  python: 'python',
  pythonw: 'python',
  unity: 'unity',
  'unity hub': 'unity',
  unreal: 'unrealengine',
  'unreal engine': 'unrealengine',
  godot: 'godotengine',
  eclipse: 'eclipseide',
  xcode: 'xcode',
  'notepad++': 'notepadplusplus',
  notepadplusplus: 'notepadplusplus',
  termius: 'termius',
  filezilla: 'filezilla',
  virtualbox: 'virtualbox',
  vmware: 'vmware',
  wireshark: 'wireshark',
  xampp: 'xampp',
  mysql: 'mysql',
  postgresql: 'postgresql',
  pgadmin: 'postgresql',
  mongodb: 'mongodb',
  codesandbox: 'codesandbox',
  wordpress: 'wordpress',

  // Creative, Video & Audio
  'adobe premiere pro': 'adobepremierepro',
  'premiere pro': 'adobepremierepro',
  premiere: 'adobepremierepro',
  afterfx: 'adobeaftereffects',
  'after effects': 'adobeaftereffects',
  'adobe after effects': 'adobeaftereffects',
  photoshop: 'adobephotoshop',
  'adobe photoshop': 'adobephotoshop',
  illustrator: 'adobeillustrator',
  'adobe illustrator': 'adobeillustrator',
  'adobe media encoder': 'adobemediaencoder',
  'media encoder': 'adobemediaencoder',
  lightroom: 'adobelightroom',
  'adobe lightroom': 'adobelightroom',
  indesign: 'adobeindesign',
  'adobe indesign': 'adobeindesign',
  audition: 'adobeaudition',
  'adobe audition': 'adobeaudition',
  acrobat: 'adobeacrobat',
  'adobe acrobat': 'adobeacrobat',
  'adobe acrobat reader': 'adobeacrobat',
  resolve: 'davinciresolve',
  'davinci resolve': 'davinciresolve',
  blender: 'blender',
  figma: 'figma',
  canva: 'canva',
  capcut: 'capcut',
  audacity: 'audacity',
  obs: 'obsstudio',
  obs64: 'obsstudio',
  'obs studio': 'obsstudio',
  gimp: 'gimp',
  inkscape: 'inkscape',
  krita: 'krita',
  'cinema 4d': 'cinema4d',
  cinema4d: 'cinema4d',
  sketch: 'sketch',
  framer: 'framer',
  autodesk: 'autodesk',
  autocad: 'autocad',
  winamp: 'winamp',

  // Communication & Social
  'whatsapp web': 'whatsappweb',
  whatsappweb: 'whatsappweb',
  'web.whatsapp': 'whatsappweb',
  'web.whatsapp.com': 'whatsappweb',
  whatsapp: 'whatsapp',
  'whatsapp.root': 'whatsapp',
  'whatsapp desktop': 'whatsapp',
  'whatsapp beta': 'whatsapp',
  telegram: 'telegram',
  'telegram desktop': 'telegram',
  discord: 'discord',
  slack: 'slack',
  zoom: 'zoom',
  'zoom workplace': 'zoom',
  messenger: 'messenger',
  signal: 'signal',
  viber: 'viber',
  wechat: 'wechat',
  line: 'line',
  teamspeak: 'teamspeak',
  teams: 'microsoftteams',
  'ms-teams': 'microsoftteams',
  'microsoft teams': 'microsoftteams',
  facebook: 'facebook',
  instagram: 'instagram',
  x: 'x',
  twitter: 'x',
  linkedin: 'linkedin',
  reddit: 'reddit',
  tiktok: 'tiktok',
  snapchat: 'snapchat',
  threads: 'threads',
  pinterest: 'pinterest',
  gmail: 'gmail',
  protonmail: 'protonmail',
  'proton mail': 'protonmail',
  thunderbird: 'thunderbird',
  'phone link': 'phonelink',
  phonelink: 'phonelink',
  phoneexperiencehost: 'phonelink',
  yourphone: 'phonelink',
  'your phone': 'phonelink',

  // Productivity, Office & Notes
  winword: 'microsoftword',
  word: 'microsoftword',
  'microsoft word': 'microsoftword',
  excel: 'microsoftexcel',
  'microsoft excel': 'microsoftexcel',
  powerpnt: 'microsoftpowerpoint',
  powerpoint: 'microsoftpowerpoint',
  'microsoft powerpoint': 'microsoftpowerpoint',
  onenote: 'microsoftonenote',
  'microsoft onenote': 'microsoftonenote',
  outlook: 'microsoftoutlook',
  'microsoft outlook': 'microsoftoutlook',
  onedrive: 'onedrive',
  notion: 'notion',
  obsidian: 'obsidian',
  trello: 'trello',
  asana: 'asana',
  clickup: 'clickup',
  linear: 'linear',
  jira: 'jira',
  confluence: 'confluence',
  miro: 'miro',
  evernote: 'evernote',
  todoist: 'todoist',
  ticktick: 'ticktick',
  airtable: 'airtable',
  google: 'google',
  'google docs': 'googledocs',
  'google sheets': 'googlesheets',
  'google slides': 'googleslides',
  'google drive': 'googledrive',
  'google calendar': 'googlecalendar',
  'google meet': 'googlemeet',
  dropbox: 'dropbox',
  icloud: 'icloud',
  mega: 'mega',
  bitwarden: 'bitwarden',
  '1password': '1password',
  keepassxc: 'keepassxc',
  zotero: 'zotero',
  mendeley: 'mendeley',

  // Media & Streaming
  youtube: 'youtube',
  'youtube music': 'youtubemusic',
  'youtube studio': 'youtubestudio',
  spotify: 'spotify',
  netflix: 'netflix',
  twitch: 'twitch',
  vlc: 'vlcmediaplayer',
  'vlc media player': 'vlcmediaplayer',
  plex: 'plex',
  soundcloud: 'soundcloud',
  'apple music': 'applemusic',
  crunchyroll: 'crunchyroll',
  stremio: 'stremio',
  kodi: 'kodi',
  jellyfin: 'jellyfin',
  bandcamp: 'bandcamp',

  // Gaming & Hardware
  steam: 'steam',
  steamwebhelper: 'steam',
  steamservice: 'steam',
  gameoverlayui: 'steam',
  dell: 'dell',
  'dell host': 'dell',
  dellhost: 'dell',
  'dell techhub': 'dell',
  'dell.techhub': 'dell',
  'dell supportassist': 'dell',
  dellsupportassist: 'dell',
  mydell: 'dell',
  epicgameslauncher: 'epicgames',
  'epic games': 'epicgames',
  ea: 'ea',
  'ea app': 'ea',
  ubisoft: 'ubisoft',
  'battle.net': 'battledotnet',
  battlenet: 'battledotnet',
  riot: 'riotgames',
  'riot client': 'riotgames',
  'league of legends': 'leagueoflegends',
  valorant: 'valorant',
  roblox: 'roblox',
  gog: 'gogdotcom',
  'gog galaxy': 'gogdotcom',
  'itch.io': 'itchdotio',
  nvidia: 'nvidia',
  'nvidia app': 'nvidia',
  amd: 'amd',
  'amd software': 'amdsoftware',
  amdsoftware: 'amdsoftware',
  adrenalin: 'amdsoftware',
  'amd adrenalin': 'amdsoftware',
  'amd software: adrenalin edition': 'amdsoftware',
  'ryzen master': 'amdryzenmaster',
  'amd ryzen master': 'amdryzenmaster',
  amdryzenmaster: 'amdryzenmaster',
  radeon: 'radeon',
  'radeon software': 'radeon',
  'amd radeon': 'radeon',
  intel: 'intel',
  razer: 'razer',
  asus: 'asus',
  myasus: 'myasus',
  'my asus': 'myasus',
  armourycrate: 'armourycrate',
  'armoury crate': 'armourycrate',
  aurasync: 'aurasync',
  'aura sync': 'aurasync',
  gputweak: 'gputweak',
  'gpu tweak': 'gputweak',
  'gpu tweak iii': 'gputweak',
  ghelper: 'ghelper',
  'g-helper': 'ghelper',
  'g helper': 'ghelper',
  'asus rog': 'republicofgamers',
  codeacademy: 'codecademy',
  'google ai studio': 'googleaistudio',
  'ai studio': 'googleaistudio',
  aistudio: 'googleaistudio',
  googleaistudio: 'googleaistudio',
  sheets: 'googlesheets',
  docs: 'googledocs',
  slides: 'googleslides',
  msi: 'msi',

  // OS, Remote, VPN & Utilities
  explorer: 'fileexplorer',
  'file explorer': 'fileexplorer',
  windowsterminal: 'windowsterminal',
  'windows terminal': 'windowsterminal',
  powershell: 'powershell',
  pwsh: 'powershell',
  windows: 'windows',
  apple: 'apple',
  finder: 'apple',
  linux: 'linux',
  ubuntu: 'ubuntu',
  debian: 'debian',
  archlinux: 'archlinux',
  fedora: 'fedora',
  teamviewer: 'teamviewer',
  anydesk: 'anydesk',
  rustdesk: 'rustdesk',
  nordvpn: 'nordvpn',
  protonvpn: 'protonvpn',
  'proton vpn': 'protonvpn',
  surfshark: 'surfshark',
  expressvpn: 'expressvpn',
  tailscale: 'tailscale',
  cloudflare: 'cloudflare',
  'cloudflare warp': 'cloudflare',
  qbittorrent: 'qbittorrent',
  '7zfm': '7zip',
  '7-zip': '7zip',
  '7zip': '7zip',
  autohotkey: 'autohotkey',
  sharex: 'sharex',
  hyper: 'hyper',

  // Windows Built-ins & Essentials
  cmd: 'commandprompt',
  'command prompt': 'commandprompt',
  notepad: 'notepad',
  calc: 'calculator',
  calculator: 'calculator',
  mspaint: 'paint',
  paint: 'paint',
  snippingtool: 'snippingtool',
  'snipping tool': 'snippingtool',
  screenclippinghost: 'snippingtool',
  taskmgr: 'taskmanager',
  'task manager': 'taskmanager',
  control: 'controlpanel',
  'control panel': 'controlpanel',
  systemsettings: 'settings',
  settings: 'settings',
  'microsoft store': 'microsoftstore',
  winstore: 'microsoftstore',
  photos: 'photos',
  'microsoft photos': 'photos',
  clock: 'clock',
  time: 'clock',
  winrar: 'winrar',
  rar: 'winrar',
  idm: 'idm',
  idman: 'idm',
  'internet download manager': 'idm',
  powertoys: 'powertoys',
  everything: 'everything',
  rufus: 'rufus',
  putty: 'putty',
  winscp: 'winscp',
  lightshot: 'lightshot',
  greenshot: 'greenshot',
  parsec: 'parsec',

  // Extra Creative, Video & Audio
  adobexd: 'adobexd',
  'adobe xd': 'adobexd',
  xd: 'adobexd',
  dreamweaver: 'adobedreamweaver',
  'adobe dreamweaver': 'adobedreamweaver',
  'creative cloud': 'adobecreativecloud',
  'adobe creative cloud': 'adobecreativecloud',
  filmora: 'wondersharefilmora',
  'wondershare filmora': 'wondersharefilmora',
  wondershare: 'wondershare',
  fl64: 'flstudio',
  'fl studio': 'flstudio',
  flstudio: 'flstudio',
  coreldraw: 'coreldraw',
  affinity: 'affinity',
  'affinity designer': 'affinity',
  'affinity photo': 'affinity',
  handbrake: 'handbrake',
  kdenlive: 'kdenlive',
  potplayer: 'potplayer',
  potplayermini64: 'potplayer',
  kmplayer: 'kmplayer',
  camtasia: 'camtasia',
  bandicam: 'bandicam',
  streamlabs: 'streamlabs',
  loom: 'loom',
  ffmpeg: 'ffmpeg',
  mpv: 'mpv',
  foobar2000: 'foobar2000',
  aseprite: 'aseprite',
  penpot: 'penpot',
  rive: 'rive',
  musescore: 'musescore',
  lmms: 'lmms',
  ardour: 'ardour',
  freecad: 'freecad',
  sketchup: 'sketchup',
  houdini: 'houdini',
  reaper: 'reaper',

  // Extra Dev, AI, Cloud & DB
  zed: 'zedindustries',
  vscodium: 'vscodium',
  codium: 'vscodium',
  emacs: 'gnuemacs',
  rider: 'rider',
  clion: 'clion',
  goland: 'goland',
  datagrip: 'datagrip',
  rubymine: 'rubymine',
  netbeans: 'apachenetbeanside',
  arduino: 'arduino',
  'arduino ide': 'arduino',
  jupyter: 'jupyter',
  anaconda: 'anaconda',
  rstudio: 'rstudioide',
  wezterm: 'wezterm',
  alacritty: 'alacritty',
  kitty: 'kitty',
  warp: 'warp',
  dbeaver: 'dbeaver',
  redis: 'redis',
  sqlite: 'sqlite',
  mariadb: 'mariadb',
  prisma: 'prisma',
  supabase: 'supabase',
  firebase: 'firebase',
  vercel: 'vercel',
  netlify: 'netlify',
  railway: 'railway',
  render: 'render',
  digitalocean: 'digitalocean',
  sourcetree: 'sourcetree',
  gitkraken: 'gitkraken',
  bruno: 'bruno',
  hoppscotch: 'hoppscotch',
  httpie: 'httpie',
  ngrok: 'ngrok',
  terraform: 'terraform',
  ansible: 'ansible',
  nginx: 'nginx',
  podman: 'podman',
  tauri: 'tauri',
  rust: 'rust',
  flutter: 'flutter',
  deno: 'deno',
  bun: 'bun',
  mistral: 'mistralai',
  langchain: 'langchain',
  pytorch: 'pytorch',
  tensorflow: 'tensorflow',
  n8n: 'n8n',
  zapier: 'zapier',
  raycast: 'raycast',
  alfred: 'alfred',

  // Extra Browsers, Security & Remote
  zen: 'zenbrowser',
  'zen browser': 'zenbrowser',
  librewolf: 'librewolf',
  chromium: 'chromium',
  mullvad: 'mullvad',
  adguard: 'adguard',
  wireguard: 'wireguard',
  openvpn: 'openvpn',
  zerotier: 'zerotier',
  malwarebytes: 'malwarebytes',
  bitdefender: 'bitdefender',
  kaspersky: 'kaspersky',
  avast: 'avast',
  norton: 'norton',
  dashlane: 'dashlane',
  lastpass: 'lastpass',
  transmission: 'transmission',
  deluge: 'deluge',
  utorrent: 'utorrent',
  bittorrent: 'bittorrent',
  localsend: 'localsend',
  wetransfer: 'wetransfer',
  nextcloud: 'nextcloud',
  syncthing: 'syncthing',

  // Extra Productivity, Social & Gaming
  libreoffice: 'libreoffice',
  soffice: 'libreoffice',
  onlyoffice: 'onlyoffice',
  openoffice: 'apacheopenoffice',
  logseq: 'logseq',
  joplin: 'joplin',
  anytype: 'anytype',
  excalidraw: 'excalidraw',
  'draw.io': 'diagramsdotnet',
  diagrams: 'diagramsdotnet',
  deepl: 'deepl',
  anki: 'anki',
  duolingo: 'duolingo',
  leetcode: 'leetcode',
  replit: 'replit',
  stackblitz: 'stackblitz',
  overleaf: 'overleaf',
  salesforce: 'salesforce',
  hubspot: 'hubspot',
  intercom: 'intercom',
  mailchimp: 'mailchimp',
  tuta: 'tuta',
  skype: 'skype',
  element: 'element',
  matrix: 'matrix',
  mattermost: 'mattermost',
  rocketchat: 'rocketchat',
  webex: 'webex',
  jitsi: 'jitsi',
  bluesky: 'bluesky',
  mastodon: 'mastodon',
  stackoverflow: 'stackoverflow',
  'stack overflow': 'stackoverflow',
  behance: 'behance',
  dribbble: 'dribbble',
  artstation: 'artstation',
  vimeo: 'vimeo',
  bilibili: 'bilibili',
  kick: 'kick',
  minecraft: 'minecraft',
  xbox: 'xbox',
  playstation: 'playstation',
  nintendo: 'nintendo',
  curseforge: 'curseforge',
  modrinth: 'modrinth',
  retroarch: 'retroarch',
  lutris: 'lutris',
  heroic: 'heroicgameslauncher',
  geforce: 'geforce',
  corsair: 'corsair',
  steelseries: 'steelseries',
  elgato: 'elgato',
  homeassistant: 'homeassistant',
  proxmox: 'proxmox',
  synology: 'synology',
  truenas: 'truenas',
  kalilinux: 'kalilinux',
  linuxmint: 'linuxmint',
  manjaro: 'manjaro',
  nixos: 'nixos',
  kde: 'kde',
  gnome: 'gnome',
  wine: 'wine',

  // Popular Steam & Epic Games (Bangladesh favorites & common Windows EXEs)
  gta5: 'gtav',
  gtav: 'gtav',
  'gta 5': 'gtav',
  'gta v': 'gtav',
  'grand theft auto v': 'gtav',
  'grand theft auto 5': 'gtav',
  playgtav: 'gtav',
  fivem: 'fivem',
  'fivem_gtaprocess': 'fivem',
  rdr2: 'rdr2',
  'red dead redemption 2': 'rdr2',
  'red dead redemption': 'rdr2',
  'delta force': 'deltaforce',
  deltaforce: 'deltaforce',
  deltaforceclient: 'deltaforce',
  'deltaforceclient-win64-shipping': 'deltaforce',
  'hawk ops': 'deltaforce',
  cs2: 'cs2',
  csgo: 'cs2',
  'counter-strike 2': 'cs2',
  'counter strike 2': 'cs2',
  'counter-strike': 'counterstrike',
  'valorant-win64-shipping': 'valorant',
  tslgame: 'pubg',
  'pubg battlegrounds': 'pubg',
  'pubg pc': 'pubg',
  r5apex: 'apexlegends',
  'apex legends': 'apexlegends',
  apexlegends: 'apexlegends',
  overwatch: 'overwatch2',
  'overwatch 2': 'overwatch2',
  overwatch2: 'overwatch2',
  rainbowsix: 'rainbowsixsiege',
  'rainbow six': 'rainbowsixsiege',
  'rainbow six siege': 'rainbowsixsiege',
  r6siege: 'rainbowsixsiege',
  'rocket league': 'rocketleague',
  rocketleague: 'rocketleague',
  fallguys: 'fallguys',
  'fall guys': 'fallguys',
  fallguys_client_game: 'fallguys',
  cod: 'callofduty',
  'call of duty': 'callofduty',
  callofduty: 'callofduty',
  'modern warfare': 'callofduty',
  'black ops': 'callofduty',
  warzone: 'warzone',
  fc25: 'fc25',
  'ea sports fc 25': 'fc25',
  fc24: 'fc24',
  'ea sports fc 24': 'fc24',
  fifa: 'fifa',
  'fifa 23': 'fifa',
  'fifa 22': 'fifa',
  efootball: 'efootball',
  'pes 2021': 'efootball',
  eldenring: 'eldenring',
  'elden ring': 'eldenring',
  cyberpunk2077: 'cyberpunk2077',
  'cyberpunk 2077': 'cyberpunk2077',
  cyberpunk: 'cyberpunk2077',
  witcher3: 'witcher3',
  'the witcher 3': 'witcher3',
  'witcher 3': 'witcher3',
  hogwartslegacy: 'hogwartslegacy',
  'hogwarts legacy': 'hogwartslegacy',
  b1: 'blackmythwukong',
  'black myth wukong': 'blackmythwukong',
  'black myth: wukong': 'blackmythwukong',
  wukong: 'blackmythwukong',
  genshinimpact: 'genshinimpact',
  'genshin impact': 'genshinimpact',
  starrail: 'honkaistarrail',
  'honkai star rail': 'honkaistarrail',
  'honkai: star rail': 'honkaistarrail',
  'wuthering waves': 'wutheringwaves',
  wutheringwaves: 'wutheringwaves',
  zenlesszonezero: 'zenlesszonezero',
  'zenless zone zero': 'zenlesszonezero',
  zzz: 'zenlesszonezero',
  gow: 'godofwar',
  'god of war': 'godofwar',
  godofwar: 'godofwar',
  gowr: 'godofwar',
  'spider-man': 'spiderman',
  spiderman: 'spiderman',
  'marvel spider-man': 'spiderman',
  tlou: 'thelastofus',
  'the last of us': 'thelastofus',
  ghostoftsushima: 'ghostoftsushima',
  'ghost of tsushima': 'ghostoftsushima',
  sekiro: 'sekiro',
  darksoulsiii: 'darksouls3',
  'dark souls 3': 'darksouls3',
  'dark souls iii': 'darksouls3',
  bg3: 'baldursgate3',
  bg3_dx11: 'baldursgate3',
  "baldur's gate 3": 'baldursgate3',
  baldursgate3: 'baldursgate3',
  palworld: 'palworld',
  'palworld-win64-shipping': 'palworld',
  rustclient: 'rustgame',
  dayz: 'dayz',
  dayz_x64: 'dayz',
  escapefromtarkov: 'escapefromtarkov',
  'escape from tarkov': 'escapefromtarkov',
  tarkov: 'escapefromtarkov',
  helldivers2: 'helldivers2',
  'helldivers 2': 'helldivers2',
  deadbydaylight: 'deadbydaylight',
  'dead by daylight': 'deadbydaylight',
  'deadbydaylight-win64-shipping': 'deadbydaylight',
  phasmophobia: 'phasmophobia',
  'lethal company': 'lethalcompany',
  lethalcompany: 'lethalcompany',
  repo: 'repo',
  'r.e.p.o.': 'repo',
  stardewvalley: 'stardewvalley',
  'stardew valley': 'stardewvalley',
  terraria: 'terraria',
  subnautica: 'subnautica',
  theforest: 'theforest',
  'the forest': 'theforest',
  sonsoftheforest: 'sonsoftheforest',
  'sons of the forest': 'sonsoftheforest',
  left4dead2: 'left4dead2',
  'left 4 dead 2': 'left4dead2',
  gmod: 'garrysmod',
  "garry's mod": 'garrysmod',
  garrysmod: 'garrysmod',
  portal2: 'portal2',
  'portal 2': 'portal2',
  hl2: 'halflife2',
  'half-life 2': 'halflife2',
  tf2: 'teamfortress2',
  'team fortress 2': 'teamfortress2',
  eurotrucks2: 'eurotrucksimulator2',
  'euro truck simulator 2': 'eurotrucksimulator2',
  ets2: 'eurotrucksimulator2',
  amtrucks: 'americantrucksimulator',
  'american truck simulator': 'americantrucksimulator',
  forzahorizon5: 'forzahorizon5',
  'forza horizon 5': 'forzahorizon5',
  forzahorizon4: 'forzahorizon5',
  assettocorsa: 'assettocorsa',
  'assetto corsa': 'assettocorsa',
  beamng: 'beamngdrive',
  'beamng.drive': 'beamngdrive',
  needforspeed: 'needforspeed',
  'need for speed': 'needforspeed',
  nfs: 'needforspeed',
  farmingsimulator: 'farmingsimulator',
  'farming simulator': 'farmingsimulator',
  cities: 'citiesskylines',
  'cities skylines': 'citiesskylines',
  'cities: skylines': 'citiesskylines',
  raft: 'raft',
  ittakestwo: 'ittakestwo',
  'it takes two': 'ittakestwo',
  awayout: 'awayout',
  'a way out': 'awayout',
  hollowknight: 'hollowknight',
  'hollow knight': 'hollowknight',
  hades: 'hades',
  cuphead: 'cuphead',
  celeste: 'celeste',
  undertale: 'undertale',
  geometrydash: 'geometrydash',
  'geometry dash': 'geometrydash',
  brawlhalla: 'brawlhalla',
  narakabladepoint: 'narakabladepoint',
  'naraka bladepoint': 'narakabladepoint',
  'naraka: bladepoint': 'narakabladepoint',
  'once human': 'oncehuman',
  oncehuman: 'oncehuman',
  marvelrivals: 'marvelrivals',
  'marvel rivals': 'marvelrivals',
  'marvel-win64-shipping': 'marvelrivals',
  thefinals: 'thefinals',
  'the finals': 'thefinals',
  deadlock: 'deadlock',
  warframe: 'warframe',
  destiny2: 'destiny2',
  'destiny 2': 'destiny2',
  warthunder: 'warthunder',
  'war thunder': 'warthunder',
  aces: 'warthunder',
  worldoftanks: 'worldoftanks',
  'world of tanks': 'worldoftanks',
  squadgame: 'squad',
  arma3: 'arma3',
  'arma 3': 'arma3',
  readyornot: 'readyornot',
  'ready or not': 'readyornot',
  huntshowdown: 'huntshowdown',
  'hunt showdown': 'huntshowdown',
  payday2: 'payday2',
  'payday 2': 'payday2',
  payday3: 'payday3',
  'payday 3': 'payday3',
  nms: 'nomanssky',
  "no man's sky": 'nomanssky',
  nomanssky: 'nomanssky',
  valheim: 'valheim',
  shootergame: 'arksurvival',
  'ark survival': 'arksurvival',
  sotgame: 'seaofthieves',
  'sea of thieves': 'seaofthieves',
  monsterhunterworld: 'monsterhunter',
  'monster hunter': 'monsterhunter',
  re4: 'residentevil4',
  'resident evil 4': 'residentevil4',
  dyinglight: 'dyinglight2',
  'dying light 2': 'dyinglight2',
  doometernal: 'doometernal',
  'doom eternal': 'doometernal',
  haloinfinite: 'haloinfinite',
  'halo infinite': 'haloinfinite',
  borderlands3: 'borderlands3',
  'borderlands 3': 'borderlands3',
  fallout4: 'fallout4',
  'fallout 4': 'fallout4',
  skyrimse: 'skyrim',
  skyrim: 'skyrim',
  hitman3: 'hitman',
  hitman: 'hitman',
  assassinscreed: 'assassinscreed',
  "assassin's creed": 'assassinscreed',
  acvalhalla: 'assassinscreed',
  farcry6: 'farcry',
  'far cry': 'farcry',
  watchdogs: 'watchdogs',
  'watch dogs': 'watchdogs',
  alanwake2: 'alanwake2',
  'alan wake 2': 'alanwake2',
  deathstranding: 'deathstranding',
  'death stranding': 'deathstranding',
  sifu: 'sifu',
  mk12: 'mortalkombat',
  'mortal kombat': 'mortalkombat',
  tekken8: 'tekken8',
  'tekken 8': 'tekken8',
  streetfighter6: 'streetfighter6',
  'street fighter 6': 'streetfighter6',
  chainedtogether: 'chainedtogether',
  'chained together': 'chainedtogether',
  'among us': 'amongus',
  amongus: 'amongus',
  'goose goose duck': 'goosegooseduck',
  goosegooseduck: 'goosegooseduck',
  bloonstd6: 'bloonstd6',
  'bloons td 6': 'bloonstd6',
  civilizationvi: 'civilization6',
  'civilization vi': 'civilization6',
  hoi4: 'heartsofiron4',
  'hearts of iron iv': 'heartsofiron4',
  ts4_x64: 'sims4',
  'the sims 4': 'sims4',
  'free fire': 'freefire',
  freefire: 'freefire',
  androidemulatoren: 'gameloop',
  gameloop: 'gameloop',
  'hd-player': 'bluestacks',
  bluestacks: 'bluestacks',
  dnplayer: 'ldplayer',
  ldplayer: 'ldplayer',
  nox: 'noxplayer',
  noxplayer: 'noxplayer',
  mumuplayer: 'mumuplayer',
  playnite: 'playnite',
  wemod: 'wemod',
  cheatengine: 'cheatengine',
  'cheat engine': 'cheatengine',
  vortex: 'vortex',
  ds4windows: 'ds4windows',
  exitlag: 'exitlag',
  gearup: 'gearup',
  'rockstar games': 'rockstargames',
  rockstarlauncher: 'rockstargames',
  'social club': 'rockstargames',
  osu: 'osu',
  'osu!': 'osu',

  // Extra PC Utilities, Creative, Dev, AI & Regional BD Apps
  msiafterburner: 'msiafterburner',
  'msi afterburner': 'msiafterburner',
  rtss: 'rivatuner',
  rivatuner: 'rivatuner',
  hwinfo64: 'hwinfo',
  hwinfo: 'hwinfo',
  cpuz: 'cpuz',
  'cpu-z': 'cpuz',
  gpuz: 'gpuz',
  'gpu-z': 'gpuz',
  diskinfo64: 'crystaldiskinfo',
  crystaldiskinfo: 'crystaldiskinfo',
  wiztree64: 'wiztree',
  wiztree: 'wiztree',
  treesizefree: 'treesize',
  treesize: 'treesize',
  teracopy: 'teracopy',
  revouninstaller: 'revouninstaller',
  'revo uninstaller': 'revouninstaller',
  wallpaper32: 'wallpaperengine',
  wallpaper64: 'wallpaperengine',
  'wallpaper engine': 'wallpaperengine',
  rainmeter: 'rainmeter',
  ccleaner64: 'ccleaner',
  ccleaner: 'ccleaner',
  voicemeeter: 'voicemeeter',
  krisp: 'krisp',
  ableton: 'abletonlive',
  'ableton live': 'abletonlive',
  'logic pro': 'logicpro',
  cubase: 'cubase',
  'studio one': 'studioone',
  'pro tools': 'protools',
  shotcut: 'shotcut',
  openshot: 'openshot',
  'mkvtoolnix-gui': 'mkvtoolnix',
  mkvtoolnix: 'mkvtoolnix',
  'capture one': 'captureone',
  paintdotnet: 'paintdotnet',
  'paint.net': 'paintdotnet',
  i_view64: 'irfanview',
  irfanview: 'irfanview',
  clipstudiopaint: 'clipstudiopaint',
  'clip studio paint': 'clipstudiopaint',
  zbrush: 'zbrush',
  solidworks: 'solidworks',
  fusion360: 'fusion360',
  'fusion 360': 'fusion360',
  clipchamp: 'clipchamp',
  foxitpdfreader: 'foxitreader',
  'foxit reader': 'foxitreader',
  sumatrapdf: 'sumatrapdf',
  wps: 'wpsoffice',
  'wps office': 'wpsoffice',
  terabox: 'terabox',
  pcloud: 'pcloud',
  calibre: 'calibre',
  typora: 'typora',
  'microsoft to do': 'microsofttodo',
  msaccess: 'microsoftaccess',
  visio: 'microsoftvisio',
  winproj: 'microsoftproject',
  mspub: 'microsoftpublisher',
  'avro keyboard': 'avro',
  avro: 'avro',
  bijoy: 'bijoy',
  'bijoy bayanno': 'bijoy',
  grok: 'grok',
  comfyui: 'comfyui',
  openwebui: 'openwebui',
  'github desktop': 'githubdesktop',
  githubdesktop: 'githubdesktop',
  fork: 'fork',
  mobaxterm: 'mobaxterm',
  tableplus: 'tableplus',
  heidisql: 'heidisql',
  navicat: 'navicat',
  mongodbcompass: 'mongodbcompass',
  'mongodb compass': 'mongodbcompass',
  winmerge: 'winmerge',
  imo: 'imo',
  bkash: 'bkash',
  nagad: 'nagad',
  daraz: 'daraz',
  pathao: 'pathao',
  chorki: 'chorki',
  hoichoi: 'hoichoi',
  toffee: 'toffee',
  disneyplus: 'disneyplus',
  'disney+': 'disneyplus',
  primevideo: 'primevideo',
  'prime video': 'primevideo',
  hotstar: 'hotstar',
  foodpanda: 'foodpanda',
  upwork: 'upwork',
  fiverr: 'fiverr',
};

const MATCH_KEYS = Object.keys(APP_ALIASES).sort((a, b) => b.length - a.length);

/**
 * Resolves a bundled offline SVG icon URL for a given app name or process name.
 * Returns null if no bundled icon matches.
 */
export function getBundledAppIconUrl(appName: string): string | null {
  if (!appName) return null;
  const cleaned = appName.replace(/\.exe$/i, '').trim().toLowerCase();
  if (!cleaned) return null;

  // 1. Exact alias match
  const exactAlias = APP_ALIASES[cleaned];
  if (exactAlias && RAW_SVG_BY_SLUG[exactAlias]) {
    return getSvgDataUrl(exactAlias);
  }

  // 2. Direct slug match (alphanumeric only)
  const slug = cleaned.replace(/[^a-z0-9]+/g, '');
  if (slug && RAW_SVG_BY_SLUG[slug]) {
    return getSvgDataUrl(slug);
  }

  // 3. Safe substring alias check for compound names (e.g. "WhatsApp Beta", "Adobe Premiere Pro 2025")
  for (const key of MATCH_KEYS) {
    if (key.length < 3) continue;
    if (cleaned.includes(key)) {
      const target = APP_ALIASES[key];
      if (target && RAW_SVG_BY_SLUG[target]) {
        return getSvgDataUrl(target);
      }
    }
  }

  return null;
}

/**
 * Convenience helper identifying DeskWell itself so the exact app logo always renders.
 */
export function isDeskWellApp(appName: string): boolean {
  const key = appName.replace(/\.exe$/i, '').trim().toLowerCase();
  return (
    key === 'deskwell' ||
    key === 'deskwell-rust' ||
    key === 'deskwell (rust)' ||
    key === 'deskwellrust' ||
    key === 'ডেস্কওয়েল' ||
    key === 'electron'
  );
}

export function getDeskWellLogoUrl(): string | null {
  return getSvgDataUrl('deskwell');
}

export interface WindowTitleIconMatch {
  slug: string;
  url: string;
  label: string;
}

const BROWSER_SLUGS = new Set([
  'googlechrome',
  'chromium',
  'microsoftedge',
  'firefox',
  'brave',
  'braveorigin',
  'opera',
  'operagx',
  'vivaldi',
  'arc',
  'safari',
  'torbrowser',
  'zenbrowser',
  'floorp',
  'librewolf',
  'duckduckgo',
  'ecosia',
  'kagi',
  'qwant',
  'searxng',
  'startpage',
  'ghostery',
  'waterfox',
  'ublockorigin',
]);

const GENERIC_TAB_NOISE = new Set([
  'new tab',
  'untitled',
  'home',
  'page',
  'settings',
  'downloads',
  'extensions',
  'history',
  'bookmarks',
  'incognito',
  'private',
  'inprivate',
  'personal',
  'work',
  'profile',
  'sign in',
  'log in',
  'login',
  'dashboard',
  'search',
]);

// High-signal safe word-boundary keywords for tab titles (prevents accidental substring hits)
const TITLE_DOMAIN_MAP: Array<[RegExp, string, string]> = [
  [/\bgoogle ai studio\b/i, 'googleaistudio', 'Google AI Studio'],
  [/\baistudio\.google\.com\b/i, 'googleaistudio', 'Google AI Studio'],
  [/\bai studio\b/i, 'googleaistudio', 'Google AI Studio'],
  [/\byoutube studio\b/i, 'youtubestudio', 'YouTube Studio'],
  [/\byoutube music\b/i, 'youtubemusic', 'YouTube Music'],
  [/\byoutube gaming\b/i, 'youtubegaming', 'YouTube Gaming'],
  [/\byoutube\b/i, 'youtube', 'YouTube'],
  [/\bgoogle sheets\b/i, 'googlesheets', 'Google Sheets'],
  [/\bgoogle docs\b/i, 'googledocs', 'Google Docs'],
  [/\bgoogle slides\b/i, 'googleslides', 'Google Slides'],
  [/\bgoogle drive\b/i, 'googledrive', 'Google Drive'],
  [/\bgoogle meet\b/i, 'googlemeet', 'Google Meet'],
  [/\bgoogle calendar\b/i, 'googlecalendar', 'Google Calendar'],
  [/\bgoogle tasks\b/i, 'googletasks', 'Google Tasks'],
  [/\bgoogle messages\b/i, 'googlemessages', 'Google Messages'],
  [/\bgoogle earth\b/i, 'googleearth', 'Google Earth'],
  [/\bgoogle gemini\b/i, 'googlegemini', 'Google Gemini'],
  [/\bgemini\b/i, 'googlegemini', 'Gemini'],
  [/\bwhatsapp web\b/i, 'whatsappweb', 'WhatsApp Web'],
  [/\bweb\.whatsapp\.com\b/i, 'whatsappweb', 'WhatsApp Web'],
  [/\bwhatsapp\b/i, 'whatsapp', 'WhatsApp'],
  [/\bclaude code\b/i, 'claudecode', 'Claude Code'],
  [/\bclaude\b/i, 'claude', 'Claude'],
  [/\bchatgpt\b/i, 'chatgpt', 'ChatGPT'],
  [/\bdeepseek\b/i, 'deepseek', 'DeepSeek'],
  [/\bperplexity\b/i, 'perplexity', 'Perplexity'],
  [/\bgrok\b/i, 'grok', 'Grok'],
  [/\bdeskwell\b/i, 'deskwell', 'DeskWell'],
  [/\bgithub\b/i, 'github', 'GitHub'],
  [/\bgitlab\b/i, 'gitlab', 'GitLab'],
  [/\bstackoverflow\b|\bstack overflow\b/i, 'stackoverflow', 'Stack Overflow'],
  [/\bfigma\b/i, 'figma', 'Figma'],
  [/\bcanva\b/i, 'canva', 'Canva'],
  [/\bnotion\b/i, 'notion', 'Notion'],
  [/\bgmail\b/i, 'gmail', 'Gmail'],
  [/\boutlook\b/i, 'microsoftoutlook', 'Outlook'],
  [/\bmicrosoft teams\b/i, 'microsoftteams', 'Microsoft Teams'],
  [/\bfacebook\b/i, 'facebook', 'Facebook'],
  [/\bmessenger\b/i, 'messenger', 'Messenger'],
  [/\binstagram\b/i, 'instagram', 'Instagram'],
  [/\blinkedin\b/i, 'linkedin', 'LinkedIn'],
  [/\breddit\b/i, 'reddit', 'Reddit'],
  [/\bx\.com\b|\btwitter\b/i, 'x', 'X'],
  [/\bdiscord\b/i, 'discord', 'Discord'],
  [/\btelegram\b/i, 'telegram', 'Telegram'],
  [/\bslack\b/i, 'slack', 'Slack'],
  [/\bnetflix\b/i, 'netflix', 'Netflix'],
  [/\bspotify\b/i, 'spotify', 'Spotify'],
  [/\btwitch\b/i, 'twitch', 'Twitch'],
  [/\bprime video\b/i, 'primevideo', 'Prime Video'],
  [/\bhotstar\b/i, 'hotstar', 'Hotstar'],
  [/\bchorki\b/i, 'chorki', 'Chorki'],
  [/\bhoichoi\b/i, 'hoichoi', 'Hoichoi'],
  [/\btoffee\b/i, 'toffee', 'Toffee'],
  [/\bcrunchyroll\b/i, 'crunchyroll', 'Crunchyroll'],
  [/\bwikipedia\b/i, 'wikipedia', 'Wikipedia'],
  [/\btrello\b/i, 'trello', 'Trello'],
  [/\bjira\b/i, 'jira', 'Jira'],
  [/\blinear\b/i, 'linear', 'Linear'],
  [/\bvercel\b/i, 'vercel', 'Vercel'],
  [/\bnetlify\b/i, 'netlify', 'Netlify'],
  [/\bcloudflare\b/i, 'cloudflare', 'Cloudflare'],
  [/\bsupabase\b/i, 'supabase', 'Supabase'],
  [/\bfirebase\b/i, 'firebase', 'Firebase'],
  [/\bupwork\b/i, 'upwork', 'Upwork'],
  [/\bfiverr\b/i, 'fiverr', 'Fiverr'],
  [/\bdaraz\b/i, 'daraz', 'Daraz'],
  [/\bbkash\b/i, 'bkash', 'bKash'],
  [/\bnagad\b/i, 'nagad', 'Nagad'],
  [/\bpathao\b/i, 'pathao', 'Pathao'],
  [/\bfoodpanda\b/i, 'foodpanda', 'foodpanda'],
  [/\baliexpress\b/i, 'aliexpress', 'AliExpress'],
  [/\bnpm\b/i, 'npm', 'npm'],
  [/\bdocker\b/i, 'docker', 'Docker'],
  [/\bcolab\b/i, 'googlecolab', 'Google Colab'],
  [/\bgoogle translate\b/i, 'googletranslate', 'Google Translate'],
  [/\bgoogle maps\b/i, 'googlemaps', 'Google Maps'],
  [/\bgoogle photos\b/i, 'googlephotos', 'Google Photos'],
  [/\bgoogle\b/i, 'google', 'Google'],
];

const BROWSER_SUFFIX_RE =
  /\s+[-–—|]\s+(?:google chrome|chromium|microsoft edge|mozilla firefox|brave|opera gx|opera|vivaldi|arc|tor browser|zen browser|floorp|librewolf|safari|duckduckgo)\s*$/i;

function resolveSlugForName(name: string): string | null {
  const cleaned = name.replace(/\.exe$/i, '').trim().toLowerCase();
  if (!cleaned) return null;
  if (isDeskWellApp(cleaned)) return 'deskwell';
  const alias = APP_ALIASES[cleaned];
  if (alias && RAW_SVG_BY_SLUG[alias]) return alias;
  const slug = cleaned.replace(/[^a-z0-9]+/g, '');
  if (slug && RAW_SVG_BY_SLUG[slug]) return slug;
  for (const key of MATCH_KEYS) {
    if (key.length < 3) continue;
    if (cleaned.includes(key)) {
      const target = APP_ALIASES[key];
      if (target && RAW_SVG_BY_SLUG[target]) return target;
    }
  }
  return null;
}

function prettySlugLabel(slug: string): string {
  return slug.replace(/([a-z])([A-Z])/g, '$1 $2');
}

/**
 * Extracts bundled offline SVG icons matching websites/apps mentioned inside a
 * browser window title (e.g. "Q4 Budget — Google Sheets - Google Chrome" ->
 * [Google Sheets], "DeskWell — Google AI Studio - Google Chrome" ->
 * [Google AI Studio, DeskWell]). Returns [] when nothing matches our database.
 */
export function resolveWindowTitleIcons(
  appName: string,
  windowTitle?: string,
  maxIcons = 2
): WindowTitleIconMatch[] {
  if (!windowTitle || !appName) return [];
  const hostSlug = resolveSlugForName(appName);
  if (!hostSlug || !BROWSER_SLUGS.has(hostSlug)) return [];

  // Clean notification counts like "(3) " and trailing browser name
  let cleaned = windowTitle
    .replace(/^\(\d+\+?\)\s*/, '')
    .replace(BROWSER_SUFFIX_RE, '')
    .trim();
  if (!cleaned) return [];

  const segments = cleaned
    .split(/\s+(?:[-–—|·•]|::)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const results: WindowTitleIconMatch[] = [];
  const seen = new Set<string>([hostSlug]);

  const tryAdd = (slug: string | null, label: string) => {
    if (!slug || seen.has(slug) || !RAW_SVG_BY_SLUG[slug]) return;
    if (BROWSER_SLUGS.has(slug) && slug === hostSlug) return;
    const url = getSvgDataUrl(slug);
    if (!url) return;
    seen.add(slug);
    results.push({ slug, url, label });
  };

  // Pass 1: exact segment matches from right to left (browsers usually place site name last)
  for (let i = segments.length - 1; i >= 0 && results.length < maxIcons; i--) {
    const seg = segments[i];
    const low = seg.toLowerCase();
    if (GENERIC_TAB_NOISE.has(low) || low.length < 2) continue;

    if (isDeskWellApp(low)) {
      tryAdd('deskwell', 'DeskWell');
      continue;
    }

    const exactAlias = APP_ALIASES[low];
    if (exactAlias && RAW_SVG_BY_SLUG[exactAlias]) {
      // Avoid matching single generic letters unless explicitly mapped
      if (low.length >= 3 || low === 'x' || low === 'vk') {
        tryAdd(exactAlias, seg);
        continue;
      }
    }

    const directSlug = low.replace(/[^a-z0-9]+/g, '');
    if (directSlug.length >= 4 && RAW_SVG_BY_SLUG[directSlug]) {
      tryAdd(directSlug, seg);
      continue;
    }

    // Check high-signal domain/product keywords inside the segment
    for (const [re, slug, label] of TITLE_DOMAIN_MAP) {
      if (results.length >= maxIcons) break;
      if (re.test(seg)) {
        tryAdd(slug, label);
      }
    }
  }

  // Pass 2: if nothing found via segments, run word-boundary scan over full cleaned title
  if (results.length === 0) {
    for (const [re, slug, label] of TITLE_DOMAIN_MAP) {
      if (results.length >= maxIcons) break;
      if (re.test(cleaned)) {
        tryAdd(slug, label);
      }
    }
  }

  // Reorder DeskWell / Google AI Studio cleanly (keep natural site-first display order)
  return results.map((r) => ({ ...r, label: r.label || prettySlugLabel(r.slug) }));
}

const NON_GAME_GAMING_SLUGS = new Set([
  'nvidia',
  'geforce',
  'razer',
  'steelseries',
  'hyperx',
  'coolermaster',
  'alienware',
  'republicofgamers',
  'steamdb',
  'steamworks',
  'pcgamingwiki',
  'igdb',
  'boardgamegeek',
  'protondb',
  'youtubegaming',
  'facebookgaming',
  'retroachievements',
  'modrinth',
  'curseforge',
  'thunderstore',
  'vortex',
  'gamebanana',
  'gamejolt',
]);

/**
 * Returns true if the given app name resolves to a bundled web browser icon.
 */
export function isBrowserApp(appName: string): boolean {
  const slug = resolveSlugForName(appName);
  return Boolean(slug && BROWSER_SLUGS.has(slug));
}

/**
 * Returns true if the given app name resolves to a bundled game icon
 * (excludes hardware utilities & game wiki/mod tools).
 */
export function isBundledGamingApp(appName: string): boolean {
  const slug = resolveSlugForName(appName);
  if (!slug || NON_GAME_GAMING_SLUGS.has(slug)) return false;
  return CATEGORY_BY_SLUG[slug] === 'gaming';
}
