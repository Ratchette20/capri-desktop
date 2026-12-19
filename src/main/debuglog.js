'use strict';

// A plain log of what she tried and why it failed (searches, messages, her hands on the PC), in her
// data folder, so a "it didn't work" can be answered. Never holds a key or a screenshot; capped at 1 MB.

const fs = require('node:fs');
const path = require('node:path');

let file = null;
const MAX = 1024 * 1024;

function init(dir) {
  file = path.join(dir, 'capri-debug.log');
  try {
    if (fs.existsSync(file) && fs.statSync(file).size > MAX) fs.renameSync(file, `${file}.old`);
  } catch {
    // no log is better than no Capri
  }
  return file;
}

function log(area, message, extra) {
  if (!file) return;
  const detail = extra === undefined ? '' : ` ${typeof extra === 'string' ? extra : JSON.stringify(extra)}`;
  try {
    fs.appendFileSync(file, `${new Date().toISOString()} [${area}] ${message}${detail}\n`.slice(0, 2000));
  } catch {
    // same
  }
}

module.exports = { init, log, path: () => file };
