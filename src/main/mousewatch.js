'use strict';

// The mouse buttons bound to her actions (Windows only): a PowerShell helper (mouse.ps1) kept running
// while at least one button is bound, one "down <virtual key>" line per press.

const path = require('node:path');
const readline = require('node:readline');
const { spawn } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'mouse.ps1').replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`);

class MouseWatch {
  constructor({ spawnFn = spawn, script = SCRIPT, platform = process.platform, pid = process.pid } = {}) {
    Object.assign(this, { spawnFn, script, platform, pid });
    this.child = null;
    this.keys = '';
    this.onDown = null;
  }

  // The virtual keys to watch (none: the helper stops) and who hears of a press
  set(keys, onDown) {
    this.onDown = onDown;
    const sig = [...keys].sort().join(',');
    if (sig === this.keys && (this.child || !sig)) return;
    this.kill();
    this.keys = sig;
    if (!sig || this.platform !== 'win32') return;
    let child;
    try {
      child = this.spawnFn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', this.script, '-Keys', sig, '-Parent', String(this.pid)], {
        windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      return;
    }
    this.child = child;
    readline.createInterface({ input: child.stdout }).on('line', (line) => {
      const m = /^down (\d+)$/.exec(line.trim());
      if (m && this.child === child) this.onDown?.(Number(m[1]));
    });
    child.on('exit', () => { if (this.child === child) this.child = null; });
    child.on('error', () => { if (this.child === child) this.child = null; });
  }

  kill() {
    const child = this.child;
    this.child = null;
    try { child?.kill(); } catch { /* already gone */ }
  }
}

module.exports = { MouseWatch };
