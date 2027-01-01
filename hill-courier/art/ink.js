// The pencil and the paint of every drawing: colours, outlined shapes with a soft shade, cached sprites.
// All art is drawn in METRES with Y UP (like the sim); the caller sets the transform. Used by art/, render/ and tools/look.html.

const Ink = (() => {
  const LINE = '#2b1b2f';          // the outline: a very dark plum, never black
  const W = 0.055;                 // m, the normal outline of the machine and the cargo

  // ---------- colours ----------
  const rgbOf = new Map(), mixed = new Map();
  function rgb(hex) {
    let c = rgbOf.get(hex);
    if (!c) {
      let h = hex.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      rgbOf.set(hex, c);
    }
    return c;
  }
  const hex2 = (v) => (v < 16 ? '0' : '') + Math.round(v).toString(16);
  function mix(a, b, t) {
    const key = a + b + t;
    let m = mixed.get(key);
    if (!m) {
      const p = rgb(a), q = rgb(b);
      m = '#' + [0, 1, 2].map((i) => hex2(Math.max(0, Math.min(255, p[i] + (q[i] - p[i]) * t)))).join('');
      if (mixed.size > 4000) mixed.clear();
      mixed.set(key, m);
    }
    return m;
  }
  const dark = (c, k = 0.25) => mix(c, '#2d1650', k);      // shadows go to violet
  const light = (c, k = 0.3) => mix(c, '#fff6d0', k);      // lights go to warm yellow
  const alpha = (c, a) => { const p = rgb(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; };

  // ---------- repeatable chance (drawings never change between two frames) ----------
  function rng(seed) {
    let s = (seed * 2654435761) >>> 0 || 1;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash(n) { let t = Math.imul((n | 0) ^ 0x9E3779B9, 0x85EBCA6B); t ^= t >>> 13; t = Math.imul(t, 0xC2B2AE35); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }
  function noise(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i + seed * 7919) * (1 - u) + hash(i + 1 + seed * 7919) * u; }

  // How far something has come that runs at a changing speed (the wind, a wheel that starts): `key` names it, `rate` is its speed now, t the time of the picture. Never rate * t: at half an hour a speed
  // that changes by a hundredth would throw it 18 units to and fro (tools/render-check.js looks for that).
  const clocks = new Map();
  function phase(key, rate, t) {
    const c = clocks.get(key); if (!c) { if (clocks.size > 200) clocks.clear(); clocks.set(key, { t, a: 0 }); return 0; }
    if (t > c.t) c.a += rate * Math.min(0.1, t - c.t); c.t = t; return c.a;
  }

  // ---------- paths ----------
  // a closed polygon with rounded corners; r one radius or one per corner
  function poly(ctx, pts, r = 0) {
    const n = pts.length;
    ctx.beginPath();
    if (!r) { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); return; }
    const a = pts[n - 1], b = pts[0];
    ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], o = pts[(i + n - 1) % n];
      const want = Array.isArray(r) ? r[i] : r;
      const max = Math.min(Math.hypot(p[0] - q[0], p[1] - q[1]), Math.hypot(p[0] - o[0], p[1] - o[1])) * 0.499;
      ctx.arcTo(p[0], p[1], q[0], q[1], Math.min(want, max));
    }
    ctx.closePath();
  }
  const box = (ctx, x0, y0, x1, y1, r = 0) => poly(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); }
  function oval(ctx, x, y, rx, ry, a = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, Math.PI * 2); }
  // an open smooth line through the points
  function curve(ctx, pts, move = true) {
    if (move) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); }
    for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    const l = pts[pts.length - 1];
    ctx.lineTo(l[0], l[1]);
  }
  // a closed smooth blob through the points
  function blob(ctx, pts) {
    const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(pts[n - 1], pts[0]);
    ctx.beginPath(); ctx.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); ctx.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); }
    ctx.closePath();
  }

  // ---------- paint ----------
  function ink(ctx, fill, w = W, line = LINE) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (w) { ctx.strokeStyle = line; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  }
  function stroke(ctx, color, w) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  // path() makes the shape; inside() paints shades and details cut to it; the outline comes last. For sprites (it clips).
  function shape(ctx, path, fill, inside, w = W, line = LINE) {
    path(); ctx.fillStyle = fill; ctx.fill();
    if (inside) { ctx.save(); path(); ctx.clip(); inside(); ctx.restore(); }
    if (w) { path(); stroke(ctx, line, w); }
  }
  // a line with an outline: a pipe, an arm, a rope
  function tube(ctx, pts, w, color, line = LINE, edge = W) {
    curve(ctx, pts); stroke(ctx, line, w + edge * 1.6);
    curve(ctx, pts); stroke(ctx, color, w);
  }
  function star(ctx, x, y, r, n = 5, inner = 0.45, a = Math.PI / 2) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const q = a + i * Math.PI / n, k = i % 2 ? r * inner : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * k, y + Math.sin(q) * k); }
    ctx.closePath();
  }
  function bolt(ctx, x, y, h) {     // a lightning sign, h high
    const p = [[0.1, 0.5], [-0.28, -0.06], [-0.03, -0.06], [-0.12, -0.5], [0.28, 0.1], [0.03, 0.1], [0.22, 0.5]];
    poly(ctx, p.map((q) => [x + q[0] * h, y + q[1] * h]));
  }

  return { phase, LINE, W, rgb, mix, dark, light, alpha, rng, hash, noise, poly, box, circle, oval, curve, blob, ink, stroke, shape, tube, star, bolt };
})();

// Drawings kept as pictures. A sprite is drawn once (metres, y up) at Sprites.ppm device pixels per metre and then blitted.
const Sprites = (() => {
  const LIMIT = 12e6;               // pixels of all kept pictures together with the sky (about 48 MB); the oldest go first
  let kept = new Map(), pixels = 0; const fresh = [];
  // A picture is painted on a canvas and kept as an ImageBitmap: turned and scaled it is drawn five times faster than a canvas (measured on software canvases), and close() gives its memory back at once.
  const make = (w, h) => { if (typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.transferToImageBitmap) return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const freeze = (c) => (c.transferToImageBitmap ? c.transferToImageBitmap() : c), free = (c) => { if (c.close) c.close(); else c.width = c.height = 0; };
  function drop(key) { const s = kept.get(key); if (!s) return; pixels -= s.c.width * s.c.height; free(s.c); kept.delete(key); }

  // the box of what is painted, in pixels, one more on every side
  function full(ctx, w, h) {
    const d = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer); let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) if (d[i] !== 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    return x1 < 0 ? null : [Math.max(0, x0 - 1), Math.max(0, y0 - 1), Math.min(w, x1 + 2), Math.min(h, y1 + 2)];
  }

  function whole(ctx, s, m, x, y, k) {
    if (Math.abs(m.b) + Math.abs(m.c) > 1e-6 || Math.abs(m.a * k * s.w - s.c.width) > 0.3 || m.d > 0) return false;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(s.c, Math.round(m.a * (x + s.x * k) + m.e), Math.round(m.d * (y - s.y * k) + m.f)); ctx.setTransform(m); return true;
  }

  const S = {
    ppm: 80,                        // device pixels per metre of new sprites: the camera's or the garage's
    stamp: 0,
    road: 0,                        // the stamp when the present road began (render/render.js)
    sky: 0,                         // pixels that render/sky.js keeps
    get room() { return LIMIT - S.sky; },
    made: 0,                        // how many pictures were painted: a drive should need (nearly) none
    // the picture `key` of the box [x0, y0, x1, y1]; draw(ctx) is called only when it is not kept. trim: cut the empty borders off (a big picture that is drawn turned or scaled costs by its area)
    get(key, bounds, draw, scale = 1, trim = false) {
      const ppm = S.ppm * scale, k = key + '@' + Math.round(ppm);
      let s = kept.get(k);
      if (s) { s.used = S.stamp; return s; }
      const [x0, y0, x1, y1] = bounds, w = Math.max(1, Math.ceil((x1 - x0) * ppm)), h = Math.max(1, Math.ceil((y1 - y0) * ppm));
      let c = make(w, h), left = x0, high = -y1; const ctx = c.getContext('2d', { willReadFrequently: true }); S.made++;      // painted by the processor: no waiting for the graphics card in the middle of a drive
      ctx.setTransform(ppm, 0, 0, -ppm, -x0 * ppm, y1 * ppm);
      draw(ctx);
      if (trim) { const q = full(ctx, w, h); if (q && (q[2] - q[0]) * (q[3] - q[1]) < w * h * 0.92) { const n = make(q[2] - q[0], q[3] - q[1]); n.getContext('2d', { willReadFrequently: true }).drawImage(c, -q[0], -q[1]); c = n; left += q[0] / ppm; high += q[1] / ppm; } }
      s = { x: left, y: high, w: c.width / ppm, h: c.height / ppm, used: S.stamp, c: null }; pixels += c.width * c.height; s.c = freeze(c);
      kept.set(k, s); fresh.push(s);
      if (pixels > S.room) {                                      // not what the last frames showed, not the small ones (faces, dust): they give little back and are missed at once, and not the few of a cave, which come all together. But what this road has not needed since it began goes first, small or not: it belongs to other regions
        const old = [...kept.entries()].filter((e) => e[1].used < S.road || (e[1].used < S.stamp - 2 && e[1].c.width * e[1].c.height > (e[0].startsWith('road') ? 2e4 : 5e4) && !/^(cave|shine)/.test(e[0]))).sort((a, b) => a[1].used - b[1].used);
        for (const [key2] of old) { if (pixels < S.room * 0.9) break; drop(key2); }
      }
      return s;
    },
    // shows every new picture to the graphics card on one pixel, so that it is there before it is needed (the sky covers the pixel)
    upload(ctx) { if (!fresh.length) return; for (const s of fresh) if (s.c.width) ctx.drawImage(s.c, 0, 0, 1, 1); fresh.length = 0; },
    // blit in the present transform (metres, y up). With `copy` on (the still things of the road) a picture that is needed at its own size is laid on whole device
    // pixels: a plain copy, twenty times cheaper for the processor than the same picture half a pixel beside them
    copy: false,
    put(ctx, s) {
      if (S.copy) { const m = ctx.getTransform(); if (whole(ctx, s, m, 0, 0, 1)) return; }
      ctx.scale(1, -1); ctx.drawImage(s.c, s.x, s.y, s.w, s.h); ctx.scale(1, -1);
    },
    // blit at a place, turned and scaled, with a sway (shear) for plants
    at(ctx, s, x, y, a = 0, k = 1, sway = 0) {
      if (S.copy && !a && !sway && whole(ctx, s, ctx.getTransform(), x, y, k)) return;
      ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); ctx.transform(k, 0, sway * k, -Math.abs(k), 0, 0);
      ctx.drawImage(s.c, s.x, s.y, s.w, s.h); ctx.restore();
    },
    // a glow: only a soft change of colour, so the nearest pixel is good enough at any zoom, and a sixth of the price
    glow(ctx, s, x, y) { const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; S.at(ctx, s, x, y); ctx.imageSmoothingEnabled = was; },
    // the same for something big that breathes in the wind: wider and lower in turn. Without a turn or a shear the processor draws it in a third of the time
    breathe(ctx, s, x, y, k, b) { ctx.save(); ctx.translate(x, y); ctx.scale(k * (1 + b), -k * (1 - b * 0.7)); ctx.drawImage(s.c, s.x, s.y, s.w, s.h); ctx.restore(); },
    make, freeze, free,
    forget(start) { for (const k of [...kept.keys()]) if (k.startsWith(start)) drop(k); },
    release() { for (const k of [...kept.keys()]) drop(k); pixels = 0; fresh.length = 0; },
    get pixels() { return pixels; }, get list() { return [...kept.entries()].map(([k, s]) => [k, s.c.width * s.c.height]); }, get count() { return kept.size; }
  };
  return S;
})();
