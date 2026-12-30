'use strict';

// Hill Courier — the controls of the driving: the arrow keys or A / D, Space the horn, ↑ / W / Shift the gadget, and on a
// touch screen two big zones: the left lower part of the screen is the brake, the right one the gas, with round buttons for the
// horn and the gadget above the brake. Every finger is followed by its own id, so gas and horn work together and a finger may slide
// from one pedal to the other. game.js reads Input.read() for each step of the sim. Also: fullscreen on a phone.

const isCoarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

function enterFullscreen() {
  if (!isCoarsePointer || document.fullscreenElement || document.webkitFullscreenElement) return;
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  try {
    const p = req.call(el, { navigationUI: 'hide' });
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* unsupported (iPhone Safari): the game still works windowed */ }
}

const Input = (() => {
  const keys = {};
  const fingers = new Map();        // pointerId -> 'gas' | 'brake' | 'horn' | 'gadget'
  const out = { gas: 0, brake: 0, horn: false, gadget: false };
  const KEYS = { gas: ['ArrowRight', 'KeyD'], brake: ['ArrowLeft', 'KeyA'], horn: ['Space'], gadget: ['ArrowUp', 'KeyW', 'ShiftLeft', 'ShiftRight'] };
  const PEDALS = ['gas', 'brake', 'horn', 'gadget'];
  let pads = null;
  let touchUsed = isCoarsePointer;

  function which(x, y) {
    const el = document.elementFromPoint(x, y);
    const b = el && el.closest && el.closest('[data-pedal]');
    if (b) return b.dataset.pedal;
    return x < window.innerWidth / 2 ? 'brake' : 'gas';
  }
  function light() {
    if (!pads) return;
    const on = new Set(fingers.values());
    pads.querySelectorAll('[data-pedal]').forEach((b) => b.classList.toggle('down', on.has(b.dataset.pedal)));
  }
  // the zone element lies over the lower part of the driving screen
  function bind(zone) {
    pads = zone;
    zone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      if (e.pointerType !== 'mouse') showPads(true);
      try { zone.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
      fingers.set(e.pointerId, which(e.clientX, e.clientY));
      light();
    });
    zone.addEventListener('pointermove', (e) => {
      const was = fingers.get(e.pointerId);
      if (was !== 'gas' && was !== 'brake') return;
      const now = which(e.clientX, e.clientY);
      if ((now === 'gas' || now === 'brake') && now !== was) { fingers.set(e.pointerId, now); light(); }
    });
    const up = (e) => { if (fingers.delete(e.pointerId)) light(); };
    zone.addEventListener('pointerup', up);
    zone.addEventListener('pointercancel', up);
    zone.addEventListener('lostpointercapture', up);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
    zone.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    showPads(touchUsed);
  }
  function showPads(on) {
    touchUsed = on;
    document.documentElement.classList.toggle('touch', on);
  }
  const held = (what) => KEYS[what].some((c) => keys[c]);
  function finger(what) { for (const v of fingers.values()) if (v === what) return true; return false; }

  function read() {
    out.gas = held('gas') || finger('gas') ? 1 : 0;
    out.brake = held('brake') || finger('brake') ? 1 : 0;
    out.horn = held('horn') || finger('horn');
    out.gadget = held('gadget') || finger('gadget');
    return out;
  }
  function clear() { for (const k in keys) keys[k] = false; fingers.clear(); light(); }

  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', clear);

  return {
    bind, read, clear,
    // a key pressed while driving; true when it belongs to the driving
    press(e) {
      if (!PEDALS.some((p) => KEYS[p].includes(e.code))) return false;
      keys[e.code] = true;
      return true;
    },
    get touch() { return touchUsed; }
  };
})();
