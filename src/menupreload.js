'use strict';

// The menu window's only way to talk to Capri: read the menu, click an entry, close.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('menu', {
  model: () => ipcRenderer.invoke('menu:model'),
  invoke: (path) => ipcRenderer.invoke('menu:invoke', String(path)),
  close: () => ipcRenderer.send('menu:close'),
  minimize: () => ipcRenderer.send('menu:minimize'),
  onChanged: (cb) => ipcRenderer.on('menu:changed', () => cb()),
});
