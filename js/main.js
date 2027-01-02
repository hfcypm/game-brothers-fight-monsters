/*
 * 《少年骑车打怪》BrothersFightMonsters
 * 一台手机、哥俩同屏的儿童向打怪小游戏（微信 / 抖音 / 网页共用同一份游戏代码）
 *
 * 简化版设计（v1 可玩原型）：
 * - 一局约 35~50 秒：拖小车躲怪 + 点怪怪打怪，3 秒上手
 * - 单人：左手拇指摇杆驾驶、右侧点击射击；双人：哥哥左手摇杆驾驶、弟弟右手点击射击
 * - 3 章（巷子口 / 夜市街 / 外婆家）、3 种萌怪 + 1 个 Boss、3 种拾取物、1 个合体大招
 * - 打倒怪怪点亮路灯，进度条一路追光到外婆家；3 颗爱心，撞怪/井盖扣 1 颗
 */
(function () {
  'use strict';

  /* ================= 1. 环境适配：微信小游戏 / 抖音小游戏 / 网页 ================= */
  var isWX = (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function');
  var isTT = (typeof tt !== 'undefined' && typeof tt.createCanvas === 'function');
  var isMiniGame = isWX || isTT;
  var platformApi = isWX ? wx : (isTT ? tt : null);
  var DESIGN_W = 420, DESIGN_H = 740;
  // Gameplay-only visual scale: make both brothers easier for children to notice.
  // Keep gameplay coordinates, collision geometry and touch layout unchanged.
  var PLAYER_VISUAL_SCALE = 1.2;

  var canvas = null, ctx = null;
  var viewW = DESIGN_W, viewH = DESIGN_H, dpr = 1;
  var scaleF = 1, offX = 0, offY = 0;

  function resize() {
    if (isMiniGame) {
      var info = null;
      try {
        info = isWX && wx.getWindowInfo ? wx.getWindowInfo() : platformApi.getSystemInfoSync();
      } catch (e) { info = null; }
      if (info) { viewW = info.windowWidth || info.screenWidth || DESIGN_W; viewH = info.windowHeight || info.screenHeight || DESIGN_H; dpr = Math.min(info.pixelRatio || 1, 2); }
      if (canvas.width !== Math.round(viewW * dpr)) { canvas.width = Math.round(viewW * dpr); canvas.height = Math.round(viewH * dpr); }
    } else {
      viewW = window.innerWidth; viewH = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewW * dpr); canvas.height = Math.round(viewH * dpr);
    }
    scaleF = Math.min(viewW / DESIGN_W, viewH / DESIGN_H);
    offX = (viewW - DESIGN_W * scaleF) / 2;
    offY = (viewH - DESIGN_H * scaleF) / 2;
  }

  if (isMiniGame) {
    canvas = platformApi.createCanvas();
    ctx = canvas.getContext('2d');
    resize();
    if (platformApi.onWindowResize) platformApi.onWindowResize(resize);
  } else {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  /* Platform and pure-domain modules are shared by WeChat and browser builds. */
  var GameStorage = (typeof module === 'object' && module.exports)
    ? require('./platform/storage.js') : window.GameStorage;
  var GameRules = (typeof module === 'object' && module.exports)
    ? require('./core/game-rules.js') : window.GameRules;
  var GameSession = (typeof module === 'object' && module.exports)
    ? require('./core/game-session.js') : window.GameSession;
  var SpawnSystem = (typeof module === 'object' && module.exports)
    ? require('./core/spawn-system.js') : window.SpawnSystem;
  var CombatSystem = (typeof module === 'object' && module.exports)
    ? require('./core/combat-system.js') : window.CombatSystem;
  var CollisionSystem = (typeof module === 'object' && module.exports)
    ? require('./core/collision-system.js') : window.CollisionSystem;
  var InputManager = (typeof module === 'object' && module.exports)
    ? require('./core/input-manager.js') : window.InputManager;
  var ControlLayout = (typeof module === 'object' && module.exports)
    ? require('./config/control-layout.js') : window.ControlLayout;
  var GameAnimation = (typeof module === 'object' && module.exports)
    ? require('./core/animation-system.js') : window.GameAnimation;
  var GameMonsterAnimation = (typeof module === 'object' && module.exports)
    ? require('./core/monster-animation-system.js') : window.GameMonsterAnimation;
  var GameEffects = (typeof module === 'object' && module.exports)
    ? require('./core/effects-system.js') : window.GameEffects;
  var ProjectileVisuals = (typeof module === 'object' && module.exports)
    ? require('./core/projectile-visual-system.js') : window.ProjectileVisuals;
  var JourneySystem = (typeof module === 'object' && module.exports)
    ? require('./core/journey-system.js') : window.JourneySystem;
  var MechaDinoSystem = (typeof module === 'object' && module.exports)
    ? require('./core/mecha-dino-system.js') : window.MechaDinoSystem;
  var BossBattleSystem = (typeof module === 'object' && module.exports)
    ? require('./core/boss-battle-system.js') : window.BossBattleSystem;
  if (!GameStorage || !GameRules || !GameSession || !SpawnSystem || !CombatSystem || !CollisionSystem || !InputManager || !ControlLayout || !GameAnimation || !GameMonsterAnimation || !GameEffects || !ProjectileVisuals || !JourneySystem || !MechaDinoSystem || !BossBattleSystem) throw new Error('Game modules failed to load');
  var store = GameStorage.createStorage(isMiniGame ? platformApi : window.localStorage);

  /* ================= 2. 小工具 ================= */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function irand(a, b) { return Math.floor(rand(a, b + 1)); }
  function dist2(x1, y1, x2, y2) { var dx = x1 - x2, dy = y1 - y2; return dx * dx + dy * dy; }

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
  function ellipse(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }

  var FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  function text(str, x, y, size, color, align, bold) {
    ctx.font = (bold === false ? '' : '700 ') + size + 'px ' + FONT;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function textStroke(str, x, y, size, fill, stroke, lw) {
    ctx.font = '900 ' + size + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = lw || Math.max(4, size / 7);
    ctx.strokeStyle = stroke; ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = fill; ctx.fillText(str, x, y);
  }

  function drawStar(x, y, r, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = (i % 2 === 0) ? r : r * 0.45;
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.restore();
  }

  /* ================= 3. 音效：WebAudio 现场合成，无外部音频文件 ================= */
  var audioCtx = null, muted = false;
  function ensureAudio() {
    if (audioCtx) { if (audioCtx.resume) { try { audioCtx.resume(); } catch (e) {} } return; }
    try {
      if (isWX) audioCtx = wx.createWebAudioContext && wx.createWebAudioContext();
      else if (isTT) audioCtx = (tt.getAudioContext && tt.getAudioContext()) || (tt.createWebAudioContext && tt.createWebAudioContext());
      else { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    } catch (e) { audioCtx = null; }
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!audioCtx || muted) return;
    try {
      var t0 = audioCtx.currentTime + (delay || 0);
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  var sfx = {
    click: function () { tone(660, 0.08, 'sine', 0.10, 880); },
    shoot: function () { tone(rand(650, 780), 0.09, 'square', 0.05, 260); },
    pop: function () { tone(420, 0.14, 'sine', 0.16, 980); tone(880, 0.10, 'sine', 0.10, 1320, 0.03); },
    hurt: function () { tone(200, 0.25, 'sawtooth', 0.12, 70); },
    pickup: function () { tone(880, 0.10, 'sine', 0.12); tone(1174, 0.16, 'sine', 0.12, null, 0.07); },
    bell: function () { tone(1568, 0.18, 'sine', 0.14); tone(2093, 0.22, 'sine', 0.12, null, 0.09); tone(1568, 0.18, 'sine', 0.12, null, 0.20); },
    power: function () { tone(523, 0.14, 'triangle', 0.14); tone(659, 0.14, 'triangle', 0.14, null, 0.1); tone(784, 0.22, 'triangle', 0.16, null, 0.2); },
    cheer: function () { [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone(f, 0.20, 'triangle', 0.13, null, i * 0.11); }); },
    sad: function () { tone(392, 0.2, 'triangle', 0.11); tone(330, 0.2, 'triangle', 0.11, null, 0.16); tone(262, 0.34, 'triangle', 0.11, null, 0.32); }
  };

  /* ================= 4. 游戏数据 ================= */
  var GameConfig = (typeof module === 'object' && module.exports)
    ? require('./config/game-config.js') : window.GameConfig;
  if (!GameConfig) throw new Error('Game configuration failed to load');
  var GameAssetsModule = (typeof module === 'object' && module.exports)
    ? require('./platform/assets.js') : window.GameAssets;
  var assetManager = GameAssetsModule ? GameAssetsModule.createAssetManager({
    createImage: function () {
      if (isWX && wx.createImage) return wx.createImage();
      if (canvas && canvas.createImage) return canvas.createImage();
      if (isTT && tt.createImage) return tt.createImage();
      if (typeof Image === 'function') return new Image();
      return null;
    }
  }) : null;
  if (assetManager) assetManager.load();

  function drawLoadedAsset(name, x, y, w, h) {
    if (!assetManager) return false;
    var image = assetManager.get(name);
    if (!image) return false;
    try { ctx.drawImage(image, x, y, w, h); return true; }
    catch (e) { return false; }
  }
  function drawLoadedSprite(name, frame, frameCount, x, y, w, h) {
    if (!assetManager) return false;
    var image = assetManager.get(name);
    if (!image || !image.width || !image.height) return false;
    var count = Math.max(1, Math.floor(frameCount || 1));
    var frameWidth = image.width / count;
    var index = ((Math.floor(frame || 0) % count) + count) % count;
    try {
      ctx.drawImage(image, index * frameWidth, 0, frameWidth, image.height, x, y, w, h);
      return true;
    } catch (e) { return false; }
  }
  var CHAPTERS = GameConfig.CHAPTERS;
  var FAIL_TITLES = GameConfig.FAIL_TITLES;
  var SHARE_TITLES = GameConfig.SHARE_TITLES;
  var PRAISE = GameConfig.PRAISE;
  var BIKE_COLORS = GameConfig.BIKE_COLORS;

  var save = store.get('brothersFightMonsters_v1', null) || {};
  var S = {
    best: save.best || 0,
    unlocked: clamp(save.unlocked || 1, 1, 8),
    stars: save.stars || {},
    wins: save.wins || 0,
    bikeColor: save.bikeColor || 0,
    muted: !!save.muted,
    scores: save.scores || []
  };
  muted = S.muted;
  function persist() {
    store.set('brothersFightMonsters_v1', {
      best: S.best, unlocked: S.unlocked, stars: S.stars,
      wins: S.wins, bikeColor: S.bikeColor, muted: S.muted, scores: S.scores
    });
  }

  /* ================= 5. 运行时状态 ================= */
  var ST_MENU = 'menu', ST_PLAY = 'playing', ST_PAUSE = 'pause', ST_OVER = 'over', ST_WIN = 'win';
  var G = GameSession.createInitialState(FAIL_TITLES[0]);
  // The first menu render happens before setMenu(); initialize its selected chapter here.
  var selectChapter = clamp(S.unlocked - 1, 0, CHAPTERS.length - 1);
  var bike = { x: 210, y: 610, tx: 210, ty: 610, lean: 0, shotT: 0, pedal: 0 };
  var monsters = [], bullets = [], particles = [], pickups = [], manholes = [], floats = [];
  var impactEffects = [];
  var journey = { active: false, elapsed: 0, from: 0, to: 1, final: false };
  var MAX_PARTICLES = 220;
  function addParticle(particle) {
    if (particles.length >= MAX_PARTICLES) particles.splice(0, particles.length - MAX_PARTICLES + 1);
    particles.push(particle);
  }
  function addImpact(x, y, startRadius, endRadius, color, life) {
    impactEffects.push(GameEffects.createImpact(x, y, startRadius, endRadius, color, life));
    if (impactEffects.length > 32) impactEffects.shift();
  }
  var starsBg = [];
  for (var si = 0; si < 46; si++) starsBg.push({ x: rand(8, DESIGN_W - 8), y: rand(4, 330), r: rand(1, 2.2), p: rand(0, 6.28) });

  var buttons = [];
  var input = InputManager.create();

  function ch() { return GameConfig.getChapter(G.chapter); }

  /* ================= 6. 流程控制 ================= */
  function setMenu() {
    input.releaseBikePointer();
    G = GameSession.toMenu(G);
    selectChapter = clamp(S.unlocked - 1, 0, CHAPTERS.length - 1);
    monsters = []; bullets = []; pickups = []; manholes = []; floats = [];
    bike.x = bike.tx = 210; bike.y = bike.ty = 430; bike.lean = 0;
  }
  function startRun(chapterIdx, mode) {
    G = GameSession.startRun(G, chapterIdx, mode, CHAPTERS.length);
    monsters = []; bullets = []; pickups = []; manholes = []; floats = [];
    G.bossHpTrail = 1; G.bossHitPulse = 0; G.bossHitCount = 0;
    G.mechaTransformT = 0; G.mechaReturnT = 0; G.mechaMuzzleT = 0; G.mechaBlueMuzzleT = 0; G.mechaMuzzleSide = 0; G.mechaShotSide = 0; G.bossFightT = 0; G.bossDamageBoostShown = false;
    bike.x = bike.tx = 210; bike.y = bike.ty = 610; bike.lean = 0;
    input.releaseBikePointer();
    addFloat(210, 250, '第' + (G.chapter + 1) + '章 · ' + ch().name, '#ffd93b', 30, 1.9);
    addFloat(210, 292, ch().sub, '#ffffff', 17, 1.9);
    sfx.bell();
  }
  function recordScore() {
    S.scores = GameRules.rankScores(S.scores, { score: G.score, ch: G.chapter + 1, dist: Math.round(G.progress * 100) }, 5);
    if (G.score > S.best) S.best = G.score;
  }
  function winRun() {
    if (G.state !== ST_PLAY) return;
    G = GameSession.finish(G, ST_WIN);
    G.endStars = GameRules.starsForHearts(G.hearts);
    var key = String(G.chapter);
    if (!S.stars[key] || G.endStars > S.stars[key]) S.stars[key] = G.endStars;
    S.unlocked = Math.max(S.unlocked, Math.min(CHAPTERS.length, G.chapter + 2));
    S.wins++;
    recordScore(); persist();
    journey = {
      active: true,
      elapsed: 0,
      from: G.chapter === CHAPTERS.length - 1 ? G.chapter : G.chapter,
      to: G.chapter === CHAPTERS.length - 1 ? G.chapter : G.chapter + 1,
      final: G.chapter === CHAPTERS.length - 1
    };
    selectChapter = clamp(S.unlocked - 1, 0, CHAPTERS.length - 1);
    sfx.cheer(); sfx.bell();
    for (var i = 0; i < 46; i++) spawnConfetti();
  }
  function failRun() {
    if (G.state !== ST_PLAY) return;
    G = GameSession.finish(G, ST_OVER);
    G.failTitle = FAIL_TITLES[irand(0, FAIL_TITLES.length - 1)];
    recordScore(); persist();
    sfx.sad();
  }
  function shareGame(title) {
    title = title || SHARE_TITLES[irand(0, SHARE_TITLES.length - 1)];
    if (isWX && wx.shareAppMessage) {
      try { wx.shareAppMessage({ title: title }); } catch (e) {}
    } else if (isTT && tt.shareAppMessage) {
      try { tt.shareAppMessage({ title: title }); } catch (e) {}
    } else if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: '少年骑车打怪', text: title }).catch(function () {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(title).catch(function () {});
      addFloat(210, 360, '口令已复制，粘贴给兄弟吧！', '#ffd93b', 18, 1.8);
    }
    return title;
  }
  function useSkill() {
    if (G.state !== ST_PLAY || G.energy < 100) { if (G.state === ST_PLAY) addFloat(bike.x, bike.y - 90, '爱心能量还差一点点…', '#ffb3c8', 15, 0.9); return; }
    G.energy = 0; G.flashT = 0.45; G.shakeT = 0.25;
    sfx.bell(); setTimeout(function () { sfx.power(); }, 120);
    var killed = 0;
    monsters.forEach(function (m) {
      if (m.type === 'boss') {
        var bossDamage = CombatSystem.calculateBossSkillDamage(m);
        if (bossDamage > 0) damageMonster(m, bossDamage);
        else addFloat(m.x, m.y - 72, '最后一下，交给你们！', '#fff0a8', 19, 1.1);
      } else { killMonster(m, true); killed++; }
    });
    manholes = [];
    G.lights += 3 + killed;
    addFloat(210, 300, '兄弟同心！路灯全亮！', '#ffd93b', 30, 1.8);
    burst(210, 360, 26, '#ffd93b');
  }

  /* ================= 7. 生成与战斗 ================= */
  function addFloat(x, y, str, color, size, life) {
    floats.push({ x: x, y: y, str: str, color: color, size: size || 18, t: 0, life: life || 1.1 });
  }
  function burst(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      addParticle({
        x: x, y: y, vx: rand(-170, 170), vy: rand(-190, 60),
        r: rand(2.5, 5.5), t: 0, life: rand(0.35, 0.8), color: color, star: Math.random() < 0.5, rot: rand(0, 6.28)
      });
    }
  }
  function spawnConfetti() {
    var colors = ['#ffd93b', '#ff6b81', '#4ecdc4', '#7dff8a', '#ff9f43', '#a29bfe'];
    addParticle({
      x: rand(30, DESIGN_W - 30), y: rand(-20, 120), vx: rand(-40, 40), vy: rand(60, 170),
      r: rand(3, 6), t: 0, life: rand(1.2, 2.4), color: colors[irand(0, colors.length - 1)], star: Math.random() < 0.4, rot: rand(0, 6.28)
    });
  }
  function spawnMonster() {
    monsters.push(SpawnSystem.createMonster(G.chapter, G.runT, ch().speed, Math.random));
  }
  function spawnBoss() {
    var b = SpawnSystem.createBoss(ch().bossHp);
    b.variant = G.chapter;
    b.attackT = rand(1.7, 2.5);
    b.chargeT = 0;
    b.chargeDir = 1;
    b.shielded = false;
    b.shieldHintT = 0;
    b.phase3 = false;
    monsters = [b]; G.boss = b; G.bossAlive = true; G.bossSpawned = true;
    G.hearts = 5; G.invT = 0; G.bossBombCycleT = 6; G.bossBombWarningT = 0;
    G.bossBombs = []; G.bossPickupT = 5;
    G.bossHealState = BossBattleSystem.createState(b.maxHp); G.bossHealActive = false;
    G.bossFightT = 0; G.bossDamageBoostShown = false;
    pickups = []; manholes = []; bullets = [];
    G.bossHpTrail = 1; G.bossHitPulse = 0; G.bossHitCount = 0;
    G.mechaTransformT = 1.25; G.mechaReturnT = 0; G.mechaMuzzleT = 0; G.mechaBlueMuzzleT = 0; G.mechaShotSide = 0; G.mechaMuzzleSide = 0;
    G.progress = Math.min(G.progress, ch().bossAt);
    addFloat(210, 342, '⚡ ' + ch().bossName + '登场！', '#ffe66d', 25, 2.8);
    addFloat(210, 430, '弟弟背部火焰炮出击！哥哥挥舞重锤守护！', '#8ff5ff', 20, 2.1);
    addImpact(bike.x, bike.y, 18, 112, '#54e8ff', 0.78);
    addImpact(bike.x, bike.y, 10, 82, '#ffb347', 0.62);
    burst(bike.x - 34, bike.y - 24, 12, '#63eaff');
    burst(bike.x + 34, bike.y - 24, 12, '#ffb45c');
    addImpact(b.x, b.y, 24, 118, '#ff5a81', 0.72);
    addImpact(b.x, b.y, 12, 82, '#ffe66d', 0.55);
    G.shakeT = Math.max(G.shakeT, 0.18);
    tone(180, 0.55, 'triangle', 0.13, 70);
    sfx.power();
  }
  function spawnPickup() {
    pickups.push(SpawnSystem.createPickup(Math.random));
  }
  function spawnManhole() {
    manholes.push(SpawnSystem.createManhole(Math.random));
  }

  function slingshotWorldPosition() {
    var pose = GameAnimation.bikePose(G.time, bike.pedal, bike.shotT, G.invT, bike.lean, G.state === ST_WIN);
    // The projectile leaves from the gap between the two slingshot prongs.
    var localX = 27.5;
    var localY = -15 + pose.riderBob - pose.victoryBounce;
    var riderCos = Math.cos(pose.riderTilt), riderSin = Math.sin(pose.riderTilt);
    var riderX = localX * riderCos - localY * riderSin;
    var riderY = localX * riderSin + localY * riderCos;
    var bikeCos = Math.cos(bike.lean), bikeSin = Math.sin(bike.lean);
    return {
      x: bike.x + (riderX * bikeCos - riderY * bikeSin) * PLAYER_VISUAL_SCALE,
      y: bike.y + (riderX * bikeSin + riderY * bikeCos) * PLAYER_VISUAL_SCALE
    };
  }
  function shootAt(tx, ty) {
    if (G.state !== ST_PLAY) return;
    if (G.shootCd > 0) return;
    G.shootCd = G.rapidT > 0 ? 0.07 : 0.16;
    var origins = [];
    if (G.bossAlive) {
      // Both brothers fire on the same tap: the ankylosaur launches a blue energy bolt,
      // while the T-rex fires from its rotating dorsal cannon.
      G.mechaBlueMuzzleT = 0.22;
      // The older brother swings the mace tail and launches one blue crescent
      // only as part of this player-triggered shot (never from the update loop).
      G.bossWaveFlashT = 0.34;
      var tailOrigin = { x: bike.x - 48 - 91 * 1.16, y: bike.y + 45 };
      var tailWave = CombatSystem.createProjectiles(tailOrigin, { x: tx, y: ty }, false)[0];
      tailWave.kind = 'wave';
      tailWave.vx *= 0.90;
      tailWave.vy *= 0.90;
      tailWave.life = 1.25;
      bullets.push(tailWave);
      // The crescent wave replaces the old blue mouth bolt; do not spawn both.

      G.mechaMuzzleSide = 1;
      G.mechaMuzzleT = 0.22;
      G.mechaCannonAngle = Math.atan2(ty - (bike.y - 5), tx - (bike.x + 48));
      var rexOrigin = MechaDinoSystem.backCannonPosition(
        bike.x + 48, bike.y - 5, G.mechaCannonAngle,
        G.time, G.mechaMuzzleT, G.mechaTransformT, G.mechaReturnT
      );
      G.mechaCannonAngle = Math.atan2(ty - rexOrigin.y, tx - rexOrigin.x);
      rexOrigin = MechaDinoSystem.backCannonPosition(
        bike.x + 48, bike.y - 5, G.mechaCannonAngle,
        G.time, G.mechaMuzzleT, G.mechaTransformT, G.mechaReturnT
      );
      origins.push(rexOrigin);
    } else {
      origins.push(slingshotWorldPosition());
      bike.shotT = 0.16;
    }
    origins.forEach(function (origin) {
      var shots = CombatSystem.createProjectiles(origin, { x: tx, y: ty }, G.rapidT > 0);
      for (var i = 0; i < shots.length; i++) bullets.push(shots[i]);
    });
    sfx.shoot();
  }
  function nearestMonster() {
    return CombatSystem.nearestTarget({ x: bike.x, y: bike.y }, monsters);
  }

  function killMonster(m, bySkill) {
    var reward = CombatSystem.calculateKillRewards(G, m, bySkill);
    m.dead = true;
    G.lights++;
    G.energy = reward.energy;
    G.combo = reward.combo;
    G.comboT = 2.0;
    G.bestCombo = reward.bestCombo;
    G.score = reward.score;
    burst(m.x, m.y, m.type === 'boss' ? 42 : 14, m.type === 'boss' ? '#ffd93b' : '#ffe98a');
    addImpact(m.x, m.y, m.r * 0.45, m.type === 'boss' ? 116 : 58, m.type === 'boss' ? '#ffd93b' : '#fff0a8', m.type === 'boss' ? 0.62 : 0.34);
    drawStarBurst(m.x, m.y);
    sfx.pop();
    if (reward.comboBonus > 0) {
      addFloat(210, 250, '连中 ' + G.combo + ' 下！奖励 +' + reward.comboBonus, '#ffd93b', 24, 1.4);
      sfx.power();
    } else if (Math.random() < 0.22) {
      addFloat(m.x, m.y - 34, PRAISE[irand(0, PRAISE.length - 1)], '#ffffff', 16, 0.9);
    }
    if (m.type === 'boss') {
      G.bossAlive = false; G.boss = null;
      G.mechaReturnT = 1.05;
      G.progress = 1;
      addFloat(bike.x, bike.y - 104, '霸王龙机甲解除！兄弟继续骑车！', '#fff0a8', 18, 1.3);
      addImpact(bike.x, bike.y, 14, 90, '#7df5ff', 0.65);
      burst(m.x, m.y, 30, '#7dff8a');
      sfx.bell();
    }
  }
  function drawStarBurst(x, y) {
    for (var i = 0; i < 3; i++) {
      addParticle({ x: x + rand(-16, 16), y: y + rand(-12, 12), vx: rand(-50, 50), vy: rand(-90, -20), r: rand(5, 8), t: 0, life: rand(0.4, 0.7), color: '#ffd93b', star: true, rot: rand(0, 6.28) });
    }
  }
  function drawHitSpark(x, y, boss) {
    var count = boss ? 5 : 3;
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i / count) + rand(-0.18, 0.18);
      var speed = boss ? rand(65, 125) : rand(48, 92);
      addParticle({
        x: x + Math.cos(angle) * 5, y: y + Math.sin(angle) * 5,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 18,
        r: rand(3.5, boss ? 7 : 5.5), t: 0, life: rand(0.22, 0.38),
        color: i % 2 ? '#fff7c2' : '#ffd93b', star: true, rot: angle
      });
    }
  }
  function damageMonster(m, dmg) {
    if (m.type === 'boss' && m.shielded) {
      if ((m.shieldHintT || 0) <= 0) {
        addFloat(m.x, m.y - 72, m.variant === 3 ? '双子互相保护！等它们分开！' : '护盾挡住啦！等机会！', '#a8f3ff', 18, 1.0);
        m.shieldHintT = 0.9;
      }
      burst(m.x, m.y, 5, '#8be9ff');
      tone(260, 0.08, 'sine', 0.08, 180);
      return;
    }
    var boss = m.type === 'boss';
    var effectiveDamage = boss ? dmg * BossBattleSystem.damageMultiplier(G.bossFightT || 0) : dmg;
    var result = CombatSystem.resolveDamage(m, effectiveDamage);
    m.hp = result.hp; m.flash = result.flash;
    m.reactionT = result.killed ? 0 : (boss ? 0.42 : 0.32);
    if (boss && !result.killed) {
      if (G.bossHealState) BossBattleSystem.recordBossHit(G.bossHealState);
      G.bossHealActive = false;
      m.hitPulseT = 0.24;
      m.hitCount = (m.hitCount || 0) + 1;
      G.bossHitPulse = 0.28;
      G.bossHitCount = (G.bossHitCount || 0) + 1;
    }
    addImpact(
      m.x, m.y,
      Math.max(5, m.r * 0.35),
      Math.max(18, m.r * (boss ? 1.9 : 1.55)),
      result.killed ? '#fff0a8' : (boss ? '#ffd1e1' : '#ffffff'),
      result.killed ? 0.34 : (boss ? 0.30 : 0.22)
    );
    if (result.killed) killMonster(m, false);
    else {
      drawHitSpark(m.x, m.y, boss);
      if (boss) {
        addImpact(m.x, m.y, 12, 92, '#ffe66d', 0.38);
        addImpact(m.x, m.y, 8, 66, '#7df9ff', 0.30);
        burst(m.x, m.y, (m.hitCount % 3 === 0) ? 28 : 16, '#ffe66d');
        burst(m.x, m.y, 8, '#ff8bd1');
        G.shakeT = Math.max(G.shakeT, m.hitCount % 3 === 0 ? 0.16 : 0.10);
        G.flashT = Math.max(G.flashT, 0.045);
        if (m.hitCount % 3 === 0) {
          addFloat(m.x, m.y - 76, '连击！漂亮！', '#ffe66d', 21, 0.85);
          sfx.power();
        }
      } else burst(m.x, m.y, 5, '#ffffff');
      tone(boss ? 420 : 300, boss ? 0.12 : 0.08, 'sine', boss ? 0.16 : 0.12, boss ? 820 : 500);
    }
  }
  function hurt(reason) {
    if (G.state !== ST_PLAY || G.invT > 0) return;
    if (G.shieldT > 0) {
      G.shieldT = 0; G.invT = 0.9; G.shakeT = 0.18;
      addFloat(bike.x, bike.y - 86, '护盾挡住啦！', '#8be9ff', 20, 1.1);
      burst(bike.x, bike.y - 12, 16, '#8be9ff');
      sfx.power();
      return;
    }
    G.hearts--; G.invT = 1.6; G.shakeT = 0.35; G.flashT = 0.25; G.combo = 0;
    sfx.hurt();
    burst(bike.x, bike.y - 10, 12, '#ff8fa3');
    if (reason === 'bossBomb') addFloat(bike.x, bike.y - 85, '轰！炸弹命中，失去一颗爱心！', '#ffb3c8', 18, 1.3);
    else if (reason === 'manhole') addFloat(bike.x, bike.y - 85, '哎呀！井盖怪绊车了！', '#ffb3c8', 19, 1.3);
    else addFloat(bike.x, bike.y - 85, '哎呀！撞到怪怪了！', '#ffb3c8', 19, 1.3);
    if (G.hearts <= 0) failRun();
  }

  /* ================= 8. 更新 ================= */
  function update(dt) {
    G.time += dt;
    if (G.state === ST_PLAY) updatePlay(dt);
    else if (G.state === ST_WIN) {
      if (journey.active) journey.elapsed = Math.min(JourneySystem.DURATION, journey.elapsed + dt);
      if (Math.random() < dt * 6) spawnConfetti();
    }

    // 粒子与浮字在所有状态推进（菜单/结算也有动效）
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i]; p.t += dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.rot += dt * 3;
      if (p.t >= p.life) particles.splice(i, 1);
    }
    impactEffects = GameEffects.advance(impactEffects, dt, 32);
    for (var j = floats.length - 1; j >= 0; j--) {
      var f = floats[j]; f.t += dt; f.y -= 26 * dt;
      if (f.t >= f.life) floats.splice(j, 1);
    }
    if (G.shakeT > 0) G.shakeT -= dt;
    if (G.flashT > 0) G.flashT -= dt;
    bike.pedal += dt * (G.state === ST_PLAY ? 9 : 4);
    bike.shotT = Math.max(0, bike.shotT - dt);
  }

  function updatePlay(dt) {
    var c = ch();
    G.runT += dt;
    G.hintT = Math.max(0, G.hintT - dt);
    G.shootCd = Math.max(0, G.shootCd - dt);
    G.rapidT = Math.max(0, G.rapidT - dt);
    G.shieldT = Math.max(0, G.shieldT - dt);
    G.invT = Math.max(0, G.invT - dt);
    G.comboT -= dt;
    if (G.comboT <= 0) G.combo = 0;
    G.mechaTransformT = Math.max(0, (G.mechaTransformT || 0) - dt);
    G.mechaReturnT = Math.max(0, (G.mechaReturnT || 0) - dt);
    G.mechaMuzzleT = Math.max(0, (G.mechaMuzzleT || 0) - dt);
    G.mechaBlueMuzzleT = Math.max(0, (G.mechaBlueMuzzleT || 0) - dt);
    G.bossWaveFlashT = Math.max(0, (G.bossWaveFlashT || 0) - dt);

    // 进度：到外婆家的距离；Boss 出现后先停在 93%，打败它直接点亮全街
    if (!G.bossAlive) G.progress += dt / c.duration;
    // Boss encounter is a dedicated phase: the road timer stops until the children win.
    if (G.bossAlive) G.progress = Math.min(G.progress, c.bossAt);
    if (G.boss && G.bossAlive) {
      var bossRatio = clamp(G.boss.hp / G.boss.maxHp, 0, 1);
      G.bossHpTrail = lerp(Number.isFinite(G.bossHpTrail) ? G.bossHpTrail : 1, bossRatio, Math.min(1, dt * 2.6));
      G.bossHitPulse = Math.max(0, (G.bossHitPulse || 0) - dt);
      G.boss.hitPulseT = Math.max(0, (G.boss.hitPulseT || 0) - dt);
    }
    // Give children a clear, friendly heads-up before the chapter ends.
    if (G.progress >= 0.85 && !G.finishHintShown) {
      G.finishHintShown = true;
      addFloat(210, 250, G.bossAlive ? ch().bossName + '快撑不住啦！再加把劲！' : '前面就是下一站！再坚持一会儿！', '#ffd93b', 21, 2.2);
      sfx.bell();
    }
    if (G.progress >= 1 && !G.bossAlive && !(G.mechaReturnT > 0)) { winRun(); return; }
    if (!G.bossAlive) G.scroll += dt * 150;

    // 章三进度到达 62% 召唤 Boss
    if (c.boss && !G.bossSpawned && G.progress >= c.bossAt) spawnBoss();

    if (G.bossAlive) updateBossEncounter(dt);

    // 键盘（电脑预览）：方向键/WASD 移动，空格自动瞄准最近怪怪
    var keyboard = input.getKeyboardIntent();
    if (keyboard.x || keyboard.y) { bike.tx = clamp(bike.tx + keyboard.x * 340 * dt, 72, 348); bike.ty = clamp(bike.ty + keyboard.y * 340 * dt, 360, 688); }
    if (keyboard.shoot) { var nm = nearestMonster(); if (nm) shootAt(nm.x, nm.y); }

    // 右侧拇指摇杆持续产生方向意图；松开后小车停在当前目标位置。
    var joystick = input.getJoystickIntent();
    if (joystick.x || joystick.y) {
      bike.tx = clamp(bike.tx + joystick.x * 320 * dt, 72, 348);
      bike.ty = clamp(bike.ty + joystick.y * 320 * dt, 360, 688);
    }

    // 小车平滑跟随 + 侧倾
    var px = bike.x, py = bike.y;
    bike.x = lerp(bike.x, bike.tx, Math.min(1, dt * 14));
    bike.y = lerp(bike.y, bike.ty, Math.min(1, dt * 14));
    bike.lean = lerp(bike.lean, clamp((bike.x - px) * 0.10, -0.28, 0.28), Math.min(1, dt * 8));

    // 生成怪怪 / 拾取物 / 井盖
    if (!G.bossAlive && !(G.mechaReturnT > 0)) {
      G.spawnT -= dt;
      if (G.spawnT <= 0) {
        spawnMonster();
        G.spawnT = c.spawn * rand(0.8, 1.2) * (G.runT < 4 ? 1.5 : 1);
      }
    }
    if (!G.bossAlive && Math.random() < dt * 0.16) spawnPickup();
    if (!G.bossAlive && !(G.mechaReturnT > 0) && G.runT > 6 && Math.random() < dt * (G.chapter === 0 ? 0.10 : 0.20)) spawnManhole();

    // 子弹
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      var hit = false;
      var m = CollisionSystem.findBulletTarget(b, monsters);
      if (m) { damageMonster(m, 1); hit = true; }
      if (hit || b.t > b.life || b.x < -20 || b.x > DESIGN_W + 20 || b.y < -30 || b.y > DESIGN_H + 30) {
        if (!hit) burst(b.x, b.y, 2, '#d9c9a3');
        bullets.splice(i, 1);
      }
    }

    // 怪怪
    for (var k = monsters.length - 1; k >= 0; k--) {
      var mo = monsters[k];
      if (G.bossAlive && mo.type !== 'boss') continue;
      mo.t += dt; mo.flash = Math.max(0, mo.flash - dt);
      mo.reactionT = Math.max(0, (mo.reactionT || 0) - dt);
      mo.hitPulseT = Math.max(0, (mo.hitPulseT || 0) - dt);
      if (mo.type === 'boss') {
        mo.shieldHintT = Math.max(0, (mo.shieldHintT || 0) - dt);
        if (!mo.entered) {
          mo.y += mo.vy * dt;
          if (mo.y >= 230) mo.entered = true;
        } else {
          var bossVariant = mo.variant || 0;
          mo.shielded = false;
          if (bossVariant === 0) {
            mo.attackT -= dt;
            if (mo.chargeT > 0) {
              mo.x += mo.chargeDir * 260 * dt;
              mo.chargeT = Math.max(0, mo.chargeT - dt);
            } else {
              mo.x = 210 + Math.sin(mo.t * 1.1) * 54;
              if (mo.attackT <= 0) {
                mo.chargeDir = bike.x >= mo.x ? 1 : -1;
                mo.chargeT = 0.52;
                mo.attackT = 2.45;
                addFloat(210, 326, '捣蛋王冲过来啦！快躲开！', '#ffe28a', 17, 1.1);
              }
            }
            mo.y = 230 + Math.sin(mo.t * 2.1) * 8;
          } else if (bossVariant === 1) {
            mo.x = 210 + Math.sin(mo.t * 2.15) * 128;
            mo.y = 230 + Math.sin(mo.t * 3.2) * 25;
          } else if (bossVariant === 2) {
            mo.x = 210 + Math.sin(mo.t * 0.72) * 66;
            mo.y = 230 + Math.sin(mo.t * 1.4) * 8;
            mo.shielded = (mo.t % 5.2) < 1.7;
          } else if (bossVariant === 3) {
            mo.x = 210 + Math.sin(mo.t * 1.15) * 112;
            mo.y = 230 + Math.sin(mo.t * 2.0) * 12;
            mo.shielded = (mo.t % 5.6) < 2.2;
          } else if (bossVariant === 4) {
            mo.x = 210 + Math.sin(mo.t * 0.95) * 94;
            mo.y = 230 + Math.sin(mo.t * 1.8) * 12;
          } else if (bossVariant === 5) {
            mo.x = 210 + Math.sin(mo.t * (mo.phase2 ? 2.8 : 1.65)) * 118;
            mo.y = 230 + Math.sin(mo.t * 4.1) * 20;
            mo.shielded = (mo.t % (mo.phase2 ? 4.0 : 5.4)) < 1.25;
          } else if (bossVariant === 6) {
            mo.x = 210 + Math.sin(mo.t * (mo.phase2 ? 2.35 : 1.25)) * 124;
            mo.y = 230 + Math.sin(mo.t * 2.7) * (mo.phase2 ? 30 : 16);
            mo.shielded = (mo.t % (mo.phase2 ? 4.2 : 6.0)) < (mo.phase2 ? 1.5 : 1.0);
          } else {
            var finalSpeed = mo.phase3 ? 2.65 : (mo.phase2 ? 1.75 : 0.95);
            mo.x = 210 + Math.sin(mo.t * finalSpeed) * (mo.phase3 ? 128 : 78);
            mo.y = 230 + Math.sin(mo.t * (mo.phase3 ? 3.0 : 1.7)) * (mo.phase3 ? 22 : 9);
          }
        }
        if (!mo.phase2 && GameRules.isBossEnraged(mo.hp, mo.maxHp)) {
          mo.phase2 = true;
          addImpact(mo.x, mo.y, 42, 132, '#ff5a81', 0.7);
          G.shakeT = 0.22;
          addFloat(210, 326, (ch().bossName || 'Boss') + '发怒啦！注意躲避！', '#ff6b81', 23, 1.7);
          sfx.power();
        }
        if ((mo.variant || 0) === 7 && !mo.phase3 && mo.hp <= mo.maxHp * 0.25) {
          mo.phase3 = true;
          addImpact(mo.x, mo.y, 54, 158, '#fff0a8', 0.82);
          burst(mo.x, mo.y, 34, '#ffd45d');
          G.shakeT = Math.max(G.shakeT, 0.28);
          addFloat(210, 326, '熄灯大王最后狂暴！坚持住！', '#fff0a8', 22, 2.0);
          sfx.power();
        }
        G.bossMinionT -= dt;
        if (!G.bossAlive) G.bossMinionT = 999;
        if (false && mo.entered && G.bossMinionT <= 0) {
          spawnMonster();
          var bossVariantForSpawn = mo.variant || 0;
          if (bossVariantForSpawn === 4) G.bossMinionT = mo.phase2 ? rand(1.35, 1.8) : rand(2.1, 2.7);
          else if (bossVariantForSpawn === 7) G.bossMinionT = mo.phase3 ? rand(1.05, 1.4) : (mo.phase2 ? rand(1.6, 2.0) : rand(2.8, 3.4));
          else if (bossVariantForSpawn === 5 || bossVariantForSpawn === 6) G.bossMinionT = mo.phase2 ? rand(1.8, 2.4) : rand(3.0, 3.8);
          else G.bossMinionT = mo.phase2 ? rand(1.9, 2.6) : rand(3.2, 4.2);
        }
      } else {
        mo.y += mo.vy * dt;
        mo.x += Math.sin(mo.t * 2.2 + mo.wob) * (mo.type === 'mosquito' ? 95 : 36) * dt;
        if (mo.type === 'mosquito') mo.x += Math.sin(mo.t * 9 + mo.wob) * 60 * dt;
        mo.x = clamp(mo.x, 55, 365);
      }
      // 撞上小车
      if (CollisionSystem.playerHitsMonster(bike, mo)) {
        if (mo.type !== 'boss') { mo.dead = true; burst(mo.x, mo.y, 10, '#ffb3c8'); }
        hurt('monster');
      }
      if (mo.dead || mo.y > DESIGN_H + 60) monsters.splice(k, 1);
    }

    // 拾取物
    for (var u = pickups.length - 1; u >= 0; u--) {
      var pk = pickups[u]; pk.t += dt; pk.y += pk.vy * dt;
      if (CollisionSystem.playerCollectsPickup(bike, pk)) {
        applyPickup(pk.kind, pk.x, pk.y);
        pickups.splice(u, 1); continue;
      }
      if ((pk.bossExpireT && pk.t >= pk.bossExpireT) || (!pk.bossExpireT && pk.y > DESIGN_H + 40)) pickups.splice(u, 1);
    }

    // Boss 战地图对象冻结，井盖不再更新。
    if (G.bossAlive) return;
    // 井盖怪
    for (var v = manholes.length - 1; v >= 0; v--) {
      var mh = manholes[v]; mh.t += dt; mh.y += mh.vy * dt;
      if (CollisionSystem.playerHitsManhole(bike, mh)) hurt('manhole');
      if (mh.y > DESIGN_H + 50) manholes.splice(v, 1);
    }
  }

  function updateBossEncounter(dt) {
    var boss = G.boss;
    if (!boss || !G.bossAlive) return;
    if (G.bossBombWarningT > 0) {
      G.bossBombWarningT -= dt;
      if (G.bossBombWarningT <= 0) {
        var hitPlayer = BossBattleSystem.bombHitsPlayer(G.bossBombs, bike, 54);
        G.bossBombs.forEach(function (bomb) {
          addImpact(bomb.x, bomb.y, 12, 76, '#ff493f', 0.42); burst(bomb.x, bomb.y, 18, '#ff6b4a');
        });
        if (hitPlayer) hurt('bossBomb');
        G.shakeT = Math.max(G.shakeT, 0.34); tone(95, 0.32, 'sawtooth', 0.18, 42);
        G.bossBombs = []; G.bossBombWarningT = 0;
      }
    } else {
      G.bossBombCycleT -= dt;
      if (G.bossBombCycleT <= 0) {
        G.bossBombCycleT = 3; G.bossBombWarningT = 3;
        G.bossBombs = BossBattleSystem.createBombPositions(Math.random, bike).map(function (bomb) {
          bomb.phase = Math.random() * 6.28; return bomb;
        });
      }
    }
    G.bossFightT = (G.bossFightT || 0) + dt;
    if (G.bossFightT >= 40 && !G.bossDamageBoostShown) {
      G.bossDamageBoostShown = true;
      addFloat(210, 300, '兄弟火力全开！攻击威力提升 5 倍！', '#8ff5ff', 21, 1.8);
      sfx.power();
    }
    var healState = G.bossHealState || (G.bossHealState = BossBattleSystem.createState(boss.maxHp));
    boss.hp = BossBattleSystem.advanceHealing(healState, boss.hp, dt);
    G.bossHealActive = healState.healing;
    G.bossHpTrail = lerp(G.bossHpTrail, clamp(boss.hp / boss.maxHp, 0, 1), Math.min(1, dt * 2.6));
    G.bossPickupT -= dt;
    if (G.bossPickupT <= 0) {
      G.bossPickupT += 5;
      var kinds = ['melon', 'latiao', 'star', 'shield'];
      for (var i = 0; i < 2; i++) {
        var pk = SpawnSystem.createPickup(Math.random);
        pk.kind = kinds[Math.floor(Math.random() * kinds.length)];
        pk.x = 88 + Math.random() * 244; pk.y = 410 + Math.random() * 220;
        pk.vy = 0; pk.t = 0; pk.bossExpireT = 12; pickups.push(pk);
      }
    }
  }

  function drawBossBombWarnings() {
    if (!G.bossBombs || G.bossBombWarningT <= 0) return;
    G.bossBombs.forEach(function (bomb) {
      ctx.save(); ctx.globalAlpha = 0.82 + Math.sin(G.time * 13 + bomb.phase) * 0.16;
      ctx.shadowColor = '#ff302e'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(255,45,45,0.22)'; circle(bomb.x, bomb.y, 35); ctx.fill();
      ctx.strokeStyle = '#ff4a45'; ctx.lineWidth = 4;
      circle(bomb.x, bomb.y, 28 + Math.sin(G.time * 10 + bomb.phase) * 3); ctx.stroke();
      ctx.strokeStyle = '#ffd7cf'; ctx.lineWidth = 2; circle(bomb.x, bomb.y, 16); ctx.stroke();
      text('!', bomb.x, bomb.y, 22, '#fff4e8', 'center', true); ctx.restore();
    });
  }

  function applyPickup(kind, x, y) {
    sfx.pickup(); G.energy = clamp(G.energy + 10, 0, 100);
    if (kind === 'star') { G.score += 25; G.lights += 2; addFloat(x, y - 26, '光！+25', '#ffd93b', 19, 1.0); burst(x, y, 10, '#ffd93b'); }
    else if (kind === 'melon') {
      if (G.hearts < 3) { G.hearts++; addFloat(x, y - 26, '西瓜！+1 颗爱心', '#7dff8a', 20, 1.2); }
      else { G.score += 50; addFloat(x, y - 26, '西瓜真甜！+50', '#7dff8a', 20, 1.2); }
      burst(x, y, 12, '#ff8fa3');
    } else if (kind === 'latiao') {
      G.rapidT = 5; addFloat(x, y - 26, '辣条暴走！点得更快！', '#ff9f43', 20, 1.3); burst(x, y, 12, '#ff9f43');
    } else if (kind === 'shield') {
      G.shieldT = 8; addFloat(x, y - 26, '护盾启动！抵挡一次碰撞！', '#8be9ff', 19, 1.3); burst(x, y, 14, '#8be9ff');
    }
  }

  /* ================= 9. 绘制：背景 ================= */
  function drawChapterLandmark(chapterIndex, idx, y) {
    var left = (idx % 2 === 0);
    var x = left ? 4 : DESIGN_W - 44;
    var style = GameConfig.getChapter(chapterIndex).sceneStyle;
    ctx.save();
    if (style === 'night-market') {
      // 夜市摊棚、彩色棚布与暖色灯笼：只占两侧人行道。
      ctx.fillStyle = 'rgba(35,22,48,0.92)';
      rr(x, y + 22, 36, 54, 4); ctx.fill();
      ctx.fillStyle = '#ff9f43';
      ctx.fillRect(x - 1, y + 18, 38, 8);
      var awning = ['#ff6b81', '#ffd93b', '#4ecdc4', '#a29bfe'];
      for (var ai = 0; ai < 4; ai++) {
        ctx.fillStyle = awning[ai];
        ctx.fillRect(x + ai * 9, y + 18, 9, 9);
      }
      ctx.fillStyle = '#ffe98a';
      rr(x + 8, y + 38, 20, 17, 3); ctx.fill();
      ctx.fillStyle = '#b3541e'; ctx.fillRect(x + 11, y + 42, 14, 3);
      ctx.fillStyle = '#ffcf70'; circle(x + 18, y + 10, 5); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + 18, y + 1); ctx.lineTo(x + 18, y + 5); ctx.stroke();
    } else if (style === 'park') {
      ctx.fillStyle = 'rgba(22,58,52,0.92)'; rr(x, y + 28, 36, 48, 5); ctx.fill();
      ctx.fillStyle = '#4d9b62'; circle(x + 8, y + 22, 13); ctx.fill(); circle(x + 25, y + 19, 14); ctx.fill();
      ctx.strokeStyle = '#f4d28b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8, y + 3); ctx.lineTo(x + 8, y + 30); ctx.moveTo(x + 27, y + 3); ctx.lineTo(x + 27, y + 30); ctx.stroke();
      ctx.strokeStyle = '#ffcf70'; ctx.beginPath(); ctx.moveTo(x + 3, y + 30); ctx.lineTo(x + 13, y + 30); ctx.stroke();
    } else if (style === 'riverside') {
      ctx.fillStyle = 'rgba(19,65,91,0.94)'; rr(x, y + 28, 36, 48, 4); ctx.fill();
      ctx.strokeStyle = '#8bd7e8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 2, y + 40); ctx.lineTo(x + 34, y + 40); ctx.moveTo(x + 5, y + 28); ctx.lineTo(x + 5, y + 58); ctx.moveTo(x + 31, y + 28); ctx.lineTo(x + 31, y + 58); ctx.stroke();
      ctx.fillStyle = '#ffe98a'; circle(x + 18, y + 18, 5); ctx.fill();
    } else if (style === 'old-town') {
      ctx.fillStyle = 'rgba(72,39,58,0.94)'; rr(x, y + 24, 36, 52, 4); ctx.fill();
      ctx.fillStyle = '#d18b62'; rr(x + 7, y + 39, 22, 37, 9); ctx.fill();
      ctx.fillStyle = '#52344d'; rr(x + 12, y + 48, 12, 28, 6); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 3, y + 17); ctx.quadraticCurveTo(x + 18, y + 3, x + 33, y + 17); ctx.stroke();
      ctx.fillStyle = '#ffe98a'; circle(x + 7, y + 18, 3); ctx.fill(); circle(x + 29, y + 18, 3); ctx.fill();
    } else if (style === 'funfair') {
      // 摩天轮、彩灯和旋转木马剪影，形成游乐园专属路边地标。
      ctx.fillStyle = 'rgba(48,34,92,0.94)'; rr(x, y + 28, 36, 48, 5); ctx.fill();
      ctx.strokeStyle = '#ffd45d'; ctx.lineWidth = 2.5; circle(x + 18, y + 19, 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 18, y + 3); ctx.lineTo(x + 18, y + 35); ctx.moveTo(x + 2, y + 19); ctx.lineTo(x + 34, y + 19); ctx.stroke();
      for (var fi = 0; fi < 4; fi++) { ctx.fillStyle = ['#ff6b81', '#4ecdc4', '#fff0a8', '#a29bfe'][fi]; circle(x + 18 + Math.cos(fi * Math.PI / 2) * 16, y + 19 + Math.sin(fi * Math.PI / 2) * 16, 3.5); ctx.fill(); }
    } else if (style === 'firefly-valley') {
      // 山谷树影与漂浮萤火虫，夜色中点点发光。
      ctx.fillStyle = 'rgba(20,67,65,0.95)'; rr(x, y + 29, 36, 47, 5); ctx.fill();
      ctx.fillStyle = '#2f8b68'; circle(x + 8, y + 24, 14); ctx.fill(); circle(x + 27, y + 19, 16); ctx.fill();
      for (var glowIndex = 0; glowIndex < 5; glowIndex++) { ctx.fillStyle = glowIndex % 2 ? '#baff77' : '#fff2a1'; circle(x + 5 + glowIndex * 7, y + 5 + (glowIndex % 2) * 10, 2.8); }
    } else if (style === 'grandma-yard') {
      // 外婆家院墙、木门和西瓜藤，强化终点院落氛围。
      ctx.fillStyle = 'rgba(37,54,54,0.92)';
      rr(x, y + 26, 36, 50, 4); ctx.fill();
      ctx.fillStyle = '#d69b62';
      ctx.fillRect(x + 5, y + 38, 26, 38);
      ctx.fillStyle = '#80543e';
      ctx.fillRect(x + 8, y + 42, 20, 34);
      ctx.strokeStyle = '#f3c98c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 18, y + 43); ctx.lineTo(x + 18, y + 74); ctx.stroke();
      ctx.fillStyle = '#68bd72';
      circle(x + 7, y + 25, 7); ctx.fill();
      circle(x + 17, y + 19, 8); ctx.fill();
      circle(x + 29, y + 25, 7); ctx.fill();
      ctx.fillStyle = '#ff6b81'; circle(x + 17, y + 24, 5); ctx.fill();
      ctx.fillStyle = '#ffe98a'; circle(x + 27, y + 57, 2); ctx.fill();
    } else {
      // 巷子口保留住宅立面，增加门廊、窗户和门口暖灯。
      ctx.fillStyle = 'rgba(35,29,72,0.88)';
      rr(x, y + 22, 36, 54, 4); ctx.fill();
      ctx.fillStyle = '#ffb36b';
      ctx.fillRect(x + 5, y + 18, 26, 5);
      ctx.fillStyle = '#ffe98a';
      rr(x + 7, y + 31, 9, 12, 2); ctx.fill();
      rr(x + 20, y + 31, 9, 12, 2); ctx.fill();
      ctx.fillStyle = '#8f5d75';
      rr(x + 12, y + 52, 13, 24, 3); ctx.fill();
      ctx.fillStyle = '#ffd93b';
      circle(x + 29, y + 51, 3); ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground() {
    var sceneChapter = G.state === ST_MENU ? selectChapter : G.chapter;
    var c = GameConfig.getChapter(sceneChapter);
    var grad = ctx.createLinearGradient(0, 0, 0, DESIGN_H);
    if (G.state === ST_MENU) { grad.addColorStop(0, '#2a2a6e'); grad.addColorStop(0.55, '#232257'); grad.addColorStop(1, '#1b1b42'); }
    else { grad.addColorStop(0, c.bg); grad.addColorStop(1, '#161233'); }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

    // 星星
    for (var i = 0; i < starsBg.length; i++) {
      var s = starsBg[i];
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(G.time * 1.6 + s.p);
      ctx.fillStyle = '#fff6c9';
      circle(s.x, s.y, s.r); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 月亮
    ctx.fillStyle = '#ffeeb0'; circle(368, 52, 21); ctx.fill();
    ctx.fillStyle = c.bg; if (G.state !== ST_MENU) { circle(378, 46, 18); ctx.fill(); }

    // 两侧人行道与房屋（随滚动生成）
    ctx.fillStyle = '#342e66'; ctx.fillRect(0, 0, 48, DESIGN_H); ctx.fillRect(DESIGN_W - 48, 0, 48, DESIGN_H);
    var tileH = 150;
    var startIdx = Math.floor(G.scroll / tileH);
    var off = G.scroll % tileH;
    for (var y = -tileH + off, n = 0; y < DESIGN_H + tileH; y += tileH, n++) {
      var idx = startIdx + n;
      drawHouseSide(idx, y);
      drawChapterLandmark(sceneChapter, idx, y);
    }
    // 路灯：进度越靠后，亮得越多（Boss 战时忽明忽灭）
    var litTotal = Math.floor(G.progress * 42);
    var flicker = (G.bossAlive && Math.sin(G.time * 9) > 0.4) ? 0.35 : 1;
    for (var ly = -75 + (G.scroll % 150), li = startIdx; ly < DESIGN_H + 80; ly += 150, li++) {
      drawLamp(40, ly, li * 2 < litTotal, flicker);
      drawLamp(DESIGN_W - 40, ly + 75, li * 2 + 1 < litTotal, flicker);
    }

    // 马路
    ctx.fillStyle = '#45406e'; ctx.fillRect(48, 0, DESIGN_W - 96, DESIGN_H);
    ctx.fillStyle = '#524c82'; ctx.fillRect(48, 0, 7, DESIGN_H); ctx.fillRect(DESIGN_W - 55, 0, 7, DESIGN_H);
    // 车道虚线
    ctx.fillStyle = 'rgba(255,233,138,0.75)';
    var dashOff = G.scroll % 74;
    for (var dy = -74 + dashOff; dy < DESIGN_H; dy += 74) {
      ctx.fillRect(141, dy, 6, 40); ctx.fillRect(273, dy, 6, 40);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(52, 0, 3, DESIGN_H); ctx.fillRect(DESIGN_W - 55, 0, 3, DESIGN_H);
  }
  function drawHouseSide(idx, y) {
    var side = (idx % 2 === 0) ? 0 : 1;
    var x = side === 0 ? 2 : DESIGN_W - 40;
    var h = 78 + ((idx * 37) % 26);
    var roofCols = ['#ff8fa3', '#4ecdc4', '#ffd93b', '#a29bfe', '#ff9f43'];
    ctx.fillStyle = 'rgba(20,16,52,0.55)';
    rr(x, y, 38, h, 6); ctx.fill();
    ctx.fillStyle = roofCols[Math.abs(idx) % roofCols.length];
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 14); ctx.lineTo(x + 19, y - 6); ctx.lineTo(x + 40, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = (idx % 3 === 0) ? '#ffe98a' : 'rgba(255,233,138,0.35)';
    ctx.fillRect(x + 12, y + 26, 12, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x + 12, y + 50, 12, 20);
  }
  function drawLamp(x, y, lit, flicker) {
    ctx.strokeStyle = '#8f8ac9'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.lineTo(x, y + 4); ctx.stroke();
    if (lit) {
      var g = ctx.createRadialGradient(x, y, 2, x, y, 26);
      g.addColorStop(0, 'rgba(255,217,59,' + (0.85 * flicker) + ')');
      g.addColorStop(1, 'rgba(255,217,59,0)');
      ctx.fillStyle = g; circle(x, y, 26); ctx.fill();
      ctx.fillStyle = '#ffd93b';
    } else ctx.fillStyle = '#6f6aa8';
    circle(x, y, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; circle(x - 2, y - 2, 2.2); ctx.fill();
  }

  /* ================= 10. 绘制：小车与兄弟 ================= */
  function drawBike(x, y, sc) {
    sc = sc || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(bike.lean);
    var pose = GameAnimation.bikePose(G.time, bike.pedal, bike.shotT, G.invT, bike.lean, G.state === ST_WIN);
    var flashing = (G.state === ST_PLAY && pose.damageFlash);
    if (flashing) ctx.globalAlpha = 0.45;
    var bodyCol = BIKE_COLORS[S.bikeColor];

    // 护盾环绕小车，持续时间内提供一次碰撞保护
    if (G.shieldT > 0) {
      ctx.save(); ctx.globalAlpha = 0.62 + Math.sin(G.time * 9) * 0.16;
      ctx.strokeStyle = '#70e6ff'; ctx.lineWidth = 4;
      ctx.shadowColor = '#55dfff'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(0, -6, 48, 70, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // 地面影子
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ellipse(0, 46, 42, 10); ctx.fill();

    // 车轮（后大前小，追踪视角）
    drawWheel(0, 34, 21, pose.wheelRotation);
    drawWheel(0, -48, 15, pose.wheelRotation);

    // 车架
    ctx.strokeStyle = bodyCol; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -18); ctx.lineTo(-20, -38); ctx.moveTo(0, -18); ctx.lineTo(20, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, -40); ctx.lineTo(24, -40); ctx.stroke(); // 车把
    ctx.fillStyle = '#333'; circle(-24, -40, 4.5); ctx.fill(); circle(24, -40, 4.5); ctx.fill();

    // 蹬腿动画
    var lp = pose.pedalLeft, rp = pose.pedalRight;
    ctx.strokeStyle = '#3b4a8a'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-11, -16); ctx.lineTo(-19, 2 + lp * 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -16); ctx.lineTo(19, 2 + rp * 7); ctx.stroke();
    ctx.fillStyle = '#fff'; ellipse(-19, 4 + lp * 7, 7, 4); ctx.fill(); ellipse(19, 4 + rp * 7, 7, 4); ctx.fill();

    // 骑手上身随踏频轻微起伏，射击动作由独立 pose 驱动。
    ctx.save(); ctx.translate(0, pose.riderBob - pose.victoryBounce); ctx.rotate(pose.riderTilt);
    // 哥哥（阿瑞，前排）：橙色上衣 + 红色头盔
    ctx.fillStyle = '#ff8c42'; rr(-17, -34, 34, 30, 11); ctx.fill();
    ctx.strokeStyle = '#fff1d5'; ctx.lineWidth = 3; rr(-17, -34, 34, 30, 11); ctx.stroke();
    ctx.strokeStyle = '#ff8c42'; ctx.lineWidth = 7;
    var armRaise = pose.armRaise;
    ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(-23, -38 - armRaise); ctx.moveTo(14, -26); ctx.lineTo(23, -38 - armRaise); ctx.stroke(); // 骑行时扶把，通关时举手欢呼
    ctx.fillStyle = '#ffd9b3'; circle(0, -44, 13); ctx.fill();
    ctx.strokeStyle = '#fff1d5'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.arc(0, -44, 13, 0, Math.PI * 2); ctx.stroke(); // 清晰脸部轮廓
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, -46, 13.5, Math.PI, 0); ctx.fill(); // 头盔
    ctx.fillRect(-14, -47, 28, 3.5);
    ctx.fillStyle = '#fff'; ctx.fillRect(-3, -50, 6, 4); // 头盔灯条

    // 弟弟（小霖，后座）：绿色上衣 + 黄色反戴帽，手持弹弓
    ctx.fillStyle = '#37c978'; rr(-16, 2, 32, 26, 10); ctx.fill();
    ctx.strokeStyle = '#eaffdf'; ctx.lineWidth = 3; rr(-16, 2, 32, 26, 10); ctx.stroke();
    ctx.fillStyle = '#ffd9b3'; circle(0, -6, 14.5); ctx.fill();
    ctx.strokeStyle = '#fff1d5'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.arc(0, -6, 14.5, 0, Math.PI * 2); ctx.stroke(); // 加强脸部轮廓
    ctx.fillStyle = '#ffd93b'; ctx.beginPath(); ctx.arc(0, -9, 15, Math.PI, 0); ctx.fill(); // 黄帽
    ctx.fillRect(-16, -10, 32, 4);
    ctx.fillRect(-4, -3, 8, 10); // 帽檐反戴到脑后
    // 眼睛（回头看镜头，眨眼卖萌）
    var blink = pose.blink;
    ctx.fillStyle = '#2b2b3a';
    if (blink) { ctx.fillRect(-8, -8, 5, 2); ctx.fillRect(4, -8, 5, 2); }
    else { circle(-5.5, -7, 2.4); ctx.fill(); circle(5.5, -7, 2.4); ctx.fill(); }
    ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -4, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); // 微笑
    ctx.fillStyle = 'rgba(255,143,163,0.65)'; circle(-10, -3, 3.2); ctx.fill(); circle(10, -3, 3.2); ctx.fill();
    // 通关时弟弟也举起空闲的手，与哥哥一起欢呼。
    if (armRaise > 0) {
      ctx.strokeStyle = '#37c978'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11, 12); ctx.lineTo(-22, -2 - armRaise); ctx.stroke();
      ctx.fillStyle = '#ffd9b3'; circle(-22, -2 - armRaise, 4); ctx.fill();
    }
    // 弹弓：弟弟拉弦瞄准，松弦后出现短促星光；只改变绘制姿势。
    var slingX = 27 - pose.slingPull;
    var slingY = -4 + pose.slingAimDip - armRaise * 0.45;
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(14, 10); ctx.lineTo(slingX, slingY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(27, -4); ctx.lineTo(21, -16); ctx.moveTo(27, -4); ctx.lineTo(34, -14); ctx.stroke();
    ctx.strokeStyle = '#f7d9a2'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(21, -16); ctx.lineTo(slingX, slingY); ctx.lineTo(34, -14); ctx.stroke();
    ctx.fillStyle = '#d7b47a'; circle(slingX, slingY, 3); ctx.fill();
    if (pose.shotSpark > 0.01) {
      ctx.globalAlpha = pose.shotSpark;
      ctx.fillStyle = '#fff2a8'; circle(39, -19, 3 + pose.shotSpark * 3); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(35, -19); ctx.lineTo(43, -19); ctx.moveTo(39, -23); ctx.lineTo(39, -15); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // 飘动的小围巾（速度感）
    ctx.fillStyle = '#ff5a4e';
    var wave = pose.scarfWave;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-24 - pose.scarfTrail, 10 + wave); ctx.lineTo(-9, 14); ctx.closePath(); ctx.fill();
    ctx.restore(); // rider pose

    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawMechaDino(x, y, side, bodyColor, armorColor) {
    var firing = side === 0 ? (G.mechaBlueMuzzleT || 0) : (G.mechaMuzzleT > 0 && G.mechaMuzzleSide === side ? G.mechaMuzzleT : 0);
    var pose = MechaDinoSystem.pose(G.time, firing, G.mechaTransformT, G.mechaReturnT);
    // Boss battle silhouettes are deliberately larger than the normal riding team.
    var sc = (side === 0 ? 1.16 : 1.22) * pose.scale;
    ctx.save();
    ctx.translate(x, y + pose.bob + pose.recoil * 0.55);
    ctx.scale(sc, sc);
    if (G.invT > 0 && G.state === ST_PLAY) ctx.globalAlpha = 0.55 + Math.sin(G.time * 38) * 0.25;

    var dark = '#17243d';
    var metal = side === 0 ? '#6fe1df' : '#ffd18a';
    var highlight = side === 0 ? '#b8ffff' : '#fff0bd';
    var shade = side === 0 ? '#15517b' : '#963d28';

    // Ground shadow and the older brother's heavy mechanical ankylosaur mace tail.
    ctx.fillStyle = 'rgba(0,0,0,0.34)'; ellipse(0, 54, 42, 10); ctx.fill();
    ctx.strokeStyle = bodyColor; ctx.lineWidth = side === 0 ? 19 : 13; ctx.lineCap = 'round';
    ctx.beginPath();
    if (side === 0) {
      // Swing the mace only during the short click-triggered attack window.
      var tailAlpha = G.bossWaveFlashT > 0 ? Math.min(1, G.bossWaveFlashT / 0.34) : 0;
      var tailSwing = -0.92 * Math.sin((1 - tailAlpha) * Math.PI);
      ctx.save();
      ctx.translate(-20, 20);
      ctx.rotate(tailSwing);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-28, 14, -37, 29);
      ctx.stroke();
      ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(-38, 19); ctx.lineTo(-58, 9);
      ctx.lineTo(-71, 20); ctx.lineTo(-62, 37); ctx.lineTo(-42, 38); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = highlight; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = metal;
      for (var spike = 0; spike < 4; spike++) {
        ctx.beginPath(); ctx.moveTo(-63 + spike * 6, 17 + (spike % 2) * 3);
        ctx.lineTo(-67 + spike * 6, 5 + (spike % 2) * 3);
        ctx.lineTo(-55 + spike * 6, 14 + (spike % 2) * 3); ctx.closePath(); ctx.fill();
      }
      if (tailAlpha > 0.05) {
        ctx.globalAlpha *= tailAlpha;
        ctx.strokeStyle = '#c9faff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(-38, 20, 35, -0.85, 0.65); ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.moveTo(12, 22); ctx.quadraticCurveTo(38, 37, 48, 49); ctx.stroke();
      ctx.fillStyle = armorColor; circle(49, 49, 6); ctx.fill();
    }

    // Four short armored legs with articulated joints and bright toe caps.
    for (var leg = 0; leg < 4; leg++) {
      var lx = (leg % 2 === 0 ? -1 : 1) * (leg < 2 ? 19 : 12);
      var ly = leg < 2 ? 18 : 31;
      ctx.fillStyle = dark; rr(lx - 7, ly, 15, 25, 6); ctx.fill();
      ctx.fillStyle = armorColor; rr(lx - 9, ly + 16, 19, 10, 4); ctx.fill();
      ctx.strokeStyle = highlight; ctx.lineWidth = 1.5; rr(lx - 9, ly + 16, 19, 10, 4); ctx.stroke();
      ctx.fillStyle = dark;
      for (var claw = 0; claw < 3; claw++) {
        circle(lx - 5 + claw * 5, ly + 25, 2); ctx.fill();
      }
    }

    // Heavy torso, layered chest plates and exposed mechanical seams.
    var torsoGrad = ctx.createLinearGradient(-32, -5, 30, 42);
    torsoGrad.addColorStop(0, highlight); torsoGrad.addColorStop(0.28, bodyColor);
    torsoGrad.addColorStop(1, shade);
    ctx.fillStyle = torsoGrad; ellipse(0, 12, side === 0 ? 36 : 29, side === 0 ? 36 : 34); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 4; ellipse(0, 12, side === 0 ? 36 : 29, side === 0 ? 36 : 34); ctx.stroke();
    ctx.fillStyle = armorColor;
    if (side === 0) {
      //哥哥甲龙：厚重背甲与成排骨板，轮廓宽而低。
      for (var plate = 0; plate < 5; plate++) {
        var px = -28 + plate * 14;
        ctx.beginPath(); ctx.moveTo(px - 7, -14); ctx.lineTo(px - 5, -29);
        ctx.lineTo(px + 1, -36); ctx.lineTo(px + 8, -18); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = highlight; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.34)'; ctx.fillRect(px - 1, -25, 3, 8);
        ctx.fillStyle = armorColor;
      }
      rr(-27, 0, 54, 27, 12); ctx.fill();
      ctx.strokeStyle = highlight; ctx.lineWidth = 2.5; rr(-27, 0, 54, 27, 12); ctx.stroke();
      for (var rivet = 0; rivet < 4; rivet++) {
        ctx.fillStyle = '#eaffff'; circle(-18 + rivet * 12, 8, 2.2); ctx.fill();
      }
    } else {
      // 弟弟霸王龙：胸甲更高，肩部有外扩动力装甲。
      rr(-22, -7, 44, 43, 13); ctx.fill();
      ctx.strokeStyle = highlight; ctx.lineWidth = 2.5; rr(-22, -7, 44, 43, 13); ctx.stroke();
      ctx.fillStyle = shade;
      ctx.beginPath(); ctx.moveTo(-25, -9); ctx.lineTo(-39, 2); ctx.lineTo(-28, 17); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(25, -9); ctx.lineTo(39, 2); ctx.lineTo(28, 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff1b8'; rr(-7, 3, 14, 19, 5); ctx.fill();
      ctx.fillStyle = '#ff9b36'; circle(0, 12, 5); ctx.fill();
      ctx.fillStyle = '#fff6cb'; circle(-1.5, 10, 1.8); ctx.fill();
    }

    // Shoulder pistons, small arms and visible circular joints.
    ctx.strokeStyle = dark; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -5); ctx.lineTo(-34, 8); ctx.moveTo(22, -5); ctx.lineTo(34, 8); ctx.stroke();
    ctx.fillStyle = armorColor; circle(-34, 8, 8); ctx.fill(); circle(34, 8, 8); ctx.fill();
    ctx.strokeStyle = highlight; ctx.lineWidth = 2; circle(-34, 8, 5); ctx.stroke(); circle(34, 8, 5); ctx.stroke();

    // Neck and armored head. The younger T-rex has a larger jaw and forward brow.
    ctx.fillStyle = bodyColor; rr(-17, -43, 34, 35, 12); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 4; rr(-17, -43, 34, 35, 12); ctx.stroke();
    ctx.fillStyle = armorColor;
    rr(-20, -49, 40, 15, 7); ctx.fill();
    ctx.strokeStyle = highlight; ctx.lineWidth = 2; rr(-20, -49, 40, 15, 7); ctx.stroke();

    if (side === 0) {
      // 甲龙头部：宽阔护额、侧颊护甲和短钝吻。
      ctx.fillStyle = bodyColor; ellipse(0, -48, 27, 21); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 4; ellipse(0, -48, 27, 21); ctx.stroke();
      ctx.fillStyle = armorColor; rr(-25, -61, 50, 14, 7); ctx.fill();
      ctx.strokeStyle = highlight; ctx.lineWidth = 2; rr(-25, -61, 50, 14, 7); ctx.stroke();
      ctx.fillStyle = '#eaffff'; ellipse(-12, -48, 5, 6); ctx.fill(); ellipse(12, -48, 5, 6); ctx.fill();
      ctx.fillStyle = dark; circle(-11, -47, 2.3); ctx.fill(); circle(11, -47, 2.3); ctx.fill();
      ctx.fillStyle = shade; rr(-24, -38, 15, 12, 5); ctx.fill(); rr(9, -38, 15, 12, 5); ctx.fill();
      ctx.fillStyle = '#26314a'; ellipse(0, -29, 14, 5); ctx.fill();
      ctx.fillStyle = '#fff1cf'; circle(-7, -30, 1.8); ctx.fill(); circle(7, -30, 1.8); ctx.fill();
    } else {
      // 霸王龙：更高的头冠、发光眼罩和可张开的巨型机械下颚。
      ctx.fillStyle = bodyColor; ellipse(0, -54, 29, 25); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 4; ellipse(0, -54, 29, 25); ctx.stroke();
      ctx.fillStyle = armorColor;
      ctx.beginPath(); ctx.moveTo(-22, -69); ctx.lineTo(-13, -83); ctx.lineTo(-3, -68); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(22, -69); ctx.lineTo(13, -83); ctx.lineTo(3, -68); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = highlight; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff1bd'; ellipse(-12, -57, 8, 8); ctx.fill(); ellipse(12, -57, 8, 8); ctx.fill();
      ctx.fillStyle = '#18223b'; circle(-10, -56, 3.5); ctx.fill(); circle(10, -56, 3.5); ctx.fill();
      ctx.fillStyle = '#ffffff'; circle(-11, -58, 1.5); ctx.fill(); circle(9, -58, 1.5); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-21, -67); ctx.lineTo(-7, -69); ctx.moveTo(21, -67); ctx.lineTo(7, -69); ctx.stroke();

      var jaw = pose.jawOpen;
      ctx.fillStyle = '#291b2b'; ellipse(0, -39, 21, 7 + jaw * 13); ctx.fill();
      ctx.fillStyle = '#fff7d9';
      for (var tooth = 0; tooth < 6; tooth++) {
        var tx = -17 + tooth * 6.8;
        ctx.beginPath(); ctx.moveTo(tx, -44); ctx.lineTo(tx + 4, -44);
        ctx.lineTo(tx + 2, -37 + jaw * 8); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = shade; ctx.beginPath();
      ctx.moveTo(-21, -40); ctx.quadraticCurveTo(0, -29 + jaw * 17, 21, -40);
      ctx.quadraticCurveTo(18, -24 + jaw * 19, 0, -23 + jaw * 19);
      ctx.quadraticCurveTo(-18, -24 + jaw * 19, -21, -40); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#ff9c9e'; ellipse(0, -25 + jaw * 17, 7, 3); ctx.fill();
      ctx.fillStyle = '#202844'; circle(-7, -41, 2.2); ctx.fill(); circle(7, -41, 2.2); ctx.fill();
      // Energy reactor vents along the neck.
      ctx.fillStyle = '#ffdf8a';
      for (var vent = 0; vent < 3; vent++) {
        rr(-10 + vent * 7, -18, 4, 9, 2); ctx.fill();
      }
    }

    // Metal panel seams, bolts and glowing status lamps sell the engineered look.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-18, 24); ctx.lineTo(-9, 31); ctx.lineTo(0, 24);
    ctx.lineTo(9, 31); ctx.lineTo(18, 24); ctx.stroke();
    ctx.fillStyle = side === 0 ? '#8ffff2' : '#ffb347';
    circle(-25, 5, 3); ctx.fill(); circle(25, 5, 3); ctx.fill();
    ctx.fillStyle = '#ffffff'; circle(-26, 4, 1); ctx.fill(); circle(24, 4, 1); ctx.fill();

    if (side === 1) {
      // Heavy twin-pod dorsal flame cannon. It rotates with the aiming vector.
      var cannonAngle = Number.isFinite(G.mechaCannonAngle) ? G.mechaCannonAngle : -Math.PI / 2;
      ctx.save();
      ctx.translate(0, -28);
      ctx.rotate(cannonAngle + Math.PI / 2);
      // Reinforced rotating turret and hydraulic mount.
      ctx.fillStyle = '#26314a'; rr(-25, -2, 50, 25, 8); ctx.fill();
      ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2.5; rr(-25, -2, 50, 25, 8); ctx.stroke();
      ctx.fillStyle = '#52617a'; rr(-8, 8, 16, 14, 4); ctx.fill();
      ctx.fillStyle = '#ffb347'; circle(0, 13, 4); ctx.fill();
      // Twin energy magazines on either side of the barrel.
      for (var pod = -1; pod <= 1; pod += 2) {
        ctx.fillStyle = '#8d3c2d'; rr(pod * 18 - 7, -12, 14, 29, 5); ctx.fill();
        ctx.strokeStyle = '#ffd18a'; ctx.lineWidth = 2; rr(pod * 18 - 7, -12, 14, 29, 5); ctx.stroke();
        ctx.fillStyle = '#ff9a36'; rr(pod * 18 - 4, -8, 8, 18, 3); ctx.fill();
        ctx.fillStyle = '#fff0b5'; circle(pod * 18, -4, 2.5); ctx.fill();
      }
      // Oversized barrel with a glowing muzzle ring.
      ctx.fillStyle = '#27334d'; rr(-9, -48, 18, 43, 6); ctx.fill();
      ctx.strokeStyle = '#ffdf9b'; ctx.lineWidth = 2.5; rr(-9, -48, 18, 43, 6); ctx.stroke();
      ctx.fillStyle = '#a94b2e'; rr(-6, -43, 12, 30, 4); ctx.fill();
      ctx.fillStyle = '#fff0b5'; rr(-11, -53, 22, 9, 4); ctx.fill();
      ctx.strokeStyle = '#ff9b35'; ctx.lineWidth = 3; rr(-11, -53, 22, 9, 4); ctx.stroke();
      ctx.fillStyle = '#fffbe0'; circle(0, -48, 3.5); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawMechaBrothers() {
    // Older brother: broad armored ankylosaurus with a mace tail.
    drawMechaDino(bike.x - 48, bike.y - 1, 0, '#38b9c7', '#176f9d');
    // Younger brother: taller T-rex with the fire-breath weapon.
    drawMechaDino(bike.x + 48, bike.y - 5, 1, '#f58a36', '#b84c2c');
    if (G.mechaTransformT > 0) {
      var alpha = Math.min(0.8, G.mechaTransformT / 1.25);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#a5f7ff'; ctx.lineWidth = 4;
      circle(bike.x - 48, bike.y - 1, 72 + (1.25 - G.mechaTransformT) * 18); ctx.stroke();
      ctx.strokeStyle = '#ffd77a'; circle(bike.x + 48, bike.y - 5, 76 + (1.25 - G.mechaTransformT) * 18); ctx.stroke();
      drawStar(bike.x, bike.y - 86, 17 + alpha * 5, G.time * 4, '#fff7bb');
      ctx.restore();
    }
  }

  function drawAnkylosaurMuzzleFlash() {
    if (!(G.mechaBlueMuzzleT > 0) || !G.bossAlive) return;
    var origin = MechaDinoSystem.mouthPosition(bike.x, bike.y - 1, 0);
    var alpha = Math.min(1, G.mechaBlueMuzzleT / 0.22);
    ctx.save(); ctx.globalAlpha = alpha;
    var glow = ctx.createRadialGradient(origin.x, origin.y, 2, origin.x, origin.y, 30);
    glow.addColorStop(0, 'rgba(230,255,255,0.98)');
    glow.addColorStop(0.35, 'rgba(73,220,255,0.72)');
    glow.addColorStop(1, 'rgba(30,145,255,0)');
    ctx.fillStyle = glow; circle(origin.x, origin.y, 30); ctx.fill();
    ctx.strokeStyle = '#d9ffff'; ctx.lineWidth = 3;
    circle(origin.x, origin.y, 8 + (1 - alpha) * 8); ctx.stroke();
    for (var spark = 0; spark < 6; spark++) {
      var angle = G.time * 9 + spark * Math.PI / 3;
      ctx.fillStyle = spark % 2 ? '#58dfff' : '#efffff';
      circle(origin.x + Math.cos(angle) * 15, origin.y + Math.sin(angle) * 11, 2.5); ctx.fill();
    }
    ctx.restore();
  }

  function drawMechaMuzzleFlash() {
    if (!(G.mechaMuzzleT > 0) || !G.bossAlive) return;
    var origin = MechaDinoSystem.backCannonPosition(
      bike.x + 48, bike.y - 5,
      Number.isFinite(G.mechaCannonAngle) ? G.mechaCannonAngle : -Math.PI / 2,
      G.time, G.mechaMuzzleT, G.mechaTransformT, G.mechaReturnT
    );
    var alpha = Math.min(1, G.mechaMuzzleT / 0.22);
    ctx.save(); ctx.globalAlpha = alpha;
    var glow = ctx.createRadialGradient(origin.x, origin.y, 2, origin.x, origin.y, 38);
    glow.addColorStop(0, 'rgba(255,250,190,0.95)');
    glow.addColorStop(0.35, 'rgba(255,139,42,0.58)');
    glow.addColorStop(1, 'rgba(255,60,20,0)');
    ctx.fillStyle = glow; circle(origin.x, origin.y, 38); ctx.fill();
    ctx.strokeStyle = '#fff8c7'; ctx.lineWidth = 3;
    circle(origin.x, origin.y, 12 + (1 - alpha) * 10); ctx.stroke();
    for (var spark = 0; spark < 7; spark++) {
      var angle = G.time * 8 + spark * Math.PI * 2 / 7;
      ctx.fillStyle = spark % 2 ? '#ff9b35' : '#fff4b1';
      circle(origin.x + Math.cos(angle) * (15 + (1 - alpha) * 8),
        origin.y + Math.sin(angle) * (10 + (1 - alpha) * 6), 2.5 + alpha * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawWheel(x, y, r, rotation) {
    ctx.fillStyle = '#23223a'; circle(x, y, r); ctx.fill();
    ctx.fillStyle = '#45406e'; circle(x, y, r - 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    var a0 = rotation || 0;
    for (var i = 0; i < 3; i++) {
      var a = a0 + i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * (r - 6), y - Math.sin(a) * (r - 6));
      ctx.lineTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); ctx.stroke();
    }
    ctx.fillStyle = '#ffd93b'; circle(x, y, 3.2); ctx.fill();
  }

  /* ================= 11. 绘制：怪怪 / 道具 ================= */
  function drawMonster(m) {
    var pose = GameMonsterAnimation.monsterPose(m.t, m.wob, m.type, !!m.phase2, m.reactionT);
    ctx.save(); ctx.translate(m.x, m.y + pose.bob);
    var squash = pose.bodyScaleX;
    ctx.scale(squash, 2 - squash > 1.12 ? 1.12 : 2 - squash);
    // 影子
    ctx.restore();
    ctx.save(); ctx.translate(m.x, m.y + pose.bob + pose.hitBob); ctx.rotate(pose.hitTilt);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(0, m.r * 0.9, m.r * 0.8, 6); ctx.fill();
    ctx.scale(squash, pose.bodyScaleY);
    if (m.type === 'boss' && m.hitPulseT > 0) {
      var hitPulse = Math.sin((m.hitPulseT / 0.24) * Math.PI);
      ctx.scale(1 + hitPulse * 0.16, 1 - hitPulse * 0.12);
    }

    if (m.type === 'gulu' && drawLoadedSprite('monsterGuluSheet', pose.spriteFrame, 4, -m.r * 1.35, -m.r * 1.35, m.r * 2.7, m.r * 2.7)) {
      // Animated SVG sprite sheet is the primary art; keep static and Canvas fallbacks.
    } else if (m.type === 'gulu' && drawLoadedAsset('monsterGulu', -m.r * 1.35, -m.r * 1.35, m.r * 2.7, m.r * 2.7)) {
      // Static vector fallback for platforms that cannot decode the sprite sheet.
    } else if (m.type === 'gulu') drawGulu(m);
    else if (m.type === 'mosquito' && drawLoadedSprite('monsterMosquitoSheet', pose.mosquitoWingFrame, 4, -m.r * 1.65, -m.r * 1.65, m.r * 3.3, m.r * 3.3)) {
      // Dedicated four-frame mosquito art animates the wings; keep Canvas fallback below.
    } else if (m.type === 'mosquito') drawMosquito(m, pose);
    else if (m.type === 'homework' && drawLoadedAsset('monsterHomework', -m.r * 1.45, -m.r * 1.45, m.r * 2.9, m.r * 2.9)) {
      // The illustrated homework monster is optional; keep the animated Canvas fallback.
    } else if (m.type === 'homework') drawHomework(m);
    else drawBoss(m, pose);

    if (m.flash > 0) { ctx.globalAlpha = Math.min(1, m.flash * 6); ctx.fillStyle = '#fff'; circle(0, 0, m.r + 3); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();

    // 血量小点（2 血怪 / Boss 显示在血条上）
    if (m.type === 'homework' && m.hp < m.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(m.x - 22, m.y - m.r - 16, 44, 8, 4); ctx.fill();
      ctx.fillStyle = '#ff5a4e'; rr(m.x - 20, m.y - m.r - 14, 40 * (m.hp / m.maxHp), 4, 2); ctx.fill();
    }
  }
  function drawGulu(m) {
    var cols = ['#9b7ede', '#6fc98f', '#6fb7de', '#f28bb4'];
    var body = cols[Math.floor(m.seed) % cols.length];
    // 小脚
    ctx.fillStyle = '#574b8e';
    ellipse(-m.r * 0.45, m.r * 0.92, 8, 5 + Math.max(0, Math.sin(m.t * 9)) * 3); ctx.fill();
    ellipse(m.r * 0.45, m.r * 0.92, 8, 5 + Math.max(0, Math.sin(m.t * 9 + Math.PI)) * 3); ctx.fill();
    // 身体
    ctx.fillStyle = body; circle(0, 0, m.r); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; circle(-m.r * 0.3, -m.r * 0.35, m.r * 0.34); ctx.fill();
    // 犄角
    ctx.fillStyle = '#ffd93b';
    ctx.beginPath(); ctx.moveTo(-m.r * 0.55, -m.r * 0.75); ctx.lineTo(-m.r * 0.8, -m.r * 1.1); ctx.lineTo(-m.r * 0.25, -m.r * 0.88); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(m.r * 0.55, -m.r * 0.75); ctx.lineTo(m.r * 0.8, -m.r * 1.1); ctx.lineTo(m.r * 0.25, -m.r * 0.88); ctx.closePath(); ctx.fill();
    // 偷来的小灯泡
    ctx.strokeStyle = '#574b8e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(m.r * 0.72, -m.r * 0.5); ctx.quadraticCurveTo(m.r * 1.05, -m.r * 0.3, m.r * 0.95, -m.r * 0.62); ctx.stroke();
    ctx.fillStyle = '#ffd93b'; circle(m.r * 0.95, -m.r * 0.68, 6.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,59,0.35)'; circle(m.r * 0.95, -m.r * 0.68, 11); ctx.fill();
    // 大眼睛
    ctx.fillStyle = '#fff'; circle(-10, -4, 8.5); ctx.fill(); circle(10, -4, 8.5); ctx.fill();
    ctx.fillStyle = '#2b2b3a'; circle(-9, -1, 4); ctx.fill(); circle(9, -1, 4); ctx.fill();
    ctx.fillStyle = '#fff'; circle(-7.6, -2.6, 1.4); ctx.fill(); circle(10.4, -2.6, 1.4); ctx.fill();
    // 小嘴（得意地笑）
    ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 6, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,143,163,0.7)'; circle(-19, 4, 4.5); ctx.fill(); circle(19, 4, 4.5); ctx.fill();
  }
  function drawMosquito(m, pose) {
    var flap = pose ? pose.wingFlap : Math.sin(m.t * 32) * 0.8;
    ctx.save(); ctx.rotate(Math.sin(m.t * 3 + m.wob) * 0.25);
    // 翅膀
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ellipse(-14, -10 - flap * 5, 13, 6); ctx.fill();
    ellipse(14, -10 + flap * 5, 13, 6); ctx.fill();
    // 身体
    ctx.fillStyle = '#7a6fd0'; ellipse(0, 0, 17, 13); ctx.fill();
    ctx.fillStyle = '#a89be8'; ellipse(0, 2, 12, 8); ctx.fill();
    // 条纹
    ctx.strokeStyle = '#574b8e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-4, -10); ctx.lineTo(-4, 10); ctx.moveTo(4, -11); ctx.lineTo(4, 11); ctx.stroke();
    // 头 + 大眼睛 + 针嘴
    ctx.fillStyle = '#8f83e0'; circle(0, 12, 9); ctx.fill();
    ctx.fillStyle = '#fff'; circle(-4, 13, 4.2); ctx.fill(); circle(4, 13, 4.2); ctx.fill();
    ctx.fillStyle = '#2b2b3a'; circle(-4, 14.5, 2.1); ctx.fill(); circle(4, 14.5, 2.1); ctx.fill();
    ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, 30); ctx.stroke();
    // 小腿
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-14, 18); ctx.moveTo(8, 8); ctx.lineTo(14, 18); ctx.stroke();
    ctx.restore();
    text('嗡嗡', 0, -24, 12, '#cfc8ff', 'center', false);
  }
  function drawHomework(m) {
    // 小脚
    ctx.fillStyle = '#31406e';
    ellipse(-16, 34, 8, 5); ctx.fill(); ellipse(16, 34, 8, 5); ctx.fill();
    // 本子身体
    ctx.fillStyle = '#4e7dd9'; rr(-28, -32, 56, 64, 8); ctx.fill();
    ctx.fillStyle = '#eef3ff'; rr(-21, -25, 42, 50, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(78,125,217,0.5)'; ctx.lineWidth = 1.6;
    for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-15, -8 + i * 12); ctx.lineTo(15, -8 + i * 12); ctx.stroke(); }
    // 装订圈
    ctx.fillStyle = '#31406e';
    for (var j = 0; j < 4; j++) { circle(0, -28 + j * 17, 3.4); ctx.fill(); }
    // 眼睛（嘴硬脸）
    ctx.fillStyle = '#fff'; circle(-10, -16, 6.4); ctx.fill(); circle(10, -16, 6.4); ctx.fill();
    ctx.fillStyle = '#2b2b3a'; circle(-9, -13.5, 3); ctx.fill(); circle(9, -13.5, 3); ctx.fill();
    ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(-5, -21); ctx.moveTo(14, -24); ctx.lineTo(5, -21); ctx.stroke(); // 斗眉
    ctx.beginPath(); ctx.moveTo(-5, 16); ctx.lineTo(5, 16); ctx.stroke(); // 撇嘴
    // 抱着的铅笔
    ctx.save(); ctx.rotate(0.5); ctx.fillStyle = '#ffb020'; ctx.fillRect(22, -18, 7, 34); ctx.fillStyle = '#ffd9b3'; ctx.fillRect(22, -25, 7, 8); ctx.restore();
    text('作业', 0, -2, 13, '#4e7dd9', 'center', true);
  }
  function drawBoss(m, pose) {
    // 每次命中短暂点亮整只 Boss，即使使用 SVG 资源也保留这层冲击光。
    if (m.hitPulseT > 0) {
      var pulse = Math.sin((m.hitPulseT / 0.24) * Math.PI);
      var glow = ctx.createRadialGradient(0, -8, 12, 0, -8, 82 + pulse * 22);
      glow.addColorStop(0, 'rgba(255,255,255,' + (0.34 + pulse * 0.34) + ')');
      glow.addColorStop(0.42, 'rgba(255,222,91,' + (0.25 + pulse * 0.42) + ')');
      glow.addColorStop(1, 'rgba(255,125,190,0)');
      ctx.fillStyle = glow; circle(0, -8, 92 + pulse * 18); ctx.fill();
      for (var spark = 0; spark < 4; spark++) {
        var angle = m.t * 5 + spark * Math.PI / 2;
        drawStar(Math.cos(angle) * 68, -8 + Math.sin(angle) * 58, 5 + pulse * 5, angle, '#fff7bd');
      }
    }
    // 狂暴光环保留在程序层；角色主体优先使用独立美术资源。
    if (m.phase2) {
      ctx.strokeStyle = 'rgba(255,91,129,' + (0.62 + (pose ? pose.glowPulse : 0.5) * 0.32) + ')'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -8, 61 * (pose ? pose.rageScale : 1), 0, Math.PI * 2); ctx.stroke();
    }
    if (m.phase3) {
      ctx.strokeStyle = 'rgba(255,224,105,0.9)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, -8, 76 + Math.sin(m.t * 9) * 5, 0, Math.PI * 2); ctx.stroke();
    }
    if (m.shielded) {
      ctx.fillStyle = 'rgba(103,225,255,0.18)'; circle(0, -8, 70); ctx.fill();
      ctx.strokeStyle = 'rgba(155,244,255,0.95)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -8, 68 + Math.sin(m.t * 8) * 3, 0, Math.PI * 2); ctx.stroke();
      for (var shieldSpark = 0; shieldSpark < 4; shieldSpark++) {
        var shieldAngle = m.t * 2 + shieldSpark * Math.PI / 2;
        drawStar(Math.cos(shieldAngle) * 69, -8 + Math.sin(shieldAngle) * 69, 5, shieldAngle, '#c9fbff');
      }
    }
    var bossArts = ['monsterBossAlley', 'monsterBossMosquito', 'monsterBossHomework', 'monsterBossTwins', 'monsterBossGeneral', 'monsterBossFunfair', 'monsterBossFirefly', 'monsterBossKing'];
    var bossArt = bossArts[Math.max(0, Math.min(7, m.variant || 0))];
    if (drawLoadedAsset(bossArt, -m.r * 1.8, -m.r * 1.8, m.r * 3.6, m.r * 3.6)) return;
    // 大灯泡脑袋 + 开关身体
    ctx.fillStyle = '#3a3370'; ellipse(0, 52, 40, 12); ctx.fill(); // 影子（已在外层画，补暗裙）
    var g = ctx.createRadialGradient(-14, -20, 8, 0, 0, 60);
    g.addColorStop(0, '#5b529e'); g.addColorStop(1, '#342e66');
    ctx.fillStyle = g; circle(0, -8, 50); ctx.fill();
    // 玻璃高光
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; circle(-20, -28, 15); ctx.fill();
    // 钨丝（熄灯时忽明忽暗）
    var on = (Math.sin(m.t * 7) > -0.7);
    ctx.strokeStyle = on ? '#ffd93b' : '#6f6aa8'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-6, -14); ctx.lineTo(0, -4); ctx.lineTo(6, -14); ctx.lineTo(12, 6); ctx.stroke();
    // 灯座帽子
    ctx.fillStyle = '#8f8ac9'; rr(-16, -62, 32, 16, 5); ctx.fill();
    ctx.fillStyle = '#6f6aa8'; ctx.fillRect(-16, -54, 32, 4); ctx.fillRect(-16, -49, 32, 4);
    // 开关拨杆（手臂）
    ctx.strokeStyle = '#4a438a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-44, 6); ctx.lineTo(-64, 22 + Math.sin(m.t * 2) * 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, 6); ctx.lineTo(64, 22 - Math.sin(m.t * 2) * 5); ctx.stroke();
    ctx.fillStyle = '#ffd93b'; circle(-66, 24 + Math.sin(m.t * 2) * 5, 9); ctx.fill(); circle(66, 24 - Math.sin(m.t * 2) * 5, 9); ctx.fill();
    // 脸：大眼睛 + 得意坏笑
    ctx.fillStyle = '#fff'; circle(-17, 14, 10); ctx.fill(); circle(17, 14, 10); ctx.fill();
    ctx.fillStyle = '#2b2b3a'; circle(-16, 17, 4.6); ctx.fill(); circle(16, 17, 4.6); ctx.fill();
    ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(-8, 6); ctx.moveTo(26, 2); ctx.lineTo(8, 6); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 24, 13, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(-6, 30, 12, 6); // 小白牙
    // 身体开关面板
    ctx.fillStyle = '#554da8'; rr(-24, 34, 48, 26, 8); ctx.fill();
    ctx.fillStyle = '#ff5a4e'; rr(-8, 40, 16, 14, 4); ctx.fill();
    text('OFF', 0, 47, 10, '#ffffff', 'center', true);
  }

  function drawManhole(mh) {
    ctx.save(); ctx.translate(mh.x, mh.y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ellipse(0, 6, mh.r + 3, mh.r * 0.5); ctx.fill();
    ctx.fillStyle = '#5a568c'; circle(0, 0, mh.r); ctx.fill();
    ctx.fillStyle = '#6f6aa8'; circle(0, 0, mh.r - 6); ctx.fill();
    ctx.fillStyle = '#8f8ac9';
    for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3 + mh.t; circle(Math.cos(a) * (mh.r - 13), Math.sin(a) * (mh.r - 13), 3); ctx.fill(); }
    // 偷瞄的眼睛（井盖怪冒头）
    var peek = Math.max(0, Math.sin(mh.t * 1.4)) * 7;
    ctx.fillStyle = '#fff'; circle(-7, -peek, 5.5); ctx.fill(); circle(7, -peek, 5.5); ctx.fill();
    ctx.fillStyle = '#2b2b3a'; circle(-6, 1 - peek, 2.6); ctx.fill(); circle(6, 1 - peek, 2.6); ctx.fill();
    ctx.restore();
    text('井盖怪', mh.x, mh.y - mh.r - 12, 13, '#cfc8ff', 'center', false);
  }

  function drawPickup(pk) {
    var bob = Math.sin(pk.t * 5 + pk.seed) * 4;
    ctx.save(); ctx.translate(pk.x, pk.y + bob);
    // 光晕底圈（小朋友好认好捡）
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; circle(0, 0, 26 + Math.sin(pk.t * 4) * 2.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; circle(0, 0, 24); ctx.stroke();
    if (pk.kind === 'star') {
      drawStar(0, 0, 19, Math.sin(pk.t * 3) * 0.3, '#ffd93b');
      ctx.fillStyle = '#b8860b'; circle(-3, -3, 3); ctx.fill(); circle(4, 2, 2.4); ctx.fill();
    } else if (pk.kind === 'melon') {
      ctx.fillStyle = '#2e9e5b'; ctx.beginPath(); ctx.arc(0, -2, 19, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4fff1'; ctx.beginPath(); ctx.arc(0, -3, 16, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff5a76'; ctx.beginPath(); ctx.arc(0, -4, 13.5, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b2b3a';
      circle(-6, 4, 2); ctx.fill(); circle(1, 7, 2); ctx.fill(); circle(7, 3, 2); ctx.fill();
      ctx.strokeStyle = '#2e9e5b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-6, -21); ctx.quadraticCurveTo(-12, -28, -18, -26); ctx.stroke(); // 瓜藤
    } else if (pk.kind === 'latiao') { // latiao 辣条
      ctx.fillStyle = '#e63946'; rr(-13, -19, 26, 38, 6); ctx.fill();
      ctx.fillStyle = '#ffb020'; ctx.fillRect(-13, -8, 26, 12);
      ctx.fillStyle = '#fff'; rr(-9, -17, 18, 22, 4); ctx.fill();
      text('辣', 0, -9, 13, '#e63946', 'center', true);
      text('条', 0, 6, 11, '#ffffff', 'center', true);
      // 火焰小标
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath(); ctx.moveTo(10, -22); ctx.quadraticCurveTo(17, -14, 12, -10); ctx.quadraticCurveTo(8, -14, 10, -22); ctx.fill();
    } else {
      // 护盾：蓝色盾牌，拾取后可抵挡一次碰撞
      ctx.fillStyle = 'rgba(84,220,255,0.24)'; circle(0, 0, 24); ctx.fill();
      ctx.fillStyle = '#55dfff'; ctx.strokeStyle = '#e7fbff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(17, -13); ctx.lineTo(14, 7);
      ctx.quadraticCurveTo(8, 18, 0, 22); ctx.quadraticCurveTo(-8, 18, -14, 7);
      ctx.lineTo(-17, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
      text('✓', 0, 0, 18, '#174a68', 'center', true);
    }
    ctx.restore();
  }

  /* ================= 12. UI 组件 ================= */
  function drawButton(id, x, y, w, h, label, opt) {
    opt = opt || {};
    var color = opt.color || '#ff8c42', dark = opt.dark || '#d96a1e';
    var size = opt.size || 22;
    ctx.save();
    // Light, playful button treatment: a slim color base instead of a heavy drop shadow.
    ctx.fillStyle = dark; rr(x, y + 2, w, h - 1, h / 2); ctx.fill();
    var grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, color); grad.addColorStop(1, dark);
    ctx.fillStyle = grad; rr(x, y, w, h - 2, h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.58)'; ctx.lineWidth = 1.5;
    rr(x + 1, y + 1, w - 2, h - 4, Math.max(6, h / 2 - 2)); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(x + 9, y + 5, w - 18, Math.min(10, h * 0.22), 6); ctx.fill();
    ctx.restore();
    text(label, x + w / 2, y + h / 2, size, opt.textColor || '#ffffff', 'center', true);
    buttons.push({ id: id, x: x, y: y, w: w, h: h });
  }
  function drawCircleButton(id, x, y, r, label, size) {
    ctx.fillStyle = 'rgba(20,16,52,0.55)'; circle(x, y, r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; circle(x, y, r); ctx.stroke();
    text(label, x, y + 1, size || 16, '#ffffff', 'center', true);
    buttons.push({ id: id, x: x - r, y: y - r, w: r * 2, h: r * 2 });
  }
  function chip(x, y, w, h, label, color) {
    ctx.fillStyle = color || 'rgba(20,16,52,0.55)'; rr(x, y, w, h, h / 2); ctx.fill();
    text(label, x + w / 2, y + h / 2 + 1, 14, '#ffffff', 'center', true);
  }
  function panel(x, y, w, h, noBackdrop) {
    if (!noBackdrop) {
      // Keep the game world visible behind dialogs; avoid the heavy grey/black veil.
      ctx.fillStyle = 'rgba(18,24,55,0.24)'; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
    }
    ctx.save();
    ctx.shadowColor = 'rgba(45,38,76,0.16)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#fffaf0'; rr(x, y, w, h, 22); ctx.fill();
    ctx.restore();
    // A clean double-tone edge gives the card definition without a thick glowing frame.
    ctx.strokeStyle = 'rgba(224,123,57,0.26)'; ctx.lineWidth = 1.5;
    rr(x + 1, y + 1, w - 2, h - 2, 21); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,59,0.78)'; ctx.lineWidth = 2;
    rr(x + 4, y + 4, w - 8, h - 8, 18); ctx.stroke();
  }
  function drawStarsRow(x, y, n, r) {
    for (var i = 0; i < 3; i++) {
      drawStar(x + (i - 1) * (r * 2.4), y, r, i === 1 ? 0 : 0.2, i < n ? '#ffb020' : 'rgba(0,0,0,0.14)');
    }
  }

  /* ================= 13. 各界面绘制 ================= */
  function drawMenu() {
    drawBackground();
    // 标题
    textStroke('少年骑车打怪', 210, 92, 46, '#ffd93b', '#b3541e', 10);
    textStroke('少年骑车打怪', 210, 88, 46, '#ffe98a', '#e07b39', 3);
    chip(210 - 128, 122, 256, 34, '两个人 · 一辆车 · 一路追光', 'rgba(255,140,66,0.9)');
    chip(48, 166, 150, 30, '🏆 最高 ' + S.best, 'rgba(20,16,52,0.6)');
    chip(DESIGN_W - 198, 166, 150, 30, '🍉 西瓜 × ' + S.wins, 'rgba(20,16,52,0.6)');
    drawCircleButton('map', 210, 181, 13, '🗺️', 12);

    // 任务舞台：给兄弟小车加聚光与任务卡，打开游戏就能看懂目标
    ctx.save();
    var spotlight = ctx.createRadialGradient(210, 318, 24, 210, 318, 168);
    spotlight.addColorStop(0, 'rgba(255,217,59,0.25)');
    spotlight.addColorStop(1, 'rgba(255,217,59,0)');
    ctx.fillStyle = spotlight; circle(210, 318, 168); ctx.fill();
    ctx.fillStyle = 'rgba(17,20,62,0.42)'; rr(34, 204, 352, 205, 28); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,59,0.55)'; ctx.lineWidth = 2; rr(34, 204, 352, 205, 28); ctx.stroke();
    ctx.restore();
    text('今晚的任务', 210, 224, 15, '#ffd93b', 'center', true);
    text('点亮街灯 · 打败熄灯大王', 210, 246, 19, '#ffffff', 'center', true);
    // 兄弟小车亮相
    if (!drawLoadedAsset('heroBike', 86, 246 + Math.sin(G.time * 2) * 3, 248, 171)) drawBike(210, 326 + Math.sin(G.time * 2) * 3, 1.18);
    // 对话气泡
    miniBubble(88, 282, '哥：我来驾驶！');
    miniBubble(332, 282, '弟：我来瞄准！');
    chip(210 - 112, 392, 224, 28, '🛡️ 新增护盾 · 连击奖励 · Boss 二阶段', 'rgba(35,145,190,0.92)');

    drawButton('play1', 90, 442, 240, 58, '🚲 单人出发 · 自己挑战', { color: '#ff9a3d', dark: '#e0641e', size: 21 });
    drawButton('play2', 90, 514, 240, 58, '👥 兄弟组队 · 双人推荐', { color: '#2ec4b6', dark: '#1b9a8d', size: 21 });

    // 八站冒险路线：用蜿蜒小路串起全部关卡，避免八张按钮卡片挤在屏幕底部。
    text('🗺️  冒险路线 · 走完 8 站去外婆家', 210, 590, 16, '#fff4bd', 'center', true);
    var routeStops = [];
    for (var routeIndex = 0; routeIndex < CHAPTERS.length; routeIndex++) {
      routeStops.push({
        x: 34 + routeIndex * 50.25,
        y: routeIndex % 2 === 0 ? 628 : 660
      });
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(54,42,91,0.48)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(routeStops[0].x, routeStops[0].y);
    for (var pathIndex = 1; pathIndex < routeStops.length; pathIndex++) {
      var previousStop = routeStops[pathIndex - 1];
      var currentStop = routeStops[pathIndex];
      var middleX = (previousStop.x + currentStop.x) / 2;
      ctx.quadraticCurveTo(middleX, previousStop.y, currentStop.x, currentStop.y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffe7a1';
    ctx.lineWidth = 8;
    ctx.setLineDash([5, 8]);
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < CHAPTERS.length; i++) {
      var stop = routeStops[i];
      var status = GameRules.chapterMapStatus(i, S.unlocked, S.stars);
      var picked = selectChapter === i && status.unlocked;
      var completed = status.completed;
      var pulse = picked ? 1 + Math.sin(G.time * 5) * 0.055 : 1;
      ctx.save();
      ctx.translate(stop.x, stop.y);
      ctx.scale(pulse, pulse);
      if (picked) {
        ctx.fillStyle = 'rgba(255,202,78,0.25)';
        circle(0, 0, 27); ctx.fill();
      }
      ctx.fillStyle = !status.unlocked ? '#77758f' : (completed ? '#ffd45e' : '#fff8dc');
      circle(0, 0, picked ? 20 : 17); ctx.fill();
      ctx.lineWidth = picked ? 4 : 2.5;
      ctx.strokeStyle = picked ? '#ff704e' : (completed ? '#fff3a6' : '#ffffff');
      circle(0, 0, picked ? 20 : 17); ctx.stroke();

      // 即使关卡未解锁，也保留清楚的数字位置；小锁只提示暂不可进入。
      text(String(i + 1), 0, 1, 17, status.unlocked ? '#9a4d32' : '#ffffff', 'center', true);
      if (!status.unlocked) {
        ctx.fillStyle = '#514d78';
        circle(12, 12, 8); ctx.fill();
        text('🔒', 12, 12, 9, '#ffffff', 'center', true);
      } else if (completed) {
        drawStar(13, -13, 7, 0, '#fff7c4');
      }
      ctx.restore();

      if (picked) {
        ctx.fillStyle = '#fff2a6';
        rr(stop.x - 22, stop.y - 31, 44, 15, 7); ctx.fill();
        text('出发', stop.x, stop.y - 20, 9.5, '#9a4d32', 'center', true);
      }
      buttons.push({ id: 'chapter' + i, x: stop.x - 22, y: stop.y - 22, w: 44, h: 44 });
    }

    // 小车颜色
    text('小车颜色', 108, 706, 15, '#ffffff', 'left', true);
    for (var k = 0; k < BIKE_COLORS.length; k++) {
      var bx = 196 + k * 40;
      ctx.fillStyle = BIKE_COLORS[k]; circle(bx, 706, 14); ctx.fill();
      if (S.bikeColor === k) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; circle(bx, 706, 18); ctx.stroke(); }
      else { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; circle(bx, 706, 14); ctx.stroke(); }
      buttons.push({ id: 'color' + k, x: bx - 19, y: 686, w: 38, h: 40 });
    }
    text('👆点着玩', 332, 706, 14, '#cfc8ff', 'center', false);

    drawCircleButton('help', 34, 36, 19, '?', 20);
    drawCircleButton('board', 386, 36, 19, '🏆', 16);
    drawCircleButton('sound', 386, 84, 19, muted ? '🔇' : '🔊', 15);

    if (G.overlay === 'help') drawHelpOverlay();
    if (G.overlay === 'board') drawBoardOverlay();
    if (G.overlay === 'map') drawAdventureMapOverlay();
  }
  function miniBubble(x, y, str) {
    var w = 118, h = 30;
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; rr(x - w / 2, y - h / 2, w, h, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 8, y + h / 2); ctx.lineTo(x + 2, y + h / 2 + 10); ctx.lineTo(x + 10, y + h / 2 - 1); ctx.closePath(); ctx.fill();
    text(str, x, y + 1, 14.5, '#2b2b3a', 'center', true);
  }
  function drawHelpOverlay() {
    panel(36, 140, 348, 440);
    text('怎么玩？30 秒学会', 210, 182, 26, '#e0641e', 'center', true);
    var rows = [
      ['🕹️', '拖左边圆盘驾驶', '拇指按住圆盘，向想去的方向拖'],
      ['👆', '点右边发射弹弓', '点中怪怪更准，点空处会自动瞄准'],
      ['💡', '捡路灯和西瓜', '西瓜能补回一颗爱心'],
      ['🌶️', '吃到辣条', '一段时间内可以连续快速射击'],
      ['🛡️', '捡到护盾', '护盾能抵挡一次碰撞'],
      ['❤️', '能量满了点大招', '兄弟同心，一起点亮整条街']
    ];
    for (var i = 0; i < rows.length; i++) {
      var y = 216 + i * 42;
      text(rows[i][0], 76, y, 24, '#fff', 'center');
      text(rows[i][1], 104, y - 9, 17, '#2b2b3a', 'left', true);
      text(rows[i][2], 104, y + 12, 14, '#8a7f72', 'left', false);
    }
    text('双人玩法：哥哥左侧摇杆，弟弟右侧射击', 210, 462, 15, '#1b9a8d', 'center', true);
    text('单人也能玩：左右区域由自己交替操作', 210, 484, 13, '#8a7f72', 'center', false);
    drawButton('closeOverlay', 120, 508, 180, 50, '知道啦，出发！', { color: '#ff9a3d', dark: '#e0641e', size: 19 });
  }
  function drawBoardOverlay() {
    panel(36, 170, 348, 360);
    text('这条街，谁家兄弟最能打？', 210, 212, 22, '#e0641e', 'center', true);
    if (!S.scores.length) {
      text('排行榜空着呢，', 210, 290, 19, '#2b2b3a', 'center', true);
      text('你俩先上！', 210, 322, 19, '#2b2b3a', 'center', true);
    } else {
      for (var i = 0; i < S.scores.length; i++) {
        var y = 262 + i * 42, sc = S.scores[i];
        var medal = ['🥇', '🥈', '🥉', '⭐', '⭐'][i];
        text(medal, 76, y, 22, '#fff', 'center');
        text('哥俩组合 ' + (i + 1) + ' 号', 104, y, 17, '#2b2b3a', 'left', true);
        text(sc.score + ' 分', 226, y, 17, '#e0641e', 'center', true);
        text('第' + sc.ch + '章 · ' + sc.dist + '%', 320, y, 14, '#8a7f72', 'center', false);
      }
    }
    text('最高纪录 🏆 ' + S.best + ' 分 · 吃到西瓜 🍉×' + S.wins, 210, 478, 15, '#1b9a8d', 'center', true);
    drawButton('closeOverlay', 120, 492, 180, 48, '回去骑车', { color: '#2ec4b6', dark: '#1b9a8d', size: 19 });
    // 面板外点击空白也可关闭（在输入层处理菜单按钮时优先面板按钮）
  }


  function drawAdventureMapFallback(x, y, w, h) {
    var sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#75d8e9'); sky.addColorStop(1, '#b9efb8');
    ctx.fillStyle = sky; rr(x, y, w, h, 20); ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    for (var cloud = 0; cloud < 5; cloud++) {
      var cx = x + 38 + cloud * 76, cy = y + 34 + (cloud % 2) * 22;
      ellipse(cx, cy, 22, 8); ctx.fill(); circle(cx - 12, cy - 3, 8); ctx.fill(); circle(cx + 8, cy - 5, 10); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Soft green hills give the route a little depth when SVG loading is unavailable.
    ctx.fillStyle = '#78ca83';
    ctx.beginPath(); ctx.moveTo(x, y + h * 0.48); ctx.quadraticCurveTo(x + w * 0.25, y + h * 0.30, x + w * 0.48, y + h * 0.52); ctx.quadraticCurveTo(x + w * 0.76, y + h * 0.24, x + w, y + h * 0.46); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4fb77a';
    ctx.beginPath(); ctx.moveTo(x, y + h * 0.72); ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.55, x + w * 0.55, y + h * 0.76); ctx.quadraticCurveTo(x + w * 0.82, y + h * 0.58, x + w, y + h * 0.7); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Broad cream road with a golden center line.
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#c48a4d'; ctx.lineWidth = 35;
    ctx.beginPath(); ctx.moveTo(x + 45, y + h - 28); ctx.bezierCurveTo(x + 190, y + h - 4, x + 52, y + h * 0.62, x + 175, y + h * 0.53); ctx.bezierCurveTo(x + 320, y + h * 0.42, x + 170, y + h * 0.22, x + w - 42, y + 38); ctx.stroke();
    ctx.strokeStyle = '#fff1bd'; ctx.lineWidth = 25; ctx.stroke();
    ctx.strokeStyle = '#e9b85e'; ctx.lineWidth = 3; ctx.setLineDash([8, 10]); ctx.stroke();
    ctx.restore();
    // Tiny landmark silhouettes remain readable even without the decorative SVG.
    var landmarks = [
      { x: x + 28, y: y + h - 72, c: '#ff9a62' },
      { x: x + w - 92, y: y + h - 70, c: '#f6c65b' },
      { x: x + 46, y: y + h * 0.52, c: '#a98be8' },
      { x: x + w - 92, y: y + h * 0.43, c: '#6fc9dc' },
      { x: x + 48, y: y + h * 0.16, c: '#f3a5a5' },
      { x: x + w - 92, y: y + h * 0.12, c: '#f6a94b' }
    ];
    landmarks.forEach(function (p, index) {
      ctx.fillStyle = p.c; rr(p.x, p.y, 46, 30, 8); ctx.fill();
      ctx.fillStyle = '#fff4d4'; rr(p.x + 5, p.y + 8, 10, 15, 3); ctx.fill(); rr(p.x + 27, p.y + 8, 10, 15, 3); ctx.fill();
      ctx.fillStyle = '#6b5362'; ctx.beginPath(); ctx.moveTo(p.x - 4, p.y + 2); ctx.lineTo(p.x + 23, p.y - 14); ctx.lineTo(p.x + 50, p.y + 2); ctx.closePath(); ctx.fill();
      if (index === 1 || index === 5) { ctx.fillStyle = '#ff5d68'; circle(p.x + 23, p.y + 14, 5); ctx.fill(); }
    });
  }

  function drawAdventureMapOverlay(noBackdrop) {
    panel(20, 120, 380, 510, !!noBackdrop);
    // The map is an illustrated world, not a stack of chapter buttons.
    textStroke('兄弟追光大冒险', 210, 153, 25, '#fff2a6', '#9a4e38', 5);
    var cleared = 0;
    for (var countIndex = 0; countIndex < CHAPTERS.length; countIndex++) {
      if (GameRules.chapterMapStatus(countIndex, S.unlocked, S.stars).completed) cleared++;
    }
    var progressX = 68, progressY = 184, progressW = 284;
    ctx.fillStyle = 'rgba(70,65,111,0.18)'; rr(progressX, progressY, progressW, 12, 6); ctx.fill();
    ctx.fillStyle = '#ffd45e'; rr(progressX, progressY, progressW * (cleared / 8), 12, 6); ctx.fill();
    text('💡 点亮 ' + cleared + ' / 8 盏街灯', 210, 207, 14, '#3c765f', 'center', true);

    var mapX = 28, mapY = 222, mapW = 364, mapH = 308;
    if (!drawLoadedAsset('adventureMap', mapX, mapY, mapW, mapH)) {
      drawAdventureMapFallback(mapX, mapY, mapW, mapH);
    }
    // Eight story landmarks follow the winding road from the alley through the funfair and firefly valley to Grandma's yard.
    var stops = [
      { x: 77, y: 493, icon: '🏮', label: '巷子口' },
      { x: 302, y: 493, icon: '🌳', label: '小公园' },
      { x: 112, y: 408, icon: '🎪', label: '热闹夜市' },
      { x: 309, y: 390, icon: '🌉', label: '河边小桥' },
      { x: 125, y: 307, icon: '🏘️', label: '老街广场' },
      { x: 309, y: 274, icon: '🎡', label: '游乐园' },
      { x: 125, y: 235, icon: '✨', label: '萤火虫谷' },
      { x: 309, y: 196, icon: '🍉', label: '外婆家' }
    ];
    stops.forEach(function (stop, index) {
      var status = GameRules.chapterMapStatus(index, S.unlocked, S.stars);
      var selected = selectChapter === index && status.unlocked;
      var pulse = 1 + Math.sin(G.time * 3 + index) * 0.06;
      ctx.save();
      if (status.completed) {
        var glow = ctx.createRadialGradient(stop.x, stop.y, 4, stop.x, stop.y, 38);
        glow.addColorStop(0, 'rgba(255,245,164,0.9)'); glow.addColorStop(1, 'rgba(255,215,86,0)');
        ctx.fillStyle = glow; circle(stop.x, stop.y, 38); ctx.fill();
      }
      ctx.translate(stop.x, stop.y);
      ctx.scale(selected ? pulse * 1.12 : (status.unlocked ? pulse : 1), selected ? pulse * 1.12 : (status.unlocked ? pulse : 1));
      ctx.fillStyle = !status.unlocked ? '#77758f' : (status.completed ? '#ffd45e' : '#fff8dc');
      circle(0, 0, selected ? 25 : 22); ctx.fill();
      ctx.lineWidth = selected ? 4 : 3;
      ctx.strokeStyle = selected ? '#ff704e' : (status.completed ? '#fff4a5' : '#ffffff');
      circle(0, 0, selected ? 25 : 22); ctx.stroke();
      ctx.fillStyle = !status.unlocked ? '#b8b5c8' : '#ffffff';
      text(status.unlocked ? stop.icon : '🔒', 0, 1, status.unlocked ? 21 : 17, '#ffffff', 'center', true);
      ctx.restore();

      // A compact name ribbon keeps all eight adventure stops easy for children to scan.
      var labelWidth = index === 2 || index === 3 || index === 4 || index === 5 || index === 6 ? 94 : 78;
      ctx.fillStyle = status.completed ? 'rgba(35,130,102,0.94)' : (status.unlocked ? 'rgba(47,58,91,0.88)' : 'rgba(75,72,103,0.78)');
      rr(stop.x - labelWidth / 2, stop.y + 25, labelWidth, 20, 9); ctx.fill();
      text(stop.label, stop.x, stop.y + 35, 11.5, '#ffffff', 'center', true);
      if (status.completed) drawStarsRow(stop.x, stop.y + 55, status.stars, 4.5);
      else if (!status.unlocked) text('打亮上一站解锁', stop.x, stop.y + 54, 8.5, '#f1eaff', 'center', false);
      else text('点我出发', stop.x, stop.y + 54, 9, '#fff3b0', 'center', true);

      if (selected) {
        // A large bouncing arrow makes the next playable stop unmistakable.
        var arrowBounce = Math.sin(G.time * 6) * 7;
        var arrowX = stop.x;
        var arrowY = stop.y - 43 + arrowBounce;
        ctx.save();
        ctx.shadowColor = 'rgba(255, 111, 55, 0.65)';
        ctx.shadowBlur = 13;
        ctx.fillStyle = '#fff1a1';
        ctx.strokeStyle = '#a84435';
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(arrowX, arrowY + 22);
        ctx.lineTo(arrowX - 18, arrowY + 1);
        ctx.lineTo(arrowX - 7, arrowY + 1);
        ctx.lineTo(arrowX - 7, arrowY - 17);
        ctx.lineTo(arrowX + 7, arrowY - 17);
        ctx.lineTo(arrowX + 7, arrowY + 1);
        ctx.lineTo(arrowX + 18, arrowY + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#fff4b5';
        rr(stop.x - 43, stop.y - 83 + arrowBounce, 86, 19, 9);
        ctx.fill();
        ctx.strokeStyle = '#a84435';
        ctx.lineWidth = 1.5;
        rr(stop.x - 43, stop.y - 83 + arrowBounce, 86, 19, 9);
        ctx.stroke();
        text('点这里出发！', stop.x, stop.y - 69 + arrowBounce, 10.5, '#91422f', 'center', true);
      }
      buttons.push({ id: 'mapChapter' + index, x: stop.x - 48, y: stop.y - 18, w: 96, h: 82 });
    });
    drawButton('closeMap', 120, 558, 180, 46, '回到主页', { color: '#2ec4b6', dark: '#1b9a8d', size: 18 });
  }

  function drawSlingshotLaunchFlash() {
    var pose = ProjectileVisuals.launchPose(bike.shotT);
    if (pose.alpha <= 0) return;
    var origin = slingshotWorldPosition();
    ctx.save();
    ctx.globalAlpha = pose.alpha;
    // A broad warm halo makes the exact launch point easy to spot.
    var glow = ctx.createRadialGradient(origin.x, origin.y, 1, origin.x, origin.y, pose.ringRadius + 8);
    glow.addColorStop(0, 'rgba(255,255,220,0.98)');
    glow.addColorStop(0.35, 'rgba(255,211,76,0.72)');
    glow.addColorStop(1, 'rgba(255,171,48,0)');
    ctx.fillStyle = glow;
    circle(origin.x, origin.y, pose.ringRadius + 8); ctx.fill();
    ctx.strokeStyle = '#fff4b0'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(origin.x, origin.y, pose.ringRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    for (var i = 0; i < 8; i++) {
      var angle = i * Math.PI / 4;
      var inner = pose.ringRadius + 3;
      var outer = inner + pose.rayLength * (i % 2 === 0 ? 1 : 0.68);
      ctx.beginPath();
      ctx.moveTo(origin.x + Math.cos(angle) * inner, origin.y + Math.sin(angle) * inner);
      ctx.lineTo(origin.x + Math.cos(angle) * outer, origin.y + Math.sin(angle) * outer);
      ctx.stroke();
    }
    drawStar(origin.x, origin.y, pose.coreRadius + 4, G.time * 8, '#fffbe0');
    ctx.restore();
  }

  function drawPlay() {
    drawBackground();
    // 井盖在路面上层、怪怪、拾取物（按 y 排序让近处盖住远处，有纵深）
    manholes.forEach(drawManhole);
    pickups.forEach(drawPickup);
    if (G.bossAlive) drawBossBombWarnings();
    var sorted = monsters.slice().sort(function (a, b) { return a.y - b.y; });
    sorted.forEach(drawMonster);
    if (G.bossAlive || G.mechaReturnT > 0) drawMechaBrothers();
    else drawBike(bike.x, bike.y, PLAYER_VISUAL_SCALE);
    if (G.bossAlive) { drawAnkylosaurMuzzleFlash(); drawMechaMuzzleFlash(); }
    else drawSlingshotLaunchFlash();
    // 弟弟弹弓射出的星光弹丸：明亮弹头、柔和尾迹与自然渐隐。
    // 绘制在角色上层，避免刚发射时被弟弟和车身遮住。
    bullets.forEach(function (b) {
      var pose = ProjectileVisuals.pose(b);
      if (pose.alpha <= 0) return;
      var ux = Math.cos(pose.angle), uy = Math.sin(pose.angle);
      ctx.save();
      ctx.globalAlpha = pose.alpha;
      if (G.bossAlive && b.kind === 'wave') {
        // A spinning blue crescent energy wave from the ankylosaur's mace tail.
        ctx.translate(b.x, b.y); ctx.rotate(pose.angle + (b.t || 0) * 8); ctx.shadowColor = '#8ceeff'; ctx.shadowBlur = 18;
        ctx.fillStyle = 'rgba(132,235,255,0.30)'; ctx.beginPath(); ctx.moveTo(20, 0);
        ctx.quadraticCurveTo(0, -24, -27, -18); ctx.quadraticCurveTo(-12, 0, -27, 18);
        ctx.quadraticCurveTo(0, 24, 20, 0); ctx.fill();
        ctx.strokeStyle = '#d7fbff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-4, 0, 18, -1.1, 1.1); ctx.stroke();
        ctx.strokeStyle = '#6edfff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-4, 0, 24, -1.05, 1.05); ctx.stroke();
        ctx.restore(); return;
      }
      if (G.bossAlive) {
        // Layered flame bolt: hot white core, golden inner flame, orange-red outer tongue.
        ctx.translate(b.x, b.y);
        ctx.rotate(pose.angle);
        var pulse = 0.88 + Math.sin((b.t || 0) * 32) * 0.12;
        var flame = ctx.createLinearGradient(-42, 0, 10, 0);
        flame.addColorStop(0, 'rgba(255,65,20,0)');
        flame.addColorStop(0.28, '#f04420');
        flame.addColorStop(0.66, '#ff9d27');
        flame.addColorStop(1, '#fff6b0');
        ctx.fillStyle = flame;
        ctx.beginPath(); ctx.moveTo(12, 0);
        ctx.quadraticCurveTo(-2, -13 * pulse, -20, -9 * pulse);
        ctx.quadraticCurveTo(-31, -17 * pulse, -43, 0);
        ctx.quadraticCurveTo(-31, 17 * pulse, -20, 9 * pulse);
        ctx.quadraticCurveTo(-2, 13 * pulse, 12, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,224,91,0.94)';
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.quadraticCurveTo(-8, -8 * pulse, -30, 0);
        ctx.quadraticCurveTo(-8, 8 * pulse, 11, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fffde0'; ellipse(3, 0, 7, 4.5 * pulse); ctx.fill();
        // Tiny sparks trail behind the fireball.
        for (var ember = 0; ember < 3; ember++) {
          var ex = -18 - ember * 10;
          var ey = Math.sin((b.t || 0) * 24 + ember * 2.1) * (3 + ember * 2);
          ctx.fillStyle = ember % 2 ? '#ffbf4d' : '#fff2b0';
          circle(ex, ey, 2.2 - ember * 0.35); ctx.fill();
        }
        ctx.restore();
        return;
      }
      var tailX = b.x - ux * pose.trailLength, tailY = b.y - uy * pose.trailLength;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,190,54,0.24)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,239,164,0.92)'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.fillStyle = 'rgba(255,211,91,0.34)'; circle(b.x, b.y, pose.radius + 4); ctx.fill();
      ctx.fillStyle = '#ffd75e'; circle(b.x, b.y, pose.radius); ctx.fill();
      drawStar(b.x, b.y, pose.radius + 1.5, b.t * 8, '#fff8ce');
      drawStar(b.x - ux * pose.trailLength * 0.55, b.y - uy * pose.trailLength * 0.55,
        pose.radius * 0.62, -b.t * 6, '#ffffff');
      ctx.restore();
    });
    // 大招全屏闪光
    if (G.flashT > 0) { ctx.fillStyle = 'rgba(255,217,59,' + (G.flashT * 0.85) + ')'; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H); }
    if (G.invT > 0 && G.state === ST_PLAY) { /* 无敌帧已在小车上闪烁 */ }

    drawHUD();
    drawShootZone();
    drawJoystick();
    drawControlTutorial();
    drawFloats();
    if (G.state === ST_PAUSE) drawPauseOverlay();
  }
  function drawFloats() {
    floats.forEach(function (f) {
      var p = f.t / f.life;
      ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      var pop = p < 0.18 ? 0.6 + (p / 0.18) * 0.55 : 1.12 - Math.min(0.12, (p - 0.18) * 0.3);
      textStroke(f.str, f.x, f.y, f.size * pop, f.color, 'rgba(43,27,80,0.85)', 5);
    });
    ctx.globalAlpha = 1;
  }
  function drawHUD() {
    // 左上角生命值：适当收紧间距，为顶部正中央的关卡铭牌留出空间。
    for (var i = 0; i < (G.bossAlive ? 5 : 3); i++) {
      ctx.globalAlpha = i < G.hearts ? 1 : 0.30;
      text('❤️', 20 + i * 24, 36, 25, '#fff', 'center');
    }
    ctx.globalAlpha = 1;
    drawCircleButton('pause', 386, 36, 20, '⏸', 16);

    // 卡通关卡铭牌：固定在屏幕最上方水平居中，始终显示当前章节。
    var chapterBadgeX = 130, chapterBadgeY = 8, chapterBadgeW = 160, chapterBadgeH = 52;
    ctx.save();
    ctx.shadowColor = 'rgba(255,164,54,0.72)';
    ctx.shadowBlur = 12;
    var chapterBadgeGrad = ctx.createLinearGradient(0, chapterBadgeY, 0, chapterBadgeY + chapterBadgeH);
    chapterBadgeGrad.addColorStop(0, '#fff28a');
    chapterBadgeGrad.addColorStop(0.48, '#ffbd4a');
    chapterBadgeGrad.addColorStop(1, '#ff8548');
    ctx.fillStyle = chapterBadgeGrad;
    rr(chapterBadgeX, chapterBadgeY, chapterBadgeW, chapterBadgeH, 18); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff8d5';
    rr(chapterBadgeX + 1.5, chapterBadgeY + 1.5, chapterBadgeW - 3, chapterBadgeH - 3, 17); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#a94d35';
    rr(chapterBadgeX, chapterBadgeY, chapterBadgeW, chapterBadgeH, 18); ctx.stroke();
    // 小星星装饰，让关卡铭牌更像儿童游戏里的奖励贴纸。
    drawStar(chapterBadgeX + 13, chapterBadgeY + 13, 5, -0.2, '#fff');
    drawStar(chapterBadgeX + chapterBadgeW - 13, chapterBadgeY + 13, 5, 0.2, '#fff');
    ctx.restore();
    // 游戏进行中也持续展示正式小游戏名称，和主界面品牌标题保持一致。
    textStroke('少年骑车打怪', DESIGN_W / 2, 17, 10.5, '#fffdf0', '#a94d35', 2.5);
    textStroke('第 ' + (G.chapter + 1) + ' 关', DESIGN_W / 2, 37, 17, '#fffdf0', '#a94d35', 3.5);
    text(ch().name, DESIGN_W / 2, 53, 10, '#783d36', 'center', true);

    // 进度条：灯塔点亮之路（小车 -> 外婆家）
    var bx = 26, by = 66, bw = DESIGN_W - 52, bh = 16;
    ctx.fillStyle = 'rgba(20,16,52,0.65)'; rr(bx, by, bw, bh, 8); ctx.fill();
    var pw = bw * clamp(G.progress, 0, 1);
    if (pw > 4) {
      var g = ctx.createLinearGradient(bx, by, bx + bw, by);
      g.addColorStop(0, '#ff9f43'); g.addColorStop(1, '#ffd93b');
      ctx.fillStyle = g; rr(bx + 2, by + 2, Math.max(10, pw - 4), bh - 4, 6); ctx.fill();
    }
    // 路灯小灯泡刻度
    for (var j = 0; j <= 6; j++) {
      var lx = bx + 8 + (bw - 16) * j / 6;
      ctx.fillStyle = (j / 6 <= G.progress) ? '#ffd93b' : 'rgba(255,255,255,0.35)';
      circle(lx, by + bh / 2, 3.4); ctx.fill();
    }
    text('🚲', bx + 6 + (bw - 12) * clamp(G.progress, 0, 1), by + bh / 2, 17, '#fff', 'center');
    text('🏠', bx + bw - 10, by + bh / 2, 16, '#fff', 'center');
    // Boss 战 HUD：固定在屏幕上方，血量即时下降、金色残影缓慢追赶。
    if (G.bossAlive && G.boss) {
      var bossPanelX = 38, bossPanelY = 96, bossPanelW = 344, bossPanelH = 62; // Keep the top HUD clear; boss enters below it at y=230.
      var bossRatio = clamp(G.boss.hp / G.boss.maxHp, 0, 1);
      var bossTrail = clamp(Number.isFinite(G.bossHpTrail) ? G.bossHpTrail : bossRatio, bossRatio, 1);
      var barX = 92, barY = 132, barW = 270, barH = 13;
      var bossPulse = 0.5 + 0.5 * Math.sin(G.time * 7);
      ctx.save();
      ctx.shadowColor = '#ff78b7'; ctx.shadowBlur = 10 + bossPulse * 8;
      var panelGrad = ctx.createLinearGradient(0, bossPanelY, 0, bossPanelY + bossPanelH);
      panelGrad.addColorStop(0, 'rgba(64,37,111,0.97)'); panelGrad.addColorStop(1, 'rgba(25,22,70,0.97)');
      ctx.fillStyle = panelGrad; rr(bossPanelX, bossPanelY, bossPanelW, bossPanelH, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(255,226,126,0.88)'; ctx.lineWidth = 2; rr(bossPanelX, bossPanelY, bossPanelW, bossPanelH, 16); ctx.stroke();
      ctx.restore();
      text('👑', 64, 116, 22, '#fff', 'center', true);
      textStroke(ch().bossName, 92, 113, 17, '#fff1a8', '#56316e', 3);
      text('HP ' + BossBattleSystem.formatHp(G.boss.hp) + ' / ' + BossBattleSystem.formatHp(G.boss.maxHp), 346, 113, 12, '#ffffff', 'right', true);
      ctx.fillStyle = 'rgba(10,8,35,0.9)'; rr(barX, barY, barW, barH, 7); ctx.fill();
      if (bossTrail > 0) { ctx.fillStyle = '#ffd45c'; rr(barX, barY, barW * bossTrail, barH, 7); ctx.fill(); }
      if (bossRatio > 0) {
        var hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
        hpGrad.addColorStop(0, '#64f4d2'); hpGrad.addColorStop(0.55, '#ffe45c'); hpGrad.addColorStop(1, '#ff668e');
        ctx.fillStyle = hpGrad; rr(barX, barY, barW * bossRatio, barH, 7); ctx.fill();
      }
      for (var tick = 1; tick < 5; tick++) {
        var tx = barX + barW * tick / 5;
        ctx.fillStyle = 'rgba(255,255,255,0.72)'; circle(tx, barY + barH / 2, 1.8); ctx.fill();
      }
      if (G.boss.shielded) text('🛡️ 护盾开启，等机会！', 210, 148, 11, '#a8f3ff', 'center', true);
      else if (G.bossHealActive) text('💚 Boss 正在回血！快攻击！', 210, 148, 11, '#9dffca', 'center', true);
      else if (G.boss.phase3) text('⚡ 最终狂暴！坚持住！', 210, 148, 11, '#fff0a8', 'center', true);
      else if (G.boss.phase2) text('🔥 狂暴啦！', 210, 148, 11, '#ffb3c8', 'center', true);
      else if (bossRatio <= 0.25) text('再加把劲！快打败它啦！', 210, 148, 11, '#fff0a8', 'center', true);
      else text('⭐ 一起攻击！', 210, 148, 11, '#d8faff', 'center', true);
    }
    var hudChipY = G.bossAlive ? 174 : 104;
    chip(DESIGN_W - 142, hudChipY, 116, 30, '⭐ ' + G.score + (G.combo > 1 ? '  🔥×' + G.combo : ''), 'rgba(20,16,52,0.6)');
    chip(26, hudChipY, 96, 30, '💡 ' + G.lights, 'rgba(20,16,52,0.6)');
    if (G.rapidT > 0) chip(146, hudChipY, 128, 30, '🌶️ 辣条暴走 ' + Math.ceil(G.rapidT) + 's', 'rgba(230,57,70,0.9)');
    if (G.shieldT > 0) chip(146, hudChipY + 36, 128, 28, '🛡️ 护盾 ' + Math.ceil(G.shieldT) + 's', 'rgba(35,145,190,0.92)');

    // 合体技按钮放在左侧摇杆上方，避免侵占右侧射击操作区。
    var sx = ControlLayout.SKILL.x, sy = ControlLayout.SKILL.y, sr = ControlLayout.SKILL.radius;
    var ready = G.energy >= 100;
    ctx.save();
    if (ready) { ctx.shadowColor = '#ffd93b'; ctx.shadowBlur = 18 + Math.sin(G.time * 8) * 6; }
    var grad2 = ctx.createLinearGradient(sx, sy - sr, sx, sy + sr);
    if (ready) { grad2.addColorStop(0, '#ff6b81'); grad2.addColorStop(1, '#e63946'); }
    else { grad2.addColorStop(0, 'rgba(90,86,140,0.92)'); grad2.addColorStop(1, 'rgba(58,51,112,0.92)'); }
    ctx.fillStyle = grad2; circle(sx, sy, sr); ctx.fill();
    ctx.restore();
    // 能量弧
    ctx.strokeStyle = ready ? '#ffd93b' : 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(sx, sy, sr - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (G.energy / 100)); ctx.stroke();
    ctx.save(); ctx.translate(sx, sy - 7); ctx.rotate(-0.18);
    ctx.shadowColor = ready ? '#fff0a8' : '#11152f'; ctx.shadowBlur = ready ? 12 : 3;
    ctx.fillStyle = ready ? '#ffb52e' : '#9aa3c1'; ctx.strokeStyle = '#fff0c2'; ctx.lineWidth = 2.5;
    rr(-16, -17, 32, 34, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff6b45'; rr(-7, -23, 14, 8, 3); ctx.fill();
    text('❤️', 0, 1, 17, '#fff', 'center'); ctx.restore();
    text(ready ? '兄弟同心!' : Math.floor(G.energy) + '%', sx, sy + 17, ready ? 15 : 14, '#ffffff', 'center', true);
    buttons.push({ id: 'skill', x: sx - sr, y: sy - sr, w: sr * 2, h: sr * 2 });

    // 操作提示由两个醒目的圆形触控区承担，移除底部椭圆文字条，避免重复和遮挡。
  }
  // 右侧固定的大圆形射击区：与左侧摇杆保持 1:1 的可见直径。
  // 右侧触控保留点怪/点空白自动瞄准，避免孩子必须精准点中圆心。
  function drawShootZone() {
    var zone = ControlLayout.SHOOT;
    var pulse = 0.5 + 0.5 * Math.sin(G.time * 3.2);
    var cx = zone.x, cy = zone.y, r = zone.radius;
    ctx.save();
    ctx.globalAlpha = 0.88;
    var halo = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r + 16);
    halo.addColorStop(0, 'rgba(255,220,93,0.18)');
    halo.addColorStop(0.72, 'rgba(255,174,55,0.12)');
    halo.addColorStop(1, 'rgba(255,174,55,0)');
    ctx.fillStyle = halo; circle(cx, cy, r + 16); ctx.fill();
    ctx.fillStyle = 'rgba(255,183,64,0.14)';
    circle(cx, cy, r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,137,' + (0.72 + pulse * 0.22) + ')';
    ctx.lineWidth = 4;
    circle(cx, cy, r); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,247,214,0.45)';
    ctx.lineWidth = 2;
    circle(cx, cy, r - 10); ctx.stroke();
    // 四角准星，避免依赖 emoji 字体，在微信和浏览器中保持一致。
    ctx.strokeStyle = 'rgba(255,247,214,0.9)';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    var arm = 17, gap = 10;
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function (v) {
      ctx.beginPath();
      ctx.moveTo(cx + v[0] * gap, cy + v[1] * gap);
      ctx.lineTo(cx + v[0] * (gap + arm), cy + v[1] * (gap + arm));
      ctx.stroke();
    });
    ctx.fillStyle = '#fff3c4'; circle(cx, cy, 6); ctx.fill();
    text('发射', cx, cy + 39, 16, '#fff6d7', 'center', true);
    ctx.restore();
  }

  // 开局短暂标出左右操作区：用手指与呼吸光圈提示，不遮住道路中央。
  function drawControlTutorial() {
    if (G.hintT <= 0 || G.runT >= ControlLayout.TUTORIAL_SECONDS) return;
    var fade = Math.min(1, G.hintT);
    var pulse = 0.5 + 0.5 * Math.sin(G.time * 5);
    var shootX = ControlLayout.SHOOT.x, shootY = ControlLayout.SHOOT.y;
    var joy = ControlLayout.JOYSTICK;
    ctx.save();
    ctx.globalAlpha = fade * (0.48 + pulse * 0.28);
    ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 3;
    circle(shootX, shootY, ControlLayout.SHOOT.radius + 8 + pulse * 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,217,59,0.10)';
    circle(shootX, shootY, ControlLayout.SHOOT.radius + pulse * 3); ctx.fill();
    circle(joy.x, joy.y, joy.radius + 12 + pulse * 7); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = fade;
    text('👆', shootX, shootY - 8, 28, '#fff', 'center', true);
    text(G.mode === 'dual' ? '弟弟：右侧点击发射' : '右侧点击发射', shootX, shootY - ControlLayout.SHOOT.radius - 22, 15, '#fff4bd', 'center', true);
    text(G.mode === 'dual' ? '哥哥：左侧拖动驾驶' : '左侧拖动驾驶', joy.x, joy.y - 91, 15, '#d9ffff', 'center', true);
    ctx.restore();
  }

  // 固定在左下区域的半透明摇杆，让小朋友明确知道拇指可在此拖动驾驶。
  function drawJoystick() {
    var cx = ControlLayout.JOYSTICK.x, cy = ControlLayout.JOYSTICK.y, baseR = ControlLayout.JOYSTICK.radius, knobR = 26, travel = 34;
    var intent = input.getJoystickIntent();
    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = 'rgba(15,20,48,0.30)';
    circle(cx, cy, baseR + 7); ctx.fill();
    ctx.fillStyle = 'rgba(145,225,225,0.18)';
    circle(cx, cy, baseR); ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,255,0.55)'; ctx.lineWidth = 3;
    circle(cx, cy, baseR); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
    circle(cx, cy, baseR * 0.78); ctx.stroke();
    text('▲', cx, cy - baseR * 0.76, 13, 'rgba(255,255,255,0.68)', 'center', true);
    text('▼', cx, cy + baseR * 0.76, 13, 'rgba(255,255,255,0.68)', 'center', true);
    text('◀', cx - baseR * 0.76, cy, 13, 'rgba(255,255,255,0.68)', 'center', true);
    text('▶', cx + baseR * 0.76, cy, 13, 'rgba(255,255,255,0.68)', 'center', true);
    var kx = cx + intent.x * travel, ky = cy + intent.y * travel;
    ctx.fillStyle = 'rgba(235,255,255,0.30)'; circle(kx, ky, knobR + 5); ctx.fill();
    var knob = ctx.createRadialGradient(kx - 8, ky - 9, 3, kx, ky, knobR);
    knob.addColorStop(0, 'rgba(255,255,255,0.92)');
    knob.addColorStop(1, 'rgba(75,178,183,0.82)');
    ctx.fillStyle = knob; circle(kx, ky, knobR); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 2; circle(kx, ky, knobR); ctx.stroke();
    ctx.restore();
  }

  function drawPauseOverlay() {
    ctx.fillStyle = 'rgba(10,8,32,0.55)'; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
    textStroke('休息一下', 210, 250, 40, '#ffffff', '#3a3370', 8);
    drawButton('resume', 110, 310, 200, 54, '▶ 继续骑车', { color: '#37c978', dark: '#23965a', size: 21 });
    drawButton('restart', 110, 380, 200, 54, '🔄 重新开始', { color: '#ff9a3d', dark: '#e0641e', size: 21 });
    drawButton('soundBtn', 110, 450, 200, 54, muted ? '🔊 打开声音' : '🔇 关掉声音', { color: '#5a7de0', dark: '#3d5cb5', size: 20 });
    drawButton('homeBtn', 110, 520, 200, 54, '🏠 回主页', { color: '#8f8ac9', dark: '#6f6aa8', size: 21 });
  }
  function drawOverOverlay() {
    drawPlaySceneOnly();
    panel(36, 165, 348, 425);
    text('😜', 210, 226, 36, '#fff', 'center');
    text(G.failTitle, 210, 268, 24, '#e0641e', 'center', true);
    text('骑到 ' + Math.round(G.progress * 100) + '% · 点亮 💡×' + G.lights, 210, 306, 17, '#2b2b3a', 'center', true);
    text('得分 ⭐ ' + G.score + '   最高 🏆 ' + S.best, 210, 338, 17, '#8a7f72', 'center', false);
    text('车可以倒，兄弟不能散！', 210, 374, 17, '#1b9a8d', 'center', true);
    drawButton('again', 70, 400, 280, 54, '🔄 再来一局', { color: '#ff9a3d', dark: '#e0641e', size: 22 });
    if (!G.shareUsed) drawButton('shareHelp', 70, 466, 280, 54, '📣 叫兄弟来挑战', { color: '#37c978', dark: '#23965a', size: 20 });
    drawButton('homeBtn2', 70, 532 - (G.shareUsed ? 66 : 0), 280, 50, '🏠 回主页', { color: '#8f8ac9', dark: '#6f6aa8', size: 20 });
  }
  function drawJourneyOverlay() {
    // Keep the chapter transition bright and readable; do not dim the whole screen.
    drawAdventureMapOverlay(true);
    // Map controls are decorative during this story sequence; only journey actions are interactive.
    buttons = [];
    var pose = JourneySystem.pose(journey.from, journey.to, journey.elapsed);
    var lampCount = JourneySystem.litLampCount(journey.elapsed, journey.from);
    var lampPositions = [
      { x: 180, y: 463 }, { x: 225, y: 443 }, { x: 192, y: 416 },
      { x: 226, y: 392 }, { x: 202, y: 365 }, { x: 250, y: 338 }
    ];
    for (var lampIndex = 0; lampIndex < lampPositions.length; lampIndex++) {
      var lamp = lampPositions[lampIndex];
      var lit = lampIndex < lampCount;
      ctx.save();
      if (lit) {
        var glow = ctx.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, 22);
        glow.addColorStop(0, 'rgba(255,239,145,0.95)');
        glow.addColorStop(1, 'rgba(255,217,59,0)');
        ctx.fillStyle = glow; circle(lamp.x, lamp.y, 22); ctx.fill();
      }
      ctx.strokeStyle = lit ? '#ffe28a' : '#7e789e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y + 9); ctx.lineTo(lamp.x, lamp.y - 7); ctx.stroke();
      ctx.fillStyle = lit ? '#fff1a1' : '#77718f'; circle(lamp.x, lamp.y - 9, 5); ctx.fill();
      if (lit && Math.sin(G.time * 8 + lampIndex) > 0.15) drawStar(lamp.x + 10, lamp.y - 17, 4, G.time * 2, '#fff4a8');
      ctx.restore();
    }

    // The brothers ride along a curved road between the two story landmarks.
    ctx.save();
    ctx.shadowColor = 'rgba(255,232,133,0.8)'; ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(255,241,177,0.92)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pose.x - 2, pose.y + 24);
    ctx.quadraticCurveTo(210, 440, pose.x + 2, pose.y - 22);
    ctx.stroke();
    ctx.restore();
    drawBike(pose.x, pose.y, 0.88);

    var chapter = CHAPTERS[journey.to];
    var headline = journey.final ? '终于到外婆家啦！' : '出发！骑向下一站！';
    panel(38, 74, 344, 72);
    textStroke(headline, 210, 99, 22, '#fff2a6', '#9a4e38', 4);
    text(journey.final ? '外婆准备好了冰凉的大西瓜' : chapter.name + ' · ' + chapter.bossName + '等你挑战', 210, 126, 13, '#ffffff', 'center', true);

    if (!JourneySystem.canSkip(journey.elapsed)) {
      text('路灯点亮中 ' + lampCount + ' / 8', 210, 535, 15, '#fff4bd', 'center', true);
      drawButton('journeySkip', 66, 558, 288, 44, '⏭ 跳过过场动画', { color: '#ff9a3d', dark: '#e0641e', size: 19 });
      drawButton('journeyHome', 120, 610, 180, 34, '回到主页', { color: '#8f8ac9', dark: '#6f6aa8', size: 16 });
    } else {
      if (journey.final) {
        drawButton('journeyReplay', 66, 558, 288, 44, '🍉 再来一趟冒险', { color: '#37c978', dark: '#23965a', size: 19 });
      } else {
        drawButton('journeyContinue', 66, 558, 288, 44, '🚲 继续前往：' + chapter.name, { color: '#ff9a3d', dark: '#e0641e', size: 19 });
      }
      drawButton('journeyHome', 120, 610, 180, 34, '回到主页', { color: '#8f8ac9', dark: '#6f6aa8', size: 16 });
    }
  }

  function drawWinOverlay() {
    drawPlaySceneOnly();
    panel(36, 170, 348, 410);
    var story = CHAPTERS[G.chapter];
    text(story.winIcon, 210, 208, 40, '#fff', 'center');
    textStroke(story.winTitle, 210, 252, 30, '#ff8c42', '#e0641e', 6);
    text(story.clearText, 210, 286, 17, '#2b2b3a', 'center', true);
    text(story.nextHint, 210, 310, 14, '#8a7f72', 'center', false);
    drawStarsRow(210, 326, G.endStars, 17);
    text('得分 ⭐ ' + G.score + '  ·  💡×' + G.lights, 210, 362, 17, '#8a7f72', 'center', false);
    if (G.chapter < CHAPTERS.length - 1) drawButton('next', 70, 390, 280, 54, '🚀 下一章：' + CHAPTERS[G.chapter + 1].name, { color: '#ff9a3d', dark: '#e0641e', size: 20 });
    else drawButton('next', 70, 390, 280, 54, '🏆 八站毕业！回第 1 章再冒险', { color: '#ff9a3d', dark: '#e0641e', size: 19 });
    drawButton('again2', 70, 456, 280, 54, '🍉 再来一趟', { color: '#37c978', dark: '#23965a', size: 21 });
    drawButton('homeBtn3', 70, 522, 280, 46, '🏠 回主页', { color: '#8f8ac9', dark: '#6f6aa8', size: 19 });
  }
  // 结算时背景只画场景（不重复画 HUD 按钮，避免误触层叠）
  function drawPlaySceneOnly() {
    var saved = buttons;
    buttons = [];
    drawBackground();
    manholes.forEach(drawManhole);
    pickups.forEach(drawPickup);
    monsters.slice().sort(function (a, b) { return a.y - b.y; }).forEach(drawMonster);
    drawBike(bike.x, bike.y, PLAYER_VISUAL_SCALE);
    drawParticles();
    buttons = saved;
  }
  function drawParticles() {
    impactEffects.forEach(function (effect) {
      var pose = GameEffects.impactPose(effect);
      if (pose.alpha <= 0) return;
      ctx.globalAlpha = pose.alpha;
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = pose.lineWidth;
      circle(effect.x, effect.y, pose.radius); ctx.stroke();
    });
    particles.forEach(function (p) {
      var a = 1 - p.t / p.life;
      ctx.globalAlpha = Math.max(0, a);
      if (p.star) drawStar(p.x, p.y, p.r + 2, p.rot, p.color);
      else { ctx.fillStyle = p.color; circle(p.x, p.y, p.r); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
  }

  /* ================= 14. 渲染主循环 ================= */
  function render() {
    buttons = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#171133';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scaleF, 0, 0, dpr * scaleF, dpr * offX, dpr * offY);
    if (G.shakeT > 0) ctx.translate(rand(-1, 1) * G.shakeT * 16, rand(-1, 1) * G.shakeT * 12);
    // 裁剪到设计区域，避免画出界
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, DESIGN_W, DESIGN_H); ctx.clip();

    if (G.state === ST_MENU) { drawMenu(); }
    else if (G.state === ST_PLAY || G.state === ST_PAUSE) {
      drawPlay();
      if (G.state === ST_PLAY) drawParticles();
    }
    else if (G.state === ST_OVER) drawOverOverlay();
    else if (G.state === ST_WIN) {
      if (journey.active) drawJourneyOverlay();
      else drawWinOverlay();
    }

    if (G.state !== ST_PLAY && G.state !== ST_PAUSE) drawFloats();
    ctx.restore();
  }
  var GameLoop = (typeof module === 'object' && module.exports)
    ? require('./core/game-loop.js') : window.GameLoop;
  if (!GameLoop) throw new Error('GameLoop failed to load');
  var FIXED_STEP = 1 / 60;
  var MAX_CATCH_UP_STEPS = 5;
  var accumulator = 0;
  var lastTs = 0;
  function frame(ts) {
    var elapsed = lastTs ? Math.max(0, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    // Avoid simulating a huge background gap; bounded catch-up keeps low-end devices responsive.
    elapsed = Math.min(elapsed, 0.25);
    var plan = GameLoop.consume(accumulator, elapsed, FIXED_STEP, MAX_CATCH_UP_STEPS);
    accumulator = plan.accumulator;
    for (var stepIndex = 0; stepIndex < plan.steps; stepIndex++) {
      if (G.state === ST_MENU) G.scroll += FIXED_STEP * 55;
      update(FIXED_STEP);
    }
    render();
    requestAnimationFrame(frame);
  }
  var raf = (typeof globalThis !== 'undefined' && globalThis.requestAnimationFrame)
    ? function (fn) { return globalThis.requestAnimationFrame(fn); }
    : function (fn) { return setTimeout(function () { fn(Date.now()); }, 16); };
  // 统一用全局 RAF 驱动（微信小游戏环境同样提供）
  (function loop(ts) { frame(ts || 0); })(0);
  function requestAnimationFrame(fn) { return raf(fn); }

  /* ================= 15. 输入：触摸 / 鼠标 / 键盘 ================= */
  function toDesign(clientX, clientY) {
    var rect = isMiniGame ? null : canvas.getBoundingClientRect();
    return input.toDesign(clientX, clientY, { isWX: isMiniGame, rect: rect, offX: offX, offY: offY, scale: scaleF });
  }
  function pressButton(x, y) {
    for (var i = buttons.length - 1; i >= 0; i--) {
      var b = buttons[i];
      // 菜单浮层打开时，只响应当前浮层自己的按钮，避免点透到底层菜单。
      if (G.state === ST_MENU && G.overlay) {
        var mapAction = G.overlay === 'map' && (b.id === 'closeMap' || b.id.indexOf('mapChapter') === 0);
        if (!mapAction && b.id !== 'closeOverlay') continue;
      }
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        handleButton(b.id);
        return true;
      }
    }
    return false;
  }
  function toggleSound() { muted = !muted; S.muted = muted; persist(); if (!muted) sfx.click(); }

  function handleButton(id) {
    ensureAudio(); sfx.click();
    if (id === 'sound' || id === 'soundBtn') { toggleSound(); return; }
    if (G.state === ST_MENU) {
      if (id === 'play1') { startRun(selectChapter, 'single'); return; }
      if (id === 'play2') { startRun(selectChapter, 'dual'); return; }
      if (id === 'help') { G.overlay = 'help'; return; }
      if (id === 'board') { G.overlay = 'board'; return; }
      if (id === 'map') { G.overlay = 'map'; return; }
      if (id === 'closeMap') { G.overlay = null; return; }
      if (id.indexOf('mapChapter') === 0) {
        var mapChapterIndex = parseInt(id.slice(10), 10);
        var mapStatus = GameRules.chapterMapStatus(mapChapterIndex, S.unlocked, S.stars);
        if (mapStatus.unlocked) { selectChapter = mapChapterIndex; G.overlay = null; sfx.pickup(); }
        else addFloat(210, 560, '先点亮前一站的路灯，再来这里！', '#ffd93b', 17, 1.4);
        return;
      }
      if (id === 'closeOverlay') { G.overlay = null; return; }
      if (id.indexOf('chapter') === 0) {
        var ci = parseInt(id.slice(7), 10);
        if (ci + 1 <= S.unlocked) { selectChapter = ci; sfx.pickup(); }
        else addFloat(210, 560, '先打完上一章，这里就解锁啦！', '#ffd93b', 18, 1.4);
        return;
      }
      if (id.indexOf('color') === 0) { S.bikeColor = parseInt(id.slice(5), 10); persist(); return; }
      return;
    }
    if (G.state === ST_PLAY) {
      if (id === 'pause') { G = GameSession.pause(G); input.releaseBikePointer(); return; }
      if (id === 'skill') { useSkill(); return; }
      return;
    }
    if (G.state === ST_PAUSE) {
      if (id === 'resume') G = GameSession.resume(G);
      else if (id === 'restart') startRun(G.chapter, G.mode);
      else if (id === 'homeBtn') setMenu();
      return;
    }
    if (G.state === ST_OVER) {
      if (id === 'again') startRun(G.chapter, G.mode);
      else if (id === 'shareHelp') { G.shareUsed = true; shareGame('我兄弟被打趴了，你来替我打！'); }
      else if (id === 'homeBtn2') setMenu();
      return;
    }
    if (G.state === ST_WIN) {
      if (id === 'journeySkip' && journey.active) {
        journey.elapsed = JourneySystem.DURATION;
      }
      else if (id === 'journeyContinue' && journey.active && !journey.final) {
        journey.active = false;
        startRun(journey.to, G.mode);
      }
      else if (id === 'journeyReplay' && journey.active && journey.final) {
        journey.active = false;
        startRun(G.chapter, G.mode);
      }
      else if (id === 'journeyHome' && journey.active) {
        journey.active = false;
        setMenu();
      }
      else if (id === 'next' && !journey.active) startRun(G.chapter < CHAPTERS.length - 1 ? G.chapter + 1 : 0, G.mode);
      else if (id === 'again2') startRun(G.chapter, G.mode);
      else if (id === 'homeBtn3') setMenu();
      return;
    }
  }
  var selectChapter = 0;

  function onDown(clientX, clientY, id) {
    ensureAudio();
    var p = toDesign(clientX, clientY);
    if (p.x < -10 || p.x > DESIGN_W + 10 || p.y < -10 || p.y > DESIGN_H + 10) return;
    if (pressButton(p.x, p.y)) return;
    // 菜单浮层打开时，点面板外关闭
    if (G.state === ST_MENU && G.overlay) { G.overlay = null; return; }
    if (G.state !== ST_PLAY) return;
    // 左侧固定圆盘是驾驶区；只接受圆盘附近的按下，避免误触。
    if (p.x < ControlLayout.SHOOT_ZONE_WIDTH) {
      if (dist2(p.x, p.y, ControlLayout.JOYSTICK.x, ControlLayout.JOYSTICK.y) <= ControlLayout.JOYSTICK.hitRadius * ControlLayout.JOYSTICK.hitRadius) {
        input.beginJoystick(id, p, { x: ControlLayout.JOYSTICK.x, y: ControlLayout.JOYSTICK.y }, ControlLayout.JOYSTICK.radius);
      }
      return;
    }
    // 右侧点中怪怪时瞄准它；点在空处则自动瞄准最近怪怪，单人也容易上手。
    var targetMonster = null;
    for (var mi = 0; mi < monsters.length; mi++) {
      var mm = monsters[mi];
      if (CollisionSystem.pointHitsMonster(p, mm)) { targetMonster = mm; break; }
    }
    if (!targetMonster) targetMonster = nearestMonster();
    if (targetMonster) shootAt(targetMonster.x, targetMonster.y);
  }
  function onMove(clientX, clientY, id) {
    if (G.state !== ST_PLAY) return;
    var p = toDesign(clientX, clientY);
    input.moveJoystick(id, p, { x: ControlLayout.JOYSTICK.x, y: ControlLayout.JOYSTICK.y }, ControlLayout.JOYSTICK.radius);
  }
  function onUp(id) { input.endPointer(id); }

  // Losing the foreground must stop gameplay and release every held control.
  // Returning to the app deliberately leaves the run paused until the player resumes.
  function pauseForLifecycle() {
    G = GameSession.pause(G);
    input.clearKeys();
    input.releaseBikePointer();
  }

  if (isMiniGame) {
    platformApi.onTouchStart(function (e) {
      (e.changedTouches || []).forEach(function (t) { onDown(t.clientX, t.clientY, t.identifier); });
    });
    platformApi.onTouchMove(function (e) {
      (e.changedTouches || []).forEach(function (t) { onMove(t.clientX, t.clientY, t.identifier); });
    });
    platformApi.onTouchEnd(function (e) {
      (e.changedTouches || []).forEach(function (t) { onUp(t.identifier); });
    });
    platformApi.onTouchCancel(function (e) {
      (e.changedTouches || []).forEach(function (t) { onUp(t.identifier); });
    });
    if (platformApi.onHide) platformApi.onHide(pauseForLifecycle);
    if (platformApi.onShow) platformApi.onShow(function () { ensureAudio(); });
    // Platform-specific passive share entry; ads are intentionally not initialized here.
    if (platformApi.onShareAppMessage) platformApi.onShareAppMessage(function () {
      return { title: SHARE_TITLES[irand(0, SHARE_TITLES.length - 1)] };
    });
  } else {
    canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); onDown(e.clientX, e.clientY, e.pointerId); });
    canvas.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && e.buttons === 0) return; onMove(e.clientX, e.clientY, e.pointerId); });
    canvas.addEventListener('pointerup', function (e) { onUp(e.pointerId); });
    canvas.addEventListener('pointercancel', function (e) { onUp(e.pointerId); });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', function (e) {
      var k = input.keyDown(e.key);
      if (k === ' ' || k.indexOf('arrow') === 0) e.preventDefault();
      if (k === 'p' || k === 'escape') {
        if (G.state === ST_PLAY) { G = GameSession.pause(G); input.releaseBikePointer(); }
        else if (G.state === ST_PAUSE) G = GameSession.resume(G);
      }
    });
    window.addEventListener('keyup', function (e) {
      input.keyUp(e.key);
    });
    window.addEventListener('blur', pauseForLifecycle);
    window.addEventListener('pagehide', pauseForLifecycle);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pauseForLifecycle();
    });
  }

  setMenu();
})();
