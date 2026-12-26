const { app, BrowserWindow, Tray, Menu, ipcMain, powerMonitor, shell, nativeImage, screen, dialog, session } = require('electron');
const { spawn, execFile, execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// Lightweight Chromium flags to reduce idle background RAM footprint
app.commandLine.appendSwitch('disable-spell-checking');
app.commandLine.appendSwitch('disable-breakpad');
app.commandLine.appendSwitch('renderer-process-limit', '2');

// Capture OS default userData path BEFORE any custom redirection
const DEFAULT_USER_DATA_DIR = app.getPath('userData');
const STORAGE_POINTER_FILE = path.join(DEFAULT_USER_DATA_DIR, 'storage-location.json');
let activeDataDir = DEFAULT_USER_DATA_DIR;
let pendingStorageDir = null;

function readSavedCustomDataDir() {
  try {
    if (!fs.existsSync(STORAGE_POINTER_FILE)) return null;
    const raw = JSON.parse(fs.readFileSync(STORAGE_POINTER_FILE, 'utf8'));
    if (raw && typeof raw.dataDir === 'string' && raw.dataDir.trim()) {
      return path.resolve(raw.dataDir.trim());
    }
  } catch {
    // Ignore corrupt pointer file
  }
  return null;
}

function ensureWritableDirectory(dirPath) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    const probe = path.join(dirPath, `.deskwell-write-test-${Date.now()}`);
    fs.writeFileSync(probe, 'ok', 'utf8');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

// Redirect Chromium userData, sessionData, Local Storage & cache BEFORE app is ready
const savedCustomDir = readSavedCustomDataDir();
if (savedCustomDir && savedCustomDir !== DEFAULT_USER_DATA_DIR && ensureWritableDirectory(savedCustomDir)) {
  try {
    activeDataDir = savedCustomDir;
    app.setPath('userData', activeDataDir);
    app.setPath('sessionData', activeDataDir);
    app.setPath('cache', path.join(activeDataDir, 'cache'));
  } catch {
    activeDataDir = DEFAULT_USER_DATA_DIR;
  }
}

function getDiskFreeBytes(targetDir) {
  try {
    if (typeof fs.statfsSync === 'function') {
      const checkPath = fs.existsSync(targetDir) ? targetDir : path.dirname(targetDir);
      const stats = fs.statfsSync(checkPath);
      return Number(stats.bavail) * Number(stats.bsize);
    }
  } catch {
    // Non-fatal on older runtimes
  }
  return null;
}

function hasExistingDeskWellData(dirPath) {
  try {
    if (!dirPath || !fs.existsSync(dirPath)) return false;
    const levelDbDir = path.join(dirPath, 'Local Storage', 'leveldb');
    if (fs.existsSync(levelDbDir)) {
      const files = fs.readdirSync(levelDbDir);
      if (files.some((name) => name === 'CURRENT' || name.endsWith('.ldb') || name.endsWith('.log'))) {
        return true;
      }
    }
    const iconCacheFile = path.join(dirPath, 'app-icons-cache.json');
    if (fs.existsSync(iconCacheFile) && fs.statSync(iconCacheFile).size > 2) {
      return true;
    }
  } catch {
    // Treat unreadable paths cautiously as non-empty if folder has contents
  }
  return false;
}

function copyIfMissing(src, dest) {
  try {
    if (!fs.existsSync(src) || fs.existsSync(dest)) return;
    if (path.resolve(src) === path.resolve(dest)) return;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.cpSync(src, dest, { recursive: true, force: false, errorOnExist: false });
  } catch {
    // Best-effort migration without overwriting existing files
  }
}

function migrateEssentialData(fromDir, toDir) {
  if (!fromDir || !toDir || path.resolve(fromDir) === path.resolve(toDir)) return;
  copyIfMissing(path.join(fromDir, 'app-icons-cache.json'), path.join(toDir, 'app-icons-cache.json'));
  copyIfMissing(path.join(fromDir, 'Local Storage'), path.join(toDir, 'Local Storage'));
  copyIfMissing(path.join(fromDir, 'autostart-initialized.json'), path.join(toDir, 'autostart-initialized.json'));
}

function normalizeSelectedDataDir(selectedPath) {
  const resolved = path.resolve(selectedPath);
  const parsed = path.parse(resolved);
  // If user selected a bare drive root (e.g. D:\), create a clean DeskWellData subfolder
  if (resolved === parsed.root) {
    return path.join(resolved, 'DeskWellData');
  }
  return resolved;
}

let mainWindow = null;
let popupWindow = null;
let popupIdleDestroyTimer = null;
const POPUP_IDLE_DESTROY_MS = 120_000;
let pendingPopupPayload = null;
let tray = null;
let isQuitting = false;
let winTrackerProc = null;
let winTrackerQueue = [];
let winTrackerBuffer = '';
let winTrackerBroken = false;
let activeAppPollInFlight = false;
const appIconCache = new Map();
let iconCacheLoaded = false;
let iconCacheSaveTimer = null;
const MAX_DISK_ICON_CACHE = 120;
const ICON_CACHE_PATH = () => path.join(app.getPath('userData'), 'app-icons-cache.json');

function loadIconCacheFromDisk() {
  if (iconCacheLoaded) return;
  iconCacheLoaded = true;
  try {
    const file = ICON_CACHE_PATH();
    if (!fs.existsSync(file)) return;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (raw && typeof raw === 'object') {
      for (const [key, val] of Object.entries(raw)) {
        if (typeof val === 'string' && val.startsWith('data:image/')) {
          appIconCache.set(key, val);
        }
      }
    }
  } catch {
    // Non-fatal if cache file is unreadable
  }
}

function flushIconCacheToDisk() {
  if (iconCacheSaveTimer) {
    clearTimeout(iconCacheSaveTimer);
    iconCacheSaveTimer = null;
  }
  try {
    const entries = Array.from(appIconCache.entries()).filter(
      ([, val]) => typeof val === 'string' && val.startsWith('data:image/')
    );
    if (entries.length === 0) return;
    const trimmed = entries.slice(-MAX_DISK_ICON_CACHE);
    const obj = Object.fromEntries(trimmed);
    const file = ICON_CACHE_PATH();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(obj), 'utf8');
  } catch {
    // Ignore write failures gracefully
  }
}

function scheduleIconCacheSave() {
  if (iconCacheSaveTimer) return;
  iconCacheSaveTimer = setTimeout(() => {
    iconCacheSaveTimer = null;
    flushIconCacheToDisk();
  }, 1500);
}

const FIRST_RUN_FLAG = () => path.join(app.getPath('userData'), 'autostart-initialized.json');

function getAppIconPath() {
  const unpackedBase = path.join(__dirname, '..').replace('app.asar', 'app.asar.unpacked');
  const fileOrder = process.platform === 'win32'
    ? ['icon.ico', 'icon.png']
    : ['icon.png', 'icon.ico'];
  const candidates = [];
  for (const name of fileOrder) {
    candidates.push(path.join(unpackedBase, 'build', name));
    candidates.push(path.join(__dirname, '..', 'build', name));
  }
  return candidates.find((p) => fs.existsSync(p)) || undefined;
}

const WIN_RUN_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const WIN_STARTUP_APPROVED_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run';
const WIN_RUN_VALUE_NAME = 'DeskWell';
const LEGACY_WIN_RUN_NAMES = ['electron.app.DeskWell', 'com.deskwell.app'];

function getAutoStartExecutablePath() {
  // electron-builder portable EXEs unpack to a temp folder; PORTABLE_EXECUTABLE_FILE holds the real persistent EXE path
  const portablePath = process.env.PORTABLE_EXECUTABLE_FILE;
  if (typeof portablePath === 'string' && portablePath.trim() && fs.existsSync(portablePath.trim())) {
    return path.resolve(portablePath.trim());
  }
  return path.resolve(process.execPath);
}

function readAutoStartState() {
  try {
    const flagPath = FIRST_RUN_FLAG();
    if (!fs.existsSync(flagPath)) return null;
    const raw = JSON.parse(fs.readFileSync(flagPath, 'utf8'));
    if (raw && typeof raw === 'object') {
      return {
        enabled: typeof raw.enabled === 'boolean' ? raw.enabled : null,
        execPath: typeof raw.execPath === 'string' ? raw.execPath : '',
      };
    }
  } catch {
    // Ignore corrupt state file
  }
  return null;
}

function writeAutoStartState(enabled, execPath) {
  try {
    const flagPath = FIRST_RUN_FLAG();
    fs.mkdirSync(path.dirname(flagPath), { recursive: true });
    fs.writeFileSync(
      flagPath,
      JSON.stringify({
        enabled: Boolean(enabled),
        execPath: execPath || getAutoStartExecutablePath(),
        updatedAt: new Date().toISOString(),
      }),
      'utf8'
    );
  } catch {
    // Non-fatal
  }
}

function queryWinRegRunValue(name) {
  try {
    const out = execFileSync(
      'reg.exe',
      ['query', WIN_RUN_KEY, '/v', name],
      { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
    );
    return out && out.toLowerCase().includes(name.toLowerCase()) ? out : null;
  } catch {
    return null;
  }
}

function isWinStartupApprovedBlocked(name) {
  try {
    const out = execFileSync(
      'reg.exe',
      ['query', WIN_STARTUP_APPROVED_KEY, '/v', name],
      { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
    );
    // REG_BINARY starting with 03 (or odd first byte) means disabled in Task Manager -> Startup
    const match = out.match(/REG_BINARY\s+([0-9A-Fa-f]{2})/);
    if (!match) return false;
    const firstByte = parseInt(match[1], 16);
    return Number.isFinite(firstByte) && (firstByte & 1) === 1;
  } catch {
    return false;
  }
}

function getAutoStartEnabled() {
  try {
    if (process.platform === 'win32') {
      const hasPrimary = Boolean(queryWinRegRunValue(WIN_RUN_VALUE_NAME));
      if (hasPrimary) {
        return !isWinStartupApprovedBlocked(WIN_RUN_VALUE_NAME);
      }
      for (const legacy of LEGACY_WIN_RUN_NAMES) {
        if (queryWinRegRunValue(legacy) && !isWinStartupApprovedBlocked(legacy)) {
          return true;
        }
      }
      return false;
    }
    const exePath = getAutoStartExecutablePath();
    const withArgs = app.getLoginItemSettings({
      path: exePath,
      args: ['--hidden'],
    });
    if (withArgs.openAtLogin) return true;
    return Boolean(app.getLoginItemSettings().openAtLogin);
  } catch {
    return false;
  }
}

function setAutoStartEnabled(enabled) {
  const wantEnabled = Boolean(enabled);
  const exePath = getAutoStartExecutablePath();
  try {
    if (process.platform === 'win32') {
      // Remove legacy duplicate Run entries so Task Manager only shows one clean DeskWell item
      for (const legacy of LEGACY_WIN_RUN_NAMES) {
        try {
          execFileSync('reg.exe', ['delete', WIN_RUN_KEY, '/v', legacy, '/f'], {
            windowsHide: true,
            stdio: 'ignore',
          });
        } catch {
          // Entry didn't exist
        }
      }

      if (wantEnabled) {
        const cmdValue = `"${exePath}" --hidden`;
        execFileSync(
          'reg.exe',
          ['add', WIN_RUN_KEY, '/v', WIN_RUN_VALUE_NAME, '/t', 'REG_SZ', '/d', cmdValue, '/f'],
          { windowsHide: true, stdio: 'ignore' }
        );
        // Clear any Task Manager disabled override when user explicitly enables auto-start
        try {
          execFileSync(
            'reg.exe',
            ['delete', WIN_STARTUP_APPROVED_KEY, '/v', WIN_RUN_VALUE_NAME, '/f'],
            { windowsHide: true, stdio: 'ignore' }
          );
        } catch {
          // Not present
        }
      } else {
        try {
          execFileSync(
            'reg.exe',
            ['delete', WIN_RUN_KEY, '/v', WIN_RUN_VALUE_NAME, '/f'],
            { windowsHide: true, stdio: 'ignore' }
          );
        } catch {
          // Entry didn't exist
        }
      }

      const actual = getAutoStartEnabled();
      writeAutoStartState(actual, exePath);
      return actual;
    }

    app.setLoginItemSettings({
      openAtLogin: wantEnabled,
      openAsHidden: true,
      path: exePath,
      args: ['--hidden'],
    });
    const actual = getAutoStartEnabled();
    writeAutoStartState(actual, exePath);
    return actual;
  } catch {
    return false;
  }
}

function ensureDefaultAutoStartOnFirstRun() {
  if (!app.isPackaged) return;
  try {
    const exePath = getAutoStartExecutablePath();
    const saved = readAutoStartState();
    if (!saved) {
      const enabledNow = setAutoStartEnabled(true);
      if (enabledNow) {
        writeAutoStartState(true, exePath);
      }
      return;
    }
    // Respect explicit user disable; otherwise refresh stale Run-key path after move/update
    if (saved.enabled === true && saved.execPath && path.resolve(saved.execPath) !== exePath) {
      setAutoStartEnabled(true);
    }
  } catch {
    // Non-fatal if OS blocks login-item registration
  }
}

function showMainWindow() {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
}

function positionPopupCenter(win, width, height) {
  try {
    const cursor = screen.getCursorScreenPoint();
    const display = screen.getDisplayNearestPoint(cursor);
    const area = display.workArea;
    const x = Math.round(area.x + (area.width - width) / 2);
    const y = Math.round(area.y + (area.height - height) / 2);
    win.setBounds({ x, y, width, height });
  } catch {
    win.center();
  }
}

function computePopupHeight(payload) {
  let height = 370;
  if (payload && payload.hasBreakEligible) height += 46;
  if (payload && Array.isArray(payload.items) && payload.items.length > 1) {
    height += Math.min(4, payload.items.length) * 34 + 12;
  }
  return height;
}

function clearPopupIdleDestroyTimer() {
  if (popupIdleDestroyTimer) {
    clearTimeout(popupIdleDestroyTimer);
    popupIdleDestroyTimer = null;
  }
}

function hideReminderPopup() {
  pendingPopupPayload = null;
  clearPopupIdleDestroyTimer();
  if (popupWindow && !popupWindow.isDestroyed()) {
    popupWindow.hide();
    // Free Chromium renderer RAM when popup stays unused for 2 minutes
    popupIdleDestroyTimer = setTimeout(() => {
      popupIdleDestroyTimer = null;
      if (popupWindow && !popupWindow.isDestroyed() && !popupWindow.isVisible()) {
        popupWindow.destroy();
        popupWindow = null;
      }
    }, POPUP_IDLE_DESTROY_MS);
  }
}

function revealPopupWithPayload(payload) {
  if (!popupWindow || popupWindow.isDestroyed() || !payload) return;
  clearPopupIdleDestroyTimer();
  const width = 436;
  const height = computePopupHeight(payload);
  positionPopupCenter(popupWindow, width, height);
  popupWindow.webContents.send('deskwell:popup-data', payload);
  popupWindow.setAlwaysOnTop(true, 'screen-saver');
  try {
    popupWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } catch {
    // Not supported on all OS versions
  }
  popupWindow.show();
  popupWindow.setAlwaysOnTop(true, 'screen-saver');
  popupWindow.moveTop();
  popupWindow.focus();
}

function showReminderPopup(payload) {
  if (!payload || typeof payload !== 'object') return;
  clearPopupIdleDestroyTimer();
  pendingPopupPayload = payload;

  // If the main DeskWell window is already visible & focused, the in-app modal handles it cleanly
  const mainIsFront =
    mainWindow &&
    !mainWindow.isDestroyed() &&
    mainWindow.isVisible() &&
    !mainWindow.isMinimized() &&
    mainWindow.isFocused();

  if (mainIsFront && !payload.force) {
    return;
  }

  const width = 436;
  const height = computePopupHeight(payload);

  if (popupWindow && !popupWindow.isDestroyed()) {
    revealPopupWithPayload(payload);
    return;
  }

  popupWindow = new BrowserWindow({
    width,
    height,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    show: false,
    title: 'DeskWell Reminder',
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'popup-preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  popupWindow.loadFile(path.join(__dirname, 'reminder-popup.html'));

  // Safety fallback in case deskwell:popup-ready misses or races on first cold load
  popupWindow.webContents.once('did-finish-load', () => {
    if (pendingPopupPayload && popupWindow && !popupWindow.isDestroyed() && !popupWindow.isVisible()) {
      revealPopupWithPayload(pendingPopupPayload);
    }
  });

  popupWindow.on('closed', () => {
    popupWindow = null;
  });
}

function createWindow() {
  const iconPath = getAppIconPath();

  mainWindow = new BrowserWindow({
    width: 1220,
    height: 790,
    minWidth: 900,
    minHeight: 620,
    title: 'DeskWell',
    backgroundColor: '#0B1919',
    icon: iconPath,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Keep reminder timers accurate even when minimized or hidden in tray
      backgroundThrottling: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    const launchedHidden = process.argv.some((a) => String(a).toLowerCase() === '--hidden');
    if (!launchedHidden) {
      mainWindow.show();
    }
  });

  // Open external http/https links in the default system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // Keep DeskWell alive in the system tray when closing the window
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (iconCacheSaveTimer) flushIconCacheToDisk();
      if (popupWindow && !popupWindow.isDestroyed() && !popupWindow.isVisible()) {
        clearPopupIdleDestroyTimer();
        popupWindow.destroy();
        popupWindow = null;
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function sendTrayAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('deskwell:tray-action', action);
  }
}

function rebuildTrayMenu() {
  if (!tray) return;
  const autoStart = getAutoStartEnabled();
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open DeskWell',
      click: () => showMainWindow(),
    },
    { type: 'separator' },
    {
      label: 'Log water (+1 glass)',
      click: () => sendTrayAction('water'),
    },
    {
      label: 'Log stand-up (+1)',
      click: () => sendTrayAction('stand'),
    },
    {
      label: 'Pause / Resume tracking',
      click: () => sendTrayAction('toggle-pause'),
    },
    { type: 'separator' },
    {
      label: 'Start automatically with PC',
      type: 'checkbox',
      checked: autoStart,
      click: (menuItem) => {
        setAutoStartEnabled(menuItem.checked);
        rebuildTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit DeskWell',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);
}

function createTray() {
  const iconPath = getAppIconPath();
  const trayImage = iconPath
    ? (process.platform === 'win32' && iconPath.endsWith('.ico')
        ? iconPath
        : nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }))
    : nativeImage.createEmpty();
  tray = new Tray(trayImage);
  tray.setToolTip('DeskWell — Screen-time & Health Companion');
  tray.on('click', () => showMainWindow());
  tray.on('double-click', () => showMainWindow());
  rebuildTrayMenu();
}

const WIN_ACTIVE_APP_SCRIPT = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Drawing -ErrorAction SilentlyContinue
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class DeskWellWin32 {
  public delegate bool EnumChildProc(IntPtr hwnd, IntPtr lParam);
  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll")]
  public static extern bool EnumChildWindows(IntPtr hWndParent, EnumChildProc lpEnumFunc, IntPtr lParam);
  [DllImport("kernel32.dll", SetLastError = true)]
  public static extern IntPtr OpenProcess(uint dwDesiredAccess, bool bInheritHandle, uint dwProcessId);
  [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
  public static extern bool QueryFullProcessImageName(IntPtr hProcess, int dwFlags, StringBuilder lpExeName, ref int lpdwSize);
  [DllImport("kernel32.dll", SetLastError = true)]
  public static extern bool CloseHandle(IntPtr hObject);
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [StructLayout(LayoutKind.Sequential)]
  public struct MONITORINFO { public int cbSize; public RECT rcMonitor; public RECT rcWork; public uint dwFlags; }
  [DllImport("user32.dll")]
  public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")]
  public static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint dwFlags);
  [DllImport("user32.dll")]
  public static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO lpmi);
  [DllImport("user32.dll")]
  public static extern IntPtr GetDesktopWindow();
  [DllImport("user32.dll")]
  public static extern IntPtr GetShellWindow();

  public static bool IsFullscreenWindow(IntPtr hWnd) {
    if (hWnd == IntPtr.Zero || hWnd == GetDesktopWindow() || hWnd == GetShellWindow()) return false;
    RECT wRect;
    if (!GetWindowRect(hWnd, out wRect)) return false;
    IntPtr hMon = MonitorFromWindow(hWnd, 2);
    if (hMon == IntPtr.Zero) return false;
    MONITORINFO mi = new MONITORINFO();
    mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
    if (!GetMonitorInfo(hMon, ref mi)) return false;
    return wRect.Left <= mi.rcMonitor.Left && wRect.Top <= mi.rcMonitor.Top && wRect.Right >= mi.rcMonitor.Right && wRect.Bottom >= mi.rcMonitor.Bottom;
  }

  public static string GetExePath(uint pid) {
    IntPtr hProc = OpenProcess(0x1000, false, pid);
    if (hProc == IntPtr.Zero) return "";
    try {
      StringBuilder sb = new StringBuilder(1024);
      int size = sb.Capacity;
      if (QueryFullProcessImageName(hProc, 0, sb, ref size)) {
        return sb.ToString();
      }
      return "";
    } finally {
      CloseHandle(hProc);
    }
  }

  public static uint ResolveRealChildPid(IntPtr parentHwnd, uint parentPid) {
    uint found = parentPid;
    EnumChildWindows(parentHwnd, (child, lp) => {
      uint childPid = 0;
      GetWindowThreadProcessId(child, out childPid);
      if (childPid > 0 && childPid != parentPid) {
        found = childPid;
        return false;
      }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
"@
while ($null -ne ($line = [Console]::In.ReadLine())) {
  try {
    if ($line.StartsWith("ICON:")) {
      $targetPath = $line.Substring(5).Trim()
      $dataUrl = ""
      if ($targetPath -and (Test-Path -LiteralPath $targetPath)) {
        $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($targetPath)
        if ($ico) {
          $bmp = $ico.ToBitmap()
          $ms = New-Object System.IO.MemoryStream
          $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
          $dataUrl = "data:image/png;base64," + [Convert]::ToBase64String($ms.ToArray())
          $ms.Dispose()
          $bmp.Dispose()
          $ico.Dispose()
        }
      }
      [Console]::Out.WriteLine((@{ iconDataUrl = $dataUrl } | ConvertTo-Json -Compress))
      continue
    }

    $hwnd = [DeskWellWin32]::GetForegroundWindow()
    if ($hwnd -eq [IntPtr]::Zero) {
      [Console]::Out.WriteLine("{}")
      continue
    }
    [uint32]$procId = 0
    [DeskWellWin32]::GetWindowThreadProcessId($hwnd, [ref]$procId) | Out-Null
    $sb = New-Object System.Text.StringBuilder 512
    [DeskWellWin32]::GetWindowText($hwnd, $sb, 512) | Out-Null
    $title = $sb.ToString()
    $procName = ""
    $exePath = ""
    if ($procId -gt 0) {
      $p = Get-Process -Id $procId -ErrorAction SilentlyContinue
      if ($p) {
        $procName = $p.ProcessName
        if ($procName -eq "ApplicationFrameHost") {
          $realPid = [DeskWellWin32]::ResolveRealChildPid($hwnd, $procId)
          if ($realPid -ne $procId) {
            $rp = Get-Process -Id $realPid -ErrorAction SilentlyContinue
            if ($rp) {
              $procId = $realPid
              $p = $rp
              $procName = $rp.ProcessName
            }
          }
        }
        $exePath = [DeskWellWin32]::GetExePath($procId)
        if (-not $exePath) {
          try { $exePath = $p.Path } catch {}
        }
      }
    }
    $isFull = [DeskWellWin32]::IsFullscreenWindow($hwnd)
    $obj = @{ processName = $procName; windowTitle = $title; exePath = $exePath; isFullscreen = $isFull }
    [Console]::Out.WriteLine(($obj | ConvertTo-Json -Compress))
  } catch {
    [Console]::Out.WriteLine("{}")
  }
}
`;

function stopWindowsTracker() {
  if (winTrackerProc) {
    try {
      winTrackerProc.kill();
    } catch {
      // Ignore
    }
    winTrackerProc = null;
  }
  while (winTrackerQueue.length > 0) {
    const resolve = winTrackerQueue.shift();
    resolve(null);
  }
}

function flushWinTrackerBuffer() {
  let newlineIdx = winTrackerBuffer.indexOf('\n');
  while (newlineIdx !== -1) {
    const line = winTrackerBuffer.slice(0, newlineIdx).trim();
    winTrackerBuffer = winTrackerBuffer.slice(newlineIdx + 1);
    const resolve = winTrackerQueue.shift();
    if (resolve) {
      try {
        const parsed = line ? JSON.parse(line) : null;
        if (parsed && typeof parsed.iconDataUrl === 'string') {
          resolve({ iconDataUrl: parsed.iconDataUrl });
        } else if (parsed && typeof parsed.processName === 'string' && parsed.processName.trim()) {
          const procName = parsed.processName.trim();
          const exePath = typeof parsed.exePath === 'string' ? parsed.exePath.trim() : '';
          resolve({
            appName: procName,
            processName: procName,
            windowTitle: typeof parsed.windowTitle === 'string' ? parsed.windowTitle.trim() : '',
            exePath,
            isFullscreen: Boolean(parsed.isFullscreen),
          });
        } else {
          resolve(null);
        }
      } catch {
        resolve(null);
      }
    }
    newlineIdx = winTrackerBuffer.indexOf('\n');
  }
}

function ensureWindowsTracker() {
  if (winTrackerBroken) return null;
  if (winTrackerProc && !winTrackerProc.killed) return winTrackerProc;
  try {
    const encoded = Buffer.from(WIN_ACTIVE_APP_SCRIPT, 'utf16le').toString('base64');
    winTrackerProc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }
    );
    winTrackerBuffer = '';
    winTrackerProc.stdout.setEncoding('utf8');
    winTrackerProc.stdout.on('data', (chunk) => {
      winTrackerBuffer += chunk;
      flushWinTrackerBuffer();
    });
    winTrackerProc.on('error', () => {
      winTrackerBroken = true;
      stopWindowsTracker();
    });
    winTrackerProc.on('exit', () => {
      winTrackerProc = null;
      while (winTrackerQueue.length > 0) {
        const resolve = winTrackerQueue.shift();
        resolve(null);
      }
    });
    return winTrackerProc;
  } catch {
    winTrackerBroken = true;
    return null;
  }
}

function sendWinTrackerCommand(commandLine, timeoutMs = 4000) {
  return new Promise((resolve) => {
    const proc = ensureWindowsTracker();
    if (!proc || !proc.stdin || !proc.stdin.writable) {
      resolve(null);
      return;
    }
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    let wrapped = null;
    const timer = setTimeout(() => {
      if (wrapped) {
        const idx = winTrackerQueue.indexOf(wrapped);
        if (idx !== -1) winTrackerQueue.splice(idx, 1);
      }
      done(null);
    }, timeoutMs);
    wrapped = (val) => {
      clearTimeout(timer);
      done(val);
    };
    winTrackerQueue.push(wrapped);
    try {
      proc.stdin.write(`${commandLine}\n`);
    } catch {
      clearTimeout(timer);
      const idx = winTrackerQueue.indexOf(wrapped);
      if (idx !== -1) winTrackerQueue.splice(idx, 1);
      done(null);
    }
  });
}

function getActiveAppWindows() {
  return sendWinTrackerCommand('POLL', 4000);
}

function getActiveAppMac() {
  return new Promise((resolve) => {
    const script =
      'tell application "System Events" to set frontApp to first application process whose frontmost is true\n' +
      'tell application "System Events" to set appName to name of frontApp\n' +
      'set appPath to ""\n' +
      'try\n' +
      'set appPath to POSIX path of (path to application appName)\n' +
      'end try\n' +
      'set winTitle to ""\n' +
      'try\n' +
      'tell application "System Events" to set winTitle to name of front window of frontApp\n' +
      'end try\n' +
      'return appName & "|||" & winTitle & "|||" & appPath';
    execFile('osascript', ['-e', script], { timeout: 1400 }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      const [appName = '', windowTitle = '', exePath = ''] = String(stdout).trim().split('|||');
      if (!appName.trim()) return resolve(null);
      resolve({
        appName: appName.trim(),
        processName: appName.trim(),
        windowTitle: windowTitle.trim(),
        exePath: exePath.trim(),
      });
    });
  });
}

function getActiveAppLinux() {
  return new Promise((resolve) => {
    execFile('xdotool', ['getactivewindow', 'getwindowname'], { timeout: 1000 }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      const title = String(stdout).trim();
      if (!title) return resolve(null);
      const parts = title.split(/\s[-—]\s/);
      const guess = parts[parts.length - 1] || title;
      execFile('xdotool', ['getactivewindow', 'getwindowpid'], { timeout: 600 }, (pidErr, pidOut) => {
        let exePath = '';
        if (!pidErr && pidOut) {
          const pid = String(pidOut).trim();
          if (/^\d+$/.test(pid)) {
            try {
              exePath = fs.readlinkSync(`/proc/${pid}/exe`);
            } catch {
              exePath = '';
            }
          }
        }
        resolve({
          appName: guess.slice(0, 48),
          processName: guess.slice(0, 48),
          windowTitle: title,
          exePath,
        });
      });
    });
  });
}

function resolveUwpManifestIconDataUrl(exePath) {
  if (process.platform !== 'win32' || !exePath) return '';
  if (!/\\WindowsApps\\/i.test(exePath)) return '';
  try {
    let dir = path.dirname(exePath);
    let manifestPath = '';
    for (let i = 0; i < 4; i++) {
      const candidate = path.join(dir, 'AppxManifest.xml');
      if (fs.existsSync(candidate)) {
        manifestPath = candidate;
        break;
      }
      const parent = path.dirname(dir);
      if (!parent || parent === dir) break;
      dir = parent;
    }
    if (!manifestPath) return '';
    const pkgRoot = path.dirname(manifestPath);
    const xml = fs.readFileSync(manifestPath, 'utf8');
    const relCandidates = [];
    const logoMatches = xml.matchAll(/(?:Square44x44Logo|Square150x150Logo|StoreLogo|Logo)\s*=\s*"([^"]+)"/gi);
    for (const m of logoMatches) {
      if (m[1]) relCandidates.push(m[1].replace(/[/\\]+/g, path.sep));
    }
    for (const rel of relCandidates) {
      const fullPath = path.join(pkgRoot, rel);
      let pickedFile = '';
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        pickedFile = fullPath;
      } else {
        const assetDir = path.dirname(fullPath);
        const baseName = path.basename(fullPath, path.extname(fullPath)).toLowerCase();
        if (fs.existsSync(assetDir)) {
          const files = fs.readdirSync(assetDir).filter((f) => {
            const lf = f.toLowerCase();
            return lf.endsWith('.png') && lf.startsWith(baseName);
          });
          // Prefer compact targetsize-48 / scale-200 / scale-100 PNGs for low memory
          const preferred =
            files.find((f) => /targetsize-48/i.test(f)) ||
            files.find((f) => /targetsize-64/i.test(f)) ||
            files.find((f) => /scale-200/i.test(f)) ||
            files.find((f) => /scale-100/i.test(f)) ||
            files[0];
          if (preferred) pickedFile = path.join(assetDir, preferred);
        }
      }
      if (pickedFile) {
        const img = nativeImage.createFromPath(pickedFile);
        if (img && !img.isEmpty()) {
          return img.resize({ width: 40, height: 40 }).toDataURL();
        }
      }
    }
  } catch {
    return '';
  }
  return '';
}

async function resolveExeIconDataUrl(exePath) {
  if (!exePath) return undefined;
  loadIconCacheFromDisk();
  const cacheKey = exePath.toLowerCase();
  if (appIconCache.has(cacheKey)) {
    const cached = appIconCache.get(cacheKey);
    return cached || undefined;
  }

  let dataUrl = '';
  // Primary: Electron's cross-platform native icon extractor (fast, sharp)
  try {
    const img = await app.getFileIcon(exePath, { size: 'large' });
    if (img && !img.isEmpty()) {
      dataUrl = img.resize({ width: 40, height: 40 }).toDataURL();
    }
  } catch {
    dataUrl = '';
  }

  // Secondary fallback on Windows: AppxManifest.xml PNG assets for Microsoft Store / UWP apps (e.g. WhatsApp)
  if (!dataUrl && process.platform === 'win32') {
    dataUrl = resolveUwpManifestIconDataUrl(exePath);
  }

  // Tertiary fallback on Windows: System.Drawing ExtractAssociatedIcon for portable/edge-case EXEs
  if (!dataUrl && process.platform === 'win32') {
    try {
      const res = await sendWinTrackerCommand(`ICON:${exePath}`, 2000);
      if (res && typeof res.iconDataUrl === 'string' && res.iconDataUrl.startsWith('data:image/')) {
        dataUrl = res.iconDataUrl;
      }
    } catch {
      dataUrl = '';
    }
  }

  const setBoundedIconCache = (key, value) => {
    if (appIconCache.has(key)) appIconCache.delete(key);
    while (appIconCache.size >= MAX_DISK_ICON_CACHE) {
      const oldestKey = appIconCache.keys().next().value;
      if (oldestKey === undefined) break;
      appIconCache.delete(oldestKey);
    }
    appIconCache.set(key, value);
  };

  if (dataUrl) {
    setBoundedIconCache(cacheKey, dataUrl);
    scheduleIconCacheSave();
    return dataUrl;
  }

  setBoundedIconCache(cacheKey, null);
  return undefined;
}

async function getCurrentActiveApp() {
  if (activeAppPollInFlight) return null;
  activeAppPollInFlight = true;
  try {
    let info = null;
    if (process.platform === 'win32') info = await getActiveAppWindows();
    else if (process.platform === 'darwin') info = await getActiveAppMac();
    else if (process.platform === 'linux') info = await getActiveAppLinux();
    if (!info || !info.appName) return null;
    const rawProc = String(info.processName || info.appName).replace(/\.exe$/i, '').trim().toLowerCase();
    if (
      rawProc === 'lockapp' ||
      rawProc === 'logonui' ||
      rawProc === 'searchhost' ||
      rawProc === 'searchapp' ||
      rawProc === 'startmenuexperiencehost' ||
      rawProc === 'shellexperiencehost' ||
      rawProc === 'textinputhost' ||
      rawProc === 'screenclippinghost'
    ) {
      return null;
    }
    if (rawProc === 'applicationframehost') {
      const cleanTitle = String(info.windowTitle || '').trim();
      if (!cleanTitle) return null;
      info.appName = cleanTitle;
      info.processName = cleanTitle;
    }
    const iconDataUrl = info.exePath ? await resolveExeIconDataUrl(info.exePath) : undefined;
    return {
      appName: info.appName,
      processName: info.processName,
      windowTitle: info.windowTitle,
      isFullscreen:
        rawProc === 'explorer' || rawProc === 'dwm' ? false : Boolean(info.isFullscreen),
      ...(iconDataUrl ? { iconDataUrl } : {}),
    };
  } catch {
    return null;
  } finally {
    activeAppPollInFlight = false;
  }
}

function registerIpcHandlers() {
  ipcMain.handle('deskwell:get-idle-time', () => {
    try {
      return powerMonitor.getSystemIdleTime();
    } catch {
      return 0;
    }
  });

  ipcMain.handle('deskwell:get-uptime', () => {
    return Math.floor(os.uptime());
  });

  ipcMain.handle('deskwell:get-active-app', () => {
    return getCurrentActiveApp();
  });

  ipcMain.handle('deskwell:get-autostart', () => {
    return getAutoStartEnabled();
  });

  ipcMain.handle('deskwell:set-autostart', (_event, enabled) => {
    const updated = setAutoStartEnabled(enabled);
    rebuildTrayMenu();
    return updated;
  });

  ipcMain.handle('deskwell:get-storage-info', () => {
    const current = pendingStorageDir || activeDataDir;
    return {
      dataDir: current,
      defaultDataDir: DEFAULT_USER_DATA_DIR,
      isCustom: path.resolve(current) !== path.resolve(DEFAULT_USER_DATA_DIR),
      freeBytes: getDiskFreeBytes(current),
    };
  });

  ipcMain.handle('deskwell:choose-storage-folder', async () => {
    try {
      const parentWin = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
      const result = await dialog.showOpenDialog(parentWin, {
        title: 'Choose DeskWell Data & Cache Folder',
        defaultPath: pendingStorageDir || activeDataDir,
        properties: ['openDirectory', 'createDirectory'],
      });
      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return { ok: false, canceled: true };
      }

      const targetDir = normalizeSelectedDataDir(result.filePaths[0]);
      if (!ensureWritableDirectory(targetDir)) {
        return {
          ok: false,
          error: 'Selected folder is not writable. Please pick another drive or folder.',
        };
      }

      const isCustom = path.resolve(targetDir) !== path.resolve(DEFAULT_USER_DATA_DIR);
      const isDifferentFromActive = path.resolve(targetDir) !== path.resolve(activeDataDir);
      let reusedExisting = false;

      if (isDifferentFromActive) {
        reusedExisting = hasExistingDeskWellData(targetDir);
        if (!reusedExisting) {
          migrateEssentialData(activeDataDir, targetDir);
        }
      }

      fs.mkdirSync(path.dirname(STORAGE_POINTER_FILE), { recursive: true });
      if (isCustom) {
        fs.writeFileSync(
          STORAGE_POINTER_FILE,
          JSON.stringify({ dataDir: targetDir, updatedAt: new Date().toISOString() }, null, 2),
          'utf8'
        );
      } else if (fs.existsSync(STORAGE_POINTER_FILE)) {
        fs.unlinkSync(STORAGE_POINTER_FILE);
      }

      pendingStorageDir = targetDir;
      return {
        ok: true,
        dataDir: targetDir,
        isCustom,
        requiresRestart: isDifferentFromActive,
        reusedExisting,
      };
    } catch {
      return { ok: false, error: 'Could not update storage folder.' };
    }
  });

  ipcMain.handle('deskwell:reset-storage-folder', () => {
    try {
      const isDifferentFromActive = path.resolve(activeDataDir) !== path.resolve(DEFAULT_USER_DATA_DIR);
      let reusedExisting = false;

      if (isDifferentFromActive) {
        reusedExisting = hasExistingDeskWellData(DEFAULT_USER_DATA_DIR);
        if (!reusedExisting) {
          migrateEssentialData(activeDataDir, DEFAULT_USER_DATA_DIR);
        }
      }

      if (fs.existsSync(STORAGE_POINTER_FILE)) {
        fs.unlinkSync(STORAGE_POINTER_FILE);
      }
      pendingStorageDir = DEFAULT_USER_DATA_DIR;
      return {
        ok: true,
        dataDir: DEFAULT_USER_DATA_DIR,
        isCustom: false,
        requiresRestart: isDifferentFromActive,
        reusedExisting,
      };
    } catch {
      return { ok: false, error: 'Could not reset storage folder.' };
    }
  });

  ipcMain.handle('deskwell:open-storage-folder', async () => {
    try {
      const target = pendingStorageDir || activeDataDir;
      fs.mkdirSync(target, { recursive: true });
      const err = await shell.openPath(target);
      return !err;
    } catch {
      return false;
    }
  });

  ipcMain.on('deskwell:relaunch-app', () => {
    isQuitting = true;
    app.relaunch();
    app.exit(0);
  });

  ipcMain.handle('deskwell:save-backup', async (_event, payload) => {
    try {
      const content = payload && typeof payload.content === 'string' ? payload.content : '';
      const rawName =
        payload && typeof payload.defaultFileName === 'string' && payload.defaultFileName.trim()
          ? payload.defaultFileName.trim()
          : 'DeskWell-Backup.json';
      if (!content) return { ok: false, error: 'Nothing to back up.' };

      const parentWin = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
      const result = await dialog.showSaveDialog(parentWin, {
        title: 'Save DeskWell Backup',
        defaultPath: path.join(app.getPath('documents'), rawName),
        filters: [{ name: 'DeskWell Backup (JSON)', extensions: ['json'] }],
      });
      if (result.canceled || !result.filePath) {
        return { ok: false, canceled: true };
      }

      fs.mkdirSync(path.dirname(result.filePath), { recursive: true });
      fs.writeFileSync(result.filePath, content, 'utf8');
      return { ok: true, filePath: result.filePath };
    } catch {
      return { ok: false, error: 'Could not save backup file.' };
    }
  });

  ipcMain.handle('deskwell:get-app-version', () => app.getVersion());

  ipcMain.handle('deskwell:save-text-file', async (_event, payload) => {
    try {
      const content = payload && typeof payload.content === 'string' ? payload.content : '';
      const rawName =
        payload && typeof payload.defaultFileName === 'string' && payload.defaultFileName.trim()
          ? payload.defaultFileName.trim()
          : 'DeskWell-Report.txt';
      if (!content) return { ok: false, error: 'Nothing to save.' };

      const filters = Array.isArray(payload?.filters) && payload.filters.length > 0
        ? payload.filters
        : undefined;

      const parentWin = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
      const result = await dialog.showSaveDialog(parentWin, {
        title: 'Save DeskWell File',
        defaultPath: path.join(app.getPath('documents'), rawName),
        filters,
      });
      if (result.canceled || !result.filePath) {
        return { ok: false, canceled: true };
      }

      fs.mkdirSync(path.dirname(result.filePath), { recursive: true });
      fs.writeFileSync(result.filePath, content, 'utf8');
      return { ok: true, filePath: result.filePath };
    } catch {
      return { ok: false, error: 'Could not save file.' };
    }
  });

  ipcMain.handle('deskwell:open-backup', async () => {
    try {
      const parentWin = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
      const result = await dialog.showOpenDialog(parentWin, {
        title: 'Import DeskWell Backup',
        defaultPath: app.getPath('documents'),
        properties: ['openFile'],
        filters: [{ name: 'DeskWell Backup (JSON)', extensions: ['json'] }],
      });
      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return { ok: false, canceled: true };
      }

      const filePath = result.filePaths[0];
      const content = fs.readFileSync(filePath, 'utf8');
      return { ok: true, filePath, content };
    } catch {
      return { ok: false, error: 'Could not read backup file.' };
    }
  });

  function findWindowsUninstaller() {
    if (process.platform !== 'win32') return null;
    const exeDir = path.dirname(process.execPath);
    const candidates = [
      path.join(exeDir, 'Uninstall DeskWell.exe'),
      path.join(exeDir, 'uninstall.exe'),
    ];
    return candidates.find((p) => fs.existsSync(p)) || null;
  }

  function buildPortableCleanupCommand(targetDataDir, portableExePath) {
    const safeDir = String(targetDataDir || '').replace(/'/g, "''");
    const safeExe = String(portableExePath || '').replace(/'/g, "''");
    return `
$ErrorActionPreference = 'SilentlyContinue'
try { Wait-Process -Id ${process.pid} -Timeout 15 -ErrorAction SilentlyContinue } catch {}
Start-Sleep -Milliseconds 600
$entries = @('Local Storage','Session Storage','Cache','Code Cache','GPUCache','DawnCache','DawnGraphiteCache','DawnWebGPUCache','Network','Shared Dictionary','blob_storage','cache','WebStorage','Service Worker','IndexedDB','Dictionaries','Crashpad','Preferences','Local State','Cookies','Cookies-journal','TransportSecurity','Trust Tokens','Trust Tokens-journal','lockfile','app-icons-cache.json','autostart-initialized.json','storage-location.json')
function Clean-Dir($d) {
  if ([string]::IsNullOrWhiteSpace($d) -or -not (Test-Path -LiteralPath $d)) { return }
  $r = [System.IO.Path]::GetFullPath($d)
  $rt = [System.IO.Path]::GetPathRoot($r)
  if ($r.TrimEnd('\\') -eq $rt.TrimEnd('\\')) { return }
  foreach ($e in $entries) {
    $p = Join-Path $r $e
    if (Test-Path -LiteralPath $p) {
      for ($i = 0; $i -lt 5; $i++) {
        Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue
        if (-not (Test-Path -LiteralPath $p)) { break }
        Start-Sleep -Milliseconds 500
      }
    }
  }
  $rem = Get-ChildItem -LiteralPath $r -Force -ErrorAction SilentlyContinue
  if (-not $rem -or $rem.Count -eq 0) { Remove-Item -LiteralPath $r -Force -ErrorAction SilentlyContinue }
}
Clean-Dir '${safeDir}'
foreach ($a in @("$env:APPDATA\\DeskWell", "$env:APPDATA\\deskwell", "$env:LOCALAPPDATA\\DeskWell", "$env:LOCALAPPDATA\\deskwell", "$env:LOCALAPPDATA\\deskwell-updater")) {
  if (Test-Path -LiteralPath $a) {
    for ($i = 0; $i -lt 5; $i++) {
      Remove-Item -LiteralPath $a -Recurse -Force -ErrorAction SilentlyContinue
      if (-not (Test-Path -LiteralPath $a)) { break }
      Start-Sleep -Milliseconds 500
    }
  }
}
foreach ($reg in @('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run')) {
  foreach ($n in @('DeskWell','electron.app.DeskWell','com.deskwell.app')) {
    Remove-ItemProperty -Path $reg -Name $n -ErrorAction SilentlyContinue
  }
}
if ('${safeExe}' -and (Test-Path -LiteralPath '${safeExe}')) {
  for ($i = 0; $i -lt 6; $i++) {
    Remove-Item -LiteralPath '${safeExe}' -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path -LiteralPath '${safeExe}')) { break }
    Start-Sleep -Milliseconds 600
  }
}
`;
  }

  ipcMain.handle('deskwell:get-uninstall-info', () => {
    const uninstallerPath = findWindowsUninstaller();
    const isPortable = Boolean(
      process.platform === 'win32' && app.isPackaged && !uninstallerPath
    );
    return {
      isWindows: process.platform === 'win32',
      isPackaged: app.isPackaged,
      hasUninstaller: Boolean(uninstallerPath),
      isPortable,
      dataDir: pendingStorageDir || activeDataDir,
      defaultDataDir: DEFAULT_USER_DATA_DIR,
    };
  });

  ipcMain.handle('deskwell:uninstall-app', () => {
    try {
      if (process.platform !== 'win32') {
        return { ok: false, error: 'In-app uninstall is supported on Windows desktop builds.' };
      }

      // Prevent late icon-cache writes during exit
      if (iconCacheSaveTimer) {
        clearTimeout(iconCacheSaveTimer);
        iconCacheSaveTimer = null;
      }

      const dataToClean = pendingStorageDir || activeDataDir;
      const uninstallerPath = findWindowsUninstaller();

      if (uninstallerPath) {
        // Save temp metadata so NSIS cleanup-data.ps1 always knows the custom drive folder
        try {
          const tempMeta = path.join(os.tmpdir(), 'deskwell-uninstall-meta.json');
          fs.writeFileSync(
            tempMeta,
            JSON.stringify({ dataDir: dataToClean, defaultDataDir: DEFAULT_USER_DATA_DIR }),
            'utf8'
          );
        } catch {
          // Non-fatal; script also reads AppData pointer file
        }

        const child = spawn(uninstallerPath, [], {
          cwd: os.tmpdir(),
          detached: true,
          stdio: 'ignore',
        });
        child.unref();

        isQuitting = true;
        setTimeout(() => {
          stopWindowsTracker();
          try {
            if (tray) {
              tray.destroy();
              tray = null;
            }
          } catch {
            // Ignore
          }
          app.exit(0);
        }, 250);
        return { ok: true, mode: 'installer' };
      }

      if (app.isPackaged) {
        setAutoStartEnabled(false);
        const portableExe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
        const psScript = buildPortableCleanupCommand(dataToClean, portableExe);
        const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
        const child = spawn(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
          { cwd: os.tmpdir(), detached: true, windowsHide: true, stdio: 'ignore' }
        );
        child.unref();

        isQuitting = true;
        setTimeout(() => {
          stopWindowsTracker();
          try {
            if (tray) {
              tray.destroy();
              tray = null;
            }
          } catch {
            // Ignore
          }
          app.exit(0);
        }, 250);
        return { ok: true, mode: 'portable' };
      }

      return { ok: false, error: 'Uninstall is only available in the installed or portable DeskWell app.' };
    } catch {
      return { ok: false, error: 'Could not launch uninstaller.' };
    }
  });

  ipcMain.on('deskwell:show-reminder-popup', (_event, payload) => {
    showReminderPopup(payload);
  });

  ipcMain.on('deskwell:hide-reminder-popup', () => {
    hideReminderPopup();
  });

  ipcMain.on('deskwell:popup-ready', () => {
    if (pendingPopupPayload) {
      revealPopupWithPayload(pendingPopupPayload);
    }
  });

  ipcMain.on('deskwell:popup-action', (_event, msg) => {
    hideReminderPopup();
    if (!msg || typeof msg !== 'object') return;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('deskwell:reminder-action', {
        action: msg.action,
        snoozeMinutes: msg.snoozeMinutes,
      });
    }
    if (msg.action === 'start-break') {
      showMainWindow();
    }
  });
}

// Single-instance lock so only one DeskWell tracker runs at a time
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });

  app.setAppUserModelId('com.deskwell.app');

  app.whenReady().then(async () => {
    // Clear stale Chromium HTTP/code cache whenever a newer DeskWell version launches
    // (never touches Local Storage, history, settings, or custom drive data)
    try {
      const versionFile = path.join(activeDataDir, 'last-app-version.txt');
      const currentVersion = app.getVersion();
      const prevVersion = fs.existsSync(versionFile)
        ? fs.readFileSync(versionFile, 'utf8').trim()
        : '';
      if (prevVersion !== currentVersion) {
        await session.defaultSession.clearCache();
        fs.mkdirSync(activeDataDir, { recursive: true });
        fs.writeFileSync(versionFile, currentVersion, 'utf8');
      }
    } catch {
      // Non-fatal
    }

    ensureDefaultAutoStartOnFirstRun();
    registerIpcHandlers();
    createWindow();
    createTray();

    const notifyResume = () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('deskwell:system-resume');
      }
    };
    powerMonitor.on('resume', notifyResume);
    powerMonitor.on('unlock-screen', notifyResume);
    // Free background PowerShell tracker RAM (~35-55 MB) while PC is locked or sleeping
    powerMonitor.on('lock-screen', stopWindowsTracker);
    powerMonitor.on('suspend', stopWindowsTracker);
  });

  app.on('before-quit', () => {
    isQuitting = true;
    if (iconCacheSaveTimer) flushIconCacheToDisk();
    stopWindowsTracker();
    if (popupWindow && !popupWindow.isDestroyed()) {
      popupWindow.destroy();
      popupWindow = null;
    }
  });

  app.on('activate', () => {
    showMainWindow();
  });

  app.on('window-all-closed', () => {
    // Keep running in system tray on Windows/Linux
    if (process.platform === 'darwin' && isQuitting) {
      app.quit();
    }
  });
}
