'use strict';

// Her keys: what each of her three actions is bound to — a keyboard shortcut (Electron accelerator, from
// anywhere) or a mouse button (middle click, or the two side buttons; Windows only, see mousewatch.js).
//   talk: opens her ears · hide: puts her away in her biochip, or brings her back · stop: stops what she does on the PC

const ACTIONS = ['talk', 'hide', 'stop'];
const DEFAULTS = { talk: '', hide: 'Control+Alt+C', stop: 'Control+Alt+X' };
const CONFIG_KEY = { talk: 'keyTalk', hide: 'keyHide', stop: 'keyStop' };
const MOUSE = { 'Mouse:Middle': 0x04, 'Mouse:Back': 0x05, 'Mouse:Forward': 0x06 }; // Windows virtual-key codes

// What a key press (KeyboardEvent.code) is called in an accelerator
const NAMED = {
  Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert',
  Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
  Pause: 'Pause', PrintScreen: 'PrintScreen', ScrollLock: 'Scrolllock', NumLock: 'Numlock',
  Comma: ',', Period: '.', Minus: '-', Equal: '=', Semicolon: ';', Slash: '/', Backquote: '`', BracketLeft: '[', BracketRight: ']', Quote: "'", Backslash: '\\',
  NumpadAdd: 'numadd', NumpadSubtract: 'numsub', NumpadMultiply: 'nummult', NumpadDivide: 'numdiv', NumpadDecimal: 'numdec',
};
// A key that can be used alone, without Ctrl/Alt/Shift: none that you type with (a bare letter would steal it from everything)
const ALONE = /^(F([1-9]|1\d|2[0-4])|Insert|Home|End|PageUp|PageDown|Pause|PrintScreen|Scrolllock|Numlock|num[0-9]|numadd|numsub|nummult|numdiv|numdec)$/;
const MODS = ['Control', 'Alt', 'Shift', 'Super'];

// A key press from the keys window → "Control+Alt+K", or null when it is only a modifier or no key we know
function fromPress({ code = '', ctrl = false, alt = false, shift = false, meta = false } = {}) {
  let key = null;
  if (/^Key[A-Z]$/.test(code)) key = code.slice(3);
  else if (/^Digit[0-9]$/.test(code)) key = code.slice(5);
  else if (/^F([1-9]|1\d|2[0-4])$/.test(code)) key = code;
  else if (/^Numpad[0-9]$/.test(code)) key = `num${code.slice(6)}`;
  else if (NAMED[code]) key = NAMED[code];
  if (!key) return null;
  return [ctrl && 'Control', alt && 'Alt', shift && 'Shift', meta && 'Super', key].filter(Boolean).join('+');
}

// 'key', 'mouse' or null (nothing, or not allowed)
function kind(value) {
  if (!value) return null;
  if (value in MOUSE) return 'mouse';
  const parts = String(value).split('+');
  const key = parts.pop();
  if (!key || new Set(parts).size !== parts.length || !parts.every((p) => MODS.includes(p))) return null;
  if (!(/^[A-Z0-9]$/.test(key) || /^F([1-9]|1\d|2[0-4])$/.test(key) || Object.values(NAMED).includes(key) || /^num[0-9]$/.test(key))) return null;
  if (!parts.length && !ALONE.test(key)) return null;
  return 'key';
}

// The value of an action, from her config (the shortcut she had before this: micHotkey)
function valueOf(cfg, action) {
  const v = cfg[CONFIG_KEY[action]];
  if (action === 'talk' && (v === null || v === undefined)) return cfg.micHotkey || '';
  return v === null || v === undefined ? DEFAULTS[action] : v;
}

const show = (value) => String(value || '').replace('Control', 'Ctrl').replace('Mouse:', '');

// The bindings at work: `shortcut` is Electron's globalShortcut, `mouse` a MouseWatch, `run` the three actions.
class Binds {
  constructor({ shortcut, mouse, run }) {
    Object.assign(this, { shortcut, mouse, run });
    this.keys = [];
    this.paused = false;
  }

  // Binds what the config says; returns { action: reason } for each that could not be
  apply(cfg) {
    for (const accelerator of this.keys) this.shortcut.unregister(accelerator);
    this.keys = [];
    const failed = {};
    const buttons = new Map(); // virtual key → action
    const taken = new Set();
    for (const action of ACTIONS) {
      const value = valueOf(cfg, action);
      if (!value) continue;
      const k = kind(value);
      if (!k) { failed[action] = 'invalid'; continue; }
      if (taken.has(value)) { failed[action] = 'taken'; continue; }
      taken.add(value);
      if (k === 'mouse') {
        buttons.set(MOUSE[value], action);
        continue;
      }
      let ok = false;
      try {
        ok = this.shortcut.register(value, () => !this.paused && this.run[action]());
      } catch {
        ok = false;
      }
      if (ok) this.keys.push(value);
      else failed[action] = 'busy'; // another program has it
    }
    this.mouse?.set([...buttons.keys()], (vk) => {
      const action = buttons.get(vk);
      if (action && !this.paused) this.run[action]();
    });
    return failed;
  }

  // While the keys window waits for a press: nothing fires (a bound key would never reach the window)
  pause(on, cfg) {
    this.paused = Boolean(on);
    if (on) {
      for (const accelerator of this.keys) this.shortcut.unregister(accelerator);
      this.keys = [];
    } else if (cfg) {
      this.apply(cfg);
    }
  }

  stop() {
    for (const accelerator of this.keys) this.shortcut.unregister(accelerator);
    this.keys = [];
    this.mouse?.set([], null);
  }
}

module.exports = { ACTIONS, DEFAULTS, CONFIG_KEY, MOUSE, fromPress, kind, valueOf, show, Binds };
