'use strict';
// The only bridge the page gets: it can be told which file the user picked in the
// native dialog, and nothing else. No filesystem, no node, no ipc senders.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mercyCutDesktop', {
  version: process.versions.electron,
  platform: process.platform,
  // payload: { url, name, kind: 'video' | 'project', type }
  onOpenFile(callback) {
    if (typeof callback !== 'function') return;
    ipcRenderer.on('mercycut:open-file', (_event, payload) => callback(payload));
  }
});
