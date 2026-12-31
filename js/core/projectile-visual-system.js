/* Pure presentation math for the slingshot projectile trail. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ProjectileVisuals = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function finite(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pose(projectile) {
    var shot = projectile || {};
    var vx = finite(shot.vx, 0);
    var vy = finite(shot.vy, 0);
    var speed = Math.sqrt(vx * vx + vy * vy);
    var life = Math.max(0.001, finite(shot.life, 0.85));
    var age = clamp(finite(shot.t, 0), 0, life);
    var pulse = 0.5 + 0.5 * Math.sin(age * 34);
    var fadeIn = clamp(age / 0.045, 0, 1);
    var fadeOut = clamp((life - age) / 0.12, 0, 1);

    return {
      angle: speed > 0 ? Math.atan2(vy, vx) : 0,
      trailLength: clamp(speed * 0.022, 10, 24),
      radius: 3.5 + pulse * 1.1,
      sparkle: 0.35 + pulse * 0.65,
      alpha: fadeIn * fadeOut
    };
  }

  function launchPose(remainingTime) {
    var remaining = clamp(finite(remainingTime, 0), 0, 0.16) / 0.16;
    var progress = 1 - remaining;
    return {
      alpha: remaining,
      ringRadius: 9 + progress * 22,
      coreRadius: 5 + remaining * 3,
      rayLength: 7 + progress * 9
    };
  }

  return { pose: pose, launchPose: launchPose };
});
