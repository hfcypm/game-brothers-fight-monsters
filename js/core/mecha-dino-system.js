/* Pure pose helpers for the brothers' boss-only mecha T-rex transformation. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MechaDinoSystem = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function mouthPosition(x, y, side) {
    return { x: x + (side === 0 ? -48 : 48), y: y - (side === 0 ? 55 : 62) };
  }

  function backCannonPosition(x, y, angle, time, shotT, transformT, returning) {
    var p = pose(time, shotT, transformT, returning);
    var scale = 1.22 * p.scale;
    var direction = Number.isFinite(Number(angle)) ? Number(angle) : -Math.PI / 2;
    return {
      x: x + Math.cos(direction) * 44 * scale,
      y: y + p.bob + p.recoil * 0.55 - 28 * scale + Math.sin(direction) * 44 * scale
    };
  }

  function pose(time, shotT, transformT, returning) {
    var firing = clamp((Number(shotT) || 0) / 0.22, 0, 1);
    var transform = clamp((Number(transformT) || 0) / 1.25, 0, 1);
    var returnTime = Number(returning) || 0;
    var returnBlend = returnTime > 0 ? 1 - clamp(returnTime, 0, 1.05) / 1.05 : 0;
    return {
      jawOpen: clamp(0.08 + Math.max(0, Math.sin((Number(time) || 0) * 4.5)) * 0.08 + firing * 0.82, 0, 1),
      recoil: firing * 3.5,
      bob: Math.sin((Number(time) || 0) * 4.2) * 1.8,
      scale: (0.88 + transform * 0.22) * (1 - returnBlend * 0.22),
      glow: Math.max(transform, firing * 0.75)
    };
  }

  return { mouthPosition: mouthPosition, backCannonPosition: backCannonPosition, pose: pose };
}));
