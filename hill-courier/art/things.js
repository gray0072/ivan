// What stands on the road and beside it: coins, cans, mailboxes, signs, cows, boulders, logs, parcels, houses.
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
    house(c, k, glass = '#ffe48a') {          // a cosy village house; k picks the colours
      const wall = ['#fff0d2', '#fbe0c0', '#e6f0e2', '#f6e3ea'][k % 4], roof = ['#e2604a', '#5c86c4', '#c9763a', '#6f9f58'][k % 4];
      Ink.shape(c, () => Ink.box(c, -1.35, 0, 1.35, 1.75, 0.03), wall, () => { c.fillStyle = 'rgba(120,60,120,.13)'; c.fillRect(-1.4, 0, 1.0, 2); c.fillStyle = '#b9a6a0'; c.fillRect(-2, 0, 4, 0.24); c.strokeStyle = '#8b7780'; c.lineWidth = 0.03; for (let x = -1.3; x < 1.4; x += 0.34) c.strokeRect(x, -0.1, 0.34, 0.34); });
      Ink.box(c, 0.55, 2.3, 0.88, 3.15, 0.02); Ink.ink(c, '#c98a72', W); Ink.box(c, 0.5, 3.05, 0.93, 3.2, 0.02); Ink.ink(c, '#a2624f', W);
      Ink.shape(c, () => Ink.poly(c, [[-1.68, 1.62], [1.68, 1.62], [0.95, 2.85], [-0.95, 2.85]], 0.07), roof, () => { c.strokeStyle = Ink.dark(roof, 0.25); c.lineWidth = 0.035; for (let r = 0; r < 4; r++) for (let x = -1.8 + (r % 2) * 0.17; x < 1.8; x += 0.34) { c.beginPath(); c.arc(x, 1.86 + r * 0.3, 0.17, Math.PI, 0); c.stroke(); } c.fillStyle = Ink.alpha('#fff6d0', 0.3); c.fillRect(-2, 2.68, 4, 0.12); c.fillStyle = 'rgba(60,20,90,.16)'; Ink.poly(c, [[-1.8, 1.5], [-0.7, 1.5], [-0.5, 2.9], [-1.2, 2.9]]); c.fill(); });
      Ink.shape(c, () => Ink.box(c, -0.3, 0, 0.3, 1.1, [0.01, 0.01, 0.28, 0.28]), '#8a5a3c', () => { c.fillStyle = '#a97449'; c.fillRect(-0.05, 0, 0.1, 1.2); }); Ink.circle(c, 0.17, 0.52, 0.04); c.fillStyle = '#ffd34d'; c.fill();
      for (const x of [-0.88, 0.88]) { Ink.box(c, x - 0.24, 0.62, x + 0.24, 1.22, 0.02); Ink.ink(c, '#fffaf0', W); Ink.box(c, x - 0.18, 0.68, x + 0.18, 1.16, 0.01); c.fillStyle = glass; c.fill(); c.beginPath(); c.moveTo(x, 0.64); c.lineTo(x, 1.2); c.moveTo(x - 0.2, 0.92); c.lineTo(x + 0.2, 0.92); Ink.stroke(c, '#fffaf0', 0.045);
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
    slow(c) { c.beginPath(); c.arc(0, -0.04, 0.2, Math.PI, 0, true); Ink.stroke(c, LINE, 0.055); ln(c, [[0, -0.06], [-0.13, 0.06]], 0.05); },
    ice(c) { for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI / 3, u = Math.cos(a), v = Math.sin(a); ln(c, [[-0.24 * u, -0.24 * v], [0.24 * u, 0.24 * v]], 0.05); for (const k of [-0.15, 0.15]) for (const t of [-0.9, 0.9]) ln(c, [[k * u, k * v], [k * u + Math.sign(k) * 0.09 * Math.cos(a + t), k * v + Math.sign(k) * 0.09 * Math.sin(a + t)]], 0.035); } },
    // no horn: somebody sleeps
    bear(c) { SIGNS.horn(c); ln(c, [[-0.21, 0.21], [0.21, -0.21]], 0.1); c.beginPath(); c.moveTo(-0.2, 0.2); c.lineTo(0.2, -0.2); Ink.stroke(c, '#e2503f', 0.055); },
    snow(c) { ln(c, [[-0.27, 0.14], [0.22, -0.2]], 0.055); for (const [x, y, r] of [[-0.02, 0.12, 0.11], [0.17, -0.02, 0.07], [-0.17, 0.2, 0.05]]) { Ink.circle(c, x, y, r); c.fillStyle = LINE; c.fill(); } },
    sand(c) { c.beginPath(); c.arc(0, -0.02, 0.15, -0.35, Math.PI + 0.35); Ink.stroke(c, LINE, 0.06); Ink.circle(c, 0, 0, 0.035); c.fillStyle = LINE; c.fill(); for (const x of [-0.27, 0.11]) ln(c, [[x, -0.06], [x + 0.16, -0.06]], 0.05); ln(c, [[-0.2, -0.18], [0.2, -0.18]], 0.05); },      // a wheel half sunk
    rocks(c) { for (const [x, y, r] of [[-0.12, 0.13, 0.08], [0.09, 0.03, 0.1], [-0.06, -0.12, 0.09]]) { Ink.circle(c, x, y, r); c.fillStyle = LINE; c.fill(); } ln(c, [[-0.25, -0.24], [0.25, -0.24]], 0.05); },
    loop(c) { c.beginPath(); c.arc(0, 0.04, 0.17, 0, TAU); Ink.stroke(c, LINE, 0.06); ln(c, [[-0.27, -0.16], [0.27, -0.16]], 0.05); ln(c, [[-0.06, 0.29], [-0.01, 0.21], [-0.09, 0.15]], 0.045); },
    // up the wall and back along the ceiling
    ceiling(c) { c.beginPath(); c.moveTo(-0.24, -0.18); c.lineTo(0.04, -0.18); c.arc(0.04, 0, 0.18, -Math.PI / 2, Math.PI / 2); c.lineTo(-0.16, 0.18); Ink.stroke(c, LINE, 0.06); ln(c, [[-0.08, 0.28], [-0.19, 0.18], [-0.08, 0.08]], 0.05); },
    wall(c) { Ink.box(c, 0.08, -0.22, 0.2, 0.24, 0.02); c.fillStyle = LINE; c.fill(); ln(c, [[-0.24, -0.2], [0.1, -0.2]], 0.05); ln(c, [[-0.08, -0.08], [-0.08, 0.17]], 0.055); ln(c, [[-0.17, 0.08], [-0.08, 0.19], [0.01, 0.08]], 0.05); },
    hot(c) { c.beginPath(); c.moveTo(0, -0.23); c.bezierCurveTo(-0.24, -0.22, -0.22, 0.02, -0.09, 0.1); c.bezierCurveTo(-0.08, 0.02, -0.02, 0.02, -0.02, 0.06); c.bezierCurveTo(0, 0.14, -0.04, 0.2, 0.03, 0.28); c.bezierCurveTo(0.05, 0.12, 0.2, 0.08, 0.19, -0.08); c.bezierCurveTo(0.18, -0.19, 0.1, -0.23, 0, -0.23); c.closePath(); c.fillStyle = LINE; c.fill(); Ink.oval(c, 0.01, -0.13, 0.06, 0.08); c.fillStyle = '#ffd23f'; c.fill(); },
    lava(c) { c.save(); c.translate(-0.1, 0.03); c.scale(0.8, 0.8); SIGNS.hot(c); c.restore(); ln(c, [[0.17, -0.18], [0.17, 0.17]], 0.05); ln(c, [[0.09, 0.09], [0.17, 0.19], [0.25, 0.09]], 0.045); },
    wind(c) { for (const [y, x, r] of [[0.07, 0.05, 0.07], [-0.03, 0.14, -0.07]]) { c.beginPath(); c.moveTo(-0.26, y); c.lineTo(x, y); c.arc(x, y + r, Math.abs(r), r > 0 ? -Math.PI / 2 : Math.PI / 2, r > 0 ? Math.PI * 0.8 : -Math.PI * 0.8, r < 0); Ink.stroke(c, LINE, 0.05); } ln(c, [[-0.18, -0.13], [0.0, -0.13]], 0.05); },
    // two kinds of wheels: a studded one and a smooth one
    gears(c) { for (const x of [-0.14, 0.15]) { Ink.circle(c, x, 0, 0.1); Ink.stroke(c, LINE, 0.06); } for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ln(c, [[-0.14 + 0.11 * Math.cos(a), 0.11 * Math.sin(a)], [-0.14 + 0.17 * Math.cos(a), 0.17 * Math.sin(a)]], 0.04); } },
    weight(c) { Ink.poly(c, [[-0.2, -0.2], [0.2, -0.2], [0.13, 0.08], [-0.13, 0.08]], 0.02); c.fillStyle = LINE; c.fill(); c.beginPath(); c.arc(0, 0.12, 0.07, 0, TAU); Ink.stroke(c, LINE, 0.045); },
    boards(c) { ln(c, [[-0.27, 0.03], [-0.03, 0.03], [0.03, -0.1]], 0.06); ln(c, [[0.27, 0.03], [0.09, 0.03], [0.05, -0.05]], 0.06); for (const x of [-0.2, 0.2]) ln(c, [[x, 0.03], [x, -0.18]], 0.045); }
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

  return { pic, coin, floating, mailbox, cow, house: PIC.house, signOf: SIGN_OF, SIGNS: Object.keys(SIGNS) };
})();
