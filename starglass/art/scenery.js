'use strict';

// Starglass — trees, bushes and stones: many painted variants each, so a wood never shows a stamp (used by render/ground.js, which
// chooses variant, size and side by the place). Sizes are in ground pixels; the foot is at (0, 0).
const SceneryArt = (() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, NIGHT, WARM } = Brush;
  const KINDS = {                   // [variants, half width, height, room below the foot]
    spruce: [12, 24, 74, 12], young: [6, 15, 40, 8], birch: [6, 24, 66, 10], larch: [6, 24, 62, 10], dead: [8, 24, 60, 10], bush: [5, 14, 18, 7], rock: [8, 18, 22, 8], stump: [3, 10, 12, 6]
  };

  // a spruce: skirts of drooping branches from the bottom up, each with a lit left side and snow where it lies
  function spruce(c, h, w) {
    const lean = rnd(-3, 3), base = mix(mix([38, 70, 84], [66, 74, 112], rnd()), [74, 98, 98], rnd(0, 0.45)), heavy = rnd(), tiers = Math.round(h / 10);
    shadow(c, 0, 0, w * 1.15, w * 0.42, 0.5);
    poly(c, [[-2.4, 1], [-1.6, -h * 0.3], [1.6, -h * 0.3], [2.6, 1]], [66, 52, 66], { marks: 3 });
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, y = -h * (0.1 + t * 0.74), r = w * Math.pow(1 - t, 0.85) * rnd(0.84, 1.1) + 2.4, x = lean * t, up = h * 0.27 * (1 - t * 0.35);
      const pts = [], k = Math.max(4, Math.round(r / 2.8));
      for (let j = 0; j <= k; j++) { const a = -1 + 2 * j / k; pts.push([x + a * r + rnd(-1, 1), y + (1 - a * a) * r * 0.24 + (j & 1 ? -2 : 1.6) + rnd(-1, 1)]); }
      pts.push([x + r * 0.32, y - up * 0.62], [x + lean / tiers, y - up], [x - r * 0.36, y - up * 0.6]);
      poly(c, pts, mix(base, [128, 150, 172], t * 0.18), { wob: 0.5, dir: 1.2, marks: 8 + r, shade: 1.15 });
      for (let j = 0, m = 1 + Math.round(r / 7 * (0.4 + heavy)); j < m; j++) {      // snow on the boughs, more on the lit side
        const a = rnd(-0.86, 0.5), rx = rnd(2.4, 3.2 + r * 0.26), yy = y - up * 0.5 * (1 - Math.abs(a)) + Math.abs(a) * 0.5 - rnd(0, 2);
        c.beginPath(); c.ellipse(x + a * r, yy, rx, rnd(1, 2.2), a * 0.55, 0, 7); c.fillStyle = css(a < 0.05 ? mix([206, 210, 234], [150, 164, 200], rnd()) : [120, 134, 184], rnd(0.5, 0.86)); c.fill();
      }
    }
  }
  function twigs(c, x, y, a, l, w, col, tips, deep) {
    const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
    line(c, [[x, y], [X, Y]], col, w);
    if (deep <= 0) { tips.push([X, Y]); return; }
    for (let i = 0, k = rnd() < 0.35 ? 3 : 2; i < k; i++) twigs(c, X, Y, a + rnd(-0.75, 0.75), l * rnd(0.58, 0.82), w * 0.62, col, tips, deep - 1);
  }
  function leafy(c, h, w, kind) {
    const tips = [], bark = kind === 'birch' ? [196, 190, 208] : kind === 'dead' ? [62, 56, 78] : [82, 62, 70];
    shadow(c, 0, 0, w * 0.9, w * 0.34, kind === 'dead' ? 0.32 : 0.42);
    twigs(c, 0, 1, -1.57 + rnd(-0.12, 0.12), h * 0.34, kind === 'birch' ? 3 : 3.8, bark, tips, kind === 'larch' ? 2 : 3);
    if (kind === 'birch') for (let i = 0; i < 4; i++) { c.fillStyle = css([58, 50, 74], 0.7); c.fillRect(rnd(-1.6, 0), -rnd(2, h * 0.32), 2, 1); }
    if (kind === 'larch') {          // the last leaves, the colour of a lamp seen from far
      for (const pass of [0, 1, 2]) for (const [x, y] of tips) for (let i = 0; i < 4; i++) {
        c.beginPath(); c.ellipse(x + rnd(-8, 8) - pass, y + rnd(-6, 6) - pass, rnd(2.4, 5.2) - pass * 0.8, rnd(1.8, 3.6) - pass * 0.5, rnd(0, 3), 0, 7);
        c.fillStyle = css([[92, 70, 82], [146, 100, 84], [190, 138, 98]][pass], pass ? 0.72 : 0.9); c.fill();
      }
    } else for (const [x, y] of tips) if (rnd() < 0.7) { c.beginPath(); c.ellipse(x - 0.4, y - 0.6, rnd(1.2, 2.8), rnd(0.8, 1.4), rnd(-0.5, 0.5), 0, 7); c.fillStyle = css(kind === 'dead' ? [150, 148, 176] : [222, 222, 240], 0.85); c.fill(); }
  }
  function rock(c, w, h) {
    shadow(c, 0, 0, w * 1.1, w * 0.4, 0.4);
    const p = [[-w, 1], [-w * rnd(0.8, 0.95), -h * rnd(0.35, 0.6)], [-w * rnd(0.2, 0.5), -h * rnd(0.85, 1)], [w * rnd(0.1, 0.4), -h * rnd(0.8, 1)], [w * rnd(0.7, 0.95), -h * rnd(0.3, 0.5)], [w, 1], [0, 3]];
    poly(c, p, mix([92, 90, 126], [118, 108, 132], rnd()), { wob: 1, dir: 0.9, shade: 1.2 });
    line(c, [p[2], [p[2][0] + w * 0.35, -h * 0.4], [p[5][0] * 0.3, 0]], NIGHT, 0.9, 0.4);
    snow(c, [[p[1][0] * 0.96, p[1][1]], p[2], p[3], [p[4][0] * 0.9, p[4][1] - 1]], h * 0.12 + 1);
  }
  function draw(c, kind, v) {
    start(v * 97 + kind.length * 1013 + kind.charCodeAt(0));
    if (kind === 'spruce') spruce(c, rnd(54, 70), rnd(15, 20));
    else if (kind === 'young') spruce(c, rnd(26, 36), rnd(9, 12));
    else if (kind === 'birch' || kind === 'larch' || kind === 'dead') leafy(c, rnd(44, 56), 20, kind);
    else if (kind === 'rock') rock(c, rnd(6, 14), rnd(7, 17));
    else if (kind === 'bush') {
      shadow(c, 0, 0, 12, 4.4, 0.35);
      for (let i = 0; i < 16; i++) { const a = rnd(-2.6, -0.5), l = rnd(6, 14); line(c, [[rnd(-4, 4), 0], [Math.cos(a) * l, Math.sin(a) * l]], mix([84, 72, 96], [126, 104, 104], rnd()), rnd(0.8, 1.6), 0.95); }
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(rnd(-8, 5), rnd(-10, -4), rnd(1.4, 2.6), rnd(0.8, 1.3), 0, 0, 7); c.fillStyle = css([190, 196, 226], 0.75); c.fill(); }
    } else { shadow(c, 0, 0, 9, 3.4, 0.35); poly(c, [[-5, 1], [-4, -7], [4, -7.5], [5.4, 1]], [92, 70, 78], { marks: 8 }); oval(c, 0, -7.4, 4.4, 1.9, [178, 146, 122], { shade: 0.4 }); snow(c, [[-4, -8], [2, -8.6]], 2); }
  }
  return { KINDS, draw };
})();
