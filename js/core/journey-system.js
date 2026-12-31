'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JourneySystem = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var STOPS = [
    { x: 77, y: 493 }, { x: 302, y: 493 }, { x: 112, y: 408 },
    { x: 309, y: 390 }, { x: 125, y: 307 }, { x: 309, y: 274 }
  ];
  var DURATION = 5.2;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function ease(value) {
    value = clamp(value, 0, 1);
    return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
  }
  function pose(from, to, elapsed) {
    from = clamp(Math.floor(Number(from) || 0), 0, STOPS.length - 1);
    to = clamp(Math.floor(Number(to) || 0), 0, STOPS.length - 1);
    var start = STOPS[from], end = STOPS[to];
    var t = ease(clamp((Number(elapsed) || 0) / DURATION, 0, 1));
    var controlX = (start.x + end.x) / 2 + (to > from ? -22 : 22);
    var controlY = (start.y + end.y) / 2 + 28;
    var inv = 1 - t;
    return {
      x: inv * inv * start.x + 2 * inv * t * controlX + t * t * end.x,
      y: inv * inv * start.y + 2 * inv * t * controlY + t * t * end.y,
      progress: t
    };
  }
  function canSkip(elapsed) {
    return (Number(elapsed) || 0) < DURATION;
  }
  function litLampCount(elapsed, completedBefore) {
    var progress = clamp((Number(elapsed) || 0) / DURATION, 0, 1);
    var alreadyLit = clamp(Math.floor(Number(completedBefore) || 0), 0, 5);
    return Math.min(6, alreadyLit + (progress >= 1 ? 1 : 0));
  }
  return {
    DURATION: DURATION,
    STOP_COUNT: STOPS.length,
    pose: pose,
    litLampCount: litLampCount,
    canSkip: canSkip
  };
});
