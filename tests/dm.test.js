'use strict';

// "Send a message on Discord": reading the request, the refusals, and the window-title check.

const test = require('node:test');
const assert = require('node:assert/strict');
const { send, problem } = require('../src/main/messaging');

const fakeInput = ({ titles, found = true }) => {
  const calls = [];
  let t = 0;
  return {
    calls,
    focus: async () => ({ found }),
    title: async () => titles[Math.min(t++, titles.length - 1)],
    keys: async (k) => { calls.push(['keys', k]); },
    type: async (s) => { calls.push(['type', s]); },
  };
};
const deps = (input) => ({ input, launchApp: async () => {}, sleep: async () => {} });
const dm = { app: 'discord', name: 'Bill', text: 'vien valorant' };

test('parseSend reads the French example and other languages', async () => {
  const { parseSend, parseSendTag } = await import('../src/renderer/js/dm.js');
  assert.deepEqual(parseSend('envoie un message sur discord a bill disant "vien valorant"'), { app: 'discord', name: 'bill', text: 'vien valorant' });
  assert.deepEqual(parseSend('send a message on Discord to Bill saying come play'), { app: 'discord', name: 'Bill', text: 'come play' });
  assert.equal(parseSend('ouvre discord'), null);
  assert.equal(parseSend('joue de la musique'), null);
  assert.deepEqual(parseSendTag('discord | Bill | come | play'), { app: 'discord', name: 'Bill', text: 'come|play' });
  assert.equal(parseSendTag('discord | Bill'), null);
});

test('refused texts and names', () => {
  assert.equal(problem(dm), null);
  for (const text of ['/ban bill', '@everyone venez', 'hi @here', '<@123> yo', 'a\nb', '', 'x'.repeat(501), 'ma carte 4111 1111 1111 1111']) {
    assert.equal(problem({ ...dm, text }), 'refused', text);
  }
  assert.equal(problem({ ...dm, name: 'everyone' }), 'name');
  assert.equal(problem({ ...dm, name: 'a/b' }), 'name');
  assert.equal(problem({ ...dm, app: 'whatsapp' }), 'unsupported');
});

test('sends when the window names the person', async () => {
  const input = fakeInput({ titles: ['Discord', '@Bill - Discord'] });
  const res = await send(dm, { ...deps(input), choose: async () => 0 });
  assert.equal(res.ok, true);
  assert.deepEqual(input.calls.filter((c) => c[0] === 'type').map((c) => c[1]), ['@Bill', '@Bill', 'vien valorant']); // searched, confirmed, found again, written
});

test('wrong conversation: Escape, and the message is never typed', async () => {
  const input = fakeInput({ titles: ['Discord', '@Paul - Discord'] });
  const res = await send(dm, deps(input));
  assert.equal(res.ok, false);
  assert.equal(res.code, 'wrong');
  assert.equal(input.calls.some((c) => c[0] === 'type' && c[1] === 'vien valorant'), false);
  assert.deepEqual(input.calls.at(-1), ['keys', [27]]);
});

test('no Discord window at all', async () => {
  const res = await send(dm, deps(fakeInput({ titles: ['x'], found: false })));
  assert.equal(res.code, 'noapp');
});

// a Discord whose quick search proposes these conversations, in order, for what is typed
const discord = (results, { start = 'Discord' } = {}) => {
  const calls = [];
  let title = start;
  let nth = 0;
  return {
    calls,
    focus: async () => ({ found: true }),
    title: async () => title,
    keys: async (k) => {
      calls.push(['keys', k]);
      if (k[0] === 40) nth++;
      if (k[0] === 13 && calls.some((c) => c[0] === 'type')) { title = results[Math.min(nth, results.length - 1)]; nth = 0; }
      if (k[0] === 27) title = 'Discord';
    },
    type: async (t) => calls.push(['type', t]),
  };
};
const typed = (input) => input.calls.filter((c) => c[0] === 'type').map((c) => c[1]);

test('not exactly who you named: Discord proposes, you pick, then it is sent', async () => {
  const input = discord(['@Wishcard_FR - Discord', '#wishcard | Serveur - Discord', '@Wish - Discord']);
  let proposed;
  const res = await send({ app: 'discord', name: 'Wishcard', text: 'salut' }, { ...deps(input), choose: async (found) => { proposed = found; return 0; } });
  assert.equal(res.ok, true);
  assert.equal(res.confirmed, true);
  assert.equal(res.seen, 'wishcard_fr');
  assert.equal(proposed.length >= 2, true);
  assert.equal(typed(input).at(-1), 'salut');
});

test('you cancel: Escape, and the message is never typed', async () => {
  const input = discord(['@Wishcard_FR - Discord']);
  const res = await send({ app: 'discord', name: 'Wishcard', text: 'salut' }, { ...deps(input), choose: async () => -1 });
  assert.equal(res.code, 'wrong');
  assert.equal(typed(input).includes('salut'), false);
  assert.deepEqual(input.calls.at(-1), ['keys', [27]]);
});

test('nothing found at all: nothing is sent', async () => {
  const input = discord(['Discord']);
  const res = await send({ app: 'discord', name: 'Wishcard', text: 'salut' }, { ...deps(input), choose: async () => 0 });
  assert.equal(res.ok, false);
  assert.equal(typed(input).includes('salut'), false);
});

test('parseSend: no Discord named, no text yet, other apps refused', async () => {
  const { parseSend } = await import('../src/renderer/js/dm.js');
  assert.deepEqual(parseSend('envoie un message à Wishcard'), { app: 'discord', name: 'Wishcard', text: null });
  assert.deepEqual(parseSend('envoie un message à Wishcard disant salut ça va'), { app: 'discord', name: 'Wishcard', text: 'salut ça va' });
  assert.equal(parseSend('envoie un message whatsapp à Maman'), null);
  assert.equal(parseSend('écris-moi un poème'), null);
});

test('sameName: yes, close, no', () => {
  const { sameName } = require('../src/main/messaging');
  assert.equal(sameName('Bill', '@Bill - Discord'), 'yes');
  assert.equal(sameName('Bill', '(2) Bill Gates | Discord'), 'yes');
  assert.equal(sameName('Bill', '@Billy_valo - Discord'), 'close');
  assert.equal(sameName('Bill', '#general | Mon serveur - Discord'), 'no');
  assert.equal(sameName('Bill', '@Paul - Discord'), 'no');
  assert.equal(sameName('Bill', 'Discord'), 'no');
});

test('an exact name is confirmed too: nothing is typed to anyone before you say yes', async () => {
  const input = fakeInput({ titles: ['Discord', '@Bill - Discord', 'Discord', '@Bill - Discord'] });
  let asked;
  const res = await send(dm, { ...deps(input), choose: async (found, who, message) => { asked = { n: found.length, who, message, typedBefore: input.calls.some((c) => c[0] === 'type' && c[1] === 'vien valorant') }; return 0; } });
  assert.equal(res.ok, true);
  assert.deepEqual([asked.n, asked.who, asked.message, asked.typedBefore], [1, 'Bill', 'vien valorant', false]);
  const refused = fakeInput({ titles: ['Discord', '@Bill - Discord'] });
  const no = await send(dm, { ...deps(refused), choose: async () => -1 });
  assert.equal(no.code, 'wrong');
  assert.equal(refused.calls.some((c) => c[0] === 'type' && c[1] === 'vien valorant'), false);
});

test('parseYesNo: said or typed', async () => {
  const { parseYesNo } = await import('../src/renderer/js/dm.js');
  assert.equal(parseYesNo('Oui !'), 'yes');
  assert.equal(parseYesNo('oui c’est lui'), 'yes');
  assert.equal(parseYesNo('Non.'), 'no');
  assert.equal(parseYesNo('yes'), 'yes');
  assert.equal(parseYesNo('bof'), null);
  assert.deepEqual(parseYesNo('le deuxième', ['Bill', 'Bill6']), { index: 1 });
  assert.deepEqual(parseYesNo('Bill6', ['Bill', 'Bill6']), { index: 1 });
});
