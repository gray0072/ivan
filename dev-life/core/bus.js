'use strict';

// Dev Life — core/bus.js: the tiny event bus between the logic and what sits on top of it. sim/ emits what
// happened as a named event with plain data (spec/contracts.md › Events: the names and their payloads);
// ui/sounds.js, the HUD, the scene's pop-ups, game.js and the Node tools listen. With nothing subscribed an
// event does nothing, so the sim runs silent and headless. Owner: the integrator (frozen contract).
//
//   const off = Bus.on('skillUp', (d) => …);   off() unsubscribes
//   Bus.on('*', (d, type) => …)               every event (the bot's log, a debug view)
//   Bus.emit('skillUp', { skill: 'backend', level: 5 })
//   Bus.mute(true) … Bus.mute(false)           nothing is delivered (a fast-forward, a generated life)

const Bus = (() => {
  const listeners = {};
  let muted = 0;

  function on(type, fn) {
    (listeners[type] = listeners[type] || []).push(fn);
    return () => off(type, fn);
  }
  function once(type, fn) {
    const off1 = on(type, (d, t) => { off1(); fn(d, t); });
    return off1;
  }
  function off(type, fn) {
    const list = listeners[type];
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  }
  function emit(type, data) {
    if (muted) return;
    const d = data || {};
    const list = listeners[type];
    if (list) for (const fn of list.slice()) fn(d, type);
    const all = listeners['*'];
    if (all) for (const fn of all.slice()) fn(d, type);
  }
  // nested: every mute(true) needs its mute(false)
  function mute(on1) { muted += on1 ? 1 : -1; if (muted < 0) muted = 0; }
  function isMuted() { return muted > 0; }
  // drop every listener (the Node tools between two lives)
  function clear() { for (const k of Object.keys(listeners)) delete listeners[k]; muted = 0; }

  return { on, once, off, emit, mute, isMuted, clear };
})();
