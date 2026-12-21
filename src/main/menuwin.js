'use strict';

// Her menu as a window you can read and search, instead of a list that pops up and goes away: the
// same entries as the tray menu (main.js builds it, in your language), turned into plain data for
// src/renderer/menu.html and clicked back by their position. Pure: no Electron in here.

// [{ path: '3.1', label, type, checked, enabled, submenu }] from an Electron Menu (or anything shaped like one)
function serialize(menu, prefix = '') {
  return (menu?.items || []).flatMap((item, i) => {
    if (item.visible === false) return [];
    if (item.type === 'separator') return [{ type: 'separator' }];
    const path = `${prefix}${i}`;
    const out = { path, label: String(item.label || ''), type: item.type || 'normal', checked: Boolean(item.checked), enabled: item.enabled !== false };
    if (item.submenu) out.submenu = serialize(item.submenu, `${path}.`);
    return [out];
  });
}

// The item at a position ('3.1'), or null
function itemAt(menu, path) {
  let node = menu;
  let item = null;
  for (const part of String(path).split('.')) {
    const i = Number(part);
    if (!Number.isInteger(i) || !node?.items?.[i]) return null;
    item = node.items[i];
    node = item.submenu;
  }
  return item;
}

// Clicks it like the tray would; false when there is nothing to click (a group, a grey line)
function invoke(menu, path) {
  const item = itemAt(menu, path);
  if (!item || item.enabled === false || item.submenu || typeof item.click !== 'function') return false;
  // item.click is Electron's own wrapper: what a click on the native menu calls (it flips a checkbox's
  // `checked` itself, then runs the handler), so nothing more is done here
  item.click();
  return true;
}

module.exports = { serialize, itemAt, invoke };
