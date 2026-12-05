'use strict';
// The application menu, kept apart from window code so it can be checked without
// starting Electron. Every action is a plain callback supplied by main.js.

function buildMenuTemplate(options) {
  const isMac = Boolean(options && options.isMac);
  const handler = (name) => (typeof (options && options[name]) === 'function' ? options[name] : () => {});
  const template = [];

  if (isMac) template.push({ role: 'appMenu' });

  template.push({
    label: 'File',
    submenu: [
      { label: 'Open Video…', accelerator: 'CmdOrCtrl+O', click: handler('openVideo') },
      { label: 'Open Project…', accelerator: 'CmdOrCtrl+Shift+O', click: handler('openProject') },
      { type: 'separator' },
      isMac ? { role: 'close' } : { role: 'quit' }
    ]
  });

  // Text fields (clip names, caption lines) need the clipboard and undo roles.
  template.push({ role: 'editMenu' });
  template.push({ role: 'viewMenu' });

  const help = [{ label: 'MercyCut on the web', click: handler('openWeb') }];
  if (!isMac) {
    help.push({ type: 'separator' });
    help.push({ label: 'About MercyCut', click: handler('about') });
  }
  template.push({ label: 'Help', role: 'help', submenu: help });

  return template;
}

module.exports = { buildMenuTemplate };
