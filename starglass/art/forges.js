'use strict';

// Starglass — the drawings of mission 7 (session 7a): the two forges, the Meeting Anvil between them, the homes of the Cinderwrights. The two forges are
// built round the same thing, a large round door with twelve marks where an hour is made: one would think they had the same master once. The same hand
// as art/brush.js. The origin is the foot, y up is negative, ground px (32 a tile).
(() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, hut, NIGHT } = Brush, KIND = ObjectArt.KIND;
  const BRICK = [158, 92, 80], SLATE = [84, 82, 118], WOOD = [138, 100, 88], DARK = [66, 50, 66], IRON = [66, 64, 92], BRASS = [206, 158, 88], CLAY = [176, 112, 88], ICE = [146, 190, 232], DEEP = [62, 88, 160], PALE = [214, 234, 252], HOT = [255, 190, 96], COLD = [150, 226, 246];
  const tilt = (c, x, y, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); fn(); c.restore(); };
  const smoke = (c, x, y, n = 6, col = [190, 180, 210]) => { for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(x + i * 4.4 + rnd(-2, 2), y - i * 7, 4 + i * 1.9, 3 + i * 1.5, 0, 0, 7); c.fillStyle = css(col, 0.32 - i * 0.04); c.fill(); } };

  // the round door: twelve marks, one hand, and the hour in it. lit: 0…1
  function door(c, x, y, r, hot, lit) {
    oval(c, x, y, r + 7, r + 7, hot ? mix(BRICK, NIGHT, 0.35) : mix(DEEP, NIGHT, 0.25), { marks: 26 });
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.2; tilt(c, x + Math.cos(a) * (r + 3.4), y + Math.sin(a) * (r + 3.4), a, () => poly(c, [[-4, -(r + 3) * 0.17], [4, -(r + 4) * 0.18], [4, (r + 4) * 0.18], [-4, (r + 3) * 0.17]], hot ? mix(BRICK, [236, 170, 130], rnd(0, 0.35)) : mix(ICE, PALE, rnd(0, 0.6)), { marks: 2, wob: 0.3, shade: 0.5 })); }
    c.save(); c.beginPath(); c.arc(x, y, r - 1, 0, 7); c.clip();
    const g = c.createRadialGradient(x - r * 0.1, y + r * 0.1, 0, x, y, r);
    if (!lit) { g.addColorStop(0, css([52, 48, 78])); g.addColorStop(1, css([30, 28, 58])); }
    else if (hot) { g.addColorStop(0, '#fffbe6'); g.addColorStop(0.3, '#ffe08e'); g.addColorStop(0.62, '#ff9f48'); g.addColorStop(1, '#a83f34'); }
    else { g.addColorStop(0, '#f4ffff'); g.addColorStop(0.24, '#a9e6f6'); g.addColorStop(0.6, '#3d63b8'); g.addColorStop(1, '#161c54'); }
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (lit && !hot) for (let i = 0; i < 22; i++) { const a = rnd(0, 6.3), d = r * Math.sqrt(rnd(0.12, 0.95)); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rnd(0.5, 1.4), 0, 7); c.fillStyle = css(PALE, rnd(0.5, 1)); c.fill(); }
    if (lit && hot) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.1; line(c, [[x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42], [x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72]], [255, 244, 206], 1.6, 0.8); }
    c.restore();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(c, [[x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)], [x + Math.cos(a) * (r - 1.6), y + Math.sin(a) * (r - 1.6)]], lit ? (hot ? [110, 44, 40] : [226, 246, 255]) : [120, 116, 150], i % 3 ? 1.2 : 2.4); }
    const a = hot ? -Math.PI / 2 : -Math.PI / 2 + (3.75 / 12) * Math.PI * 2; line(c, [[x, y], [x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66]], lit ? (hot ? [120, 48, 40] : [240, 252, 255]) : [130, 126, 160], 3); oval(c, x, y, 3, 3, BRASS, { marks: 0 });
    if (lit) glow(c, x, y, r * 2.8, 0.5, hot ? HOT : COLD);
  }
  // the tins an hour is sold in: small, round, a line of light under the lid
  function tins(c, x, y, n, hot, lit) { for (let i = 0; i < n; i++) { const X = x + i * 9, Y = y - (i % 2) * 1.4; poly(c, [[X - 3.6, Y], [X - 3.4, Y - 6], [X + 3.4, Y - 6], [X + 3.6, Y]], hot ? BRASS : [150, 164, 200], { marks: 1, wob: 0.2, round: true }); oval(c, X, Y - 6.4, 4, 1.6, hot ? [232, 190, 120] : [196, 210, 236], { marks: 0 }); if (lit) glow(c, X, Y - 5, 8, 0.6, hot ? HOT : COLD); } }

  function longnoon(c, o) {
    const lit = o.state !== 'cold', his = o.owner === 'regent', W = his ? mix(BRICK, [116, 104, 128], 0.4) : BRICK; shadow(c, 0, -12, 118, 26, 0.55);
    // the warm ground in front: no snow lies here
    c.beginPath(); c.ellipse(6, 2, 74, 13, 0, 0, 7); c.fillStyle = css([112, 84, 82], 0.5); c.fill(); if (lit) glow(c, 6, 0, 80, 0.42);
    // three chimneys of three heights
    for (const [x, h, w] of [[-74, 146, 12], [62, 172, 14], [86, 120, 10]]) { poly(c, [[x - w, -28], [x - w * 0.72, -h], [x + w * 0.72, -h], [x + w, -28]], mix(W, NIGHT, x > 80 ? 0.2 : 0.06), { round: true, marks: 70, dir: 0 }); for (let y = 44; y < h; y += 12) line(c, [[x - w * 0.9, -y], [x + w * 0.9, -y - 1]], NIGHT, 0.8, 0.22); poly(c, [[x - w * 0.95, -h + 5], [x - w * 0.95, -h - 5], [x + w * 0.95, -h - 5], [x + w * 0.95, -h + 5]], mix(W, NIGHT, 0.34), { marks: 6 }); if (lit) { smoke(c, x + 2, -h - 9, 7, [206, 186, 196]); glow(c, x, -h - 5, 20, 0.5); } else snow(c, [[x - w * 0.9, -h - 5], [x + w * 0.9, -h - 5]], 3); }
    // the hall: a long crooked house with a roof of slate, and the great kiln in front of it
    hut(c, -100, -26, -14, 42, 34, mix(W, [206, 160, 134], 0.35), SLATE, { lean: -4 }); hut(c, 30, 104, -12, 36, 30, mix(WOOD, W, 0.4), mix(SLATE, NIGHT, 0.15), { lean: 5 }); for (const [x, y] of [[-84, -30], [-66, -30], [78, -26], [92, -26]]) win(c, x, y, 10, 14, lit);
    poly(c, [[-52, 2], [-60, -46], [-44, -92], [-14, -112], [18, -112], [46, -92], [60, -46], [52, 2]], W, { round: true, marks: 150, dir: 0, wob: 1.2 }); for (let i = 1; i < 9; i++) { const y = -i * 12.4, k = i < 4 ? 57 : 57 - (i - 4) * (i - 3) * 2.1; line(c, [[-k, y], [0, y + 4], [k, y - 1]], NIGHT, 0.9, 0.24); }
    poly(c, [[-24, -108], [-18, -126], [20, -126], [27, -108]], mix(W, NIGHT, 0.3), { marks: 16, dir: 0 }); if (lit) glow(c, 0, -128, 34, 0.5); if (lit) smoke(c, 2, -130, 5, [214, 190, 196]);
    for (const x of [-49, 49]) line(c, [[x, -4], [x * 1.12, -48], [x * 0.84, -92]], IRON, 4);
    door(c, 0, -52, 31, true, lit);
    // the porch: an anvil, the bellows, the tins on their shelf
    poly(c, [[-14, 4], [-10, -8], [12, -8], [16, 4]], DARK, { marks: 6 }); poly(c, [[-22, -8], [-15, -16], [16, -17], [24, -12], [13, -8]], IRON, { marks: 8, dir: 0 }); line(c, [[-14, -15], [15, -16]], [176, 182, 216], 1.4, 0.8); if (lit) { poly(c, [[-5, -17], [-4, -20], [7, -20.6], [8, -17.4]], [255, 214, 128], { marks: 0 }); glow(c, 1, -18, 22, 0.8); for (let i = 0; i < 7; i++) line(c, [[2 + rnd(-3, 3), -21], [2 + rnd(-17, 18), -26 - rnd(3, 16)]], [255, 220, 150], 1, 0.7); }
    tilt(c, 76, -2, -0.1, () => { poly(c, [[-26, 0], [-20, -20], [12, -26], [26, -8], [12, 2]], [134, 82, 76], { round: true, marks: 30, dir: 0.2 }); for (const x of [-12, -2, 8]) line(c, [[x, -23], [x + 3, 0]], mix([134, 82, 76], NIGHT, 0.5), 1.6, 0.7); poly(c, [[-27, -1], [-30, -8], [-46, -7], [-46, -3]], BRASS, { marks: 3 }); line(c, [[24, -8], [38, -22]], WOOD, 3); });
    poly(c, [[-98, -2], [-98, -6], [-60, -7], [-60, -3]], WOOD, { marks: 4, dir: 0 }); for (const x of [-94, -64]) line(c, [[x, 4], [x, -3]], DARK, 2.4); tins(c, -92, -7, 4, true, lit);
    flag(c, 104, -8, 48, o.owner); lamp(c, -52, -22, 2.8, lit); lamp(c, 53, -22, 2.8, lit);
  }
  function smallhours(c, o) {
    const lit = o.state !== 'cold', his = o.owner === 'regent', W = his ? mix([106, 134, 194], [120, 118, 150], 0.45) : [106, 134, 194]; shadow(c, 0, -12, 118, 26, 0.6); if (lit) glow(c, 0, -20, 116, 0.34, COLD);
    // organ pipes of ice behind the dome: what is hot elsewhere goes up, here the cold comes down
    [[-84, 98, 9], [-68, 132, 10], [-50, 156, 10], [52, 166, 11], [70, 138, 10], [86, 104, 9]].forEach(([x, h, w], i) => { poly(c, [[x - w, -20], [x - w, -h + 6], [x, -h - 14], [x + w, -h + 6], [x + w, -20]], mix(DEEP, ICE, 0.35 + (i % 3) * 0.14), { round: true, marks: 40, dir: 1.5, shade: 0.8 }); line(c, [[x - w * 0.5, -26], [x - w * 0.45, -h + 6], [x, -h - 11]], PALE, 1.6, 0.75); poly(c, [[x - w * 0.56, -h * 0.42], [x, -h * 0.42 - 9], [x + w * 0.56, -h * 0.42]], [24, 30, 78], { marks: 0, wob: 0.3 }); });
    // the dome, laid in blocks of old ice, and the lid over it
    poly(c, [[-68, 2], [-70, -40], [-54, -80], [-22, -104], [22, -104], [54, -80], [70, -40], [68, 2]], W, { round: true, marks: 130, dir: 0.3, wob: 1.1 });
    for (let i = 1; i < 8; i++) { const y = -i * 13, k = i < 4 ? 68 : 68 - (i - 3) * (i - 2) * 2.6; line(c, [[-k, y], [0, y + 5], [k, y - 1]], PALE, 0.9, 0.34); for (let x = -k + 8 + (i % 2) * 9; x < k - 4; x += 19) line(c, [[x, y + 2], [x + 1, y - 10]], PALE, 0.8, 0.26); }
    poly(c, [[-31, -100], [-27, -110], [27, -111], [31, -100]], [96, 100, 146], { marks: 12, dir: 0 }); oval(c, 0, -111, 27, 6, [132, 138, 184], { marks: 8 }); line(c, [[-9, -114], [-9, -122], [9, -122], [9, -114]], IRON, 3.4); snow(c, [[-52, -82], [-28, -102]], 3); snow(c, [[29, -102], [54, -82]], 3);
    for (const x of [-56, 56]) { poly(c, [[x - 13, 3], [x - 10, -58], [x + 10, -58], [x + 13, 3]], mix(W, NIGHT, 0.24), { round: true, marks: 34 }); snow(c, [[x - 11, -59], [x + 11, -59]], 3); line(c, [[x - 6, -2], [x - 5, -54]], PALE, 1.3, 0.6); }
    door(c, 0, -50, 32, false, lit);
    // in front: a trough where the hours cool, a hammer wrapped in felt, the tins
    poly(c, [[-24, 5], [-28, -9], [28, -10], [25, 5]], [84, 92, 146], { round: true, marks: 20, dir: 0 }); oval(c, 0, -9.6, 27, 4.4, lit ? [142, 226, 246] : [58, 66, 116], { marks: 3 }); if (lit) { glow(c, 0, -11, 42, 0.6, COLD); for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(-17 + i * 7, -16 - (i % 3) * 6, 5, 2.6, 0, 0, 7); c.fillStyle = css([214, 240, 255], 0.22); c.fill(); } }
    tilt(c, 44, 5, -0.5, () => { line(c, [[0, 0], [0, -24]], WOOD, 3); poly(c, [[-9, -22], [-9, -33], [9, -33], [9, -22]], [172, 152, 190], { marks: 6, round: true }); line(c, [[-4, -33], [-4, -22]], [232, 224, 246], 1.2, 0.7); });
    poly(c, [[-104, -1], [-104, -5], [-72, -6], [-72, -2]], [120, 126, 176], { marks: 3, dir: 0 }); for (const x of [-100, -76]) line(c, [[x, 4], [x, -2]], [70, 76, 128], 2.4); tins(c, -99, -6, 3, false, lit);
    for (let i = 0; i < 9; i++) { const x = -92 + i * 23, h = rnd(5, 14); if (Math.abs(x) > 26) poly(c, [[x - 3.4, 5], [x + rnd(-1, 1), 5 - h], [x + 3.4, 5]], mix(ICE, PALE, rnd(0, 0.6)), { marks: 1, wob: 0.2 }); }
    flag(c, 101, -4, 46, o.owner);
  }
  KIND.forge = (c, o) => { start(hashString('forge' + (o.look || 'hot')) % 9973); (o.look === 'cold' ? smallhours : longnoon)(c, o); };

  // ── the Meeting Anvil: as large as a cottage, so that two could work at it. On it the two halves that never met ──
  KIND.anvil = (c, o) => {
    start(4711); const spring = (x, y, k, col, light) => { c.save(); c.translate(x, y); c.scale(k, 1); for (const [w, q, a] of [[5, mix(col, NIGHT, 0.55), 1], [3, col, 1], [1, light, 0.8]]) { c.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * 9.4, r = 3 + t * 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, -Math.sin(t) * r * 0.62); } c.lineTo(38, 4); c.strokeStyle = css(q, a); c.lineWidth = w; c.lineCap = 'round'; c.stroke(); } c.restore(); };
    shadow(c, 0, -4, 82, 20, 0.55); poly(c, [[-42, 4], [-34, -12], [-20, -26], [-20, -40], [22, -40], [22, -26], [36, -12], [44, 4]], mix(IRON, [96, 92, 126], 0.3), { round: true, marks: 80, dir: 0.1, wob: 1 }); for (const y of [-6, -17]) line(c, [[-38 - y * 0.4, y], [40 + y * 0.4, y - 1]], NIGHT, 1, 0.3);
    poly(c, [[-82, -58], [-44, -66], [58, -67], [62, -46], [30, -38], [-24, -37], [-52, -44]], IRON, { marks: 90, dir: 0, wob: 1 }); poly(c, [[-81, -59], [-44, -67], [58, -68], [57, -60], [-42, -59]], [140, 142, 180], { marks: 24, dir: 0, shade: 0.6 }); line(c, [[-76, -60], [-42, -66], [57, -67]], [214, 220, 244], 1.4, 0.75); snow(c, [[8, -68], [40, -69]], 3);
    glow(c, -26, -70, 34, 0.42); spring(-28, -67, 0.9, [226, 134, 74], [255, 226, 170]); glow(c, 44, -72, 34, 0.42, COLD); spring(41, -68, -0.9, [116, 168, 226], [226, 246, 255]);
    for (const [x, y, s] of [[-58, 2, 1], [-51, -7, 0.86]]) poly(c, [[x - 13 * s, y + 4], [x - 12 * s, y - 5], [x + 12 * s, y - 6], [x + 13 * s, y + 3]], WOOD, { marks: 8, dir: 0 });      // steps, for one who is not a giant
    tilt(c, 50, 0, 0.1, () => { poly(c, [[-12, 3], [-10, -5], [12, -6], [13, 2]], [246, 238, 216], { marks: 2, wob: 0.6, shade: 0.4 }); for (let i = 0; i < 3; i++) line(c, [[-7, -2.6 + i * 1.8], [8, -3.2 + i * 1.8]], [96, 90, 130], 0.7, 0.7); oval(c, 9, -5, 4.4, 3.4, [120, 114, 146], { marks: 4 }); });      // the page, and a stone so that it stays
    for (const [x, h] of [[-70, 30], [70, 34]]) { line(c, [[x, 4], [x, -h]], DARK, 2.6); lamp(c, x, -h - 2, 3); }
  };

  // ── the homes of the Cinderwrights ──
  const HOMES = {
    newt(c) {                    // a kiln with a hole for everybody
      poly(c, [[-42, 3], [-45, -22], [-26, -50], [4, -57], [30, -46], [45, -20], [42, 3]], CLAY, { round: true, marks: 100, dir: 0.4, wob: 1.2 }); for (const [x, y, r] of [[-26, -13, 7], [-5, -16, 8.4], [20, -13, 7], [-15, -34, 6], [9, -36, 6.4], [30, -28, 4.6]]) { oval(c, x, y, r + 2.4, r + 1.8, mix(CLAY, NIGHT, 0.5), { marks: 4 }); oval(c, x, y, r, r - 0.6, [255, 172, 84], { marks: 0, shade: 0.4 }); glow(c, x, y, r * 2.4, 0.5); }
      for (const [x, y] of [[-6, -17], [21, -14]]) { oval(c, x, y + 2, 5.4, 4, [168, 92, 76], { marks: 2 }); for (const k of [-2, 2.4]) { c.beginPath(); c.arc(x + k, y + 0.6, 1.1, 0, 7); c.fillStyle = '#2a1626'; c.fill(); } } poly(c, [[-4, -54], [-3, -72], [9, -72], [10, -53]], BRICK, { round: true, marks: 12, dir: 0 }); smoke(c, 4, -75, 6); snow(c, [[-41, -34], [-26, -51]], 2.6); for (let i = 0; i < 5; i++) poly(c, [[-40 + i * 6, 6], [-38 + i * 6, 1], [-34 + i * 6, 6]], [72, 56, 74], { marks: 1, wob: 0.6 });
    },
    bellowsman(c) {              // a house that breathes: the bellows are the roof
      hut(c, -40, 22, 0, 30, 6, mix(BRICK, WOOD, 0.4), SLATE); poly(c, [[-48, -30], [-44, -38], [28, -40], [32, -31]], WOOD, { marks: 10, dir: 0 }); poly(c, [[-43, -38], [-47, -50], [-38, -58], [24, -72], [31, -52], [28, -40]], [140, 84, 80], { round: true, marks: 50, dir: 0.1 }); for (const k of [0.25, 0.5, 0.75]) line(c, [[-45 + k * 4, -40 - k * 16], [-8, -41 - k * 24], [29, -41 - k * 29]], mix([140, 84, 80], NIGHT, 0.55), 1.8, 0.8); poly(c, [[-42, -56], [-40, -63], [28, -79], [31, -71]], WOOD, { marks: 10, dir: 0 }); snow(c, [[-38, -64], [26, -79]], 3); line(c, [[24, -77], [46, -92]], DARK, 3.4);
      poly(c, [[28, -36], [44, -30], [56, -22], [56, -14], [42, -20], [28, -25]], BRASS, { marks: 8 }); glow(c, 56, -18, 24, 0.7); win(c, -24, -8, 9, 13, true); win(c, 8, 0, 13, 22, true); oval(c, 44, -1, 11, 6, [70, 56, 74], { marks: 12 }); glow(c, 44, -4, 16, 0.5);
    },
    slagOx(c) {                  // a byre with a stable door, a ring of horn over it and a trough of embers
      poly(c, [[-48, 2], [-46, -34], [-30, -46], [32, -47], [47, -34], [48, 2]], [106, 98, 128], { marks: 100, dir: 0.2, wob: 1.4 }); for (let i = 0; i < 16; i++) poly(c, [[-45 + (i % 8) * 11.6, -4 - (i > 7) * 17], [-44 + (i % 8) * 11.6, -14 - (i > 7) * 17], [-36 + (i % 8) * 11.6, -15 - (i > 7) * 17], [-35 + (i % 8) * 11.6, -5 - (i > 7) * 17]], mix([106, 98, 128], [170, 160, 184], rnd(0, 0.35)), { marks: 2, wob: 1, shade: 0.6 });
      poly(c, [[-54, -34], [-32, -62], [34, -64], [55, -35], [36, -40], [-34, -40]], SLATE, { marks: 50, dir: 1.2 }); snow(c, [[-50, -39], [-32, -62], [34, -64], [51, -40]], 3.4); win(c, -2, 3, 25, 31, true, true); poly(c, [[-15, 3], [-15, -12], [11, -12], [11, 3]], WOOD, { marks: 10 }); line(c, [[-14, 1], [10, -11]], DARK, 2);
      c.beginPath(); c.arc(-2, -50, 11, 2.4, 7); c.strokeStyle = css([70, 56, 74]); c.lineWidth = 6; c.stroke(); c.strokeStyle = css([226, 208, 186]); c.lineWidth = 3.6; c.stroke(); poly(c, [[22, 7], [19, -3], [47, -4], [45, 7]], IRON, { marks: 6 }); glow(c, 33, -5, 26, 0.7); for (let i = 0; i < 6; i++) oval(c, 23 + i * 4.4, -4 - rnd(0, 2), 3, 2.4, [255, 158 + rnd(0, 60), 84], { marks: 0 }); oval(c, -4, -19, 7, 5, [92, 84, 112], { marks: 3 }); c.beginPath(); c.arc(-1, -20, 1.4, 0, 7); c.fillStyle = '#ffd98c'; c.fill();
    }
  };
  const dwelling = KIND.dwelling;
  KIND.dwelling = (c, o) => { const H = o.people === 'cinderwrights' && HOMES[o.unit]; if (!H) return dwelling(c, o); start(hashString('home' + o.unit) % 9973); shadow(c, 0, -2, 56, 16, 0.5); H(c); if (o.owner) flag(c, 44, 2, 40, o.owner); };
})();
