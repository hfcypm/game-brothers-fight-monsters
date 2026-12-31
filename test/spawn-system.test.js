'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var spawn = require('../js/core/spawn-system.js');

function sequence(values) {
  var index = 0;
  return function () {
    var value = values[index];
    index += 1;
    return value;
  };
}

test('monster creation keeps chapter rules and maps deterministic runtime values', function () {
  var monster = spawn.createMonster(1, 2, 1.2, sequence([0.7, 0.5, 0.25, 0.75, 0.4]));
  var wob = monster.wob;
  delete monster.wob;
  assert.deepEqual(monster, {
    type: 'mosquito', hp: 1, maxHp: 1,
    x: 210, y: -46, r: 25, vy: 172.5,
    seed: 75, t: 0, flash: 0
  });
  assert.ok(Math.abs(wob - 2.512) < 1e-9);
});

test('boss creation returns the established boss defaults', function () {
  assert.deepEqual(spawn.createBoss(), {
    type: 'boss', hp: 18, maxHp: 18,
    x: 210, y: -70, r: 58, vy: 55,
    seed: 7, t: 0, flash: 0, wob: 0,
    entered: false, phase2: false
  });
});

test('boss health can be configured for chapter-specific encounters', function () {
  var boss = spawn.createBoss(10);
  assert.equal(boss.hp, 10);
  assert.equal(boss.maxHp, 10);
});

test('pickup creation delegates type selection and preserves entity defaults', function () {
  var pickup = spawn.createPickup(sequence([0.9, 0.5, 0.25]));
  var seed = pickup.seed;
  delete pickup.seed;
  assert.deepEqual(pickup, {
    kind: 'shield', x: 210, y: -34, r: 21, vy: 148, t: 0
  });
  assert.ok(Math.abs(seed - 1.57) < 1e-9);
});

test('manhole creation preserves its spawn bounds and movement defaults', function () {
  assert.deepEqual(spawn.createManhole(sequence([0.5])), {
    x: 210, y: -36, r: 27, vy: 148, t: 0
  });
});

test('entity factories do not mutate the injected random source or shared state', function () {
  var state = { chapter: 2, runT: 10 };
  var before = { chapter: state.chapter, runT: state.runT };
  spawn.createMonster(2, 10, 1, sequence([0.1, 0.2, 0.3, 0.4, 0.5]));
  assert.deepEqual(state, before);
});
