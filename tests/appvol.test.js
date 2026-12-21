'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const load = () => import(`data:text/javascript;base64,${fs.readFileSync(path.join(__dirname, '../src/renderer/js/appvol.js')).toString('base64')}`);

test('the volume of one app, named', async () => {
  const { parseAppVolume: p } = await load();
  assert.deepEqual(p('baisse le son de spotify'), { app: 'spotify', generic: false, delta: -10 });
  assert.deepEqual(p('monte le volume de Discord'), { app: 'Discord', generic: false, delta: 10 });
  assert.deepEqual(p('mets le son de spotify à 30%'), { app: 'spotify', generic: false, level: 30 });
  assert.deepEqual(p('lower the volume of Chrome'), { app: 'Chrome', generic: false, delta: -10 });
  assert.deepEqual(p('coupe le son de discord'), { app: 'discord', generic: false, mute: true });
});

test('"ma musique" and a bare "baisse le son" are Spotify', async () => {
  const { parseAppVolume: p } = await load();
  assert.equal(p('baisse le son de ma musique').app, 'Spotify');
  assert.equal(p('monte le son de la musique').delta, 10);
  assert.deepEqual(p('baisse le son'), { app: 'Spotify', generic: true, delta: -10 });
});

test('the whole PC stays Windows\' own volume', async () => {
  const { parseAppVolume: p } = await load();
  assert.equal(p('mets le son à 30'), null);
  assert.equal(p('coupe le son'), null);
  assert.equal(p('baisse le son de l’ordinateur'), null);
  assert.equal(p('salut ça va'), null);
});
