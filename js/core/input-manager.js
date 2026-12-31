/* Normalize platform input without depending on game state or rendering. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.InputManager = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function clamp(value, min, max) {
    return value < min ? min : (value > max ? max : value);
  }

  function normalizeKey(key) {
    return String(key || '').toLowerCase();
  }

  function create() {
    var keys = Object.create(null);
    var bikePointerId = null;
    var bikeOffset = { x: 0, y: 0 };
    var joystickPointerId = null;
    var joystickIntent = { x: 0, y: 0 };

    function target(point) {
      return {
        x: clamp(point.x + bikeOffset.x, 72, 348),
        y: clamp(point.y + bikeOffset.y, 360, 688)
      };
    }

    return {
      keyDown: function (key) {
        var normalized = normalizeKey(key);
        keys[normalized] = true;
        if (normalized === ' ') keys.space = true;
        return normalized;
      },
      keyUp: function (key) {
        var normalized = normalizeKey(key);
        keys[normalized] = false;
        if (normalized === ' ') keys.space = false;
        return normalized;
      },
      clearKeys: function () {
        Object.keys(keys).forEach(function (key) { keys[key] = false; });
      },
      getKeyboardIntent: function () {
        return {
          x: (keys.arrowleft || keys.a ? -1 : 0) + (keys.arrowright || keys.d ? 1 : 0),
          y: (keys.arrowup || keys.w ? -1 : 0) + (keys.arrowdown || keys.s ? 1 : 0),
          shoot: !!(keys[' '] || keys.space)
        };
      },
      toDesign: function (clientX, clientY, viewport) {
        var x = clientX, y = clientY;
        if (!viewport.isWX && viewport.rect) {
          x -= viewport.rect.left;
          y -= viewport.rect.top;
        }
        return {
          x: (x - viewport.offX) / viewport.scale,
          y: (y - viewport.offY) / viewport.scale
        };
      },
      beginBikeDrag: function (pointerId, point, bikeX, bikeY) {
        if (bikePointerId !== null) return null;
        bikePointerId = pointerId;
        bikeOffset.x = bikeX - point.x;
        bikeOffset.y = bikeY - point.y;
        return target(point);
      },
      moveBikeDrag: function (pointerId, point) {
        if (pointerId !== bikePointerId) return null;
        return target(point);
      },
      beginJoystick: function (pointerId, point, center, radius) {
        if (joystickPointerId !== null) return null;
        joystickPointerId = pointerId;
        return this.moveJoystick(pointerId, point, center, radius);
      },
      moveJoystick: function (pointerId, point, center, radius) {
        if (pointerId !== joystickPointerId) return null;
        var dx = point.x - center.x;
        var dy = point.y - center.y;
        var length = Math.sqrt(dx * dx + dy * dy);
        var max = Math.max(1, radius);
        if (length > max) { dx = dx / length * max; dy = dy / length * max; }
        joystickIntent.x = dx / max;
        joystickIntent.y = dy / max;
        return { x: joystickIntent.x, y: joystickIntent.y };
      },
      getJoystickIntent: function () {
        return { x: joystickIntent.x, y: joystickIntent.y };
      },
      endPointer: function (pointerId) {
        if (pointerId === joystickPointerId) {
          joystickPointerId = null;
          joystickIntent.x = 0;
          joystickIntent.y = 0;
          return true;
        }
        if (pointerId !== bikePointerId) return false;
        bikePointerId = null;
        return true;
      },
      hasBikePointer: function () { return bikePointerId !== null; },
      hasJoystickPointer: function () { return joystickPointerId !== null; },
      releaseBikePointer: function () {
        bikePointerId = null;
        bikeOffset.x = 0;
        bikeOffset.y = 0;
        joystickPointerId = null;
        joystickIntent.x = 0;
        joystickIntent.y = 0;
      }
    };
  }

  return { create: create, normalizeKey: normalizeKey };
}));
