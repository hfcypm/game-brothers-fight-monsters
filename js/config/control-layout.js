/* Touch-control geometry shared by rendering, hit testing, and onboarding. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ControlLayout = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return Object.freeze({
    SHOOT_ZONE_WIDTH: 210,
    JOYSTICK: Object.freeze({ x: 108, y: 610, radius: 66, hitRadius: 78 }),
    SKILL: Object.freeze({ x: 108, y: 470, radius: 34 }),
    SHOOT: Object.freeze({ x: 312, y: 610, radius: 66, hitRadius: 78 }),
    SHOOT_HINT: Object.freeze({ x: 312, y: 610 }),
    TUTORIAL_SECONDS: 6
  });
}));
