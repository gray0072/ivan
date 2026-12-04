'use strict';

// Sky Hub — render/art.js: the drawing kit every sprite of the game is made with (spec/contracts.md § 2–3). The
// isometric primitives copied from city-builder/render/sprites.js (P, poly, flat, onLeft, onRight, box, gableU,
// gableV, cylinder, groundEllipse, windowsLeft, windowsRight) and extended (hip and vault roofs, frustums, lines,
// lamp glows, seeded randomness, the night tint), plus a small **scene**: a building is described once in its own
// frame — `a` along its front, `b` from its front (b = 0, the side its `dir` names) to its back — and the scene turns
// it to any of the four `dir`s, sorts the solids back to front, puts each wall's decoration (windows, doors, signs)
// on whichever walls show, and draws the construction stages (a slab with machines, walls rising with a crane, the
// whole shape with the crane still there) and the growth of a building around an old one, for every drawing alike.
//
// Units: a tile is 64 × 32 px at zoom 1, `P(u, v, z)` = [(u − v)·32, (u + v)·16 − z]; heights in px, 1 m =
// ART_Z_PER_M px (×2 exaggerated). The footprint's top corner is the context's origin. No dependency on
// constants.js. Night: `Art.setNight(true)` darkens every '#rrggbb' fill towards a night blue, while a colour marked
// lit (`Art.lit(c)` = '!' + c) stays bright: windows, lamps. Loaded after render/palette.js, before render/scenery.js,
// render/structures.js and render/terminals.js. Owner: session 1 · track B.
//
//   Art.P(u, v, z) → [x, y]           Art.poly(c, pts, fill)       Art.flat(c, u0, v0, u1, v1, z, fill)
//   Art.onLeft(c, v, u0, u1, z0, z1, fill) / onRight(c, u, v0, v1, z0, z1, fill) — the walls facing +v (lit) / +u
//   Art.box(c, u0, v0, u1, v1, z0, z1, color, top)   Art.gableU / gableV(c, u0, v0, u1, v1, z, rise, roof, wall)
//   Art.hipRoof(c, u0, v0, u1, v1, z, rise, roof)    Art.vaultU / vaultV(c, u0, v0, u1, v1, z, rise, roof, wall)
//   Art.cylinder(c, u, v, r, z0, z1, color, top)     Art.frustum(c, u, v, r0, r1, z0, z1, color, top)
//   Art.groundEllipse(c, u, v, ru, rv, z, fill)      Art.line(c, pts, w, color, dash)   Art.glow(c, x, y, r, color)
//   Art.shade(c, k) Art.mix(a, b, t) Art.rgba(c, a) Art.lit(c) Art.tint(c) Art.setNight(on) Art.rand(seed) Art.hash(…)
//   Art.scene({ dir, W, H, stage, night, variant, snow, snowGround }) → a scene (see `scene` below)
//   Art.snowy(fill, snow, snowGround) a ground colour under snow (grass and earth turn white, pavements only dusted)
// Snow (spec/contracts.md § 7): a scene made with `snow` 0..1 whitens its ground (soft ground fully, pavements a
// little), the tops of its boxes, its roofs and its trees; what is added while `S.indoor(true)` (a roofless interior)
// stays as it is.

const ART_HW = 32, ART_HH = 16, ART_Z_PER_M = 1.4;

const Art = (() => {
  const HW = ART_HW, HH = ART_HH, ZM = ART_Z_PER_M, SQ2 = Math.SQRT2, TAU = Math.PI * 2;
  const NIGHT_INK = '#121a2c';
  let night = false;

  // ---------- colours ----------
  const parsed = {};
  function rgb(c) {
    let v = parsed[c];
    if (v) return v;
    let h = c.charAt(0) === '#' ? c.slice(1) : c;
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    v = parsed[c] = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    return v;
  }
  const h2 = (x) => { const v = Math.max(0, Math.min(255, Math.round(x))); return (v < 16 ? '0' : '') + v.toString(16); };
  const bare = (c) => (c.charCodeAt(0) === 33 ? c.slice(1) : c);
  // two colours mixed: t = 0 the first, 1 the second (a lit colour stays lit)
  function mix(a, b, t) {
    if (a.charCodeAt(0) === 33) return '!' + mix(a.slice(1), b, t);
    if (a.charCodeAt(0) !== 35) return a;
    if (!(t > 0)) return a;
    b = bare(b);
    if (t >= 1) return b;
    const p = rgb(a), q = rgb(b);
    return '#' + h2(p[0] + (q[0] - p[0]) * t) + h2(p[1] + (q[1] - p[1]) * t) + h2(p[2] + (q[2] - p[2]) * t);
  }
  // lighter (k > 0, towards white) or darker (k < 0, towards black)
  const shade = (c, k) => (k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k));
  function rgba(c, a) { const p = rgb(bare(c)); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
  const lit = (c) => (c.charCodeAt(0) === 33 ? c : '!' + c);
  // snow: the colour of snow on a roof, and a ground colour under `snow` (0..1): soft ground (grass, earth, fields —
  // any colour with some saturation that is not blue) turns white, a pavement (greys) is only dusted, as if ploughed
  const SNOW = '#f3f6f9';
  function soft(c) {
    if (typeof c !== 'string' || c.charCodeAt(0) !== 35) return false;
    const [r, g, b] = rgb(c), hi = Math.max(r, g, b), lo = Math.min(r, g, b);
    return hi > 0 && (hi - lo) / hi > 0.2 && b < Math.max(r, g);
  }
  function snowy(fill, snow, ground, k) {
    if (!(snow > 0) || typeof fill !== 'string' || fill.charCodeAt(0) !== 35) return fill;
    return mix(fill, ground || '#eef2f6', Math.min(1, snow) * (k != null ? k : soft(fill) ? 0.92 : 0.3));
  }
  const roofSnow = (col, snow) => (snow > 0 && typeof col === 'string' && col.charCodeAt(0) === 35 ? mix(col, SNOW, Math.min(1, snow) * 0.86) : col);
  // the colour as painted now: a lit colour as it is, any other darkened at night
  function tint(c) {
    if (typeof c !== 'string') return c;
    if (c.charCodeAt(0) === 33) return c.slice(1);
    return night && c.charCodeAt(0) === 35 ? mix(c, NIGHT_INK, 0.56) : c;
  }
  function setNight(on) { const was = night; night = !!on; return was; }
  const isNight = () => night;

  // ---------- randomness (seeded: the same drawing for the same options) ----------
  function rand(seed) {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(a, b, c) {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1013904223)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ---------- primitives (world: u, v in tiles, z in px) ----------
  function P(u, v, z) { return [(u - v) * HW, (u + v) * HH - (z || 0)]; }
  function poly(c, pts, fill) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fillStyle = tint(fill);
    c.fill();
  }
  function flat(c, u0, v0, u1, v1, z, fill) { poly(c, [P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)], fill); }
  function onLeft(c, v, u0, u1, z0, z1, fill) { poly(c, [P(u0, v, z0), P(u1, v, z0), P(u1, v, z1), P(u0, v, z1)], fill); }
  function onRight(c, u, v0, v1, z0, z1, fill) { poly(c, [P(u, v0, z0), P(u, v1, z0), P(u, v1, z1), P(u, v0, z1)], fill); }
  // a box: the front-left wall (facing +v, lit), the front-right wall (facing +u, in shade) and the top
  function box(c, u0, v0, u1, v1, z0, z1, color, top) {
    onLeft(c, v1, u0, u1, z0, z1, color);
    onRight(c, u1, v0, v1, z0, z1, shade(color, -0.22));
    flat(c, u0, v0, u1, v1, z1, top || shade(color, 0.18));
  }
  function windowsLeft(c, v, u0, u1, z0, z1, cols, rows, fill) {
    const du = (u1 - u0) / cols, dz = (z1 - z0) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
      onLeft(c, v + 0.002, u0 + du * (i + 0.25), u0 + du * (i + 0.75), z0 + dz * (j + 0.3), z0 + dz * (j + 0.75), fill);
  }
  function windowsRight(c, u, v0, v1, z0, z1, cols, rows, fill) {
    const dv = (v1 - v0) / cols, dz = (z1 - z0) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
      onRight(c, u + 0.002, v0 + dv * (i + 0.25), v0 + dv * (i + 0.75), z0 + dz * (j + 0.3), z0 + dz * (j + 0.75), shade(fill, -0.15));
  }
  // gable roofs: the ridge along u (the gable end faces +u) or along v (it faces +v)
  function gableU(c, u0, v0, u1, v1, z, rise, roof, wall) {
    const vm = (v0 + v1) / 2;
    poly(c, [P(u0, v0, z), P(u1, v0, z), P(u1, vm, z + rise), P(u0, vm, z + rise)], shade(roof, -0.1));
    poly(c, [P(u0, v1, z), P(u1, v1, z), P(u1, vm, z + rise), P(u0, vm, z + rise)], shade(roof, 0.06));
    poly(c, [P(u1, v0, z), P(u1, v1, z), P(u1, vm, z + rise)], shade(wall, -0.22));
  }
  function gableV(c, u0, v0, u1, v1, z, rise, roof, wall) {
    const um = (u0 + u1) / 2;
    poly(c, [P(u0, v0, z), P(u0, v1, z), P(um, v1, z + rise), P(um, v0, z + rise)], shade(roof, 0.1));
    poly(c, [P(u1, v0, z), P(u1, v1, z), P(um, v1, z + rise), P(um, v0, z + rise)], shade(roof, -0.16));
    poly(c, [P(u0, v1, z), P(u1, v1, z), P(um, v1, z + rise)], wall);
  }
  // a hip roof: four slopes, the ridge along the longer side
  function hipRoof(c, u0, v0, u1, v1, z, rise, roof) {
    const lu = u1 - u0, lv = v1 - v0, zt = z + rise;
    if (lu >= lv) {
      const vm = (v0 + v1) / 2, d = lv / 2, ra = u0 + d, rb = u1 - d;
      poly(c, [P(u0, v0, z), P(u1, v0, z), P(rb, vm, zt), P(ra, vm, zt)], shade(roof, -0.12));
      poly(c, [P(u0, v0, z), P(u0, v1, z), P(ra, vm, zt)], shade(roof, 0.08));
      poly(c, [P(u1, v0, z), P(u1, v1, z), P(rb, vm, zt)], shade(roof, -0.24));
      poly(c, [P(u0, v1, z), P(u1, v1, z), P(rb, vm, zt), P(ra, vm, zt)], shade(roof, 0.04));
    } else {
      const um = (u0 + u1) / 2, d = lu / 2, ra = v0 + d, rb = v1 - d;
      poly(c, [P(u0, v0, z), P(u0, v1, z), P(um, rb, zt), P(um, ra, zt)], shade(roof, 0.08));
      poly(c, [P(u0, v0, z), P(u1, v0, z), P(um, ra, zt)], shade(roof, -0.12));
      poly(c, [P(u1, v0, z), P(u1, v1, z), P(um, rb, zt), P(um, ra, zt)], shade(roof, -0.24));
      poly(c, [P(u0, v1, z), P(u1, v1, z), P(um, rb, zt)], shade(roof, 0.04));
    }
  }
  // a barrel vault: the ridge along u (its arched end faces +u) or along v (faces +v); strips from back to front
  function vaultU(c, u0, v0, u1, v1, z, rise, roof, wall) {
    const N = 10, pts = [];
    for (let i = 0; i <= N; i++) { const f = (i / N) * Math.PI; pts.push([v0 + (v1 - v0) * (1 - Math.cos(f)) / 2, z + rise * Math.sin(f), f]); }
    for (let i = 0; i < N; i++) {
      const [va, za] = pts[i], [vb, zb] = pts[i + 1], f = (pts[i][2] + pts[i + 1][2]) / 2;
      const k = 0.16 * Math.sin(f) + (Math.cos(f) > 0 ? -0.14 * Math.cos(f) : 0.02 * Math.cos(f));
      poly(c, [P(u0, va, za), P(u1, va, za), P(u1, vb, zb), P(u0, vb, zb)], shade(roof, k));
    }
    if (wall) poly(c, pts.map(([v, zz]) => P(u1 + 0.002, v, zz)), shade(wall, -0.22));
  }
  function vaultV(c, u0, v0, u1, v1, z, rise, roof, wall) {
    const N = 10, pts = [];
    for (let i = 0; i <= N; i++) { const f = (i / N) * Math.PI; pts.push([u0 + (u1 - u0) * (1 - Math.cos(f)) / 2, z + rise * Math.sin(f), f]); }
    for (let i = 0; i < N; i++) {
      const [ua, za] = pts[i], [ub, zb] = pts[i + 1], f = (pts[i][2] + pts[i + 1][2]) / 2;
      const k = 0.16 * Math.sin(f) + (Math.cos(f) > 0 ? -0.06 * Math.cos(f) : 0.24 * Math.cos(f));
      poly(c, [P(ua, v0, za), P(ua, v1, za), P(ub, v1, zb), P(ub, v0, zb)], shade(roof, k));
    }
    if (wall) poly(c, pts.map(([u, zz]) => P(u, v1 + 0.002, zz)), wall);
  }
  // an upright cylinder (a tank, a tower's shaft) and a frustum (a tower's glass cab, a cone of salt)
  function frustum(c, u, v, r0, r1, z0, z1, color, top) {
    const [x, y0] = P(u, v, z0), y1 = y0 - (z1 - z0);
    const rx0 = r0 * HW * SQ2, ry0 = r0 * HH * SQ2, rx1 = r1 * HW * SQ2, ry1 = r1 * HH * SQ2;
    const g = c.createLinearGradient(x - Math.max(rx0, rx1), 0, x + Math.max(rx0, rx1), 0);
    g.addColorStop(0, tint(shade(color, 0.1))); g.addColorStop(0.4, tint(color)); g.addColorStop(1, tint(shade(color, -0.28)));
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y0, Math.max(rx0, 0.01), Math.max(ry0, 0.01), 0, 0, Math.PI);
    c.lineTo(x - rx1, y1);
    c.ellipse(x, y1, Math.max(rx1, 0.01), Math.max(ry1, 0.01), 0, Math.PI, 0, true);
    c.closePath();
    c.fill();
    if (r1 > 0.005) {
      c.fillStyle = tint(top || shade(color, 0.18));
      c.beginPath(); c.ellipse(x, y1, rx1, ry1, 0, 0, TAU); c.fill();
    }
  }
  function cylinder(c, u, v, r, z0, z1, color, top) { frustum(c, u, v, r, r, z0, z1, color, top); }
  // a band round a cylinder (a tank's stripe): its front half only, no top
  function ring(c, u, v, r, z0, z1, color) {
    const [x, y0] = P(u, v, z0), y1 = y0 - (z1 - z0), rx = r * HW * SQ2 + 0.2, ry = r * HH * SQ2;
    c.fillStyle = tint(color);
    c.beginPath(); c.ellipse(x, y0, rx, ry, 0, 0, Math.PI); c.lineTo(x - rx, y1); c.ellipse(x, y1, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
  }
  // a flat ellipse on the map at height z, radii in tiles
  function groundEllipse(c, u, v, ru, rv, z, fill) {
    c.save();
    const [x, y] = P(u, v, z);
    c.translate(x, y);
    c.transform(HW, HH, -HW, HH, 0, 0);
    c.beginPath(); c.ellipse(0, 0, ru, rv, 0, 0, TAU);
    c.restore();
    c.fillStyle = tint(fill);
    c.fill();
  }
  // a line through screen points
  function line(c, pts, w, color, dash) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.lineWidth = w; c.strokeStyle = tint(color); c.lineCap = 'round'; c.lineJoin = 'round';
    c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
  }
  // a halo round a lamp: only at night
  function glow(c, x, y, r, color) {
    if (!night) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, 0.6)); g.addColorStop(0.35, rgba(color, 0.25)); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  // ---------- the scene ----------
  // The construction colours
  const C = { conc: '#cbc6ba', deck: '#a9a397', open: '#4d4b48', scaf: '#d39b3a', slab: '#bab5aa', dirt: '#9f8765', dirt2: '#8a7354', crane: '#f2b705' };
  const SIDES = ['f', 'k', 'l', 'r'];
  // the local side that shows as the right wall (+u) and as the left wall (+v), by dir
  const RIGHT = ['r', 'f', 'l', 'k'], LEFT = ['k', 'r', 'f', 'l'];

  // A scene: { dir, W, H } the footprint at dir 0 (W along the front), `stage` null or 0..1, `night`, `variant`.
  // Build with the methods below in the building's own frame (a ∈ [0, W] along the front, b ∈ [0, H] from the front
  // to the back), then `draw(c)`; `height()` is the real top in px. Every solid has a role: 'struct' (the building:
  // it is built by stages), 'roof' and `late` parts (shown only near the end of the work), 'deco' (cars, trees,
  // people: not while building), 'fixed' (always as it is: an old building that grows, the plot's fence).
  function scene(o) {
    const dir = (o.dir || 0) & 3, W = o.W, H = o.H, f = o.stage == null ? null : Math.max(0, Math.min(1, o.stage));
    const snow = Math.max(0, Math.min(1, +o.snow || 0)), snowG = o.snowGround || '#eef2f6';
    let indoor = false;
    const keep = [];
    const phase = f === null ? 'normal' : f >= 0.9 ? 'near' : f >= 1 / 3 ? 'rise' : f >= 0.12 ? 'slab' : 'dig';
    const WU = dir & 1 ? H : W, WV = dir & 1 ? W : H;      // the footprint in the world
    const ground = [], prims = [], overs = [];
    let role = 'struct', cuts = null, done = false, zmax = 0, riseH = 0;
    const rightSide = RIGHT[dir], leftSide = LEFT[dir];

    function T(a, b) {
      switch (dir) {
        case 1: return [H - b, a];
        case 2: return [W - a, H - b];
        case 3: return [b, W - a];
        default: return [a, b];
      }
    }
    const SP = (a, b, z) => { const [u, v] = T(a, b); return P(u, v, z); };
    function wbox(a0, b0, a1, b1) {
      const p = T(a0, b0), q = T(a1, b1);
      return { u0: Math.min(p[0], q[0]), u1: Math.max(p[0], q[0]), v0: Math.min(p[1], q[1]), v1: Math.max(p[1], q[1]) };
    }
    const worldAxis = (axis) => ((axis === 'a') === !(dir & 1) ? 'u' : 'v');

    // a wall of a box as the viewer sees it: rectangles and text in the wall's own (s, z), s the local coordinate
    // along the wall (a on the front and back, b on the sides); clipped to the wall
    function wallOf(c, side, bx, isLeft) {
      const along = side === 'f' || side === 'k';
      const sMin = along ? bx.a0 : bx.b0, sMax = along ? bx.a1 : bx.b1;
      const fixed = side === 'f' ? bx.b0 : side === 'k' ? bx.b1 : side === 'l' ? bx.a0 : bx.a1;
      const k = isLeft ? 0 : -0.22, eps = 0.003;
      const pt = (s, z) => { const [u, v] = along ? T(s, fixed) : T(fixed, s); return isLeft ? P(u, v + eps, z) : P(u + eps, v, z); };
      const clampS = (s) => Math.max(sMin, Math.min(sMax, s));
      const w = {
        side, lit: isLeft, k, s0: sMin, s1: sMax, z0: bx.z0, z1: bx.z1, len: sMax - sMin, mid: (sMin + sMax) / 2, pt,
        tone: (col) => shade(col, k),
        rect(s0, s1, z0, z1, fill) {
          s0 = clampS(s0); s1 = clampS(s1); z0 = Math.max(z0, bx.z0); z1 = Math.min(z1, bx.z1);
          if (s1 - s0 < 1e-4 || z1 - z0 < 1e-3) return;
          poly(c, [pt(s0, z0), pt(s1, z0), pt(s1, z1), pt(s0, z1)], fill.charCodeAt(0) === 33 ? fill : shade(fill, k * 0.6));
        },
        band(z0, z1, fill) { w.rect(sMin, sMax, z0, z1, fill); },
        // a grid of windows; at night a share `lit` of them shines
        windows(s0, s1, z0, z1, cols, rows, fill, wo) {
          wo = wo || {};
          const ds = (s1 - s0) / cols, dz = (z1 - z0) / rows, mx = wo.mx == null ? 0.2 : wo.mx, mz = wo.mz == null ? 0.25 : wo.mz;
          const share = wo.lit == null ? 0.75 : wo.lit, lc = wo.litColor || '#ffd98a', seed = (wo.seed || 0) + SIDES.indexOf(side) * 97;
          for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
            const on = night && hash(i + Math.round(s0 * 50), j, seed) < share;
            w.rect(s0 + ds * (i + mx), s0 + ds * (i + 1 - mx), z0 + dz * (j + mz), z0 + dz * (j + 1 - mz * 0.6), on ? '!' + lc : fill);
          }
        },
        // a glass curtain wall: the pane, its mullions every `step` tiles and its transoms; lit inside at night
        glass(s0, s1, z0, z1, go) {
          go = go || {};
          const fill = night ? '!' + (go.litColor || '#f5d58e') : (go.fill || '#7fa7c2');
          w.rect(s0, s1, z0, z1, fill);
          const mull = go.mull || '#e9edf0', step = go.step || 0.2, rows = go.rows || 0;
          s0 = clampS(s0); s1 = clampS(s1);
          for (let s = s0 + step; s < s1 - step * 0.3; s += step) w.rect(s - 0.006, s + 0.006, z0, z1, mull);
          for (let j = 1; j <= rows; j++) { const z = z0 + (z1 - z0) * j / (rows + 1); w.rect(s0, s1, z - 0.35, z + 0.35, mull); }
        },
        line(s0, z0, s1, z1, color, lw) { line(c, [pt(clampS(s0), z0), pt(clampS(s1), z1)], lw || 0.6, color); },
        // text on the wall, read left to right as the viewer sees it
        text(str, s, z, size, color, font) {
          const a = pt(s, z), b = pt(s + 0.1, z), dx = b[0] - a[0], dy = b[1] - a[1];
          if (Math.abs(dx) < 1e-6) return;
          c.save();
          c.translate(a[0], a[1]);
          c.transform(1, dy / dx, 0, 1, 0, 0);
          c.font = (font || '700 ') + size + 'px Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = tint(color);
          c.fillText(str, 0, 0);
          c.restore();
        },
        // any canvas drawing in the wall's plane: fn(c, 0, 0, w, h) in a box w px wide (as seen) and h px high, its
        // top left at the left-on-screen end of [s0, s1] at z1, sheared along the wall; read left to right as seen
        draw(s0, s1, z0, z1, fn) {
          s0 = clampS(s0); s1 = clampS(s1);
          let p = pt(s0, z1), q = pt(s1, z1);
          if (q[0] < p[0]) { const t = p; p = q; q = t; }
          const dx = q[0] - p[0];
          if (dx < 0.5) return;
          c.save();
          c.translate(p[0], p[1]);
          c.transform(1, (q[1] - p[1]) / dx, 0, 1, 0, 0);
          fn(c, 0, 0, dx, z1 - z0);
          c.restore();
        }
      };
      return w;
    }

    // ---------- adding things ----------
    function push(p, r) {
      p.role = p.role || r || role;
      if (p.indoor == null) p.indoor = indoor;
      p.i = prims.length;
      prims.push(p);
      return p;
    }
    // a footprint minus the old building (growth): up to four pieces, each remembering which of its sides are real
    function subtract(r, k) {
      if (k.a1 <= r.a0 + 1e-6 || k.a0 >= r.a1 - 1e-6 || k.b1 <= r.b0 + 1e-6 || k.b0 >= r.b1 - 1e-6) return [r];
      const out = [];
      if (k.a0 > r.a0) out.push(Object.assign({}, r, { a1: k.a0 }));
      if (k.a1 < r.a1) out.push(Object.assign({}, r, { a0: k.a1 }));
      const a0 = Math.max(r.a0, k.a0), a1 = Math.min(r.a1, k.a1);
      if (k.b0 > r.b0) out.push(Object.assign({}, r, { a0, a1, b1: k.b0 }));
      if (k.b1 < r.b1) out.push(Object.assign({}, r, { a0, a1, b0: k.b1 }));
      return out;
    }
    const overlapsCut = (a0, b0, a1, b1) => cuts && cuts.some((k) => a0 < k.a1 - 1e-6 && a1 > k.a0 + 1e-6 && b0 < k.b1 - 1e-6 && b1 > k.b0 + 1e-6);

    const S = {
      dir, W, H, WU, WV, stage: f, phase, night: !!o.night, variant: o.variant || 0, T, P: SP, worldAxis,
      rightSide, leftSide, snow, snowGround: snowG,
      // what is added from now on is inside a roofless building (no snow on it); returns the setting before
      indoor(on) { const was = indoor; indoor = !!on; return was; },
      // the role of what is added from now on; returns the one before
      role(r) { const was = role; role = r; return was; },
      // an area the building site keeps clear (no crane, no machines): an open building's floor (local frame)
      keepOut(a0, b0, a1, b1) { keep.push(Object.assign(wbox(a0, b0, a1, b1), { z0: 0, z1: 10 })); },
      // the old building's footprints, left out of the solids added from now on (null: none)
      cut(list) { cuts = list && list.length ? list.map((k) => ({ a0: k[0], b0: k[1], a1: k[2], b1: k[3] })) : null; },

      // ----- the ground layer: drawn first, in the order added -----
      ground(a0, b0, a1, b1, fill, go) {
        const z = (go && go.z) || 0;
        if (!indoor) fill = snowy(fill, snow, snowG, go && go.snow);
        ground.push({ role: (go && go.role) || (role === 'fixed' ? 'fixed' : 'ground'), draw: (c) => { const w = wbox(a0, b0, a1, b1); flat(c, w.u0, w.v0, w.u1, w.v1, z, fill); } });
      },
      groundPoly(pts, fill, go) {
        if (!indoor) fill = snowy(fill, snow, snowG, go && go.snow);
        ground.push({ role: (go && go.role) || (role === 'fixed' ? 'fixed' : 'ground'), draw: (c) => poly(c, pts.map((p) => SP(p[0], p[1], p[2] || 0)), fill) });
      },
      groundLine(pts, w, color, dash, go) {
        if (!indoor && snow > 0) color = snowy(color, snow, snowG, 0.25);
        ground.push({ role: (go && go.role) || (role === 'fixed' ? 'fixed' : 'ground'), draw: (c) => line(c, pts.map((p) => SP(p[0], p[1], p[2] || 0.2)), w, color, dash) });
      },
      groundDraw(fn, go) { ground.push({ role: (go && go.role) || (role === 'fixed' ? 'fixed' : 'ground'), draw: (c) => fn(c, S) }); },
      // where the bare earth of a building site goes (only while it is built)
      dirt() { ground.push({ role: 'dirt', draw: (c) => drawDirt(c) }); },

      // ----- solids, sorted back to front -----
      // a box; bo: { top, faces: { f, k, l, r, all }: (wall) => …, roof: (top) => …, role, late }
      box(a0, b0, a1, b1, z0, z1, color, bo) {
        bo = bo || {};
        const r = bo.role || role;
        if (r === 'struct' && cuts) {
          let parts = [{ a0, b0, a1, b1 }];
          for (const k of cuts) parts = parts.flatMap((q) => subtract(q, k));
          for (const q of parts) {
            const real = { f: Math.abs(q.b0 - b0) < 1e-6, k: Math.abs(q.b1 - b1) < 1e-6, l: Math.abs(q.a0 - a0) < 1e-6, r: Math.abs(q.a1 - a1) < 1e-6 };
            addBox(q.a0, q.b0, q.a1, q.b1, z0, z1, color, bo, r, real);
          }
          return;
        }
        if ((r === 'deco' || r === 'roof' || bo.late) && overlapsCut(a0, b0, a1, b1)) return;
        addBox(a0, b0, a1, b1, z0, z1, color, bo, r, null);
      },
      gable(a0, b0, a1, b1, z, rise, roof, wall, axis, go) { solid('gable', a0, b0, a1, b1, z, z + rise, { rise, roof, wall, axis }, go, 'roof'); },
      hip(a0, b0, a1, b1, z, rise, roof, go) { solid('hip', a0, b0, a1, b1, z, z + rise, { rise, roof }, go, 'roof'); },
      vault(a0, b0, a1, b1, z, rise, roof, wall, axis, go) { solid('vault', a0, b0, a1, b1, z, z + rise, { rise, roof, wall, axis }, go, 'roof'); },
      cyl(a, b, r, z0, z1, color, go) { S.frustum(a, b, r, r, z0, z1, color, go); },
      frustum(a, b, r0, r1, z0, z1, color, go) {
        const r = Math.max(r0, r1);
        solid('frustum', a - r, b - r, a + r, b + r, z0, z1, { a, b, r0, r1, color, top: go && go.top, deco: go && go.deco }, go, 'struct');
      },
      // anything drawn in screen space at a point (a tree, a lamp, a sign): draw(c, x, y) at the point's foot;
      // r the footprint's half size in tiles, h its height in px, sr how far it reaches sideways on screen in px
      item(a, b, r, h, draw, io) {
        io = io || {};
        if (overlapsCut(a - r, b - r, a + r, b + r)) return;
        const w = wbox(a - r, b - r, a + r, b + r), z = io.z || 0;
        push({ type: 'item', bb: Object.assign(w, { z0: z, z1: z + h }), sr: io.sr || 0, late: io.late, draw: (c) => { const [x, y] = SP(a, b, z); draw(c, x, y); } }, io.role || 'deco');
      },
      // a solid of any shape inside a local box: draw(c) in world coordinates through S.P / S.T
      custom(a0, b0, a1, b1, z0, z1, draw, co) {
        co = co || {};
        const cr = co.role || role;
        if (cr !== 'fixed' && cr !== 'site' && overlapsCut(a0, b0, a1, b1)) return;
        push({ type: 'custom', bb: Object.assign(wbox(a0, b0, a1, b1), { z0, z1 }), sr: co.sr || 0, late: co.late, draw: (c) => draw(c) }, co.role || role);
      },
      over(fn) { overs.push(fn); },

      // ----- the common things -----
      tree(a, b, kind, scale, tone, to) {
        const s = scale || 1, h = (TREE_H[kind] || 30) * s;
        const sn = indoor ? 0 : snow;
        S.item(a, b, 0.06, h, (c, x, y) => SceneryArt.treeAt(c, x, y, kind, s, tone || 0, sn), Object.assign({ sr: 11 * s }, to));
      },
      // a lamp post hm metres high; at night its head shines with a halo
      lamp(a, b, hm, lo) {
        const h = (hm || 8) * ZM;
        S.item(a, b, 0.03, h + 6, (c, x, y) => {
          line(c, [[x, y], [x, y - h]], 1, '#59606a');
          c.fillStyle = tint(night ? lit('#fff1c8') : '#c9ced3');
          c.fillRect(x - 1.5, y - h - 1.2, 3, 1.6);
          glow(c, x, y - h, 7, '#ffd98a');
        }, Object.assign({ sr: 7 }, lo));
      },
      // a floodlight mast over an apron
      mast(a, b, hm, lo) {
        const h = (hm || 22) * ZM;
        S.item(a, b, 0.04, h + 10, (c, x, y) => {
          line(c, [[x, y], [x, y - h]], 1.4, '#6b727a');
          c.fillStyle = tint(night ? lit('#fff6d8') : '#d5d9de');
          c.fillRect(x - 4, y - h - 3, 8, 3);
          glow(c, x, y - h - 1, 10, '#ffe6a8');
        }, Object.assign({ sr: 10 }, lo));
      },
      // a fence along a polyline (posts and two wires), hm metres high
      fence(pts, fo) {
        fo = fo || {};
        const h = (fo.h || 2) * ZM, col = fo.color || '#8a9096';
        for (let i = 0; i < pts.length - 1; i++) {
          const [a0, b0] = pts[i], [a1, b1] = pts[i + 1], len = Math.hypot(a1 - a0, b1 - b0);
          const n = Math.max(1, Math.round(len / 0.2));
          S.custom(Math.min(a0, a1), Math.min(b0, b1), Math.max(a0, a1) + 0.001, Math.max(b0, b1) + 0.001, 0, h, (c) => {
            for (let j = 0; j <= n; j++) { const t = j / n, p = SP(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, 0); line(c, [p, [p[0], p[1] - h]], 0.8, shade(col, -0.2)); }
            line(c, [SP(a0, b0, h * 0.95), SP(a1, b1, h * 0.95)], 0.6, col);
            line(c, [SP(a0, b0, h * 0.45), SP(a1, b1, h * 0.45)], 0.5, col);
          }, { role: fo.role || role });
        }
      },
      // a board on two posts, its face along `axis` ('a' or 'b'), drawn on both sides by face(wall)
      board(a, b, axis, len, z0, z1, color, face, bo) {
        const t = 0.012, half = len / 2;
        const [a0, b0, a1, b1] = axis === 'a' ? [a - half, b - t, a + half, b + t] : [a - t, b - half, a + t, b + half];
        const post = (pa, pb) => S.box(pa - 0.01, pb - 0.01, pa + 0.01, pb + 0.01, 0, z0, '#6b727a', bo);
        if (axis === 'a') { post(a - half * 0.7, b); post(a + half * 0.7, b); } else { post(a, b - half * 0.7); post(a, b + half * 0.7); }
        const faces = {}; faces[axis === 'a' ? 'f' : 'l'] = face; faces[axis === 'a' ? 'k' : 'r'] = face;
        S.box(a0, b0, a1, b1, z0, z1, color, Object.assign({ faces, top: shade(color, -0.1) }, bo));
      },
      // a vehicle along `axis`, its front towards +axis (sgn 1) or −axis (−1); kinds in VEHICLES
      vehicle(a, b, axis, sgn, kind, color, vo) {
        const make = VEHICLES[kind] || VEHICLES.car;
        const dz = (vo && vo.z) || 0;
        const bx = (s0, s1, t0, t1, z0, z1, col, opt) => {
          if (sgn < 0) { const x = s0; s0 = -s1; s1 = -x; }
          z0 += dz; z1 += dz;
          if (axis === 'a') S.box(a + s0, b + t0, a + s1, b + t1, z0, z1, col, Object.assign({ role: (vo && vo.role) || 'deco' }, opt));
          else S.box(a + t0, b + s0, a + t1, b + s1, z0, z1, col, Object.assign({ role: (vo && vo.role) || 'deco' }, opt));
        };
        make(bx, color, S, { a, b, axis, sgn });
      },
      car(a, b, axis, color, vo) { S.vehicle(a, b, axis, 1, 'car', color, vo); },

      // ----- drawing -----
      zTop() {
        let z = 0;
        for (const p of prims) if (p.role === 'struct' || p.role === 'roof') z = Math.max(z, p.bb.z1);
        return z;
      },
      height() { finalize(); return Math.ceil(zmax + 2); },
      draw(c) {
        finalize();
        const was = setNight(S.night);
        for (const g of ground) {
          const show = g.role === 'fixed' || (g.role === 'dirt' ? phase !== 'normal' && phase !== 'near' : phase === 'normal' || phase === 'near');
          if (show) g.draw(c);
        }
        for (const p of order(prims.filter(visible))) p.draw(c, p.role === 'fixed' || p.role === 'site' ? 'normal' : phase);
        for (const fn of overs) fn(c);
        setNight(was);
      }
    };

    function addBox(a0, b0, a1, b1, z0, z1, color, bo, r, real) {
      const loc = { a0, b0, a1, b1, z0, z1 };
      const sn = indoor || bo.indoor ? 0 : snow;
      const bb = Object.assign(wbox(a0, b0, a1, b1), { z0, z1 });
      push({
        type: 'box', bb, loc, late: bo.late,
        draw(c, ph) {
          if (ph === 'slab') {
            if (z0 > 1) return;
            box(c, bb.u0, bb.v0, bb.u1, bb.v1, 0, 1.6, C.slab, f < 0.22 ? C.deck : shade(C.slab, 0.12));
            return;
          }
          let zt = z1, col = color, top = roofSnow(bo.top || shade(color, 0.18), sn), building = false;
          if (ph === 'rise') { zt = Math.min(z1, riseH); col = C.conc; top = zt < z1 ? C.deck : shade(C.conc, 0.1); building = true; }
          const lb = Object.assign({}, loc, { z1: zt });
          onLeft(c, bb.v1, bb.u0, bb.u1, z0, zt, col);
          deco(c, leftSide, lb, true, building);
          onRight(c, bb.u1, bb.v0, bb.v1, z0, zt, shade(col, -0.22));
          deco(c, rightSide, lb, false, building);
          flat(c, bb.u0, bb.v0, bb.u1, bb.v1, zt, top);
          if (building) {
            if (zt < z1) for (let i = 1; i < 4; i++) { const t = i / 4; line(c, [P(bb.u0 + (bb.u1 - bb.u0) * t, bb.v0, zt), P(bb.u0 + (bb.u1 - bb.u0) * t, bb.v1, zt)], 0.4, C.open); }
          } else if (bo.roof) bo.roof({ z: zt, flat: (p0, q0, p1, q1, fill) => { const w = wbox(p0, q0, p1, q1); flat(c, w.u0, w.v0, w.u1, w.v1, zt + 0.05, roofSnow(fill, sn)); }, line: (pts, w, col2, dash) => line(c, pts.map((p) => SP(p[0], p[1], zt + 0.05)), w, roofSnow(col2, sn), dash) });
        }
      }, r);
      function deco(c, side, lb, isLeft, building) {
        if (real && !real[side]) return;
        const w = wallOf(c, side, lb, isLeft);
        if (building) {
          // openings floor by floor, scaffolding over them
          const fl = 4 * ZM, n = Math.max(1, Math.round(w.len / 0.2));
          for (let z = z0; z + fl * 0.5 < lb.z1; z += fl) w.windows(w.s0, w.s1, z, Math.min(z + fl, lb.z1), n, 1, C.open, { lit: 0 });
          const st = Math.max(0.12, w.len / Math.max(1, Math.round(w.len / 0.25)));
          for (let s = w.s0 + 0.02; s <= w.s1; s += st) w.line(s, z0, s, lb.z1, C.scaf, 0.5);
          for (let z = z0 + fl; z < lb.z1; z += fl) w.line(w.s0, z, w.s1, z, C.scaf, 0.5);
          return;
        }
        const fn = bo.faces && (bo.faces[side] || bo.faces.all);
        if (fn) fn(w);
      }
    }
    function solid(type, a0, b0, a1, b1, z0, z1, d, go, defRole) {
      go = go || {};
      const r = go.role || (role === 'struct' ? defRole : role);
      if (r !== 'fixed' && overlapsCut(a0, b0, a1, b1)) return;
      const bb = Object.assign(wbox(a0, b0, a1, b1), { z0, z1 });
      const sn = indoor || go.indoor ? 0 : snow, roof = roofSnow(d.roof, sn);
      push({
        type, bb, late: go.late,
        draw(c, ph) {
          if (type === 'gable') { (worldAxis(d.axis) === 'u' ? gableU : gableV)(c, bb.u0, bb.v0, bb.u1, bb.v1, z0, d.rise, roof, d.wall); return; }
          if (type === 'vault') { (worldAxis(d.axis) === 'u' ? vaultU : vaultV)(c, bb.u0, bb.v0, bb.u1, bb.v1, z0, d.rise, roof, d.wall); return; }
          if (type === 'hip') { hipRoof(c, bb.u0, bb.v0, bb.u1, bb.v1, z0, d.rise, roof); return; }
          if (type === 'frustum') {
            const [u, v] = T(d.a, d.b);
            if (ph === 'slab') { if (z0 < 1) cylinder(c, u, v, Math.max(d.r0, d.r1), 0, 1.6, C.slab); return; }
            if (ph === 'rise') {
              const zt = Math.min(z1, riseH);
              if (zt > z0) frustum(c, u, v, d.r0, d.r0 + (d.r1 - d.r0) * (zt - z0) / (z1 - z0), z0, zt, C.conc, C.deck);
              return;
            }
            frustum(c, u, v, d.r0, d.r1, z0, z1, d.color, d.r1 > 0.05 ? roofSnow(d.top || shade(d.color, 0.18), sn) : d.top);
            if (d.deco) d.deco(c, u, v);
          }
        }
      }, r);
    }

    // what is drawn in this phase
    function visible(p) {
      if (p.role === 'fixed' || p.role === 'site') return true;
      if (phase === 'normal' || phase === 'near') return true;
      if (p.role === 'deco') return false;
      if (p.role === 'roof' || p.late || p.type === 'item' || p.type === 'custom') return phase === 'near';
      if (phase === 'rise') return p.bb.z0 < riseH;
      if (phase === 'slab') return p.bb.z0 <= 1;
      return false;
    }

    // ---------- painter's order ----------
    // A must be drawn before B when a plane separates them with A on the far side (u, then v, then height); boxes
    // that cut into each other go by their middle
    function before(A, B) {
      const a = A.bb, b = B.bb, e = 1e-6;
      if (a.u1 <= b.u0 + e) return true;
      if (b.u1 <= a.u0 + e) return false;
      if (a.v1 <= b.v0 + e) return true;
      if (b.v1 <= a.v0 + e) return false;
      if (a.z1 <= b.z0 + e) return true;
      if (b.z1 <= a.z0 + e) return false;
      const da = a.u0 + a.u1 + a.v0 + a.v1, db = b.u0 + b.u1 + b.v0 + b.v1;
      return Math.abs(da - db) > e ? da < db : A.i < B.i;
    }
    function screenBox(p) {
      const b = p.bb, s = p.sr || 0;
      return [(b.u0 - b.v1) * HW - s, (b.u1 - b.v0) * HW + s, (b.u0 + b.v0) * HH - b.z1 - s, (b.u1 + b.v1) * HH - b.z0 + 3];
    }
    function order(list) {
      const n = list.length, sb = list.map(screenBox), succ = list.map(() => []), indeg = new Array(n).fill(0);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const p = sb[i], q = sb[j];
        if (p[1] <= q[0] + 0.25 || q[1] <= p[0] + 0.25 || p[3] <= q[2] + 0.25 || q[3] <= p[2] + 0.25) continue;
        if (before(list[i], list[j])) { succ[i].push(j); indeg[j]++; } else { succ[j].push(i); indeg[i]++; }
      }
      // Kahn's order, the nearest-to-the-back first among the free ones (a small binary heap)
      const key = list.map((p) => p.bb.u0 + p.bb.u1 + p.bb.v0 + p.bb.v1 + p.bb.z0 * 0.001);
      const heap = [], out = [], done2 = new Array(n).fill(false);
      const less = (x, y) => key[x] < key[y] || (key[x] === key[y] && x < y);
      const pushH = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
      const popH = () => {
        const top = heap[0], last = heap.pop();
        if (heap.length) {
          heap[0] = last; let i = 0;
          for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && less(heap[l], heap[m])) m = l; if (r < heap.length && less(heap[r], heap[m])) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; }
        }
        return top;
      };
      for (let i = 0; i < n; i++) if (!indeg[i]) pushH(i);
      while (out.length < n) {
        let best = heap.length ? popH() : -1;
        if (best < 0) for (let i = 0; i < n; i++) if (!done2[i] && (best < 0 || less(i, best))) best = i;   // a cycle: break it
        if (done2[best]) continue;
        done2[best] = true; out.push(list[best]);
        for (const j of succ[best]) if (--indeg[j] === 0 && !done2[j]) pushH(j);
      }
      return out;
    }

    // ---------- the building site ----------
    const occupied = () => prims.filter((p) => (p.role === 'struct' || p.role === 'fixed') && (p.type === 'box' || p.type === 'frustum') && p.bb.z1 - p.bb.z0 > 3).map((p) => p.bb).concat(keep);
    function distTo(u, v, b) {
      const du = Math.max(b.u0 - u, 0, u - b.u1), dv = Math.max(b.v0 - v, 0, v - b.v1);
      return Math.hypot(du, dv);
    }
    // free ground in the world footprint, at least `min` tiles from every solid; nearest to `to` when given
    function spots(min, m) {
      const occ = occupied(), out = [];
      for (let u = m; u <= WU - m + 1e-6; u += 0.1) for (let v = m; v <= WV - m + 1e-6; v += 0.1) {
        let d = Infinity;
        for (const b of occ) d = Math.min(d, distTo(u, v, b));
        if (d >= min) out.push({ u, v, d });
      }
      return out;
    }
    function structBounds() {
      let b = null;
      for (const p of prims) if (p.role === 'struct') {
        const q = p.bb;
        b = b ? { u0: Math.min(b.u0, q.u0), v0: Math.min(b.v0, q.v0), u1: Math.max(b.u1, q.u1), v1: Math.max(b.v1, q.v1) } : Object.assign({}, q);
      }
      return b || { u0: WU * 0.3, v0: WV * 0.3, u1: WU * 0.7, v1: WV * 0.7 };
    }
    function drawDirt(c) {
      const r = rand(977 + S.variant * 31);
      for (const p of prims) if (p.role === 'struct' && (p.type === 'box' || p.type === 'frustum') && p.bb.z0 < 1) {
        const b = p.bb, m = 0.12;
        flat(c, Math.max(0, b.u0 - m), Math.max(0, b.v0 - m), Math.min(WU, b.u1 + m), Math.min(WV, b.v1 + m), 0.05, C.dirt);
      }
      const sb = structBounds();
      for (let i = 0; i < 26; i++) {
        const u = sb.u0 + r() * (sb.u1 - sb.u0), v = sb.v0 + r() * (sb.v1 - sb.v0);
        groundEllipse(c, u, v, 0.03 + r() * 0.05, 0.02 + r() * 0.04, 0.1, r() < 0.5 ? C.dirt2 : shade(C.dirt, 0.12));
      }
    }
    // a world point back to the local frame
    function local(u, v) {
      switch (dir) {
        case 1: return [v, H - u];
        case 2: return [W - u, H - v];
        case 3: return [W - v, u];
        default: return [u, v];
      }
    }
    function finalize() {
      if (done) return;
      done = true;
      const zTop = S.zTop();
      riseH = zTop * (0.18 + 0.82 * Math.max(0, (f || 0) - 1 / 3) / (0.9 - 1 / 3));
      if (phase !== 'normal') addSite(zTop);
      zmax = 0;
      for (const p of prims) if (visible(p)) zmax = Math.max(zmax, phase === 'rise' && p.role === 'struct' ? Math.min(p.bb.z1, riseH) : p.bb.z1);
      zmax = Math.max(zmax, siteTop);
    }
    let siteTop = 0;
    function addSite(zTop) {
      const was = role;
      role = 'site';
      const sb = structBounds(), cu = (sb.u0 + sb.u1) / 2, cv = (sb.v0 + sb.v1) / 2;
      const longU = sb.u1 - sb.u0 >= sb.v1 - sb.v0;
      if (phase === 'dig' || phase === 'slab') {
        // machines on the site itself: an excavator and a dump truck
        const du = longU ? (sb.u1 - sb.u0) * 0.25 : 0, dv = longU ? 0 : (sb.v1 - sb.v0) * 0.25;
        const [a1, b1] = local(cu - du, cv - dv), [a2, b2] = local(cu + du, cv + dv);
        S.vehicle(a1, b1, 'a', 1, 'excavator', C.crane, { role: 'site' });
        S.vehicle(a2, b2, longU === !(dir & 1) ? 'a' : 'b', -1, 'dump', '#e07b1a', { role: 'site' });
        if (phase === 'dig') {
          // stakes at the corners of what will stand
          for (const [u, v] of [[sb.u0, sb.v0], [sb.u1, sb.v0], [sb.u0, sb.v1], [sb.u1, sb.v1]]) {
            const [a, b] = local(Math.min(WU - 0.05, Math.max(0.05, u)), Math.min(WV - 0.05, Math.max(0.05, v)));
            S.item(a, b, 0.01, 6, (c, x, y) => { line(c, [[x, y], [x, y - 6]], 1, '#d84315'); }, { role: 'site' });
          }
        }
        siteTop = 30;
      } else {
        // the tower crane: by the building when there is room, else inside it
        const free = spots(0.14, 0.16);
        let pick = null;
        for (const s of free) {
          const d = s.d + Math.hypot(s.u - cu, s.v - cv) * 0.08;
          if (!pick || d < pick.score) pick = { u: s.u, v: s.v, score: d };
        }
        if (!pick) pick = { u: sb.u0 + Math.min(0.15, (sb.u1 - sb.u0) / 2), v: sb.v0 + Math.min(0.15, (sb.v1 - sb.v0) / 2) };
        crane(pick.u, pick.v, zTop, cu, cv);
        // a mixer or pallets on free ground
        const far = free.filter((s) => Math.hypot(s.u - pick.u, s.v - pick.v) > 0.45 && s.d > 0.2);
        if (far.length) {
          const s = far[Math.floor(far.length / 2)], [a, b] = local(s.u, s.v);
          if (phase === 'rise') S.vehicle(a, b, 'a', 1, 'mixer', '#e9ebee', { role: 'site' });
          else for (let i = 0; i < 3; i++) S.box(a - 0.1 + i * 0.07, b - 0.03, a - 0.05 + i * 0.07, b + 0.03, 0, 2.5 + (i % 2), '#a47a4a', { role: 'site' });
        }
      }
      role = was;
    }
    function crane(u, v, zTop, cu, cv) {
      const zc = zTop + 16, [a, b] = local(u, v);
      siteTop = zc + 9;
      S.custom(a - 0.035, b - 0.035, a + 0.035, b + 0.035, 0, zc, (c) => {
        const [x, y] = P(u, v, 0), w = 2.2;
        c.fillStyle = tint(C.crane); c.fillRect(x - w, y - zc, w * 2, zc);
        c.strokeStyle = tint(shade(C.crane, -0.35)); c.lineWidth = 0.5; c.beginPath();
        for (let z = 0; z < zc - 3; z += 3) { c.moveTo(x - w, y - z); c.lineTo(x + w, y - z - 3); }
        c.stroke();
        c.fillStyle = tint('#3b4148'); c.fillRect(x - 3, y - 4, 6, 4);
      }, { role: 'site' });
      // the jib towards the building, as long as the footprint allows; the counter-jib behind
      let du = cu - u, dv = cv - v;
      if (Math.abs(du) >= Math.abs(dv)) { du = Math.sign(du) || 1; dv = 0; } else { dv = Math.sign(dv) || 1; du = 0; }
      const room = (d, x, max) => (d > 0 ? max - x : d < 0 ? x : 0) - 0.06;
      const L = Math.max(0.3, Math.min(3, room(du, u, WU) + room(dv, v, WV)));
      const Lc = Math.max(0, Math.min(0.5, room(-du, u, WU) + room(-dv, v, WV)));
      S.over((c) => {
        const top = P(u, v, zc), end = P(u + du * L, v + dv * L, zc), back = P(u - du * Lc, v - dv * Lc, zc), apex = P(u, v, zc + 8);
        const end2 = P(u + du * L, v + dv * L, zc + 2.5);
        line(c, [top, end], 1.4, C.crane);
        line(c, [[top[0], top[1] - 2.5], end2], 0.8, C.crane);
        line(c, [apex, end2], 0.5, '#6b6f74');
        if (Lc > 0.02) { line(c, [top, back], 1.6, C.crane); line(c, [apex, back], 0.5, '#6b6f74'); const bk = P(u - du * Lc * 0.85, v - dv * Lc * 0.85, zc); c.fillStyle = tint('#8d9196'); c.fillRect(bk[0] - 2.5, bk[1] - 1, 5, 4); }
        line(c, [[top[0], top[1]], apex], 1.2, C.crane);
        c.fillStyle = tint('#3d6f8f'); c.fillRect(top[0] - 2, top[1] - 1, 4, 3);
        // the hook and its load
        const t = 0.62, hk = P(u + du * L * t, v + dv * L * t, zc), zl = Math.max(4, zTop * 0.55), ld = P(u + du * L * t, v + dv * L * t, zl);
        line(c, [hk, ld], 0.5, '#3b4148');
        c.fillStyle = tint('#7a5a3a'); c.fillRect(ld[0] - 3, ld[1], 6, 2.2);
      });
    }
    return S;
  }

  // the heights of the trees (px at scale 1), for their boxes in a scene; render/scenery.js draws them
  const TREE_H = { pine: 36, spruce: 34, birch: 30, olive: 19, palm: 32, cypress: 34, shrub: 9 };

  // ---------- vehicles: boxes along their axis (s from back to front, t across), heights in px ----------
  const glassC = '#3c4a58';
  const VEHICLES = {
    car(bx, col) { bx(-0.075, 0.075, -0.038, 0.038, 0, 2.6, col); bx(-0.045, 0.03, -0.032, 0.032, 2.6, 4.4, glassC, { top: col }); },
    van(bx, col) { bx(-0.1, 0.1, -0.045, 0.045, 0, 5, col || '#f0f0ec'); bx(0.07, 0.1, -0.042, 0.042, 2.6, 4.4, glassC, { top: col || '#f0f0ec' }); },
    truck(bx, col) {
      bx(-0.24, 0.14, -0.055, 0.055, 0.8, 7, '#e9ebee', { faces: { all: (w) => w.band(5.6, 6.4, col || '#2f6fb3') } });
      bx(0.15, 0.25, -0.05, 0.05, 0, 5.6, col || '#2f6fb3', { faces: { all: (w) => w.rect(w.s0, w.s1, 3.4, 5, glassC) } });
    },
    bus(bx, col) {
      bx(-0.25, 0.25, -0.05, 0.05, 0, 5.6, col || '#2f6fb3', { top: '#e3e6e9', faces: { all: (w) => { w.rect(w.s0 + 0.02, w.s1 - 0.02, 2.6, 4.6, glassC); w.band(0, 1, '#2b2f33'); } } });
    },
    fire(bx) {
      bx(-0.2, 0.2, -0.05, 0.05, 0, 5.4, '#d32f2f', { top: '#e0e0e0', faces: { all: (w) => { w.band(2.2, 2.9, '#f5f5f5'); w.band(0, 0.8, '#2b2f33'); } } });
      bx(0.12, 0.2, -0.05, 0.05, 5.4, 6.2, '#d32f2f', { faces: { all: (w) => w.rect(w.s0, w.s1, 5.4, 6.2, glassC) } });
      bx(0.13, 0.17, -0.03, 0.03, 6.2, 7, '!#5a8fe0', { top: '!#8fb8ff' });
    },
    plough(bx, col) {
      bx(-0.17, 0.07, -0.05, 0.05, 0, 4.6, '#8d949b');
      bx(0.07, 0.17, -0.05, 0.05, 0, 5.4, col || '#f28a1e', { faces: { all: (w) => w.rect(w.s0, w.s1, 3.4, 5, glassC) } });
      bx(0.18, 0.22, -0.085, 0.085, 0, 2.4, '#f2c230', { top: '#c9a020' });
    },
    fuel(bx) {
      bx(-0.24, 0.12, -0.05, 0.05, 1, 5.4, '#eef0f2', { faces: { all: (w) => w.band(3, 3.6, '#2f8f5a') } });
      bx(0.13, 0.23, -0.05, 0.05, 0, 5.2, '#2f8f5a', { faces: { all: (w) => w.rect(w.s0, w.s1, 3.2, 4.8, glassC) } });
    },
    tug(bx, col) {
      bx(0.16, 0.25, -0.04, 0.04, 0, 2.8, col || '#f2b705', { top: '#3b4148' });
      for (let i = 0; i < 3; i++) {
        const s = 0.04 - i * 0.12;
        bx(s - 0.05, s + 0.05, -0.04, 0.04, 0.6, 1.4, '#5d646b');
        bx(s - 0.04, s + 0.04, -0.03, 0.03, 1.4, 3.6, ['#2f6fb3', '#c8382c', '#3a8f4b', '#7b4ea3'][i % 4]);
      }
    },
    deicer(bx, col, S, at) {
      bx(-0.2, 0.08, -0.05, 0.05, 0.8, 5, '#f28a1e');
      bx(0.09, 0.2, -0.05, 0.05, 0, 5.2, '#f28a1e', { faces: { all: (w) => w.rect(w.s0, w.s1, 3.2, 4.8, glassC) } });
      const s = at.sgn, d = at.axis === 'a' ? [1, 0] : [0, 1];
      S.custom(at.a - 0.02, at.b - 0.02, at.a + 0.02, at.b + 0.02, 5, 20, (c) => {
        const p0 = S.P(at.a - d[0] * 0.1 * s, at.b - d[1] * 0.1 * s, 5), p1 = S.P(at.a + d[0] * 0.05 * s, at.b + d[1] * 0.05 * s, 18);
        line(c, [p0, p1], 1.6, '#e8e8e8');
        c.fillStyle = tint('#f28a1e'); c.fillRect(p1[0] - 2.5, p1[1] - 2, 5, 3.5);
      }, { role: 'deco' });
    },
    excavator(bx, col, S, at) {
      bx(-0.09, 0.09, -0.06, 0.06, 0, 1.6, '#3b4148');
      bx(-0.07, 0.05, -0.05, 0.05, 1.6, 4.6, col || '#f2b705');
      bx(0.0, 0.05, -0.05, 0.0, 4.6, 7.4, glassC, { top: col || '#f2b705' });
      const s = at.sgn, d = at.axis === 'a' ? [1, 0] : [0, 1];
      S.custom(at.a - 0.02, at.b - 0.02, at.a + 0.02, at.b + 0.02, 0, 12, (c) => {
        const p0 = S.P(at.a + d[0] * 0.04 * s, at.b + d[1] * 0.04 * s, 5), p1 = S.P(at.a + d[0] * 0.14 * s, at.b + d[1] * 0.14 * s, 12), p2 = S.P(at.a + d[0] * 0.22 * s, at.b + d[1] * 0.22 * s, 2);
        line(c, [p0, p1, p2], 1.8, col || '#f2b705');
        c.fillStyle = tint('#3b4148'); c.fillRect(p2[0] - 2, p2[1] - 1, 4, 3);
      }, { role: 'site' });
    },
    dump(bx, col) {
      bx(-0.17, 0.08, -0.055, 0.055, 1, 5.6, col || '#e07b1a', { top: '#8a6a44' });
      bx(0.09, 0.18, -0.05, 0.05, 0, 5.4, col || '#e07b1a', { faces: { all: (w) => w.rect(w.s0, w.s1, 3.4, 5, glassC) } });
    },
    mixer(bx) {
      bx(-0.17, 0.08, -0.05, 0.05, 1, 6, '#d5d9de', { faces: { all: (w) => { w.rect(w.s0 + 0.04, w.s0 + 0.07, 1, 6, '#e07b1a'); w.rect(w.s1 - 0.09, w.s1 - 0.06, 1, 6, '#e07b1a'); } } });
      bx(0.09, 0.18, -0.05, 0.05, 0, 5.4, '#e07b1a', { faces: { all: (w) => w.rect(w.s0, w.s1, 3.4, 5, glassC) } });
    },
    kloader(bx) { bx(-0.12, 0.12, -0.07, 0.07, 0, 2.2, '#f2c230', { top: '#c4c8cc' }); bx(0.08, 0.12, -0.04, 0.04, 2.2, 5, glassC, { top: '#f2c230' }); }
  };

  return {
    HW, HH, ZM, P, poly, flat, onLeft, onRight, box, windowsLeft, windowsRight, gableU, gableV, hipRoof, vaultU, vaultV,
    cylinder, frustum, ring, groundEllipse, line, glow, shade, mix, rgba, lit, tint, setNight, isNight, rand, hash, scene,
    snowy, roofSnow, SNOW, TREE_H, CONSTRUCTION: C
  };
})();
