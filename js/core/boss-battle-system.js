/* Deterministic rules for the dedicated boss encounter. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BossBattleSystem = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function createState(maxHp) { return { maxHp: Math.max(1, Number(maxHp) || 1), idleSeconds: 0, healing: false }; }
  function recordBossHit(state) { state.idleSeconds = 0; state.healing = false; }
  // Keep fractional healing internally, but always present HP as a whole number.
  function formatHp(value) { return Math.ceil(Math.max(0, Number(value) || 0)); }
  // Keep the opening 40 seconds fair, then ramp damage so children are not stuck.
  function damageMultiplier(elapsedSeconds) {
    var elapsed = Math.max(0, Number(elapsedSeconds) || 0);
    if (elapsed < 40) return 1;
    return Math.min(20, 5 + Math.floor((elapsed - 40) / 10) * 5);
  }
  function advanceHealing(state, hp, dt) {
    state.idleSeconds += Math.max(0, dt);
    if (state.idleSeconds < 2 || hp >= state.maxHp) { state.healing = false; return Math.max(0, Math.min(state.maxHp, hp)); }
    state.healing = true;
    return Math.min(state.maxHp, hp + state.maxHp * 0.2 * Math.max(0, dt));
  }
  function createBombPositions(random, player) {
    var bombs = [];
    for (var i = 0; i < 5; i++) {
      var x = 76 + random() * 268, y = 390 + random() * 270;
      if (player && Math.pow(x - player.x, 2) + Math.pow(y - player.y, 2) < 76 * 76) x = x < 210 ? Math.min(344, x + 96) : Math.max(76, x - 96);
      bombs.push({ x: x, y: y });
    }
    return bombs;
  }
  function bombHitsPlayer(bombs, player, radius) {
    var r2 = Math.pow(radius || 54, 2);
    return bombs.some(function (bomb) { return Math.pow(player.x - bomb.x, 2) + Math.pow(player.y - bomb.y, 2) <= r2; });
  }
  return { createState: createState, recordBossHit: recordBossHit, advanceHealing: advanceHealing, formatHp: formatHp, damageMultiplier: damageMultiplier, createBombPositions: createBombPositions, bombHitsPlayer: bombHitsPlayer };
}));
