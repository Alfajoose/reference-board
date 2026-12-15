const { app, BrowserWindow, ipcMain, dialog, globalShortcut, shell, net } = require('electron');
const path = require('path');
const fs = require('fs');

const prefsFile = () => path.join(app.getPath('userData'), 'window.json');
let prefs = { frame: true, onTop: false, bounds: { width: 1280, height: 820 } };
try { prefs = { ...prefs, ...JSON.parse(fs.readFileSync(prefsFile(), 'utf8')) }; } catch (e) {}
const savePrefs = () => { try { fs.writeFileSync(prefsFile(), JSON.stringify(prefs)); } catch (e) {} };

let win = null;
function create() {
  const w = new BrowserWindow({
    ...prefs.bounds,
    minWidth: 360, minHeight: 300,
    frame: prefs.frame,
    alwaysOnTop: prefs.onTop,
    backgroundColor: '#19191a',
    icon: path.join(__dirname, 'icon.png'),
    title: 'Reference Board',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: false, sandbox: false, nodeIntegration: false, spellcheck: false }
  });
  w.removeMenu();
  w.loadFile(path.join(__dirname, 'index.html'));
  const keep = () => { if (!w.isMaximized() && !w.isMinimized()) { prefs.bounds = w.getBounds(); savePrefs(); } };
  w.on('resize', keep); w.on('move', keep);
  // links open in the browser, never inside the app
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  win = w;
  return w;
}

ipcMain.handle('win:setOptions', (e, o) => {
  const frame = o.frame !== false, onTop = !!o.alwaysOnTop;
  const rebuild = frame !== prefs.frame;
  prefs.frame = frame; prefs.onTop = onTop; savePrefs();
  if (rebuild) {
    const old = win; prefs.bounds = old.getBounds(); savePrefs();
    create(); old.destroy();
    return { applied: 'now', reloading: true, options: o };
  }
  win.setAlwaysOnTop(onTop);
  return { applied: 'now', reloading: false, options: o };
});
ipcMain.handle('win:hide', () => win.minimize());
ipcMain.handle('win:show', () => { win.show(); win.focus(); });
ipcMain.handle('key:register', (e, acc) => {
  globalShortcut.unregister(acc);
  return globalShortcut.register(acc, () => {
    if (win.isVisible() && !win.isMinimized() && win.isFocused()) win.minimize();
    else { win.restore(); win.show(); win.focus(); }
  });
});
ipcMain.handle('key:unregister', (e, acc) => globalShortcut.unregister(acc));
ipcMain.handle('file:save', async (e, name, bytes) => {
  const ext = path.extname(name).slice(1) || 'png';
  const r = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('pictures'), name),
    filters: [ext === 'json' ? { name: 'Board file', extensions: ['json'] } : { name: 'PNG image', extensions: ['png'] }]
  });
  if (r.canceled || !r.filePath) throw new Error('ECANCELED');
  fs.writeFileSync(r.filePath, Buffer.from(bytes));
  return true;
});

/* ---------- updates ----------
 Installed copies (the Setup build) download updates from GitHub releases and
 ask to restart. The portable build cannot replace itself, so it only checks
 the latest release and offers its download page. */
const RELEASES = 'https://github.com/Alfajoose/reference-board/releases/latest';
const portable = !!process.env.PORTABLE_EXECUTABLE_DIR;
let updateInfo = null; // {state:'ready'|'available', version}
const tell = () => { if (win && updateInfo) win.webContents.send('update', updateInfo); };
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function checkPortable() {
  try {
    const r = await net.fetch('https://api.github.com/repos/Alfajoose/reference-board/releases/latest', { headers: { 'User-Agent': 'Reference-Board', Accept: 'application/vnd.github+json' } });
    if (!r.ok) return;
    const v = String((await r.json()).tag_name || '').replace(/^v/, '');
    if (/^\d+\.\d+\.\d+$/.test(v) && newer(v, app.getVersion())) { updateInfo = { state: 'available', version: v }; tell(); }
  } catch (e) {}
}
let autoUpdater = null;
function startUpdates() {
  if (!app.isPackaged) return;
  if (portable) { checkPortable(); setInterval(checkPortable, 4 * 3600e3); return; }
  try { ({ autoUpdater } = require('electron-updater')); } catch (e) { return; }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', i => { updateInfo = { state: 'ready', version: i.version }; tell(); });
  autoUpdater.on('error', () => {});
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check(); setInterval(check, 4 * 3600e3);
}
ipcMain.handle('update:get', () => updateInfo);
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('update:install', () => {
  if (updateInfo?.state === 'ready' && autoUpdater) { setImmediate(() => autoUpdater.quitAndInstall(true, true)); return true; }
  shell.openExternal(RELEASES); return true;
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { win.restore(); win.show(); win.focus(); } });
  app.whenReady().then(() => { create(); startUpdates(); });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', () => app.quit());
}
