/*
 * CollisionSystem owns geometry-only hit tests for gameplay entities.
 *
 * It does not mutate entities or trigger damage, pickups, audio, effects,
 * score changes, or platform APIs. The runtime decides what to do after a
 * collision is detected, keeping collision geometry separate from combat.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CollisionSystem = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function overlaps(x1, y1, x2, y2, radius) {
    var dx = x1 - x2;
    var dy = y1 - y2;
    return dx * dx + dy * dy < radius * radius;
  }

  function findBulletTarget(bullet, monsters) {
    for (var i = monsters.length - 1; i >= 0; i--) {
      var monster = monsters[i];
      if (monster.dead) continue;
      if (overlaps(bullet.x, bullet.y, monster.x, monster.y, monster.r + 9)) {
        return monster;
      }
    }
    return null;
  }

  function playerHitsMonster(bike, monster) {
    return overlaps(monster.x, monster.y, bike.x, bike.y - 6, monster.r * 0.72 + 24);
  }

  function playerCollectsPickup(bike, pickup) {
    return overlaps(pickup.x, pickup.y, bike.x, bike.y - 4, 46);
  }

  function playerHitsManhole(bike, manhole) {
    return overlaps(manhole.x, manhole.y, bike.x, bike.y + 16, 34);
  }

  function pointHitsMonster(point, monster) {
    return overlaps(point.x, point.y, monster.x, monster.y, monster.r + 26);
  }

  return {
    overlaps: overlaps,
    findBulletTarget: findBulletTarget,
    playerHitsMonster: playerHitsMonster,
    playerCollectsPickup: playerCollectsPickup,
    playerHitsManhole: playerHitsManhole,
    pointHitsMonster: pointHitsMonster
  };
}));
