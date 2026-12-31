/* Fixed-step simulation planner. It has no platform or rendering dependencies. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameLoop = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function consume(accumulator, elapsed, step, maxSteps) {
    var acc = Number.isFinite(accumulator) && accumulator > 0 ? accumulator : 0;
    var delta = Number.isFinite(elapsed) && elapsed > 0 ? elapsed : 0;
    var fixed = Number.isFinite(step) && step > 0 ? step : 1 / 60;
    var limit = Number.isInteger(maxSteps) && maxSteps > 0 ? maxSteps : 5;
    acc += delta;
    var steps = Math.min(Math.floor((acc + fixed * 1e-9) / fixed), limit);
    acc -= steps * fixed;
    var droppedTime = 0;
    if (steps === limit && acc >= fixed) {
      var remainder = acc % fixed;
      droppedTime = acc - remainder;
      acc = remainder;
    }
    return { steps: steps, accumulator: acc, droppedTime: droppedTime };
  }

  return { consume: consume };
});
