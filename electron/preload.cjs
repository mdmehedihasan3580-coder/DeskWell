const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deskwellDesktop', {
  isDesktop: true,
  platform: process.platform,
  getIdleTimeSeconds: () => ipcRenderer.invoke('deskwell:get-idle-time'),
  getSystemUptimeSeconds: () => ipcRenderer.invoke('deskwell:get-uptime'),
  getAutoStart: () => ipcRenderer.invoke('deskwell:get-autostart'),
  setAutoStart: (enabled) => ipcRenderer.invoke('deskwell:set-autostart', Boolean(enabled)),
  onSystemResume: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('deskwell:system-resume', handler);
    return () => ipcRenderer.removeListener('deskwell:system-resume', handler);
  },
});
