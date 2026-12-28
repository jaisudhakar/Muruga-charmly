'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vel', {
  onVisit: (fn) => ipcRenderer.on('visit', (_e, visit) => fn(visit)),
  finished: (result) => ipcRenderer.send('finished', result),
  clickable: (rects) => ipcRenderer.send('clickable', rects),
  hover: (over) => ipcRenderer.send('hover', over),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (s) => ipcRenderer.invoke('settings:set', s)
});
