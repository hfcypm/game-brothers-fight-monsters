/* Deterministic impact-ring effects. Rendering remains in the platform layer. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameEffects = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function finite(value, fallback) { return Number.isFinite(value) ? value : fallback; }
  function createImpact(x, y, startRadius, endRadius, color, life) {
    return {
      x: finite(x, 0), y: finite(y, 0),
      startRadius: Math.max(0, finite(startRadius, 6)),
      endRadius: Math.max(0, finite(endRadius, 32)),
      color: typeof color === 'string' ? color : '#ffffff',
      life: Math.max(0.01, finite(life, 0.3)), t: 0
    };
  }
  function advance(effects, dt, maxEffects) {
    var delta = Math.max(0, finite(dt, 0));
    var limit = Number.isInteger(maxEffects) && maxEffects > 0 ? maxEffects : 32;
    return (Array.isArray(effects) ? effects : [])
      .map(function (effect) { return Object.assign({}, effect, { t: finite(effect.t, 0) + delta }); })
      .filter(function (effect) { return effect.t < effect.life; })
      .slice(-limit);
  }
  function impactPose(effect) {
    var life = Math.max(0.01, finite(effect && effect.life, 0.3));
    var progress = Math.max(0, Math.min(1, finite(effect && effect.t, 0) / life));
    var eased = 1 - Math.pow(1 - progress, 3);
    var start = Math.max(0, finite(effect && effect.startRadius, 6));
    var end = Math.max(0, finite(effect && effect.endRadius, 32));
    return { radius: start + (end - start) * eased, alpha: Math.pow(1 - progress, 2), lineWidth: 1 + (1 - progress) * 3 };
  }
  return { createImpact: createImpact, advance: advance, impactPose: impactPose };
});
