'use strict';

// Starglass — drawings of the besieged city (mission 5, session 5a) for ObjectArt: the wall and its towers, the three gates (a clock over each of
// them, and what the storms and the masons have done to it), the houses, the five outer works with their lamps, the camps of the Regent with their
// fires, his barriers, the Snow Regiment, and friends who wait by a lamp. The things are in data/siege.js, `state` comes from Siege.look().
// Ground pixels, the foot of the thing at (0, 0), light from the upper left: like art/objects.js.
(() => {
  const { css, mix, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, hut, trace, body, NIGHT, SNOW, LAMP } = Brush;
  const WALL = [178, 160, 160], WOOD = [140, 102, 84], DARK = [92, 68, 74], IRON = [74, 72, 98], CLOTH = [122, 114, 146], PAPER = [226, 220, 226], BRASS = [214, 164, 86], BRICK = [160, 88, 78], SLATE = [86, 90, 136], COPPER = [92, 142, 140], PLUM = [116, 76, 102];
  const grey = (col, o) => o.owner === 'regent' ? mix(col, [96, 94, 122], 0.55) : col, lit = (o) => o.lit !== undefined ? o.lit > 0.5 : o.owner !== 'regent';

  function drift(c, w, y = 3, n = 10) { for (let i = 0; i < n; i++) { const x = rnd(-w, w); c.beginPath(); c.ellipse(x, y + rnd(-2, 2), rnd(3, 9), rnd(1.2, 2.6), 0, 0, 7); c.fillStyle = css(mix([142, 148, 188], [204, 206, 228], rnd()), rnd(0.3, 0.65)); c.fill(); } }
  function fire(c, x, y, s = 1) { for (const a of [-0.5, 0.4]) line(c, [[x - Math.cos(a) * 8 * s, y - Math.sin(a) * 3], [x + Math.cos(a) * 8 * s, y + Math.sin(a) * 3]], DARK, 3 * s); glow(c, x, y - 6 * s, 36 * s, 0.85); for (const [k, col] of [[1, [236, 110, 62]], [0.62, [255, 196, 96]], [0.3, [255, 246, 206]]]) { const q = k * s; poly(c, [[x - 6 * q, y], [x - 4 * q, y - 9 * q], [x + q, y - 19 * q], [x + 5 * q, y - 8 * q], [x + 6 * q, y]], col, { marks: 0, shade: 0.1 }); } }
  function smoke(c, x, y, n = 5, col = [206, 206, 226], a = 0.4) { for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(x + i * 4 + rnd(-2, 2), y - i * 8, 5 + i * 1.8, 3.6 + i * 1.2, 0.2, 0, 7); c.fillStyle = css(col, a * (1 - i / (n + 1))); c.fill(); } }
  // a clock: every gate and some towers have one, and each gate's stands at its own hour
  function clock(c, x, y, r, hour, on = true) {
    oval(c, x, y, r + 1.8, r + 1.8, BRASS, { marks: 6 }); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = on ? '#fff0c4' : css([150, 152, 184]); c.fill(); if (on) glow(c, x, y, r * 2.6, 0.45);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillStyle = css(NIGHT, 0.75); c.fillRect(x + Math.sin(a) * r * 0.8 - 0.5, y - Math.cos(a) * r * 0.8 - 0.5, 1.1, 1.1); }
    const a = hour * Math.PI / 6; line(c, [[x, y], [x + Math.sin(a) * r * 0.55, y - Math.cos(a) * r * 0.55]], NIGHT, 1.8); line(c, [[x, y], [x, y - r * 0.78]], NIGHT, 1.1);
  }
  const stones = (c, x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const x = rnd(x0, x1 - 5), y = rnd(y0, y1); c.beginPath(); c.roundRect(x, y, rnd(4, 8), rnd(2.4, 3.8), 1.2); c.fillStyle = css(rnd() < 0.5 ? mix(WALL, [255, 236, 214], 0.35) : mix(WALL, NIGHT, 0.35), rnd(0.25, 0.55)); c.fill(); } };
  // round battlements, like a row of loaves
  function loaves(c, ax, ay, bx, by, skip = 0) { const n = Math.max(1, Math.round(Math.hypot(bx - ax, (by - ay) * 0.72) / 11)); for (let i = 0; i < n; i++) { if (skip && rnd() < skip) continue; const t = (i + 0.5) / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t; c.beginPath(); c.moveTo(x - 3.8, y + 1); c.lineTo(x - 3.8, y - 4); c.quadraticCurveTo(x, y - 9.4, x + 3.8, y - 4); c.lineTo(x + 3.8, y + 1); c.closePath(); body(c, WALL, [x - 4, y - 8, x + 4, y + 1], { marks: 3 }); c.beginPath(); c.ellipse(x - 0.4, y - 6, 3.6, 1.9, 0, 0, 7); c.fillStyle = css([236, 234, 242]); c.fill(); } }

  // ── the wall: from a (the lower end) to b, pixels from the foot; seen a little from above, so a piece that runs away from us shows its walk ──
  const H = 32;
  function wall(c, ax, ay, bx, by) {
    const l = Math.hypot(bx - ax, by - ay) || 1; let nx = -(by - ay) / l, ny = (bx - ax) / l; if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
    const fx = nx * 8, fy = ny * 6, P = (x, y, s, h) => [x + fx * s, y + fy * s - h];
    // the shadow lies along the foot of the wall
    c.save(); c.lineCap = 'round'; for (const [w, a] of [[26, 0.1], [18, 0.12], [11, 0.16]]) { c.strokeStyle = css([34, 32, 82], a); c.lineWidth = w; c.beginPath(); c.moveTo(ax + fx + 6, ay + fy); c.lineTo(bx + fx + 6, by + fy + 2); c.stroke(); } c.restore();
    loaves(c, ...P(ax, ay, -1, H), ...P(bx, by, -1, H));
    poly(c, [P(ax, ay, 1, H), P(bx, by, 1, H), P(bx, by, -1, H), P(ax, ay, -1, H)], mix(mix(WALL, NIGHT, 0.12), SNOW, 0.12), { marks: l / 3, dir: Math.atan2(by - ay, bx - ax), shade: 0.4, wob: 0.6 });
    const steep = Math.abs(by - ay) > Math.abs(bx - ax) * 1.3, quad = [P(ax, ay, 1, 0), P(bx, by, 1, 0), P(bx, by, 1, H), P(ax, ay, 1, H)];
    poly(c, quad, mix(WALL, NIGHT, bx > ax ? 0.04 : 0.14), { marks: 20 + l / 3, dir: Math.atan2(by - ay, bx - ax), shade: 0.6, wob: 0.8 });
    if (!steep) { c.save(); c.beginPath(); quad.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.clip(); const n = Math.round(l / 5); for (let i = 0; i < n; i++) { const t = rnd(0, 0.96), h = rnd(3, H - 6), [x, y] = P(ax + (bx - ax) * t, ay + (by - ay) * t, 1, h); c.beginPath(); c.roundRect(x, y, rnd(4, 8), rnd(2.4, 3.6), 1.2); c.fillStyle = css(rnd() < 0.5 ? mix(WALL, [255, 236, 214], 0.4) : mix(WALL, NIGHT, 0.4), rnd(0.25, 0.5)); c.fill(); } c.restore();
      const m = [(ax + bx) / 2, (ay + by) / 2]; if (l > 60) { const [x, y] = P(m[0], m[1], 1, 16); win(c, x, y + 4, 4, 9, true); } }
    loaves(c, ...P(ax, ay, 1, H), ...P(bx, by, 1, H));
    if (l > 90) { const t = 0.3, [x, y] = P(ax + (bx - ax) * t, ay + (by - ay) * t, 1, H + 12); line(c, [[x, y + 12], [x, y]], DARK, 1.8); lamp(c, x, y, 2.4); }
    // snow the wind has put against it
    for (let i = 0; i < l / 12; i++) { const t = rnd(), [x, y] = P(ax + (bx - ax) * t, ay + (by - ay) * t, 1.3, 0); c.beginPath(); c.ellipse(x, y, rnd(5, 10), rnd(1.6, 3), 0, 0, 7); c.fillStyle = css(mix([150, 156, 198], [214, 216, 236], rnd()), 0.6); c.fill(); }
  }
  // a tower on a corner: 0 pointed cap, 1 dome with a small telescope, 2 open with a fire basket, 3 clock
  function tower(c, k, h = 56, r = 14) {
    shadow(c, 3, 0, r * 2, 9, 0.5); poly(c, [[-r, 1], [-r + 2, -h], [r - 2, -h], [r, 1], [0, 5]], WALL, { round: true, marks: 40, dir: 0.1, wob: 0.8 }); stones(c, -r + 3, -h + 8, r - 1, -2, 12);
    poly(c, [[-r - 2, -h + 2], [-r - 3, -h - 5], [r + 3, -h - 5], [r + 2, -h + 2], [0, -h + 6]], mix(WALL, NIGHT, 0.18), { round: true, dir: 0, marks: 10 }); win(c, -1, -h * 0.42, 5, 11, true);
    if (k === 0) { poly(c, [[-r - 3, -h - 4], [-1, -h - 32], [r + 4, -h - 4], [0, -h - 1]], SLATE, { round: true, dir: 1.2 }); snow(c, [[-r - 1, -h - 7], [-1, -h - 33], [6, -h - 21]], 2.8); lamp(c, -1, -h - 35, 2); }
    if (k === 1) { oval(c, 0, -h - 6, r - 1, 13, COPPER, { dir: 0.3 }); line(c, [[2, -h - 12], [14, -h - 24]], BRASS, 5); line(c, [[11, -h - 21], [16, -h - 26]], [250, 214, 140], 6); snow(c, [[-r + 3, -h - 9], [-3, -h - 19], [5, -h - 17]], 2.6); }
    if (k === 2) { loaves(c, -r, -h - 4, r, -h - 4); fire(c, 0, -h - 6, 0.62); }
    if (k === 3) { poly(c, [[-r - 2, -h - 4], [-r + 3, -h - 20], [r - 3, -h - 20], [r + 3, -h - 4], [0, -h - 1]], BRICK, { round: true }); snow(c, [[-r + 2, -h - 18], [-r + 4, -h - 21], [r - 3, -h - 21]], 2.6); clock(c, 0, -h + 12, 6, 9); }
    drift(c, r + 5, 4, 6);
  }

  // ── a gate: the road goes through at x = −32, the door of the guardhouse is at 0. state = level-worn-open-snow ──
  const HOUR = { back: 12, four: 4, eight: 8 };
  function gate(c, o) {
    const [lv = '1', worn, open, men] = (o.state || '1---').split('-'), level = +lv, h = 34 + level * 9, x = -32, back = o.look === 'back', on = lit(o) && !open, hole = worn || open;
    shadow(c, x + 6, 0, 78, 15, 0.5);
    // what stands to the left and to the right of the two towers
    for (const [x0, x1] of [[-104, -74], [10, 48]]) { poly(c, [[x0, 6], [x0, -26], [x1, -26], [x1, 6]], WALL, { marks: 24, dir: 0 }); stones(c, x0 + 1, -22, x1 - 2, 2, 9); loaves(c, x0, -26, x1, -26, worn ? 0.35 : 0); }
    // over the road: the arch, with the light of the street in it
    poly(c, [[x - 24, 2], [x - 24, -h], [x + 24, -h], [x + 24, 2]], mix(WALL, NIGHT, 0.08), { marks: 40, dir: 0 }); stones(c, x - 21, -h + 4, x + 18, -30, 8 + level * 3);
    for (let i = 1; i < level; i++) line(c, [[x - 23, -34 - i * 9], [x + 23, -34 - i * 9]], mix(WALL, i === 2 ? [255, 236, 214] : NIGHT, 0.4), 1.6, 0.7);
    c.beginPath(); c.moveTo(x - 14, 8); c.lineTo(x - 14, -14); c.arc(x, -14, 14, Math.PI, 0); c.lineTo(x + 14, 8); c.closePath(); const g = c.createLinearGradient(0, -28, 0, 8);
    if (on) { g.addColorStop(0, '#5b3f63'); g.addColorStop(0.55, '#e39a56'); g.addColorStop(1, '#ffd694'); } else { g.addColorStop(0, '#1f1d48'); g.addColorStop(1, '#56568a'); } c.fillStyle = g; c.fill();
    if (on) glow(c, x, -4, 34, 0.5); c.beginPath(); c.arc(x, -14, 15.6, Math.PI, 0); c.lineWidth = 3.4; c.strokeStyle = css(mix(WALL, [255, 236, 214], 0.4)); c.stroke();
    if (!open) { for (let i = -2; i <= 2; i++) line(c, [[x + i * 5, -27 + Math.abs(i) * 2], [x + i * 5, -14]], IRON, 1.8); line(c, [[x - 12, -19], [x + 12, -19]], IRON, 1.6); }     // the grating, up in the day
    for (const s of [-1, 1]) {
      // the leaves stand open to the sides; after a storm one hangs, the other lies
      if (open && s > 0) { poly(c, [[x + 6, 14], [x + 34, 10], [x + 38, 17], [x + 9, 21]], WOOD, { dir: 0, marks: 14 }); line(c, [[x + 10, 17], [x + 35, 13]], IRON, 1.6); continue; }
      const q = open ? 0.35 : 0; c.save(); c.translate(x + s * 14, 6); c.rotate(q); poly(c, [[0, 2], [0, -27], [s * 9, -23], [s * 9, 6]], WOOD, { dir: 1.5, marks: 12 }); for (const y of [-19, -5]) line(c, [[0, y], [s * 9, y + 2]], IRON, 1.8); c.restore();
    }
    for (const [k, t] of [[0, x - 32], [1, x + 32]]) { c.save(); c.translate(t, 0); const low = hole && !k ? h - 10 : h + 8; poly(c, [[-13, 3], [-11.5, -low], [11.5, -low], [13, 3], [0, 7]], WALL, { round: true, marks: 40, dir: 0.1 }); stones(c, -10, -low + 6, 11, -2, 13); win(c, k ? 0 : -1, k ? 4 : -20, k ? 9 : 5, k ? 18 : 11, on || (k && lit(o)));
      if (hole && !k) { poly(c, [[-12, -low], [-7, -low - 7], [-2, -low + 5], [4, -low - 4], [11, -low + 8], [9, -low + 14], [-9, -low + 9]], mix(WALL, NIGHT, 0.5), { marks: 8, wob: 1.4 }); for (let i = 0; i < 7; i++) poly(c, [[-22 + i * 6, 8 + i % 3 * 3], [-20 + i * 6, 3 + i % 3 * 3], [-15 + i * 6, 4 + i % 3 * 3], [-14 + i * 6, 9 + i % 3 * 3]], mix(WALL, NIGHT, rnd(0, 0.3)), { marks: 2 }); smoke(c, 0, -low - 6, 5, [96, 90, 120], 0.4); }
      else { poly(c, [[-15, -low + 1], [-14, -low - 5], [14, -low - 5], [15, -low + 1], [0, -low + 5]], mix(WALL, NIGHT, 0.18), { round: true, dir: 0, marks: 8 }); poly(c, [[-15, -low - 4], [0, -low - 27], [16, -low - 4], [0, -low - 1]], k ? BRICK : SLATE, { round: true, dir: 1.2 }); snow(c, [[-13, -low - 7], [0, -low - 28], [7, -low - 17]], 2.8); }
      c.restore(); }
    // the top of the arch, its clock, the snowmen
    if (!hole) loaves(c, x - 22, -h, x + 22, -h); else loaves(c, x - 22, -h, x + 22, -h, 0.5);
    clock(c, x, -h + (level ? 9 : 12), 7, HOUR[o.look] || 4, on);
    if (hole) { line(c, [[x + 4, -h + 2], [x + 9, -h + 14], [x + 5, -h + 22], [x + 12, -30]], NIGHT, 1.8, 0.75); line(c, [[x + 9, -h + 14], [x + 17, -h + 19]], NIGHT, 1.2, 0.6); line(c, [[x - 18, -h + 6], [x - 13, -h + 17], [x - 20, -h + 25]], NIGHT, 1.4, 0.6); }
    if (men) for (let i = 0; i < 4; i++) snowman(c, x - 17 + i * 11.4, -h - 3, 0.52, i);
    if (back) { for (let i = 0; i < 7; i++) poly(c, [[18 + i * 4.4, 6], [18 + i * 4.4, -i * 4.2 - 1], [23 + i * 4.4, -i * 4.2 - 1], [23 + i * 4.4, 6]], mix(WALL, SNOW, 0.2 + i * 0.04), { marks: 2, wob: 0.2 }); }
    else { lamp(c, x - 18, -20, 2.4, on); lamp(c, x + 18, -20, 2.4, on); }
    flag(c, x + 32, hole ? -h - 32 : -h - 34, 18, open ? null : o.owner || 'you'); drift(c, 60, 6, 8);
  }

  // ── the houses: narrow, crooked, somebody at home in all of them ──
  const PLASTER = [[208, 164, 116], [192, 132, 126], [140, 150, 182], [216, 194, 166], [130, 152, 142], [184, 146, 160], [200, 176, 132], [160, 140, 168], [206, 148, 112]], TILES = [BRICK, SLATE, PLUM, COPPER, BRICK, SLATE, PLUM, BRICK, COPPER];
  function house(c, o) {
    const k = +o.look || 0, col = PLASTER[k], roof = TILES[k], h = 26 + k * 5 % 13; c.save(); c.translate(16, 0); shadow(c, 0, 0, 40, 11, 0.48);
    const chimney = (x, y) => { poly(c, [[x - 3, y], [x - 3, y - 12], [x + 3, y - 12], [x + 3, y]], mix(BRICK, NIGHT, 0.2), { marks: 5 }); snow(c, [[x - 4, y - 12], [x + 4, y - 12]], 1.8); smoke(c, x, y - 17, 4, [214, 206, 224], 0.34); };
    if (k % 3 === 0) {           // two gables, shoulder to shoulder
      chimney(-19, -h - 8); hut(c, -30, 1, 0, h, 20, col, roof, { lean: 2 }); hut(c, -1, 28, 3, h - 7, 17, PLASTER[(k + 4) % 9], TILES[(k + 2) % 9], { lean: -2 });
      win(c, -22, -h + 11, 6, 9, true); win(c, -9, -h + 11, 6, 9, true); win(c, -16, 0, 9, 16, false, true); win(c, 7, -h + 20, 6, 9, true); win(c, 19, 3, 8, 15, true, true); win(c, -14, -h - 4, 4, 6, true);
    } else if (k % 3 === 1) {    // one broad house with a shop window
      chimney(15, -h - 7); hut(c, -28, 27, 2, h - 3, 22, col, roof); poly(c, [[-22, -15], [-24, -10], [8, -10], [6, -15]], k === 4 ? [232, 150, 62] : [206, 206, 224], { dir: 1.5, marks: 8 }); win(c, -15, 1, 11, 11, true, true); win(c, -1, 1, 11, 11, true, true); win(c, 17, 2, 9, 17, false, true); for (const x of [-17, 0, 17]) win(c, x, -h + 12, 6, 8, x !== 0 || k !== 7); win(c, 0, -h - 4, 5, 7, true); lamp(c, 9, -17, 2.2);
    } else {                     // a tall one with an outer stair and a lean-to
      poly(c, [[6, 3], [6, -15], [29, -9], [29, 4]], mix(col, NIGHT, 0.15), { marks: 14 }); poly(c, [[3, -15], [5, -21], [33, -11], [31, -7]], roof, { dir: 0.4 }); snow(c, [[5, -21], [32, -11]], 2.6); chimney(-15, -h - 13); hut(c, -28, 7, 0, h + 7, 19, col, roof, { lean: -3 });
      for (const y of [-h - 1, -h + 14]) { win(c, -19, y, 6, 9, true); win(c, -3, y, 6, 9, y > -h); } win(c, -11, 0, 9, 16, true, true); win(c, 18, -1, 7, 7, true, true); if (k === 8) { for (let i = 0; i < 5; i++) line(c, [[-28 + i * 14, -h - 2 + Math.sin(i) * 3], [-14 + i * 14, -h - 1 + Math.sin(i + 1) * 3]], [90, 80, 100], 0.8); for (let i = 0; i < 4; i++) poly(c, [[8 + i * 6, -h - 1], [13 + i * 6, -h - 1], [12 + i * 6, -h + 8], [9 + i * 6, -h + 7]], PLASTER[i * 2], { marks: 2 }); }
    }
    drift(c, 32, 4, 8); c.restore();
  }

  // ── the outer works: each has a lamp on a pole that can be seen from the hills ──
  function beacon(c, x, y, h, o) { const on = lit(o); line(c, [[x, y], [x, y - h]], DARK, 3); line(c, [[x, y - h + 2], [x + 8, y - h - 2]], DARK, 2); if (on) glow(c, x + 8, y - h + 4, 46, 0.7); poly(c, [[x + 4, y - h + 9], [x + 3, y - h], [x + 13, y - h], [x + 12, y - h + 9]], on ? [255, 220, 142] : [78, 80, 112], { marks: 1, shade: on ? 0.15 : 0.7, wob: 0.2 }); poly(c, [[x + 1, y - h], [x + 8, y - h - 6], [x + 15, y - h]], BRASS, { marks: 2 }); }
  const WORKS = {
    yard(c, o) {
      hut(c, -58, -8, -10, 21, 17, grey(WOOD, o), grey(BRICK, o)); win(c, -44, -13, 9, 11, lit(o), true); win(c, -23, -10, 13, 18, lit(o), true);
      for (const [x, y, n] of [[2, 2, 5], [34, -4, 4], [18, -20, 3]]) for (let i = 0; i < n; i++) { poly(c, [[x, y - i * 5], [x + 3, y - i * 5 - 4], [x + 34, y - i * 5 - 5], [x + 32, y - i * 5]], mix(grey([196, 148, 104], o), i & 1 ? NIGHT : [255, 232, 196], 0.14), { dir: 0, marks: 7 }); if (i === n - 1) snow(c, [[x + 2, y - i * 5 - 4], [x + 33, y - i * 5 - 5]], 2.4); }
      line(c, [[-34, 8], [-8, 8]], DARK, 3); for (const x of [-32, -11]) { line(c, [[x - 4, 14], [x + 3, 5]], DARK, 2.2); line(c, [[x + 4, 14], [x - 3, 5]], DARK, 2.2); } line(c, [[-40, 4], [-3, 4]], [196, 148, 104], 4.6);
      beacon(c, -2, -4, 66, o);
    },
    mill(c, o) {
      poly(c, [[-24, 2], [-16, -58], [14, -58], [22, 2], [0, 6]], grey([206, 188, 170], o), { round: true, marks: 50, dir: 0.1 }); poly(c, [[-20, -56], [-14, -74], [2, -82], [15, -72], [18, -56], [0, -52]], grey(BRICK, o), { round: true }); snow(c, [[-15, -73], [2, -83], [14, -73]], 3.4);
      win(c, 0, 4, 12, 19, lit(o), true); win(c, -7, -28, 7, 10, lit(o)); win(c, 7, -42, 5, 8, lit(o));
      // the sails: baker's peels, because it grinds only crumbs
      c.save(); c.translate(-4, -62); for (let i = 0; i < 4; i++) { c.save(); c.rotate(0.42 + i * Math.PI / 2); line(c, [[0, 0], [0, -46]], DARK, 2.6); poly(c, [[1, -17], [12, -20], [13, -42], [6, -48], [1, -45]], grey([222, 194, 156], o), { marks: 8, dir: 1.5 }); for (const y of [-25, -33]) line(c, [[1, y], [12, y - 1]], DARK, 0.9, 0.7); c.restore(); } oval(c, 0, 0, 4.4, 4.4, BRASS, { marks: 2 }); c.restore();
      for (const [x, y] of [[33, 2], [46, 0], [39, -10]]) { oval(c, x, y - 6, 8, 8, grey([204, 176, 138], o), { marks: 6 }); line(c, [[x - 2, y - 13], [x + 3, y - 14]], DARK, 2); } snow(c, [[34, -20], [44, -20]], 2); poly(c, [[-56, 2], [-54, -12], [-32, -12], [-30, 3]], WOOD, { dir: 0, marks: 10 }); oval(c, -43, -12, 11, 4, [232, 204, 160], { marks: 10 });
      beacon(c, 52, -2, 56, o);
    },
    well(c, o) {
      const on = lit(o); for (const [x, s] of [[-44, 1], [44, -1]]) { poly(c, [[x - 9, -6], [x - 7, -42], [x + 7, -42], [x + 9, -6]], grey(WALL, o), { round: true, marks: 16 }); poly(c, [[x - 11, -41], [x, -56], [x + 11, -41]], grey(COPPER, o), { round: true }); snow(c, [[x - 9, -43], [x, -57], [x + 5, -50]], 2.4); win(c, x, -18, 6, 12, on); }
      poly(c, [[-46, -10], [-42, 8], [0, 15], [42, 8], [46, -10]], grey(WALL, o), { round: true, dir: 0, marks: 44 }); for (let x = -36; x < 40; x += 12) line(c, [[x, 2], [x, 10]], NIGHT, 0.9, 0.35); oval(c, 0, -10, 46, 14, mix(grey(WALL, o), SNOW, 0.5), { marks: 14 }); c.beginPath(); c.ellipse(0, -10, 38, 10.4, 0, 0, 7); const g = c.createRadialGradient(0, -10, 4, 0, -10, 38); for (const [t, col] of on ? [[0, '#ffe7b4'], [0.5, '#f0b27c'], [1, '#6f9fb6']] : [[0, '#7f97bc'], [1, '#46568e']]) g.addColorStop(t, col); c.fillStyle = g; c.fill();
      if (on) { glow(c, 0, -14, 56, 0.45); for (const x of [-22, -4, 16]) smoke(c, x, -20, 5, [240, 232, 240], 0.42); oval(c, -14, -13, 4, 4, [232, 190, 160], { marks: 0 }); line(c, [[-18, -16], [-10, -16]], [206, 84, 74], 3); } else smoke(c, 0, -18, 3, [200, 206, 230], 0.2);     // somebody is always in it, in a red cap
      beacon(c, 24, -34, 40, o);
    },
    lane(c, o) {
      const L = [[-60, -32, 0], [-30, 0, 3], [2, 32, 4], [34, 60, 1]]; L.forEach(([x0, x1, k], i) => { hut(c, x0, x1, -6 + (i & 1) * 3, 20 + (i * 7) % 9, 14, grey(PLASTER[k], o), grey(TILES[k + 1], o), { lean: (i & 1 ? 2 : -2) }); win(c, x0 + 8, -11, 7, 9, lit(o), true); win(c, x1 - 8, -5 + (i & 1) * 3, 7, 14, lit(o) && i !== 2, true); });
      // slippers on the line, as every washing day
      line(c, [[-56, 2], [-20, 7], [16, 6], [50, 1]], [96, 84, 104], 1); for (let i = 0; i < 9; i++) { const x = -48 + i * 11.4, y = 5 + Math.sin(i / 2.8) * 3; c.beginPath(); c.ellipse(x, y + 4, 2.4, 4.4, 0.2, 0, 7); c.fillStyle = css(grey([[206, 84, 74], [232, 160, 80], [120, 150, 190], [170, 110, 150]][i % 4], o)); c.fill(); c.fillStyle = css([255, 246, 236], 0.8); c.fillRect(x - 1.6, y + 0.6, 3.2, 1.6); } for (const x of [-57, 51]) line(c, [[x, 12], [x, 0]], DARK, 2.4);
      beacon(c, -4, -12, 58, o);
    },
    mast(c, o) {
      const on = lit(o); hut(c, 14, 50, -2, 18, 14, grey(WOOD, o), grey(SLATE, o)); win(c, 24, -6, 7, 9, on, true); win(c, 39, -2, 9, 14, false, true);
      line(c, [[-10, 4], [-6, -104]], DARK, 5); line(c, [[-28, 5], [-8, -56]], DARK, 2.2); line(c, [[10, 5], [-7, -56]], DARK, 2.2); for (const [y, w] of [[-58, 20], [-84, 15]]) line(c, [[-7 - w, y], [-7 + w, y - 2]], DARK, 3); for (let y = -8; y > -100; y -= 9) line(c, [[-12, y], [-4, y - 1]], WOOD, 1.4);
      // the kites, and the letters on their tails
      if (on) for (const [x, y, s, col, tx, ty] of [[-52, -106, 1, [232, 150, 62], -25, -58], [42, -112, 1.15, [206, 84, 74], 8, -86], [-62, -60, 0.8, [120, 160, 200], -26, -58], [50, -66, 0.75, [214, 190, 160], 13, -60]]) { line(c, [[tx, ty], [(tx + x) / 2, (ty + y) / 2 + 9], [x, y]], [214, 206, 224], 0.8, 0.8); poly(c, [[x, y - 14 * s], [x + 9 * s, y - 2 * s], [x, y + 13 * s], [x - 9 * s, y - 2 * s]], col, { marks: 5 }); line(c, [[x, y - 13 * s], [x, y + 12 * s]], DARK, 0.9); line(c, [[x, y + 13 * s], [x - 5, y + 22 * s], [x + 2, y + 29 * s]], [214, 206, 224], 0.9); for (const q of [19, 27]) poly(c, [[x - 5, y + q * s], [x + 1, y + (q - 2) * s], [x + 2, y + (q + 2) * s], [x - 4, y + (q + 4) * s]], PAPER, { marks: 0 }); }
      else line(c, [[-25, -58], [-30, -36], [-24, -14]], [150, 146, 176], 1);
      beacon(c, -8, -96, 12, o); snow(c, [[-26, -60], [12, -62]], 2);
    }
  };
  // pulled down across the road: beams, doors, a sofa, whatever there was
  function barricade(c, o) {
    shadow(c, 0, 2, 74, 15, 0.5); for (let i = 0; i < 15; i++) { const x = -60 + i * 8.4, a = rnd(-0.9, 0.9), l = rnd(16, 30), y = 4 - rnd(0, 14); line(c, [[x - Math.cos(a) * l * 0.6, y + Math.sin(a) * 9], [x + Math.cos(a) * l * 0.6, y - Math.abs(Math.sin(a)) * l]], mix(WOOD, i % 3 ? NIGHT : [255, 226, 186], rnd(0.05, 0.3)), rnd(3, 5)); }
    poly(c, [[-40, 6], [-44, -18], [-24, -24], [-18, 3]], BRICK, { marks: 10, dir: 1.3 }); poly(c, [[8, 8], [8, -8], [42, -8], [43, 8]], PLUM, { marks: 14 }); poly(c, [[9, -7], [11, -17], [40, -17], [41, -7]], mix(PLUM, NIGHT, 0.15), { marks: 8 }); for (const x of [10, 41]) oval(c, x, -6, 5, 6, PLUM, { marks: 3 });     // the sofa
    for (let i = 0; i < 6; i++) poly(c, [[-58 + i * 22, 9], [-56 + i * 22, 1], [-46 + i * 22, 1], [-45 + i * 22, 9]], mix(WALL, NIGHT, rnd(0, 0.3)), { marks: 4 }); snow(c, [[-44, -20], [-24, -25]], 2.4); snow(c, [[12, -18], [39, -18]], 2.4); if (o.look) line(c, [[-6, 0], [2, -44]], DARK, 3); drift(c, 62, 8, 14);
  }

  // ── what the Regent has put round the city: everything is straight, numbered and cold, but for the fires ──
  function tent(c, x, y, s, col = CLOTH, dark) {
    poly(c, [[x - 20 * s, y], [x - 20 * s, y - 13 * s], [x, y - 30 * s], [x + 20 * s, y - 13 * s], [x + 20 * s, y]], col, { dir: 1.4, marks: 26 * s }); poly(c, [[x - 6 * s, y], [x, y - 22 * s], [x + 7 * s, y]], dark ? [40, 38, 72] : [226, 158, 92], { marks: 0, shade: 0.4 }); for (const q of [-13, 13]) line(c, [[x + q * s, y - 1], [x + q * s, y - 17 * s]], mix(col, NIGHT, 0.4), 1, 0.7);
    snow(c, [[x - 21 * s, y - 13 * s], [x, y - 31 * s], [x + 21 * s, y - 13 * s]], 2.8 * s); if (!dark) glow(c, x, y - 7 * s, 15 * s, 0.4);
  }
  const plate = (c, x, y, n) => { line(c, [[x, y], [x, y - 24]], DARK, 2.2); poly(c, [[x - 9, y - 23], [x - 9, y - 35], [x + 9, y - 35], [x + 9, y - 23]], PAPER, { marks: 3, wob: 0.3 }); for (let i = 0; i < n; i++) line(c, [[x - (n - 1) * 2 + i * 4, y - 32], [x - (n - 1) * 2 + i * 4, y - 26]], NIGHT, 1.7); };
  const wheel = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 2.6; c.strokeStyle = css(DARK); c.stroke(); for (let i = 0; i < 3; i++) line(c, [[x - Math.cos(i * 1.05) * r, y - Math.sin(i * 1.05) * r], [x + Math.cos(i * 1.05) * r, y + Math.sin(i * 1.05) * r]], DARK, 1.3); };
  const ENGINE = {
    one(c, x, y) { wheel(c, x - 16, y - 4, 7); wheel(c, x + 16, y - 4, 7); poly(c, [[x - 24, y - 9], [x - 18, y - 33], [x + 18, y - 33], [x + 24, y - 9]], mix(CLOTH, NIGHT, 0.1), { marks: 14, dir: 0 }); snow(c, [[x - 18, y - 33], [x + 18, y - 33]], 2.6); line(c, [[x - 34, y - 14], [x + 26, y - 14]], WOOD, 7); poly(c, [[x - 44, y - 19], [x - 34, y - 20], [x - 34, y - 8], [x - 44, y - 9]], IRON, { marks: 5 }); c.beginPath(); c.arc(x - 39, y - 14, 3, 0, 7); c.strokeStyle = css([196, 190, 214]); c.lineWidth = 1.2; c.stroke(); },    // a rubber stamp as big as a cart
    two(c, x, y) { line(c, [[x - 24, y - 30], [x + 8, y - 12]], IRON, 13); line(c, [[x - 26, y - 34], [x + 5, y - 17]], [150, 148, 182], 2.4, 0.7); oval(c, x - 25, y - 31, 5, 8, [30, 28, 58], { turn: -0.5, marks: 0 }); wheel(c, x, y - 6, 10); line(c, [[x + 6, y - 9], [x + 28, y]], DARK, 4); for (const [a, b] of [[30, -3], [38, -3], [34, -10]]) oval(c, x + a, y + b, 4.4, 4.4, IRON, { marks: 2 }); },
    three(c, x, y) { for (const [a, b, w] of [[-24, 0, 22], [0, 1, 20], [-14, -14, 20]]) { poly(c, [[x + a, y + b], [x + a, y + b - 13], [x + a + w, y + b - 14], [x + a + w, y + b]], WOOD, { dir: 0, marks: 7 }); line(c, [[x + a + 3, y + b - 7], [x + a + w - 3, y + b - 7]], PAPER, 2, 0.8); } snow(c, [[x - 14, y - 28], [x + 6, y - 28]], 2.4); }    // forms, in crates
  };
  const PIECE = {
    rampart(c, o) { const l = o.look || 't0'; if (l[0] === 't') return tower(c, +l.slice(1)); const [, ax, ay, bx, by] = l.split(':').map((v) => +v * 32); wall(c, ax, ay, bx, by); },
    citygate: gate, house,
    work(c, o) { if (o.state === 'down') return barricade(c, o); shadow(c, 0, 0, 72, 16, 0.5); (WORKS[o.look] || WORKS.yard)(c, o); drift(c, 60, 6, 12); if (o.owner) flag(c, -62, 2, 38, o.owner); },
    siegecamp(c, o) {
      const cold = o.state === 'cold', n = { one: 1, two: 2, three: 3 }[o.look] || 1; shadow(c, 0, 0, 88, 19, 0.5);
      if (cold) { for (const [x, w] of [[-52, 34], [30, 40]]) poly(c, [[x - w / 2, 0], [x - w / 3, -9], [x, -6], [x + w / 4, -12], [x + w / 2, 1]], mix(CLOTH, NIGHT, 0.25), { marks: 14 }); for (const x of [-60, 38]) line(c, [[x, 0], [x + 9, -24]], DARK, 2.4); oval(c, 0, 5, 17, 5.4, [58, 52, 74], { marks: 14 }); smoke(c, 0, 0, 6, [120, 116, 146], 0.45); smoke(c, 34, -10, 5, [120, 116, 146], 0.35); plate(c, -22, 4, n); drift(c, 78, 6, 16); return; }
      tent(c, -58, -10, 0.95); tent(c, 56, -12, 0.9); tent(c, -4, -18, 1.35, mix(CLOTH, [150, 120, 158], 0.4)); flag(c, -4, -56, 20, 'regent'); flag(c, -80, 0, 38, 'regent'); flag(c, 82, 0, 38, 'regent');
      ENGINE[o.look in ENGINE ? o.look : 'one'](c, 50, 8); fire(c, -34, 8, 0.95); fire(c, 8, 10, 0.75); plate(c, -58, 10, n); for (const x of [-48, -22]) { oval(c, x, 9, 5, 2.4, WOOD, { marks: 2 }); } drift(c, 84, 8, 14);
    },
    tents(c, o) { const k = +o.look || 1; c.save(); c.translate(16, 0); shadow(c, 0, 0, 50, 11, 0.45); for (let i = 0; i < 3; i++) tent(c, -34 + i * 32, i & 1 ? 1 : -2, 0.68 + (i === k - 1 ? 0.12 : 0), i === k - 1 ? mix(CLOTH, [150, 120, 158], 0.4) : CLOTH, i !== k - 1); if (k !== 2) fire(c, -18, 10, 0.5); else { line(c, [[-16, 9], [16, 10]], WOOD, 3); for (const x of [-12, 12]) line(c, [[x, 10], [x, 15]], DARK, 2); } drift(c, 44, 6, 8); c.restore(); },
    barrier(c) {
      shadow(c, 0, 2, 92, 11, 0.45); for (const x of [-84, -44, 44, 84]) { line(c, [[x - 8, 6], [x + 5, -18]], DARK, 3); line(c, [[x + 8, 6], [x - 5, -18]], DARK, 3); }
      for (const [x0, x1, y] of [[-94, 94, -14], [-94, 94, -4]]) for (let x = x0, i = 0; x < x1; x += 14, i++) poly(c, [[x, y], [x, y - 6], [x + 14, y - 6], [x + 14, y]], i & 1 ? [92, 84, 116] : [208, 204, 222], { marks: 1, wob: 0.2, shade: 0.4 }); snow(c, [[-93, -20], [0, -20], [93, -20]], 2.4);
      poly(c, [[-22, -16], [-22, -42], [22, -43], [22, -16]], PAPER, { marks: 8, wob: 0.4 }); for (const [y, w] of [[-36, 30], [-31, 34], [-26, 22]]) line(c, [[-16, y], [-16 + w, y]], NIGHT, 1.6, 0.8); c.beginPath(); c.arc(13, -23, 4, 0, 7); c.strokeStyle = css([150, 60, 84]); c.lineWidth = 1.6; c.stroke();
      poly(c, [[62, 2], [62, -36], [80, -36], [80, 2]], mix(CLOTH, NIGHT, 0.12), { marks: 12, dir: 1.5 }); poly(c, [[59, -35], [71, -48], [83, -35]], IRON, { marks: 4 }); snow(c, [[60, -36], [71, -49], [82, -36]], 2.4); win(c, 71, 1, 10, 25, false); lamp(c, 71, -30, 2.2); drift(c, 90, 6, 14);
    },
    barrierV(c) {
      const span = 4 * 32; for (let y = -span - 14; y <= 8; y += 34) { shadow(c, 0, y + 4, 22, 7, 0.4); line(c, [[-9, y + 5], [5, y - 18]], DARK, 3); line(c, [[9, y + 5], [-5, y - 18]], DARK, 3); }
      for (let y = -span - 16, i = 0; y < 8; y += 13, i++) poly(c, [[-4, y - 14], [4, y - 14], [4, y - 1], [-4, y - 1]], i & 1 ? [92, 84, 116] : [208, 204, 222], { marks: 1, wob: 0.2, shade: 0.4 }); snow(c, [[-2, -span - 28], [2, -span - 26]], 2.4);
      const y = -52; poly(c, [[-20, y + 8], [-20, y - 18], [20, y - 19], [20, y + 8]], PAPER, { marks: 8, wob: 0.4 }); for (const [q, w] of [[-12, 28], [-7, 32], [-2, 20]]) line(c, [[-15, y + q], [-15 + w, y + q]], NIGHT, 1.6, 0.8); c.beginPath(); c.arc(12, y + 2, 4, 0, 7); c.strokeStyle = css([150, 60, 84]); c.lineWidth = 1.6; c.stroke();
      poly(c, [[-26, 12], [-26, -26], [-8, -26], [-8, 12]], mix(CLOTH, NIGHT, 0.12), { marks: 12, dir: 1.5 }); poly(c, [[-29, -25], [-17, -38], [-5, -25]], IRON, { marks: 4 }); snow(c, [[-28, -26], [-17, -39], [-6, -26]], 2.4); win(c, -17, 11, 10, 25, false); lamp(c, -17, -20, 2.2);
    },
    snowmen(c) { shadow(c, 0, -10, 78, 18, 0.35); for (let i = 0; i < 6; i++) snowman(c, -62 + i * 25, -28 + (i & 1), 0.8, i); for (let i = 0; i < 5; i++) snowman(c, -52 + i * 25, -8 + (i & 1), 0.92, i + 3); snowman(c, 56, 8, 1.25, 9); drift(c, 72, 8, 12); }
  };
  // k: what it wears; 9 = the general
  function snowman(c, x, y, s, k) {
    c.save(); c.translate(x, y); c.scale(s, s); shadow(c, 0, 0, 12, 4, 0.35); oval(c, 0, -7, 9, 8, SNOW, { marks: 6, shade: 0.8 }); oval(c, 0, -19, 6.4, 6, [224, 226, 242], { marks: 4, shade: 0.8 }); c.fillStyle = css(NIGHT); for (const [a, b] of [[-2.2, -20.4], [1.8, -20.4], [0, -9], [0, -5]]) { c.beginPath(); c.arc(a, b, 0.95, 0, 7); c.fill(); }
    line(c, [[0, -18.4], [-5, -17.4]], [232, 130, 62], 1.9); line(c, [[7, -11], [14, -20]], DARK, 1.4); if (k !== 9) line(c, [[14, 1], [14, -31]], DARK, 1.5);
    if (k === 9) { poly(c, [[-12, -23], [-2, -33], [3, -33], [12, -23], [0, -26]], SLATE, { marks: 4 }); line(c, [[-10, -24], [10, -24]], BRASS, 1.6); poly(c, [[-9, -13], [9, -13], [8, -10], [-8, -10]], [206, 84, 74], { marks: 2 }); }
    else if (k % 3 === 0) { poly(c, [[-5, -23], [-4, -31], [4, -31], [5, -23]], IRON, { marks: 2 }); line(c, [[-7, -23], [7, -23]], IRON, 1.8); } else if (k % 3 === 1) { poly(c, [[-6, -22], [0, -31], [6, -22]], [206, 84, 74], { marks: 2 }); c.beginPath(); c.arc(0, -31, 1.9, 0, 7); c.fillStyle = css(SNOW); c.fill(); } else { poly(c, [[-6, -22], [-5, -27], [5, -27], [6, -22]], BRASS, { marks: 2 }); }
    c.restore();
  }
  Object.assign(ObjectArt.KIND, PIECE);

  // friends by a lamp (keepers with the look u:<unit>) stand there as what they are, three of them; the map asks for a keeper by the picture of his tower
  for (const name of ['keeper', 'tower']) { const plain = ObjectArt.KIND[name]; ObjectArt.KIND[name] = (c, o) => friends(c, o, plain); }
  function friends(c, o, plain) {
    const u = o.look && o.look.startsWith('u:') ? o.look.slice(2) : null, A = u && typeof UNIT_ART !== 'undefined' && UNIT_ART[u]; if (!A) return plain(c, o);
    const k = Math.min(56 / A.h, 60 / A.w) * 100; for (const [x, y, q, f] of [[-20, -10, 0.72, 1], [20, -9, 0.72, -1], [0, 2, 1, 1]]) { c.save(); c.translate(x, y); shadow(c, 0, 0, 18 * q, 6 * q, 0.42); Art.unit(c, u, { pose: 'idle', t: 0.4 + x / 90, size: k * q, facing: f }); c.restore(); }
    lamp(c, 36, -26, 3); line(c, [[36, 3], [36, -24]], DARK, 2); glow(c, 0, -16, 46, 0.3, LAMP);
  }
})();
