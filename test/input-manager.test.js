'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const InputManager = require('../js/core/input-manager.js');

test('normalizes keyboard movement and shooting intent', function () {
  const input = InputManager.create();
  input.keyDown('ArrowLeft');
  input.keyDown('w');
  input.keyDown(' ');
  assert.deepEqual(input.getKeyboardIntent(), { x: -1, y: -1, shoot: true });
  input.keyUp('ArrowLeft');
  input.keyUp('w');
  input.keyUp(' ');
  assert.deepEqual(input.getKeyboardIntent(), { x: 0, y: 0, shoot: false });
});

test('combines opposite keys without exceeding the original axis range', function () {
  const input = InputManager.create();
  input.keyDown('a');
  input.keyDown('d');
  input.keyDown('ArrowUp');
  input.keyDown('ArrowDown');
  assert.deepEqual(input.getKeyboardIntent(), { x: 0, y: 0, shoot: false });
});

test('clears held keys after focus loss', function () {
  const input = InputManager.create();
  input.keyDown('d');
  input.keyDown(' ');
  input.clearKeys();
  assert.deepEqual(input.getKeyboardIntent(), { x: 0, y: 0, shoot: false });
});

test('converts browser and WeChat coordinates into design coordinates', function () {
  const input = InputManager.create();
  assert.deepEqual(input.toDesign(120, 90, {
    isWX: false, rect: { left: 20, top: 10 }, offX: 10, offY: 5, scale: 2
  }), { x: 45, y: 37.5 });
  assert.deepEqual(input.toDesign(110, 80, {
    isWX: true, rect: null, offX: 10, offY: 0, scale: 2
  }), { x: 50, y: 40 });
});

test('tracks one bike pointer and preserves drag offset and movement bounds', function () {
  const input = InputManager.create();
  assert.deepEqual(input.beginBikeDrag(7, { x: 100, y: 400 }, 130, 450), { x: 130, y: 450 });
  assert.equal(input.hasBikePointer(), true);
  assert.equal(input.beginBikeDrag(8, { x: 200, y: 500 }, 130, 450), null);
  assert.equal(input.moveBikeDrag(8, { x: 200, y: 500 }), null);
  assert.deepEqual(input.moveBikeDrag(7, { x: 500, y: 900 }), { x: 348, y: 688 });
  assert.equal(input.endPointer(8), false);
  assert.equal(input.endPointer(7), true);
  assert.equal(input.hasBikePointer(), false);
});

test('releasing the bike pointer resets drag state', function () {
  const input = InputManager.create();
  input.beginBikeDrag(1, { x: 100, y: 400 }, 120, 420);
  input.releaseBikePointer();
  assert.equal(input.hasBikePointer(), false);
  assert.equal(input.moveBikeDrag(1, { x: 200, y: 500 }), null);
});

test('maps right-side joystick movement to a bounded direction vector', function () {
  const input = InputManager.create();
  assert.deepEqual(input.beginJoystick(11, { x: 326, y: 574 }, { x: 326, y: 574 }, 64), { x: 0, y: 0 });
  assert.deepEqual(input.moveJoystick(11, { x: 358, y: 542 }, { x: 326, y: 574 }, 64), { x: 0.5, y: -0.5 });
  const far = input.moveJoystick(11, { x: 500, y: 574 }, { x: 326, y: 574 }, 64);
  assert.equal(far.x, 1);
  assert.equal(far.y, 0);
  assert.deepEqual(input.getJoystickIntent(), { x: 1, y: 0 });
});

test('joystick pointer ownership is independent and resets on release', function () {
  const input = InputManager.create();
  input.beginJoystick(21, { x: 326, y: 574 }, { x: 326, y: 574 }, 64);
  assert.equal(input.beginJoystick(22, { x: 390, y: 574 }, { x: 326, y: 574 }, 64), null);
  assert.equal(input.moveJoystick(22, { x: 390, y: 574 }, { x: 326, y: 574 }, 64), null);
  assert.equal(input.endPointer(21), true);
  assert.deepEqual(input.getJoystickIntent(), { x: 0, y: 0 });
  assert.equal(input.hasJoystickPointer(), false);
});
