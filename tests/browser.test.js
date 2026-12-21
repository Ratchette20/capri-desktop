'use strict';

// The default browser: reading the registry's answers, "open the browser", and the agent's open_url.

const test = require('node:test');
const assert = require('node:assert/strict');
const { exeOf, nameOf } = require('../src/main/browser');
const safety = require('../src/main/pcsafety');

test('the program and its name come out of the registry text', () => {
  assert.equal(exeOf('"C:\\Users\\yoan\\AppData\\Local\\Programs\\Opera GX\\opera.exe" -- "%1"'), 'C:\\Users\\yoan\\AppData\\Local\\Programs\\Opera GX\\opera.exe');
  assert.equal(exeOf('C:\\Program Files\\Mozilla Firefox\\firefox.exe -osint -url "%1"'), 'C:\\Program Files\\Mozilla Firefox\\firefox.exe');
  assert.equal(nameOf('C:\\Users\\yoan\\AppData\\Local\\Programs\\Opera GX\\opera.exe OperaGXStable'), 'Opera GX');
  assert.equal(nameOf('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe ChromeHTML'), 'Google Chrome');
  assert.equal(nameOf('C:\\x\\msedge.exe MSEdgeHTM'), 'Microsoft Edge');
  assert.equal(nameOf('C:\\x\\weird.exe'), null);
});

test('"open the browser" is the default one, a named browser is an app', async () => {
  const { wantsBrowser: w } = await import('../src/renderer/js/browser.js');
  assert.equal(w('ouvre le navigateur'), true);
  assert.equal(w('open my browser please'), true);
  assert.equal(w('ouvre internet'), true);
  assert.equal(w('abre el navegador'), true);
  assert.equal(w('ouvre chrome'), false);
  assert.equal(w('ouvre Opera GX'), false);
  assert.equal(w('ouvre youtube'), false);
  assert.equal(w('quel est le meilleur navigateur'), false);
});

test('the agent opens web pages, never a checkout', () => {
  assert.equal(safety.problem({ action: { type: 'open_url', url: 'https://www.youtube.com/watch?v=abc' } }), null);
  assert.equal(safety.problem({ action: { type: 'open_url', url: 'https://shop.example.com/checkout' } }), 'money');
  assert.equal(safety.problem({ action: { type: 'open_url', url: 'https://www.paypal.com/' } }), 'money');
});
