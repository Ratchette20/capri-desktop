'use strict';

// The browser this PC has set as its default (Windows: the https association), so that "open the
// browser" and every web page she opens go to THAT one, whatever other browsers are installed.
// Web addresses themselves are opened with shell.openExternal, which already uses it.

const { execFile } = require('node:child_process');
const { spawn } = require('node:child_process');

const KNOWN = [
  [/opera[\\/_ ]*gx|operagx/i, 'Opera GX'], [/opera/i, 'Opera'], [/msedge/i, 'Microsoft Edge'], [/chrome/i, 'Google Chrome'],
  [/firefox/i, 'Firefox'], [/brave/i, 'Brave'], [/vivaldi/i, 'Vivaldi'], [/duckduckgo/i, 'DuckDuckGo'], [/arc\.exe/i, 'Arc'],
];

// A friendly name from the program's path (or the registry id)
function nameOf(text) {
  return KNOWN.find(([re]) => re.test(text))?.[1] || null;
}

// The program in a registry command line: "C:\...\opera.exe" -- "%1"  ->  C:\...\opera.exe
function exeOf(command) {
  const quoted = /^\s*"([^"]+\.exe)"/i.exec(command || '');
  if (quoted) return quoted[1];
  return /^\s*(.+?\.exe)(?=\s|$)/i.exec(command || '')?.[1] || null; // unquoted, spaces allowed
}

const reg = (args) => new Promise((resolve) => {
  execFile('reg', ['query', ...args], { windowsHide: true, timeout: 5000 }, (err, out) => resolve(err ? '' : String(out)));
});

let cached;

// { name, exe } or null (not Windows, or not found)
async function defaultBrowser() {
  if (cached !== undefined) return cached;
  cached = null;
  if (process.platform !== 'win32') return cached;
  const choice = await reg(['HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice', '/v', 'ProgId']);
  const progId = /ProgId\s+REG_SZ\s+(\S+)/i.exec(choice)?.[1];
  if (!progId) return cached;
  const command = /\(Default\)\s+REG_SZ\s+(.+)/i.exec(await reg([`HKCR\\${progId}\\shell\\open\\command`, '/ve']))?.[1]
    || /\(Default\)\s+REG_SZ\s+(.+)/i.exec(await reg([`HKLM\\SOFTWARE\\Classes\\${progId}\\shell\\open\\command`, '/ve']))?.[1];
  const exe = exeOf(command);
  cached = exe ? { name: nameOf(`${exe} ${progId}`) || exe.split(/[\\/]/).pop().replace(/\.exe$/i, ''), exe } : null;
  return cached;
}

// Opens the default browser itself (no page), or a blank start page when it can't be told apart
async function openBrowser(shell) {
  const b = await defaultBrowser();
  if (b) {
    spawn(b.exe, [], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
    return b;
  }
  await shell.openExternal('https://www.google.com');
  return { name: '', exe: '' };
}

module.exports = { defaultBrowser, openBrowser, nameOf, exeOf };
