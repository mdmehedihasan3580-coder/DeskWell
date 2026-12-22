const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deskwellPopup', {
  onData: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('deskwell:popup-data', handler);
    return () => ipcRenderer.removeListener('deskwell:popup-data', handler);
  },
  sendAction: (action, snoozeMinutes) => {
    ipcRenderer.send('deskwell:popup-action', { action, snoozeMinutes });
  },
  ready: () => {
    ipcRenderer.send('deskwell:popup-ready');
  },
});
