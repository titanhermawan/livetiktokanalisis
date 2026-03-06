const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { WebcastPushConnection } = require('tiktok-live-connector');

let mainWindow = null;
let tiktokConnection = null;
let currentUsername = null;

function sendToRenderer(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('tiktok-event', payload);
  }
}

function createWindow() {
  const { width } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: 420,
    height: 700,
    x: Math.max(width - 440, 0),
    y: 40,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: true,
    hasShadow: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function cleanupConnection() {
  if (!tiktokConnection) return;

  try {
    tiktokConnection.removeAllListeners();
    tiktokConnection.disconnect();
  } catch (error) {
    console.error('Failed to disconnect cleanly:', error);
  }

  tiktokConnection = null;
  currentUsername = null;
}

function registerTikTokEvents(connection) {
  connection.on('connected', (state) => {
    console.log('Connected to TikTok LIVE');
    sendToRenderer({ type: 'connected', data: state, username: currentUsername });
  });

  connection.on('disconnected', () => {
    console.log('Disconnected from TikTok LIVE');
    sendToRenderer({ type: 'disconnected' });
  });

  connection.on('chat', (data) => {
    sendToRenderer({ type: 'chat', data });
  });

  connection.on('gift', (data) => {
    sendToRenderer({ type: 'gift', data });
  });

  connection.on('roomUser', (data) => {
    sendToRenderer({ type: 'roomUser', data });
  });

  connection.on('like', (data) => {
    sendToRenderer({ type: 'like', data });
  });

  connection.on('error', (error) => {
    console.error('TikTok LIVE Error:', error);
    sendToRenderer({
      type: 'error',
      data: error?.message || 'Terjadi error saat menghubungkan ke TikTok LIVE.'
    });
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', async () => {
  await cleanupConnection();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.on('connect-tiktok', async (_event, username) => {
  const cleanUsername = String(username || '').trim().replace(/^@/, '');

  if (!cleanUsername) {
    sendToRenderer({ type: 'error', data: 'Username TikTok wajib diisi.' });
    return;
  }

  try {
    await cleanupConnection();

    currentUsername = cleanUsername;
    tiktokConnection = new WebcastPushConnection(cleanUsername, {
      processInitialData: false,
      enableExtendedGiftInfo: true,
      enableWebsocketUpgrade: true,
      requestPollingIntervalMs: 2000,
      clientParams: {
        app_language: 'id-ID',
        device_platform: 'web'
      }
    });

    registerTikTokEvents(tiktokConnection);

    await tiktokConnection.connect();
  } catch (error) {
    console.error('Failed to connect:', error);
    sendToRenderer({
      type: 'error',
      data: error?.message || 'Gagal terhubung ke TikTok LIVE.'
    });
  }
});

ipcMain.on('disconnect-tiktok', async () => {
  await cleanupConnection();
  sendToRenderer({ type: 'disconnected' });
});
