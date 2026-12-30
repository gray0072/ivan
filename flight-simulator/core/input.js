'use strict';

// ============================================================
// Aeropilot — the controls of a flight: the keyboard, a floating
// joystick in the left half of a touch screen, the right half
// fires, round buttons (ui/hud.js gives them), and steering by
// tilting the phone as an option. Input.read() writes CTRL once a
// frame; Input.pressed(name) are the single presses: pause, view.
// ============================================================

const Input = (() => {
  const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const keys = {};
  const joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 };     // px; x, y: where the thumb is now
  const fingers = { fire: new Set(), boost: new Set() };
  let action = false, onKey = null;
  const tilt = { on: false, turn: 0, climb: 0, base: null };

  const flying = () => G.mode === 'play';
  const FLY_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'ControlLeft', 'ControlRight',
    'ShiftLeft', 'ShiftRight', 'KeyE', 'Enter', 'NumpadEnter'];

  // ---------- the keyboard ----------
  addEventListener('keydown', (e) => {
    if (!flying() || e.altKey || e.metaKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyC') {
      if (!e.repeat && onKey) onKey(e.code === 'KeyC' ? 'view' : 'pause');
      e.preventDefault();
      // the same press must not reach the screen it opens
      e.stopImmediatePropagation();
      return;
    }
    if (!FLY_KEYS.includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter')) action = true;
    keys[e.code] = true;
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => release());
  // Ctrl fires and W climbs: together they would close the tab, so the browser asks first
  addEventListener('beforeunload', (e) => { if (flying() && (keys.ControlLeft || keys.ControlRight)) e.preventDefault(); });

  const axis = (plus, minus) => (plus.some((k) => keys[k]) ? 1 : 0) - (minus.some((k) => keys[k]) ? 1 : 0);

  // ---------- the touch screen ----------
  // on the document, not on the canvas: the renderer may replace a lost canvas
  function start(e) {
    if (!flying() || e.target.closest('button, .screen')) return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth / 2) {
        if (joy.id === null) { joy.id = t.identifier; joy.x0 = joy.x = t.clientX; joy.y0 = joy.y = t.clientY; }
      } else fingers.fire.add(t.identifier);
    }
  }
  function move(e) {
    if (!flying()) return;
    if (e.cancelable && !e.target.closest('.screen')) e.preventDefault();
    // a thumb that lay there all through a pause or a choice steers again as soon as it moves
    if (joy.id === null) for (const t of e.changedTouches) if (joy.id === null && t.clientX < innerWidth / 2 && !fingers.fire.has(t.identifier) && !fingers.boost.has(t.identifier) && !e.target.closest('button, .screen')) {
      joy.id = t.identifier; joy.x0 = t.clientX; joy.y0 = t.clientY;
    }
    for (const t of e.changedTouches) if (t.identifier === joy.id) {
      joy.x = t.clientX; joy.y = t.clientY;
      // a thumb that goes further takes the joystick along, so the way back is short
      const dx = joy.x - joy.x0, dy = joy.y - joy.y0, d = Math.hypot(dx, dy), over = d - JOY_R * 1.25;
      if (over > 0) { joy.x0 += dx / d * over; joy.y0 += dy / d * over; }
    }
  }
  function end(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) joy.id = null;
      fingers.fire.delete(t.identifier);
      fingers.boost.delete(t.identifier);
    }
  }
  // the browser makes no click of a tap while another finger rests on the screen: the pause, the letters
  const taps = new Map();
  document.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) { const b = t.target.closest && t.target.closest('button'); if (b) taps.set(t.identifier, b); } }, { passive: true, capture: true });
  document.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      const b = taps.get(t.identifier), at = b && e.touches.length && document.elementFromPoint(t.clientX, t.clientY);
      taps.delete(t.identifier);
      if (at && at.closest('button') === b) { e.preventDefault(); b.click(); }
    }
  }, { passive: false, capture: true });
  document.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) taps.delete(t.identifier); });
  document.addEventListener('touchstart', start, { passive: false });
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
  document.addEventListener('contextmenu', (e) => { if (touch) e.preventDefault(); });

  // the round buttons: hold for the boost, a press for the action
  function holdButton(el, name) {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); for (const t of e.changedTouches) fingers[name].add(t.identifier); }, { passive: false });
    el.addEventListener('mousedown', () => { fingers[name].add('mouse'); });
    addEventListener('mouseup', () => { fingers[name].delete('mouse'); });
  }
  function actionButton(el) {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); action = true; }, { passive: false });
    el.addEventListener('mousedown', () => { action = true; });
  }

  // soft in the middle, full at the edge
  function curve(v) {
    const a = Math.min(1, Math.abs(v));
    return a < JOY_DEAD ? 0 : Math.sign(v) * Math.pow((a - JOY_DEAD) / (1 - JOY_DEAD), JOY_CURVE);
  }

  // ---------- tilting ----------
  // The phone lies in the hands sideways: turning it like a wheel changes beta (its sign by the side it was turned to),
  // leaning it to or from the player changes gamma. The way it is held at the start is straight ahead.
  function onTilt(e) {
    if (e.beta === null || e.gamma === null) return;
    const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    const side = angle === 90 ? 1 : -1, upright = angle === 0 || angle === 180;
    const wheel = upright ? e.gamma : e.beta * side, lean = upright ? e.beta : -e.gamma * side;
    if (tilt.base === null) tilt.base = lean;
    const soft = (d) => Math.sign(d) * clamp((Math.abs(d) - TILT_DEAD) / (TILT_FULL - TILT_DEAD), 0, 1);
    tilt.turn = soft(wheel);
    let d = lean - tilt.base;
    if (d > 90) d -= 180; else if (d < -90) d += 180;      // gamma jumps from 90 to −90
    tilt.climb = soft(d);
  }
  // asks for the permission where the system wants it (iPhone): call it from a tap. false: it cannot be used
  async function setTilt(on) {
    if (tilt.on) removeEventListener('deviceorientation', onTilt);
    tilt.on = false; tilt.turn = tilt.climb = 0; tilt.base = null;
    if (!on) return true;
    const D = window.DeviceOrientationEvent;
    if (!D) return false;
    if (D.requestPermission) { try { if (await D.requestPermission() !== 'granted') return false; } catch (e) { return false; } }
    addEventListener('deviceorientation', onTilt);
    tilt.on = true;
    return true;
  }

  // ---------- one frame ----------
  function read() {
    let turn = axis(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), climb = axis(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']);
    if (tilt.on) { turn += tilt.turn; climb += tilt.climb; }
    if (joy.id !== null) { const dx = joy.x - joy.x0; turn += curve(dx / (dx < 0 ? clamp(joy.x0, JOY_EDGE, JOY_R) : JOY_R)); climb -= curve((joy.y - joy.y0) / JOY_R); }
    if (Settings.is('invert')) climb = -climb;
    CTRL.turn = clamp(turn, -1, 1);
    CTRL.climb = clamp(climb, -1, 1);
    CTRL.boost = !!(keys.ShiftLeft || keys.ShiftRight || fingers.boost.size);
    CTRL.fire = !!(keys.Space || keys.ControlLeft || keys.ControlRight || fingers.fire.size);
    if (action) CTRL.action = true;
    action = false;
  }
  // everything let go: a pause, a lost window, a new flight
  function release() {
    for (const k of Object.keys(keys)) keys[k] = false;
    joy.id = null;
    fingers.fire.clear(); fingers.boost.clear();
    action = false;
    tilt.base = null;
    CTRL.turn = CTRL.climb = 0;
    CTRL.boost = CTRL.fire = CTRL.action = false;
  }

  // phones and tablets only; from a tap. The flight goes on in a window where it is not allowed (iPhone)
  function fullscreen() {
    if (!touch || document.fullscreenElement || document.webkitFullscreenElement) return;
    const el = document.documentElement, ask = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!ask) return;
    try {
      const p = ask.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
    } catch (e) { /* not supported */ }
  }
  // leaving the app drops the fullscreen: the first tap after coming back gives it again
  addEventListener('touchend', () => { if (flying()) fullscreen(); });

  return { touch, joy, read, release, holdButton, actionButton, setTilt, fullscreen, onPress(fn) { onKey = fn; } };
})();
