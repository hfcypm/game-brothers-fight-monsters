/* Pure game rules: no DOM, Canvas, wx, timers, or persistent state. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameRules = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function starsForHearts(hearts) {
    if (hearts >= 3) return 3;
    if (hearts === 2) return 2;
    return 1;
  }
  function rankScores(scores, entry, limit) {
    var maxEntries = typeof limit === 'number' && limit > 0 ? Math.floor(limit) : 5;
    return (Array.isArray(scores) ? scores : []).concat([entry]).sort(function (left, right) {
      return (right.score || 0) - (left.score || 0);
    }).slice(0, maxEntries);
  }
  function comboBonus(combo) {
    return combo > 0 && combo % 8 === 0 ? 40 : 0;
  }
  function isBossEnraged(hp, maxHp) {
    return maxHp > 0 && hp <= maxHp * 0.5;
  }
  function clampNumber(value, min, max) {
    var number = Number(value);
    if (!Number.isFinite(number)) return min;
    return Math.max(min, Math.min(max, number));
  }
  return { starsForHearts: starsForHearts, rankScores: rankScores, comboBonus: comboBonus, isBossEnraged: isBossEnraged, clampNumber: clampNumber };
}));
