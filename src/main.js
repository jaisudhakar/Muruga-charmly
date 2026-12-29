'use strict';
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, powerMonitor, globalShortcut, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { MIN, KINDS, normalise, Scheduler } = require('./scheduler');

const IDLE_SECONDS = 5 * 60;
const root = path.join(__dirname, '..');
const isLinux = process.platform === 'linux';

let tray, buddy, settingsWin, settings, scheduler;
let visiting = null; // kind currently on screen
let pausedUntil = 0;

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

function load() {
  try {
    return normalise(JSON.parse(fs.readFileSync(settingsFile(), 'utf8')));
  } catch {
    return normalise({});
  }
}

function save(next) {
  settings = normalise(next);
  fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2));
}

function applyLoginItem() {
  if (!app.isPackaged) return;
  if (!isLinux) {
    // The portable .exe unpacks to a temp folder, so register the file the user actually runs.
    app.setLoginItemSettings({
      openAtLogin: settings.startAtLogin,
      path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath
    });
    return;
  }
  const file = path.join(app.getPath('appData'), 'autostart', 'vel-buddy.desktop');
  if (!settings.startAtLogin) return fs.rmSync(file, { force: true });
  const exe = process.env.APPIMAGE || process.execPath;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `[Desktop Entry]\nType=Application\nName=Vel Buddy\nExec="${exe}" --ozone-platform=x11\nX-GNOME-Autostart-enabled=true\n`);
}

function createBuddyWindow() {
  buddy = new BrowserWindow({
    width: 760,
    height: 520,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    focusable: isLinux, // Windows: clicking Yes/No must not steal focus from your work
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false }
  });
  buddy.setAlwaysOnTop(true, 'screen-saver');
  buddy.setVisibleOnAllWorkspaces(true);
  buddy.loadFile(path.join(__dirname, 'renderer', 'buddy.html'));
  buddy.on('closed', () => { buddy = null; visiting = null; });
}

/** Cover the whole screen the mouse is on (not the taskbar), so the peacock can fly across it. */
function placeBuddy() {
  const { workArea } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  buddy.setResizable(true); // some Linux window managers refuse a new size otherwise
  buddy.setBounds(workArea);
  buddy.setResizable(false);
}

/** Only the buddy and the bubble should catch clicks; everything else passes through. */
function setClickable(rects) {
  if (!buddy) return;
  if (!isLinux) return; // Windows forwards the mouse and lets the page decide (see 'hover')
  if (rects && rects.length) {
    // Waiting: only Muruga, the peacock and the bubble are drawn, and they take clicks.
    buddy.setIgnoreMouseEvents(false);
    buddy.setShape(rects);
  } else {
    // Flying: the whole screen is drawn (setShape also clips drawing) and every click passes through.
    // An empty list would hide the window on Linux, so give the full rectangle.
    const [width, height] = buddy.getContentSize();
    buddy.setShape([{ x: 0, y: 0, width, height }]);
    buddy.setIgnoreMouseEvents(true);
  }
}

function visit(kind) {
  if (!buddy || visiting) return;
  visiting = kind;
  placeBuddy();
  setClickable(null);
  if (!isLinux) buddy.setIgnoreMouseEvents(true, { forward: true });
  buddy.showInactive();
  buddy.webContents.send('visit', { kind, ...KINDS[kind] });
  refreshTray();
}

function finish(result) {
  if (!visiting) return;
  scheduler.answer(visiting, result, Date.now());
  visiting = null;
  if (buddy) buddy.hide();
  refreshTray();
}

function tick() {
  const now = Date.now();
  if (visiting || now < pausedUntil) return;
  // Away from the computer counts as a break: start the clocks again.
  if (powerMonitor.getSystemIdleTime() >= IDLE_SECONDS) return scheduler.reset(now);
  const kind = scheduler.due(now);
  if (kind) visit(kind);
}

function pause(minutes) {
  pausedUntil = minutes ? Date.now() + minutes * MIN : 0;
  if (!minutes) scheduler.reset(Date.now());
  if (minutes && visiting) {
    visiting = null;
    buddy.hide();
    buddy.webContents.reload();
  }
  refreshTray();
}

function refreshTray() {
  if (!tray) return;
  const paused = Date.now() < pausedUntil;
  tray.setToolTip(paused ? 'Vel Buddy (paused)' : 'Vel Buddy');
  tray.setContextMenu(Menu.buildFromTemplate([
    ...Object.entries(KINDS).map(([kind, k]) => ({
      label: `Remind me now: ${k.title}`,
      enabled: !visiting,
      click: () => visit(kind)
    })),
    { type: 'separator' },
    paused
      ? { label: 'Resume reminders', click: () => pause(0) }
      : { label: 'Pause for 1 hour', click: () => pause(60) },
    { label: 'Settings…', click: openSettings },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]));
}

function openSettings() {
  if (settingsWin) return settingsWin.focus();
  settingsWin = new BrowserWindow({
    width: 420,
    height: 520,
    title: 'Vel Buddy settings',
    autoHideMenuBar: true,
    icon: path.join(root, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  settingsWin.loadFile(path.join(__dirname, 'renderer', 'settings.html'));
  settingsWin.on('closed', () => { settingsWin = null; });
}

ipcMain.on('finished', (_e, result) => finish(result));
ipcMain.on('clickable', (_e, rects) => setClickable(rects));
ipcMain.on('hover', (_e, over) => {
  if (buddy && !isLinux) buddy.setIgnoreMouseEvents(!over, { forward: true });
});
ipcMain.handle('settings:get', () => settings);
ipcMain.handle('settings:set', (_e, next) => {
  save({ ...next, firstRunDone: true });
  scheduler.update(settings, Date.now());
  applyLoginItem();
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Launching a second time asks Muruga to come now.
  app.on('second-instance', () => visit('water'));
  app.on('window-all-closed', () => {}); // stay in the tray

  app.whenReady().then(() => {
    settings = load();
    scheduler = new Scheduler(settings, Date.now());
    createBuddyWindow();

    const icon = nativeImage.createFromPath(path.join(root, 'assets', 'tray.png'));
    tray = new Tray(icon);
    tray.on('click', () => tray.popUpContextMenu());
    refreshTray();

    globalShortcut.register('CommandOrControl+Alt+D', () => pause(Date.now() < pausedUntil ? 0 : 60));
    applyLoginItem();
    setInterval(tick, 10 * 1000);

    const demo = process.argv.includes('--demo');
    if (demo || !settings.firstRunDone) {
      buddy.webContents.once('did-finish-load', () => setTimeout(() => visit('water'), 800));
      if (!demo) save({ ...settings, firstRunDone: true });
    }
  });
}
