'use strict';

// Sky Hub — mouse, touch and keyboard turned into map gestures (copied from city-builder and extended): hover, tap, a
// drag (a line or a rectangle being drawn, or a pan — the game decides), right or middle drag to pan, two-finger pan
// and pinch, the wheel zoom, a long press (a finger held still: the card), the keys held for panning, and fullscreen
// on phones. game.js and ui/placing.js fill Input.handlers and read Input.keys. Round 10: a label over the map (the Load mode's,
// ui/mapmodes.js) hands its pointerdown to Input.relay, so a drag that starts on it pans the map; a tap stays the label's own click.

const isCoarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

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
  // hover(x, y | null), tap(x, y, touch), longPress(x, y), dragStart(x, y, touch) → 'line' | 'pan', dragMove(x, y),
  // dragEnd(x, y), cancel(), pan(dx, dy), zoom(factor, x, y), key(event)
  const handlers = {};
  const keys = {};          // e.code → held
  const pointers = new Map();
  let mode = null;          // null | 'pending' | 'relay' | 'line' | 'pan' | 'pinch' | 'done'
  let panEnd = -1e9;        // when the last pan ended (performance.now): a label's click right after it is the end of the drag, not a tap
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

  function down(e, relayed) {
    if (!canvas) return;
    const p = pos(e);
    const touch = e.pointerType !== 'mouse';
    // (a relayed pointer is not captured by the canvas: its click must still reach the label)
    if (!relayed) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ } }
    pointers.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y, touch });
    stopPress();
    if (pointers.size === 1) {
      mode = !touch && e.button !== 0 ? 'pan' : relayed ? 'relay' : 'pending';
      if (touch && mode === 'pending') {
        pressTimer = setTimeout(() => {
          pressTimer = 0;
          if (mode === 'pending' && pointers.size === 1) { mode = 'done'; call('longPress', p.x, p.y); }
        }, LONG_PRESS_MS);
      }
    } else if (pointers.size === 2 && mode !== 'done') {
      if (mode === 'line') call('cancel');
      mode = 'pinch';
      pinch = pinchState();
    }
  }
  function move(e) {
    const p = pos(e);
    const pt = pointers.get(e.pointerId);
    if (!pt) {
      if (e.pointerType === 'mouse') call('hover', p.x, p.y);
      return;
    }
    const dx = p.x - pt.x, dy = p.y - pt.y;
    pt.x = p.x; pt.y = p.y;
    if (!pt.touch) call('hover', p.x, p.y);
    if (mode === 'pending' && Math.hypot(p.x - pt.sx, p.y - pt.sy) > TAP_SLOP) {
      stopPress();
      mode = call('dragStart', pt.sx, pt.sy, pt.touch) === 'line' ? 'line' : 'pan';
      if (mode === 'pan') call('pan', p.x - pt.sx, p.y - pt.sy);
      else call('dragMove', p.x, p.y);
    } else if (mode === 'relay' && Math.hypot(p.x - pt.sx, p.y - pt.sy) > TAP_SLOP) {
      mode = 'pan';
      call('pan', p.x - pt.sx, p.y - pt.sy);
    } else if (mode === 'pan') {
      call('pan', dx, dy);
    } else if (mode === 'line') {
      call('dragMove', p.x, p.y);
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
    if (mode === 'pan' || mode === 'pinch') panEnd = performance.now();
    if (!cancelled) {
      if (mode === 'pending') call('tap', pt.x, pt.y, pt.touch);
      else if (mode === 'line') call('dragEnd', pt.x, pt.y);
    } else if (mode === 'line') {
      call('cancel');
    }
    // after a pinch the last finger does nothing until it is lifted too
    mode = pointers.size ? 'done' : null;
  }

  // the canvas's own listeners (bound again to a new element when render/iso.js replaces a canvas whose context is dead);
  // the window's are added once, however many times attach is called
  const onCanvas = {
    pointerdown: down,
    pointerleave: (e) => { if (e.pointerType === 'mouse' && !pointers.size) call('hover', null); },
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

  // a drag in progress (a line being drawn) is dropped, e.g. when the game pauses
  function reset() { pointers.clear(); mode = null; stopPress(); }

  // (round 10) a label over the map passes its pointerdown here: a drag from it pans (or, with a second finger, pinches) the map
  function relay(e) { down(e, true); }
  // true for a click that ends a pan or a pinch (the label under the finger moved with the map): the label ignores it
  function justPanned() { return mode === 'pan' || mode === 'pinch' || performance.now() - panEnd < 400; }

  return { handlers, keys, attach, reset, relay, justPanned, wheel: onCanvas.wheel, get dragging() { return mode === 'line'; } };
})();
