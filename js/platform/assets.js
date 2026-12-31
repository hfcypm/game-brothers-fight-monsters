/* Lightweight image loader shared by WeChat Mini Game and browser preview. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameAssets = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DEFAULT_ASSETS = {
    heroBike: 'assets/art/hero-bike.svg',
    monsterGulu: 'assets/art/monster-gulu.svg',
    monsterGuluSheet: 'assets/art/monster-gulu-sheet.svg',
    monsterBoss: 'assets/art/monster-boss.svg',
    monsterHomework: 'assets/art/monster-homework.svg',
    monsterMosquitoSheet: 'assets/art/monster-mosquito-sheet.svg',
    monsterBossAlley: 'assets/art/boss-alley-troublemaker.svg',
    monsterBossMosquito: 'assets/art/boss-mosquito-captain.svg',
    monsterBossHomework: 'assets/art/boss-homework-doctor.svg',
    monsterBossTwins: 'assets/art/boss-bridge-twins.svg',
    monsterBossGeneral: 'assets/art/boss-oldtown-general.svg',
    monsterBossFunfair: 'assets/art/boss-cotton-cyclone.svg',
    monsterBossFirefly: 'assets/art/boss-firefly-queen.svg',
    monsterBossKing: 'assets/art/boss-blackout-king.svg',
    adventureMap: 'assets/art/adventure-world-map.svg'
  };

  function createAssetManager(options) {
    options = options || {};
    var createImage = options.createImage;
    var definitions = options.assets || DEFAULT_ASSETS;
    var images = {};
    var states = {};
    var failures = {};

    function load() {
      Object.keys(definitions).forEach(function (name) {
        if (states[name] === 'loading' || states[name] === 'loaded') return;
        if (typeof createImage !== 'function') { states[name] = 'unavailable'; return; }
        var image;
        try { image = createImage(); }
        catch (error) { states[name] = 'failed'; failures[name] = error; return; }
        if (!image) { states[name] = 'unavailable'; return; }
        states[name] = 'loading';
        images[name] = image;
        image.onload = function () { states[name] = 'loaded'; };
        image.onerror = function (error) {
          states[name] = 'failed';
          failures[name] = error || new Error('Image failed: ' + name);
        };
        try { image.src = definitions[name]; }
        catch (error) { states[name] = 'failed'; failures[name] = error; }
      });
      return api;
    }

    var api = {
      load: load,
      get: function (name) { return states[name] === 'loaded' ? images[name] : null; },
      getState: function (name) { return states[name] || 'idle'; },
      getError: function (name) { return failures[name] || null; },
      isReady: function (name) { return states[name] === 'loaded'; },
      names: function () { return Object.keys(definitions); }
    };
    return api;
  }

  return { DEFAULT_ASSETS: DEFAULT_ASSETS, createAssetManager: createAssetManager };
});
