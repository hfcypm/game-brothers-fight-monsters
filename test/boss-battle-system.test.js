'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const BossBattleSystem = require('../js/core/boss-battle-system.js');

test('boss healing waits two seconds and restores twenty percent max HP per second', function () {
  const state = BossBattleSystem.createState(100);
  assert.equal(BossBattleSystem.advanceHealing(state, 40, 1.99), 40);
  assert.equal(BossBattleSystem.advanceHealing(state, 40, 0.01), 40.2);
  assert.equal(BossBattleSystem.advanceHealing(state, 95, 1), 100);
});
test('boss damage ramps up after 40 seconds to help children finish the fight', function () {
  assert.equal(BossBattleSystem.damageMultiplier(0), 1);
  assert.equal(BossBattleSystem.damageMultiplier(39.99), 1);
  assert.equal(BossBattleSystem.damageMultiplier(40), 5);
  assert.equal(BossBattleSystem.damageMultiplier(49.99), 5);
  assert.equal(BossBattleSystem.damageMultiplier(50), 10);
  assert.equal(BossBattleSystem.damageMultiplier(60), 15);
  assert.equal(BossBattleSystem.damageMultiplier(70), 20);
  assert.equal(BossBattleSystem.damageMultiplier(180), 20);
});

test('boss HP display formatter never exposes fractional values', function () {
  assert.equal(BossBattleSystem.formatHp(2000), 2000);
  assert.equal(BossBattleSystem.formatHp(1999.6), 2000);
  assert.equal(BossBattleSystem.formatHp(0.2), 1);
  assert.equal(BossBattleSystem.formatHp(0), 0);
  assert.equal(BossBattleSystem.formatHp(-4.5), 0);
  assert.equal(BossBattleSystem.formatHp('not-a-number'), 0);
});

test('a real boss hit resets the healing timer', function () {
  const state = BossBattleSystem.createState(100);
  BossBattleSystem.advanceHealing(state, 50, 5);
  BossBattleSystem.recordBossHit(state);
  assert.equal(state.idleSeconds, 0);
  assert.equal(state.healing, false);
  assert.equal(BossBattleSystem.advanceHealing(state, 50, 1.9), 50);
});
test('bomb warning creates five markers with a dodgeable player lane', function () {
  const bombs = BossBattleSystem.createBombPositions(() => 0.5, { x: 210, y: 610 });
  assert.equal(bombs.length, 5);
  assert.equal(BossBattleSystem.bombHitsPlayer(bombs, { x: 210, y: 610 }, 54), false);
  assert.equal(BossBattleSystem.bombHitsPlayer([{ x: 210, y: 610 }], { x: 210, y: 610 }, 54), true);
});
