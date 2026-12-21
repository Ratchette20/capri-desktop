'use strict';

// Her menu window: the tray menu as data, and a click by position.

const test = require('node:test');
const assert = require('node:assert/strict');
const { serialize, invoke, itemAt } = require('../src/main/menuwin');

const menu = (items) => ({ items });
// like Electron's MenuItem: its click flips a checkbox / radio, then runs the handler
const native = (o) => { const it = { ...o }; const handler = o.click; if (handler) it.click = () => { if (it.type === 'checkbox' || it.type === 'radio') it.checked = !it.checked; handler(it); }; return it; };
const calls = [];
const tray = menu([
  { label: 'Online', enabled: false },
  { type: 'separator' },
  native({ label: 'Teleport', type: 'normal', click: () => calls.push('teleport') }),
  { label: 'Mic', submenu: menu([
    native({ label: 'Auto', type: 'checkbox', checked: false, click: (i) => calls.push(`auto:${i.checked}`) }),
    { label: 'Source', submenu: menu([native({ label: 'USB', type: 'radio', checked: false, click: (i) => calls.push(`usb:${i.checked}`) })]) },
  ]) },
  { label: 'Hidden', visible: false, click: () => calls.push('hidden') },
]);

test('serialize keeps the structure, drops hidden items and gives positions', () => {
  const s = serialize(tray);
  assert.deepEqual(s.map((i) => i.label ?? i.type), ['Online', 'separator', 'Teleport', 'Mic']);
  assert.equal(s[2].path, '2');
  assert.equal(s[3].submenu[1].submenu[0].path, '3.1.0');
  assert.equal(s[0].enabled, false);
  assert.equal(JSON.stringify(s).includes('click'), false);
});

test('invoke clicks like the native menu: checkboxes flip first, groups and grey lines do nothing', () => {
  assert.equal(invoke(tray, '2'), true);
  assert.equal(invoke(tray, '3.0'), true);
  assert.equal(invoke(tray, '3.1.0'), true);
  assert.deepEqual(calls, ['teleport', 'auto:true', 'usb:true']);
  assert.equal(invoke(tray, '3'), false);   // a group
  assert.equal(invoke(tray, '0'), false);   // a status line
  assert.equal(invoke(tray, '9'), false);   // nothing there
  assert.equal(invoke(tray, '../x'), false);
  assert.equal(itemAt(tray, '3.1.0').label, 'USB');
});
