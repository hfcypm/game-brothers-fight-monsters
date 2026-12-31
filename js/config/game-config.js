/* Immutable balance and presentation configuration shared by game clients. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameConfig = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var chapters = [
    { name: '巷子口', sceneStyle: 'alley', sub: '第一盏灯亮了，出发！', winIcon: '🏮', winTitle: '第一盏灯，点亮啦！', clearText: '巷口的第一盏灯亮啦！', nextHint: '下一站：热闹的夜市街！', duration: 34, spawn: 1.15, speed: 0.95, boss: false, bg: '#232257' },
    { name: '夜市街', sceneStyle: 'night-market', sub: '烤串摊的灯泡也在发光！', winIcon: '🎆', winTitle: '夜市又热闹起来啦！', clearText: '夜市的灯火重新亮起！', nextHint: '下一站：外婆家，西瓜在等我们！', duration: 40, spawn: 0.90, speed: 1.12, boss: false, bg: '#2b1d4e' },
    { name: '外婆家', sceneStyle: 'grandma-yard', sub: '熄灯大王守着最后一盏灯！', winIcon: '🍉', winTitle: '外婆的西瓜，真甜！', clearText: '熄灯大王被打败啦！', nextHint: '整条街都亮了，回家吃西瓜！', duration: 48, spawn: 0.80, speed: 1.22, boss: true, bg: '#1c1a45' }
  ];
  var failTitles = ['翻车了！', '哥，我还没打够！', '车可以倒，兄弟不能散。', '咕噜怪：嘿嘿，光归我了。'];
  var shareTitles = [
    '我跟我兄弟骑车打了一路怪，你敢来吗？',
    '一台手机两个人，能撑过第几关？',
    '我兄弟被打趴了，你来替我打！',
    '兄弟齐心，路灯全亮——你俩行不行？',
    '别划走，就一局，30 秒。',
    '这条街的灯，就靠哥俩了。'
  ];
  var praise = ['啪——中了！', '好准！', '小霖真厉害！', '灯亮啦！', '哥俩配合得真好！'];
  var bikeColors = ['#ff5a4e', '#3aa0ff', '#37c978', '#ffb020'];
  function getChapter(index) {
    return chapters[index] || chapters[0];
  }
  return {
    getChapter: getChapter,
    CHAPTERS: Object.freeze(chapters.map(function (item) { return Object.freeze(item); })),
    FAIL_TITLES: Object.freeze(failTitles),
    SHARE_TITLES: Object.freeze(shareTitles),
    PRAISE: Object.freeze(praise),
    BIKE_COLORS: Object.freeze(bikeColors)
  };
}));
