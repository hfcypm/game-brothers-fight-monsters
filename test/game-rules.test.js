'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var rules = require('../js/core/game-rules.js');

test('stars are awarded from remaining hearts', function () {
  assert.equal(rules.starsForHearts(3), 3);
  assert.equal(rules.starsForHearts(2), 2);
  assert.equal(rules.starsForHearts(1), 1);
  assert.equal(rules.starsForHearts(0), 1);
});

test('score ranking sorts descending and keeps the configured limit', function () {
  var result = rules.rankScores([{ score: 10 }, { score: 30 }, { score: 20 }], { score: 40 }, 3);
  assert.deepEqual(result.map(function (item) { return item.score; }), [40, 30, 20]);
});

test('score ranking accepts an empty previous list', function () {
  assert.deepEqual(rules.rankScores(null, { score: 8 }, 5), [{ score: 8 }]);
});

test('numeric clamp handles invalid input and bounds', function () {
  assert.equal(rules.clampNumber(4, 1, 3), 3);
  assert.equal(rules.clampNumber(-1, 1, 3), 1);
  assert.equal(rules.clampNumber('2', 1, 3), 2);
  assert.equal(rules.clampNumber('bad', 1, 3), 1);
});

test('every eighth consecutive hit grants a fixed combo bonus', function () {
  assert.equal(rules.comboBonus(7), 0);
  assert.equal(rules.comboBonus(8), 40);
  assert.equal(rules.comboBonus(16), 40);
});

test('boss enters its enraged phase at half health', function () {
  assert.equal(rules.isBossEnraged(10, 18), false);
  assert.equal(rules.isBossEnraged(9, 18), true);
  assert.equal(rules.isBossEnraged(0, 0), false);
});
