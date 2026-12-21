'use strict';

// Bug reports and ideas: GitHub issues on the project, opened from her menu with the version and the
// system already filled in (the issue forms in .github/ISSUE_TEMPLATE). Nothing is sent from here: the
// browser opens the form, you read it and press the button. The log is only copied when you ask,
// because it can hold names and messages.

const fs = require('node:fs');
const os = require('node:os');

const REPO = 'Ratchette20/capri-desktop';

// The address of the form: kind 'bug' or 'idea'
function issueUrl(kind, { version = '', browser = '' } = {}) {
  const bug = kind === 'bug';
  const q = new URLSearchParams({ template: bug ? 'bug.yml' : 'suggestion.yml', version: String(version).slice(0, 20) });
  if (bug) q.set('system', `Windows ${os.release()}${browser ? `, ${browser}` : ''}`.slice(0, 80));
  return `https://github.com/${REPO}/issues/new?${q}`;
}

// The last lines of the log, as text (empty when there is none)
function logTail(file, lines = 60) {
  try {
    return fs.readFileSync(file, 'utf8').trim().split('\n').slice(-lines).join('\n');
  } catch {
    return '';
  }
}

module.exports = { issueUrl, logTail, REPO };
