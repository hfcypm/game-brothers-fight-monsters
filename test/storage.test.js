'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var storage = require('../js/platform/storage.js');

test('browser storage serializes and restores values', function () {
  var data = {};
  var target = {
    getItem: function (key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem: function (key, value) { data[key] = value; }
  };
  var store = storage.createStorage(target);
  assert.equal(store.get('missing', 7), 7);
  assert.equal(store.set('save', { score: 42 }), true);
  assert.deepEqual(store.get('save', null), { score: 42 });
});

test('WeChat storage uses synchronous platform methods', function () {
  var data = {};
  var target = {
    getStorageSync: function (key) { return data[key] || ''; },
    setStorageSync: function (key, value) { data[key] = value; }
  };
  var store = storage.createStorage(target);
  store.set('save', [1, 2, 3]);
  assert.deepEqual(store.get('save', []), [1, 2, 3]);
});

test('corrupt values and platform exceptions fall back safely', function () {
  var store = storage.createStorage({
    getItem: function () { return '{broken'; },
    setItem: function () { throw new Error('quota'); }
  });
  assert.deepEqual(store.get('save', []), []);
  assert.equal(store.set('save', {}), false);
});

test('Douyin storage accepts native synchronous API values', function () {
  var data = {};
  var target = {
    getStorageSync: function (key) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) throw new Error('not found');
      return data[key];
    },
    setStorageSync: function (key, value) { data[key] = value; }
  };
  var store = storage.createStorage(target);
  assert.equal(store.set('save', { unlocked: 4 }), true);
  assert.deepEqual(store.get('save', null), { unlocked: 4 });
});
