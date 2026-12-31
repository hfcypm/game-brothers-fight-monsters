'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Animation = require('../js/core/monster-animation-system.js');

test('monster pose is deterministic for identical inputs', () => {
  assert.deepEqual(Animation.monsterPose(1.2, 0.4, 'gulu', false), Animation.monsterPose(1.2, 0.4, 'gulu', false));
});

test('mosquitoes use a distinct faster movement profile', () => {
  const mosquito = Animation.monsterPose(0.5, 0, 'mosquito', false);
  const gulu = Animation.monsterPose(0.5, 0, 'gulu', false);
  assert.notEqual(mosquito.bodyScaleX, gulu.bodyScaleX);
  assert.ok(Math.abs(mosquito.bob) > 0);
  assert.ok(Math.abs(mosquito.wingFlap) <= 0.8);
});

test('enraged bosses receive a bounded visual pulse', () => {
  const calm = Animation.monsterPose(0.7, 0.2, 'boss', false);
  const enraged = Animation.monsterPose(0.7, 0.2, 'boss', true);
  assert.ok(enraged.rageScale >= 1 && enraged.rageScale <= 1.08);
  assert.equal(calm.rageScale, 1);
});

test('gulu uses calm idle, occasional blink and happy hop frames', () => {
  const idle = Animation.monsterPose(0.5, 0, 'gulu', false).spriteFrame;
  const blink = Animation.monsterPose(0.05, 0, 'gulu', false).spriteFrame;
  const hop = Animation.monsterPose(2.1, 0, 'gulu', false).spriteFrame;
  assert.equal(idle, 0);
  assert.equal(blink, 1);
  assert.equal(hop, 2);
});

test('gulu switches to the startled frame when hit and returns to idle afterwards', () => {
  assert.equal(Animation.monsterPose(0.5, 0, 'gulu', false, 0.2).spriteFrame, 3);
  assert.equal(Animation.monsterPose(0.5, 0, 'gulu', false, 0).spriteFrame, 0);
  for (const frame of [0, 1, 2, 3]) assert.ok(frame >= 0 && frame < 4);
});
