'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// Electron and PowerShell can't run here: what can be checked is that the pieces are wired to each other.
test('the watcher says when the window in front covers its screen, and main turns the guard on from it', () => {
  assert.match(read('src/main/windows.ps1'), /"full\\":"\)\.Append\(Covers\(/);
  const main = read('src/main/main.js');
  assert.match(main, /data\?\.game \|\| data\?\.full/);
  assert.match(main, /if \(gameOn\) return; \/\/ in a game she is glass/);
  assert.match(main, /updateGameGuard\(data\);/);
});

test('in a game the typing line is hidden, the submit refused, and the setting can be turned off', () => {
  assert.match(read('src/renderer/js/panel.js'), /this\.locked\) return;/);
  assert.match(read('src/renderer/styles/capri.css'), /\.panel--locked \.panel__chat \{ display: none/);
  assert.match(read('src/main/config.js'), /gameGuard: true/);
  const { TRAY } = require('../src/main/labels');
  for (const lang of Object.keys(TRAY)) assert.ok(TRAY[lang].gameGuard, lang);
});
