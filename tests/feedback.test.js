'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { issueUrl, logTail } = require('../src/main/feedback');

test('the bug form opens with the version and system filled in', () => {
  const u = new URL(issueUrl('bug', { version: '0.6.5', browser: 'Opera GX' }));
  assert.equal(u.origin + u.pathname, 'https://github.com/Ratchette20/capri-desktop/issues/new');
  assert.equal(u.searchParams.get('template'), 'bug.yml');
  assert.equal(u.searchParams.get('version'), '0.6.5');
  assert.match(u.searchParams.get('system'), /Opera GX/);
  assert.equal(new URL(issueUrl('idea', { version: '0.6.5' })).searchParams.get('template'), 'suggestion.yml');
});

test('the issue forms exist and the ids the address fills are in them', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', '.github', 'ISSUE_TEMPLATE', f), 'utf8');
  assert.match(read('bug.yml'), /id: version/);
  assert.match(read('bug.yml'), /id: system/);
  assert.match(read('suggestion.yml'), /id: version/);
});

test('logTail gives the last lines, and nothing when there is no log', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'capri-')), 'log');
  fs.writeFileSync(file, Array.from({ length: 100 }, (_, i) => `line ${i}`).join('\n'));
  assert.equal(logTail(file, 3), 'line 97\nline 98\nline 99');
  assert.equal(logTail(path.join(os.tmpdir(), 'nope-capri')), '');
});
