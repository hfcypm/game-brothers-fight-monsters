/* Deterministic presentation-only poses for the brothers' bicycle. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameAnimation = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function bikePose(time, pedalPhase, shotTime, invincibleTime, steeringLean, celebrating) {
    var t = Number.isFinite(time) ? time : 0;
    var pedal = Number.isFinite(pedalPhase) ? pedalPhase : 0;
    var shot = Number.isFinite(shotTime) ? shotTime : 0;
    var invincible = Number.isFinite(invincibleTime) ? invincibleTime : 0;
    var lean = Number.isFinite(steeringLean) ? clamp(steeringLean, -0.28, 0.28) : 0;
    var recoil = clamp(shot / 0.14, 0, 1);
    var victory = celebrating === true;
    return {
      wheelRotation: pedal * 1.4,
      pedalLeft: Math.sin(pedal),
      pedalRight: Math.sin(pedal + Math.PI),
      riderBob: Math.sin(t * 10) * 1.35,
      victoryBounce: victory ? Math.abs(Math.sin(t * 5)) * 3 : 0,
      armRaise: victory ? 7 + (Math.sin(t * 6) + 1) * 2 : 0,
      riderTilt: -lean * 0.28,
      scarfTrail: lean * 9,
      scarfWave: Math.sin(t * 10) * 4,
      blink: Math.sin(t * 0.9) > 0.97,
      shotRecoil: recoil,
      slingPull: recoil * 6,
      slingAimDip: recoil * 2,
      shotSpark: clamp(shot / 0.06, 0, 1),
      damageFlash: invincible > 0 && Math.floor(t * 12) % 2 === 0
    };
  }

  return { bikePose: bikePose };
});
