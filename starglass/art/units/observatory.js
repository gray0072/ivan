'use strict';

// Starglass — the creatures of the Observatory, drawn with the brush of art/units.js: warm lamps, brass, blue cloth, paper and
// glass. Each has one thing nobody else has in its outline; an upgrade changes the outline too, not only the colours.

(() => {
  const CLOTH = '#4a5f9e', DEEP = '#33447a', CREAM = '#f0e2c4', BRASS = '#d29a4c', COPPER = '#bb6a40', IRON = '#6d7690', LAMP = '#ffc76b', SKIN = '#e9bd94', GLASS = '#b9e2ea', WOOD = '#8a5a3c', PAPER = '#f4ead2';
  const sin = Math.sin, PI = Math.PI;

  // two feet in boots under a coat
  function feet(b, a, x, y, col, w = 9) { const k = a.m * 10; b.limb(x - 7, y, x - 8 + sin(a.ph) * k, -4, w, col); b.limb(x + 7, y, x + 9 - sin(a.ph) * k, -4, w, col); }
  function lamp(b, x, y, r, power = 1) {
    b.glow(x, y, r * 4.2, LAMP, 0.55 * power);
    b.part('M-8,-9 L8,-9 L10,8 L-10,8 Z', LAMP, { edge: 2, top: 0.5, line: 2 });
  }
  // a hanging lamp at (x, y), swinging by r
  function hung(b, x, y, r, k = 1, power = 1) {
    b.at(x, y, r, () => {
      b.line('M0,0 L0,9', '#3a3040', 2.4);
      b.glow(0, 22, 46, LAMP, 0.55 * power);
      b.part('M-7,14 L7,14 L9,31 L-9,31 Z', LAMP, { edge: 2, top: 0.6 });
      b.part('M-10,14 L0,6 L10,14 Z', BRASS, { edge: 2 }); b.part('M-10,31 L10,31 L8,36 L-8,36 Z', BRASS, { edge: 1.5 });
      b.line('M0,14 L0,31', '#8a5a2a', 1.6);
    }, k);
  }

  // ── 1: a child in a long coat with a pole twice its height ──
  UNIT_ART.lamplighter = { h: 172, w: 74, fall: 'sleep', draw(b, a) {
    const tip = -0.12 + a.s * 0.95 + a.q * 0.5 + a.b * 0.02;
    feet(b, a, -6, -22, '#4b3a3a');
    b.part('M-14,-86 C-26,-60 -32,-34 -34,-14 C-20,-8 8,-8 20,-14 C16,-44 12,-66 4,-86 Z', CLOTH, { edge: 7 });
    b.line('M-6,-80 C-8,-54 -8,-32 -9,-13', b.tone(CLOTH, -0.5), 2);
    b.part('M-18,-84 C-10,-94 6,-94 10,-84 C6,-74 -12,-74 -18,-84 Z', '#c9553f', { edge: 3 });      // the scarf
    b.part('M-16,-80 C-30,-76 -36,-64 -44,-62 C-38,-54 -24,-60 -12,-72 Z', '#c9553f', { edge: 3 });
    b.ball(-2, -98, 13, SKIN);
    b.flat('M4,-101 a2,2.6 0 1 0 .1,0 Z', '#2b2438');
    b.part('M-18,-102 C-14,-124 4,-126 13,-104 C4,-108 -8,-107 -18,-102 Z', DEEP, { edge: 4 });      // the cap falls back
    b.part('M-10,-118 C-20,-128 -34,-124 -40,-108 C-32,-114 -24,-110 -14,-106 Z', DEEP, { edge: 3 }); b.ball(-41, -106, 5, LAMP);
    b.at(16, -62, tip, () => {
      b.limb(0, 52, 0, -96, 5, WOOD, 4);
      b.line('M0,-96 C0,-112 16,-116 24,-104', '#4a3a34', 6); b.line('M0,-96 C0,-112 16,-116 24,-104', BRASS, 3.4);
      hung(b, 24, -104, -tip + a.b * 0.08, 1, 1 + a.q);
    });
    b.joint(-8, -76, 15, -58, -0.25, 9, CLOTH); b.joint(2, -74, 17, -72, 0.4, 9, CLOTH); b.ball(16, -58, 5, SKIN); b.ball(17, -73, 5, SKIN);
  } };

  // a broad keeper with a yoke: two lamps, a round hood, a wide cape
  UNIT_ART.lanternWarden = { h: 165, w: 112, fall: 'sleep', draw(b, a) {
    const r = a.b * 0.03 + a.s * 0.35 + a.q * 0.2;
    feet(b, a, 0, -24, '#3f3340', 12);
    b.part('M-24,-104 C-44,-70 -48,-36 -46,-12 C-20,-4 20,-4 46,-12 C48,-36 42,-74 22,-104 Z', DEEP, { edge: 9 });
    b.part('M-12,-100 C-18,-66 -18,-34 -16,-8 L18,-8 C20,-40 18,-70 12,-100 Z', CLOTH, { edge: 6 });
    b.part('M-14,-52 L17,-52 L17,-42 L-15,-42 Z', BRASS, { edge: 2 }); b.ball(2, -47, 6, LAMP);
    b.at(0, -112, r, () => {
      b.part('M-62,-4 C-40,-14 40,-14 62,-4 L60,4 C38,-5 -38,-5 -60,4 Z', WOOD, { edge: 3 });
      hung(b, -58, 2, -r + a.b * 0.07, 1.25); hung(b, 58, 2, -r - a.b * 0.07, 1.25, 1 + a.q);
    });
    b.part('M-22,-104 C-26,-140 -6,-152 4,-150 C24,-146 28,-124 22,-104 C10,-96 -10,-96 -22,-104 Z', CLOTH, { edge: 6 });
    b.part('M-6,-108 C-8,-126 4,-134 14,-130 C20,-122 20,-112 16,-105 C8,-101 0,-102 -6,-108 Z', '#2a2540', { edge: 2 });
    b.ball(8, -114, 9, SKIN); b.flat('M12,-117 a2,2.6 0 1 0 .1,0 Z', '#2b2438'); b.part('M0,-110 C4,-98 14,-98 17,-109 C12,-106 6,-106 0,-110 Z', CREAM, { edge: 2 });
    b.joint(-20, -92, -34, -110, -0.4, 11, CLOTH); b.joint(20, -92, 34, -110, 0.4, 11, CLOTH);
  } };

  // ── 2: folded paper on a string of bows ──
  function bows(b, a, x, y, n, dx, dy, col) {
    let px = x, py = y;
    for (let i = 1; i <= n; i++) {
      const nx = x + dx * i + sin(a.T * 4 - i * 0.9) * 5, ny = y + dy * i;
      b.line(new Path2D('M' + px + ',' + py + ' L' + nx + ',' + ny), '#5b4a52', 1.8);
      b.at(nx, ny, 0.5 + sin(a.T * 4 - i) * 0.4, () => { b.part('M0,0 L-10,-7 L-10,7 Z', col, { edge: 2 }); b.part('M0,0 L10,-7 L10,7 Z', col, { edge: 2 }); }, 1 - i * 0.07);
      px = nx; py = ny;
    }
  }
  UNIT_ART.paperKite = { h: 150, w: 92, fly: 44, fall: 'fold', draw(b, a) {
    const flap = sin(a.T * (a.m ? 9 : 3)) * 0.06;
    bows(b, a, -26, -34, 4, -15, 6, '#d8674a');
    b.at(0, -58, 0.42 + flap + a.s * 0.5, () => {
      b.part('M0,-58 L46,0 L0,44 L-46,0 Z', PAPER, { edge: 6 });
      b.flat('M0,-58 L46,0 L0,6 Z', '#cfdcea'); b.flat('M0,44 L46,0 L0,6 Z', '#b9c6dc'); b.flat('M0,-58 L-46,0 L0,6 Z', '#fbf4e2');
      b.line('M0,-58 L0,44 M-46,0 L46,0', '#a08a72', 2); b.line('M0,-58 L46,0 L0,44 L-46,0 Z', '#5b4a52', 2);
      b.part('M0,-20 L12,-2 L0,10 L-12,-2 Z', '#d8674a', { edge: 2 });
      b.ball(9, -28, 3.4, '#2b2438', { line: 0 }); b.ball(-9, -28, 3.4, '#2b2438', { line: 0 });
    });
  } };
  // three sails like a gull and a tail of lightning
  UNIT_ART.stormKite = { h: 168, w: 128, fly: 48, fall: 'fold', draw(b, a) {
    const up = sin(a.T * (a.m ? 10 : 3.4)) * 7;
    b.glow(-30, -30, 50, '#8fd0ff', 0.4);
    b.part('M-18,-52 L-46,-34 L-34,-28 L-66,-6 L-52,-3 L-78,24 L-36,2 L-48,-4 L-18,-26 L-30,-32 L-8,-46 Z', '#ffd873', { edge: 3 });
    b.at(4, -66, 0.12 + a.s * 0.45, () => {
      const wing = (k, col, lit) => {
        const y = -36 * k - up;
        b.part(new Path2D('M-14,-2 L' + -40 + ',' + (y - 20) + ' L' + -78 + ',' + (y - 4) + ' L-36,4 Z'), col, { edge: 5 });
        b.flat(new Path2D('M-14,-2 L-40,' + (y - 20) + ' L-46,' + (y * 0.4) + ' Z'), lit, 0.8);
      };
      wing(1, '#7f93c8', '#a9b9e2');
      b.part('M52,4 L6,-22 L-40,0 L0,26 Z', PAPER, { edge: 6 }); b.flat('M52,4 L0,26 L-40,0 L4,4 Z', '#c3cfe4'); b.line('M52,4 L-40,0', '#8d8078', 1.8);
      const y = -58 - up;
      b.part(new Path2D('M14,-6 L2,' + (y - 14) + ' L-34,' + (y - 24) + ' L-22,-6 Z'), '#5d73b4', { edge: 6 });
      b.line(new Path2D('M14,-6 L-14,' + (y - 18)), '#2f3b68', 2);
      b.ball(28, -3, 3.6, '#2b2438', { line: 0 }); b.part('M0,2 L10,-4 L6,4 L16,2 L2,14 L6,6 Z', '#ffd873', { edge: 1, line: 1.2 });
    });
  } };

  // ── 3: a riveted barrel on four short legs with a key in its back ──
  function hooves(b, a, xs, y, w, col) { xs.forEach((x, i) => { const s = a.m * sin(a.ph + (i % 2 ? PI : 0)); b.limb(x, y, x + s * 9, -8 - Math.max(0, a.m * sin(a.ph + (i % 2 ? PI : 0) + 1.5)) * 6, w, col); b.part(new Path2D('M' + (x + s * 9 - w * 0.6) + ',-9 h' + w * 1.2 + ' l2,9 h-' + (w * 1.2 + 4) + ' Z'), '#4a4356', { edge: 2 }); }); }
  function horn(b, x, y, k, col) {
    b.at(x, y, 0, () => {
      b.line('M4,-14 C-22,-30 -38,-4 -22,10 C-8,20 8,8 0,-3 C-5,-9 -13,-4 -11,1', b.tone(col, -0.72), 14); b.line('M4,-14 C-22,-30 -38,-4 -22,10 C-8,20 8,8 0,-3 C-5,-9 -13,-4 -11,1', col, 10.5);
      b.line('M4,-16 C-20,-32 -36,-8 -24,6', b.tone(col, 0.5), 3);
    }, k);
  }
  UNIT_ART.clockworkRam = { h: 118, w: 122, fall: 'stop', draw(b, a) {
    const dip = a.s * 0.28;
    hooves(b, a, [-34, 22], -34, 13, IRON);
    b.at(-14, -78 + a.b, 0, () => {                                       // the key turns
      b.limb(0, 6, 0, -20, 6, BRASS);
      const w = Math.cos(a.T * 1.6 + 0.5);
      b.part('M0,-20 C-8,-46 -34,-42 -30,-26 C-28,-16 -10,-14 0,-20 C10,-14 28,-16 30,-26 C34,-42 8,-46 0,-20 Z', BRASS, { edge: 3 });
      b.flat('M-20,-29 a5,5 0 1 0 .1,0 Z M20,-29 a5,5 0 1 0 .1,0 Z', '#4a3048', 0.8 + 0.1 * w);
    });
    b.part('M-52,-52 C-54,-80 -36,-88 -8,-87 C26,-87 42,-76 42,-54 C42,-34 26,-28 -8,-28 C-38,-28 -51,-34 -52,-52 Z', COPPER, { edge: 8, top: 0.18 });
    b.line('M-30,-85 C-36,-66 -36,-46 -30,-30 M10,-86 C15,-66 15,-46 10,-29', b.tone(COPPER, -0.45), 2.4);
    for (const [x, y] of [[-41, -70], [-42, -46], [-20, -78], [-20, -38], [0, -79], [0, -37], [24, -76], [25, -40]]) b.ball(x, y, 2.6, '#f0b078', { line: 1 });
    b.part('M-52,-60 C-64,-66 -66,-54 -58,-48 Z', COPPER, { edge: 2 });
    hooves(b, a.m ? { m: 1, ph: a.ph + PI } : a, [-22, 32], -32, 14, '#8088a2');
    b.at(38, -70, dip, () => {
      b.part('M-10,-18 C4,-30 26,-20 34,-4 C40,8 36,18 26,18 C12,20 -8,14 -12,2 Z', '#cf7c4c', { edge: 5 });
      b.part('M24,0 C34,-2 40,8 34,18 L22,18 Z', IRON, { edge: 2 }); b.ball(16, -7, 4.6, LAMP, { line: 2 }); horn(b, 6, -6, 1, CREAM);
    });
  } };
  // a plough of a head, horns that go forward, a flywheel for a hump
  UNIT_ART.brassRam = { h: 138, w: 142, fall: 'stop', draw(b, a) {
    hooves(b, a, [-40, 20], -38, 16, IRON);
    b.at(-22, -88, a.T * 0.9, () => {
      const teeth = new Path2D(); for (let i = 0; i < 20; i++) { const r = i % 4 < 2 ? 40 : 32, g = i / 20 * 2 * PI; teeth.lineTo(Math.cos(g) * r, sin(g) * r); } teeth.closePath();
      b.part(teeth, BRASS, { edge: 5 }); b.ball(0, 0, 22, '#5a4058', { edge: 3 }); for (let i = 0; i < 3; i++) b.at(0, 0, i * PI / 3, () => b.limb(-24, 0, 24, 0, 5, BRASS)); b.ball(0, 0, 7, LAMP);
    });
    b.part('M-62,-54 C-62,-82 -42,-88 -8,-90 C34,-92 50,-78 48,-54 C46,-34 30,-26 -8,-26 C-46,-26 -61,-34 -62,-54 Z', BRASS, { edge: 9, top: 0.25 });
    b.part('M-38,-88 L-20,-89 L-20,-27 L-38,-28 Z', COPPER, { edge: 4 }); b.part('M6,-91 L24,-90 L24,-28 L6,-26 Z', COPPER, { edge: 4 });
    for (const y of [-78, -58, -38]) { b.ball(-29, y, 3, CREAM, { line: 1 }); b.ball(15, y, 3, CREAM, { line: 1 }); }
    hooves(b, a.m ? { m: 1, ph: a.ph + PI } : a, [-26, 36], -34, 17, '#8088a2');
    b.at(44, -66, a.s * 0.25, () => {
      b.part('M-10,-26 C10,-34 30,-26 42,-8 L60,26 C40,32 10,26 -8,14 Z', IRON, { edge: 6, top: 0.3 });
      b.part('M-2,-24 C8,-50 34,-56 58,-40 C44,-42 30,-36 24,-20 Z', CREAM, { edge: 4 }); b.line('M12,-37 L20,-25 M26,-45 L27,-31', '#a08a72', 2);
      b.ball(20, -6, 5, LAMP, { line: 2 }); b.line('M40,-6 L56,24', b.tone(IRON, 0.6), 3);
    });
  } };

  // ── 4: a robe and a telescope as long as the watcher ──
  UNIT_ART.stargazer = { h: 178, w: 100, fall: 'sleep', draw(b, a) {
    feet(b, a, -10, -18, '#4b3a3a');
    b.part('M-22,-98 C-36,-66 -44,-34 -46,-10 C-26,-3 6,-3 24,-10 C20,-46 14,-76 4,-98 Z', '#5a4a92', { edge: 8 });
    for (const [x, y, r] of [[-30, -28, 3], [-12, -44, 2.4], [6, -24, 3], [-20, -66, 2], [2, -62, 2.2]]) b.flat(new Path2D('M' + x + ',' + (y - r * 2) + ' l' + r * 0.7 + ',' + r * 1.3 + ' l' + r * 1.3 + ',' + r * 0.7 + ' l' + -r * 1.3 + ',' + r * 0.7 + ' l' + -r * 0.7 + ',' + r * 1.3 + ' l' + -r * 0.7 + ',' + -r * 1.3 + ' l' + -r * 1.3 + ',' + -r * 0.7 + ' l' + r * 1.3 + ',' + -r * 0.7 + ' Z'), '#ffe2a0');
    b.part('M-26,-96 C-14,-106 4,-106 12,-94 C6,-84 -16,-82 -26,-96 Z', CREAM, { edge: 3 });
    b.ball(-6, -112, 14, SKIN); b.part('M-22,-112 C-22,-134 4,-136 10,-118 C0,-122 -12,-118 -13,-104 C-18,-104 -21,-107 -22,-112 Z', '#6b4632', { edge: 3 }); b.ball(-22, -122, 7, '#6b4632');
    b.at(-2, -92, -0.62 + a.b * 0.03 + a.q * 0.5 + a.s * 0.75, () => {
      const back = -a.q * 7;
      b.limb(-34 + back, 0, 26 + back, 0, 13, WOOD, 15); b.limb(26 + back, 0, 62 + back, 0, 17, BRASS, 19); b.limb(62 + back, 0, 84 + back, 0, 22, COPPER, 24);
      b.glow(92, 0, 30 + a.q * 40, GLASS, 0.5 + a.q * 0.4); b.part(new Path2D('M' + (88 + back) + ',-13 q9,13 0,26 q-6,-13 0,-26 Z'), GLASS, { edge: 2, top: 0.6 });
    });
    b.joint(-16, -86, 12, -100, 0.4, 11, '#5a4a92'); b.ball(13, -101, 6, SKIN); b.joint(0, -84, 24, -112, 0.35, 11, '#6c5ba8'); b.ball(25, -113, 6, SKIN);
  } };
  // an old man whose hat is an observatory
  UNIT_ART.astronomer = { h: 208, w: 104, fall: 'sleep', draw(b, a) {
    feet(b, a, 0, -18, '#3f3340', 11);
    b.part('M-26,-104 C-44,-66 -50,-34 -50,-8 C-24,0 24,0 50,-8 C48,-38 42,-70 24,-104 Z', DEEP, { edge: 9 });
    b.part('M-50,-18 C-24,-10 24,-10 50,-18 L50,-8 C24,0 -24,0 -50,-8 Z', BRASS, { edge: 2 });
    b.line('M-24,-34 L-6,-52 L14,-40 L30,-58', '#ffe2a0', 1.6); for (const [x, y] of [[-24, -34], [-6, -52], [14, -40], [30, -58]]) b.ball(x, y, 3, '#ffe2a0', { line: 0 });
    b.ball(2, -116, 16, SKIN); b.flat('M10,-119 a2.2,3 0 1 0 .1,0 Z', '#2b2438');
    b.part('M-14,-114 C-12,-104 2,-104 18,-110 C24,-92 18,-68 4,-56 C-8,-70 -18,-92 -14,-114 Z', '#e8edf4', { edge: 5 });
    b.part('M-30,-126 C-10,-120 16,-120 34,-126 L32,-138 C12,-134 -10,-134 -28,-138 Z', COPPER, { edge: 3 });
    b.at(4, -152, -0.5 + a.b * 0.03 + a.q * 0.42 + a.s * 0.4, () => { b.limb(0, 0, 52 - a.q * 8, 0, 15, BRASS, 18); b.limb(52 - a.q * 8, 0, 66 - a.q * 8, 0, 22, COPPER, 22); b.glow(72, 0, 34 + a.q * 40, LAMP, 0.6 + a.q * 0.3); });
    b.part('M-29,-137 C-32,-172 -14,-184 2,-184 C20,-184 36,-170 33,-137 C12,-132 -10,-132 -29,-137 Z', '#7fa7a4', { edge: 7, top: 0.2 });
    b.part('M4,-184 C18,-180 26,-168 27,-150 L15,-148 C15,-164 10,-176 0,-182 Z', '#26304e', { edge: 2 }); b.line('M-14,-180 C-20,-166 -21,-150 -19,-135', b.tone('#7fa7a4', -0.4), 2); b.ball(0, -188, 5, BRASS);
    b.joint(-24, -92, -40, -62, 0.3, 12, CLOTH); b.joint(24, -92, 40 + a.q * 8, -84 - a.q * 14, -0.35, 12, CLOTH); b.ball(41 + a.q * 8, -85 - a.q * 14, 6, SKIN);
    b.at(-42, -56, a.T * 0.4, () => { b.ring(0, 0, 13, BRASS, 2.6); b.at(0, 0, 0.7, () => b.ring(0, 0, 13, BRASS, 2.2), 0.4, 1); b.ball(0, 0, 4, GLASS); });
  } };

  // ── 5: a wading bird cut from glass ──
  const facet = (b, d, col, o) => { b.fade(0.88, () => b.part(d, col, Object.assign({ edge: 4, top: 0.45, dark: 0.3, line: 1.6 }, o))); };
  function wade(b, a, x, y) { const k = a.m * 14; for (const [o, p] of [[-6, 0], [8, PI]]) { const fx = x + o + sin(a.ph + p) * k; b.line(new Path2D('M' + (x + o) + ',' + y + ' L' + (x + o - 6 + sin(a.ph + p) * k * 0.5) + ',' + y * 0.5 + ' L' + fx + ',-2 M' + (fx - 5) + ',-1 L' + (fx + 12) + ',-1'), '#4d6f8c', 5); b.line(new Path2D('M' + (x + o) + ',' + y + ' L' + (x + o - 6 + sin(a.ph + p) * k * 0.5) + ',' + y * 0.5 + ' L' + fx + ',-2'), '#a7d5e2', 2.4); } }
  UNIT_ART.glassHeron = { h: 188, w: 96, fall: 'fold', draw(b, a) {
    wade(b, a, -8, -72);
    facet(b, 'M-62,-60 L-18,-108 L18,-104 L30,-82 L4,-66 L-24,-64 Z', GLASS); b.flat('M-18,-108 L18,-104 L-6,-84 Z', '#ffffff', 0.55); b.flat('M-62,-60 L-6,-84 L-24,-64 Z', '#7fb9d4', 0.6);
    b.at(-6, -98, a.m ? sin(a.ph) * 0.3 : a.s * 0.4 + a.b * 0.02, () => { facet(b, 'M10,-6 L-26,-20 L-66,12 L-30,16 L4,10 Z', '#8fcbe0'); b.flat('M10,-6 L-26,-20 L-22,4 Z', '#ffffff', 0.4); });
    const x = a.s * 30, y = a.s * 34;
    facet(b, new Path2D('M12,-104 L' + (34 + x) + ',' + (-134 + y) + ' L' + (18 + x) + ',' + (-160 + y) + ' L' + (30 + x) + ',' + (-170 + y) + ' L' + (46 + x) + ',' + (-136 + y) + ' L28,-86 Z'), '#cdeef2');
    b.at(26 + x, -168 + y, a.s * 0.7 + a.b * 0.03, () => { facet(b, 'M-12,-4 L2,-16 L20,-8 L16,6 L0,10 Z', GLASS); b.part('M18,-8 L66,6 L16,6 Z', LAMP, { edge: 2 }); b.part('M-10,-6 L-40,-22 L-6,-13 Z', '#8fcbe0', { edge: 2 }); b.ball(8, -5, 3, '#26304e', { line: 0 }); });
  } };
  // wings like two prisms, open, with the light split behind them
  UNIT_ART.prismHeron = { h: 214, w: 150, fall: 'fold', draw(b, a) {
    const up = a.m ? sin(a.ph) * 0.25 : a.b * 0.04 - a.s * 0.4;
    ['#ff8f7a', '#ffc76b', '#b9e88a', '#7fd0f0', '#b49be6'].forEach((col, i) => b.fade(0.42, () => b.flat(new Path2D('M-20,-104 L' + (-86 - i * 2) + ',' + (-40 + i * 13) + ' L' + (-90 - i * 2) + ',' + (-27 + i * 13) + ' Z'), col)));
    wade(b, a, -4, -74);
    b.at(-10, -104, -0.2 + up, () => { facet(b, 'M8,6 L-34,-96 L-74,-28 Z', '#9fd3ea'); b.flat('M8,6 L-34,-96 L-40,-30 Z', '#ffffff', 0.45); });
    facet(b, 'M-52,-62 L-16,-110 L20,-106 L32,-84 L4,-66 L-22,-64 Z', GLASS); b.flat('M-16,-110 L20,-106 L-2,-84 Z', '#ffffff', 0.55);
    b.at(6, -102, 0.12 - up, () => { facet(b, 'M-8,8 L6,-104 L52,-40 Z', '#c8a8ec'); b.flat('M-8,8 L6,-104 L18,-38 Z', '#ffffff', 0.5); b.line('M-8,8 L6,-104 L52,-40 Z', '#fff6dd', 1.6); });
    const x = a.s * 34, y = a.s * 36;
    facet(b, new Path2D('M14,-104 L' + (42 + x) + ',' + (-128 + y) + ' L' + (30 + x) + ',' + (-152 + y) + ' L' + (42 + x) + ',' + (-160 + y) + ' L' + (56 + x) + ',' + (-128 + y) + ' L30,-86 Z'), '#e4f6f6');
    b.at(38 + x, -158 + y, a.s * 0.7, () => { facet(b, 'M-12,-4 L2,-16 L20,-8 L16,6 L0,10 Z', GLASS); b.part('M18,-8 L70,6 L16,6 Z', LAMP, { edge: 2 }); for (const [r, col] of [[0, '#ff8f7a'], [0.35, LAMP], [0.7, '#7fd0f0']]) b.at(-6, -8, r, () => b.part('M0,-3 L-42,-16 L2,5 Z', col, { edge: 1.5, line: 1.3 })); b.ball(8, -5, 3, '#26304e', { line: 0 }); });
  } };

  // ── 6: a tall clock that stands guard ──
  function face(b, x, y, r, T) { b.ball(x, y, r, CREAM, { edge: 2 }); b.ring(x, y, r, BRASS, 3); for (let i = 0; i < 12; i += 3) b.at(x, y, i * PI / 6, () => b.line(new Path2D('M0,' + (-r * 0.8) + ' V' + (-r * 0.62)), '#4a3a34', 2)); b.at(x, y, T * 0.3, () => b.line(new Path2D('M0,2 V' + (-r * 0.68)), '#2b2438', 2.6)); b.at(x, y, 1.9 + T * 0.03, () => b.line(new Path2D('M0,2 V' + (-r * 0.45)), '#2b2438', 3.4)); }
  UNIT_ART.pendulumGuard = { h: 196, w: 106, fall: 'stop', draw(b, a) {
    const k = a.m * 9;
    b.limb(-20, -34, -22 + sin(a.ph) * k, -8, 17, '#6b4632', 20); b.limb(20, -34, 22 - sin(a.ph) * k, -8, 17, '#6b4632', 20);
    b.part('M-38,-30 L-32,-138 L32,-138 L38,-30 Z', WOOD, { edge: 9 });
    b.part('M-23,-40 L-19,-120 L19,-120 L23,-40 Z', '#241f3c', { edge: 3 }); b.glow(0, -76, 40, LAMP, 0.25);
    b.at(0, -118, sin(a.T * 2.6 || a.s * 1.4) * 0.22, () => { b.line('M0,0 V52', BRASS, 3.4); b.ball(0, 58, 12, BRASS, { top: 0.5 }); });
    b.line('M-23,-40 L-19,-120 L19,-120 L23,-40 Z', BRASS, 3);
    b.part('M-46,-134 L-40,-178 L0,-200 L40,-178 L46,-134 Z', '#9c6844', { edge: 8 }); b.part('M-50,-128 L50,-128 L46,-138 L-46,-138 Z', BRASS, { edge: 2 }); face(b, 0, -160, 19, a.T);
    b.ball(-40, -178, 5, BRASS); b.ball(40, -178, 5, BRASS); b.ball(0, -202, 6, BRASS);
    b.at(38, -112, 0.1 + a.s * 1.15 + a.b * 0.02, () => { b.limb(0, 0, 18, 26, 13, '#7a5038'); b.at(20, 28, 0, () => { b.limb(0, 66, 0, -96, 6, IRON, 5); b.part('M0,-140 C-7,-122 -20,-112 -13,-96 C-8,-88 8,-88 13,-96 C20,-112 7,-122 0,-140 Z', '#aeb8d0', { edge: 4 }); b.ball(0, -84, 6, BRASS); }); b.ball(20, 28, 8, BRASS); });
    b.limb(-36, -110, -46, -78, 13, '#7a5038'); b.ball(-46, -72, 21, BRASS, { top: 0.25 }); b.ball(-46, -72, 9, CLOTH);
  } };
  // an arch that walks, with a weight as big as a man between its legs
  UNIT_ART.greatPendulum = { h: 226, w: 138, fall: 'stop', draw(b, a) {
    const k = a.m * 8, sw = sin(a.T * 2.1) * 0.3 + a.s * 1.15;
    b.at(0, -164, sw, () => { b.limb(0, 0, 0, 106, 7, BRASS); b.ball(0, 114, 26, BRASS, { top: 0.35 }); b.ball(0, 114, 12, LAMP); b.glow(0, 114, 48, LAMP, 0.45); });
    b.part(new Path2D('M-64,-6 L' + (-66 + sin(a.ph) * k) + ',0 L-30,0 L-14,-150 L-44,-160 Z'), '#5d6c9c', { edge: 9 }); b.part(new Path2D('M64,-6 L' + (66 - sin(a.ph) * k) + ',0 L30,0 L14,-150 L44,-160 Z'), '#5d6c9c', { edge: 9 });
    b.part('M-62,-26 L-29,-26 L-26,-46 L-59,-46 Z', BRASS, { edge: 3 }); b.part('M62,-26 L29,-26 L26,-46 L59,-46 Z', BRASS, { edge: 3 });
    b.part('M-60,-142 C-62,-206 -32,-222 0,-222 C32,-222 62,-206 60,-142 L36,-142 C30,-156 -30,-156 -36,-142 Z', DEEP, { edge: 9, top: 0.12 });
    b.part('M-62,-140 L-32,-140 L-32,-150 L-62,-150 Z', BRASS, { edge: 2 }); b.part('M62,-140 L32,-140 L32,-150 L62,-150 Z', BRASS, { edge: 2 }); face(b, 0, -186, 26, a.T);
    b.part('M-58,-190 C-88,-196 -92,-168 -74,-150 C-76,-166 -70,-174 -56,-170 Z', BRASS, { edge: 3 }); b.part('M58,-190 C88,-196 92,-168 74,-150 C76,-166 70,-174 56,-170 Z', BRASS, { edge: 3 });
  } };

  // ── 7: a whale with a town of windows (two hexes long; its middle is drawn at 0) ──
  function windows(b, a, list, col) { list.forEach(([x, y, r], i) => { const p = 0.6 + 0.4 * sin(a.T * 0.8 + i * 1.7); b.glow(x, y, r * 3.4, col, 0.4 * p); b.ball(x, y, r, col, { edge: r * 0.2, top: 0.6, line: 2.4 }); }); }
  UNIT_ART.skyWhale = { h: 176, w: 210, fly: 40, fall: 'stop', draw(b, a) {
    const t = sin(a.T * (a.m ? 5 : 1.6)) * 0.14 + a.s * 0.3;
    b.at(-74, -74, t, () => b.part('M8,-14 C-18,-22 -30,-34 -52,-62 C-32,-60 -24,-52 -18,-42 C-20,-60 -10,-72 2,-78 C2,-56 4,-40 14,14 C2,10 0,4 8,-14 Z', '#5b78ad', { edge: 6 }));
    b.part('M-92,-72 C-70,-120 -10,-134 44,-122 C88,-112 108,-86 104,-60 C98,-34 58,-18 10,-22 C-36,-26 -74,-46 -92,-72 Z', '#5f7fb6', { edge: 12, top: 0.14 });
    b.part('M104,-60 C98,-34 58,-18 10,-22 C-10,-24 -30,-29 -48,-38 C0,-34 58,-40 104,-60 Z', CREAM, { edge: 5 }); b.line('M88,-46 C60,-32 20,-28 -20,-32 M72,-36 C48,-26 20,-25 0,-27', '#b3a690', 1.8);
    b.at(16, -44, 0.3 + sin(a.T * 1.8) * 0.2, () => b.part('M-14,0 C-22,24 -44,42 -64,46 C-54,20 -34,2 10,-6 Z', '#4d6a9f', { edge: 5 }));
    windows(b, a, [[-46, -80, 7], [-20, -92, 9], [10, -97, 9], [40, -94, 8]], LAMP); b.ball(82, -76, 5, '#1f2744', { line: 2 }); b.line('M104,-62 C94,-58 86,-54 76,-56', '#2f3f68', 2.6);
  } };
  UNIT_ART.auroraWhale = { h: 236, w: 226, fly: 44, fall: 'stop', draw(b, a) {
    const t = sin(a.T * (a.m ? 5 : 1.6)) * 0.14 + a.s * 0.3, w = (i) => sin(a.T * 1.3 + i) * 9;
    [['#7fe0c0', 0], ['#8fb8ff', 1.4], ['#c79cf0', 2.8]].forEach(([col, i]) => b.fade(0.5, () => b.part(new Path2D('M' + (30 - i * 14) + ',-112 C' + (0 - i * 10) + ',' + (-168 + w(i)) + ' ' + (-60 - i * 6) + ',' + (-150 - i * 14 - w(i)) + ' ' + (-124 + i * 8) + ',' + (-196 + i * 18 + w(i)) + ' C' + (-90 + i * 4) + ',' + (-150 + i * 8) + ' ' + (-60) + ',' + (-120 + w(i)) + ' ' + (-40 - i * 8) + ',-100 Z'), col, { edge: 6, line: 1.2 })));
    b.at(-80, -74, t, () => b.part('M8,-14 C-18,-22 -34,-30 -62,-50 C-40,-54 -28,-48 -18,-38 C-24,-60 -14,-80 4,-92 C0,-62 4,-40 14,14 C2,10 0,4 8,-14 Z', '#4a58a4', { edge: 6 }));
    b.part('M-98,-72 C-74,-122 -10,-138 48,-126 C94,-115 114,-88 110,-60 C104,-32 60,-16 10,-20 C-38,-24 -78,-44 -98,-72 Z', '#4f61ae', { edge: 12, top: 0.16 });
    b.part('M110,-60 C104,-32 60,-16 10,-20 C-10,-22 -32,-28 -50,-37 C0,-33 60,-40 110,-60 Z', '#bff0e2', { edge: 5 });
    b.part('M20,-128 L24,-176 L48,-176 L54,-124 C42,-130 30,-131 20,-128 Z', CREAM, { edge: 5 }); b.part('M21,-146 L52,-144 L53,-134 L20,-137 Z', '#c9553f', { edge: 2 }); b.part('M22,-176 L50,-176 L48,-196 L24,-196 Z', LAMP, { edge: 2, top: 0.6 }); b.glow(36, -186, 60, LAMP, 0.7); b.part('M16,-196 L36,-216 L56,-196 Z', COPPER, { edge: 3 });
    b.at(18, -42, 0.3 + sin(a.T * 1.8) * 0.2, () => b.part('M-14,0 C-22,26 -50,50 -78,56 C-62,24 -36,2 12,-6 Z', '#3f4c94', { edge: 5 }));
    windows(b, a, [[-56, -78, 8], [-28, -90, 10], [4, -94, 10], [72, -98, 8]], '#9ff0d4'); b.ball(90, -76, 5, '#1f2744', { line: 2 }); b.line('M110,-62 C100,-57 92,-53 80,-55', '#26306a', 2.6);
  } };
})();
