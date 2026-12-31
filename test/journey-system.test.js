'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var journey = require('../js/core/journey-system.js');

test('journey starts at the cleared stop and reaches the next stop smoothly', function () {
  var start = journey.pose(0, 1, 0);
  var middle = journey.pose(0, 1, journey.DURATION / 2);
  var end = journey.pose(0, 1, journey.DURATION);
  assert.deepEqual(start, { x: 77, y: 493, progress: 0 });
  assert.ok(middle.x > start.x && middle.x < end.x);
  assert.ok(middle.y > start.y && middle.y > end.y);
  assert.deepEqual(end, { x: 302, y: 493, progress: 1 });
});

test('journey lamp count lights progressively and never exceeds six', function () {
  assert.equal(journey.litLampCount(0), 0);
  assert.equal(journey.litLampCount(journey.DURATION / 3, 0), 0);
  assert.equal(journey.litLampCount(journey.DURATION / 2, 2), 2);
  assert.equal(journey.litLampCount(journey.DURATION, 2), 3);
  assert.equal(journey.litLampCount(journey.DURATION * 2, 5), 6);
});

test('journey geometry safely clamps chapter indices', function () {
  assert.deepEqual(journey.pose(-5, 99, journey.DURATION), { x: 309, y: 274, progress: 1 });
});

test('chapter transition can be skipped until its animation completes', function () {
  assert.equal(journey.canSkip(0), true);
  assert.equal(journey.canSkip(journey.DURATION / 2), true);
  assert.equal(journey.canSkip(journey.DURATION), false);
  assert.equal(journey.canSkip(journey.DURATION + 1), false);
});
