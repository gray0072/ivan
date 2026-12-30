'use strict';

// Starglass — what stands under the ice (session 4a): glass fungi, roots that hang from the ceiling, shards, drowned lamp posts and pieces of houses (kinds
// of SceneryArt, set by render/paintbelow.js › plant), the things of the links and the wells, the homes of the Echofolk, a ring that is cold. The same
// hand as art/brush.js, another light: cold from above, and from inside whatever glows. The origin is the foot, y up is negative, ground px.
(() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, NIGHT } = Brush, KIND = ObjectArt.KIND;
  const PALE = [206, 230, 255], DEEP = [44, 62, 128], IRON = [58, 56, 86], BARK = [92, 72, 88], PLANK = [104, 86, 104], CYAN = [126, 226, 232], VIOLET = [186, 146, 255], ROSE = [240, 158, 214], AMBER = [255, 200, 112];

  const fade = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [t, col, a] of stops) g.addColorStop(t, css(col, a)); return g; };
  // a shard of old ice: a pale lit side, a deep one, a thread of light between
  function shard(c, x, y, w, h, lean = 0, lit = 0.5) {
    const top = [x + lean, y - h], L = [x - w, y], R = [x + w, y + rnd(-1, 1.5)], m = [x + w * rnd(-0.25, 0.2), y + w * 0.3], sl = [x - w * 0.7 + lean * 0.7, y - h * rnd(0.66, 0.78)], sr = [x + w * 0.62 + lean * 0.7, y - h * rnd(0.6, 0.76)];
    const face = (p, a, b) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = fade(c, 0, y - h, 0, y, [[0, a, 0.96], [0.55, mix(a, b, 0.6), 0.9], [1, b, 0.94]]); c.fill(); };
    face([L, sl, top, m], mix([150, 190, 236], PALE, lit), [62, 86, 158]); face([m, top, sr, R], mix([84, 114, 190], PALE, lit * 0.3), DEEP);
    line(c, [m, top], PALE, 0.9, 0.6); line(c, [L, sl, top], [224, 242, 255], 0.8, 0.55);
  }
  // a cap of glass on a thin stalk; it shines from below
  function cap(c, x, y, h, r, col, lean) {
    const X = x + lean, Y = y - h;
    c.strokeStyle = fade(c, 0, y, 0, Y, [[0, mix(col, DEEP, 0.72), 0.9], [1, mix(col, PALE, 0.5), 0.95]]); c.lineWidth = Math.max(1.3, r * 0.2); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.1, y - h * 0.6, X, Y); c.stroke();
    glow(c, X, Y + r * 0.35, r * 1.9, 0.34, col);
    c.beginPath(); c.moveTo(X - r, Y + r * 0.16); c.bezierCurveTo(X - r * 0.94, Y - r * 0.7, X - r * 0.4, Y - r * 1.0, X, Y - r); c.bezierCurveTo(X + r * 0.46, Y - r * 0.98, X + r * 0.96, Y - r * 0.62, X + r, Y + r * 0.16); c.quadraticCurveTo(X, Y + r * 0.5, X - r, Y + r * 0.16); c.closePath();
    const g = c.createRadialGradient(X, Y + r * 0.3, r * 0.08, X, Y - r * 0.2, r * 1.15); g.addColorStop(0, css(mix(col, [255, 255, 255], 0.72), 0.98)); g.addColorStop(0.4, css(mix(col, PALE, 0.2), 0.9)); g.addColorStop(1, css(mix(col, DEEP, 0.62), 0.94)); c.fillStyle = g; c.fill();
    c.save(); c.clip(); for (let i = -3; i <= 3; i++) line(c, [[X, Y - r], [X + i * r * 0.27, Y + r * 0.4]], mix(col, PALE, 0.7), 0.6, 0.4); c.restore();
    c.beginPath(); c.ellipse(X - r * 0.36, Y - r * 0.55, r * 0.3, r * 0.14, -0.6, 0, 7); c.fillStyle = css([255, 255, 255], 0.62); c.fill();
    c.beginPath(); c.ellipse(X, Y + r * 0.17, r * 0.98, r * 0.2, 0, 0, 7); c.fillStyle = css(mix(col, [255, 255, 255], 0.55), 0.5); c.fill();
  }
  // a root from the ceiling: it comes out of the dark above and ends on the floor or in the air
  function strand(c, x, h, w, end, col) {
    const x1 = x + rnd(-12, 12), x2 = x + rnd(-13, 13), x3 = x + rnd(-6, 6), pts = 22, P = [];
    for (let i = 0; i <= pts; i++) { const t = i / pts, u = 1 - t; P.push([u * u * u * x1 + 3 * u * u * t * x2 + 3 * u * t * t * x3 + t * t * t * x, -h + (h + end) * t, w * (1.25 - 0.75 * t) * (1 + 0.14 * Math.sin(i * 1.7 + x)), Math.min(1, t * 2.2)]); }
    const pass = (k, dx, tint, al) => { c.lineCap = 'butt'; for (let i = 1; i <= pts; i++) { const a = P[i - 1], b = P[i]; c.strokeStyle = css(tint, b[3] * al); c.lineWidth = b[2] * k; c.beginPath(); c.moveTo(a[0] + dx * b[2], a[1] - 0.4); c.lineTo(b[0] + dx * b[2], b[1] + 0.4); c.stroke(); } };
    pass(1, 0, mix(col, NIGHT, 0.6), 1); pass(0.62, -0.12, col, 0.85); pass(0.2, -0.28, mix(col, [190, 190, 232], 0.6), 0.6);
    for (let i = 6; i < pts; i += 1 + Math.floor(rnd(1, 6))) { const q = P[i]; line(c, [q, [q[0] + rnd(-6, 6), q[1] + rnd(4, 8)], [q[0] + rnd(-10, 10), q[1] + rnd(9, 18)]], mix(col, NIGHT, 0.35), 0.8, 0.75 * q[3]); }
    return P[pts];
  }
  // the lantern of a drowned lamp post, `on`: 0 dead, 1 amber, 2 the cold light of something that lives in it
  function lantern(c, x, y, s, on) {
    const col = on === 1 ? AMBER : CYAN; if (on) glow(c, x, y, s * (on === 1 ? 26 : 17), on === 1 ? 0.8 : 0.5, col);
    poly(c, [[x - 4 * s, y + 5 * s], [x - 5.4 * s, y - 5 * s], [x + 5.4 * s, y - 5 * s], [x + 4 * s, y + 5 * s]], on ? mix(col, [255, 255, 255], 0.5) : [62, 78, 126], { marks: 2, wob: 0.2, shade: on ? 0.2 : 0.6 });
    for (const k of [-1, 0, 1]) line(c, [[x + k * 5.2 * s, y - 5 * s], [x + k * 3.9 * s, y + 5 * s]], IRON, 1); poly(c, [[x - 7 * s, y - 5 * s], [x, y - 11 * s], [x + 7 * s, y - 5 * s]], IRON, { marks: 3, wob: 0.2 }); line(c, [[x - 5 * s, y + 5.4 * s], [x + 5 * s, y + 5.4 * s]], IRON, 1.8); line(c, [[x, y - 11 * s], [x, y - 14 * s]], IRON, 1.4);
  }
  function post(c, h, lean, on, s = 1) {
    poly(c, [[-5, 1], [-3.4, -6], [3.4, -6], [5, 1]], IRON, { marks: 4, wob: 0.3 }); line(c, [[0, -4], [lean * 0.3, -h * 0.5], [lean, -h]], mix(IRON, NIGHT, 0.3), 3.4); line(c, [[-0.8, -4], [lean * 0.3 - 0.8, -h * 0.5], [lean - 0.8, -h]], [126, 134, 184], 0.9, 0.8);
    for (const k of [0.3, 0.72]) line(c, [[lean * k - 3, -h * k], [lean * k + 3, -h * k]], [92, 92, 136], 2); lantern(c, lean, -h - 7 * s, s, on);
  }

  // ── the scenery ──
  Object.assign(SceneryArt.KINDS, { glasscap: [12, 26, 44, 10], glasstree: [8, 34, 78, 12], hangroot: [10, 26, 104, 10], shards: [9, 22, 46, 9], icestone: [7, 16, 18, 8], drownlamp: [6, 20, 74, 8], oldwall: [6, 34, 56, 10], reedlight: [6, 14, 34, 6] });
  const SCENERY = {
    glasscap(c, v) {
      const col = [VIOLET, CYAN, VIOLET, ROSE][v % 4], n = 3 + (v % 4); shadow(c, 0, 0, 20, 6, 0.4); glow(c, 0, 1, 24, 0.24, col);
      const list = Array.from({ length: n }, () => [rnd(-13, 13), rnd(-4, 4), rnd(8, 27), rnd(3.6, 8.4)]).sort((a, b) => a[1] - b[1]); for (const [x, y, h, r] of list) cap(c, x, y, h, r, mix(col, VIOLET, rnd(0, 0.35)), x * 0.24 + rnd(-2, 2));
    },
    glasstree(c, v) {
      const col = [VIOLET, ROSE, CYAN, VIOLET][v % 4], h = rnd(44, 58); shadow(c, 0, 0, 28, 8, 0.5); glow(c, 0, 0, 32, 0.26, col);
      cap(c, rnd(-16, -10), -2, h * 0.52, rnd(8, 11), col, -5); cap(c, 0, 0, h, rnd(15, 20), col, rnd(-5, 5)); cap(c, rnd(10, 16), 2, h * 0.38, rnd(7, 10), mix(col, CYAN, 0.3), 4); for (let i = 0; i < 3; i++) cap(c, rnd(-20, 20), rnd(2, 5), rnd(6, 12), rnd(3, 5), col, rnd(-2, 2));
    },
    hangroot(c, v) {
      shadow(c, 0, 0, 20, 6, 0.42); const n = 3 + (v % 3); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 8 + rnd(-3, 3), end = rnd() < 0.3 ? -rnd(14, 34) : rnd(-2, 3), p = strand(c, x, rnd(84, 98), rnd(2.8, 6), end, mix(BARK, [118, 94, 104], rnd())); if (end < -10) { glow(c, p[0], p[1] + 2, 9, 0.6, CYAN); c.beginPath(); c.arc(p[0], p[1] + 2, 1.6, 0, 7); c.fillStyle = css([226, 255, 255]); c.fill(); } else for (let k = 0; k < 3; k++) line(c, [[p[0], p[1] - 3], [p[0] + rnd(-11, 11), p[1] + rnd(0, 4)]], mix(BARK, NIGHT, 0.2), 2); }
    },
    shards(c, v) { shadow(c, 0, 0, 18, 5.6, 0.45); glow(c, 0, -4, 24, 0.2, [130, 180, 255]); const n = 2 + (v % 4), list = Array.from({ length: n }, () => [rnd(-12, 12), rnd(-3, 4), rnd(3.6, 7), rnd(12, 40)]).sort((a, b) => a[1] - b[1]); for (const [x, y, w, h] of list) shard(c, x, y, w, h * (1 - Math.abs(x) / 22), x * 0.4, rnd(0.2, 0.7)); },
    icestone(c) { shadow(c, 0, 0, 13, 4.6, 0.45); for (let i = 0; i < 2; i++) { const x = i ? rnd(5, 9) : -2, w = i ? rnd(3, 5) : rnd(7, 10), h = i ? rnd(3, 6) : rnd(7, 13); poly(c, [[x - w, 1], [x - w * 0.8, -h * 0.6], [x - w * 0.1, -h], [x + w * 0.7, -h * 0.7], [x + w, 1.6]], [64, 68, 116], { marks: 9, shade: 0.8 }); line(c, [[x - w * 0.84, -h * 0.55], [x - w * 0.1, -h], [x + w * 0.6, -h * 0.72]], [156, 188, 236], 1.3, 0.8); } },
    drownlamp(c, v) { shadow(c, 0, 0, 13, 4.4, 0.42); post(c, rnd(44, 52), rnd(-11, 11), v % 3 === 1 ? 2 : 0, 0.9); if (v & 1) shard(c, rnd(5, 9), 3, 4, 12, 2, 0.4); snow(c, [[-5, 1], [5, 1.6]], 1.6); },
    oldwall(c, v) {                                 // what the town left: a wall with a window, a door that leads nowhere, a chimney, a roof that came down
      shadow(c, 0, 0, 30, 8, 0.48); const W = [82, 80, 120];
      if (v % 3 === 0) { poly(c, [[-24, 2], [-23, -30], [-14, -38], [-6, -33], [6, -44], [14, -28], [22, -24], [24, 2]], W, { marks: 34, wob: 1.2 }); win(c, -10, -9, 9, 15, false); win(c, 9, -9, 9, 15, false); line(c, [[-23, -30], [-14, -38], [-6, -33], [6, -44], [14, -28]], [160, 178, 226], 1.4, 0.75); if (v === 3) { glow(c, 9, -16, 22, 0.5, CYAN); } }
      else if (v % 3 === 1) { poly(c, [[-15, 1], [-15, -42], [15, -43], [15, 1]], W, { marks: 16 }); c.fillStyle = css([16, 18, 50]); c.fillRect(-9, -35, 18, 36); poly(c, [[-9, 1], [-9, -35], [-1, -31], [-1, 4]], PLANK, { marks: 8 }); lamp(c, -3.4, -15, 1.4, false); line(c, [[-15, -42.5], [15, -43.5]], [160, 178, 226], 1.6, 0.75); }
      else { poly(c, [[-30, 3], [-10, -26], [4, -30], [28, 2]], mix([84, 66, 98], NIGHT, 0.1), { marks: 40, dir: 1.1 }); line(c, [[-30, 2], [-10, -26], [4, -30]], [152, 168, 216], 1.5, 0.75); poly(c, [[6, -22], [6, -46], [16, -46], [16, -12]], W, { marks: 9 }); line(c, [[5, -46.5], [17, -46.5]], [168, 186, 232], 1.8, 0.8); }
      for (let i = 0; i < 3; i++) shard(c, rnd(-24, 24), rnd(1, 4), rnd(2.4, 4), rnd(6, 13), rnd(-2, 2), 0.4);
    },
    reedlight(c) { shadow(c, 0, 0, 9, 3, 0.3); for (let i = 0; i < 6; i++) { const x = rnd(-8, 8), h = rnd(12, 28), l = rnd(-5, 7); line(c, [[x, 1], [x + l * 0.3, -h * 0.6], [x + l, -h]], [104, 124, 158], 1.2); if (rnd() < 0.55) { glow(c, x + l, -h, 7, 0.5, CYAN); c.beginPath(); c.arc(x + l, -h, 1.5, 0, 7); c.fillStyle = css([214, 255, 250]); c.fill(); } } }
  };
  const draw = SceneryArt.draw;
  SceneryArt.draw = (c, kind, v) => { if (!SCENERY[kind]) return draw(c, kind, v); start(hashString(kind) % 9000 + v * 53); SCENERY[kind](c, v); };

  // ── the ends of the links; state 'done': the deed is done ──
  const LINK = {
    root(c, done) {                                // the foot of a glacier: it comes down through the ceiling, blue inside
      if (done) { oval(c, 0, 0, 33, 11, [40, 74, 142], { marks: 12, shade: 0.4 }); c.beginPath(); c.ellipse(-4, -1, 22, 6, 0, 0, 7); c.fillStyle = css([150, 206, 246], 0.5); c.fill(); for (const [x, w, h, l] of [[-24, 7, 19, -4], [22, 8, 24, 4], [-8, 4, 9, 0], [10, 4, 11, 2]]) shard(c, x, 3, w, h, l, 0.6);
        c.fillStyle = fade(c, 0, -96, 0, 0, [[0, AMBER, 0.02], [0.4, [255, 224, 178], 0.2], [1, [255, 226, 186], 0.3]]); c.beginPath(); c.moveTo(-10, -96); c.lineTo(12, -96); c.lineTo(27, 0); c.lineTo(-27, 0); c.closePath(); c.fill(); return; }
      glow(c, 0, -40, 62, 0.5, [110, 170, 255]); for (const [x, w, h, l] of [[-22, 9, 60, -4], [21, 9, 66, 5], [-10, 11, 88, -3], [10, 12, 92, 2], [0, 12, 78, 0]]) { c.save(); shard(c, x, 0, w, h, l, 0.5); c.restore(); }
      for (const x of [-13, -3, 7, 15]) { const y = rnd(8, 18), h = rnd(26, 46); line(c, [[x, -y], [x + rnd(-1.4, 1.4), -y - h * 0.5], [x * 0.86, -y - h]], [222, 244, 255], 0.9, 0.5); } for (const x of [-27, -15, 16, 29]) shard(c, x, 5, 4.4, rnd(10, 17), x * 0.12, 0.7); snow(c, [[-30, 4], [0, 7], [30, 4]], 3);
    },
    dam(c, done) {
      for (const x of [-36, 36]) poly(c, [[x - 7, 3], [x - 5, -46], [x + 5, -47], [x + 7, 3]], [74, 74, 116], { marks: 20, wob: 1 });
      if (done) { c.fillStyle = fade(c, 0, -30, 0, 8, [[0, [60, 118, 190], 0.6], [0.6, [140, 200, 240], 0.8], [1, [200, 236, 255], 0.5]]); c.beginPath(); c.moveTo(-28, -26); c.quadraticCurveTo(0, -34, 28, -26); c.lineTo(34, 8); c.lineTo(-34, 8); c.closePath(); c.fill(); for (let i = 0; i < 13; i++) { const x = -26 + i * 4.3 + rnd(-1.4, 1.4), y = rnd(-26, -16); line(c, [[x, y], [x * 1.06, y + 12], [x * 1.18, rnd(0, 7)]], [226, 246, 255], rnd(0.8, 1.8), rnd(0.35, 0.75)); } for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(rnd(-32, 32), rnd(4, 9), rnd(3, 7), rnd(1.4, 2.6), 0, 0, 7); c.fillStyle = css([236, 250, 255], 0.5); c.fill(); }
        for (const [x, y, a] of [[-22, -34, 0.5], [18, -8, -0.4], [2, 4, 0.1]]) { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[-15, -3], [15, -3], [15, 3], [-15, 3]], PLANK, { marks: 6, dir: 0 }); c.restore(); } return; }
      for (let i = 0; i < 5; i++) { const y = -i * 9; poly(c, [[-32, y + 1], [-32, y - 8], [32, y - 8], [32, y + 1]], mix(PLANK, NIGHT, rnd(0, 0.28)), { dir: 0, marks: 22, wob: 0.5 }); } for (const x of [-18, 18]) line(c, [[x, 2], [x, -48]], IRON, 3);
      for (const [x, y] of [[-26, -12], [8, -21], [26, -4]]) { line(c, [[x, y], [x + 1.5, y + 9], [x, 5]], [150, 214, 250], 1.8, 0.8); glow(c, x, 5, 9, 0.5, CYAN); }
      line(c, [[0, -44], [0, -62]], IRON, 3); c.beginPath(); c.arc(0, -62, 9, 0, 7); c.strokeStyle = css([170, 122, 96]); c.lineWidth = 2.6; c.stroke(); for (let i = 0; i < 4; i++) line(c, [[0, -62], [Math.cos(i * 0.785 + 0.2) * 9, -62 + Math.sin(i * 0.785 + 0.2) * 9], [Math.cos(i * 0.785 + 3.34) * 9, -62 + Math.sin(i * 0.785 + 3.34) * 9]], [170, 122, 96], 1.6);
      poly(c, [[-10, -15], [-10, -30], [9, -31], [9, -16]], [222, 216, 226], { marks: 3, wob: 0.4, shade: 0.5 }); for (const y of [-27, -23.6, -20]) line(c, [[-7, y], [6, y - 0.6]], [84, 72, 112], 1.1);
    },
    bell(c, done) {
      for (const s of [-1, 1]) { line(c, [[s * 27, 2], [s * 20, -62]], PLANK, 5); line(c, [[s * 34, 3], [s * 22, -34]], mix(PLANK, NIGHT, 0.35), 3.2); } line(c, [[-27, -60], [27, -61]], PLANK, 5.4); snow(c, [[-27, -63], [27, -64]], 2.4);
      if (done) { glow(c, 0, -30, 54, 0.55, AMBER); for (const r of [28, 38, 48]) { c.beginPath(); c.arc(0, -30, r, -0.7, 0.7); c.moveTo(-r * 0.76, -30 - r * 0.64); c.arc(0, -30, r, 3.84, 2.44, true); c.strokeStyle = css(AMBER, 0.8 - r * 0.012); c.lineWidth = 1.6; c.stroke(); } }
      c.save(); c.translate(0, -58); c.rotate(done ? 0.24 : 0.03); c.beginPath(); c.moveTo(-6, 2); c.bezierCurveTo(-15, 6, -13, 26, -21, 37); c.quadraticCurveTo(0, 44, 21, 37); c.bezierCurveTo(13, 26, 15, 6, 6, 2); c.quadraticCurveTo(0, -3, -6, 2); c.closePath(); const g = c.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, css([112, 142, 140])); g.addColorStop(0.3, css([196, 206, 170])); g.addColorStop(0.55, css([112, 116, 116])); g.addColorStop(1, css([44, 48, 88])); c.fillStyle = g; c.fill();
      for (const y of [9, 30]) line(c, [[-15 - y * 0.12, y], [0, y + 2.4], [15 + y * 0.12, y]], [64, 72, 96], 1.4, 0.8); for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(rnd(-13, 12), rnd(10, 32), rnd(1.6, 4), rnd(1, 2.6), 0, 0, 7); c.fillStyle = css([86, 166, 156], 0.55); c.fill(); } oval(c, 2, 42, 4, 4, IRON, { marks: 2 }); c.restore(); line(c, [[2, -14], [4, -4], [1, 2]], [176, 160, 150], 1.6);
    },
    lamp(c, done) { shadow(c, 0, 0, 14, 5, 0.45); oval(c, 0, 0, 13, 4.6, [70, 72, 112], { marks: 8 }); post(c, 62, 1, done ? 1 : 0, 1.35); if (!done) for (const x of [-9, 8]) shard(c, x, 3, 4, 14, x * 0.2, 0.5); poly(c, [[-9, -26], [-9, -36], [9, -36], [9, -26]], [206, 200, 216], { marks: 2, wob: 0.3 }); line(c, [[-4, -31], [4, -31]], [70, 60, 100], 2); },
    boiler(c, done) {
      Brush.hut(c, -34, 10, 0, 24, 18, [118, 96, 108], [84, 74, 108]); win(c, -24, -6, 8, 11, done); win(c, -7, 0, 13, 20, done); oval(c, 24, -15, 15, 16, [96, 84, 104], { marks: 26 }); line(c, [[11, -20], [37, -21]], IRON, 2); line(c, [[12, -9], [37, -9]], IRON, 2); line(c, [[24, -29], [24, -58]], [78, 72, 100], 7); line(c, [[22, -30], [22, -57]], [146, 142, 176], 1.4); poly(c, [[18, -58], [16, -64], [32, -64], [30, -58]], IRON, { marks: 3 });
      if (done) { glow(c, 24, -12, 30, 0.9); oval(c, 24, -11, 5, 5, [255, 206, 118], { marks: 0, shade: 0.2 }); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(25 + i * 2.2 + rnd(-3, 3), -68 - i * 4.4, 4 + i * 1.1, 0, 7); c.fillStyle = css([222, 220, 240], 0.34 - i * 0.028); c.fill(); } } else { oval(c, 24, -11, 5, 5, [40, 36, 62], { marks: 0 }); snow(c, [[12, -28], [24, -32], [36, -27]], 3); }
      line(c, [[24, 0], [32, 5], [44, 5]], [92, 86, 112], 5); snow(c, [[36, 3], [46, 3]], 2);
    }
  };
  const portal = KIND.portal, dwelling = KIND.dwelling;
  Object.assign(KIND, {
    link(c, o) { if (o.look !== 'lamp') shadow(c, 0, 0, 40, 11, 0.5); (LINK[o.look] || LINK.lamp)(c, o.state === 'done'); },
    twin(c, o) { shadow(c, 0, 0, 13, 4.4, 0.4); post(c, 58, 2, o.state === 'done' ? 1 : 0, 1.3); snow(c, [[-5, -84], [2, -89], [8, -84]], 2.4); snow(c, [[-12, 1], [0, 3], [12, 1]], 3); },
    page(c) { shadow(c, 0, 0, 16, 5, 0.42); glow(c, 0, -14, 30, 0.6, [170, 206, 255]); shard(c, -9, 1, 8, 25, 3, 0.5); shard(c, 8, 2, 9, 29, -3, 0.5); poly(c, [[-8, -5], [-7, -22], [7, -24], [8, -6]], [244, 236, 222], { marks: 4, wob: 0.6, shade: 0.4 }); for (const y of [-20, -17, -14, -11]) line(c, [[-4.6, y], [4.8, y - 0.8]], [78, 66, 112], 0.9); shard(c, 0, 4, 5, 9, 0, 0.8); },
    shaft(c, o) {                                   // the foot of a well: a round of masonry, a ladder up into the light, or a plug of ice
      shadow(c, 0, 0, 34, 10, 0.5); const open = o.state !== 'cold';
      if (open) { c.fillStyle = fade(c, 0, -108, 0, 2, [[0, AMBER, 0], [0.35, [255, 218, 160], 0.2], [1, [255, 224, 176], 0.42]]); c.beginPath(); c.moveTo(-13, -108); c.lineTo(13, -108); c.lineTo(24, 0); c.lineTo(-24, 0); c.closePath(); c.fill(); }
      oval(c, 0, -1, 28, 9, [72, 74, 118], { marks: 22 }); oval(c, 0, -3, 21, 6, open ? [214, 178, 142] : [52, 66, 128], { marks: 4, shade: 0.5 });
      if (open) { for (const x of [-7, 7]) line(c, [[x, -2], [x * 0.62, -104]], PLANK, 2.4); for (let i = 0; i < 11; i++) { const y = -8 - i * 9; line(c, [[-6.8 + i * 0.24, y], [6.8 - i * 0.24, y]], [150, 120, 120], 1.7, Math.min(1, 1.3 - i * 0.09)); } lamp(c, 20, -14, 3); line(c, [[20, -1], [20, -12]], IRON, 1.8); }
      else { shard(c, -9, 1, 9, 48, 3, 0.4); shard(c, 9, 1, 10, 58, -3, 0.5); shard(c, 0, 4, 9, 34, 0, 0.7); } if (o.owner) flag(c, -26, 0, 26, o.owner);
    },
    // a ring that sleeps: the shards stand, and what they hold is only dark
    portal(c, o) {
      if (o.state !== 'cold') return portal(c, o); shadow(c, 0, 0, 40, 13, 0.5); c.save(); c.translate(0, -31); c.beginPath(); c.ellipse(0, 0, 25, 31, 0, 0, 7); c.fillStyle = css([24, 26, 66], 0.82); c.fill(); for (let i = 0; i < 14; i++) { c.fillStyle = css([190, 206, 255], rnd(0.2, 0.8)); c.fillRect(rnd(-16, 16), rnd(-22, 22), 1.2, 1.2); } c.beginPath(); c.ellipse(0, 0, 22, 28, 0, 3.4, 5.2); c.strokeStyle = css([130, 150, 210], 0.6); c.lineWidth = 1.4; c.stroke(); c.restore();
      for (let i = 0; i < 13; i++) { const a = 2.5 + i / 12 * 4.4; c.save(); c.translate(Math.cos(a) * 28, -29 + Math.sin(a) * 33); c.rotate(a + 1.57); shard(c, 0, 4, 5.4, rnd(12, 19), 0, 0.12); c.restore(); } for (const s of [-1, 1]) shard(c, s * 31, 3, 9, 25, s * 4, 0.15);
    },
    dwelling(c, o) { const H = o.people === 'echofolk' && HOMES[o.unit]; if (!H) return dwelling(c, o); start(hashString('home' + o.unit) % 9973); shadow(c, 0, -2, 58, 17, 0.5); H(c); if (o.owner) flag(c, 48, 4, 34, o.owner); }
  });

  // ── the homes of the Echofolk ──
  const HOMES = {
    moth(c) {                                      // cocoons on an arch of roots, each with a light inside, and somebody just out
      for (const s of [-1, 1]) { strand(c, s * 40, 84, 9, 3, BARK); strand(c, s * 31, 80, 6, 4, BARK); } line(c, [[-40, -70], [-18, -88], [10, -90], [40, -72]], mix(BARK, NIGHT, 0.2), 8); line(c, [[-40, -72], [-18, -90], [10, -92], [40, -74]], [150, 138, 178], 1.8, 0.7);
      for (const [x, y, w, h, on] of [[-24, -34, 11, 21, 1], [2, -28, 14, 27, 1], [27, -38, 10, 19, 0]]) { line(c, [[x, y - h], [x + 1, -86]], [196, 190, 220], 1.2); glow(c, x, y, h * 1.7, on ? 0.5 : 0.2, VIOLET); c.beginPath(); c.moveTo(x, y - h); c.bezierCurveTo(x + w * 1.5, y - h * 0.5, x + w * 1.1, y + h * 0.8, x, y + h); c.bezierCurveTo(x - w * 1.1, y + h * 0.8, x - w * 1.5, y - h * 0.5, x, y - h); const g = c.createRadialGradient(x - 2, y + 2, 2, x, y, h); g.addColorStop(0, css(on ? [250, 236, 255] : [150, 132, 190])); g.addColorStop(0.5, css([166, 136, 216])); g.addColorStop(1, css([74, 60, 130])); c.fillStyle = g; c.fill();
        for (let i = -3; i < 4; i++) line(c, [[x - w * 0.9, y + i * h * 0.24 - 2], [x, y + i * h * 0.24 + 2], [x + w * 0.9, y + i * h * 0.24 - 2]], [222, 210, 246], 0.8, 0.5); if (on) { c.beginPath(); c.ellipse(x, y + h * 0.35, 3.4, 5, 0, 0, 7); c.fillStyle = css([255, 250, 230]); c.fill(); } }
      for (const [x, y, s] of [[-44, -52, 1], [44, -20, 0.8], [16, -64, 0.6]]) { glow(c, x, y, 13 * s, 0.5, CYAN); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 9 * s, y - 11 * s, x + k * 12 * s, y - 2 * s); c.quadraticCurveTo(x + k * 7 * s, y + 5 * s, x, y); c.fillStyle = css([206, 196, 250], 0.92); c.fill(); } line(c, [[x, y - 3 * s], [x, y + 5 * s]], [90, 74, 146], 2 * s); }
    },
    iceAngler(c) {                                 // a hole in the black ice, a shelter of ribs, and the lights that are not lamps
      oval(c, 6, 0, 40, 13, [36, 62, 122], { marks: 14, shade: 0.4 }); c.beginPath(); c.ellipse(6, 0, 29, 8.4, 0, 0, 7); c.fillStyle = css([8, 18, 50]); c.fill(); c.beginPath(); c.ellipse(6, 0, 33, 10.4, 0, 0, 7); c.strokeStyle = css(PALE, 0.7); c.lineWidth = 2.4; c.stroke(); for (const [x, y] of [[-6, 1], [17, -2], [6, 4]]) glow(c, x, y, 13, 0.7, CYAN);
      for (const [x, y, w, h, l] of [[-31, 4, 6, 20, -3], [44, 4, 6, 24, 4], [36, 9, 4, 12, 2], [-20, 10, 4, 11, -2]]) shard(c, x, y, w, h, l, 0.6);
      for (let i = 0; i < 6; i++) { const x = -40 + i * 13; c.beginPath(); c.moveTo(x, -9); c.quadraticCurveTo(x - 7, -52 - Math.sin(i * 0.63) * 14, x + 15, -58 - Math.sin(i * 0.63) * 16); c.strokeStyle = css(i & 1 ? [150, 160, 204] : [184, 194, 230]); c.lineWidth = 4 - i * 0.3; c.lineCap = 'round'; c.stroke(); } line(c, [[-33, -54], [0, -76], [42, -66]], [150, 160, 204], 4); line(c, [[-33, -56], [0, -78], [42, -68]], PALE, 1.2, 0.8);
      line(c, [[42, -66], [52, -58], [50, -40]], [120, 134, 186], 1.8); glow(c, 50, -35, 32, 0.8, CYAN); oval(c, 50, -35, 5, 6, [208, 255, 246], { marks: 0, shade: 0.2 }); line(c, [[-14, -72], [-16, -40]], [120, 134, 186], 1.4); glow(c, -16, -36, 22, 0.7, CYAN); oval(c, -16, -36, 3.6, 4.4, [208, 255, 246], { marks: 0, shade: 0.2 });
    },
    mirrorStag(c) {                                // two great panes that lean together; in each of them the other side of the hall
      glow(c, 0, -44, 66, 0.4, [170, 200, 255]);
      for (const s of [-1, 1]) { const p = [[s * 5, 2], [s * 7, -72], [s * 19, -88], [s * 34, -64], [s * 38, 0]]; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = fade(c, s * 38, -80, 0, 0, [[0, [214, 232, 255], 0.98], [0.35, [112, 146, 214], 0.98], [0.6, [58, 70, 148], 1], [1, [156, 190, 240], 0.98]]); c.fill(); c.save(); c.clip(); for (let i = 0; i < 4; i++) { c.fillStyle = css([255, 255, 255], 0.13); c.save(); c.translate(s * 22, -40 + i * 26); c.rotate(-0.7 * s); c.fillRect(-60, -4, 120, 5 + i * 2); c.restore(); }
        c.fillStyle = css([28, 30, 82], 0.55); c.beginPath(); c.ellipse(s * 22, -18, 8, 5, 0, 0, 7); c.fill(); c.fillRect(s * 22 - 6, -17, 1.6, 15); c.fillRect(s * 22 + 4, -17, 1.6, 15); line(c, [[s * 27, -22], [s * 30, -32]], [28, 30, 82], 2.4, 0.55); line(c, [[s * 30, -32], [s * 35, -42]], [28, 30, 82], 1.2, 0.55); line(c, [[s * 30, -32], [s * 26, -43]], [28, 30, 82], 1.2, 0.55); c.restore(); c.strokeStyle = css([238, 248, 255], 0.9); c.lineWidth = 1.5; c.stroke(); }
      for (const s of [-1, 1]) { line(c, [[s * 12, -80], [s * 22, -100], [s * 18, -116]], [222, 236, 255], 3); line(c, [[s * 20, -96], [s * 34, -106]], [222, 236, 255], 2.2); line(c, [[s * 21, -102], [s * 30, -118]], [222, 236, 255], 1.8); }
      for (const [x, w, h] of [[-46, 6, 26], [46, 7, 30], [-38, 4, 13], [39, 4, 15]]) shard(c, x, 5, w, h, x * 0.08, 0.7); c.fillStyle = css([12, 16, 52], 0.9); c.beginPath(); c.moveTo(-5, 2); c.lineTo(-6, -66); c.lineTo(6, -66); c.lineTo(5, 2); c.fill(); glow(c, 0, -22, 26, 0.7, [190, 220, 255]);
    }
  };
})();
