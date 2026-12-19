'use strict';

// Keeping Capri up to date: each push to the main branch on GitHub is built into a release by the
// workflow in .github/workflows/release.yml; the installed Capri looks for it at start and every few
// hours, downloads it quietly and offers "restart to update" in her menu (it also installs by itself
// when you next quit her). Only the installed app updates (not `npm start`, which is `git pull`).

const { app } = require('electron');
const { log } = require('./debuglog');

const EVERY = 3 * 60 * 60 * 1000;

function start({ enabled, onChange }) {
  const state = { ready: null, checking: false };
  if (!app.isPackaged) return { state, check: async () => 'dev' };
  let autoUpdater;
  try {
    ({ autoUpdater } = require('electron-updater'));
  } catch (err) {
    log('update', `electron-updater missing: ${err.message}`);
    return { state, check: async () => 'missing' };
  }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = { info: (m) => log('update', String(m)), warn: (m) => log('update', `warn ${m}`), error: (m) => log('update', `error ${m}`), debug: () => {} };
  autoUpdater.on('update-available', (info) => log('update', `found ${info.version}`));
  autoUpdater.on('update-not-available', () => log('update', 'up to date'));
  autoUpdater.on('error', (err) => { state.checking = false; log('update', `error: ${err?.message || err}`); });
  autoUpdater.on('update-downloaded', (info) => {
    state.ready = info.version;
    state.checking = false;
    log('update', `downloaded ${info.version}`);
    onChange?.(state);
  });

  const check = async () => {
    if (state.checking || state.ready) return state.ready ? 'ready' : 'busy';
    state.checking = true;
    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      log('update', `check failed: ${err.message}`);
    }
    state.checking = false;
    return state.ready ? 'ready' : 'none';
  };
  setTimeout(() => { if (enabled()) check(); }, 20000).unref();
  setInterval(() => { if (enabled()) check(); }, EVERY).unref();
  return { state, check, install: () => autoUpdater.quitAndInstall(false, true) };
}

module.exports = { start };
