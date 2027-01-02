'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const BossBattleSystem = require('../js/core/boss-battle-system.js');

test('boss healing waits five seconds and restores twenty percent max HP per second', function () {
  const state = BossBattleSystem.createState(100);
  assert.equal(BossBattleSystem.advanceHealing(state, 40, 4.99), 40);
  assert.equal(BossBattleSystem.advanceHealing(state, 40, 0.01), 40.2);
  assert.equal(BossBattleSystem.advanceHealing(state, 95, 1), 100);
});
test('a real boss hit resets the healing timer', function () {
  const state = BossBattleSystem.createState(100);
  BossBattleSystem.advanceHealing(state, 50, 5);
  BossBattleSystem.recordBossHit(state);
  assert.equal(state.idleSeconds, 0);
  assert.equal(state.healing, false);
  assert.equal(BossBattleSystem.advanceHealing(state, 50, 4.9), 50);
});
test('bomb warning creates five markers with a dodgeable player lane', function () {
  const bombs = BossBattleSystem.createBombPositions(() => 0.5, { x: 210, y: 610 });
  assert.equal(bombs.length, 5);
  assert.equal(BossBattleSystem.bombHitsPlayer(bombs, { x: 210, y: 610 }, 54), false);
  assert.equal(BossBattleSystem.bombHitsPlayer([{ x: 210, y: 610 }], { x: 210, y: 610 }, 54), true);
});
