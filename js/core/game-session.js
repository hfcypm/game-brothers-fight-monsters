/*
 * GameSession owns one run's lifecycle state.
 * It is deliberately platform- and rendering-agnostic so lifecycle transitions
 * can be verified in Node.js without starting Canvas or the WeChat runtime.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameSession = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function copy(state) {
    var next = {};
    Object.keys(state || {}).forEach(function (key) { next[key] = state[key]; });
    return next;
  }

  function createInitialState(defaultFailTitle) {
    return {
      state: 'menu', time: 0, scroll: 0,
      chapter: 0, mode: 'single',
      progress: 0.35, runT: 0, hearts: 3, score: 0, bestCombo: 0,
      combo: 0, comboT: 0, energy: 0, lights: 0,
      spawnT: 0, shootCd: 0, rapidT: 0, invT: 0, shieldT: 0, shakeT: 0, flashT: 0,
      bossSpawned: false, bossAlive: false, bossMinionT: 0, boss: null,
      shareUsed: false, failTitle: defaultFailTitle || '', endStars: 0,
      finishHintShown: false,
      overlay: null,
      hintT: 0
    };
  }

  // Starts a fresh run while preserving app-lifetime clock/scroll values.
  function startRun(current, chapterIndex, mode, chapterCount) {
    var next = copy(current);
    var count = chapterCount > 0 ? Math.floor(chapterCount) : 3;
    var chapter = Number(chapterIndex);
    if (!Number.isFinite(chapter)) chapter = 0;
    next.chapter = Math.max(0, Math.min(count - 1, Math.floor(chapter)));
    next.mode = mode || 'single';
    next.state = 'playing';
    next.overlay = null;
    next.progress = 0;
    next.runT = 0;
    next.hearts = 3;
    next.score = 0;
    next.combo = 0;
    next.comboT = 0;
    next.bestCombo = 0;
    next.energy = 0;
    next.lights = 0;
    next.spawnT = 0.6;
    next.shootCd = 0;
    next.rapidT = 0;
    next.invT = 0;
    next.shieldT = 0;
    next.shakeT = 0;
    next.flashT = 0;
    next.bossSpawned = false;
    next.bossAlive = false;
    next.boss = null;
    next.bossMinionT = 3;
    next.shareUsed = false;
    next.finishHintShown = false;
    next.hintT = 6;
    return next;
  }

  function toMenu(current) {
    var next = copy(current);
    next.state = 'menu';
    next.overlay = null;
    next.shieldT = 0;
    next.boss = null;
    next.bossAlive = false;
    next.progress = 0.35;
    return next;
  }

  function pause(current) {
    if (!current || current.state !== 'playing') return current;
    var next = copy(current);
    next.state = 'pause';
    return next;
  }

  function resume(current) {
    if (!current || current.state !== 'pause') return current;
    var next = copy(current);
    next.state = 'playing';
    return next;
  }

  function finish(current, outcome) {
    if (!current || current.state !== 'playing' || (outcome !== 'win' && outcome !== 'over')) return current;
    var next = copy(current);
    next.state = outcome;
    return next;
  }

  return {
    createInitialState: createInitialState,
    startRun: startRun,
    toMenu: toMenu,
    pause: pause,
    resume: resume,
    finish: finish
  };
}));
