'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var config = require('../js/config/game-config.js');

test('game configuration contains eight ordered chapters with a gradual difficulty curve', function () {
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.name; }), ['巷子口', '小公园', '热闹夜市', '河边小桥', '老街广场', '彩灯游乐园', '萤火虫山谷', '外婆家']);
  assert.equal(config.CHAPTERS.length, 8);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.duration; }), [69, 75, 81, 87, 93, 96, 99, 102]);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.boss; }), [true, true, true, true, true, true, true, true]);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.bossHp; }), [2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000]);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.bossName; }), ['巷口捣蛋王', '蚊子怪队长', '作业怪博士', '桥头双子怪', '老街守灯将军', '旋风棉花糖怪', '暗夜萤火虫王', '熄灯大王']);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.bossAt; }), [0.56, 0.59, 0.62, 0.65, 0.67, 0.68, 0.69, 0.70]);
  assert.deepEqual(config.CHAPTERS.map(function (chapter) { return chapter.spawn; }), [1.38, 1.30, 1.18, 1.10, 1.02, 0.98, 0.94, 0.90]);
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
  assert.equal(config.getChapter(7), config.CHAPTERS[7]);
});
