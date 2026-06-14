const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('siliconFish', {
  startFlash: () => ipcRenderer.invoke('start-flash'),
  stopFlash: () => ipcRenderer.invoke('stop-flash'),
  hideWindow: () => ipcRenderer.invoke('hide-window'),
  setDockAllowed: (allowed) => ipcRenderer.invoke('set-dock-allowed', allowed),
  dockHover: (hovering) => ipcRenderer.invoke('dock-hover', hovering),
  expandDock: () => ipcRenderer.invoke('expand-dock'),
  setWindowMode: (mode) => ipcRenderer.invoke('set-window-mode', mode),
  beginWindowResize: (edge, x, y) => ipcRenderer.send('begin-window-resize', { edge, x, y }),
  updateWindowResize: (x, y) => ipcRenderer.send('update-window-resize', { x, y }),
  endWindowResize: () => ipcRenderer.send('end-window-resize'),
  onFlashToggle: (fn) => { ipcRenderer.on('flash-toggle', (_e, v) => fn(v)); },
  onIdleReminder: (fn) => { ipcRenderer.on('idle-reminder', (_e, idleSec) => fn(idleSec)); },
  onDockState: (fn) => { ipcRenderer.on('dock-state', (_e, state) => fn(state)); },
  removeFlashListener: () => { ipcRenderer.removeAllListeners('flash-toggle'); },
  removeIdleReminderListener: () => { ipcRenderer.removeAllListeners('idle-reminder'); },
  removeDockStateListener: () => { ipcRenderer.removeAllListeners('dock-state'); },
});
