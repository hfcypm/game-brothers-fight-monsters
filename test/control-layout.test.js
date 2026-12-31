'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ControlLayout = require('../js/config/control-layout.js');

test('keeps the driving joystick on the left and shooting zone on the right', function () {
  assert.ok(ControlLayout.JOYSTICK.x < ControlLayout.SHOOT_ZONE_WIDTH);
  assert.ok(ControlLayout.SHOOT_HINT.x > ControlLayout.SHOOT_ZONE_WIDTH);
  assert.ok(ControlLayout.SHOOT.x > ControlLayout.SHOOT_ZONE_WIDTH);
  assert.equal(ControlLayout.SHOOT.radius, ControlLayout.JOYSTICK.radius);
  assert.ok(ControlLayout.SHOOT.radius >= 60);
  assert.equal(ControlLayout.SHOOT.hitRadius, ControlLayout.JOYSTICK.hitRadius);
  assert.ok(ControlLayout.SHOOT.hitRadius >= ControlLayout.SHOOT.radius);
  assert.equal(ControlLayout.JOYSTICK.x, ControlLayout.SKILL.x);
  assert.ok(ControlLayout.SKILL.y < ControlLayout.JOYSTICK.y);
  const skillGap = ControlLayout.JOYSTICK.y - ControlLayout.SKILL.y;
  assert.ok(skillGap > ControlLayout.SHOOT.radius + ControlLayout.SKILL.radius);
});

test('keeps the skill button outside the joystick touch radius', function () {
  const dx = ControlLayout.SKILL.x - ControlLayout.JOYSTICK.x;
  const dy = ControlLayout.SKILL.y - ControlLayout.JOYSTICK.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  assert.ok(distance > ControlLayout.SKILL.radius + ControlLayout.JOYSTICK.hitRadius);
});

test('aligns the shooting circle and joystick on one horizontal line', function () {
  assert.equal(ControlLayout.JOYSTICK.y, ControlLayout.SHOOT.y);
  assert.ok(ControlLayout.SHOOT.y + ControlLayout.SHOOT.radius <= 700);
  assert.ok(ControlLayout.JOYSTICK.y + ControlLayout.JOYSTICK.radius <= 700);
});

test('keeps both control circles inside the play area', function () {
  assert.ok(ControlLayout.JOYSTICK.x >= ControlLayout.JOYSTICK.radius);
  assert.ok(ControlLayout.SHOOT.x + ControlLayout.SHOOT.radius <= 420);
  assert.ok(ControlLayout.JOYSTICK.y + ControlLayout.JOYSTICK.radius <= 700);
  assert.ok(ControlLayout.JOYSTICK.x + ControlLayout.JOYSTICK.radius <= 420);
});

test('shows first-run control hints only during the opening seconds', function () {
  assert.equal(ControlLayout.TUTORIAL_SECONDS, 6);
});
