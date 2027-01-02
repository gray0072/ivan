// What bars the road, as one sees it (sim/barriers.js): the post barrier with its hut, its bell and the big board (a scale, or a lock with two arms), the fence with the sleeping hen, the reeds of a bog,
// the cloud of bad air with its canary, the post with the winch's hook. A layer of render/render.js; World metres, y up. BarrierArt.tag draws the small sign of each of them on a strip or a profile.

const BarrierArt = (() => {
  const { LINE, W } = Ink, H = Ink.hash, TAU = Math.PI * 2, tr = (s, p) => (globalThis.tr ? globalThis.tr(s, p) : s.replace(/\{(\w+)\}/g, (a, k) => (p && p[k] !== undefined ? p[k] : a)));
  const num = (v, d) => (typeof I18N !== 'undefined' ? I18N.num(v, d) : Number(v).toFixed(d));
  const RED = '#e8463a', CREAM = '#fff6e2', FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const LAMP = { wait: '#ffb53d', come: '#ffe45a', no: '#ff4a3d', go: '#7df25a' };
  // the far end of an arm lies behind the road, the near one in front of it: one metre across the road is this much on the picture
  const ACROSS = [0.44, -0.1], ARM = 2.9;

  // text in metres, h high, its middle at x, y
  function word(c, s, x, y, h, fill = LINE, edge = null, most = 0) {
    c.save(); c.translate(x, y); c.scale(h / 100, -h / 100); c.font = '900 125px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (most) { const w = c.measureText(s).width * h / 100; if (w > most) c.scale(most / w, most / w); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = 22; c.lineJoin = 'round'; c.strokeText(s, 0, 6); } c.fillStyle = fill; c.fillText(s, 0, 6); c.restore();
  }
  // the words on the board: what it asks for, in one line
  const limit = (q) => (q.max ? tr('up to {n} kg', { n: q.max }) : q.min ? tr('from {n} kg', { n: q.min }) : q.len ? tr('up to {n} m', { n: num(q.len, 1) }) : q.reach ? tr('from {n} m', { n: num(q.reach, 1) }) : 'STOP');
  // the same for the pieces that look at the shape: a short word with its unit
  const size = (q) => (q.type === 'beam' || q.type === 'roof' ? tr('{n} m', { n: num(q.h, 1) }) : tr('{n} cm', { n: Math.round((q.type === 'grid' ? q.r * 2 : q.h) * 100) }));

  const PIC = {
    hut(c) {                                   // the post's hut: a box with a bell on its roof
      Ink.shape(c, () => Ink.box(c, -0.62, 0, 0.62, 1.5, 0.03), '#ffd23f', () => { c.fillStyle = '#f2ae2c'; c.fillRect(-0.7, 0, 0.5, 1.6); c.fillStyle = RED; c.fillRect(-0.7, 0, 1.4, 0.34); c.fillStyle = '#c23240'; c.fillRect(-0.7, 0, 0.5, 0.34); });
      Ink.box(c, -0.36, 0.66, 0.36, 1.22, 0.04); Ink.ink(c, '#8fe0f2', W); c.beginPath(); c.moveTo(-0.3, 0.8); c.lineTo(-0.05, 1.16); Ink.stroke(c, '#e2faff', 0.06); Ink.box(c, -0.44, 0.56, 0.44, 0.68, 0.02); Ink.ink(c, '#a86a3c', 0.045);
      Ink.shape(c, () => Ink.poly(c, [[-0.84, 1.42], [0.84, 1.42], [0.6, 1.82], [-0.6, 1.82]], 0.05), RED, () => { c.fillStyle = '#ff7f68'; c.fillRect(-1, 1.7, 2, 0.14); });
      for (const x of [-0.2, 0.2]) { c.beginPath(); c.moveTo(x, 1.8); c.lineTo(x * 0.8, 2.36); Ink.stroke(c, LINE, 0.09); Ink.stroke(c, '#a86a3c', 0.04); } Ink.box(c, -0.27, 2.32, 0.27, 2.41, 0.02); Ink.ink(c, '#a86a3c', 0.04);
    },
    board(c, lock) {                           // the sign: two legs, a wide board; the words are written on it live
      for (const x of [-1.15, 1.15]) { Ink.box(c, x - 0.07, 0, x + 0.07, 2.5, 0.02); Ink.ink(c, '#a86a3c', 0.045); }
      Ink.shape(c, () => Ink.box(c, -1.55, 2.25, 1.55, 3.5, 0.12), CREAM, () => { c.fillStyle = RED; c.fillRect(-1.6, 3.36, 3.2, 0.2); c.fillRect(-1.6, 2.2, 3.2, 0.13); c.fillStyle = 'rgba(120,60,120,.1)'; c.fillRect(-1.6, 2.3, 3.2, 0.12); });
      c.save(); c.translate(-1.08, 2.98); c.scale(0.95, 0.95);
      if (lock === 'len') { for (const x of [-0.34, 0.34]) { c.beginPath(); c.moveTo(x, -0.2); c.lineTo(x, 0.2); Ink.stroke(c, RED, 0.08); } c.beginPath(); c.moveTo(-0.24, 0); c.lineTo(0.24, 0); for (const s of [-1, 1]) { c.moveTo(s * 0.13, 0.1); c.lineTo(s * 0.25, 0); c.lineTo(s * 0.13, -0.1); } Ink.stroke(c, LINE, 0.055); } else {
        Ink.poly(c, [[-0.3, -0.26], [0.3, -0.26], [0.2, 0.12], [-0.2, 0.12]], 0.03); c.fillStyle = LINE; c.fill(); c.beginPath(); c.arc(0, 0.19, 0.1, 0, TAU); Ink.stroke(c, LINE, 0.06); word(c, 'kg', 0, -0.07, 0.17, CREAM);
      }
      c.restore();
    },
    stop(c) { Ink.box(c, -0.05, 0, 0.05, 2.1, 0.01); Ink.ink(c, '#a86a3c', 0.045); const p = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; p.push([Math.cos(a) * 0.66, 2.6 + Math.sin(a) * 0.66]); } Ink.poly(c, p, 0.04); Ink.ink(c, RED, 0.06); Ink.poly(c, p.map((q) => [q[0] * 0.88, 2.6 + (q[1] - 2.6) * 0.88]), 0.04); Ink.stroke(c, '#ffffff', 0.05); word(c, 'STOP', 0, 2.6, 0.36, '#ffffff'); },
    plate(c, w) { Ink.box(c, -w / 2, -0.12, w / 2, 0.06, 0.03); Ink.ink(c, '#aab4c6', 0.045); c.beginPath(); for (let x = -w / 2 + 0.25; x < w / 2; x += 0.3) { c.moveTo(x, -0.05); c.lineTo(x + 0.12, 0.02); } Ink.stroke(c, '#7c879c', 0.035); },
    button(c, w, on) {                         // a button for a wheel, up or pressed
      Ink.box(c, -w / 2 - 0.08, -0.12, w / 2 + 0.08, 0.03, 0.03); Ink.ink(c, '#5f6a80', 0.045); Ink.box(c, -w / 2, -0.02, w / 2, on ? 0.05 : 0.13, 0.05); Ink.ink(c, on ? '#5fce4a' : RED, 0.045); Ink.box(c, -w / 2 + 0.07, on ? 0.01 : 0.08, w / 2 - 0.07, on ? 0.035 : 0.11, 0.01); c.fillStyle = on ? '#c4ff9e' : '#ff9a82'; c.fill();
    },
    post(c, h) { Ink.box(c, -0.11, -0.3, 0.11, h, 0.03); Ink.ink(c, '#b8794a', W); Ink.box(c, -0.07, -0.25, -0.01, h - 0.05); c.fillStyle = '#dba06a'; c.fill(); Ink.box(c, -0.2, h - 0.06, 0.2, h + 0.1, 0.03); Ink.ink(c, '#8a5a3c', 0.045); },
    // a low sign with a picture of what it means: under the beam, over the stumps, a wheel on bars
    sign(c, kind) {
      Ink.box(c, -0.05, -0.1, 0.05, 1.5, 0.01); Ink.ink(c, '#a86a3c', 0.045); Ink.box(c, -0.92, 1.3, 0.92, 2.02, 0.1); Ink.ink(c, CREAM, W); Ink.box(c, -0.86, 1.36, 0.86, 1.96, 0.07); Ink.stroke(c, RED, 0.05);
      c.save(); c.translate(-0.54, 1.66);
      const ends = (y0, y1) => { c.beginPath(); c.moveTo(0, y0); c.lineTo(0, y1); c.moveTo(-0.07, y0 + 0.08); c.lineTo(0, y0); c.lineTo(0.07, y0 + 0.08); c.moveTo(-0.07, y1 - 0.08); c.lineTo(0, y1); c.lineTo(0.07, y1 - 0.08); Ink.stroke(c, LINE, 0.05); };
      if (kind === 'beam') { c.beginPath(); c.moveTo(-0.2, 0.2); c.lineTo(0.2, 0.2); Ink.stroke(c, RED, 0.08); ends(-0.22, 0.12); } else if (kind === 'ice' || kind === 'boards') { const ice = kind === 'ice'; c.beginPath(); c.moveTo(-0.24, -0.02); c.lineTo(-0.05, -0.02); c.lineTo(0.02, -0.12); c.moveTo(0.24, -0.02); c.lineTo(0.06, -0.02); c.lineTo(-0.01, -0.12); Ink.stroke(c, ice ? '#3f9fdc' : '#a86a3c', ice ? 0.08 : 0.1); if (ice) { c.beginPath(); c.moveTo(-0.22, -0.23); c.quadraticCurveTo(-0.1, -0.17, 0, -0.23); c.quadraticCurveTo(0.1, -0.29, 0.22, -0.23); Ink.stroke(c, '#2f6fae', 0.045); } Ink.poly(c, [[-0.15, 0.06], [0.15, 0.06], [0.1, 0.22], [-0.1, 0.22]], 0.02); c.fillStyle = LINE; c.fill(); } else if (kind === 'stumps') { Ink.box(c, -0.2, -0.24, 0.02, 0.08, 0.02); Ink.ink(c, '#b8794a', 0.035); c.beginPath(); c.moveTo(-0.24, 0.19); c.lineTo(0.24, 0.19); Ink.stroke(c, RED, 0.07); c.translate(0.14, 0); ends(-0.24, 0.13); } else { Ink.circle(c, 0, 0.03, 0.19); Ink.stroke(c, LINE, 0.075); Ink.circle(c, 0, 0.03, 0.045); c.fillStyle = LINE; c.fill(); c.beginPath(); for (const x of [-0.2, 0, 0.2]) { c.moveTo(x, -0.25); c.lineTo(x, -0.22); } Ink.stroke(c, RED, 0.08); }
      c.restore();
    },
    stump(c, v) {                              // v: kind + its height in cm * 10
      const h = Math.floor(v / 10) / 100, k = v % 10, w = 0.23, moon = k > 3, [bark, shade, line, cut, ring] = moon ? ['#a79fc2', '#8a82a8', '#6f678e', '#dcd7ec', '#a79fc2'] : ['#a5683f', '#87502f', '#7a4a30', '#f0cf96', '#c99a5c'];      // on the Moon they are of stone, nothing grows on them
      Ink.blob(c, [[-w - 0.13, -0.06], [-w - 0.02, 0.07], [0, 0.03], [w + 0.03, 0.08], [w + 0.15, -0.06], [0, -0.1]]); Ink.ink(c, line, 0.045);
      Ink.shape(c, () => Ink.poly(c, [[-w - 0.03, -0.04], [w + 0.03, -0.04], [w, h - 0.05], [-w, h - 0.05]], 0.02), bark, () => { c.fillStyle = shade; c.fillRect(-w - 0.05, -0.1, 0.13, h); c.beginPath(); for (const x of [-0.05, 0.1]) { c.moveTo(x, 0.04); c.lineTo(x + 0.02, h * 0.62); } Ink.stroke(c, line, 0.025); });
      Ink.oval(c, 0, h - 0.055, w, 0.075); Ink.ink(c, cut, 0.045); Ink.oval(c, 0.01, h - 0.055, w * 0.55, 0.036); Ink.stroke(c, ring, 0.022);
      if (k === 1) { c.beginPath(); c.moveTo(0.12, h - 0.03); c.quadraticCurveTo(0.13, h + 0.08, 0.2, h + 0.12); Ink.stroke(c, LINE, 0.045); Ink.oval(c, 0.23, h + 0.13, 0.085, 0.045, 0.4); Ink.ink(c, '#8fd648', 0.03); } else if (k === 2) { Ink.box(c, w + 0.06, -0.06, w + 0.13, 0.1, 0.01); Ink.ink(c, CREAM, 0.03); c.beginPath(); c.arc(w + 0.095, 0.09, 0.12, 0, Math.PI); c.closePath(); Ink.ink(c, RED, 0.035); Ink.circle(c, w + 0.07, 0.15, 0.022); c.fillStyle = '#fff'; c.fill(); }
    },
    fence(c, h, a = 0) {                       // a low fence across the road, a: rad it leans, every board round its own foot
      const n = 4, sx = Math.sin(a) * h, sy = Math.max(0.12, Math.cos(a)) * h, at = (i, y) => [(-1.45 + i * 2.9 / n) * ACROSS[0] + sx * y, (-1.45 + i * 2.9 / n) * ACROSS[1] + sy * y], l = Math.hypot(sx, sy), wx = 0.085 * sy / l, wy = -0.085 * sx / l;
      for (const y of [0.34, 0.74]) { c.beginPath(); const p = at(0, y), q = at(n, y); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); Ink.stroke(c, LINE, 0.17); Ink.stroke(c, '#d79a5a', 0.09); }
      for (let i = 0; i <= n; i++) { const f = at(i, 0), t = at(i, 1), s = at(i, 0.88); Ink.poly(c, [[f[0] - wx, f[1] - wy], [f[0] + wx, f[1] + wy], [s[0] + wx, s[1] + wy], t, [s[0] - wx, s[1] - wy]]); Ink.ink(c, i % 2 ? '#e8b070' : '#f2c284', 0.045); }
    },
    hook(c, h) { c.beginPath(); c.moveTo(-0.55, 0); c.lineTo(0, h * 0.72); Ink.stroke(c, LINE, 0.16); Ink.stroke(c, '#8a5a3c', 0.08); Ink.box(c, -0.11, -0.25, 0.11, h + 0.22, 0.03); Ink.ink(c, '#b8794a', W); Ink.box(c, -0.14, h - 0.16, 0.14, h + 0.06, 0.02); Ink.ink(c, '#aab4c6', 0.04); c.beginPath(); c.arc(-0.2, h - 0.08, 0.15, 0.5, TAU * 0.93); Ink.stroke(c, LINE, 0.13); Ink.stroke(c, '#ffd23f', 0.065);
      Ink.poly(c, [[0.02, h + 0.24], [0.02, h + 0.86], [0.66, h + 0.64]], 0.04); Ink.ink(c, '#ff8d3c', 0.045); c.beginPath(); c.moveTo(0, h + 0.1); c.lineTo(0, h + 0.9); Ink.stroke(c, LINE, 0.055); },
    reeds(c, v) { const r = Ink.rng(v * 31 + 7); for (let i = 0; i < 7; i++) { const x = -0.5 + i * 0.16 + r() * 0.08, h = 0.55 + r() * 0.7, b = (r() - 0.5) * 0.4; c.beginPath(); c.moveTo(x, -0.1); c.quadraticCurveTo(x + b * 0.2, h * 0.6, x + b, h); Ink.stroke(c, LINE, 0.085); Ink.stroke(c, i % 2 ? '#8fb347' : '#6f9a3e', 0.045); if (i % 3 === v % 3) { Ink.box(c, x + b - 0.055, h - 0.06, x + b + 0.055, h + 0.26, 0.05); Ink.ink(c, '#8a5430', 0.035); } } },
    moss(c, v) { Ink.oval(c, 0, 0, 0.5 + v * 0.12, 0.12); Ink.ink(c, '#a5c04e', 0.035, '#3f5a30'); Ink.oval(c, -0.1, 0.03, 0.25, 0.04); c.fillStyle = '#cfe07a'; c.fill(); for (const x of [0.05, 0.18]) { c.beginPath(); c.moveTo(x, 0.05); c.lineTo(x + 0.03, 0.22); Ink.stroke(c, LINE, 0.025); Ink.circle(c, x + 0.03, 0.24, 0.045); Ink.ink(c, RED, 0.02); } },
    // what the bog has kept: a wagon wheel, a boot
    wheel(c) { c.save(); c.beginPath(); c.rect(-1, 0, 2, 1.4); c.clip(); c.translate(0, 0.16); c.rotate(0.3); Ink.circle(c, 0, 0, 0.72); Ink.stroke(c, LINE, 0.25); Ink.circle(c, 0, 0, 0.72); Ink.stroke(c, '#a5683f', 0.14); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; c.moveTo(Math.cos(a) * 0.66, Math.sin(a) * 0.66); c.lineTo(-Math.cos(a) * 0.66, -Math.sin(a) * 0.66); } Ink.stroke(c, LINE, 0.16); Ink.stroke(c, '#c98a52', 0.075); Ink.circle(c, 0, 0, 0.17); Ink.ink(c, '#8a5a3c', 0.05); c.restore(); Ink.blob(c, [[-0.95, -0.05], [-0.6, 0.1], [0, 0.04], [0.6, 0.11], [0.95, -0.05], [0, -0.1]]); Ink.ink(c, '#6f9a3e', 0.035, '#2c4030'); },
    boot(c) { c.save(); c.beginPath(); c.rect(-0.6, 0.02, 1.2, 1); c.clip(); c.rotate(-0.28); Ink.poly(c, [[-0.17, -0.2], [0.17, -0.2], [0.2, 0.55], [-0.2, 0.55]], 0.05); Ink.ink(c, '#e8b33a', W); c.fillStyle = '#ffdb78'; c.fillRect(-0.11, -0.1, 0.07, 0.56); Ink.box(c, -0.24, 0.5, 0.24, 0.64, 0.05); Ink.ink(c, '#c98b2a', 0.045); c.restore(); Ink.blob(c, [[-0.45, -0.04], [-0.2, 0.1], [0.2, 0.08], [0.48, -0.04], [0, -0.1]]); Ink.ink(c, '#6f9a3e', 0.035, '#2c4030'); },
    puff(c, v) { for (const p of [[-0.6, 0, 0.62], [0.1, 0.18, 0.78], [0.72, -0.02, 0.56]]) { const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], p[2]); const k = v % 2 ? '#9db84f' : '#7d9460'; g.addColorStop(0, Ink.alpha(k, 0.78)); g.addColorStop(0.6, Ink.alpha(k, 0.5)); g.addColorStop(1, Ink.alpha(k, 0)); c.fillStyle = g; c.fillRect(-1.5, -1, 3, 2); } },
    cage(c) {                                  // the miners' bird, with a mask of its own, and a candle that has gone out
      Ink.box(c, -0.05, 0, 0.05, 2.5, 0.01); Ink.ink(c, '#a86a3c', 0.045); c.beginPath(); c.moveTo(0, 2.42); c.lineTo(0.62, 2.42); c.lineTo(0.62, 2.24); c.moveTo(0, 2.3); c.lineTo(-0.5, 2.3); c.lineTo(-0.5, 2.1); Ink.stroke(c, LINE, 0.075);
      c.save(); c.translate(0.62, 1.68); Ink.box(c, -0.36, -0.36, 0.36, 0.52, [0.03, 0.03, 0.34, 0.34]); Ink.ink(c, 'rgba(255,246,214,.5)', 0.05); c.beginPath(); for (const x of [-0.2, 0, 0.2]) { c.moveTo(x, -0.34); c.lineTo(x, 0.48); } Ink.stroke(c, '#8a7a52', 0.022);
      Ink.oval(c, 0, -0.06, 0.2, 0.23); Ink.ink(c, '#ffe14a', 0.045); Ink.circle(c, 0.02, 0.18, 0.15); Ink.ink(c, '#ffe14a', 0.045); Ink.oval(c, 0.14, 0.1, 0.12, 0.1); Ink.ink(c, '#6f7f8c', 0.035); Ink.circle(c, 0.19, 0.09, 0.045); Ink.ink(c, '#3c4650', 0.02); c.beginPath(); c.moveTo(-0.12, 0.2); c.lineTo(0.06, 0.13); Ink.stroke(c, '#4a5560', 0.03);
      for (const x of [0.02, 0.12]) { Ink.circle(c, x, 0.24, 0.05); Ink.ink(c, '#fff', 0.02); Ink.circle(c, x + 0.01, 0.235, 0.024); c.fillStyle = LINE; c.fill(); } c.restore();
      Ink.box(c, -0.66, 1.52, -0.34, 2.06, 0.03); Ink.ink(c, 'rgba(226,240,220,.75)', 0.045); Ink.box(c, -0.7, 2.02, -0.3, 2.1, 0.01); Ink.ink(c, '#5f6a80', 0.03); Ink.box(c, -0.55, 1.54, -0.45, 1.74, 0.01); Ink.ink(c, '#fff3dc', 0.025); c.beginPath(); c.moveTo(-0.5, 1.75); c.lineTo(-0.49, 1.8); Ink.stroke(c, LINE, 0.025);
    }
  };
  const BOX = { hut: [-0.9, -0.05, 0.9, 2.5], board: [-1.62, -0.05, 1.62, 3.58], stop: [-0.72, -0.05, 0.72, 3.32], reeds: [-0.95, -0.15, 0.95, 1.6], moss: [-0.8, -0.18, 0.8, 0.34], puff: [-1.5, -1, 1.5, 1], cage: [-0.78, -0.05, 1.06, 2.56], hook: [-0.7, -0.3, 0.75, 2.5], sign: [-1, -0.15, 1, 2.1], stump: [-0.45, -0.16, 0.48, 1.1], wheel: [-1, -0.14, 1, 1.12], boot: [-0.55, -0.14, 0.55, 0.8] };
  function pic(ctx, kind, arg = '', more = '') { const b = BOX[kind] || (kind === 'post' ? [-0.28, -0.35, 0.28, arg + 0.16] : kind === 'plate' ? [-arg / 2 - 0.05, -0.16, arg / 2 + 0.05, 0.1] : [-0.85, -0.25, 0.85, arg + 0.3]); Sprites.put(ctx, Sprites.get('bar|' + kind + arg + more, b, (c) => PIC[kind](c, arg, more), kind === 'puff' ? 0.5 : 1)); }

  // an arm: pivot on a post behind the road, up: 0..1, bend: m it is pushed out, side: 1 | -1 where it comes down
  function arm(ctx, x, y, up, bend, t, hit, side = 1) {
    const a = Utils.smooth(up) * Math.PI * 0.47, c = Math.cos(a), s = Math.sin(a), wob = hit ? Math.sin(t * 30) * 0.03 : 0, X0 = x - 0.5, Y0 = y + 1.02, at = (k) => [X0 + k * side * (c * ACROSS[0] * ARM + s * 0.18) + bend * 0.85 * Math.sin(k * Math.PI * 0.5), Y0 + k * (c * ACROSS[1] * ARM + s * ARM) + wob * k];
    Ink.box(ctx, X0 - 0.12, y - 0.1, X0 + 0.12, y + 1.16, 0.03); Ink.ink(ctx, '#5f6a80', W); Ink.box(ctx, X0 - 0.07, y, X0 - 0.01, y + 1.1); ctx.fillStyle = '#8f9bb0'; ctx.fill();
    const N = 8, path = (from, to) => { ctx.beginPath(); for (let i = from; i <= to; i++) { const p = at(i / N); ctx[i === from ? 'moveTo' : 'lineTo'](p[0], p[1]); } };
    path(0, N); Ink.stroke(ctx, LINE, 0.28); path(0, N); Ink.stroke(ctx, '#ffffff', 0.18); ctx.lineCap = 'butt'; for (let i = 0; i < N; i += 2) { path(i, i + 1); ctx.strokeStyle = RED; ctx.lineWidth = 0.18; ctx.lineCap = 'butt'; ctx.stroke(); } ctx.lineCap = 'round';
    Ink.circle(ctx, X0, Y0, 0.13); Ink.ink(ctx, '#ffd23f', 0.045);
    const e = at(1); Ink.circle(ctx, e[0], e[1], 0.15); Ink.ink(ctx, RED, 0.05); Ink.circle(ctx, e[0] - 0.03, e[1] + 0.04, 0.05); ctx.fillStyle = '#ffd0c4'; ctx.fill();
  }

  // the hen on the fence: asleep, or quite awake
  function hen(ctx, x, y, t, scared, dir, clap = 0) {
    if (clap) y += Math.abs(Math.sin(clap * 11)) * 0.1;      // clap: s since somebody hopped over it in style
    const wild = scared < 1.6 || clap > 0, f = clap ? Math.sin(clap * 24) : wild ? Math.sin(t * 34) : 0, up = clap ? 0 : wild ? Math.min(1, scared * 5) * (0.55 + 0.12 * Math.sin(t * 9)) * Math.min(1, (1.6 - scared) * 3) : 0;
    ctx.save(); ctx.translate(x, y + up); ctx.scale(dir, 1); if (!wild) ctx.scale(1, 1 + Math.sin(t * 2) * 0.025);
    Ink.blob(ctx, [[-0.42, 0.34], [-0.2, 0.06], [0.14, 0.02], [0.3, 0.22], [0.1, 0.36], [-0.2, 0.34]]); Ink.ink(ctx, '#fffaf0', 0.05); Ink.blob(ctx, [[-0.5, 0.5], [-0.36, 0.2], [-0.24, 0.34]]); Ink.ink(ctx, '#f0dcc4', 0.045);
    if (clap) for (const s of [-1, 1]) { const g = 0.5 + 0.5 * f; Ink.blob(ctx, [[s * 0.05, 0.26], [0.16 + s * 0.05, 0.3 + s * 0.05 + s * g * 0.2], [0.5 - g * 0.04, 0.36 + s * 0.03 + s * g * 0.26], [0.36, 0.25 + s * g * 0.1]]); Ink.ink(ctx, '#f7e6cf', 0.04); } else if (wild) for (const s of [-1, 1]) { Ink.blob(ctx, [[-0.02, 0.24], [s * 0.14 - 0.1, 0.5 + f * 0.24], [s * 0.34 - 0.06, 0.46 + f * 0.34], [0.1, 0.18]]); Ink.ink(ctx, '#f7e6cf', 0.04); } else { Ink.oval(ctx, -0.06, 0.2, 0.17, 0.1, 0.2); Ink.ink(ctx, '#f0dcc4', 0.035); }
    const hx = wild ? 0.27 : 0.2, hy = wild ? 0.46 : 0.3; for (const k of [-0.06, 0.01, 0.08]) { Ink.circle(ctx, hx + k, hy + 0.14, 0.05); Ink.ink(ctx, RED, 0.025); } Ink.circle(ctx, hx, hy, 0.13); Ink.ink(ctx, '#fffaf0', 0.045); Ink.poly(ctx, [[hx + 0.1, hy + 0.04], [hx + 0.25, hy - 0.01], [hx + 0.1, hy - 0.05]]); Ink.ink(ctx, '#ffae2e', 0.03);
    if (wild) { Ink.circle(ctx, hx + 0.03, hy + 0.03, 0.055); Ink.ink(ctx, '#ffffff', 0.02); Ink.circle(ctx, hx + 0.04, hy + 0.03, 0.022); ctx.fillStyle = LINE; ctx.fill(); } else { ctx.beginPath(); ctx.arc(hx + 0.03, hy + 0.03, 0.04, Math.PI, 0); Ink.stroke(ctx, LINE, 0.028); }
    ctx.restore();
    if (!wild) for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i * 0.5) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); word(ctx, 'z', x + dir * (0.34 + k * 0.3), y + 0.5 + k * 0.5, 0.16 + k * 0.1, '#ffffff', LINE); ctx.globalAlpha = 1; }
  }

  // ---------- the small signs for the strip and the profile: CSS pixels, y down, the foot at x, y ----------
  // q: a thing (gate, fence, hook) or a zone of bad air; s: size, top: not higher than this, alarm: the machine does not fit
  // fx, foot: where its post stands when the sign hangs higher or aside
  const said = (q) => (q.type === 'gate' ? (q.max ? '≤ ' + tr('{n} kg', { n: q.max }) : q.min ? '≥ ' + tr('{n} kg', { n: q.min }) : q.len ? '≤ ' + tr('{n} m', { n: num(q.len, 1) }) : q.reach ? '≥ ' + tr('{n} m', { n: num(q.reach, 1) }) : '') : q.type === 'ice' ? '≤ ' + tr('{n} kg', { n: q.max }) : q.type === 'beam' || q.type === 'roof' ? '≤ ' + size(q) : q.type === 'stumps' || q.type === 'grid' ? '≥ ' + size(q) : '');
  const wide = (ctx, text, s) => { ctx.save(); ctx.font = '900 ' + 12 * s + 'px ' + FONT; const w = ctx.measureText(text).width; ctx.restore(); return w + 27 * s; };
  function tag(ctx, x, y, q, s = 1, top = 0, alarm = false, foot = y, fx = x) {
    const text = said(q);
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round'; ctx.font = '900 ' + 12 * s + 'px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = text ? ctx.measureText(text).width + 27 * s : 21 * s, h = 18 * s, b = Math.max(top, y - 12 * s - h), a = x - (text ? 10 * s : w / 2), P = (pts) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](a + p[0] * s, b + p[1] * s)); };
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, foot - 2); ctx.lineTo(x, b + h); ctx.stroke(); ctx.beginPath(); if (q.type === 'gate' && !text) ctx.lineWidth = 1.8; else if (ctx.roundRect) ctx.roundRect(a, b, w, h, 4.5 * s); else ctx.rect(a, b, w, h); ctx.fillStyle = alarm ? '#ffc3b8' : '#fff6e2'; ctx.fill(); ctx.strokeStyle = alarm ? '#d8352a' : LINE; ctx.stroke(); ctx.strokeStyle = LINE;
    if (q.type === 'gate' && !text) { const oct = (r) => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const v = (i + 0.5) * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(v) * r * s, b + (9 + Math.sin(v) * r) * s); } ctx.closePath(); }; oct(10.6); ctx.fillStyle = RED; ctx.fill(); ctx.stroke(); ctx.font = '900 ' + 7 * s + 'px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('STOP', x, b + 9.4 * s); }
    else if (q.type === 'gate') { P([[4, 15], [4, 5]]); ctx.lineWidth = 3 * s; ctx.stroke(); P([[4, 7], [18, 7]]); ctx.lineWidth = 5 * s; ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 2.8 * s; ctx.stroke(); ctx.strokeStyle = '#fff'; P([[8.5, 7], [11, 7]]); ctx.stroke(); P([[14.5, 7], [17, 7]]); ctx.stroke(); } else if (q.type === 'fence') { ctx.lineWidth = 2.2 * s; for (const k of [5, 10.5, 16]) { P([[k, 15], [k, 5]]); ctx.stroke(); } P([[3, 8], [18, 8]]); ctx.stroke(); P([[3, 12], [18, 12]]); ctx.stroke(); } else if (q.type === 'beam') { ctx.lineWidth = 2 * s; P([[4, 16], [4, 3]]); ctx.stroke(); P([[18, 16], [18, 3]]); ctx.stroke(); P([[4, 6], [18, 6]]); ctx.lineWidth = 5 * s; ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 2.8 * s; ctx.stroke(); } else if (q.type === 'stumps') { for (const k of [4, 12]) { P([[k, 15.5], [k, 7.5], [k + 6, 7.5], [k + 6, 15.5]]); ctx.closePath(); ctx.fillStyle = '#a5683f'; ctx.lineWidth = 1.5 * s; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(a + (k + 3) * s, b + 7.5 * s, 3 * s, 1.5 * s, 0, 0, TAU); ctx.fillStyle = '#f0cf96'; ctx.fill(); ctx.stroke(); } } else if (q.type === 'grid') { ctx.lineWidth = 2.4 * s; ctx.beginPath(); ctx.arc(a + 11 * s, b + 7.5 * s, 4.4 * s, 0, TAU); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 2.6 * s; for (const k of [5, 11, 17]) { P([[k, 14.6], [k, 15]]); ctx.stroke(); } } else if (q.type === 'ice') { ctx.strokeStyle = '#3f9fdc'; ctx.lineWidth = 3.4 * s; P([[3, 8], [9, 8], [11.5, 12]]); ctx.stroke(); P([[19, 8], [14, 8], [10.5, 12]]); ctx.stroke(); } else if (q.type === 'roof') { ctx.fillStyle = q.ice ? '#9fe0ff' : q.roots ? '#a5683f' : '#8f84a4'; ctx.lineWidth = 1.6 * s; P([[2.5, 3], [19, 3], [19, 7.5], [16.5, 7.5], [15, 9.5], [13.5, 7.5], [7.5, 7.5], [6, 9.5], [4.5, 7.5], [2.5, 7.5]]); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 1.9 * s; P([[10.7, 9.3], [10.7, 15.2]]); ctx.stroke(); P([[8.7, 11.2], [10.7, 9.2], [12.7, 11.2]]); ctx.stroke(); P([[8.7, 13.4], [10.7, 15.4], [12.7, 13.4]]); ctx.stroke(); }
    else if (q.type === 'hook') {      // a big hook with its eye, and the rope that runs up to it
      const way = (w, c, fn) => { ctx.strokeStyle = c; ctx.lineWidth = w * s; ctx.beginPath(); fn(); ctx.stroke(); }, X = (v) => a + v * s, Y = (v) => b + v * s, rope = () => { ctx.moveTo(X(1.5), Y(15.5)); ctx.quadraticCurveTo(X(5), Y(10.5), X(11.6), Y(4.4)); }, hook = () => { ctx.moveTo(X(12), Y(6)); ctx.lineTo(X(12), Y(8)); ctx.bezierCurveTo(X(18.6), Y(9), X(17.5), Y(15.4), X(12.6), Y(15)); ctx.quadraticCurveTo(X(9.2), Y(14.6), X(9.4), Y(11.2)); };
      way(3.6, LINE, rope); way(1.7, '#f0c27a', rope); way(4.6, LINE, hook); way(2.2, '#ffd23f', hook); ctx.beginPath(); ctx.arc(X(12), Y(4.2), 2.2 * s, 0, TAU); ctx.fillStyle = '#fff6e2'; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 1.7 * s; ctx.stroke();
    } else { ctx.fillStyle = '#8fae58'; ctx.lineWidth = 1.4; ctx.beginPath(); for (const p of [[6.5, 11, 3.6], [11, 8, 4.4], [15, 11, 3.4]]) { ctx.moveTo(a + (p[0] + p[2]) * s, b + p[1] * s); ctx.arc(a + p[0] * s, b + p[1] * s, p[2] * s, 0, TAU); } ctx.stroke(); ctx.fill(); }
    if (text) { ctx.fillStyle = alarm ? '#b81f1a' : LINE; ctx.fillText(text, a + 22 * s, b + h / 2 + 0.5); }
    ctx.restore();
  }
  const roofs = (track) => { const k = regionArt(track.region).block; return Barriers.roofs(track).map((q) => Object.assign(q, { ice: k === 'ice', roots: k === 'roots' })); };
  // while driving there is no room for words: a small striped post on the line for everything that bars the road
  function post(ctx, x, y) { ctx.fillStyle = LINE; ctx.fillRect(x - 3, y - 6, 6, 12); ctx.fillStyle = RED; ctx.fillRect(x - 1.6, y - 4.6, 3.2, 9.2); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1.6, y - 1.5, 3.2, 3); }
  const posts = (track) => track.things.filter((q) => Barriers.TYPES.includes(q.type)).concat(Barriers.roofs(track), Barriers.stretches(track).filter((q) => q.type === 'ice')).map((q) => q.x).sort((a, b) => a - b);
  // all the signs of a road: at(x) -> [px, py]. Returns the places they take, [x0, x1, y] each
  // o.keep: the places of other signs, [x0, x1, y0, y1] each. A sign looks for its own free place: over its barrier, higher, or a little to the side with its post aslant
  function tags(ctx, track, at, o = {}) {
    const list = track.things.filter((q) => Barriers.TYPES.includes(q.type) || q.type === 'hook').concat(roofs(track), track.zones.filter((z) => z.type === 'gas').map((z) => ({ type: 'gas', x: (z.x0 + z.x1) / 2 })), (track.bridges || []).filter((b) => b.ice && b.limitKg).map((b) => ({ type: 'ice', x: (b.x0 + b.x1) / 2, x0: b.x0 - 1, max: b.limitKg })));
    const s = o.size || 1, h = 18 * s, gone = (o.keep || []).slice(), put = [], out = []; list.sort((a, b) => a.x - b.x);
    for (const q of list) {
      if (o.from !== undefined && q.x < o.from || o.to !== undefined && q.x > o.to) continue;
      const p = at(q.x); if (q.type === 'ice') p[1] = at(q.x0)[1]; const text = said(q), w = text ? wide(ctx, text, s) : 21 * s, left = text ? 10 * s : w / 2, base = Math.max(o.top || 0, p[1] - 12 * s - h); let best = null, least = Infinity;
      for (let up = 0; up < 4; up++) for (let i = 0; i < 17; i++) {
        const dx = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 9 * s, y = base - up * (h + 2), x0 = p[0] + dx - left, x1 = x0 + w; if (y < (o.top || 0) || (o.right && (x0 < o.left || x1 > o.right))) continue;
        let c = Math.abs(dx) + up * 26; for (const g of gone) c += Math.max(0, Math.min(x1, g[1]) - Math.max(x0, g[0]) + 2) * Math.max(0, Math.min(y + h, g[3]) - Math.max(y, g[2]) + 1) * 40; if (c < least) { least = c; best = [dx, y, x0, x1]; }
      }
      if (!best) best = [0, base, p[0] - left, p[0] - left + w]; gone.push([best[2], best[3], best[1], best[1] + h]); out.push([best[2], best[3], best[1]]);
      put.push([best[1], () => tag(ctx, p[0] + best[0], best[1] + h + 12 * s, q, s, 0, !!(o.load && Barriers.verdict(q.type === 'ice' ? { type: 'gate', max: q.max } : q, o.load.kg, o.load)), p[1], p[0])]);
    }
    put.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());      // the highest sign first: its post stands behind the lower ones, not across their words
    return out;
  }
  return { RED, tr, num, PIC, pic, arm, hen, word, limit, size, tag, tags, roofs, post, posts, LAMP, ACROSS, ARM };
})();

(() => {
  const { LINE } = Ink, H = Ink.hash, A = BarrierArt, { pic, word, tr, RED } = A;
  let track = null, bogs = [], glass = [], gases = [], sheets = [], lows = [], seen = -1, puffs = [], slime = false;
  function reset(t) { track = t; slime = t.region === 'forest'; bogs = []; gases = []; seen = -1; puffs = []; clapX = hopped = null; }
  function sync() {
    const v = track.version || 0; if (seen === v) return; seen = v; bogs = []; glass = []; const r = track.road;
    const pits = track.zones.filter((z) => z.type === 'pit'); for (let i = 0; i < r.length - 1; i++) if ((r[i][2] === 'bog' || r[i][2] === 'glaze') && !pits.some((z) => r[i][0] > z.x0 - 0.05 && r[i][0] < z.x1 - 0.05)) { const to = r[i][2] === 'bog' ? bogs : glass, l = to[to.length - 1]; if (l && Math.abs(l[1] - r[i][0]) < 0.01) l[1] = r[i + 1][0]; else to.push([r[i][0], r[i + 1][0]]); }
    lows = Barriers.roofs(track); gases = track.zones.filter((z) => z.type === 'gas'); sheets = track.bridges.filter((b) => b.type === 'weak' && b.limitKg && !b.once);
  }
  const ground = (x) => Track.heightAt(track, x), at = (ctx, x, y, fn) => { ctx.save(); ctx.translate(x, y); fn(); ctx.restore(); };
  // the hut stands right of the arm, the board left of it: the machine waits in front of the board
  const places = (q) => ({ hut: q.x + 1.6, board: q.len || q.reach ? q.x - q.room / 2 : q.x - 2.6 });
  const asks = (q) => q.max || q.min || q.len || q.reach, kind = (q) => (q.len || q.reach ? 'len' : 'kg');
  // the two buttons: is a wheel on the front one, on the rear one
  const pressed = (run, q) => { if (q.state === 'past' || !run.car) return [false, false]; const f = Barriers.front(run), b = Barriers.tail(run); return [f > q.x - BARRIER.button && f < q.x + 1.6, b < q.x - q.reach + 0.05 && f > q.x - q.reach - 1.2]; };

  function gate(ctx, q, t, o) {
    const P = places(q), y = q.y, full = asks(q);
    if (q.reach) { const on = pressed(o.run, q); at(ctx, q.x - 0.45, y, () => pic(ctx, 'button', 0.9, on[0])); at(ctx, q.x - q.reach - 0.55, y, () => pic(ctx, 'button', 1.1, on[1])); }
    if (q.max || q.min) at(ctx, q.x - 2.2, y, () => pic(ctx, 'plate', 4.2));
    if (q.len) { ctx.beginPath(); for (let i = 0; i <= Math.floor(q.room * 2); i++) { const x = q.x - i * 0.5; ctx.moveTo(x, y + 0.02); ctx.lineTo(x, y - (i % 2 ? 0.16 : 0.3)); } Ink.stroke(ctx, LINE, 0.1); Ink.stroke(ctx, '#ffe45a', 0.045); }
    at(ctx, P.hut, y, () => pic(ctx, 'hut')); Onlookers.guard(ctx, P.hut, y, q, o, q.state === 'open' || q.state === 'ring' || (q.state === 'past' && o.m.x < q.x + 5));      // he salutes who may pass
    bell(ctx, P.hut, y, q, t);
    at(ctx, P.board, y, () => pic(ctx, full ? 'board' : 'stop', full ? kind(q) : ''));
    lights(ctx, q, t);
  }
  function bell(ctx, x, y, q, t) {
    const ring = q.state === 'ring' || (q.state === 'open' && q.up < 1), a = ring ? Math.sin(t * 26) * 0.6 : 0;
    at(ctx, x, y + 2.32, () => { ctx.rotate(a); Ink.blob(ctx, [[-0.2, -0.36], [-0.12, -0.06], [0, 0.03], [0.12, -0.06], [0.2, -0.36], [0, -0.33]]); Ink.ink(ctx, '#ffd23f', 0.045); Ink.circle(ctx, a * 0.1, -0.36, 0.055); Ink.ink(ctx, '#b9822a', 0.03); });
  }
  // what has to be read by day and by night: the lamp, the words on the board
  function lights(ctx, q, t) {
    const P = places(q), y = q.y, on = q.lamp === 'wait' || Math.sin(t * (q.lamp === 'go' ? 30 : 12)) > -0.3, col = on ? A.LAMP[q.lamp] : q.lamp === 'no' ? '#8a2a30' : '#5d7a4e';
    Ink.circle(ctx, q.x - 0.5, y + 1.42, 0.2); Ink.ink(ctx, col, 0.05); Ink.circle(ctx, q.x - 0.56, y + 1.48, 0.06); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
    if (!asks(q)) return;
    const own = q.on && (q.max || q.min), now = own ? q.kg : q.on && q.size ? q.size : 0;
    word(ctx, A.limit(q), P.board + 0.38, y + (now ? 3.1 : 2.86), now ? 0.34 : 0.46, LINE, null, 2);
    if (now) word(ctx, own ? tr('{n} kg', { n: now }) : tr('{n} m', { n: A.num(now, 1) }), P.board + 0.38, y + 2.61, 0.42, q.bad || Barriers.verdict(q, q.kg, { size: q.size }) ? '#d8281f' : '#2f9a3a', null, 2);
  }

  function back(ctx, V, o) {
    sync(); const run = o.run;
    for (const q of run.bars) {
      if (q.x < V.x0 - 8 || q.x > V.x1 + 8) continue;
      if (q.type === 'gate') { q.size = run.geometry.size; gate(ctx, q, o.t, o); } else if (q.type === 'fence' && q.over) fence(ctx, q, o.t); else if (q.type === 'beam') { at(ctx, q.x - 0.62, q.y + 0.08, () => pic(ctx, 'post', +(q.h + 1).toFixed(2))); sign(ctx, q); } else if (q.type === 'stumps') { sign(ctx, q); stumps(ctx, q, o.t); }
    }
    for (const q of run.bars) if (q.type === 'grid' && q.x > V.x0 - 8 && q.x < V.x1 + 8) sign(ctx, q);
    for (const q of run.things) if (q.type === 'hook' && q.x > V.x0 - 2 && q.x < V.x1 + 2) { const g = ground(q.x); at(ctx, q.x + 0.2, g, () => pic(ctx, 'hook', +(q.y - g).toFixed(1))); }
    for (const b of bogs) { if (b[1] < V.x0 - 1 || b[0] > V.x1 + 1) continue; for (let i = Math.ceil(Math.max(b[0], V.x0 - 1) / 1.5); i * 1.5 < Math.min(b[1], V.x1 + 1); i++) { const h = H(i * 17), x = i * 1.5 + h * 0.7; if (x > b[1] - 0.3) break; at(ctx, x, ground(x) + 0.16, () => pic(ctx, h < 0.5 ? 'reeds' : 'moss', Math.floor(h * 97) % 3)); }
      for (let i = 0, x = b[0] + 3.2; x < b[1] - 1.5; x += 5.3, i++) if (x > V.x0 - 2 && x < V.x1 + 2) { const k = i % 3; if (k === 1) { frog(ctx, x, ground(x) + 0.14, o.t, o.m.x - x); continue; } at(ctx, x, ground(x) - 0.02 + Math.sin(o.t * 0.9 + i) * 0.02, () => pic(ctx, k ? 'boot' : 'wheel')); } }
    for (const q of lows) { const x = q.x - 2.6; if (x > V.x0 - 2 && x < V.x1 + 2) { at(ctx, x, ground(x), () => pic(ctx, 'sign', 'beam')); word(ctx, '≤ ' + A.size(q), x + 0.28, ground(x) + 1.65, 0.3, LINE, null, 1.02); } }
    for (const b of sheets) { const x = b.x0 - 2.6; if (x > V.x0 - 2 && x < V.x1 + 2) { at(ctx, x, ground(x), () => pic(ctx, 'sign', b.ice ? 'ice' : 'boards')); word(ctx, '≤ ' + A.tr('{n} kg', { n: b.limitKg }), x + 0.28, ground(x) + 1.65, 0.3, LINE, null, 1.02); } }
    for (const z of gases) if (z.x0 > V.x0 - 4 && z.x0 < V.x1 + 4) { const x = z.x0 - 1.6; at(ctx, x, ground(x), () => pic(ctx, 'cage')); }
  }
  // the frog of the bog on its leaf: it minds its own evening, and blinks; who comes near makes it jump into the reeds and back
  function frog(ctx, x, y, t, d) {
    const near = Math.abs(d) < 2.2, h = near ? Math.abs(Math.sin(t * 7)) * 0.34 : Math.max(0, Math.sin(t * 1.9 + x) - 0.9) * 0.3, shut = (t + x) % 3.1 < 0.14; at(ctx, x, y - 0.04, () => pic(ctx, 'moss', 1)); ctx.save(); ctx.translate(x - 0.1, y + 0.05 + h);
    Ink.oval(ctx, 0, 0.16, 0.25, 0.17); Ink.ink(ctx, '#63b53c', 0.045); Ink.oval(ctx, 0.02, 0.11, 0.17, 0.09); ctx.fillStyle = '#d6f08c'; ctx.fill(); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(s * 0.2, 0.08); ctx.lineTo(s * (near ? 0.3 : 0.26), h > 0.08 ? -0.12 : 0.0); } Ink.stroke(ctx, LINE, 0.1); Ink.stroke(ctx, '#63b53c', 0.05);
    for (const s of [-0.11, 0.11]) { Ink.circle(ctx, s, 0.32, 0.085); Ink.ink(ctx, shut ? '#63b53c' : '#ffffff', 0.035); if (!shut) { Ink.circle(ctx, s + Utils.clamp(d * 0.02, -0.03, 0.03), 0.32, 0.036); ctx.fillStyle = LINE; ctx.fill(); } } ctx.beginPath(); ctx.arc(0, 0.22, 0.13, 3.5, 5.9); Ink.stroke(ctx, LINE, 0.03); ctx.restore();
  }
  // its sign stands before it; the words on it are live
  const signAt = (q) => q.x - (q.type === 'beam' ? 2.2 : 1.7);
  function sign(ctx, q) { const x = signAt(q), y = ground(x); at(ctx, x, y, () => pic(ctx, 'sign', q.type)); word(ctx, (q.type === 'beam' ? '≤ ' : '≥ ') + A.size(q), x + 0.28, y + 1.65, 0.3, q.scared < 2.5 ? '#d8281f' : LINE, null, 1.02); }
  function stumps(ctx, q, t) { const n = Math.max(1, Math.round(q.len / 1.1)), s = q.len / n; for (let i = 0; i < n; i++) { const wob = q.scared < 0.4 && i === 0 ? Math.sin(t * 40) * 0.03 : 0; at(ctx, q.x + (i + 0.5) * s + wob, q.y, () => pic(ctx, 'stump', Math.round(q.h * 100) * 10 + Math.floor(H(i * 7 + Math.round(q.x)) * 4) + (track.airless ? 4 : 0))); } }
  // the beam hangs on two ropes from a bar between two posts, and swings with who pushes it
  function beam(ctx, q, t) {
    const x = q.x, y = q.y, top = y + q.h + 0.85, a = q.lean * 0.9 + (q.scared < 2 ? Math.sin(t * 7) * 0.12 * (1 - q.scared / 2) : Math.sin(t * 1.3 + q.x) * 0.02), l = 0.72, dx = Math.sin(a) * l, dy = l - Math.cos(a) * l, A0 = [x - 0.62, top + 0.05], B0 = [x + 0.62, top - 0.23];
    ctx.beginPath(); ctx.moveTo(A0[0], A0[1]); ctx.lineTo(B0[0], B0[1]); Ink.stroke(ctx, LINE, 0.24); Ink.stroke(ctx, '#b8794a', 0.14);
    const at2 = (k) => [A0[0] + (B0[0] - A0[0]) * k, A0[1] + (B0[1] - A0[1]) * k], lo = (k) => { const p = at2(k); return [p[0] + dx, p[1] - l + dy]; };
    for (const k of [0.22, 0.78]) { const p = at2(k), q2 = lo(k); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q2[0], q2[1]); Ink.stroke(ctx, LINE, 0.085); Ink.stroke(ctx, '#e8d2a0', 0.04); }
    const seg = (from, to) => { const p = lo(from), r = lo(to); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(r[0], r[1]); }; seg(0.02, 0.98); Ink.stroke(ctx, LINE, 0.3); seg(0.02, 0.98); Ink.stroke(ctx, '#ffffff', 0.2); ctx.lineCap = 'butt'; for (const k of [0, 0.4, 0.8]) { seg(k, k + 0.2); ctx.strokeStyle = RED; ctx.lineWidth = 0.2; ctx.stroke(); } ctx.lineCap = 'round';
    for (const k of [0.02, 0.98]) { const p = lo(k); Ink.circle(ctx, p[0], p[1], 0.11); Ink.ink(ctx, '#ffd23f', 0.04); }
    at(ctx, x + 0.62, y - 0.2, () => pic(ctx, 'post', +(q.h + 1).toFixed(2)));
  }
  // a cattle grid: a dark pit with round bars over it, the slots as wide as the wheels they catch
  function grid(ctx, q, t) {
    const n = Barriers.bars(q), s = q.len / n, hit = q.stuck > 0.02 ? Math.sin(t * 34) * 0.02 * q.stuck : 0;
    Ink.box(ctx, q.x, q.y - 0.5, q.x + q.len, q.y - 0.02, 0.05); Ink.ink(ctx, '#2b2038', 0.05); ctx.fillStyle = '#4a3a58'; ctx.fillRect(q.x + 0.05, q.y - 0.46, q.len - 0.1, 0.1);
    Ink.box(ctx, q.x + 0.02, q.y - 0.3, q.x + q.len - 0.02, q.y - 0.2, 0.02); Ink.ink(ctx, '#7c879c', 0.035);
    // a wheel that has dropped between two bars stands lower than they do
    for (let i = 0; i <= n; i++) { const x = q.x + i * s, y = q.y - 0.06 + hit + 0.34 * q.stuck * Math.max(0, 1 - Math.abs(x - q.wheel) / (s * 1.2)); Ink.circle(ctx, x, y, 0.13); Ink.ink(ctx, '#aab4c6', 0.045); Ink.circle(ctx, x - 0.03, y + 0.035, 0.045); ctx.fillStyle = '#eef4ff'; ctx.fill(); }
  }
  function fence(ctx, q, t) {
    const a = q.lean * 1.42, h = q.h;
    at(ctx, q.x, q.y, () => { if (Math.abs(a) < 0.01) pic(ctx, 'fence', h); else A.PIC.fence(ctx, h, a); }); const s = q.scared < 1.6, c = Math.cos(a), n = Math.sin(a), k = s ? 0.3 : 1;      // the hen leaves the boards at once
    A.hen(ctx, q.x + n * h * k, q.y + (s ? h * Math.max(c, 0.9) + (q.over ? 1.9 : 0.1) : h * c) - 0.02, t, q.scared, -1, q.x === clapX && t - clapT < 1.1 ? t - clapT + 0.001 : 0);
  }
  function front(ctx, V, o) {
    const run = o.run, t = o.t;
    for (const q of run.bars) { if (q.x < V.x0 - 8 || q.x > V.x1 + 5) continue; if (q.type === 'fence') { if (!q.over) fence(ctx, q, t); continue; } if (q.reach) { const on = pressed(run, q), x0 = q.x - q.reach - 0.55, l = q.reach + 0.1; ctx.beginPath(); ctx.moveTo(x0, q.y - 0.12); ctx.lineTo(x0, q.y - 0.3); ctx.lineTo(x0 + l, q.y - 0.3); ctx.lineTo(x0 + l, q.y - 0.12); Ink.stroke(ctx, LINE, 0.12); Ink.stroke(ctx, on[0] && on[1] ? '#9dff72' : '#ffd23f', 0.055); }      // the cable from one button to the other
      if (q.type === 'beam') beam(ctx, q, t); else if (q.type === 'grid') grid(ctx, q, t); if (q.type !== 'gate') continue; A.arm(ctx, q.x + 0.1, q.y, q.up, q.bend, t, q.hit, q.side); if (q.len) A.arm(ctx, q.x - q.room + 0.1, q.y, q.rear, 0, t, q.bad === 'tooLong'); }
    // mirror ice: stars of light run over it, one cannot take it for the other ice
    if (slime) for (const b of glass) if (b[1] > V.x0 && b[0] < V.x1) goo(ctx, V, o, b);
    if (!slime) for (const b of glass) for (let i = Math.ceil(Math.max(b[0] + 0.3, V.x0) / 0.8); i * 0.8 < Math.min(b[1] - 0.2, V.x1); i++) {
      const k = Math.sin(t * 1.6 + H(i * 7) * 30), x = i * 0.8 + H(i * 3) * 0.4; if (k < 0.1 || x > b[1]) continue; const s = k * (0.16 + H(i * 5) * 0.14);
      at(ctx, x, ground(x) - 0.06 - H(i * 13) * 0.14, () => { ctx.beginPath(); ctx.moveTo(0, s * 1.5); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, -s * 1.5); ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, s * 1.5); ctx.fillStyle = '#ffffff'; ctx.fill(); });
    }
    for (const z of gases) { if (z.x1 < V.x0 - 2 || z.x0 > V.x1 + 2) continue; for (let i = Math.ceil(Math.max(z.x0 + 0.4, V.x0 - 2) / 0.85); i * 0.85 < Math.min(z.x1 - 0.4, V.x1 + 2); i++) { const h = H(i * 11), x = i * 0.85 + Math.sin(t * 0.5 + i * 1.7) * 0.45; at(ctx, x, ground(x) + 0.35 + (i % 3) * 0.62 + Math.sin(t * 0.8 + i) * 0.12, () => { ctx.globalAlpha = 0.85 * Math.min(1, (x - z.x0) / 2 + 0.25, (z.x1 - x) / 2 + 0.25); ctx.scale(1.1 + h * 0.5, 1 + h * 0.4); pic(ctx, 'puff', i & 1); ctx.globalAlpha = 1; }); } }
    // the engine coughs: black rings, and a word of its own
    for (const p of puffs) { const k = (t - p.t) / 0.9; if (k < 0 || k > 1) continue; ctx.globalAlpha = 1 - k; Ink.circle(ctx, p.x - k * 0.5, p.y + 0.5 + k * 1.3, 0.14 + k * 0.3); Ink.ink(ctx, '#4b4450', 0.05); Ink.circle(ctx, p.x - 0.4 - k * 0.8, p.y + 0.35 + k * 0.9, 0.1 + k * 0.2); Ink.ink(ctx, '#6a6170', 0.045); ctx.globalAlpha = 1; }
  }
  // slime: bubbles that swell and burst, and threads from the wheels that stand in it
  function goo(ctx, V, o, b) {
    for (let i = Math.ceil(Math.max(b[0] + 0.2, V.x0) / 1.1); i * 1.1 < Math.min(b[1] - 0.4, V.x1); i++) { const k = (o.t * 0.28 + H(i * 9)) % 1; if (k > 0.8) continue; const x = i * 1.1 + H(i * 3) * 0.5, r = 0.05 + Math.sqrt(k) * 0.13; if (x > b[1]) break; Ink.circle(ctx, x, ground(x) + r * 0.25, r); Ink.ink(ctx, 'rgba(226,250,222,.9)', 0.032, '#5f9f86'); ctx.beginPath(); ctx.arc(x, ground(x) + r * 0.25, r * 0.6, 1.9, 2.9); Ink.stroke(ctx, '#ffffff', 0.03); }
    ctx.beginPath(); let any = false;
    for (const w of o.run.car.wheels) { if (w.x < b[0] || w.x > b[1] || w.y - w.r > ground(w.x) + 0.35) continue; any = true; for (let i = 0; i < 4; i++) { const a = -2.35 - i * 0.24 + Math.sin(o.t * 5 + i) * 0.05, x = w.x + Math.cos(a) * w.r, y = w.y + Math.sin(a) * w.r, e = x - 0.16 - i * 0.13, g = ground(e) - 0.03; ctx.moveTo(x, y); ctx.quadraticCurveTo((x + e) / 2 + 0.05, (y + g) / 2 - 0.1, e, g); } }
    if (any) { Ink.stroke(ctx, '#5f9f86', 0.07); Ink.stroke(ctx, '#e2fade', 0.04); }
  }
  // after the darkness: what a driver must read at night
  function shine(ctx, V, o) {
    if (o.night < 0.05) return; ctx.globalAlpha = Math.min(1, o.night / 0.5);
    for (const q of o.run.bars) if (q.x > V.x0 - 4 && q.x < V.x1 + 4) { if (/beam|stumps|grid/.test(q.type)) { const x = signAt(q), y = ground(x); ctx.save(); ctx.beginPath(); ctx.rect(x - 1, y + 1.26, 2, 0.8); ctx.clip(); sign(ctx, q); ctx.restore(); } if (q.type === 'beam') beam(ctx, q, o.t); }
    for (const q of o.run.bars) if (q.type === 'gate' && q.x > V.x0 - 8 && q.x < V.x1 + 5) { const P = places(q), full = asks(q); at(ctx, P.board, q.y, () => { ctx.beginPath(); ctx.rect(-2, full ? 2.2 : 1.9, 4, 2); ctx.clip(); pic(ctx, full ? 'board' : 'stop', full ? kind(q) : ''); });      // without its legs: they stand behind the machine
      A.arm(ctx, q.x + 0.1, q.y, q.up, q.bend, o.t, q.hit, q.side); if (q.len) A.arm(ctx, q.x - q.room + 0.1, q.y, q.rear, 0, o.t, q.bad === 'tooLong'); lights(ctx, q, o.t); }
    ctx.globalAlpha = 1;
  }
  let coughs = 0, clapX = null, clapT = -9, hopped = null;
  if (typeof Events !== 'undefined') Events.on('barPassed', (e) => { if (e.kind === 'fence') hopped = e.x; });
  function update(run, m, dt, t) { if (hopped !== null) { clapX = hopped; clapT = t; hopped = null; } const n = run.gas > 0 ? BARRIER.coughs.filter((c) => run.gas >= c).length : 0; if (n > coughs) puffs.push({ t, x: m.x, y: m.y + 0.5 }); coughs = n; if (puffs.length > 8) puffs.shift(); }
  function plan(c, run) {
    sync(); const l = [], add = (k, a) => l.push(() => pic(c, k, a)); for (const q of run.bars) if (q.type === 'gate') { add('hut'); add(asks(q) ? 'board' : 'stop', asks(q) ? kind(q) : ''); if (q.max || q.min) add('plate', 4.2); } else if (q.type === 'fence') add('fence', q.h); else { add('sign', q.type); if (q.type === 'beam') add('post', +(q.h + 1).toFixed(2)); if (q.type === 'stumps') for (const v of [0, 1, 2, 3]) add('stump', Math.round(q.h * 100) * 10 + v + (track.airless ? 4 : 0)); }
    if (bogs.length) for (const v of [0, 1, 2]) { add('reeds', v); add('moss', v); if (!v) { add('wheel'); add('boot'); } } for (const k of ['ice', 'boards']) if (sheets.some((b) => !b.ice === (k === 'boards'))) add('sign', k); if (lows.length) add('sign', 'beam'); if (gases.length) { add('cage'); add('puff', 0); add('puff', 1); } return l;
  }
  Render.add({ reset, update, back, front, shine, plan });
})();
