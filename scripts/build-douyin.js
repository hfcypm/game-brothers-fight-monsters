'use strict';

// Assemble a self-contained Douyin Mini Game project while keeping the source
// game logic shared with the WeChat and browser builds.
var fs = require('node:fs');
var path = require('node:path');

var root = path.resolve(__dirname, '..');
var output = path.join(root, 'dist', 'douyin');

function copy(source, destination) {
  fs.cpSync(path.join(root, source), path.join(output, destination || source), {
    recursive: true,
    filter: function (entry) {
      return !entry.endsWith(path.sep + '.DS_Store');
    }
  });
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
copy('game.js');
copy('platforms/douyin/game.json', 'game.json');
copy('platforms/douyin/project.config.json', 'project.config.json');
copy('js');
copy('assets');

console.log('Douyin Mini Game project generated at dist/douyin');
