'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const GameLoop = require('../js/core/game-loop.js');

test('fixed-step planner accumulates partial frames without advancing early', () => {
  const first = GameLoop.consume(0, 1 / 120, 1 / 60, 5);
  assert.equal(first.steps, 0);
  const second = GameLoop.consume(first.accumulator, 1 / 120, 1 / 60, 5);
  assert.equal(second.steps, 1);
  assert.ok(Math.abs(second.accumulator) < 1e-9);
});

test('fixed-step planner catches up multiple simulation ticks after a slow frame', () => {
  const plan = GameLoop.consume(0, 3 / 60, 1 / 60, 5);
  assert.equal(plan.steps, 3);
  assert.ok(Math.abs(plan.accumulator) < 1e-9);
});

test('fixed-step planner bounds catch-up work and drops excess whole steps', () => {
  const plan = GameLoop.consume(0, 0.5, 1 / 60, 5);
  assert.equal(plan.steps, 5);
  assert.ok(plan.droppedTime > 0);
  assert.ok(plan.accumulator >= 0 && plan.accumulator < 1 / 60);
});

test('fixed-step planner safely handles invalid timing inputs', () => {
  const plan = GameLoop.consume(NaN, Infinity, 0, 0);
  assert.equal(plan.steps, 0);
  assert.equal(plan.accumulator, 0);
});
