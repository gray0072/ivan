'use strict';

// Sky Hub — render/aircraft.js: an aircraft on the map, drawn to scale from its type's drawing fields (data/aircraft.js:
// span, length, engines, engineCount, mount, wing, tail, decks, cargo — spec/contracts.md § 6) in an airline's livery
// (data/airlines.js `livery`: top, belly, line, line2, tail, titles, emblem; the fin's emblem by art/emblems.js), at
// any heading. Its fuselage is a body of revolution cut into thin horizontal slices, each slice the fuselage's outline
// at its height painted in the livery's band (belly, cheatline, top), so the nose is round, the tail cone sweeps up
// and the cheatline shows on its side; then the wings with their sweep, dihedral and tips, the engines (pods under the
// wings, pods at the tail, nacelles with propellers on a high wing), the gear, the tailplane (low or on top of a
// T-tail) and the fin standing up with the emblem on it. The windows run along the side we see (two rows on a double
// deck, none on a freighter). At night: the cabin windows lit, the navigation lights (red on the left wingtip, green
// on the right, white at the tail) and the red beacons.
//
// Copied from arlanda-rising/render/aircraft.js and rebuilt for Sky Hub's projection (render/art.js `Art.P`, a tile
// = 50 m, 64 × 32 px). The shape of each type beyond its fields (fuselage width, wing sweep and chords, nacelles, the
// fin) is in AIRCRAFT_SHAPE below, with a fallback worked out from the fields for a type it does not know.
//
// CONTRACT: heights. spec/contracts.md § 2 exaggerates heights ×2 (ART_Z_PER_M = 1.4 px a metre); at that a
// fuselage comes out 1.8 × taller than it is wide and the aircraft looks inflated, so aircraft, ground vehicles and
// jet bridges use AIRCRAFT_Z_PER_M = 1.0 px a metre (about 1.3 × the true height in this view). People
// (render/people.js) stay taller so they read.
//
// Pure drawing: no clock, no randomness, the same picture for the same arguments (the renderer caches it per heading
// and zoom). Loaded after render/art.js and art/emblems.js. Owner: session 2 · art track.
//
//   AircraftArt.draw(c, type, livery, hdg, o)  o = { night, scale, shadow, gear }: origin = the aircraft's centre on the
//                                              ground (z 0); `scale` the zoom it is drawn for (finer detail from 1.5);
//                                              `shadow: true` draws shadow() under it first (a plane on the ground)
//   AircraftArt.shadow(c, type, hdg)           the ground shadow alone (at z 0, same origin)
//   AircraftArt.size(type) → { r }             half the bounding size in px, lights included: a 2r × 2r canvas with
//                                              the origin at its centre holds every heading
//   AircraftArt.door(type) → { x, y, z }        the front left door in the aircraft's frame, metres: x to the right
//                                              wing (the door is at −x), y to the nose from the centre, z the sill
//   AircraftArt.shape(type)                    the resolved shape (metres), for the renderer and the sheets
// `type` is an AIRCRAFT id (or the entry itself); `hdg` radians in map space, 0 = +u, π/2 = +v.

const AIRCRAFT_Z_PER_M = 1.0;

// The shape of each type beyond the contract's fields, metres and degrees (real dimensions, rounded):
//   dia, hgt  the fuselage's width and height    belly  its underside above the ground   nose  the nose's length ×dia
//   tail  the tail cone's share of the length    sweep  the wing's sweep   wingAt  the wing root's leading edge, as a
//   share of the length from the nose            rootC, tipC  the wing's chords   dih  dihedral
//   eng  the engines' places, a share of the half-span   nac [length, radius]   prop  the propeller's diameter
//   fin  the fin's height above the fuselage     finC, finTip  its chords   finSweep   stab, stabC  the tailplane's
//   half-span and root chord                    tip  the wingtip: winglet, sharklet, scimitar, raked, curved, fence
//   tipH  its height                             hump  [length from the nose, extra height] (the 747's upper deck)
const AIRCRAFT_SHAPE = {
  atr72: { dia: 2.6, belly: 1.0, nose: 1.4, tail: 0.3, sweep: 2, wingAt: 0.42, rootC: 2.6, tipC: 1.5, dih: 2, eng: [0.3], nac: [5.6, 0.6], prop: 3.9, fin: 4.0, finC: 4.6, finTip: 2.4, finSweep: 34, stab: 3.8, stabC: 2.0 },
  dh8d: { dia: 2.7, belly: 1.1, nose: 1.6, tail: 0.28, sweep: 2, wingAt: 0.39, rootC: 3.0, tipC: 1.5, dih: 2, eng: [0.29], nac: [6.4, 0.65], prop: 4.1, fin: 4.3, finC: 5.0, finTip: 2.6, finSweep: 32, stab: 4.1, stabC: 2.2 },
  e190: { dia: 3.0, belly: 1.25, nose: 1.6, tail: 0.27, sweep: 24, wingAt: 0.38, rootC: 4.8, tipC: 1.4, dih: 5, eng: [0.33], nac: [3.7, 0.8], fin: 5.0, finC: 4.6, finTip: 2.0, finSweep: 40, stab: 5.4, stabC: 2.4, tip: 'winglet', tipH: 1.6 },
  a220: { dia: 3.7, belly: 1.4, nose: 1.6, tail: 0.26, sweep: 26, wingAt: 0.38, rootC: 5.6, tipC: 1.4, dih: 5, eng: [0.33], nac: [4.4, 1.05], fin: 5.8, finC: 5.6, finTip: 2.4, finSweep: 40, stab: 6.0, stabC: 2.8 },
  a320: { dia: 3.95, belly: 1.6, nose: 1.5, tail: 0.25, sweep: 25, wingAt: 0.37, rootC: 6.1, tipC: 1.5, dih: 5, eng: [0.32], nac: [4.4, 1.1], fin: 5.8, finC: 5.8, finTip: 2.4, finSweep: 38, stab: 6.3, stabC: 3.0, tip: 'sharklet', tipH: 2.4 },
  a321: { dia: 3.95, belly: 1.6, nose: 1.5, tail: 0.22, sweep: 25, wingAt: 0.39, rootC: 6.1, tipC: 1.5, dih: 5, eng: [0.32], nac: [4.6, 1.12], fin: 5.8, finC: 5.8, finTip: 2.4, finSweep: 38, stab: 6.3, stabC: 3.0, tip: 'sharklet', tipH: 2.4 },
  b738: { dia: 3.76, belly: 1.2, nose: 1.55, tail: 0.25, sweep: 25, wingAt: 0.38, rootC: 6.0, tipC: 1.3, dih: 6, eng: [0.27], nac: [4.0, 1.0], fin: 7.0, finC: 6.4, finTip: 2.4, finSweep: 38, stab: 6.7, stabC: 3.0, tip: 'winglet', tipH: 2.4 },
  b38m: { dia: 3.76, belly: 1.2, nose: 1.55, tail: 0.25, sweep: 25, wingAt: 0.38, rootC: 6.0, tipC: 1.3, dih: 6, eng: [0.27], nac: [4.7, 1.15], fin: 7.0, finC: 6.4, finTip: 2.4, finSweep: 38, stab: 6.7, stabC: 3.0, tip: 'scimitar', tipH: 2.9 },
  a330: { dia: 5.64, belly: 2.0, nose: 1.5, tail: 0.25, sweep: 30, wingAt: 0.37, rootC: 10.0, tipC: 2.2, dih: 5, eng: [0.32], nac: [5.6, 1.5], fin: 8.8, finC: 9.5, finTip: 3.4, finSweep: 40, stab: 9.8, stabC: 4.5, tip: 'winglet', tipH: 2.7 },
  b789: { dia: 5.77, belly: 1.9, nose: 1.5, tail: 0.24, sweep: 32, wingAt: 0.38, rootC: 10.5, tipC: 1.8, dih: 7, eng: [0.32], nac: [6.0, 1.65], fin: 8.8, finC: 9.0, finTip: 3.2, finSweep: 40, stab: 9.6, stabC: 4.5, tip: 'raked' },
  b77w: { dia: 6.2, belly: 2.2, nose: 1.5, tail: 0.24, sweep: 31.6, wingAt: 0.37, rootC: 12, tipC: 2.2, dih: 6, eng: [0.30], nac: [7.3, 2.0], fin: 9.8, finC: 11, finTip: 4, finSweep: 40, stab: 10.7, stabC: 5, tip: 'raked' },
  a359: { dia: 5.96, belly: 2.0, nose: 1.5, tail: 0.24, sweep: 31.9, wingAt: 0.38, rootC: 11.5, tipC: 2.0, dih: 6, eng: [0.31], nac: [6.0, 1.7], fin: 8.8, finC: 10, finTip: 3.5, finSweep: 40, stab: 9.6, stabC: 4.6, tip: 'curved', tipH: 2.4, mask: true },
  a388: { dia: 7.14, hgt: 8.41, belly: 2.5, nose: 1.15, tail: 0.24, sweep: 33.5, wingAt: 0.36, rootC: 17, tipC: 4, dih: 5, eng: [0.33, 0.6], nac: [6.0, 1.6], fin: 12.5, finC: 13, finTip: 4.5, finSweep: 42, stab: 15, stabC: 6.5, tip: 'fence', tipH: 2.4 },
  b748f: { dia: 6.5, belly: 2.3, nose: 1.3, tail: 0.24, sweep: 37.5, wingAt: 0.38, rootC: 14, tipC: 3, dih: 6, eng: [0.35, 0.62], nac: [5.5, 1.55], fin: 10.5, finC: 11, finTip: 4, finSweep: 45, stab: 11, stabC: 5.5, tip: 'raked', hump: [24, 3.0] },
  atr72f: { dia: 2.6, belly: 1.0, nose: 1.4, tail: 0.3, sweep: 2, wingAt: 0.42, rootC: 2.6, tipC: 1.5, dih: 2, eng: [0.3], nac: [5.6, 0.6], prop: 3.9, fin: 4.0, finC: 4.6, finTip: 2.4, finSweep: 34, stab: 3.8, stabC: 2.0 },
  b738f: { dia: 3.76, belly: 1.2, nose: 1.55, tail: 0.25, sweep: 25, wingAt: 0.38, rootC: 6.0, tipC: 1.3, dih: 6, eng: [0.27], nac: [4.0, 1.0], fin: 7.0, finC: 6.4, finTip: 2.4, finSweep: 38, stab: 6.7, stabC: 3.0, tip: 'winglet', tipH: 2.4 },
  b763f: { dia: 5.03, belly: 1.7, nose: 1.5, tail: 0.25, sweep: 31.5, wingAt: 0.39, rootC: 8.6, tipC: 1.9, dih: 6, eng: [0.3], nac: [5.2, 1.4], fin: 8.2, finC: 8.4, finTip: 3.2, finSweep: 40, stab: 8.6, stabC: 4.0 },
  gl7t: { dia: 2.7, belly: 1.2, nose: 1.8, tail: 0.3, sweep: 33, wingAt: 0.42, rootC: 5.0, tipC: 1.2, dih: 3, eng: [], nac: [3.5, 0.8], fin: 4.3, finC: 4.8, finTip: 2.6, finSweep: 45, stab: 5, stabC: 2.2, tip: 'winglet', tipH: 1.8 }
};

const AircraftArt = (() => {
  const ZK = AIRCRAFT_Z_PER_M, KX = 0.64, KY = 0.32;   // px a metre: Art.P(u, v, z) with a tile of 50 m
  const METAL = '#cdd2d7', WING = '#d3d7db', GEAR = '#33363a', TYRE = '#1d1f21', GLASS = '#26313b';
  const DEFAULT_LIVERY = { top: '#f4f5f6', belly: '#d9dde1', line: '#8a96a3', tail: '#f4f5f6' };
  const shapes = {};

  // ---------- the type: its fields and its shape ----------
  function entry(type) {
    if (type && typeof type === 'object') return type;
    return (typeof AIRCRAFT !== 'undefined' && AIRCRAFT[type]) || null;
  }
  // the resolved shape, metres: the table's row over a fallback worked out from the contract's fields
  function shape(type) {
    const key = typeof type === 'string' ? type : (type && type.id) || null;
    if (key && shapes[key]) return shapes[key];
    const t = entry(type) || { span: 34, length: 37, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1 };
    const L = t.length || 37, B = t.span || 34, prop = t.engines === 'prop', big = L > 50;
    const dia = Math.max(2.4, Math.min(7.2, L * (big ? 0.085 : prop ? 0.095 : 0.1)));
    const base = {
      dia, belly: dia * 0.38, nose: 1.5, tail: 0.25, sweep: prop ? 2 : big ? 32 : 25, wingAt: t.mount === 'tail' ? 0.42 : 0.38,
      rootC: L * (prop ? 0.1 : 0.16), tipC: L * 0.04, dih: prop ? 2 : 5,
      eng: t.mount === 'tail' ? [] : (t.engineCount || 2) >= 4 ? [0.34, 0.6] : [prop ? 0.3 : 0.32],
      nac: prop ? [L * 0.2, 0.6] : [L * 0.11, dia * (big ? 0.28 : 0.28)], prop: prop ? B * 0.14 : 0,
      fin: L * (big ? 0.14 : 0.16), finC: L * 0.15, finTip: L * 0.065, finSweep: prop ? 34 : 40, stab: B * 0.17, stabC: L * 0.075
    };
    const row = (key && AIRCRAFT_SHAPE[key]) || {};
    const s = Object.assign(base, row);
    s.L = L; s.B = B; s.hgt = row.hgt || s.dia * (t.decks === 2 && !row.hgt ? 1.18 : 1);
    s.prop = prop ? (row.prop || base.prop) : 0;
    s.high = t.wing === 'high'; s.ttail = t.tail === 't'; s.rear = t.mount === 'tail';
    s.cargo = !!t.cargo; s.decks = t.decks || 1;
    s.top0 = s.belly + s.hgt;
    if (key) shapes[key] = s;
    return s;
  }

  // ---------- the fuselage's profile: at y (metres, + to the nose) its top, bottom and half-width ----------
  function profile(s) {
    const L = s.L, rh0 = s.dia / 2, bot0 = s.belly, top0 = s.top0, noseLen = s.nose * s.dia, tailLen = s.tail * L;
    const tipZ = bot0 + s.hgt * 0.36, endZ = top0 - s.hgt * 0.3;
    const hump = s.hump;
    return (y) => {
      const dn = L / 2 - y, dt = y + L / 2;
      let top = top0, bot = bot0, rh = rh0;
      if (hump) {
        const ramp = L * 0.1, f = dn < hump[0] - ramp ? 1 : dn < hump[0] ? (hump[0] - dn) / ramp : 0;
        top += hump[1] * Math.sin(f * Math.PI / 2);
      }
      if (dn < noseLen) {
        const t = Math.max(0, dn / noseLen), k = Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
        const tb = Math.min(1, t * 1.7), kb = Math.sqrt(Math.max(0, 1 - (1 - tb) * (1 - tb)));
        top = tipZ + (top - tipZ) * k;
        bot = tipZ - (tipZ - bot) * kb;
        rh = rh0 * Math.sqrt(k);
      }
      if (dt < tailLen) {
        const t = Math.max(0, dt / tailLen);
        top = top - (1 - t) * (1 - t) * s.hgt * 0.12;
        bot = endZ - (endZ - bot) * Math.pow(t, 0.85);
        rh = rh0 * (0.14 + 0.86 * Math.pow(t, 0.7));
      }
      return { top, bot, rh };
    };
  }
  // the half-width of the fuselage at (y, z)
  const halfWidth = (pr, y, z) => {
    const p = pr(y), zc = (p.top + p.bot) / 2, rv = (p.top - p.bot) / 2;
    if (rv <= 0) return 0;
    const t = (z - zc) / rv;
    return t <= -1 || t >= 1 ? 0 : p.rh * Math.sqrt(1 - t * t);
  };
  // the stations along the length: dense at the nose and the tail
  function stations(s) {
    if (s._st) return s._st;
    const L = s.L, nl = s.nose * s.dia, tl = s.tail * L, out = [];
    for (let i = 0; i <= 14; i++) out.push(L / 2 - nl * (1 - Math.cos(i / 14 * Math.PI / 2)));
    const mid0 = L / 2 - nl, mid1 = -L / 2 + tl;
    for (let i = 1; i < 6; i++) out.push(mid0 + (mid1 - mid0) * i / 6);
    for (let i = 0; i <= 12; i++) out.push(-L / 2 + tl * (1 - i / 12));
    out.push(-L / 2);
    return (s._st = out.sort((a, b) => b - a));
  }

  // ---------- the frame: local metres (x to the right wing, y to the nose, z up) → the canvas ----------
  function frame(hdg) {
    const ch = Math.cos(hdg), sh = Math.sin(hdg);
    const S = (x, y, z) => { const U = y * ch - x * sh, V = y * sh + x * ch; return [(U - V) * KX, (U + V) * KY - z * ZK]; };
    const depth = (x, y) => (y * ch - x * sh) + (y * sh + x * ch);
    // the side towards the viewer (+1 the right, −1 the left); the nose's and the tail's ends facing the viewer
    return { ch, sh, S, depth, near: ch - sh > 0 ? 1 : -1, noseFaces: ch + sh > 0 };
  }
  function fill(c, pts, col) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fillStyle = Art.tint(col);
    c.fill();
  }
  // a flat shape in the frame: pts [[x, y, z], …]
  const flat3 = (c, F, pts, col) => fill(c, pts.map((p) => F.S(p[0], p[1], p[2])), col);

  // ---------- a body of revolution cut into slices (the fuselage, the nacelles) ----------
  // ys the stations, pr(y) → { top, bot, rh }, at (x0, 0) shifted by y0; colour(f, z) the slice's colour (f 0..1 up)
  function body(c, F, x0, y0, ys, pr, zmin, zmax, n, colour, extra) {
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, z = zmin + (zmax - zmin) * f, right = [];
      for (const y of ys) {
        const w = halfWidth(pr, y, z);
        if (w > 1e-3) right.push([w, y]);
      }
      if (right.length < 2) continue;
      const pts = right.map(([w, y]) => F.S(x0 + w, y0 + y, z)).concat(right.slice().reverse().map(([w, y]) => F.S(x0 - w, y0 + y, z)));
      fill(c, pts, colour(f, z));
      if (extra) extra(c, right, z, f);
    }
  }

  // ---------- the parts ----------
  function wingGeo(s, side) {
    const B = s.B, semi = B / 2, xr = s.dia * 0.42, tanS = Math.tan(s.sweep * Math.PI / 180);
    const yLE = s.L / 2 - s.wingAt * s.L;
    const zr = s.high ? s.top0 + 0.15 : s.belly + s.hgt * 0.2;
    const dz = (x) => (Math.abs(x) - xr) * Math.tan(s.dih * Math.PI / 180);
    const le = (x) => yLE - tanS * (Math.abs(x) - xr);
    const pts = [];
    const P = (x, y) => pts.push([side * x, y, zr + dz(x)]);
    P(xr, yLE);
    if (s.tip === 'raked') { P(semi * 0.86, le(semi * 0.86)); P(semi, le(semi * 0.86) - tanS * semi * 0.14 * 1.9 - s.tipC * 0.5); P(semi, le(semi * 0.86) - tanS * semi * 0.14 * 1.9 - s.tipC * 0.85); }
    else { P(semi, le(semi)); P(semi, le(semi) - s.tipC); }
    if (!s.prop) {
      // the trailing edge's kink: straight across inboard, swept outboard
      const xk = semi * 0.34, ck = s.tipC + (s.rootC - s.tipC) * 0.5;
      P(xk, le(xk) - ck);
    }
    P(xr, yLE - s.rootC);
    return { pts, zr, le, dz, semi, yLE, xr, tipY: s.tip === 'raked' ? le(semi * 0.86) - tanS * semi * 0.14 * 1.9 - s.tipC * 0.7 : le(semi) - s.tipC / 2, tipZ: zr + dz(semi) };
  }
  function wing(c, F, s, side, liv) {
    const g = wingGeo(s, side);
    flat3(c, F, g.pts, s.high ? Art.shade(liv.wing || WING, 0.02) : liv.wing || WING);
    // the wing's leading edge, a little darker, reads its sweep at a distance
    const a = g.pts[0], b = g.pts[1];
    Art.line(c, [F.S(a[0], a[1], a[2]), F.S(b[0], b[1], b[2])], 0.35, Art.shade(liv.wing || WING, -0.25));
    return g;
  }
  // a wingtip device standing up at the tip (or the raked tip, already in the wing's outline)
  function wingtip(c, F, s, side, g, liv) {
    if (!s.tip || s.tip === 'raked') return;
    const x = side * g.semi, y0 = g.le(g.semi), z = g.tipZ, h = s.tipH || 2, col = liv.winglet || liv.tail || METAL;
    if (s.tip === 'fence') {
      flat3(c, F, [[x, y0 + 0.4, z], [x, y0 - s.tipC, z + h * 0.6], [x, y0 - s.tipC, z - h * 0.4]], col);
      return;
    }
    const back = s.tip === 'winglet' ? 0.55 : s.tip === 'scimitar' ? 0.8 : 0.65;
    const pts = [[x, y0, z], [x, y0 - s.tipC, z], [x + side * 0.2, y0 - s.tipC - h * back * 0.6, z + h], [x + side * 0.2, y0 - s.tipC * 0.4 - h * back * 0.5, z + h]];
    if (s.tip === 'scimitar') pts.push([x, y0 - s.tipC * 0.3, z - h * 0.3]);
    flat3(c, F, pts, col);
  }
  // the jet engines under a wing, or the propeller nacelles on a high wing
  function engines(c, F, s, side, g, liv, o) {
    for (const e of s.eng) nacelle(c, F, s, side * e * g.semi, g, liv, o);
  }
  function nacelle(c, F, s, x, g, liv, o) {
    const [len, r] = s.nac, yle = g.le(x), zw = g.zr + g.dz(x);
    const prop = !!s.prop;
    const front = yle + (prop ? 0.42 : 0.6) * len, zc = prop ? zw - r * 0.35 : zw - r * 1.1;
    const pr = (y) => {
      const d = front - y, t = d / len;
      if (t < 0 || t > 1) return { top: zc, bot: zc, rh: 0 };
      const k = t < 0.12 ? 0.82 + 0.18 * (t / 0.12) : t > 0.7 ? 1 - (t - 0.7) / 0.3 * 0.55 : 1;
      return { top: zc + r * k, bot: zc - r * k, rh: r * k };
    };
    const ys = [];
    for (let i = 0; i <= 10; i++) ys.push(front - len * i / 10);
    const col = liv.engine || (prop ? Art.shade(liv.top || METAL, -0.04) : '#e3e6e9');
    if (!prop) {
      // the pylon: a thin wall from the wing down to the pod
      flat3(c, F, [[x, yle + 0.2, zw], [x, yle - len * 0.5, zw], [x, front - len * 0.75, zc + r * 0.8], [x, front - len * 0.2, zc + r * 0.8]], Art.shade(WING, -0.2));
    }
    body(c, F, x, 0, ys, pr, zc - r, zc + r, Math.max(3, Math.round(r * 2 * ZK * (o.scale || 1))), (f) => Art.shade(col, -0.16 + f * 0.2));
    // the intake, dark, when the front faces the viewer
    if (F.noseFaces) disc(c, F, x, front + 0.02, zc, r * (prop ? 0.5 : 0.78), prop ? '#5b6168' : '#2b2e31');
    if (prop) propeller(c, F, s, x, front + 0.3, zc, o);
  }
  // a disc standing across the heading at (x, y), centre height z
  function disc(c, F, x, y, z, r, col, alpha) {
    const pts = [];
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; pts.push(F.S(x + Math.cos(a) * r, y, z + Math.sin(a) * r)); }
    if (alpha != null) { c.save(); c.globalAlpha *= alpha; fill(c, pts, col); c.restore(); }
    else fill(c, pts, col);
  }
  function propeller(c, F, s, x, y, z, o) {
    const R = s.prop / 2;
    disc(c, F, x, y, z, R, '#2a2d31', 0.13);
    const lw = Math.max(0.25, 0.4 / (o.scale || 1));
    c.save(); c.globalAlpha *= 0.55;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.3;
      Art.line(c, [F.S(x, y, z), F.S(x + Math.cos(a) * R * 0.95, y, z + Math.sin(a) * R * 0.95)], lw, '#30343a');
    }
    c.restore();
    disc(c, F, x, y + 0.2, z, 0.3, '#3a3e44');
  }
  // the tailplane: low on the tail cone, or on top of the fin (a T-tail)
  function stabGeo(s, side, fin) {
    const tanS = Math.tan((s.sweep + 6) * Math.PI / 180);
    if (s.ttail) {
      const y0 = fin.topFront + 0.3, z = fin.zTop;
      return [[side * 0.2, y0, z], [side * s.stab, y0 - tanS * s.stab, z], [side * s.stab, y0 - tanS * s.stab - s.stabC * 0.5, z], [side * 0.2, y0 - s.stabC, z]];
    }
    const y0 = -s.L / 2 + s.stabC * 1.35 + 0.4, z = s.top0 - s.hgt * 0.42, x0 = s.dia * 0.18;
    return [[side * x0, y0, z], [side * s.stab, y0 - tanS * (s.stab - x0), z + 0.4], [side * s.stab, y0 - tanS * (s.stab - x0) - s.stabC * 0.42, z + 0.4], [side * x0, y0 - s.stabC, z]];
  }
  function finGeo(s, pr) {
    const L = s.L, yR = -L / 2 + 0.4, yF = yR + s.finC, zr = pr((yF + yR) / 2).top - 0.15;
    const tanF = Math.tan(s.finSweep * Math.PI / 180), H = s.fin;
    const topFront = yF - tanF * H, topBack = topFront - s.finTip;
    return { yR, yF, zr, zTop: zr + H, topFront, topBack, H };
  }
  function fin(c, F, s, g, liv, o) {
    const pts = [[0, g.yF, g.zr], [0, g.topFront, g.zTop], [0, g.topBack, g.zTop], [0, g.yR, g.zr]];
    const tail = liv.tail || METAL, scr = pts.map((p) => F.S(p[0], p[1], p[2]));
    fill(c, scr, F.near > 0 ? Art.shade(tail, -0.08) : tail);
    // the fin's plane: l along the body (to the nose), down = −z
    const o0 = F.S(0, 0, 0), e1 = F.S(0, 1, 0), ex = e1[0] - o0[0], ey = e1[1] - o0[1];
    if (liv.emblem && Math.abs(ex) > 0.12 && typeof EmblemArt !== 'undefined') {
      c.save();
      c.beginPath(); scr.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.clip();
      c.transform(ex, ey, 0, ZK, o0[0], o0[1]);
      const cy = (g.yF + g.yR + g.topFront + g.topBack) / 4, cz = g.zr + g.H * 0.5;
      c.translate(cy, -cz);
      if (ex < 0) c.scale(-1, 1);   // never mirrored on the side we see
      const was = Art.isNight();
      if (was) c.globalAlpha *= 0.55;   // the floodlit fin keeps its emblem, a little dimmer
      EmblemArt.drawOnFin(c, liv.emblem, g.H * 0.46, (g.yF - g.yR) * 0.62);
      c.restore();
    }
    // the outline: the fin reads edge-on too
    c.save();
    c.beginPath(); scr.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    c.strokeStyle = Art.tint(Art.shade(tail, -0.3)); c.lineWidth = Math.max(0.35, 0.5 / (o.scale || 1)); c.lineJoin = 'round'; c.stroke();
    c.restore();
  }
  // the tail-mounted engines (a business jet)
  function rearEngine(c, F, s, side, pr, liv, o) {
    const [len, r] = s.nac, y = -s.L / 2 + s.L * 0.3, x = side * (s.dia / 2 + r + 0.25), zc = pr(y - len / 2).top - r * 0.6;
    flat3(c, F, [[side * s.dia * 0.3, y - len * 0.2, zc + 0.2], [x, y - len * 0.25, zc], [x, y - len * 0.7, zc], [side * s.dia * 0.3, y - len * 0.8, zc + 0.2]], Art.shade(METAL, -0.15));
    const pp = (yy) => { const t = (y - yy) / len; if (t < 0 || t > 1) return { top: zc, bot: zc, rh: 0 }; const k = t > 0.7 ? 1 - (t - 0.7) / 0.3 * 0.45 : 1; return { top: zc + r * k, bot: zc - r * k, rh: r * k }; };
    const ys = []; for (let i = 0; i <= 8; i++) ys.push(y - len * i / 8);
    body(c, F, x, 0, ys, pp, zc - r, zc + r, Math.max(3, Math.round(r * 2 * ZK * (o.scale || 1))), (f) => Art.shade(liv.engine || '#e3e6e9', -0.15 + f * 0.2));
    if (F.noseFaces) disc(c, F, x, y + 0.02, zc, r * 0.75, '#2b2e31');
  }
  // the gear: the nose leg and the main legs with their wheels
  function gear(c, F, s, o) {
    const lw = Math.max(0.35, 0.45 / (o.scale || 1)) * (s.L > 50 ? 1.5 : 1);
    const legs = [[0, s.L / 2 - s.nose * s.dia * 1.2]];
    const ym = s.L / 2 - s.wingAt * s.L - s.rootC * 0.62, tr = Math.max(s.dia * 0.5, s.B * 0.055);
    legs.push([tr, ym], [-tr, ym]);
    if (s.eng.length > 1 || s.L > 70) legs.push([tr * 0.45, ym + 1.5], [-tr * 0.45, ym + 1.5]);
    for (const [x, y] of legs) {
      const zTop = s.belly + s.hgt * 0.15;
      Art.line(c, [F.S(x, y, zTop), F.S(x, y, 0.4)], lw, GEAR);
      const w = s.L > 50 ? 1.3 : 0.8;
      flat3(c, F, [[x - 0.45, y + w, 0.05], [x + 0.45, y + w, 0.05], [x + 0.45, y - w, 0.05], [x - 0.45, y - w, 0.05]], TYRE);
      Art.line(c, [F.S(x, y + w * 0.7, 0.45), F.S(x, y - w * 0.7, 0.45)], Math.max(0.5, 0.9 / (o.scale || 1)), TYRE);
    }
  }

  // the livery's band at a height: f 0 the belly … 1 the top of the main deck
  function band(liv, f) {
    if (f < 0.36) return liv.belly || METAL;
    if (f < 0.47) return liv.line || liv.top;
    if (f < 0.53 && liv.line2) return liv.line2;
    return liv.top;
  }

  // ---------- the whole aircraft ----------
  function draw(c, type, livery, hdg, o) {
    o = o || {};
    const s = shape(type), liv = Object.assign({}, DEFAULT_LIVERY, livery || {}), F = frame(hdg || 0), sc = o.scale || 1;
    const was = Art.setNight(!!o.night);
    try {
      if (o.shadow) shadowOf(c, s, F, 0.2);
      const pr = profile(s), fg = finGeo(s, pr);
      if (o.gear !== false) gear(c, F, s, o);
      const far = -F.near, near = F.near;
      // behind the fuselage: the far wing (a low one) with its engines, the far tailplane, the far tail engine
      let gFar = null, gNear = null;
      if (!s.high) { gFar = wing(c, F, s, far, liv); engines(c, F, s, far, gFar, liv, o); wingtip(c, F, s, far, gFar, liv); }
      if (!s.ttail) flat3(c, F, stabGeo(s, far, fg), Art.shade(liv.stab || WING, -0.06));
      if (s.rear) rearEngine(c, F, s, far, pr, liv, o);
      if (s.high) { gFar = wingGeo(s, far); engines(c, F, s, far, gFar, liv, o); }
      // the fuselage, in slices
      fuselage(c, F, s, pr, liv, sc, !!o.night);
      // in front of it, by depth: the near wing and its engines, the near tailplane, the fin, the high wing
      const late = [];
      if (!s.high) late.push([F.depth(near * s.B / 4, gFar.yLE - s.rootC / 2), () => { gNear = wing(c, F, s, near, liv); engines(c, F, s, near, gNear, liv, o); wingtip(c, F, s, near, gNear, liv); }]);
      if (!s.ttail) late.push([F.depth(near * s.stab / 2, -s.L / 2 + s.stabC), () => flat3(c, F, stabGeo(s, near, fg), liv.stab || WING)]);
      if (s.rear) late.push([F.depth(near * s.dia, -s.L / 2 + s.L * 0.25), () => rearEngine(c, F, s, near, pr, liv, o)]);
      late.push([F.depth(0, -s.L / 2 + s.finC / 2) + (s.high ? -1000 : 0), () => {
        if (s.ttail) flat3(c, F, stabGeo(s, far, fg), Art.shade(liv.stab || WING, -0.06));
        fin(c, F, s, fg, liv, o);
        if (s.ttail) flat3(c, F, stabGeo(s, near, fg), liv.stab || WING);
      }]);
      if (s.high) late.push([F.depth(0, 0) + 0.01 - 500, () => {
        wing(c, F, s, far, liv);
        gNear = wingGeo(s, near);
        engines(c, F, s, near, gNear, liv, o);
        wing(c, F, s, near, liv);
      }]);
      late.sort((a, b) => a[0] - b[0]).forEach((p) => p[1]());
      if (o.night) lights(c, F, s, fg, sc);
    } finally {
      Art.setNight(was);
    }
  }

  function fuselage(c, F, s, pr, liv, sc, night) {
    const ys = stations(s), zmin = s.belly, zmax = s.top0 + (s.hump ? s.hump[1] : 0);
    const n = Math.max(9, Math.min(48, Math.round((zmax - zmin) * ZK * sc * 1.6)));
    const noseCut = liv.nose ? s.L / 2 - s.dia * 1.15 : null, hgt = s.hgt;
    body(c, F, 0, 0, ys, pr, zmin, zmax, n, (f, z) => {
      const fm = (z - s.belly) / hgt;
      const col = fm > 1 ? liv.top : band(liv, fm);
      return Art.shade(col, -0.12 + Math.min(1, fm) * 0.12 + (fm > 0.97 ? 0.05 : 0));
    }, noseCut === null ? null : (cc, right, z) => {
      const part = right.filter(([, y]) => y >= noseCut);
      if (part.length < 2) return;
      const fm = (z - s.belly) / hgt;
      const pts = part.map(([w, y]) => F.S(w, y, z)).concat(part.slice().reverse().map(([w, y]) => F.S(-w, y, z)));
      fill(cc, pts, Art.shade(liv.nose, -0.12 + Math.min(1, fm) * 0.14));
    });
    // the cockpit's windows: a dark band across the nose's slope
    const wz = s.belly + hgt * (s.hump ? 0.78 : 0.7) + (s.hump ? s.hump[1] : 0);
    const yTip = s.L / 2 - s.nose * s.dia * (s.hump ? 0.55 : 0.32), ww = s.dia * 0.36;
    const zz = s.hump ? s.top0 + s.hump[1] * 0.55 : wz;
    flat3(c, F, [[-ww, yTip, zz], [ww, yTip, zz], [ww * 1.25, yTip - s.dia * 0.35, zz + 0.25], [-ww * 1.25, yTip - s.dia * 0.35, zz + 0.25]], s.mask ? '#15191d' : GLASS);
    if (s.mask) flat3(c, F, [[-ww * 1.3, yTip - s.dia * 0.3, zz + 0.2], [ww * 1.3, yTip - s.dia * 0.3, zz + 0.2], [ww * 1.4, yTip - s.dia * 0.6, zz + 0.3], [-ww * 1.4, yTip - s.dia * 0.6, zz + 0.3]], '#15191d');
    // the windows along the side we see: a dashed row (two on a double deck, a short one on the 747's upper deck)
    if (!s.cargo) {
      const rows = s.decks === 2 ? [0.34, 0.7] : [0.55];
      const y0 = s.L / 2 - s.nose * s.dia * 1.25, y1 = -s.L / 2 + s.tail * s.L * 0.75;
      for (const f of rows) windowRow(c, F, s, pr, y0, y1, s.belly + hgt * f, sc, night);
      if (s.hump) windowRow(c, F, s, pr, s.L / 2 - s.nose * s.dia * 1.1, s.L / 2 - s.hump[0] + 3, s.top0 + s.hump[1] * 0.45, sc, night);
    }
    if (liv.titles && sc >= 2 && !night) titles(c, F, s, pr, liv, sc);
  }
  // the airline's name on the side we see, over the windows (zoomed in only: below 2 it is a smudge)
  function titles(c, F, s, pr, liv, sc) {
    const z = s.belly + s.hgt * (s.decks === 2 ? 0.86 : s.cargo ? 0.62 : 0.77), y = s.L / 2 - s.L * 0.33;
    const size = s.hgt * (s.cargo ? 0.34 : 0.2);
    if (size * ZK * sc < 3) return;
    const x = F.near * (halfWidth(pr, y, z) + 0.04);
    const o0 = F.S(x, y, z), e1 = F.S(x, y + 1, z), ex = e1[0] - o0[0], ey = e1[1] - o0[1];
    if (Math.abs(ex) < 0.3) return;
    const light = (h) => { const v = parseInt(h.slice(1), 16); return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11 > 200; };
    const col = liv.titleColor || (!light(liv.tail) ? liv.tail : liv.line && !light(liv.line) ? liv.line : '#1f2f5f');
    c.save();
    c.transform(ex, ey, 0, ZK, o0[0], o0[1]);
    if (ex < 0) c.scale(-1, 1);
    c.font = '700 ' + size + 'px Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(liv.titles).width, max = s.L * 0.36;
    if (w > max) c.scale(max / w, 1);
    c.fillStyle = Art.tint(col);
    c.fillText(liv.titles, 0, 0);
    c.restore();
  }
  function windowRow(c, F, s, pr, y0, y1, z, sc, night) {
    const side = F.near, pts = [];
    for (let i = 0; i <= 16; i++) {
      const y = y0 + (y1 - y0) * i / 16, w = halfWidth(pr, y, z);
      if (w > 0.2) pts.push(F.S(side * (w + 0.03), y, z));
    }
    if (pts.length < 2) return;
    c.save();
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.lineCap = 'butt';
    if (night) { c.strokeStyle = '#ffd98a'; c.lineWidth = 0.55; c.setLineDash(sc >= 1.5 ? [0.45, 0.35] : []); c.globalAlpha *= 0.9; }
    else { c.strokeStyle = Art.tint('#2d3a46'); c.lineWidth = sc >= 1.5 ? 0.5 : 0.4; c.setLineDash(sc >= 1.5 ? [0.4, 0.35] : []); c.globalAlpha *= sc >= 1.5 ? 0.85 : 0.5; }
    c.stroke();
    c.restore();
  }

  // the navigation lights and the beacons, with a small glow round each
  function lights(c, F, s, fg, sc) {
    const gR = wingGeo(s, 1), gL = wingGeo(s, -1);
    const pts = [
      [F.S(gL.semi * -1, gL.tipY, gL.tipZ), '#ff3b30', 2.2],
      [F.S(gR.semi, gR.tipY, gR.tipZ), '#34e05a', 2.2],
      [F.S(0, -s.L / 2 + 0.2, profile(s)(-s.L / 2 + 0.5).top - 0.3), '#ffffff', 1.8],
      [F.S(0, s.L / 2 - s.wingAt * s.L, s.top0 + (s.hump && s.wingAt * s.L < s.hump[0] ? s.hump[1] : 0) + 0.15), '#ff2a2a', 2.6],
      [F.S(0, -s.L * 0.05, s.belly - 0.1), '#ff2a2a', 2]
    ];
    for (const [p, col, r] of pts) {
      const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      g.addColorStop(0, Art.rgba(col, 0.85)); g.addColorStop(0.3, Art.rgba(col, 0.35)); g.addColorStop(1, Art.rgba(col, 0));
      c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], Math.max(0.35, 0.5 / sc), 0, Math.PI * 2); c.fill();
    }
    // the logo light washes the fin
    const p = F.S(0, (fg.yF + fg.yR) / 2, fg.zr + fg.H * 0.4), g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], fg.H * 0.7);
    g.addColorStop(0, 'rgba(255,240,210,0.22)'); g.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], fg.H * 0.7, 0, Math.PI * 2); c.fill();
  }

  // ---------- the shadow ----------
  function shadowOf(c, s, F, alpha) {
    const pr = profile(s), ys = stations(s), right = ys.map((y) => [pr(y).rh, y]).filter((p) => p[0] > 0.01);
    const out = right.map(([w, y]) => [w, y, 0]).concat(right.slice().reverse().map(([w, y]) => [-w, y, 0]));
    c.save();
    c.globalAlpha *= alpha;
    const flatten = (pts) => pts.map((p) => [p[0], p[1], 0]);
    const fg = finGeo(s, pr);
    const shapes = [out, flatten(wingGeo(s, 1).pts), flatten(wingGeo(s, -1).pts), flatten(stabGeo(s, 1, fg)), flatten(stabGeo(s, -1, fg))];
    c.beginPath();
    for (const sh of shapes) sh.forEach((p, i) => { const q = F.S(p[0], p[1], 0); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
    c.fillStyle = '#000000';
    c.fill('nonzero');
    c.restore();
  }
  function shadow(c, type, hdg) { shadowOf(c, shape(type), frame(hdg || 0), 0.24); }

  function size(type) {
    const s = shape(type), R = Math.hypot(s.B / 2, s.L / 2) + 1;
    const zTop = s.top0 + Math.max(s.fin, s.hump ? s.hump[1] : 0) + 0.5;
    return { r: Math.ceil(Math.max(R * KX * Math.SQRT2, R * KY * Math.SQRT2 + zTop * ZK) + 3) };
  }
  function door(type) {
    const s = shape(type);
    return { x: -s.dia / 2, y: s.L / 2 - s.nose * s.dia - 1.2, z: s.belly + s.hgt * (s.decks === 2 ? 0.2 : 0.32) };
  }

  return { draw, shadow, size, door, shape, Z_PER_M: ZK };
})();
