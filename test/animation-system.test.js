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

test('riders counterbalance steering and their scarf trails with the turn', () => {
  const left = Animation.bikePose(1, 2, 0, 0, -0.2);
  const right = Animation.bikePose(1, 2, 0, 0, 0.2);
  const straight = Animation.bikePose(1, 2, 0, 0, 0);
  assert.ok(left.riderTilt > 0);
  assert.ok(right.riderTilt < 0);
  assert.ok(left.scarfTrail < 0);
  assert.ok(right.scarfTrail > 0);
  assert.equal(Math.abs(straight.riderTilt), 0);
  assert.equal(Math.abs(straight.scarfTrail), 0);
});

test('steering lean is clamped to the bicycle visual tilt range', () => {
  const extreme = Animation.bikePose(1, 2, 0, 0, 5);
  assert.equal(extreme.riderTilt, -0.28 * 0.28);
  assert.equal(extreme.scarfTrail, 0.28 * 9);
});

test('victory pose makes both brothers cheer without affecting the normal riding pose', () => {
  const riding = Animation.bikePose(1, 2, 0, 0, 0, false);
  const cheering = Animation.bikePose(1, 2, 0, 0, 0, true);
  assert.equal(riding.victoryBounce, 0);
  assert.equal(riding.armRaise, 0);
  assert.ok(cheering.victoryBounce >= 0 && cheering.victoryBounce <= 3);
  assert.ok(cheering.armRaise >= 7 && cheering.armRaise <= 11);
});
