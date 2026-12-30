'use strict';

// Starglass — the peoples for hire, drawn with the brush of art/units.js: Rootfolk (moss, bark, needles), Cinderwrights (clay
// and embers), Echofolk (violet, hollow, seen through). Session 1b has the three of mission 1.

(() => {
  const sin = Math.sin, PI = Math.PI;
  // four short legs on the ground, a step when it walks
  function paws(b, a, xs, y, w, col) { xs.forEach((x, i) => { const p = a.ph + (i % 2 ? PI : 0); b.limb(x, y, x + a.m * sin(p) * 8, -4 - a.m * Math.max(0, sin(p + 1.5)) * 5, w, col); }); }

  // ── Rootfolk: a walking hummock of moss with fir twigs for quills ──
  UNIT_ART.hedgehog = { h: 112, w: 128, fall: 'sleep', draw(b, a) {
    const bristle = 1 + a.s * 0.16 + a.b * 0.02;
    paws(b, a, [-30, -6, 20, 36], -14, 11, '#6f5442');
    for (let i = 0; i < 11; i++) b.at(-8, -28, -1.92 + i * 0.27, () => {
      const l = (62 + (i % 3) * 9) * bristle;
      b.line(new Path2D('M0,-20 L0,' + -l), '#5a4636', 4);
      for (let j = 0; j < 4; j++) { const y = -l + 2 + j * 10, k = 6 + j * 2.2; b.part(new Path2D('M0,' + (y - 9) + ' L' + k + ',' + (y + 7) + ' L0,' + (y + 3) + ' L' + -k + ',' + (y + 7) + ' Z'), i % 2 ? '#4f7f5c' : '#3f6b54', { edge: 2, line: 1.2 }); }
    });
    b.part('M-54,-12 C-58,-46 -34,-66 -6,-64 C22,-62 38,-46 42,-30 C44,-16 36,-8 20,-8 L-38,-8 C-48,-8 -53,-8 -54,-12 Z', '#6d9a5e', { edge: 8, top: 0.16 });
    for (const [x, y, r] of [[-34, -34, 5], [-14, -48, 6], [8, -40, 5], [-20, -22, 4]]) b.flat(new Path2D('M' + (x - r) + ',' + y + ' a' + r + ',' + r * 0.6 + ' 0 1 0 ' + 2 * r + ',0 a' + r + ',' + r * 0.6 + ' 0 1 0 ' + -2 * r + ',0 Z'), '#a9c97e', 0.8);
    b.part('M22,-38 C38,-46 56,-34 72,-20 C74,-14 68,-10 60,-10 C44,-6 28,-8 22,-16 Z', '#c79d76', { edge: 5 }); b.ball(71, -19, 5, '#3a2f38', { line: 1.2 }); b.ball(47, -28, 3.6, '#2b2438', { line: 0 }); b.ball(28, -40, 8, '#a87f5e', { edge: 2 });
    b.limb(-28, -62, -28, -74, 6, '#f0e2c4', 5); b.part('M-42,-72 C-40,-90 -16,-90 -14,-72 C-22,-68 -34,-68 -42,-72 Z', '#c9553f', { edge: 3 }); for (const [x, y] of [[-33, -78], [-24, -81]]) b.ball(x, y, 2.4, '#f4ead2', { line: 0 });
  } };

  // ── Cinderwrights: a long clay newt, cracked and glowing, with a flame it holds up on its tail ──
  UNIT_ART.newt = { h: 122, w: 146, fall: 'sleep', draw(b, a) {
    const w = sin(a.T * 2.4) * 4, fl = 1 + 0.1 * sin(a.T * 9), CLAY = '#8c4a42', x = a.s * 14;
    paws(b, a, [-24, 26], -18, 11, '#6e3a3c');
    const tail = new Path2D('M-20,-24 C-56,-14 -74,-34 -62,-56 C-54,-70 -66,-82 ' + (-58 + w) + ',-92'); b.line(tail, '#3c2030', 17); b.line(tail, CLAY, 13);
    b.at(-58 + w, -92, w * 0.02, () => { b.glow(0, -14, 46, '#ff9a4c', 0.6); b.part('M-12,2 C-18,-14 -4,-20 -6,-40 C8,-30 16,-14 11,2 C6,8 -8,8 -12,2 Z', '#f07a3c', { edge: 3, line: 1.4 }); b.flat('M-5,1 C-8,-9 0,-12 0,-24 C7,-16 8,-6 5,1 Z', '#ffe09a'); }, 1, fl);
    b.part('M-42,-26 C-34,-46 -4,-48 22,-42 C38,-40 46,-30 40,-20 C22,-10 -22,-8 -42,-26 Z', CLAY, { edge: 6, top: 0.12 });
    b.line('M-28,-32 L-18,-24 L-8,-34 L2,-22 L14,-34 L24,-26', '#ffb35c', 3); b.line('M-28,-32 L-18,-24 L-8,-34 L2,-22 L14,-34 L24,-26', '#ffe6a6', 1.2);
    b.at(36 + x, -34, a.s * 0.2 + a.b * 0.02, () => { b.part('M-12,-12 C2,-24 28,-20 38,-4 C42,6 30,12 12,12 C-4,12 -14,4 -12,-12 Z', '#a35a4a', { edge: 5, top: 0.15 }); b.line('M16,6 C26,7 34,4 38,0', '#4a2430', 2.4); b.ball(12, -13, 6.5, '#ffcf6e', { edge: 1.5 }); b.line('M12,-17 V-9', '#2b1a28', 2.6);
      for (const [r, l] of [[-0.9, 17], [-1.35, 20], [-1.8, 16]]) b.at(-8, -6, r, () => { b.limb(0, 0, l, 0, 5, '#e0673c', 3.5); b.ball(l, 0, 3.6, '#ffb35c', { line: 1 }); }); });
    paws(b, a.m ? { m: 1, ph: a.ph + PI } : a, [-32, 34], -16, 12, '#a35a4a');
  } };

  // ── Echofolk: a moth whose wings are only frames, one sees the field through them ──
  UNIT_ART.moth = { h: 146, w: 138, fly: 36, fall: 'fold', draw(b, a) {
    const f = sin(a.T * (a.m ? 13 : 5)) * (a.m ? 0.32 : 0.14) - a.s * 0.4, V1 = '#7d6cc4', V2 = '#a493e6';
    // the holes are cut out of the wing: drawn the other way round, so that they stay empty
    const wing = (k, col) => { b.at(k * 8, -58, k * f, () => {
      b.part('M0,0 C14,-46 44,-66 74,-62 C70,-34 54,-8 4,8 Z M20,-18 C36,-22 50,-34 56,-48 C40,-46 26,-36 20,-18 Z', col, { edge: 5 });
      b.part('M2,4 C34,2 54,18 50,42 C28,46 8,30 0,10 Z M16,14 C20,26 30,32 40,32 C38,20 28,14 16,14 Z', b.tone(col, -0.14), { edge: 4 });
      b.ball(66, -55, 3.6, '#d8fff2', { line: 0 }); b.ball(46, 38, 3, '#d8fff2', { line: 0 });
    }, k, 1); };
    b.glow(0, -46, 62, '#9f8cf0', 0.3);
    wing(-1, V1); wing(1, V2);
    b.part('M-9,-64 C-14,-40 -10,-14 0,-2 C10,-14 14,-40 9,-64 Z', '#5b4f96', { edge: 4 }); for (const y of [-46, -34, -22]) b.line(new Path2D('M-9,' + y + ' C-4,' + (y + 4) + ' 4,' + (y + 4) + ' 9,' + y), '#c9bdf4', 2.2);
    b.part('M-14,-66 C-18,-78 -8,-84 0,-82 C8,-84 18,-78 14,-66 C8,-58 -8,-58 -14,-66 Z', '#e4defa', { edge: 3 }); b.ball(3, -88, 10, '#5b4f96', { edge: 3 }); b.ball(9, -89, 4, '#d8fff2', { line: 1.4 }); b.ball(-1, -90, 3.4, '#d8fff2', { line: 1.4 });
    for (const k of [-1, 1]) { const d = 'M' + (3 + k * 3) + ',-96 C' + (4 + k * 8) + ',-114 ' + (6 + k * 20) + ',-118 ' + (8 + k * 28) + ',-108'; b.line(new Path2D(d), '#352c62', 5); b.line(new Path2D(d), V2, 2.6); }
  } };
})();
