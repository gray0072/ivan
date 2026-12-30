'use strict';

// Starglass — the place of a battle: the sky and the ground painted once into a canvas, the obstacles, the castle's wall, gate
// and turrets as things that stand between the stacks (drawn by y). Our own pictures, drawn with the UnitBrush of art/units.js.
// Used by render/battleview.js. A length `w` is the width of a hex on the screen.

const Battlefield = (() => {
  // ground light / ground deep / tuft / far hills, by the terrain of the map place
  const LAND = {
    snow:   { near: '#c9d3e6', far: '#8f9fc4', mark: '#e9eff8', deep: '#7586b2', hills: '#5a6a9a', trees: '#33416e' },
    ice:    { near: '#a9c8dc', far: '#7fa3c6', mark: '#dff2f8', deep: '#5d86b0', hills: '#55699b', trees: '#33416e' },
    meadow: { near: '#8fa08a', far: '#6f8590', mark: '#b7c49a', deep: '#566f72', hills: '#4b6080', trees: '#2f4560' },
    wood:   { near: '#8a9a8c', far: '#647b86', mark: '#a9b894', deep: '#4c6468', hills: '#3f5670', trees: '#24384f' },
    bog:    { near: '#8b9688', far: '#69808a', mark: '#b3b58c', deep: '#4a6468', hills: '#4a5c78', trees: '#2f4358' },
    rock:   { near: '#a5a4b0', far: '#7f86a2', mark: '#c9c6cc', deep: '#646a88', hills: '#535e88', trees: '#3a4268' },
    under:  { near: '#565a9c', far: '#383c78', mark: '#7f88d2', deep: '#2b2f66', hills: '#2f2f66', trees: '#20214c' }
  };
  const SKY = {
    dusk:    ['#2a3366', '#6a6aa4', '#d79a86'], dawn: ['#46588f', '#a18fb4', '#f3bd8e'],
    noon:    ['#5f86bd', '#9fbcd9', '#ead9b8'], eclipse: ['#10122a', '#30295a', '#7a4766']
  };
  const land = (terrain) => LAND[terrain] || LAND.snow;

  function hills(c, W, y, high, col, seed) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, y + 4);
    for (let i = 0; i <= 14; i++) {
      const x = i / 14 * W, h = high * (0.35 + 0.65 * hash2(i, seed, 3));
      if (i === 0) c.lineTo(0, y - h); else c.quadraticCurveTo(x - W / 28, y - h - high * 0.28 * hash2(i, seed, 4), x, y - h * 0.8);
    }
    c.lineTo(W, y + 4); c.fill();
  }
  // under the ice there is no sky: a ceiling that lets a little light through, roots and shards that hang from it, fungi where the wood would be
  function cavern(c, W, w, L, seed, horizon) {
    const r = (i, k) => hash2(i, seed, k), low = horizon + w * 0.25; let g = c.createLinearGradient(0, 0, 0, low);
    g.addColorStop(0, '#2c4688'); g.addColorStop(0.3, '#1c2a62'); g.addColorStop(1, '#12163f'); c.fillStyle = g; c.fillRect(0, 0, W, low + w);
    for (let i = 0; i < 7; i++) { const x = (i + r(i, 41)) / 7 * W, R = w * (1 + 2 * r(i, 42)); g = c.createRadialGradient(x, -R * 0.2, 0, x, -R * 0.2, R); g.addColorStop(0, 'rgba(120,196,255,.34)'); g.addColorStop(1, 'rgba(90,150,230,0)'); c.fillStyle = g; c.fillRect(x - R, 0, 2 * R, R); }
    c.globalAlpha = 0.6; hills(c, W, low - w * 0.1, w * 1.2, '#1b2358', seed + 5); c.globalAlpha = 1; hills(c, W, low, w * 0.5, L.trees, seed + 9);
    for (let i = 0; i < W / (w * 0.34); i++) { const x = i * w * 0.34 + r(i, 43) * w * 0.3, h = w * (0.18 + 0.75 * r(i, 44) * r(i, 45)), b = w * (0.05 + 0.09 * r(i, 46)); c.fillStyle = i % 3 ? '#0f1338' : '#1d2a66'; c.beginPath(); c.moveTo(x - b, 0); c.quadraticCurveTo(x - b * 0.3, h * 0.6, x + b * (r(i, 47) - 0.5), h); c.quadraticCurveTo(x + b * 0.4, h * 0.5, x + b, 0); c.fill(); }
    for (let i = 0; i < W / (w * 0.5); i++) {
      const x = (i + r(i, 48)) * w * 0.5, h = w * (0.12 + 0.3 * r(i, 49)), y = low - w * 0.02, col = r(i, 50) < 0.55 ? '178,140,250' : '120,222,228', q = h * 0.34;
      g = c.createRadialGradient(x, y - h, 0, x, y - h, h * 1.3); g.addColorStop(0, 'rgba(' + col + ',.5)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(x - h * 1.3, y - h * 2.3, h * 2.6, h * 2.6);
      c.strokeStyle = 'rgba(' + col + ',.6)'; c.lineWidth = Math.max(1, h * 0.08); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); c.fillStyle = 'rgba(' + col + ',.92)'; c.beginPath(); c.ellipse(x, y - h, q, q * 0.8, 0, Math.PI, 0); c.fill();
    }
  }
  // the whole background for a field whose top row stands at yTop and whose bottom row at yBottom
  function paint(c, W, H, B, w, yTop, yBottom, lit) {
    const L = land(B.terrain), S = SKY[B.phase] || SKY.dusk, seed = B.seed % 997, horizon = yTop - w * 0.75;
    let g = c.createLinearGradient(0, 0, 0, horizon + w);
    g.addColorStop(0, S[0]); g.addColorStop(0.62, S[1]); g.addColorStop(1, S[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (B.terrain === 'under') cavern(c, W, w, L, seed, horizon); else {
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,240,210,' + (B.phase === 'noon' ? 0 : 0.5 * hash2(i, seed, 1)) + ')'; c.beginPath(); c.arc(hash2(i, seed, 5) * W, hash2(i, seed, 6) * horizon * 0.8, 0.6 + hash2(i, seed, 7), 0, 7); c.fill(); }
    if (B.phase === 'eclipse') { const x = W * 0.8, y = Math.max(w * 0.42, horizon * 0.4), r = w * 0.3; const e = c.createRadialGradient(x, y, r * 0.9, x, y, r * 2.6); e.addColorStop(0, 'rgba(255,214,170,0.85)'); e.addColorStop(1, 'rgba(255,170,140,0)'); c.fillStyle = e; c.beginPath(); c.arc(x, y, r * 2.6, 0, 7); c.fill(); c.fillStyle = '#0c0d20'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    c.globalAlpha = 0.55; hills(c, W, horizon + w * 0.2, w * 1.15, L.hills, seed); c.globalAlpha = 1; hills(c, W, horizon + w * 0.25, w * 0.55, L.trees, seed + 9);
    // a fringe of firs on the near hill
    c.fillStyle = L.trees;
    for (let i = 0; i < W / (w * 0.22); i++) { const x = i * w * 0.22 + hash2(i, seed, 8) * w * 0.2, h = w * (0.18 + 0.36 * hash2(i, seed, 9)), y = horizon + w * 0.2; c.beginPath(); c.moveTo(x - h * 0.24, y); c.quadraticCurveTo(x - h * 0.05, y - h * 0.5, x, y - h); c.quadraticCurveTo(x + h * 0.05, y - h * 0.5, x + h * 0.24, y); c.fill(); }
    }
    g = c.createLinearGradient(0, horizon, 0, H);
    g.addColorStop(0, L.far); g.addColorStop(0.5, L.near); g.addColorStop(1, L.far);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, horizon + w * 0.16); c.bezierCurveTo(W * 0.3, horizon + w * 0.02, W * 0.62, horizon + w * 0.34, W, horizon + w * 0.1); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    // drifts: long soft strokes, lit on the upper side
    c.save(); c.beginPath(); c.rect(0, horizon + w * 0.3, W, H); c.clip();
    for (let i = 0; i < 90; i++) {
      const y = horizon + (H - horizon) * Math.pow(hash2(i, seed, 11), 0.8), x = hash2(i, seed, 12) * W * 1.2 - W * 0.1, rx = w * (0.7 + 2.4 * hash2(i, seed, 13)), ry = rx * (0.07 + 0.07 * hash2(i, seed, 14));
      const e = c.createRadialGradient(0, 0, 0, 0, 0, 1), deep = i % 2;
      const col = deep ? L.deep : L.mark, n = parseInt(col.slice(1), 16), k = (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
      e.addColorStop(0, 'rgba(' + k + ',' + (deep ? 0.3 : 0.42) + ')'); e.addColorStop(1, 'rgba(' + k + ',0)');
      c.save(); c.translate(x, y); c.rotate((hash2(i, seed, 15) - 0.5) * 0.16); c.scale(rx, ry); c.fillStyle = e; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    }
    // small things on the ground
    for (let i = 0; i < 70; i++) {
      const y = horizon + w * 0.5 + (H - horizon - w * 0.5) * hash2(i, seed, 21), x = hash2(i, seed, 22) * W, k = w * 0.09 * (0.6 + hash2(i, seed, 23));
      if (B.terrain === 'snow' || B.terrain === 'ice' || B.terrain === 'rock' || B.terrain === 'under') { c.fillStyle = i % 3 ? L.mark : L.deep; c.globalAlpha = 0.55; c.beginPath(); c.ellipse(x, y, k * (i % 3 ? 0.35 : 0.8), k * 0.25, 0, 0, 7); c.fill(); }
      else { c.strokeStyle = i % 2 ? L.mark : L.deep; c.globalAlpha = 0.6; c.lineWidth = Math.max(1, w * 0.02); c.beginPath(); for (const d of [-0.5, 0, 0.6]) { c.moveTo(x, y); c.quadraticCurveTo(x + d * k * 0.4, y - k, x + d * k * 1.6, y - k * 1.7); } c.stroke(); }
      c.globalAlpha = 1;
    }
    c.restore();
    // lamplight from the player's side, grey from the other
    const warm = (x, col, a) => { const e = c.createRadialGradient(x, (yTop + yBottom) / 2, 0, x, (yTop + yBottom) / 2, W * 0.5); e.addColorStop(0, 'rgba(' + col + ',' + a + ')'); e.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = e; c.fillRect(0, horizon, W, H - horizon); };
    for (const side of ['att', 'def']) warm(side === 'att' ? 0 : W, lit[side] ? '255,190,110' : '60,66,96', lit[side] ? 0.3 : 0.34);
    g = c.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, 'rgba(19,26,43,0)'); g.addColorStop(1, 'rgba(19,26,43,0.4)'); c.fillStyle = g; c.fillRect(0, H * 0.7, W, H * 0.3);
  }

  // ── things that stand on hexes; (0, 0) is the middle of the hex, units of 1/100 of its width ──
  const snowy = (t) => t === 'snow' || t === 'ice' || t === 'rock' || t === 'under' || !LAND[t];
  function obstacle(c, B, o, w) {
    const k = w / 100, flip = hash2(o.h, B.seed, 31) < 0.5 ? -1 : 1, b = UnitBrush, cap = snowy(B.terrain) ? '#eef3fa' : '#8fa27a';
    c.save(); c.scale(k * flip, k); b.use(c, -flip);
    c.fillStyle = 'rgba(16,20,44,0.3)'; c.beginPath(); c.ellipse(0, 12, 50, 15, 0, 0, 7); c.fill();
    if (o.k === 0) {                 // boulders
      b.part('M-46,14 C-54,-14 -36,-46 -10,-48 C6,-48 12,-34 16,-20 C30,-26 48,-10 46,14 C20,22 -24,22 -46,14 Z', '#77809c', { edge: 9 });
      b.part('M-42,-18 C-34,-42 -18,-50 -6,-48 C4,-47 10,-38 13,-28 C0,-34 -4,-26 -14,-30 C-24,-34 -30,-18 -42,-18 Z', cap, { edge: 3, line: 1.2 }); b.part('M17,-18 C28,-24 42,-12 45,0 C34,-8 26,-6 17,-10 Z', cap, { edge: 2, line: 1.2 });
    } else if (o.k === 1) {          // a gear of the stopped sky, half in the ground
      const p = new Path2D(); for (let i = 0; i <= 14; i++) for (const [d, r] of [[0, 44], [0.45, 44], [0.5, 54], [0.95, 54]]) { const g = Math.PI + (i + d) / 15 * Math.PI; p.lineTo(Math.cos(g) * r, Math.sin(g) * r * 1.05 + 8); } p.closePath();
      b.at(0, 4, -0.16, () => { b.part(p, '#a27a4e', { edge: 7 }); b.part('M-26,8 A26,27 0 0 1 26,8 Z', '#4a3f5a', { edge: 4 }); b.limb(0, 6, -16, -32, 7, '#a27a4e'); b.limb(0, 6, 22, -28, 7, '#a27a4e'); });
      b.part('M-56,18 C-40,2 -20,10 0,4 C20,0 42,4 58,18 C30,26 -30,26 -56,18 Z', cap, { edge: 4, line: 1.2 });
    } else if (o.k === 2) {          // a fallen trunk
      b.part('M-52,4 C-54,-20 -40,-26 -32,-24 L36,-34 C48,-34 54,-18 50,-6 L-36,18 C-44,18 -50,12 -52,4 Z', '#6b4f4a', { edge: 7 }); b.ball(-40, -3, 13, '#c29a76', { ry: 18 }); b.ring(-40, -3, 6, '#8f6a50', 1.5); b.limb(6, -26, 16, -54, 8, '#6b4f4a', 5);
      b.part('M-26,-24 L36,-34 C44,-34 48,-28 49,-22 C36,-26 28,-18 14,-20 C0,-22 -10,-12 -24,-15 Z', cap, { edge: 3, line: 1.2 });
    } else {                         // an old lamp post, gone out and bent
      b.part('M-20,16 L-14,2 L14,2 L20,16 Z', '#59607a', { edge: 4 }); b.line('M0,4 C-4,-40 4,-78 26,-92', '#2f3450', 10); b.line('M0,4 C-4,-40 4,-78 26,-92', '#6d7690', 6);
      b.at(28, -92, 0.3, () => { b.part('M-11,2 L11,2 L15,32 L-15,32 Z', '#47506e', { edge: 3 }); b.part('M-16,2 L0,-12 L16,2 Z', '#6d7690', { edge: 3 }); b.line('M0,2 V32', '#2f3450', 2); });
      b.part('M-44,18 C-30,6 -10,12 4,8 C22,6 36,10 46,18 C20,24 -20,24 -44,18 Z', cap, { edge: 3, line: 1.2 });
    }
    c.restore();
  }

  // one hex of the wall, seen from in front; `state` 0 rubble … 1 whole
  function wall(c, w, r, state, lit) {
    const k = w / 100, b = UnitBrush, STONE = lit ? '#8b86a4' : '#737a90', cap = '#e9eef7';
    c.save(); c.scale(k, k); b.use(c, -1);
    if (state <= 0) { b.part('M-44,14 C-40,-8 -22,-4 -14,-16 C-2,-26 12,-8 22,-14 C36,-18 44,0 46,14 C16,22 -18,22 -44,14 Z', STONE, { edge: 6 }); b.part('M-14,-14 C-4,-24 8,-10 18,-12 C10,-4 -4,-6 -14,-14 Z', cap, { edge: 2, line: 1 }); c.restore(); return; }
    b.part('M-40,26 L-37,-86 L37,-86 L40,26 Z', STONE, { edge: 8 });
    for (const [x, y, n] of [[-30, -64, 24], [4, -64, 26], [-20, -42, 30], [16, -42, 18], [-32, -20, 22], [-4, -20, 30], [-22, 4, 30], [14, 4, 18]]) b.line(new Path2D('M' + (x + hash2(r, x, 1) * 6) + ',' + y + ' h' + n), b.tone(STONE, -0.32), 2);
    b.part('M-44,-84 L-44,-108 L-18,-108 L-18,-96 L18,-96 L18,-108 L44,-108 L44,-84 Z', b.tone(STONE, 0.12), { edge: 5 });
    b.part('M-45,-106 C-36,-114 -24,-112 -17,-107 L-18,-103 L-44,-102 Z', cap, { edge: 2, line: 1 }); b.part('M17,-106 C26,-114 38,-112 45,-107 L44,-102 L18,-102 Z', cap, { edge: 2, line: 1 }); b.part('M-18,-95 C-6,-100 8,-99 18,-95 L18,-91 L-18,-91 Z', cap, { edge: 1.5, line: 1 });
    if (state < 1) { b.line('M-8,-84 L2,-58 L-10,-40 L4,-14 L-4,10', '#2c3150', 4); if (state < 0.6) { b.line('M2,-58 L24,-44 M-10,-40 L-32,-30', '#2c3150', 3); b.flat('M18,-108 L44,-108 L44,-92 L30,-86 Z', '#2c3150', 0.75); } }
    c.restore();
  }
  function gate(c, w, state, lit) {
    const k = w / 100, b = UnitBrush, STONE = lit ? '#8b86a4' : '#737a90';
    c.save(); c.scale(k, k); b.use(c, -1);
    if (state > 0) { b.part('M-34,22 L-34,-70 C-24,-96 24,-96 34,-70 L34,22 Z', '#6a4c44', { edge: 6 }); for (const x of [-17, 0, 17]) b.line(new Path2D('M' + x + ',-84 V20'), '#3f2d34', 2.4); b.line('M-34,-52 H34 M-34,-10 H34', '#8f95a8', 6); if (state < 1) b.line('M-22,-62 L-6,-34 L-16,-20 L2,8', '#1f1a2c', 4); }
    else { b.part('M-40,20 L-30,-20 L-24,-6 L-16,-30 L-12,18 Z', '#6a4c44', { edge: 4 }); b.part('M40,20 L34,-26 L26,-4 L18,-16 L14,18 Z', '#6a4c44', { edge: 4 }); }
    b.part('M-48,24 L-46,-104 L-30,-104 L-32,24 Z', STONE, { edge: 5 }); b.part('M48,24 L46,-104 L30,-104 L32,24 Z', STONE, { edge: 5 });
    b.part('M-50,-98 L-50,-122 C-20,-132 20,-132 50,-122 L50,-98 C24,-110 -24,-110 -50,-98 Z', b.tone(STONE, 0.12), { edge: 6 }); b.ball(0, -114, 8, lit ? '#ffc76b' : '#b0383e');
    c.restore();
  }
  function turret(c, w, lit, T) {
    const k = w / 100 * 0.74, b = UnitBrush, STONE = lit ? '#928cab' : '#666d86';
    c.save(); c.scale(k, k); b.use(c, -1);
    b.part('M-40,28 L-34,-148 L34,-148 L40,28 Z', STONE, { edge: 10 }); b.part('M-48,-142 L-48,-176 L48,-176 L48,-142 L36,-132 L-36,-132 Z', b.tone(STONE, 0.12), { edge: 7 });
    b.part('M-52,-174 C-34,-190 -14,-224 0,-250 C14,-224 34,-190 52,-174 Z', lit ? '#4a5f9e' : '#3f4358', { edge: 8 }); b.part('M-34,-190 C-20,-208 -8,-228 0,-248 C2,-230 -6,-206 -14,-192 Z', '#e9eef7', { edge: 2, line: 1 });
    b.part('M-9,-104 C-9,-122 9,-122 9,-104 L9,-78 L-9,-78 Z', lit ? '#ffc76b' : '#1b1d30', { edge: 2 }); if (lit) b.glow(0, -98, 44, '#ffc76b', 0.5 + 0.1 * Math.sin(T * 2));
    b.part('M-20,-168 L20,-168 L20,-148 L-20,-148 Z', '#1b1d30', { edge: 2 });
    c.restore();
  }
  return { paint, obstacle, wall, gate, turret, land };
})();
