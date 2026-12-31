'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var config = require('../js/config/game-config.js');

test('game configuration contains the three ordered chapters', function () {
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.name; }), ['巷子口', '夜市街', '外婆家']);
  assert.equal(config.CHAPTERS.length, 3);
  assert.equal(config.CHAPTERS[2].boss, true);
});

test('configuration collections are immutable', function () {
  assert.equal(Object.isFrozen(config.CHAPTERS), true);
  assert.equal(Object.isFrozen(config.CHAPTERS[0]), true);
  assert.equal(Object.isFrozen(config.BIKE_COLORS), true);
});
