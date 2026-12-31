'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var rules = require('../js/core/game-rules.js');
var config = require('../js/config/game-config.js');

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

test('monster profiles preserve chapter-specific spawn balance', function () {
  assert.deepEqual(rules.monsterProfile(0, 5, 0.99), {
    type: 'gulu', hp: 1, radius: 31, speedMultiplier: 1
  });
  assert.equal(rules.monsterProfile(0, 10, 0.21).type, 'mosquito');
  assert.equal(rules.monsterProfile(0, 9, 0.21).type, 'gulu');
  assert.equal(rules.monsterProfile(1, 1, 0.61).type, 'gulu');
  assert.equal(rules.monsterProfile(1, 1, 0.62).type, 'mosquito');
  assert.equal(rules.monsterProfile(2, 1, 0.36).type, 'mosquito');
  assert.equal(rules.monsterProfile(2, 1, 0.70).type, 'homework');
  assert.equal(rules.monsterProfile(3, 1, 0.62).type, 'homework');
  assert.equal(rules.monsterProfile(4, 1, 0.52).type, 'homework');
  assert.equal(rules.monsterProfile(5, 1, 0.48).type, 'homework');
  assert.equal(rules.monsterProfile(5, 1, 0.99).hp, 2);
});

test('pickup selection uses stable probability boundaries', function () {
  assert.equal(rules.pickupKind(0), 'star');
  assert.equal(rules.pickupKind(0.3599), 'star');
  assert.equal(rules.pickupKind(0.36), 'melon');
  assert.equal(rules.pickupKind(0.63), 'latiao');
  assert.equal(rules.pickupKind(0.82), 'shield');
  assert.equal(rules.pickupKind(1), 'shield');
});

test('each chapter has a distinct victory story beat and a forward-looking hint', function () {
  var chapters = config.CHAPTERS;
  assert.equal(chapters.length, 8);
  assert.deepEqual(chapters.map(function (chapter) { return chapter.winTitle; }), [
    '第一盏灯，点亮啦！', '公园灯光恢复啦！', '夜市又热闹起来啦！',
    '小桥重新亮起来啦！', '老街的灯火全亮啦！', '游乐园重新闪闪发光！', '山谷里的萤火虫回家啦！', '外婆的西瓜，真甜！'
  ]);
  chapters.forEach(function (chapter) {
    assert.ok(chapter.winIcon);
    assert.ok(chapter.clearText);
    assert.ok(chapter.nextHint);
  });
  assert.match(chapters[0].nextHint, /小公园/);
  assert.match(chapters[1].nextHint, /夜市街/);
  assert.match(chapters[2].nextHint, /河边小桥/);
  assert.match(chapters[3].nextHint, /老街广场/);
  assert.match(chapters[4].nextHint, /彩灯游乐园/);
  assert.match(chapters[5].nextHint, /萤火虫山谷/);
  assert.match(chapters[6].nextHint, /外婆家/);
  assert.match(chapters[7].nextHint, /回家吃西瓜/);
});

test('each chapter selects a distinct visual landmark style', function () {
  var styles = config.CHAPTERS.map(function (chapter) { return chapter.sceneStyle; });
  assert.deepEqual(styles, ['alley', 'park', 'night-market', 'riverside', 'old-town', 'funfair', 'firefly-valley', 'grandma-yard']);
});

test('adventure map marks locked, unlocked, and completed chapter stops', function () {
  assert.deepEqual(rules.chapterMapStatus(0, 3, { '0': 3 }), {
    unlocked: true, completed: true, stars: 3
  });
  assert.deepEqual(rules.chapterMapStatus(1, 3, { '1': 1 }), {
    unlocked: true, completed: true, stars: 1
  });
  assert.deepEqual(rules.chapterMapStatus(2, 3, {}), {
    unlocked: true, completed: false, stars: 0
  });
  assert.deepEqual(rules.chapterMapStatus(3, 3, {}), {
    unlocked: false, completed: false, stars: 0
  });
  assert.deepEqual(rules.chapterMapStatus(5, 99, { '5': 9 }), {
    unlocked: true, completed: true, stars: 3
  });
  assert.deepEqual(rules.chapterMapStatus(7, 99, { '7': 2 }), {
    unlocked: true, completed: true, stars: 2
  });
  assert.deepEqual(rules.chapterMapStatus(7, 6, {}), {
    unlocked: false, completed: false, stars: 0
  });
});
