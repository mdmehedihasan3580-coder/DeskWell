const { app, BrowserWindow, Tray, Menu, ipcMain, powerMonitor, shell, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

let mainWindow = null;
let tray = null;
let isQuitting = false;

const FIRST_RUN_FLAG = () => path.join(app.getPath('userData'), 'autostart-initialized.json');

function getAppIconPath() {
  const unpackedBase = path.join(__dirname, '..').replace('app.asar', 'app.asar.unpacked');
  const candidates = [
    path.join(unpackedBase, 'build', 'icon.png'),
    path.join(unpackedBase, 'build', 'icon.ico'),
    path.join(__dirname, '..', 'build', 'icon.png'),
    path.join(__dirname, '..', 'build', 'icon.ico'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || undefined;
}

function getAutoStartEnabled() {
  try {
    return Boolean(app.getLoginItemSettings().openAtLogin);
  } catch {
    return false;
  }
}

function setAutoStartEnabled(enabled) {
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(enabled),
      openAsHidden: true,
      path: process.execPath,
      args: enabled ? ['--hidden'] : [],
    });
    return getAutoStartEnabled();
  } catch {
    return false;
  }
}

function ensureDefaultAutoStartOnFirstRun() {
  if (!app.isPackaged) return;
  try {
    const flagPath = FIRST_RUN_FLAG();
    if (!fs.existsSync(flagPath)) {
      setAutoStartEnabled(true);
      fs.mkdirSync(path.dirname(flagPath), { recursive: true });
      fs.writeFileSync(flagPath, JSON.stringify({ initializedAt: new Date().toISOString() }));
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

function createWindow() {
  const iconPath = getAppIconPath();

  mainWindow = new BrowserWindow({
    width: 1220,
    height: 790,
    minWidth: 900,
    minHeight: 620,
    title: 'DeskWell',
    backgroundColor: '#f0f7f6',
    icon: iconPath,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    const launchedHidden = process.argv.includes('--hidden');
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
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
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
  const trayImage = iconPath ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }) : nativeImage.createEmpty();
  tray = new Tray(trayImage);
  tray.setToolTip('DeskWell — Screen-time & Health Companion');
  tray.on('click', () => showMainWindow());
  tray.on('double-click', () => showMainWindow());
  rebuildTrayMenu();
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

  ipcMain.handle('deskwell:get-autostart', () => {
    return getAutoStartEnabled();
  });

  ipcMain.handle('deskwell:set-autostart', (_event, enabled) => {
    const updated = setAutoStartEnabled(enabled);
    rebuildTrayMenu();
    return updated;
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

  app.whenReady().then(() => {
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
  });

  app.on('before-quit', () => {
    isQuitting = true;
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
