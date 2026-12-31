/*
 * SpawnSystem creates gameplay entities without mutating the game session or
 * touching Canvas, wx, DOM, timers, audio, or global random state.
 *
 * The runtime injects its random function so this module preserves the game's
 * existing random sequence while tests can supply deterministic values.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./game-rules.js'));
  } else {
    root.SpawnSystem = factory(root.GameRules);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (GameRules) {
  'use strict';

  if (!GameRules) throw new Error('SpawnSystem requires GameRules');

  function randomValue(random) {
    return typeof random === 'function' ? random() : Math.random();
  }

  function between(min, max, random) {
    return min + randomValue(random) * (max - min);
  }

  function createMonster(chapter, runTime, chapterSpeed, random) {
    var profile = GameRules.monsterProfile(chapter, runTime, randomValue(random));
    return {
      type: profile.type,
      hp: profile.hp,
      maxHp: profile.hp,
      x: between(85, 335, random),
      y: -46,
      r: profile.radius,
      vy: between(105, 145, random) * chapterSpeed * profile.speedMultiplier,
      seed: between(0, 100, random),
      t: 0,
      flash: 0,
      wob: between(0, 6.28, random)
    };
  }

  function createBoss(health) {
    var hp = Math.max(6, Math.floor(Number(health) || 18));
    return {
      type: 'boss', hp: hp, maxHp: hp,
      x: 210, y: -70, r: 58, vy: 55,
      seed: 7, t: 0, flash: 0, wob: 0,
      entered: false, phase2: false
    };
  }

  function createPickup(random) {
    return {
      kind: GameRules.pickupKind(randomValue(random)),
      x: between(85, 335, random),
      y: -34,
      r: 21,
      vy: 148,
      t: 0,
      seed: between(0, 6.28, random)
    };
  }

  function createManhole(random) {
    return {
      x: between(90, 330, random),
      y: -36,
      r: 27,
      vy: 148,
      t: 0
    };
  }

  return {
    createMonster: createMonster,
    createBoss: createBoss,
    createPickup: createPickup,
    createManhole: createManhole
  };
}));
