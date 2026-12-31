'use strict';

// Starglass — drawings of the things on the map. Ground pixels (32 a tile), the entry's foot at (0, 0); the light comes from the upper
// left; lit and warm = yours or free, grey and dark = the Regent's (spec/look.md).
//   Art.object(ctx, type, { size, t, owner, variant, style, res, people, lit })   size: px a tile (32 when left out)
//   Art.hero(ctx, who, { size, t, side, facing, walk })                           art/figures.js
var Art = typeof Art === 'object' && Art ? Art : {};     // art/units.js (session 1b) adds to the same object

const ObjectArt = (() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, hut, trace, body, NIGHT, SNOW } = Brush;
  const WOOD = [134, 98, 84], DARKWOOD = [92, 68, 74], ROOF = [120, 84, 92], STONE = [146, 140, 164], COPPER = [92, 142, 140], BRASS = [214, 164, 86];
  const RES = { gold: [236, 184, 84], timber: [166, 116, 84], stone: [150, 146, 172], glass: [138, 206, 214], copper: [206, 118, 78], stardust: [196, 176, 246], frostsalt: [222, 236, 250] };
  const grey = (col, owner) => owner === 'regent' ? mix(col, [96, 94, 122], 0.6) : col;
  const lit = (o) => o.lit !== undefined ? o.lit > 0.5 : o.owner !== 'regent';

  function log(c, x, y, r) { oval(c, x, y, r, r, [196, 152, 116], { shade: 0.5, marks: 3 }); c.strokeStyle = css([120, 82, 76], 0.8); c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, r * 0.55, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = css([94, 66, 70]); c.lineWidth = 1.1; c.stroke(); }
  function cube(c, x, y, s, col) { poly(c, [[x - s, y], [x - s, y - s], [x + s * 0.3, y - s], [x + s * 0.3, y]], col, { wob: 0.5, marks: 5 }); poly(c, [[x + s * 0.3, y], [x + s * 0.3, y - s], [x + s, y - s * 1.35], [x + s, y - s * 0.4]], mix(col, NIGHT, 0.42), { wob: 0.4, marks: 2 }); poly(c, [[x - s, y - s], [x - s * 0.3, y - s * 1.4], [x + s, y - s * 1.35], [x + s * 0.3, y - s]], mix(col, [240, 236, 240], 0.55), { wob: 0.4, marks: 2, shade: 0.3 }); }
  function shard(c, x, y, w, h, col, a = 0) { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[-w, 0], [-w * 0.8, -h * 0.7], [0, -h], [w * 0.8, -h * 0.62], [w, 0]], col, { wob: 0.3, marks: 3 }); poly(c, [[0, 0], [0, -h], [w * 0.8, -h * 0.62], [w, 0]], mix(col, NIGHT, 0.32), { wob: 0.2, marks: 1, shade: 0.3 }); line(c, [[-w * 0.5, -h * 0.15], [-w * 0.4, -h * 0.62]], [255, 255, 255], 0.9, 0.75); c.restore(); }
  function heap(c, w, h, col) { poly(c, [[-w, 0], [-w * 0.7, -h * 0.5], [-w * 0.15, -h], [w * 0.3, -h * 0.86], [w * 0.75, -h * 0.4], [w, 0], [0, 2.5]], col, { wob: 0.8, dir: 0.9, marks: 26 }); }
  function star(c, x, y, r, a = 1) { c.fillStyle = css([255, 246, 220], a); c.beginPath(); for (let i = 0; i < 8; i++) { const q = i & 1 ? r * 0.28 : r; c.lineTo(x + Math.cos(i * 0.785) * q, y + Math.sin(i * 0.785) * q); } c.fill(); }

  function drift(c, w, y = 2, sooty) { for (let i = 0; i < 12; i++) { const x = rnd(-w, w); if (Math.abs(x) < 9) continue; c.beginPath(); c.ellipse(x, y + rnd(-2.4, 1.6) - Math.abs(x) * 0.05, rnd(3, 9), rnd(1.1, 2.5), 0, 0, 7); c.fillStyle = css(mix(sooty ? [112, 112, 142] : [142, 148, 188], [192, 194, 218], rnd()), rnd(0.25, 0.6)); c.fill(); } }

  const WORK = {
    timber(c, o) {
      hut(c, -34, 10, -8, 24, 20, grey(WOOD, o.owner), grey(ROOF, o.owner)); win(c, -20, -13, 7, 12, lit(o)); win(c, -4, -9, 10, 19, false, true);
      c.save(); c.translate(22, -20); c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); c.lineTo(Math.cos(a + 0.2) * 17.6, Math.sin(a + 0.2) * 17.6); } c.closePath(); body(c, [178, 182, 206], [-17, -17, 17, 17], { marks: 14, dir: 0.5 }); c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.fillStyle = css(DARKWOOD); c.fill(); c.restore();
      poly(c, [[2, 0], [3, -15], [44, -13], [45, 2]], DARKWOOD, { dir: 0 }); for (const [x, y] of [[8, -4], [17, -4], [26, -3], [35, -3], [12, -12], [21, -12], [30, -11], [16, -19.5], [25, -19]]) log(c, x + 2, y, 4.9); snow(c, [[8, -21], [18, -25], [30, -22], [38, -14]], 2);
    },
    stone(c, o) {
      poly(c, [[-46, -4], [-42, -46], [-22, -66], [4, -60], [20, -40], [38, -34], [46, -4], [20, 0], [-24, 0]], grey([132, 126, 154], o.owner), { wob: 1.6, dir: 0.1, marks: 60 });
      for (const [x, y, w] of [[-38, -28, 30], [-32, -44, 26], [-4, -26, 34], [2, -42, 14]]) { line(c, [[x, y], [x + w, y + 1]], NIGHT, 1.3, 0.45); line(c, [[x, y + 1.4], [x + w, y + 2.4]], [220, 214, 228], 1, 0.45); }
      snow(c, [[-43, -46], [-22, -67], [4, -61], [20, -41], [38, -35]], 4);
      line(c, [[16, -2], [20, -62]], DARKWOOD, 3.4); line(c, [[20, -60], [-10, -50]], DARKWOOD, 2.6); line(c, [[20, -60], [34, -4]], DARKWOOD, 2.4); line(c, [[-9, -50], [-9, -26]], [60, 52, 72], 1); cube(c, -9, -17, 7, STONE);
      cube(c, 30, 0, 8, STONE); cube(c, -32, 2, 7, STONE); cube(c, 38, -9, 5, STONE); lamp(c, 20, -65, 2.6, lit(o));
    },
    gold(c, o) {
      poly(c, [[-46, -6], [-40, -34], [-20, -54], [14, -58], [38, -36], [46, -4], [0, 0]], grey([106, 98, 128], o.owner), { wob: 1.6, dir: 1, marks: 60 }); snow(c, [[-41, -35], [-20, -55], [14, -59], [38, -37]], 4);
      for (let i = 0; i < 12; i++) { const x = rnd(-34, 34), y = -rnd(10, 40); line(c, [[x, y], [x + rnd(3, 8), y - rnd(1, 4)]], RES.gold, rnd(1, 2), 0.85); }
      win(c, -2, 0, 24, 32, false); if (lit(o)) { glow(c, -2, -8, 26, 0.8); c.fillStyle = 'rgba(255,180,90,.4)'; c.fillRect(-12, -18, 20, 18); }
      line(c, [[-15, 1], [-14, -31], [11, -31], [12, 1]], DARKWOOD, 4.4); line(c, [[-17, -30], [14, -30]], WOOD, 4.4);
      line(c, [[-4, -2], [18, 8]], [84, 74, 92], 1.4); line(c, [[5, -3], [28, 6]], [84, 74, 92], 1.4);
      poly(c, [[12, 1], [10, -11], [30, -10], [28, 3]], [98, 82, 98], { marks: 6 }); c.save(); c.translate(20, -10); heap(c, 9.4, 7, RES.gold); c.restore(); star(c, 16, -16, 4); star(c, 24, -13, 2.6); for (const x of [15, 25]) { c.beginPath(); c.arc(x, 3, 2.8, 0, 7); c.fillStyle = css([58, 48, 66]); c.fill(); }
    },
    glass(c, o) {
      oval(c, -8, -22, 29, 27, grey([164, 116, 108], o.owner), { marks: 60, dir: 0.1 }); poly(c, [[-38, 0], [-36, -14], [20, -14], [22, 0]], grey([146, 104, 104], o.owner), { dir: 0 });
      poly(c, [[-14, -44], [-12, -72], [0, -72], [2, -44]], grey([146, 104, 104], o.owner), { dir: 0 }); snow(c, [[-34, -34], [-20, -46], [-14, -48]], 3.4); snow(c, [[-13, -73], [1, -73]], 2);
      if (lit(o)) for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-4 + i * 5, -78 - i * 6, 4 + i * 1.5, 3 + i, 0.3, 0, 7); c.fillStyle = 'rgba(232,214,222,' + (0.45 - i * 0.07) + ')'; c.fill(); }
      win(c, -8, 0, 17, 20, lit(o)); if (lit(o)) glow(c, -8, -8, 38, 0.6);
      poly(c, [[22, 0], [22, -7], [46, -6], [46, 2]], WOOD, { dir: 0 }); for (const [x, h, col] of [[26, 13, RES.glass], [33, 19, [170, 222, 206]], [40, 11, [214, 190, 236]]]) { c.save(); c.translate(x, -7); c.globalAlpha = 0.92; trace(c, [[-3.6, 0], [-3.6, -h * 0.55], [-1.3, -h * 0.75], [-1.3, -h], [1.3, -h], [1.3, -h * 0.75], [3.6, -h * 0.55], [3.6, 0]], 0.2); body(c, col, [-4, -h, 4, 0], { marks: 2, round: true, shade: 0.7 }); line(c, [[-2, -2], [-2, -h * 0.5]], [255, 255, 255], 1, 0.8); c.restore(); }
    },
    copper(c, o) {
      poly(c, [[-46, -2], [-40, -24], [-18, -34], [22, -34], [40, -22], [46, -2], [0, 4]], grey([158, 98, 88], o.owner), { wob: 1.6, dir: 0.1, marks: 70 }); oval(c, 0, -14, 28, 11, [62, 42, 66], { shade: 0.6 });
      for (let i = 0; i < 10; i++) line(c, [[rnd(-40, 34), -rnd(4, 30)], [rnd(-38, 38), -rnd(4, 30)]], RES.copper, 1.3, 0.22); snow(c, [[-41, -25], [-18, -35], [4, -36]], 3.4);
      line(c, [[-20, -10], [-3, -70]], DARKWOOD, 3.4); line(c, [[18, -10], [3, -70]], DARKWOOD, 3.4); line(c, [[-14, -32], [13, -32]], DARKWOOD, 2.4); line(c, [[-9, -50], [8, -50]], DARKWOOD, 2.2);
      c.beginPath(); c.arc(0, -70, 9, 0, 7); c.lineWidth = 3; c.strokeStyle = css(grey([196, 128, 88], o.owner)); c.stroke(); for (let i = 0; i < 6; i++) line(c, [[0, -70], [Math.cos(i * 1.05) * 8, -70 + Math.sin(i * 1.05) * 8]], [150, 96, 80], 1.2); line(c, [[0, -61], [0, -18]], [50, 42, 62], 1); lamp(c, 0, -30, 2.8, lit(o));
      c.save(); c.translate(33, 3); heap(c, 13, 11, RES.copper); c.restore(); star(c, 30, -6, 2.4, 0.8);
    },
    stardust(c, o) {
      hut(c, -40, -8, -4, 18, 15, grey([122, 112, 152], o.owner), grey([82, 84, 132], o.owner)); win(c, -24, -4, 9, 15, lit(o));
      line(c, [[14, 0], [15, -44]], DARKWOOD, 4); line(c, [[4, 1], [15, -22], [27, 1]], DARKWOOD, 2.6);        // the bowl that catches what falls from the still sky
      c.beginPath(); c.moveTo(-14, -62); c.quadraticCurveTo(14, -22, 44, -58); c.quadraticCurveTo(15, -50, -14, -62); c.closePath(); body(c, grey(BRASS, o.owner), [-14, -62, 44, -38], { round: true });
      c.beginPath(); c.ellipse(15, -59, 29, 7.4, 0.06, 0, 7); body(c, [74, 66, 128], [-14, -66, 44, -52], { marks: 12, dir: 0 }); c.strokeStyle = css(grey([238, 196, 122], o.owner)); c.lineWidth = 1.7; c.stroke();
      if (lit(o)) glow(c, 15, -60, 36, 0.6, RES.stardust); for (let i = 0; i < 15; i++) star(c, 15 + rnd(-25, 25), -60 - rnd(-3, 34) * (0.3 + rnd()), rnd(1.3, 3.6), lit(o) ? rnd(0.6, 1) : 0.3);
    },
    frostsalt(c, o) {
      poly(c, [[-46, 0], [-42, -18], [40, -18], [46, 0]], DARKWOOD, { dir: 0 }); for (const x of [-30, -2, 26]) { oval(c, x, -11, 13, 5.4, [142, 196, 222], { marks: 6, shade: 0.5 }); c.strokeStyle = css(SNOW); c.lineWidth = 1.5; c.stroke(); }
      hut(c, -36, -4, -18, 17, 14, grey([124, 136, 164], o.owner), grey([92, 110, 146], o.owner)); win(c, -20, -20, 8, 13, lit(o));
      for (const [x, y, s] of [[14, -17, 1], [30, -14, 1.25], [6, 2, 0.8], [38, 3, 0.9]]) { c.save(); c.translate(x, y); c.scale(s, s); poly(c, [[-9, 0], [-3, -13], [1, -17], [5, -11], [10, 0], [0, 2]], RES.frostsalt, { wob: 0.7, marks: 10 }); c.restore(); }
      star(c, 30, -34, 3, 0.9); star(c, 15, -36, 2.2, 0.8);
    }
  };

  const HOME = {
    observatory(c, o) {                           // the kite loft
      poly(c, [[-15, 0], [-11, -58], [13, -58], [17, 0]], grey(WOOD, o.owner), { dir: 0, marks: 50 }); line(c, [[-13, -20], [15, -44]], DARKWOOD, 2.4); line(c, [[15, -20], [-12, -44]], DARKWOOD, 2.4);
      poly(c, [[-27, -56], [-24, -61], [26, -61], [29, -56], [0, -52]], DARKWOOD, { dir: 0 }); hut(c, -15, 17, -60, 13, 17, grey([152, 118, 104], o.owner), grey(COPPER, o.owner)); win(c, 1, -60, 9, 11, lit(o)); win(c, 1, 0, 12, 19, lit(o));
      for (const [x, y, s, col] of [[40, -84, 1.1, [232, 122, 88]], [-42, -76, 0.9, [238, 196, 112]], [34, -46, 0.75, [134, 186, 204]]]) { line(c, [[x > 0 ? 24 : -22, -58], [x, y + 8 * s]], [220, 214, 230], 0.7, 0.7); poly(c, [[x, y - 12 * s], [x + 9 * s, y], [x, y + 11 * s], [x - 9 * s, y]], grey(col, o.owner), { marks: 6, wob: 0.6 }); line(c, [[x, y - 12 * s], [x, y + 11 * s]], [90, 66, 80], 0.8); line(c, [[x, y + 11 * s], [x + 5, y + 17 * s], [x + 1, y + 23 * s], [x + 6, y + 29 * s]], col, 1.3); }
    },
    rootfolk(c, o) {                              // a hollow stump that somebody keeps warm
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, [[s * 20, -14], [s * (34 + i * 4), -8 + i * 3], [s * (44 - i * 4), -1 + i * 2]], [104, 80, 82], 6 - i);
      poly(c, [[-32, 0], [-26, -34], [-22, -56], [-10, -50], [0, -62], [10, -52], [22, -60], [27, -32], [33, 0], [0, 4]], [120, 92, 88], { wob: 1.4, dir: 1.5, marks: 80 });
      for (let i = 0; i < 34; i++) { c.beginPath(); c.ellipse(rnd(-29, 14), -rnd(10, 54), rnd(2, 6), rnd(1.4, 3.4), 0, 0, 7); c.fillStyle = css(rnd() < 0.5 ? [92, 124, 96] : [136, 154, 104], 0.75); c.fill(); }
      win(c, 0, 1, 18, 26, lit(o)); c.beginPath(); c.arc(0, -16, 11.4, Math.PI, 0); c.strokeStyle = css([82, 60, 68]); c.lineWidth = 3; c.stroke(); win(c, -17, -28, 6, 8, lit(o)); win(c, 16, -34, 6, 8, lit(o));
      line(c, [[20, -50], [34, -68], [32, -80]], [104, 80, 82], 3.4); line(c, [[31, -66], [42, -74]], [104, 80, 82], 2); lamp(c, 42, -66, 3, lit(o)); snow(c, [[-22, -57], [-10, -51], [0, -63], [10, -53], [22, -61]], 3.4);
    },
    regency(c, o) {                               // a form for every bed
      for (const [x0, x1, y, h] of [[-42, 42, -4, 30], [-28, 28, -30, 26]]) { poly(c, [[x0, y], [x0 + 1, y - h], [x1 - 1, y - h], [x1, y]], [104, 102, 130], { wob: 0.3 }); snow(c, [[x0, y - h - 1], [x1, y - h - 1]], 2.6); for (let x = x0 + 8; x < x1 - 4; x += 10) if (Math.abs(x) > 7 || y < -10) win(c, x, y - h + 17, 4.6, 9, lit(o), true); }
      c.fillStyle = css([40, 38, 64]); c.fillRect(-7, -22, 14, 22); poly(c, [[-11, -24], [11, -24], [11, -30], [-11, -30]], [76, 66, 98], { wob: 0.2, marks: 2 }); if (lit(o)) glow(c, 0, -10, 28, 0.5);
      poly(c, [[-8, -58], [8, -58], [8, -78], [-8, -78]], [84, 82, 110], { wob: 0.2 }); oval(c, 0, -68, 6, 6, [186, 186, 206], { marks: 2 }); line(c, [[0, -68], [-3, -71]], [44, 40, 66], 1.3);
    }
  };

  const KIND = {
    castle(c, o) { CastleArt.draw(c, o); },
    working(c, o) { shadow(c, 0, -4, 60, 17, 0.5); (WORK[o.res] || WORK.stone)(c, o); drift(c, 44, 2, o.owner === 'regent'); flag(c, -40, -2, 40, o.owner); },
    dwelling(c, o) { shadow(c, 0, -2, 54, 16, 0.5); (HOME[o.people] || HOME.rootfolk)(c, o); drift(c, o.people === 'observatory' ? 22 : 38, 2, o.owner === 'regent'); if (o.owner) flag(c, 38, 2, 34, o.owner); },
    tower(c, o) {
      shadow(c, 2, 0, 30, 10, 0.5); oval(c, 0, -3, 25, 9, [124, 118, 150], { marks: 22 }); poly(c, [[-15, -2], [-9, -76], [10, -76], [16, -2], [0, 3]], grey([168, 156, 168], o.owner), { round: true, dir: 0.1, marks: 60, wob: 1.2 });
      for (let k = 0; k < 7; k++) line(c, [[-12 + k * 0.7, -8 - k * 9.6], [12 - k * 0.5, -11 - k * 9.6]], NIGHT, 0.9, 0.25);
      poly(c, [[-18, -74], [-17, -80], [18, -80], [19, -74], [0, -70]], DARKWOOD, { dir: 0 }); for (const x of [-13, 0, 13]) line(c, [[x, -79], [x * 0.9, -95]], DARKWOOD, 2.2);
      if (lit(o)) { oval(c, 0, -86, 6, 6, [255, 218, 140], { shade: 0.2, marks: 0 }); glow(c, 0, -86, 38, 0.8); } poly(c, [[-20, -93], [-3, -111], [3, -112], [21, -93], [0, -90]], grey(COPPER, o.owner), { round: true }); snow(c, [[-18, -95], [-2, -113], [8, -106]], 3);
      drift(c, 22, 3); win(c, 1, 1, 10, 18, lit(o)); win(c, -2, -44, 5, 10, lit(o)); if (o.owner) flag(c, 0, -110, 20, o.owner);
    },
    mill(c, o) {
      shadow(c, 0, -2, 56, 16, 0.5); poly(c, [[-30, 0], [-24, -44], [22, -44], [28, 0]], [150, 126, 128], { dir: 0, marks: 60, wob: 1.2 }); poly(c, [[-31, -42], [-14, -70], [12, -72], [29, -42], [0, -38]], ROOF, { dir: 1.2 }); snow(c, [[-29, -44], [-14, -71], [12, -73], [27, -45]], 4);
      win(c, -12, 0, 13, 22, true); win(c, 10, -20, 7, 11, true); win(c, -10, -46, 6, 8, false);
      c.save(); c.translate(27, -22); for (let i = 0; i < 10; i++) { const a = i * 0.6283 + 0.2; c.save(); c.rotate(a); poly(c, [[15, -5], [25, -4], [25, 4], [15, 5]], WOOD, { marks: 3, wob: 0.4 }); c.restore(); line(c, [[0, 0], [Math.cos(a) * 21, Math.sin(a) * 21]], DARKWOOD, 2); } c.beginPath(); c.arc(0, 0, 17, 0, 7); c.strokeStyle = css(DARKWOOD); c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fillStyle = css(DARKWOOD); c.fill(); c.restore();
      drift(c, 30); for (let i = 0; i < 6; i++) poly(c, [[12 + i * 6, -2], [13 + i * 6, 6 + rnd(0, 6)], [16 + i * 6, -2]], [206, 226, 246], { marks: 1, wob: 0.2, shade: 0.4 });     // the wheel froze as it stood
    },
    workshop(c, o) {
      shadow(c, 0, -14, 44, 14, 0.45); hut(c, -32, 16, -12, 22, 18, [136, 112, 124], [96, 78, 106]); win(c, -20, -16, 8, 11, true); win(c, -2, -11, 13, 21, true); poly(c, [[-26, -44], [-26, -62], [-17, -62], [-17, -48]], STONE, { marks: 8 });
      line(c, [[24, -10], [24, -44]], DARKWOOD, 2.8); line(c, [[24, -42], [38, -42]], DARKWOOD, 2.2); c.save(); c.translate(37, -32); c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 4 < 2 ? 9 : 6.6; c.lineTo(Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); } c.closePath(); body(c, BRASS, [-9, -9, 9, 9], { marks: 4 }); c.beginPath(); c.arc(0, 0, 2.6, 0, 7); c.fillStyle = css(DARKWOOD); c.fill(); c.restore();
      poly(c, [[20, -2], [22, -10], [36, -10], [38, -2]], [84, 80, 106], { marks: 6 }); poly(c, [[16, -9], [20, -13], [42, -13], [36, -8]], [112, 108, 136], { marks: 5 });
    },
    shrine(c) {                                   // a lens on two leaning stones; it holds a piece of moving sky
      shadow(c, 0, 0, 30, 10, 0.45); oval(c, 0, -2, 25, 8, STONE, { marks: 20 }); for (const s of [-1, 1]) poly(c, [[s * 22, -2], [s * 20, -34], [s * 14, -56], [s * 9, -52], [s * 11, -26], [s * 10, -1]], mix(STONE, NIGHT, s > 0 ? 0.3 : 0), { wob: 1.2, dir: 1.4 });
      glow(c, 0, -40, 36, 0.5, [150, 176, 255]); oval(c, 0, -40, 14, 16, [92, 108, 196], { marks: 22, dir: 0.4 }); for (let i = 0; i < 7; i++) star(c, rnd(-9, 9), -40 + rnd(-11, 11), rnd(1, 2.6)); c.beginPath(); c.ellipse(0, -40, 14, 16, 0, 0, 7); c.strokeStyle = css(BRASS); c.lineWidth = 2.6; c.stroke(); line(c, [[-8, -46], [-4, -51]], [255, 255, 255], 2, 0.8);
      snow(c, [[-20, -36], [-14, -57], [-9, -53]], 2.6); snow(c, [[9, -53], [14, -57], [19, -44]], 2.6);
    },
    portal(c) {
      shadow(c, 0, 0, 40, 13, 0.5); glow(c, 0, -30, 52, 0.55, [120, 160, 255]); c.save(); c.translate(0, -31); c.beginPath(); c.ellipse(0, 0, 25, 31, 0, 0, 7); const g = c.createRadialGradient(0, 4, 2, 0, 0, 31); g.addColorStop(0, '#dff4ff'); g.addColorStop(0.3, '#7fb4f4'); g.addColorStop(0.75, '#3b3f9c'); g.addColorStop(1, '#221f5c'); c.fillStyle = g; c.fill();
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(0, 0, 20 - i * 4.4, 26 - i * 5.6, 0.4 * i, i, i + 3.6); c.strokeStyle = 'rgba(214,236,255,' + (0.35 + i * 0.1) + ')'; c.lineWidth = 1.6; c.stroke(); } c.restore();
      for (let i = 0; i < 13; i++) { const a = 2.5 + i / 12 * 4.4; shard(c, Math.cos(a) * 28, -29 + Math.sin(a) * 33, 6.4, rnd(13, 21), [150, 190, 232], a + 1.57); } for (const s of [-1, 1]) shard(c, s * 31, 2, 10, 26, [128, 170, 220], s * 0.2);
    },
    camp(c) {
      shadow(c, 0, -4, 34, 11, 0.42); poly(c, [[-32, -6], [-12, -44], [-8, -44], [12, -8], [-8, -2]], [186, 142, 110], { dir: 1.2, marks: 40 }); poly(c, [[-8, -2], [-10, -44], [12, -8]], [130, 92, 94], { marks: 12 }); poly(c, [[-6, -3], [-9, -28], [3, -6]], [58, 44, 66], { marks: 0 }); snow(c, [[-28, -14], [-12, -45], [-6, -42]], 2.6);
      for (const a of [-0.5, 0.4]) line(c, [[24 - Math.cos(a) * 8, -Math.sin(a) * 3], [24 + Math.cos(a) * 8, -1 + Math.sin(a) * 3]], DARKWOOD, 3); glow(c, 24, -7, 32, 0.8); for (const [s, col] of [[1, [236, 110, 62]], [0.62, [255, 196, 96]], [0.3, [255, 246, 206]]]) poly(c, [[24 - 6 * s, -1], [24 - 4 * s, -9 * s - 1], [24 + 1 * s, -19 * s], [24 + 5 * s, -8 * s], [24 + 6 * s, -1]], col, { marks: 0, shade: 0.1 });
    },
    well(c) {
      shadow(c, 0, 0, 25, 9, 0.42); poly(c, [[-18, -8], [-16, 3], [0, 7], [16, 3], [18, -8]], STONE, { round: true, dir: 0, marks: 30 }); for (const x of [-9, 0, 9]) line(c, [[x, -3], [x, 5]], NIGHT, 0.8, 0.3); oval(c, 0, -8, 18, 6.4, mix(STONE, SNOW, 0.5), { marks: 5 }); c.beginPath(); c.ellipse(0, -8, 13.4, 4.4, 0, 0, 7); c.fillStyle = '#ffd079'; c.fill(); glow(c, 0, -12, 34, 0.85);
      line(c, [[-15, -6], [-13, -36]], DARKWOOD, 2.6); line(c, [[15, -6], [13, -36]], DARKWOOD, 2.6); poly(c, [[-20, -33], [-2, -47], [2, -47], [20, -33], [0, -31]], ROOF, { dir: 1.2 }); snow(c, [[-18, -35], [0, -48], [18, -35]], 3); for (let i = 0; i < 5; i++) star(c, rnd(-9, 9), -rnd(14, 28), rnd(1, 2.2), 0.9);
    },
    sign(c) {
      shadow(c, 0, 0, 13, 4.4, 0.36); line(c, [[0, 1], [1, -36]], DARKWOOD, 3.2); poly(c, [[-15, -34], [11, -36], [18, -30.5], [11, -25], [-15, -24]], WOOD, { dir: 0, marks: 16 }); poly(c, [[14, -21], [-9, -22], [-15, -17], [-9, -12.5], [14, -13]], mix(WOOD, NIGHT, 0.12), { dir: 0, marks: 14 }); for (const y of [-31.5, -28.5]) line(c, [[-10, y], [8, y - 0.6]], [84, 60, 68], 1, 0.7); line(c, [[-7, -17.4], [9, -17]], [84, 60, 68], 1, 0.7); snow(c, [[-14, -35], [10, -37]], 2.4);
    },
    chest(c) {
      shadow(c, 0, 0, 20, 6.4, 0.45); glow(c, 0, -13, 26, 0.5); poly(c, [[-15, 0], [-15, -12], [14, -13], [15, 0]], [142, 88, 76], { dir: 0, marks: 20 }); c.beginPath(); c.moveTo(-16, -12); c.bezierCurveTo(-15, -25, 14, -26, 15.6, -13); c.closePath(); body(c, [160, 100, 80], [-16, -24, 16, -12], { round: true, dir: 0 });
      c.fillStyle = '#ffdc8e'; c.fillRect(-14, -13.6, 28, 2); for (const x of [-10, 9]) { line(c, [[x, 0], [x, -20]], BRASS, 2.2); } poly(c, [[-3, -6], [-3, -14], [3, -14], [3, -6]], BRASS, { marks: 1, wob: 0.2 }); snow(c, [[-12, -20], [0, -23.4]], 2);
    },
    // the thing itself on a bank of snow, with the light of its rank (art/artifacts.js); without a name a splinter on a stone
    artifact(c, o) { if (o && o.artifact && Art.artifact) { shadow(c, 0, 0, 18, 6, 0.45); snow(c, [[-17, 1], [-8, -2], [8, -2], [17, 1]], 3.4); c.save(); c.translate(0, -19); Art.artifact(c, o.artifact, { size: 44 }); c.restore(); return; }
      shadow(c, 0, 0, 16, 5, 0.4); oval(c, 0, -3, 13, 5, STONE, { marks: 10 }); poly(c, [[-8, -4], [-6, -13], [6, -13], [8, -4]], STONE, { marks: 10 }); glow(c, 0, -23, 28, 0.7, [255, 214, 150]); shard(c, 0, -13, 6, 21, [206, 190, 250]); star(c, 5, -31, 4); },
    pile(c, o) {
      const col = RES[o.res] || RES.gold; shadow(c, 0, 0, 21, 6.6, 0.42);
      if (o.res === 'timber') { for (const [x, y] of [[-11, -5], [0, -5], [11, -5], [-5.6, -13], [5.6, -13], [0, -21]]) log(c, x, y, 5.6); snow(c, [[-8, -18], [0, -26.6], [6, -20]], 2); }
      else if (o.res === 'stone') { cube(c, 8, -1, 8, STONE); cube(c, -8, 1, 8, STONE); cube(c, 0, -11, 7, STONE); }
      else if (o.res === 'glass') { glow(c, 0, -14, 24, 0.35, col); shard(c, -8, 0, 6, 19, col, -0.25); shard(c, 8, 1, 6, 16, [170, 222, 206], 0.3); shard(c, 0, 2, 7, 27, col, 0.04); }
      else if (o.res === 'stardust') { glow(c, 0, -14, 32, 0.7, col); poly(c, [[-11, 1], [-13, -9], [-6, -16], [6, -16], [13, -9], [11, 1], [0, 3]], [98, 82, 148], { round: true, marks: 20 }); line(c, [[-6, -16], [6, -16]], BRASS, 2.4); for (let i = 0; i < 9; i++) star(c, rnd(-12, 12), -16 - rnd(0, 15), rnd(1.6, 3.8)); }
      else if (o.res === 'frostsalt') { heap(c, 17, 15, RES.frostsalt); star(c, -4, -14, 3.4); star(c, 6, -9, 2.4); }
      else if (o.res === 'copper') { for (const [x, y] of [[-9, 0], [7, 1], [-1, -7]]) { poly(c, [[x - 10, y], [x - 7, y - 7.5], [x + 7, y - 7.5], [x + 10, y]], col, { marks: 6, wob: 0.4 }); poly(c, [[x - 7, y - 7.5], [x - 5, y - 9.5], [x + 8, y - 9.5], [x + 7, y - 7.5]], mix(col, [255, 226, 190], 0.5), { marks: 1, wob: 0.2, shade: 0.2 }); } }
      else { glow(c, 0, -8, 24, 0.5); heap(c, 16, 11, mix(col, [150, 96, 70], 0.4)); for (let i = 0; i < 26; i++) { const x = rnd(-14, 14), y = -rnd(0, 11) * (1 - Math.abs(x) / 17) + 1; c.beginPath(); c.ellipse(x, y, 3.1, 1.9, rnd(-0.4, 0.4), 0, 7); c.fillStyle = css(mix(col, rnd() < 0.5 ? [255, 244, 200] : [176, 108, 66], rnd(0.1, 0.55))); c.fill(); c.strokeStyle = css([126, 76, 62], 0.5); c.lineWidth = 0.6; c.stroke(); } star(c, -5, -11, 3.4); }
    },
    guard(c, o) { FigureArt.guard(c, o); }
  };

  KIND.mine = KIND.working; KIND.guards = KIND.keeper = KIND.guard;      // the names of the running game

  function draw(c, type, o = {}) {
    c.save();
    const k = (o.size || 32) / 32; if (k !== 1) c.scale(k, k);
    start(hashString(type + (o.res || o.people || o.style || '')) % 9973 + (o.variant || 0) * 37);
    (KIND[type] || (typeof WaysideArt === 'object' && WaysideArt[type]) || KIND.sign)(c, o);     // art/wayside.js: villages and the river
    c.restore();
  }
  return { draw, RES, KIND };                    // KIND: art/forest.js adds the things of the wood
})();
Art.object = (ctx, type, o) => ObjectArt.draw(ctx, type, o);

// the bridge over open water, drawn into the ground: a plank way from (x0, y0) to (x1, y1), px
function drawBridge(c, x0, y0, x1, y1, w) {
  const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0) + 26, { poly, line, snow, lamp, start, rnd, mix, shadow } = Brush;
  start(77); c.save(); c.translate((x0 + x1) / 2, (y0 + y1) / 2); shadow(c, 0, 9, l * 0.55, w * 0.8, 0.5); c.rotate(a);
  for (let x = -l / 2; x < l / 2; x += 5.4) { const lift = -5 * (1 - (2 * x / l) * (2 * x / l)); poly(c, [[x, -w / 2 + lift + rnd(-1, 1)], [x + 4.8, -w / 2 + lift + rnd(-1, 1)], [x + 4.8, w / 2 + lift + rnd(-1, 1)], [x, w / 2 + lift + rnd(-1, 1)]], mix([150, 112, 92], [112, 84, 88], rnd()), { marks: 4, wob: 0.4, shade: 0.5 }); }
  for (const s of [-1, 1]) { const y = s * w / 2, p = []; for (let i = 0; i <= 6; i++) { const x = -l / 2 + l * i / 6, lift = -5 * (1 - (2 * x / l) * (2 * x / l)); p.push([x, y + lift - 9]); line(c, [[x, y + lift], [x, y + lift - 10]], [92, 68, 74], 2.4); } line(c, p, [128, 94, 86], 2.2); snow(c, p, 1.6); }
  lamp(c, -l / 2, -w / 2 - 14, 2.8); lamp(c, l / 2, w / 2 - 14, 2.8); c.restore();
}
