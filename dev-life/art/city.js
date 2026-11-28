'use strict';

// Dev Life — art/city.js: the city in the window by era, season, weather and the hour (spec/screens.md › Look and
// style, spec/timeline.md): a medium European city seen across a street from a third floor — three rows of blocks
// (the far ones hazy), the street with its pavement, lamps, trees, cars and people. It changes over the years as
// one city: in 2010 low plastered blocks with TV aerials and dishes, two cranes, a few boxy cars and orange sodium
// lamps; a glass office tower rises 2012–2015; white LED lamps from 2016, e-scooters from 2018; in spring 2020 the
// street is empty (the pandemic: more windows lit, a rainbow in a window) while cranes put up new blocks; solar
// panels spread over the roofs and chargers stand by the kerb from 2023; from 2028 the invented future, gentle and
// hopeful: a timber block, green roofs and planted towers, a tram with its wire, bike lanes, small delivery drones,
// fewer and rounder cars, more trees. Lit windows at night (homes warm, offices cool, by the hour), snow on the
// roofs in winter, the street trees by the season, rain on a wet street, haze in bad weather. Deterministic: the
// plan of the city comes from the seed (Rng.stream), the cars and the drones from the seed and the hour, so a
// frame is the same every time. Drawn in "window units": the rect's height is 1.28 (the dorm window's height in
// metres, so at the scene's scale one unit is one metre of window), a wider rect shows more of the same street.
// Used by render/scene.js (behind the window's glass: the scene draws the sky, the tree and the rain itself) and
// tools/art-sheet.js. Owner: session 3 · track D (art: places and parts). Contract: spec/contracts.md › Drawing.
//
//   CityArt.draw(ctx, rect, { year, hourF, season, weather, seed, t, sky })   rect = { x, y, w, h } in px
//     year (may be fractional: 2013.5 shows the tower half built) · hourF 0..24 · season · weather 'clear' |
//     'cloudy' | 'rain' | 'snow' · seed (the city's plan) · t (real seconds: the cars, the tram and the drones move;
//     without it the street stands still) · sky: true also draws the sky, the sun or the moon, clouds and the rain
//     or snow (for a view with no scene behind it: the sheet, the start screen)
//
// CONTRACT: § 13 gives { year, hourF, season, weather, seed }; t and sky are additions (render/scene.js may pass
// t to animate the street). Nothing is cached between frames but the city's plan per seed; the drawing is a few
// hundred filled shapes batched into paths.

const CityArt = (() => {
  const PI = Math.PI, TAU = PI * 2;
  const mix = Palette.mix, rgba = Palette.rgba, shade = Palette.shade;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- visual constants ----------
  const UNIT = 1.28;          // the rect's height in units
  const SPAN = 9;             // how far the plan runs to the right, in units
  const STREET = 0.12;        // the street's band at the bottom: the road and the far pavement
  const WALK = 0.035;         // the pavement's depth on screen
  const FACADES = ['#d9b382', '#b5674f', '#e3d3b4', '#a9a59c', '#9fb39a', '#d6a79a', '#c9b79c', '#8e9bab', '#e0c7a0'];
  const ROWS = {
    far:  { base: STREET + 0.05, w: [0.12, 0.26], h: [0.36, 0.62], storey: 0.042, haze: 0.42 },
    mid:  { base: STREET + 0.025, w: [0.16, 0.32], h: [0.32, 0.5], storey: 0.05, haze: 0.22 },
    near: { base: STREET, w: [0.22, 0.42], h: [0.24, 0.4], storey: 0.06, haze: 0.05 }
  };
  const NIGHT = { far: '#1d2645', mid: '#161d36', near: '#11162b' };
  const ROAD = '#5d606a', WALKC = '#b9b3a7', CRANE = '#e3a83c';
  const CAR_COLS = {
    2010: ['#b5674f', '#5f7fa8', '#c8c2b6', '#3a3e46', '#7a8a5a', '#c79a4a', '#8a3f3f'],
    2020: ['#e9e6df', '#3a3e46', '#8e949c', '#5f7fa8', '#b5674f', '#2c2f36'],
    2030: ['#ece9e2', '#9fc8bc', '#e9d2a8', '#b9c6d6', '#d8d5ce']
  };
  const PEOPLE = ['#5f7fa8', '#6b9a7a', '#b5674f', '#8a72a8', '#c79a4a', '#4f8a96', '#9a5a6a', '#3d4a63'];

  // a quick stable 0..1 from three integers (a window, a car): no generator needed per window
  function h3(a, b, c) {
    let x = (a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(c + 7, 0x85EBCA77)) >>> 0;
    x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D) >>> 0; x ^= x >>> 12; x = Math.imul(x, 0x297A2D39) >>> 0; x ^= x >>> 15;
    return (x >>> 0) / 4294967296;
  }
  function mul(a, b) {
    const p = Palette.rgb(a), q = Palette.rgb(b);
    return '#' + [0, 1, 2].map((i) => { const v = Math.round(p[i] * q[i] / 255); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }

  // ---------- the city's plan: by seed, the same city through the years ----------
  const plans = new Map();
  function planOf(seed) {
    let P = plans.get(seed);
    if (P) return P;
    const r = Rng.stream(Rng.hash('city-plan', seed));
    P = { rows: {}, projects: [], trees: [], lamps: [], seed: Rng.hash('city', seed) };
    for (const name of ['far', 'mid', 'near']) {
      const R = ROWS[name], list = [];
      let x = -0.3 + r.float() * 0.1;
      while (x < SPAN) {
        const w = r.range(R.w[0], R.w[1]);
        if (name === 'near' && r.chance(0.13)) {           // a little square with trees between the blocks
          const gw = w * 0.75;
          for (let i = 0; i < 2; i++) P.trees.push({ x: x + gw * (0.3 + i * 0.4), y: STREET + 0.006, s: r.range(0.9, 1.2), from: 0 });
          x += gw; continue;
        }
        list.push(oldBlock(r, x, w, R, name));
        x += w + (name === 'near' ? r.range(0, 0.015) : r.range(-0.04, 0.005));
      }
      P.rows[name] = list;
    }
    // the era's projects: first in the window's own width (0..1.16), then repeated along a wider view
    const BASE = [
      { row: 'mid', x: 0.04, w: 0.26, h: 0.44, kind: 'block', from: 2009, to: 2011.6 },
      { row: 'far', x: 0.82, w: 0.2, h: 0.5, kind: 'block', from: 2009.3, to: 2011.3 },
      { row: 'far', x: 0.4, w: 0.16, h: 0.98, kind: 'glass', from: 2012, to: 2015 },
      { row: 'mid', x: 0.62, w: 0.22, h: 0.62, kind: 'glass', from: 2018.8, to: 2021.4 },
      { row: 'far', x: 0.98, w: 0.18, h: 0.6, kind: 'block', from: 2019.5, to: 2021.5 },
      { row: 'near', x: 0.52, w: 0.3, h: 0.4, kind: 'timber', from: 2027, to: 2029 },
      { row: 'far', x: 0.14, w: 0.16, h: 0.94, kind: 'green', from: 2029, to: 2032 },
      { row: 'mid', x: 0.3, w: 0.2, h: 0.56, kind: 'green', from: 2034, to: 2036.5 }
    ];
    for (let n = 0; n < 5; n++) {
      for (const b of BASE) {
        const dy = n ? r.int(-1, 1) : 0;
        P.projects.push(Object.assign({}, b, { x: b.x + n * 1.85, from: b.from + dy, to: b.to + dy, id: r.int(1, 1e9) }));
      }
    }
    // carve each project's lot out of its row: the old blocks there stand until the project starts
    for (const p of P.projects) {
      const list = P.rows[p.row], keep = [];
      for (const b of list) {
        const x1 = b.x + b.w, p1 = p.x + p.w;
        if (x1 <= p.x || b.x >= p1) { keep.push(b); continue; }
        if (b.x < p.x) keep.push(Object.assign({}, b, { w: p.x - b.x }));
        if (x1 > p1) keep.push(Object.assign({}, b, { x: p1, w: x1 - p1, id: b.id + 1 }));
      }
      keep.push(Object.assign(oldBlock(r, p.x, p.w, ROWS[p.row], p.row), { until: p.from, h: p.row === 'far' ? r.range(0.36, 0.5) : r.range(0.26, 0.4) }));
      keep.sort((a, b) => a.x - b.x);
      P.rows[p.row] = keep;
    }
    // the street's trees (more are planted in the greener years) and lamps
    for (let x = r.range(0.05, 0.2); x < SPAN; x += r.range(0.32, 0.55)) P.trees.push({ x, y: STREET - 0.006, s: r.range(0.85, 1.1), from: 0 });
    for (let x = r.range(0.2, 0.35); x < SPAN; x += r.range(0.45, 0.6)) P.trees.push({ x, y: STREET - 0.004, s: r.range(0.8, 1), from: 2027 + r.int(0, 6) });
    for (let x = 0.12 + r.float() * 0.1; x < SPAN; x += 0.44) P.lamps.push({ x });
    P.trees.sort((a, b) => b.y - a.y);
    plans.set(seed, P);
    if (plans.size > 16) plans.delete(plans.keys().next().value);
    return P;
  }
  function oldBlock(r, x, w, R, row) {
    return { x, w, h: r.range(R.h[0], R.h[1]), col: r.pick(FACADES), roof: r.pick(['flat', 'flat', 'flat', 'pitched', 'pitched', 'step']),
      storey: R.storey * r.range(0.92, 1.08), id: r.int(1, 1e9), aerial: r.chance(0.55), dish: r.chance(0.35), ac: r.chance(0.3),
      solarAt: 2023 + Math.floor(r.float() * 15), greenAt: 2029 + Math.floor(r.float() * 13), ivyAt: 2031 + Math.floor(r.float() * 12),
      renovAt: 2026 + Math.floor(r.float() * 14), row };
  }

  // ---------- light and air: one colour toned by the hour, the haze of its row and the weather ----------
  function makeTone(S) {
    const pal = S.pal, memo = {};
    const haze = mix(pal.skyLow, '#a9afb8', S.grey * 0.7);
    return (col, row) => {
      const key = col + row;
      if (memo[key]) return memo[key];
      const R = ROWS[row] || ROWS.near;
      let c = mix(col, mul(col, pal.light), 0.55 + 0.45 * pal.night);
      c = mix(c, haze, clamp(R.haze * (1 - pal.night * 0.5) + S.grey * (row === 'far' ? 0.38 : row === 'mid' ? 0.22 : 0.08), 0, 0.85));
      c = mix(c, NIGHT[row] || NIGHT.near, pal.night * 0.45);
      memo[key] = c;
      return c;
    };
  }
  // how many windows are lit at this hour (homes and offices), and how bright the lit ones read
  function litShare(h, office, S) {
    let v;
    if (office) v = h >= 7 && h < 18 ? 0.8 : h >= 18 && h < 20 ? 0.4 : h >= 20 && h < 22 ? 0.12 : 0.04;
    else v = h < 1 ? 0.22 : h < 5 ? 0.06 : h < 6 ? 0.14 : h < 8 ? 0.32 : h < 16 ? 0.08 : h < 18 ? 0.25 : h < 23 ? 0.5 : 0.32;
    if (S.pandemic) v = office ? v * 0.2 : Math.min(0.85, v * 1.4 + 0.05);
    return v;
  }

  // ---------- the buildings ----------
  function rect(g, x, y, w, h) { g.rect(x, y, w, h); }
  function windows(S, b, row, x0, w, y0, y1, o) {
    const g = S.ctx, k = S.k, pal = S.pal;
    const st = b.storey, n = Math.max(1, Math.floor(w / (st * (o.wide ? 1.3 : 0.95))));
    const cw = w / n, ww = cw * (o.wide ? 0.7 : 0.46), wh = st * (o.tall ? 0.66 : 0.5);
    const floors = Math.floor((y1 - y0) / st);
    if (floors < 1 || ww * k < 0.8) return;
    const share = litShare(S.h, o.office, S);
    const dark = new Path2D(), lit = new Path2D(), lit2 = new Path2D();
    let any = 0, anyLit = 0;
    for (let j = 0; j < floors; j++) {
      const wy = y0 + j * st + st * 0.28;
      if (wy + wh > y1) break;
      const floorLit = o.office && h3(b.id, j, 99) < share;
      for (let i = 0; i < n; i++) {
        const wx = x0 + i * cw + (cw - ww) / 2;
        const px = S.X(wx), py = S.Y(wy + wh), pw = Math.max(1, ww * k), ph = Math.max(1, wh * k);
        const on = o.office ? floorLit && h3(b.id, i, j) < 0.9 : h3(b.id, i, j) < share;
        if (on && pal.night > 0.15) { (h3(b.id, j, i + 50) < 0.22 ? lit2 : lit).rect(px, py, pw, ph); anyLit++; }
        else { dark.rect(px, py, pw, ph); any++; }
      }
    }
    if (any) { g.fillStyle = S.tone(o.glass || '#4f5d72', row); g.fill(dark); }
    if (anyLit) {
      const a = clamp((pal.night - 0.15) / 0.5, 0, 1);
      g.fillStyle = rgba(o.office ? '#e4f0ff' : '#ffd28c', 0.35 + 0.6 * a); g.fill(lit);
      g.fillStyle = rgba(o.office ? '#c9dcf5' : '#ffb870', 0.35 + 0.6 * a); g.fill(lit2);
    }
    // spring 2020: a child's rainbow in a few windows
    if (S.pandemic && row === 'near' && pal.night < 0.5 && h3(b.id, 7, 7) < 0.5) {
      const i = Math.floor(h3(b.id, 1, 2) * n), j = Math.floor(h3(b.id, 3, 4) * Math.max(1, floors - 1));
      const cx = S.X(x0 + i * cw + cw / 2), cy = S.Y(y0 + j * st + st * 0.3), r = ww * k * 0.42;
      ['#e7876f', '#f3c26b', '#9cc77a', '#7fb0e2'].forEach((c, q) => { g.strokeStyle = c; g.lineWidth = Math.max(0.6, r * 0.16); g.beginPath(); g.arc(cx, cy, r * (1 - q * 0.2), PI, TAU); g.stroke(); });
    }
  }
  function roofThings(S, b, row, top) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, y = S.year;
    const x0 = b.x, w = b.w, lw = Math.max(0.7, 0.004 * k);
    const ink = S.tone('#4b5058', row);
    if (b.roof === 'flat' && y >= b.greenAt) {                   // a green roof with a few bushes
      const c = S.tone(S.season === 'winter' ? '#8a9a78' : S.season === 'autumn' ? '#9aa060' : '#6f9e5c', row);
      g.fillStyle = c; g.fillRect(X(x0 + w * 0.06), Y(top + 0.012), w * 0.88 * k, 0.012 * k);
      for (let i = 0; i < 3; i++) { const bx = x0 + w * (0.2 + i * 0.3); g.beginPath(); g.arc(X(bx), Y(top + 0.016), 0.014 * k, 0, TAU); g.fill(); }
    } else if (b.roof === 'flat' && y >= b.solarAt) {            // solar panels, tilted to the sun
      g.fillStyle = S.tone('#2f4a78', row);
      const n = Math.max(1, Math.floor(w / 0.05));
      for (let i = 0; i < n; i++) { const px = x0 + w * 0.08 + i * (w * 0.84 / n); g.beginPath(); g.moveTo(X(px), Y(top)); g.lineTo(X(px + w * 0.84 / n * 0.8), Y(top)); g.lineTo(X(px + w * 0.84 / n * 0.6), Y(top + 0.016)); g.lineTo(X(px + w * 0.84 / n * 0.1), Y(top + 0.016)); g.fill(); }
      if (S.pal.sun > 0.3) { g.fillStyle = rgba('#cfe6ff', 0.25); g.fillRect(X(x0 + w * 0.1), Y(top + 0.012), w * 0.3 * k, 0.003 * k); }
    }
    if (b.ac && b.roof === 'flat' && y < b.greenAt) { g.fillStyle = S.tone('#9aa1aa', row); g.fillRect(X(x0 + w * 0.7), Y(top + 0.02), 0.03 * k, 0.02 * k); }
    if (b.aerial && y < 2017) {                                   // a TV aerial
      g.strokeStyle = ink; g.lineWidth = lw; const ax = X(x0 + w * 0.3);
      g.beginPath(); g.moveTo(ax, Y(top)); g.lineTo(ax, Y(top + 0.05)); g.moveTo(ax - 0.02 * k, Y(top + 0.04)); g.lineTo(ax + 0.02 * k, Y(top + 0.04)); g.moveTo(ax - 0.014 * k, Y(top + 0.05)); g.lineTo(ax + 0.014 * k, Y(top + 0.05)); g.stroke();
    }
    if (b.dish && y < 2023) { g.fillStyle = S.tone('#d8d5ce', row); g.beginPath(); g.ellipse(X(x0 + w * 0.6), Y(top - 0.03), 0.009 * k, 0.012 * k, -0.4, 0, TAU); g.fill(); }
  }
  function snowCap(S, x, w, top, row, pitched) {
    if (!S.snowRoofs) return;
    const g = S.ctx, k = S.k;
    g.fillStyle = S.tone('#f2f4f8', row);
    if (pitched) return;
    g.beginPath(); g.moveTo(S.X(x - 0.003), S.Y(top)); g.lineTo(S.X(x - 0.003), S.Y(top + 0.008)); g.quadraticCurveTo(S.X(x + w / 2), S.Y(top + 0.014), S.X(x + w + 0.003), S.Y(top + 0.008)); g.lineTo(S.X(x + w + 0.003), S.Y(top)); g.fill();
    void k;
  }
  function oldBuilding(S, b, row, base) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y;
    const renov = S.year >= b.renovAt && b.col !== '#e3d3b4';
    const col = renov ? mix(b.col, '#efe8da', 0.35) : b.col;
    const top = base + b.h;
    g.fillStyle = S.tone(col, row); g.fillRect(X(b.x), Y(top), b.w * k + 0.5, (b.h + 0.06) * k);
    g.fillStyle = S.tone(shade(col, -0.12), row); g.fillRect(X(b.x + b.w * 0.86), Y(top), b.w * 0.14 * k + 0.5, (b.h + 0.06) * k);
    // a shop's front on the ground floor of the near blocks (a lit window at night)
    if (row === 'near') { g.fillStyle = S.tone(shade(col, -0.3), row); g.fillRect(X(b.x + b.w * 0.1), Y(base + b.storey * 0.8), b.w * 0.8 * k, b.storey * 0.8 * k); if (S.pal.night > 0.3 && h3(b.id, 5, 5) < 0.5 && S.h > 7 && S.h < 22) { g.fillStyle = rgba('#ffe0a8', 0.6 * S.pal.night); g.fillRect(X(b.x + b.w * 0.12), Y(base + b.storey * 0.75), b.w * 0.76 * k, b.storey * 0.7 * k); } }
    windows(S, b, row, b.x + b.w * 0.04, b.w * 0.82, base + (row === 'near' ? b.storey : 0.01), top - 0.01, {});
    if (S.year >= b.ivyAt && row !== 'far') { g.fillStyle = S.tone(S.season === 'autumn' ? '#b5674f' : S.season === 'winter' ? '#7a6a5a' : '#5f9a58', row); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(X(b.x + b.w * 0.05 + h3(b.id, i, 1) * 0.04), Y(base + h3(b.id, i, 2) * b.h * 0.7), 0.012 * k, 0, TAU); g.fill(); } }
    if (b.roof === 'pitched') {
      g.fillStyle = S.snowRoofs ? S.tone('#eef1f5', row) : S.tone('#7a5a4a', row);
      g.beginPath(); g.moveTo(X(b.x - 0.006), Y(top)); g.lineTo(X(b.x + b.w * 0.18), Y(top + 0.06)); g.lineTo(X(b.x + b.w * 0.82), Y(top + 0.06)); g.lineTo(X(b.x + b.w + 0.006), Y(top)); g.fill();
      g.fillStyle = S.tone('#8a6a5a', row); g.fillRect(X(b.x + b.w * 0.66), Y(top + 0.08), 0.016 * k, 0.03 * k);
    } else if (b.roof === 'step') {
      g.fillStyle = S.tone(shade(col, -0.05), row); g.fillRect(X(b.x + b.w * 0.25), Y(top + 0.04), b.w * 0.5 * k, 0.04 * k);
      snowCap(S, b.x + b.w * 0.25, b.w * 0.5, top + 0.04, row);
    } else { g.fillStyle = S.tone(shade(col, -0.18), row); g.fillRect(X(b.x - 0.004), Y(top + 0.008), (b.w + 0.008) * k, 0.008 * k); }
    snowCap(S, b.x, b.w, top + (b.roof === 'flat' ? 0.008 : 0), row, b.roof === 'pitched');
    roofThings(S, b, row, top + (b.roof === 'step' ? 0 : 0.008));
  }
  // a project: built, or under construction (a concrete skeleton growing, the facade following it)
  function project(S, p, base) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, row = p.row;
    const prog = clamp((S.year - p.from) / (p.to - p.from), 0, 1);
    const done = prog >= 1;
    const builtH = done ? p.h : p.h * clamp(prog * 1.25, 0.05, 1);
    const facadeH = done ? p.h : builtH * clamp((prog - 0.35) / 0.65, 0, 1);
    const top = base + builtH;
    const b = { id: p.id, x: p.x, w: p.w, storey: p.kind === 'glass' ? 0.04 : ROWS[row].storey, roof: 'flat', greenAt: 9999, solarAt: p.kind === 'block' ? 2024 : 9999 };
    if (!done) {                                              // the skeleton: slabs and columns
      g.fillStyle = S.tone('#b9b4aa', row);
      for (let y = base; y < top; y += b.storey) g.fillRect(X(p.x), Y(y + 0.006), p.w * k, Math.max(1, 0.006 * k));
      for (const f of [0.02, 0.5, 0.96]) g.fillRect(X(p.x + p.w * f - 0.004), Y(top), Math.max(1, 0.008 * k), builtH * k);
      g.fillStyle = S.tone('#8a8f96', row); g.fillRect(X(p.x + p.w * 0.4), Y(top + 0.03), p.w * 0.2 * k, (builtH + 0.03) * k);   // the core
    }
    if (facadeH > 0.01) {
      const ft = base + facadeH;
      if (p.kind === 'glass') {
        const gl = g.createLinearGradient(X(p.x), 0, X(p.x + p.w), 0);
        gl.addColorStop(0, S.tone(mix('#8fb4cf', S.pal.sky, 0.35), row)); gl.addColorStop(0.55, S.tone(mix('#6f93b0', S.pal.skyLow, 0.3), row)); gl.addColorStop(1, S.tone('#4f6f8a', row));
        g.fillStyle = gl; g.fillRect(X(p.x), Y(ft), p.w * k, facadeH * k);
        windows(S, b, row, p.x + p.w * 0.02, p.w * 0.96, base + 0.01, ft - 0.005, { office: true, wide: true, tall: true, glass: '#5c7c98' });
        g.strokeStyle = S.tone('#9fb6c8', row); g.lineWidth = Math.max(0.6, 0.002 * k);
        g.beginPath(); for (let i = 1; i < 6; i++) { const lx = X(p.x + p.w * i / 6); g.moveTo(lx, Y(ft)); g.lineTo(lx, Y(base)); } g.stroke();
        if (S.pal.sun > 0.2) { g.fillStyle = rgba('#ffffff', 0.12 * S.pal.sun); g.beginPath(); g.moveTo(X(p.x), Y(ft - facadeH * 0.1)); g.lineTo(X(p.x + p.w * 0.35), Y(ft)); g.lineTo(X(p.x + p.w * 0.55), Y(ft)); g.lineTo(X(p.x), Y(ft - facadeH * 0.45)); g.fill(); }
        if (done) { g.fillStyle = S.tone('#3d4a5a', row); g.fillRect(X(p.x + p.w * 0.15), Y(ft + 0.025), p.w * 0.7 * k, 0.025 * k); snowCap(S, p.x + p.w * 0.15, p.w * 0.7, ft + 0.025, row); }
      } else if (p.kind === 'green') {
        g.fillStyle = S.tone('#ddd6c8', row); g.fillRect(X(p.x), Y(ft), p.w * k, facadeH * k);
        windows(S, b, row, p.x + p.w * 0.04, p.w * 0.92, base + 0.01, ft - 0.01, { wide: true, glass: '#5a6a72' });
        const leaf = S.tone(S.season === 'winter' ? '#7d8f6e' : S.season === 'autumn' ? '#b98a4a' : '#5f9a58', row), leaf2 = S.tone(S.season === 'autumn' ? '#d9a04f' : '#7fb46a', row);
        for (let y = base + b.storey; y < ft; y += b.storey) {
          g.fillStyle = S.tone('#b48555', row); g.fillRect(X(p.x - 0.005), Y(y), (p.w + 0.01) * k, Math.max(1, 0.006 * k));
          for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? leaf : leaf2; g.beginPath(); g.arc(X(p.x + p.w * (0.08 + i * 0.21) + (h3(p.id, i, y * 100 | 0) - 0.5) * 0.02), Y(y + 0.008), (0.008 + h3(p.id, i, 3) * 0.008) * k, 0, TAU); g.fill(); }
        }
        if (done) { g.fillStyle = leaf; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X(p.x + p.w * (0.15 + i * 0.23)), Y(ft + 0.018), 0.02 * k, 0, TAU); g.fill(); } }
      } else if (p.kind === 'timber') {
        g.fillStyle = S.tone('#c99a6a', row); g.fillRect(X(p.x), Y(ft), p.w * k, facadeH * k);
        g.strokeStyle = S.tone('#a87a4e', row); g.lineWidth = Math.max(0.6, 0.002 * k);
        g.beginPath(); for (let i = 1; i < 14; i++) { const lx = X(p.x + p.w * i / 14); g.moveTo(lx, Y(ft)); g.lineTo(lx, Y(base)); } g.stroke();
        windows(S, b, row, p.x + p.w * 0.04, p.w * 0.92, base + b.storey, ft - 0.01, { wide: true, tall: true, glass: '#4f5d6a' });
        g.fillStyle = S.tone('#8a6a4a', row); g.fillRect(X(p.x + p.w * 0.1), Y(base + b.storey * 0.8), p.w * 0.8 * k, b.storey * 0.8 * k);
        if (done) { g.fillStyle = S.tone(S.season === 'winter' ? '#8a9a78' : '#6f9e5c', row); g.fillRect(X(p.x), Y(ft + 0.012), p.w * k, 0.012 * k); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(X(p.x + p.w * (0.2 + i * 0.3)), Y(ft + 0.02), 0.018 * k, 0, TAU); g.fill(); } }
      } else {                                                 // a white 2010s block with coloured balconies
        g.fillStyle = S.tone('#e6e2da', row); g.fillRect(X(p.x), Y(ft), p.w * k, facadeH * k);
        g.fillStyle = S.tone(shade('#e6e2da', -0.1), row); g.fillRect(X(p.x + p.w * 0.88), Y(ft), p.w * 0.12 * k, facadeH * k);
        windows(S, b, row, p.x + p.w * 0.04, p.w * 0.84, base + 0.01, ft - 0.01, {});
        const acc = ['#c8644f', '#5f9a8a', '#e0b04a'][p.id % 3];
        g.fillStyle = S.tone(acc, row);
        for (let y = base + b.storey; y < ft - 0.01; y += b.storey) for (let i = 0; i < 3; i++) g.fillRect(X(p.x + p.w * (0.08 + i * 0.3)), Y(y + 0.012), p.w * 0.16 * k, 0.012 * k);
        if (done) { b.x = p.x; b.w = p.w; b.solarAt = 2024; b.roof = 'flat'; snowCap(S, p.x, p.w, ft, row); roofThings(S, Object.assign({ aerial: false, dish: false, ac: true, greenAt: 2033, solarAt: 2024 }, b), row, ft); }
      }
    }
    if (!done) crane(S, p, base, row);
    if (done && p.kind === 'glass' && p.h > 0.8 && S.pal.night > 0.3) { g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(X(p.x + p.w / 2), Y(base + p.h + 0.03), Math.max(1.2, 0.006 * k), 0, TAU); g.fill(); }
  }
  // a tower crane beside its building: the mast, the jib over the building, the counterweight, the hook
  function crane(S, p, base, row) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y;
    const right = p.x + p.w + 0.03 < 1.12 || p.x > 1.2;
    const mx = right ? p.x + p.w + 0.03 : p.x - 0.03;
    const topY = base + p.h + 0.14, jib = Math.min(0.42, p.w + 0.12), dir = right ? -1 : 1;
    const col = S.tone(CRANE, row), lw = Math.max(1, 0.006 * k);
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(X(mx - 0.006), Y(base - 0.05)); g.lineTo(X(mx - 0.006), Y(topY)); g.moveTo(X(mx + 0.006), Y(base - 0.05)); g.lineTo(X(mx + 0.006), Y(topY)); g.stroke();
    if (0.012 * k > 3) { g.lineWidth = Math.max(0.5, lw * 0.4); g.beginPath(); for (let y = base; y < topY - 0.02; y += 0.024) { g.moveTo(X(mx - 0.006), Y(y)); g.lineTo(X(mx + 0.006), Y(y + 0.012)); g.lineTo(X(mx - 0.006), Y(y + 0.024)); } g.stroke(); }
    g.lineWidth = lw;
    g.beginPath(); g.moveTo(X(mx - dir * 0.1), Y(topY)); g.lineTo(X(mx + dir * jib), Y(topY)); g.moveTo(X(mx), Y(topY + 0.035)); g.lineTo(X(mx + dir * jib * 0.7), Y(topY)); g.moveTo(X(mx), Y(topY + 0.035)); g.lineTo(X(mx - dir * 0.09), Y(topY)); g.stroke();
    g.fillStyle = S.tone('#8a8f96', row); g.fillRect(X(mx - dir * 0.1) - (dir > 0 ? 0 : 0.04 * k), Y(topY - 0.004), 0.04 * k, 0.022 * k);
    g.fillStyle = col; g.fillRect(X(mx) - 0.008 * k, Y(topY - 0.002), 0.016 * k, 0.016 * k);
    const hx = X(mx + dir * jib * 0.6), hy = Y(base + p.h * clamp((S.year - p.from) / (p.to - p.from) * 1.25, 0.1, 1) + 0.04);
    g.strokeStyle = S.tone('#4b5058', row); g.lineWidth = Math.max(0.5, lw * 0.4); g.beginPath(); g.moveTo(hx, Y(topY)); g.lineTo(hx, hy); g.stroke();
    g.fillStyle = S.tone('#c8644f', row); g.fillRect(hx - 0.01 * k, hy, 0.02 * k, 0.012 * k);
    S.lights.push({ x: X(mx), y: Y(topY + 0.04), c: '#ff5a4a', r: 0.006 });
  }
  function drawRow(S, row) {
    const P = S.P, base = ROWS[row].base, x1 = S.span + 0.05;
    for (const b of P.rows[row]) {
      if (b.x > x1 || b.x + b.w < -0.05) continue;
      if (b.until != null && S.year >= b.until) continue;
      oldBuilding(S, b, row, base);
    }
    for (const p of P.projects) {
      if (p.row !== row || p.x > x1 || p.x + p.w < -0.05 || S.year < p.from) continue;
      project(S, p, base);
    }
  }

  // ---------- the street ----------
  function person(S, x, y, col, umbrella) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y;
    g.strokeStyle = S.tone('#2f3646', 'near'); g.lineWidth = Math.max(0.8, 0.006 * k);
    g.beginPath(); g.moveTo(X(x - 0.003), Y(y)); g.lineTo(X(x - 0.002), Y(y + 0.016)); g.moveTo(X(x + 0.003), Y(y)); g.lineTo(X(x + 0.002), Y(y + 0.016)); g.stroke();
    g.fillStyle = S.tone(col, 'near'); g.fillRect(X(x - 0.006), Y(y + 0.034), 0.012 * k, 0.019 * k);
    g.fillStyle = S.tone('#e3bea3', 'near'); g.beginPath(); g.arc(X(x), Y(y + 0.04), 0.0055 * k, 0, TAU); g.fill();
    if (umbrella) { g.fillStyle = S.tone(col === PEOPLE[0] ? '#c8644f' : '#2f3646', 'near'); g.beginPath(); g.arc(X(x), Y(y + 0.05), 0.016 * k, PI, TAU); g.fill(); }
  }
  function car(S, c, x, laneY) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, era = c.era, dir = c.dir;
    const L = era === 2030 ? 0.075 : 0.095, body = S.tone(c.col, 'near');
    const x0 = x - L / 2;
    g.fillStyle = body;
    if (era === 2010) {
      g.fillRect(X(x0), Y(laneY + 0.02), L * k, 0.014 * k);
      g.beginPath(); g.moveTo(X(x0 + L * 0.2), Y(laneY + 0.02)); g.lineTo(X(x0 + L * 0.3), Y(laneY + 0.033)); g.lineTo(X(x0 + L * 0.72), Y(laneY + 0.033)); g.lineTo(X(x0 + L * 0.82), Y(laneY + 0.02)); g.fill();
      g.fillStyle = S.tone('#9fb4c8', 'near'); g.fillRect(X(x0 + L * 0.32), Y(laneY + 0.03), L * 0.38 * k, 0.008 * k);
    } else if (era === 2020) {
      g.beginPath(); g.moveTo(X(x0), Y(laneY + 0.006)); g.lineTo(X(x0), Y(laneY + 0.018)); g.quadraticCurveTo(X(x0 + L * 0.2), Y(laneY + 0.022), X(x0 + L * 0.32), Y(laneY + 0.034)); g.lineTo(X(x0 + L * 0.7), Y(laneY + 0.034)); g.quadraticCurveTo(X(x0 + L * 0.9), Y(laneY + 0.024), X(x0 + L), Y(laneY + 0.018)); g.lineTo(X(x0 + L), Y(laneY + 0.006)); g.closePath(); g.fill();
      g.fillStyle = S.tone('#6f8aa6', 'near'); g.fillRect(X(x0 + L * 0.36), Y(laneY + 0.03), L * 0.3 * k, 0.007 * k);
    } else {
      g.beginPath(); g.ellipse(X(x), Y(laneY + 0.018), L / 2 * k, 0.016 * k, 0, 0, TAU); g.fill();
      g.fillStyle = S.tone('#5f7a90', 'near'); g.beginPath(); g.ellipse(X(x), Y(laneY + 0.022), L * 0.34 * k, 0.007 * k, 0, 0, TAU); g.fill();
    }
    if (S.snowGround && c.parked) { g.fillStyle = S.tone('#f2f4f8', 'near'); g.fillRect(X(x0 + L * 0.25), Y(laneY + 0.036), L * 0.5 * k, 0.004 * k); }
    g.fillStyle = S.tone('#25272c', 'near');
    for (const f of [0.2, 0.8]) { g.beginPath(); g.arc(X(x0 + L * f), Y(laneY + 0.006), 0.0075 * k, 0, TAU); g.fill(); }
    if (S.pal.night > 0.3 && !c.parked) {
      const fx = X(dir > 0 ? x0 + L : x0), bx = X(dir > 0 ? x0 : x0 + L);
      S.lights.push({ x: fx, y: Y(laneY + 0.016), c: '#fff3d6', r: 0.03, beam: dir });
      S.lights.push({ x: bx, y: Y(laneY + 0.016), c: '#ff5a4a', r: 0.01 });
    }
  }
  function tree(S, tr) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, s = tr.s;
    const x = tr.x, y = tr.y;
    g.strokeStyle = S.tone('#6b5040', 'near'); g.lineWidth = Math.max(1, 0.008 * k * s); g.lineCap = 'round';
    g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + 0.07 * s)); g.stroke();
    const leaves = { spring: ['#9cc77a', '#b5d68c'], summer: ['#5f9a58', '#4e8a4c'], autumn: ['#d98c3f', '#c8643a'] }[S.season];
    if (!leaves) {
      g.lineWidth = Math.max(0.6, 0.003 * k * s);
      g.beginPath(); for (const [dx, dy] of [[-0.03, 0.11], [0.03, 0.12], [0, 0.13], [-0.02, 0.09], [0.025, 0.095]]) { g.moveTo(X(x), Y(y + 0.06 * s)); g.lineTo(X(x + dx * s), Y(y + dy * s)); } g.stroke();
      if (S.snowRoofs) { g.fillStyle = S.tone('#f2f4f8', 'near'); g.beginPath(); g.arc(X(x), Y(y + 0.1 * s), 0.008 * k, 0, TAU); g.fill(); }
      return;
    }
    for (let i = 0; i < 5; i++) {
      g.fillStyle = S.tone(i < 2 ? shade(leaves[1], -0.15) : leaves[i % 2], 'near');
      g.beginPath(); g.arc(X(x + (h3(S.P.seed, x * 1000 | 0, i) - 0.5) * 0.05 * s), Y(y + (0.09 + h3(S.P.seed, i, x * 1000 | 0) * 0.04) * s), (0.026 + h3(i, x * 999 | 0, 3) * 0.012) * s * k, 0, TAU); g.fill();
    }
    if (S.season === 'spring') { g.fillStyle = S.tone('#f3c6d0', 'near'); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X(x + (h3(i, 9, x * 1000 | 0) - 0.5) * 0.06 * s), Y(y + (0.09 + h3(9, i, x * 1000 | 0) * 0.05) * s), 0.005 * k, 0, TAU); g.fill(); } }
  }
  function lamp(S, x, y) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, yr = S.year;
    const col = S.tone(yr >= 2028 ? '#b9b4aa' : '#4b5058', 'near'), lw = Math.max(1, 0.005 * k);
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
    const top = y + 0.16;
    g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(top));
    if (yr < 2016) { g.quadraticCurveTo(X(x), Y(top + 0.02), X(x + 0.03), Y(top + 0.015)); }
    else if (yr < 2028) g.lineTo(X(x + 0.03), Y(top));
    g.stroke();
    const hx = yr < 2028 ? x + 0.03 : x, hy = yr < 2028 ? top + 0.006 : top;
    const light = yr < 2016 ? '#ffb35a' : yr < 2028 ? '#eef4ff' : '#ffe4b8';
    g.fillStyle = S.pal.night > 0.3 ? light : col;
    if (yr >= 2028) { g.beginPath(); g.ellipse(X(hx), Y(hy), 0.014 * k, 0.005 * k, 0, 0, TAU); g.fill(); }
    else { g.fillRect(X(hx - 0.012), Y(hy), 0.024 * k, Math.max(1, 0.006 * k)); }
    if (S.pal.night > 0.25) S.lights.push({ x: X(hx), y: Y(hy - 0.004), c: light, r: 0.1, cone: true, gy: Y(y) });
  }
  function charger(S, x, y) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y;
    g.fillStyle = S.tone('#e9e6df', 'near'); g.fillRect(X(x - 0.005), Y(y + 0.034), 0.01 * k, 0.034 * k);
    g.fillStyle = S.pal.night > 0.3 ? '#8fe0c8' : S.tone('#5fb49a', 'near'); g.fillRect(X(x - 0.003), Y(y + 0.028), 0.006 * k, 0.005 * k);
    if (S.pal.night > 0.3) S.lights.push({ x: X(x), y: Y(y + 0.026), c: '#8fe0c8', r: 0.02 });
  }
  function scooter(S, x, y, rider) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y;
    g.strokeStyle = S.tone(h3(x * 1000 | 0, 1, 1) < 0.5 ? '#5fb49a' : '#e0884a', 'near'); g.lineWidth = Math.max(0.8, 0.004 * k);
    g.beginPath(); g.moveTo(X(x - 0.014), Y(y + 0.003)); g.lineTo(X(x + 0.012), Y(y + 0.003)); g.lineTo(X(x + (rider ? 0.014 : 0.016)), Y(y + 0.032)); g.stroke();
    g.fillStyle = S.tone('#25272c', 'near'); for (const f of [-0.012, 0.012]) { g.beginPath(); g.arc(X(x + f), Y(y + 0.002), 0.003 * k, 0, TAU); g.fill(); }
    if (rider) person(S, x, y + 0.005, PEOPLE[(x * 100 | 0) % PEOPLE.length], false);
  }
  function bike(S, x, y, col) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y;
    g.strokeStyle = S.tone('#2f3646', 'near'); g.lineWidth = Math.max(0.7, 0.003 * k);
    for (const f of [-0.012, 0.012]) { g.beginPath(); g.arc(X(x + f), Y(y + 0.008), 0.008 * k, 0, TAU); g.stroke(); }
    person(S, x, y + 0.012, col, false);
  }
  function tram(S, x, laneY) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, L = 0.5;
    g.fillStyle = S.tone('#efe6d2', 'near'); g.beginPath(); g.moveTo(X(x - L / 2), Y(laneY + 0.004)); g.lineTo(X(x - L / 2), Y(laneY + 0.05)); g.quadraticCurveTo(X(x - L / 2), Y(laneY + 0.058), X(x - L / 2 + 0.02), Y(laneY + 0.058)); g.lineTo(X(x + L / 2 - 0.02), Y(laneY + 0.058)); g.quadraticCurveTo(X(x + L / 2), Y(laneY + 0.058), X(x + L / 2), Y(laneY + 0.05)); g.lineTo(X(x + L / 2), Y(laneY + 0.004)); g.fill();
    g.fillStyle = S.tone('#6fb0a0', 'near'); g.fillRect(X(x - L / 2), Y(laneY + 0.016), L * k, 0.008 * k);
    const lit = S.pal.night > 0.3;
    g.fillStyle = lit ? rgba('#ffe7b8', 0.9) : S.tone('#5f7a90', 'near');
    for (let i = 0; i < 8; i++) g.fillRect(X(x - L / 2 + 0.02 + i * (L - 0.04) / 8), Y(laneY + 0.048), (L - 0.04) / 8 * 0.8 * k, 0.018 * k);
    g.strokeStyle = S.tone('#4b5058', 'near'); g.lineWidth = Math.max(0.7, 0.003 * k);
    g.beginPath(); g.moveTo(X(x - 0.03), Y(laneY + 0.058)); g.lineTo(X(x), Y(laneY + 0.075)); g.lineTo(X(x - 0.02), Y(S.wireY)); g.stroke();
    for (const s of [-1, 1]) for (const f of [0.15, 0.35]) { g.fillStyle = S.tone('#25272c', 'near'); g.beginPath(); g.arc(X(x + s * L * f), Y(laneY + 0.004), 0.006 * k, 0, TAU); g.fill(); }
    if (lit) S.lights.push({ x: X(x + L / 2), y: Y(laneY + 0.02), c: '#fff3d6', r: 0.04, beam: 1 });
  }
  function street(S) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, yr = S.year, x1 = S.span;
    const walkY = STREET - WALK;
    // the pavement and the road (white with snow, dark and shiny in the rain)
    g.fillStyle = S.tone(S.snowGround ? '#eef1f5' : WALKC, 'near'); g.fillRect(X(-0.01), Y(STREET), (x1 + 0.02) * k, WALK * k + 1);
    g.fillStyle = S.tone(S.snowGround ? '#d7dbe1' : S.weather === 'rain' ? '#4a4f5c' : ROAD, 'near'); g.fillRect(X(-0.01), Y(walkY), (x1 + 0.02) * k, walkY * k + 1);
    g.fillStyle = S.tone('#8e949c', 'near'); g.fillRect(X(-0.01), Y(walkY + 0.003), (x1 + 0.02) * k, Math.max(1, 0.003 * k));      // the kerb
    if (S.snowGround) { g.fillStyle = S.tone('#a9afb8', 'near'); for (const ty of [0.018, 0.05]) g.fillRect(X(-0.01), Y(ty + 0.006), (x1 + 0.02) * k, 0.005 * k); }
    else {
      g.fillStyle = S.tone('#e9e6df', 'near');
      for (let x = 0.02; x < x1; x += 0.08) g.fillRect(X(x), Y(0.04), 0.04 * k, Math.max(1, 0.003 * k));
      if (yr >= 2029) { g.fillStyle = S.tone('#7fae8a', 'near'); g.fillRect(X(-0.01), Y(walkY - 0.002), (x1 + 0.02) * k, 0.012 * k); }      // the bike lane
    }
    if (yr >= 2030) {                                       // the tram's rails
      g.fillStyle = S.tone('#3a3e46', 'near');
      for (const ry of [0.052, 0.062]) g.fillRect(X(-0.01), Y(ry), (x1 + 0.02) * k, Math.max(1, 0.002 * k));
    }
    // along the pavement: trees, lamps, chargers, scooters, people
    for (const tr of S.P.trees) if (tr.x < x1 + 0.1 && yr >= tr.from && tr.y < STREET) tree(S, tr);
    for (const l of S.P.lamps) if (l.x < x1 + 0.05) lamp(S, l.x, walkY + 0.012);
    if (yr >= 2030) {                                       // the tram's wire and its poles
      S.wireY = walkY + 0.2;
      g.strokeStyle = S.tone('#4b5058', 'near'); g.lineWidth = Math.max(0.6, 0.0025 * k);
      g.beginPath(); g.moveTo(X(-0.01), Y(S.wireY)); g.lineTo(X(x1 + 0.01), Y(S.wireY)); g.stroke();
      g.lineWidth = Math.max(1, 0.005 * k); g.beginPath(); for (let x = 0.32; x < x1; x += 0.66) { g.moveTo(X(x), Y(walkY + 0.012)); g.lineTo(X(x), Y(S.wireY + 0.01)); } g.stroke();
    }
    const R = S.rng;
    if (yr >= 2023) for (let x = 0.24; x < x1; x += yr >= 2030 ? 0.42 : 0.7) charger(S, x, walkY + 0.01);
    if (yr >= 2018 && yr < 2030 && !S.snowGround) for (let x = 0.4; x < x1; x += 0.6) if (R.chance(0.7)) scooter(S, x + R.range(-0.05, 0.05), walkY + 0.014, false);
    const nPeople = S.pandemic ? 1 : Math.round((yr >= 2028 ? 4 : 3) * x1 / 1.16 * (S.h < 6 || S.h > 22 ? 0.3 : 1));
    for (let i = 0; i < nPeople; i++) {
      let px = R.float() * x1;
      if (S.t != null) px = ((px + (R.chance(0.5) ? 1 : -1) * S.t * 0.006) % x1 + x1) % x1;
      person(S, px, walkY + 0.016 + R.float() * 0.008, PEOPLE[R.int(0, PEOPLE.length - 1)], S.weather === 'rain' && R.chance(0.7));
    }
    // the road: parked cars by the kerb, the traffic in two lanes, the tram, bikes and scooters
    const era = yr >= 2030 ? 2030 : yr >= 2019 ? 2020 : 2010;
    const cols = CAR_COLS[era];
    const busy = S.pandemic ? 0 : (S.h < 5 ? 0.25 : S.h < 7 ? 0.6 : S.h < 22 ? 1 : 0.5) * (yr >= 2030 ? 0.55 : yr >= 2015 ? 1.1 : 0.8);
    const parked = Math.round(x1 / 1.16 * (yr >= 2030 ? 1 : 2));
    for (let i = 0; i < parked; i++) { const px = (i + 0.3 + R.float() * 0.4) * x1 / parked; const c = { era, dir: 1, col: R.pick(cols), parked: true }; car(S, c, px, 0.058); if (yr >= 2025 && R.chance(0.6)) { g.strokeStyle = S.tone('#2f3646', 'near'); g.lineWidth = Math.max(0.6, 0.002 * k); g.beginPath(); g.moveTo(X(px + 0.04), Y(0.075)); g.quadraticCurveTo(X(px + 0.06), Y(0.07), X(px + 0.07), Y(walkY + 0.03)); g.stroke(); } }
    const span = x1 + 0.4;
    const moving = Math.round(busy * 3 * x1 / 1.16);
    if (yr >= 2030 && !S.pandemic) {
      const tx = S.t != null ? ((S.t * 0.05 + R.float() * span) % (span * 2)) - 0.25 : R.float() * span * 1.6 - 0.25;
      if (tx < x1 + 0.3) tram(S, tx, 0.05);
    }
    for (let i = 0; i < moving; i++) {
      const lane = i % 2, dir = lane ? 1 : -1, sp = 0.05 + R.float() * 0.03;
      let x = R.float() * span;
      if (S.t != null) x = ((x + dir * sp * S.t) % span + span) % span;
      car(S, { era, dir, col: R.pick(cols) }, x - 0.2, lane ? 0.004 : 0.03);
    }
    if (!S.pandemic && yr >= 2029 && S.h > 6 && S.h < 22) for (let i = 0; i < 2; i++) { let x = R.float() * x1; if (S.t != null) x = ((x + S.t * 0.02) % x1 + x1) % x1; bike(S, x, walkY - 0.004, PEOPLE[R.int(0, 7)]); }
    if (!S.pandemic && yr >= 2018 && yr < 2030 && S.h > 7 && S.h < 22 && !S.snowGround) { let x = R.float() * x1; if (S.t != null) x = ((x + S.t * 0.03) % x1 + x1) % x1; scooter(S, x, walkY - 0.002, true); }
    if (S.pandemic) { g.fillStyle = S.tone('#c79a4a', 'near'); const x = x1 * 0.3; g.beginPath(); g.ellipse(X(x + 0.02), Y(walkY + 0.022), 0.01 * k, 0.006 * k, 0, 0, TAU); g.fill(); person(S, x, walkY + 0.016, PEOPLE[2], false); }
  }

  // ---------- the sky's things: drones, birds; the lights at night ----------
  function skyThings(S) {
    const g = S.ctx, k = S.k, X = S.X, Y = S.Y, R = S.rng;
    if (S.year >= 2031 && S.weather !== 'snow') {
      const n = S.year >= 2036 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        let x = R.float() * (S.span + 0.3) - 0.15;
        const y = 0.75 + R.float() * 0.38;
        if (S.t != null) x = ((x + (i % 2 ? 1 : -1) * S.t * 0.03) % (S.span + 0.3) + S.span + 0.3) % (S.span + 0.3) - 0.15;
        g.fillStyle = S.tone('#3a3e46', 'mid');
        g.fillRect(X(x - 0.008), Y(y), 0.016 * k, Math.max(1, 0.005 * k));
        g.strokeStyle = S.tone('#3a3e46', 'mid'); g.lineWidth = Math.max(0.6, 0.002 * k);
        g.beginPath(); g.moveTo(X(x - 0.014), Y(y + 0.004)); g.lineTo(X(x + 0.014), Y(y + 0.004)); g.stroke();
        g.fillStyle = S.tone('#c99a6a', 'mid'); g.fillRect(X(x - 0.005), Y(y - 0.006), 0.01 * k, 0.009 * k);
        if (S.pal.night > 0.3) S.lights.push({ x: X(x + 0.012), y: Y(y + 0.004), c: i % 2 ? '#7fe08a' : '#ff6a5a', r: 0.008 });
      }
    }
    if (S.pal.sun > 0.5 && (S.season === 'spring' || S.season === 'summer') && S.weather !== 'rain') {
      g.strokeStyle = S.tone('#3d4a63', 'far'); g.lineWidth = Math.max(0.6, 0.002 * k);
      for (let i = 0; i < 3; i++) { const bx = 0.2 + R.float() * (S.span - 0.3), by = 0.95 + R.float() * 0.2, s = 0.008; g.beginPath(); g.moveTo(X(bx - s), Y(by + s * 0.6)); g.quadraticCurveTo(X(bx - s * 0.4), Y(by + s * 0.8), X(bx), Y(by)); g.quadraticCurveTo(X(bx + s * 0.4), Y(by + s * 0.8), X(bx + s), Y(by + s * 0.6)); g.stroke(); }
    }
  }
  function glows(S) {
    const g = S.ctx, k = S.k, n = S.pal.night;
    if (n < 0.2 || !S.lights.length) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const l of S.lights) {
      const r = Math.max(2, l.r * k);
      const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
      gr.addColorStop(0, rgba(l.c, 0.55 * n)); gr.addColorStop(1, rgba(l.c, 0));
      g.fillStyle = gr;
      if (l.cone) {                     // a street lamp: a small halo round the head, a soft pool of light on the pavement
        const hg = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r * 0.4);
        hg.addColorStop(0, rgba(l.c, 0.6 * n)); hg.addColorStop(1, rgba(l.c, 0));
        g.fillStyle = hg; g.beginPath(); g.arc(l.x, l.y, r * 0.4, 0, TAU); g.fill();
        const pg = g.createRadialGradient(l.x, l.gy, 0, l.x, l.gy, r * 0.8);
        pg.addColorStop(0, rgba(l.c, 0.32 * n)); pg.addColorStop(1, rgba(l.c, 0));
        g.save(); g.translate(l.x, l.gy); g.scale(1, 0.25); g.translate(-l.x, -l.gy); g.fillStyle = pg; g.beginPath(); g.arc(l.x, l.gy, r * 0.8, 0, TAU); g.fill(); g.restore();
        if (S.weather === 'rain') { const ry = S.Y(0.004); g.fillStyle = rgba(l.c, 0.14 * n); g.fillRect(l.x - r * 0.05, l.gy, r * 0.1, Math.max(2, ry - l.gy)); }
        continue;
      }
      else if (l.beam) { g.save(); g.translate(l.x, l.y); g.scale(l.beam, 1); g.beginPath(); g.moveTo(0, -r * 0.1); g.lineTo(r * 1.4, r * 0.25); g.lineTo(r * 1.4, -r * 0.05); g.fill(); g.restore(); g.beginPath(); g.arc(l.x, l.y, r * 0.3, 0, TAU); g.fill(); }
      else { g.beginPath(); g.arc(l.x, l.y, r, 0, TAU); g.fill(); }
      if (S.weather === 'rain' && (l.cone || l.beam)) { const ry = S.Y(0.004); g.fillStyle = rgba(l.c, 0.18 * n); g.fillRect(l.x - r * 0.12, Math.min(ry, l.y + r * 0.5), r * 0.24, Math.abs(ry - l.y) * 0.6 + 2); }
    }
    g.restore();
  }

  // ---------- the sky, for a view with no scene behind it ----------
  function sky(S, rect) {
    const g = S.ctx, pal = S.pal, grey = S.grey;
    const top = mix(pal.sky, mix('#8e96a3', pal.sky, pal.night * 0.8), grey), low = mix(pal.skyLow, mix('#b3b8bf', pal.skyLow, pal.night * 0.8), grey);
    const gr = g.createLinearGradient(0, rect.y, 0, rect.y + rect.h); gr.addColorStop(0, top); gr.addColorStop(1, low);
    g.fillStyle = gr; g.fillRect(rect.x, rect.y, rect.w, rect.h);
    const r = Rng.stream(Rng.hash('city-sky', S.P.seed));
    if (pal.night > 0.4 && grey < 0.4) {
      const a = (pal.night - 0.4) / 0.6;
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255, 250, 230, ' + (a * (0.3 + r.float() * 0.5)).toFixed(3) + ')'; g.fillRect(rect.x + r.float() * rect.w, rect.y + r.float() * rect.h * 0.5, Math.max(1, S.k * 0.008), Math.max(1, S.k * 0.008)); }
      const mx = rect.x + rect.w * 0.78, my = rect.y + rect.h * 0.18, mr = Math.max(4, S.k * 0.06);
      g.fillStyle = 'rgba(255, 246, 220, ' + 0.15 * a + ')'; g.beginPath(); g.arc(mx, my, mr * 2.4, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255, 246, 220, ' + 0.95 * a + ')'; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
      g.fillStyle = rgba(top, a); g.beginPath(); g.arc(mx + mr * 0.45, my - mr * 0.25, mr * 0.85, 0, TAU); g.fill();
    }
    if (pal.sun > 0.05 && grey < 0.4) {
      const sx = rect.x + rect.w * (pal.morning ? 0.2 : 0.8), sy = rect.y + rect.h * (0.62 - 0.6 * Math.sin(PI * pal.sunUp)), sr = Math.max(5, S.k * 0.07);
      const halo = g.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 4); halo.addColorStop(0, 'rgba(255, 236, 190, ' + 0.5 * pal.sun + ')'); halo.addColorStop(1, 'rgba(255, 236, 190, 0)');
      g.fillStyle = halo; g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.fillStyle = rgba(mix('#fff4d6', '#ffb070', pal.golden), pal.sun); g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    }
    if (S.weather !== 'clear' || r.chance(0.5)) {
      const cc = mix(mix('#ffffff', low, 0.35), '#1a2038', pal.night * 0.75);
      const n = Math.ceil((S.weather === 'clear' ? 2 : 5) * rect.w / (S.k * 1.16));
      g.fillStyle = rgba(cc, S.weather === 'clear' ? 0.7 - 0.45 * pal.night : 0.92);
      for (let i = 0; i < n; i++) {
        const cx = rect.x + r.float() * rect.w, cy = rect.y + rect.h * (0.08 + r.float() * 0.3), cr = S.k * (0.12 + r.float() * 0.1);
        g.beginPath(); g.arc(cx, cy, cr * 0.6, 0, TAU); g.arc(cx + cr * 0.6, cy - cr * 0.25, cr * 0.7, 0, TAU); g.arc(cx + cr * 1.3, cy, cr * 0.55, 0, TAU); g.rect(cx - cr * 0.1, cy - cr * 0.05, cr * 1.5, cr * 0.6); g.fill();
      }
    }
  }
  function precip(S, rect) {
    const g = S.ctx, k = S.k, t = S.t || 0;
    if (S.weather === 'rain') {
      g.strokeStyle = rgba(mix('#dfe8f2', '#8aa0c0', S.pal.night), 0.5); g.lineWidth = Math.max(1, k * 0.005);
      g.beginPath();
      const n = Math.round(40 * rect.w / (k * 1.16));
      for (let i = 0; i < n; i++) { const rx = rect.x + ((i * 0.618 * rect.w * 1.7 + t * k * 0.4) % (rect.w + 20)) - 10, ry = rect.y + ((i * 37.3 + t * k * 3.2) % (rect.h + k * 0.2)) - k * 0.1; g.moveTo(rx, ry); g.lineTo(rx - k * 0.02, ry + k * 0.08); }
      g.stroke();
    } else if (S.weather === 'snow') {
      g.fillStyle = 'rgba(255, 255, 255, 0.9)';
      const n = Math.round(50 * rect.w / (k * 1.16));
      for (let i = 0; i < n; i++) { const fx = rect.x + ((i * 0.618 * rect.w * 1.3) % rect.w), fy = rect.y + ((i * 29.7 * k / 100 + t * k * 0.35) % (rect.h + 10)) - 5; g.beginPath(); g.arc(fx, fy, Math.max(1, k * (0.007 + (i % 3) * 0.004)), 0, TAU); g.fill(); }
    }
  }

  function draw(ctx, rect, o) {
    o = o || {};
    if (!rect || !(rect.w > 0 && rect.h > 0)) return;
    const year = o.year || 2010, hourF = o.hourF == null ? 12 : o.hourF, season = o.season || 'spring', weather = o.weather || 'clear';
    const seed = o.seed == null ? 1 : o.seed;
    const pal = Palette.at(hourF, season);
    const k = rect.h / UNIT;
    const P = planOf(seed);
    const h = ((hourF % 24) + 24) % 24;
    const S = {
      ctx, k, year, h, season, weather, pal, P, t: o.t, span: rect.w / k, lights: [],
      grey: weather === 'rain' || weather === 'snow' ? 0.45 : weather === 'cloudy' ? 0.28 : 0,
      pandemic: Math.floor(year) === 2020 && season === 'spring',
      snowRoofs: season === 'winter' && weather !== 'rain', snowGround: weather === 'snow',
      rng: Rng.stream(Rng.hash('city-street', seed, Math.floor(year), Math.floor(h * 6))),
      X: (u) => rect.x + u * k, Y: (u) => rect.y + rect.h - u * k
    };
    S.tone = makeTone(S);
    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    if (o.sky) sky(S, rect);
    drawRow(S, 'far');
    drawRow(S, 'mid');
    drawRow(S, 'near');
    street(S);
    skyThings(S);
    glows(S);
    if (o.sky) precip(S, rect);
    ctx.restore();
  }

  return { draw, UNIT };
})();
