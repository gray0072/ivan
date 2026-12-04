'use strict';

// Sky Hub — render/terminals.js: the nine terminals (SPEC.md › Терминалы, spec/contracts.md § 1, 3), three kinds in
// three sizes, each drawn on its whole plot facing `dir` (the airside: gate doors, jet bridges, pier ends; the
// landside: the kerb with its drop-off lane and the entrance canopy), the unused part of the plot as the **reserve**
// (a fenced, mown lawn with a sign board), growing on the same plot (`from` + `stage`: the old building whole, the new
// halls and piers under construction around it), and at night (glass lit from inside, kerb lamps, apron masts).
//   domestic (dom, plot 8 × 3)       light wood and glass, a low hall under a dark gable roof; S a pavilion with
//                                    walk-out gates, M a long hall with four bridges, L the hall and a glazed
//                                    concourse with twelve bridges
//   international (intl, 10 × 5)     a big glass hall under silver vaults, piers with bridges, flags at the kerb;
//                                    S a glass box with one bridge, M a tall hall with a short pier, L a long hall
//                                    with three long piers filling the plot, the apron painted between them
//   low-cost (lcc, 8 × 2)            a plain hangar box, white cladding under barrel bays, an orange fascia and
//                                    yellow sign panels, walk-out gates with painted lanes, no bridges
// A model in its own frame (render/art.js › scene): `a` along the airside edge (0..W), `b` from the airside (0)
// to the landside (H). Owner: session 1 · track B.
//
//   TerminalArt.draw(c, o)     o = { kind, size, w, h, dir, palette, stage, from, night, variant }
//   TerminalArt.height(o)      px above the ground the drawing reaches
//   TerminalArt.PLOTS          { kind: { w, h } } the plot at dir 0;  TerminalArt.rects(kind, size) the building's
//                              footprints on the plot at dir 0, [a0, b0, a1, b1] in tiles

const TerminalArt = (() => {
  const { shade, mix } = Art;
  const m = (x) => x * Art.ZM;
  const PLOTS = { dom: { w: 8, h: 3 }, intl: { w: 10, h: 5 }, lcc: { w: 8, h: 2 } };
  const KERB = 0.32;
  const CARS = ['#f2c230', '#2f6fb3', '#e9ebee', '#3b4148', '#c8382c', '#9aa3ab', '#2f8f5a', '#f4f4f0'];
  const DOOR = '#2f3a44', CANOPY_POST = '#6b727a';
  // the colours of each kind
  const DOM = { wood: '#c99a62', woodD: '#a8784a', glass: '#86aec4', roof: '#6c7277' };
  const INTL = { glass: '#7fb0cc', mull: '#eef2f4', roof: '#dde3e8', base: '#9fb8c8', canopy: '#f4f6f7' };
  const LCC = { wall: '#eceef0', rib: '#d3d7dc', orange: '#ff7a00', yellow: '#ffd200', purple: '#4b2a7b', roof: '#c9ced4' };

  // the building's footprints on its plot (dir 0), the main hall first
  function rects(kind, size) {
    const bL = PLOTS[kind].h - KERB;
    if (kind === 'dom') return [[[3, 1.68, 5, bL]], [[2, 1.1, 6, bL]], [[0.3, 1.1, 7.7, bL], [0.6, 0.42, 7.4, 1.1]]][size];
    if (kind === 'intl') {
      if (size === 0) return [[3.8, 3.48, 6.2, bL]];
      if (size === 1) return [[2.5, 2.98, 7.5, bL], [4.55, 2.28, 5.45, 2.98]];
      const out = [[0.4, 2.98, 9.6, bL]];
      for (const pc of PIERS) out.push([pc - 0.45, 0.55, pc + 0.45, 2.98], [pc - 0.62, 0.18, pc + 0.62, 0.55]);
      return out;
    }
    return [[[3, 0.68, 5, bL]], [[2, 0.28, 6, bL]], [[0.2, 0.12, 7.8, bL]]][size];
  }
  const PIERS = [1.7, 5.0, 8.3];
  const bounds = (rs) => rs.reduce((b, r) => [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])], [1e9, 1e9, -1e9, -1e9]);

  // ---------- the parts every terminal has ----------
  // wood boards on a wall
  const boards = (col) => (w) => { for (let s = w.s0 + 0.05; s < w.s1 - 0.01; s += 0.05) w.rect(s - 0.003, s + 0.003, w.z0, w.z1, shade(col, -0.12)); };
  const ribs = (w) => { for (let s = w.s0 + 0.05; s < w.s1 - 0.01; s += 0.05) w.rect(s - 0.004, s + 0.004, w.z0, w.z1, LCC.rib); };
  // a jet bridge out of a wall: along b (from bFace towards the airside, sgn −1) or along a (from aFace, sgn ±1)
  function bridgeB(S, a, bFace, len) {
    const b0 = bFace - len;
    S.box(a - 0.05, b0 + 0.06, a + 0.05, bFace, m(3.4), m(5.4), '#dfe3e6', { late: true, top: '#c9ced3', faces: { all: (w) => w.band(m(4.2), m(4.8), '#8ea4b3') } });
    S.box(a - 0.08, b0 - 0.02, a + 0.08, b0 + 0.06, m(3.1), m(6), '#b9c0c6', { late: true, top: '#a9b0b6' });
    S.box(a - 0.015, b0 + 0.01, a + 0.015, b0 + 0.04, 0, m(3.1), '#6b727a', { late: true });
  }
  function bridgeA(S, b, aFace, len, sgn) {
    const a1 = aFace + sgn * len, lo = Math.min(aFace, a1 - sgn * 0.06), hi = Math.max(aFace, a1 - sgn * 0.06);
    S.box(lo, b - 0.05, hi, b + 0.05, m(3.4), m(5.4), '#dfe3e6', { late: true, top: '#c9ced3', faces: { all: (w) => w.band(m(4.2), m(4.8), '#8ea4b3') } });
    const r0 = Math.min(a1 - sgn * 0.06, a1 + sgn * 0.02), r1 = Math.max(a1 - sgn * 0.06, a1 + sgn * 0.02);
    S.box(r0, b - 0.08, r1, b + 0.08, m(3.1), m(6), '#b9c0c6', { late: true, top: '#a9b0b6' });
    S.box(a1 - sgn * 0.04 - 0.015, b - 0.015, a1 - sgn * 0.04 + 0.015, b + 0.015, 0, m(3.1), '#6b727a', { late: true });
  }
  // the entrance canopy over the pavement, on posts
  function canopy(S, a0, a1, bFace, depth, z, color) {
    S.box(a0, bFace, a1, bFace + depth, z, z + m(0.6), color, { late: true, top: shade(color, 0.06), faces: { all: (w) => { if (S.night) w.rect(w.s0, w.s1, z - 0.1, z + 0.3, '!#fff1c8'); } } });
    const n = Math.max(1, Math.round((a1 - a0) / 0.8));
    for (let i = 0; i <= n; i++) { const a = a0 + 0.05 + (a1 - a0 - 0.1) * i / n; S.box(a - 0.012, bFace + depth - 0.04, a + 0.012, bFace + depth - 0.016, 0, z, CANOPY_POST, { late: true }); }
  }
  // gate doors on an airside wall, with a number panel over each
  const gateDoors = (list, panel) => (w) => { for (const a of list) { w.rect(a - 0.07, a + 0.07, 0, m(2.8), DOOR); w.rect(a - 0.05, a + 0.05, m(3.2), m(4.2), panel || '#f2c230'); } };
  // a walkway from the airside wall to the plot's edge, for the walk-out gates
  function walkway(S, a, b1, painted) {
    if (painted) {
      S.groundLine([[a - 0.06, 0.02], [a - 0.06, b1]], 0.6, '#f2c230', [3, 2]);
      S.groundLine([[a + 0.06, 0.02], [a + 0.06, b1]], 0.6, '#f2c230', [3, 2]);
    } else S.ground(a - 0.07, 0, a + 0.07, b1, '#d9d5cb');
  }

  // the plot: the reserve lawn and its fence, the kerb, the sign board (all 'fixed': there while the terminal is built)
  function plot(S, kind, size, pal) {
    const { w: W, h: H } = PLOTS[kind], bL = H - KERB, B = bounds(rects(kind, size));
    const was = S.role('fixed');
    S.ground(0, 0, W, bL, pal.lawn);
    for (let a = 0.2; a < W; a += 0.4) S.ground(a, 0, Math.min(W, a + 0.2), bL, shade(pal.lawn, 0.06));
    S.ground(0, bL, W, bL + 0.1, '#d9d5cb');
    S.ground(0, bL + 0.1, W, H, pal.asphalt);
    S.groundLine([[0, bL + 0.105], [W, bL + 0.105]], 0.7, '#e9ebee');
    S.groundLine([[0.05, bL + 0.255], [W - 0.05, bL + 0.255]], 0.6, '#e9ebee', [4, 4]);
    const reserve = B[0] > 0.6 || B[2] < W - 0.6 || B[1] > 0.6;
    if (reserve) {
      const e = 0.04, gaps = walkways(kind, size).map((a) => [a - 0.09, a + 0.09]);
      // the airside fence, broken where a walkway or a bridge crosses it
      let a = e;
      const stops = gaps.concat(B[1] < 0.35 ? [[B[0] - 0.02, B[2] + 0.02]] : []).sort((p, q) => p[0] - q[0]);
      const seg = [];
      for (const [g0, g1] of stops) { if (g0 > a + 0.05) seg.push([a, g0]); a = Math.max(a, g1); }
      if (a < W - e - 0.05) seg.push([a, W - e]);
      for (const [a0, a1] of seg) S.fence([[a0, e], [a1, e]], { h: 1.8, color: '#7d858c' });
      S.fence([[e, e], [e, bL - 0.03]], { h: 1.8, color: '#7d858c' });
      S.fence([[W - e, e], [W - e, bL - 0.03]], { h: 1.8, color: '#7d858c' });
      if (B[0] > 0.3) S.fence([[e, bL - 0.03], [B[0] - 0.08, bL - 0.03]], { h: 1.8, color: '#7d858c' });
      if (B[2] < W - 0.3) S.fence([[B[2] + 0.08, bL - 0.03], [W - e, bL - 0.03]], { h: 1.8, color: '#7d858c' });
      // the sign board: "the terminal grows here" as a picture (a building with a plus)
      if (B[0] > 1.0) {
        const sa = Math.min(B[0] - 0.45, 0.75), sb = bL - 0.24;
        S.board(sa, sb, 'a', 0.46, m(1.2), m(4), '#f4f4f0', (w) => {
          w.rect(w.s0, w.s1, m(3.2), m(4), '#1f5fa8');
          w.rect(w.mid - 0.15, w.mid + 0.05, m(1.6), m(2.8), '#8e959c');
          w.rect(w.mid - 0.13, w.mid - 0.01, m(2.3), m(2.6), '#bcd0dc');
          w.rect(w.mid + 0.08, w.mid + 0.16, m(2.05), m(2.35), '#3a8f4b');
          w.rect(w.mid + 0.106, w.mid + 0.134, m(1.75), m(2.65), '#3a8f4b');
        }, { role: 'fixed' });
      }
    }
    // lamps along the kerb
    for (let a = 0.5; a < W; a += 1.75) S.lamp(a, bL + 0.05, 7, { role: 'fixed' });
    S.role(was);
  }
  // where the walk-out gates' walkways cross the reserve
  function walkways(kind, size) {
    if (kind === 'dom') return size === 0 ? [3.5, 4.5] : size === 1 ? [3.0, 5.0] : [];
    if (kind === 'intl') return size === 0 ? [4.4] : [];
    return size === 0 ? [3.4, 4.0, 4.6] : size === 1 ? [2.5, 3.5, 4.5, 5.5] : [];
  }

  // ---------- domestic: light wood and glass under a dark gable roof ----------
  function dom(S, size, ctx) {
    const bL = PLOTS.dom.h - KERB, { wood, woodD, glass, roof } = DOM;
    const gl = { fill: glass, mull: woodD, step: 0.14, rows: 1 };
    const R = rects('dom', size);
    for (const r of R) S.ground(r[0] - 0.06, r[1] - 0.06, r[2] + 0.06, r[3], ctx.pal.concrete);
    if (size === 0) {
      const h = m(7);
      S.box(3, 1.68, 5, bL, 0, h, wood, {
        top: roof,
        faces: {
          k: (w) => { boards(wood)(w); w.glass(3.4, 4.6, 0, h - 1, gl); w.rect(3.86, 4.14, 0, m(3), DOOR); },
          f: (w) => { boards(wood)(w); w.glass(3.1, 4.9, m(1.4), h - 0.8, gl); gateDoors([3.5, 4.5])(w); },
          all: (w) => { boards(wood)(w); w.glass(w.s0 + 0.2, w.s1 - 0.2, m(2.2), h - 1.2, gl); }
        }
      });
      S.gable(2.9, 1.58, 5.1, bL + 0.12, h, m(2.4), roof, wood, 'a');
      if (!ctx.old) { for (const a of walkways('dom', 0)) walkway(S, a, 1.62); }
    } else if (size === 1) {
      const h = m(9);
      S.box(2, 1.1, 6, bL, 0, h, wood, {
        top: roof,
        faces: {
          k: (w) => { boards(wood)(w); w.glass(2.4, 5.6, 0, h - 1.2, gl); for (const a of [3.2, 4.0, 4.8]) w.rect(a - 0.12, a + 0.12, 0, m(3), DOOR); },
          f: (w) => { boards(wood)(w); w.glass(2.15, 5.85, m(4), h - 1, gl); gateDoors([3.0, 5.0])(w); },
          all: (w) => { boards(wood)(w); w.glass(w.s0 + 0.2, w.s1 - 0.2, m(2.5), h - 1.4, gl); }
        }
      });
      S.gable(1.94, 1.04, 6.06, bL + 0.06, h, m(2.8), roof, wood, 'a');
      if (!ctx.old) {
        canopy(S, 2.5, 5.5, bL + 0.06, 0.18, m(4.4), woodD);
        for (const a of [2.5, 3.6, 4.4, 5.5]) bridgeB(S, a, 1.1, 0.4);
        for (const a of walkways('dom', 1)) walkway(S, a, 1.04);
      }
    } else {
      const h = m(11), hc = m(8);
      S.box(0.3, 1.1, 7.7, bL, 0, h, wood, {
        top: roof,
        faces: {
          k: (w) => { boards(wood)(w); w.glass(0.8, 7.2, 0, h - 1.4, gl); for (let a = 1.6; a < 7; a += 1.2) w.rect(a - 0.12, a + 0.12, 0, m(3), DOOR); },
          all: (w) => { boards(wood)(w); w.glass(w.s0 + 0.2, w.s1 - 0.2, m(2.5), h - 1.6, gl); }
        }
      });
      S.gable(0.24, 1.04, 7.76, bL + 0.06, h, m(3.4), roof, wood, 'a');
      S.box(0.6, 0.42, 7.4, 1.1, 0, hc, glass, {
        top: roof,
        faces: { all: (w) => { w.glass(w.s0, w.s1, 0, hc - 0.6, Object.assign({}, gl, { step: 0.2 })); w.band(hc - 0.8, hc, woodD); } }
      });
      S.box(0.54, 0.36, 7.46, 1.1, hc, hc + m(0.8), woodD, { top: '#a9a59c', roof: (t) => { for (let a = 1.2; a < 7; a += 1.2) t.flat(a - 0.18, 0.55, a + 0.18, 0.9, '#8d8a84'); } });
      if (!ctx.old) {
        canopy(S, 0.8, 7.2, bL + 0.06, 0.18, m(4.6), woodD);
        for (let i = 0; i < 12; i++) bridgeB(S, 0.95 + i * (6.1 / 11), 0.42, 0.36);
      }
    }
    if (!ctx.old) kerbCars(S, size, PLOTS.dom.w, bL);
  }

  // ---------- international: a glass hall under silver vaults, piers with bridges ----------
  function intl(S, size, ctx) {
    const bL = PLOTS.intl.h - KERB, { glass, mull, roof, base, canopy: cc } = INTL;
    const gl = { fill: glass, mull, step: 0.16, rows: 2 };
    const R = rects('intl', size);
    if (size === 2 && !ctx.old) {
      // the apron between the piers, with the stands' lead-in lines
      S.ground(0, 0, 10, 2.98, ctx.pal.apron);
      for (const pc of PIERS) for (const b of [0.85, 1.35, 1.85, 2.4]) for (const sgn of [-1, 1]) {
        const a0 = pc + sgn * 0.85, a1 = pc + sgn * 1.55;
        if (a1 > 0.05 && a1 < 9.95) S.groundLine([[a0, b], [a1, b]], 0.6, '#f2c230');
      }
    }
    for (const r of R) S.ground(r[0] - 0.06, r[1] - 0.06, r[2] + 0.06, r[3], ctx.pal.concrete);
    const hall = (a0, b0, a1, h, rise, doors) => {
      S.box(a0, b0, a1, bL, 0, h, base, {
        top: roof,
        faces: {
          k: (w) => { w.glass(w.s0, w.s1, 0, h, gl); w.band(0, 0.8, mull); for (const a of doors) w.rect(a - 0.12, a + 0.12, 0, m(3.2), DOOR); },
          all: (w) => { w.glass(w.s0, w.s1, 0, h, gl); w.band(0, 0.8, mull); }
        }
      });
      S.vault(a0 - 0.06, b0 - 0.06, a1 + 0.06, bL + 0.06, h, rise, roof, mull, 'a');
    };
    const pier = (a0, b0, a1, b1, h) => S.box(a0, b0, a1, b1, 0, h, base, { top: roof, faces: { all: (w) => { w.glass(w.s0, w.s1, m(1), h - 0.6, gl); w.band(h - 0.8, h, mull); } }, roof: (t) => t.flat(a0 + 0.25, b0 + 0.05, a1 - 0.25, b1 - 0.05, '#bcd3e0') });
    if (size === 0) {
      hall(3.8, 3.48, 6.2, m(11), m(4), [4.7, 5.3]);
      if (!ctx.old) { bridgeB(S, 5.4, 3.48, 0.4); walkway(S, 4.4, 3.42); canopy(S, 4.2, 5.8, bL + 0.06, 0.16, m(4.4), cc); flags(S, [3.95, 6.05], bL + 0.05); }
    } else if (size === 1) {
      hall(2.5, 2.98, 7.5, m(16), m(6), [4.0, 5.0, 6.0]);
      pier(4.55, 2.28, 5.45, 2.98, m(9));
      if (!ctx.old) {
        bridgeB(S, 4.78, 2.28, 0.38); bridgeB(S, 5.22, 2.28, 0.38);
        bridgeA(S, 2.62, 4.55, 0.38, -1); bridgeA(S, 2.62, 5.45, 0.38, 1);
        for (const a of [3.0, 3.75, 6.25, 7.0]) bridgeB(S, a, 2.98, 0.38);
        canopy(S, 3.0, 7.0, bL + 0.06, 0.16, m(4.6), cc); flags(S, [2.65, 7.35], bL + 0.05);
      }
    } else {
      hall(0.4, 2.98, 9.6, m(21), m(8), [2, 3.5, 5, 6.5, 8]);
      for (const pc of PIERS) {
        pier(pc - 0.45, 0.55, pc + 0.45, 2.98, m(10));
        S.box(pc - 0.62, 0.18, pc + 0.62, 0.55, 0, m(10.5), base, { top: roof, faces: { all: (w) => { w.glass(w.s0, w.s1, m(1), m(10), gl); } } });
        S.vault(pc - 0.64, 0.16, pc + 0.64, 0.57, m(10.5), m(2.4), roof, mull, 'a');
        if (!ctx.old) for (const b of [0.85, 1.35, 1.85, 2.4]) { bridgeA(S, b, pc - 0.45, 0.38, -1); bridgeA(S, b, pc + 0.45, 0.38, 1); }
      }
      if (!ctx.old) { canopy(S, 1.0, 9.0, bL + 0.06, 0.16, m(5), cc); flags(S, [0.6, 9.4], bL + 0.05); S.mast(3.35, 0.25, 24); S.mast(6.65, 0.25, 24); }
    }
    if (!ctx.old) kerbCars(S, size, PLOTS.intl.w, bL);
  }
  // three flag poles at each end of the canopy
  function flags(S, ends, b) {
    const cols = [['#2f6fb3', '#f4f4f0'], ['#c8382c', '#f4f4f0'], ['#2f8f5a', '#f2c230']];
    for (const a of ends) cols.forEach((cl, i) => {
      const aa = a + (i - 1) * 0.07 * (a < 5 ? 1 : -1);
      S.item(aa, b, 0.01, m(11) + 2, (c, x, y) => {
        Art.line(c, [[x, y], [x, y - m(11)]], 0.8, '#c9ced3');
        c.fillStyle = Art.tint(cl[0]); c.fillRect(x + 0.4, y - m(11), 5, 3.4);
        c.fillStyle = Art.tint(cl[1]); c.fillRect(x + 0.4, y - m(11) + 1.2, 5, 1);
      }, { sr: 6, late: true, role: 'struct' });
    });
  }
  function kerbCars(S, size, W, bL) {
    const n = [2, 3, 5][size];
    for (let i = 0; i < n; i++) {
      const a = W / 2 + (i - (n - 1) / 2) * (W / (n + 1)) * 0.8 + 0.2;
      S.car(a, bL + 0.19, 'a', CARS[(i * 3 + size + S.variant) % CARS.length]);
    }
  }

  // ---------- low-cost: a hangar box with barrel bays, an orange fascia, yellow panels ----------
  function lcc(S, size, ctx) {
    const bL = PLOTS.lcc.h - KERB, { wall, purple, roof } = LCC;
    // the fascia and the panels are lit signs at night
    const orange = S.night ? '!' + LCC.orange : LCC.orange, yellow = S.night ? '!' + LCC.yellow : LCC.yellow;
    const [[a0, b0, a1]] = rects('lcc', size);
    const h = m([8, 10, 12][size]), bays = [1, 2, 4][size], rise = m([2.4, 2.8, 3.2][size]);
    S.ground(a0 - 0.06, b0 - 0.06, a1 + 0.06, bL, ctx.pal.concrete);
    const nd = [6, 8, 12][size], doors = [];
    for (let i = 0; i < nd; i++) doors.push(a0 + 0.2 + (a1 - a0 - 0.4) * (i + 0.5) / nd);
    const panel = (w, s0, s1) => {
      w.rect(s0, s1, h - m(5.6), h - m(2.8), yellow);
      const mid = (s0 + s1) / 2, z = h - m(4.2);
      // a plane in purple: fuselage and wings
      w.rect(mid - 0.16, mid + 0.16, z - 0.7, z + 0.7, purple);
      w.rect(mid - 0.03, mid + 0.04, z - 2.6, z + 2.6, purple);
      w.rect(mid - 0.15, mid - 0.11, z - 1.3, z + 1.3, purple);
    };
    S.box(a0, b0, a1, bL, 0, h, wall, {
      top: roof,
      faces: {
        k: (w) => {
          ribs(w); w.band(h - m(3), h, orange);
          const n = [1, 2, 3][size];
          for (let i = 0; i < n; i++) { const c = a0 + (a1 - a0) * (i + 0.5) / n; w.glass(c - 0.42, c + 0.42, 0, m(3.4), { fill: '#7fa7c2', mull: '#5b6168', step: 0.14 }); panel(w, c - 0.3, c + 0.3); }
        },
        f: (w) => { ribs(w); w.band(h - m(3), h, orange); for (const a of doors) { w.rect(a - 0.06, a + 0.06, 0, m(2.8), DOOR); w.rect(a - 0.05, a + 0.05, m(3.3), m(4.3), yellow); } },
        all: (w) => { ribs(w); w.band(h - m(3), h, orange); if (w.len > 0.8) panel(w, w.mid - 0.25, w.mid + 0.25); }
      }
    });
    const bw = (a1 - a0) / bays;
    for (let i = 0; i < bays; i++) S.vault(a0 + i * bw - 0.02, b0 - 0.03, a0 + (i + 1) * bw + 0.02, bL + 0.03, h, rise, roof, wall, 'b');
    if (!ctx.old) {
      canopy(S, a0 + 0.3, a1 - 0.3, bL, 0.17, m(3.8), LCC.orange);
      for (const a of walkways('lcc', size)) walkway(S, a, b0, true);
      if (size === 2) for (const a of doors) S.groundLine([[a, 0.01], [a, b0 - 0.01]], 0.6, '#f2c230', [2, 2]);
      kerbCars(S, size, PLOTS.lcc.w, bL);
    }
  }

  const BUILD = { dom, intl, lcc };

  function sceneOf(o) {
    o = o || {};
    const kind = PLOTS[o.kind] ? o.kind : 'dom', size = Math.max(0, Math.min(2, o.size | 0)), P0 = PLOTS[kind];
    const pal = o.palette || PALETTES.se, dir = (o.dir || 0) & 3;
    // CONTRACT: the plot comes from the kind (contracts § 1); o.w / o.h are the same numbers, swapped at dir 1, 3
    const S = Art.scene({ dir, W: P0.w, H: P0.h, stage: o.stage, night: o.night, variant: o.variant || 0 });
    const growing = o.stage != null && o.from != null && o.from >= 0 && o.from < size;
    plot(S, kind, size, pal);
    if (growing) {
      // the old building stays as it was; the new parts are built around it
      S.role('fixed');
      BUILD[kind](S, o.from, { pal, old: true });
      S.role('struct');
      S.cut(rects(kind, o.from));
      S.dirt();
      BUILD[kind](S, size, { pal });
      S.cut(null);
    } else {
      S.dirt();
      BUILD[kind](S, size, { pal });
    }
    return S;
  }
  function draw(c, o) { sceneOf(o).draw(c); }
  function height(o) { return sceneOf(o).height(); }

  return { draw, height, PLOTS, rects };
})();
