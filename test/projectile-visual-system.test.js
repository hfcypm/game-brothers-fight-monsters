'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var visuals = require('../js/core/projectile-visual-system.js');

test('projectile pose follows its travel direction and uses a bounded comet trail', function () {
  var pose = visuals.pose({ vx: 0, vy: 920, t: 0.1, life: 0.85 });
  assert.ok(Math.abs(pose.angle - Math.PI / 2) < 1e-9);
  assert.equal(pose.trailLength, 20.24);
  assert.ok(pose.radius >= 3.5 && pose.radius <= 4.6);
  assert.ok(pose.sparkle >= 0.35 && pose.sparkle <= 1);
  assert.equal(pose.alpha, 1);
});

test('projectile fades in at launch and fades out at the end of its lifetime', function () {
  var atLaunch = visuals.pose({ vx: 100, vy: 0, t: 0, life: 0.85 });
  var nearEnd = visuals.pose({ vx: 100, vy: 0, t: 0.84, life: 0.85 });
  var expired = visuals.pose({ vx: 100, vy: 0, t: 0.85, life: 0.85 });
  assert.equal(atLaunch.alpha, 0);
  assert.ok(nearEnd.alpha > 0 && nearEnd.alpha < 1);
  assert.equal(expired.alpha, 0);
});

test('invalid projectile values fall back to finite, safe visual values', function () {
  var pose = visuals.pose({ vx: NaN, vy: Infinity, t: NaN, life: 0 });
  Object.keys(pose).forEach(function (key) { assert.ok(Number.isFinite(pose[key]), key + ' must be finite'); });
  assert.equal(pose.angle, 0);
  assert.equal(pose.alpha, 0);
  assert.ok(pose.trailLength >= 10 && pose.trailLength <= 24);
});

test('slingshot launch flash starts bright, expands, and fades cleanly', function () {
  var start = visuals.launchPose(0.16);
  var middle = visuals.launchPose(0.08);
  var finished = visuals.launchPose(0);
  assert.equal(start.alpha, 1);
  assert.equal(start.ringRadius, 9);
  assert.equal(middle.alpha, 0.5);
  assert.equal(middle.ringRadius, 20);
  assert.equal(finished.alpha, 0);
  assert.equal(finished.ringRadius, 31);
  assert.ok(start.rayLength < middle.rayLength);
});

test('launch flash handles invalid timing with finite values', function () {
  var pose = visuals.launchPose(NaN);
  Object.keys(pose).forEach(function (key) { assert.ok(Number.isFinite(pose[key]), key + ' must be finite'); });
  assert.equal(pose.alpha, 0);
});
