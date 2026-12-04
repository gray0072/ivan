'use strict';

// Sky Hub — a tiny event bus between the logic and what sits on top of it (copied from city-builder). sim/ emits what
// happened (placed, completed, lineBuilt, night, dawn, cantBuild… — the list with their data is in spec/code.md);
// ui/sounds.js, ui/ and game.js listen and play sounds or show messages. With no listeners an event does nothing, so
// the logic runs silent and headless (in Node). `off` removes a listener; `clear` drops all (the Node tools between runs).

const GameEvents = (() => {
  let listeners = {};
  function on(type, fn) { (listeners[type] = listeners[type] || []).push(fn); return fn; }
  function off(type, fn) { const l = listeners[type]; if (l) listeners[type] = l.filter((f) => f !== fn); }
  function emit(type, data) {
    const list = listeners[type];
    if (list) for (const fn of list.slice()) fn(data || {});
  }
  function clear() { listeners = {}; }
  return { on, off, emit, clear };
})();
