/* Storage adapter shared by WeChat Mini Game and browser preview. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameStorage = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function createStorage(target) {
    if (!target) throw new Error('A storage target is required');
    var isNativeMiniGame = typeof target.getStorageSync === 'function' && typeof target.setStorageSync === 'function';
    return {
      get: function (key, fallback) {
        try {
          var raw = isNativeMiniGame ? target.getStorageSync(key) : target.getItem(key);
          if (raw === '' || raw == null) return fallback;
          return typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch (error) { return fallback; }
      },
      set: function (key, value) {
        try {
          var raw = JSON.stringify(value);
          if (isNativeMiniGame) target.setStorageSync(key, raw);
          else target.setItem(key, raw);
          return true;
        } catch (error) { return false; }
      }
    };
  }
  return { createStorage: createStorage };
}));
