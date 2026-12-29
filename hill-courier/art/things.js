// What stands on the road and beside it: coins, cans, mailboxes, signs, cows, boulders, logs, parcels, houses, and the plants of the regions.
// Metres, y up, the foot (or the middle of a coin, can, parcel, boulder, log) at 0,0. Used by render/things.js and the screens.

const ThingsArt = (() => {
  const { LINE, W } = Ink, TAU = Math.PI * 2;

  // ---------- pick-ups and road furniture ----------
  const PIC = {
    coin(c) {
      Ink.circle(c, 0, 0, 0.23); Ink.ink(c, '#f5a81f', 0.045); Ink.circle(c, -0.015, 0.02, 0.165); c.fillStyle = '#ffd84a'; c.fill();
      Ink.star(c, 0, 0, 0.115); c.fillStyle = '#fff2ad'; c.fill(); c.beginPath(); c.arc(0, 0, 0.185, 1.9, 2.9); Ink.stroke(c, '#fff8d8', 0.03);
    },
    can(c) {                                  // energy: a bright cell with a lightning sign
      Ink.box(c, -0.1, 0.27, 0.1, 0.36, 0.02); Ink.ink(c, '#eef4fa', 0.04);
      Ink.shape(c, () => Ink.box(c, -0.21, -0.3, 0.21, 0.29, 0.07), '#58c94c', () => { c.fillStyle = '#9bef7a'; c.fillRect(-0.3, 0.13, 0.6, 0.09); c.fillStyle = '#338f3f'; c.fillRect(-0.3, -0.3, 0.6, 0.12); }, 0.045);
      Ink.bolt(c, 0, -0.02, 0.4); Ink.ink(c, '#fff27a', 0.03);
    },
    parcel(c) {
      Ink.shape(c, () => Ink.box(c, -0.25, -0.21, 0.25, 0.21, 0.03), '#c78bea', () => { c.fillStyle = '#e4bcf8'; c.fillRect(-0.3, 0.11, 0.6, 0.06); c.fillStyle = '#9a5fc6'; c.fillRect(-0.3, -0.25, 0.6, 0.12); c.fillStyle = '#ffe05a'; c.fillRect(-0.05, -0.3, 0.1, 0.6); c.fillRect(-0.3, -0.04, 0.6, 0.09); }, 0.045);
      for (const s of [-1, 1]) { Ink.blob(c, [[0, 0.2], [s * 0.2, 0.42], [s * 0.24, 0.22]]); Ink.ink(c, '#ffe05a', 0.035); }
    },
    postbox(c) {                              // the post without its flag
      Ink.box(c, -0.05, 0, 0.05, 0.75, 0.01); Ink.ink(c, '#a86a3c', 0.045); Ink.blob(c, [[-0.3, -0.05], [-0.16, 0.13], [0.1, 0.12], [0.3, -0.05]]); Ink.ink(c, '#5fa63c', 0.03);
      Ink.shape(c, () => { c.beginPath(); c.moveTo(-0.36, 0.72); c.lineTo(0.36, 0.72); c.lineTo(0.36, 1.02); c.arc(0.16, 1.02, 0.2, 0, Math.PI / 2); c.lineTo(-0.16, 1.22); c.arc(-0.16, 1.02, 0.2, Math.PI / 2, Math.PI); c.closePath(); }, '#e8463a', () => { c.fillStyle = '#ff8068'; c.fillRect(-0.4, 1.1, 0.8, 0.07); c.fillStyle = '#b02f3c'; c.fillRect(-0.4, 0.7, 0.8, 0.12); });
      Ink.box(c, -0.2, 0.92, 0.2, 1.0, 0.03); Ink.ink(c, '#5b1f34', 0.02); Ink.box(c, -0.12, 0.96, 0.14, 1.12, 0.015); Ink.ink(c, '#fffbe9', 0.03); c.beginPath(); c.moveTo(-0.11, 1.11); c.lineTo(0.01, 1.03); c.lineTo(0.13, 1.11); Ink.stroke(c, '#e8463a', 0.022);
    },
    boulder(c, r) {
      const rnd = Ink.rng(Math.round(r * 100)), p = []; for (let i = 0; i < 9; i++) { const q = i / 9 * TAU, k = r * (0.96 + rnd() * 0.08); p.push([Math.cos(q) * k, Math.sin(q) * k]); }
      Ink.shape(c, () => Ink.poly(c, p, r * 0.2), '#a59bb0', () => { Ink.circle(c, r * 0.25, -r * 0.35, r); c.fillStyle = '#857a95'; c.fill(); Ink.oval(c, -r * 0.3, r * 0.45, r * 0.38, r * 0.2, 0.5); c.fillStyle = '#c9c1cf'; c.fill(); c.beginPath(); c.moveTo(r * 0.1, r * 0.7); c.lineTo(r * 0.25, r * 0.2); c.lineTo(r * 0.05, -r * 0.1); c.moveTo(-r * 0.6, -r * 0.2); c.lineTo(-r * 0.3, -r * 0.35); Ink.stroke(c, '#5f5570', 0.035); });
    },
    log(c, r) {
      Ink.circle(c, 0, 0, r); Ink.ink(c, '#8a5a3c', W); Ink.circle(c, 0, 0, r * 0.8); Ink.ink(c, '#efc48b', 0.02);
      for (const k of [0.55, 0.3]) { Ink.circle(c, r * 0.04, 0, r * k); Ink.stroke(c, '#c68f56', r * 0.07); } c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.7, r * 0.2); Ink.stroke(c, '#a86f3e', r * 0.06);
    },
    house(c, k) {                             // a cosy village house; k picks the colours
      const wall = ['#fff0d2', '#fbe0c0', '#e6f0e2', '#f6e3ea'][k % 4], roof = ['#e2604a', '#5c86c4', '#c9763a', '#6f9f58'][k % 4];
      Ink.shape(c, () => Ink.box(c, -1.35, 0, 1.35, 1.75, 0.03), wall, () => { c.fillStyle = 'rgba(120,60,120,.13)'; c.fillRect(-1.4, 0, 1.0, 2); c.fillStyle = '#b9a6a0'; c.fillRect(-2, 0, 4, 0.24); c.strokeStyle = '#8b7780'; c.lineWidth = 0.03; for (let x = -1.3; x < 1.4; x += 0.34) c.strokeRect(x, -0.1, 0.34, 0.34); });
      Ink.box(c, 0.55, 2.3, 0.88, 3.15, 0.02); Ink.ink(c, '#c98a72', W); Ink.box(c, 0.5, 3.05, 0.93, 3.2, 0.02); Ink.ink(c, '#a2624f', W);
      Ink.shape(c, () => Ink.poly(c, [[-1.68, 1.62], [1.68, 1.62], [0.95, 2.85], [-0.95, 2.85]], 0.07), roof, () => { c.strokeStyle = Ink.dark(roof, 0.25); c.lineWidth = 0.035; for (let r = 0; r < 4; r++) for (let x = -1.8 + (r % 2) * 0.17; x < 1.8; x += 0.34) { c.beginPath(); c.arc(x, 1.86 + r * 0.3, 0.17, Math.PI, 0); c.stroke(); } c.fillStyle = Ink.alpha('#fff6d0', 0.3); c.fillRect(-2, 2.68, 4, 0.12); c.fillStyle = 'rgba(60,20,90,.16)'; Ink.poly(c, [[-1.8, 1.5], [-0.7, 1.5], [-0.5, 2.9], [-1.2, 2.9]]); c.fill(); });
      Ink.shape(c, () => Ink.box(c, -0.3, 0, 0.3, 1.1, [0.01, 0.01, 0.28, 0.28]), '#8a5a3c', () => { c.fillStyle = '#a97449'; c.fillRect(-0.05, 0, 0.1, 1.2); }); Ink.circle(c, 0.17, 0.52, 0.04); c.fillStyle = '#ffd34d'; c.fill();
      for (const x of [-0.88, 0.88]) { Ink.box(c, x - 0.24, 0.62, x + 0.24, 1.22, 0.02); Ink.ink(c, '#fffaf0', W); Ink.box(c, x - 0.18, 0.68, x + 0.18, 1.16, 0.01); c.fillStyle = '#ffe48a'; c.fill(); c.beginPath(); c.moveTo(x, 0.64); c.lineTo(x, 1.2); c.moveTo(x - 0.2, 0.92); c.lineTo(x + 0.2, 0.92); Ink.stroke(c, '#fffaf0', 0.045);
        Ink.box(c, x - 0.3, 0.48, x + 0.3, 0.62, 0.02); Ink.ink(c, '#b8794a', 0.035); for (let i = 0; i < 4; i++) { Ink.circle(c, x - 0.21 + i * 0.14, 0.67, 0.065); c.fillStyle = ['#ff6a8c', '#ffd23f', '#ff8d3c', '#ff6a8c'][i]; c.fill(); } }
    },
    post(c) {                                 // the horn of the post over the door of the first house
      Ink.box(c, -0.42, -0.28, 0.42, 0.28, 0.06); Ink.ink(c, '#ffd23f', W); c.beginPath(); c.arc(-0.04, 0.0, 0.13, 0, TAU); Ink.stroke(c, LINE, 0.055); c.beginPath(); c.moveTo(-0.16, -0.1); c.quadraticCurveTo(0.12, -0.2, 0.26, 0.04); Ink.stroke(c, LINE, 0.055); Ink.poly(c, [[0.18, 0.0], [0.34, -0.04], [0.3, 0.17]], 0.02); Ink.ink(c, LINE, 0.02);
    },
    sign(c, key) {
      Ink.box(c, -0.045, 0, 0.045, 0.8, 0.01); Ink.ink(c, '#a86a3c', 0.04);
      Ink.shape(c, () => Ink.poly(c, [[0, 0.62], [0.46, 1.08], [0, 1.54], [-0.46, 1.08]], 0.08), '#ffd23f', () => { Ink.poly(c, [[0, 0.7], [0.38, 1.08], [0, 1.46], [-0.38, 1.08]], 0.05); Ink.stroke(c, '#fff0a8', 0.03); });
      c.save(); c.translate(0, 1.08); (SIGNS[SIGN_OF(key)])(c); c.restore();
    },
    puddle(c, w) { Ink.oval(c, 0, 0, w / 2, 0.075); Ink.ink(c, '#5cb8e6', 0.03, '#3a7fa8'); Ink.oval(c, -w * 0.12, 0.02, w * 0.2, 0.02); c.fillStyle = '#c9f1ff'; c.fill(); }
  };

  // the pictures on the signs, about 0.5 m wide round 0,0
  const ln = (c, p, w = 0.065) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); Ink.stroke(c, LINE, w); };
  const SIGNS = {
    mark(c) { ln(c, [[0, 0.22], [0, -0.04]], 0.085); Ink.circle(c, 0, -0.19, 0.05); c.fillStyle = LINE; c.fill(); },
    up(c) { ln(c, [[-0.24, -0.16], [0.24, 0.12]]); ln(c, [[-0.1, 0.1], [0.02, 0.2]], 0.05); ln(c, [[0.02, 0.2], [-0.08, 0.22]], 0.05); ln(c, [[-0.24, -0.16], [0.24, -0.16]], 0.05); },
    down(c) { ln(c, [[-0.24, 0.12], [0.24, -0.16]]); ln(c, [[0.24, -0.16], [-0.24, -0.16]], 0.05); },
    bumps(c) { c.beginPath(); c.moveTo(-0.27, -0.12); for (const x of [-0.27, 0.0]) c.bezierCurveTo(x + 0.07, 0.2, x + 0.2, 0.2, x + 0.27, -0.12); Ink.stroke(c, LINE, 0.065); },
    bridge(c) { ln(c, [[-0.27, 0.02], [-0.18, 0.02]]); ln(c, [[0.18, 0.02], [0.27, 0.02]]); c.beginPath(); c.moveTo(-0.18, 0.02); c.quadraticCurveTo(0, -0.16, 0.18, 0.02); Ink.stroke(c, LINE, 0.05); for (const x of [-0.18, 0.18]) ln(c, [[x, 0.16], [x, -0.18]], 0.05); },
    tunnel(c) { c.beginPath(); c.moveTo(-0.22, -0.16); c.lineTo(-0.22, 0.02); c.arc(0, 0.02, 0.22, Math.PI, 0, true); c.lineTo(0.22, -0.16); c.closePath(); c.fillStyle = LINE; c.fill(); Ink.box(c, -0.1, -0.16, 0.1, 0.05, 0.08); c.fillStyle = '#ffd23f'; c.fill(); },
    jump(c) { ln(c, [[-0.25, -0.14], [-0.02, 0.06], [-0.02, -0.14]]); c.beginPath(); c.arc(0.1, -0.02, 0.17, 2.0, 0.2, true); Ink.stroke(c, LINE, 0.045); ln(c, [[0.17, 0.06], [0.27, 0.01], [0.27, 0.13]], 0.045); },
    cow(c) { Ink.box(c, -0.18, -0.06, 0.12, 0.12, 0.04); c.fillStyle = LINE; c.fill(); Ink.box(c, 0.1, 0.02, 0.24, 0.17, 0.03); c.fill(); for (const x of [-0.14, 0.07]) ln(c, [[x, -0.04], [x, -0.18]], 0.05); },
    water(c) { for (const y of [0.08, -0.08]) { c.beginPath(); c.moveTo(-0.24, y); c.bezierCurveTo(-0.14, y + 0.12, -0.08, y - 0.12, 0, y); c.bezierCurveTo(0.08, y + 0.12, 0.14, y - 0.12, 0.24, y); Ink.stroke(c, LINE, 0.055); } },
    horn(c) { Ink.poly(c, [[-0.2, -0.05], [-0.06, -0.05], [0.08, -0.17], [0.08, 0.17], [-0.06, 0.05], [-0.2, 0.05]], 0.01); c.fillStyle = LINE; c.fill(); for (const r of [0.13, 0.21]) { c.beginPath(); c.arc(0.08, 0, r, -0.6, 0.6); Ink.stroke(c, LINE, 0.045); } },
    slow(c) { c.beginPath(); c.arc(0, -0.04, 0.2, Math.PI, 0, true); Ink.stroke(c, LINE, 0.055); ln(c, [[0, -0.06], [-0.13, 0.06]], 0.05); }
  };
  const SIGN_OF = (k) => { const s = String(k || '').toLowerCase(); if (SIGNS[s]) return s; const r = [[/steep|climb|hill/, 'up'], [/fall|down/, 'down'], [/hump|crest|bump|wave/, 'bumps'], [/bridge/, 'bridge'], [/tunnel|low|roof/, 'tunnel'], [/jump|gap|ramp/, 'jump'], [/cow|sheep/, 'cow'], [/water|pool|mud|ice/, 'water'], [/horn|quiet/, 'horn'], [/slow|brake|careful/, 'slow']].find((q) => q[0].test(s)); return r ? r[1] : 'mark'; };

  const BOX = { coin: [-0.27, -0.27, 0.27, 0.27], can: [-0.26, -0.34, 0.26, 0.4], parcel: [-0.32, -0.26, 0.32, 0.46], postbox: [-0.42, -0.1, 0.42, 1.28], house: [-1.75, -0.05, 1.75, 3.25], post: [-0.48, -0.34, 0.48, 0.34], sign: [-0.52, -0.05, 0.52, 1.6] };
  function pic(ctx, kind, arg = '') { const b = BOX[kind] || (kind === 'puddle' ? [-arg / 2 - 0.05, -0.13, arg / 2 + 0.05, 0.13] : [-arg - 0.05, -arg - 0.05, arg + 0.05, arg + 0.05]); Sprites.put(ctx, Sprites.get('th|' + kind + (arg === '' ? '' : typeof arg === 'number' ? Math.round(arg * 100) : arg), b, (c) => PIC[kind](c, arg))); }

  function coin(ctx, x, y, t) { const k = Math.cos(t * 2.6 + x * 0.7), s = Math.abs(k) < 0.18 ? 0.18 : k; ctx.save(); ctx.translate(x, y + Math.sin(t * 2 + x) * 0.03); if (Math.abs(s) < 0.93) { ctx.save(); ctx.translate(0.028 * Math.sign(s), 0); ctx.scale(Math.abs(s), 1); Ink.circle(ctx, 0, 0, 0.245); ctx.fillStyle = '#b86a14'; ctx.fill(); ctx.restore(); } ctx.scale(Math.abs(s), 1); pic(ctx, 'coin'); ctx.restore(); }
  function floating(ctx, kind, x, y, t) { ctx.save(); ctx.translate(x, y + Math.sin(t * 2.4 + x) * 0.05); ctx.rotate(Math.sin(t * 1.7 + x) * 0.08); pic(ctx, kind); ctx.restore(); }
  // the flag goes up when the box has been passed
  function mailbox(ctx, x, y, up, t) {
    ctx.save(); ctx.translate(x, y); const q = up ? 1.45 + Math.sin(t * 5) * 0.05 : 0.0;
    ctx.save(); ctx.translate(0.34, 0.92); ctx.rotate(q); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0.42, 0); Ink.stroke(ctx, LINE, 0.09); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0.42, 0); Ink.stroke(ctx, '#ffd23f', 0.04); Ink.box(ctx, 0.24, -0.02, 0.46, 0.17, 0.02); Ink.ink(ctx, up ? '#8df26a' : '#ffd23f', 0.04); ctx.restore();
    pic(ctx, 'postbox'); ctx.restore();
  }

  // a cow: grazes, looks up, moos, runs. st: { mood: 'graze'|'look'|'moo'|'run', dir: 1|-1 }
  function cow(ctx, x, y, t, st = {}) {
    const run = st.mood === 'run', moo = st.mood === 'moo', graze = !run && !moo && st.mood !== 'look', bob = run ? Math.abs(Math.sin(t * 11)) * 0.1 : 0;
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(st.dir || 1, 1);
    for (let i = 0; i < 4; i++) { const lx = [-0.52, -0.34, 0.26, 0.44][i], k = run ? Math.sin(t * 22 + i * 1.7) * 0.16 : 0; ctx.beginPath(); ctx.moveTo(lx, 0.5); ctx.lineTo(lx + k, 0.05 - bob * 0.5); Ink.stroke(ctx, LINE, 0.18); ctx.beginPath(); ctx.moveTo(lx, 0.5); ctx.lineTo(lx + k, 0.09 - bob * 0.5); Ink.stroke(ctx, i % 2 ? '#fffaf2' : '#ddd3da', 0.1); }
    ctx.beginPath(); ctx.moveTo(-0.66, 0.86); ctx.quadraticCurveTo(-0.86, 0.7, -0.8 + Math.sin(t * 3) * 0.07, 0.42); Ink.stroke(ctx, LINE, 0.05); Ink.circle(ctx, -0.8 + Math.sin(t * 3) * 0.07, 0.4, 0.05); ctx.fillStyle = LINE; ctx.fill();
    Sprites.put(ctx, Sprites.get('cowbody', [-0.75, 0.3, 0.75, 1.1], (c) => { Ink.oval(c, 0.16, 0.42, 0.14, 0.1); Ink.ink(c, '#ffb3bd', 0.04); Ink.shape(c, () => Ink.box(c, -0.68, 0.42, 0.62, 1.03, 0.24), '#fffaf2', () => { c.fillStyle = 'rgba(110,60,130,.15)'; c.fillRect(-1, 0.3, 2, 0.26); for (const p of [[-0.42, 0.88, 0.23, 0.18], [0.12, 0.72, 0.2, 0.16], [0.52, 0.98, 0.16, 0.12]]) { Ink.oval(c, ...p, 0.4); c.fillStyle = '#4a3a50'; c.fill(); } }); }));
    ctx.translate(0.68, graze ? 0.5 + Math.sin(t * 1.3) * 0.03 : 1.0); ctx.rotate(graze ? -0.65 : moo ? 0.35 : 0);
    Ink.poly(ctx, [[-0.3, -0.1], [0.0, -0.16], [0.02, 0.12], [-0.24, 0.16]], 0.05); Ink.ink(ctx, '#fffaf2', 0.05);
    for (const s of [0, 1]) { ctx.beginPath(); ctx.moveTo(-0.04 + s * 0.17, 0.15); ctx.lineTo(-0.07 + s * 0.23, 0.29); Ink.stroke(ctx, LINE, 0.08); ctx.beginPath(); ctx.moveTo(-0.04 + s * 0.17, 0.16); ctx.lineTo(-0.07 + s * 0.23, 0.28); Ink.stroke(ctx, '#f0dcae', 0.04); }
    Ink.oval(ctx, -0.17, 0.1, 0.13, 0.06, 0.4); Ink.ink(ctx, '#4a3a50', 0.035);
    Ink.box(ctx, -0.13, -0.17, 0.26, 0.2, 0.12); Ink.ink(ctx, '#fffaf2', 0.05); if (moo) { Ink.oval(ctx, 0.27, -0.24, 0.12, 0.1); Ink.ink(ctx, '#a3354a', 0.04); }
    Ink.oval(ctx, 0.24, -0.09, 0.17, 0.12); Ink.ink(ctx, '#ffb3bd', 0.045); for (const s of [0.19, 0.31]) { Ink.circle(ctx, s, -0.08, 0.022); ctx.fillStyle = LINE; ctx.fill(); }
    for (const s of [0.0, 0.16]) { Ink.oval(ctx, s, 0.07, run ? 0.055 : 0.045, run ? 0.075 : 0.06); Ink.ink(ctx, '#fff', 0.02); Ink.circle(ctx, s + 0.012, 0.07, 0.03); ctx.fillStyle = LINE; ctx.fill(); }
    ctx.restore();
  }

  // ---------- plants and small things of a region: [bounds, draw(c, art, rnd)] ----------
  // crowns: a cluster of balls with one light and one shade; the outline goes round the whole
  function crown(c, balls, col, art) {
    for (const b of balls) { Ink.circle(c, b[0], b[1], b[2]); Ink.stroke(c, Ink.dark(col, 0.42), 0.13); }
    for (const b of balls) { Ink.circle(c, b[0], b[1], b[2]); c.fillStyle = Ink.dark(col, 0.16); c.fill(); }
    for (const b of balls) { Ink.circle(c, b[0] + b[2] * 0.08, b[1] + b[2] * 0.16, b[2] * 0.82); c.fillStyle = col; c.fill(); }
    for (const b of balls) { Ink.oval(c, b[0] + b[2] * 0.25, b[1] + b[2] * 0.42, b[2] * 0.42, b[2] * 0.26, -0.4); c.fillStyle = Ink.light(col, 0.3); c.fill(); }
  }
  const trunk = (c, pts, w, col) => Ink.tube(c, pts, w, col, Ink.dark(col, 0.5), 0.06);
  const fir = (c, art, r, snow) => {
    const h = 3.6 + r() * 1.4, col = art.leaf[2]; trunk(c, [[0, 0], [0, 0.9]], 0.24, art.trunk);
    for (let i = 0; i < 4; i++) { const y = 0.6 + i * h * 0.2, w = 1.15 - i * 0.24, t = y + h * 0.36; Ink.shape(c, () => Ink.poly(c, [[-w, y], [-w * 0.45, y + 0.08], [0, y - 0.06], [w * 0.45, y + 0.08], [w, y], [0, t]], 0.07), i % 2 ? Ink.light(col, 0.1) : col, () => { Ink.poly(c, [[0.1 * w, y - 1], [w * 1.2, y - 1], [0, t + 0.1]]); c.fillStyle = Ink.light(col, 0.26); c.fill(); if (snow) { Ink.poly(c, [[-w * 0.5, y + h * 0.18], [-w * 0.2, y + h * 0.13], [0, y + h * 0.18], [w * 0.25, y + h * 0.12], [w * 0.5, y + h * 0.18], [0, t + 0.2]]); c.fillStyle = '#fbfdff'; c.fill(); } }, 0.05, Ink.dark(col, 0.45)); }
  };
  const PLANT = {
    oak: [[-1.9, -0.1, 1.9, 4.6], (c, art, r) => { trunk(c, [[0.05, 0], [-0.03, 1], [0.05, 2.1]], 0.36, art.trunk); trunk(c, [[0, 1.5], [0.4, 1.9], [0.7, 2.3]], 0.16, art.trunk); const col = art.leaf[r() > 0.45 ? 0 : 1]; crown(c, [[-0.95, 2.45, 0.66], [0.95, 2.5, 0.7], [-0.55, 3.15, 0.74], [0.6, 3.25, 0.74], [0, 2.55, 0.82], [0.02, 3.65, 0.66]].map((b) => [b[0] + r() * 0.16, b[1] + r() * 0.2, b[2]]), col, art); }],
    apple: [[-1.7, -0.1, 1.7, 3.7], (c, art, r) => { trunk(c, [[0, 0], [0.05, 0.8], [0, 1.6]], 0.28, art.trunk); crown(c, [[-0.75, 1.95, 0.6], [0.75, 2.0, 0.62], [0, 2.0, 0.75], [-0.35, 2.6, 0.62], [0.4, 2.65, 0.6]], art.leaf[1], art); for (let i = 0; i < 8; i++) { const x = -1 + r() * 2, y = 1.7 + r() * 1.1; Ink.circle(c, x, y, 0.1); Ink.ink(c, '#f0503f', 0.03); } }],
    birch: [[-1.2, -0.1, 1.2, 5.0], (c, art, r) => { trunk(c, [[0, 0], [0.12, 1.6], [0, 3.4]], 0.22, '#f6efe4'); for (let i = 0; i < 6; i++) { const y = 0.3 + i * 0.36; c.beginPath(); c.moveTo(-0.08 + (i % 2) * 0.12, y); c.lineTo(0.03 + (i % 2) * 0.12, y + 0.03); Ink.stroke(c, '#5a4a5a', 0.055); } crown(c, [[-0.42, 2.7, 0.5], [0.5, 2.9, 0.52], [-0.25, 3.45, 0.55], [0.3, 3.8, 0.5], [0, 4.2, 0.45]], art.leaf[1], art); }],
    fir: [[-1.35, -0.1, 1.35, 5.9], (c, art, r) => fir(c, art, r)],
    firSnow: [[-1.35, -0.1, 1.35, 5.9], (c, art, r) => fir(c, art, r, true)],
    dry: [[-1.3, -0.1, 1.3, 3.6], (c, art, r) => { trunk(c, [[0, 0], [-0.1, 1.2], [0.1, 2.4]], 0.26, art.trunk); for (const p of [[-0.05, 1.3, -0.9, 2.3], [0.02, 1.7, 0.95, 2.7], [0.08, 2.2, -0.35, 3.2], [0.1, 2.3, 0.45, 3.3], [0.5, 2.2, 1.1, 2.15]]) trunk(c, [[p[0], p[1]], [(p[0] + p[2]) / 2 + 0.05, (p[1] + p[3]) / 2 - 0.08], [p[2], p[3]]], 0.1, art.trunk); }],
    cactus: [[-1, -0.1, 1, 3.1], (c, art, r) => { const g = art.leaf[0]; for (const s of [-1, 1]) { const y = s > 0 ? 1.0 : 1.35; Ink.tube(c, [[0, y], [s * 0.62, y], [s * 0.66, y + 0.2], [s * 0.66, y + 0.8]], 0.3, g, Ink.dark(g, 0.5), 0.05); } Ink.tube(c, [[0, 0], [0, 1.4], [0, 2.7]], 0.46, g, Ink.dark(g, 0.5), 0.05); for (const x of [-0.12, 0.08]) { c.beginPath(); c.moveTo(x, 0.1); c.lineTo(x, 2.7); Ink.stroke(c, x < 0 ? Ink.dark(g, 0.2) : Ink.light(g, 0.35), 0.05); } Ink.star(c, 0.05, 2.95, 0.16, 6); Ink.ink(c, '#ff8fb0', 0.03); }],
    mushroom: [[-1.6, -0.1, 1.6, 3.2], (c, art, r) => { Ink.shape(c, () => Ink.poly(c, [[-0.34, 0], [0.34, 0], [0.22, 1.9], [-0.22, 1.9]], 0.1), '#fbf0dc', () => { c.fillStyle = 'rgba(120,70,120,.18)'; c.fillRect(-1, 0, 0.9, 3); }, 0.055); const col = r() > 0.5 ? '#e8563f' : '#e79a3a'; Ink.shape(c, () => { c.beginPath(); c.moveTo(-1.45, 1.65); c.bezierCurveTo(-1.3, 3.4, 1.3, 3.4, 1.45, 1.65); c.quadraticCurveTo(0, 1.95, -1.45, 1.65); c.closePath(); }, col, () => { Ink.oval(c, 0.35, 2.7, 0.9, 0.35); c.fillStyle = Ink.light(col, 0.25); c.fill(); for (const p of [[-0.8, 2.15, 0.17], [-0.1, 2.55, 0.22], [0.65, 2.25, 0.19], [0.15, 2.0, 0.11], [1.15, 1.9, 0.1]]) { Ink.oval(c, p[0], p[1], p[2], p[2] * 0.8); c.fillStyle = '#fff6e4'; c.fill(); } }, 0.055); }],
    crystal: [[-1.3, -0.1, 1.3, 2.9], (c, art, r) => { const col = r() > 0.5 ? '#8fe0ff' : '#d79cff'; for (const p of [[-0.5, 0.35, 1.5, 0.28], [0.5, 0.3, 1.8, -0.3], [0, 0.42, 2.7, 0.04]]) { c.save(); c.translate(p[0], 0); c.rotate(p[3]); Ink.shape(c, () => Ink.poly(c, [[-p[1] * 0.7, -0.1], [p[1] * 0.7, -0.1], [p[1], p[2] * 0.75], [0, p[2]], [-p[1], p[2] * 0.72]]), col, () => { Ink.poly(c, [[0.05, -0.1], [p[1], -0.1], [p[1], p[2]], [0.05, p[2]]]); c.fillStyle = Ink.dark(col, 0.25); c.fill(); }, 0.05); c.restore(); } }],
    bush: [[-0.9, -0.1, 0.9, 1.15], (c, art, r) => { crown(c, [[-0.42, 0.28, 0.32], [0.42, 0.3, 0.34], [0, 0.5, 0.42]], art.leaf[r() > 0.5 ? 0 : 2], art); if (r() > 0.4) for (let i = 0; i < 6; i++) { Ink.circle(c, -0.5 + r(), 0.2 + r() * 0.55, 0.05); c.fillStyle = '#ff6f7d'; c.fill(); } }],
    flowers: [[-0.5, -0.06, 0.5, 0.75], (c, art, r) => { for (let i = 0; i < 4; i++) { const x = -0.34 + i * 0.22, h = 0.3 + r() * 0.28, col = ['#ff7d9c', '#ffd23f', '#ffffff', '#a98bf0'][Math.floor(r() * 4)]; Ink.curve(c, [[x, 0], [x + 0.03, h * 0.5], [x + 0.05, h]]); Ink.stroke(c, art.leaf[2], 0.035); for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; Ink.circle(c, x + 0.05 + Math.cos(q) * 0.062, h + Math.sin(q) * 0.062, 0.048); c.fillStyle = col; c.fill(); } Ink.circle(c, x + 0.05, h, 0.04); c.fillStyle = col === '#ffd23f' ? '#e07a2a' : '#ffbe2e'; c.fill(); } }],
    grass: [[-0.35, -0.05, 0.35, 0.6], (c, art, r) => { for (let i = 0; i < 7; i++) { const x = -0.22 + i * 0.07, h = 0.25 + r() * 0.28, d = (i - 3) * 0.05; Ink.poly(c, [[x - 0.035, 0], [x + 0.035, 0], [x + d, h]]); c.fillStyle = i % 2 ? art.leaf[0] : art.leaf[1]; c.fill(); } }],
    fence: [[-1.1, -0.05, 1.1, 0.95], (c) => { for (const y of [0.32, 0.62]) { Ink.box(c, -1.05, y, 1.05, y + 0.12, 0.02); Ink.ink(c, '#d9a56a', 0.035, '#7a5140'); } for (const x of [-0.8, 0, 0.8]) { Ink.poly(c, [[x - 0.08, 0], [x + 0.08, 0], [x + 0.08, 0.78], [x, 0.88], [x - 0.08, 0.78]]); Ink.ink(c, '#e9bd83', 0.035, '#7a5140'); } }],
    hay: [[-0.62, -0.05, 0.62, 1.15], (c) => { c.scale(0.8, 0.8); Ink.shape(c, () => Ink.circle(c, 0, 0.54, 0.52), '#f2cb62', () => { for (const k of [0.38, 0.24, 0.1]) { Ink.circle(c, 0.02, 0.54, k); Ink.stroke(c, '#cf9a3a', 0.035); } }, 0.05, '#8f6430'); }],
    stone: [[-0.5, -0.06, 0.5, 0.6], (c, art, r) => { const s = art.stone[0]; Ink.shape(c, () => Ink.poly(c, [[-0.42, 0], [0.42, 0], [0.36, 0.26], [0.08, 0.48], [-0.28, 0.36]], 0.09), s, () => { Ink.poly(c, [[-0.5, -0.1], [0.1, -0.1], [-0.1, 0.3], [-0.4, 0.4]]); c.fillStyle = art.stone[1]; c.fill(); Ink.oval(c, 0.12, 0.36, 0.13, 0.05, -0.4); c.fillStyle = Ink.light(s, 0.5); c.fill(); }, 0.045, Ink.dark(art.stone[1], 0.45)); }],
    stump: [[-0.5, -0.06, 0.5, 0.6], (c, art) => { Ink.poly(c, [[-0.36, 0], [0.36, 0], [0.26, 0.42], [-0.26, 0.42]], 0.03); Ink.ink(c, art.trunk, 0.045); Ink.oval(c, 0, 0.43, 0.27, 0.08); Ink.ink(c, '#efc48b', 0.04); }],
    mushrooms: [[-0.5, -0.05, 0.5, 0.75], (c, art, r) => { for (const p of [[-0.2, 0.34, 0.2], [0.18, 0.52, 0.26], [0.36, 0.22, 0.13]]) { Ink.box(c, p[0] - p[2] * 0.25, 0, p[0] + p[2] * 0.25, p[1], 0.03); Ink.ink(c, '#fbf0dc', 0.03); c.beginPath(); c.arc(p[0], p[1] - 0.03, p[2], 0, Math.PI); c.closePath(); Ink.ink(c, '#e8563f', 0.035); Ink.circle(c, p[0] + p[2] * 0.2, p[1] + p[2] * 0.45, p[2] * 0.17); c.fillStyle = '#fff6e4'; c.fill(); } }],
    drift: [[-1.2, -0.05, 1.2, 0.6], (c) => { Ink.blob(c, [[-1.3, -0.05], [-0.5, 0.42], [0.2, 0.5], [0.9, 0.25], [1.3, -0.05]]); Ink.ink(c, '#ffffff', 0.04, '#a9c2e6'); }]
  };
  // kinds a region names before they are drawn: the nearest that exists
  const NEAR = { arch: 'stone', windmill: 'fir', fern: 'grass', cactusS: 'bush', tumble: 'bush', skull: 'stone', crystalS: 'crystal', ventS: 'stone', snowman: 'drift', cairn: 'stone', flags: 'fence', flagS: 'stone', crater: 'stone' };
  const plantKind = (k) => (PLANT[k] ? k : PLANT[NEAR[k]] ? NEAR[k] : 'stone');
  function plant(kind, art, variant = 0) { const k = plantKind(kind), p = PLANT[k]; return Sprites.get('pl|' + art.n + k + variant, p[0], (c) => {
    p[1](c, art, Ink.rng(variant * 31 + k.length * 7 + 3));          // then a breath of the region's air, so that the machine stays in front
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = Ink.alpha(art.haze, p[0][3] > 2 ? 0.26 : k === 'flowers' ? 0 : 0.14); c.fillRect(-9, -9, 18, 18); c.globalCompositeOperation = 'source-over';
  }, p[0][3] > 2 ? 0.8 : 1); }

  // small things under the ground, for those who look: kinds of art.bury
  const BURY = {
    bone(c) { for (const s of [-1, 1]) for (const d of [-1, 1]) { Ink.circle(c, s * 0.24, d * 0.06, 0.08); c.fill(); } c.fillRect(-0.24, -0.045, 0.48, 0.09); },
    shell(c) { c.beginPath(); for (let i = 0; i < 40; i++) { const q = i * 0.36, r = 0.03 + i * 0.0055; c[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } Ink.stroke(c, c.fillStyle, 0.06); },
    roots(c) { for (const p of [[-0.3, -0.5], [0.05, -0.7], [0.35, -0.45]]) { Ink.curve(c, [[0, 0.3], [p[0] * 0.3, 0], [p[0], p[1]]]); Ink.stroke(c, c.fillStyle, 0.06); } },
    pot(c) { Ink.blob(c, [[-0.16, 0.2], [-0.3, 0], [-0.14, -0.26], [0.14, -0.26], [0.3, 0], [0.16, 0.2]]); c.fill(); c.fillRect(-0.18, 0.16, 0.36, 0.08); },
    ember(c) { Ink.poly(c, [[-0.2, -0.05], [0.02, -0.2], [0.22, 0], [0.05, 0.2]], 0.03); c.fillStyle = '#ff7a3a'; c.fill(); Ink.circle(c, 0, 0, 0.08); c.fillStyle = '#ffd96a'; c.fill(); }
  };
  const bury = (kind, art) => Sprites.get('bu|' + art.n + kind, [-0.5, -0.75, 0.5, 0.45], (c) => { c.fillStyle = Ink.light(art.soil[1], kind === 'roots' ? 0.12 : 0.34); (BURY[kind] || BURY.bone)(c); }, 0.8);

  return { pic, coin, floating, mailbox, cow, plant, bury, signOf: SIGN_OF, SIGNS: Object.keys(SIGNS), PLANTS: Object.keys(PLANT) };
})();
