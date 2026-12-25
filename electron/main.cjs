const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, session, shell } = require('electron');

const ALLOWED_PERMISSIONS = new Set([
  'media',
  'fullscreen',
  'clipboard-sanitized-write',
]);
const APP_ROOT = path.resolve(__dirname, '..');
const APP_INDEX_URL = pathToFileURL(path.join(APP_ROOT, 'index.html')).href;

const APP_INDEX_PATHNAME = new URL(APP_INDEX_URL).pathname;

function isAppUrl(url) {
  try {
    const parsed = new URL(url);
    // Ignora #fragmento/?query: link compartilhado e permissões continuam
    // sendo a mesma página do app.
    return parsed.protocol === 'file:' && parsed.pathname === APP_INDEX_PATHNAME;
  } catch {
    return false;
  }
}

function isAppOrigin(url) {
  // O Chromium informa a origem de file:// de forma reduzida no permission check.
  return url === 'file://' || isAppUrl(url);
}

function isSafeExternalUrl(url) {
  return /^(https?|mailto):/i.test(url);
}

let mainWindow = null;

function createWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 420,
    minHeight: 640,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    title: 'SecurityCam',
    icon: path.join(APP_ROOT, 'assets', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  mainWindow = win;
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
      if (isSafeExternalUrl(url)) shell.openExternal(url);
    }
  });

  win.loadFile(path.join(APP_ROOT, 'index.html'));
  return win;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    const ses = session.defaultSession;

    ses.setPermissionRequestHandler((webContents, permission, callback, details) => {
      const requestingUrl = details?.requestingUrl || webContents.getURL();
      callback(isAppUrl(requestingUrl) && ALLOWED_PERMISSIONS.has(permission));
    });

    ses.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
      return isAppOrigin(requestingOrigin || webContents?.getURL() || '') &&
        ALLOWED_PERMISSIONS.has(permission);
    });

    ses.on('will-download', (_event, item) => {
      item.setSaveDialogOptions({
        title: 'Salvar arquivo do SecurityCam',
        defaultPath: path.join(app.getPath('downloads'), path.basename(item.getFilename() || 'securitycam')),
      });
    });

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
