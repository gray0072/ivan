'use strict';

// Kingdoms of Life — mouse, touch and keyboard turned into map gestures (copied from sky-hub and trimmed): a tap, a
// drag that pans (one finger, or any mouse button), two-finger pan and pinch, the wheel zoom, a long press (a finger
// held still, or the right mouse button: the card of a tile), the keys, and fullscreen on phones. game.js fills
// Input.handlers; render/camera.js does the panning and zooming.

const isCoarsePointer = !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

function enterFullscreen() {
  if (!isCoarsePointer) return;
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  try {
    const p = req.call(el, { navigationUI: 'hide' });
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* unsupported (iPhone Safari): the game still works windowed */ }
}

const Input = (() => {
  // tap(x, y, touch), longPress(x, y), pan(dx, dy), panEnd(), zoom(factor, x, y), key(event)
  const handlers = {};
  const keys = {};          // e.code → held
  const pointers = new Map();
  let mode = null;          // null | 'pending' | 'pan' | 'pinch' | 'done'
  let pinch = null;
  let canvas = null;
  let pressTimer = 0;

  function call(name, ...args) { return handlers[name] ? handlers[name](...args) : undefined; }
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function pinchState() {
    const [a, b] = [...pointers.values()];
    return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
  function stopPress() { clearTimeout(pressTimer); pressTimer = 0; }

  function down(e) {
    if (!canvas) return;
    const p = pos(e);
    const touch = e.pointerType !== 'mouse';
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    pointers.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y, touch, button: e.button });
    stopPress();
    if (pointers.size === 1) {
      mode = 'pending';
      if (touch) {
        pressTimer = setTimeout(() => {
          pressTimer = 0;
          if (mode === 'pending' && pointers.size === 1) { mode = 'done'; call('longPress', p.x, p.y); }
        }, LONG_PRESS_MS);
      }
    } else if (pointers.size === 2 && mode !== 'done') {
      mode = 'pinch';
      pinch = pinchState();
    }
  }
  function move(e) {
    const pt = pointers.get(e.pointerId);
    if (!pt) return;
    const p = pos(e);
    const dx = p.x - pt.x, dy = p.y - pt.y;
    pt.x = p.x; pt.y = p.y;
    if (mode === 'pending' && Math.hypot(p.x - pt.sx, p.y - pt.sy) > TAP_SLOP) {
      stopPress();
      mode = 'pan';
      call('pan', p.x - pt.sx, p.y - pt.sy);
    } else if (mode === 'pan') {
      call('pan', dx, dy);
    } else if (mode === 'pinch' && pointers.size >= 2) {
      const s = pinchState();
      call('zoom', s.d / pinch.d, s.mx, s.my);
      call('pan', s.mx - pinch.mx, s.my - pinch.my);
      pinch = s;
    }
  }
  function up(e, cancelled) {
    const pt = pointers.get(e.pointerId);
    if (!pt) return;
    pointers.delete(e.pointerId);
    stopPress();
    if (mode === 'pan' || mode === 'pinch') call('panEnd');
    if (!cancelled && mode === 'pending') {
      // the right mouse button is the long press of a mouse: the card of what is under it
      if (!pt.touch && pt.button === 2) call('longPress', pt.x, pt.y);
      else call('tap', pt.x, pt.y, pt.touch);
    }
    // after a pinch the last finger does nothing until it is lifted too
    mode = pointers.size ? 'done' : null;
  }

  const onCanvas = {
    pointerdown: down,
    wheel: (e) => {
      e.preventDefault();
      const p = pos(e);
      call('zoom', Math.exp(-clamp(e.deltaY, -120, 120) * WHEEL_ZOOM), p.x, p.y);
    },
    contextmenu: (e) => e.preventDefault(),
    touchstart: (e) => e.preventDefault(),
    touchmove: (e) => e.preventDefault()
  };
  const passive = { wheel: false, touchstart: false, touchmove: false };
  let windowBound = false;
  // the canvas's own listeners (bound again to a new element when render/adventure.js replaces a dead canvas);
  // the window's are added once
  function attach(cv) {
    if (canvas && canvas !== cv) for (const k in onCanvas) canvas.removeEventListener(k, onCanvas[k]);
    canvas = cv;
    for (const k in onCanvas) cv.addEventListener(k, onCanvas[k], k in passive ? { passive: false } : undefined);
    reset();
    if (windowBound) return;
    windowBound = true;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', (e) => up(e, false));
    window.addEventListener('pointercancel', (e) => up(e, true));
    window.addEventListener('keydown', (e) => { keys[e.code] = true; call('key', e); });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  }

  function reset() { pointers.clear(); mode = null; stopPress(); }

  return { handlers, keys, attach, reset, get busy() { return mode === 'pan' || mode === 'pinch'; } };
})();
