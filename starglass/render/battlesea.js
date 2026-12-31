'use strict';

// Starglass — the place of a battle at sea (session 6a), for render/battlefield.js. On deck two ships unfold and make one large sheet of old forms that
// lies on dark water; at a landing one side stands in the shallows and the other on the beach. The painter of the map paints the water and the coast.
//   LAND entries 'deck', 'landing' (whoever attacks comes from the sea), 'sally' (he comes from the shore) · BattleSea.is(kind)
//   BattleSea.ground(kind, k, X, Y, seed) → a kind of ground   k: 0…1 across the field · dry(S, x) → may a tree or a bush stand at this x of the screen
//   BattleSea.far(c, S, B, edge) · sheet(c, S) · OBSTACLE: what lies on a deck instead of stones
const BattleSea = (() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, glow, lamp, body, NIGHT, WARM } = Brush, PAPER = [178, 172, 198], INK = [84, 78, 124], FOAM = [214, 232, 244];
  const is = (t) => t === 'deck' || t === 'landing' || t === 'sally';
  // how far from the open sea, below 0 water: the coast winds, or it would read as a wall
  const inland = (k, Y, seed) => k - 0.3 - 0.07 * Math.sin(Y * 0.62 + seed) - 0.05 * MapBuild.vnoise(3.7, Y / 2.1, seed + 3);
  function ground(t, k, X, Y, seed) {
    if (t === 'deck') return MapBuild.vnoise(X / 6, Y / 4, seed + 11) > 0.5 ? T_SHALLOW : T_WATER;
    const d = inland(t === 'sally' ? 1 - k : k, Y, seed);
    return d < -0.24 ? T_WATER : d < 0 ? T_SHALLOW : d < 0.12 + 0.05 * MapBuild.vnoise(X / 2, Y / 2, seed) ? T_GRAVEL : MapBuild.vnoise(X / 5.2, Y / 3.6, seed) > 0.42 ? T_HEATH : T_SNOW;
  }
  const dry = (S, x) => S.t === 'landing' ? x > S.W * 0.46 : S.t === 'sally' ? x < S.W * 0.54 : false;

  // the water runs to the horizon; the ships that have brought them lie behind the field
  function far(c, S, B, edge) {
    const { W, w, seed } = S, top = edge - w * 0.1; c.save();
    for (let i = 0; i < 26; i++) { const x = hash2(i, seed, 141) * W, y = edge + w * (0.02 + 0.3 * hash2(i, seed, 142)), l = w * (0.2 + 0.7 * hash2(i, seed, 143)); line(c, [[x - l, y], [x, y - 0.5], [x + l, y]], mix(S.P.haze, [236, 232, 244], 0.4), 1.1, 0.22); }
    for (const side of ['att', 'def']) {
      if (S.t === 'landing' && side === 'def') continue; if (S.t === 'sally' && side === 'att') continue;
      const s = B.sides[side], x = W * (side === 'att' ? 0.2 : 0.8), k = w / 62; c.save(); c.translate(x, top + w * 0.3); c.scale(k, k);
      if (!s.hero) SeaArt.floe(c, seed); else SeaArt.ship(c, s.hero.id, { side: s.side, facing: side === 'att' ? 1 : -1, t: 0.15, empty: true }); c.restore();
    }
    c.restore();
  }

  // one large sheet, folded and flattened again: creases, the lines of a form, a corner that will not lie down
  function sheet(c, S) {
    const { w, seed } = S, L = S.x0 - w * 0.55, R = S.x0 + w * (FIELD_W + 0.5) + w * 0.55, T = S.yTop - w * 0.4, U = S.yBottom + w * 0.34, sl = w * 0.5, r = (i, k) => hash2(i, seed, k) - 0.5;
    const edge = (a, b, n, k) => { const p = []; for (let i = 0; i < n; i++) p.push([a[0] + (b[0] - a[0]) * i / n + r(i, k) * w * 0.05, a[1] + (b[1] - a[1]) * i / n + r(i, k + 1) * w * 0.09]); return p; };
    const A = [L + sl, T], B = [R - sl, T + w * 0.04], C = [R, U], D = [L, U - w * 0.05], pts = [...edge(A, B, 14, 151), ...edge(B, C, 7, 153), ...edge(C, D, 14, 155), ...edge(D, A, 7, 157)];
    const way = (dx = 0, dy = 0) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); c.closePath(); };
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // its shadow on the water, the pale line where it touches, the thickness in front
    for (let i = 5; i > 0; i--) { way(w * 0.05, w * 0.12 + i * w * 0.045); c.fillStyle = 'rgba(12,20,56,.13)'; c.fill(); }
    way(0, w * 0.1); c.strokeStyle = css(FOAM, 0.5); c.lineWidth = 2.2; c.stroke(); way(0, w * 0.07); c.fillStyle = css(mix(PAPER, NIGHT, 0.5)); c.fill();
    way(); let g = c.createLinearGradient(L, T, R, U); g.addColorStop(0, css(mix(PAPER, WARM, 0.16))); g.addColorStop(0.5, css(PAPER)); g.addColorStop(1, css(mix(PAPER, NIGHT, 0.14))); c.fillStyle = g; c.fill(); c.save(); way(); c.clip();
    // the planes between the folds take the light each in its own way
    const cols = 6, rows = 3, at = (i, j) => { const v = j / rows, a = L + sl * (1 - v), b = R - sl * (1 - v); return [a + (b - a) * i / cols + (i % cols ? r(i * 7 + j, 161) * w * 0.12 : 0), T + (U - T) * v + (j % rows ? r(i * 5 + j, 162) * w * 0.1 : 0)]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], tri = (q, k) => { c.beginPath(); q.forEach(([x, y], n) => c[n ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fillStyle = css(k > 0 ? [250, 240, 232] : NIGHT, Math.abs(k)); c.fill(); };
      const a = r(i * 11 + j, 163) * 0.2, b = r(i * 13 + j, 164) * 0.2; if ((i + j) & 1) { tri([p[0], p[1], p[2]], a); tri([p[0], p[2], p[3]], b); } else { tri([p[0], p[1], p[3]], a); tri([p[1], p[2], p[3]], b); }
      const cut = (i + j) & 1 ? [p[0], p[2]] : [p[1], p[3]]; for (const [q, o] of [[[p[0], p[1]], 0.3], [[p[0], p[3]], 0.3], [cut, 0.16]]) { c.strokeStyle = css(NIGHT, o); c.lineWidth = 1.2; c.beginPath(); c.moveTo(...q[0]); c.lineTo(...q[1]); c.stroke(); c.strokeStyle = css([252, 246, 240], o); c.lineWidth = 0.9; c.beginPath(); c.moveTo(q[0][0] - 1, q[0][1] - 1.2); c.lineTo(q[1][0] - 1, q[1][1] - 1.2); c.stroke(); }
    }
    // what the paper was for: ruled lines, boxes to tick, a stamp; faint, for the hexes lie over it
    for (let j = 0; j < 12; j++) { const v = (j + 0.6) / 12, y = T + (U - T) * v, a = L + sl * (1 - v), b = R - sl * (1 - v); for (let i = 0; i < 9; i++) { if (hash2(i, j, seed + 171) < 0.34) continue; const x = a + (b - a) * (i + 0.12) / 9, l = (b - a) / 9 * (0.35 + 0.45 * hash2(i, j, seed + 172)); c.strokeStyle = css(INK, 0.15); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + r(i + j * 9, 173) * 2); c.stroke(); if (hash2(i, j, seed + 174) < 0.1) { c.strokeStyle = css(INK, 0.26); c.lineWidth = 1.2; c.strokeRect(x - w * 0.12, y - w * 0.07, w * 0.09, w * 0.08); } } }
    c.save(); c.translate(R - (R - L) * 0.3, T + (U - T) * 0.62); c.scale(1, 0.72); c.rotate(-0.2); c.strokeStyle = 'rgba(150,62,84,.2)'; c.lineWidth = w * 0.06; c.beginPath(); c.arc(0, 0, w * 0.95, 0, 7); c.stroke(); c.lineWidth = w * 0.02; c.beginPath(); c.arc(0, 0, w * 0.8, 0, 7); c.stroke(); c.lineWidth = w * 0.05; for (const y of [-0.16, 0.12]) { c.beginPath(); c.moveTo(-w * 0.56, y * w); c.lineTo(w * 0.56, y * w); c.stroke(); } c.restore();
    // damp along the edge
    way(); c.strokeStyle = 'rgba(66,78,140,.2)'; c.lineWidth = w * 0.24; c.stroke(); c.strokeStyle = 'rgba(66,78,140,.16)'; c.lineWidth = w * 0.5; c.stroke(); c.restore();
    way(); c.strokeStyle = css([252, 246, 240], 0.6); c.lineWidth = 1.3; c.stroke();
    // two corners stand up
    for (const [x, y, s] of [[C[0], C[1], -1], [A[0], A[1], 1]]) { const e = w * 0.75; c.beginPath(); c.moveTo(x + s * e, y + s * w * 0.02); c.lineTo(x + s * e * 0.28, y + s * e * 0.62); c.quadraticCurveTo(x + s * e * 0.62, y + s * e * 0.5, x + s * e, y + s * w * 0.02); g = c.createLinearGradient(x, y, x + s * e * 0.8, y + s * e * 0.5); g.addColorStop(0, css([244, 234, 226])); g.addColorStop(1, css(mix(PAPER, NIGHT, 0.3))); c.fillStyle = g; c.fill(); }
    c.restore();
  }

  const OBSTACLE = [
    // a form somebody has thought better of
    (c) => {
      shadow(c, 2, 6, 28, 10, 0.5);
      for (const [x, y, w, h, n] of [[-2, 6, 24, 34, 0], [17, 9, 11, 15, 4]]) {
        const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, k = 0.84 + 0.3 * rnd(); p.push([x + Math.cos(a) * w * k, y - h * 0.5 + Math.sin(a) * h * 0.54 * k]); } poly(c, p, [206, 198, 210], { wob: 0.8, marks: 18, dir: 0.7, shade: 1 });
        for (let i = 0; i < 9; i++) { const a = p[(i + n) % 9], m = [x + rnd(-w, w) * 0.3, y - h * 0.5 + rnd(-h, h) * 0.2]; line(c, [a, m], i & 1 ? [250, 244, 240] : [96, 90, 140], 1.1, 0.6); }
        for (let i = 0; i < 4; i++) { const X = x + rnd(-w * 0.6, w * 0.2), Y = y - h * rnd(0.25, 0.8); line(c, [[X, Y], [X + rnd(5, 10), Y + rnd(-3, 3)]], INK, 0.9, 0.5); }
      }
    },
    // an inkwell the size of a barrel, and what has come out of it
    (c) => {
      c.beginPath(); c.ellipse(10, 9, 27, 7.5, 0.08, 0, 7); c.fillStyle = css([34, 30, 84], 0.75); c.fill(); shadow(c, 0, 5, 24, 9, 0.5);
      poly(c, [[-18, 5], [-20, -14], [-11, -22], [11, -22], [20, -14], [18, 5], [0, 9]], [82, 96, 150], { round: true, wob: 0.5, marks: 34 }); poly(c, [[-8, -21], [-8, -30], [8, -30], [8, -21]], [98, 112, 164], { marks: 8, wob: 0.3 }); oval(c, 0, -30, 11, 4, [54, 52, 104], { marks: 4 });
      line(c, [[-13, -13], [-13.6, 1]], [206, 218, 244], 2.2, 0.55); poly(c, [[-9, -13], [10, -12], [10, -2], [-9, -2]], [220, 208, 204], { marks: 6, wob: 0.4 }); for (const y of [-9.4, -5.6]) line(c, [[-6, y], [7, y + 0.4]], INK, 1, 0.6); line(c, [[4, -30], [17, -50]], [224, 214, 220], 2.6); poly(c, [[9, -39], [14, -53], [25, -62], [22, -48], [13, -38]], [214, 206, 224], { marks: 14, dir: -1, wob: 0.5 });
    },
    // a mast that has come down with its rag
    (c) => {
      shadow(c, 0, 5, 33, 10, 0.5); line(c, [[-30, 5], [-6, -4], [28, -18]], [84, 62, 72], 7); line(c, [[-30, 3], [-6, -6], [28, -20]], [172, 128, 104], 2, 0.8); line(c, [[2, -26], [8, -9], [13, 7]], [92, 70, 78], 4);
      poly(c, [[4, -24], [27, -20], [30, 1], [20, 9], [13, 6], [8, -8]], [212, 204, 214], { wob: 1, marks: 22, dir: 1.1, shade: 0.8 }); for (let i = 0; i < 4; i++) line(c, [[11 + i, -15 + i * 5], [25, -13 + i * 5]], INK, 0.9, 0.4); oval(c, -30, 4, 4.4, 4.8, [198, 158, 124], { marks: 5 });
      for (let i = 0; i < 3; i++) { c.strokeStyle = css(i ? [176, 146, 118] : [98, 76, 80]); c.lineWidth = 2; c.beginPath(); c.ellipse(-13, 8 - i * 1.6, 8 - i, 3.4, 0, 0, 7); c.stroke(); }
    },
    // the lamp of the bow, pulled inboard; it still has a little oil
    (c) => {
      shadow(c, 0, 5, 24, 9, 0.5); poly(c, [[-17, 6], [-14, -9], [14, -9], [17, 6], [0, 10]], [126, 94, 86], { marks: 24, wob: 0.6 }); line(c, [[-15, -2], [15, -2]], [74, 68, 96], 2.6); line(c, [[0, -9], [0, -14]], [66, 58, 84], 5);
      glow(c, 0, -27, 34, 0.5); poly(c, [[-9, -13], [-10, -38], [10, -38], [9, -13]], [252, 206, 128], { marks: 6, wob: 0.3, shade: 0.3 }); for (const x of [-9.5, -3.2, 3.2, 9.5]) line(c, [[x, -13], [x * 1.04, -38]], [66, 58, 84], 1.8); poly(c, [[-13, -37], [0, -49], [13, -37]], [92, 82, 112], { marks: 8, wob: 0.4 }); poly(c, [[-12, -9], [-11, -14], [11, -14], [12, -9]], [92, 82, 112], { marks: 4, wob: 0.3 }); line(c, [[0, -48], [0, -54]], [66, 58, 84], 2);
    }
  ];
  return { is, ground, dry, far, sheet, OBSTACLE };
})();
