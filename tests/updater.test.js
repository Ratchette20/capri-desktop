'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { newer } = require('../src/main/updater');

test('versions are compared number by number', () => {
  assert.equal(newer('0.6.3', '0.6.1'), true);
  assert.equal(newer('0.6.10', '0.6.9'), true);
  assert.equal(newer('0.6.1', '0.6.1'), false);
  assert.equal(newer('0.6.1', '0.6.3'), false);
  assert.equal(newer('1.0.0', '0.9.99'), true);
});
