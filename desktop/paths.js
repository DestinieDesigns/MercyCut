'use strict';
// Pure helpers for the desktop shell: mapping an app:// URL onto a file inside the app
// folder, and naming the one-off hand-off of a file the user picked in a native dialog.
// Nothing Electron-specific lives here, so the rules can be tested with plain node.

const path = require('node:path');

const APP_SCHEME = 'app';
const APP_HOST = 'mercycut';
const MEDIA_PREFIX = '/local/';

const MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.json': 'application/json',
  '.mercycut': 'application/json',
  '.srt': 'text/plain',
  '.vtt': 'text/vtt'
};

function mimeFor(fileName) {
  return MIME_BY_EXT[path.extname(String(fileName || '')).toLowerCase()] || 'application/octet-stream';
}

// Turns a request pathname into a file inside `root`, or null when the path would
// leave the folder (../, an encoded escape, a null byte) or is not usable at all.
function resolveAppFile(root, pathname) {
  if (typeof pathname !== 'string' || !pathname) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (err) {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  if (!relative) return null;
  const resolvedRoot = path.resolve(root);
  const target = path.resolve(resolvedRoot, relative);
  if (target !== resolvedRoot && !target.startsWith(resolvedRoot + path.sep)) return null;
  return target;
}

function mediaPath(token) {
  return MEDIA_PREFIX + token;
}

// Only the tokens this process generated itself are accepted back from the renderer.
function tokenFromPathname(pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith(MEDIA_PREFIX)) return null;
  const token = pathname.slice(MEDIA_PREFIX.length);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(token) ? token : null;
}

function mediaUrl(token) {
  return APP_SCHEME + '://' + APP_HOST + mediaPath(token);
}

function pageUrl() {
  return APP_SCHEME + '://' + APP_HOST + '/index.html';
}

module.exports = {
  APP_SCHEME,
  APP_HOST,
  MEDIA_PREFIX,
  mimeFor,
  resolveAppFile,
  mediaPath,
  tokenFromPathname,
  mediaUrl,
  pageUrl
};
