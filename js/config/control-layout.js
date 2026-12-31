/* Touch-control geometry shared by rendering, hit testing, and onboarding. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ControlLayout = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return Object.freeze({
    SHOOT_ZONE_WIDTH: 210,
    JOYSTICK: Object.freeze({ x: 344, y: 642, radius: 50, hitRadius: 64 }),
    SKILL: Object.freeze({ x: 66, y: 632, radius: 34 }),
    SHOOT: Object.freeze({ x: 108, y: 500, radius: 66, hitRadius: 78 }),
    SHOOT_HINT: Object.freeze({ x: 108, y: 500 }),
    TUTORIAL_SECONDS: 6
  });
}));
