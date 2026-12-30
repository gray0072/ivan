'use strict';

// Starglass — Art.unit: the creatures, drawn from parts with a pose (spec/look.md). This file holds the brush (UnitBrush) and the
// poses; the creatures themselves are in art/units/observatory.js and art/units/regency.js, each a function added to
// UNIT_ART. All of it is our own design. Used by render/battleview.js, the castle, the hero's screen and the map.
//
//   Art.unit(ctx, id, { pose, t, size, facing, side })
//     the feet stand at (0, 0) of ctx; size = px of a hex's width (a creature is 1.5–2.5 of it tall); facing 1 right, −1 left
//     pose: 'idle' and 'move' take t in seconds; 'strike', 'shoot', 'hit', 'fall' take t from 0 to 1
//
// A creature's function gets the brush b and the pose a = { T, b: idle breath −1…1, m: 0/1 walking, ph: the phase of the step,
// s: strike −0.4…1 (drawn back … struck), q: shot 0…1, f: fall 0…1 }. It draws facing right in units of 1/100 of a hex's width.

const UNIT_ART = {};      // id → { draw(b, a), h: height, w: width, fly: height above the ground, fall: 'sleep'|'stop'|'fold' }

const UnitBrush = (() => {
  const paths = new Map(), tones = new Map();
  let c = null, lx = -1;           // the canvas, and where the light comes from (it stays on one side when a creature is mirrored)
  const P = (d) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
  // a colour lighter (k > 0) or darker (k < 0), darker ones a little bluer: dusk
  function tone(col, k) {
    const key = col + k;
    let v = tones.get(key);
    if (v) return v;
    const n = parseInt(col.slice(1), 16), to = k > 0 ? [255, 240, 214] : [22, 24, 52], f = Math.abs(k);
    v = '#' + [n >> 16, (n >> 8) & 255, n & 255].map((x, i) => Math.round(x + (to[i] - x) * f).toString(16).padStart(2, '0')).join('');
    tones.set(key, v);
    return v;
  }
  // a painted part: the shadow colour, the lit colour moved towards the light, a thin soft line
  function part(d, col, o = {}) {
    const p = typeof d === 'string' ? P(d) : d, e = o.edge === undefined ? 5 : o.edge;
    c.fillStyle = tone(col, -(o.dark || 0.38)); c.fill(p);
    c.save(); c.clip(p);
    c.translate(lx * e, -e * 0.8); c.fillStyle = col; c.fill(p);
    if (o.top) { c.translate(lx * e * 1.6, -e * 1.5); c.fillStyle = tone(col, o.top); c.fill(p); }
    c.restore();
    if (o.line !== 0) { const g = c.globalAlpha; c.globalAlpha = g * 0.82; c.strokeStyle = tone(col, -0.6); c.lineWidth = (o.line || 1.8) * 0.78; c.lineJoin = 'round'; c.stroke(p); c.globalAlpha = g; }      // a soft line: the map is painted, not inked
  }
  const flat = (d, col, alpha = 1) => { const g = c.globalAlpha; c.globalAlpha = g * alpha; c.fillStyle = col; c.fill(typeof d === 'string' ? P(d) : d); c.globalAlpha = g; };
  const line = (d, col, w = 2, alpha = 1) => { const g = c.globalAlpha; c.globalAlpha = g * alpha; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? P(d) : d); c.globalAlpha = g; };
  function ring(x, y, r, col, w = 3) { c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = tone(col, -0.6); c.lineWidth = w + 1.9; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  function ball(x, y, r, col, o) { const p = new Path2D(); p.ellipse(x, y, r, (o && o.ry) || r, 0, 0, 7); part(p, col, Object.assign({ edge: r * 0.3 }, o)); }
  // a bar between two points, thick w1 at the first end and w2 at the other
  function limb(x1, y1, x2, y2, w1, col, w2 = w1, o) {
    const a = Math.atan2(y2 - y1, x2 - x1), p = new Path2D();
    p.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2); p.arc(x2, y2, w2 / 2, a - Math.PI / 2, a + Math.PI / 2); p.closePath();
    part(p, col, Object.assign({ edge: Math.min(w1, w2) * 0.25, line: 1.5 }, o));
  }
  // a bent arm or leg: the joint is put on the side `bend`
  function joint(x1, y1, x2, y2, bend, w, col, o) {
    const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
    limb(x1, y1, mx, my, w, col, w * 0.85, o); limb(mx, my, x2, y2, w * 0.85, col, w * 0.7, o);
  }
  function glow(x, y, r, col, alpha = 0.7) {
    const g = c.createRadialGradient(x, y, 0, x, y, r), n = parseInt(col.slice(1), 16), k = (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    g.addColorStop(0, 'rgba(' + k + ',' + alpha + ')'); g.addColorStop(0.35, 'rgba(' + k + ',' + alpha * 0.4 + ')'); g.addColorStop(1, 'rgba(' + k + ',0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
  }
  // draws fn moved to (x, y), turned by r, scaled
  function at(x, y, r, fn, sx = 1, sy = sx) { c.save(); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); fn(); c.restore(); }
  function fade(alpha, fn) { const g = c.globalAlpha; c.globalAlpha = g * alpha; fn(); c.globalAlpha = g; }
  function use(ctx, light) { c = ctx; lx = light; }
  return { use, tone, part, flat, line, ring, ball, limb, joint, glow, at, fade, ctx: () => c };
})();

var Art = typeof Art === 'object' && Art ? Art : {};      // shared with the other art files, in any load order
Art.unit = function (ctx, id, o = {}) {
  const U = UNIT_ART[id], pose = o.pose || 'idle', t = o.t || 0, k = (o.size || 80) / 100, f = o.facing || 1;
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const loop = pose === 'idle' || pose === 'move', T = loop ? t : 0;
  const a = { T, b: loop ? Math.sin(T * 2.1) : 0, m: pose === 'move' ? 1 : 0, ph: pose === 'move' ? T * 9 : 0, s: 0, q: 0, f: 0 };
  if (pose === 'strike') a.s = t < 0.35 ? -0.4 * ease(t / 0.35) : t < 0.55 ? -0.4 + 1.4 * ease((t - 0.35) / 0.2) : 1 - ease((t - 0.55) / 0.45);
  if (pose === 'shoot') a.q = t < 0.45 ? ease(t / 0.45) : 1 - ease((t - 0.45) / 0.55);
  if (pose === 'fall') a.f = ease(t);
  ctx.save();
  ctx.scale(k * f, k);
  UnitBrush.use(ctx, -f);
  const lift = (U.fly || 0) * (1 - a.f), hit = pose === 'hit' ? Math.sin(Math.PI * clamp(t, 0, 1)) : 0;
  if (!o.bare) {                    // the shadow on the ground
    ctx.fillStyle = 'rgba(16,20,44,0.34)'; ctx.beginPath(); ctx.ellipse(0, 1, U.w * (U.fly ? 0.34 : 0.46) * (1 - 0.3 * a.f), U.w * 0.1, 0, 0, 7); ctx.fill();
  }
  ctx.translate(a.s * 16 - hit * 9, -lift + (U.fly ? a.b * 4 : 0));
  if (hit) ctx.rotate(-0.13 * hit);
  if (a.f) {
    // nobody is hurt: people sit down and sleep, machines stop and sag, paper folds up
    if (U.fall === 'fold') { ctx.scale(1 - 0.55 * a.f, 1 - 0.6 * a.f); ctx.rotate(0.5 * a.f); }
    else if (U.fall === 'stop') { ctx.rotate(0.12 * a.f); ctx.scale(1 + 0.06 * a.f, 1 - 0.28 * a.f); }
    else { ctx.translate(-U.h * 0.18 * a.f, 0); ctx.rotate(-1.25 * a.f); }
    ctx.globalAlpha *= 1 - 0.75 * Math.max(0, a.f - 0.55) / 0.45;
  }
  U.draw(UnitBrush, a);
  ctx.restore();
};
