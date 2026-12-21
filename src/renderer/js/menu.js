// Her menu window: the tray menu's entries, grouped, searchable, clicked by position (menu:invoke).
// Only textContent is ever written (nothing from the menu is trusted as markup).

const list = document.getElementById('list');
const search = document.getElementById('search');
const opened = new Set(); // groups left open, kept across refreshes
let data = { items: [], version: '', ui: {} };

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

const matches = (item, q) => item.label.toLowerCase().includes(q)
  || (item.submenu || []).some((child) => matches(child, q));

function leaf(item) {
  if (!item.enabled && item.type === 'normal') return el('div', 'info', item.label); // a status line
  const row = el('button', `item${item.checked ? ' on' : ''}`);
  row.disabled = !item.enabled;
  if (item.type === 'checkbox' || item.type === 'radio') row.append(el('span', `mark ${item.type}`));
  row.append(el('span', '', item.label));
  row.addEventListener('click', async () => {
    await window.menu.invoke(item.path); // the window stays: you close it, or put it away, yourself
  });
  return row;
}

function group(item, q) {
  const box = el('div', `group${opened.has(item.path) || q ? ' open' : ''}`);
  const head = el('button', 'head', item.label);
  head.addEventListener('click', () => {
    if (opened.has(item.path)) opened.delete(item.path); else opened.add(item.path);
    box.classList.toggle('open');
  });
  const body = el('div', 'body');
  render(item.submenu, body, q && !item.label.toLowerCase().includes(q) ? q : '');
  box.append(head, body);
  return box;
}

function render(items, into, q) {
  let separated = false;
  for (const item of items) {
    if (item.type === 'separator') { separated = true; continue; }
    if (q && !matches(item, q)) continue;
    if (separated && into.lastChild) into.append(document.createElement('hr'));
    separated = false;
    into.append(item.submenu ? group(item, q) : leaf(item));
  }
}

function draw() {
  const q = search.value.trim().toLowerCase();
  list.replaceChildren();
  render(data.items, list, q);
  if (!list.childNodes.length) list.append(el('div', 'empty', data.ui.empty || ''));
}

async function load() {
  data = await window.menu.model();
  document.getElementById('version').textContent = data.version ? `v${data.version}` : '';
  search.placeholder = data.ui.search || '';
  draw();
}

search.addEventListener('input', draw);
document.getElementById('close').addEventListener('click', () => window.menu.close());
document.getElementById('min').addEventListener('click', () => window.menu.minimize());
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (search.value) { search.value = ''; draw(); } else window.menu.close(); }
  else if (e.key === '/' && document.activeElement !== search) { e.preventDefault(); search.focus(); }
});
window.menu.onChanged(load);
load().then(() => search.focus());
