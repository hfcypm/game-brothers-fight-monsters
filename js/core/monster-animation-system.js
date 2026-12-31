/* Deterministic presentation poses for monster personalities. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameMonsterAnimation = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function monsterPose(time, wobble, type, enraged, reactionTime) {
    var t = Number.isFinite(time) ? time : 0;
    var wob = Number.isFinite(wobble) ? wobble : 0;
    var phase = t * (type === 'mosquito' ? 18 : 7) + wob;
    var pulse = (Math.sin(t * (enraged ? 11 : 6) + wob) + 1) / 2;
    var reaction = Number.isFinite(reactionTime) ? reactionTime : 0;
    var cycle = ((t % 4.8) + 4.8) % 4.8;
    var guluFrame = reaction > 0 ? 3 : (cycle < 0.16 ? 1 : (cycle >= 2.0 && cycle < 2.4 ? 2 : 0));
    return {
      bodyScaleX: 1 + Math.sin(phase) * (type === 'mosquito' ? 0.025 : 0.045),
      bodyScaleY: 1 - Math.sin(phase) * (type === 'mosquito' ? 0.025 : 0.045),
      bob: Math.sin(t * (type === 'mosquito' ? 12 : 5) + wob) * (type === 'mosquito' ? 2 : 1.8),
      wingFlap: Math.sin(t * 32 + wob) * 0.8,
      glowPulse: pulse,
      rageScale: enraged ? 1 + pulse * 0.08 : 1,
      spriteFrame: guluFrame
    };
  }

  return { monsterPose: monsterPose };
});
