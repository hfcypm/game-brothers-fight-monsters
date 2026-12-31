'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const GameAssets = require('../js/platform/assets.js');

test('asset manager exposes an image only after it has loaded', () => {
  const created = [];
  const manager = GameAssets.createAssetManager({
    assets: { hero: 'hero.svg' },
    createImage: () => { const image = {}; created.push(image); return image; }
  });
  manager.load();
  assert.equal(manager.getState('hero'), 'loading');
  assert.equal(manager.get('hero'), null);
  assert.equal(created[0].src, 'hero.svg');
  created[0].onload();
  assert.equal(manager.isReady('hero'), true);
  assert.equal(manager.get('hero'), created[0]);
});

test('asset manager records image errors without throwing into the game loop', () => {
  const manager = GameAssets.createAssetManager({
    assets: { broken: 'broken.svg' },
    createImage: () => ({ set src(value) { throw new Error('decode failed'); } })
  });
  manager.load();
  assert.equal(manager.getState('broken'), 'failed');
  assert.match(manager.getError('broken').message, /decode failed/);
});

test('asset manager reports unavailable image factories safely', () => {
  const manager = GameAssets.createAssetManager({ assets: { hero: 'hero.svg' } });
  manager.load();
  assert.equal(manager.getState('hero'), 'unavailable');
  assert.equal(manager.get('hero'), null);
});

test('default asset manifest includes the animated gulu sprite sheet', () => {
  assert.equal(GameAssets.DEFAULT_ASSETS.monsterGuluSheet, 'assets/art/monster-gulu-sheet.svg');
});

test('default asset manifest includes the dedicated homework monster artwork', () => {
  assert.equal(GameAssets.DEFAULT_ASSETS.monsterHomework, 'assets/art/monster-homework.svg');
});

test('default asset manifest includes the animated mosquito sprite sheet', () => {
  assert.equal(GameAssets.DEFAULT_ASSETS.monsterMosquitoSheet, 'assets/art/monster-mosquito-sheet.svg');
});

test('default asset manifest includes eight distinct chapter boss illustrations', () => {
  assert.deepEqual([
    GameAssets.DEFAULT_ASSETS.monsterBossAlley,
    GameAssets.DEFAULT_ASSETS.monsterBossMosquito,
    GameAssets.DEFAULT_ASSETS.monsterBossHomework,
    GameAssets.DEFAULT_ASSETS.monsterBossTwins,
    GameAssets.DEFAULT_ASSETS.monsterBossGeneral,
    GameAssets.DEFAULT_ASSETS.monsterBossFunfair,
    GameAssets.DEFAULT_ASSETS.monsterBossFirefly,
    GameAssets.DEFAULT_ASSETS.monsterBossKing
  ], [
    'assets/art/boss-alley-troublemaker.svg',
    'assets/art/boss-mosquito-captain.svg',
    'assets/art/boss-homework-doctor.svg',
    'assets/art/boss-bridge-twins.svg',
    'assets/art/boss-oldtown-general.svg',
    'assets/art/boss-cotton-cyclone.svg',
    'assets/art/boss-firefly-queen.svg',
    'assets/art/boss-blackout-king.svg'
  ]);
});

test('default asset manifest includes the illustrated six-stop adventure world map', () => {
  assert.equal(GameAssets.DEFAULT_ASSETS.adventureMap, 'assets/art/adventure-world-map.svg');
});
