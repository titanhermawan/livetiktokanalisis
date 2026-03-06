const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  connectTikTok: (username) => ipcRenderer.send('connect-tiktok', username),
  disconnectTikTok: () => ipcRenderer.send('disconnect-tiktok'),
  onTikTokEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('tiktok-event', listener);

    return () => {
      ipcRenderer.removeListener('tiktok-event', listener);
    };
  }
});
