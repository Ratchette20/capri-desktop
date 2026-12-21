// Her keys window: for each action, what it is bound to; "change" waits for the next key or mouse button.
// Only textContent is written. What a press means (and whether it is allowed) is decided in main (binds.js).

const rows = document.getElementById('rows');
const message = document.getElementById('message');
let data = { rows: [], ui: {}, win: true };
let listening = null; // the action waiting for a press

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
const ERRORS = { busy: 'keysBusy', taken: 'keysTaken', invalid: 'keysInvalid', winOnly: 'keysWinOnly' };
const NAMES = { talk: 'keysTalk', hide: 'keysHide', stop: 'keysStop' };

function draw() {
  const ui = data.ui;
  document.getElementById('title').textContent = ui.keysTitle || '';
  document.getElementById('intro').textContent = ui.keysIntro || '';
  document.getElementById('note').textContent = data.win ? ui.keysMouseNote || '' : '';
  document.getElementById('min').title = ui.winMin || '';
  document.getElementById('close').title = ui.winClose || '';
  rows.replaceChildren();
  for (const row of data.rows) {
    const box = el('div', 'row');
    box.append(el('div', 'name', ui[NAMES[row.action]] || row.action));
    const line = el('div', 'line');
    const waiting = listening === row.action;
    line.append(el('span', `chip${waiting ? ' wait' : row.shown ? '' : ' none'}`, waiting ? ui.keysPress || '…' : (row.value.startsWith('Mouse:') ? ui[`keysMouse${row.value.slice(6)}`] : row.shown) || ui.keysNone || ''));
    const change = el('button', 'btn', ui.keysChange || '');
    change.addEventListener('click', () => (waiting ? stop() : start(row.action)));
    line.append(change);
    if (row.value) {
      const remove = el('button', 'btn', ui.keysRemove || '');
      remove.addEventListener('click', () => apply({ action: row.action, clear: true }));
      line.append(remove);
    }
    if (row.changed) {
      const reset = el('button', 'btn', ui.keysDefault || '');
      reset.addEventListener('click', () => apply({ action: row.action, reset: true }));
      line.append(reset);
    }
    box.append(line);
    if (row.failed === 'busy') box.append(el('div', 'failed', ui.keysBusy || ''));
    rows.append(box);
  }
}

function start(action) {
  listening = action;
  message.textContent = '';
  window.keys.capture(true); // her own keys stop for now, or they would never reach this window
  draw();
}

function stop() {
  if (!listening) return;
  listening = null;
  window.keys.capture(false);
  draw();
}

async function apply(req) {
  const res = await window.keys.set(req);
  if (!res) return;
  data.rows = res.rows;
  message.textContent = res.ok ? '' : data.ui[ERRORS[res.error]] || '';
  if (res.ok || res.error !== 'invalid') stop(); else draw();
}

window.addEventListener('keydown', (e) => {
  if (!listening) {
    if (e.key === 'Escape') window.keys.close();
    return;
  }
  e.preventDefault();
  if (/^(Control|Shift|Alt|Meta|OS)/.test(e.code)) return; // a modifier alone: wait for the key
  if (e.code === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey) { stop(); return; }
  apply({ action: listening, press: { code: e.code, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey } });
});

window.addEventListener('mousedown', (e) => {
  if (!listening || e.target.closest('button')) return;
  e.preventDefault();
  const name = { 1: 'Middle', 3: 'Back', 4: 'Forward' }[e.button];
  if (name) apply({ action: listening, mouse: name });
  else message.textContent = data.ui.keysLeftRight || '';
});
window.addEventListener('auxclick', (e) => { if (listening) e.preventDefault(); });
document.getElementById('close').addEventListener('click', () => window.keys.close());
document.getElementById('min').addEventListener('click', () => window.keys.minimize());

window.keys.get().then((res) => {
  if (res) data = res;
  draw();
});
