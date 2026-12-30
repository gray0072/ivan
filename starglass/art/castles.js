'use strict';

// Starglass — the two kinds of castle. The Observatory: crooked round towers of pale stone under copper, a dome with an open slit, the
// brass wheel of the old Escapement, a glasshouse, lamps on strings. The Regency: an office that became a fortress, stiff slabs
// with rows of equal blind windows round a stopped clock without numbers. `lit` 0…1 lights the windows one by one after a capture.
const CastleArt = (() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, trace, body, NIGHT } = Brush;
  const COPPER = [92, 142, 140], RUST = [176, 104, 74], STONE = [172, 162, 178], BRASS = [206, 158, 84];

  // a low rise under the walls: rock at its broken edge, snow blown over it, no straight side
  function terrace(c, dark) {
    const col = dark ? [86, 84, 114] : [118, 114, 148], sn = dark ? [150, 150, 186] : [196, 200, 228];
    shadow(c, 0, -10, 112, 34, 0.5);
    const ring = (rx, ry, y, n, j) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = 1 + rnd(-j, j); p.push([Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return p; };
    poly(c, ring(93, 31, -21, 26, 0.05), mix(col, sn, 0.35), { wob: 2, dir: 0.4, marks: 60, shade: 0.8 });
    for (let i = 0; i < 20; i++) { const a = rnd(0.25, 2.9), x = Math.cos(a) * 88, y = -21 + Math.sin(a) * 28; poly(c, [[x - rnd(4, 9), y + 2], [x - rnd(2, 5), y - rnd(5, 10)], [x + rnd(2, 5), y - rnd(5, 9)], [x + rnd(5, 9), y + 2]], mix(col, NIGHT, rnd(0, 0.3)), { wob: 1, marks: 4 }); }
    for (let i = 0; i < 30; i++) { const a = rnd(0.1, 3.05), k = rnd(0.86, 1.1), x = Math.cos(a) * 90 * k, y = -20 + Math.sin(a) * 30 * k; if (Math.abs(x) < 17) continue; c.beginPath(); c.ellipse(x, y, rnd(5, 13), rnd(1.6, 3.8), 0, 0, 7); c.fillStyle = css(mix(sn, [104, 110, 160], rnd(0.1, 0.7)), rnd(0.3, 0.65)); c.fill(); }
  }
  // a round tower: foot (x, y), radius, height; cap: 'cone' | 'dome' | 'lantern' | null
  function round(c, x, y, r, h, col, cap, lit) {
    trace(c, [[x - r - 1, y], [x - r, y - h], [x + r, y - h], [x + r + 1, y]], 0.8); body(c, col, [x - r, y - h, x + r, y], { round: true, dir: 0.1 });
    c.strokeStyle = css(NIGHT, 0.2); c.lineWidth = 0.9;
    for (let k = 9; k < h; k += rnd(9, 14)) { c.beginPath(); c.ellipse(x, y - k - 2, r, r * 0.2, 0, 0.3, 2.6); c.stroke(); }
    oval(c, x, y - h, r + 2.2, (r + 2) * 0.26, mix(col, NIGHT, 0.25), { marks: 3 });
    if (cap === 'cone') {
      const ch = r * 2.3, tip = [x + rnd(-2, 3), y - h - ch];
      poly(c, [[x - r - 4, y - h + 1.5], [x - r * 0.45, y - h - ch * 0.5], tip, [x + r * 0.5, y - h - ch * 0.48], [x + r + 4, y - h + 1.5], [x, y - h + 4]], RUST, { round: true, dir: 1.5 });
      snow(c, [[x - r - 2, y - h], [x - r * 0.4, y - h - ch * 0.52], [tip[0] - 0.6, tip[1] + 3]], 2.4);
      line(c, [tip, [tip[0], tip[1] - 6]], BRASS, 1.4); c.beginPath(); c.arc(tip[0], tip[1] - 7, 1.8, 0, 7); c.fillStyle = css(BRASS); c.fill();
    } else if (cap === 'lantern') {
      for (let k = -1; k <= 1; k++) line(c, [[x + k * r * 0.8, y - h], [x + k * r * 0.7, y - h - 15]], [86, 66, 70], 1.6);
      if (lit) { c.fillStyle = '#ffd488'; c.fillRect(x - r * 0.66, y - h - 14, r * 1.32, 13); glow(c, x, y - h - 7, 40, 0.75); } else { c.fillStyle = css([60, 62, 100]); c.fillRect(x - r * 0.66, y - h - 14, r * 1.32, 13); }
      line(c, [[x, y - h], [x, y - h - 15]], [86, 66, 70], 1.2);
      poly(c, [[x - r - 3, y - h - 14], [x - 2, y - h - 27], [x + 2, y - h - 28], [x + r + 3, y - h - 14], [x, y - h - 12]], COPPER, { round: true }); snow(c, [[x - r - 1, y - h - 15], [x - 1, y - h - 28]], 2);
    }
  }
  function wheel(c, x, y, r, t) {                  // the escape wheel: hooked teeth, open spokes
    c.save(); c.translate(x, y); c.rotate(t);
    c.beginPath();
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; c.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); c.lineTo(Math.cos(a + 0.24) * r * 1.08, Math.sin(a + 0.24) * r * 1.08); c.lineTo(Math.cos(a + 0.27) * r * 0.86, Math.sin(a + 0.27) * r * 0.86); }
    c.closePath(); c.arc(0, 0, r * 0.68, 0, 7, true);
    c.rotate(-t); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#ffe2a4'); g.addColorStop(0.5, '#c28a45'); g.addColorStop(1, '#5c3f4c'); c.fillStyle = g; c.fill('evenodd'); c.rotate(t);
    c.strokeStyle = '#a87842'; c.lineWidth = r * 0.09; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a + 0.3) * r * 0.4, Math.sin(a + 0.3) * r * 0.4, Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74); c.stroke(); }
    c.restore();
  }

  function observatory(c, lit) {
    let k = 0; const on = () => (k++ + 0.5) / 22 < lit;
    terrace(c, false);
    // behind: the tower of the wheel, the lamp tower
    round(c, 52, -40, 11, 74, STONE, null);
    line(c, [[44, -112], [52, -146], [60, -112]], [96, 72, 72], 3); wheel(c, 52, -140, 25, 0.2);
    if (on()) lamp(c, 52, -140, 4.4); else lamp(c, 52, -140, 4.4, false);
    win(c, 49, -84, 5, 10, on()); win(c, 55, -64, 5, 10, on());
    round(c, -62, -34, 11, 78, mix(STONE, [196, 176, 170], 0.4), 'lantern', on());
    win(c, -64, -82, 5, 10, on()); win(c, -58, -60, 5, 10, on());
    round(c, 78, -26, 8.5, 38, STONE, 'cone'); win(c, 77, -44, 4.6, 9, on());
    // the drum and the dome with its slit and the long glass
    round(c, -6, -36, 35, 42, mix(STONE, [190, 170, 170], 0.3), null);
    for (const x of [-32, -20, 10, 22]) win(c, x, -52 + Math.abs(x + 6) * -0.06, 6.4, 14, on());
    c.save(); c.translate(6, -100); c.rotate(-0.62); poly(c, [[-4, -6], [42, -5], [42, 5], [-4, 6]], BRASS, { wob: 0.3, dir: 0 }); poly(c, [[40, -7], [48, -7], [48, 7], [40, 7]], mix(BRASS, NIGHT, 0.25), { wob: 0.3 }); c.restore();
    c.beginPath(); c.moveTo(-43, -80); c.bezierCurveTo(-43, -108, -26, -126, -6, -126); c.bezierCurveTo(14, -126, 31, -108, 31, -80); c.quadraticCurveTo(-6, -70, -43, -80); c.closePath(); body(c, COPPER, [-43, -126, 31, -74], { round: true, dir: 1.4, marks: 70 });
    c.strokeStyle = css([40, 72, 96], 0.45); c.lineWidth = 1.1; for (const b of [-30, -18, 18, 27]) { c.beginPath(); c.moveTo(-6 + b, -78); c.quadraticCurveTo(-6 + b * 0.94, -108, -6, -126); c.stroke(); }
    c.beginPath(); c.moveTo(0, -76); c.quadraticCurveTo(2, -106, -5, -125); c.quadraticCurveTo(12, -112, 13, -77); c.closePath(); const o = on(); c.fillStyle = o ? '#ffbe68' : css([38, 40, 78]); c.fill(); if (o) glow(c, 7, -96, 40, 0.5);
    snow(c, [[-41, -92], [-30, -112], [-10, -126]], 4);
    // the glasshouse
    poly(c, [[34, -14], [35, -32], [49, -44], [64, -32], [65, -12]], o ? [226, 176, 112] : [104, 132, 168], { wob: 0.4 });
    for (let i = 0; i <= 4; i++) line(c, [[34 + i * 7.7, -13], [36 + i * 7, -33 - (2 - Math.abs(i - 2)) * 5]], [226, 232, 240], 0.9, 0.8); line(c, [[34, -23], [65, -22]], [226, 232, 240], 0.9, 0.7); snow(c, [[34, -33], [49, -46], [65, -33]], 2.4);
    // the front wall with the gate
    trace(c, [[-78, -8], [-76, -32], [-48, -26], [-18, -23], [-17, 5], [-46, 2]], 0.8); body(c, STONE, [-78, -32, -17, 5], { dir: 0.1 });
    trace(c, [[78, -8], [74, -28], [48, -22], [18, -21], [17, 5], [46, 2]], 0.8); body(c, mix(STONE, NIGHT, 0.16), [17, -28, 78, 5], { dir: 0.1 });
    snow(c, [[-77, -33], [-48, -27], [-18, -24]], 3.4); snow(c, [[18, -22], [48, -23], [75, -29]], 3.4);
    for (const x of [-64, -50, -36]) win(c, x, -10 + (x + 50) * -0.1, 4.6, 8, on()); win(c, 34, -7, 4.6, 8, on());
    round(c, -18, 5, 8.5, 38, STONE, 'cone'); round(c, 18, 5, 8.5, 38, STONE, 'cone'); win(c, -19, -14, 4.4, 9, on()); win(c, 17, -14, 4.4, 9, on());
    poly(c, [[-11, 6], [-11, -30], [0, -37], [11, -30], [11, 6]], mix(STONE, RUST, 0.2), { wob: 0.5 }); snow(c, [[-11, -31], [0, -38], [11, -31]], 2.4);
    const gate = on(); win(c, 0, 7, 14, 25, gate); if (gate) { glow(c, 0, 8, 46, 0.42); }
    // a string of lamps over the yard
    line(c, [[-60, -104], [-40, -58], [-18, -47]], [70, 60, 90], 0.8, 0.8); for (const p of [[-52, -84], [-42, -63], [-30, -53]]) lamp(c, p[0], p[1] + 2, 1.7, lit > 0.6);
  }

  function regency(c, lit) {
    let k = 0; const on = () => (k++ + 0.5) / 26 < lit;
    const G = [110, 108, 134], D = [84, 82, 110];
    const slab = (x0, x1, y, h, col, rows) => {
      poly(c, [[x0, y], [x0 + 1, y - h], [x1 - 1, y - h], [x1, y]], col, { wob: 0.25, dir: 1.57 });
      poly(c, [[x0 - 2, y - h + 2], [x0 - 1, y - h - 3], [x1 + 1, y - h - 3], [x1 + 2, y - h + 2]], mix(col, [170, 168, 190], 0.25), { wob: 0.2, marks: 8 }); snow(c, [[x0, y - h - 3.4], [x1, y - h - 3.4]], 2);
      if (rows) for (let r = 0; r < rows; r++) for (let x = x0 + 6; x < x1 - 4; x += 7) win(c, x, y - h + 13 + r * 12, 3.4, 7, rnd() < 0.5 ? on() : lit > 0.9, true);
    };
    terrace(c, true);
    // the chimneys, the tall slab with the clock
    for (const x of [-46, 44]) { poly(c, [[x - 6, -80], [x - 5, -138], [x + 5, -138], [x + 6, -80]], D, { wob: 0.2 }); for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x + 4 + i * 5, -142 - i * 7, 5 + i * 1.7, 4 + i, 0.3, 0, 7); c.fillStyle = css([52, 48, 80], 0.42 - i * 0.055); c.fill(); } }
    slab(-60, 60, -36, 62, D, 4);
    slab(-31, 31, -40, 108, G, 0);
    poly(c, [[-35, -147], [-26, -160], [26, -160], [35, -147]], mix(G, NIGHT, 0.25), { wob: 0.2 }); snow(c, [[-27, -160], [27, -160]], 2.6);
    oval(c, 0, -118, 23, 23, [64, 62, 90], { marks: 4 }); oval(c, 0, -118, 19.5, 19.5, lit > 0.5 ? [244, 214, 160] : [186, 186, 206], { marks: 18, shade: 0.7 }); if (lit > 0.5) glow(c, 0, -118, 44, 0.5);
    line(c, [[1, -116], [-9, -127]], [44, 40, 66], 3); line(c, [[1, -119], [2, -102]], [44, 40, 66], 2.2); c.beginPath(); c.arc(0, -118, 2.4, 0, 7); c.fillStyle = css([44, 40, 66]); c.fill();
    line(c, [[-17, -128], [16, -108]], [98, 88, 116], 2.6); line(c, [[-15, -106], [15, -131]], [98, 88, 116], 2.2);   // boards nailed over it
    for (let r = 0; r < 3; r++) for (const x of [-22, -13, 13, 22]) win(c, x, -78 + r * 13, 3.6, 8, on(), true);
    // two banners with an empty seal
    for (const x of [-43, 43]) { poly(c, [[x - 7, -84], [x + 7, -84], [x + 7, -46], [x, -41], [x - 7, -46]], lit > 0.5 ? [216, 138, 62] : [82, 58, 92], { wob: 0.4 }); c.beginPath(); c.arc(x, -66, 4.4, 0, 7); c.strokeStyle = css(lit > 0.5 ? [255, 226, 160] : [176, 164, 196]); c.lineWidth = 1.4; c.stroke(); }
    // the front: drawers of stone, an iron gate
    slab(-82, -20, 0, 38, G, 2); slab(20, 82, 0, 38, mix(G, NIGHT, 0.14), 2);
    slab(-20, 20, 6, 46, mix(G, [140, 134, 156], 0.4), 0);
    c.fillStyle = css(lit > 0.3 ? [255, 176, 88] : [34, 32, 58]); c.fillRect(-10, -23, 20, 30); if (lit > 0.3) glow(c, 0, -6, 40, 0.45);
    for (let x = -8; x <= 8; x += 4) line(c, [[x, -23], [x, lit > 0.3 ? -14 : 6]], [74, 70, 96], 1.6); if (lit <= 0.3) for (const y of [-15, -6, 2]) line(c, [[-10, y], [10, y]], [74, 70, 96], 1.4);
    poly(c, [[-13, -28], [13, -28], [13, -35], [-13, -35]], [70, 62, 92], { wob: 0.2, marks: 2 }); line(c, [[-9, -31.5], [9, -31.5]], [170, 164, 190], 1.2, 0.8);
  }

  // style: who built it; owner: whose banner; lit 0…1
  function draw(c, o) {
    start(o.style === 'regency' ? 77 : 31);
    (o.style === 'regency' ? regency : observatory)(c, o.lit === undefined ? (o.owner === 'you' ? 1 : 0) : o.lit);
    flag(c, o.style === 'regency' ? 0 : -6, o.style === 'regency' ? -161 : -126, 24, o.owner);
  }
  return { draw };
})();
