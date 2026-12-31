'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var combat = require('../js/core/combat-system.js');

test('normal shot creates one projectile with the original speed and lifetime', function () {
  var shots = combat.createProjectiles({ x: 10, y: 20 }, { x: 10, y: 120 }, false);
  assert.equal(shots.length, 1);
  assert.equal(shots[0].x, 10);
  assert.equal(shots[0].y, 20);
  assert.ok(Math.abs(shots[0].vx) < 1e-9);
  assert.equal(shots[0].vy, 920);
  assert.equal(shots[0].t, 0);
  assert.equal(shots[0].life, 0.85);
});

test('rapid shot creates the original three-way spread', function () {
  var shots = combat.createProjectiles({ x: 0, y: 0 }, { x: 0, y: 100 }, true);
  assert.equal(shots.length, 3);
  assert.ok(Math.abs(shots[0].vx - Math.sin(0.16) * 920) < 1e-9);
  assert.ok(Math.abs(shots[1].vy - 920) < 1e-9);
  assert.ok(Math.abs(shots[2].vx + Math.sin(0.16) * 920) < 1e-9);
  shots.forEach(function (shot) {
    assert.equal(shot.t, 0);
    assert.equal(shot.life, 0.85);
  });
});

test('nearest target returns the closest entity and preserves first item on ties', function () {
  var first = { x: 4, y: 0 };
  var second = { x: -4, y: 0 };
  var far = { x: 20, y: 0 };
  assert.equal(combat.nearestTarget({ x: 0, y: 0 }, [far, first, second]), first);
  assert.equal(combat.nearestTarget({ x: 0, y: 0 }, []), null);
});

test('damage resolution reports remaining hp, hit flash, and lethal damage without mutation', function () {
  var monster = { hp: 2, flash: 0 };
  assert.deepEqual(combat.resolveDamage(monster, 1), { hp: 1, flash: 0.12, killed: false });
  assert.deepEqual(combat.resolveDamage(monster, 2), { hp: 0, flash: 0.12, killed: true });
  assert.deepEqual(monster, { hp: 2, flash: 0 });
});

test('kill rewards preserve score, combo, and energy rules for normal hits', function () {
  var session = { combo: 4, bestCombo: 6, score: 100, energy: 20 };
  assert.deepEqual(combat.calculateKillRewards(session, { type: 'gulu' }, false), {
    combo: 5, bestCombo: 6, score: 115, energy: 33, baseGain: 15, comboBonus: 0
  });
  assert.deepEqual(session, { combo: 4, bestCombo: 6, score: 100, energy: 20 });
});

test('homework bonus, skill energy, combo milestone, and energy cap are retained', function () {
  var reward = combat.calculateKillRewards(
    { combo: 7, bestCombo: 7, score: 50, energy: 96 },
    { type: 'homework' },
    true
  );
  assert.deepEqual(reward, {
    combo: 8, bestCombo: 8, score: 115, energy: 100,
    baseGain: 25, comboBonus: 40
  });
});

test('brothers ultimate deals a quarter of boss maximum health but never skips the boss fight', function () {
  var boss = { type: 'boss', hp: 24, maxHp: 24 };
  assert.equal(combat.calculateBossSkillDamage(boss), 6);
  boss.hp = 8;
  assert.equal(combat.calculateBossSkillDamage(boss), 6);
  boss.hp = 2;
  assert.equal(combat.calculateBossSkillDamage(boss), 1);
  boss.hp = 1;
  assert.equal(combat.calculateBossSkillDamage(boss), 0);
  assert.equal(combat.calculateBossSkillDamage({ type: 'gulu', hp: 3, maxHp: 3 }), 0);
});
