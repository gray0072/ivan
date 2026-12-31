'use strict';

// Vesper Drive — the controls: keyboard, gamepad and touch become one object. Input.read(dt), once a frame while driving, returns
//   { steer −1…1 (+ = right), gas, brake 0…1, hand, nitro, shift −1|0|1, manual, horn, lights, pressed: { act, map, camera, rewind, pause, station, song } }
// (the same object every time; `pressed` are single presses and live for one read, `shift` lives until game.js sets it to 0 after a step). Input.menu(dt) gives the gamepad in a
// screen. On a touch screen: a finger in the left half is a floating stick for steering (ui/touch.js draws it), a finger held in
// the right half is nitro (gas, when the automatic gas is off), the round buttons carry data-hold or data-press. The automatic gas waits for the
// first finger of every drive (Input.waiting; a race does not wait, game.js calls Input.go): the car never leaves before the player is there.

const isCoarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

// phones and tablets only, from a press; where it is not allowed (iPhone) the game goes on in the window
function enterFullscreen() {
  if (!isCoarsePointer || document.fullscreenElement || document.webkitFullscreenElement) return;
  const el = document.documentElement, ask = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!ask) return;
  try {
    const p = ask.call(el, { navigationUI: 'hide' });
    if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
  } catch (e) { /* not supported */ }
}

const Input = (() => {
  const KEYS = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'],
    hand: ['Space'], nitro: ['ShiftLeft', 'ShiftRight'], horn: ['KeyH'], lights: ['KeyL']
  };
  const PRESS = { KeyE: 'up', KeyQ: 'down', KeyR: 'rewind', KeyC: 'camera', KeyM: 'map', KeyB: 'station', KeyN: 'song', Enter: 'act', NumpadEnter: 'act', KeyF: 'act', Escape: 'pause', KeyP: 'pause' };
  const HELD = new Set(Object.values(KEYS).flat());
  const keys = {};
  const joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
  const hold = { right: new Set(), brake: new Set(), hand: new Set(), nitro: new Set(), horn: new Set() };
  const once = {};                                       // presses since the last read
  const out = { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, shift: 0, manual: false, horn: false, lights: false, pressed: { act: false, map: false, camera: false, rewind: false, station: false, song: false, pause: false } };
  let on = false, rest = true, keySteer = 0, last = isCoarsePointer ? 'touch' : 'keys';

  const held = (n) => KEYS[n].some((c) => keys[c]);
  const curve = (v, dead, pow) => { const a = Math.min(1, Math.abs(v)); return a <= dead ? 0 : Math.sign(v) * Math.pow((a - dead) / (1 - dead), pow); };
  function used(what) {                                  // the hints and the touch buttons follow what the player really uses
    if (last === what) return;
    last = what;
    document.documentElement.classList.toggle('touch', what === 'touch');
    for (const fn of api.listeners) fn(what);
  }

  // ---------- the keyboard ----------
  // game.js passes the keys of a drive here; true: the key belongs to the driving
  function key(e) {
    if (HELD.has(e.code)) { keys[e.code] = true; used('keys'); return true; }
    const p = PRESS[e.code];
    if (!p) return false;
    if (!e.repeat) once[p] = true;
    used('keys');
    return true;
  }
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => release());

  // ---------- fingers ----------
  const layer = () => document.getElementById('touch');
  function light() {
    const l = layer();
    if (l) l.querySelectorAll('[data-hold]').forEach((b) => b.classList.toggle('down', hold[b.dataset.hold].size > 0));
  }
  function start(e) {
    used('touch');
    if (!on || !e.target.closest || e.target.closest('#screen, #dialog, #hud [data-act]')) return;
    if (e.cancelable) e.preventDefault();
    rest = false;
    for (const t of e.changedTouches) {
      const b = t.target.closest('[data-hold], [data-press]');
      if (b && b.dataset.press) { once[b.dataset.press] = true; b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 140); }
      else if (b) hold[b.dataset.hold].add(t.identifier);
      else if (t.clientX < innerWidth / 2) { if (joy.id === null) { joy.id = t.identifier; joy.x0 = joy.x = t.clientX; joy.y0 = joy.y = t.clientY; } }
      else hold.right.add(t.identifier);
    }
    light();
  }
  function move(e) {
    if (!on) return;
    if (e.cancelable && !(e.target.closest && e.target.closest('#screen, #dialog'))) e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === joy.id) {
      joy.x = t.clientX; joy.y = t.clientY;
      // a thumb that goes further takes the stick along, so the way back is short
      const over = Math.abs(joy.x - joy.x0) - JOY.r * 1.2;
      if (over > 0) joy.x0 += Math.sign(joy.x - joy.x0) * over;
    }
  }
  function end(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) joy.id = null;
      for (const k in hold) hold[k].delete(t.identifier);
    }
    light();
  }
  document.addEventListener('touchstart', start, { passive: false });
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
  document.addEventListener('contextmenu', (e) => { if (isCoarsePointer) e.preventDefault(); });

  // ---------- the gamepad (standard mapping) ----------
  const PAD = { nitro: 0, hand: 1, act: 2, camera: 3, down: 4, up: 5, brake: 6, gas: 7, map: 8, pause: 9, horn: 10, lights: 11, rewind: 12 };
  const was = [];
  function pad() {
    const all = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of all) if (p && p.connected && p.mapping === 'standard') return p;
    return null;
  }
  const val = (p, i) => (p.buttons[i] ? p.buttons[i].value : 0);
  // pressed since the last look
  function fresh(p, i) { const d = !!(p.buttons[i] && p.buttons[i].pressed), r = d && !was[i]; was[i] = d; return r; }

  function readPad() {
    const p = pad();
    if (!p) return;
    const s = curve(p.axes[0] || 0, PAD_DEAD, PAD_CURVE), gas = val(p, PAD.gas), brake = val(p, PAD.brake);
    if (s || gas > 0.05 || brake > 0.05 || p.buttons.some((b) => b.pressed)) used('pad');
    if (last !== 'pad') { for (const k of ['act', 'camera', 'down', 'up', 'map', 'pause', 'rewind']) fresh(p, PAD[k]); return; }
    if (s) out.steer = s;
    out.gas = Math.max(out.gas, gas); out.brake = Math.max(out.brake, brake);
    out.nitro = out.nitro || val(p, PAD.nitro) > 0.5;
    out.hand = out.hand || val(p, PAD.hand) > 0.5;
    out.horn = out.horn || val(p, PAD.horn) > 0.5; out.lights = out.lights || val(p, PAD.lights) > 0.5;
    for (const k of ['act', 'camera', 'down', 'up', 'map', 'pause', 'rewind']) if (fresh(p, PAD[k])) once[k] = true;
  }

  // the pad in a screen: { dx, dy } a step of the focus, ok, back; null when nothing was pressed
  const rep = { dir: '', t: 0 };
  function menu(dt) {
    const p = pad();
    if (!p) return null;
    const x = p.axes[0] || 0, y = p.axes[1] || 0, b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    const dx = b(15) || x > 0.6 ? 1 : b(14) || x < -0.6 ? -1 : 0, dy = b(13) || y > 0.6 ? 1 : b(12) || y < -0.6 ? -1 : 0;
    const ok = fresh(p, 0), back = fresh(p, 1), menuKey = fresh(p, PAD.pause), dir = dx + ',' + dy;
    let go = false;
    if (dx || dy) {
      if (dir !== rep.dir) { go = true; rep.t = PAD_REPEAT[0]; } else if ((rep.t -= dt) <= 0) { go = true; rep.t = PAD_REPEAT[1]; }
    }
    rep.dir = dir;
    if (!go && !ok && !back && !menuKey) return null;
    used('pad');
    return { dx: go ? dx : 0, dy: go ? dy : 0, ok, back: back || menuKey };
  }

  // ---------- one frame of driving ----------
  function read(dt = 1 / 60) {
    const want = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
    const rate = (want === 0 ? KEY_STEER_OUT : KEY_STEER_IN * (want * keySteer < 0 ? 2 : 1)) * dt;
    keySteer = keySteer < want ? Math.min(want, keySteer + rate) : Math.max(want, keySteer - rate);
    const auto = Save.data.autoGas;
    out.steer = joy.id !== null ? curve((joy.x - joy.x0) / JOY.r, JOY.dead, JOY.curve) : keySteer;
    out.brake = held('brake') || hold.brake.size ? 1 : 0;
    out.gas = held('gas') || (!auto && hold.right.size) || (auto && last === 'touch' && !rest && !out.brake) ? 1 : 0;
    out.hand = held('hand') || hold.hand.size > 0;
    out.nitro = held('nitro') || hold.nitro.size > 0 || (auto && hold.right.size > 0);
    out.horn = held('horn') || hold.horn.size > 0; out.lights = held('lights');
    readPad();
    // a screen of 144 Hz has frames without a step of the world: a gear change waits for the next one
    if (once.up || once.down) out.shift = (once.up ? 1 : 0) - (once.down ? 1 : 0);
    out.manual = Save.data.manual;
    for (const k in out.pressed) out.pressed[k] = !!once[k];
    for (const k in once) once[k] = false;
    return out;
  }
  // everything let go: a pause, a lost window, a new drive
  function release() {
    for (const k in keys) keys[k] = false;
    for (const k in once) once[k] = false;
    for (const k in hold) hold[k].clear();
    joy.id = null; keySteer = 0;
    out.steer = out.gas = out.brake = out.shift = 0; out.hand = out.nitro = out.horn = out.lights = false;
    // a pad button that is still down is not a new press
    const p = pad();
    if (p) p.buttons.forEach((b, i) => { was[i] = b.pressed; });
    light();
  }

  const api = {
    key, read, menu, release, joy, listeners: [],
    go() { rest = false; },
    halt() { rest = true; },
    get waiting() { return on && rest && last === 'touch' && Save.data.autoGas; },
    onDevice(fn) { this.listeners.push(fn); },
    get device() { return last; },                       // 'keys' | 'touch' | 'pad': what was used last
    get driving() { return on; },
    set driving(v) { if (on !== !!v) { on = !!v; rest = true; release(); } }
  };
  document.documentElement.classList.toggle('touch', isCoarsePointer);
  return api;
})();
