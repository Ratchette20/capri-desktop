'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const load = () => import(`data:text/javascript;base64,${fs.readFileSync(path.join(__dirname, '../src/renderer/js/lineup.js')).toString('base64')}`);

test('the example: Bind, Viper, a smoke, attacking', async () => {
  const { parseLineup } = await load();
  const l = parseLineup('trouve moi des lineup sur bind avec viper une smoke en attack');
  assert.equal(l.query, 'valorant Viper Bind smoke lineup attack');
  assert.deepEqual([l.agent, l.map, l.ability, l.side], ['Viper', 'Bind', 'smoke', 'attack']);
});

test('other ways to ask: a site, a defence, a molly, KAY/O', async () => {
  const { parseLineup } = await load();
  assert.equal(parseLineup('cherche des lineups Sova recon sur Haven site A en défense').query, 'valorant Sova Haven site A recon dart lineup defense');
  assert.equal(parseLineup('lineup molly Raze Split').query, 'valorant Raze Split molly lineup');
  assert.equal(parseLineup('des lineups kayo sur ascent').map, 'Ascent');
  assert.equal(parseLineup('lineup flash KAY/O Lotus').agent, 'KAY/O');
});

test('not a lineup request, or nothing to search for', async () => {
  const { parseLineup } = await load();
  assert.equal(parseLineup('mets de la musique'), null);
  assert.equal(parseLineup('c’est quoi un lineup ?'), null);
  assert.equal(parseLineup('ouvre valorant'), null);
});
