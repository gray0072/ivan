'use strict';

// Starglass — the light of mission 8 on the screen (session 8a, sim/light.js): dusk lies over the ground and is lifted where it is noon, a beam goes through the
// air from a lens to the place it looks at, with dust in it; guards of a river that has thawed stand on a floe. The light moves in step with the ground
// under it (render/ground.js). Everything is one small soft picture stretched over the map: no edge anywhere. Used by render/mapview.js.
//   LightView.draw(ctx, l, v, t) under the things · over(ctx, l, v, t, seen) over them · mini(c, ox, oy, k, sees) on the small map
//   LightView.show(shapes | null): what a turn would light, softly over the map while one chooses (Light.preview(…).shapes)
const LightView = (() => {
  const RES = 2, DARK = [170, 176, 226], NOON = [255, 252, 240];      // points of the picture a tile; what the ground is multiplied with
  let of = null, n = -1, from = null, to = null, now = null, dusk = null, warm = null, pic = null, wpic = null, plan = null, planOf = null, t0 = 0, moving = false, beams = [], was = [];
  const on = () => typeof G !== 'undefined' && !!G && Light.on();
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const soft = (d) => { d = clamp((d + 1.3) / 3, 0, 1); return d * d * (3 - 2 * d); };
  // the noon of a state, 0…1 a point
  function amount(sh) {
    const wide = { rounds: sh.rounds.map((c) => ({ ...c, r: c.r + 2 })), beams: sh.beams }, D = Light.field(wide, RES), W = World.w * RES, out = new Float32Array(D.length);
    const B = sh.beams.length ? Light.field({ rounds: [], beams: sh.beams }, RES) : null;
    for (let i = 0; i < D.length; i++) { const x = i % W, y = (i - x) / W, rag = Paint.noise(x * 9, y * 9) * 0.35; out[i] = D[i] <= -1 && !(B && B[i] > -1) ? 0 : soft(D[i] - 2 + rag); if (B && B[i] > -1) out[i] = Math.max(out[i], soft(B[i] + rag)); }
    // a beam has no box round it either: its edge is let run out by a small blur
    const t = new Float32Array(out.length), H = out.length / W;
    for (let p = 0; p < 2; p++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += out[y * W + Math.min(W - 1, Math.max(0, x + k))]; t[y * W + x] = s / 5; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += t[Math.min(H - 1, Math.max(0, y + k)) * W + x]; out[y * W + x] = s / 5; } }
    return out;
  }
  function put(a) {
    for (let i = 0; i < a.length; i++) { const k = a[i], p = i * 4; pic.data[p] = DARK[0] + (NOON[0] - DARK[0]) * k; pic.data[p + 1] = DARK[1] + (NOON[1] - DARK[1]) * k; pic.data[p + 2] = DARK[2] + (NOON[2] - DARK[2]) * k; pic.data[p + 3] = 255; wpic.data[p] = 255; wpic.data[p + 1] = 226; wpic.data[p + 2] = 158; wpic.data[p + 3] = 255 * k; }
    dusk.getContext('2d').putImageData(pic, 0, 0); warm.getContext('2d').putImageData(wpic, 0, 0);
  }
  function fresh(t) {
    const W = World.w * RES, H = World.h * RES, b = World.build, sh = Light.shapes(), changes = b.log.length;
    if (of !== b) { of = b; dusk = canvas(W, H); warm = canvas(W, H); pic = dusk.getContext('2d').createImageData(W, H); wpic = warm.getContext('2d').createImageData(W, H); now = from = to = amount(sh); beams = was = sh.beams; n = changes; moving = false; put(now); return; }
    if (n !== changes) { n = changes; from = now; to = amount(sh); was = beams; beams = sh.beams; moving = true; t0 = 0; }
    if (!moving) return;
    // the old light stays until the ground of the new one is ready, then both pass on together
    if (!t0) { if (Ground.changes < changes && !Ground.fading) return; t0 = t; }
    const p = clamp((t - t0) / LINK_MS, 0, 1), e = p * p * (3 - 2 * p); now = to.map((v, i) => from[i] + (v - from[i]) * e); put(now);
    if (p >= 1) { moving = false; was = beams; }
  }

  function draw(ctx, l, v, t) {
    if (l || !on()) return;
    fresh(t); const w = World.w * TILE, h = World.h * TILE;
    ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(dusk, 0, 0, w, h);
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.5; ctx.drawImage(warm, 0, 0, w, h);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (plan) { const a = 0.3 + 0.1 * Math.sin(t / 420); ctx.globalAlpha = a; ctx.drawImage(plan, 0, 0, w, h); ctx.globalAlpha = 1; }
    for (const id in G.objects) { const o = G.objects[id]; if (o.t !== 'guards' || World.terrain(o.x, o.y) !== T_WATER) continue; const x = (o.x + 0.5) * TILE, y = (o.y + 0.5) * TILE + 8; if (x < v.x0 - 60 || x > v.x1 + 60 || y < v.y0 - 60 || y > v.y1 + 60) continue; floe(ctx, x, y + Math.sin(t / 900 + o.x) * 1.2, o.x * 7 + o.y); }
  }
  function floe(ctx, x, y, s) {
    const ring = (k, dy, col) => { ctx.beginPath(); for (let i = 0; i <= 11; i++) { const a = i % 11 * Math.PI * 2 / 11, r = 0.82 + hash2(i % 11, s, 77) * 0.32, X = x + Math.cos(a) * 34 * r * k, Y = y + dy + Math.sin(a) * 17 * r * k; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    ring(1.12, 7, 'rgba(12,22,62,.4)'); ring(1, 4, '#7f9fcf'); ring(1, 0, '#e8eefa'); ring(0.8, -1, '#f6f8ff');
  }

  // how high over its foot a lens hangs, ground px
  const LENS = { small: 93, round: 80, tall: 171 }, high = (id) => { const o = G.objects[id]; return o && o.t === 'greatlamp' ? LENS[o.look] : 54; };
  function ray(ctx, b, a, t, v, seen) {
    if (a < 0.02) return;
    const x0 = (b.x0 + 0.5) * TILE, y0 = (b.y0 + 0.5) * TILE - high(b.of), x1 = (b.x1 + 0.5) * TILE, y1 = (b.y1 + 0.5) * TILE, L = Math.hypot(x1 - x0, y1 - y0) || 1, px = -(y1 - y0) / L, py = (x1 - x0) / L, R = LIGHT.half * TILE;
    if (Math.max(x0, x1) + R < v.x0 || Math.min(x0, x1) - R > v.x1 || Math.max(y0, y1) + R < v.y0 || Math.min(y0, y1) - R > v.y1) return;
    const g = ctx.createLinearGradient(x0, y0, x1, y1), breath = 0.9 + 0.1 * Math.sin(t / 1100 + b.x0); g.addColorStop(0, 'rgba(255,240,196,1)'); g.addColorStop(0.12, 'rgba(255,238,190,.62)'); g.addColorStop(0.8, 'rgba(255,232,176,.4)'); g.addColorStop(1, 'rgba(255,228,170,0)');
    ctx.fillStyle = g; for (let i = 1; i <= 7; i++) { const k = i / 7, w0 = 12 * k, w1 = R * k; ctx.globalAlpha = a * breath * 0.052; ctx.beginPath(); ctx.moveTo(x0 + px * w0, y0 + py * w0); ctx.lineTo(x1 + px * w1, y1 + py * w1); ctx.lineTo(x1 - px * w1, y1 - py * w1); ctx.lineTo(x0 - px * w0, y0 - py * w0); ctx.closePath(); ctx.fill(); }
    const many = Math.min(90, Math.round(L / 26));
    for (let i = 0; i < many; i++) { const r1 = hash2(i, b.x0, 61), r2 = hash2(i, b.y0, 62), r3 = hash2(i, b.x1, 63), k = (r1 + t / (52000 + r2 * 40000)) % 1, w = (12 + (R - 12) * k) * (r3 * 2 - 1) * 0.8, x = x0 + (x1 - x0) * k + px * w + Math.sin(t / 1700 + i) * 4, y = y0 + (y1 - y0) * k + py * w + Math.cos(t / 1500 + i * 2) * 4; if (x < v.x0 || x > v.x1 || y < v.y0 || y > v.y1) continue; ctx.globalAlpha = a * (0.25 + 0.55 * Math.abs(Math.sin(t / (900 + r2 * 900) + i))) * Math.min(1, 6 * k, 6 * (1 - k)); ctx.fillStyle = '#fff6d8'; const s = 0.8 + r2 * 1.1; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); }
  }
  function over(ctx, l, v, t, seen) {
    if (l || !on() || !dusk) return;
    const same = (a, b) => a.of === b.of && a.to === b.to, e = moving && t0 ? clamp((t - t0) / LINK_MS, 0, 1) : moving ? 0 : 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of beams) ray(ctx, b, was.some((x) => same(x, b)) ? 1 : e, t, v, seen);
    if (moving) for (const b of was) if (!beams.some((x) => same(x, b))) ray(ctx, b, 1 - e, t, v, seen);
    ctx.restore();
  }

  function show(sh) {
    if (sh === planOf) return; planOf = sh; if (plan) plan.width = plan.height = 0; plan = null; if (!sh || !on()) return;
    const a = amount(sh), W = World.w * RES, H = World.h * RES; plan = canvas(W, H); const g = plan.getContext('2d'), im = g.createImageData(W, H);
    for (let i = 0; i < a.length; i++) { im.data[i * 4] = 255; im.data[i * 4 + 1] = 232; im.data[i * 4 + 2] = 160; im.data[i * 4 + 3] = a[i] * 255; } g.putImageData(im, 0, 0);
  }
  // on the small map: the noon, a star for a lamp and a drop for a glass one knows of
  function mini(c, ox, oy, k, sees) {
    if (!on() || !warm) return;
    c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(dusk, ox, oy, World.w * k, World.h * k); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.34; c.drawImage(warm, ox, oy, World.w * k, World.h * k); c.restore();
    for (const id in G.objects) { const o = G.objects[id], big = o.t === 'greatlamp'; if ((!big && o.t !== 'lookingglass') || !sees(o.x, o.y)) continue; const x = ox + (o.x + 0.5) * k, y = oy + (o.y + 0.5) * k, r = Math.max(big ? 4 : 2.8, k * (big ? 1.7 : 1.1)); c.beginPath(); for (let i = 0; i < (big ? 16 : 8); i++) { const a = i * Math.PI / (big ? 8 : 4) - Math.PI / 2, q = i % 2 ? r * 0.5 : r; if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x, y - r); } c.closePath(); c.fillStyle = o.owner === 'you' ? '#fff0b4' : '#8a90bc'; c.strokeStyle = 'rgba(20,18,50,.9)'; c.lineWidth = 1.4; c.stroke(); c.fill(); }
  }
  return { draw, over, mini, show, get moving() { return moving; } };
})();
