'use strict';
// MercyCut desktop shell.
//
// The app itself is still the single index.html file: this process only gives it a
// window, a native File menu and a private app:// origin. Serving the page from app://
// rather than file:// keeps it a normal secure origin, which is what the MediaRecorder,
// FFmpeg.wasm and MediaPipe code in the page already expects.

const { app, BrowserWindow, Menu, dialog, protocol, net, shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const { APP_SCHEME, APP_HOST, mimeFor, resolveAppFile, mediaUrl, tokenFromPathname, pageUrl } = require('./paths');
const { buildMenuTemplate } = require('./menu');

const APP_ROOT = path.join(__dirname, '..');
const WEB_URL = 'https://destiniedesigns.github.io/MercyCut/';

// Files handed to the page live here until the next pick, keyed by their one-off token,
// so app://local/<token> can serve exactly the file the user chose and nothing else.
const handOff = new Map();
const MAX_HANDOFFS = 8;

let mainWindow = null;

protocol.registerSchemesAsPrivileged([{
  scheme: APP_SCHEME,
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
}]);

function fileResponse(filePath) {
  if (!fs.existsSync(filePath)) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  try {
    return net.fetch(pathToFileURL(filePath).toString());
  } catch (err) {
    return new Response('Could not read ' + path.basename(filePath), { status: 500, headers: { 'content-type': 'text/plain' } });
  }
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, (request) => {
    const url = new URL(request.url);
    if (url.host !== APP_HOST) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });

    const token = tokenFromPathname(url.pathname);
    if (token) {
      const filePath = handOff.get(token);
      if (!filePath) return new Response('That file is no longer open', { status: 404, headers: { 'content-type': 'text/plain' } });
      return fileResponse(filePath);
    }

    const filePath = resolveAppFile(APP_ROOT, url.pathname);
    if (!filePath) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    return fileResponse(filePath);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 900,
    minHeight: 620,
    title: 'MercyCut',
    backgroundColor: '#1d0a38',
    show: false,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });

  // Everything runs locally; a stray link or popup opens in the real browser instead.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(APP_SCHEME + '://')) {
      event.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.loadURL(pageUrl());
}

function sendToPage(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('mercycut:open-file', payload);
}

async function pickFile({ title, kind, extensions }) {
  const options = {
    title,
    properties: ['openFile'],
    filters: [{ name: kind === 'project' ? 'MercyCut project' : 'Video', extensions }]
  };
  const result = mainWindow && !mainWindow.isDestroyed()
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
}

async function openVideo() {
  const filePath = await pickFile({ title: 'Open a video', kind: 'video', extensions: ['mp4', 'm4v', 'mov', 'webm', 'mkv', 'avi'] });
  if (!filePath) return;
  const token = crypto.randomUUID();
  for (const [existing, value] of handOff) if (value === filePath) handOff.delete(existing);
  handOff.set(token, filePath);
  while (handOff.size > MAX_HANDOFFS) handOff.delete(handOff.keys().next().value);
  sendToPage({ url: mediaUrl(token), name: path.basename(filePath), kind: 'video', type: mimeFor(filePath) });
}

async function openProject() {
  const filePath = await pickFile({ title: 'Open a MercyCut project', kind: 'project', extensions: ['json', 'mercycut'] });
  if (!filePath) return;
  const token = crypto.randomUUID();
  for (const [existing, value] of handOff) if (value === filePath) handOff.delete(existing);
  handOff.set(token, filePath);
  while (handOff.size > MAX_HANDOFFS) handOff.delete(handOff.keys().next().value);
  sendToPage({ url: mediaUrl(token), name: path.basename(filePath), kind: 'project', type: 'application/json' });
}

function installMenu() {
  const template = buildMenuTemplate({
    isMac: process.platform === 'darwin',
    openVideo,
    openProject,
    openWeb: () => shell.openExternal(WEB_URL),
    about: () => {
      dialog.showMessageBox(mainWindow || undefined, {
        type: 'info',
        title: 'About MercyCut',
        message: 'MercyCut ' + app.getVersion(),
        detail: 'Finds the best movement moments in a service video, cuts vertical clips and captions them.\n\nEverything runs on this computer: the video is never uploaded.'
      });
    }
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  registerAppProtocol();
  createWindow();
  installMenu();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
