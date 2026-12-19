'use strict';

// "Search X on Amazon / YouTube": which site, what for, and the address it opens.

const test = require('node:test');
const assert = require('node:assert/strict');
const { urlFor } = require('../src/main/sites');

test('parseSiteSearch reads the sentence that used to become a file search', async () => {
  const { parseSiteSearch: p } = await import('../src/renderer/js/sites.js');
  const long = p("À partir de la vidéolisation de l'écran, clique sur recherche et va chercher Bob Lennon, épisode 1 Cyberpunk, lance première vidéo.");
  assert.deepEqual([long.key, long.query], ['youtube', 'Bob Lennon épisode 1 Cyberpunk']);
  assert.equal(p('cherche une vidéo de Bob Lennon sur YouTube').query, 'Bob Lennon');
  assert.deepEqual([p('cherche un casque gamer sur amazon').key, p('cherche un casque gamer sur amazon').query], ['amazon', 'casque gamer']);
  assert.equal(p('search for cheap gpus on Amazon').query, 'cheap gpus');
  assert.equal(p('viens me chercher quelque chose sur Amazon').query, ''); // she asks what
  assert.equal(p('va chercher Bob Lennon', { key: 'youtube', until: Date.now() + 1e4 }).key, 'youtube'); // said before
});

test('parseSiteSearch leaves searches of this PC alone', async () => {
  const { parseSiteSearch: p } = await import('../src/renderer/js/sites.js');
  assert.equal(p('cherche mes photos dans le dossier téléchargements'), null);
  assert.equal(p('trouve la vidéo de mes vacances sur mon pc'), null);
  assert.equal(p('cherche Bob Lennon'), null);
  assert.equal(p('ouvre youtube'), null);
});

test('urlFor: only known sites, the query encoded in', () => {
  assert.equal(urlFor('amazon', 'casque gamer', 'fr'), 'https://www.amazon.fr/s?k=casque%20gamer');
  assert.equal(urlFor('amazon', 'gpu', 'en'), 'https://www.amazon.com/s?k=gpu');
  assert.equal(urlFor('google', 'a&b=c#d'), 'https://www.google.com/search?q=a%26b%3Dc%23d');
  assert.equal(urlFor('evil', 'x'), null);
  assert.equal(urlFor('amazon', '  '), null);
});
