/*
 * CombatSystem contains deterministic combat calculations shared by the
 * WeChat and browser runtimes. It creates projectile data and calculates
 * targeting, damage, and score/energy rewards without touching game globals,
 * Canvas, wx, audio, timers, or persistent storage.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./game-rules.js'));
  } else {
    root.CombatSystem = factory(root.GameRules);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (GameRules) {
  'use strict';

  if (!GameRules) throw new Error('CombatSystem requires GameRules');

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function createProjectiles(origin, target, rapid) {
    var baseAngle = Math.atan2(target.y - origin.y, target.x - origin.x);
    var offsets = rapid ? [-0.16, 0, 0.16] : [0];
    return offsets.map(function (offset) {
      var angle = baseAngle + offset;
      return {
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * 920,
        vy: Math.sin(angle) * 920,
        t: 0,
        life: 0.85
      };
    });
  }

  function nearestTarget(origin, targets) {
    var best = null;
    var bestDistance = 1e12;
    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      var dx = origin.x - target.x;
      var dy = origin.y - target.y;
      var distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = target;
      }
    }
    return best;
  }

  function resolveDamage(target, damage) {
    var hp = target.hp - damage;
    return { hp: hp, flash: 0.12, killed: hp <= 0 };
  }

  function calculateBossSkillDamage(boss) {
    if (!boss || boss.type !== 'boss') return 0;
    var hp = Math.max(0, Number(boss.hp) || 0);
    var maxHp = Math.max(0, Number(boss.maxHp) || 0);
    if (hp <= 1 || maxHp <= 0) return 0;
    return Math.min(hp - 1, Math.max(1, Math.ceil(maxHp * 0.25)));
  }

  function calculateKillRewards(session, monster, bySkill) {
    var combo = session.combo + 1;
    var baseGain = 10 + Math.floor(combo / 5) * 5 + (monster.type === 'homework' ? 10 : 0);
    var comboBonus = GameRules.comboBonus(combo);
    var energyGain = (bySkill ? 4 : 13) + (comboBonus > 0 ? 8 : 0);
    return {
      combo: combo,
      bestCombo: Math.max(session.bestCombo, combo),
      score: session.score + baseGain + comboBonus,
      energy: clamp(session.energy + energyGain, 0, 100),
      baseGain: baseGain,
      comboBonus: comboBonus
    };
  }

  return {
    createProjectiles: createProjectiles,
    nearestTarget: nearestTarget,
    resolveDamage: resolveDamage,
    calculateBossSkillDamage: calculateBossSkillDamage,
    calculateKillRewards: calculateKillRewards
  };
}));
