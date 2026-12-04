'use strict';

// Sky Hub — render/terminals.js: the nine terminals (SPEC.md › Терминалы, spec/contracts.md § 1, 3), three kinds in
// three sizes, each drawn on its whole plot facing `dir` (the airside: gate doors, jet bridges, pier ends; the
// landside: the kerb with its drop-off lane and the entrance canopy), the unused part of the plot as the **reserve**
// (a fenced, mown lawn with a sign board), growing on the same plot (`from` + `stage`: the old building whole, the new
// halls and piers under construction around it), and at night (glass lit from inside, kerb lamps, apron masts).
// Session 2 (art track, spec/contracts.md § 7): the same plot with the roof off (`interior`: the floor, the walls cut
// to a storey of glass at the back and low at the front, the doors, the check-in islands, the security lanes, the
// passport booths, the baggage claim, the shops with their brands' signs, the lounge, the playground, the gates with
// their seats) and `zones`, where the renderer stands its crowds — both from one plan, so they agree; and snow.
//   domestic (dom, plot 8 × 3)       light wood and glass, a low hall under a dark gable roof; S a pavilion with
//                                    walk-out gates, M a long hall with four bridges, L the hall and a glazed
//                                    concourse with twelve bridges
//   international (intl, 10 × 5)     a big glass hall under silver vaults, piers with bridges, flags at the kerb;
//                                    S a glass box with one bridge, M a tall hall with a short pier, L a long hall
//                                    with three long piers filling the plot, the apron painted between them
//   low-cost (lcc, 8 × 2)            a plain hangar box, white cladding under barrel bays, an orange fascia and
//                                    yellow sign panels, walk-out gates with painted lanes, no bridges
// A model in its own frame (render/art.js › scene): `a` along the airside edge (0..W), `b` from the airside (0)
// to the landside (H). Owner: session 1 · track B; interior, zones and snow session 2 · art track.
//
//   TerminalArt.draw(c, o)     o = { kind, size, w, h, dir, palette, stage, from, night, variant, snow }
//   TerminalArt.height(o)      px above the ground the drawing reaches (the roofless view stays under it)
//   TerminalArt.interior(c, o) the roofless view: o as draw, plus counters / lanes / booths: { installed, open }
//                              (default half installed, all open; lcc booths 0), shops: [brand descriptor or id |
//                              null, …] one per place (null or missing: "To let"), lounge, playground (true: there).
//                              A growing terminal (from + stage) shows the old building's inside and the new parts
//                              built round it; a new one under construction (stage, no from) is drawn as by draw
//   TerminalArt.zones(o)       where people stand, tile coordinates of the plot on the map (top corner 0, 0; dir
//                              applied): { kerb, checkin, checkinQueue, security, securityQueue, passport,
//                              passportQueue, airside, claim, arrivals: polygons [{ u, v } × 4] (passport ones null
//                              without booths), gates: [{ u, v }], and entrances, counters / lanes / booths:
//                              [{ u, v, open }] (installed ones), shops: [{ u, v }] (in front of each place), lounge,
//                              playground (polygons or null) }; a growing terminal: the old building's
//   TerminalArt.places(kind, size)  { counters, lanes, booths, shops, gates } the places of a size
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
      if (!ctx.open) S.box(3, 1.68, 5, bL, 0, h, wood, {
        top: roof,
        faces: {
          k: (w) => { boards(wood)(w); w.glass(3.4, 4.6, 0, h - 1, gl); w.rect(3.86, 4.14, 0, m(3), DOOR); },
          f: (w) => { boards(wood)(w); w.glass(3.1, 4.9, m(1.4), h - 0.8, gl); gateDoors([3.5, 4.5])(w); },
          all: (w) => { boards(wood)(w); w.glass(w.s0 + 0.2, w.s1 - 0.2, m(2.2), h - 1.2, gl); }
        }
      });
      if (!ctx.open) S.gable(2.9, 1.58, 5.1, bL + 0.12, h, m(2.4), roof, wood, 'a');
      if (!ctx.old) { for (const a of walkways('dom', 0)) walkway(S, a, 1.62); }
    } else if (size === 1) {
      const h = m(9);
      if (!ctx.open) S.box(2, 1.1, 6, bL, 0, h, wood, {
        top: roof,
        faces: {
          k: (w) => { boards(wood)(w); w.glass(2.4, 5.6, 0, h - 1.2, gl); for (const a of [3.2, 4.0, 4.8]) w.rect(a - 0.12, a + 0.12, 0, m(3), DOOR); },
          f: (w) => { boards(wood)(w); w.glass(2.15, 5.85, m(4), h - 1, gl); gateDoors([3.0, 5.0])(w); },
          all: (w) => { boards(wood)(w); w.glass(w.s0 + 0.2, w.s1 - 0.2, m(2.5), h - 1.4, gl); }
        }
      });
      if (!ctx.open) S.gable(1.94, 1.04, 6.06, bL + 0.06, h, m(2.8), roof, wood, 'a');
      if (!ctx.old) {
        if (!ctx.open) canopy(S, 2.5, 5.5, bL + 0.06, 0.18, m(4.4), woodD);
        for (const a of [2.5, 3.6, 4.4, 5.5]) bridgeB(S, a, 1.1, 0.4);
        for (const a of walkways('dom', 1)) walkway(S, a, 1.04);
      }
    } else {
      const h = m(11), hc = m(8);
      if (!ctx.open) S.box(0.3, 1.1, 7.7, bL, 0, h, wood, {
        top: roof,
        faces: {
          k: (w) => { boards(wood)(w); w.glass(0.8, 7.2, 0, h - 1.4, gl); for (let a = 1.6; a < 7; a += 1.2) w.rect(a - 0.12, a + 0.12, 0, m(3), DOOR); },
          all: (w) => { boards(wood)(w); w.glass(w.s0 + 0.2, w.s1 - 0.2, m(2.5), h - 1.6, gl); }
        }
      });
      if (!ctx.open) S.gable(0.24, 1.04, 7.76, bL + 0.06, h, m(3.4), roof, wood, 'a');
      if (!ctx.open) S.box(0.6, 0.42, 7.4, 1.1, 0, hc, glass, {
        top: roof,
        faces: { all: (w) => { w.glass(w.s0, w.s1, 0, hc - 0.6, Object.assign({}, gl, { step: 0.2 })); w.band(hc - 0.8, hc, woodD); } }
      });
      if (!ctx.open) S.box(0.54, 0.36, 7.46, 1.1, hc, hc + m(0.8), woodD, { top: '#a9a59c', roof: (t) => { for (let a = 1.2; a < 7; a += 1.2) t.flat(a - 0.18, 0.55, a + 0.18, 0.9, '#8d8a84'); } });
      if (!ctx.old) {
        if (!ctx.open) canopy(S, 0.8, 7.2, bL + 0.06, 0.18, m(4.6), woodD);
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
      if (ctx.open) return;
      S.box(a0, b0, a1, bL, 0, h, base, {
        top: roof,
        faces: {
          k: (w) => { w.glass(w.s0, w.s1, 0, h, gl); w.band(0, 0.8, mull); for (const a of doors) w.rect(a - 0.12, a + 0.12, 0, m(3.2), DOOR); },
          all: (w) => { w.glass(w.s0, w.s1, 0, h, gl); w.band(0, 0.8, mull); }
        }
      });
      S.vault(a0 - 0.06, b0 - 0.06, a1 + 0.06, bL + 0.06, h, rise, roof, mull, 'a');
    };
    const pier = (a0, b0, a1, b1, h) => ctx.open || S.box(a0, b0, a1, b1, 0, h, base, { top: roof, faces: { all: (w) => { w.glass(w.s0, w.s1, m(1), h - 0.6, gl); w.band(h - 0.8, h, mull); } }, roof: (t) => t.flat(a0 + 0.25, b0 + 0.05, a1 - 0.25, b1 - 0.05, '#bcd3e0') });
    if (size === 0) {
      hall(3.8, 3.48, 6.2, m(11), m(4), [4.7, 5.3]);
      if (!ctx.old) { bridgeB(S, 5.4, 3.48, 0.4); walkway(S, 4.4, 3.42); if (!ctx.open) canopy(S, 4.2, 5.8, bL + 0.06, 0.16, m(4.4), cc); flags(S, [3.95, 6.05], bL + 0.05); }
    } else if (size === 1) {
      hall(2.5, 2.98, 7.5, m(16), m(6), [4.0, 5.0, 6.0]);
      pier(4.55, 2.28, 5.45, 2.98, m(9));
      if (!ctx.old) {
        bridgeB(S, 4.78, 2.28, 0.38); bridgeB(S, 5.22, 2.28, 0.38);
        bridgeA(S, 2.62, 4.55, 0.38, -1); bridgeA(S, 2.62, 5.45, 0.38, 1);
        for (const a of [3.0, 3.75, 6.25, 7.0]) bridgeB(S, a, 2.98, 0.38);
        if (!ctx.open) canopy(S, 3.0, 7.0, bL + 0.06, 0.16, m(4.6), cc);
        flags(S, [2.65, 7.35], bL + 0.05);
      }
    } else {
      hall(0.4, 2.98, 9.6, m(21), m(8), [2, 3.5, 5, 6.5, 8]);
      for (const pc of PIERS) {
        pier(pc - 0.45, 0.55, pc + 0.45, 2.98, m(10));
        if (!ctx.open) {
          S.box(pc - 0.62, 0.18, pc + 0.62, 0.55, 0, m(10.5), base, { top: roof, faces: { all: (w) => { w.glass(w.s0, w.s1, m(1), m(10), gl); } } });
          S.vault(pc - 0.64, 0.16, pc + 0.64, 0.57, m(10.5), m(2.4), roof, mull, 'a');
        }
        if (!ctx.old) for (const b of [0.85, 1.35, 1.85, 2.4]) { bridgeA(S, b, pc - 0.45, 0.38, -1); bridgeA(S, b, pc + 0.45, 0.38, 1); }
      }
      if (!ctx.old) { if (!ctx.open) canopy(S, 1.0, 9.0, bL + 0.06, 0.16, m(5), cc); flags(S, [0.6, 9.4], bL + 0.05); S.mast(3.35, 0.25, 24); S.mast(6.65, 0.25, 24); }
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
    if (!ctx.open) S.box(a0, b0, a1, bL, 0, h, wall, {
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
    if (!ctx.open) for (let i = 0; i < bays; i++) S.vault(a0 + i * bw - 0.02, b0 - 0.03, a0 + (i + 1) * bw + 0.02, bL + 0.03, h, rise, roof, wall, 'b');
    if (!ctx.old) {
      if (!ctx.open) canopy(S, a0 + 0.3, a1 - 0.3, bL, 0.17, m(3.8), LCC.orange);
      for (const a of walkways('lcc', size)) walkway(S, a, b0, true);
      if (size === 2) for (const a of doors) S.groundLine([[a, 0.01], [a, b0 - 0.01]], 0.6, '#f2c230', [2, 2]);
      kerbCars(S, size, PLOTS.lcc.w, bL);
    }
  }

  const BUILD = { dom, intl, lcc };

  // ---------- the roofless terminal (spec/contracts.md § 7) ----------
  // The places of each size (SPEC.md › Размеры; data/terminals.js TERMINALS when it is loaded): check-in counters,
  // security lanes, passport booths (lcc: the most it may get), shop places, gates
  const PLACES = {
    dom: [{ counters: 6, lanes: 2, booths: 0, shops: 2, gates: 4 }, { counters: 16, lanes: 5, booths: 0, shops: 6, gates: 10 }, { counters: 36, lanes: 12, booths: 0, shops: 14, gates: 24 }],
    intl: [{ counters: 8, lanes: 3, booths: 4, shops: 4, gates: 4 }, { counters: 24, lanes: 8, booths: 10, shops: 10, gates: 12 }, { counters: 60, lanes: 20, booths: 24, shops: 30, gates: 32 }],
    lcc: [{ counters: 6, lanes: 2, booths: 2, shops: 2, gates: 6 }, { counters: 14, lanes: 5, booths: 4, shops: 5, gates: 16 }, { counters: 30, lanes: 12, booths: 8, shops: 12, gates: 36 }]
  };
  function places(kind, size) {
    const d = typeof TERMINALS !== 'undefined' && TERMINALS[kind] && TERMINALS[kind][size];
    if (d) return { counters: d.counters, lanes: d.security, booths: Math.max(d.passport || 0, d.passportMax || 0), shops: d.shops, gates: d.gates };
    return Object.assign({}, PLACES[kind][size]);
  }
  // the main hall in bands from the landside (tiles of depth, by size): the entrance, the check-in queue, where a
  // passenger stands at a counter, the counters (desk, agent, bag belt), the security queue, the lanes, the passport
  // queue and booths; the rest is airside: the shops (one or two rows with a street), then the seats and the gates.
  // lw / pw: the business lounge's and the playground's width at the two ends of the shops' band
  const BAND = [
    { ent: 0.05, q1: 0.13, cz: 0.05, ctr: 0.11, q2: 0.09, sec: 0.15, pq: 0.06, pb: 0.07, shop: 0.14, street: 0.08, lw: 0.36, pw: 0.3 },
    { ent: 0.06, q1: 0.2, cz: 0.06, ctr: 0.12, q2: 0.13, sec: 0.2, pq: 0.09, pb: 0.08, shop: 0.17, street: 0.1, lw: 0.9, pw: 0.7 },
    { ent: 0.06, q1: 0.22, cz: 0.06, ctr: 0.12, q2: 0.15, sec: 0.22, pq: 0.1, pb: 0.08, shop: 0.18, street: 0.12, lw: 1.3, pw: 0.9 }
  ];
  // the baggage claim at the hall's far end (a1), its width and its belts
  const CLAIM = { dom: [0.5, 0.9, 1.6], intl: [0.6, 1.2, 2.2], lcc: [0.5, 0.9, 1.6] };
  const BELTS = { dom: [1, 2, 3], intl: [1, 2, 4], lcc: [1, 2, 3] };
  // the gates along the airside walls: { ri (the rect), side, a0..a1 at b (or b0..b1 at a for a pier's side), n or
  // at: [positions], depth (room for the seats inward), len (the longest bench) }
  function gateEdges(kind, size) {
    if (kind === 'dom') return [[{ ri: 0, side: 'f', a0: 3.1, a1: 4.9, b: 1.68, n: 4 }], [{ ri: 0, side: 'f', a0: 2.1, a1: 5.9, b: 1.1, n: 10 }], [{ ri: 1, side: 'f', a0: 0.7, a1: 7.3, b: 0.42, n: 24, depth: 0.5 }]][size];
    if (kind === 'lcc') return [[{ ri: 0, side: 'f', a0: 3.1, a1: 4.9, b: 0.68, n: 6 }], [{ ri: 0, side: 'f', a0: 2.1, a1: 5.9, b: 0.28, n: 16 }], [{ ri: 0, side: 'f', a0: 0.3, a1: 7.7, b: 0.12, n: 36 }]][size];
    if (size === 0) return [{ ri: 0, side: 'f', a0: 3.9, a1: 6.1, b: 3.48, n: 4 }];
    if (size === 1) {
      return [
        { ri: 0, side: 'f', a0: 2.6, a1: 4.45, b: 2.98, n: 4 }, { ri: 0, side: 'f', a0: 5.55, a1: 7.4, b: 2.98, n: 4 },
        { ri: 1, side: 'f', a0: 4.6, a1: 5.4, b: 2.28, at: [4.78, 5.22], depth: 0.3 },
        { ri: 1, side: 'l', a: 4.55, b0: 2.6, b1: 2.92, at: [2.78], depth: 0.25, len: 0.2 }, { ri: 1, side: 'r', a: 5.45, b0: 2.6, b1: 2.92, at: [2.78], depth: 0.25, len: 0.2 }
      ];
    }
    const out = [];
    PIERS.forEach((pc, k) => {
      out.push({ ri: 1 + 2 * k, side: 'l', a: pc - 0.45, b0: 0.6, b1: 2.95, at: [0.85, 1.35, 1.85, 2.4], depth: 0.3 });
      out.push({ ri: 1 + 2 * k, side: 'r', a: pc + 0.45, b0: 0.6, b1: 2.95, at: [0.85, 1.35, 1.85, 2.4], depth: 0.3 });
      out.push({ ri: 2 + 2 * k, side: 'f', a0: pc - 0.5, a1: pc + 0.5, b: 0.18, n: 2, depth: 0.3 });
    });
    out.push({ ri: 0, side: 'f', a0: 2.3, a1: 4.4, b: 2.98, n: 1 }, { ri: 0, side: 'f', a0: 5.6, a1: 7.7, b: 2.98, n: 1 });
    return out;
  }
  // { installed, open } from the options, clamped to the places: half installed and all of it open by default
  function count(x, max, def) {
    const inst = x && x.installed != null ? x.installed : def != null ? def : Math.ceil(max / 2);
    const i = Math.max(0, Math.min(max, Math.round(+inst || 0)));
    const op = x && x.open != null ? Math.max(0, Math.min(i, Math.round(+x.open || 0))) : i;
    return { installed: i, open: op };
  }
  // indices 0..n−1 from the middle outwards (what is installed first)
  const fromMiddle = (n) => Array.from({ length: n }, (_, i) => i).sort((p, q) => Math.abs(p - (n - 1) / 2) - Math.abs(q - (n - 1) / 2) || p - q);
  // a row of n places at `pitch` centred on `mid`: their centres
  const row = (n, pitch, mid) => Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * pitch);
  // mark the installed and open places of a list of slots, in the order given
  function equip(slots, order, c) {
    order.forEach((i, k) => { slots[i].installed = k < c.installed; slots[i].open = k < c.open; });
    return slots;
  }

  // The whole layout in the plot's own frame (a along the airside edge, b from the airside 0 to the landside), shared
  // by the drawing and the zones so the crowds stand where the things are drawn
  function plan(kind, size, o) {
    o = o || {};
    const R = rects(kind, size), [A0, B0, A1, BL] = R[0], N = places(kind, size), Bd = BAND[size];
    const cnt = {
      counters: count(o.counters, N.counters), lanes: count(o.lanes, N.lanes),
      booths: count(o.booths, N.booths, kind === 'lcc' ? 0 : null)
    };
    const pass = N.booths > 0 && (kind !== 'lcc' || cnt.booths.installed > 0);
    const Cw = CLAIM[kind][size], dep = [A0 + 0.06, A1 - Cw - 0.04], depW = dep[1] - dep[0], depMid = (dep[0] + dep[1]) / 2;
    let b = BL;
    const band = (d) => { const r = [b - d, b]; b -= d; return r; };
    const ent = band(Bd.ent), q1 = band(Bd.q1), cz = band(Bd.cz), ctr = band(Bd.ctr), q2 = band(Bd.q2), sec = band(Bd.sec);
    const pq = pass ? band(Bd.pq) : null, pb = pass ? band(Bd.pb) : null;
    const air = [B0, b];
    const P = { kind, size, R, A0, B0, A1, BL, N, cnt, pass, dep, ent, q1, cz, ctr, q2, sec, pq, pb, air, Cw };

    // check-in: islands of counters in one row, the desks facing the landside
    const nIsl = Math.max(1, Math.min(Math.ceil(N.counters / 3), Math.round(depW / 0.9))), per = Math.ceil(N.counters / nIsl), gapI = 0.1;
    const pitch = Math.min(0.2, (depW - 0.1 - (nIsl - 1) * gapI) / N.counters);
    const rowW = N.counters * pitch + (nIsl - 1) * gapI, start = depMid - rowW / 2;
    const counters = [];
    for (let i = 0; i < N.counters; i++) {
      const isl = Math.floor(i / per), j = i % per;
      counters.push({ a: start + isl * (per * pitch + gapI) + (j + 0.5) * pitch, isl });
    }
    const islOrder = fromMiddle(nIsl), cOrder = [];
    for (const k of islOrder) counters.forEach((s, i) => { if (s.isl === k) cOrder.push(i); });
    P.counters = equip(counters, cOrder, cnt.counters);
    P.pitch = pitch; P.nIsl = nIsl;
    P.desk = [cz[0] - 0.04, cz[0]]; P.agent = cz[0] - 0.062; P.belt = [cz[0] - 0.1, cz[0] - 0.078];
    P.checkin = [start, cz[0], start + rowW, cz[1]];
    P.checkinQueue = [start, q1[0], start + rowW, q1[1]];
    // security: the lanes across the departures part
    const lp = Math.min(0.18, (depW - 0.1) / N.lanes);
    P.lanes = equip(row(N.lanes, lp, depMid).map((a) => ({ a })), fromMiddle(N.lanes), cnt.lanes);
    P.lanePitch = lp;
    P.security = [depMid - N.lanes * lp / 2, sec[0], depMid + N.lanes * lp / 2, sec[1]];
    P.securityQueue = [dep[0], q2[0], dep[1], q2[1]];
    // passport booths
    if (pass) {
      const bp = Math.min(0.16, (depW - 0.1) / N.booths);
      P.booths = equip(row(N.booths, bp, depMid).map((a) => ({ a })), fromMiddle(N.booths), cnt.booths);
      P.boothPitch = bp;
      P.passport = [depMid - N.booths * bp / 2, pb[0], depMid + N.booths * bp / 2, pb[1]];
      P.passportQueue = [P.passport[0], pq[0], P.passport[2], pq[1]];
    } else { P.booths = []; P.passport = null; P.passportQueue = null; }
    // the baggage claim and the arrivals hall at the far end, behind a glass partition
    P.claimA = A1 - Cw;
    P.claim = [P.claimA + 0.04, air[1] + 0.04, A1 - 0.06, BL - 0.15];
    P.arrivals = [P.claimA + 0.04, BL - 0.14, A1 - 0.06, BL - 0.03];
    const nb = BELTS[kind][size], bs = (Cw - 0.12) / nb;
    P.belts = row(nb, bs, (P.claimA + A1 - 0.02) / 2).map((a) => ({ a, b0: air[1] + 0.08, b1: BL - 0.19 }));
    // the doors in the landside wall: the departures', then the arrivals'
    P.doors = row([2, 3, 5][size], depW / [2, 3, 5][size], depMid).concat(row([1, 1, 2][size], (Cw - 0.1) / [1, 1, 2][size], (P.claimA + A1) / 2));
    P.kerb = [A0, BL + 0.015, A1, BL + 0.09];
    // airside: the shops in one row (two with a street between when they do not fit), the lounge and the playground
    const sh0 = A0 + 0.05 + Bd.lw + 0.06, sh1 = A1 - 0.05 - Bd.pw - 0.06, sw = sh1 - sh0, smid = (sh0 + sh1) / 2;
    let rows = 1, perRow = N.shops, sp = Math.min(0.46, sw / N.shops);
    if (sp < 0.34) { rows = 2; perRow = Math.ceil(N.shops / 2); sp = Math.min(0.46, sw / perRow); }
    const rowA = [air[1] - Bd.shop, air[1]], rowB = rows > 1 ? [rowA[0] - Bd.street - Bd.shop, rowA[0] - Bd.street] : null;
    P.shops = [];
    for (let i = 0; i < N.shops; i++) {
      const r = Math.floor(i / perRow), j = i % perRow, nIn = r ? N.shops - perRow : Math.min(perRow, N.shops);
      const a = smid + (j - (nIn - 1) / 2) * sp, rb = r ? rowB : rowA;
      P.shops.push({ a0: a - sp / 2 + 0.02, a1: a + sp / 2 - 0.02, b0: rb[0], b1: rb[1], face: r ? 'k' : 'f', a, front: r ? rb[1] + 0.04 : rb[0] - 0.04 });
    }
    const shopsEnd = rows > 1 ? rowB[0] : rowA[0];
    P.shopBand = [shopsEnd, air[1]];
    P.lounge = [A0 + 0.05, shopsEnd + 0.01, A0 + 0.05 + Bd.lw, air[1] - 0.015];
    P.playground = [A1 - 0.05 - Bd.pw, shopsEnd + 0.01, A1 - 0.05, air[1] - 0.015];
    P.airside = [A0 + 0.05, B0 + 0.04, A1 - 0.05, shopsEnd - 0.03];
    // the gates: a point by the door inside the wall, the seats inward
    const edges = gateEdges(kind, size), want = N.gates;
    let have = edges.reduce((t, e) => t + (e.at ? e.at.length : e.n), 0);
    if (have !== want) {
      // another number of gates in the data: spread them over the walls in the same proportions
      let left = want;
      edges.forEach((e, i) => { const n0 = e.at ? e.at.length : e.n, n = i === edges.length - 1 ? left : Math.max(0, Math.round(want * n0 / have)); e.at = null; e.n = Math.min(n, left); left -= e.n; });
      have = want;
    }
    P.gates = [];
    for (const e of edges) {
      const along = e.side === 'f' || e.side === 'k', s0 = along ? e.a0 : e.b0, s1 = along ? e.a1 : e.b1;
      const list = e.at || Array.from({ length: e.n }, (_, i) => s0 + (s1 - s0) * (i + 0.5) / e.n);
      const space = list.length > 1 ? Math.abs(list[1] - list[0]) : s1 - s0;
      const inA = e.side === 'l' ? 1 : e.side === 'r' ? -1 : 0, inB = e.side === 'f' ? 1 : e.side === 'k' ? -1 : 0;
      const depth = e.depth || Math.max(0.1, shopsEnd - 0.03 - e.b);
      for (const sPos of list) {
        const wa = along ? sPos : e.a, wb = along ? e.b : sPos;
        P.gates.push({ a: wa + inA * 0.06, b: wb + inB * 0.06, wa, wb, s: sPos, ri: e.ri, side: e.side, inA, inB, along, depth, len: Math.min(e.len || 0.36, space * 0.78) });
      }
    }
    return P;
  }

  // ---------- drawing the inside ----------
  const IN = {
    dom: { wall: '#c99a62', glass: '#9cc0d2', mull: '#a8784a', land: '#e6dfd0', air: '#d8c49e', carpet: '#7b8f66', desk: '#b98a58', deskTop: '#f1ece2', seat: '#4f6b4a', sign: '#2f6f5a', walk: '#d9cfbc' },
    intl: { wall: '#dfe6ea', glass: '#9cc4dc', mull: '#eef2f4', land: '#ece9e2', air: '#e3dfd5', carpet: '#41618a', desk: '#f2f4f5', deskTop: '#1f5fa8', seat: '#2f4f78', sign: '#1f3f78', walk: '#d6d2c8' },
    lcc: { wall: '#eceef0', glass: '#a9c0d0', mull: '#d3d7dc', land: '#d7d8d6', air: '#d0d1cd', carpet: '#c9cac6', desk: '#ff7a00', deskTop: '#f4f4f0', seat: '#4b2a7b', sign: '#4b2a7b', walk: '#c4c5c1' }
  };
  const SEC_FLOOR = '#bec4ca', PASS_FLOOR = '#c5cdd5', CLAIM_FLOOR = '#d2d5d8', MAT = '#5b6168', TAPE = '#2f4f8f', PANEL = '#e4e2dc';
  const BAG = ['#2c3e66', '#7a2e2e', '#3e5a3e', '#c9a23a', '#444a50', '#8a4a8a', '#d8742a', '#2f8a8a'];
  const brandOf = (b) => (typeof b === 'string' ? (typeof BRANDS !== 'undefined' && BRANDS[b]) || null : b || null);

  function furnish(S, P, o, pal, role) {
    const { kind, R, A0, B0, A1, BL, air, dep } = P, C = IN[kind];
    const wasRole = S.role(role), wasIn = S.indoor(true);
    // indoors stays lit at night: the colours a little warmer and darker, never the night's blue
    const L = (col) => (S.night && col.charCodeAt(0) === 35 ? '!' + shade(mix(col, '#ffe6b0', 0.1), -0.14) : col);
    const box = (a0, b0, a1, b1, z0, z1, col, bo) => {
      const q = Object.assign({}, bo);
      if (q.top) q.top = L(q.top);
      S.box(a0, b0, a1, b1, z0, z1, L(col), q);
    };
    const floor = (r, col, z) => S.ground(r[0], r[1], r[2], r[3], L(col), { z: z || 0.4, role: role === 'fixed' ? 'fixed' : undefined });
    const person = (a, b, v) => {
      if (typeof PeopleArt === 'undefined') return;
      S.item(a, b, 0.02, 7, (c, x, y) => { const was = Art.setNight(false); c.save(); c.translate(x, y); PeopleArt.person(c, 'worker', v, 1); c.restore(); Art.setNight(was); }, { role, sr: 3 });
    };
    const bench = (a0, b0, a1, b1) => box(a0, b0, a1, b1, 0, m(0.9), C.seat, { top: shade(C.seat, 0.2) });

    // ----- the floors -----
    for (const r of R) floor(r, C.air);
    floor([A0, P.q2[0], A1, BL], C.land);
    floor([dep[0] - 0.06, P.sec[0], P.claimA, P.sec[1]], SEC_FLOOR);
    if (P.pass) floor([dep[0] - 0.06, P.pb[0], P.claimA, P.pq[1]], PASS_FLOOR);
    floor([P.claimA, air[1], A1, BL], CLAIM_FLOOR);
    for (const d of P.doors) floor([d - 0.06, BL - 0.06, d + 0.06, BL - 0.005], MAT, 0.5);
    // the carpets by the gates
    for (const g of P.gates) {
      const h = g.len / 2 + 0.03, d = Math.min(g.depth, 0.3);
      if (g.along) floor([g.wa - h, Math.min(g.wb, g.wb + g.inB * d), g.wa + h, Math.max(g.wb, g.wb + g.inB * d)], C.carpet, 0.5);
      else floor([Math.min(g.wa, g.wa + g.inA * d), g.wb - h, Math.max(g.wa, g.wa + g.inA * d), g.wb + h], C.carpet, 0.5);
    }
    // the moving walkways down the piers
    if (kind === 'intl' && P.size === 2) for (const pc of PIERS) for (const da of [-0.05, 0.05]) {
      floor([pc + da - 0.022, 0.62, pc + da + 0.022, 2.94], '#5b6168', 0.5);
      S.groundLine([[pc + da, 0.64, 0.6], [pc + da, 2.92, 0.6]], 0.4, L('#9aa3ab'), [2, 2]);
    }

    // ----- the walls: the far ones a storey of glass, the near ones low; open where two parts of the hall meet -----
    const back = (side) => side !== S.rightSide && side !== S.leftSide;
    const gateAt = {};
    for (const g of P.gates) (gateAt[g.ri + g.side] = gateAt[g.ri + g.side] || []).push(g.s);
    const sub = (segs, g0, g1) => segs.flatMap(([s0, s1]) => (g1 <= s0 || g0 >= s1 ? [[s0, s1]] : [[s0, g0], [g1, s1]].filter(([p, q]) => q - p > 0.01)));
    const t = 0.025, gl = { fill: C.glass, mull: C.mull, step: 0.16 };
    R.forEach((r, ri) => {
      for (const side of ['f', 'k', 'l', 'r']) {
        const along = side === 'f' || side === 'k';
        let segs = [along ? [r[0], r[2]] : [r[1], r[3]]];
        R.forEach((q, j) => {
          if (j === ri) return;
          const e = 1e-6;
          if (side === 'f' && Math.abs(q[3] - r[1]) < e) segs = sub(segs, q[0], q[2]);
          if (side === 'k' && Math.abs(q[1] - r[3]) < e) segs = sub(segs, q[0], q[2]);
          if (side === 'l' && Math.abs(q[2] - r[0]) < e) segs = sub(segs, q[1], q[3]);
          if (side === 'r' && Math.abs(q[0] - r[2]) < e) segs = sub(segs, q[1], q[3]);
        });
        if (ri === 0 && side === 'k') for (const d of P.doors) segs = sub(segs, d - 0.06, d + 0.06);
        const hi = back(side), z1 = hi ? m(3.2) : m(0.9), gates = gateAt[ri + side] || [];
        const face = (w) => {
          if (w.len < 0.06) return;
          if (hi) w.glass(w.s0, w.s1, m(0.3), z1 - 0.4, gl);
          w.band(0, m(0.3), shade(C.wall, -0.1));
          for (const s of gates) {
            w.rect(s - 0.045, s + 0.045, 0, Math.min(z1, m(2.4)), MAT);
            if (hi) w.rect(s - 0.04, s + 0.04, m(2.55), m(3.0), S.night ? '!#f2c230' : '#f2c230');
          }
        };
        for (const [s0, s1] of segs) {
          if (side === 'f') box(s0, r[1], s1, r[1] + t, 0, z1, C.wall, { faces: { all: face } });
          else if (side === 'k') box(s0, r[3] - t, s1, r[3], 0, z1, C.wall, { faces: { all: face } });
          else if (side === 'l') box(r[0], s0, r[0] + t, s1, 0, z1, C.wall, { faces: { all: face } });
          else box(r[2] - t, s0, r[2], s1, 0, z1, C.wall, { faces: { all: face } });
        }
      }
    });
    // the glass partitions round the baggage claim (an opening from the airside)
    const gz = m(2), glassP = '#c3d3dd';
    box(P.claimA - 0.008, air[1], P.claimA + 0.008, BL - 0.03, 0, gz, glassP, { top: '#e4ecf0' });
    const cm = (P.claimA + A1) / 2;
    box(P.claimA, air[1] - 0.008, cm - 0.08, air[1] + 0.008, 0, gz, glassP, { top: '#e4ecf0' });
    box(cm + 0.08, air[1] - 0.008, A1 - t, air[1] + 0.008, 0, gz, glassP, { top: '#e4ecf0' });

    // ----- check-in: the islands of counters, the open ones lit and staffed -----
    const p2 = P.pitch / 2;
    for (let k = 0; k < P.nIsl; k++) {
      const isl = P.counters.filter((s) => s.isl === k), inst = isl.filter((s) => s.installed);
      if (!inst.length) continue;
      const ia0 = Math.min(...inst.map((s) => s.a)) - p2, ia1 = Math.max(...inst.map((s) => s.a)) + p2, mid = (ia0 + ia1) / 2;
      box(ia0, P.belt[0], ia1, P.belt[1], 0, m(0.7), '#4a4f55', { top: '#6b727a' });
      // the island's sign: a letter on a board behind the belt
      box(mid - 0.008, P.belt[0] - 0.02, mid + 0.008, P.belt[0] - 0.008, 0, m(2.2), '#6b727a');
      box(mid - 0.08, P.belt[0] - 0.022, mid + 0.08, P.belt[0] - 0.006, m(2.2), m(3.6), C.sign, {
        faces: { all: (w) => { if (w.len > 0.1) w.text(String.fromCharCode(65 + k), w.mid, (w.z0 + w.z1) / 2, 4, S.night ? '!#ffffff' : '#ffffff'); } }
      });
      // the queue's tapes in front of the island
      const qd = P.q1[1] - P.q1[0];
      for (let j = 1; j <= 2; j++) {
        const qb = P.q1[0] + qd * j / 3, l = j % 2 ? 0 : 0.07, r2 = j % 2 ? 0.07 : 0;
        if (ia1 - ia0 > 0.2) S.groundLine([[ia0 + 0.03 + l, qb, m(0.9)], [ia1 - 0.03 - r2, qb, m(0.9)]], 0.5, L(TAPE));
      }
    }
    for (const s of P.counters) {
      const a0 = s.a - p2 + 0.012, a1 = s.a + p2 - 0.012;
      if (!s.installed) { floor([a0, P.desk[0], a1, P.desk[1]], shade(C.land, -0.07), 0.5); continue; }
      box(a0, P.desk[0], a1, P.desk[1], 0, m(1.1), C.desk, { top: C.deskTop });
      box(s.a - p2 * 0.5, P.desk[0] + 0.004, s.a + p2 * 0.5, P.desk[0] + 0.012, m(1.1), m(1.9), s.open ? '!#5fd38a' : '#2b3036', { top: s.open ? '!#8fe8b0' : '#3b4148' });
      if (s.open) person(s.a, P.agent, s.isl + 2);
    }

    // ----- security: belts through the X-ray, the arch beside, a barrier across a closed lane -----
    const [s0, s1] = P.sec, smid = (s0 + s1) / 2, lp = P.lanePitch;
    for (const ln of P.lanes) {
      const a = ln.a;
      if (!ln.installed) { floor([a - lp * 0.42, s0 + 0.02, a + lp * 0.42, s1 - 0.02], shade(SEC_FLOOR, -0.06), 0.5); continue; }
      box(a - 0.022, s0 + 0.02, a + 0.022, smid - 0.036, 0, m(0.85), '#9aa1a8', { top: '#c4c9ce' });
      box(a - 0.022, smid + 0.036, a + 0.022, s1 - 0.02, 0, m(0.85), '#9aa1a8', { top: '#c4c9ce' });
      box(a - 0.032, smid - 0.036, a + 0.032, smid + 0.036, 0, m(1.8), '#dfe3e6', { top: '#c9ced3', faces: { f: (w) => w.rect(w.mid - 0.016, w.mid + 0.016, m(0.85), m(1.4), '#2b2f33'), k: (w) => w.rect(w.mid - 0.016, w.mid + 0.016, m(0.85), m(1.4), '#2b2f33') } });
      const ax = a + Math.min(0.07, lp * 0.4);
      box(ax - 0.008, smid - 0.032, ax + 0.008, smid - 0.02, 0, m(2.1), '#b0b7be');
      box(ax - 0.008, smid + 0.02, ax + 0.008, smid + 0.032, 0, m(2.1), '#b0b7be');
      box(ax - 0.008, smid - 0.032, ax + 0.008, smid + 0.032, m(2.1), m(2.45), '#b0b7be', { top: ln.open ? '!#5fd38a' : '!#e0463a' });
      if (ln.open) { person(ax + 0.03, smid + 0.07, 4); person(a - 0.035, s0 + 0.05, 5); }
      else box(a - lp * 0.45, s1 - 0.016, a + lp * 0.45, s1 - 0.006, m(0.7), m(1), '#c8382c', { top: '#e9ebee' });
    }
    // the queue's tapes
    const qd2 = P.q2[1] - P.q2[0], lw0 = P.security[0], lw1 = P.security[2];
    for (let j = 1; j <= 2; j++) S.groundLine([[lw0 + (j % 2 ? 0.08 : 0), P.q2[0] + qd2 * j / 3, m(0.9)], [lw1 - (j % 2 ? 0 : 0.08), P.q2[0] + qd2 * j / 3, m(0.9)]], 0.5, L(TAPE));

    // ----- passport booths: glass sides, a desk to the landside, the officer inside -----
    if (P.pass) {
      const [p0, p1] = P.pb, bp = P.boothPitch, hw = Math.min(0.05, bp * 0.36);
      for (const bt of P.booths) {
        const a = bt.a;
        if (!bt.installed) { floor([a - hw, p0 + 0.01, a + hw, p1 - 0.01], shade(PASS_FLOOR, -0.07), 0.5); continue; }
        box(a - hw, p0 + 0.01, a - hw + 0.008, p1 - 0.01, 0, m(2.2), '#a9c4d6', { top: '#cfdde6' });
        box(a + hw - 0.008, p0 + 0.01, a + hw, p1 - 0.01, 0, m(2.2), '#a9c4d6', { top: '#cfdde6' });
        box(a - hw + 0.008, p0 + 0.01, a + hw - 0.008, p0 + 0.018, 0, m(2.2), '#a9c4d6', { top: '#cfdde6' });
        box(a - hw + 0.008, p1 - 0.026, a + hw - 0.008, p1 - 0.01, 0, m(1.2), PANEL, { top: bt.open ? '!#5fd38a' : '!#e0463a' });
        if (bt.open) person(a, (p0 + p1) / 2 - 0.004, 3);
      }
      const pqd = P.pq[1] - P.pq[0];
      S.groundLine([[P.passport[0], P.pq[0] + pqd / 2, m(0.9)], [P.passport[2] - 0.08, P.pq[0] + pqd / 2, m(0.9)]], 0.5, L(TAPE));
    }

    // ----- the baggage claim: carousels with bags -----
    P.belts.forEach((bl, i) => {
      box(bl.a - 0.06, bl.b0, bl.a + 0.06, bl.b1, 0, m(0.8), '#3b4148', { top: '#50565d' });
      box(bl.a - 0.022, bl.b0 + 0.035, bl.a + 0.022, bl.b1 - 0.035, m(0.8), m(1.2), '#b0b7be', { top: '#cfd3d6' });
      const n = Math.max(2, Math.floor((bl.b1 - bl.b0) / 0.07));
      for (let k = 0; k < n; k++) for (const sg of [-1, 1]) {
        if (Art.hash(i, k, sg + 3) < 0.45) continue;
        const bb = bl.b0 + 0.04 + (bl.b1 - bl.b0 - 0.08) * (k + 0.5) / n, ba = bl.a + sg * 0.041;
        box(ba - 0.012, bb - 0.016, ba + 0.012, bb + 0.016, m(0.8), m(0.8) + 2, BAG[Math.floor(Art.hash(k, i, sg) * BAG.length)]);
      }
    });

    // ----- the shops: each place with its brand (a sign over the open front, shelves, a till), or "To let" -----
    const shopList = Array.isArray(o.shops) ? o.shops : [];
    P.shops.forEach((sl, i) => {
      const bd = brandOf(shopList[i]), bg = bd && bd.sign ? bd.sign[0] : null;
      const { a0, a1, b0, b1, face } = sl, wt = 0.012, front = face === 'f' ? b0 : b1, backB = face === 'f' ? b1 : b0, inS = face === 'f' ? -1 : 1;
      floor([a0, b0, a1, b1], bg ? mix(bg, '#ffffff', 0.62) : '#d6d6d1', 0.5);
      const wall = '#e9e6de';
      box(a0 + wt, Math.min(backB, backB + inS * wt), a1 - wt, Math.max(backB, backB + inS * wt), 0, m(2.4), wall);
      box(a0, b0, a0 + wt, b1, 0, m(2.4), wall);
      box(a1 - wt, b0, a1, b1, 0, m(2.4), wall);
      if (bd) {
        // shelves along the back, a till near the front
        const sb = backB + inS * 0.035, tb = front - inS * 0.04;
        box(a0 + 0.03, Math.min(sb, backB + inS * wt), a1 - 0.03, Math.max(sb, backB + inS * wt), 0, m(1.7), shade(bg, -0.25), { top: shade(bg, 0.1) });
        box(a0 + 0.04, Math.min(tb, tb - inS * 0.03), a0 + 0.04 + (a1 - a0) * 0.32, Math.max(tb, tb - inS * 0.03), 0, m(1.1), '#f4f4f0', { top: shade(bg, 0.2) });
      }
      const sign = (w) => {
        if (w.len < 0.1) return;
        w.draw(w.s0 + 0.006, w.s1 - 0.006, w.z0 + 0.25, w.z1 - 0.25, (c, x, y, ww, hh) => {
          if (bd && typeof BrandArt !== 'undefined') { BrandArt.sign(c, bd, x, y, ww, hh); return; }
          if (bd) { c.fillStyle = bd.sign[0]; c.fillRect(x, y, ww, hh); return; }
          c.fillStyle = Art.tint('#f4f4f0'); c.fillRect(x, y, ww, hh);
          c.fillStyle = Art.tint('#c8382c'); c.font = '700 ' + Math.max(2, hh * 0.62).toFixed(1) + 'px Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TO LET', x + ww / 2, y + hh / 2 + 0.2);
        });
      };
      box(a0, front - 0.006, a1, front + 0.006, m(2.4), m(5.4), bg || '#f4f4f0', { faces: { f: sign, k: sign }, top: bg ? shade(bg, -0.15) : '#d6d6d1' });
    });

    // ----- the business lounge, the playground (or plain seats where they are not) -----
    const seatsIn = (r) => {
      for (let b = r[1] + 0.05; b + 0.04 < r[3] - 0.01; b += 0.08) bench(r[0] + 0.05, b, r[2] - 0.05, b + 0.032);
    };
    const lg = P.lounge;
    if (o.lounge) {
      floor(lg, '#6a3442', 0.5);
      const gp = '#b8cfdc', midA = (lg[0] + lg[2]) / 2;
      box(lg[0], lg[1], midA - 0.06, lg[1] + 0.01, 0, m(1.7), gp, { top: '#dfe9ef' });
      box(midA + 0.06, lg[1], lg[2], lg[1] + 0.01, 0, m(1.7), gp, { top: '#dfe9ef' });
      box(lg[2] - 0.01, lg[1], lg[2], lg[3], 0, m(1.7), gp, { top: '#dfe9ef' });
      // the bar along the back, armchairs in pairs, a plant at the door
      box(lg[0] + 0.04, lg[3] - 0.05, lg[0] + Math.max(0.12, (lg[2] - lg[0]) * 0.45), lg[3] - 0.02, 0, m(1.2), '#5a3a2a', { top: '#e9e4d8' });
      let k = 0;
      for (let b = lg[1] + 0.06; b < lg[3] - 0.08; b += 0.085) for (let a = lg[0] + 0.05; a < lg[2] - 0.04; a += 0.075) {
        const col = k++ % 3 === 2 ? '#3f4a5a' : '#d8c8a8';
        box(a, b, a + 0.04, b + 0.035, 0, m(0.95), col, { top: shade(col, 0.15) });
      }
      S.tree(midA - 0.09, lg[1] + 0.03, 'shrub', 0.4, 0, { role });
      S.tree(lg[2] - 0.04, lg[1] + 0.035, 'shrub', 0.35, 0.05, { role });
    } else seatsIn(lg);
    const pg = P.playground;
    if (o.playground) {
      floor(pg, '#3fa7d6', 0.5);
      const tiles = ['#f2c230', '#e8503a', '#5ac85a', '#f05a8a'];
      for (let a = pg[0] + 0.02, i = 0; a < pg[2] - 0.05; a += 0.07, i++) for (let b = pg[1] + 0.02, j = 0; b < pg[3] - 0.05; b += 0.07, j++)
        if ((i + j) % 3 === 0) floor([a, b, a + 0.045, b + 0.045], tiles[(i * 2 + j) % 4], 0.6);
      // a low fence, a slide, a ball pit, two rocking animals
      const fz = m(0.7), fc = '#f2c230';
      box(pg[0], pg[1], pg[2] - 0.1, pg[1] + 0.01, 0, fz, fc);
      box(pg[0], pg[1], pg[0] + 0.01, pg[3], 0, fz, fc);
      const ta = pg[0] + 0.05, tb = pg[3] - 0.08;
      box(ta, tb, ta + 0.05, tb + 0.05, 0, m(2.2), '#e8503a', { top: '#f2c230' });
      S.custom(ta + 0.05, tb + 0.01, Math.min(pg[2] - 0.02, ta + 0.2), tb + 0.04, 0, m(2.2), (c) => {
        const q = (a, b, z) => S.P(a, b, z), e = Math.min(pg[2] - 0.03, ta + 0.19);
        Art.poly(c, [q(ta + 0.05, tb + 0.012, m(2.2)), q(ta + 0.05, tb + 0.038, m(2.2)), q(e, tb + 0.038, 0.5), q(e, tb + 0.012, 0.5)], '!' + '#f2c230');
      }, { role });
      const ba0 = Math.max(pg[0] + 0.05, pg[2] - 0.17), bb0 = pg[1] + 0.05;
      box(ba0, bb0, ba0 + 0.12, bb0 + 0.09, 0, m(0.6), '#2f6fb3', { top: '#2f6fb3', roof: (tp) => { for (let i = 0; i < 9; i++) { const a = ba0 + 0.015 + (i % 3) * 0.035, b = bb0 + 0.012 + Math.floor(i / 3) * 0.026; tp.flat(a, b, a + 0.018, b + 0.014, tiles[i % 4]); } } });
      box(pg[0] + 0.06, pg[1] + 0.05, pg[0] + 0.1, pg[1] + 0.07, 0, m(0.8), '#5ac85a');
    } else seatsIn(pg);

    // ----- the airside: the seats and desks at every gate; benches in the hall where no gate is -----
    for (const g of P.gates) {
      const h = g.len / 2;
      // the gate's desk beside the door, its screen lit
      const da = g.along ? g.wa + 0.07 : g.wa + g.inA * 0.035, db = g.along ? g.wb + g.inB * 0.035 : g.wb + 0.07;
      const dw = g.along ? [0.028, 0.014] : [0.014, 0.028];
      box(da - dw[0], db - dw[1], da + dw[0], db + dw[1], 0, m(1.1), PANEL, { top: S.night ? '!#9fd0ff' : '#3b5670' });
      for (let d = 0.12; d + 0.03 <= g.depth; d += 0.065) {
        if (d > 0.27) break;
        if (g.along) { const b = g.wb + g.inB * d; bench(g.wa - h, Math.min(b, b + g.inB * 0.032), g.wa + h, Math.max(b, b + g.inB * 0.032)); }
        else { const a = g.wa + g.inA * d; bench(Math.min(a, a + g.inA * 0.032), g.wb - h, Math.max(a, a + g.inA * 0.032), g.wb + h); }
      }
    }
    // the hall's own seats when its gates are elsewhere (a concourse, piers): rows with planters between
    const hallGates = P.gates.filter((g) => g.ri === 0).length;
    if (!hallGates || kind === 'intl' && P.size === 2) {
      const r = P.airside, d = r[3] - r[1];
      if (d > 0.14) {
        const n = Math.max(1, Math.round((r[2] - r[0]) / 0.7));
        for (let i = 0; i < n; i++) {
          const a0 = r[0] + (r[2] - r[0]) * i / n + 0.06, a1 = r[0] + (r[2] - r[0]) * (i + 1) / n - 0.06;
          if (hallGates && P.gates.some((g) => g.ri === 0 && g.wa > a0 - 0.25 && g.wa < a1 + 0.25)) continue;
          for (let b = r[1] + 0.06; b + 0.04 < r[3]; b += 0.08) bench(a0, b, a1, b + 0.032);
          S.tree(a1 + 0.06, (r[1] + r[3]) / 2, 'shrub', 0.45, 0, { role });
        }
      }
    }
    // the corridor of the domestic concourse and the piers' ends: a strip of walkway floor
    if (kind === 'dom' && P.size === 2) floor([0.7, 0.95, 7.3, 1.06], C.walk, 0.5);

    S.indoor(wasIn);
    S.role(wasRole);
  }

  function parse(o) {
    o = o || {};
    const kind = PLOTS[o.kind] ? o.kind : 'dom', size = Math.max(0, Math.min(2, o.size | 0)), P0 = PLOTS[kind];
    const pal = o.palette || PALETTES.se, dir = (o.dir || 0) & 3;
    const growing = o.stage != null && o.from != null && o.from >= 0 && o.from < size;
    return { o, kind, size, P0, pal, dir, growing };
  }
  function sceneOf(o, open) {
    const { kind, size, P0, pal, dir, growing } = parse(o);
    o = o || {};
    // CONTRACT: the plot comes from the kind (contracts § 1); o.w / o.h are the same numbers, swapped at dir 1, 3
    const S = Art.scene({ dir, W: P0.w, H: P0.h, stage: o.stage, night: o.night, variant: o.variant || 0, snow: o.snow, snowGround: pal.snowGround });
    plot(S, kind, size, pal);
    if (growing) {
      // the old building stays as it was (its inside shown in the roofless view); the new parts are built round it
      S.role('fixed');
      BUILD[kind](S, o.from, { pal, old: true, open });
      if (open) for (const r of rects(kind, o.from)) S.keepOut(r[0], r[1], r[2], r[3]);
      S.role('struct');
      S.cut(rects(kind, o.from));
      S.dirt();
      BUILD[kind](S, size, { pal });
      S.cut(null);
      if (open) furnish(S, plan(kind, o.from, o), o, pal, 'fixed');
    } else {
      S.dirt();
      BUILD[kind](S, size, { pal, open });
      if (open) furnish(S, plan(kind, size, o), o, pal, 'struct');
    }
    return S;
  }
  function draw(c, o) { sceneOf(o, false).draw(c); }
  function height(o) { return sceneOf(o, false).height(); }
  // the roofless view: a terminal being built new has no inside yet and is drawn as it is
  function interior(c, o) {
    const q = parse(o);
    if (o && o.stage != null && !q.growing) { draw(c, o); return; }
    sceneOf(o, true).draw(c);
  }

  // where people stand, in tile coordinates of the plot as it lies on the map (dir applied; top corner 0, 0)
  function zones(o) {
    const { kind, size, P0, dir, growing } = parse(o);
    o = o || {};
    const P = plan(kind, growing ? o.from : size, o), W = P0.w, H = P0.h;
    const T = (a, b) => (dir === 1 ? [H - b, a] : dir === 2 ? [W - a, H - b] : dir === 3 ? [b, W - a] : [a, b]);
    const r3 = (x) => Math.round(x * 1000) / 1000;
    const pt = (a, b) => { const [u, v] = T(a, b); return { u: r3(u), v: r3(v) }; };
    const poly = (r) => (r ? [pt(r[0], r[1]), pt(r[2], r[1]), pt(r[2], r[3]), pt(r[0], r[3])] : null);
    const czMid = (P.cz[0] + P.cz[1]) / 2;
    return {
      kerb: poly(P.kerb), checkin: poly(P.checkin), checkinQueue: poly(P.checkinQueue),
      security: poly(P.security), securityQueue: poly(P.securityQueue),
      passport: poly(P.passport), passportQueue: poly(P.passportQueue),
      airside: poly(P.airside), gates: P.gates.map((g) => pt(g.a, g.b)),
      claim: poly(P.claim), arrivals: poly(P.arrivals),
      // beyond the contract: the doors, each installed counter, lane and booth (where a passenger stands, open or
      // not), the front of each shop place, the lounge and the playground when there
      entrances: P.doors.map((d) => pt(d, P.BL - 0.03)),
      counters: P.counters.filter((s) => s.installed).map((s) => Object.assign(pt(s.a, czMid), { open: s.open })),
      lanes: P.lanes.filter((s) => s.installed).map((s) => Object.assign(pt(s.a, P.sec[1] + 0.02), { open: s.open })),
      booths: P.booths.filter((s) => s.installed).map((s) => Object.assign(pt(s.a, P.pb[1] + 0.02), { open: s.open })),
      shops: P.shops.map((s) => pt(s.a, s.front)),
      lounge: o.lounge ? poly(P.lounge) : null, playground: o.playground ? poly(P.playground) : null
    };
  }

  return { draw, height, interior, zones, places, PLOTS, rects };
})();
