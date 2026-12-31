'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Effects = require('../js/core/effects-system.js');

test('createImpact sanitizes values and starts at zero elapsed time', () => {
  const effect = Effects.createImpact(NaN, 12, -4, 60, null, 0.5);
  assert.deepEqual(effect, { x: 0, y: 12, startRadius: 0, endRadius: 60, color: '#ffffff', life: 0.5, t: 0 });
});

test('impactPose expands smoothly and fades out', () => {
  const effect = Effects.createImpact(10, 20, 8, 48, '#fff', 1);
  const start = Effects.impactPose(effect);
  const middle = Effects.impactPose({ ...effect, t: 0.5 });
  const end = Effects.impactPose({ ...effect, t: 1 });
  assert.equal(start.radius, 8);
  assert.ok(middle.radius > start.radius && middle.radius < 48);
  assert.equal(end.radius, 48);
  assert.equal(end.alpha, 0);
});

test('advance returns fresh effects, expires old ones and enforces a cap', () => {
  const source = [
    Effects.createImpact(0, 0, 1, 10, '#fff', 0.1),
    Effects.createImpact(1, 1, 1, 10, '#fff', 1),
    Effects.createImpact(2, 2, 1, 10, '#fff', 1)
  ];
  const next = Effects.advance(source, 0.2, 1);
  assert.equal(next.length, 1);
  assert.equal(next[0].x, 2);
  assert.equal(next[0].t, 0.2);
  assert.equal(source[1].t, 0);
  assert.equal(source[2].t, 0);
});
