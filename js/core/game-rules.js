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
  function chapterMapStatus(index, unlockedCount, starRecords) {
    var chapterIndex = Math.floor(clampNumber(index, 0, 7));
    var unlocked = Math.max(1, Math.min(8, Math.floor(clampNumber(unlockedCount, 1, 8))));
    var stars = clampNumber(starRecords && starRecords[String(chapterIndex)] || 0, 0, 3);
    return { unlocked: chapterIndex < unlocked, completed: stars > 0, stars: stars };
  }
  function comboBonus(combo) {
    return combo > 0 && combo % 8 === 0 ? 40 : 0;
  }
  function isBossEnraged(hp, maxHp) {
    return maxHp > 0 && hp <= maxHp * 0.5;
  }
  // Selects monster balance data from deterministic inputs; callers own randomness and positioning.
  function monsterProfile(chapter, runTime, roll) {
    var chance = clampNumber(roll, 0, 0.999999);
    var type = 'gulu';
    if (chapter === 1) type = chance < 0.62 ? 'gulu' : 'mosquito';
    else if (chapter === 2) type = chance < 0.36 ? 'gulu' : (chance < 0.70 ? 'mosquito' : 'homework');
    else if (chapter === 3) type = chance < 0.30 ? 'gulu' : (chance < 0.62 ? 'mosquito' : 'homework');
    else if (chapter === 4) type = chance < 0.22 ? 'gulu' : (chance < 0.52 ? 'mosquito' : 'homework');
    else if (chapter >= 5) type = chance < 0.18 ? 'gulu' : (chance < 0.48 ? 'mosquito' : 'homework');
    else if (runTime > 9 && chance < 0.22) type = 'mosquito';
    return {
      type: type,
      hp: type === 'homework' ? 2 : 1,
      radius: type === 'homework' ? 34 : (type === 'mosquito' ? 25 : 31),
      speedMultiplier: type === 'mosquito' ? 1.25 : 1
    };
  }
  // Maps a normalized random roll to a pickup type; probabilities live in the domain layer.
  function pickupKind(roll) {
    var chance = clampNumber(roll, 0, 0.999999);
    return chance < 0.36 ? 'star' : (chance < 0.63 ? 'melon' : (chance < 0.82 ? 'latiao' : 'shield'));
  }
  function clampNumber(value, min, max) {
    var number = Number(value);
    if (!Number.isFinite(number)) return min;
    return Math.max(min, Math.min(max, number));
  }
  return {
    starsForHearts: starsForHearts,
    rankScores: rankScores,
    comboBonus: comboBonus,
    chapterMapStatus: chapterMapStatus,
    isBossEnraged: isBossEnraged,
    monsterProfile: monsterProfile,
    pickupKind: pickupKind,
    clampNumber: clampNumber
  };
}));
