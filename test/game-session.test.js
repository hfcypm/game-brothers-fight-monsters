'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var session = require('../js/core/game-session.js');

test('initial session starts at menu with clean run state', function () {
  var state = session.createInitialState('失败标题');
  assert.equal(state.state, 'menu');
  assert.equal(state.chapter, 0);
  assert.equal(state.mode, 'single');
  assert.equal(state.hearts, 3);
  assert.equal(state.progress, 0.35);
  assert.equal(state.failTitle, '失败标题');
  assert.equal(state.finishHintShown, false);
});

test('starting a run resets run-scoped values and preserves app clock', function () {
  var initial = session.createInitialState('失败标题');
  initial.time = 42;
  initial.scroll = 180;
  initial.score = 900;
  initial.shieldT = 4;
  initial.overlay = 'help';
  initial.finishHintShown = true;

  var next = session.startRun(initial, 2, 'dual', 3);
  assert.notEqual(next, initial);
  assert.equal(next.state, 'playing');
  assert.equal(next.chapter, 2);
  assert.equal(next.mode, 'dual');
  assert.equal(next.time, 42);
  assert.equal(next.scroll, 180);
  assert.equal(next.score, 0);
  assert.equal(next.hearts, 3);
  assert.equal(next.shieldT, 0);
  assert.equal(next.overlay, null);
  assert.equal(next.bossMinionT, 3);
  assert.equal(next.hintT, 6);
  assert.equal(next.finishHintShown, false);
  assert.equal(initial.score, 900);
  assert.equal(initial.overlay, 'help');
});

test('chapter selection is clamped to configured chapter bounds', function () {
  var initial = session.createInitialState();
  assert.equal(session.startRun(initial, -5, 'single', 6).chapter, 0);
  assert.equal(session.startRun(initial, 99, 'single', 6).chapter, 5);
  assert.equal(session.startRun(initial, 'not-a-number', 'single', 3).chapter, 0);
});

test('pause and resume only allow valid lifecycle transitions', function () {
  var playing = session.startRun(session.createInitialState(), 0, 'single', 3);
  var paused = session.pause(playing);
  assert.equal(paused.state, 'pause');
  assert.equal(session.pause(paused), paused);
  var resumed = session.resume(paused);
  assert.equal(resumed.state, 'playing');
  assert.equal(session.resume(resumed), resumed);
});

test('menu transition clears transient boss and shield state', function () {
  var playing = session.startRun(session.createInitialState(), 1, 'dual', 3);
  playing.shieldT = 5;
  playing.bossAlive = true;
  playing.boss = { hp: 3 };
  playing.overlay = 'board';

  var menu = session.toMenu(playing);
  assert.equal(menu.state, 'menu');
  assert.equal(menu.progress, 0.35);
  assert.equal(menu.shieldT, 0);
  assert.equal(menu.bossAlive, false);
  assert.equal(menu.boss, null);
  assert.equal(menu.overlay, null);
  assert.equal(playing.shieldT, 5);
  assert.equal(playing.bossAlive, true);
});

test('win and failure can only finish an active run once', function () {
  var playing = session.startRun(session.createInitialState(), 0, 'single', 3);
  var won = session.finish(playing, 'win');
  assert.equal(won.state, 'win');
  assert.equal(session.finish(won, 'over'), won);
  assert.equal(session.finish(playing, 'unknown'), playing);

  var failed = session.finish(playing, 'over');
  assert.equal(failed.state, 'over');
});
