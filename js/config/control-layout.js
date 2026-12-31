/* Touch-control geometry shared by rendering, hit testing, and onboarding. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ControlLayout = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return Object.freeze({
    SHOOT_ZONE_WIDTH: 210,
    JOYSTICK: Object.freeze({ x: 326, y: 574, radius: 64, hitRadius: 78 }),
    SKILL: Object.freeze({ x: 66, y: 632, radius: 34 }),
    SHOOT_HINT: Object.freeze({ x: 126, y: 574 }),
    TUTORIAL_SECONDS: 6
  });
}));
