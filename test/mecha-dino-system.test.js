'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const MechaDinoSystem = require('../js/core/mecha-dino-system.js');

test('legacy mouth anchors remain available for the dinosaur artwork', () => {
  assert.deepEqual(MechaDinoSystem.mouthPosition(210, 610, 0), { x: 162, y: 555 });
  assert.deepEqual(MechaDinoSystem.mouthPosition(210, 610, 1), { x: 258, y: 548 });
});

test('the younger brother fires from the back cannon muzzle', () => {
  const muzzle = MechaDinoSystem.backCannonPosition(258, 605, -Math.PI / 2, 0, 0, 0, 0);
  assert.ok(Math.abs(muzzle.x - 258) < 0.001);
  assert.ok(muzzle.y < 540);
});

test('the back cannon muzzle follows its aiming direction', () => {
  const up = MechaDinoSystem.backCannonPosition(258, 605, -Math.PI / 2, 0, 0, 0, 0);
  const right = MechaDinoSystem.backCannonPosition(258, 605, 0, 0, 0, 0, 0);
  assert.ok(right.x > up.x + 40);
  assert.ok(right.y > up.y + 35);
});

test('mecha dinosaur pose opens the jaw, recoils and glows when firing', () => {
  const idle = MechaDinoSystem.pose(0, 0, 0, 0);
  const firing = MechaDinoSystem.pose(0, 0.22, 0, 0);
  assert.ok(firing.jawOpen > idle.jawOpen);
  assert.ok(firing.recoil > 0);
  assert.ok(firing.glow > idle.glow);
});

test('transformation enlarges the mecha dinosaurs and the return animation settles them', () => {
  const transforming = MechaDinoSystem.pose(0, 0, 1.25, 0);
  const returning = MechaDinoSystem.pose(0, 0, 0, 1);
  const idle = MechaDinoSystem.pose(0, 0, 0, 0);
  const returnStart = MechaDinoSystem.pose(0, 0, 0, 1.05);
  assert.ok(transforming.scale > idle.scale);
  assert.equal(returnStart.scale, idle.scale);
  assert.ok(returning.scale < returnStart.scale);
});
