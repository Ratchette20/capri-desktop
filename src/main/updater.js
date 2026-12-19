'use strict';

// Keeping Capri up to date: each push to the main branch on GitHub is built into a release by the
// workflow in .github/workflows/release.yml; the installed Capri looks for it at start and every few
// hours, downloads it quietly and offers "restart to update" in her menu (it also installs by itself
// when you next quit her). Only the installed app updates (not `npm start`, which is `git pull`).

const { app } = require('electron');
const { log } = require('./debuglog');

const EVERY = 3 * 60 * 60 * 1000;

// 1 when a is newer than b ("0.6.10" > "0.6.9")
const newer = (a, b) => {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

// check() answers { status, version, current, error }: 'dev' (run from the code), 'ready' (downloaded),
// 'downloading', 'none' (up to date) or 'error', so her menu can say what happened.
function start({ enabled, onChange }) {
  const current = app.getVersion();
  const state = { ready: null, checking: false, downloading: null, current };
  if (!app.isPackaged) return { state, check: async () => ({ status: 'dev', current }) };
  let autoUpdater;
  try {
    ({ autoUpdater } = require('electron-updater'));
  } catch (err) {
    log('update', `electron-updater missing: ${err.message}`);
    return { state, check: async () => ({ status: 'error', current, error: 'electron-updater missing' }) };
  }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = { info: (m) => log('update', String(m)), warn: (m) => log('update', `warn ${m}`), error: (m) => log('update', `error ${m}`), debug: () => {} };
  autoUpdater.on('update-available', (info) => { state.downloading = info.version; log('update', `found ${info.version} (this is ${current})`); });
  autoUpdater.on('update-not-available', () => log('update', `up to date (${current})`));
  autoUpdater.on('error', (err) => { state.checking = false; state.downloading = null; log('update', `error: ${err?.message || err}`); });
  autoUpdater.on('update-downloaded', (info) => {
    state.ready = info.version;
    state.downloading = null;
    state.checking = false;
    log('update', `downloaded ${info.version}`);
    onChange?.(state);
  });

  const check = async () => {
    if (state.ready) return { status: 'ready', version: state.ready, current };
    if (state.downloading) return { status: 'downloading', version: state.downloading, current };
    state.checking = true;
    try {
      const res = await autoUpdater.checkForUpdates();
      const version = res?.updateInfo?.version;
      state.checking = false;
      if (version && newer(version, current)) return { status: state.ready ? 'ready' : 'downloading', version, current };
      return { status: 'none', version, current };
    } catch (err) {
      state.checking = false;
      log('update', `check failed: ${err.message}`);
      return { status: 'error', current, error: String(err.message || err).split('\n')[0].slice(0, 200) };
    }
  };
  setTimeout(() => { if (enabled()) check(); }, 20000).unref();
  setInterval(() => { if (enabled()) check(); }, EVERY).unref();
  return { state, check, install: () => autoUpdater.quitAndInstall(false, true) };
}

module.exports = { start, newer };
