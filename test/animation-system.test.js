'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Animation = require('../js/core/animation-system.js');

test('bike pose is deterministic for the same animation inputs', () => {
  assert.deepEqual(Animation.bikePose(1.25, 3, 0.07, 0), Animation.bikePose(1.25, 3, 0.07, 0));
});

test('bike pose clamps firing recoil and exposes synchronized pedal values', () => {
  const pose = Animation.bikePose(0.5, Math.PI / 2, 1, 0);
  assert.equal(pose.shotRecoil, 1);
  assert.equal(pose.pedalLeft, 1);
  assert.ok(Math.abs(pose.pedalRight + 1) < 1e-10);
});

test('bike pose safely handles missing and invalid inputs', () => {
  const pose = Animation.bikePose(NaN, undefined, Infinity, null);
  assert.equal(pose.wheelRotation, 0);
  assert.equal(pose.shotRecoil, 0);
  assert.equal(pose.damageFlash, false);
});

test('shooting pose pulls the slingshot back and fades its release sparkle', () => {
  const pulled = Animation.bikePose(1, 2, 0.14, 0);
  const released = Animation.bikePose(1, 2, 0.03, 0);
  const idle = Animation.bikePose(1, 2, 0, 0);
  assert.equal(pulled.slingPull, 6);
  assert.equal(pulled.slingAimDip, 2);
  assert.equal(pulled.shotSpark, 1);
  assert.ok(released.slingPull < pulled.slingPull);
  assert.equal(idle.slingPull, 0);
  assert.equal(idle.shotSpark, 0);
});
