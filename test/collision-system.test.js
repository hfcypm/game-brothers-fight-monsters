'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var collision = require('../js/core/collision-system.js');

test('circle overlap uses the original strict radius boundary', function () {
  assert.equal(collision.overlaps(0, 0, 3, 4, 5), false);
  assert.equal(collision.overlaps(0, 0, 2.9, 4, 5), true);
});

test('bullet target search skips dead monsters and keeps reverse update order', function () {
  var earlier = { x: 0, y: 0, r: 10 };
  var later = { x: 0, y: 0, r: 10 };
  var dead = { x: 0, y: 0, r: 10, dead: true };
  assert.equal(collision.findBulletTarget({ x: 0, y: 0 }, [earlier, later, dead]), later);
  assert.equal(collision.findBulletTarget({ x: 100, y: 100 }, [earlier]), null);
});

test('player monster collision retains its offset and radius formula', function () {
  var bike = { x: 100, y: 200 };
  var monster = { x: 100, y: 200 - 6, r: 20 };
  assert.equal(collision.playerHitsMonster(bike, monster), true);
  assert.equal(collision.playerHitsMonster(bike, { x: 100, y: 100, r: 20 }), false);
});

test('pickup and manhole checks retain their distinct player offsets and radii', function () {
  var bike = { x: 100, y: 200 };
  assert.equal(collision.playerCollectsPickup(bike, { x: 100, y: 196 }), true);
  assert.equal(collision.playerCollectsPickup(bike, { x: 100, y: 150 }), false);
  assert.equal(collision.playerHitsManhole(bike, { x: 100, y: 216 }), true);
  assert.equal(collision.playerHitsManhole(bike, { x: 100, y: 180 }), false);
});

test('pointer hit test preserves the forgiving monster tap radius', function () {
  var monster = { x: 100, y: 100, r: 20 };
  assert.equal(collision.pointHitsMonster({ x: 145, y: 100 }, monster), true);
  assert.equal(collision.pointHitsMonster({ x: 146, y: 100 }, monster), false);
});
