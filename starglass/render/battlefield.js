'use strict';

// Starglass — the place of a battle. The ground is painted by the painter of the map (render/paint.js) on a small land of its own, made
// for this battle: the kind of ground the hero stood on, patches of its neighbour, a road, soot on the Regent's side. Over it the light of
// the phase, trees and hills behind the field, small plants, lamps on the player's side. Obstacles, the wall, the gate and the turrets are
// painted once with the hand of the map (Brush) and kept as pictures; they stand between the stacks, drawn by y (render/battleview.js).
//   Battlefield.scene(B, { W, H, dpr, w, sq, x0, yTop, yBottom, lit }) → S      w: the width of a hex, sq: the height of a row over it
//     S.cv     the background as it is now; a rough one at once, the painted one when S.work(ms) has had its time (it fades in)
//     S.draw(ctx, now) · S.work(ms) → busy · S.busy · S.free()
//   Battlefield.obstacle / wall / gate / turret (ctx, S, …)                    (0, 0) is the middle of the hex
// B.terrain is the number of a kind of ground (data/terrain.js), its name, or 'under' for the layer below the ice.

const Battlefield = (() => {
  const { css, mix, start, rnd, poly, oval, line, body, shadow, glow, win, lamp, flag, NIGHT, WARM } = Brush;
  // also: the neighbour that shows in patches and from which noise on; trees behind the field; what lies on top of stones
  const LAND = {
    snow:   { also: ['heath', 0.36], trees: ['spruce', 'spruce', 'young', 'birch'], cap: 'snow' },
    heath:  { also: ['snow', 0.4],   trees: ['larch', 'birch', 'spruce', 'larch', 'bush'], cap: 'moss' },
    wood:   { also: ['heath', 0.34], trees: ['spruce', 'spruce', 'larch', 'birch'], cap: 'moss' },
    ice:    { also: ['snow', 0.16],  trees: ['dead', 'spruce', 'young'], cap: 'snow' },
    bog:    { also: ['heath', 0.3],  trees: ['dead', 'birch', 'dead', 'bush'], cap: 'moss' },
    gravel: { also: ['snow', 0.42],  trees: ['dead', 'spruce', 'rock', 'larch'], cap: 'none' },
    // at sea (render/battlesea.js): old forms on dark water; a coast with the sea on the side of whoever attacks, or of whoever defends
    deck:    { also: ['water', 9], trees: ['dead'], cap: 'none', sea: true },
    landing: { also: ['snow', 9], trees: ['dead', 'spruce', 'young', 'birch'], cap: 'none', sea: true },
    sally:   { also: ['snow', 9], trees: ['dead', 'spruce', 'young', 'birch'], cap: 'none', sea: true },
    under:  { also: ['heath', 0.2],  trees: ['glasscap', 'glasstree', 'icestone', 'glasscap', 'shards'], cap: 'rime' }
  };
  const SAME = { meadow: 'heath', rock: 'gravel', mountain: 'gravel', thicket: 'wood', water: 'ice' };
  const kind = (t) => { const id = typeof t === 'number' ? TERRAIN_IDS[t] : t, k = SAME[id] || id; return LAND[k] ? k : 'snow'; };
  const land = (t) => LAND[kind(t)];
  // sky from the top down to the horizon · the haze far things sink into · the hills · what the light does to the ground (multiplied), and the glow at the horizon
  const PHASE = {
    dusk:    { sky: ['#2b2f63', '#6a64a0', '#d79a86'], haze: [128, 112, 160], hills: [74, 72, 122], shade: ['#c9bde6', '#a9a4dc'], sun: [255, 170, 112], at: 0.12, power: 0.42 },
    dawn:    { sky: ['#4c5f98', '#b094b8', '#f6c394'], haze: [196, 156, 172], hills: [112, 104, 148], shade: ['#ffe2d6', '#d8c4dc'], sun: [255, 206, 146], at: 0.8, power: 0.5 },
    noon:    { sky: ['#5f8ac4', '#a3c1dd', '#efe2c4'], haze: [168, 186, 212], hills: [104, 124, 164], shade: ['#ffffff', '#f2ecf4'], sun: [255, 244, 212], at: 0.5, power: 0.34 },
    eclipse: { sky: ['#0f1129', '#30295c', '#82506a'], haze: [70, 56, 100], hills: [44, 42, 86], shade: ['#8a80c4', '#7672bc'], sun: [240, 150, 120], at: 0.8, power: 0.3 }
  };
  const G2 = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const FADE_MS = 450, FAR = 0.62;     // the painted ground comes over the rough one so long; how much the far edge of the ground is squeezed
  const N = 4 * 84, M = 4 * 44;        // fine cells of the small land

  // ── the small land ──
  function lay(S, B) {
    const F = MapBuild.FINE, t = kind(B.terrain), low = t === 'under', L = LAND[t], seed = B.seed % 9973, main = TERRAIN_IDS.indexOf(low ? 'snow' : t), also = TERRAIN_IDS.indexOf(L.also[0]);
    const fine = () => ({ w: N, h: M, mat: new Uint8Array(N * M), dist: new Float32Array(N * M), tone: new Uint8Array(N * M) }), f = fine(), up = low ? fine() : null;
    const { W } = S, wide = W / S.g / PAINT_PX;
    S.X = PAINT_PX * (8 + (seed % 40)); S.Y = PAINT_PX * (8 + (seed % 13));
    const grey = (side) => B.sides[side].side === 'regent', x0 = S.X / PAINT_PX;
    for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
      const X = x / F, Y = y / F, i = y * N + x;
      f.mat[i] = MapBuild.vnoise(X / 5.2, Y / 3.6, seed) * 0.75 + MapBuild.vnoise(X / 1.9, Y / 1.5, seed + 7) * 0.3 > L.also[1] ? also : main;
      const k = (X - x0) / wide, so = grey('def') ? (k - 0.66) / 0.34 : grey('att') ? (0.34 - k) / 0.34 : 0;
      if (L.sea) f.mat[i] = BattleSea.ground(t, k, X, Y, seed);
      f.tone[i] = f.mat[i] === T_WATER || f.mat[i] === T_SHALLOW ? 0 : clamp(so, 0, 1) * 120;
      if (up) { const n = MapBuild.vnoise(X / 6, Y / 4, seed + 31); up.mat[i] = n > 0.2 ? T_WATER : n < -0.55 ? T_THICKET : T_SNOW; }
    }
    // a road: to the gate of a castle; else on every second field one that crosses it
    const roads = [], way = B.castle ? [[-0.5, 5.6], [2.5, 5.1], [6, 4.1], [9, 4], [11, 4.2], [14.5, 3.4]] : hash2(seed, 5, 1) < 0.5 ? null : hash2(seed, 5, 2) < 0.5 ? [[-0.5, 6.4], [3, 6], [6, 3.4], [9, 2.6], [12, 1], [14.5, -0.4]] : [[-0.5, 1.6], [4, 2.4], [7, 5], [10, 5.4], [14.5, 7.4]];
    if (way && !low && !L.sea) {
      const pts = [], P = way.map(([q, r]) => S.toLand(S.x0 + (q + 0.5) * S.w, S.yTop + r * S.w * S.sq)); P[0][0] -= 8; P[P.length - 1][0] += 8;
      for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.12); for (let j = 0; j < n; j++) { const u = j / n, e = (p, q, r, s) => 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u * u * u); pts.push(e(a[0], b[0], c[0], d[0]), e(a[1], b[1], c[1], d[1]), 0.5 + 0.08 * Math.sin(pts.length * 0.03)); } }
      roads.push({ pts });
    }
    const layer = (q) => ({ fine: q, roads: q === f ? roads : [], bridges: [], later: [] });
    S.build = { layers: up ? [layer(up), layer(f)] : [layer(f)] }; S.l = up ? 1 : 0; S.fine = f;
  }
  const matAt = (S, x, y) => { const F = MapBuild.FINE, i = clamp(Math.floor(x * F), 0, N - 1), j = clamp(Math.floor(y * F), 0, M - 1); return S.fine.mat[j * N + i]; };

  // ── behind the field ──
  function hills(c, S, y, high, col, seed, seen) {
    const { W } = S, n = 11, p = [];
    for (let i = 0; i <= n; i++) p.push([i / n * W, y - high * (0.25 + 0.75 * hash2(i, seed, 3))]);
    c.beginPath(); c.moveTo(-4, y + 6); c.lineTo(-4, p[0][1]);
    for (let i = 0; i < n; i++) { const a = p[i], b = p[i + 1], mx = (a[0] + b[0]) / 2; c.bezierCurveTo(mx, a[1], mx, b[1], b[0], b[1]); }
    c.lineTo(W + 4, y + 6); c.closePath();
    const g = c.createLinearGradient(0, y - high, 0, y + 6); g.addColorStop(0, css(mix(col, [230, 226, 240], seen * 0.22))); g.addColorStop(0.35, css(col)); g.addColorStop(1, css(S.P.haze)); c.fillStyle = g; c.fill();
    c.save(); c.clip(); start(seed); for (let i = 0; i < W / 9; i++) { const x = rnd(0, W), q = y - high * rnd(0, 1), l = rnd(8, 34); c.strokeStyle = css(rnd() < 0.5 ? mix(col, WARM, 0.35) : mix(col, NIGHT, 0.4), rnd(0.05, 0.16)); c.lineWidth = rnd(1.5, 5); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, q); c.lineTo(x + l, q + l * rnd(-0.25, 0.4)); c.stroke(); } c.restore();
  }
  function sky(c, S, B) {
    const { W, w, hz, seed, P } = S; let g = c.createLinearGradient(0, 0, 0, hz + w * 0.2); P.sky.forEach((q, i) => g.addColorStop([0, 0.6, 1][i], q)); c.fillStyle = g; c.fillRect(0, 0, W, hz + w);
    start(seed + 3); c.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const y = rnd(0, hz), l = rnd(0.6, 2.6) * w, x = rnd(-l, W), up = 1 - y / hz; c.strokeStyle = css(rnd() < 0.55 ? mix(P.sun, [220, 214, 240], up) : NIGHT, rnd(0.03, 0.1)); c.lineWidth = rnd(3, 12); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - rnd(-4, 5), x + l, y + rnd(-3, 3)); c.stroke(); }
    if (B.phase !== 'noon') for (let i = 0; i < 46; i++) { c.fillStyle = 'rgba(255,240,210,' + 0.55 * hash2(i, seed, 1) + ')'; c.beginPath(); c.arc(hash2(i, seed, 5) * W, hash2(i, seed, 6) * hz * 0.7, 0.6 + hash2(i, seed, 7), 0, 7); c.fill(); }
    glow(c, W * P.at, hz, W * 0.34, P.power, P.sun);
    if (B.phase === 'eclipse') { const x = W * P.at, r = w * 0.26, y = Math.max(r * 1.2, hz * 0.3); glow(c, x, y, r * 2.8, 0.95, [255, 206, 166]); c.fillStyle = '#0c0d20'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    hills(c, S, hz + w * 0.1, w * 1.05, P.hills, seed, 1); hills(c, S, hz + w * 0.14, w * 0.5, mix(P.hills, NIGHT, 0.3), seed + 9, 0.4);
  }
  // under the ice there is no sky: a ceiling that lets a little light through, and shards that hang from it
  function cavern(c, S) {
    const { W, w, hz, seed } = S, r = (i, k) => hash2(i, seed, k), low = hz + w * 0.25; let g = c.createLinearGradient(0, 0, 0, low);
    g.addColorStop(0, '#2c4688'); g.addColorStop(0.3, '#1c2a62'); g.addColorStop(1, '#161b48'); c.fillStyle = g; c.fillRect(0, 0, W, low + w);
    for (let i = 0; i < 7; i++) glow(c, (i + r(i, 41)) / 7 * W, -w * 0.2, w * (1 + 2 * r(i, 42)), 0.36, [120, 196, 255]);
    hills(c, S, low, w * 0.9, [30, 38, 94], seed + 5, 0.3);
    for (let i = 0; i < W / (w * 0.34); i++) { const x = i * w * 0.34 + r(i, 43) * w * 0.3, h = w * (0.16 + 0.6 * r(i, 44) * r(i, 45)), b = w * (0.05 + 0.09 * r(i, 46)); g = c.createLinearGradient(x - b, 0, x + b, 0); g.addColorStop(0, '#2b4186'); g.addColorStop(1, '#0f1338'); c.fillStyle = g; c.beginPath(); c.moveTo(x - b, 0); c.quadraticCurveTo(x - b * 0.3, h * 0.6, x + b * (r(i, 47) - 0.5), h); c.quadraticCurveTo(x + b * 0.4, h * 0.5, x + b, 0); c.fill(); }
  }

  // ── the picture: rough (from the overview, at once) or painted; a generator, so that no frame waits long ──
  function* picture(S, B, px) {
    const { W, H, w, hz, dpr, g, P } = S, low = S.l > 0, cv = G2(W * dpr, H * dpr), c = cv.getContext('2d'); c.scale(dpr, dpr); c.imageSmoothingQuality = 'high';
    if (low) cavern(c, S); else sky(c, S, B);
    yield;
    // the ground, squeezed towards the horizon: thin strips of the painted land
    const edge = hz + w * 0.12, n = 48; c.save(); c.beginPath(); c.moveTo(0, edge + w * 0.04); c.bezierCurveTo(W * 0.3, edge - w * 0.08, W * 0.62, edge + w * 0.14, W, edge - w * 0.02); c.lineTo(W, H); c.lineTo(0, H); c.clip();
    for (let i = 0; i < n; i++) { const a = S.near(i / n), b = S.near((i + 1) / n), y = hz + (H - hz) * a, h = (H - hz) * (b - a); c.drawImage(px, px.sx, px.sy + px.sh * i / n, px.sw, px.sh / n + 0.01, 0, y - 0.4, W, h + 0.9); }
    c.restore(); if (S.sea) { BattleSea.far(c, S, B, edge); if (S.t === 'deck') BattleSea.sheet(c, S); } yield;
    const full = !px.rough, trees = LAND[kind(B.terrain)].trees;
    // the edge of the wood: hazy and small far away, darker and larger in front of it
    if (full) {
      const pics = new Map(), tree = (k, v) => { const id = k + v; let t = pics.get(id); if (!t) { const K = SceneryArt.KINDS[k], r = 1.5 * dpr; t = { c: G2(K[1] * 2 * r, (K[2] + K[3]) * r), K }; const q = t.c.getContext('2d'); q.scale(r, r); q.translate(K[1], K[2]); SceneryArt.draw(q, k, v); pics.set(id, t); } return t; };
      for (const [rank, step, big, y, haze] of [[0, 0.24, 0.0072, -0.02, 0.62], [1, 0.4, 0.0104, 0.12, 0.36]]) {
        const lay = G2(W * dpr, (hz + w) * dpr), q = lay.getContext('2d'); q.scale(dpr, dpr);
        for (let i = -1; i < W / (w * step) + 1; i++) {
          if (hash2(i, S.seed, 60 + rank) < (rank ? 0.42 : 0.12) || (S.sea && !BattleSea.dry(S, i * w * step))) continue;
          const k = trees[Math.floor(hash2(i, S.seed, 62 + rank) * trees.length)], v = Math.floor(hash2(i, S.seed, 64 + rank) * SceneryArt.KINDS[k][0]), t = tree(k, v), s = w * big * (0.72 + 0.6 * hash2(i, S.seed, 66 + rank)), x = (i + hash2(i, S.seed, 68 + rank)) * w * step, Y = edge + w * (y + 0.1 * hash2(i, S.seed, 70 + rank));
          q.drawImage(t.c, x - t.K[1] * s, Y - t.K[2] * s, t.K[1] * 2 * s, (t.K[2] + t.K[3]) * s); if (!(i & 7)) yield;
        }
        q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = css(low ? [38, 48, 112] : mix(P.haze, P.hills, 0.5), haze); q.fillRect(0, 0, lay.width, lay.height); c.drawImage(lay, 0, 0, W, hz + w); yield;
      }
    }
    // the light of the phase on the ground, a mist where it meets the wood
    c.save(); c.globalCompositeOperation = 'multiply'; let q = c.createLinearGradient(0, hz, 0, H); (low ? ['#aab0ea', '#b9b6e8'] : P.shade).forEach((col, i) => q.addColorStop(i, col)); c.fillStyle = q; c.fillRect(0, edge - w * 0.1, W, H); c.restore();
    q = c.createLinearGradient(0, edge - w * 0.3, 0, edge + w * 1.1); const mist = low ? [70, 96, 176] : P.haze; q.addColorStop(0, css(mist, 0)); q.addColorStop(0.3, css(mist, 0.42)); q.addColorStop(1, css(mist, 0)); c.fillStyle = q; c.fillRect(0, edge - w * 0.3, W, w * 1.4);
    if (!low) { c.save(); c.globalCompositeOperation = 'soft-light'; c.translate(W * P.at, edge); c.scale(1, 0.62); glow(c, 0, 0, W * 0.62, P.power * 1.7, P.sun); c.restore(); }
    // warm from the lamps of the player's side, cold and dim from the other
    for (const side of ['att', 'def']) { c.save(); c.globalCompositeOperation = S.lit[side] ? 'soft-light' : 'multiply'; c.translate(side === 'att' ? -W * 0.02 : W * 1.02, (S.yTop + S.yBottom) / 2); c.scale(1, 0.8); glow(c, 0, 0, W * 0.44, S.lit[side] ? 0.95 : 0.34, S.lit[side] ? [255, 176, 84] : [96, 92, 140]); c.restore(); }
    if (full) { yield* small(c, S); camp(c, S, B); yield; }
    // dusk gathers at the edges, as on the map
    q = c.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.5, W / 2, H * 0.52, Math.hypot(W, H) * 0.58); q.addColorStop(0, 'rgba(22,20,62,0)'); q.addColorStop(1, 'rgba(22,20,62,.42)'); c.fillStyle = q; c.fillRect(0, 0, W, H);
    return cv;
  }
  // grass, pebbles, glints: single strokes on a turned lattice, larger in front; low bushes and stones only outside the hexes
  function* small(c, S) {
    const { W, H, w, hz, g } = S, step = 10.5, C = Math.cos(0.41), Q = Math.sin(0.41), R = Math.ceil(Math.hypot(W, H) / g / step) + 1; let n = 0; c.lineCap = 'round';
    for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) {
      const u = (i + hash2(i, j, 31)) * step, v = (j + hash2(i, j, 32)) * step, px = u * C - v * Q, py = u * Q + v * C, sh = (H - hz) / g; if (px < 0 || py < 0 || px > W / g || py > sh) continue;
      const f = py / sh, y = hz + (H - hz) * S.near(f); if (y < hz + w * 0.34) continue;
      const t = matAt(S, (S.X + px) / PAINT_PX, (S.Y + py) / PAINT_PX), a = hash2(i, j, 33), b = hash2(i, j, 34), k = g * (FAR + 2 * (1 - FAR) * f);
      if (!(++n & 127)) yield;
      c.save(); c.translate(px * g, y); c.scale(k, k);
      if (S.l) PaintBelow.stroke(c, t, 0, 0, a, b, i, j);
      else if (t === T_HEATH || t === T_BOG || (t === T_WOOD && a < 0.3) || (t === T_SNOW && a < 0.035)) {
        if (a < 0.42 + 0.5 * Paint.noise((S.X + px) * 0.5, (S.Y + py) * 0.7)) { const tall = t === T_BOG ? 5 + b * 6 : 2.6 + b * 4, col = t === T_BOG ? [150, 126, 92] : b < 0.4 ? [160, 140, 92] : [84, 102, 90]; for (let m = 0, z = 3 + Math.floor(b * 3); m < z; m++) { const o = (m - z / 2) * 1.7 + b, dx = o * 0.8 + 1.4; c.strokeStyle = css(mix(col, m & 1 ? [40, 44, 82] : [236, 214, 170], 0.22 + 0.2 * hash2(m, i + j, 35)), 0.7); c.lineWidth = 0.8; c.beginPath(); c.moveTo(o, 0); c.quadraticCurveTo(o + dx * 0.2, -tall * 0.6, o + dx, -tall * (0.7 + 0.4 * hash2(m, i * 3 + j, 36))); c.stroke(); } }
      } else if ((t === T_GRAVEL && a < 0.09) || (t === T_WOOD && a > 0.93) || (t === T_SNOW && a > 0.988)) { const r = 1 + b * 2.2; c.fillStyle = css([44, 40, 88], 0.4); c.beginPath(); c.ellipse(r * 0.5, r * 0.35, r * 1.2, r * 0.6, 0, 0, 7); c.fill(); c.fillStyle = css(mix([112, 106, 134], [146, 134, 146], b)); c.beginPath(); c.ellipse(0, 0, r, r * 0.72, b, 0, 7); c.fill(); c.fillStyle = css([230, 226, 238], 0.7); c.beginPath(); c.ellipse(-r * 0.25, -r * 0.3, r * 0.55, r * 0.28, 0, 0, 7); c.fill(); }
      else if (t === T_SNOW && a > 0.93) { c.fillStyle = 'rgba(255,255,255,' + (0.4 + b * 0.4) + ')'; c.fillRect(0, 0, 0.9, 0.9); }
      c.restore();
    }
    const near = S.l ? ['icestone', 'reedlight', 'icestone'] : S.trees.includes('dead') ? ['rock', 'bush', 'stump'] : ['bush', 'rock', 'bush', 'young'];
    for (let i = 0; i < W / (w * 0.9); i++) { const a = hash2(i, S.seed, 81); if (a < 0.45 || (S.sea && !BattleSea.dry(S, i * w * 0.9))) continue; const k = near[Math.floor(hash2(i, S.seed, 82) * near.length)], y = Math.min(H + w * 0.1, S.yBottom + w * (0.62 + 0.25 * hash2(i, S.seed, 83))), s = w / 56 * (0.8 + 0.3 * a) * (k === 'young' ? 0.7 : 1); c.save(); c.translate((i + hash2(i, S.seed, 84)) * w * 0.9, y); c.scale(s, s); SceneryArt.draw(c, k, Math.floor(a * 97) % SceneryArt.KINDS[k][0]); c.restore(); yield; }
  }
  // behind the first row: small lamps and pennants where the player's army came from, square banners behind the Regent's
  function camp(c, S, B) {
    const { W, w, hz } = S, y = hz + w * 0.36, k = w / 42;
    for (const side of ['att', 'def']) {
      const who = B.sides[side].side, mine = S.lit[side]; if (!mine && who !== 'regent') continue;
      for (let i = 0; i < 3; i++) { const q = 0.055 + i * 0.075 + 0.02 * hash2(i, S.seed, 90), x = W * (side === 'att' ? q : 1 - q); start(S.seed + i); c.save(); c.translate(x, y + (i & 1) * w * 0.07); c.scale(side === 'att' ? k : -k, k); if (i === 1) flag(c, 0, 0, 27, mine ? 'you' : 'regent'); else { line(c, [[0, 0], [0.6, -21]], [66, 54, 74], 1.7); lamp(c, 0.6, -21, 2.6, mine); } c.restore(); if (mine) { c.save(); c.globalCompositeOperation = 'soft-light'; c.translate(x, y); c.scale(1, 0.45); glow(c, 0, 0, w * 1.1, 0.9, [255, 184, 96]); c.restore(); } }
    }
  }

  function scene(B, o) {
    const S = { ...o, t: kind(B.terrain), sea: !!land(B.terrain).sea, seed: B.seed % 997, P: PHASE[B.phase] || PHASE.dusk, pics: new Map(), cap: land(B.terrain).cap, trees: land(B.terrain).trees, busy: true, cv: null, next: null, from: 0 };
    S.hz = o.yTop - o.w * 0.62; S.g = Math.max(1, o.w / 50);                 // css px of a ground pixel: a hex is about 50 of them
    S.near = (s) => s * (FAR + (1 - FAR) * s);                              // 0…1 on the land → 0…1 on the screen below the horizon
    S.toLand = (x, y) => { const f = clamp((y - S.hz) / (S.H - S.hz), 0, 1), s = (Math.sqrt(FAR * FAR + 4 * (1 - FAR) * f) - FAR) / (2 * (1 - FAR)); return [(S.X + x / S.g) / PAINT_PX, (S.Y + s * (S.H - S.hz) / S.g) / PAINT_PX]; };
    Paint.init(); lay(S, B);
    const w = Math.ceil(o.W / S.g), h = Math.ceil((o.H - S.hz) / S.g), all = (it) => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
    const ov = Paint.overview(S.build, S.l), k = MapBuild.FINE / PAINT_PX, cells = G2(ov.w, ov.h); cells.getContext('2d').putImageData(new ImageData(ov.data, ov.w, ov.h), 0, 0);
    // the rough ground is made soft (smaller, then larger again in steps), or its cells would show as blocks
    let rough = cells, a = [S.X * k, S.Y * k, w * k, h * k]; for (const z of [0.55, 1.1, 2.2, 5]) { const q = G2(w * k * z, h * k * z), e = q.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(rough, ...a, 0, 0, q.width, q.height); rough = q; a = [0, 0, q.width, q.height]; }
    Object.assign(rough, { rough: true, sx: 0, sy: 0, sw: rough.width, sh: rough.height }); S.cv = all(picture(S, B, rough));
    const job = (function* () { const px = yield* Paint.region(S.build, S.l, S.X, S.Y, w, h), c = G2(w, h); c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); Object.assign(c, { sx: 0, sy: 0, sw: w, sh: h }); return yield* picture(S, B, c); })();
    S.work = (ms) => { if (!S.busy) return false; const t0 = performance.now(); do { const r = job.next(); if (r.done) { S.next = r.value; S.from = 0; S.busy = false; } } while (S.busy && performance.now() - t0 < ms); return S.busy; };
    S.draw = (c, now) => {
      if (S.next && !S.from) S.from = now;
      const f = S.next ? clamp((now - S.from) / FADE_MS, 0, 1) : 0; if (f >= 1) { S.cv.width = 0; S.cv = S.next; S.next = null; }
      c.globalCompositeOperation = 'copy'; c.drawImage(S.cv, 0, 0); c.globalCompositeOperation = 'source-over'; if (S.next && f > 0) { c.globalAlpha = f; c.drawImage(S.next, 0, 0); c.globalAlpha = 1; }
    };
    S.free = () => { for (const q of [S.cv, S.next, ...S.pics.values()]) if (q) q.width = 0; S.pics.clear(); S.next = null; S.busy = false; };
    return S;
  }

  // ── things that stand on hexes, in units of 1/56 of a hex's width; each is painted once and kept in S.pics ──
  const TOP = 92, LOW = 24, HALF = 42;
  function put(c, S, key, paint) {
    let p = S.pics.get(key); const k = S.w / 56;
    if (!p) { p = G2(HALF * 2 * k * S.dpr, (TOP + LOW) * k * S.dpr); const g = p.getContext('2d'); g.scale(k * S.dpr, k * S.dpr); g.translate(HALF, TOP); start(hashString(key)); paint(g); S.pics.set(key, p); }
    c.drawImage(p, -HALF * k, -TOP * k, HALF * 2 * k, (TOP + LOW) * k);
  }
  // what lies on the upper side of a thing along the points: snow, moss, thin rime or nothing
  function cap(c, kind, pts, th) {
    if (kind === 'none') return;
    if (kind !== 'moss') { c.globalAlpha = kind === 'rime' ? 0.5 : 1; Brush.snow(c, pts, th); c.globalAlpha = 1; return; }
    for (const [col, low, r] of [[[56, 74, 78], 1.2, 1], [[88, 108, 82], 0.2, 0.85], [[140, 150, 100], -0.9, 0.55]]) for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t < 1; t += 0.2) { const a = pts[i], b = pts[i + 1], q = t + rnd(-0.1, 0.1); c.beginPath(); c.ellipse(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + low, th * r * rnd(0.8, 1.5), th * 0.55 * r * rnd(0.7, 1.1), rnd(-0.4, 0.4), 0, 7); c.fillStyle = css(col, 0.82); c.fill(); }
  }
  function stone(c, S, x, y, w, h, top) {
    const p = [[-w, 1], [-w * rnd(0.8, 0.95), -h * rnd(0.4, 0.6)], [-w * rnd(0.25, 0.5), -h * rnd(0.88, 1)], [w * rnd(0.15, 0.4), -h * rnd(0.82, 1)], [w * rnd(0.72, 0.95), -h * rnd(0.32, 0.5)], [w, 1], [0, 4]].map((q) => [q[0] + x, q[1] + y]);
    poly(c, p, mix([104, 102, 136], [126, 116, 138], rnd()), { wob: 1, dir: 0.9, shade: 1.15 }); line(c, [p[2], [p[2][0] + w * 0.35, y - h * 0.4], [x + w * 0.3, y]], NIGHT, 0.9, 0.4); if (top) cap(c, S.cap, [[p[1][0] + 1, p[1][1]], p[2], p[3], [p[4][0] - 1, p[4][1]]], top);
  }
  const OBSTACLE = [
    (c, S) => { shadow(c, 0, 5, 30, 11, 0.5); stone(c, S, 12, 1, 12, 17, 2.4); stone(c, S, -7, 6, 18, 27, 3.4); stone(c, S, 14, 9, 9, 9, 1.6); },
    // a gear of the stopped sky, half in the ground
    (c, S) => {
      shadow(c, 0, 5, 32, 10, 0.5); c.save(); c.rotate(-0.13); c.beginPath(); for (let i = 0; i <= 13; i++) for (const [d, r] of [[0, 23], [0.42, 23], [0.5, 28], [0.92, 28]]) { const a = Math.PI + (i + d) / 14 * Math.PI; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + 5); } c.closePath(); body(c, [178, 128, 80], [-28, -24, 28, 6], { marks: 50, dir: 0.5 });
      c.beginPath(); c.arc(0, 5, 15, Math.PI, 0); c.closePath(); body(c, [70, 60, 92], [-15, -11, 15, 5], { marks: 10 }); for (const a of [-2.5, -1.55, -0.6]) { line(c, [[0, 5], [Math.cos(a) * 17, 5 + Math.sin(a) * 17]], [112, 78, 66], 5); line(c, [[-0.8, 4], [Math.cos(a) * 17 - 0.8, 4 + Math.sin(a) * 17]], [206, 158, 104], 1.5, 0.8); } oval(c, 0, 4, 5.5, 5.5, [196, 146, 92], { marks: 4 }); c.restore();
      poly(c, [[-31, 9], [-20, 3], [-6, 5], [8, 1], [22, 4], [31, 10], [0, 14]], S.earth, { wob: 1.4, dir: 0.1, marks: 26, shade: 0.5 }); cap(c, S.cap, [[-27, 6], [-14, 4], [2, 4], [16, 4], [27, 7]], 2.6);
    },
    // a fallen trunk
    (c, S) => {
      shadow(c, 0, 5, 33, 10, 0.5); line(c, [[4, -13], [9, -27], [15, -32]], [84, 64, 72], 3.4); line(c, [[9, -26], [5, -33]], [84, 64, 72], 2);
      poly(c, [[-27, 6], [-28, -9], [-18, -13], [18, -19], [28, -14], [27, -3], [-18, 10]], [112, 82, 80], { wob: 1, dir: -0.16, marks: 70, shade: 1.1 }); oval(c, -23.5, -1.5, 6, 8.4, [198, 158, 124], { marks: 8, shade: 0.5 }); for (const r of [0.66, 0.34]) { c.strokeStyle = css([128, 88, 76], 0.75); c.lineWidth = 0.9; c.beginPath(); c.ellipse(-23.5, -1.5, 6 * r, 8.4 * r, 0, 0, 7); c.stroke(); }
      cap(c, S.cap, [[-15, -13], [-2, -15.5], [10, -17.5], [23, -17]], 3);
    },
    // an old lamp post, gone out and bent
    (c, S) => {
      shadow(c, 2, 5, 22, 8, 0.45); line(c, [[0, 3], [-1, -18], [3, -34], [12, -43]], [50, 48, 78], 4.6); line(c, [[-0.8, 3], [-1.8, -18], [2.2, -34], [11, -43]], [128, 132, 168], 1.5, 0.85);
      c.save(); c.translate(13, -43); c.rotate(0.35); poly(c, [[-5, 1], [5, 1], [6.6, 15], [-6.6, 15]], [70, 78, 112], { marks: 6, wob: 0.3 }); line(c, [[0, 1], [0, 15]], [40, 40, 70], 1.2); poly(c, [[-7.6, 1.5], [0, -6], [7.6, 1.5]], [102, 108, 140], { marks: 4, wob: 0.3 }); poly(c, [[-7, 15], [7, 15], [5, 18], [-5, 18]], [92, 96, 128], { marks: 2, wob: 0.2 }); c.restore();
      stone(c, S, -9, 6, 8, 8, 1.4); stone(c, S, 7, 7, 9, 7, 1.6); poly(c, [[-6, 6], [-4, -3], [4, -3], [6, 6]], [96, 100, 132], { marks: 6 });
    }
  ];
  function obstacle(c, S, B, o) { S.earth = S.earth || (S.l ? [66, 70, 120] : mix(TERRAIN[S.sea ? 'gravel' : S.t].mid, NIGHT, 0.12)); const flip = hash2(o.h, B.seed, 31) < 0.5; c.save(); if (flip && o.k !== 0) c.scale(-1, 1); put(c, S, 'o' + o.k + '.' + o.h, (g) => (S.t === 'deck' ? BattleSea.OBSTACLE : OBSTACLE)[o.k](g, S)); c.restore(); }

  // the wall runs into the depth of the field: of a whole part one sees the walk on top between its teeth; the face shows where the next part is broken.
  // `state` 0 rubble … 1 whole; `short`: the part in front of the gate, which leaves the door in sight
  const HIGH = 31, THICK = 17, masonry = (lit) => (lit ? [158, 148, 172] : [120, 122, 154]);
  function wall(c, S, r, state, lit, short) {
    put(c, S, ['w', r, state.toFixed(2), lit, short].join('.'), (g) => {
      const ST = masonry(lit), P = 56 * S.sq * (short ? 0.22 : 1), y = 8, t = y - HIGH;
      if (state <= 0) { shadow(g, 2, 4, 26, 11, 0.5); for (const [x, q, w, h] of [[-9, -4, 9, 8], [10, -5, 8, 9], [-15, 4, 9, 9], [1, 2, 10, 12], [15, 5, 8, 7], [-5, 9, 7, 6], [7, 10, 6, 5]]) stone(g, S, x, q, w, h, 1.5); return; }
      g.fillStyle = css([30, 28, 74], 0.24); g.beginPath(); g.moveTo(THICK, t - P + 24); g.lineTo(THICK + 13, t - P + 38); g.lineTo(THICK + 13, y + 3); g.lineTo(THICK, y); g.fill();
      poly(g, [[-THICK, y], [-THICK, t], [THICK, t], [THICK, y]], mix(ST, NIGHT, 0.22), { wob: 0.4, dir: 0, marks: 36 });
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = -THICK + 3 + i * 11 + (j & 1) * 5, q = t + 6 + j * 7; if (x < THICK - 6) line(g, [[x, q], [Math.min(THICK - 2, x + rnd(5, 8)), q]], NIGHT, 1, 0.32); }
      poly(g, [[-THICK, t], [-THICK, t - P], [THICK, t - P], [THICK, t]], mix(ST, [232, 224, 232], 0.2), { wob: 0.3, dir: 0, marks: 40, shade: 0.55 });
      for (let i = 1; i < 4; i++) line(g, [[-THICK + 5, t - P * i / 4], [THICK - 5, t - P * i / 4]], NIGHT, 0.8, 0.22);
      if (S.cap === 'snow') { g.globalAlpha = 0.75; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd(-9, 9), t - rnd(3, P - 2), rnd(3, 8), rnd(1.2, 2.6), 0, 0, 7); g.fillStyle = css(mix([170, 176, 214], [226, 226, 240], rnd())); g.fill(); } g.globalAlpha = 1; }
      const teeth = short ? 1 : 3; for (let i = teeth - 1; i >= 0; i--) for (const side of [-1, 1]) {
        if (state < 0.7 && (i + (side > 0 ? 1 : 0)) % 2) continue; const x = side * (THICK - 3), q = t - P * i / teeth;
        poly(g, [[x - 5, q], [x - 5, q - 9], [x + 5, q - 9], [x + 5, q]], mix(ST, NIGHT, side > 0 ? 0.16 : 0), { wob: 0.4, marks: 5 }); poly(g, [[x - 5, q - 9], [x - 4.4, q - 13], [x + 5.4, q - 13], [x + 5, q - 9]], mix(ST, [236, 228, 236], 0.4), { wob: 0.3, marks: 3, shade: 0.3 }); if (S.cap !== 'none') cap(g, S.cap, [[x - 4, q - 12], [x, q - 13], [x + 4, q - 12]], 2);
      }
      if (state < 1) { line(g, [[-6, t - P + 6], [2, t - P * 0.6], [-5, t - P * 0.3], [3, t], [-3, t + 14], [1, y - 3]], [34, 32, 70], 2.4, 0.9); line(g, [[2, t - P * 0.6], [12, t - P * 0.44]], [34, 32, 70], 1.8, 0.8); if (state < 0.7) { line(g, [[-5, t - P * 0.3], [-15, t - P * 0.16], [-THICK, t + 8]], [34, 32, 70], 2.2, 0.9); stone(g, S, -THICK - 6, y + 2, 6, 6, 1.2); stone(g, S, -THICK - 1, y + 6, 5, 4, 1); } }
    });
  }
  function gate(c, S, state, lit) {
    put(c, S, ['g', state.toFixed(2), lit].join('.'), (g) => {
      const ST = masonry(lit), y = 9, P = 56 * S.sq, top = y - 52, x0 = -27, x1 = 19; shadow(g, 2, 8, 30, 9, 0.5);
      poly(g, [[x0, top], [x0 + 2, top - P * 0.55], [x1, top - P * 0.55], [x1, top]], mix(ST, [232, 224, 232], 0.2), { wob: 0.4, dir: 0, marks: 30, shade: 0.5 });
      poly(g, [[x0, y], [x0, top], [x1, top], [x1, y]], ST, { wob: 0.5, dir: 0, marks: 60 }); for (let j = 0; j < 7; j++) for (const x of [x0 + 2 + (j & 1) * 2, x1 - 9 + (j & 1) * 2]) line(g, [[x, y - 5 - j * 7], [x + 6, y - 5 - j * 7]], NIGHT, 1, 0.3);
      const door = () => { g.beginPath(); g.moveTo(-17, y); g.lineTo(-17, y - 25); g.quadraticCurveTo(-15, y - 38, -4, y - 39); g.quadraticCurveTo(7, y - 38, 9, y - 25); g.lineTo(9, y); g.closePath(); };
      door(); body(g, state > 0 ? [128, 88, 78] : [48, 42, 84], [-17, y - 39, 9, y], { marks: 34 }); g.save(); door(); g.clip();
      if (state > 0) { for (const x of [-11.5, -4.5, 2.5]) line(g, [[x, y], [x, y - 39]], [62, 42, 58], 1.3, 0.8); for (const q of [-9, -26]) { line(g, [[-17, y + q], [9, y + q]], [72, 70, 98], 3.4); line(g, [[-17, y + q - 1], [9, y + q - 1]], [150, 150, 178], 0.9, 0.7); } if (state < 1) line(g, [[-14, y - 32], [-6, y - 20], [-10, y - 14], [1, y - 3]], [26, 22, 52], 2.6); if (state < 0.6) line(g, [[-6, y - 20], [7, y - 29]], [26, 22, 52], 2.2); }
      else { glow(g, -4, y - 10, 24, lit ? 0.5 : 0.22, lit ? undefined : [150, 150, 210]); poly(g, [[-17, y], [-15, y - 18], [-11, y - 11], [-9, y - 21], [-7, y]], [118, 82, 76], { marks: 8 }); poly(g, [[9, y], [7, y - 13], [3, y - 7], [1, y - 1]], [118, 82, 76], { marks: 5 }); }
      g.restore(); door(); g.strokeStyle = css(mix(ST, [236, 228, 236], 0.45)); g.lineWidth = 2.4; g.stroke();
      for (const x of [x0 + 4, -11, 2, x1 - 4]) { poly(g, [[x - 5, top], [x - 5, top - 9], [x + 5, top - 9], [x + 5, top]], ST, { wob: 0.4, marks: 5 }); if (S.cap !== 'none') cap(g, S.cap, [[x - 4, top - 9], [x, top - 10], [x + 4, top - 9]], 2); }
      if (lit) lamp(g, -4, top + 6, 3.2); else { oval(g, -4, top + 6, 3.8, 3.8, [176, 58, 66], { marks: 3 }); g.strokeStyle = css([84, 28, 48]); g.lineWidth = 1; g.beginPath(); g.arc(-4, top + 6, 2, 0, 7); g.stroke(); }
    });
  }
  function turret(c, S, lit) {
    put(c, S, 't' + lit, (g) => {
      const ST = masonry(lit), y = 9, t = y - 56, R = 18; shadow(g, 3, 7, 28, 10, 0.5);
      poly(g, [[-R, y - 2], [-R + 1, t], [R - 1, t], [R, y - 2], [8, y + 3], [-8, y + 3]], ST, { round: true, wob: 0.4, dir: 0, marks: 60 }); for (let j = 0; j < 7; j++) line(g, [[-R + 4 + (j & 1) * 6, y - 6 - j * 7], [-R + 11 + (j & 1) * 6, y - 5 - j * 7]], NIGHT, 1, 0.3);
      poly(g, [[-R - 3, t + 2], [-R - 3, t - 9], [R + 3, t - 9], [R + 3, t + 2], [0, t + 6]], mix(ST, [232, 224, 232], 0.16), { round: true, wob: 0.4, marks: 22 }); g.fillStyle = css([28, 26, 58]); g.fillRect(-9, t - 6, 18, 6); if (lit) glow(g, 0, t - 3, 12, 0.5);
      poly(g, [[-R - 5, t - 8], [-11, t - 19], [0, t - 36], [11, t - 19], [R + 5, t - 8], [0, t - 4]], lit ? [82, 116, 146] : [84, 82, 118], { round: true, wob: 0.6, dir: 1.2, marks: 40 }); cap(g, S.cap === 'moss' ? 'none' : S.cap, [[-R - 2, t - 9], [-11, t - 20], [-1, t - 35]], 2.4); win(g, 0, t + 26, 8, 15, lit);
    });
  }
  return { scene, obstacle, wall, gate, turret, land, kind };
})();
