'use strict';

// Starglass — the picture of the player's castle: the ice plateau of Vesper Height under the stopped wheel of the sky. Each site
// is a small painted building that appears when it is built, grows with its steps and lights its windows. Our own drawing, all
// in code, in a space of 1000 × 604. Used by ui/castle.js and the title (ui/start.js).
//   CastleScene.draw(ctx, w, h, built, { phase, free: [ids that can be built], fresh: { id, t 0…1 } })
//   CastleScene.at(x, y, w, h) → site | null · CastleScene.SITES: site → { x, y, r, ids: its buildings, first step to last }

const CastleScene = (() => {
  const SITES = {
    lamp: { x: 505, y: 236, r: 46, ids: ['lamp'] }, home6: { x: 152, y: 306, r: 50, ids: ['home6', 'home6b'] }, home7: { x: 868, y: 268, r: 60, ids: ['home7', 'home7b'] },
    tower: { x: 664, y: 306, r: 50, ids: ['tower1', 'tower2', 'tower3', 'tower4'] }, hall: { x: 498, y: 330, r: 74, ids: ['hall1', 'hall2', 'hall3', 'hall4'] }, home2: { x: 300, y: 318, r: 46, ids: ['home2', 'home2b'] },
    dial: { x: 772, y: 336, r: 40, ids: ['dial'] }, home4: { x: 864, y: 398, r: 52, ids: ['home4', 'home4b'] }, forge: { x: 212, y: 404, r: 46, ids: ['forge'] }, lens: { x: 634, y: 410, r: 44, ids: ['lens'] },
    tavern: { x: 356, y: 420, r: 46, ids: ['tavern'] }, market: { x: 484, y: 432, r: 46, ids: ['market'] }, home3: { x: 742, y: 446, r: 48, ids: ['home3', 'home3b'] }, home1: { x: 118, y: 450, r: 48, ids: ['home1', 'home1b'] },
    home5: { x: 912, y: 480, r: 46, ids: ['home5', 'home5b'] }, well: { x: 598, y: 482, r: 32, ids: ['well'] }, wall: { x: 330, y: 512, r: 40, ids: ['wall1', 'wall2', 'wall3'] }
  };
  const SKY = { dawn: ['#28305e', '#6b5e96', '#e3a38a', '#ffd9a0'], noon: ['#2c4372', '#5b84ad', '#a9cbd8', '#f3e6c4'], eclipse: ['#141432', '#2c2a58', '#574a80', '#8d6f8e'], dusk: ['#1b2148', '#3c3f76', '#7e6a95', '#d9a083'] };
  let c = null, lit = 1;

  const rnd = (i, s = 0) => hash2(i, s, 91);
  const path = (p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
  const poly = (p, fill) => { c.fillStyle = fill; path(p); c.closePath(); c.fill(); };
  const line = (p, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; path(p); c.stroke(); };
  const disc = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  function glow(x, y, r, a = 0.6, col = '255,190,96') { a *= lit; if (a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const warm = () => 'rgb(' + [Math.round(60 + 195 * lit), Math.round(58 + 146 * lit), Math.round(90 + 26 * lit)].join(',') + ')';
  // a house: a wall lit from the right, a crooked roof with snow on its left side
  function wall(x, y, w, h, col, dark) { poly([[x, y], [x + 2, y - h], [x + w - 1, y - h - 2], [x + w, y]], dark); poly([[x + w * 0.34, y], [x + w * 0.34, y - h - 0.6], [x + w - 1, y - h - 2], [x + w, y]], col); }
  function roof(x, y, w, h, col, lean = 0) {
    const t = x + w / 2 + lean;
    poly([[x - 6, y + 2], [t, y - h], [x + w + 6, y]], col);
    poly([[x - 6, y + 2], [t, y - h], [t + 3, y - h + 5], [x + w * 0.42, y - h * 0.3], [x + w * 0.2, y - h * 0.16], [x + 4, y + 3]], '#dfe6f6');
    line([[t, y - h], [x + w + 6, y]], 'rgba(255,232,200,.8)', 2.4);
  }
  function win(x, y, w, h) { glow(x + w / 2, y + h / 2, w * 2.6, 0.5); c.fillStyle = warm(); c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w * 0.4); c.quadraticCurveTo(x + w / 2, y - w * 0.35, x + w, y + w * 0.4); c.lineTo(x + w, y + h); c.fill(); line([[x + w / 2, y], [x + w / 2, y + h]], 'rgba(58,40,60,.7)', 1.2); }
  function post(x, y, h = 26) { line([[x, y], [x, y - h]], '#5d4a58', 2.4); line([[x, y - h], [x + 7, y - h - 3], [x + 9, y - h + 2]], '#5d4a58', 2); glow(x + 9, y - h + 7, 30, 0.7); poly([[x + 6, y - h + 12], [x + 7, y - h + 3], [x + 11, y - h + 3], [x + 12, y - h + 12]], warm()); }
  const foot = (x, y, w) => disc(x, y, w, w * 0.2, 'rgba(38,38,84,.36)');

  // each: (x, y, step), step from 1
  const DRAW = {
    lamp(x, y) {
      foot(x, y, 34); poly([[x - 24, y], [x - 9, y - 118], [x + 9, y - 118], [x + 24, y]], '#5c5578'); poly([[x + 2, y], [x + 1, y - 118], [x + 9, y - 118], [x + 24, y]], '#8f7f93');
      for (const k of [30, 62, 92]) line([[x - 21 + k * 0.12, y - k], [x + 21 - k * 0.12, y - k - 1]], '#b98d4f', 2.4);
      glow(x, y - 142, 170, 0.8); poly([[x - 15, y - 120], [x - 20, y - 156], [x + 20, y - 156], [x + 15, y - 120]], warm()); for (const d of [-10, 0, 10]) line([[x + d * 0.8, y - 120], [x + d * 1.2, y - 156]], '#7a5a3c', 1.6); roof(x - 20, y - 156, 40, 24, '#7c5a4e');
    },
    home6(x, y, s) {               // a frame tower with weights on ropes
      foot(x, y, 44); const h = s > 1 ? 132 : 108; for (const d of [-1, 1]) line([[x + d * 32, y], [x + d * 13, y - h]], '#6a5160', 6); for (const k of [0.3, 0.62]) line([[x - 32 + 19 * k, y - h * k], [x + 32 - 19 * k, y - h * k]], '#87695f', 4);
      wall(x - 22, y - h + 4, 44, 26, '#a98a7c', '#6b566c'); win(x - 6, y - h - 16, 12, 14); roof(x - 22, y - h - 22, 44, 24, '#7a4d52');
      line([[x, y - h + 4], [x + 9, y - 34]], '#c9a366', 2.4); disc(x + 9, y - 26, 13, 13, '#8a6238'); disc(x + 11, y - 28, 9, 9, '#e0b065'); if (s > 1) { line([[x - 4, y - h + 4], [x - 15, y - 46]], '#c9a366', 2); disc(x - 16, y - 40, 8, 8, '#e0b065'); }
    },
    home7(x, y, s) {               // a mast where a whale of the sky is moored
      foot(x, y, 34); line([[x, y], [x - 4, y - 128]], '#66506a', 8); line([[x + 2, y], [x - 2, y - 128]], '#a4826e', 3); poly([[x - 46, y - 92], [x + 34, y - 95], [x + 30, y - 86], [x - 40, y - 83]], '#8d6c66'); line([[x - 44, y - 94], [x + 32, y - 97]], '#e6ecf8', 3); post(x + 24, y - 94, 20);
      const bx = x - 24, by = y - 168; line([[x - 5, y - 124], [bx + 14, by + 18]], '#cdb793', 1.6); line([[x - 38, y - 92], [bx - 30, by + 12]], '#cdb793', 1.6); poly([[bx - 46, by - 6], [bx - 84, by - 24], [bx - 76, by - 2], [bx - 88, by + 14], [bx - 44, by + 8]], '#6d87b6'); disc(bx, by, 58, 23, '#5d76a8'); disc(bx + 4, by - 5, 52, 17, '#8fabd0'); for (let i = 0; i < 5; i++) disc(bx - 26 + i * 15, by + 3, 3.2, 4, warm()); disc(bx + 44, by - 3, 2, 2.4, '#1f2348');
      if (s > 1) ['#8ff0cf', '#a7c8ff', '#e2b3ff'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - 50, by - 26 - i * 8); c.bezierCurveTo(bx - 20, by - 44 - i * 8, bx + 14, by - 20 - i * 9, bx + 52, by - 38 - i * 8); c.stroke(); });
    },
    tower(x, y, s) {
      foot(x, y, 36); let b = y;
      for (let i = 0; i < s; i++) { const w = 46 - i * 7; wall(x - w / 2, b, w, 40, i % 2 ? '#8c93bd' : '#a99bb8', '#555585'); win(x - 5 + (i % 2 ? 6 : -4), b - 30, 10, 16); line([[x - w / 2 - 3, b - 40], [x + w / 2 + 3, b - 42]], '#e6ecf8', 4); b -= 40; }
      if (s > 3) { c.fillStyle = '#4d6a9c'; c.beginPath(); c.arc(x, b - 1, 17, Math.PI, 0); c.fill(); line([[x + 2, b - 12], [x + 20, b - 27]], '#d9ab62', 5); } else roof(x - 23 + s * 3, b, 46 - s * 6, 30, '#50618f', 3);
    },
    hall(x, y, s) {
      foot(x, y, 88);
      if (s > 1) { wall(x - 82, y - 2, 52, 44, '#b69a98', '#6d5b7c'); roof(x - 82, y - 46, 52, 28, '#6c4c62'); win(x - 70, y - 32, 11, 18); win(x - 50, y - 32, 11, 18); }
      if (s > 2) { wall(x + 34, y - 2, 54, 54, '#b69a98', '#6d5b7c'); roof(x + 34, y - 56, 54, 32, '#6c4c62', 4); win(x + 46, y - 42, 11, 18); win(x + 66, y - 42, 11, 18); }
      const h = 56 + s * 13; wall(x - 40, y, 84, h, '#d2b3a2', '#80688a'); roof(x - 40, y - h, 84, 42 + s * 5, '#8b5560', -4);
      for (const d of [-28, -6, 16]) win(x + d, y - h + 18, 14, 24);
      poly([[x - 9, y], [x - 9, y - 22], [x + 1, y - 30], [x + 11, y - 22], [x + 11, y]], '#5b3f48'); disc(x + 7, y - 11, 1.6, 1.6, '#e7b75f');
      if (s > 2) { disc(x - 1, y - h - 14, 13, 13, '#5a4a66'); disc(x - 1, y - h - 14, 10, 10, warm()); line([[x + 5, y - h - 11], [x - 1, y - h - 14], [x - 1, y - h - 21]], '#3c2c40', 2); }
      if (s > 3) for (let i = -3; i <= 3; i++) line([[x - 1 + i * 7, y - h - 72 + Math.abs(i) * 5], [x - 1 + i * 11, y - h - 90 + Math.abs(i) * 7]], '#ffd58a', 3);
    },
    home2(x, y, s) {               // a loft on stilts, kites on strings
      foot(x, y, 40); for (const d of [-22, 0, 22]) line([[x + d, y], [x + d, y - 28]], '#6a5160', 4); wall(x - 30, y - 24, 62, 36, '#c4a182', '#7b6070'); roof(x - 30, y - 60, 62, 30, '#5f6f86', 6); win(x - 18, y - 52, 12, 18); win(x + 10, y - 52, 12, 18);
      for (let i = 0; i < (s > 1 ? 4 : 2); i++) { const kx = x - 44 + i * 30, ky = y - 118 - (i % 2) * 22; line([[x + 6, y - 88], [kx, ky]], 'rgba(255,240,214,.6)', 1); poly([[kx, ky - 13], [kx + 11, ky], [kx, ky + 13], [kx - 11, ky]], i % 2 ? '#f2d9a4' : '#eef2ff'); poly([[kx, ky - 13], [kx + 11, ky], [kx, ky + 13]], i % 2 ? '#d99a62' : '#b3c1e6'); }
    },
    dial(x, y) { foot(x, y, 30); poly([[x - 16, y], [x - 9, y - 26], [x + 9, y - 26], [x + 16, y]], '#8b86ab'); c.save(); c.translate(x, y - 50); c.rotate(-0.4); for (const [col, w] of [['#8a6238', 8], ['#e9bd72', 4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, 30, 21, 0, 0, 7); c.stroke(); } for (let i = 0; i < 12; i++) disc(Math.cos(i * 0.524) * 30, Math.sin(i * 0.524) * 21, 1.8, 1.8, '#fff0cc'); c.restore(); line([[x - 12, y - 34], [x + 15, y - 68]], '#f3e9d6', 3); glow(x, y - 50, 44, 0.4, '160,190,255'); },
    home4(x, y, s) {               // an open dome with its glass
      foot(x, y, 46); const r = s > 1 ? 40 : 32; wall(x - r, y, r * 2, 28, '#a8a3c4', '#5f5c8c'); win(x - 16, y - 23, 11, 16); win(x + 8, y - 23, 11, 16);
      c.fillStyle = '#50699a'; c.beginPath(); c.arc(x, y - 27, r, Math.PI, 0); c.fill(); c.fillStyle = '#86a6cb'; c.beginPath(); c.arc(x, y - 27, r, -1.1, 0); c.lineTo(x, y - 27); c.fill(); poly([[x - 3, y - 27], [x - 9, y - 27 - r], [x + 9, y - 28 - r], [x + 9, y - 27]], '#1f2348');
      line([[x + 1, y - 40], [x + 20, y - 56 - r]], '#8a6238', 11); line([[x + 1, y - 41], [x + 20, y - 57 - r]], '#ecbf74', 6); line([[x - r, y - 28], [x + r, y - 29]], '#e6ecf8', 3);
    },
    forge(x, y) {
      foot(x, y, 42); wall(x + 18, y, 16, 74, '#8f7280', '#57486a'); glow(x + 26, y - 82, 34, 0.55, '255,150,80'); for (let i = 0; i < 3; i++) disc(x + 30 + i * 9, y - 88 - i * 15, 8 + i * 4, 6 + i * 3, 'rgba(206,204,226,' + (0.34 - i * 0.08) + ')'); wall(x - 34, y, 58, 36, '#a07a70', '#5d4a62'); roof(x - 34, y - 36, 58, 24, '#5b4458', -5);
      glow(x - 8, y - 12, 46, 0.8, '255,146,74'); poly([[x - 18, y], [x - 18, y - 18], [x - 8, y - 25], [x + 2, y - 18], [x + 2, y]], warm()); line([[x - 48, y], [x - 48, y - 34], [x - 34, y - 34]], '#6a5160', 3); poly([[x - 49, y - 14], [x - 46, y - 28], [x - 38, y - 28], [x - 35, y - 14]], '#d9a659');
    },
    lens(x, y) { foot(x, y, 40); wall(x - 34, y, 68, 44, '#9fb1c9', '#58628f'); roof(x - 34, y - 44, 68, 20, '#64557c'); disc(x + 2, y - 24, 20, 20, '#8a6238'); glow(x + 2, y - 24, 58, 0.7, '170,225,230'); disc(x + 2, y - 24, 16, 16, '#a9e2e0'); disc(x - 3, y - 29, 6, 5, '#f2fffb'); },
    tavern(x, y) {                 // a crooked house with a kettle for a chimney
      foot(x, y, 42); line([[x + 24, y - 64], [x + 24, y - 44]], '#74464a', 6); poly([[x - 36, y], [x - 40, y - 34], [x + 34, y - 40], [x + 38, y]], '#c0906c'); poly([[x - 36, y], [x - 40, y - 34], [x - 12, y - 36], [x - 10, y]], '#7d5b62'); roof(x - 38, y - 36, 72, 32, '#74464a', -8); win(x - 4, y - 28, 13, 17); win(x + 16, y - 28, 13, 17); poly([[x - 28, y], [x - 28, y - 22], [x - 16, y - 22], [x - 16, y]], '#4d3440');
      line([[x + 34, y - 72], [x + 44, y - 80]], '#b7744c', 4); disc(x + 24, y - 70, 12, 10, '#b7744c'); disc(x + 26, y - 73, 8, 5, '#e6a673'); for (let i = 0; i < 3; i++) disc(x + 48 + i * 5, y - 88 - i * 12, 5 + i * 3, 4 + i * 2, 'rgba(236,232,246,' + (0.4 - i * 0.1) + ')');
    },
    market(x, y) { foot(x, y, 46); for (let i = 0; i < 3; i++) { const a = x - 42 + i * 29, b = y - i * 3; poly([[a, b], [a, b - 13], [a + 25, b - 14], [a + 25, b]], '#8a6660'); for (const d of [1, 24]) line([[a + d, b - 12], [a + d, b - 34]], '#5d4a58', 2); poly([[a - 4, b - 26], [a + 3, b - 41], [a + 23, b - 42], [a + 30, b - 27]], ['#d97f56', '#e3b25d', '#6fa59c'][i]); poly([[a + 5, b - 26], [a + 9, b - 41], [a + 16, b - 41], [a + 16, b - 26]], '#f3e9d6'); for (let k = 0; k < 4; k++) disc(a + 5 + k * 5, b - 16, 2.8, 2.6, ['#f0c897', '#9fe0dc', '#d97f56', '#fff0c0'][(k + i) % 4]); glow(a + 13, b - 22, 26, 0.5); } },
    home3(x, y, s) { foot(x, y, 44); wall(x - 38, y, 76, 42, s > 1 ? '#c99d62' : '#a8897c', '#69546c'); roof(x - 38, y - 42, 76, 26, '#4f5672', 5); win(x - 28, y - 32, 12, 16); poly([[x - 6, y], [x - 6, y - 26], [x + 22, y - 27], [x + 22, y]], '#4d3a4c'); glow(x + 8, y - 12, 30, 0.5); line([[x + 38, y - 24], [x + 54, y - 24]], '#c98f4c', 5); c.strokeStyle = '#e0ab62'; c.lineWidth = 5; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(x + 62, y - 24 + d * 9, 8, 8, 0, 0, 7); c.stroke(); } },
    home1(x, y, s) { foot(x, y, 44); wall(x - 18, y - 6, 44, 28, '#b8927e', '#6f5670'); roof(x - 18, y - 34, 44, 22, '#5d5478'); win(x - 4, y - 28, 11, 15); for (let i = 0; i < 3 + s; i++) post(x - 42 + i * 20, y + 2 + (i % 2) * 5, 26 + (i % 3) * 6); },
    home5(x, y, s) { disc(x, y - 4, 48, 16, '#8ea4cd'); disc(x + 2, y - 5, 42, 12, '#3f7f98'); glow(x, y - 8, 62, 0.6, '130,232,222'); disc(x + 6, y - 7, 28, 6, '#8fe6dd'); for (let i = 0; i < (s > 1 ? 9 : 6); i++) { const a = x - 40 + i * (s > 1 ? 10 : 15), h = 26 + rnd(i, 5) * 26; poly([[a - 3, y - 4], [a + rnd(i) * 6 - 2, y - 4 - h], [a + 4, y - 4]], i % 2 ? '#c5f4ee' : '#7cc4cd'); } },
    well(x, y) { foot(x, y, 26); disc(x, y - 6, 24, 10, '#c8d8f0'); disc(x, y - 7, 17, 6.5, '#262a6a'); glow(x, y - 12, 44, 0.7, '120,150,255'); for (const d of [-1, 1]) line([[x + d * 20, y - 6], [x + d * 17, y - 40]], '#6a5160', 3.4); roof(x - 20, y - 38, 40, 16, '#5d5478'); },
    wall(x, y, s) {                // the rim of the plateau with a gate in the middle
      const col = ['#e2e9f7', '#a7a5c4', '#a9d6de'][s - 1], dark = ['#a9b6da', '#6d6b98', '#5a7fa8'][s - 1], h = 18 + s * 7, Y = (X) => 524 + Math.sin(X / 160) * 8;
      for (const [a, e] of [[20, 455], [525, 980]]) { const p = []; for (let X = a; X <= e; X += 15) p.push([X, Y(X) - h - (s === 1 ? rnd(X) * 6 : (X / 5) % 2 ? 6 : 0)]); poly([...p, [e, Y(e) + 4], [a, Y(a) + 4]], dark); line(p, col, 6 + s); }
      for (const X of s > 1 ? [60, 250, 440, 540, 740, 940] : [440, 540]) { const w = 26 + s * 3, t = h + 20 + s * 5; wall(X - w / 2, Y(X) + 5, w, t, s > 2 ? '#b9e2e6' : '#bab3cc', dark); line([[X - w / 2 - 3, Y(X) + 5 - t], [X + w / 2 + 3, Y(X) + 3 - t]], '#eef3fd', 5); win(X - 4, Y(X) - t + 14, 9, 13); }
      const g = Y(490) - h; line([[453, g - 6], [490, g - 20], [527, g - 6]], '#8a6c62', 7); glow(490, g - 4, 40, 0.6); disc(490, g - 4, 5, 6, warm());
    }
  };

  function ground(phase, v) {
    const S = SKY[phase] || SKY.dusk, g = c.createLinearGradient(0, 0, 0, 380);
    S.forEach((col, i) => g.addColorStop([0, 0.45, 0.82, 1][i], col)); c.fillStyle = g; c.fillRect(-400, -300, 1800, 1000);
    for (let i = 0; i < 90; i++) { const r = 0.7 + rnd(i, 3); disc(-300 + rnd(i, 1) * 1600, rnd(i, 2) * 260 - 110, r, r, 'rgba(255,246,222,' + (0.25 + rnd(i, 4) * 0.55) + ')'); }
    // the stopped wheel of the sky: arcs with teeth and one hand
    c.save(); c.translate(690, 250); c.strokeStyle = 'rgba(255,226,170,.20)';
    for (const [r, w] of [[330, 7], [306, 2], [236, 3], [228, 1.4]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); }
    for (let i = 0; i <= 48; i++) { const a = Math.PI * (1.03 + 0.94 * i / 48), r = i % 4 ? 338 : 346; line([[Math.cos(a) * 330, Math.sin(a) * 330], [Math.cos(a) * r, Math.sin(a) * r]], 'rgba(255,226,170,.22)', i % 4 ? 2 : 4); }
    line([[0, 0], [Math.cos(3.98) * 300, Math.sin(3.98) * 300]], 'rgba(255,226,170,.16)', 6); c.restore();
    // far ridges
    for (const [y, amp, col, s] of [[268, 62, '#6e6a9c', 1], [300, 46, '#565a90', 2]]) { const p = [[-400, 700]]; for (let x = -400; x <= 1400; x += 40) p.push([x, y - amp * (0.25 + rnd(x / 40, s))]); p.push([1400, 700]); poly(p, col); }
    // the plateau: a sheet of snow over a cliff of ice
    c.save(); c.translate(0, 300 - 300 * v); c.scale(1, v);
    const ice = c.createLinearGradient(0, 520, 0, 640); ice.addColorStop(0, '#8fb4dc'); ice.addColorStop(0.5, '#51659f'); ice.addColorStop(1, '#262b5c');
    c.fillStyle = ice; c.fillRect(-400, 510, 1800, 500);
    for (let i = 0; i < 70; i++) { const x = -380 + i * 26 + rnd(i, 8) * 18, h = 16 + rnd(i, 9) * 58; poly([[x - 5, 530], [x + 6, 530], [x + 1 + rnd(i) * 3, 534 + h]], i % 3 ? 'rgba(206,230,250,.5)' : 'rgba(255,220,170,.35)'); }
    const snow = c.createLinearGradient(0, 280, 0, 540); snow.addColorStop(0, '#9fa3cc'); snow.addColorStop(0.4, '#c3c8e4'); snow.addColorStop(1, '#eaf0fb');
    c.fillStyle = snow; c.beginPath(); c.moveTo(-400, 330); c.bezierCurveTo(-100, 300, 120, 292, 300, 300); c.bezierCurveTo(520, 306, 760, 282, 1000, 296); c.bezierCurveTo(1160, 306, 1300, 320, 1400, 330);
    for (let x = 1400; x >= -400; x -= 25) c.lineTo(x, 532 + Math.sin(x / 160) * 9 + (rnd(x / 25 + 20, 7) - 0.5) * 7);
    c.fill();
    c.strokeStyle = 'rgba(112,116,176,.2)'; c.lineWidth = 12; c.lineCap = 'round';
    for (const [y, a] of [[362, 8], [418, -7], [474, 6]]) { c.beginPath(); c.moveTo(-300, y); c.bezierCurveTo(200, y + a * 3, 700, y - a * 3, 1300, y + a); c.stroke(); }
    // the way up to the hall
    c.strokeStyle = 'rgba(150,132,160,.42)'; c.lineWidth = 20; c.beginPath(); c.moveTo(492, 536); c.bezierCurveTo(492, 490, 560, 470, 540, 440); c.bezierCurveTo(520, 404, 492, 390, 498, 336); c.stroke();
    c.strokeStyle = 'rgba(255,238,214,.35)'; c.lineWidth = 6; c.stroke();
    c.restore();
  }

  // the width fits always, so that every site is seen; a high window has a deeper plateau, larger houses and more sky
  function frame(w, h) { const k = w / 1000, v = 1 + clamp((h / k - 560) / 304 * 0.8, 0, 0.55); return { k, v, big: 1 + (v - 1) * 0.7, dx: 0, dy: h - (300 + 304 * v) * k }; }
  const deep = (y, v) => (y < 300 ? y : 300 + (y - 300) * v);
  const stepOf = (site, built) => { let n = 0; SITES[site].ids.forEach((id, i) => { if (built[id]) n = i + 1; }); return n; };

  function draw(ctx, w, h, built, o = {}) {
    const F = frame(w, h);
    c = ctx; c.save(); c.fillStyle = (SKY[o.phase] || SKY.dusk)[0]; c.fillRect(0, 0, w, h); c.translate(F.dx, F.dy); c.scale(F.k, F.k);
    lit = 1; ground(o.phase, F.v);
    for (const site of Object.keys(SITES).sort((a, b) => SITES[a].y - SITES[b].y)) {
      const n = stepOf(site, built), S = SITES[site], t = o.fresh && S.ids.includes(o.fresh.id) ? smoothstep(o.fresh.t) : 1;
      c.save(); c.translate(S.x, deep(S.y, F.v)); c.scale(site === 'wall' ? 1 : F.big, site === 'wall' ? F.v : F.big); c.translate(-S.x, -S.y);
      if (!n) {                    // a place for something that can be built now: a ring of small stones
        if (o.free && S.ids.some((id) => o.free.includes(id))) { c.setLineDash([2, 10]); c.lineCap = 'round'; c.strokeStyle = 'rgba(112,88,124,.8)'; c.lineWidth = 5; c.beginPath(); c.ellipse(S.x, S.y, 34, 9, 0, 0, 7); c.stroke(); c.setLineDash([]); }
        c.restore(); continue;
      }
      lit = clamp(t * 2 - 1, 0, 1);
      if (t < 1) { c.globalAlpha = clamp(t * 2, 0, 1); c.translate(0, (1 - clamp(t * 2, 0, 1)) * 16); }
      DRAW[site](S.x, S.y, n); c.restore(); lit = 1;
    }
    c.restore();
  }
  function at(px, py, w, h) {
    const F = frame(w, h), x = (px - F.dx) / F.k, y = (py - F.dy) / F.k;
    let best = null, d0 = Infinity;
    for (const s in SITES) { const S = SITES[s], d = Math.hypot(x - S.x, y - (deep(S.y, F.v) - 30 * F.big)); if (d < S.r * 1.15 * F.big && d < d0) { d0 = d; best = s; } }
    return best;
  }
  return { draw, at, SITES, stepOf };
})();
