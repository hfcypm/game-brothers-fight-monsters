'use strict';
var fs = require('node:fs');
var path = require('node:path');
var root = path.resolve(__dirname, '..');
var output = path.join(root, 'dist', 'douyin');
var forbiddenRequire = /require\s*\(\s*['"](?:node:|(?:assert|child_process|fs|path|os|process|worker_threads)(?:\/[^'"]*)?)['"]\s*\)/;
function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(function (entry) {
    var absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  });
}
if (!fs.existsSync(path.join(output, 'game.js'))) throw new Error('Douyin output is missing. Run npm run build:douyin first.');
['test', 'scripts', 'node_modules'].forEach(function (directory) {
  if (fs.existsSync(path.join(output, directory))) throw new Error('Node-only directory was copied into the Douyin project: ' + directory);
});
var jsFiles = walk(output).filter(function (file) { return file.endsWith('.js'); });
var violations = [];
jsFiles.forEach(function (file) {
  if (forbiddenRequire.test(fs.readFileSync(file, 'utf8'))) violations.push(path.relative(output, file));
});
if (violations.length) throw new Error('Node.js-only require() detected: ' + violations.join(', '));
console.log('Douyin runtime check passed (' + jsFiles.length + ' JavaScript files; no Node.js-only modules).');
