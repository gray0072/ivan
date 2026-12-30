'use strict';

// Starglass — the painter's hand of art/: gouache shapes with one light from the upper left, crooked edges, brush marks inside, snow
// on top, warm windows. All drawings use ground pixels (32 a tile), the origin at the foot of the thing, y up is negative.
// Everything is seeded: the same thing looks the same every time.
const Brush = (() => {
  const css = (c, a = 1) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const SNOW = [212, 216, 238], SNOW_DARK = [142, 148, 198], NIGHT = [40, 36, 88], WARM = [255, 238, 214], LAMP = [255, 196, 104];
  let seed = 1, n = 0;
  const start = (s) => { seed = s | 0; n = 0; };
  const rnd = (a = 0, b = 1) => a + (b - a) * hash2(n++, seed, 401);

  // a crooked outline through points: straight sides with a slight belly, soft corners
  function trace(c, pts, wob = 0.8, open = false) {
    const P = pts.map((p) => [p[0] + rnd(-wob, wob), p[1] + rnd(-wob, wob)]);
    c.beginPath();
    c.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i <= P.length - (open ? 1 : 0); i++) {
      const a = P[i - 1], b = P[i % P.length], mx = (a[0] + b[0]) / 2 + rnd(-wob, wob), my = (a[1] + b[1]) / 2 + rnd(-wob, wob);
      c.quadraticCurveTo(mx, my, b[0], b[1]);
    }
    if (!open) c.closePath();
  }

  // paints the current path as a body: base colour, light from the left, cool shade on the right, brush marks along `dir`
  function body(c, col, box, o = {}) {
    const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0;
    c.fillStyle = css(col); c.fill();
    c.save(); c.clip();
    const marks = o.marks === undefined ? Math.min(60, 8 + w * h / 60) : o.marks, dir = o.dir === undefined ? 1.45 : o.dir;
    for (let i = 0; i < marks; i++) {
      const x = rnd(x0, x1), y = rnd(y0, y1), l = rnd(3, 9), a = dir + rnd(-0.3, 0.3);
      c.strokeStyle = css(rnd() < 0.5 ? mix(col, WARM, 0.4) : mix(col, NIGHT, 0.5), rnd(0.08, 0.26)); c.lineWidth = rnd(0.8, 2.6); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    const k = o.shade === undefined ? 1 : o.shade, g = c.createLinearGradient(x0, y0 + h * 0.2, x1, y0 + h * 0.55);
    if (o.round) { g.addColorStop(0, css(NIGHT, 0.12 * k)); g.addColorStop(0.24, css(WARM, 0.42 * k)); g.addColorStop(0.5, css(col, 0)); g.addColorStop(0.95, css(NIGHT, 0.62 * k)); g.addColorStop(1, css([92, 104, 170], 0.5 * k)); }
    else { g.addColorStop(0, css(WARM, 0.32 * k)); g.addColorStop(0.45, css(col, 0)); g.addColorStop(1, css(NIGHT, 0.5 * k)); }
    c.fillStyle = g; c.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
    const v = c.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, css(WARM, 0.12 * k)); v.addColorStop(0.5, css(NIGHT, 0)); v.addColorStop(1, css(NIGHT, 0.34 * k));
    c.fillStyle = v; c.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
    c.restore();
  }
  const boxOf = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
  function poly(c, pts, col, o = {}) { trace(c, pts, o.wob === undefined ? 0.7 : o.wob); body(c, col, boxOf(pts), o); }
  function oval(c, x, y, rx, ry, col, o = {}) { c.beginPath(); c.ellipse(x, y, rx, ry, o.turn || 0, 0, 7); body(c, col, [x - rx, y - ry, x + rx, y + ry], { round: true, ...o }); }
  function line(c, pts, col, w, a = 1) { c.strokeStyle = css(col, a); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; trace(c, pts, 0.2, true); c.stroke(); }

  // the soft shadow of a thing, to the lower right
  function shadow(c, x, y, rx, ry, a = 0.42) {
    c.save(); c.translate(x + rx * 0.22, y + ry * 0.16); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 1); g.addColorStop(0, css([34, 32, 82], a)); g.addColorStop(0.55, css([34, 32, 82], a * 0.62)); g.addColorStop(1, css([34, 32, 82], 0));
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  // snow lying along a line from a to b (a roof edge, a wall top): lumps, thicker in the middle, blue below
  function snow(c, pts, th = 3) {
    const top = [], low = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], k = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 5));
      for (let j = 0; j <= k; j++) { const t = j / k, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, e = Math.min(1, 4 * (i + t) / (pts.length - 1), 4 * (pts.length - 1 - i - t) / (pts.length - 1) + 0.2); top.push([x, y - th * e * rnd(0.7, 1.1)]); low.unshift([x, y + th * 0.7 * e * rnd(0.1, 1.2)]); }
    }
    const all = [...top, ...low];
    c.beginPath(); c.moveTo((all[0][0] + all[all.length - 1][0]) / 2, (all[0][1] + all[all.length - 1][1]) / 2);
    for (let i = 0; i < all.length; i++) { const a = all[i], b = all[(i + 1) % all.length]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    c.closePath();
    const b = boxOf(all), g = c.createLinearGradient(b[0], b[1], b[2] * 0.4 + b[0] * 0.6, b[3]);
    g.addColorStop(0, css([238, 234, 240])); g.addColorStop(0.6, css(SNOW)); g.addColorStop(1, css(SNOW_DARK)); c.fillStyle = g; c.fill();
  }
  function glow(c, x, y, r, a = 0.6, col = LAMP) {
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(0.35, css(col, a * 0.4)); g.addColorStop(1, css(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // a window: lit (warm, with a glow) or dark; round top
  function win(c, x, y, w, h, lit, flat) {
    c.beginPath();
    if (flat) c.rect(x - w / 2, y - h, w, h); else { c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y); c.closePath(); }
    if (lit) { const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, '#ffd98c'); g.addColorStop(1, '#ff9f45'); c.fillStyle = g; c.fill(); glow(c, x, y - h / 2, Math.max(w, h) * 1.6, 0.42); }
    else { c.fillStyle = css([36, 36, 72]); c.fill(); c.fillStyle = css([110, 122, 176], 0.35); c.fillRect(x - w / 2, y - h * 0.75, w * 0.4, 1); }
  }
  function lamp(c, x, y, r, lit = true) {
    c.fillStyle = css([54, 44, 62]); c.fillRect(x - r * 0.7, y - r * 1.5, r * 1.4, r * 0.6);
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = lit ? '#ffdd98' : css([84, 88, 122]); c.fill();
    if (lit) glow(c, x, y, r * 5, 0.55);
  }
  // the owner's mark: a swallow-tailed amber pennant with a lamp (you), a square grey banner with an empty seal (the Regent)
  function flag(c, x, y, h, owner) {
    line(c, [[x, y], [x, y - h]], [70, 58, 74], 1.6);
    if (owner === 'you') { poly(c, [[x + 0.5, y - h + 1], [x + 15, y - h + 3], [x + 10, y - h + 6], [x + 15, y - h + 10], [x + 0.5, y - h + 10]], [232, 150, 62], { marks: 5 }); lamp(c, x, y - h - 1, 2); }
    else if (owner) { poly(c, [[x + 0.5, y - h + 1], [x + 10, y - h + 1], [x + 10, y - h + 15], [x + 0.5, y - h + 15]], [92, 84, 116], { marks: 5, wob: 0.2 }); c.beginPath(); c.arc(x + 5.4, y - h + 7.5, 2.8, 0, 7); c.strokeStyle = css([196, 190, 214]); c.lineWidth = 1.1; c.stroke(); }
    else { c.fillStyle = css([120, 112, 128]); c.fillRect(x - 1, y - h - 2, 2, 2); }
  }
  // a hut with a crooked gable roof seen a little from above: the front wall [x0, x1], its foot y, wall and roof heights
  function hut(c, x0, x1, y, wall, roof, col, roofCol, o = {}) {
    const m = (x0 + x1) / 2 + (o.lean || 0), e = 4;
    poly(c, [[x0, y], [x0 + 1, y - wall], [m, y - wall - roof * 0.9], [x1 - 1, y - wall], [x1, y]], col, { dir: o.dir, wob: 0.6 });
    if (o.beams !== false) for (const t of [0.04, 0.96]) line(c, [[x0 + (x1 - x0) * t, y], [x0 + (x1 - x0) * t, y - wall + 1]], mix(col, NIGHT, 0.45), 2);
    poly(c, [[x0 - e, y - wall + 3], [m - 1, y - wall - roof - 3], [m + 1.5, y - wall - roof + 4], [x0 + 1, y - wall + 5]], roofCol, { shade: 0.5 });
    poly(c, [[x1 + e, y - wall + 3], [m, y - wall - roof - 3], [m - 1.5, y - wall - roof + 4], [x1 - 1, y - wall + 5]], mix(roofCol, NIGHT, 0.35), { shade: 0.5 });
    snow(c, [[x0 - e + 1, y - wall + 0.5], [m, y - wall - roof - 5], [x1 + e - 1, y - wall + 0.5]], o.snow || 3);
  }
  return { css, mix, start, rnd, trace, body, poly, oval, line, shadow, snow, glow, win, lamp, flag, hut, SNOW, SNOW_DARK, NIGHT, WARM, LAMP };
})();
