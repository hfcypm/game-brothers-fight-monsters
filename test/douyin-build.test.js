'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var { execFileSync } = require('node:child_process');

var root = path.resolve(__dirname, '..');
var output = path.join(root, 'dist', 'douyin');

test('Douyin build creates a self-contained native mini-game project', function () {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-douyin.js')], { cwd: root });
  ['game.js', 'game.json', 'project.config.json', 'js/main.js', 'js/platform/storage.js', 'assets/art/adventure-world-map.svg']
    .forEach(function (file) {
      assert.equal(fs.existsSync(path.join(output, file)), true, file + ' should be included');
    });
  var config = JSON.parse(fs.readFileSync(path.join(output, 'project.config.json'), 'utf8'));
  assert.equal(config.douyinProjectType, 'native');
  assert.equal(config.projectname, '少年骑车打怪');
  var entry = fs.readFileSync(path.join(output, 'game.js'), 'utf8');
  assert.match(entry, /require\('\.\/js\/main\.js'\)/);
});
