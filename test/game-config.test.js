'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var config = require('../js/config/game-config.js');

test('game configuration contains the three ordered chapters', function () {
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.name; }), ['巷子口', '夜市街', '外婆家']);
  assert.equal(config.CHAPTERS.length, 3);
  assert.equal(config.CHAPTERS[2].boss, true);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.duration; }), [46, 54, 64]);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.spawn; }), [1.35, 1.05, 0.95]);
});

test('configuration collections are immutable', function () {
  assert.equal(Object.isFrozen(config.CHAPTERS), true);
  assert.equal(Object.isFrozen(config.CHAPTERS[0]), true);
  assert.equal(Object.isFrozen(config.BIKE_COLORS), true);
});

test('chapter lookup safely falls back when the selected index is missing or invalid', function () {
  assert.equal(config.getChapter(undefined), config.CHAPTERS[0]);
  assert.equal(config.getChapter(-1), config.CHAPTERS[0]);
  assert.equal(config.getChapter(99), config.CHAPTERS[0]);
  assert.equal(config.getChapter(2), config.CHAPTERS[2]);
});
