'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fromPress, kind, valueOf, Binds, MOUSE } = require('../src/main/binds');

const audio = () => import(`data:text/javascript;base64,${fs.readFileSync(path.join(__dirname, '../src/renderer/js/audio.js')).toString('base64')}`);

test('a key press becomes an accelerator, a modifier alone does not', () => {
  assert.equal(fromPress({ code: 'KeyV', ctrl: true, alt: true }), 'Control+Alt+V');
  assert.equal(fromPress({ code: 'F9' }), 'F9');
  assert.equal(fromPress({ code: 'ArrowUp', shift: true }), 'Shift+Up');
  assert.equal(fromPress({ code: 'ControlLeft', ctrl: true }), null);
});

test('what is allowed: mouse side buttons, keys with a modifier, F keys alone; never a bare letter', () => {
  assert.equal(kind('Mouse:Middle'), 'mouse');
  assert.equal(kind('Mouse:Left'), null);
  assert.equal(kind('Control+Alt+V'), 'key');
  assert.equal(kind('F9'), 'key');
  assert.equal(kind('V'), null);
  assert.equal(kind('Space'), null);
  assert.equal(kind('Control+Control+V'), null);
  assert.equal(kind(''), null);
});

test('her old shortcut (micHotkey) is still her talk key until you pick one', () => {
  assert.equal(valueOf({ micHotkey: 'F9' }, 'talk'), 'F9');
  assert.equal(valueOf({ micHotkey: 'F9', keyTalk: '' }, 'talk'), '');
  assert.equal(valueOf({}, 'hide'), 'Control+Alt+C');
});

test('binding: keys registered, mouse buttons watched, clashes and busy keys reported', () => {
  const registered = new Map();
  const shortcut = { register: (a, fn) => (a === 'F10' ? false : (registered.set(a, fn), true)), unregister: (a) => registered.delete(a) };
  let watched = null;
  const mouse = { set: (keys, fn) => { watched = { keys, fn }; } };
  const ran = [];
  const binds = new Binds({ shortcut, mouse, run: { talk: () => ran.push('talk'), hide: () => ran.push('hide'), stop: () => ran.push('stop') } });
  const failed = binds.apply({ keyTalk: 'Mouse:Middle', keyHide: 'F10', keyStop: 'Control+Alt+X' });
  assert.deepEqual(failed, { hide: 'busy' });
  assert.deepEqual([...registered.keys()], ['Control+Alt+X']);
  assert.deepEqual(watched.keys, [MOUSE['Mouse:Middle']]);
  watched.fn(MOUSE['Mouse:Middle']);
  registered.get('Control+Alt+X')();
  assert.deepEqual(ran, ['talk', 'stop']);
  assert.deepEqual(binds.apply({ keyTalk: 'F9', keyHide: 'F9', keyStop: '' }), { hide: 'taken' });
  binds.pause(true);
  assert.equal(registered.size, 0, 'nothing bound while the keys window listens');
});

test('"Capri" with the online engine: your choice of it is the OK; local stays private', async () => {
  const { wakeEngine } = await audio();
  assert.equal(wakeEngine({ sttEngine: 'online' }, { online: 'groq', local: false }), 'online');
  assert.equal(wakeEngine({ sttEngine: 'online' }, { online: 'groq', local: true }), 'online');
  assert.equal(wakeEngine({ sttEngine: 'auto' }, { online: 'groq', local: false }), null, 'auto: not without your OK');
  assert.equal(wakeEngine({ sttEngine: 'auto', wakeOnline: true }, { online: 'groq', local: false }), 'online');
  assert.equal(wakeEngine({ sttEngine: 'auto', wakeOnline: true }, { online: 'groq', local: true }), 'local');
  assert.equal(wakeEngine({ sttEngine: 'local' }, { online: 'groq', local: false }), null);
  assert.equal(wakeEngine({ sttEngine: 'online' }, { online: null, local: true }), null);
});
