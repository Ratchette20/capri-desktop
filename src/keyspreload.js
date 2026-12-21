'use strict';

// Her keys window's only way to talk to Capri: read the keys, set one, say it is waiting for a press.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('keys', {
  get: () => ipcRenderer.invoke('keys:get'),
  set: (req) => ipcRenderer.invoke('keys:set', req),
  capture: (on) => ipcRenderer.send('keys:capture', Boolean(on)),
  close: () => ipcRenderer.send('keys:close'),
  minimize: () => ipcRenderer.send('keys:minimize'),
});
