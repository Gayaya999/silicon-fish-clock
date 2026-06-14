const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, powerMonitor } = require('electron');
const path = require('path');

let mainWindow = null;
let flashWindow = null;
let tray = null;
let flashTimer = null;
let idleTimer = null;
let idleAlerted = false;
let dockTimer = null;
let dockAllowed = true;
let dockSide = null;
let dockCollapsed = false;
let expandedBounds = null;
let movingWindow = false;
let resizeSession = null;

const WIN_W = 400;
const WIN_H = 520;
const MIN_W = 240;
const MIN_H = 320;
const WINDOW_MODES = {
  editor: { width: 560, height: 720 },
  compact: { width: 400, height: 520 },
};
const DOCK_DISTANCE = 16;
const DOCK_HANDLE = 36;
const DOCK_DELAY = 3000;
const IDLE_LIMIT_SEC = Number(process.env.SILICON_FISH_IDLE_SECONDS) || 120;

function createTrayIcon() {
  const size = 16; const buf = Buffer.alloc(size * size * 4);
  const set = (x, y, r, g, b, a = 255) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    const i = (y * size + x) * 4;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
  };
  for (let i = 0; i < buf.length; i += 4) buf[i + 3] = 0;
  for (let y = 3; y <= 12; y++) {
    const rx = Math.floor(5 * Math.sqrt(1 - ((y - 8) * (y - 8)) / 25));
    for (let x = 7 - rx; x <= 7 + rx; x++) {
      if ((x + y) % 2 === 0) set(x, y, 78, 205, 196);
    }
  }
  set(10, 6, 240, 230, 211); set(11, 6, 240, 230, 211);
  set(10, 7, 10, 10, 26);
  for (let i = 0; i < 4; i++) set(1, 7 + i, 78, 205, 196);
  set(0, 8, 78, 205, 196);
  return nativeImage.createFromBuffer(buf, { width: size, height: size });
}

function createWindow() {
  const workArea = screen.getPrimaryDisplay().workArea;
  mainWindow = new BrowserWindow({
    width: WIN_W, height: WIN_H,
    minWidth: MIN_W, minHeight: MIN_H,
    x: workArea.x + workArea.width - WIN_W - 30,
    y: workArea.y + 30,
    transparent: true,
    frame: false,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    hasShadow: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.setVisibleOnAllWorkspaces(true);
  mainWindow.on('move', handleWindowMove);
  mainWindow.on('resize', () => {
    if (!dockCollapsed && !movingWindow) expandedBounds = mainWindow.getBounds();
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

function sendDockState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('dock-state', {
    side: dockSide,
    collapsed: dockCollapsed,
    allowed: dockAllowed,
  });
}

function clearDockTimer() {
  if (dockTimer) clearTimeout(dockTimer);
  dockTimer = null;
}

function nearestDockSide(bounds) {
  const display = screen.getDisplayMatching(bounds);
  const area = display.workArea;
  const leftGap = Math.abs(bounds.x - area.x);
  const rightGap = Math.abs(area.x + area.width - (bounds.x + bounds.width));
  if (leftGap <= DOCK_DISTANCE) return 'left';
  if (rightGap <= DOCK_DISTANCE) return 'right';
  return null;
}

function setWindowBounds(bounds) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  movingWindow = true;
  mainWindow.setBounds(bounds, true);
  setTimeout(() => { movingWindow = false; }, 250);
}

function setWindowMode(mode) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const size = WINDOW_MODES[mode];
  if (!size) return;
  if (dockCollapsed) expandDock();

  const current = mainWindow.getBounds();
  const area = screen.getDisplayMatching(current).workArea;
  const centerX = current.x + current.width / 2;
  const centerY = current.y + current.height / 2;
  const x = Math.max(area.x, Math.min(
    Math.round(centerX - size.width / 2),
    area.x + area.width - size.width
  ));
  const y = Math.max(area.y, Math.min(
    Math.round(centerY - size.height / 2),
    area.y + area.height - size.height
  ));

  dockSide = null;
  setWindowBounds({ x, y, ...size });
  expandedBounds = { x, y, ...size };
  sendDockState();
}

function beginWindowResize({ edge, x, y } = {}) {
  if (!mainWindow || mainWindow.isDestroyed() || typeof edge !== 'string') return;
  resizeSession = {
    edge,
    startX: Number(x) || 0,
    startY: Number(y) || 0,
    bounds: mainWindow.getBounds(),
  };
  clearDockTimer();
}

function updateWindowResize({ x, y } = {}) {
  if (!resizeSession || !mainWindow || mainWindow.isDestroyed()) return;
  const pointerX = Number(x) || 0;
  const pointerY = Number(y) || 0;
  const dx = pointerX - resizeSession.startX;
  const dy = pointerY - resizeSession.startY;
  const start = resizeSession.bounds;
  const next = { ...start };
  const { edge } = resizeSession;

  if (edge.includes('e')) next.width = Math.max(MIN_W, start.width + dx);
  if (edge.includes('s')) next.height = Math.max(MIN_H, start.height + dy);
  if (edge.includes('w')) {
    next.width = Math.max(MIN_W, start.width - dx);
    next.x = start.x + start.width - next.width;
  }
  if (edge.includes('n')) {
    next.height = Math.max(MIN_H, start.height - dy);
    next.y = start.y + start.height - next.height;
  }

  movingWindow = true;
  mainWindow.setBounds(next, false);
  expandedBounds = next;
}

function endWindowResize() {
  resizeSession = null;
  movingWindow = false;
  handleWindowMove();
}

function scheduleDockCollapse() {
  clearDockTimer();
  if (!dockAllowed || !dockSide || dockCollapsed) return;
  dockTimer = setTimeout(collapseDock, DOCK_DELAY);
}

function collapseDock() {
  if (!mainWindow || mainWindow.isDestroyed() || !dockAllowed || !dockSide || dockCollapsed) return;
  expandedBounds = mainWindow.getBounds();
  const area = screen.getDisplayMatching(expandedBounds).workArea;
  const x = dockSide === 'left'
    ? area.x - expandedBounds.width + DOCK_HANDLE
    : area.x + area.width - DOCK_HANDLE;
  dockCollapsed = true;
  setWindowBounds({ ...expandedBounds, x });
  sendDockState();
}

function expandDock(focus = false) {
  clearDockTimer();
  if (!mainWindow || mainWindow.isDestroyed() || !dockCollapsed || !expandedBounds) return;
  dockCollapsed = false;
  setWindowBounds(expandedBounds);
  mainWindow.show();
  if (focus) mainWindow.focus();
  sendDockState();
}

function handleWindowMove() {
  if (!mainWindow || mainWindow.isDestroyed() || movingWindow || dockCollapsed) return;
  const bounds = mainWindow.getBounds();
  expandedBounds = bounds;
  const nextSide = dockAllowed ? nearestDockSide(bounds) : null;
  if (nextSide !== dockSide) {
    dockSide = nextSide;
    sendDockState();
  }
  if (dockSide) scheduleDockCollapse();
  else clearDockTimer();
}

function createFlashWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  flashWindow = new BrowserWindow({
    width, height, x: 0, y: 0,
    transparent: true, frame: false, resizable: false,
    alwaysOnTop: true, focusable: false, skipTaskbar: true,
    hasShadow: false, type: 'toolbar',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false,
    },
  });
  flashWindow.loadFile(path.join(__dirname, 'renderer', 'flash.html'));
  flashWindow.hide();
}

function startFlash() {
  if (!flashWindow) createFlashWindow();
  flashWindow.show();
  flashWindow.webContents.send('flash-toggle', true);
  let v = true;
  flashTimer = setInterval(() => {
    v = !v;
    if (flashWindow && !flashWindow.isDestroyed()) flashWindow.webContents.send('flash-toggle', v);
  }, 500);
}

function stopFlash() {
  if (flashTimer) { clearInterval(flashTimer); flashTimer = null; }
  if (flashWindow && !flashWindow.isDestroyed()) {
    flashWindow.webContents.send('flash-toggle', false);
    flashWindow.hide();
  }
}

function startIdleMonitor() {
  if (idleTimer) clearInterval(idleTimer);
  idleTimer = setInterval(() => {
    const idleSec = powerMonitor.getSystemIdleTime();

    if (idleSec < IDLE_LIMIT_SEC) {
      idleAlerted = false;
      return;
    }
    if (idleAlerted || !mainWindow || mainWindow.isDestroyed()) return;

    idleAlerted = true;
    expandDock();
    mainWindow.show();
    mainWindow.focus();
    if (process.platform === 'darwin') app.focus({ steal: true });
    mainWindow.webContents.send('idle-reminder', idleSec);
  }, 5000);
}

function createTray() {
  tray = new Tray(createTrayIcon());
  const m = () => Menu.buildFromTemplate([
    { label: '显示/隐藏', click: () => {
      if (!mainWindow) return;
      mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
    }},
    { type: 'separator' },
    { label: '退出', click: () => { stopFlash(); app.quit(); } },
  ]);
  tray.setContextMenu(m());
  tray.setToolTip('硅鱼时钟');
  tray.on('click', () => {
    if (!mainWindow) return;
    mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
  });
  tray.on('right-click', () => tray.setContextMenu(m()));
}

function setupIPC() {
  ipcMain.handle('start-flash', () => startFlash());
  ipcMain.handle('stop-flash', () => stopFlash());
  ipcMain.handle('hide-window', () => { if (mainWindow) mainWindow.hide(); });
  ipcMain.handle('set-dock-allowed', (_event, allowed) => {
    dockAllowed = Boolean(allowed);
    if (!dockAllowed) {
      clearDockTimer();
      expandDock();
      dockSide = null;
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      dockSide = nearestDockSide(mainWindow.getBounds());
      if (dockSide) scheduleDockCollapse();
    }
    sendDockState();
  });
  ipcMain.handle('dock-hover', (_event, hovering) => {
    if (hovering) expandDock();
    else scheduleDockCollapse();
  });
  ipcMain.handle('expand-dock', () => expandDock(true));
  ipcMain.handle('set-window-mode', (_event, mode) => setWindowMode(mode));
  ipcMain.on('begin-window-resize', (_event, data) => beginWindowResize(data));
  ipcMain.on('update-window-resize', (_event, data) => updateWindowResize(data));
  ipcMain.on('end-window-resize', () => endWindowResize());
}

app.whenReady().then(() => {
  setupIPC();
  createWindow();
  createFlashWindow();
  createTray();
  startIdleMonitor();
});

app.on('window-all-closed', () => {});
app.on('before-quit', () => {
  if (idleTimer) clearInterval(idleTimer);
  clearDockTimer();
  stopFlash();
});
app.on('activate', () => {
  if (!mainWindow) createWindow();
  else mainWindow.show();
});
