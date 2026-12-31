'use strict';

// Starglass — the wood of mission 3 (session 3a), added to the kinds of art/objects.js: seven groves, each known by its shape, in four
// states (it stands · a notice hangs · stumps · saplings), the Moot in its hollow giant stump, the root ways, the people with a task, the
// lock-up, things that were lost, the homes of the Antler Runners and the Oakbacks, and a desk on the ice.
//   grove  { look, state, falls, owner }   person { look }   dwelling { people:'rootfolk', unit }   sign { look:'desk' }
(() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, NIGHT, SNOW } = Brush, { KIND } = ObjectArt;
  const BARK = [112, 84, 80], DARK = [78, 58, 68], PALE = [206, 200, 214], MOSS = [104, 134, 96], AMBER = [222, 150, 74], GOLD = [236, 184, 96], RED = [198, 78, 62], CUT = [214, 172, 128], PAPER = [226, 222, 230], TWO = Math.PI * 2;

  // ── leaves: a crown of dabs in three passes, dark below and lit on the upper left ──
  function crown(c, x, y, rx, ry, cols, n = 46, size = 1) {
    for (let p = 0; p < 3; p++) for (let i = 0; i < n * (1 - p * 0.24); i++) {
      const a = rnd(0, TWO), r = Math.sqrt(rnd()) * (1 - p * 0.13), X = x + Math.cos(a) * rx * r - p * rx * 0.1, Y = y + Math.sin(a) * ry * r - p * ry * 0.16;
      c.beginPath(); c.ellipse(X, Y, rnd(3.4, 6.4) * size - p * 0.8, rnd(2.4, 4.4) * size - p * 0.5, rnd(-0.8, 0.8), 0, 7); c.fillStyle = css(mix(cols[p], cols[Math.min(2, p + 1)], rnd(0, 0.4)), p ? 0.86 : 0.95); c.fill();
    }
  }
  const caps = (c, x, y, rx, ry, n) => { for (let i = 0; i < n; i++) { const a = rnd(-2.9, -0.5); c.beginPath(); c.ellipse(x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86, rnd(3, 7), rnd(1.4, 2.8), Math.cos(a) * 0.4, 0, 7); c.fillStyle = css(a < -1.4 ? [226, 226, 242] : [166, 176, 212], 0.85); c.fill(); } };
  function trunk(c, pts, w, col = BARK) { line(c, pts, mix(col, NIGHT, 0.6), w + 2.4); line(c, pts, col, w); line(c, pts.map(([x, y]) => [x - w * 0.24, y]), mix(col, [255, 236, 210], 0.4), Math.max(0.8, w * 0.24), 0.7); }
  const tuft = (c, w, n) => { for (let i = 0; i < n; i++) { const x = rnd(-w, w), y = rnd(-6, 5); c.beginPath(); c.ellipse(x, y, rnd(3, 8), rnd(1.2, 2.6), 0, 0, 7); c.fillStyle = css(mix([146, 152, 192], [198, 200, 222], rnd()), rnd(0.35, 0.7)); c.fill(); } };
  function lantern(c, x, y, k = 1) { line(c, [[x, y - 9 * k], [x, y - 4 * k]], DARK, 1); glow(c, x, y, 17 * k, 0.7); poly(c, [[x - 3 * k, y - 4 * k], [x + 3 * k, y - 4 * k], [x + 3.6 * k, y + 4 * k], [x - 3.6 * k, y + 4 * k]], [255, 214, 128], { marks: 0, wob: 0.2, shade: 0.2 }); line(c, [[x - 4 * k, y - 4 * k], [x, y - 7 * k], [x + 4 * k, y - 4 * k]], DARK, 1.5); }

  // ── the seven groves ──
  const GROVE = {
    birch(c) {                                    // they bow to whoever comes in
      for (const [x, y, h, b] of [[-36, -26, 92, 26], [2, -32, 112, 34], [-16, -16, 100, 32], [30, -20, 88, 30], [12, -6, 78, 28]]) {
        const top = [x + b, y - h * 0.94], mid = [x + 1, y - h * 0.62], end = [x + b * 1.7, y - h * 0.74];
        shadow(c, x, y, 17, 5, 0.34); trunk(c, [[x, y], [x - 2, y - h * 0.34], mid, top, end], 4, PALE); for (let i = 1; i < 6; i++) line(c, [[x - 2.4, y - h * i * 0.105], [x + rnd(-0.6, 1), y - h * i * 0.105]], [66, 56, 78], 1.4);
        crown(c, x + b * 0.7, y - h * 0.94, 17, 10, [[126, 98, 84], [206, 150, 84], [246, 206, 122]], 24, 0.76); crown(c, x + b * 1.5, y - h * 0.68, 9, 15, [[126, 98, 84], [206, 150, 84], [246, 206, 122]], 20, 0.66); caps(c, x + b * 0.7, y - h * 0.96, 17, 10, 4);
      }
    },
    larch(c) {                                    // lanterns nobody remembers hanging up
      for (const [x, y, h, w] of [[-34, -24, 96, 21], [32, -28, 104, 22], [-2, -8, 126, 27]]) {
        shadow(c, x, y, w, 7, 0.42); trunk(c, [[x, y], [x + 1, y - h * 0.9]], 4.6);
        for (let i = 0; i < 6; i++) { const t = i / 6, Y = y - h * (0.2 + t * 0.76), r = w * (1 - t * 0.9); crown(c, x, Y - (i === 5 ? 5 : 0), r + 3, i === 5 ? 11 : 7, [[136, 88, 70], [214, 140, 72], [250, 202, 112]], 18, 0.8); caps(c, x, Y, r, 6, 2); }
        for (const [dx, t] of [[-0.8, 0.2], [0.75, 0.28], [-0.4, 0.5], [0.42, 0.62]]) lantern(c, x + dx * w * (1.1 - t), y - h * t + 4, 0.9);
      }
    },
    choir(c) {                                    // tall, thin, all with an open mouth
      [[-46, -20, 84, 0.02], [46, -20, 88, -0.02], [-28, -30, 110, 0], [28, -31, 116, 0], [0, -36, 138, 0]].forEach(([x, y, h], i) => {
        const w = 14; shadow(c, x, y, 15, 5, 0.42); trunk(c, [[x, y], [x, y - h * 0.5]], 11, [96, 80, 92]);
        oval(c, x, y - h * 0.2, 3.2, 4.4 + (i % 2) * 1.4, [38, 28, 48], { marks: 0, shade: 0.2 }); for (const s of [-1, 1]) line(c, [[x + s * 4.4, y - h * 0.2 - 9], [x + s * 1.8, y - h * 0.2 - 8]], [38, 28, 48], 1.4);
        for (let k = 0; k < 5; k++) { const t = k / 5, Y = y - h * (0.38 + t * 0.6), r = w * (1 - t * 0.78); poly(c, [[x - r - 2, Y + 6], [x - r * 0.4, Y - 5], [x, Y - h * 0.16], [x + r * 0.4, Y - 5], [x + r + 2, Y + 6], [x, Y + 9]], mix([48, 84, 92], [86, 112, 130], t * 0.5), { marks: 9, dir: 1.3 }); snow(c, [[x - r, Y + 3], [x - r * 0.4, Y - 5], [x, Y - h * 0.13]], 2); }
      });
      for (const [x, y, r] of [[-20, -3, 6], [20, -3, 6.4], [-34, -7, 5], [35, -7, 5]]) { oval(c, x, y, r, r * 0.55, [142, 136, 164], { marks: 6 }); snow(c, [[x - r, y - 2], [x + r * 0.6, y - 3]], 1.6); }
    },
    sisters(c) {                                  // three trunks, one plait
      const cols = [[[70, 96, 84], [104, 142, 98], [168, 190, 126]], [[126, 62, 66], [192, 88, 70], [236, 146, 100]], [[128, 92, 66], [218, 158, 78], [252, 214, 126]]];
      shadow(c, 0, -10, 46, 13, 0.45);
      const T = [[[-40, -10], [-30, -48], [8, -76], [-6, -98]], [[0, -4], [6, -40], [-12, -70], [2, -100]], [[40, -10], [30, -48], [-6, -74], [12, -100]]];
      T.forEach((p, i) => trunk(c, p, 7.6 - (i === 1) * 0.6, [[124, 96, 86], [150, 116, 104], [104, 80, 84]][i]));
      crown(c, -30, -106, 28, 20, cols[0], 60); crown(c, 32, -106, 28, 20, cols[2], 60); crown(c, 0, -124, 29, 21, cols[1], 66); caps(c, 0, -120, 48, 22, 9);
      T.forEach((p, i) => { const [x, y] = [p[1][0], p[1][1] + 4], col = cols[i][1]; line(c, [[x - 6, y], [x, y + 3], [x + 6, y]], col, 4.6); line(c, [[x + 4, y + 2], [x + 7, y + 12]], col, 3.6); });
    },
    rowan(c) {                                    // one tree, as wide as a house, with a bench under it
      shadow(c, 0, -8, 62, 17, 0.5); trunk(c, [[0, 0], [-3, -26], [2, -52]], 15); for (const [x, y] of [[-46, -62], [-24, -86], [6, -96], [32, -84], [50, -60]]) trunk(c, [[0, -36], [x * 0.5, y * 0.72], [x, y]], 5.4); for (const s of [-1, 1]) line(c, [[s * 4, -4], [s * 15, 0], [s * 26, 3]], BARK, 5);
      const G = [[74, 86, 84], [118, 132, 92], [182, 186, 122]]; for (const [x, y, rx, ry] of [[-46, -62, 24, 17], [48, -60, 24, 17], [-24, -84, 27, 19], [26, -84, 28, 19], [0, -98, 30, 19], [0, -68, 34, 15]]) crown(c, x, y, rx, ry, G, 44);
      for (let i = 0; i < 26; i++) { const a = rnd(0, TWO), r = Math.sqrt(rnd()), x = Math.cos(a) * 62 * r, y = -78 + Math.sin(a) * 30 * r; for (const [dx, dy] of [[0, 0], [3, 1.6], [-2.6, 2], [0.6, 3.6]]) { c.beginPath(); c.arc(x + dx, y + dy, 2.1, 0, 7); c.fillStyle = css(dx < 0 ? [236, 112, 78] : RED); c.fill(); } } caps(c, 0, -80, 66, 38, 13);
      line(c, [[18, -5], [44, -5]], [150, 110, 86], 4); for (const x of [21, 41]) line(c, [[x, -4], [x, 3]], DARK, 2.6); line(c, [[17, -14], [45, -14]], [150, 110, 86], 3.4); lantern(c, -36, -34, 1.1);
    },
    ring(c) {                                     // they stand round a stone and say nothing
      const at = (i) => { const a = i / 9 * TWO + 0.35; return [Math.cos(a) * 54, -30 + Math.sin(a) * 24]; }, L = [...Array(9)].map((_, i) => at(i)).sort((a, b) => a[1] - b[1]);
      shadow(c, 0, -28, 60, 24, 0.24); oval(c, 0, -28, 38, 15, [112, 130, 108], { marks: 40 });
      const tree = ([x, y]) => { shadow(c, x, y, 13, 4.6, 0.4); trunk(c, [[x, y], [x, y - 28]], 5, [150, 142, 158]); crown(c, x, y - 40, 14, 17, [[74, 102, 112], [120, 152, 140], [192, 210, 172]], 34, 0.8); caps(c, x, y - 42, 14, 16, 4); };
      L.filter((p) => p[1] < -28).forEach(tree); poly(c, [[-9, -22], [-7, -42], [2, -48], [9, -40], [10, -22], [0, -19]], [150, 146, 172], { marks: 24 }); snow(c, [[-7, -42], [2, -49], [8, -41]], 2.4); L.filter((p) => p[1] >= -28 && Math.abs(p[0]) > 14).forEach(tree);
    },
    short(c) {                                    // no taller than a hat stand, and proud of it
      for (const [x, y, s] of [[-40, -28, 0.9], [-8, -34, 1], [30, -30, 0.95], [-50, -9, 0.95], [-20, -10, 1.1], [18, -9, 1.15], [47, -10, 0.95]]) { shadow(c, x, y, 17 * s, 6 * s, 0.42); trunk(c, [[x, y], [x, y - 13 * s]], 10 * s); line(c, [[x - 7 * s, y + 1], [x + 7 * s, y + 1]], BARK, 4); crown(c, x, y - 24 * s, 17 * s, 13 * s, [[62, 92, 80], [104, 146, 92], [176, 200, 120]], 38, 0.9); caps(c, x, y - 26 * s, 16 * s, 12 * s, 4); }
    }
  };
  function stump(c, x, y, r) { shadow(c, x, y, r * 1.5, r * 0.6, 0.4); poly(c, [[x - r * 1.2, y + 2], [x - r, y - r * 1.05], [x + r, y - r * 1.05], [x + r * 1.25, y + 2]], BARK, { round: true, marks: 12 }); c.beginPath(); c.ellipse(x, y - r * 1.05, r, r * 0.46, 0, 0, 7); c.fillStyle = css(CUT); c.fill(); for (const k of [0.7, 0.4, 0.15]) { c.beginPath(); c.ellipse(x, y - r * 1.05, r * k, r * 0.46 * k, 0, 0, 7); c.strokeStyle = css([160, 112, 86], 0.8); c.lineWidth = 0.9; c.stroke(); } }
  function felled(c, look) {                      // numbered stumps, and a trestle that nobody took away
    const n = { rowan: 1, sisters: 3, choir: 5, larch: 3, birch: 5, ring: 9, short: 7 }[look] || 5, at = n === 1 ? [[0, -16]] : [...Array(n)].map((_, i) => { const a = i / n * TWO + 0.5; return [Math.cos(a) * 44, -24 + Math.sin(a) * 18]; }).sort((a, b) => a[1] - b[1]);
    at.forEach(([x, y], i) => { stump(c, x, y, n === 1 ? 21 : 8.4); c.save(); c.translate(x + 2, y - (n === 1 ? 6 : 3)); poly(c, [[-4, -3], [4, -3.4], [4.2, 2.4], [-3.8, 2.8]], PAPER, { marks: 0, wob: 0.2, shade: 0.2 }); line(c, [[-2, -0.6], [1 + i % 2, -0.8]], [92, 84, 116], 1); c.restore(); });
    for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(rnd(-56, 56), rnd(-40, 6), rnd(1, 3), rnd(0.6, 1.4), rnd(0, 3), 0, 7); c.fillStyle = css(CUT, 0.8); c.fill(); }
    if (n > 1) { for (const x of [-12, 12]) { line(c, [[x - 5, -14], [x + 4, -27]], DARK, 2.4); line(c, [[x + 5, -14], [x - 4, -27]], DARK, 2.4); } line(c, [[-24, -26], [25, -27]], BARK, 7); oval(c, 25, -27, 3, 4, CUT, { marks: 1 }); snow(c, [[-22, -30], [20, -31]], 2); }
  }
  function young(c) {                             // in rows, each with a scarf
    [[-34, -34], [-11, -36], [12, -35], [35, -33], [-42, -18], [-15, -19], [14, -18], [42, -18], [-24, -3], [25, -3]].forEach(([x, y], i) => { const h = 19 + (i * 7) % 6; shadow(c, x, y, 8, 3, 0.32); line(c, [[x + 5, y + 1], [x + 5, y - h * 0.8]], [170, 130, 98], 1.6); trunk(c, [[x, y], [x + 0.6, y - h]], 1.8); crown(c, x, y - h, 6.4, 6, [[84, 120, 88], [138, 176, 104], [204, 220, 142]], 12, 0.5); const col = [RED, GOLD, [104, 148, 176]][i % 3]; line(c, [[x - 2.6, y - h * 0.5], [x + 3, y - h * 0.5]], col, 3); line(c, [[x + 2, y - h * 0.5], [x + 5, y - h * 0.24]], col, 2.4); });
  }
  function notice(c, x, y) {                      // his paper: grey, sealed, perfectly straight
    line(c, [[x, y], [x, y - 40]], [74, 68, 92], 3); poly(c, [[x - 12, y - 24], [x - 12, y - 48], [x + 12, y - 48], [x + 12, y - 24]], PAPER, { wob: 0, marks: 3, shade: 0.4 }); for (let i = 0; i < 4; i++) line(c, [[x - 8.4, y - 43 + i * 4], [x + (i === 3 ? 0 : 8.4), y - 43 + i * 4]], [96, 90, 122], 1.3); c.beginPath(); c.arc(x + 6, y - 28, 3.6, 0, 7); c.fillStyle = css([164, 58, 70]); c.fill();
  }
  // the new soldiers of the Regent who stay in a grove beside his castle (sim/treaty.js): two sit by a lantern, their grey caps hang on a cord
  function stayed(c) {
    const cap = (x, y, k) => { poly(c, [[x - 6 * k, y], [x - 5 * k, y - 7 * k], [x + 5 * k, y - 8 * k], [x + 6 * k, y]], [96, 94, 126], { marks: 4 }); line(c, [[x - 6 * k, y], [x + 9 * k, y + 1]], [58, 54, 84], 2 * k); c.beginPath(); c.arc(x + 1, y - 4 * k, 1.5 * k, 0, 7); c.fillStyle = css([226, 214, 196]); c.fill(); };
    for (const x of [-34, 36]) { line(c, [[x, 16], [x + 1, -34]], mix(BARK, NIGHT, 0.55), 4.4); line(c, [[x, 16], [x + 1, -34]], BARK, 2.8); }
    line(c, [[-33, -31], [-12, -25], [14, -25], [37, -31]], [226, 214, 196], 1.3);
    for (const [x, y] of [[-18, -19], [2, -17], [22, -19]]) cap(x, y, 1.05);
    glow(c, 2, 12, 30, 0.7);
    body(c, -17, 21, 0.72, [104, 102, 134], { hand: [18, -14] }); c.save(); c.scale(-1, 1); body(c, -22, 22, 0.72, [92, 90, 124], { hand: [18, -14] }); c.restore(); lantern(c, 2, 10, 0.9);
  }
  KIND.grove = (c, o) => {
    start(hashString('grove' + o.look) % 9973); const st = o.state || 'stands'; shadow(c, 0, -20, 66, 26, 0.16);
    if (st === 'felled') felled(c, o.look); else if (st === 'young') young(c); else (GROVE[o.look] || GROVE.birch)(c);
    if (o.stayed && st === 'stands') stayed(c);
    tuft(c, 52, 16); if (o.falls && st === 'stands') notice(c, 58, 4); if (o.owner === 'you') flag(c, -60, 4, 36, 'you');
  };

  // ── the Moot: the stump of a tree that was too big for the sky ──
  KIND.council = (c) => {
    shadow(c, 0, -16, 112, 32, 0.55);
    for (const s of [-1, 1]) for (const [a, b, w, y] of [[70, 116, 15, 0], [54, 88, 13, 9], [82, 112, 10, -18]]) { const p = [[s * a * 0.8, y - 34], [s * (a + b) * 0.44, y - 17], [s * b * 0.94, y - 3], [s * b * 1.04, y + 1]]; line(c, p, mix(BARK, NIGHT, 0.55), w + 2.6); line(c, p, mix(BARK, MOSS, 0.25), w); snow(c, p.map(([x, Y]) => [x, Y - w * 0.4]), 2.4); }
    oval(c, 0, -112, 74, 25, [92, 66, 72], { marks: 30, shade: 0.7 });               // the hollow, seen over the rim: somebody has the light on
    glow(c, 0, -106, 74, 0.75); for (const [x, y, r] of [[-30, -110, 6], [-8, -116, 6.6], [16, -115, 6], [38, -109, 5.6]]) { oval(c, x, y, r, r * 1.1, [214, 172, 132], { marks: 2 }); poly(c, [[x - r * 1.2, y - 2], [x, y - r * 1.9], [x + r * 1.2, y - 2]], x < 0 ? RED : [104, 142, 98], { marks: 3 }); }
    const rim = [[-78, -108], [-66, -120], [-60, -100], [-44, -96], [-38, -104], [-22, -90], [-2, -95], [12, -87], [28, -97], [44, -92], [54, -108], [66, -101], [74, -122], [80, -106]];
    poly(c, [[-94, 0], [-84, -34], [-80, -74], ...rim, [81, -72], [86, -32], [96, 0], [48, 9], [0, 11], [-48, 9]], [134, 102, 92], { wob: 1.6, dir: 1.5, marks: 210 });
    for (let i = 0; i < 13; i++) { const x = -78 + i * 13 + rnd(-3, 3); line(c, [[x, -8 - rnd(0, 8)], [x + rnd(-5, 5), -44], [x * 0.95 + rnd(-3, 3), -84 + Math.abs(x) * 0.05]], NIGHT, 1.3, 0.28); }
    for (let i = 0; i < 90; i++) { const y = -rnd(2, 92) * rnd(0.2, 1), x = rnd(-84 - y * 0.08, 30) * (1 + y * 0.0012); c.beginPath(); c.ellipse(x, y, rnd(2, 7), rnd(1.4, 3.4), 0, 0, 7); c.fillStyle = css(rnd() < 0.5 ? [92, 124, 96] : [140, 158, 108], 0.62); c.fill(); }
    snow(c, rim, 4.4);
    win(c, 0, 9, 34, 48, true); c.beginPath(); c.arc(0, -22, 20, Math.PI, 0); c.strokeStyle = css(DARK); c.lineWidth = 4.6; c.stroke(); line(c, [[-20, -22], [-19, 9]], DARK, 4.4); line(c, [[20, -22], [19, 9]], DARK, 4.4); line(c, [[0, -38], [0, 8]], [186, 116, 70], 1.6); glow(c, 0, 4, 54, 0.6);
    for (const [x, y, w] of [[-52, -34, 10], [-34, -60, 9], [46, -40, 10], [60, -66, 8], [22, -66, 9], [-62, -72, 8]]) { win(c, x, y, w, w * 1.4, true); line(c, [[x - w * 0.7, y + 1], [x + w * 0.7, y + 1]], DARK, 2.4); }
    // a stair of bracket fungus round the outside
    for (let i = 0; i < 9; i++) { const x = 78 - i * 8.4, y = -6 - i * 9.4; c.beginPath(); c.ellipse(x, y, 8.6, 3.4, -0.06, 0, 7); c.fillStyle = css([92, 62, 66]); c.fill(); c.beginPath(); c.ellipse(x, y - 1.8, 8.6, 3.2, -0.06, 0, 7); c.fillStyle = css(i % 2 ? [226, 178, 118] : [206, 150, 100]); c.fill(); }
    line(c, [[62, -120], [66, -146], [60, -162]], BARK, 4.4); line(c, [[65, -142], [78, -156]], BARK, 3); crown(c, 58, -164, 12, 8, [[94, 122, 86], [146, 174, 98], [212, 220, 138]], 18, 0.7); crown(c, 80, -158, 9, 7, [[94, 122, 86], [146, 174, 98], [212, 220, 138]], 14, 0.7);
    for (const s of [-1, 1]) { line(c, [[s * 32, 10], [s * 33, -20]], DARK, 3); lantern(c, s * 33, -22, 1.3); }
    oval(c, -58, 4, 11, 9, [170, 104, 78], { marks: 12 }); c.beginPath(); c.ellipse(-58, -3, 11, 4.4, 0, 0, 7); c.fillStyle = css([238, 222, 190]); c.fill(); line(c, [[-52, -5], [-40, -15]], DARK, 2);        // the drum
    tuft(c, 92, 24);
  };

  // ── a root way: a lid between two roots, and a warm draught ──
  KIND.rootway = (c) => {
    shadow(c, 0, -4, 44, 13, 0.45); for (const [p, w] of [[[[-44, 2], [-38, -26], [-14, -48], [8, -44], [30, -30], [42, 3]], 12], [[[-34, 4], [-24, -22], [2, -38], [22, -24], [30, 5]], 8]]) { line(c, p, mix(BARK, NIGHT, 0.55), w + 2.6); line(c, p, BARK, w); line(c, p.map(([x, y]) => [x - 1, y - w * 0.24]), [168, 134, 112], w * 0.24, 0.7); }
    snow(c, [[-37, -32], [-14, -54], [8, -50], [30, -36]], 3); c.beginPath(); c.ellipse(-1, -7, 21, 13, 0, 0, 7); c.fillStyle = css([44, 32, 46]); c.fill(); glow(c, -1, -3, 34, 0.85); for (let i = 0; i < 3; i++) line(c, [[-13 + i * 3, -1 - i * 5], [12 - i * 3, -1 - i * 5]], [214 - i * 40, 152 - i * 34, 98 - i * 20], 3);
    c.save(); c.translate(22, -8); c.rotate(-1.05); oval(c, 0, 0, 19, 7, [146, 108, 88], { marks: 14 }); line(c, [[-14, 0], [14, 0]], DARK, 1.4, 0.7); c.restore(); lantern(c, -12, -31, 1); for (const [x, y] of [[-28, 3], [-34, 0]]) { line(c, [[x, y], [x, y - 5]], [236, 224, 206], 2.4); oval(c, x, y - 6, 4.4, 2.8, RED, { marks: 1 }); } tuft(c, 38, 9);
  };

  // ── the people ── a small body in a coat: y up, looks to the right
  function body(c, x, y, k, coat, o = {}) {
    c.save(); c.translate(x, y); c.scale(k, k); shadow(c, 1, 0, 14, 5, 0.45); for (const s of [-1, 1]) line(c, [[s * 3.6, -8], [s * 4, 0]], [58, 46, 58], 4.6);
    poly(c, [[-9, -34], [-13, -16], [-12, -5], [0, -3], [12, -5], [12, -16], [8, -34]], coat, { marks: 26, dir: 1.5 }); line(c, [[2, -33], [2, -6]], mix(coat, NIGHT, 0.5), 1.1); line(c, [[6, -29], [13, -22], [o.hand ? o.hand[0] : 16, o.hand ? o.hand[1] : -24]], mix(coat, [255, 236, 210], 0.15), 4.6);
    oval(c, 1, -41, 7.4, 7.6, o.skin || [232, 190, 164], { marks: 3, shade: 0.6 }); c.fillStyle = css([48, 36, 54]); for (const X of [3.4, 6.4]) { c.beginPath(); c.ellipse(X, -41.6, 0.9, 1.3, 0, 0, 7); c.fill(); } if (o.top) o.top(); c.restore();
  }
  const PERSON = {
    hob(c) {                                      // sawdust to the eyebrows, a trestle, nothing on it
      for (const x of [6, 34]) { line(c, [[x - 6, 2], [x + 5, -17]], DARK, 2.8); line(c, [[x + 6, 2], [x - 5, -17]], DARK, 2.8); } line(c, [[0, -16], [42, -17]], BARK, 6); oval(c, 42, -17, 2.6, 3.4, CUT, { marks: 1 });
      body(c, -18, 0, 1.16, [170, 104, 72], { hand: [18, -18], top() { poly(c, [[-8, -46], [-7, -53], [8, -54], [9, -46]], [104, 124, 148], { marks: 6 }); line(c, [[-10, -46], [13, -46]], [84, 100, 126], 2.6); poly(c, [[-5, -38], [2, -29], [8, -37], [1, -36]], [206, 164, 120], { marks: 3 }); } });
      for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(rnd(-4, 40), rnd(-2, 5), rnd(0.7, 1.7), 0, 7); c.fillStyle = css([236, 200, 146]); c.fill(); }
    },
    bolete(c) {                                   // a hat that grew there; a pot with nine opinions
      glow(c, 18, -6, 40, 0.8); for (const [s, col] of [[1, [236, 110, 62]], [0.6, [255, 200, 100]]]) poly(c, [[18 - 11 * s, 1], [18 - 6 * s, -11 * s], [18, -17 * s], [18 + 6 * s, -10 * s], [18 + 11 * s, 1]], col, { marks: 0, shade: 0.1 }); line(c, [[2, 2], [18, -50]], DARK, 2.6); line(c, [[34, 2], [18, -50]], DARK, 2.6); line(c, [[18, -48], [18, -31]], [50, 42, 60], 1.2);
      poly(c, [[5, -30], [6, -17], [13, -12], [23, -12], [30, -17], [31, -30]], [78, 72, 94], { round: true, marks: 12 }); c.beginPath(); c.ellipse(18, -30, 13, 4, 0, 0, 7); c.fillStyle = css([232, 188, 116]); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(16 + i * 3, -42 - i * 7, 4 + i * 1.4, 3 + i * 0.8, 0.3, 0, 7); c.fillStyle = 'rgba(236,226,232,' + (0.4 - i * 0.08) + ')'; c.fill(); }
      body(c, -18, 0, 1.12, [126, 104, 128], { hand: [22, -26], top() { c.beginPath(); c.moveTo(-17, -44); c.bezierCurveTo(-15, -64, 17, -65, 19, -45); c.bezierCurveTo(8, -40, -6, -40, -17, -44); c.fillStyle = css([164, 92, 66]); c.fill(); c.beginPath(); c.moveTo(-14, -47); c.bezierCurveTo(-11, -60, 4, -62, 8, -58); c.strokeStyle = css([226, 158, 112], 0.8); c.lineWidth = 3.4; c.stroke(); } });
    },
    fennick(c) {                                  // a runner without his bag, one antler tied up
      c.save(); c.scale(0.94, 0.94); shadow(c, 0, 0, 24, 7, 0.45); for (const [x, X] of [[-14, -17], [-9, -8], [10, 9], [15, 17]]) { line(c, [[x, -26], [(x + X) / 2 + 2, -13], [X, 0]], mix(BARK, NIGHT, 0.3), 4.4); }
      poly(c, [[-22, -30], [-18, -42], [0, -44], [16, -42], [20, -30], [0, -24]], [168, 124, 88], { marks: 24 }); oval(c, -23, -36, 4, 5, [238, 226, 200], { marks: 2 }); line(c, [[14, -38], [22, -56]], [168, 124, 88], 8); poly(c, [[16, -64], [26, -66], [38, -57], [36, -53], [22, -52]], [220, 186, 144], { marks: 6 }); c.beginPath(); c.arc(38, -56, 2, 0, 7); c.arc(28, -60, 1.4, 0, 7); c.fillStyle = css([44, 34, 50]); c.fill();
      const A = [[20, -64], [14, -80], [18, -98]]; line(c, A, DARK, 4.4); line(c, A, [146, 108, 88], 2.6); line(c, [[15, -82], [6, -92]], [146, 108, 88], 2.4); crown(c, 17, -100, 6, 5, [[104, 122, 84], [150, 172, 100], [212, 214, 134]], 10, 0.5); line(c, [[24, -65], [30, -78], [42, -80]], [146, 108, 88], 2.8); line(c, [[42, -80], [50, -70]], [146, 108, 88], 2.4); for (const y of [-76, -73]) line(c, [[26, y], [34, y + 1]], [240, 232, 214], 1.6);
      line(c, [[15, -47], [20, -44], [25, -47]], RED, 5); line(c, [[17, -44], [12, -34]], RED, 3.6); c.restore();
    },
    linnea(c) {                                   // three hives in winter coats and a veil
      for (const [x, y, s] of [[22, -8, 0.9], [40, -2, 0.82], [12, 2, 1]]) { shadow(c, x, y, 13 * s, 4.4, 0.4); for (let i = 0; i < 4; i++) oval(c, x, y - (4 + i * 6.4) * s, (12 - i * i * 0.8) * s, 5 * s, [222, 172, 96], { marks: 5, dir: 0 }); c.beginPath(); c.arc(x, y - 5 * s, 2.6 * s, 0, 7); c.fillStyle = css([60, 40, 48]); c.fill(); line(c, [[x - 11 * s, y - 14 * s], [x + 11 * s, y - 14 * s]], [120, 148, 176], 3.4 * s); snow(c, [[x - 7 * s, y - 27 * s], [x + 6 * s, y - 27 * s]], 2); }
      body(c, -20, 0, 1.12, [220, 214, 206], { hand: [17, -26], top() { line(c, [[-14, -48], [16, -48]], [214, 170, 104], 3.4); poly(c, [[-7, -48], [-6, -56], [8, -56], [9, -48]], [226, 184, 116], { marks: 4 }); poly(c, [[-12, -47], [-12, -32], [14, -32], [14, -47]], [236, 236, 246], { marks: 0, shade: 0.1 }); c.globalAlpha = 0.6; oval(c, 1, -41, 6, 6.4, [226, 182, 154], { marks: 0 }); c.globalAlpha = 1; } });
      for (let i = 0; i < 9; i++) { const x = rnd(-8, 48), y = -rnd(26, 60); c.beginPath(); c.ellipse(x, y, 2, 1.3, 0.3, 0, 7); c.fillStyle = css([250, 196, 82]); c.fill(); c.fillStyle = css([50, 38, 50]); c.fillRect(x - 0.4, y - 1.2, 0.9, 2.4); }
    },
    oldoak(c) {                                   // an oak, or very nearly
      shadow(c, 0, -2, 36, 11, 0.5); for (const s of [-1, 1]) for (const [x, y, w] of [[34, 2, 8], [24, 6, 6]]) line(c, [[s * 10, -10], [s * x * 0.8, -5], [s * x, y]], BARK, w);
      poly(c, [[-19, 0], [-16, -30], [-20, -54], [-6, -60], [8, -60], [21, -55], [17, -28], [20, 0], [0, 5]], [130, 100, 90], { marks: 90, dir: 1.5, wob: 1.2 }); for (const [x, y] of [[-34, -74], [-14, -86], [12, -88], [34, -74]]) trunk(c, [[x * 0.4, -52], [x * 0.7, -66], [x, y]], 6);
      for (const [x, y] of [[-32, -78], [-10, -90], [14, -91], [34, -78]]) crown(c, x, y, 15, 10, [[108, 82, 74], [176, 118, 78], [228, 172, 106]], 22, 0.8); caps(c, 0, -84, 44, 18, 8);
      for (const s of [-1, 1]) { oval(c, s * 7, -39, 3.4, 3.8, [250, 226, 170], { marks: 0, shade: 0.3 }); c.beginPath(); c.arc(s * 7 + 1, -38.6, 1.7, 0, 7); c.fillStyle = css([46, 34, 50]); c.fill(); line(c, [[s * 3, -46], [s * 12, -46 + s]], [214, 220, 206], 3.4); } poly(c, [[-4, -38], [5, -38], [7, -27], [0, -25], [-6, -28]], [154, 120, 104], { marks: 6 });
      poly(c, [[-13, -25], [0, -28], [13, -25], [15, -16], [6, -20], [0, -19], [-6, -20], [-15, -16]], [216, 222, 206], { marks: 10 }); c.beginPath(); c.arc(7, -39, 5.6, 0, 7); c.strokeStyle = css(GOLD); c.lineWidth = 1.5; c.stroke(); line(c, [[12, -36], [15, -20]], GOLD, 1);
    }
  };
  KIND.person = (c, o) => { start(hashString('person' + (o.look || o.quest)) % 9973); (PERSON[o.look] || PERSON.hob)(c); tuft(c, 28, 7); };

  // ── the lock-up: one window, a number, and somebody who hums ──
  KIND.captive = (c) => {
    shadow(c, 0, -8, 46, 15, 0.5); poly(c, [[-32, 0], [-32, -44], [32, -44], [32, 0]], [106, 104, 132], { wob: 0.2, marks: 40, dir: 0 }); for (const y of [-11, -22, -33]) line(c, [[-31, y], [31, y]], NIGHT, 1, 0.3); poly(c, [[-37, -43], [-34, -53], [34, -53], [37, -43]], [78, 74, 102], { wob: 0.2 }); snow(c, [[-35, -53], [35, -53]], 3);
    poly(c, [[-18, -14], [-18, -36], [8, -36], [8, -14]], [255, 206, 120], { wob: 0, marks: 0, shade: 0.2 }); oval(c, -5, -22, 6, 7, [66, 48, 60], { marks: 0 }); for (const x of [-14, -8, -2, 4]) line(c, [[x, -14], [x, -37]], [52, 48, 70], 2); poly(c, [[14, 0], [14, -30], [27, -30], [27, 0]], [66, 60, 86], { wob: 0.1 }); oval(c, 20, -13, 3.6, 3.6, [198, 172, 110], { marks: 1 });
    for (const [x, y, s] of [[-26, -66, 1], [-10, -76, 1.2], [8, -68, 0.9]]) { oval(c, x, y, 3 * s, 2.3 * s, AMBER, { marks: 0 }); line(c, [[x + 2.4 * s, y], [x + 2.6 * s, y - 11 * s], [x + 7 * s, y - 9 * s]], AMBER, 1.6); } for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(rnd(-34, 30), -rnd(50, 74), 1.9, 1.2, 0, 0, 7); c.fillStyle = css([252, 200, 90]); c.fill(); } tuft(c, 34, 9);
  };
  KIND.find = (c) => {
    shadow(c, 0, 0, 20, 6.4, 0.45); glow(c, 0, -10, 24, 0.4); poly(c, [[-15, 1], [-17, -13], [-8, -21], [10, -20], [17, -10], [15, 2], [0, 4]], [160, 104, 72], { round: true, marks: 22 }); poly(c, [[-17, -12], [-8, -21], [10, -20], [17, -11], [2, -6]], [186, 126, 86], { marks: 8 }); line(c, [[-13, -16], [-20, -27], [-6, -30], [8, -21]], [104, 66, 62], 2.8); oval(c, 2, -7, 2.6, 2.6, GOLD, { marks: 0 });
    for (const [x, y, a] of [[-11, -22, -0.4], [0, -25, 0.1], [10, -22, 0.4]]) { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[-6, 3], [-6, -5], [6, -5], [6, 3]], PAPER, { marks: 0, wob: 0.2, shade: 0.3 }); line(c, [[-6, -5], [0, 0], [6, -5]], [150, 140, 170], 0.9); c.restore(); } snow(c, [[-15, -13], [-3, -9]], 2.4);
  };

  // ── homes of the Rootfolk ── the hedgehogs' stump is HOME.rootfolk
  const HOMES = {
    antlerRunner(c) {                             // a post house of bent willow: a gate of antlers, letters in the pigeonholes
      for (const [x, w] of [[-26, 24], [0, 30], [25, 24]]) { const h = 34 + w * 0.5; c.beginPath(); c.moveTo(x - w, 0); c.bezierCurveTo(x - w, -h * 1.3, x + w, -h * 1.3, x + w, 0); c.closePath(); c.fillStyle = css(x ? [118, 92, 88] : [150, 112, 92]); c.fill(); for (let i = -3; i <= 3; i++) line(c, [[x + i * w * 0.27, 0], [x + i * w * 0.2, -h * 0.92 + i * i * 1.9]], mix([186, 140, 98], NIGHT, x > 0 ? 0.3 : 0.05), 2.6); for (const y of [-11, -23, -34]) line(c, [[x - w * 0.92, y], [x + w * 0.9, y - 1]], [96, 70, 76], 1.8, 0.8); snow(c, [[x - w * 0.8, -h * 0.72], [x - w * 0.3, -h * 0.95], [x + w * 0.3, -h * 0.95], [x + w * 0.78, -h * 0.7]], 3.4); }
      win(c, 0, 2, 20, 30, true); for (const s of [-1, 1]) for (const [p, w] of [[[[s * 13, 2], [s * 16, -32], [s * 10, -60], [s * 18, -82]], 4.6], [[[s * 13, -46], [s * 27, -60], [s * 29, -74]], 3.4], [[[s * 11, -62], [s * 2, -72]], 3]]) { line(c, p, DARK, w + 2); line(c, p, [176, 130, 98], w); } for (const s of [-1, 1]) { crown(c, s * 18, -85, 7, 5, [[150, 96, 66], [222, 150, 76], [250, 206, 120]], 10, 0.6); lantern(c, s * 28, -62, 0.8); }
      poly(c, [[30, 2], [30, -22], [50, -22], [50, 2]], [146, 106, 86], { marks: 6 }); for (const y of [-17, -10, -3]) for (const x of [35, 45]) { c.fillStyle = css([70, 50, 60]); c.fillRect(x - 4, y - 3, 8, 5); c.fillStyle = css(PAPER); c.fillRect(x - 3, y - 1.4 - (x + y) % 2, 5, 3); }
    },
    oakback(c) {                                  // a barrow with a door for somebody very wide; two of them are asleep on the roof
      poly(c, [[-52, 2], [-46, -22], [-26, -40], [4, -45], [32, -38], [48, -20], [53, 2], [0, 7]], [104, 116, 100], { marks: 90, wob: 1.6 }); snow(c, [[-46, -24], [-26, -42], [4, -47], [32, -40], [47, -22]], 4.4); poly(c, [[-26, 4], [-24, -22], [-13, -32], [12, -32], [23, -22], [25, 4]], DARK, { marks: 14 }); poly(c, [[-20, 4], [-18, -19], [-9, -27], [9, -27], [18, -19], [20, 4]], [255, 184, 92], { marks: 0, shade: 0.2 }); glow(c, 0, -8, 44, 0.75); for (const x of [-10, 0, 10]) line(c, [[x, 3], [x, -25 + Math.abs(x) * 0.3]], [150, 92, 66], 1.4, 0.6);
      for (const [x, y, k] of [[-20, -48, 0.84], [22, -46, 0.72]]) { c.save(); c.translate(x, y); c.scale(k, k); poly(c, [[-26, -2], [-25, -16], [20, -18], [22, -1]], [138, 104, 94], { dir: 0, marks: 26 }); oval(c, 21, -9, 7, 8.6, [216, 176, 134], { marks: 6 }); line(c, [[18, -10], [21, -9]], DARK, 1.4); line(c, [[24, -9.6], [26, -10]], DARK, 1.4); poly(c, [[17, -5], [21, -7], [26, -5], [22, 5]], MOSS, { marks: 3 }); snow(c, [[-23, -17], [14, -19]], 3); crown(c, -10, -25, 8, 6, [[130, 86, 68], [206, 134, 74], [240, 184, 106]], 12, 0.6); c.restore(); }
      for (const s of [-1, 1]) lantern(c, s * 34, -10, 1);
    }
  };
  const dwelling = KIND.dwelling;
  KIND.dwelling = (c, o) => { const H = o.people === 'rootfolk' && HOMES[o.unit]; if (!H) return dwelling(c, o); start(hashString('home' + o.unit) % 9973); shadow(c, 0, -2, 58, 17, 0.5); H(c); tuft(c, 44, 11); if (o.owner) flag(c, 48, 4, 34, o.owner); };

  // ── a desk, forty years late ──
  const sign = KIND.sign;
  KIND.sign = (c, o) => {
    if (o.look !== 'desk') return sign(c, o);
    shadow(c, 0, -2, 30, 9, 0.45); for (const x of [-20, 20]) poly(c, [[x - 7, 1], [x - 7, -17], [x + 7, -17], [x + 7, 1]], [120, 86, 82], { marks: 8, wob: 0.2 }); poly(c, [[-31, -16], [-27, -23], [29, -23], [32, -16]], [160, 118, 98], { marks: 12, wob: 0.2, dir: 0 }); snow(c, [[-30, -20], [-18, -23]], 2.6); poly(c, [[2, -20], [4, -25], [20, -25], [19, -20]], [92, 86, 112], { marks: 1, wob: 0.1 }); poly(c, [[5, -23], [7, -26.4], [17, -26.4], [16, -23]], PAPER, { marks: 0, wob: 0.1 });
    oval(c, -5, -22, 3, 2.8, [58, 78, 130], { marks: 0 }); line(c, [[-5, -24], [0, -36]], PAPER, 1.6); line(c, [[-17, -22], [-19, -36], [-12, -42]], [204, 158, 88], 2); poly(c, [[-17, -38], [-12, -45], [-5, -40]], [76, 128, 120], { marks: 1 }); glow(c, -10, -36, 34, 0.9); for (const s of [-1, 1]) for (const x of [-20, 20]) poly(c, [[x + s * 4 - 1, 1], [x + s * 4, 8], [x + s * 4 + 1, 1]], [206, 226, 246], { marks: 0, wob: 0.1 });
  };
})();
