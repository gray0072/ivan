// The cargo: every kind in its physical shape, whole / hurt / broken, faces for the animals. Metres, y up, the middle at 0,0.
// CargoArt.draw(ctx, item, o): item = { kind, x, y, a, shape: as in data/cargo.js, or {r} | {w, h} | {pts}, hp, data }. Used by render/, the garage, the result.

const CargoArt = (() => {
  const { LINE } = Ink, TAU = Math.PI * 2, W = 0.036;     // finer than the body: a crate is 36 cm
  const shape = (c, path, fill, inside, w = W) => Ink.shape(c, path, fill, inside, w);
  const ALIAS = { crates: 'crate', letter: 'crate', watermelon: 'melon', melons: 'melon', pipe: 'pipes', egg: 'eggs', balloon: 'balloons', firework: 'fireworks', skydrop: 'drone' };
  const kindOf = (k) => ALIAS[k] || (DRAW[k] || LIVE[k] ? k : 'crate');

  // size of a shape: half width, half height
  function size(s) {
    if (!s) return [0.3, 0.3];
    if (s[0] === 'box') return [s[1] / 2, s[2] / 2];           // as in data/cargo.js
    if (s[0] === 'ball') return [s[1], s[1]];
    if (s[0] === 'poly') s = s[1];
    if (s.r && !s.w) return [s.r, s.r];
    if (s.w) return [s.w / 2, s.h / 2];
    const p = s.pts || s.points || s, xs = p.map((q) => q[0] ?? q.x), ys = p.map((q) => q[1] ?? q.y);
    return [(Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2];
  }
  const crack = (c, pts, w = 0.024) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); Ink.stroke(c, LINE, w); };

  // ---------- pictures: (ctx, half width, half height, stage 0 whole | 1 hurt | 2 broken) ----------
  const DRAW = {
    crate(c, w, h, s) {
      shape(c, () => Ink.box(c, -w, -h, w, h, 0.03), '#e2a45c', () => {
        for (let i = 0; i < 3; i++) { c.fillStyle = ['#d8944c', '#e9b06a', '#dd9c54'][i]; c.fillRect(-w, -h + i * h * 0.667, 2 * w, h * 0.667); c.fillStyle = '#a8683a'; c.fillRect(-w, -h + i * h * 0.667 - 0.01, 2 * w, 0.02); }
        c.save(); c.beginPath(); c.moveTo(-w, -h); c.lineTo(w, h); c.restore();
        if (s) { c.fillStyle = '#5a3626'; Ink.poly(c, [[-w * 0.2, h * 0.33], [w * 0.75, h * 0.33], [w * 0.62, h * 0.05], [w * 0.8, -h * 0.3], [w * 0.1, -h * 0.33], [-w * 0.1, 0]]); c.fill(); if (s > 1) { Ink.poly(c, [[-w * 0.8, -h], [-w * 0.1, -h * 0.33], [w * 0.4, -h * 0.33], [w * 0.3, -h]]); c.fill(); } }
      }, 0);
      const f = Math.min(w, h) * 0.24;
      for (const y of [-h + f / 2, h - f / 2]) { Ink.box(c, -w + 0.02, y - f / 2 + 0.01, w - 0.02, y + f / 2 - 0.01, 0.02); Ink.ink(c, '#f0be7c', W * 0.6); }
      for (const x of [-w + f / 2, w - f / 2]) { Ink.box(c, x - f / 2 + 0.01, -h + 0.02, x + f / 2 - 0.01, h - 0.02, 0.02); Ink.ink(c, '#eab36c', W * 0.6); }
      for (const x of [-1, 1]) for (const y of [-1, 1]) { Ink.circle(c, x * (w - f / 2), y * (h - f / 2), f * 0.14); c.fillStyle = '#8b5a3c'; c.fill(); }
      if (!s) { Ink.box(c, -w * 0.36, -h * 0.26, w * 0.36, h * 0.26, 0.02); Ink.ink(c, '#fff7e4', W * 0.6); c.beginPath(); c.moveTo(-w * 0.34, h * 0.24); c.lineTo(0, -h * 0.03); c.lineTo(w * 0.34, h * 0.24); Ink.stroke(c, '#e8463a', 0.032); }
      Ink.box(c, -w, -h, w, h, 0.03); Ink.stroke(c, LINE, W);
      if (s) crack(c, [[-w * 0.95, h * 0.5], [-w * 0.5, h * 0.36], [-w * 0.25, h * 0.6], [w * 0.05, h * 0.42]]);
      if (s > 1) { crack(c, [[w * 0.9, -h * 0.5], [w * 0.4, -h * 0.55], [w * 0.2, -h * 0.9]]); for (const p of [[0.2, 0.0, 0.7], [0.45, -0.1, 0.3], [0.05, -0.15, 1.2]]) { c.beginPath(); c.moveTo(w * p[0], h * p[1]); c.lineTo(w * p[0] + Math.cos(p[2]) * w * 0.3, h * p[1] + Math.sin(p[2]) * h * 0.3); Ink.stroke(c, '#ffe08a', 0.03); } }
    },
    melon(c, w, h, s) {
      const r = Math.min(w, h);
      shape(c, () => Ink.circle(c, 0, 0, r), '#57b947', () => {
        for (let i = -2; i < 3; i++) { c.beginPath(); for (let k = 0; k <= 8; k++) { const v = -1 + k / 4, x = i * r * 0.42 * Math.sqrt(Math.max(0, 1 - v * v * 0.9)) + (k % 2 ? 0.05 : -0.05) * r; c[k ? 'lineTo' : 'moveTo'](x, v * r); } Ink.stroke(c, '#2c7f3c', r * 0.17); }
        if (s) { Ink.poly(c, s > 1 ? [[-r * 0.2, r], [-r * 0.45, r * 0.3], [-r * 0.1, 0], [-r * 0.35, -r * 0.5], [r * 0.35, -r * 0.25], [r * 0.25, r * 0.15], [r * 0.8, r * 0.3], [r, r]] : [[r * 0.1, r], [-r * 0.12, r * 0.45], [r * 0.12, r * 0.25], [r * 0.0, -r * 0.15], [r * 0.38, r * 0.2], [r * 0.3, r * 0.5], [r * 0.6, r]]); Ink.ink(c, '#ff5d60', r * 0.12, '#d9f5b0'); for (let i = 0; i < (s > 1 ? 7 : 3); i++) { Ink.oval(c, r * (0.08 + (i % 3) * 0.17), r * (0.55 - Math.floor(i / 3) * 0.28), r * 0.035, r * 0.06); c.fillStyle = LINE; c.fill(); } }
        Ink.circle(c, -r * 0.1, r * 0.1, r * 1.02); c.fillStyle = 'rgba(0,0,0,0)'; c.fill();
      });
      if (!s) { Ink.oval(c, -r * 0.36, r * 0.46, r * 0.24, r * 0.12, 0.7); c.fillStyle = 'rgba(255,255,230,.6)'; c.fill(); }
    },
    cake(c, w, h, s) {
      const lean = s * w * 0.14, y = (k) => -h + k * 2 * h;
      Ink.oval(c, 0, y(0.05), w, h * 0.12); Ink.ink(c, '#eef4fa', W * 0.8);
      const tier = (x, w0, y0, y1, col, cream) => {
        shape(c, () => Ink.box(c, x - w0, y0, x + w0, y1, 0.04), col, () => { c.fillStyle = 'rgba(120,20,60,.13)'; c.fillRect(-w * 2, y0, w * 4, (y1 - y0) * 0.35); }, W * 0.9);
        c.beginPath(); c.moveTo(x - w0, y1); const n = 5; for (let i = 0; i < n; i++) { const a = x - w0 + 2 * w0 * i / n, b = 2 * w0 / n; c.bezierCurveTo(a, y1 - (y1 - y0) * (0.55 + 0.2 * (i % 2)), a + b, y1 - (y1 - y0) * (0.55 + 0.2 * (i % 2)), a + b, y1 - 0.01); } c.closePath(); Ink.ink(c, cream, W * 0.55);
      };
      tier(0, w * 0.86, y(0.08), y(0.52), '#ff9dbb', '#fff8ee');
      if (s < 2) {
        tier(lean, w * 0.52, y(0.52), y(0.88), '#ffd483', '#ff7fa8'); for (const x of [-0.62, 0.62]) { Ink.circle(c, x * w * 0.98, y(0.58), h * 0.1); Ink.ink(c, '#ff5a6e', W * 0.5); }
        Ink.circle(c, lean * 1.6, y(0.97), h * 0.17); Ink.ink(c, '#e8303c', W * 0.7); Ink.circle(c, lean * 1.6 - h * 0.05, y(1.0), h * 0.045); c.fillStyle = '#ffc9c9'; c.fill();
      } else { Ink.blob(c, [[-w * 0.6, y(0.48)], [-w * 0.35, y(0.8)], [0, y(0.66)], [w * 0.3, y(0.86)], [w * 0.75, y(0.56)], [w * 0.98, y(0.2)], [w * 0.6, y(0.4)]]); Ink.ink(c, '#fff8ee', W * 0.8); Ink.circle(c, w * 0.55, y(0.66), h * 0.15); Ink.ink(c, '#e8303c', W * 0.7); }
    },
    balloons(c, w, h, s) {                    // the basket; the balloons above it are drawn alive
      shape(c, () => Ink.poly(c, [[-w * 0.8, -h], [w * 0.8, -h], [w, h * 0.7], [-w, h * 0.7]], 0.04), '#d99a55', () => {
        for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { c.fillStyle = (i + k) % 2 ? '#c07f3e' : '#eab877'; c.fillRect(-w + k * w * 0.3, -h + i * h * 0.44, w * 0.27, h * 0.38); }
      });
      Ink.box(c, -w * 1.02, h * 0.55, w * 1.02, h * 0.95, 0.03); Ink.ink(c, '#f0c98a', W * 0.7);
      if (s) crack(c, [[-w * 0.2, h * 0.5], [0, 0], [-w * 0.2, -h * 0.3], [0, -h * 0.8]], 0.03);
    },
    eggs(c, w, h, s) {                        // a tray with three speckled eggs
      const ex = [-0.62, 0, 0.62], r = Math.min(w * 0.31, h * 0.9);
      ex.forEach((k, i) => {
        const x = k * w, bad = s > 1 || (s === 1 && i === 1), y = -h * 0.05;
        c.save(); c.translate(x, y); if (s) c.rotate((i - 1) * 0.12 * s);
        const p = () => { c.beginPath(); c.moveTo(0, r * 1.45); c.bezierCurveTo(r * 0.8, r * 1.45, r * 1.25, -r * 0.7, 0, -r * 0.8); c.bezierCurveTo(-r * 1.25, -r * 0.7, -r * 0.8, r * 1.45, 0, r * 1.45); c.closePath(); };
        shape(c, p, ['#fff3d8', '#ffdcae', '#f8e6ff'][i], () => { Ink.oval(c, r * 0.4, 0, r * 0.8, r * 1.6); c.fillStyle = 'rgba(200,110,90,.16)'; c.fill(); for (const q of [[-0.3, 0.3], [0.25, 0.7], [0, 0]]) { Ink.circle(c, q[0] * r, q[1] * r, r * 0.11); c.fillStyle = '#d8976a'; c.fill(); } if (bad) { Ink.blob(c, [[-r, r * 0.4], [-r * 0.2, r * 0.9], [r * 0.4, r * 0.5], [r, r * 0.8], [r, -r], [-r, -r]]); Ink.ink(c, '#ffb92e', W * 0.4); } }, W * 0.7);
        if (bad) crack(c, [[-r * 0.7, r * 0.45], [-r * 0.2, r * 0.9], [r * 0.3, r * 0.45], [r * 0.7, r * 0.8]], 0.022);
        c.restore();
      });
      shape(c, () => Ink.poly(c, [[-w * 0.92, -h], [w * 0.92, -h], [w, h * 0.12], [w * 0.62, -h * 0.12], [w * 0.31, h * 0.18], [0, -h * 0.12], [-w * 0.31, h * 0.18], [-w * 0.62, -h * 0.12], [-w, h * 0.12]], 0.025), '#9fb6c9', () => { c.fillStyle = '#7f97ad'; c.fillRect(-w, -h, 2 * w, h * 0.35); }, W * 0.8);
    },
    pipes(c, w, h, s) {
      const p = s ? [[-w, -h], [-w * 0.1, -h], [0, -h * (s > 1 ? 0.2 : 0.6)], [w * 0.1, -h], [w, -h], [w, h], [w * 0.1, h], [0, h * (s > 1 ? 0.4 : 0.8)], [-w * 0.1, h], [-w, h]] : [[-w, -h], [w, -h], [w, h], [-w, h]];
      shape(c, () => Ink.poly(c, p, 0.02), '#5fa9b8', () => { c.fillStyle = '#a5dde2'; c.fillRect(-w, h * 0.25, 2 * w, h * 0.35); c.fillStyle = '#3f7f92'; c.fillRect(-w, -h, 2 * w, h * 0.6); });
      for (const x of [-1, 1]) { Ink.box(c, x * w - (x > 0 ? 0.13 : 0), -h * 1.12, x * w + (x > 0 ? 0 : 0.13), h * 1.12, 0.02); Ink.ink(c, '#f2b83c', W * 0.8); }
    },
    anvil(c, w, h, s) {
      shape(c, () => Ink.poly(c, [[-w * 0.62, -h], [w * 0.62, -h], [w * 0.5, -h * 0.55], [w * 0.26, -h * 0.3], [w * 0.3, h * 0.15], [w, h * 0.52], [w * 0.98, h * 0.75], [w * 0.55, h], [-w * 0.95, h], [-w * 0.95, h * 0.35], [-w * 0.35, h * 0.15], [-w * 0.26, -h * 0.3], [-w * 0.5, -h * 0.55]], 0.03), '#6f7488', () => { c.fillStyle = '#a5acc2'; c.fillRect(-w, h * 0.76, 2 * w, h); c.fillStyle = '#4d5066'; c.fillRect(-w, -h, 2 * w, h * 0.4); c.fillStyle = 'rgba(40,20,60,.25)'; c.fillRect(-w * 0.4, -h * 0.4, w * 0.9, h * 0.62); });
      if (s) crack(c, [[-w * 0.5, h * 0.95], [-w * 0.35, h * 0.6], [-w * 0.5, h * 0.4]]); if (s > 1) crack(c, [[w * 0.2, h * 0.95], [w * 0.05, h * 0.5], [w * 0.2, h * 0.2], [0, -h * 0.4]]);
    },
    fireworks(c, w, h, s) {
      const cols = ['#e8463a', '#ffc42e', '#3f8fe0', '#58b04a'];
      for (let i = 0; i < 4; i++) {
        const x = -w * 0.66 + i * w * 0.44, t = h * (0.98 - (i % 2) * 0.18), tilt = s * (i - 1.5) * 0.08;
        c.save(); c.translate(x, -h * 0.4); c.rotate(-tilt); Ink.box(c, -w * 0.16, 0, w * 0.16, t + h * 0.18, 0.02); Ink.ink(c, s > 1 ? Ink.mix(cols[i], '#40334a', 0.6) : cols[i], W * 0.7); Ink.poly(c, [[-w * 0.21, t + h * 0.12], [w * 0.21, t + h * 0.12], [0, t + h * 0.42]], 0.01); Ink.ink(c, '#fff3cf', W * 0.7); c.restore();
      }
      shape(c, () => Ink.box(c, -w, -h, w, h * 0.1, 0.03), '#c98d50', () => { c.fillStyle = '#e8b274'; c.fillRect(-w, -h * 0.12, 2 * w, h * 0.1); });
      Ink.star(c, 0, -h * 0.46, h * 0.3); Ink.ink(c, '#ffe05a', W * 0.6);
      if (s) { Ink.blob(c, [[-w * 0.9, -h * 0.9], [-w * 0.5, -h * 0.2], [-w * 0.2, -h * 0.9]]); c.fillStyle = 'rgba(40,20,40,.55)'; c.fill(); }
    },
    lamp(c, w, h, s) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, h * 1.6); g.addColorStop(0, 'rgba(255,240,150,.55)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.fillRect(-h * 1.6, -h * 1.6, h * 3.2, h * 3.2);
      Ink.box(c, -w * 0.9, -h, w * 0.9, -h * 0.72, 0.03); Ink.ink(c, '#c98a2c', W);
      shape(c, () => Ink.box(c, -w * 0.72, -h * 0.72, w * 0.72, h * 0.52, 0.03), s > 1 ? '#8c8468' : '#fff3a6', () => { if (s < 2) { Ink.circle(c, 0, -h * 0.1, h * 0.36); c.fillStyle = '#ffffff'; c.fill(); } c.fillStyle = 'rgba(255,255,255,.6)'; Ink.poly(c, [[-w * 0.5, -h], [-w * 0.3, -h], [0, h], [-w * 0.2, h]]); c.fill(); });
      for (const x of [-0.72, 0, 0.72]) { c.beginPath(); c.moveTo(w * x, -h * 0.72); c.lineTo(w * x, h * 0.52); Ink.stroke(c, '#8a5a1e', 0.045); }
      shape(c, () => Ink.poly(c, [[-w * 0.95, h * 0.5], [w * 0.95, h * 0.5], [w * 0.4, h * 0.88], [-w * 0.4, h * 0.88]], 0.03), '#e5a83a', () => { c.fillStyle = '#ffd978'; c.fillRect(-w, h * 0.7, w * 2, h * 0.07); });
      Ink.circle(c, 0, h * 0.93, h * 0.09); Ink.ink(c, '#ffd978', W * 0.7);
      if (s) crack(c, [[-w * 0.6, h * 0.3], [-w * 0.2, h * 0.05], [-w * 0.35, -h * 0.25], [w * 0.1, -h * 0.5]]);
    },
    spare(c, w, h) {                          // a wheel tied up with a rope
      const r = Math.min(w, h); Ink.circle(c, 0, 0, r * 0.96); Ink.ink(c, GearArt.RUBBER, W); Ink.circle(c, 0, 0, r * 0.55); Ink.ink(c, '#f4e6c6', W * 0.8); Ink.circle(c, 0, 0, r * 0.2); Ink.ink(c, '#e8463a', W * 0.7);
      for (const q of [0.5, 2.6, 4.7]) { c.beginPath(); c.moveTo(Math.cos(q) * r * 0.5, Math.sin(q) * r * 0.5); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); Ink.stroke(c, LINE, 0.07); c.beginPath(); c.moveTo(Math.cos(q) * r * 0.5, Math.sin(q) * r * 0.5); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); Ink.stroke(c, '#e9c078', 0.035); }
    },
    drone(c, w, h, s) {                       // SkyDrop: white, proud, one screen for a face; bandaged and sad here. It sits taller than its box, so that one sees over the boards of the bed who it is
      const T = h * 2.7;
      for (const x of [-1, 1]) { const X = x * w * 0.8, Y = x > 0 ? T * 0.72 : T * 0.95; c.beginPath(); c.moveTo(x * w * 0.4, T * 0.5); c.lineTo(X, Y); Ink.stroke(c, LINE, 0.075); c.beginPath(); c.moveTo(x * w * 0.4, T * 0.5); c.lineTo(X, Y); Ink.stroke(c, '#aeb9d2', 0.032); c.save(); c.translate(X, Y + 0.05); c.rotate(x > 0 ? -0.5 : 0.06); Ink.oval(c, 0, 0, w * 0.36, 0.03); Ink.ink(c, '#dfe7f5', W * 0.7); c.restore(); Ink.circle(c, X, Y, 0.035); Ink.ink(c, '#ff6a3c', W * 0.6); }
      shape(c, () => Ink.box(c, -w * 0.58, -h, w * 0.58, T, 0.12), '#f6f8fc', () => { c.fillStyle = '#ff6a3c'; c.fillRect(-w, T * 0.8, 2 * w, T * 0.12); c.fillStyle = 'rgba(60,40,120,.16)'; c.fillRect(-w, -h, 2 * w, h * 0.7); });
      Ink.box(c, -w * 0.43, h * 0.1, w * 0.47, T * 0.74, 0.07); Ink.ink(c, '#22304f', W * 0.6);
      for (const x of [-0.17, 0.21]) { c.beginPath(); c.arc(w * x, T * 0.48, h * 0.3, Math.PI + 0.3, -0.3, true); Ink.stroke(c, '#7be8ff', 0.028); }
      c.beginPath(); c.arc(w * 0.02, h * 0.38, h * 0.24, 0.5, Math.PI - 0.5, false); Ink.stroke(c, '#7be8ff', 0.024);
      c.save(); c.translate(-w * 0.34, T * 0.86); c.rotate(0.6); Ink.box(c, -0.1, -0.03, 0.1, 0.03, 0.01); Ink.ink(c, '#ffd9a0', W * 0.5); c.restore();
    }
  };

  // ---------- the living ones and the water: drawn from parts every frame ----------
  function eyes(ctx, x, y, r, gap, look, t) {      // look: 'calm' | 'scared' | 'hurt' | 'angry'
    const shut = look === 'calm' && (t % 3.7) < 0.13;
    for (const s of [0, 1]) {
      const ex = x + s * gap;
      if (look === 'hurt' || shut) { ctx.beginPath(); if (shut) { ctx.moveTo(ex - r, y); ctx.lineTo(ex + r, y); } else { ctx.moveTo(ex - r * 0.8, y - r * 0.8); ctx.lineTo(ex + r * 0.8, y + r * 0.8); ctx.moveTo(ex + r * 0.8, y - r * 0.8); ctx.lineTo(ex - r * 0.8, y + r * 0.8); } Ink.stroke(ctx, look === 'hurt' ? '#ffffff' : '#d9d2e2', r * 0.5); continue; }
      const k = look === 'scared' ? 1.35 : 1; Ink.circle(ctx, ex, y, r * k); Ink.ink(ctx, '#ffffff', r * 0.3);
      Ink.circle(ctx, ex + r * 0.25, y, r * (look === 'scared' ? 0.4 : 0.58)); ctx.fillStyle = LINE; ctx.fill();
      if (look === 'angry') { ctx.beginPath(); ctx.moveTo(ex - r * 1.1, y + r * (s ? 0.7 : 1.5)); ctx.lineTo(ex + r * 1.1, y + r * (s ? 1.5 : 0.7)); Ink.stroke(ctx, LINE, r * 0.6); }
    }
  }
  const LIVE = {
    // a church bell hung in a frame of beams: the bell and its clapper swing by themselves (data.tilt)
    bell(ctx, w, h, stage, it, o) {
      const a = (it.data && it.data.tilt) || 0, beam = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); Ink.stroke(ctx, LINE, 0.13); Ink.stroke(ctx, '#b8794a', 0.07); };
      beam(-w * 0.9, -h * 0.9, -w * 0.62, h * 0.86); beam(w * 0.9, -h * 0.9, w * 0.62, h * 0.86);
      ctx.save(); ctx.translate(0, h * 0.8); ctx.rotate(a);
      ctx.save(); ctx.translate(0, -h * 0.5); ctx.rotate(-a * 1.7); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.98); Ink.stroke(ctx, LINE, 0.06); Ink.circle(ctx, 0, -h * 1.0, 0.065); Ink.ink(ctx, '#8d6a3a', W); ctx.restore();
      Sprites.put(ctx, Sprites.get('bell|' + Math.round(w * 100) + stage, [-w, -h * 1.75, w, h * 0.3], (c) => {
        const P = [[-w * 0.24, -h * 0.06], [w * 0.24, -h * 0.06], [w * 0.36, -h * 0.34], [w * 0.42, -h * 0.9], [w * 0.68, -h * 1.34], [w * 0.68, -h * 1.5], [-w * 0.68, -h * 1.5], [-w * 0.68, -h * 1.34], [-w * 0.42, -h * 0.9], [-w * 0.36, -h * 0.34]];
        shape(c, () => Ink.poly(c, P, 0.05), '#f0b93a', () => { c.fillStyle = '#c98a24'; c.fillRect(-w, -h * 2, w * 0.68, h * 2); c.fillStyle = '#ffe08a'; c.fillRect(w * 0.06, -h * 1.3, w * 0.1, h * 1.1); c.fillStyle = '#a86a1e'; c.fillRect(-w, -h * 1.34, w * 2, 0.03); c.fillRect(-w, -h * 0.62, w * 2, 0.025); if (stage) { c.fillStyle = 'rgba(90,50,20,.3)'; c.fillRect(-w, -h * 2, 2 * w, h * 2); } }, W * 1.3);
        Ink.box(c, -w * 0.15, -h * 0.1, w * 0.15, h * 0.1, 0.03); Ink.ink(c, '#7f8699', W);
        if (stage) crack(c, [[w * 0.3, -h * 1.5], [w * 0.16, -h * 1.1], [w * 0.28, -h * 0.85], [w * 0.14, -h * 0.5]], 0.03); if (stage > 1) crack(c, [[-w * 0.4, -h * 1.5], [-w * 0.2, -h * 1.2], [-w * 0.34, -h * 0.9]], 0.03);
      }));
      ctx.restore();
      beam(-w * 0.86, h * 0.86, w * 0.86, h * 0.86); beam(-w * 0.94, -h * 0.88, w * 0.94, -h * 0.88);
    },
    sheep(ctx, w, h, stage, it, o) {
      const t = o.t || 0, fear = o.fear || 0, look = stage > 1 ? 'hurt' : fear > 0.4 || stage ? 'scared' : 'calm', kick = Math.sin(t * (fear > 0.4 ? 26 : 0)) * 0.05;
      for (let i = 0; i < 4; i++) { const x = w * (-0.62 + i * 0.36), k = (i % 2 ? kick : -kick); ctx.beginPath(); ctx.moveTo(x, -h * 0.4); ctx.lineTo(x + k, -h * 0.94); Ink.stroke(ctx, LINE, 0.1); }
      Sprites.put(ctx, Sprites.get('sheep|' + Math.round(w * 100) + stage, [-w * 1.2, -h * 1.2, w * 1.2, h * 1.25], (c) => {
        const wool = stage > 1 ? '#d9cfc4' : stage ? '#efe6d8' : '#fffaf0', p = [];
        for (let i = 0; i < 9; i++) { const q = i / 9 * TAU; p.push([-w * 0.1 + Math.cos(q) * w * 0.68, h * 0.12 + Math.sin(q) * h * 0.52]); }
        for (const q of p) { Ink.circle(c, q[0], q[1], h * 0.33); Ink.stroke(c, LINE, W * 2); }
        for (const q of p) { Ink.circle(c, q[0], q[1], h * 0.33); c.fillStyle = wool; c.fill(); }
        Ink.oval(c, -w * 0.1, h * 0.12, w * 0.66, h * 0.5); c.fillStyle = wool; c.fill();
        for (const q of [[-0.4, -0.1], [0.1, -0.22], [-0.15, 0.25], [0.2, 0.3]]) { c.beginPath(); c.arc(q[0] * w, q[1] * h, h * 0.16, 3.4, 6); Ink.stroke(c, '#d8cbbd', 0.03); }
        if (stage) for (const q of [[-0.5, 0.5], [0.0, 0.62]]) { c.beginPath(); c.moveTo(w * q[0], h * q[1]); c.lineTo(w * q[0] + 0.06, h * q[1] + 0.12); Ink.stroke(c, '#7a9a4a', 0.03); }
      }));
      const hx = w * 0.66, hy = h * 0.32 + Math.sin(t * 2.3) * 0.012;
      Ink.oval(ctx, hx - w * 0.18, hy + h * 0.02, w * 0.2, h * 0.09, 0.5); Ink.ink(ctx, '#4a3a50', W * 0.7);
      Ink.oval(ctx, hx, hy - h * 0.04, w * 0.31, h * 0.42, -0.15); Ink.ink(ctx, '#6d5a76', W * 0.8);
      for (const q of [[-0.13, 0.3], [0.04, 0.36], [0.15, 0.27]]) { Ink.circle(ctx, hx + q[0] * w, hy + q[1] * h, h * 0.13); ctx.fillStyle = '#fffaf0'; ctx.fill(); }
      eyes(ctx, hx - w * 0.06, hy + h * 0.06, h * 0.12, w * 0.21, look, t + it.x);
      Ink.oval(ctx, hx + w * 0.08, hy - h * 0.24, w * 0.09, h * (look === 'scared' ? 0.1 : 0.035)); ctx.fillStyle = '#2b1b2f'; ctx.fill();
    },
    bear(ctx, w, h, stage, it, o) {
      const t = o.t || 0, awake = !!(it.data && (it.data.awake || it.data.woken)), br = awake ? 0 : Math.sin(t * 1.6) * 0.025;
      ctx.save(); ctx.scale(1, 1 + br);
      Sprites.put(ctx, Sprites.get('bear|' + Math.round(w * 100) + stage, [-w * 1.15, -h * 1.1, w * 1.15, h * 1.15], (c) => {
        const fur = '#a8683f';
        shape(c, () => Ink.blob(c, [[-w, -h * 1.05], [-w * 1.05, h * 0.5], [-w * 0.4, h * 1.12], [w * 0.4, h * 0.86], [w * 0.95, h * 0.1], [w * 1.0, -h * 1.05]]), fur, () => { Ink.oval(c, -w * 0.2, -h * 0.9, w * 0.85, h * 0.5); c.fillStyle = '#8a5234'; c.fill(); Ink.oval(c, -w * 0.45, h * 0.66, w * 0.35, h * 0.14, 0.35); c.fillStyle = '#c98a58'; c.fill(); });
        Ink.oval(c, -w * 0.58, -h * 0.78, w * 0.3, h * 0.2); Ink.ink(c, fur, W * 0.8);
      }));
      ctx.restore();
      const hx = w * 0.48, hy = -h * 0.1 + (awake ? h * 0.4 : 0), r = h * 0.64;
      for (const s of [-1, 1]) { Ink.circle(ctx, hx + s * r * 0.72, hy + r * 0.72, r * 0.3); Ink.ink(ctx, '#a8683f', W * 0.8); Ink.circle(ctx, hx + s * r * 0.72, hy + r * 0.72, r * 0.14); ctx.fillStyle = '#e8b48a'; ctx.fill(); }
      Ink.circle(ctx, hx, hy, r); Ink.ink(ctx, '#b97648', W);
      if (awake) eyes(ctx, hx - r * 0.2, hy + r * 0.2, r * 0.17, r * 0.56, 'angry', t);
      else for (const x of [-0.18, 0.42]) { ctx.beginPath(); ctx.arc(hx + r * x, hy + r * 0.2, r * 0.15, Math.PI, 0, false); Ink.stroke(ctx, LINE, r * 0.1); }
      Ink.oval(ctx, hx + r * 0.2, hy - r * 0.32, r * 0.46, r * 0.36); Ink.ink(ctx, '#f0c79c', W * 0.7); Ink.oval(ctx, hx + r * 0.24, hy - r * 0.14, r * 0.17, r * 0.11); ctx.fillStyle = LINE; ctx.fill();
      if (awake) { Ink.oval(ctx, hx + r * 0.22, hy - r * 0.47, r * 0.2, r * 0.13); Ink.ink(ctx, '#8e2f3f', W * 0.5); }
      else {
        Ink.poly(ctx, [[hx - r * 0.85, hy + r * 0.55], [hx + r * 0.75, hy + r * 0.72], [hx - r * 0.7, hy + r * 1.7]], r * 0.15); Ink.ink(ctx, '#6fa8ea', W * 0.8); Ink.circle(ctx, hx - r * 0.7, hy + r * 1.62, r * 0.2); Ink.ink(ctx, '#fff7e4', W * 0.7);
        ctx.save(); ctx.translate(hx + r, hy + r * 0.8); ctx.rotate(-(it.a || 0));
        for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1, z = r * (0.16 + q * 0.2), x = q * r * 1.3, y = q * r * 1.9; ctx.globalAlpha = Math.sin(q * Math.PI); ctx.beginPath(); ctx.moveTo(x - z, y + z); ctx.lineTo(x + z, y + z); ctx.lineTo(x - z, y - z); ctx.lineTo(x + z, y - z); Ink.stroke(ctx, LINE, 0.06); Ink.stroke(ctx, '#ffffff', 0.026); }
        ctx.globalAlpha = 1; ctx.restore();
      }
    },
    aquarium(ctx, w, h, stage, it, o) {
      const t = o.t || 0, lvl = -h + 2 * h * (0.2 + 0.58 * Math.max(0, it.hp ?? 1)), a = it.a || 0, sl = (it.data && it.data.slosh) || 0, k = Math.max(-0.7, Math.min(0.7, -Math.tan(Math.max(-1.2, Math.min(1.2, a))) + sl)), cl = (y) => Math.max(-h, Math.min(h, y));
      Ink.box(ctx, -w, -h, w, h, 0.03); ctx.fillStyle = 'rgba(225,246,255,.5)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-w, -h); ctx.lineTo(w, -h); ctx.lineTo(w, cl(lvl + w * k)); for (let i = 1; i < 6; i++) { const x = w - 2 * w * i / 6; ctx.lineTo(x, cl(lvl + x * k + Math.sin(t * 7 + i * 1.7) * 0.012)); } ctx.lineTo(-w, cl(lvl - w * k)); ctx.closePath(); ctx.fillStyle = '#49b7e8'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-w, cl(lvl - w * k)); ctx.lineTo(w, cl(lvl + w * k)); Ink.stroke(ctx, '#d8f6ff', 0.035);
      ctx.fillStyle = '#f0cb7c'; ctx.fillRect(-w, -h, 2 * w, h * 0.22);
      for (const x of [-0.6, 0.62]) { Ink.curve(ctx, [[w * x, -h * 0.85], [w * x + Math.sin(t * 2 + x) * 0.05, -h * 0.4], [w * x + Math.sin(t * 2 + x + 1) * 0.08, -h * 0.05]]); Ink.stroke(ctx, '#2f9a58', 0.05); }
      // the goldfish
      const d = Math.sin(t * 0.9) > 0 ? 1 : -1, fx = Math.sin(t * 0.9 - Math.PI / 2) * -w * 0.42, fy = (lvl - h) / 2 - h * 0.02, s = Math.min(w, h) * 0.26, scared = (o.fear || 0) > 0.4;
      ctx.save(); ctx.translate(fx, fy + h * 0.1); ctx.scale(d, 1); Ink.poly(ctx, [[-s * 0.7, 0], [-s * 1.5, s * 0.6 + Math.sin(t * 12) * s * 0.2], [-s * 1.35, 0], [-s * 1.5, -s * 0.6]], 0.02); Ink.ink(ctx, '#ff8a2a', W * 0.6); Ink.oval(ctx, 0, 0, s, s * 0.68); Ink.ink(ctx, '#ffa53c', W * 0.7); Ink.circle(ctx, s * 0.42, s * 0.14, s * (scared ? 0.32 : 0.22)); Ink.ink(ctx, '#fff', W * 0.35); Ink.circle(ctx, s * 0.48, s * 0.14, s * 0.1); ctx.fillStyle = LINE; ctx.fill(); ctx.restore();
      Sprites.put(ctx, Sprites.get('glass|' + Math.round(w * 100) + '|' + Math.round(h * 100) + stage, [-w - 0.06, -h - 0.06, w + 0.06, h + 0.06], (c) => {
        Ink.poly(c, [[-w * 0.75, -h * 0.4], [-w * 0.6, -h * 0.4], [-w * 0.35, h * 0.7], [-w * 0.5, h * 0.7]]); c.fillStyle = 'rgba(255,255,255,.65)'; c.fill();
        Ink.box(c, -w, -h, w, h, 0.03); Ink.stroke(c, LINE, W); for (const y of [-1, 1]) { Ink.box(c, -w - 0.02, y * h - 0.045, w + 0.02, y * h + 0.045, 0.02); Ink.ink(c, '#7f6fb0', W * 0.7); }
        if (stage) { crack(c, [[w * 0.5, h * 0.9], [w * 0.3, h * 0.4], [w * 0.55, h * 0.1], [w * 0.35, -h * 0.3]], 0.025); crack(c, [[w * 0.3, h * 0.4], [0, h * 0.2]], 0.025); } if (stage > 1) { crack(c, [[-w * 0.9, 0], [-w * 0.4, -h * 0.2], [0, h * 0.2], [-w * 0.1, -h * 0.6]], 0.025); }
      }));
    }
  };

  // the balloons over the basket: always upright, pulled back by the wind of the drive
  function bunch(ctx, w, h, s, it, t) {
    const n = s > 1 ? 1 : s ? 2 : 3, r = Math.max(w, h) * 1.05, cols = ['#ff6a8c', '#ffd23f', '#4fb3f0'], drag = Math.max(-0.5, Math.min(0.5, (it.vx || 0) * -0.035));
    ctx.save(); ctx.translate(0, h * 0.7); ctx.rotate(-(it.a || 0));
    const at = [[0, 3.5], [-0.95, 2.8], [0.95, 2.75]].slice(0, n).map((p, i) => [p[0] * r * 0.9 + drag * p[1] * r + Math.sin(t * 1.7 + i * 2) * 0.03, p[1] * r]);
    for (const p of at) { Ink.curve(ctx, [[0, 0], [p[0] * 0.3 + 0.03, p[1] * 0.5], [p[0], p[1] - r]]); Ink.stroke(ctx, LINE, 0.022); }
    at.reverse().forEach((p, i) => { ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-drag * 0.8); const col = cols[n - 1 - i]; Sprites.put(ctx, Sprites.get('bal|' + col + Math.round(r * 100), [-r * 1.05, -r * 1.3, r * 1.05, r * 1.1], (c) => { Ink.poly(c, [[-r * 0.14, -r * 1.2], [r * 0.14, -r * 1.2], [0, -r * 0.9]], 0.01); Ink.ink(c, Ink.dark(col, 0.2), W * 0.7); shape(c, () => Ink.oval(c, 0, 0, r * 0.88, r), col, () => { Ink.oval(c, r * 0.35, -r * 0.35, r * 0.85, r); c.fillStyle = 'rgba(120,20,90,.14)'; c.fill(); }); Ink.oval(c, -r * 0.35, r * 0.42, r * 0.2, r * 0.13, 0.8); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); })); ctx.restore(); });
    ctx.restore();
  }

  const stageOf = (hp) => (hp === undefined || hp > 0.88 ? 0 : hp > 0.45 ? 1 : 2);
  // o: { t, fear 0..1, k scale }
  function draw(ctx, it, o = {}) {
    const kind = kindOf(it.kind), [w, h] = size(it.shape), s = stageOf(it.hp);
    ctx.save(); ctx.translate(it.x || 0, it.y || 0); if (it.a) ctx.rotate(it.a); if (o.k) ctx.scale(o.k, o.k);
    if (LIVE[kind]) LIVE[kind](ctx, w, h, s, it, o);
    else {
      const b = kind === 'lamp' ? h * 1.7 : 0;
      Sprites.put(ctx, Sprites.get('cg|' + kind + Math.round(w * 100) + '|' + Math.round(h * 100) + s, b ? [-b, -b, b, b] : [-w - 0.08, -h - 0.08, w + 0.08, h * (kind === 'drone' ? 3.6 : kind === 'fireworks' ? 1.4 : 1.1) + 0.08], (c) => DRAW[kind](c, w, h, s)));
      if (kind === 'balloons') bunch(ctx, w, h, s, it, o.t || 0);
      if (kind === 'fireworks' && it.data && it.data.heat > 0.5) { const t = o.t || 0; for (let i = 0; i < 4; i++) { ctx.beginPath(); const q = t * 30 + i * 1.6; ctx.moveTo(0, -h * 0.4); ctx.lineTo(Math.cos(q) * 0.2, -h * 0.4 + Math.sin(q) * 0.2); Ink.stroke(ctx, '#ffe05a', 0.03); } }
    }
    ctx.restore();
  }
  return { draw, size, stageOf, kindOf, kinds: () => Object.keys(DRAW).concat(Object.keys(LIVE)) };
})();
