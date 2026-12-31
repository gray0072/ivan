'use strict';

// Starglass — a drawing of our own for every artifact (data/artifacts*.js), told by its name and its line, in the hand and the light of the
// map (art/brush.js). Common, fine, rare and relic pieces differ by the light round them, never by a frame. Every drawing lives in a box of
// 64 × 64 with the middle at (0, 0). Used by ui/gear.js, ui/shelf.js and, on the map, by art/objects.js. Pictures: tools/artifact-sheet.js; the check: `artifacts`.
//   Art.artifact(c, id, { size, t, bare })       size = px of the box, t = seconds (the light breathes; without it it stands still), bare = no light behind
//   Art.artifactLight(c, rank, { size, t })      only the light · ArtifactArt.KIND[id](c) the drawing itself
const ArtifactArt = (() => {
  const { css, mix, start, rnd, body, poly, oval, line, shadow, snow, glow, NIGHT, WARM } = Brush;
  const BRASS = [222, 170, 92], COPPER = [206, 122, 80], IRON = [142, 148, 176], STEEL = [184, 194, 216], LEATHER = [138, 88, 68], DARKLEATHER = [92, 60, 60], WOOD = [156, 112, 82], DARKWOOD = [96, 68, 72];
  const PAPER = [238, 230, 216], RED = [206, 72, 62], ICE = [176, 214, 240], GREEN = [116, 148, 96], CREAM = [240, 226, 200], TWO = Math.PI * 2, INK = [44, 44, 82];

  // ── small pieces ──
  const form = (c, col, box, o, path) => { c.beginPath(); path(); c.closePath(); body(c, col, box, o); };
  const at = (c, x, y, a, f) => { c.save(); c.translate(x, y); if (a) c.rotate(a); f(); c.restore(); };
  function spark(c, x, y, r, a = 0.95, col = [255, 250, 226]) { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.24 : r; c.lineTo(x + Math.cos(i * Math.PI / 4 - Math.PI / 2) * q, y + Math.sin(i * Math.PI / 4 - Math.PI / 2) * q); } c.closePath(); c.fillStyle = css(col, a); c.fill(); }
  function flame(c, x, y, s) { glow(c, x, y - 6 * s, 20 * s, 0.75); for (const [k, col] of [[1, [240, 122, 58]], [0.68, [255, 196, 92]], [0.36, [255, 248, 214]]]) { c.beginPath(); c.moveTo(x + 0.6 * s, y - 13 * s * k); c.bezierCurveTo(x + 6 * s * k, y - 5 * s * k, x + 4.4 * s * k, y, x, y); c.bezierCurveTo(x - 4.4 * s * k, y, x - 5 * s * k, y - 5 * s * k, x + 0.6 * s, y - 13 * s * k); c.fillStyle = css(col); c.fill(); } }
  function letter(c, x, y, w, h, a, seal = RED) { at(c, x, y, a, () => { poly(c, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], PAPER, { marks: 4, wob: 0.3, shade: 0.5 }); line(c, [[-w / 2 + 0.6, -h / 2 + 0.6], [0, h * 0.08], [w / 2 - 0.6, -h / 2 + 0.6]], [158, 142, 152], 0.9, 0.8); if (seal) { c.beginPath(); c.arc(0, h * 0.1, Math.min(w, h) * 0.17, 0, 7); c.fillStyle = css(seal); c.fill(); } }); }
  function drop(c, x, y, s, col = ICE) { c.beginPath(); c.moveTo(x, y - 5 * s); c.bezierCurveTo(x + 4 * s, y, x + 3 * s, y + 3 * s, x, y + 3 * s); c.bezierCurveTo(x - 3 * s, y + 3 * s, x - 4 * s, y, x, y - 5 * s); c.fillStyle = css(col, 0.92); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - 1 * s, y + 0.4 * s, 0.8 * s, 0, 7); c.fill(); }
  const puddle = (c, x, y, rx, ry) => { const g = c.createLinearGradient(x - rx, y, x + rx, y); g.addColorStop(0, 'rgba(200,232,250,.85)'); g.addColorStop(1, 'rgba(96,132,196,.55)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(240,250,255,.8)'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(x - rx * 0.1, y - ry * 0.1, rx * 0.62, ry * 0.5, 0, 2.6, 5.4); c.stroke(); };
  // a ring for a finger, a little from above: the far side dark, the near one lit from the left
  function band(c, x, y, rx, ry, w, col) {
    c.lineCap = 'butt';
    const arc = (a, b, k, kol, al = 1, d = 0) => { c.beginPath(); c.ellipse(x, y + d, rx, ry, 0, a, b); c.lineWidth = k; c.strokeStyle = css(kol, al); c.stroke(); };
    arc(Math.PI * 0.94, Math.PI * 2.06, w * 0.86, mix(col, NIGHT, 0.55)); arc(Math.PI * 1.1, Math.PI * 1.7, w * 0.3, mix(col, NIGHT, 0.25), 0.7, 1);
    arc(-0.12, Math.PI + 0.12, w, col); arc(-0.12, 0.85, w, mix(col, NIGHT, 0.5), 0.6); arc(1.7, 2.9, w * 0.42, mix(col, WARM, 0.75), 0.85, -w * 0.12); arc(0.3, Math.PI - 0.1, w * 0.2, mix(col, NIGHT, 0.6), 0.5, w * 0.36);
  }
  function bell(c, w, h, col, y = 0) {
    form(c, col, [-w, y - h, w, y], { round: true, dir: 1.5 }, () => { c.moveTo(-w, y - 2); c.bezierCurveTo(-w * 0.62, y - h * 0.3, -w * 0.72, y - h * 0.96, 0, y - h); c.bezierCurveTo(w * 0.72, y - h * 0.96, w * 0.62, y - h * 0.3, w, y - 2); c.quadraticCurveTo(0, y + 5, -w, y - 2); });
    c.beginPath(); c.ellipse(0, y - 0.8, w * 0.93, 3.2, 0, 0, 7); c.fillStyle = css(mix(col, NIGHT, 0.72)); c.fill(); c.strokeStyle = css(mix(col, WARM, 0.45)); c.lineWidth = 1.5; c.stroke();
  }
  // a cape on a peg: shoulders at y0, the hem at y1, folds between
  function cape(c, col, o = {}) {
    const w = o.w || 23, y0 = o.top || -20, y1 = o.hem || 25, l = o.lean || 0;
    form(c, col, [-w, y0, w + l, y1], { dir: 1.5, marks: 46 }, () => { c.moveTo(-6, y0); c.bezierCurveTo(-15, y0 + 3, -17, y0 + 14, -w, y1 - 3); c.quadraticCurveTo(-w * 0.62 + l * 0.6, y1 + 4, -w * 0.4 + l, y1 - 1); c.quadraticCurveTo(-1 + l, y1 + 5, w * 0.4 + l, y1 - 1); c.quadraticCurveTo(w * 0.7 + l, y1 + 4, w + l, y1 - 4); c.bezierCurveTo(17 + l * 0.4, y0 + 14, 15, y0 + 3, 6, y0); c.quadraticCurveTo(0, y0 + 4, -6, y0); });
    for (const [a, b] of [[-8, -15], [-3, -5], [5, 9], [9, 17]]) line(c, [[a, y0 + 13], [(a + b) / 2 + l * 0.3, y0 + 27], [b + l * 0.9, y1 - 3]], mix(col, NIGHT, 0.55), 1.4, 0.6);
    line(c, [[-10, y0 + 5], [-15, y0 + 20], [-19, y1 - 9]], mix(col, WARM, 0.55), 1.8, 0.6);
  }
  const stitches = (c, x0, y0, x1, y1, col, n = 6) => { for (let i = 0; i < n; i++) { const a = i / n, b = a + 0.55 / n; line(c, [[x0 + (x1 - x0) * a, y0 + (y1 - y0) * a], [x0 + (x1 - x0) * b, y0 + (y1 - y0) * b]], col, 1, 0.9); } };
  const dot = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = css(col); c.fill(); c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.38, 0, 7); c.fillStyle = css(mix(col, [255, 255, 255], 0.7), 0.9); c.fill(); };
  // a small key hanging down from (x, y)
  function key(c, x, y, l, a, col, round) { at(c, x, y, a, () => { c.strokeStyle = css(col); c.lineWidth = 1.9; c.beginPath(); if (round) c.arc(0, 3, 2.7, 0, 7); else c.rect(-2.6, 0.6, 5.2, 4.6); c.stroke(); line(c, [[0, 6], [0, l]], col, 2); line(c, [[0, l - 0.6], [3.2, l - 0.6]], col, 2); line(c, [[0, l - 3.6], [2.4, l - 3.6]], col, 1.6); line(c, [[-0.7, 7], [-0.7, l - 1]], mix(col, WARM, 0.8), 0.7, 0.8); }); }

  const KIND = {
    // ── the first six (mission 1 and the land everywhere) ──
    wickhat(c) {                                   // it smells of soup: a felt hat, and on its crown the end of a candle
      shadow(c, 0, 22, 27, 6, 0.4); oval(c, 0, 17, 28, 8.5, [96, 74, 104], { turn: -0.06, dir: 0.1 });
      form(c, [122, 92, 122], [-16, -10, 16, 18], { dir: 1.4 }, () => { c.moveTo(-17, 15); c.bezierCurveTo(-15, 0, -14, -9, -8, -10); c.quadraticCurveTo(0, -5, 9, -11); c.bezierCurveTo(14, -8, 15, 2, 17, 14); c.quadraticCurveTo(0, 21, -17, 15); });
      line(c, [[-16.4, 11], [0, 16], [16.4, 10]], COPPER, 4.6); line(c, [[-15.6, 9.8], [-6, 13]], mix(COPPER, WARM, 0.6), 1.3); poly(c, [[9, 8], [16, 6], [17, 12], [11, 14]], [232, 196, 120], { marks: 2, wob: 0.4 });
      poly(c, [[-5, -7], [-5, -17], [5, -18], [5.4, -8]], CREAM, { round: true, marks: 6, wob: 0.5 }); for (const [x, l] of [[-5, 8], [-1, 5], [4.6, 11]]) { line(c, [[x, -14], [x + 0.4, -14 + l]], CREAM, 3); dot(c, x + 0.4, -14 + l, 1.8, CREAM); }
      line(c, [[0, -17], [0.4, -20]], DARKWOOD, 1.4); flame(c, 0.4, -18.4, 0.86);
    },
    soot(c) {                                      // for looking at things that look back: one of them does
      shadow(c, 0, 20, 26, 5, 0.34); line(c, [[-25, -1], [-22, -14], [-8, -17]], mix(BRASS, NIGHT, 0.3), 2.2); line(c, [[25, -1], [22, -14], [8, -17]], mix(BRASS, NIGHT, 0.45), 2.2);
      for (const s of [-1, 1]) { const x = s * 14; oval(c, x, 3, 12.4, 12.4, [52, 48, 66], { marks: 22, dir: 0.7 }); if (s > 0) { c.save(); c.beginPath(); c.arc(x, 3, 11.4, 0, 7); c.clip(); c.lineCap = 'round'; c.strokeStyle = 'rgba(150,196,222,.95)'; c.lineWidth = 9; c.beginPath(); c.moveTo(x - 9, 9); c.quadraticCurveTo(x, -1, x + 10, -3); c.stroke(); c.restore(); } c.beginPath(); c.arc(x, 3, 12.4, 0, 7); c.strokeStyle = css(BRASS); c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(x, 3, 12.4, 3.2, 4.8); c.strokeStyle = css(mix(BRASS, WARM, 0.75)); c.lineWidth = 1.3; c.stroke(); }
      line(c, [[-3, 0], [0, -3], [3, 0]], BRASS, 3);
      c.beginPath(); c.ellipse(-14, 3, 6.6, 3.9, -0.1, 0, 7); c.fillStyle = css([252, 226, 150]); c.fill(); dot(c, -13, 3, 2.7, [40, 34, 56]); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(rnd(-26, 26), rnd(14, 21), rnd(0.8, 2), 0, 7); c.fillStyle = css([36, 32, 50], 0.8); c.fill(); }
    },
    bluebell(c) {                                  // the sound nobody runs away from
      line(c, [[-3, -12], [-17, -20], [-15, -28], [0, -26], [15, -28], [17, -20], [3, -12]], [70, 118, 204], 3.2); line(c, [[-4, -13.4], [-16, -21], [-14, -26.6]], [168, 204, 255], 1.1, 0.8);
      bell(c, 18, 31, [236, 184, 92], 19); line(c, [[-12.4, 9], [0, 12], [12.4, 9]], mix(BRASS, NIGHT, 0.35), 1.8); dot(c, 0, 23, 4, [150, 96, 70]);
      for (const s of [-1, 1]) form(c, [82, 134, 220], [-12, -18, 12, -6], { marks: 6 }, () => { c.moveTo(0, -12); c.bezierCurveTo(s * 4, -21, s * 14, -19, s * 12, -11); c.bezierCurveTo(s * 11, -6, s * 4, -8, 0, -12); }); dot(c, 0, -12, 2.8, [58, 98, 184]);
      for (const s of [-1, 1]) for (const [r, a] of [[25, 0.7], [30, 0.4]]) { c.beginPath(); c.arc(0, 6, r, s > 0 ? -0.32 : Math.PI - 0.32, s > 0 ? 0.32 : Math.PI + 0.32); c.strokeStyle = css([255, 226, 160], a); c.lineWidth = 1.8; c.lineCap = 'round'; c.stroke(); }
    },
    postcloak(c) {                                 // every short cut, none of the inns: letters in the pocket, snow on the shoulders
      shadow(c, 0, 26, 24, 5, 0.36); cape(c, [66, 108, 112]); poly(c, [[-13, -12], [-17, 0], [0, 6], [17, 0], [13, -12], [5, -20], [-5, -20]], [82, 130, 130], { marks: 20 }); line(c, [[-16.4, 0.4], [0, 6.4], [16.4, 0.4]], BRASS, 1.8);
      for (const y of [-11, -4]) dot(c, 0, y, 2, BRASS); poly(c, [[-12, 11], [-1, 13], [-2, 22], [-13, 20]], [52, 86, 94], { marks: 5, wob: 0.4 }); letter(c, -9, 9.6, 9, 6.4, -0.24); letter(c, -4.6, 10, 8, 6, 0.2, [84, 120, 190]); line(c, [[-12.4, 12.4], [-1, 14.2]], [130, 176, 172], 1.4);
      poly(c, [[-7, -18], [-5, -25], [5, -25], [7, -18], [0, -15]], [52, 86, 94], { marks: 6 }); snow(c, [[-15, -9], [-9, -17], [-5, -20]], 2.8); snow(c, [[5, -20], [10, -16], [15, -8]], 2.6);
      c.beginPath(); c.arc(11, 14, 4.4, 0, 7); c.strokeStyle = css(BRASS); c.lineWidth = 2; c.stroke(); line(c, [[7, 16], [3.6, 19]], BRASS, 2); line(c, [[14.4, 11], [18.6, 8]], BRASS, 3);
    },
    quilt(c) {                                     // nine quilts, all of them Greta
      shadow(c, 0, 26, 22, 5, 0.38); const COL = [[208, 88, 74], [240, 196, 110], [92, 140, 150], [126, 158, 104], [222, 142, 92], [128, 98, 156], [236, 214, 176], [84, 116, 170], [198, 96, 118]];
      c.save(); c.beginPath(); c.moveTo(-13, -24); c.quadraticCurveTo(-9, -8, 0, 2); c.quadraticCurveTo(9, -8, 13, -24); c.lineTo(20, -22); c.quadraticCurveTo(15, -10, 20, -4); c.quadraticCurveTo(22, 10, 21, 22); c.lineTo(7, 25); c.lineTo(0, 17); c.lineTo(-7, 25); c.lineTo(-21, 22); c.quadraticCurveTo(-22, 10, -20, -4); c.quadraticCurveTo(-15, -10, -20, -22); c.closePath(); c.clip();
      for (let i = 0; i < 9; i++) { const x = -22 + (i % 3) * 14.8, y = -25 + Math.floor(i / 3) * 17; poly(c, [[x, y], [x + 15.4, y], [x + 15.4, y + 17.6], [x, y + 17.6]], COL[i], { marks: 10, wob: 0.8, shade: 0.7 }); for (let k = 0; k < 3; k++) { const X = x + 4 + k * 4, Y = y + 5 + (k % 2) * 6; if (i % 3 === 0) dot(c, X, Y, 1.2, CREAM); else if (i % 3 === 1) line(c, [[X - 1.6, Y], [X + 1.6, Y]], NIGHT, 1.2, 0.4); else line(c, [[X, y + 1], [X, y + 17]], WARM, 1, 0.35); } }
      for (const x of [-7.2, 7.6]) stitches(c, x, -24, x, 25, [255, 246, 226], 8); for (const y of [-8, 9]) stitches(c, -21, y, 21, y, [255, 246, 226], 8); c.restore();
      line(c, [[-13, -24], [-9, -9], [0, 2], [9, -9], [13, -24]], [248, 230, 196], 2.4); line(c, [[0, 2], [0, 17]], NIGHT, 1.2, 0.6); for (const y of [5, 10, 15]) dot(c, 2.6, y, 1.9, BRASS);
    },
    spanner(c) {                                   // fits every bolt and most arguments
      shadow(c, 0, 24, 22, 5, 0.32); at(c, 0, 0, 0.72, () => {
        poly(c, [[-3.6, -16], [3.6, -16], [3, 20], [-3, 20]], STEEL, { round: true, dir: 1.57, wob: 0.3 }); line(c, [[0, -11], [0, 15]], mix(IRON, NIGHT, 0.3), 1.8, 0.7);
        form(c, STEEL, [-11, -34, 11, -14], { dir: 1.2 }, () => { c.moveTo(-4, -14); c.bezierCurveTo(-13, -18, -13, -28, -8, -33); c.lineTo(-3.6, -31); c.lineTo(-4, -24); c.lineTo(0, -22); c.lineTo(4, -24); c.lineTo(4.6, -31); c.lineTo(8.6, -33); c.bezierCurveTo(13, -28, 13, -18, 4, -14); }); line(c, [[-9.6, -30], [-10.4, -23], [-6, -17]], [250, 250, 255], 1.6, 0.8);
        c.beginPath(); c.arc(0, 25, 6.6, 0, 7); c.lineWidth = 5; c.strokeStyle = css(STEEL); c.stroke(); c.beginPath(); c.arc(0, 25, 7.6, 2.6, 4.4); c.lineWidth = 1.4; c.strokeStyle = '#fff'; c.stroke(); });
      at(c, -13, 16, 0.3, () => { line(c, [[-3, -1], [-3, 5]], RED, 1.6); poly(c, [[-9, 5], [-3, 3], [3, 6], [2, 12], [-8, 11]], CREAM, { marks: 2, wob: 0.3 }); line(c, [[-6, 7.6], [0, 8.4]], INK, 0.9, 0.7); });
      c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(17 + Math.cos(i * 1.047) * 6.2, 15 + Math.sin(i * 1.047) * 5.6); c.closePath(); body(c, BRASS, [11, 9, 23, 21], { marks: 4 }); c.beginPath(); c.arc(17, 15, 2.6, 0, 7); c.fillStyle = css(NIGHT, 0.75); c.fill();
    },
    potlid(c) {                                    // the pot is still looking for it
      shadow(c, 2, 24, 25, 5, 0.4); oval(c, 0, 0, 27, 26, mix(COPPER, NIGHT, 0.28), { marks: 10 }); oval(c, -0.6, -0.8, 24.6, 23.6, COPPER, { dir: 0.8, marks: 60 }); for (const r of [19, 12.6]) { c.beginPath(); c.ellipse(-0.4, -0.4, r, r * 0.95, 0, 0, 7); c.strokeStyle = css(mix(COPPER, NIGHT, 0.4), 0.6); c.lineWidth = 1.3; c.stroke(); c.beginPath(); c.ellipse(0, 0.6, r, r * 0.95, 0, 2.6, 4.6); c.strokeStyle = css([255, 226, 190], 0.8); c.lineWidth = 1.4; c.stroke(); }
      oval(c, 1.4, 1.6, 8, 7.4, mix(DARKWOOD, NIGHT, 0.4), { marks: 0 }); oval(c, 0, -1, 7.4, 6.8, WOOD, { marks: 8 }); dot(c, -2.4, -3.2, 1.6, [255, 236, 206]);
      for (const [x, y, a] of [[13, -12, 0.6], [-14, 11, 0.3]]) { c.beginPath(); c.ellipse(x, y, 3.6, 2.4, a, 0, 7); c.fillStyle = css(mix(COPPER, NIGHT, 0.45), 0.7); c.fill(); }       // dents
      line(c, [[8, 23], [8.6, 27.6]], [232, 176, 92], 3); dot(c, 8.6, 28, 2, [232, 176, 92]);
    },
    keybelt(c) {                                   // a hundred small boxes, somewhere
      c.beginPath(); c.ellipse(0, -9, 25, 12, 0, Math.PI * 0.98, TWO + 0.06); c.strokeStyle = css(DARKLEATHER); c.lineWidth = 6; c.stroke();
      c.beginPath(); c.ellipse(0, -9, 25, 12, 0, -0.08, Math.PI + 0.08); c.strokeStyle = css(LEATHER); c.lineWidth = 7.4; c.stroke(); c.strokeStyle = css(mix(LEATHER, WARM, 0.55), 0.9); c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, -11.4, 25, 12, 0, 1.4, 3); c.stroke();
      const K = [[-21, 0, 14, 0.2, BRASS, 1], [-13, 3, 20, 0.07, STEEL, 0], [-4.6, 5, 16, 0.02, COPPER, 1], [11, 4, 22, -0.05, BRASS, 1], [18, 1, 15, -0.14, IRON, 0], [23.4, -3, 12, -0.3, COPPER, 1]]; for (const [x, y, l, a, col, r] of K) key(c, x, y, l, a, col, r);
      poly(c, [[-3, -2], [9, -2.6], [9.4, 8], [-2.6, 8.4]], BRASS, { marks: 5, wob: 0.4 }); poly(c, [[0, 0.8], [6, 0.6], [6.2, 5.2], [0.2, 5.4]], DARKLEATHER, { marks: 1, wob: 0.2 }); line(c, [[3, 3], [9.6, 3]], [250, 226, 170], 1.6);
    },
    meltring(c) {                                  // always a little wet
      puddle(c, 1, 23, 22, 5); band(c, 0, 1, 18, 14, 9, [150, 204, 238]); for (const a of [2.8, 2.2, 1.6, 0.9, 0.4]) spark(c, Math.cos(a) * 18, 1 + Math.sin(a) * 14, 1.8, 0.8);
      form(c, [206, 234, 250], [-9, -28, 9, -8], { dir: 1.2, marks: 8, shade: 0.8 }, () => { c.moveTo(-8, -11); c.lineTo(-9, -20); c.lineTo(-2, -28); c.lineTo(6, -25); c.lineTo(9, -16); c.lineTo(5, -9); c.closePath(); }); line(c, [[-9, -20], [0, -18], [6, -25]], [255, 255, 255], 1.1, 0.9); line(c, [[0, -18], [-1, -9]], [255, 255, 255], 1, 0.7);
      drop(c, -13, 19.6, 0.9); drop(c, 9, 21, 1.2); drop(c, 15, 12, 0.7);
    },
    thimble(c) {                                   // the smallest armour in the arsenal, with a lance of its own size
      shadow(c, 0, 22, 21, 6, 0.42); line(c, [[23, -26], [-25, 20]], STEEL, 2.2); line(c, [[22, -25.6], [0, -5]], [255, 255, 255], 0.8, 0.8); c.beginPath(); c.ellipse(20.4, -23.6, 2.4, 1.2, -0.76, 0, 7); c.fillStyle = css(NIGHT); c.fill();
      line(c, [[20, -23], [26, -14], [20, -6], [26, 2], [22, 10]], RED, 1.6);
      form(c, COPPER, [-15, -20, 15, 22], { round: true, dir: 1.5 }, () => { c.moveTo(-15, 19); c.lineTo(-11.4, -9); c.bezierCurveTo(-10, -21, 10, -21, 11.4, -9); c.lineTo(15, 19); c.quadraticCurveTo(0, 26, -15, 19); });
      for (let r = 0; r < 5; r++) for (let i = -3; i <= 3; i++) { const y = -13 + r * 5.4, w = (8.6 + r * 0.8) * 0.96; const x = Math.sin((i + (r % 2) * 0.5) * 0.42) * w; if (Math.abs(x) > w * 0.95) continue; c.beginPath(); c.ellipse(x, y + 2.2 * (1 - (x / 14) * (x / 14)), 1.5 * (1 - Math.abs(x) / 26), 1.5, 0, 0, 7); c.fillStyle = css([120, 60, 50], 0.75); c.fill(); }
      line(c, [[-14.6, 14.6], [0, 19.8], [14.6, 14.6]], mix(COPPER, NIGHT, 0.4), 1.4); line(c, [[-15, 18.8], [0, 24], [15, 18.8]], mix(COPPER, WARM, 0.55), 2.4);
    },
    corkboots(c) {                                 // two stoppers one can walk in
      shadow(c, 2, 23, 27, 6, 0.42); const CORK = [204, 160, 112]; for (const [x, y, k] of [[6, -3, 0.94], [-6, 2, 1]]) at(c, x, y, 0, () => { c.scale(k, k);
        poly(c, [[-14, 15], [22, 15], [22, 21], [-14, 21]], [148, 104, 76], { marks: 8, wob: 0.6 }); form(c, CORK, [-13, -24, 22, 16], { dir: 0.3, marks: 26 }, () => { c.moveTo(-12, -23); c.lineTo(5, -24); c.lineTo(6, -2); c.bezierCurveTo(16, 0, 22, 4, 21, 15.6); c.lineTo(-14, 15.6); c.quadraticCurveTo(-11, -4, -12, -23); });
        for (let i = 0; i < 20; i++) { c.beginPath(); c.ellipse(rnd(-11, 5), rnd(-20, 13), rnd(0.6, 1.7), rnd(0.5, 1.1), rnd(0, 3), 0, 7); c.fillStyle = css([112, 74, 62], 0.65); c.fill(); } for (const Y of [-15, -9, -3]) { line(c, [[-2, Y], [6, Y + 2.4]], RED, 1.7); } line(c, [[-12.6, -21], [5.6, -22]], [240, 214, 170], 3.4); }); snow(c, [[8, 6], [14, 9]], 1.8);
    },
    matches(c) {                                   // saved in the evening: one of them could not wait
      shadow(c, 0, 25, 24, 5, 0.42); line(c, [[-17, -4], [-24, -18], [-8, -27], [10, -26], [22, -14], [18, -2]], DARKLEATHER, 3.2);
      for (const [x, a, l] of [[-12, -0.3, 19], [-6, -0.1, 23], [0, 0.04, 20], [6, 0.18, 24], [12, 0.34, 18]]) at(c, x, 0, a, () => { line(c, [[0, 4], [0, -l + 3]], [236, 204, 150], 3); line(c, [[-0.8, 4], [-0.8, -l + 4]], [255, 240, 208], 0.9); oval(c, 0, -l, 2.9, 3.8, RED, { marks: 2 }); }); at(c, 6, 0, 0.18, () => flame(c, 0, -22, 0.82));
      poly(c, [[-20, -3], [20, -3], [21, 21], [16, 25], [-17, 25], [-21, 21]], LEATHER, { marks: 34, dir: 0.4 }); poly(c, [[-21, -5], [21, -5], [19, 9], [0, 14], [-19, 9]], mix(LEATHER, WARM, 0.14), { marks: 20, dir: 0.2 }); stitches(c, -17.4, 7.6, 0, 12, [240, 208, 160], 6); stitches(c, 0, 12, 17.4, 7.6, [240, 208, 160], 6); poly(c, [[-4, 9], [4, 9], [4, 18], [-4, 18]], BRASS, { marks: 3, wob: 0.3 }); dot(c, 0, 13.4, 1.5, NIGHT);
    },
    firstlens(c) {                                 // two hundred bad ones lie round it
      shadow(c, 0, 24, 25, 5, 0.38); for (let i = 0; i < 11; i++) { const x = rnd(-26, 26), y = rnd(17, 25); poly(c, [[x, y], [x + rnd(2, 6), y - rnd(1, 4)], [x + rnd(3, 6), y + rnd(1, 3)]], [130, 156, 190], { marks: 0, wob: 0.3, shade: 0.6 }); }
      line(c, [[16, 8], [23, 14], [18, 20], [25, 25]], BRASS, 1.7); const g = c.createRadialGradient(-7, -11, 2, 0, -3, 21); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#d7f2fb'); g.addColorStop(0.72, '#86bfe2'); g.addColorStop(1, '#5a7fc0'); c.beginPath(); c.arc(0, -4, 20, 0, 7); c.fillStyle = g; c.fill();
      c.save(); c.clip(); for (const [i, col] of [[0, 'rgba(255,150,120,.55)'], [1, 'rgba(255,226,130,.55)'], [2, 'rgba(150,230,170,.5)'], [3, 'rgba(150,170,255,.5)']]) { c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-6 + i * 2.4, 20); c.lineTo(17 + i * 2.4, -10); c.stroke(); } c.restore();
      c.beginPath(); c.arc(0, -4, 20.6, 0, 7); c.strokeStyle = css(BRASS); c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(0, -4, 21, 2.7, 4.7); c.strokeStyle = css([255, 240, 200]); c.lineWidth = 1.5; c.stroke(); line(c, [[-12, -9], [-7, -16]], [255, 255, 255], 3); spark(c, 9, -14, 5.4); spark(c, -5, 7, 2.6, 0.8);
    },
    pointer(c) {                                   // the enemy feels examined
      shadow(c, 0, 25, 22, 4.6, 0.3); at(c, 0, 0, 0.74, () => {
        poly(c, [[-2, -12], [2, -12], [2.8, 32], [-2.8, 32]], WOOD, { round: true, dir: 1.57, wob: 0.3 }); for (const y of [-9, 21, 27]) line(c, [[-3, y], [3, y]], BRASS, 2.4);
        poly(c, [[-5, -10], [-5.4, -20], [5.4, -20], [5, -10]], [66, 72, 108], { marks: 5, wob: 0.4 }); line(c, [[-5, -11.4], [5, -11.4]], CREAM, 2.6);        // a cuff
        form(c, [250, 234, 216], [-6, -40, 7, -19], { marks: 5, shade: 0.7 }, () => { c.moveTo(-5, -20); c.lineTo(-5, -28); c.lineTo(-4, -40); c.quadraticCurveTo(-1.6, -42.6, 0.4, -40); c.lineTo(0.6, -29.6); c.quadraticCurveTo(7, -30, 6, -20); c.closePath(); }); line(c, [[1, -27], [5.4, -27]], [170, 130, 130], 1, 0.8); line(c, [[1, -23.6], [5.4, -23.6]], [170, 130, 130], 1, 0.8); });
      c.beginPath(); c.arc(20, -20, 9.6, 2.9, 7.6); c.strokeStyle = 'rgba(244,246,255,.75)'; c.lineWidth = 1.5; c.setLineDash([3.2, 2.6]); c.stroke(); c.setLineDash([]); line(c, [[-25, -20], [-14, -20]], [244, 246, 255], 1.5, 0.7); line(c, [[-25, -15], [-17, -15]], [244, 246, 255], 1.5, 0.7); line(c, [[-25, -10], [-20, -10]], [244, 246, 255], 1.5, 0.5);
    },
    almanac(c) {                                   // the last pages are blank, and there are more and more of them
      shadow(c, 0, 25, 26, 5, 0.42); for (const [x, y, a] of [[20, -22, 0.5], [26, -8, 0.8], [13, -27, 0.16]]) at(c, x, y, a, () => poly(c, [[-6, -4], [6, -5], [6, 4], [-6, 5]], PAPER, { marks: 2, wob: 0.6, shade: 0.5 }));
      poly(c, [[-18, 22], [-17, -16], [20, -20], [20, 19]], [226, 214, 200], { marks: 0, wob: 0.3 }); for (let i = 0; i < 6; i++) line(c, [[-16, 23 - i * 0.7], [20 - i * 0.2, 20 - i * 0.9]], [150, 136, 150], 0.6, 0.6); for (let i = 0; i < 5; i++) line(c, [[15 + i * 1.2, -17], [15.6 + i * 1.2, 20]], [160, 146, 156], 0.6, 0.6);
      poly(c, [[-21, 21], [-20, -20], [14, -23], [14, 18]], [58, 84, 140], { marks: 36, dir: 0.4 }); line(c, [[-18.6, 20], [-18, -20]], [38, 54, 104], 3); line(c, [[-13, 14], [-12.6, -15], [10, -17], [10, 12], [-13, 14]], BRASS, 1.3, 0.9);
      oval(c, -1.6, -5, 7.2, 7.2, [250, 202, 104], { marks: 4 }); for (let i = 0; i < 10; i++) { const a = i * 0.628; line(c, [[-1.6 + Math.cos(a) * 8.8, -5 + Math.sin(a) * 8.8], [-1.6 + Math.cos(a) * 11, -5 + Math.sin(a) * 11]], [250, 202, 104], 1.4); } c.beginPath(); c.arc(1.4, -6.6, 5.8, 0, 7); c.fillStyle = css([58, 84, 140]); c.fill(); spark(c, 2.6, -6.6, 2.4); line(c, [[4, 17], [5, 28], [8, 25], [10, 29]], RED, 2.6);
    },
    // ── the wood of mission 3 ──
    acorncap(c) {                                  // ask no squirrel
      shadow(c, 0, 24, 21, 5, 0.38); line(c, [[-19, 6], [-15, 22], [0, 27], [15, 22], [19, 6]], LEATHER, 2.6); dot(c, 0, 27, 2.6, BRASS); line(c, [[1, -18], [3, -25], [9, -28]], [122, 88, 66], 4.4); line(c, [[2, -22], [7, -27.4]], [202, 160, 116], 1.2);
      form(c, [172, 122, 80], [-25, -20, 25, 12], { round: true, dir: 0.5 }, () => { c.moveTo(-25, 8); c.bezierCurveTo(-26, -15, -12, -20, 0, -20); c.bezierCurveTo(12, -20, 26, -15, 25, 8); c.quadraticCurveTo(0, 16, -25, 8); });
      for (let r = 0; r < 5; r++) for (let i = -5; i <= 5; i++) { const y = -14 + r * 5.6, w = Math.sqrt(Math.max(0, 1 - Math.pow((y - 7) / 28, 2))) * 25; const x = Math.sin((i + (r % 2) * 0.5) * 0.3) * w; c.beginPath(); c.arc(x, y + 3 * (1 - (x / 26) * (x / 26)), 3.1, 0.2, 2.9); c.strokeStyle = css([98, 64, 58], 0.72); c.lineWidth = 1.3; c.stroke(); }
      line(c, [[-24.6, 8.4], [0, 14.6], [24.6, 8.4]], [226, 184, 130], 2.8); at(c, 21, 0, 0.5, () => { form(c, GREEN, [-4, -16, 4, 2], { marks: 6 }, () => { c.moveTo(0, 2); c.bezierCurveTo(-7, -5, -3, -13, 1, -17); c.bezierCurveTo(6, -11, 6, -4, 0, 2); }); line(c, [[0, 1], [1, -14]], [200, 220, 160], 0.9); });
    },
    barkcoat(c) {                                  // birch, borrowed until spring; it has begun to sprout
      shadow(c, 0, 26, 23, 5, 0.38); const BARK = [226, 220, 220]; for (const s of [-1, 1]) poly(c, [[s * 11, -21], [s * 23, -12], [s * 27, 9], [s * 19, 11], [s * 14, -3]], mix(BARK, NIGHT, s > 0 ? 0.3 : 0.06), { marks: 14, dir: 0 });
      poly(c, [[-8, -23], [8, -23], [15, -17], [14, 4], [19, 25], [3, 26], [0, 22], [-4, 26], [-19, 25], [-14, 4], [-15, -17]], BARK, { marks: 30, dir: 0, wob: 0.8 }); line(c, [[1, -14], [0, 22]], [88, 74, 92], 1.6);
      for (let i = 0; i < 24; i++) { const x = rnd(-13, 13), y = rnd(-17, 22), w = rnd(1.6, 4.6); line(c, [[x - w / 2, y], [x + w / 2, y + rnd(-0.4, 0.4)]], [72, 62, 82], rnd(0.8, 1.7), 0.85); } for (const [x, y] of [[-23, -2], [-21, 4], [21, -3], [23, 3]]) line(c, [[x - 2, y], [x + 2, y]], [72, 62, 82], 1.4, 0.8);
      poly(c, [[-9, -24], [0, -14], [9, -24], [5, -27], [-5, -27]], [164, 116, 92], { marks: 5 }); for (const y of [-8, 1, 10]) { oval(c, 3.4, y, 2.5, 2.1, [136, 92, 74], { marks: 0 }); }
      line(c, [[-12, -19], [-15, -26], [-20, -29]], [128, 94, 80], 1.8); for (const [x, y, a] of [[-21, -28, -0.9], [-16, -28, 0.4], [-14, -23, 1.2]]) { c.beginPath(); c.ellipse(x, y, 4, 2.1, a, 0, 7); c.fillStyle = css([150, 190, 98]); c.fill(); }
    },
    ladle(c) {                                     // everybody gets some
      shadow(c, -4, 25, 22, 5, 0.38); line(c, [[2, 6], [14, -14], [21, -27]], mix(COPPER, NIGHT, 0.2), 4.8); line(c, [[1, 4], [13, -15], [20, -27]], mix(COPPER, WARM, 0.6), 1.5); line(c, [[21, -27], [26, -28], [27, -23]], COPPER, 3.4);
      form(c, COPPER, [-25, 3, 11, 25], { round: true, dir: 0.6 }, () => { c.moveTo(-25, 5); c.bezierCurveTo(-24, 30, 10, 30, 11, 5); c.closePath(); }); c.beginPath(); c.ellipse(-7, 5, 18, 6, 0, 0, 7); c.fillStyle = css([238, 166, 84]); c.fill(); c.strokeStyle = css(mix(COPPER, WARM, 0.55)); c.lineWidth = 2; c.stroke();
      at(c, -11, 4, -0.2, () => { line(c, [[0, 1], [0, -4]], CREAM, 3.4); c.beginPath(); c.ellipse(0, -5, 5.6, 4, 0, Math.PI, TWO); c.closePath(); c.fillStyle = css(RED); c.fill(); dot(c, -2, -7, 0.9, CREAM); dot(c, 2, -6.4, 0.8, CREAM); }); for (const [x, y] of [[0, 4], [3, 6.6], [-3, 7.6]]) { c.beginPath(); c.ellipse(x, y, 2, 1, 0.3, 0, 7); c.fillStyle = css(GREEN); c.fill(); }
      c.lineCap = 'round'; for (const [x, a] of [[-17, 0.55], [-8, 0.75], [0, 0.5]]) { c.strokeStyle = 'rgba(255,240,220,' + a + ')'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, -5); c.bezierCurveTo(x - 6, -11, x + 5, -16, x - 1, -24); c.stroke(); }
    },
    beelamp(c) {                                   // the bees regard themselves as staff
      shadow(c, 0, 27, 20, 4.6, 0.4); glow(c, 0, 4, 27, 0.8); c.beginPath(); c.arc(0, -20, 6.6, 3.2, 6.2); c.strokeStyle = css(DARKWOOD); c.lineWidth = 2.4; c.stroke(); poly(c, [[-14, -13], [-4, -21], [4, -21], [14, -13]], mix(COPPER, NIGHT, 0.25), { marks: 8 });
      poly(c, [[-14, -12], [14, -12], [16, 21], [-16, 21]], [255, 224, 150], { marks: 0, shade: 0.3, wob: 0.3 }); for (let i = 0; i < 5; i++) { const w = [5.4, 8.4, 10.4, 11.2, 11][i]; oval(c, 0, -4.6 + i * 5.4, w, 3.9, mix([226, 164, 78], [250, 204, 116], i % 2 * 0.6), { marks: 6, dir: 0 }); } c.beginPath(); c.ellipse(0, 15.4, 3, 2.7, 0, 0, 7); c.fillStyle = css([74, 46, 54]); c.fill();
      for (const x of [-15, 15]) line(c, [[x * 0.95, -12], [x * 1.06, 21]], DARKWOOD, 2.4); poly(c, [[-18, 20], [18, 20], [17, 26], [-17, 26]], mix(COPPER, NIGHT, 0.25), { marks: 8 }); line(c, [[-16, -12.6], [16, -12.6]], DARKWOOD, 2.2);
      for (const [x, y, a] of [[-22, -8, 0.4], [22, -1, -0.5], [15, -25, -0.2], [-24, 13, 0.1]]) at(c, x, y, a, () => { c.fillStyle = 'rgba(236,246,255,.85)'; c.beginPath(); c.ellipse(-1, -3, 2.4, 3.4, -0.5, 0, 7); c.ellipse(2, -3, 2.2, 3.2, 0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 0, 4.4, 2.9, 0, 0, 7); c.fillStyle = css([248, 190, 70]); c.fill(); for (const X of [-1.4, 1.2]) line(c, [[X, -2.4], [X, 2.4]], [60, 42, 52], 1.3); });
    },
    treering(c) {                                  // one of four hundred
      shadow(c, 0, 25, 19, 5, 0.38); band(c, 0, 8, 17, 14, 9, [150, 104, 80]); for (let i = 0; i < 9; i++) { const a = 0.3 + i * 0.3; line(c, [[Math.cos(a) * 14.6, 8 + Math.sin(a) * 12], [Math.cos(a + 0.12) * 20, 8 + Math.sin(a + 0.12) * 16.4]], [84, 58, 62], 1, 0.7); }
      oval(c, 0, -11, 16, 13, [118, 82, 74], { marks: 12 }); oval(c, 0, -11.6, 13.6, 10.8, [230, 188, 136], { marks: 6 }); for (let r = 1; r < 6; r++) { c.beginPath(); c.ellipse(-0.8 + r * 0.16, -11.6, r * 2.3, r * 1.82, 0.12, 0, 7); c.strokeStyle = css([148, 98, 72], 0.85); c.lineWidth = 1; c.stroke(); } dot(c, -0.8, -11.6, 1.2, [148, 98, 72]);
      line(c, [[11, -20], [15, -26]], [118, 82, 74], 1.6); at(c, 17, -26, 0.6, () => { form(c, [142, 180, 96], [-3, -7, 9, 3], { marks: 3 }, () => { c.moveTo(-3, 1); c.bezierCurveTo(0, -8, 7, -8, 10, -5); c.bezierCurveTo(9, 2, 2, 5, -3, 1); }); line(c, [[-2, 0.6], [8, -4.4]], [220, 236, 180], 0.8); });
    },
    mailbag(c) {                                   // mostly bills
      shadow(c, 0, 26, 25, 5, 0.42); for (const [x, y, a, s] of [[-13, -17, -0.4, RED], [-3, -21, 0.1, [84, 120, 190]], [9, -19, 0.45, RED], [16, -12, 0.9, [110, 150, 100]]]) letter(c, x, y, 14, 10, a, s);
      form(c, [186, 158, 124], [-24, -14, 24, 26], { dir: 1.3 }, () => { c.moveTo(-15, -13); c.bezierCurveTo(-30, 2, -27, 25, -15, 26); c.lineTo(16, 26); c.bezierCurveTo(28, 24, 29, 2, 15, -13); c.quadraticCurveTo(0, -8, -15, -13); }); line(c, [[-15, -12], [0, -7.6], [15, -12]], [122, 88, 76], 3.6); line(c, [[-14, -13], [0, -9]], [236, 208, 164], 1.2);
      c.beginPath(); c.arc(0, 9, 7.4, 0, 7); c.strokeStyle = css([122, 74, 72]); c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(-1, 9, 3.4, 0.6, 5.6); c.lineWidth = 2; c.stroke(); line(c, [[2, 9], [6, 6.6]], [122, 74, 72], 2.6);
      for (const [x, l] of [[-20, 8], [-15, 5], [12, 6], [17, 9], [21, 5]]) poly(c, [[x - 1.9, 0 - Math.abs(x) * 0.18], [x + 1.9, 0 - Math.abs(x) * 0.18], [x + 0.2, l]], [204, 230, 250], { marks: 1, wob: 0.2, shade: 0.4 }); snow(c, [[-23, 0], [-17, -9], [-13, -12]], 2.4);
    },
    // ── the river of mission 2 ──
    ferryskates(c) {                               // he leaves in the winter
      shadow(c, 0, 25, 27, 4.6, 0.34); line(c, [[-6, -22], [2, -28], [8, -20]], [84, 134, 190], 2.2); for (const [x, y] of [[8, -4], [-6, 3]]) at(c, x, y, 0, () => {
        line(c, [[-15, 17], [17, 17], [22, 12], [21, 7], [17.4, 8.6]], [214, 226, 244], 2.8); line(c, [[-14, 16.4], [15, 16.4]], [255, 255, 255], 0.9); for (const X of [-9, 7]) line(c, [[X, 11], [X, 17]], IRON, 2.8); poly(c, [[-14, 8], [15, 8], [15, 11.6], [-13, 11.6]], WOOD, { marks: 6, wob: 0.3, dir: 0 });
        form(c, [130, 80, 70], [-13, -19, 15, 9], { marks: 20 }, () => { c.moveTo(-12, -18); c.lineTo(2, -19); c.lineTo(3, -4); c.bezierCurveTo(10, -3, 15, 1, 14.6, 8); c.lineTo(-13, 8); c.quadraticCurveTo(-10, -4, -12, -18); }); for (const Y of [-13, -8, -3]) line(c, [[-3, Y], [3.4, Y + 2]], CREAM, 1.5); line(c, [[-12.4, -16.6], [2, -17.6]], [226, 206, 186], 3.6); });
    },
    tollpurse(c) {                                 // nobody remembers the third
      shadow(c, 0, 25, 24, 5, 0.42); form(c, [112, 82, 140], [-20, -14, 20, 24], { dir: 1.4, round: true }, () => { c.moveTo(-6, -11); c.bezierCurveTo(-23, -3, -25, 23, -12, 24); c.lineTo(12, 24); c.bezierCurveTo(25, 23, 23, -3, 6, -11); c.closePath(); });
      poly(c, [[-6, -11], [-13, -22], [-6, -19], [0, -25], [6, -19], [13, -22], [6, -11]], [138, 104, 166], { marks: 8 }); line(c, [[-8, -11], [0, -8.6], [8, -11]], BRASS, 3); line(c, [[7, -10], [15, -5], [14, 3]], BRASS, 1.7); line(c, [[6, -10], [19, -11], [21, -4]], BRASS, 1.7); dot(c, 14, 4, 2, BRASS); dot(c, 21, -3, 2, BRASS);
      for (const x of [-5.4, 0, 5.4]) line(c, [[x, 2], [x, 14]], [250, 214, 130], 2.6); line(c, [[-9, 1.6], [9, 1.6]], [250, 214, 130], 1.8); line(c, [[-9, 14.6], [9, 14.6]], [250, 214, 130], 1.8);
      for (const [x, y] of [[-20, 23], [18, 24], [25, 21]]) { oval(c, x, y + 1.2, 5.4, 3, mix(BRASS, NIGHT, 0.4), { marks: 0 }); oval(c, x, y, 5.4, 3, [250, 206, 112], { marks: 3 }); }
    },
    ferrylamp(c) {                                 // still waiting for the last passenger
      glow(c, 0, 0, 30, 0.85); for (const [y, w, a] of [[23, 25, 0.7], [27, 17, 0.45]]) { c.strokeStyle = 'rgba(150,196,236,' + a + ')'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (let x = -w; x < w; x += 8) { c.moveTo(x, y); c.quadraticCurveTo(x + 4, y - 3.6, x + 8, y); } c.stroke(); }
      line(c, [[-22, -26], [0, -27], [2, -19]], [196, 164, 124], 3); line(c, [[-22, -26], [-14, -26.4]], [120, 88, 74], 5); poly(c, [[-9, -12], [-6, -19], [6, -19], [9, -12]], BRASS, { marks: 5 }); oval(c, 0, 1.6, 14, 13.6, [255, 216, 132], { marks: 0, shade: 0.35 }); flame(c, 0, 9, 1);
      c.strokeStyle = css(mix(BRASS, NIGHT, 0.32)); c.lineWidth = 2; for (const k of [0.45, 1]) { c.beginPath(); c.ellipse(0, 1.6, 14 * k, 13.8, 0, 0, 7); c.stroke(); } line(c, [[-14, 2], [14, 2]], mix(BRASS, NIGHT, 0.32), 2); poly(c, [[-13, 14], [13, 14], [15, 20], [-15, 20]], BRASS, { marks: 6 }); line(c, [[-10, 15.6], [6, 15.6]], [255, 240, 200], 1.1, 0.9);
    },
    icegauge(c) {                                  // two marks: yes, and swim
      form(c, [198, 224, 244], [-24, 12, 24, 27], { marks: 14, dir: 0.2, shade: 0.8 }, () => { c.moveTo(-25, 20); c.lineTo(-15, 13); c.lineTo(3, 15); c.lineTo(17, 12); c.lineTo(26, 20); c.lineTo(15, 27); c.lineTo(-14, 27); c.closePath(); }); c.beginPath(); c.ellipse(0, 19, 7, 3, 0, 0, 7); c.fillStyle = css([54, 84, 150]); c.fill();
      poly(c, [[-4.6, 20], [-4.6, -26], [4.6, -26], [4.6, 20]], [244, 236, 224], { round: true, marks: 12, wob: 0.3 }); for (const y of [-26, -12, 2]) poly(c, [[-4.8, y], [4.8, y], [4.8, y + 7], [-4.8, y + 7]], RED, { round: true, marks: 3, wob: 0.2 }); dot(c, 0, -28, 3.4, BRASS);
      at(c, 15, -15, 0, () => { line(c, [[-10, 0], [-6, 0]], WOOD, 2.4); poly(c, [[-6, -7], [10, -7], [10, 6], [-6, 6]], WOOD, { marks: 5, wob: 0.6 }); line(c, [[-2, -0.6], [1, 2.6], [7, -4]], [190, 236, 160], 2.6); });
      at(c, -15, 1, 0, () => { line(c, [[10, 0], [6, 0]], WOOD, 2.4); poly(c, [[-10, -7], [6, -7], [6, 6], [-10, 6]], WOOD, { marks: 5, wob: 0.6 }); for (const y of [-2.4, 2]) { c.strokeStyle = 'rgba(176,220,255,1)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, y); c.quadraticCurveTo(-5, y - 3.4, -2, y); c.quadraticCurveTo(1, y + 3.4, 4, y); c.stroke(); } });
    },
    longscarf(c) {                                 // knitted without looking up, and not finished
      shadow(c, 0, 25, 25, 5, 0.4); const A = [214, 98, 78], B = [246, 214, 148], C = [92, 138, 160], P = [[-20, -21], [19, -19], [-19, -10], [20, -5], [-20, 3], [19, 9], [-18, 17], [16, 22]], w = 8.6;
      for (let i = 0; i < P.length - 1; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1]; for (let k = 0; k < 6; k++) { const a = k / 6, b = (k + 1.06) / 6, col = [A, B, C][(i * 6 + k) % 3], X = (t) => x0 + (x1 - x0) * t, Y = (t) => y0 + (y1 - y0) * t; poly(c, [[X(a), Y(a) - w / 2], [X(b), Y(b) - w / 2], [X(b), Y(b) + w / 2], [X(a), Y(a) + w / 2]], mix(col, NIGHT, i % 2 ? 0.16 : 0), { marks: 4, dir: 1.5, wob: 0.3, shade: 0.4 }); } line(c, [[x0, y0 + w / 2], [x1, y1 + w / 2]], NIGHT, 1.2, 0.35); }
      for (const y of [18, 21, 24]) line(c, [[16, y], [22, y + 1.4]], C, 1.7); line(c, [[-28, -10], [-8, -30]], [236, 206, 160], 2.4); line(c, [[-27, -28], [-6, -14]], [236, 206, 160], 2.4); dot(c, -28, -10, 2.4, RED); dot(c, -27, -28, 2.4, RED);
    },
    sailcloak(c) {                                 // leans a little to the east
      shadow(c, 4, 26, 24, 5, 0.36); cape(c, [222, 208, 184], { lean: 8, w: 21 }); poly(c, [[-13, -4], [-1, -14], [1, 3]], [198, 104, 84], { marks: 8 }); poly(c, [[3, 4], [16, 0], [18, 14], [6, 17]], [116, 144, 168], { marks: 8 }); poly(c, [[-15, 9], [-5, 6], [-4, 17], [-16, 19]], [238, 200, 132], { marks: 8 });
      for (const [a, b, d, e] of [[-13, -4, -1, -14], [-1, -14, 1, 3], [1, 3, -13, -4], [3, 4, 16, 0], [16, 0, 18, 14], [18, 14, 6, 17], [6, 17, 3, 4], [-15, 9, -5, 6], [-5, 6, -4, 17], [-4, 17, -16, 19]]) stitches(c, a, b, d, e, [86, 66, 84], 5);
      line(c, [[-6, -20], [0, -16], [6, -20]], [150, 112, 86], 3.4); line(c, [[0, -16], [-3, -8]], [150, 112, 86], 1.8); line(c, [[0, -16], [4, -7]], [150, 112, 86], 1.8); for (const x of [-17, -6, 6, 18, 27]) { c.beginPath(); c.arc(x + 0.5, 21.4 - (x === 27 ? 2 : 0), 1.7, 0, 7); c.strokeStyle = css(BRASS); c.lineWidth = 1.3; c.stroke(); } for (const y of [-22, -15]) { c.strokeStyle = 'rgba(224,236,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(14, y); c.quadraticCurveTo(22, y - 4, 28, y - 1); c.stroke(); }
    },
    // ── under the ice (mission 4) ──
    echolamp(c) {                                  // light it, and below another one lights
      const lampOf = (warm) => { c.beginPath(); c.arc(0, -25, 3.6, 3, 6.4); c.strokeStyle = css(warm ? BRASS : [120, 140, 204]); c.lineWidth = 1.8; c.stroke(); poly(c, [[-8, -18], [-3, -23], [3, -23], [8, -18]], warm ? BRASS : [104, 122, 190], { marks: 4 }); poly(c, [[-7.6, -18], [7.6, -18], [9.6, -5], [-9.6, -5]], warm ? [255, 224, 146] : [130, 190, 250], { marks: 0, shade: 0.25, wob: 0.3 }); for (const s of [-1, 1]) line(c, [[s * 7.6, -18], [s * 9.6, -5]], warm ? mix(BRASS, NIGHT, 0.35) : [84, 100, 172], 1.7); poly(c, [[-11.6, -5.4], [11.6, -5.4], [10.6, -1.6], [-10.6, -1.6]], warm ? BRASS : [104, 122, 190], { marks: 4, wob: 0.3 }); };
      glow(c, 0, -11, 27, 0.8); lampOf(true); flame(c, 0, -6.4, 0.72); c.save(); c.scale(1, -1); glow(c, 0, -13, 26, 0.75, [110, 170, 255]); lampOf(false); for (const [k, col] of [[1, '#6fb0ff'], [0.55, '#e8f6ff']]) { c.beginPath(); c.moveTo(0, -6 - 10 * k); c.bezierCurveTo(4.4 * k, -9, 3.4 * k, -6, 0, -6); c.bezierCurveTo(-3.4 * k, -6, -4.4 * k, -9, 0, -6 - 10 * k); c.fillStyle = col; c.fill(); } c.restore();
      poly(c, [[-29, 0.6], [-20, -2], [-6, -0.6], [8, -2.2], [21, -0.8], [29, 1], [18, 3], [2, 2], [-16, 3.4]], [226, 242, 255], { marks: 6, dir: 0, shade: 0.4 }); for (const [x, y, r] of [[-20, -20, 3], [21, -16, 2.2], [22, 18, 3], [-19, 21, 2.2]]) spark(c, x, y, r, 0.9, y > 0 ? [190, 220, 255] : [255, 244, 206]);
    },
    icepick(c) {                                   // he is only never on time
      shadow(c, 0, 26, 22, 4.6, 0.32); at(c, -1, 0, -0.42, () => { poly(c, [[-2.6, -20], [2.6, -20], [3.4, 29], [-3, 29]], WOOD, { round: true, dir: 1.57 }); for (const y of [17, 21, 25]) line(c, [[-3.4, y], [3.6, y + 1.4]], [84, 116, 150], 2);
        form(c, IRON, [-27, -27, 27, -10], { dir: 0.1 }, () => { c.moveTo(-28, -10); c.quadraticCurveTo(-14, -26, 0, -26); c.quadraticCurveTo(15, -26, 26, -13); c.lineTo(23, -11); c.quadraticCurveTo(12, -19, 0, -18.4); c.quadraticCurveTo(-13, -18, -28, -10); }); line(c, [[-25, -12.6], [-13, -21.6], [0, -24.4], [10, -23]], [244, 248, 255], 1.5, 0.9); poly(c, [[-5, -27], [5, -27], [5, -17], [-5, -17]], mix(IRON, NIGHT, 0.3), { marks: 4, wob: 0.4 });
        for (const [x, y, l] of [[-19, -14.4, 6], [-13, -17, 8], [14, -17, 7], [20, -14, 5]]) poly(c, [[x - 1.7, y], [x + 1.7, y], [x, y + l]], [208, 234, 252], { marks: 0, wob: 0.2, shade: 0.4 }); });
      line(c, [[-3, -4], [6, 0], [13, 5]], BRASS, 1.4); oval(c, 15, 14, 9.4, 9.4, BRASS, { marks: 5 }); c.beginPath(); c.arc(15, 14, 6.8, 0, 7); c.fillStyle = css([250, 242, 224]); c.fill(); line(c, [[15, 14], [15, 9.4]], INK, 1.5); line(c, [[15, 14], [18.6, 16]], INK, 1.5); dot(c, 15, 3.8, 2, BRASS);
    },
    mothveil(c) {                                  // one keeps looking for it on one's own head
      glow(c, 0, -2, 28, 0.3, [190, 200, 255]); c.save(); c.beginPath(); c.moveTo(0, -25); c.bezierCurveTo(-15, -25, -16, -10, -18, 4); c.bezierCurveTo(-20, 14, -25, 20, -27, 25); c.quadraticCurveTo(-18, 21, -13, 27); c.quadraticCurveTo(-6, 21, 0, 27); c.quadraticCurveTo(7, 21, 13, 27); c.quadraticCurveTo(19, 21, 27, 25); c.bezierCurveTo(23, 18, 20, 12, 18, 2); c.bezierCurveTo(16, -12, 14, -25, 0, -25); c.closePath();
      const g = c.createLinearGradient(-20, -20, 22, 26); g.addColorStop(0, 'rgba(250,246,255,.92)'); g.addColorStop(0.55, 'rgba(198,196,236,.72)'); g.addColorStop(1, 'rgba(140,146,206,.6)'); c.fillStyle = g; c.fill(); c.clip(); for (const x of [-20, -13, -6, 1, 8, 15, 22]) { c.beginPath(); c.moveTo(x * 0.3, -24); c.quadraticCurveTo(x * 0.8, 0, x * 1.15, 27); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.stroke(); } c.restore();
      for (const s of [-1, 1]) { oval(c, s * 11, 11, 5, 6, [226, 178, 132], { marks: 3 }); c.beginPath(); c.arc(s * 11, 11, 2.6, 0, 7); c.fillStyle = css([74, 62, 112]); c.fill(); dot(c, s * 11 - 0.6, 10, 0.9, [255, 255, 255]); } line(c, [[-13, -11], [0, -7], [13, -11]], BRASS, 2); dot(c, 0, -7, 2.6, [140, 190, 240]);
      for (const [x, y, k] of [[21, -18, 1], [-23, -12, 0.8]]) at(c, x, y, 0.3, () => { c.scale(k, k); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 4, -8, s * 10, -6, s * 7, 0); c.bezierCurveTo(s * 8, 5, s * 3, 6, 0, 1); c.fillStyle = css([228, 220, 244]); c.fill(); dot(c, s * 5, -2.4, 1.2, [150, 120, 160]); } line(c, [[0, -3], [0, 4]], [120, 100, 140], 1.8); });
    },
    wetslippers(c) {                               // in a hurry, in the wrong shoes, and somebody has moved in
      puddle(c, 0, 21, 28, 6); for (const [x, y, k] of [[9, -5, 0.94], [-7, 6, 1]]) at(c, x, y, -0.06, () => { c.scale(k, k); poly(c, [[-17, 10], [19, 10], [18, 13.4], [-16, 13.4]], [122, 78, 66], { marks: 4, wob: 0.4 }); c.beginPath(); c.ellipse(-8, 0, 9.4, 4, -0.1, 0, 7); c.fillStyle = css([72, 36, 62]); c.fill();
        form(c, [156, 58, 88], [-18, -8, 20, 11], { marks: 20 }, () => { c.moveTo(-17, 0); c.quadraticCurveTo(-8, 6, 1, -1); c.quadraticCurveTo(5, -9, 10, -7); c.bezierCurveTo(17, -4, 21, 3, 19, 10.4); c.lineTo(-17, 10.4); c.closePath(); }); line(c, [[-17, 0], [-8, 5], [1, -1]], [250, 210, 124], 1.8); spark(c, 10.4, 1.6, 4.4, 1, [250, 210, 124]); for (const X of [-11, -4]) dot(c, X, 7.4, 1.1, [250, 210, 124]); });
      at(c, -16, 0, -0.7, () => { form(c, [240, 156, 84], [-3, -9, 5, 5], { marks: 3 }, () => { c.moveTo(0, 6); c.bezierCurveTo(-6, 0, -4, -9, 1, -11); c.bezierCurveTo(6, -8, 6, 0, 0, 6); }); dot(c, 0.4, -6.4, 1.3, [44, 36, 60]); }); line(c, [[20, 0], [24, -6], [21, -13], [25, -19]], [96, 150, 110], 2.6); for (const [x, y] of [[-25, 14], [24, 12], [2, 21]]) drop(c, x, y, 0.8); for (const [x, y, r] of [[-20, -12, 1.6], [-15, -17, 2.2], [-19, -22, 1.4]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = 'rgba(210,236,255,.9)'; c.lineWidth = 1; c.stroke(); }
    },
    callingbell(c) {                               // it rings all the same
      line(c, [[-2, -20], [-14, -28]], DARKLEATHER, 3); line(c, [[-2, -20], [9, -29]], DARKLEATHER, 3); at(c, 0, -2, -0.36, () => { form(c, [150, 168, 204], [-19, -20, 19, 14], { round: true, dir: 1.5 }, () => { c.moveTo(-20, 11); c.bezierCurveTo(-11, 2, -15, -19, 0, -20); c.bezierCurveTo(15, -19, 11, 2, 20, 11); c.closePath(); }); line(c, [[-13, -2], [0, 1.4], [13, -2]], [94, 106, 156], 1.6);
        c.beginPath(); c.ellipse(0, 12, 20, 9.4, 0, 0, 7); c.fillStyle = css([40, 40, 82]); c.fill(); const g = c.createRadialGradient(2, 13, 1, 0, 12, 18); g.addColorStop(0, 'rgba(150,196,255,.75)'); g.addColorStop(1, 'rgba(90,110,200,0)'); c.fillStyle = g; c.fill(); c.strokeStyle = css([214, 224, 244]); c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.arc(0, 6.4, 2.4, 0, 3.2); c.strokeStyle = css([190, 204, 236]); c.lineWidth = 1.5; c.stroke(); });      // the eye for a clapper, empty
      for (const [r, a] of [[14, 0.85], [20, 0.6], [26, 0.35]]) { c.beginPath(); c.arc(4, 10, r, 0.75, 1.95); c.strokeStyle = 'rgba(190,220,255,' + a + ')'; c.lineWidth = 2; c.lineCap = 'round'; c.stroke(); }
    },
    anglerring(c) {                                // somebody still holds the other end
      const g = c.createLinearGradient(0, 8, 0, 30); g.addColorStop(0, 'rgba(120,176,232,.75)'); g.addColorStop(1, 'rgba(50,70,150,.25)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 17, 26, 9, 0, 0, 7); c.fill(); for (const r of [7, 14, 21]) { c.beginPath(); c.ellipse(6, 17, r, r * 0.32, 0, 0, 7); c.strokeStyle = 'rgba(226,244,255,' + (0.95 - r * 0.03) + ')'; c.lineWidth = 1.3; c.stroke(); }
      for (const [x, y, w] of [[-24, 10, 8], [23, 11, 7], [-8, 8, 6]]) { poly(c, [[x - w, y], [x - w * 0.4, y - 3.4], [x + w * 0.6, y - 3], [x + w, y + 0.6], [x + w * 0.4, y + 3], [x - w * 0.6, y + 3]], [226, 236, 250], { marks: 6, dir: 0 }); line(c, [[x - w * 0.6, y + 3.4], [x + w * 0.4, y + 3.4]], [96, 126, 190], 1.6); }      // the hole in the ice
      band(c, -4, -9, 16, 13, 7.4, [226, 176, 96]); line(c, [[8, -2], [13, -8], [8, -13], [3, -6], [9, -1]], [240, 246, 255], 1.5); line(c, [[9, -1], [6.4, 17]], [240, 246, 255], 1.4);
      oval(c, 6.8, 9.6, 4.6, 5.4, RED, { marks: 2 }); c.beginPath(); c.ellipse(6.8, 7.4, 4.3, 2.8, 0, Math.PI, TWO); c.fillStyle = '#f6efe4'; c.fill(); line(c, [[6.8, 3], [6.8, 5]], INK, 1.5);
      c.save(); c.globalAlpha = 0.75; line(c, [[-14, 22], [-9, 27], [2, 27.4], [9, 24]], [40, 50, 110], 5); dot(c, 5, 25.4, 1.4, [255, 230, 140]); dot(c, 0, 26, 1.4, [255, 230, 140]); c.restore(); spark(c, -16, -18, 3.4);
    },
    // ── the city (mission 5) ──
    gatekey(c) {                                   // the gate fell; the key never heard of it
      shadow(c, 0, 26, 20, 4.6, 0.32); line(c, [[-5, -20], [-22, -27], [-26, -13], [-19, 2]], [196, 84, 78], 3); line(c, [[-19, 2], [-23, 9]], [196, 84, 78], 3); at(c, 2, 0, 0.42, () => {
        poly(c, [[-2.6, -8], [2.6, -8], [2.8, 27], [-2.8, 27]], IRON, { round: true, dir: 1.57, wob: 0.3 }); poly(c, [[2, 13], [11, 13], [11, 17], [7, 17], [7, 20], [12, 20], [12, 26], [2, 26]], IRON, { marks: 5, wob: 0.3 }); line(c, [[-1.4, -6], [-1.4, 25]], [240, 244, 255], 1.1, 0.9); line(c, [[-4.6, -7], [4.6, -7]], IRON, 4);
        c.beginPath(); c.moveTo(-11, -9); c.lineTo(-11, -20); c.arc(0, -20, 11, Math.PI, 0); c.lineTo(11, -9); c.closePath(); c.strokeStyle = css(IRON); c.lineWidth = 4.4; c.stroke(); c.strokeStyle = css([236, 240, 252], 0.9); c.lineWidth = 1.2; c.beginPath(); c.arc(0, -20, 12, 3.2, 4.8); c.stroke();      // the bow is a gate
        for (const x of [-4.4, 0, 4.4]) line(c, [[x, -10], [x, -27]], mix(IRON, NIGHT, 0.25), 1.7); line(c, [[-9, -17], [9, -17]], mix(IRON, NIGHT, 0.25), 1.5); });
      for (const [x, y] of [[-14, 20], [-8, 24], [-19, 24]]) poly(c, [[x - 4, y + 2], [x - 2, y - 2], [x + 3, y - 2], [x + 4, y + 2]], [140, 138, 166], { marks: 3 });
    },
    doughcap(c) {                                  // from the wall it looks like one more soldier
      shadow(c, 0, 25, 22, 5, 0.38); const W = [246, 240, 236]; poly(c, [[-14, -4], [14, -4], [15, 21], [0, 25], [-15, 21]], W, { marks: 20, dir: 1.55 }); for (const x of [-9, -3, 4, 10]) line(c, [[x, -2], [x * 1.05, 20]], [176, 172, 204], 1.3, 0.7);
      for (const [x, y, r] of [[-13, -10, 9], [13, -10, 9], [-6, -18, 10], [7, -18, 10], [0, -9, 11]]) oval(c, x, y, r, r * 0.9, W, { marks: 5, shade: 0.75 }); line(c, [[-15, 15], [0, 19.4], [15, 15]], [196, 88, 76], 3.4);
      c.strokeStyle = css([206, 138, 78]); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, 13); c.bezierCurveTo(-13, 1, -3, -1, 0, 6); c.bezierCurveTo(3, -1, 13, 1, 6, 13); c.stroke(); c.beginPath(); c.moveTo(-5, 4); c.quadraticCurveTo(0, 11, 5, 14); c.moveTo(5, 4); c.quadraticCurveTo(0, 11, -5, 14); c.stroke(); for (const [x, y] of [[-8, 4], [8, 4], [0, 9]]) dot(c, x, y, 0.9, [255, 250, 236]);
      for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(rnd(-26, 26), rnd(14, 26), rnd(0.6, 1.6), 0, 7); c.fillStyle = 'rgba(255,252,244,.8)'; c.fill(); }
    },
    snowbutton(c) {                                // he lost everything in April
      oval(c, 0, 22, 26, 7, [222, 228, 246], { marks: 8, dir: 0 }); snow(c, [[-24, 20], [-8, 15], [10, 16], [25, 21]], 3); band(c, 0, 10, 13, 9, 4.4, [206, 90, 76]);
      oval(c, 1.4, -5.2, 19.4, 18.6, [18, 18, 36], { marks: 0 }); c.beginPath(); for (let i = 0; i < 11; i++) { const a = i * 0.571, r = 18.6 + (i % 2) * 1.6; c.lineTo(Math.cos(a) * r, -7 + Math.sin(a) * r * 0.95); } c.closePath(); body(c, [62, 62, 88], [-19, -26, 19, 12], { marks: 16, dir: 0.8 });
      for (const [p, a] of [[[[-14, -18], [-4, -24], [-7, -15]], 0.55], [[[4, -23], [13, -17], [8, -14]], 0.3], [[[-17, -5], [-13, -13], [-10, -4]], 0.4], [[[9, 4], [15, -2], [11, 7]], 0.3], [[[-9, 5], [-2, 9], [-4, 3]], 0.25]]) { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = 'rgba(190,206,255,' + a + ')'; c.fill(); } c.beginPath(); c.ellipse(0, -7, 12, 11.2, 0, 0, 7); c.strokeStyle = css([34, 34, 58]); c.lineWidth = 1.7; c.stroke();
      for (const [x, y] of [[-4, -11], [4, -11], [-4, -3], [4, -3]]) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fillStyle = css([12, 12, 28]); c.fill(); } line(c, [[-4, -11], [4, -3]], [226, 96, 80], 2); line(c, [[4, -11], [-4, -3]], [226, 96, 80], 2); spark(c, 18, 19, 2.6, 0.9); drop(c, -20, 14, 0.7);
    },
    tapebelt(c) {                                  // round twice, and once more to be sure
      const T = [214, 58, 62]; for (const [y, k] of [[-14, 0.9], [-4, 1], [7, 1.06]]) { c.beginPath(); c.ellipse(0, y, 23 * k, 9.4, -0.05, Math.PI * 0.98, TWO + 0.06); c.strokeStyle = css(mix(T, NIGHT, 0.55)); c.lineWidth = 6.6; c.stroke(); } for (const [y, k] of [[-14, 0.9], [-4, 1], [7, 1.06]]) { c.beginPath(); c.ellipse(0, y, 23 * k, 9.4, -0.05, -0.1, Math.PI + 0.1); c.strokeStyle = css(T); c.lineWidth = 7.6; c.stroke(); c.beginPath(); c.ellipse(0, y - 2, 23 * k, 9.4, -0.05, 1.5, 3); c.strokeStyle = css([255, 158, 136], 0.9); c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.ellipse(0, y + 2.8, 23 * k, 9.4, -0.05, 0, 3.1); c.strokeStyle = css([120, 24, 48], 0.6); c.lineWidth = 1.2; c.stroke(); }
      poly(c, [[4, 10], [9, 27], [14, 23], [18, 26], [13, 8]], T, { marks: 5 }); poly(c, [[2, 10], [-7, 26], [-1, 25], [3, 29], [9, 11]], mix(T, NIGHT, 0.2), { marks: 5 });
      poly(c, [[-6, -3], [16, -6], [18, 9], [-4, 12]], PAPER, { marks: 5, wob: 0.5 }); for (const y of [-0.6, 2.4, 5.4]) line(c, [[-2.6, y + 0.4], [6, y - 0.8]], [110, 104, 140], 1.1, 0.8); oval(c, 11, 4, 5.6, 5.4, [128, 40, 62], { marks: 3 }); c.beginPath(); c.arc(11, 4, 3, 0, 7); c.strokeStyle = css([236, 150, 140]); c.lineWidth = 1; c.stroke();
    },
    latecloak(c) {                                 // nobody told it that the shift was over
      shadow(c, 0, 26, 25, 5, 0.4); cape(c, [54, 58, 112], { w: 26 }); form(c, [228, 154, 82], [-8, -14, 9, 25], { marks: 14, dir: 1.5 }, () => { c.moveTo(0, -15); c.quadraticCurveTo(-5, 4, -11, 24); c.quadraticCurveTo(0, 28, 11, 23); c.quadraticCurveTo(5, 4, 0, -15); }); line(c, [[0, -15], [-5, 4], [-11, 24]], [140, 146, 214], 2.2); line(c, [[0, -15], [5, 4], [11, 23]], [34, 36, 82], 2.2);
      for (const [x, y, r] of [[-17, 14, 2.6], [-12, 1, 2], [-19, 21, 1.6], [16, 5, 2.4], [20, 17, 2], [12, -8, 1.8]]) spark(c, x, y, r, 0.95, [214, 224, 255]); c.beginPath(); c.arc(-13, -6, 4, 0, 7); c.fillStyle = css([246, 226, 160]); c.fill(); c.beginPath(); c.arc(-11.4, -7, 3.6, 0, 7); c.fillStyle = css([58, 62, 116]); c.fill();
      poly(c, [[-9, -17], [-6, -26], [6, -26], [9, -17], [0, -12]], [38, 40, 88], { marks: 5 }); glow(c, 0, -13, 13, 0.9); poly(c, [[-3.6, -16], [3.6, -16], [4.4, -8], [-4.4, -8]], [255, 226, 150], { marks: 0, wob: 0.2, shade: 0.2 }); line(c, [[-4.4, -16.4], [4.4, -16.4]], BRASS, 2); line(c, [[-4.8, -8], [4.8, -8]], BRASS, 2);
    },
    kettledrum(c) {                                // wakes the watch, and there is tea in it
      shadow(c, 0, 25, 24, 5, 0.42); line(c, [[17, 6], [24, 0], [27, -9]], mix(COPPER, NIGHT, 0.15), 5.6); line(c, [[17, 4], [23, -1], [26, -9]], mix(COPPER, WARM, 0.6), 1.4); c.beginPath(); c.arc(-19, 6, 8, 1.4, 5); c.strokeStyle = css(DARKWOOD); c.lineWidth = 3.4; c.stroke();
      form(c, COPPER, [-20, -10, 20, 24], { round: true, dir: 0.6 }, () => { c.moveTo(-18, -8); c.bezierCurveTo(-25, 10, -17, 24, -9, 24); c.lineTo(9, 24); c.bezierCurveTo(17, 24, 25, 10, 18, -8); c.closePath(); }); oval(c, 0, -8, 19, 7, [240, 224, 198], { marks: 8, dir: 0.2 }); c.beginPath(); c.ellipse(0, -8, 19, 7, 0, 0, 7); c.strokeStyle = css(DARKLEATHER); c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 6; i++) line(c, [[-17 + i * 6.8, -4 + 3 * Math.sin((i + 0.4) * 0.6)], [-13.6 + i * 6.2, 9], [-10.2 + i * 6.8, -3 + 3 * Math.sin((i + 1) * 0.6)]], CREAM, 1.3, 0.9); line(c, [[-15, 10], [0, 13.6], [15, 10]], DARKLEATHER, 1.8);
      for (const [x0, y0, x1, y1] of [[-22, -24, -5, -10], [17, -28, 5, -9]]) { line(c, [[x0, y0], [x1, y1]], STEEL, 2.4); at(c, x1, y1, Math.atan2(y1 - y0, x1 - x0), () => oval(c, 0, 0, 5.2, 3.2, STEEL, { marks: 2 })); } for (const [y, r] of [[-14, 1], [-20, 1.5], [-25, 1]]) { c.beginPath(); c.arc(27 + (y + 20) * 0.24, y, 2 * r, 0, 7); c.fillStyle = 'rgba(255,244,230,.6)'; c.fill(); } for (const s of [-1, 1]) line(c, [[s * 7, -17], [s * 10, -21]], [255, 230, 150], 1.7, 0.9);
    },
    // ── the islands (mission 6) ──
    boathook(c) {                                  // never been wet: the paper of the shop still hangs on it
      shadow(c, 0, 26, 21, 4.4, 0.3); at(c, 0, 0, -0.68, () => { poly(c, [[-2.4, -14], [2.4, -14], [2.8, 34], [-2.8, 34]], [214, 160, 104], { round: true, dir: 1.57, wob: 0.3 }); for (const y of [12, 16, 30]) line(c, [[-3, y], [3, y]], [70, 120, 160], 2.6); poly(c, [[-3.6, -15], [3.6, -15], [3.4, -7], [-3.4, -7]], BRASS, { marks: 3, wob: 0.2 });
        c.strokeStyle = css(BRASS); c.lineWidth = 4.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -14); c.lineTo(0, -19); c.bezierCurveTo(1, -26, 14, -27, 14, -17); c.quadraticCurveTo(14, -13, 10, -12); c.stroke(); poly(c, [[-2.4, -18], [2.4, -18], [0, -36]], BRASS, { marks: 3, wob: 0.2 }); c.strokeStyle = css([255, 242, 206]); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1, -16); c.bezierCurveTo(0, -27.4, 14, -28, 13.6, -18); c.stroke(); });
      line(c, [[-2, -2], [8, 4]], RED, 1.4); at(c, 13, 10, 0.24, () => { poly(c, [[-7, -7], [0, -10], [7, -7], [7, 9], [-7, 9]], CREAM, { marks: 4, wob: 0.4 }); c.beginPath(); c.arc(0, -6, 1.4, 0, 7); c.fillStyle = css(NIGHT); c.fill(); for (const y of [-1, 2.4, 5.8]) line(c, [[-4.4, y], [4, y]], [130, 120, 150], 1.1, 0.8); });
    },
    teaspoon(c) {                                  // as long as an oar; somebody takes a great deal of sugar
      shadow(c, 0, 25, 24, 5, 0.38); at(c, 1, -1, 0.72, () => { poly(c, [[-1.9, -34], [1.9, -34], [2.5, 6], [-2.5, 6]], STEEL, { round: true, dir: 1.57, wob: 0.2 }); oval(c, 0, -33, 4.4, 5, STEEL, { marks: 3 }); spark(c, 0, -33, 2.6, 1); oval(c, 0, 18, 13, 15.6, STEEL, { marks: 16 }); c.beginPath(); c.ellipse(0.4, 18.6, 10.4, 12.8, 0, 0, 7); c.fillStyle = css([96, 104, 146]); c.fill(); c.beginPath(); c.ellipse(0, 18, 12, 14.6, 0, 2.4, 4.4); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); });
      for (const [x, y, k, a] of [[-15, 12, 1, 0.2], [-6, 16, 1, -0.2], [-12, 3, 1.05, -0.12], [-19, 5, 0.8, 0.4], [17, 21, 1, 0.14]]) at(c, x, y, a, () => { c.scale(k, k); poly(c, [[-4.6, -3], [3, -3], [3, 4.6], [-4.6, 4.6]], [250, 246, 242], { marks: 2, wob: 0.2, shade: 0.4 }); poly(c, [[-4.6, -3], [-2, -5.6], [5.6, -5.6], [3, -3]], [255, 255, 255], { marks: 0, wob: 0.2, shade: 0.1 }); poly(c, [[3, -3], [5.6, -5.6], [5.6, 2], [3, 4.6]], [178, 182, 218], { marks: 0, wob: 0.2, shade: 0.2 }); });
    },
    inkanchor(c) {                                 // holds anything, as long as it is written down
      shadow(c, 0, 26, 23, 4.6, 0.36); const I = [58, 66, 132]; c.beginPath(); c.arc(0, -22, 5, 0, 7); c.strokeStyle = css(I); c.lineWidth = 3.6; c.stroke(); poly(c, [[-3.4, -17], [3.4, -17], [3.8, 20], [-3.8, 20]], I, { round: true, marks: 10 }); line(c, [[-13, -10], [13, -10]], I, 5); dot(c, -13.6, -10, 3.2, I); dot(c, 13.6, -10, 3.2, I);
      form(c, I, [-25, 2, 25, 27], { marks: 14 }, () => { c.moveTo(-25, 3); c.lineTo(-15, 7); c.lineTo(-18.6, 9.6); c.quadraticCurveTo(-13, 19, 0, 19); c.quadraticCurveTo(13, 19, 18.6, 9.6); c.lineTo(15, 7); c.lineTo(25, 3); c.lineTo(25, 13.6); c.lineTo(22, 11.4); c.quadraticCurveTo(15, 26, 0, 27); c.quadraticCurveTo(-15, 26, -22, 11.4); c.lineTo(-25, 13.6); c.closePath(); });
      line(c, [[-2, -15], [-2, 17]], [184, 198, 255], 1.4, 0.95); line(c, [[-20.6, 9.6], [-13, 20], [-2, 23.6]], [184, 198, 255], 1.4, 0.8); for (const [x, y, l] of [[-9, 24, 4], [6, 25, 3.4], [16, 19, 5]]) { line(c, [[x, y], [x, y + l]], I, 2.6); dot(c, x, y + l, 1.9, I); }
      c.beginPath(); c.moveTo(-24, -4); c.bezierCurveTo(-12, -14, -4, 8, 8, -2); c.bezierCurveTo(14, -6, 20, -4, 26, -10); c.lineTo(27, -2); c.bezierCurveTo(20, 4, 14, 2, 8, 6); c.bezierCurveTo(-4, 16, -12, -4, -23, 5); c.closePath(); body(c, PAPER, [-24, -12, 27, 12], { marks: 8, dir: 0.2, shade: 0.6 }); for (const [a, b, d, e] of [[-20, -2.4, -12, -2.6], [-7, 1.6, 0, 4], [11, 1.4, 21, -2.6]]) line(c, [[a, b], [(a + d) / 2, (b + e) / 2 - 1.4], [d, e]], I, 1.4, 0.9);
    },
    thimblering(c) {                               // everybody looked in the other one
      shadow(c, 0, 26, 21, 5, 0.38); const K = [186, 92, 82]; for (const [x, y0, a, l] of [[-9.6, -7, -0.16, 15], [-3, -9, -0.04, 18], [4, -9, 0.07, 17], [10, -6, 0.2, 13]]) at(c, x, y0, a, () => { poly(c, [[-3.5, 4], [-3.5, -l + 3], [-1.8, -l], [1.8, -l], [3.5, -l + 3], [3.5, 4]], K, { round: true, marks: 7, wob: 0.3 }); }); at(c, -14, 6, -0.95, () => poly(c, [[-3.8, 5], [-3.6, -11], [-1.6, -14], [2, -14], [3.8, -11], [4, 5]], K, { round: true, marks: 6 }));
      poly(c, [[-13, -7], [13, -7], [14, 10], [10, 15], [-10, 15], [-14, 10]], K, { marks: 22, dir: 1.5 }); for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const x = -10.4 + i * 4.2, y = -3.6 + r * 3.8; line(c, [[x - 1.2, y - 1], [x, y + 0.6], [x + 1.2, y - 1]], [236, 160, 140], 0.9, 0.7); }
      poly(c, [[-11, 14], [11, 14], [12, 25], [-12, 25]], CREAM, { marks: 8 }); for (let i = -2; i <= 2; i++) line(c, [[i * 4.4, 15], [i * 4.6, 24.4]], [178, 156, 150], 1.4, 0.8);
      glow(c, 4.6, -17, 13, 0.7, [255, 230, 160]); band(c, 4.9, -17, 5.2, 2.6, 3.6, [252, 204, 104]); c.beginPath(); c.moveTo(4.9, -24.4); c.lineTo(9, -20.6); c.lineTo(4.9, -14.6); c.lineTo(0.8, -20.6); c.closePath(); c.fillStyle = css([120, 214, 220]); c.fill(); line(c, [[0.8, -20.6], [9, -20.6]], [236, 255, 255], 1); spark(c, 9.4, -25, 4.4);
    },
    pilotcoat(c) {                                 // leans a little when you are wrong
      shadow(c, 3, 26, 23, 5, 0.38); const N = [52, 72, 122]; at(c, 0, 24, 0.12, () => { c.translate(0, -24); poly(c, [[-10, -21], [-20, -14], [-25, 10], [-17, 12], [-12, -2]], N, { marks: 12 }); poly(c, [[10, -21], [20, -14], [25, 10], [17, 12], [12, -2]], mix(N, NIGHT, 0.4), { marks: 12 });
        for (const s of [-1, 1]) for (const y of [4.4, 8]) line(c, [[s * 23.4, y], [s * 16.4, y + 1.8]], [250, 206, 112], 1.8); poly(c, [[-9, -23], [9, -23], [14, -16], [13, 4], [17, 25], [-17, 25], [-13, 4], [-14, -16]], N, { marks: 30, dir: 1.5 }); poly(c, [[-9, -24], [-1, -7], [-9, -5], [-14, -17]], mix(N, WARM, 0.2), { marks: 5 }); poly(c, [[9, -24], [1, -7], [9, -5], [14, -17]], mix(N, NIGHT, 0.2), { marks: 5 }); poly(c, [[-4, -23], [4, -23], [0, -9]], [214, 90, 76], { marks: 3 });
        line(c, [[0, -7], [0, 25]], [30, 38, 82], 1.5); for (const y of [-1, 6, 13]) for (const x of [-5, 5]) dot(c, x, y, 1.9, [250, 206, 112]); });
      line(c, [[2, 14], [7, 18]], BRASS, 1.2); oval(c, 12, 20, 6.6, 6.6, BRASS, { marks: 3 }); c.beginPath(); c.arc(12, 20, 4.7, 0, 7); c.fillStyle = css([248, 244, 232]); c.fill(); poly(c, [[14.6, 16.6], [12.9, 20.7], [11.2, 19.3]], RED, { marks: 0, wob: 0.1, shade: 0 }); poly(c, [[9.4, 23.4], [11.1, 19.3], [12.8, 20.7]], INK, { marks: 0, wob: 0.1, shade: 0 });
    },
    tidebell(c) {                                  // three winters without a chance
      glow(c, 0, 0, 30, 0.4, [120, 200, 220]); poly(c, [[-25, -29], [25, -30], [25, -24], [-25, -23]], [120, 100, 104], { dir: 0, marks: 14 }); for (const x of [-4, 4]) line(c, [[x, -24], [x * 0.7, -17]], [206, 178, 136], 2.6); at(c, 0, -17, 0.1, () => { bell(c, 20, 32, [130, 150, 128], 32); line(c, [[-13, 20], [0, 23.4], [13, 20]], [214, 168, 98], 2); line(c, [[-10, 9], [0, 11.6], [10, 9]], [214, 168, 98], 1.6); oval(c, 2, 36, 5, 5, [168, 124, 84], { marks: 3 });
        for (const [x, y, r] of [[8, 25, 2.6], [12, 22, 1.8], [12.6, 27, 2]]) { oval(c, x, y, r, r * 0.9, [226, 222, 214], { marks: 0 }); dot(c, x, y, r * 0.3, NIGHT); } line(c, [[-7, 2], [-12, 12], [-9, 20], [-15, 29], [-12, 36]], [92, 158, 120], 3.4); line(c, [[-4, 1], [-6, 9], [-3, 16]], [120, 186, 138], 2.4); });
      for (const [s, a] of [[-1, 0.85], [1, 0.85]]) for (const r of [25, 30]) { c.beginPath(); c.arc(0, 6, r, s > 0 ? -0.42 : Math.PI - 0.1, s > 0 ? 0.1 : Math.PI + 0.42); c.strokeStyle = 'rgba(176,232,240,' + (r > 26 ? a * 0.55 : a) + ')'; c.lineWidth = 1.9; c.lineCap = 'round'; c.stroke(); }
      c.strokeStyle = 'rgba(160,210,240,.8)'; c.lineWidth = 1.8; for (let x = -26; x < 24; x += 10) { c.beginPath(); c.moveTo(x, 28.6); c.quadraticCurveTo(x + 5, 24.4, x + 10, 28.6); c.stroke(); }
    }
  };

  // ── the light round a piece: a small pool · an amber halo · amber and blue with sparks · the sky moving behind it ──
  function light(c, rank, t) {
    const still = t === undefined, b = still ? 1 : 1 + Math.sin(t * 1.5) * 0.07;
    if (rank === 'plain') { glow(c, 0, 4, 29, 0.24 * b, [255, 226, 190]); return; }
    if (rank === 'fine') { glow(c, 0, 0, 30.5 * b, 0.6 * b); return; }
    if (rank === 'rare') {
      glow(c, 0, 0, 31 * b, 0.72, [112, 142, 255]); glow(c, 0, 0, 27, 0.55 * b);
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4 + (still ? 0 : t * 0.12); spark(c, Math.cos(a) * 28, Math.sin(a) * 27, 2.2 + (i % 2), still ? 0.8 : 0.55 + 0.4 * Math.sin(t * 1.7 + i * 2)); }
      return;
    }
    // a relic: a piece of the sky that still moves
    c.save(); c.rotate(still ? 0.2 : t * 0.1);
    for (let i = 0; i < 9; i++) { const g = c.createLinearGradient(0, 0, 0, -31.5), w = i % 2 ? 4.4 : 7; g.addColorStop(0, 'rgba(255,214,140,.55)'); g.addColorStop(0.55, i % 3 ? 'rgba(120,210,220,.32)' : 'rgba(176,150,255,.34)'); g.addColorStop(1, 'rgba(120,160,255,0)'); c.fillStyle = g; c.rotate(TWO / 9); c.beginPath(); c.moveTo(-2, 0); c.lineTo(-w, -32); c.lineTo(w, -32); c.lineTo(2, 0); c.closePath(); c.fill(); }
    c.restore(); glow(c, 0, 0, 30.5 * b, 0.8);
    for (let i = 0; i < 10; i++) { const a = i * 0.628 - (still ? 0 : t * 0.16), r = 26 + (i % 3) * 2.4; spark(c, Math.cos(a) * r, Math.sin(a) * r, 1.8 + (i % 3) * 0.9, 0.9, i % 2 ? [206, 226, 255] : undefined); }
  }
  const scaled = (c, size, f) => { c.save(); c.scale((size || 64) / 64, (size || 64) / 64); f(); c.restore(); };
  function draw(c, id, o = {}) {
    scaled(c, o.size, () => { if (!o.bare) light(c, ARTIFACTS[id].rank, o.t); start(hashString(id) % 9973); c.lineCap = 'butt'; if (KIND[id]) KIND[id](c); else { oval(c, 0, 0, 14, 14, BRASS); spark(c, 0, 0, 8); } });
  }
  return { KIND, draw, light: (c, rank, o = {}) => scaled(c, o.size, () => light(c, rank, o.t)) };
})();
Art.artifact = (c, id, o) => ArtifactArt.draw(c, id, o);
Art.artifactLight = (c, rank, o) => ArtifactArt.light(c, rank, o);
