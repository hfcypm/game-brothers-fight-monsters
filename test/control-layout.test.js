'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ControlLayout = require('../js/config/control-layout.js');

test('keeps the driving joystick on the right and shooting zone on the left', function () {
  assert.ok(ControlLayout.JOYSTICK.x > ControlLayout.SHOOT_ZONE_WIDTH);
  assert.ok(ControlLayout.SHOOT_HINT.x < ControlLayout.SHOOT_ZONE_WIDTH);
  assert.ok(ControlLayout.SHOOT.x < ControlLayout.SHOOT_ZONE_WIDTH);
  assert.ok(ControlLayout.SHOOT.radius >= 60);
  assert.ok(ControlLayout.SHOOT.hitRadius >= ControlLayout.SHOOT.radius);
  const skillDx = ControlLayout.SHOOT.x - ControlLayout.SKILL.x;
  const skillDy = ControlLayout.SHOOT.y - ControlLayout.SKILL.y;
  assert.ok(Math.hypot(skillDx, skillDy) > ControlLayout.SHOOT.hitRadius + ControlLayout.SKILL.radius);
});

test('keeps the skill button outside the joystick touch radius', function () {
  const dx = ControlLayout.SKILL.x - ControlLayout.JOYSTICK.x;
  const dy = ControlLayout.SKILL.y - ControlLayout.JOYSTICK.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  assert.ok(distance > ControlLayout.SKILL.radius + ControlLayout.JOYSTICK.hitRadius);
});

test('keeps the joystick lower and farther right than the rider play area', function () {
  assert.ok(ControlLayout.JOYSTICK.y >= 620);
  assert.ok(ControlLayout.JOYSTICK.x >= 340);
  assert.ok(ControlLayout.JOYSTICK.y + ControlLayout.JOYSTICK.radius <= 700);
  assert.ok(ControlLayout.JOYSTICK.x + ControlLayout.JOYSTICK.radius <= 420);
});

test('shows first-run control hints only during the opening seconds', function () {
  assert.equal(ControlLayout.TUTORIAL_SECONDS, 6);
});
