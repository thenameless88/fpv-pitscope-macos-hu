// FPV-PitScope for macOS: the web version (Qt for WebAssembly, ../FPV-PitScope/dist/web) in an Electron window.
// Electron (Chromium) keeps Web Serial working, which the app uses to talk to the ESP32-C5 board.
const { app, BrowserWindow, dialog, net, protocol, session, shell, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const ESPRESSIF_VID = 0x303a;
const SCHEME = 'pitscope';
const ORIGIN = `${SCHEME}://app`;
const WEB_ROOT = app.isPackaged
  ? path.join(process.resourcesPath, 'web')
  : path.join(__dirname, '..', 'FPV-PitScope', 'dist', 'web');

// A secure, standard scheme: a fixed origin (settings kept between runs), Web Serial and the service worker allowed.
protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges: { standard: true, secure: true, supportFetchAPI: true, allowServiceWorkers: true, stream: true },
}]);

function serveWeb() {
  protocol.handle(SCHEME, (request) => {
    const url = new URL(request.url);
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(WEB_ROOT, rel));
    if (!file.startsWith(WEB_ROOT + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

function isEspressif(port) {
  return Number.parseInt(port.vendorId, 16) === ESPRESSIF_VID || Number(port.vendorId) === ESPRESSIF_VID;
}

function setupSerial(win) {
  const ses = session.defaultSession;
  // The browser's port chooser: Electron has none, so pick the board here.
  ses.on('select-serial-port', async (event, portList, webContents, callback) => {
    event.preventDefault();
    const ports = portList.filter(isEspressif);
    const candidates = ports.length ? ports : portList;
    if (candidates.length === 0) {
      await dialog.showMessageBox(win, {
        type: 'info', message: 'No ESP32-C5 board found',
        detail: 'Plug the board in with a USB data cable and press Connect again.',
      });
      return callback('');
    }
    if (ports.length === 1) return callback(ports[0].portId);
    const labels = candidates.map((p) => `${p.displayName || p.portName}${p.portName ? ` (${p.portName})` : ''}`);
    const { response } = await dialog.showMessageBox(win, {
      type: 'question', message: 'Choose the serial port of the ESP32-C5 board',
      buttons: [...labels, 'Cancel'], cancelId: labels.length,
    });
    callback(response < candidates.length ? candidates[response].portId : '');
  });
  ses.setPermissionCheckHandler((wc, permission, requestingOrigin) =>
    requestingOrigin.startsWith(ORIGIN) && ['serial', 'usb'].includes(permission));
  // Board already allowed: getPorts() sees it without asking (also after a restart).
  ses.setDevicePermissionHandler((details) =>
    details.origin.startsWith(ORIGIN) && ['serial', 'usb'].includes(details.deviceType));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 640, minHeight: 480,
    backgroundColor: '#1e2128', title: 'FPV-PitScope',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  setupSerial(win);
  // Links to the web (GitHub, docs) open in the default browser, not inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(ORIGIN)) return { action: 'allow' };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(ORIGIN)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
  });
  win.loadURL(`${ORIGIN}/`);
  return win;
}

function buildMenu() {
  const template = [
    { role: 'appMenu' },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { label: 'FPV-PitScope', accelerator: 'CmdOrCtrl+1',
          click: (_, w) => w && w.loadURL(`${ORIGIN}/`) },
        { label: 'C5 firmware installer', accelerator: 'CmdOrCtrl+2',
          click: (_, w) => w && w.loadURL(`${ORIGIN}/c5-firmware/`) },
        { type: 'separator' },
        { role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(async () => {
  // The page's service worker keeps an offline copy: in the app the files are local anyway, and a stale copy would
  // show the previous build after a rebuild. Settings (localStorage) are kept.
  await session.defaultSession.clearStorageData({ origin: ORIGIN, storages: ['serviceworkers', 'cachestorage'] });
  serveWeb();
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => app.quit());
