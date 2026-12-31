'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var config = require('../js/config/game-config.js');

test('game configuration contains six ordered chapters with a gradual difficulty curve', function () {
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.name; }), ['巷子口', '小公园', '热闹夜市', '河边小桥', '老街广场', '外婆家']);
  assert.equal(config.CHAPTERS.length, 6);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.duration; }), [46, 50, 54, 58, 62, 68]);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.boss; }), [false, true, false, true, false, true]);
  assert.deepEqual(config.CHAPTERS.filter(function (chapter) { return chapter.boss; }).map(function (chapter) { return chapter.bossHp; }), [10, 14, 20]);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.spawn; }), [1.38, 1.30, 1.18, 1.10, 1.02, 0.98]);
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
  assert.equal(config.getChapter(5), config.CHAPTERS[5]);
});
