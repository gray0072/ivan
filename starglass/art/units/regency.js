'use strict';

// Starglass — the creatures of the Dusk Regency, drawn with the brush of art/units.js: grey cloth, ink, paper, stamped wax and
// no light at all. The only colour is the red of the seals.

(() => {
  const GREY = '#7d8290', DARK = '#4a4e5e', PALE = '#b9bcc4', SHEET = '#dcd8cb', WAX = '#b0383e', IRON = '#626877', INK = '#23253a', FACE = '#c9b9ae';
  const sin = Math.sin, PI = Math.PI;
  function wax(b, x, y, r) { b.part(new Path2D('M' + (x + r) + ',' + y + ' C' + (x + r * 1.1) + ',' + (y + r) + ' ' + (x + r * 0.2) + ',' + (y + r * 1.2) + ' ' + (x - r * 0.4) + ',' + (y + r) + ' C' + (x - r * 1.3) + ',' + (y + r * 0.7) + ' ' + (x - r * 1.1) + ',' + (y - r * 0.6) + ' ' + (x - r * 0.3) + ',' + (y - r) + ' C' + (x + r * 0.4) + ',' + (y - r * 1.2) + ' ' + (x + r) + ',' + (y - r * 0.7) + ' ' + (x + r) + ',' + y + ' Z'), WAX, { edge: r * 0.25 }); b.line(new Path2D('M' + (x - r * 0.4) + ',' + y + ' h' + r * 0.8), '#7a2230', Math.max(1.2, r * 0.2)); }
  function legs(b, a, x, y, col, w = 10, wide = 8) { const k = a.m * 13; b.joint(x - wide, y, x - wide + sin(a.ph) * k, -5, -0.08, w, col); b.joint(x + wide, y, x + wide - sin(a.ph) * k, -5, -0.08, w, col); }

  // ── 1: a running boy whose hat is a folded letter ──
  UNIT_ART.duskPage = { h: 138, w: 92, fall: 'sleep', draw(b, a) {
    const run = a.m ? 0.2 : 0.08;
    b.joint(-6, -40, -26 - sin(a.ph) * a.m * 16, -10, 0.2, 9, DARK); b.joint(4, -40, 22 + sin(a.ph) * a.m * 16, -5, -0.25, 9, DARK);
    b.at(0, -38, run, () => {
      b.part('M-10,-48 C-34,-40 -48,-24 -62,-20 C-52,-10 -32,-8 -14,-14 Z', DARK, { edge: 5 });
      b.part('M-15,-46 L13,-46 L16,2 L-17,2 Z', GREY, { edge: 5 }); b.line('M-14,-44 L12,-10', '#3b3e4c', 4);
      b.part('M-22,-14 L4,-14 L4,8 L-22,8 Z', SHEET, { edge: 3 }); b.line('M-22,-14 L-9,-2 L4,-14', '#8e8a80', 1.6); wax(b, -9, -1, 5);
      b.ball(2, -58, 12, FACE); b.flat('M8,-61 a2,2.5 0 1 0 .1,0 Z', '#23253a');
      b.part('M-42,-64 L42,-64 L30,-92 L-28,-92 Z', SHEET, { edge: 4 }); b.line('M-28,-92 L2,-74 L30,-92', '#8e8a80', 2); wax(b, 2, -75, 7);
      b.at(10, -36, 0.25 + a.s * 1.1, () => { b.limb(0, 0, 16, 4, 8, GREY); b.ball(18, 4, 5, FACE); b.part('M18,1 L58,-1 L66,3 L18,8 Z', PALE, { edge: 2 }); b.part('M16,-5 L21,-5 L21,13 L16,13 Z', IRON, { edge: 1 }); });
    });
  } };

  // ── 2: a crow with a nib for a beak and pens for a tail ──
  UNIT_ART.inkCrow = { h: 132, w: 124, fly: 40, fall: 'fold', draw(b, a) {
    const w = sin(a.T * (a.m ? 11 : 4)) * (a.m ? 0.5 : 0.22) - a.s * 0.3;
    for (const [i, r] of [[0, 0.42], [1, 0.12], [2, -0.18]]) b.at(-24, -40, r, () => { b.part('M0,-3 C-24,-14 -46,-12 -70,0 C-46,10 -24,8 0,4 Z', i === 1 ? PALE : GREY, { edge: 3 }); b.line('M0,0 L-78,0', INK, 1.8); });
    b.at(-8, -52, -0.55 + w, () => b.part('M10,8 C-2,-30 -18,-58 -50,-76 C-48,-62 -52,-58 -62,-60 C-56,-46 -60,-42 -68,-42 C-56,-24 -34,-2 -4,16 Z', '#2f3148', { edge: 6 }));
    b.part('M-34,-42 C-26,-64 8,-70 28,-60 C40,-50 30,-28 6,-24 C-14,-22 -28,-28 -34,-42 Z', INK, { edge: 6, top: 0.16 });
    b.at(0, -50, -0.2 - w, () => b.part('M12,2 C6,-34 0,-58 -20,-86 C-24,-70 -32,-70 -38,-76 C-38,-60 -44,-58 -52,-62 C-46,-36 -32,-8 -8,12 Z', '#3b3e58', { edge: 6 }));
    b.ball(32, -62, 14, INK, { top: 0.16 }); b.part('M40,-70 C54,-72 72,-62 84,-50 C68,-50 52,-50 41,-56 Z', PALE, { edge: 3 }); b.line('M58,-60 L82,-51', INK, 1.8); b.ball(58, -61, 2.4, INK, { line: 0 }); b.ball(35, -66, 3.4, SHEET, { line: 0 });
    const d = a.T * 0.6 % 1; b.fade(1 - d, () => b.flat(new Path2D('M82,' + (-46 + d * 30) + ' q5,8 0,11 q-5,-3 0,-11 Z'), INK)); b.line('M0,-26 L-4,-12 L4,-10 M-4,-12 L-10,-9 M12,-27 L10,-13 L18,-11 M10,-13 L4,-10', '#4b4e60', 3);
  } };

  // ── 3: a stooped man with a stamp as large as himself ──
  UNIT_ART.sealbearer = { h: 190, w: 108, fall: 'sleep', draw(b, a) {
    const r = -0.42 + a.s * 1.5 + a.b * 0.02;
    legs(b, a, 0, -36, DARK, 14, 12);
    b.part('M-34,-86 C-46,-60 -42,-34 -34,-24 L30,-24 C36,-50 32,-78 18,-94 C0,-106 -24,-102 -34,-86 Z', GREY, { edge: 8 });
    b.part('M-12,-72 L26,-72 L28,-26 L-12,-26 Z', '#8d6a5a', { edge: 5 }); wax(b, 8, -52, 8);
    b.ball(20, -100, 14, FACE); b.part('M4,-104 C4,-122 34,-124 36,-104 L42,-100 L4,-98 Z', DARK, { edge: 3 }); b.part('M14,-94 C20,-86 32,-86 35,-94 C28,-92 20,-92 14,-94 Z', PALE, { edge: 1.5 });
    b.at(6, -78, r, () => { b.limb(0, 26, 0, -40, 8, '#7a5a48'); b.part('M-10,-34 L10,-34 L7,-50 L-7,-50 Z', '#7a5a48', { edge: 3 });
      b.at(5, -84, 0, () => b.ball(0, 0, 38, IRON, { edge: 7 })); b.ball(-3, -84, 35, WAX, { edge: 7, top: 0.14 }); b.ring(-3, -84, 26, '#7a2230', 2.4); b.line('M-3,-100 V-84 L9,-76 M-3,-106 V-103 M-3,-65 V-62 M-25,-84 H-22 M16,-84 H19', '#7a2230', 4); });
    b.joint(-16, -84, 6, -58, -0.3, 13, GREY); b.joint(12, -84, 14, -96, 0.5, 12, GREY); b.ball(6, -58, 7, FACE);
  } };

  // ── 4: a high collar with nobody seen in it, a very long blade ──
  UNIT_ART.shadowFencer = { h: 188, w: 122, fall: 'fold', draw(b, a) {
    const l = a.s * 18, w = (i) => sin(a.T * 2.2 + i) * 6;
    b.fade(0.55, () => b.flat(new Path2D('M-14,-96 C-44,-70 -56,-40 ' + (-92 + w(0)) + ',-26 C-66,-24 -60,-16 ' + (-84 + w(1)) + ',-4 C-54,-10 -34,-12 -12,-34 Z'), '#2c2e48'));
    b.joint(-6, -72, -26 + sin(a.ph) * a.m * 14, -4, 0.06, 9, INK); b.joint(4, -72, 26 + l - sin(a.ph) * a.m * 14, -4, -0.18, 9, INK);
    b.part(new Path2D('M-14,-136 C-22,-104 -24,-78 -40,-40 L' + (-50 + w(2)) + ',-16 L-22,-36 L-12,-22 L0,-44 L14,-34 C18,-70 16,-108 12,-136 Z'), DARK, { edge: 7 });
    b.line('M2,-132 L0,-50', PALE, 2); wax(b, 3, -112, 5);
    b.part('M-20,-132 L-26,-170 C-12,-158 10,-158 22,-172 L18,-132 C6,-126 -8,-126 -20,-132 Z', GREY, { edge: 5 }); b.part('M-14,-150 C-6,-146 8,-146 14,-152 L12,-140 C4,-136 -6,-136 -13,-140 Z', '#11121f', { edge: 0, line: 0 }); b.ball(8, -147, 2.2, SHEET, { line: 0 });
    b.part('M-34,-164 C-14,-172 12,-172 30,-166 L12,-170 C10,-190 -14,-190 -16,-170 Z', INK, { edge: 3 }); b.part('M-14,-178 C-30,-196 -48,-190 -54,-176 C-42,-182 -30,-178 -16,-170 Z', PALE, { edge: 3 });
    b.at(8 + l * 0.4, -118, -0.06 + a.s * 0.12 - (a.s < 0 ? a.s : 0), () => { b.limb(0, 0, 26 + l, 0, 9, DARK); b.at(28 + l, 0, 0, () => { b.part('M4,-1.8 L104,-0.4 L4,2.2 Z', '#dfe3ea', { edge: 1, line: 1.6 }); b.ring(4, 0, 9, PALE, 3); b.ball(-2, 0, 5.5, INK); }); });
    b.joint(-12, -122, -34, -100, 0.4, 9, DARK);
  } };

  // ── 5: a clerk who carries his desk and trails his list ──
  UNIT_ART.greyAuditor = { h: 176, w: 126, fall: 'sleep', draw(b, a) {
    legs(b, a, -8, -34, DARK, 10, 7);
    b.part('M-28,-110 C-38,-70 -36,-34 -30,-18 L16,-18 C18,-50 14,-90 6,-112 Z', GREY, { edge: 7 }); b.line('M-4,-104 L-6,-20', '#5a5e6c', 2);
    const w = (i) => sin(a.T * 1.6 + i) * 4;
    b.part(new Path2D('M62,-80 C80,-72 78,-50 ' + (66 + w(0)) + ',-38 C' + (54 + w(1)) + ',-24 68,-10 86,-8 L84,0 C56,-2 42,-20 ' + (52 + w(0)) + ',-40 C62,-54 62,-64 50,-72 Z'), SHEET, { edge: 4 }); for (let i = 0; i < 4; i++) b.line(new Path2D('M' + (54 + i * 2) + ',' + (-34 + i * 7) + ' h9'), '#9a968a', 1.5);
    b.part('M4,-86 L70,-94 L72,-82 L6,-70 Z', '#6a5648', { edge: 4 }); b.line('M8,-74 L-22,-104', '#54443a', 4);
    b.at(40, -88, -0.12, () => { b.part('M-20,-4 L20,-4 L20,-34 L-20,-34 Z', '#54443a', { edge: 3 }); b.flat('M-15,-8 L15,-8 L15,-30 L-15,-30 Z', '#dcd8cb'); for (let i = 0; i < 3; i++) { b.line(new Path2D('M-15,' + (-13 - i * 6) + ' h30'), '#54443a', 1.4); for (let j = 0; j < 3; j++) b.ball(-10 + j * 6 + (a.q > 0.4 && i === 1 ? 8 : i * 3), -13 - i * 6, 2.8, i === 1 ? WAX : INK, { line: 0 }); } });
    b.ball(-4, -128, 15, FACE); b.part('M-20,-128 C-22,-148 8,-150 12,-134 C2,-138 -8,-136 -10,-122 Z', PALE, { edge: 3 }); b.ring(6, -127, 6.5, IRON, 2); b.flat('M6,-133 a6,6 0 1 0 .1,0 Z', '#e6ecf2', 0.8); b.part('M-10,-114 L12,-112 L8,-102 L-10,-104 Z', SHEET, { edge: 2 });
    b.at(-16, -138, -0.34 + a.b * 0.03 + a.q * 0.3, () => { b.part('M0,8 C-16,-10 -18,-40 -4,-62 C12,-44 12,-14 2,8 Z', PALE, { edge: 4 }); b.line('M0,14 C0,-10 -2,-34 -4,-58', '#5a5e6c', 1.8); });
    b.joint(-14, -98, 18, -84, -0.3, 11, GREY); b.ball(20, -86, 5.5, FACE); b.joint(0, -100, 32 + a.q * 14, -108 - a.q * 8, -0.35, 10, GREY); b.ball(33 + a.q * 14, -109 - a.q * 8, 5.5, FACE);
  } };

  // ── 6: heavy plates and a dark sun behind the shoulders ──
  UNIT_ART.eclipseKnight = { h: 212, w: 126, fall: 'stop', draw(b, a) {
    b.at(-6, -140, a.T * 0.12, () => { const p = new Path2D(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 54 : i % 4 ? 66 : 76, g = i / 24 * 2 * PI; p.lineTo(Math.cos(g) * r, sin(g) * r); } p.closePath(); b.part(p, PALE, { edge: 4 }); b.ball(0, 0, 46, '#14152a', { edge: 6, top: 0.1 }); });
    const k = a.m * 11; b.limb(-15, -62, -18 + sin(a.ph) * k, -10, 21, IRON, 18); b.limb(15, -62, 20 - sin(a.ph) * k, -10, 21, IRON, 18); for (const x of [-18 + sin(a.ph) * k, 20 - sin(a.ph) * k]) b.part(new Path2D('M' + (x - 11) + ',-12 h22 l8,12 h-31 Z'), DARK, { edge: 3 });
    b.part('M-34,-136 C-42,-104 -30,-74 -28,-56 L28,-56 C32,-78 40,-104 32,-136 C14,-146 -16,-146 -34,-136 Z', IRON, { edge: 9, top: 0.14 }); b.line('M0,-138 L0,-60 M-32,-98 C-10,-88 12,-88 34,-98', '#3b3f50', 2.6); b.part('M-30,-62 L30,-62 L34,-40 L12,-48 L0,-36 L-12,-48 L-34,-40 Z', DARK, { edge: 4 }); wax(b, 0, -114, 9);
    b.part('M-16,-142 C-20,-170 -10,-182 2,-182 C16,-182 24,-168 20,-142 C8,-136 -6,-136 -16,-142 Z', '#7a8092', { edge: 6, top: 0.15 }); b.part('M-2,-164 L22,-166 L22,-158 L-2,-157 Z', '#11121f', { edge: 0, line: 0 }); b.part('M-10,-180 L2,-206 L14,-180 Z', DARK, { edge: 3 });
    b.ball(-34, -132, 17, '#7a8092', { edge: 5 }); b.ball(34, -132, 17, '#7a8092', { edge: 5 });
    b.at(36, -124, 0.12 + a.s * 1.25 + a.b * 0.02, () => { b.limb(0, 0, 14, 34, 15, IRON); b.at(16, 38, 0.1, () => { b.limb(0, 14, 0, -8, 6, '#3a3440'); b.part('M-13,-8 L13,-8 L13,-14 L-13,-14 Z', PALE, { edge: 2 }); b.part('M-8,-14 L-10,-84 L0,-104 L10,-84 L8,-14 Z', '#a4a9b8', { edge: 4 }); b.line('M0,-20 L0,-90', '#4a4e5e', 2.4); }); b.ball(16, 38, 9, DARK); });
    b.limb(-36, -122, -44, -88, 15, IRON); b.part('M-54,-124 C-22,-112 -20,-58 -56,-42 C-86,-54 -92,-104 -54,-124 C-72,-102 -70,-66 -56,-56 C-40,-66 -38,-102 -54,-124 Z', DARK, { edge: 5, top: 0.2 });
  } };

  // ── 7: a clock hand that walks (two hexes long; its middle is drawn at 0) ──
  UNIT_ART.haltedColossus = { h: 288, w: 208, fall: 'stop', draw(b, a) {
    const k = a.m * 8, STONE = '#6c7284', lean = a.s * 0.42;
    b.part(new Path2D('M-84,0 L' + (-78 + sin(a.ph) * k) + ',-34 C-74,-78 -50,-96 -26,-96 L-14,-60 C-34,-54 -40,-36 -36,0 Z'), STONE, { edge: 10 }); b.part(new Path2D('M88,0 L' + (82 - sin(a.ph) * k) + ',-34 C78,-78 52,-96 28,-96 L16,-60 C36,-54 42,-36 40,0 Z'), STONE, { edge: 10 });
    for (const x of [-60, 64]) b.part(new Path2D('M' + (x - 30) + ',-14 h58 l4,14 h-66 Z'), DARK, { edge: 4 });
    b.at(0, -84, lean + a.b * 0.008, () => {
      b.part('M-46,14 C-52,-30 -30,-48 0,-48 C30,-48 52,-30 46,14 C20,26 -20,26 -46,14 Z', IRON, { edge: 9, top: 0.14 });
      // the hand itself: a shaft, a ring one can see through, a long point
      b.part('M-8,-40 L8,-40 L10,-72 L-10,-72 Z', '#838a9c', { edge: 4 });
      b.part('M0,-68 A34,32 0 0 1 0,-132 A34,32 0 0 1 0,-68 Z M0,-81 A20,19 0 0 0 0,-119 A20,19 0 0 0 0,-81 Z', '#838a9c', { edge: 6, top: 0.2 });
      b.part('M-8,-128 L-30,-142 C-14,-150 -6,-166 0,-204 C6,-166 14,-150 30,-142 L8,-128 Z', '#838a9c', { edge: 6, top: 0.2 }); b.line('M0,-134 L0,-184', '#4a4e5e', 2.4);
      b.ball(0, -8, 24, '#8b92a4', { edge: 5 }); b.ring(0, -8, 15, DARK, 4); wax(b, 0, -8, 11);
      b.joint(-42, -22, -86, 34 + a.b, 0.22, 24, STONE); b.ball(-88, 40, 17, DARK, { edge: 5 });
      b.at(42, -22, -a.s * 1.3, () => { b.joint(0, 0, 46, 50, -0.22, 24, STONE); b.ball(48, 56, 18, DARK, { edge: 5 }); });
    });
    for (const [x, y, h] of [[-42, -84, 22], [-28, -72, 16], [30, -74, 20], [46, -84, 14]]) b.fade(0.85, () => b.part(new Path2D('M' + (x - 5) + ',' + y + ' L' + (x + 5) + ',' + y + ' L' + x + ',' + (y + h) + ' Z'), '#c4dcea', { edge: 1.5, line: 1 }));
  } };
})();
