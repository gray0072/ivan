'use strict';

// ============================================================
// Aeropilot — the player's choices, each remembered under its own
// localStorage key: difficulty, sound, view, and how to steer.
// A change is told by the event `setting` { name, value }.
// ============================================================

const Settings = (() => {
  const PREFIX = 'flightSimulator.';
  // name: [the default, the values allowed]
  const KNOWN = {
    difficulty: ['easy', DIFFICULTIES],
    sound: ['on', ['on', 'off']],
    view: ['cockpit', ['cockpit', 'chase']],
    invert: ['off', ['off', 'on']],
    tilt: ['off', ['off', 'on']]
  };
  const now = {};
  for (const name of Object.keys(KNOWN)) {
    let v = null;
    try { v = localStorage.getItem(PREFIX + name); } catch (e) { /* storage blocked */ }
    now[name] = KNOWN[name][1].includes(v) ? v : KNOWN[name][0];
  }
  return {
    get(name) { return now[name]; },
    is(name) { return now[name] === 'on'; },
    set(name, value) {
      if (!KNOWN[name][1].includes(value) || now[name] === value) return;
      now[name] = value;
      try { localStorage.setItem(PREFIX + name, value); } catch (e) { /* private mode: not remembered */ }
      GameEvents.emit('setting', { name, value });
    },
    toggle(name) { this.set(name, KNOWN[name][1].find((v) => v !== now[name])); }
  };
})();
