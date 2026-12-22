const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deskwellDesktop', {
  isDesktop: true,
  platform: process.platform,
  getIdleTimeSeconds: () => ipcRenderer.invoke('deskwell:get-idle-time'),
  getSystemUptimeSeconds: () => ipcRenderer.invoke('deskwell:get-uptime'),
  getActiveApp: () => ipcRenderer.invoke('deskwell:get-active-app'),
  getAutoStart: () => ipcRenderer.invoke('deskwell:get-autostart'),
  setAutoStart: (enabled) => ipcRenderer.invoke('deskwell:set-autostart', Boolean(enabled)),
  getStorageInfo: () => ipcRenderer.invoke('deskwell:get-storage-info'),
  chooseStorageFolder: () => ipcRenderer.invoke('deskwell:choose-storage-folder'),
  resetStorageFolder: () => ipcRenderer.invoke('deskwell:reset-storage-folder'),
  openStorageFolder: () => ipcRenderer.invoke('deskwell:open-storage-folder'),
  relaunchApp: () => ipcRenderer.send('deskwell:relaunch-app'),
  getAppVersion: () => ipcRenderer.invoke('deskwell:get-app-version'),
  saveBackupFile: (content, defaultFileName) =>
    ipcRenderer.invoke('deskwell:save-backup', { content, defaultFileName }),
  saveTextFile: (content, defaultFileName, filters) =>
    ipcRenderer.invoke('deskwell:save-text-file', { content, defaultFileName, filters }),
  openBackupFile: () => ipcRenderer.invoke('deskwell:open-backup'),
  getUninstallInfo: () => ipcRenderer.invoke('deskwell:get-uninstall-info'),
  uninstallApp: () => ipcRenderer.invoke('deskwell:uninstall-app'),
  onSystemResume: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('deskwell:system-resume', handler);
    return () => ipcRenderer.removeListener('deskwell:system-resume', handler);
  },
  onTrayAction: (callback) => {
    const handler = (_event, action) => callback(action);
    ipcRenderer.on('deskwell:tray-action', handler);
    return () => ipcRenderer.removeListener('deskwell:tray-action', handler);
  },
  showReminderPopup: (payload) => ipcRenderer.send('deskwell:show-reminder-popup', payload),
  hideReminderPopup: () => ipcRenderer.send('deskwell:hide-reminder-popup'),
  onReminderAction: (callback) => {
    const handler = (_event, msg) => callback(msg);
    ipcRenderer.on('deskwell:reminder-action', handler);
    return () => ipcRenderer.removeListener('deskwell:reminder-action', handler);
  },
});
