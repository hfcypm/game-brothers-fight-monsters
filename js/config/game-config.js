/* Immutable balance and presentation configuration shared by game clients. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameConfig = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var chapters = [
    { name: '巷子口', sceneStyle: 'alley', sub: '第一盏灯亮了，出发！', winIcon: '🏮', winTitle: '第一盏灯，点亮啦！', clearText: '巷口的第一盏灯亮啦！', nextHint: '下一站：小公园，听说有蚊子怪！', duration: 69, spawn: 1.38, speed: 0.94, boss: true, bossHp: 2000, bossAt: 0.56, bossName: '巷口捣蛋王', bg: '#232257' },
    { name: '小公园', sceneStyle: 'park', sub: '穿过滑梯和秋千，别让蚊子叮到！', winIcon: '🌳', winTitle: '公园灯光恢复啦！', clearText: '蚊子怪队长被赶跑啦！', nextHint: '下一站：热闹的夜市街！', duration: 75, spawn: 1.30, speed: 0.99, boss: true, bossHp: 2000, bossAt: 0.59, bossName: '蚊子怪队长', bg: '#193d46' },
    { name: '热闹夜市', sceneStyle: 'night-market', sub: '摊位灯笼亮起来，作业怪也来捣乱！', winIcon: '🎆', winTitle: '夜市又热闹起来啦！', clearText: '夜市的灯火重新亮起！', nextHint: '下一站：河边小桥，继续出发！', duration: 81, spawn: 1.18, speed: 1.04, boss: true, bossHp: 2000, bossAt: 0.62, bossName: '作业怪博士', bg: '#392044' },
    { name: '河边小桥', sceneStyle: 'riverside', sub: '桥上的灯快熄灭了，兄弟一起守住！', winIcon: '🌉', winTitle: '小桥重新亮起来啦！', clearText: '熄灯大王的左右手被打败啦！', nextHint: '下一站：老街广场，继续追光！', duration: 87, spawn: 1.10, speed: 1.09, boss: true, bossHp: 2000, bossAt: 0.65, bossName: '桥头双子怪', bg: '#183b55' },
    { name: '老街广场', sceneStyle: 'old-town', sub: '最后一片街区，怪物们一起出现了！', winIcon: '🏮', winTitle: '老街的灯火全亮啦！', clearText: '兄弟俩守住了老街广场！', nextHint: '下一站：彩灯游乐园，去坐旋转木马！', duration: 93, spawn: 1.02, speed: 1.14, boss: true, bossHp: 2000, bossAt: 0.67, bossName: '老街守灯将军', bg: '#43253d' },
    { name: '彩灯游乐园', sceneStyle: 'funfair', sub: '旋转木马和摩天轮都被怪怪弄暗了！', winIcon: '🎡', winTitle: '游乐园重新闪闪发光！', clearText: '旋风棉花糖怪被打散啦！', nextHint: '下一站：萤火虫山谷，追上最后的黑暗！', duration: 96, spawn: 0.98, speed: 1.18, boss: true, bossHp: 2000, bossAt: 0.68, bossName: '旋风棉花糖怪', bg: '#30245f' },
    { name: '萤火虫山谷', sceneStyle: 'firefly-valley', sub: '萤火虫迷路了，兄弟俩帮它们找回灯光！', winIcon: '✨', winTitle: '山谷里的萤火虫回家啦！', clearText: '暗夜萤火虫王终于熄灭了黑暗！', nextHint: '最后一站：外婆家！熄灯大王就在前面！', duration: 99, spawn: 0.94, speed: 1.22, boss: true, bossHp: 2000, bossAt: 0.69, bossName: '暗夜萤火虫王', bg: '#173c50' },
    { name: '外婆家', sceneStyle: 'grandma-yard', sub: '熄灯大王守着最后一盏灯！', winIcon: '🍉', winTitle: '外婆的西瓜，真甜！', clearText: '熄灯大王被打败啦！整条街都亮了！', nextHint: '八站冒险圆满结束，回家吃西瓜！', duration: 102, spawn: 0.90, speed: 1.26, boss: true, bossHp: 2000, bossAt: 0.70, bossName: '熄灯大王', bg: '#1c1a45' }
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
