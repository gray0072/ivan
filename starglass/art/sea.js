'use strict';

// Starglass — drawings of the archipelago (mission 6, session 6a): the ships folded out of paper, the harbour that folds them, sea lamps, the Stopgap,
// what drifts, what sticks out of the water, and what lies on the bottom when it has gone. Things that stand in the water have no shadow on it but a
// reflection and a pale line round the foot. The things are in data/sea.js. Ground pixels, the foot of the thing at (0, 0), light from the upper left.
//   SeaArt.ship(c, who, { side, facing, t, walk, size, empty }) — a hero afloat · SeaArt.floe(c, seed) — the ice under those who keep watch at sea
const SeaArt = (() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, hut, trace, body, NIGHT, SNOW } = Brush, KIND = ObjectArt.KIND;
  const PAPER = [240, 226, 200], FORM = [188, 186, 206], INK = [92, 84, 128], WOOD = [142, 104, 86], DARK = [88, 66, 74], IRON = [74, 72, 98], SEA = [58, 104, 140], FOAM = [214, 232, 244], BRICK = [156, 88, 80], TILE = [132, 78, 86], SLATE = [84, 90, 134], STONE = [148, 142, 166];

  // the foot in the water: the thing upside down as a dark shiver, then the pale line where the water touches it
  function water(c, x, y, rx, ry = rx * 0.26, a = 0.5) {
    const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 1); c.save(); c.translate(x, y + ry * 0.6); c.scale(rx * 1.15, ry * 1.9); g.addColorStop(0, css([14, 30, 66], a)); g.addColorStop(0.6, css([14, 30, 66], a * 0.6)); g.addColorStop(1, css([14, 30, 66], 0)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
    for (let i = 0; i < 7; i++) { const w = rnd(rx * 0.16, rx * 0.5), X = x + rnd(-rx * 0.7, rx * 0.7), Y = y + ry * rnd(0.5, 2.1); line(c, [[X - w, Y], [X, Y + rnd(-0.6, 0.6)], [X + w, Y]], FOAM, rnd(0.7, 1.3), rnd(0.16, 0.4)); }
  }
  function foam(c, x, y, rx, ry = rx * 0.26) { c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, k = 1 + rnd(-0.07, 0.07); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } c.closePath(); c.strokeStyle = css(FOAM, 0.55); c.lineWidth = 1.3; c.stroke(); }
  const tilt = (c, x, y, a, f) => { c.save(); c.translate(x, y); c.rotate(a); f(); c.restore(); };
  const rules = (c, x0, y0, x1, y1, n, dy, a = 0.5) => { for (let i = 0; i < n; i++) line(c, [[x0 + rnd(0, 2), y0 + i * dy], [x1 - rnd(0, 7), y1 + i * dy]], INK, 0.8, a); };

  // ── a paper ship: folded, with the sail that every folded ship has; on the sail one can still read what the paper was for ──
  function ship(c, who, o = {}) {
    const his = o.side === 'regent', col = his ? FORM : PAPER, k = (o.size || 32) / 32, b = Math.sin((o.t || 0) * 6.2832), go = o.walk ? 1 : 0;
    c.save(); c.scale(o.facing < 0 ? -k : k, k); start(his ? 71 : 72);
    water(c, 0, 0, 44, 10, 0.55);
    if (go) for (const [x, y, w] of [[-52, 3, 14], [-60, 8, 18], [-46, -4, 12]]) line(c, [[x - w, y], [x, y - 1], [x + w * 0.6, y]], FOAM, 1.4, 0.5);
    c.save(); c.translate(0, b * 1.1 + 1); c.rotate(b * 0.014 - go * 0.03);
    // the far side of the hull, the sail in the middle with its fold, whoever sails behind the near side
    poly(c, [[-42, -20], [-17, -13], [20, -14], [44, -25], [26, -4], [-26, -3]], mix(col, NIGHT, 0.34), { marks: 8, wob: 0.4, shade: 0.5 });
    poly(c, [[-15, -8], [5, -62], [6, -8]], mix(col, [255, 250, 236], 0.25), { marks: 10, wob: 0.4, dir: 1.2, shade: 0.35 });
    poly(c, [[5, -62], [27, -9], [6, -8]], mix(col, NIGHT, his ? 0.3 : 0.22), { marks: 8, wob: 0.4, dir: 1.8, shade: 0.35 });
    line(c, [[5, -61], [6, -9]], mix(col, NIGHT, 0.5), 0.8, 0.7);
    c.save(); c.beginPath(); c.moveTo(-14, -8); c.lineTo(5, -60); c.lineTo(5.6, -8); c.closePath(); c.clip(); for (let i = 0; i < 7; i++) line(c, [[-14 + i * 1.6, -14 - i * 5.6], [6, -16.4 - i * 5.6]], INK, 0.8, his ? 0.6 : 0.42); c.restore();
    if (his) { c.beginPath(); c.arc(14, -21, 4.6, 0, 7); c.strokeStyle = css([150, 60, 74], 0.9); c.lineWidth = 1.5; c.stroke(); line(c, [[11, -20], [17, -22.4]], [150, 60, 74], 1.3); }
    else { c.beginPath(); c.arc(-1, -25, 3.6, 0, 7); c.strokeStyle = css([198, 104, 66], 0.55); c.lineWidth = 1.2; c.stroke(); }
    c.save(); c.translate(-24, -5); c.scale(0.7, 0.7); if (o.empty) ; else if (his) FigureArt.captain(c, { t: o.t }); else FigureArt.hero(c, who, { t: o.t }); c.restore(); start(his ? 73 : 74);
    // the near side: two folds that meet in the middle
    poly(c, [[-46, -24], [-16, -12], [3, -9], [2, 4], [-26, 3]], mix(col, [255, 248, 230], 0.18), { marks: 14, wob: 0.4, dir: 0.4, shade: 0.5 });
    poly(c, [[3, -9], [22, -12], [48, -29], [27, 3], [2, 4]], mix(col, NIGHT, his ? 0.2 : 0.12), { marks: 12, wob: 0.4, dir: -0.4, shade: 0.7 });
    line(c, [[-45, -23], [-16, -11.4], [3, -8.4], [22, -11.4], [47, -28]], [255, 252, 240], 1.3, his ? 0.45 : 0.8); line(c, [[3, -8], [2, 4]], mix(col, NIGHT, 0.5), 0.8, 0.6);
    c.save(); c.beginPath(); c.moveTo(-44, -22); c.lineTo(-16, -10); c.lineTo(2, -8); c.lineTo(1, 3); c.lineTo(-26, 2); c.closePath(); c.clip(); for (let i = 0; i < 3; i++) line(c, [[-40, -17 + i * 4.4], [0, -5 + i * 4]], INK, 0.8, his ? 0.55 : 0.35); c.restore();
    // the light it follows, on a wire before the bow; his ships carry none
    if (!his) { line(c, [[42, -24], [48, -39], [55, -41]], DARK, 1.6); glow(c, 55, -34, 40, 0.65); poly(c, [[51.4, -30], [52, -38], [58, -38], [58.6, -30]], [255, 220, 140], { marks: 0, wob: 0.2, shade: 0.1 }); line(c, [[51, -38.4], [55, -41], [59, -38.4]], DARK, 1.6); line(c, [[51, -29.6], [59, -29.6]], DARK, 1.6); }
    c.restore();
    line(c, [[-30, 4], [-8, 6.4], [14, 6], [32, 3]], FOAM, 1.6, 0.7); line(c, [[34, 4], [44, 2], [50, 4]], FOAM, 1.1, 0.5);
    if (!his) { c.globalAlpha = 0.34; for (let i = 0; i < 5; i++) line(c, [[48 - i, 10 + i * 4], [60 - i * 2, 10 + i * 4]], [255, 206, 124], 1.6, 1 - i * 0.18); c.globalAlpha = 1; }
    c.restore();
  }
  // a small ship as a sign, for boards, strings and windows
  function little(c, x, y, s, col = PAPER, a = 0) { tilt(c, x, y, a, () => { c.scale(s, s); poly(c, [[-3.6, -2], [1, -14], [6, -2]], mix(col, NIGHT, 0.14), { marks: 0, wob: 0.1, shade: 0.5 }); poly(c, [[-11, -5], [-4, -2], [5, -2], [12, -6], [6, 2], [-6, 2]], col, { marks: 0, wob: 0.1, shade: 0.5 }); }); }
  function floe(c, seed) { start(seed); water(c, 0, 4, 40, 12, 0.5); const p = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832, k = rnd(0.82, 1.08); p.push([Math.cos(a) * 38 * k, 3 + Math.sin(a) * 12.5 * k]); } poly(c, p.map(([x, y]) => [x, y + 4]), [92, 140, 184], { marks: 4, shade: 0.4 }); poly(c, p, [198, 214, 238], { marks: 16, dir: 0.2, shade: 0.35 }); snow(c, [[-26, -1], [-6, -5], [16, -3]], 2.6); foam(c, 0, 8, 39, 13); }

  const post = (c, x, y, h, w = 3) => { line(c, [[x, y], [x, y - h]], DARK, w); line(c, [[x - w * 0.24, y], [x - w * 0.24, y - h]], mix(WOOD, [255, 230, 200], 0.2), w * 0.3, 0.7); };
  function planks(c, x0, y0, x1, y1, slant = 0) { poly(c, [[x0, y1], [x0 + slant, y0], [x1 + slant, y0], [x1, y1]], mix(WOOD, NIGHT, 0.1), { marks: 20, dir: 0, wob: 0.4, shade: 0.5 }); for (let y = y0 + 3.4; y < y1; y += 3.4) line(c, [[x0 + slant * (y1 - y) / (y1 - y0), y], [x1 + slant * (y1 - y) / (y1 - y0), y]], DARK, 0.7, 0.6); }
  const smoke = (c, x, y, n = 7, a = 0.42) => { for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(x + i * i * 0.5 + rnd(-2, 2), y - i * 7, 4.4 + i * 1.5, 3.4 + i, 0.2, 0, 7); c.fillStyle = css(mix([226, 218, 226], [168, 164, 200], i / n), a * (1 - i / (n + 1))); c.fill(); } };
  // a gable roof as it stands out of the water (or on a wall): ridge between a and b
  function gable(c, x0, x1, y, h, col, o = {}) {
    const r = (x1 - x0) * 0.2; poly(c, [[x0, y], [x0 + r, y - h], [x1 - r * 0.7, y - h - 1], [x1, y]], col, { marks: 26, dir: 1.2, wob: 0.6, shade: 0.6 });
    for (let j = 1; j < 4; j++) { const t = j / 4, Y = y - h * t; line(c, [[x0 + r * t + 1, Y], [x1 - r * 0.7 * t - 1, Y - t]], mix(col, NIGHT, 0.45), 0.8, 0.55); }
    if (o.dormer !== undefined) { const m = x0 + (x1 - x0) * o.dormer; poly(c, [[m - 7, y - 2], [m - 7, y - h * 0.62], [m, y - h * 0.98], [m + 7, y - h * 0.62], [m + 7, y - 2]], mix(col, [230, 214, 210], 0.55), { marks: 6, wob: 0.4 }); line(c, [[m - 9, y - h * 0.58], [m, y - h * 1.04], [m + 9, y - h * 0.58]], mix(col, NIGHT, 0.3), 2.4); win(c, m, y - 5, 6.4, 9, o.lit); }
    snow(c, [[x0 + r - 2, y - h], [x1 - r * 0.7 + 2, y - h - 1.4]], 3.2);
  }

  const DRY = {                                   // look: what the wreck was
    herring(c, done) {                            // a broad wooden hull on its side
      poly(c, [[-62, -10], [-46, 6], [30, 9], [66, -20], [40, -44], [-34, -40]], [126, 92, 84], { round: true, marks: 60, dir: 0.06, wob: 1 }); for (let i = 0; i < 5; i++) line(c, [[-56 + i * 5, -14 - i * 5.6], [0, -5 - i * 7.6], [58 - i * 4, -20 - i * 4.6]], DARK, 1, 0.6);
      for (const [x, h] of [[-26, 30], [-10, 34], [8, 36], [24, 32]]) line(c, [[x, -40], [x + 3, -40 - h * 0.34], [x + 9, -42 - h * 0.5]], DARK, 3); line(c, [[-6, -38], [22, -96]], DARK, 4); line(c, [[8, -76], [34, -70]], DARK, 2.4);
      oval(c, -8, -14, 15, 11, [38, 32, 54], { marks: 0, shade: 0.2 }); if (!done) { glow(c, -8, -12, 22, 0.55); for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(rnd(-17, 2), rnd(-12, -6), 2.4, 1.5, 0, 0, 7); c.fillStyle = css([255, 212, 124]); c.fill(); } } snow(c, [[-32, -41], [38, -45]], 2.6);
      for (let i = 0; i < 9; i++) line(c, [[-50 + i * 12, 4 + rnd(-2, 3)], [-49 + i * 12 + rnd(-3, 3), rnd(-7, -1)]], [82, 122, 92], 1.8, 0.8);
    },
    plate(c, done) {                              // a round-bellied iron one with a funnel
      poly(c, [[-58, -22], [-48, 5], [44, 8], [62, -18], [40, -27], [-40, -28]], [104, 108, 142], { round: true, marks: 40, dir: 0.05, wob: 0.8 }); for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(-50 + i * 7.8, -16 + Math.sin(i) * 0.8, 1, 0, 7); c.fillStyle = css([60, 58, 92]); c.fill(); }
      poly(c, [[-26, -27], [-24, -44], [16, -45], [20, -27]], [178, 162, 160], { marks: 14 }); for (const x of [-15, -3, 9]) win(c, x, -32, 6, 7, !done && x < 0, false); tilt(c, 30, -28, 0.3, () => { poly(c, [[-7, 0], [-7, -34], [7, -34], [7, 0]], BRICK, { round: true, marks: 12 }); poly(c, [[-8, -28], [-8, -36], [8, -36], [8, -28]], [58, 54, 84], { marks: 2 }); });
      poly(c, [[-44, -4], [-42, -16], [-26, -16], [-25, -2]], [36, 32, 56], { marks: 0 }); if (!done) glow(c, -34, -8, 20, 0.55); snow(c, [[-26, -45], [16, -46]], 2.6); for (let i = 0; i < 8; i++) line(c, [[-46 + i * 12, 5], [-46 + i * 12 + rnd(-3, 3), rnd(-6, 0)]], [82, 122, 92], 1.8, 0.8);
    }
  };

  const working = KIND.working;
  Object.assign(KIND, {
    // the folding harbour: a long table under a roof, a half-folded sheet as big as a sail, finished ships on a string, steps down to the water
    harbour(c, o) {
      const his = o.look !== 'home', W = his ? mix(WOOD, [112, 108, 134], 0.5) : WOOD, P = his ? FORM : PAPER;
      shadow(c, 0, -8, 62, 18, 0.45); planks(c, -14, -6, 14, 13, 2); for (const x of [-13, 14]) post(c, x, 15, 14, 2.6); planks(c, -58, -22, 58, -5); for (const x of [-56, -30, 30, 56]) post(c, x, 0, 12, 3);
      hut(c, -54, -8, -20, 26, 22, W, his ? [96, 92, 122] : TILE); win(c, -42, -34, 7, 9, true); win(c, -20, -34, 7, 9, true); poly(c, [[-40, -20], [-40, -33], [-22, -33], [-22, -20]], [52, 42, 62], { marks: 2 }); glow(c, -31, -26, 20, 0.5); little(c, -31, -23, 0.72, P);
      // the sheet on its frame
      line(c, [[8, -18], [12, -70]], DARK, 3); line(c, [[54, -18], [50, -70]], DARK, 3); line(c, [[10, -68], [52, -69]], DARK, 2.4);
      poly(c, [[13, -66], [48, -66], [50, -28], [31, -22], [12, -30]], P, { marks: 16, dir: 0.2, shade: 0.5 }); poly(c, [[31, -22], [50, -28], [49, -48]], mix(P, NIGHT, 0.24), { marks: 4, shade: 0.4 }); line(c, [[13, -65], [31, -23]], mix(P, NIGHT, 0.4), 0.9, 0.8); line(c, [[48, -65], [31, -44], [14, -47]], mix(P, NIGHT, 0.4), 0.9, 0.6); rules(c, 18, -61, 44, -61, 5, 4.4, 0.45);
      // ships on a string, from the gable to the frame
      const s = [[-30, -66], [-18, -60], [-6, -58], [4, -61]]; line(c, [[-31, -70], [-12, -62], [11, -70]], DARK, 1); s.slice(1).forEach(([x, y], i) => little(c, x, y + 5, 0.55, i % 2 ? mix(P, [232, 160, 110], his ? 0.1 : 0.4) : P, (i - 1) * 0.16));
      lamp(c, 14, -14, 2.6); line(c, [[14, 2], [14, -12]], DARK, 1.8); lamp(c, -13, -14, 2.6); line(c, [[-13, 2], [-13, -12]], DARK, 1.8);
      for (const [x, y] of [[-3, -18], [3, -19], [0, -22]]) poly(c, [[x + 22, y], [x + 21, y - 3], [x + 37, y - 3], [x + 38, y]], mix(P, [255, 255, 255], 0.2), { marks: 1, wob: 0.3, shade: 0.4 });
    },
    // a lamp on a pole in the sea: three legs, a ladder, a small room for whoever used to look after it
    sealamp(c, o) {
      const lit = o.owner === 'you' || o.lit > 0.5; water(c, 0, 0, 22, 7); for (const [x, y] of [[-16, 2], [16, 2], [2, -5]]) { line(c, [[x, y], [x * 0.34, -66]], DARK, 3.4); line(c, [[x - 0.8, y], [x * 0.34 - 0.8, -66]], mix(WOOD, [255, 226, 190], 0.25), 0.9, 0.7); } for (const y of [-18, -40]) line(c, [[-16 + -y * 0.16, y], [16 + y * 0.16, y - 2]], DARK, 2);
      line(c, [[-4, 3], [-2, -64]], IRON, 1.1); line(c, [[2, 3], [2, -64]], IRON, 1.1); for (let y = 0; y > -62; y -= 6) line(c, [[-3.6, y], [2, y]], IRON, 1);
      poly(c, [[-15, -62], [-13, -66], [14, -67], [16, -62]], WOOD, { marks: 6, dir: 0 }); line(c, [[-14, -72], [15, -73]], DARK, 1.2); for (const x of [-14, -5, 6, 15]) line(c, [[x, -65], [x, -73]], DARK, 1.2);
      if (lit) glow(c, 0, -84, 74, 0.7); poly(c, [[-9, -66], [-8, -92], [9, -92], [10, -66]], lit ? [255, 218, 136] : [74, 82, 122], { marks: 2, wob: 0.3, shade: lit ? 0.12 : 0.6 }); for (const x of [-9, -3, 3.4, 9.6]) line(c, [[x, -66], [x * 0.94, -92]], IRON, 1.5); line(c, [[-9, -79], [9.6, -79]], IRON, 1.1);
      if (lit) { oval(c, 0, -77, 4, 6, [255, 248, 220], { marks: 0, shade: 0.05 }); } poly(c, [[-13, -91], [0, -106], [2, -106], [14, -91]], o.owner === 'you' ? [186, 108, 80] : SLATE, { marks: 10, dir: 1.1 }); snow(c, [[-12, -93], [1, -108], [13, -93]], 2.6); line(c, [[1, -106], [1, -115]], IRON, 1.6);
      foam(c, -16, 3, 4, 1.8); foam(c, 16, 3, 4, 1.8);
      if (lit) for (let i = 0; i < 6; i++) line(c, [[-5 + rnd(-2, 2) - i * 0.6, 8 + i * 3.4], [6 + rnd(-2, 2) + i * 0.6, 8 + i * 3.4]], [255, 206, 124], 1.7, 0.6 - i * 0.08);
    },
    // what drifts: a crate, a barrel, and on top a sign of what is in it
    crate(c, o) {
      water(c, 0, 1, 22, 7); tilt(c, -5, 1, -0.12, () => { poly(c, [[-12, 2], [-12, -13], [10, -14], [10, 2]], WOOD, { marks: 12, dir: 0 }); poly(c, [[-12, -13], [-7, -18], [15, -18.6], [10, -14]], mix(WOOD, [255, 230, 200], 0.24), { marks: 6, dir: 0 }); poly(c, [[10, 2], [10, -14], [15, -18.6], [15, -3]], mix(WOOD, NIGHT, 0.4), { marks: 3 }); line(c, [[-12, -12], [10, 1]], DARK, 1.8); line(c, [[-12, 1], [10, -13]], DARK, 1.8); });
      const col = ObjectArt.RES[o.res] || ObjectArt.RES.gold; tilt(c, 15, 2, 0.3, () => { oval(c, 0, -6, 7, 8, mix(WOOD, NIGHT, 0.12), { marks: 8 }); for (const y of [-10, -3]) line(c, [[-6.4, y], [6.4, y]], IRON, 1.5); });
      glow(c, -3, -19, 20, 0.45, col); for (let i = 0; i < 7; i++) oval(c, -9 + i * 2.7 + rnd(-1, 1), -19 - rnd(0, 4) * (1 - Math.abs(i - 3) / 4), 3.2, 2.8, mix(col, [255, 250, 230], rnd(0, 0.3)), { marks: 1 }); foam(c, 2, 3, 23, 6);
    },
    bottle(c) { water(c, 0, 0, 14, 5, 0.4); tilt(c, 0, -2, -0.5, () => { oval(c, 0, 0, 12, 5.6, [96, 156, 146], { marks: 3, shade: 0.7 }); poly(c, [[9, -3], [19, -2], [19, 2], [9, 3]], [104, 164, 152], { marks: 1, wob: 0.2 }); poly(c, [[18, -2.4], [22, -2], [22, 2], [18, 2.4]], WOOD, { marks: 0, wob: 0.1 }); poly(c, [[-7, -2.6], [5, -2.8], [5, 2.4], [-7, 2.6]], [250, 240, 214], { marks: 0, wob: 0.3, shade: 0.4 }); line(c, [[-8, -3], [6, -3.6]], [230, 255, 248], 1.2, 0.8); }); glow(c, 0, -4, 20, 0.35, [180, 232, 220]); foam(c, 0, 2, 13, 4); },
    mast(c, o) {
      const two = (o.variant || hashString(String(o.id || o.text || '')) % 2); water(c, 0, 0, 24, 7); tilt(c, 0, 2, 0.13, () => { line(c, [[0, 0], [0, -86]], DARK, 4.4); line(c, [[-1.2, 0], [-1.2, -86]], mix(WOOD, [255, 226, 190], 0.2), 1.1, 0.7); line(c, [[-22, -58], [20, -61]], DARK, 3); poly(c, [[-6, -72], [-8, -80], [8, -80], [6, -72]], WOOD, { marks: 5 }); snow(c, [[-22, -60], [20, -63]], 2); line(c, [[0, -86], [-20, -58]], IRON, 0.9, 0.8); line(c, [[0, -86], [18, -60]], IRON, 0.9, 0.8); poly(c, [[-18, -57], [-14, -34], [-9, -40], [-4, -33], [-3, -57]], [172, 166, 188], { marks: 8, wob: 1, shade: 0.7 }); });
      if (two) tilt(c, 24, -2, 0.24, () => { line(c, [[0, 2], [0, -44]], DARK, 3.4); line(c, [[-10, -34], [10, -35]], DARK, 2.2); line(c, [[0, -44], [9, -46]], IRON, 1.6); }); poly(c, [[-22, 3], [-14, -7], [-4, -8], [2, 2]], [104, 78, 80], { marks: 6 }); foam(c, 0, 3, 23, 6);
    },
    // the top of a house; look: a number that chooses its colour and what is on it
    roof(c, o) { const n = +o.look || 0, col = [TILE, SLATE, [116, 100, 92], [94, 120, 124]][n % 4]; water(c, 14, 0, 46, 9); gable(c, -26, 52, 3, 24 + n % 3 * 4, col, n % 3 === 1 ? { dormer: 0.62, lit: false } : {}); const x = n % 2 ? 0 : 30; poly(c, [[x - 5, -20], [x - 5, -40 - n], [x + 5, -40 - n], [x + 5, -20]], BRICK, { marks: 9 }); snow(c, [[x - 5, -41 - n], [x + 5, -41 - n]], 2.4); if (n === 6 || n === 3) { line(c, [[x + 22 - n, -24], [x + 22 - n, -46]], IRON, 1.4); little(c, x + 22 - n, -45, 0.6, [214, 170, 92]); } for (let i = 0; i < 9; i++) line(c, [[-24 + i * 9, 4], [-20 + i * 9, 5]], FOAM, 1.4, 0.6); },
    // a village that has moved up one floor: gables with light in them, washing between the chimneys, a boat at every window. look 'land': on dry ground
    attic(c, o) {
      if (o.look === 'land') { shadow(c, 0, -4, 66, 18, 0.45); hut(c, -58, -26, -6, 16, 20, [170, 142, 134], TILE); hut(c, 22, 58, -4, 14, 20, [152, 140, 152], SLATE); hut(c, -22, 18, -9, 24, 24, [176, 150, 134], [120, 84, 92]); win(c, -2, -10, 10, 17, true); for (const [x, y] of [[-48, -10], [-36, -10], [34, -8], [47, -8], [-14, -22], [11, -22]]) win(c, x, y, 6, 8, true); }
      else { water(c, 0, 2, 70, 13); gable(c, -66, -18, 0, 30, TILE, { dormer: 0.52, lit: true }); gable(c, 20, 68, 1, 27, SLATE, { dormer: 0.46, lit: true }); gable(c, -28, 30, 4, 40, [122, 88, 92], { dormer: 0.5, lit: true }); little(c, -50, 6, 1); little(c, 46, 8, 0.9, [226, 190, 150]); planks(c, -9, 4, 11, 10); for (let i = 0; i < 12; i++) line(c, [[-62 + i * 11, 5], [-56 + i * 11, 6]], FOAM, 1.4, 0.55); }
      const top = o.look === 'land' ? -52 : -42; poly(c, [[-16, top + 8], [-16, top - 12], [-7, top - 12], [-7, top + 8]], BRICK, { marks: 6 }); smoke(c, -11, top - 14, 6); line(c, [[-12, top - 6], [14, top + 2], [42, -32]], DARK, 0.9); for (const [x, y, col] of [[4, top + 1, [216, 122, 88]], [14, top + 4, [226, 222, 236]], [25, top + 7, [112, 150, 176]]]) poly(c, [[x, y], [x + 7, y + 1.5], [x + 6.4, y + 10], [x + 0.6, y + 9]], col, { marks: 1, wob: 0.4, shade: 0.5 });
    },
    // somebody's chimney, higher than the house it belongs to
    chimney(c, o) { const n = +o.look || 1, h = 78 + n % 3 * 13; shadow(c, 0, 0, 20, 7, 0.45); poly(c, [[-13, 2], [-9, -h], [9, -h], [13, 2]], mix(BRICK, [190, 150, 140], n * 0.08), { round: true, marks: 60, dir: 0 }); for (let i = 1; i < 12; i++) line(c, [[-12 + i * 0.3, -i * h / 12], [12 - i * 0.3, -i * h / 12 - 1]], NIGHT, 0.7, 0.24); poly(c, [[-13, -h + 3], [-12, -h - 7], [12, -h - 7], [13, -h + 3]], mix(BRICK, NIGHT, 0.2), { marks: 9 }); snow(c, [[-12, -h - 7], [12, -h - 7]], 2.6); win(c, 0, -8, 7, 11, true); win(c, -1, -34, 5, 7, n !== 2); line(c, [[9, -20], [12, -52], [9, -h + 6]], IRON, 1.3, 0.8); smoke(c, 0, -h - 11, 8, 0.5); snow(c, [[-15, 2], [0, 4], [16, 2]], 3); },
    wreck(c, o) { shadow(c, 4, 0, 66, 17, 0.5); (DRY[o.look] || DRY.herring)(c, o.state === 'done'); },
    // a hill with ears. One is not quite sure
    sleeper(c) {
      const FUR = [122, 112, 136]; shadow(c, 0, 2, 62, 20, 0.5); poly(c, [[-56, 4], [-54, -22], [-34, -42], [2, -50], [36, -42], [56, -18], [56, 2], [30, 9], [-30, 9]], FUR, { round: true, marks: 150, dir: 0.5, wob: 2 });
      for (const [x, y] of [[6, -47], [20, -45], [34, -38], [45, -27]]) line(c, [[x, y], [x + 2, y + 10], [x - 1, y + 19]], mix(FUR, NIGHT, 0.4), 3.4, 0.5);
      poly(c, [[52, -8], [44, 8], [10, 12], [-22, 10], [-34, 3], [-22, 0], [8, 3], [34, -1], [42, -10]], mix(FUR, NIGHT, 0.14), { round: true, marks: 40, dir: 0 }); for (const x of [-8, 6, 20, 34]) line(c, [[x, 2], [x - 2, 11]], mix(FUR, NIGHT, 0.45), 3, 0.5);
      for (const s of [0, 1]) poly(c, [[-51 + s * 23, -29], [-50 + s * 25, -47], [-36 + s * 17, -34]], mix(FUR, NIGHT, s * 0.16), { marks: 8, wob: 0.6 }); oval(c, -36, -17, 21, 17, mix(FUR, [226, 214, 226], 0.12), { marks: 60 });
      for (const x of [-45, -30]) { c.beginPath(); c.arc(x, -19, 4.4, 0.3, 2.8); c.strokeStyle = css([52, 42, 66]); c.lineWidth = 1.7; c.stroke(); } poly(c, [[-40, -13], [-35, -13], [-37.5, -10]], [206, 134, 140], { marks: 0, wob: 0.1 }); for (const s of [-1, 1]) for (const d of [-2, 1.6]) line(c, [[-37 + s * 9, -10], [-37 + s * 25, -12 + d * 2.4]], [232, 230, 242], 0.8, 0.75);
      snow(c, [[-34, -43], [2, -52], [38, -42]], 4.4); for (const [x, y, s] of [[-52, -52, 5], [-60, -63, 6.6]]) { line(c, [[x - s, y - s], [x + s * 0.6, y - s], [x - s, y + s * 0.5], [x + s * 0.7, y + s * 0.5]], [232, 226, 244], 1.6, 0.7); }
    },
    // the Stopgap: whatever was at hand that afternoon — planks, doors, a wardrobe, a bed — and one bolt
    stopgap(c, o) {
      const done = o.state === 'done'; shadow(c, 0, -8, 122, 20, 0.5); for (const x of [-112, 112]) { poly(c, [[x - 15, 2], [x - 11, -84], [x + 11, -85], [x + 15, 2]], STONE, { round: true, marks: 60 }); poly(c, [[x - 14, -82], [x - 13, -92], [x + 13, -92], [x + 14, -82]], mix(STONE, NIGHT, 0.15), { marks: 8 }); snow(c, [[x - 13, -93], [x + 13, -93]], 3); }
      const leaf = (x0, x1) => { let x = x0, i = 0; while (x < x1 - 3) { const w = Math.min(x1 - x, rnd(10, 19)), h = rnd(64, 82), col = [WOOD, [112, 96, 112], [156, 120, 92], [96, 118, 122], [150, 88, 82], [134, 112, 104]][i % 6]; poly(c, [[x, 0], [x + 0.6, -h], [x + w - 0.6, -h - rnd(-2, 2)], [x + w, 0]], col, { marks: 14, wob: 0.6, shade: 0.7 }); if (i % 3 === 1) { poly(c, [[x + 3, -h + 9], [x + 3, -h + 26], [x + w - 3, -h + 26], [x + w - 3, -h + 9]], mix(col, NIGHT, 0.25), { marks: 1, wob: 0.3 }); c.beginPath(); c.arc(x + w - 4, -h * 0.45, 1.5, 0, 7); c.fillStyle = css([222, 176, 98]); c.fill(); } if (i % 4 === 3) line(c, [[x + 2, -h + 6], [x + w - 2, -h + 6]], IRON, 1.6); snow(c, [[x, -h], [x + w, -h]], 2.2); x += w; i++; } };
      if (!done) {
        leaf(-99, 99); for (const y of [-22, -52]) poly(c, [[-101, y + 5], [-101, y - 4], [101, y - 5], [101, y + 4]], DARK, { marks: 30, dir: 0 }); for (const x of [-62, 62]) line(c, [[x * 1.06, 6], [x * 0.9, -48]], DARK, 6);
        poly(c, [[-34, -30], [-34, -42], [40, -43], [40, -31]], IRON, { round: false, marks: 14, dir: 0 }); line(c, [[-33, -41], [39, -42]], [168, 172, 206], 1.5, 0.8); c.beginPath(); c.arc(48, -37, 8, 0, 7); c.strokeStyle = css(IRON); c.lineWidth = 4; c.stroke(); for (const x of [-22, 24]) poly(c, [[x - 5, -26], [x - 5, -47], [x + 5, -47], [x + 5, -26]], mix(IRON, NIGHT, 0.2), { marks: 3 });
        line(c, [[0, -30], [0, -22]], DARK, 1); poly(c, [[-13, -7], [-13, -22], [13, -23], [13, -8]], [244, 236, 218], { marks: 2, wob: 0.5, shade: 0.4 }); rules(c, -9, -18.4, 10, -18.8, 3, 3.6, 0.8);
        for (const [x, y] of [[-78, -26], [-44, -12], [72, -34], [30, -14]]) { line(c, [[x, y], [x + 3, y + 7], [x + 4, 4]], [190, 226, 246], 1.8, 0.85); c.beginPath(); c.ellipse(x + 4, 5, 6, 2, 0, 0, 7); c.fillStyle = css([210, 234, 248], 0.5); c.fill(); }
      } else {
        leaf(-99, -58); leaf(64, 99); tilt(c, -50, 0, -0.34, () => { poly(c, [[-8, 0], [-7, -70], [8, -70], [8, 0]], WOOD, { marks: 18 }); }); tilt(c, 58, 0, 0.5, () => poly(c, [[-9, 0], [-8, -62], [7, -62], [8, 0]], [150, 88, 82], { marks: 16 }));
        c.beginPath(); c.moveTo(-46, -14); c.quadraticCurveTo(0, -24, 50, -13); c.lineTo(62, 8); c.lineTo(-58, 8); c.closePath(); const g = c.createLinearGradient(0, -20, 0, 8); g.addColorStop(0, css([70, 118, 150], 0.75)); g.addColorStop(1, css([170, 210, 230], 0.55)); c.fillStyle = g; c.fill(); for (let i = 0; i < 16; i++) { const x = rnd(-44, 46), y = rnd(-14, 4); line(c, [[x, y], [x + rnd(6, 14), y - rnd(0, 2)]], FOAM, 1.3, rnd(0.3, 0.7)); }
        tilt(c, 26, 4, 0.12, () => { poly(c, [[-34, 0], [-34, -9], [34, -9], [34, 0]], IRON, { marks: 12, dir: 0 }); line(c, [[-33, -8.4], [33, -8.4]], [168, 172, 206], 1.3, 0.8); }); poly(c, [[-31, 6], [-35, -5], [-15, -9], [-11, 2]], [244, 236, 218], { marks: 2, wob: 0.5, shade: 0.4 });
      }
    },
    // a working on a raft: barrels under planks, the rest as on land
    working(c, o) {
      if (o.look !== 'raft') return working(c, o);
      water(c, 0, 2, 66, 15); for (const x of [-52, -28, -4, 22, 48]) oval(c, x, 6, 12, 6.4, mix(DARK, NIGHT, 0.1), { marks: 8 }); poly(c, [[-62, 5], [-52, -19], [54, -20], [63, 4]], WOOD, { marks: 60, dir: 0, wob: 0.8 }); for (let i = 0; i < 5; i++) line(c, [[-60 + i * 2.2, 1 - i * 4.4], [61 - i * 2, -i * 4.6]], DARK, 0.9, 0.6); for (const x of [-58, 59]) post(c, x, 6, 20, 3.2); line(c, [[-58, -12], [59, -13]], DARK, 1.2);
      c.save(); c.translate(0, -5); c.scale(0.86, 0.86); working(c, { ...o, look: '' }); c.restore(); foam(c, 0, 10, 64, 7);
    }
  });
  KIND.mine = KIND.working;
  return { ship, floe, little, water };
})();
