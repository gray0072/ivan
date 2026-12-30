'use strict';

// Starglass — the Echofolk of the Underside: the Choir Moth, the Ice Angler and the Deep Angler, the Mirror Stag and the Second Stag (session 4a; the
// Hollow Moth is in art/units/hired.js). Our own design: whoever lives under the ice carries his light with him. Drawn with the brush of art/units.js.
(() => {
  const { sin, PI, max, abs } = Math, CYAN = '#8ff0e6', PALE = '#d8fff2';
  const path = (d) => new Path2D(d);

  // ── the Choir Moth: three pairs of glass wings, a collar, and dust that falls where it has been ──
  UNIT_ART.choirMoth = { h: 176, w: 164, fly: 40, fall: 'fold', draw(b, a) {
    const f = sin(a.T * (a.m ? 13 : 5)) * (a.m ? 0.32 : 0.14) - a.s * 0.42, V1 = '#5f6cc0', V2 = '#8a9cf0', ROSE = '#d49ae6';
    const wing = (k, col) => {
      b.at(k * 6, -66, k * (f * 1.15 - 0.42), () => { b.part('M0,2 C8,-34 26,-66 52,-74 C60,-50 42,-18 6,6 Z M17,-24 C28,-32 40,-46 44,-60 C30,-54 20,-40 17,-24 Z', b.tone(col, 0.12), { edge: 4 }); b.ball(47, -68, 3.4, PALE, { line: 0 }); }, k, 1);
      b.at(k * 8, -60, k * f, () => {
        b.part('M0,0 C18,-42 52,-58 86,-50 C82,-20 58,2 4,10 Z M24,-16 C42,-18 58,-28 68,-40 C48,-40 32,-30 24,-16 Z', col, { edge: 5 }); for (const d of ['M8,0 C30,-14 52,-28 80,-48', 'M8,4 C32,-4 54,-10 72,-22']) b.line(d, '#dfe6ff', 1.5, 0.7); b.ball(77, -43, 4, PALE, { line: 0 });
        b.part('M2,6 C36,4 62,24 56,52 C32,56 10,34 0,12 Z M18,17 C24,31 34,38 46,40 C44,26 32,17 18,17 Z', b.tone(col, -0.16), { edge: 4 }); b.ball(51, 47, 3.4, ROSE, { line: 0 });
      }, k, 1);
    };
    b.glow(0, -52, 78, '#8a9cf0', 0.34); wing(-1, V1); wing(1, V2);
    for (let i = 0; i < 9; i++) { const q = (a.T * 0.32 + i / 9) % 1; b.fade((1 - q) * 0.9, () => b.ball(sin(i * 2.4) * 58, -30 + q * 62, 1.9, i % 3 ? PALE : ROSE, { line: 0 })); }
    b.part('M-10,-72 C-16,-44 -11,-12 0,4 C11,-12 16,-44 10,-72 Z', '#434a96', { edge: 4 }); for (const y of [-50, -37, -24, -12]) b.line(path('M-10,' + y + ' C-4,' + (y + 4) + ' 4,' + (y + 4) + ' 10,' + y), '#b9c6ff', 2.2);
    b.part('M-19,-72 C-25,-88 -10,-96 0,-92 C10,-96 25,-88 19,-72 C10,-60 -10,-60 -19,-72 Z', '#eef0ff', { edge: 4, top: 0.4 }); for (const x of [-12, 0, 12]) { b.line('M' + x + ',-68 L' + x + ',-59', '#5a4a6a', 1.4); b.at(x, -58, a.b * 0.2 + a.s * 0.4, () => { b.part('M-5,9 C-5,2 -3,0 0,0 C3,0 5,2 5,9 Z', '#d6a85a', { edge: 1.4, top: 0.4, line: 1.2 }); b.ball(0, 10, 1.8, '#6b4a34', { line: 0.8 }); }); }
    b.ball(3, -99, 11, '#434a96', { edge: 3 }); b.ball(10, -100, 4.6, PALE, { line: 1.4 }); b.ball(-1, -101, 3.8, PALE, { line: 1.4 });
    for (const k of [-1, 1]) { const d = 'M' + (3 + k * 3) + ',-108 C' + (4 + k * 8) + ',-130 ' + (8 + k * 26) + ',-136 ' + (10 + k * 34) + ',-122'; b.line(path(d), '#262a5a', 5.4); b.line(path(d), V2, 2.8); for (const q of [0.35, 0.62, 0.86]) { const x = 4 + k * 34 * q, y = -110 - 26 * sin(q * 2.6); b.line(path('M' + x + ',' + y + ' l' + k * 3 + ',-7'), V2, 1.6); } }
  } };

  // ── the Anglers: a patient fish on four feet, a lamp on its brow, a floe on its back ──
  function angler(b, a, deep) {
    const BODY = deep ? '#35568a' : '#4f7c9c', BELLY = deep ? '#8aa8c8' : '#b8d6dc', FIN = deep ? '#263c70' : '#38628a', ICE = '#bfe6ff', run = a.m, bob = a.b * 1.6 + run * abs(sin(a.ph * 0.5)) * 4, gape = a.s > 0 ? a.s : 0;
    const foot = (x, p, far) => { const q = a.ph * 0.7 + p, X = x + run * sin(q) * 13 + a.s * 5, Y = -3 - run * max(0, sin(q + 1.5)) * 9, c = far ? b.tone(FIN, -0.25) : FIN; b.limb(x, -28 - bob, X, Y - 4, far ? 13 : 15, c, 11); b.part(path('M' + (X - 8) + ',' + (Y + 2) + ' L' + (X - 5) + ',' + (Y - 8) + ' L' + (X + 6) + ',' + (Y - 7) + ' L' + (X + 17) + ',' + (Y + 2) + ' Z'), c, { edge: 2, line: 1.4 }); };
    foot(-40, 0.5, true); foot(24, PI + 0.5, true);
    b.at(-58, -58 - bob, sin(a.T * 1.7) * 0.1 - a.s * 0.2, () => { b.part('M8,-14 C-14,-24 -28,-44 -42,-46 C-36,-26 -38,-8 -46,14 C-28,14 -10,10 8,14 Z', FIN, { edge: 4 }); for (const d of ['M0,-6 C-14,-14 -24,-26 -36,-38', 'M0,2 C-14,2 -26,4 -38,8']) b.line(d, BELLY, 1.6, 0.6); });
    b.at(a.s * 6, -bob, a.s * 0.07, () => {
      b.part('M-66,-54 C-64,-92 -28,-112 14,-108 C56,-104 80,-82 80,-56 C80,-30 52,-16 4,-16 C-40,-16 -64,-28 -66,-54 Z', BODY, { edge: 10, top: 0.14 });
      b.part('M-40,-26 C-10,-34 40,-34 72,-42 C62,-22 36,-16 4,-16 C-14,-16 -28,-18 -40,-26 Z', BELLY, { edge: 4, line: 0 }); for (const [x, y, r] of [[-44, -66, 5], [-30, -84, 4], [-24, -58, 3.4], [-6, -92, 3]]) b.ball(x, y, r, b.tone(BODY, -0.26), { line: 0 });
      // the floe it carries, and what has frozen to it
      const S = deep ? [[-50, 34, -10], [-32, 54, -5], [-12, 64, 0], [8, 48, 5], [24, 30, 9]] : [[-42, 20, -6], [-24, 30, -3], [-4, 26, 2], [14, 18, 5]];
      for (const [x, h, l] of S) { const y = -96 + abs(x + 8) * 0.26; b.part(path('M' + (x - 11) + ',' + (y + 8) + ' L' + (x - 6 + l * 0.6) + ',' + (y - h * 0.62) + ' L' + (x + l) + ',' + (y - h) + ' L' + (x + 7 + l * 0.6) + ',' + (y - h * 0.54) + ' L' + (x + 12) + ',' + (y + 8) + ' Z'), ICE, { edge: 4, top: 0.5, dark: 0.3 }); b.line(path('M' + (x + 1) + ',' + (y + 4) + ' L' + (x + l) + ',' + (y - h + 5)), '#ffffff', 1.4, 0.7); }
      // the mouth: wide, patient, with ice for teeth
      b.at(48, -46, 0, () => { b.part(path('M-22,-6 C-6,' + (-10 - gape * 8) + ' 22,' + (-12 - gape * 8) + ' 34,-8 C32,' + (8 + gape * 16) + ' -2,' + (10 + gape * 18) + ' -22,-6 Z'), '#1d2550', { edge: 2 }); for (let i = 0; i < 6; i++) { const x = -13 + i * 8; b.part(path('M' + (x - 3) + ',' + (-7 - gape * 6) + ' L' + x + ',' + (2 - gape * 2) + ' L' + (x + 3) + ',' + (-8 - gape * 6) + ' Z'), '#eafaff', { edge: 1, line: 1 }); } });
      b.ball(42, -78, 12, '#f0f6e8', { edge: 3 }); b.ball(46, -77, 5.6, '#1d2550', { line: 0 }); b.ball(48, -79, 1.8, '#ffffff', { line: 0 }); b.line('M29,-88 C36,-95 48,-94 55,-87', b.tone(BODY, -0.5), 4);
      b.at(-10, -46, 0.3 + sin(a.T * 2.3) * 0.12 + a.s * 0.4, () => { b.part('M0,-8 C-12,2 -22,16 -36,20 C-26,28 -6,24 8,8 Z', FIN, { edge: 3 }); });
      // the lamp on its brow, swung forward to strike
      b.at(26, -104, a.b * 0.05 + a.s * 0.5, () => {
        const lure = (x, y, r) => { b.glow(x, y, r * 6.4, CYAN, 0.75); b.ball(x, y, r, '#e8fff8', { edge: 2, line: 1.6 }); };
        b.line('M0,4 C-2,-30 14,-54 40,-52 C50,-51 54,-44 55,-36', '#1d2550', 6); b.line('M0,4 C-2,-30 14,-54 40,-52 C50,-51 54,-44 55,-36', FIN, 3.4); lure(55, -28, deep ? 9 : 8);
        if (deep) { b.line('M14,-40 C10,-62 24,-74 36,-72', '#1d2550', 5); b.line('M14,-40 C10,-62 24,-74 36,-72', FIN, 2.6); lure(39, -70, 5.6); b.line('M4,-20 C-14,-34 -16,-50 -10,-58', '#1d2550', 5); b.line('M4,-20 C-14,-34 -16,-50 -10,-58', FIN, 2.6); lure(-9, -62, 5); }
      });
    });
    foot(-28, PI, false); foot(38, 0, false);
  }
  UNIT_ART.iceAngler = { h: 164, w: 156, fall: 'sleep', draw(b, a) { angler(b, a, false); } };
  UNIT_ART.deepAngler = { h: 186, w: 164, fall: 'sleep', draw(b, a) { angler(b, a, true); } };

  // ── the Mirror Stag: panes of ice that stand together as a stag; what they show is not always what stands in front ──
  function stag(b, a, second) {
    const LIT = '#e6f4ff', MID = '#8fb4e6', DEEP = '#4a62ae', DARK = '#2c3878', EDGE = second ? '#f4d79a' : '#ffffff', run = a.m, bob = a.b * 1.4 + run * abs(sin(a.ph)) * 4;
    const pane = (d, col, o = {}) => { const p = path(d); b.part(p, col, { edge: o.edge || 3, top: 0.3, dark: 0.32, line: 1.6 }); b.line(p, EDGE, 1, 0.55); };
    const leg = (x, p, far, back) => { const q = a.ph + p, X = x + run * sin(q) * 26 + a.s * (back ? -6 : 14), Y = -run * max(0, sin(q + 1.4)) * 18, K = [(x + X) / 2 + (back ? -9 : 5), -46 + (Y * 0.5)], c = far ? DARK : MID; pane('M' + (x - 9) + ',-88 L' + (x + 9) + ',-88 L' + (K[0] + 5) + ',' + K[1] + ' L' + (K[0] - 5) + ',' + K[1] + ' Z', c); pane('M' + (K[0] - 5) + ',' + K[1] + ' L' + (K[0] + 5) + ',' + K[1] + ' L' + (X + 3.6) + ',' + (Y - 9) + ' L' + (X - 3) + ',' + (Y - 9) + ' Z', far ? DARK : LIT); pane('M' + (X - 5) + ',' + Y + ' L' + (X - 3) + ',' + (Y - 10) + ' L' + (X + 5) + ',' + (Y - 10) + ' L' + (X + 9) + ',' + Y + ' Z', DARK); };
    const body = () => {
      leg(-34, 0.5, true, true); leg(34, PI + 0.5, true, false);
      b.at(0, -bob, a.s * 0.05, () => {
        pane('M-56,-104 L-66,-122 L-54,-128 L-46,-112 Z', LIT);
        pane('M-56,-84 L-54,-112 L-20,-124 L-14,-74 L-38,-70 Z', MID, { edge: 5 }); pane('M-20,-124 L22,-122 L18,-76 L-14,-74 Z', LIT, { edge: 6 }); pane('M22,-122 L50,-136 L58,-104 L40,-76 L18,-76 Z', MID, { edge: 5 }); pane('M-38,-70 L-14,-74 L18,-76 L40,-76 L10,-64 L-20,-63 Z', DEEP);
        b.line('M-12,-112 L6,-84 M-2,-116 L13,-92', '#ffffff', 2.6, 0.75); b.line('M30,-122 L44,-96', '#ffffff', 2, 0.6); b.line('M-46,-104 L-32,-82', '#ffffff', 1.8, 0.5);
        // the picture in its flank: somebody who stands there no longer
        b.fade(0.4, () => { b.part('M-6,-78 L-5,-94 C-8,-100 4,-100 1,-94 L3,-78 Z', DARK, { line: 0, edge: 1 }); });
        b.at(44, -120, a.b * 0.02 + a.s * 0.5 + run * 0.08, () => {
          pane('M-12,8 L-2,-44 L16,-48 L20,-16 L10,16 Z', LIT, { edge: 5 }); pane('M10,16 L20,-16 L16,-48 L22,-30 L24,-2 Z', DEEP);
          b.at(8, -48, 0, () => {
            const tree = (k, col, w) => { b.at(-2, -8, k, () => { const S = ['M0,0 L-10,-24 L-6,-50 L-18,-78', 'M-9,-22 L-28,-36 L-32,-54', 'M-7,-48 L10,-62 L12,-80', 'M-12,-64 L-30,-74'].concat(second ? ['M-18,-76 L-12,-98', 'M10,-62 L24,-68 L28,-84', 'M-28,-36 L-44,-40'] : []); for (const d of S) b.line(d, DARK, w + 3.4); for (const d of S) b.line(d, col, w); for (const d of S) b.line(d, '#ffffff', w * 0.32, 0.8); }); };
            tree(-0.42, MID, 4.4); tree(0.34, LIT, 5); b.part('M-10,-8 L-26,-16 L-20,-2 Z', MID, { edge: 2 });
            pane('M-12,4 L-8,-14 L10,-16 L18,-4 L12,12 L-4,14 Z', LIT, { edge: 4 }); pane('M18,-4 L10,-16 L40,-2 L44,8 L34,14 L12,12 Z', MID, { edge: 3 }); b.ball(12, -4, 3.8, '#1d2550', { line: 0 }); b.ball(13, -5, 1.4, CYAN, { line: 0 }); b.ball(43, 7, 3, DARK, { line: 0 });
          });
        });
      });
      leg(-46, PI, false, true); leg(42, 0, false, false);
    };
    b.glow(0, -96, 104, '#9cc4ff', 0.24);
    if (second) b.fade(0.34, () => b.at(-24 - a.s * 26, -5, 0, body, 0.97));      // the one who was here a moment ago
    body();
    for (const [x, y, p] of [[-60, -140, 0], [70, -70, 2], [24, -196, 4]]) { const q = max(0, sin(a.T * 1.3 + p)); b.fade(q, () => { b.line(path('M' + x + ',' + (y - 8 * q) + ' V' + (y + 8 * q) + ' M' + (x - 8 * q) + ',' + y + ' H' + (x + 8 * q)), '#ffffff', 1.8); }); }
  }
  UNIT_ART.mirrorStag = { h: 252, w: 150, fall: 'stop', draw(b, a) { stag(b, a, false); } };
  UNIT_ART.secondStag = { h: 272, w: 164, fall: 'stop', draw(b, a) { stag(b, a, true); } };
})();
