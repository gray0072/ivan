'use strict';

// Sky Hub — render/structures.js: every building of SPEC.md › What can be built except the runway, the tile layers
// (taxiway, apron, road, fence), the stands and the terminals (spec/contracts.md § 1, 3): the control towers small
// and large with their glass cabs, the fire station with red doors, the surface car park with painted bays and the
// multi-storey one, the bus stop, the railway station, the baggage hall and the sorting system, the de-icing pad
// with its gantries, the snow depot, the fuel farm, the cargo terminal, the hotel, the offices, the backup power
// station and the solar field. Each is a model in its own frame (render/art.js › scene: `a` along its front, `b`
// from the front to the back), so the oriented ones face any `dir` and every one has its construction stages and
// its night (lit windows, lamps). Drawn with the footprint's top corner at the origin, inside the contract's bounds.
// Snow (o.snow 0..1, spec/contracts.md § 7): white roofs and tops, the lawns white and the pavements dusted, snow on the
// trees (render/art.js › scene). Owner: session 1 · track B; snow session 2 · art track.
//
//   StructureArt.draw(c, type, o)    o = { w, h, dir, palette, variant, stage, night, snow }
//   StructureArt.height(type, o)     px above the ground the drawing reaches (with the crane while built)
//   StructureArt.TYPES               { type: { w, h, oriented } } the footprints at dir 0 (contracts § 1)

const StructureArt = (() => {
  const { shade, mix } = Art;
  const m = (x) => x * Art.ZM;
  const TYPES = {
    towerS: { w: 1, h: 1 }, towerL: { w: 2, h: 2 }, fire: { w: 3, h: 2, oriented: true },
    parking: { w: 2, h: 2 }, parkingL: { w: 3, h: 3 }, busStop: { w: 1, h: 1, oriented: true },
    rail: { w: 6, h: 2, oriented: true }, bagHall: { w: 2, h: 2, oriented: true }, bagSystem: { w: 4, h: 3, oriented: true },
    deice: { w: 3, h: 3 }, snowDepot: { w: 2, h: 2, oriented: true }, fuel: { w: 3, h: 2, oriented: true },
    cargo: { w: 6, h: 4, oriented: true }, hotel: { w: 2, h: 2 }, offices: { w: 2, h: 2 }, power: { w: 2, h: 1 }, solar: { w: 4, h: 4 }
  };
  const GLASS = '#6f93ab', CAB = '#2f5d78', DARK = '#3b4148', WHITE = '#ecebe6', ROOF = '#8a9198';
  const CARS = ['#c8382c', '#2f6fb3', '#e9ebee', '#3b4148', '#9aa3ab', '#2f8f5a', '#e0b13a', '#7b4ea3', '#f4f4f0', '#5b6168'];
  const ACCENT = ['#2f6fb3', '#e07b1a', '#3a8f4b', '#7b4ea3', '#c8382c', '#1f8a9a', '#d4a017', '#5b6168'];

  // vertical ribs of metal cladding
  const ribs = (col, step) => (w) => { for (let s = w.s0 + (step || 0.06); s < w.s1 - 0.01; s += step || 0.06) w.rect(s - 0.004, s + 0.004, w.z0, w.z1, shade(col, -0.1)); };
  const both = (...fns) => (w) => fns.forEach((f) => f && f(w));
  // a glass cab's mullions on the front half of a frustum
  const mullions = (r0, r1, z0, z1, n) => (c, u, v) => {
    const [x, y0] = Art.P(u, v, z0), y1 = y0 - (z1 - z0);
    for (let i = 1; i < n; i++) {
      const t = (i / n) * Math.PI, ca = Math.cos(t), sa = Math.sin(t);
      Art.line(c, [[x + r0 * 45.25 * ca, y0 + r0 * 22.6 * sa], [x + r1 * 45.25 * ca, y1 + r1 * 22.6 * sa]], 0.7, '#dfe5e8');
    }
  };
  // an antenna with a red light on top
  function antenna(S, a, b, z0, z1) {
    S.item(a, b, 0.02, z1 - z0 + 5, (c, x, y) => {
      Art.line(c, [[x, y], [x, y - (z1 - z0)]], 0.9, '#9aa1a8');
      c.fillStyle = Art.tint(Art.isNight() ? '!#ff4a3a' : '#c8382c'); c.fillRect(x - 1, y - (z1 - z0) - 1.5, 2, 2);
      Art.glow(c, x, y - (z1 - z0), 5, '#ff5a40');
    }, { z: z0, role: 'struct', sr: 5 });
  }

  // ---------- the roofless view (round 5 · group 4) ----------
  // A building with its roof and its near walls off (o.open, from render/airport.js interiorSprite): the far walls stand a
  // storey high, the near ones low, and inside what the sim has: o.inside = { on (the airport works and the day runs),
  // crew (the building's staff, Finance.staff), engines, trucks, ploughs, ctl (controllers), busy, jam, … } — only what
  // the sim knows is drawn (the fire engines the station was given, the fuel trucks at home, the controllers at their
  // screens, the belts while there is baggage, a jam when the event says so). The people that move are drawn by
  // render/traffic.js from StructureArt.zones. Only a finished building (no stage).
  const person = (S, a, b, v, z, kind) => {
    if (typeof PeopleArt === 'undefined') return;
    S.item(a, b, 0.02, 7, (c, x, y) => { const was = Art.setNight(false); c.save(); c.translate(x, y); PeopleArt.person(c, kind || 'worker', v, 1); c.restore(); Art.setNight(was); }, { z: z || 0, role: 'struct', sr: 3 });
  };
  // the walls round a rectangle: the two near ones (S.rightSide, S.leftSide) m(1) high, the far ones h; gaps = { f: [[s0, s1]], … } cut out of a wall
  function cutWalls(S, a0, b0, a1, b1, h, col, face, gaps) {
    const t = 0.03, far = (side) => side !== S.rightSide && side !== S.leftSide;
    for (const side of ['f', 'k', 'l', 'r']) {
      let segs = [side === 'f' || side === 'k' ? [a0, a1] : [b0, b1]];
      for (const [g0, g1] of (gaps && gaps[side]) || []) segs = segs.flatMap(([s0, s1]) => (g1 <= s0 || g0 >= s1 ? [[s0, s1]] : [[s0, g0], [g1, s1]].filter(([p, q]) => q - p > 0.01)));
      const hi = far(side), bo = hi && face ? { faces: { all: (w) => { if (w.len >= 0.06) face(w, side); } } } : {};
      for (const [s0, s1] of segs) {
        const z1 = hi ? h : m(1);
        if (side === 'f') S.box(s0, b0, s1, b0 + t, 0, z1, col, bo);
        else if (side === 'k') S.box(s0, b1 - t, s1, b1, 0, z1, col, bo);
        else if (side === 'l') S.box(a0, s0, a0 + t, s1, 0, z1, col, bo);
        else S.box(a1 - t, s0, a1, s1, 0, z1, col, bo);
      }
    }
  }
  // the corner of a rectangle the viewer sees last: [a, b, inward a sign, inward b sign]
  const farCorner = (S, a0, b0, a1, b1) => {
    const nearA = S.rightSide === 'l' || S.leftSide === 'l' ? 'l' : 'r', nearB = S.rightSide === 'f' || S.leftSide === 'f' ? 'f' : 'k';
    // the far sides are the two not near: a-edge 'l' (a0) or 'r' (a1), b-edge 'f' (b0) or 'k' (b1)
    const farA = nearA === 'l' ? 'r' : 'l', farB = nearB === 'f' ? 'k' : 'f';
    return [farA === 'l' ? a0 : a1, farB === 'f' ? b0 : b1, farA === 'l' ? 1 : -1, farB === 'f' ? 1 : -1];
  };
  const LIT = '!#8fe8b0', LIT_OFF = '#2b3036', SCREEN = '!#7fe3ff';
  const inside = (S, fn) => { const was = S.indoor(true); fn(); S.indoor(was); };
  const floor = (S, a0, b0, a1, b1, col) => S.ground(a0, b0, a1, b1, S.night ? '!' + shade(mix(col, '#ffe6b0', 0.1), -0.14) : col, { z: 0.4 });
  // a desk with a screen on it, its screen lit while the airport works
  const desk = (S, a0, b0, a1, b1, on, z) => S.box(a0, b0, a1, b1, z || 0, (z || 0) + m(1.1), '#8a6a4a', { top: on ? SCREEN : '#3b4148' });

  // ---------- control towers ----------
  // the cab with its roof off: a glass screen on the far sides, a ring of consoles with lit screens and the controllers (o.inside.ctl)
  function openCab(S, cu, cv, r, z, ins, consoles) {
    inside(S, () => {
      const hh = m(4.4), glass = '#a9c8da';
      S.box(cu - r, cv - r * 0.5, cu - r + 0.02, cv + r * 0.5, z, z + hh, glass);
      S.box(cu - r * 0.5, cv - r, cu + r * 0.5, cv - r + 0.02, z, z + hh, glass);
      for (const [a, b, da, db] of consoles) S.box(cu + a, cv + b, cu + a + da, cv + b + db, z, z + m(1.1), '#5b6168', { top: ins.on ? SCREEN : LIT_OFF });
      const seats = [[0.0, 0.0], [0.1, -0.03], [-0.03, 0.1], [0.1, 0.08]];
      for (let i = 0; i < Math.min(ins.ctl || 0, seats.length); i++) person(S, cu + seats[i][0] * r / 0.17, cv + seats[i][1] * r / 0.17, 3 + i, z);
    });
  }
  function towerS(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0.06, 0.06, 0.94, 0.94, pal.concrete);
    const lowFace = (w) => { w.windows(w.s0, w.s1, m(0.6), m(3.6), Math.max(2, Math.round(w.len / 0.12)), 1, GLASS); };
    if (open) {
      // the radio room at the foot: a rack and a desk with the duty officer
      cutWalls(S, 0.14, 0.56, 0.86, 0.88, m(4), '#e4e2dc', lowFace);
      inside(S, () => {
        floor(S, 0.17, 0.59, 0.83, 0.85, '#bdb8ac');
        S.box(0.2, 0.62, 0.5, 0.68, 0, m(2), '#4a5158', { top: ins.on ? SCREEN : LIT_OFF });
        desk(S, 0.58, 0.62, 0.8, 0.7, ins.on);
        if (ins.on) person(S, 0.68, 0.76, 1);
      });
    } else {
      S.box(0.14, 0.56, 0.86, 0.88, 0, m(4), '#e4e2dc', { top: ROOF, faces: { all: lowFace } });
      S.box(0.6, 0.66, 0.74, 0.76, m(4), m(5.5), '#b0b7be');
    }
    S.box(0.38, 0.24, 0.58, 0.44, 0, m(17), '#efede7', { faces: { all: (w) => w.windows(w.mid - 0.03, w.mid + 0.03, m(3), m(16), 1, 4, GLASS, { mx: 0, lit: 0.9 }) } });
    const cu = 0.48, cv = 0.34;
    S.cyl(cu, cv, 0.17, m(17), m(17.7), '#cfd3d6');
    if (open) openCab(S, cu, cv, 0.15, m(17.7), ins, [[-0.13, -0.1, 0.05, 0.2], [-0.1, -0.13, 0.2, 0.05]]);
    else {
      S.frustum(cu, cv, 0.13, 0.17, m(17.7), m(22), S.night ? '!#ffe3a6' : CAB, { deco: mullions(0.13, 0.17, m(17.7), m(22), 7) });
      S.cyl(cu, cv, 0.19, m(22), m(23), '#e9ebee');
    }
    antenna(S, cu, cv, m(open ? 18 : 23), m(open ? 30 : 30));
    S.lamp(0.86, 0.2, 6);
  }
  function towerL(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0.05, 0.05, 1.95, 1.95, pal.concrete);
    S.ground(0.12, 1.52, 1.88, 1.92, pal.asphalt);
    const lowFace = (w) => { w.windows(w.s0, w.s1, m(0.4), m(8), Math.round(w.len / 0.12), 2, GLASS, { seed: v }); w.band(m(7.4), m(8), '#c9ccc8'); };
    if (open) {
      // the operations hall at the foot: a row of desks with their screens, the duty staff
      cutWalls(S, 0.14, 0.98, 1.86, 1.48, m(5), '#e4e2dc', lowFace);
      inside(S, () => {
        floor(S, 0.17, 1.01, 1.83, 1.45, '#bdb8ac');
        for (let i = 0; i < 5; i++) { desk(S, 0.3 + i * 0.3, 1.06, 0.5 + i * 0.3, 1.14, ins.on); if (ins.on && i < (ins.desk || 0)) person(S, 0.4 + i * 0.3, 1.2, 1 + i); }
        S.box(0.3, 1.36, 1.7, 1.42, 0, m(2), '#4a5158', { top: LIT_OFF });
      });
    } else {
      S.box(0.14, 0.98, 1.86, 1.48, 0, m(8), '#e4e2dc', { top: ROOF, faces: { all: lowFace } });
      S.box(0.35, 1.1, 0.6, 1.3, m(8), m(9.6), '#b0b7be');
      S.box(1.3, 1.08, 1.6, 1.3, m(8), m(9.2), '#b0b7be');
    }
    const cu = 0.82, cv = 0.52;
    S.cyl(cu, cv, 0.19, 0, m(47), '#efede7', { deco: (c, u, w) => { const [x, y] = Art.P(u, w, 0); c.fillStyle = Art.tint(Art.isNight() ? '!#ffd98a' : GLASS); c.fillRect(x - 1.6, y - m(44), 3.2, m(40)); } });
    S.cyl(cu, cv, 0.22, m(30), m(31), '#d5d9dc');
    S.frustum(cu, cv, 0.2, 0.3, m(47), m(52), '#e9ebee', { deco: (c, u, w) => { const [x, y] = Art.P(u, w, m(49)); c.fillStyle = Art.tint(Art.isNight() ? '!#ffd98a' : GLASS); c.fillRect(x - 6, y - 1.5, 12, 2.2); } });
    S.cyl(cu, cv, 0.33, m(52), m(52.8), '#cfd3d6');
    if (open) openCab(S, cu, cv, 0.3, m(52.8), ins, [[-0.27, -0.22, 0.07, 0.3], [-0.22, -0.27, 0.3, 0.07], [0.02, -0.27, 0.22, 0.07], [-0.27, 0.06, 0.07, 0.2]]);
    else {
      S.frustum(cu, cv, 0.27, 0.34, m(52.8), m(59), S.night ? '!#ffe3a6' : CAB, { deco: mullions(0.27, 0.34, m(52.8), m(59), 9) });
      S.cyl(cu, cv, 0.37, m(59), m(60.4), '#eceef0', { top: '#d2d6da' });
      S.frustum(cu, cv, 0.09, 0.02, m(60.4), m(63.5), '#f6f6f4');
    }
    antenna(S, cu + 0.14, cv - 0.1, m(open ? 53 : 60.4), m(open ? 60 : 69));
    for (let i = 0; i < 5; i++) if (Art.hash(i, v, 5) < 0.6) S.car(0.3 + i * 0.32, 1.72, 'b', CARS[(i * 3 + v) % CARS.length]);
    S.lamp(0.12, 1.55, 7); S.lamp(1.88, 1.55, 7);
  }

  // ---------- fire station: the apron in front, four red bays, the office and the hose tower ----------
  const FIRE_BAY_ORDER = [0, 2, 1, 3];   // the bays the trucks take, the first truck first
  function fire(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0, 0, 3, 0.82, pal.concrete);
    for (let i = 0; i < 4; i++) {
      const a0 = 0.27 + i * 0.47, a1 = a0 + 0.36;
      S.groundLine([[a0, 0.12], [a1, 0.12], [a1, 0.78], [a0, 0.78], [a0, 0.12]], 0.7, '#f2c230');
    }
    S.ground(0.04, 0.82, 2.96, 1.96, '#aeb0ab');
    if (open) return fireOpen(S, pal, v, ins);
    S.box(0.16, 0.82, 2.16, 1.86, 0, m(9), '#ebe7de', {
      top: '#757c82',
      faces: {
        f: (w) => {
          for (let i = 0; i < 4; i++) {
            const s0 = 0.27 + i * 0.47, s1 = s0 + 0.36;
            w.rect(s0 - 0.02, s1 + 0.02, 0, m(6.8), '#9ea2a3');
            w.rect(s0, s1, 0, m(6.4), '#c62828');
            for (let k = 1; k < 6; k++) w.rect(s0, s1, k * m(1.07) - 0.2, k * m(1.07) + 0.2, '#a51f1f');
            if (S.night) w.rect(s0 + 0.12, s1 - 0.12, m(7), m(7.5), '!#fff1c8');
          }
          w.band(m(7.7), m(8.8), '#c62828');
        },
        all: (w) => { w.windows(w.s0, w.s1, m(2), m(6), Math.max(2, Math.round(w.len / 0.25)), 1, GLASS); w.band(m(7.7), m(8.8), '#c62828'); }
      }
    });
    S.box(2.16, 0.82, 2.86, 1.86, 0, m(11.5), '#c62828', { top: '#6d7378', faces: { all: (w) => w.windows(w.s0, w.s1, m(0.5), m(11), Math.round(w.len / 0.14), 3, '#7d9db2', { lit: 0.8 }) } });
    S.box(2.32, 1.36, 2.72, 1.74, m(11.5), m(19), '#b71c1c', { top: '#5b6168', faces: { all: (w) => w.windows(w.s0, w.s1, m(16), m(18.5), 2, 1, '#7d9db2', { lit: 1 }) } });
    S.box(0.9, 1.2, 1.3, 1.45, m(9), m(10.2), '#b0b7be');
    // (round 10) the trucks the station has (o.engines, render/airport.js), parked on the apron in front of their bays: none before the first is bought
    for (let i = 0; i < Math.min(4, (o && o.engines) || 0); i++) S.vehicle(0.45 + FIRE_BAY_ORDER[i] * 0.47, 0.4, 'b', -1, 'fire');
    S.lamp(0.1, 0.1, 7); S.lamp(2.9, 0.1, 7);
  }

  // the fire station with its roof off: the engines in their bays (one for each bought truck, up to the four bays; round 10:
  // as many as the station has, none before the first is bought), the doors open, the lockers and hose reels, the office with the watch room (o.inside.engines, .crew)
  function fireOpen(S, pal, v, ins) {
    const bays = [0.27, 0.74, 1.21, 1.68].map((a) => [a, a + 0.36]);
    cutWalls(S, 0.16, 0.82, 2.16, 1.86, m(6), '#ebe7de', (w) => { w.windows(w.s0, w.s1, m(2), m(5), Math.max(2, Math.round(w.len / 0.25)), 1, GLASS); w.band(m(5.2), m(6), '#c62828'); }, { f: bays });
    cutWalls(S, 2.16, 0.82, 2.86, 1.86, m(6), '#c62828', (w) => w.windows(w.s0, w.s1, m(1.5), m(4.8), Math.max(2, Math.round(w.len / 0.2)), 1, '#7d9db2', { lit: 0.8 }));
    inside(S, () => {
      floor(S, 0.19, 0.85, 2.13, 1.83, '#a9a79f');
      floor(S, 2.19, 0.85, 2.83, 1.83, '#cdb89a');
      for (const [a0, a1] of bays) S.groundLine([[a0, 0.86], [a1, 0.86], [a1, 1.8], [a0, 1.8], [a0, 0.86]], 0.6, '#f2c230');
      for (let i = 0; i < Math.min(4, ins.engines || 0); i++) { const [a0, a1] = bays[FIRE_BAY_ORDER[i]]; S.vehicle((a0 + a1) / 2, 1.28, 'b', -1, 'fire'); }
      // lockers along the back wall, hose reels on the side wall
      for (let i = 0; i < 6; i++) S.box(0.26 + i * 0.3, 1.74, 0.46 + i * 0.3, 1.82, 0, m(2.2), '#7a8a96', { top: '#9aa6b0', faces: { f: (w) => w.rect(w.s0 + 0.01, w.s1 - 0.01, m(0.4), m(2), '#5b6a76') } });
      S.cyl(0.24, 1.3, 0.05, 0, m(1.3), '#c62828', { top: '#e05555' });
      // the watch room: a table with a screen, a sofa, the duty crew
      desk(S, 2.35, 1.25, 2.65, 1.38, ins.on);
      S.box(2.5, 1.48, 2.8, 1.6, 0, m(0.8), '#5b4a3a', { top: '#7b6a5a' });
      if (ins.on) { person(S, 2.5, 1.18, 1); if ((ins.crew || 0) > 6) person(S, 2.6, 1.42, 4); }
    });
    // the hose tower in the far corner of the office, from the ground
    const ca = farCorner(S, 2.16, 0.82, 2.86, 1.86);
    S.box(ca[0] - 0.12 + ca[2] * 0.16, ca[1] - 0.12 + ca[3] * 0.16, ca[0] + 0.12 + ca[2] * 0.16, ca[1] + 0.12 + ca[3] * 0.16, 0, m(19), '#b71c1c', { top: '#5b6168', faces: { all: (w) => w.windows(w.s0, w.s1, m(12), m(17), 2, 1, '#7d9db2', { lit: 1 }) } });
    S.lamp(0.1, 0.1, 7); S.lamp(2.9, 0.1, 7);
  }

  // ---------- car parks ----------
  function parking(S, pal, v) {
    S.ground(0.04, 0.04, 1.96, 1.96, pal.asphalt);
    const W = '#e9ebee', rows = [[0.14, 0.52], [0.52, 0.9], [1.1, 1.48], [1.48, 1.86]];
    for (const [b0, b1] of rows) for (let a = 0.16; a <= 1.84 + 1e-6; a += 0.112) S.groundLine([[a, b0], [a, b1]], 0.6, W);
    S.groundLine([[0.16, 0.52], [1.84, 0.52]], 0.6, W);
    S.groundLine([[0.16, 1.48], [1.84, 1.48]], 0.6, W);
    S.groundLine([[0.05, 0.05], [1.95, 0.05], [1.95, 1.95], [0.05, 1.95], [0.05, 0.05]], 1.2, '#c9c6bd');
    const r = Art.rand(4447 + v * 101);
    rows.forEach(([b0, b1], ri) => {
      for (let i = 0; i < 15; i++) if (r() < 0.55) S.car(0.16 + 0.112 * (i + 0.5), (b0 + b1) / 2, 'b', CARS[Math.floor(r() * CARS.length)]);
    });
    for (const a of [0.45, 1.0, 1.55]) S.lamp(a, 1.0, 8);
    S.board(0.11, 1.0, 'b', 0.16, m(2.2), m(5), '#1f5fa8', (w) => w.text('P', w.mid, (w.z0 + w.z1) / 2, 6, '#ffffff'));
  }
  function parkingL(S, pal, v) {
    S.ground(0.04, 0.04, 2.96, 2.96, pal.concrete);
    const r = Art.rand(5521 + v * 77), F = m(3.1), N = 4, top = N * F;
    const levels = (w) => {
      for (let k = 0; k < N; k++) {
        const z0 = k * F + m(1.1), z1 = (k + 1) * F - 0.3;
        w.rect(w.s0 + 0.04, w.s1 - 0.04, z0, z1, S.night ? '!#6e6248' : '#33373c');
        const n = Math.round(w.len / 0.14);
        for (let i = 0; i < n; i++) if (r() < 0.55) {
          const s = w.s0 + 0.06 + (w.len - 0.12) * (i + 0.5) / n;
          w.rect(s - 0.045, s + 0.045, k * F + 0.3, k * F + m(1.6), CARS[Math.floor(r() * CARS.length)]);
        }
        if (S.night) w.rect(w.s0 + 0.04, w.s1 - 0.04, z1 - 0.8, z1 - 0.2, '!#ffe9b8');
      }
      for (let s = w.s0 + 0.04; s < w.s1; s += 0.45) w.rect(s - 0.012, s + 0.012, 0, top, '#bdb9b0');
    };
    S.box(0.15, 0.15, 2.55, 2.85, 0, top + m(1), '#d6d3cb', {
      top: '#6f747a', faces: { all: levels },
      roof: (t) => {
        for (let a = 0.3; a <= 2.4; a += 0.12) { t.line([[a, 0.3], [a, 0.9]], 0.5, '#e9ebee'); t.line([[a, 2.1], [a, 2.7]], 0.5, '#e9ebee'); }
        t.line([[0.3, 1.5], [2.4, 1.5]], 0.5, '#f2c230', [3, 3]);
      }
    });
    for (let i = 0; i < 16; i++) if (r() < 0.5) S.car(0.36 + (i % 8) * 0.24, i < 8 ? 0.6 : 2.4, 'b', CARS[Math.floor(r() * CARS.length)], { z: top + m(1) });
    S.box(2.55, 0.2, 2.9, 0.65, 0, top + m(4), '#4a6f8f', { top: '#3b5670', faces: { all: (w) => { w.rect(w.mid - 0.11, w.mid + 0.11, top - 1, top + m(3.2), '#1f5fa8'); w.text('P', w.mid, top + m(1.6), 6, '#ffffff'); w.windows(w.s0, w.s1, 0, top - 2, 1, N, GLASS, { mx: 0.3 }); } } });
    S.box(2.6, 1.3, 2.9, 1.7, 0, m(1.5), '#f2c230');
    for (const [a, b] of [[0.3, 1.5], [1.4, 1.5], [2.4, 1.5]]) S.lamp(a, b, 5, { z: top + m(1) });
    S.lamp(2.85, 2.85, 7);
  }

  // ---------- bus stop: the bay on the front, the shelter on the pavement ----------
  function busStop(S, pal, v, o) {
    const open = o && o.open;
    S.ground(0, 0, 1, 0.42, pal.asphalt);
    S.groundLine([[0.08, 0.05], [0.92, 0.05], [0.92, 0.38], [0.08, 0.38], [0.08, 0.05]], 0.8, '#f2c230', [3, 2]);
    S.ground(0, 0.42, 1, 0.47, '#e2dfd8');
    S.ground(0, 0.47, 1, 1, '#cfccc4');
    S.box(0.24, 0.7, 0.78, 0.74, 0, m(2.6), '#9fc3d6', { faces: { all: (w) => { w.rect(w.s0, w.s1, m(2.3), m(2.6), '#5b6168'); for (let s = w.s0 + 0.1; s < w.s1; s += 0.13) w.rect(s - 0.006, s + 0.006, 0, m(2.6), '#5b6168'); } } });
    S.box(0.24, 0.58, 0.27, 0.7, 0, m(2.6), '#9fc3d6');
    S.box(0.74, 0.58, 0.78, 0.7, 0, m(2.6), S.night ? '!#fff1c8' : '#e9e4d8', { faces: { all: (w) => w.rect(w.s0, w.s1, m(0.4), m(2.2), S.night ? '!#ffe7a8' : '#d9534f') } });
    S.box(0.3, 0.66, 0.7, 0.69, m(0.45), m(0.6), '#8a6a4a');
    if (!open) S.box(0.2, 0.55, 0.82, 0.78, m(2.6), m(3.05), '#5b6168', { top: '#707880' });
    else S.box(0.3, 0.64, 0.7, 0.7, 0, m(0.45), '#8a6a4a');
    S.item(0.14, 0.52, 0.02, m(3.4) + 4, (c, x, y) => {
      Art.line(c, [[x, y], [x, y - m(3)]], 0.9, '#6b727a');
      c.fillStyle = Art.tint('#2f8f5a'); c.beginPath(); c.arc(x, y - m(3) - 1.5, 2.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = Art.tint('#f2c230'); c.fillRect(x - 1, y - m(3) - 2.6, 2, 2.2);
    }, { role: 'struct', sr: 3 });
    if (v % 2 === 0) S.vehicle(0.5, 0.22, 'a', 1, 'bus', ['#2f6fb3', '#c8382c', '#2f8f5a', '#e0a020'][(v >> 1) % 4]);
    S.lamp(0.92, 0.6, 7);
  }

  // ---------- railway station: the hall at the front, the platform and the line along the back ----------
  function rail(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0, 0, 6, 0.95, '#cfccc4');
    S.ground(0.3, 0.06, 1.8, 0.7, pal.asphalt);
    for (let a = 0.42; a < 1.7; a += 0.14) S.groundLine([[a, 0.1], [a, 0.34]], 0.5, '#e9ebee');
    S.ground(0, 1.3, 6, 1.96, '#8f877b');
    for (let a = 0.04; a < 6; a += 0.09) S.groundLine([[a, 1.45], [a, 1.79]], 1.1, '#6e5a46');
    S.groundLine([[0, 1.53], [6, 1.53]], 0.8, '#5a5f66');
    S.groundLine([[0, 1.71], [6, 1.71]], 0.8, '#5a5f66');
    S.box(0.4, 0.95, 5.6, 1.3, 0, m(1.1), '#c9c5bb', { top: '#d8d4ca', roof: (t) => t.line([[0.42, 1.27], [5.58, 1.27]], 0.8, '#f2c230') });
    if (open) {
      // the hall with its roof off: the ticket desks and the clerks (staff), the benches, the way out to the platform
      cutWalls(S, 2.0, 0.22, 4.0, 0.95, m(5), '#e6e3dc', (w) => w.windows(w.s0, w.s1, m(1), m(4), Math.max(2, Math.round(w.len / 0.25)), 1, GLASS), { k: [[2.7, 3.3]] });
      inside(S, () => {
        floor(S, 2.03, 0.25, 3.97, 0.92, '#cdc6b8');
        desk(S, 2.15, 0.3, 2.75, 0.42, ins.on); desk(S, 3.25, 0.3, 3.85, 0.42, ins.on);
        for (const a of [2.2, 2.7, 3.2, 3.7]) S.box(a, 0.66, a + 0.2, 0.74, 0, m(0.8), '#2f4f78', { top: '#4f6f98' });
        if (ins.on) { person(S, 2.45, 0.5, 2); if ((ins.crew || 0) > 1) person(S, 3.55, 0.5, 5); }
      });
    } else {
    for (let a = 0.9; a < 5.2; a += 0.85) S.box(a - 0.02, 1.1, a + 0.02, 1.14, m(1.1), m(4.6), '#6b727a', { late: true });
    S.box(0.7, 1.0, 5.3, 1.27, m(4.6), m(5.2), '#7c858c', { late: true, top: '#8f989f' });
    S.box(2.0, 0.22, 4.0, 0.95, 0, m(9), '#e6e3dc', {
      faces: {
        f: (w) => { w.glass(2.5, 3.5, 0, m(8.4), { step: 0.17, rows: 1 }); w.rect(2.62, 3.38, m(8.6), m(10), '#1f5fa8'); w.text('STATION', 3, m(9.3), 4.5, S.night ? '!#ffffff' : '#ffffff'); w.windows(2.05, 2.45, m(1), m(8), 2, 2, GLASS); w.windows(3.55, 3.95, m(1), m(8), 2, 2, GLASS); },
        all: (w) => w.windows(w.s0, w.s1, m(1), m(8), Math.max(2, Math.round(w.len / 0.25)), 2, GLASS)
      }
    });
    S.vault(1.96, 0.18, 4.04, 0.99, m(9), m(4), '#8c969e', '#e6e3dc', 'a');
    S.box(2.45, 0.02, 3.55, 0.22, m(3.6), m(4.1), '#5b6168', { late: true });
    S.box(2.47, 0.04, 2.5, 0.07, 0, m(3.6), '#6b727a', { late: true });
    S.box(3.5, 0.04, 3.53, 0.07, 0, m(3.6), '#6b727a', { late: true });
    }
    if (v % 3 !== 2) {
      S.box(0.6, 1.43, 5.4, 1.67, m(0.6), m(4.4), '#eef0f2', {
        role: 'deco', top: '#c9ced3',
        faces: { all: (w) => { w.rect(w.s0, w.s1, m(2.2), m(3.4), S.night ? '!#ffe7a8' : '#3c4a58'); w.rect(w.s0, w.s1, m(1.1), m(1.7), '#f2c230'); for (let s = w.s0 + 0.95; s < w.s1; s += 0.96) w.rect(s - 0.01, s + 0.01, m(0.6), m(4.4), '#9aa1a8'); } }
      });
    }
    for (let a = 1.2; a < 5; a += 1.2) S.lamp(a, 1.05, 4, { z: m(1.1) });
    S.tree(0.25, 0.85, pal.trees[0], 0.7, 0);
    S.tree(5.6, 0.5, pal.trees[pal.trees.length > 1 ? 1 : 0], 0.7, 0.05);
    S.car(0.62, 0.22, 'b', '#f2c230'); S.car(0.96, 0.22, 'b', CARS[v % CARS.length]); S.car(1.42, 0.22, 'b', CARS[(v + 4) % CARS.length]);
    S.lamp(4.6, 0.3, 7); S.lamp(1.95, 0.8, 7);
  }

  // ---------- baggage ----------
  // a belt with the bags on it (while there is baggage), a red lamp when the sorting is jammed
  function beltRow(S, a0, a1, b, ins, seed) {
    S.box(a0, b - 0.05, a1, b + 0.05, 0, m(0.9), '#3b4148', { top: ins.jam ? '#6a3a3a' : '#5b6168' });
    if (ins.bags && !ins.jam) { const r = Art.rand(seed); for (let a = a0 + 0.08; a < a1 - 0.06; a += 0.16) if (r() < 0.8) S.box(a - 0.04, b - 0.03, a + 0.04, b + 0.03, m(0.9), m(1.5), BAGS[Math.floor(r() * BAGS.length)]); }
    S.box(a1 - 0.03, b - 0.07, a1, b - 0.04, m(0.9), m(2.2), '#5b6168', { top: ins.jam ? '!#e0463a' : ins.on ? LIT : LIT_OFF });
  }
  const BAGS = ['#2c3e66', '#7a2e2e', '#3e5a3e', '#c9a23a', '#444a50', '#8a4a8a', '#d8742a', '#2f8a8a'];
  function bagHall(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0, 0, 2, 0.72, pal.apron);
    S.groundLine([[0.05, 0.1], [1.95, 0.1]], 0.6, '#d9534f', [3, 2]);
    S.ground(0.05, 0.72, 1.95, 1.95, '#b9b6ae');
    const wall = '#9fb0bf';
    if (open) {
      cutWalls(S, 0.12, 0.72, 1.88, 1.9, m(6), wall, (w) => { w.windows(w.s0, w.s1, m(3.2), m(5), Math.max(1, Math.round(w.len / 0.3)), 1, GLASS); w.band(m(5.2), m(6), '#2f6fb3'); }, { f: [0.32, 0.86, 1.4].map((a) => [a, a + 0.28]) });
      inside(S, () => {
        floor(S, 0.15, 0.75, 1.85, 1.87, '#a9a79f');
        for (const a of [0.46, 1.0, 1.54]) S.box(a - 0.06, 0.75, a + 0.06, 1.25, 0, m(0.7), '#3b4148', { top: '#5b6168' });
        beltRow(S, 0.3, 1.7, 1.3, ins, 11);
        beltRow(S, 0.3, 1.7, 1.56, ins, 17);
        for (let i = 0; i < 4; i++) S.box(0.3 + i * 0.4, 1.7, 0.5 + i * 0.4, 1.84, 0, m(1.6), '#c4c9ce', { top: '#d5d9dc' });
        if (ins.on) { person(S, 0.8, 1.43, 2); person(S, 1.3, 1.43, 5); }
      });
      S.vehicle(0.55, 0.38, 'a', 1, 'tug');
      if (v % 2) S.vehicle(1.45, 0.38, 'a', -1, 'tug');
      S.lamp(0.08, 0.08, 6); S.lamp(1.92, 0.08, 6);
      return;
    }
    S.box(0.12, 0.72, 1.88, 1.9, 0, m(8), wall, {
      top: '#7f8a94',
      faces: {
        f: both(ribs(wall), (w) => { for (const s of [0.32, 0.86, 1.4]) { w.rect(s, s + 0.28, 0, m(3.6), '#2b2f33'); for (let k = 0; k < 6; k++) w.rect(s + 0.02 + k * 0.045, s + 0.04 + k * 0.045, 0.3, m(3.4), '#4a4f55'); w.rect(s - 0.02, s + 0.3, m(3.6), m(4), '#f2c230'); } w.band(m(6.6), m(7.6), '#2f6fb3'); }),
        all: both(ribs(wall), (w) => { w.windows(w.s0, w.s1, m(4.5), m(6.2), Math.max(1, Math.round(w.len / 0.3)), 1, GLASS); w.band(m(6.6), m(7.6), '#2f6fb3'); })
      }
    });
    S.box(0.4, 1.1, 0.7, 1.35, m(8), m(9.5), '#b0b7be');
    S.box(1.2, 1.3, 1.6, 1.5, m(8), m(9), '#b0b7be');
    S.vehicle(0.55, 0.38, 'a', 1, 'tug');
    if (v % 2) S.vehicle(1.45, 0.38, 'a', -1, 'tug');
    S.lamp(0.08, 0.08, 6); S.lamp(1.92, 0.08, 6);
  }
  function bagSystem(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0, 0, 4, 0.86, pal.apron);
    S.groundLine([[0.05, 0.1], [3.95, 0.1]], 0.6, '#d9534f', [3, 2]);
    S.ground(0.04, 0.86, 3.96, 2.96, '#b9b6ae');
    const wall = '#b9c3cc', blue = '#2f6fb3';
    if (open) {
      const face = (w) => { w.windows(w.s0, w.s1, m(3.2), m(5), Math.max(1, Math.round(w.len / 0.32)), 1, GLASS); w.band(m(5.2), m(6), blue); };
      cutWalls(S, 0.12, 0.86, 2.9, 2.72, m(6), wall, face, { f: [0.3, 0.82, 1.34, 1.86, 2.38].map((s) => [s, s + 0.3]) });
      cutWalls(S, 2.9, 1.15, 3.88, 2.6, m(6), '#8fa1b2', null, { l: [[1.15, 2.6]] });
      inside(S, () => {
        floor(S, 0.15, 0.89, 2.87, 2.69, '#a9a79f');
        floor(S, 2.93, 1.18, 3.85, 2.57, '#9aa1a8');
        for (let i = 0; i < 5; i++) S.box(0.3 + i * 0.52 + 0.1, 0.89, 0.3 + i * 0.52 + 0.2, 1.4, 0, m(0.7), '#3b4148', { top: '#5b6168' });
        beltRow(S, 0.3, 2.8, 1.5, ins, 21);
        beltRow(S, 0.3, 2.8, 1.85, ins, 23);
        beltRow(S, 0.3, 2.8, 2.2, ins, 29);
        S.box(2.95, 1.3, 3.8, 1.5, 0, m(2.4), '#6f7a84', { top: ins.on ? SCREEN : LIT_OFF });
        S.box(2.95, 1.9, 3.8, 2.4, 0, m(1.2), '#c4c9ce', { top: '#d5d9dc' });
        if (ins.on) { person(S, 0.9, 1.68, 2); person(S, 1.7, 2.03, 5); person(S, 3.3, 1.7, 7); }
      });
      S.vehicle(0.7, 0.42, 'a', 1, 'tug'); S.vehicle(1.9, 0.42, 'a', -1, 'tug');
      S.lamp(0.08, 0.08, 7); S.lamp(3.92, 0.08, 7);
      return;
    }
    S.box(0.12, 0.86, 2.9, 2.72, 0, m(13), wall, {
      top: '#87919a',
      faces: {
        f: both(ribs(wall), (w) => { for (let i = 0; i < 5; i++) { const s = 0.3 + i * 0.52; w.rect(s, s + 0.3, 0, m(4), '#2b2f33'); w.rect(s - 0.02, s + 0.32, m(4), m(4.5), '#f2c230'); } w.band(m(10.5), m(12.2), blue); }),
        all: both(ribs(wall), (w) => { w.windows(w.s0, w.s1, m(6), m(8.5), Math.max(1, Math.round(w.len / 0.32)), 1, GLASS); w.band(m(10.5), m(12.2), blue); })
      },
      roof: (t) => { for (let a = 0.4; a < 2.7; a += 0.45) t.flat(a, 1.1, a + 0.16, 2.5, '#a9c4d6'); }
    });
    S.box(2.9, 1.15, 3.88, 2.6, 0, m(17), '#8fa1b2', {
      top: '#6f7a84', faces: { all: both(ribs('#8fa1b2', 0.07), (w) => { w.windows(w.s0, w.s1, m(1), m(16), Math.max(1, Math.round(w.len / 0.2)), 4, GLASS, { lit: 0.6 }); }) }
    });
    S.box(1.3, 2.72, 1.62, 2.99, m(7.5), m(10.5), '#d5dade', { late: true, faces: { all: (w) => w.band(m(8.5), m(9.5), GLASS) } });
    S.box(1.4, 2.76, 1.52, 2.88, 0, m(7.5), '#9aa1a8', { late: true });
    S.box(0.5, 1.4, 0.8, 1.7, m(13), m(14.8), '#b0b7be'); S.box(1.9, 2.1, 2.2, 2.4, m(13), m(14.5), '#b0b7be');
    S.vehicle(0.7, 0.42, 'a', 1, 'tug'); S.vehicle(1.9, 0.42, 'a', -1, 'tug');
    if (v % 2 === 0) S.vehicle(3.1, 0.42, 'a', 1, 'tug');
    S.lamp(0.08, 0.08, 7); S.lamp(3.92, 0.08, 7);
  }

  // ---------- de-icing pad: the pavement, two gantries over it, the glycol tanks, a de-icer ----------
  function deice(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0.04, 0.04, 2.96, 2.96, '#c4c1b8');
    S.ground(0.4, 0.4, 2.6, 2.6, '#b5bfae');
    S.groundLine([[0.1, 1.5], [2.9, 1.5]], 1, '#f2c230');
    S.groundLine([[0.3, 0.3], [2.7, 0.3], [2.7, 2.7], [0.3, 2.7], [0.3, 0.3]], 0.8, '#f2c230', [4, 3]);
    S.groundLine([[2.35, 1.3], [2.35, 1.7]], 1.6, '#e9ebee');
    for (const b of [0.62, 2.38]) S.groundLine([[0.15, b], [2.85, b]], 0.6, '#7d8a8f');
    const Y = '#e0a020';
    for (const a of [1.0, 2.0]) {
      S.box(a - 0.05, 0.16, a + 0.05, 0.28, 0, m(15.5), Y, { late: false });
      S.box(a - 0.05, 2.72, a + 0.05, 2.84, 0, m(15.5), Y);
      S.box(a - 0.065, 0.16, a + 0.065, 2.84, m(13.6), m(15.8), Y, {
        top: shade(Y, 0.15), late: true,
        faces: { all: (w) => { for (let s = w.s0 + 0.1; s < w.s1 - 0.05; s += 0.16) w.line(s, m(13.6), s + 0.08, m(15.8), shade(Y, -0.3), 0.5); } }
      });
      for (let b = 0.5; b < 2.6; b += 0.3) S.box(a - 0.02, b - 0.02, a + 0.02, b + 0.02, m(12.4), m(13.6), '#3b4148', { late: true });
    }
    if (open) {
      // the crew hut with its roof off: a table, the heater, the crew of the pad
      cutWalls(S, 0.12, 0.12, 0.5, 0.42, m(3.2), '#e4e2dc', (w) => w.windows(w.s0, w.s1, m(1.2), m(2.8), 2, 1, GLASS));
      inside(S, () => {
        floor(S, 0.15, 0.15, 0.47, 0.39, '#bdb8ac');
        desk(S, 0.2, 0.18, 0.4, 0.26, ins.on);
        if (ins.on) person(S, 0.3, 0.32, 3);
      });
    } else S.box(0.12, 0.12, 0.5, 0.42, 0, m(4.2), '#e4e2dc', { top: ROOF, faces: { all: (w) => w.windows(w.s0, w.s1, m(1.2), m(3.8), 2, 1, GLASS) } });
    S.cyl(2.62, 0.4, 0.13, 0, m(7), '#e7eaec', { top: '#cfd3d6' });
    S.cyl(2.62, 0.75, 0.13, 0, m(7), '#e7eaec', { top: '#cfd3d6' });
    S.vehicle(0.55, 2.2, 'a', 1, 'deicer');
    if (v % 2) S.vehicle(1.5, 0.85, 'a', -1, 'deicer');
    S.lamp(2.9, 2.9, 8); S.lamp(0.1, 2.9, 8);
  }

  // ---------- snow depot: the garage with its doors to the front, the ploughs, the salt dome ----------
  function snowDepot(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0, 0, 2, 0.7, pal.asphalt);
    S.ground(0.04, 0.7, 1.96, 1.96, '#b3b0a8');
    const wall = '#9aa5ae';
    if (open) return snowDepotOpen(S, ins, wall);
    S.box(0.1, 0.7, 1.52, 1.9, 0, m(7), wall, {
      faces: {
        f: both(ribs(wall), (w) => { for (const s of [0.2, 0.66, 1.12]) { w.rect(s - 0.02, s + 0.34, 0, m(5.6), '#f2c230'); w.rect(s, s + 0.32, 0, m(5.3), '#6b747c'); for (let k = 1; k < 5; k++) w.rect(s, s + 0.32, k * m(1.06) - 0.2, k * m(1.06) + 0.2, '#5b636a'); } }),
        all: both(ribs(wall), (w) => w.windows(w.s0, w.s1, m(3), m(5.5), Math.max(1, Math.round(w.len / 0.3)), 1, GLASS))
      }
    });
    S.gable(0.07, 0.67, 1.55, 1.93, m(7), m(2.6), '#6e767d', wall, 'a');
    S.cyl(1.76, 1.3, 0.2, 0, m(2), '#b9b4a8');
    S.frustum(1.76, 1.3, 0.2, 0.03, m(2), m(8), '#d8c9a4');
    S.vehicle(0.37, 0.36, 'b', -1, 'plough');
    S.vehicle(0.83, 0.36, 'b', -1, 'plough');
    if (v % 2) S.vehicle(1.3, 0.36, 'b', -1, 'plough', '#f2c230');
    S.lamp(1.9, 0.1, 7);
  }

  // the snow depot with its roof off: the ploughs the airport owns in their bays, the workshop bench, the salt dome cut open
  function snowDepotOpen(S, ins, wall) {
    const doors = [0.2, 0.66, 1.12].map((s) => [s, s + 0.32]);
    cutWalls(S, 0.1, 0.7, 1.52, 1.9, m(5), wall, (w) => w.windows(w.s0, w.s1, m(2.5), m(4.2), Math.max(1, Math.round(w.len / 0.3)), 1, GLASS), { f: doors });
    inside(S, () => {
      floor(S, 0.13, 0.73, 1.49, 1.87, '#a9a79f');
      const bay = [0.36, 0.82, 1.28];
      for (let i = 0; i < Math.min(3, ins.ploughs || 0); i++) S.vehicle(bay[i], 1.2, 'b', -1, 'plough', i === 2 ? '#f2c230' : undefined);
      S.box(0.14, 1.7, 1.46, 1.84, 0, m(1.1), '#8a6a4a', { top: '#a8895f' });
      S.box(0.14, 1.56, 0.4, 1.68, 0, m(2.4), '#5b6168');
      if (ins.on) person(S, 1.2, 1.6, 2);
    });
    // the salt dome: its walls and a pile of salt inside it
    S.cyl(1.76, 1.3, 0.2, 0, m(2), '#b9b4a8');
    S.frustum(1.76, 1.3, 0.12, 0.03, m(2), m(5), '#e8e4da', { top: '#f6f4ee' });
    S.lamp(1.9, 0.1, 7);
  }

  // ---------- fuel farm: the loading pad and its canopy on the front (the taxiway side), the tanks in a bund behind, the pump house ----------
  // (round 5 · group 3) the farm has a front now: a truck lane of asphalt along b = 0 runs out to the taxiway, the tanks stand behind it
  function fuel(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0.04, 0.04, 2.96, 1.96, '#b3ad9f');
    S.ground(0, 0, 3, 0.62, pal.asphalt);
    S.groundLine([[0.05, 0.1], [2.95, 0.1]], 0.6, '#e9ebee', [3, 2]);
    S.groundLine([[0.05, 0.54], [2.95, 0.54]], 0.6, '#f2c230', [4, 3]);
    S.ground(0.12, 0.76, 2.18, 1.88, '#c8bfa6');
    const bund = '#cfcbc1', bh = m(1.3);
    S.box(0.1, 0.7, 2.2, 0.74, 0, bh, bund); S.box(0.1, 1.9, 2.2, 1.94, 0, bh, bund);
    S.box(0.1, 0.74, 0.14, 1.9, 0, bh, bund); S.box(2.16, 0.74, 2.2, 1.9, 0, bh, bund);
    const band = ['#2f8f5a', '#e07b1a', '#2f6fb3', '#c8382c'][v % 4];
    const tank = (a, b, r, h) => S.cyl(a, b, r, 0, h, '#eef0f2', {
      top: '#dadde0',
      deco: (c, u, w) => { Art.ring(c, u, w, r, h * 0.72, h * 0.82, band); const [x, y] = Art.P(u, w, 0); Art.line(c, [[x - r * 30, y + 4], [x + r * 10, y - h * 0.95]], 0.7, '#8d949b'); }
    });
    tank(0.6, 1.2, 0.34, m(12)); tank(1.6, 1.2, 0.34, m(12)); tank(1.1, 1.68, 0.2, m(8));
    S.groundLine([[0.9, 1.2], [2.4, 1.2], [2.4, 0.66]], 1.3, '#8d949b');
    S.groundLine([[2.4, 0.62], [2.4, 0.55]], 1.3, '#8d949b');
    const pumpFace = (w) => { w.windows(w.s0, w.s1, m(1.5), m(3.6), 2, 1, GLASS); w.band(m(3.7), m(4.2), band); };
    if (open) {
      // the pump house with its control desk and the operator, the loading rack without its canopy, the trucks that are at home
      cutWalls(S, 2.45, 0.78, 2.92, 1.4, m(4.2), '#e4e2dc', pumpFace);
      inside(S, () => {
        floor(S, 2.48, 0.81, 2.89, 1.37, '#bdb8ac');
        desk(S, 2.55, 0.86, 2.85, 0.96, ins.on);
        S.box(2.5, 1.2, 2.84, 1.3, 0, m(1.6), '#4a5158', { top: ins.shortage ? '!#e0463a' : ins.on ? LIT : LIT_OFF });
        if (ins.on) person(S, 2.7, 1.06, 2);
      });
      for (const [a, b] of [[1.78, 0.06], [2.92, 0.06], [1.78, 0.5], [2.92, 0.5]]) S.box(a - 0.02, b - 0.02, a + 0.02, b + 0.02, 0, m(5.2), '#8d949b', { late: true });
      const lane = [2.35, 0.5, 1.5, 1.0];
      for (let i = 0; i < Math.min(lane.length, ins.trucks || 0); i++) S.vehicle(lane[i], 0.3, 'a', i % 2 ? -1 : 1, 'fuel');
    } else {
      S.box(2.45, 0.78, 2.92, 1.4, 0, m(4.2), '#e4e2dc', { top: ROOF, faces: { all: pumpFace } });
      // the loading canopy over the truck lane, on four posts
      for (const [a, b] of [[1.78, 0.06], [2.92, 0.06], [1.78, 0.5], [2.92, 0.5]]) S.box(a - 0.02, b - 0.02, a + 0.02, b + 0.02, 0, m(5.2), '#8d949b', { late: true });
      S.box(1.72, 0.02, 2.96, 0.56, m(5.2), m(5.9), band, { late: true, top: shade(band, 0.12) });
      S.vehicle(2.35, 0.3, 'a', 1, 'fuel');
      if (v % 2) S.vehicle(0.5, 0.3, 'a', -1, 'fuel');
    }
    S.lamp(0.08, 0.64, 7); S.lamp(2.95, 1.95, 7);
  }

  // ---------- cargo terminal: the warehouse, the airside doors and ULDs, the truck docks on the landside ----------
  function cargo(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0, 0, 6, 1.12, pal.apron);
    S.groundLine([[0.1, 0.12], [5.9, 0.12]], 0.7, '#d9534f', [4, 3]);
    S.ground(0, 1.12, 6, 3.3, '#b9b6ae');
    S.ground(0, 3.3, 6, 4, pal.asphalt);
    for (let a = 1.8; a < 5.8; a += 0.7) S.groundLine([[a - 0.25, 3.35], [a - 0.25, 3.95]], 0.6, '#e9ebee');
    const wall = '#c9ced3', acc = ACCENT[v % ACCENT.length];
    if (open) {
      cutWalls(S, 0.2, 1.12, 5.8, 3.3, m(7), wall, (w) => { w.windows(w.s0, w.s1, m(4.5), m(6.2), Math.max(2, Math.round(w.len / 0.35)), 1, GLASS); w.band(m(6.4), m(7), acc); },
        { f: Array.from({ length: 6 }, (_, i) => [0.5 + i * 0.85, 1.0 + i * 0.85]) });
      inside(S, () => {
        floor(S, 0.23, 1.15, 5.77, 3.27, '#a9a79f');
        // the racks along the back, the ULDs on the floor, the airside docks; the forklift and the loaders work while a cargo flight is on the apron
        const r = Art.rand(6601 + v * 13);
        for (const b0 of [1.5, 2.9]) for (let a = 0.5; a < 5.4; a += 0.62) {
          S.box(a, b0, a + 0.5, b0 + 0.22, 0, m(5.4), '#5b6168', { faces: { all: (w) => { for (let k = 0; k < 3; k++) w.rect(w.s0 + 0.01, w.s1 - 0.01, m(0.3) + k * m(1.7), m(1.6) + k * m(1.7), r() < 0.7 ? '#c4c9ce' : '#8d949b'); } } });
        }
        for (let i = 0; i < 7; i++) if (r() < 0.8) S.box(0.6 + i * 0.7, 2.2, 0.9 + i * 0.7, 2.5, 0, m(2.2), '#c4c9ce', { top: '#d5d9dc' });
        S.vehicle(ins.busy ? 2.2 : 4.6, 1.95, 'a', 1, 'kloader');
        if (ins.on) { person(S, 1.2, 1.95, 1); person(S, 5.0, 1.95, 6); }
      });
      S.box(0.2, 3.3, 1.45, 3.86, 0, m(10), '#dfe3e6', { top: ROOF, faces: { all: (w) => w.glass(w.s0 + 0.04, w.s1 - 0.04, m(0.5), m(9.4), { step: 0.14, rows: 2 }) } });
      for (let i = 0; i < 5; i++) if (Art.hash(i, v, 11) < 0.7) S.vehicle(1.73 + i * 0.7, 3.66, 'b', 1, 'truck', ACCENT[(v + i) % ACCENT.length]);
      S.mast(0.15, 0.15, 20); S.mast(5.85, 0.15, 20);
      return;
    }
    S.box(0.2, 1.12, 5.8, 3.3, 0, m(16), wall, {
      top: '#9aa2a9',
      faces: {
        f: both(ribs(wall, 0.08), (w) => { for (let i = 0; i < 6; i++) { const s = 0.5 + i * 0.85; w.rect(s, s + 0.5, 0, m(8.5), '#5b6168'); w.rect(s - 0.02, s + 0.52, m(8.5), m(9), '#f2c230'); } w.band(m(11), m(15), acc); w.text('CARGO', w.mid, m(13), 5, '#ffffff'); }),
        k: both(ribs(wall, 0.08), (w) => { for (let s = 1.6; s < 5.6; s += 0.35) { w.rect(s, s + 0.22, 0, m(4.6), '#2b2f33'); if (S.night) w.rect(s + 0.06, s + 0.16, m(4.8), m(5.3), '!#fff1c8'); } w.band(m(11), m(15), acc); w.text('CARGO', w.mid, m(13), 5, '#ffffff'); }),
        all: both(ribs(wall, 0.08), (w) => { w.windows(w.s0, w.s1, m(5), m(9), Math.max(2, Math.round(w.len / 0.35)), 1, GLASS); w.band(m(11), m(15), acc); })
      },
      roof: (t) => { for (let a = 0.6; a < 5.6; a += 0.8) t.flat(a, 1.4, a + 0.22, 3.0, '#b4cad8'); }
    });
    S.box(0.2, 3.3, 1.45, 3.86, 0, m(10), '#dfe3e6', { top: ROOF, faces: { all: (w) => w.glass(w.s0 + 0.04, w.s1 - 0.04, m(0.5), m(9.4), { step: 0.14, rows: 2 }) } });
    S.box(1.0, 1.8, 1.4, 2.1, m(16), m(17.8), '#b0b7be'); S.box(3.8, 2.3, 4.3, 2.6, m(16), m(17.6), '#b0b7be');
    for (let i = 0; i < 5; i++) if (Art.hash(i, v, 11) < 0.7) S.vehicle(1.73 + i * 0.7, 3.66, 'b', 1, 'truck', ACCENT[(v + i) % ACCENT.length]);
    const r = Art.rand(6601 + v * 13);
    for (let i = 0; i < 9; i++) {
      const a = 0.45 + i * 0.3, b = 0.55 + (i % 2) * 0.17;
      if (r() < 0.75) S.box(a - 0.07, b - 0.06, a + 0.07, b + 0.06, 0, m(2.2), '#c4c9ce', { role: 'deco', top: '#d5d9dc' });
    }
    S.vehicle(3.8, 0.55, 'a', 1, 'kloader');
    S.vehicle(4.9, 0.4, 'a', -1, 'tug');
    S.mast(0.15, 0.15, 20); S.mast(5.85, 0.15, 20);
  }

  // ---------- hotel and offices ----------
  function hotel(S, pal, v) {
    S.ground(0.05, 0.05, 1.95, 1.95, pal.concrete);
    S.ground(0.08, 0.08, 0.26, 1.0, pal.lawn); S.ground(1.74, 0.08, 1.92, 1.0, pal.lawn);
    const wall = ['#efe9dc', '#d9c2a2', '#dfe3e6', '#c98f6a'][v % 4], acc = ACCENT[(v + 2) % ACCENT.length], st = 13, F = m(3.1);
    const med = pal.style === 'med';
    S.box(0.1, 1.05, 1.9, 1.84, 0, m(6), '#e6e1d6', {
      top: '#8e959c',
      faces: { all: (w) => { w.glass(w.s0 + 0.05, w.s1 - 0.05, m(0.3), m(5.2), { step: 0.15, rows: 1, fill: '#86aac0' }); w.band(m(5.4), m(6), acc); } },
      roof: med ? (t) => { t.flat(1.0, 1.2, 1.78, 1.72, '#e9e4d8'); t.flat(1.08, 1.28, 1.7, 1.64, '#56bde0'); } : null
    });
    S.box(0.3, 0.22, 1.7, 1.02, 0, st * F + m(1), wall, {
      top: '#7b8288',
      faces: { all: (w) => { w.windows(w.s0 + 0.05, w.s1 - 0.05, m(1), st * F, Math.round(w.len / 0.09), st, '#4a6074', { seed: v * 7, lit: 0.65 }); w.rect(w.mid - 0.05, w.mid + 0.05, 0, st * F + m(1), acc); } }
    });
    const zt = st * F + m(1);
    S.box(0.55, 0.9, 1.45, 0.96, zt, zt + m(3.4), '#1f3a5f', { faces: { all: (w) => w.text('HOTEL', w.mid, zt + m(1.7), 4.5, S.night ? '!#fff4c8' : '#ffffff') } });
    S.box(0.5, 0.35, 0.8, 0.6, zt, zt + m(2.5), '#b0b7be');
    S.box(0.7, 1.84, 1.3, 1.96, m(3.4), m(3.9), DARK, { late: true });
    S.car(0.45, 1.9, 'a', '#f2c230'); S.car(1.6, 1.9, 'a', CARS[v % CARS.length]);
    S.tree(0.17, 0.4, pal.trees[0], 0.65, 0); S.tree(1.83, 0.6, pal.trees[pal.trees.length > 1 ? 1 : 0], 0.6, 0.05);
    S.lamp(0.6, 1.92, 6); S.lamp(1.4, 1.92, 6);
  }
  function offices(S, pal, v) {
    S.ground(0.05, 0.05, 1.95, 1.95, pal.concrete);
    S.ground(1.2, 0.08, 1.92, 0.5, pal.lawn);
    const glass = ['#7fa7c2', '#6f9aa6', '#8a9fb8', '#7ab0b0'][v % 4], frame = ['#e9edf0', '#3b4148', '#d4c8b0', '#e9edf0'][v % 4];
    S.box(0.18, 0.18, 1.15, 1.25, 0, m(31), glass, {
      top: '#6f767c',
      faces: { all: (w) => { w.glass(w.s0, w.s1, 0, m(31), { fill: glass, mull: frame, step: 0.1, rows: 9 }); } }
    });
    S.box(0.4, 0.4, 0.8, 0.7, m(31), m(33.5), '#b0b7be');
    S.box(1.15, 0.6, 1.82, 1.82, 0, m(18), '#d8d4cc', {
      top: '#7b8288', faces: { all: (w) => { w.windows(w.s0, w.s1, m(0.5), m(18), Math.round(w.len / 0.09), 5, '#4a6074', { seed: v * 3, lit: 0.6 }); } },
      roof: (t) => t.flat(1.25, 0.7, 1.72, 1.2, pal.lawn)
    });
    S.box(0.18, 1.25, 1.15, 1.82, 0, m(5), '#86aac0', { top: '#8e959c', faces: { all: (w) => w.glass(w.s0, w.s1, 0, m(5), { step: 0.12, rows: 1 }) } });
    S.tree(1.4, 0.85, pal.trees[0], 0.45, 0, { z: m(18) });
    S.tree(1.4, 0.28, pal.trees[pal.trees.length > 2 ? 2 : 0], 0.6, 0);
    S.car(0.4, 1.9, 'a', CARS[(v + 1) % CARS.length]); S.car(0.9, 1.9, 'a', CARS[(v + 5) % CARS.length]);
    S.lamp(1.9, 1.9, 6);
  }

  // ---------- backup power: the generator hall with its stacks, the transformers, a fence ----------
  function power(S, pal, v, o) {
    const open = o && o.open, ins = (o && o.inside) || {};
    S.ground(0.04, 0.04, 1.96, 0.96, '#b3ad9f');
    const hallFace = (w) => { for (let z = m(1.5); z < m(5.5); z += 1.6) w.rect(w.s0 + 0.08, w.s1 - 0.08, z, z + 0.7, '#8d949b'); w.band(m(5.4), m(6), '#e0a020'); };
    if (open) {
      // the generator hall: two sets with their lamps (green while the event of a power cut is on: they run), the stacks are on the roof
      cutWalls(S, 0.12, 0.18, 1.05, 0.82, m(4), '#cfd3d6', hallFace);
      inside(S, () => {
        floor(S, 0.15, 0.21, 1.02, 0.79, '#9a9890');
        for (const a of [0.2, 0.62]) {
          S.box(a, 0.3, a + 0.3, 0.6, 0, m(2.4), '#5b6168', { top: '#7b8288', faces: { all: (w) => { w.rect(w.s0 + 0.02, w.s1 - 0.02, m(0.4), m(1.8), '#3b4148'); } } });
          S.box(a + 0.1, 0.62, a + 0.2, 0.7, 0, m(1.5), '#2b3036', { top: ins.running ? '!#5fd38a' : ins.on ? '!#f2c230' : LIT_OFF });
        }
        if (ins.on) person(S, 0.95, 0.7, 3);
      });
    } else {
      S.box(0.12, 0.18, 1.05, 0.82, 0, m(6), '#cfd3d6', { top: '#7b8288', faces: { all: hallFace } });
      S.cyl(0.36, 0.34, 0.05, m(6), m(15), '#9aa1a8', { top: '#3b4148' });
      S.cyl(0.62, 0.34, 0.05, m(6), m(15), '#9aa1a8', { top: '#3b4148' });
      S.box(0.6, 0.55, 0.95, 0.75, m(6), m(7.5), '#b0b7be');
    }
    for (const a of [1.22, 1.58]) {
      S.box(a, 0.2, a + 0.26, 0.48, 0, m(3.4), '#5b6168', { faces: { all: (w) => { for (let s = w.s0 + 0.03; s < w.s1; s += 0.05) w.rect(s, s + 0.012, m(0.5), m(3.2), '#3b4148'); } } });
      for (const d of [0.06, 0.13, 0.2]) S.box(a + d - 0.01, 0.3, a + d + 0.01, 0.32, m(3.4), m(5.2), '#d9d4c4');
    }
    S.box(1.25, 0.6, 1.85, 0.86, 0, m(3), '#e4e2dc', { top: ROOF, faces: { all: (w) => { w.windows(w.s0, w.s1, m(1), m(2.6), 2, 1, GLASS); w.rect(w.mid - 0.05, w.mid + 0.05, m(1.6), m(2.6), '#f2c230'); } } });
    S.fence([[0.04, 0.04], [1.96, 0.04], [1.96, 0.96], [0.04, 0.96], [0.04, 0.04]], { h: 2 });
    S.lamp(1.15, 0.9, 6);
  }

  // ---------- solar field: rows of panels tilted to the south (+b), an inverter, a fence ----------
  function solar(S, pal, v) {
    S.ground(0.04, 0.04, 3.96, 3.96, mix(pal.grass, pal.dryGrass, 0.35));
    S.ground(0.04, 1.9, 3.96, 2.1, '#b3ad9f');
    const rows = [0.22, 0.62, 1.02, 1.42, 2.2, 2.6, 3.0, 3.4];
    for (const b0 of rows) {
      S.box(0.22, b0 + 0.1, 3.78, b0 + 0.14, 0, m(1.2), '#9aa1a8', { top: '#b0b7be' });
      S.custom(0.2, b0, 3.8, b0 + 0.3, 0, m(2.8), (c) => {
        const q = (a, b, z) => S.P(a, b, z);
        for (let a = 0.4; a < 3.7; a += 0.6) Art.line(c, [q(a, b0 + 0.05, 0), q(a, b0 + 0.05, m(2.6))], 0.6, '#6b727a');
        Art.poly(c, [q(0.2, b0, m(2.8)), q(3.8, b0, m(2.8)), q(3.8, b0 + 0.28, m(0.9)), q(0.2, b0 + 0.28, m(0.9))], '#c9ced3');
        Art.poly(c, [q(0.23, b0 + 0.02, m(2.75)), q(3.77, b0 + 0.02, m(2.75)), q(3.77, b0 + 0.26, m(0.95)), q(0.23, b0 + 0.26, m(0.95))], '#2b3f73');
        for (let a = 0.23 + 0.22; a < 3.77; a += 0.22) Art.line(c, [q(a, b0 + 0.02, m(2.75)), q(a, b0 + 0.26, m(0.95))], 0.4, '#4e66a3');
        Art.line(c, [q(0.23, b0 + 0.14, m(1.85)), q(3.77, b0 + 0.14, m(1.85))], 0.4, '#4e66a3');
      }, { role: 'struct' });
    }
    S.box(3.55, 1.88, 3.85, 2.12, 0, m(2.8), '#e4e2dc', { top: ROOF, faces: { all: (w) => w.rect(w.mid - 0.04, w.mid + 0.04, m(1), m(2.2), '#f2c230') } });
    S.fence([[0.04, 0.04], [3.96, 0.04], [3.96, 3.96], [0.04, 3.96], [0.04, 0.04]], { h: 2 });
  }

  const BUILD = { towerS, towerL, fire, parking, parkingL, busStop, rail, bagHall, bagSystem, deice, snowDepot, fuel, cargo, hotel, offices, power, solar };

  function sceneOf(type, o) {
    o = o || {};
    const T = TYPES[type];
    if (!T) return null;
    const dir = T.oriented ? (o.dir || 0) & 3 : 0;
    // CONTRACT: the footprint comes from the type (contracts § 1); o.w / o.h are the same numbers, swapped at dir 1, 3
    const pal = o.palette || PALETTES.se;
    const S = Art.scene({ dir, W: T.w, H: T.h, stage: o.stage, night: o.night, variant: o.variant || 0, snow: o.snow, snowGround: pal.snowGround });
    S.dirt();
    BUILD[type](S, pal, (o.variant || 0) & 7, o.stage == null ? o : Object.assign({}, o, { open: false }));
    return S;
  }
  function draw(c, type, o) { const S = sceneOf(type, o); if (S) S.draw(c); }
  function height(type, o) { const S = sceneOf(type, o); return S ? S.height() : 0; }

  // the roofless view (o.inside: render/airport.js insideOf): the types that have an inside and where their crew walks
  // (segments [a0, b0, a1, b1] in the building's own frame at dir 0, drawn by render/traffic.js)
  const INSIDE = {
    towerS: [], towerL: [[0.3, 1.3, 1.7, 1.3]],
    fire: [[0.3, 1.62, 2.0, 1.62], [0.3, 0.5, 2.7, 0.5]], fuel: [[0.3, 0.45, 2.7, 0.45]],
    bagHall: [[0.73, 0.8, 0.73, 1.2], [1.27, 0.8, 1.27, 1.2]], bagSystem: [[0.71, 0.95, 0.71, 1.4], [1.23, 0.95, 1.23, 1.4], [1.75, 0.95, 1.75, 1.4], [2.27, 0.95, 2.27, 1.4]],
    cargo: [[0.6, 2.75, 5.2, 2.75]], snowDepot: [[0.5, 1.5, 1.4, 1.5]], power: [[0.2, 0.74, 0.95, 0.74]], rail: [], deice: [], busStop: []
  };
  function zones(type, o) {
    const T = TYPES[type], walks = INSIDE[type];
    if (!T || !walks) return null;
    const dir = T.oriented ? ((o && o.dir) || 0) & 3 : 0, W = T.w, H = T.h;
    const tr = (a, b) => (dir === 1 ? [H - b, a] : dir === 2 ? [W - a, H - b] : dir === 3 ? [b, W - a] : [a, b]);
    return { walks: walks.map(([a0, b0, a1, b1]) => [tr(a0, b0), tr(a1, b1)]) };
  }
  // a finished building with its roof off (o.open is set here; o.inside: what the sim shows inside)
  function interior(c, type, o) { draw(c, type, Object.assign({}, o, { open: true })); }
  const hasInterior = (type) => !!INSIDE[type];

  return { draw, interior, zones, hasInterior, height, TYPES };
})();
