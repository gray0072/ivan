// Everything far away: the sky with its sun, the drifting clouds, the mountains and hills in three layers that move slower than the road.
// Pixels, y down. The sky and each layer are kept as pictures and only blitted. Used by render/render.js and the menu's background.

const Sky = (() => {
  let art = null, W = 0, H = 0, D = 1, U = 0, sky = null, strips = [], clouds = [], pixels = 0;
  const make = (w, h, alpha = true) => { const c = Sprites.make(Math.ceil(w), Math.ceil(h)); pixels += c.width * c.height; Sprites.sky = pixels; const x = c.getContext('2d', { alpha }); return [c, x]; };

  function release() { for (const c of [sky, ...strips.map((s) => s.c), ...clouds]) if (c) Sprites.free(c); sky = null; strips = []; clouds = []; pixels = 0; Sprites.sky = 0; }
  let off = false;                 // another picture covers it all (render/finale.js): it gives its memory back and waits
  function hide(on) { if (on === off) return; off = on; if (on) release(); }
  function reset(a, w, h, dpr) { if (off) { if (a !== art) off = false; else return; } if (a === art && w === W && h === H && dpr === D && sky) return; release(); art = a; W = w; H = h; D = dpr; U = Math.min(h, w * 1.05);      // the measure of the far things: not the full height of an upright phone
    paintSky(); for (const l of art.layers) strips.push(strip(l)); if (art.cloud) for (let i = 0; i < 3; i++) clouds.push(cloud(i)); }

  function paintSky() {
    const [c, x] = make(W * D, H * D, false); sky = c; x.scale(D, D);
    const g = x.createLinearGradient(0, 0, 0, H * 0.86); g.addColorStop(0, art.sky[0]); g.addColorStop(0.55, art.sky[1]); g.addColorStop(1, art.sky[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const s = art.sun, sx = s.x * W, sy = s.y * H, r = s.r * Math.max(U, W * 0.45);
    if (art.air === 'stars' || art.light < 0.5) { const rnd = Ink.rng(5); for (let i = 0; i < 90; i++) { x.globalAlpha = 0.3 + rnd() * 0.7; x.fillStyle = '#fff8e8'; const q = 0.6 + rnd() * 1.3; x.fillRect(rnd() * W, rnd() * H * 0.7, q, q); } x.globalAlpha = 1; }
    const gl = x.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 6); gl.addColorStop(0, Ink.alpha(s.glow, 0.85)); gl.addColorStop(0.35, Ink.alpha(s.glow, 0.28)); gl.addColorStop(1, Ink.alpha(s.glow, 0)); x.fillStyle = gl; x.fillRect(0, 0, W, H);
    if (!s.earth && art.light > 0.7) { x.save(); x.translate(sx, sy); const rg = x.createRadialGradient(0, 0, r * 1.2, 0, 0, r * 6.4); rg.addColorStop(0, 'rgba(255,255,255,.24)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; for (let i = 0; i < 11; i++) { x.rotate(Math.PI * 2 / 11); x.beginPath(); x.moveTo(r * 1.3, -r * 0.1); x.lineTo(r * 6.5, -r * 0.75); x.lineTo(r * 6.5, r * 0.75); x.lineTo(r * 1.3, r * 0.1); x.fill(); } x.restore(); }
    x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fillStyle = s.c; x.fill();
    if (s.moon) { x.fillStyle = '#e2d9bd'; for (const p of [[-0.35, -0.2, 0.24], [0.3, 0.32, 0.17], [0.28, -0.42, 0.12], [-0.2, 0.5, 0.1]]) { x.beginPath(); x.arc(sx + p[0] * r, sy + p[1] * r, p[2] * r, 0, 7); x.fill(); } }
    if (s.earth) { x.save(); x.beginPath(); x.arc(sx, sy, r, 0, 7); x.clip(); x.fillStyle = '#6fcf7a'; for (const p of [[-0.4, -0.3, 0.5, 0.35], [0.35, 0.25, 0.55, 0.4], [-0.3, 0.6, 0.3, 0.2]]) { x.beginPath(); x.ellipse(sx + p[0] * r, sy + p[1] * r, p[2] * r, p[3] * r, 0.4, 0, 7); x.fill(); } x.fillStyle = 'rgba(255,255,255,.75)'; for (const p of [[-0.45, -0.1, 0.5, 0.08], [0.05, 0.0, 0.42, 0.07], [0.45, -0.55, 0.38, 0.07], [0.3, 0.62, 0.4, 0.06]]) { x.beginPath(); x.ellipse(sx + p[0] * r, sy + p[1] * r, p[2] * r, p[3] * r, -0.12, 0, 7); x.fill(); } const sh = x.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.35, sx, sy, r * 1.1); sh.addColorStop(0, 'rgba(20,20,80,0)'); sh.addColorStop(1, 'rgba(20,20,80,.45)'); x.fillStyle = sh; x.fillRect(sx - r, sy - r, r * 2, r * 2);
      // its dark side: there the mountains lie, a light in every village and the lamp of the lighthouse turning over them
      x.beginPath(); x.arc(sx - r * 0.75, sy - r * 0.62, r * 1.42, 0, 7); x.rect(sx + r * 1.2, sy - r * 1.2, -r * 2.4, r * 2.4); x.fillStyle = 'rgba(16,14,62,.62)'; x.fill('evenodd');
      const V = [[-0.42, 0.72, '#ffe27a'], [-0.14, 0.78, '#9fe8c8'], [0.12, 0.66, '#ffb27a'], [0.36, 0.58, '#cfe6ff'], [0.54, 0.38, '#ff8a5a'], [0.68, 0.14, '#ffffff']]; x.strokeStyle = 'rgba(255,226,150,.55)'; x.lineWidth = 1; x.beginPath(); V.forEach((p) => x.lineTo(sx + p[0] * r, sy + p[1] * r)); x.stroke();
      for (const p of V) { const q = r * 0.16, g2 = x.createRadialGradient(sx + p[0] * r, sy + p[1] * r, 0, sx + p[0] * r, sy + p[1] * r, q); g2.addColorStop(0, Ink.alpha(p[2], 0.95)); g2.addColorStop(0.3, Ink.alpha(p[2], 0.5)); g2.addColorStop(1, Ink.alpha(p[2], 0)); x.fillStyle = g2; x.fillRect(sx + p[0] * r - q, sy + p[1] * r - q, q * 2, q * 2); }
      x.restore(); x.save(); x.translate(sx + 0.68 * r, sy + 0.14 * r); for (const d of [-0.5, 2.64]) { x.save(); x.rotate(d); const b = x.createLinearGradient(0, 0, r * 0.95, 0); b.addColorStop(0, 'rgba(255,246,200,.85)'); b.addColorStop(1, 'rgba(255,246,200,0)'); x.fillStyle = b; x.beginPath(); x.moveTo(0, -1); x.lineTo(r * 0.95, -r * 0.12); x.lineTo(r * 0.95, r * 0.12); x.lineTo(0, 1); x.fill(); x.restore(); } x.restore(); }
    sky = Sprites.freeze(c);
  }

  function cloud(i) {
    const k = U / 400, w = [150, 210, 110][i] * k, h = w * 0.52, d = D, [c, x] = make(w * d, h * d); x.scale(d, d);
    const b = [[0.19, 0.72, 0.17], [0.38, 0.5, 0.23], [0.61, 0.56, 0.2], [0.81, 0.74, 0.16], [0.5, 0.76, 0.2]].map((p) => [p[0] * w, p[1] * h, p[2] * w * 0.98]);
    x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h * 0.8); for (let j = 6; j >= 0; j--) x.quadraticCurveTo(w * (j + 0.5) / 7, h * (0.96 - 0.07 * ((j * 3) % 2) + 0.03 * Math.sin(j * 2)), w * j / 7, h * (0.83 + 0.03 * Math.sin(j * 1.7))); x.closePath(); x.clip();
    x.fillStyle = art.cloud[1]; for (const p of b) { x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = art.cloud[0]; for (const p of b) { x.beginPath(); x.arc(p[0] - p[2] * 0.06, p[1] - p[2] * 0.2, p[2] * 0.93, 0, 7); x.fill(); }
    x.restore(); const m = Sprites.freeze(c); m.w = w; m.h = h; return m;
  }

  // how much of a layer's height above its base line has no gap in it: what is behind that is not drawn (null: gaps down to its foot)
  const SOLID = { hills: 0.2, craters: 0.16, woods: 0, shrooms: 0, mesas: 0.05, sea: 0.3, peaks: null, cones: null };

  // ---------- one far layer, `P` px long, joined end to end ----------
  function strip(l) {
    const k = U / 400, P = Math.round(Math.max(W * 0.95, Math.min(860 * k, W * 1.6))), h = l.h * U, over = h * 0.3, d = D, foot = Math.min(U * 0.18, h * 0.48);
    const [c, x] = make(P * d, (h + over + foot) * d); x.scale(c.width / P, d); x.translate(0, h + over);
    const n = Math.max(3, Math.round(P / (l.wave * k))), sunny = art.sun.x > 0.5 ? 1 : -1, r = Ink.rng(l.seed);
    const wrap = (fn) => { for (const o of [-P, 0, P]) { x.save(); x.translate(o, 0); fn(); x.restore(); } };
    const ph = [r() * 7, r() * 7, r() * 7], wavy = (q) => { const a = q / P * Math.PI * 2; return 0.5 + 0.28 * Math.sin(a * n + ph[0]) + 0.16 * Math.sin(a * (n + 2) + ph[1]) + 0.07 * Math.sin(a * n * 3 + ph[2]); };
    const ridge = (f, col) => { x.beginPath(); x.moveTo(0, foot); for (let q = 0; q <= P; q += 4) x.lineTo(q, -f(q)); x.lineTo(P, -f(P)); x.lineTo(P, foot); x.closePath(); x.fillStyle = col; x.fill(); };
    const DO = {
      peaks() {
        const list = []; for (let i = 0; i < n * 2; i++) list.push({ x: (i + r() * 0.6) * P / (n * 2), h: h * (i % 2 ? 0.45 + r() * 0.25 : 0.75 + r() * 0.4), w: l.wave * k * (0.5 + r() * 0.22), j: r() });
        list.sort((a, b) => b.h - a.h);
        for (const m of list) wrap(() => {
          const L = [[m.x - m.w, foot], [m.x - m.w * 0.55, -m.h * 0.42], [m.x - m.w * 0.38, -m.h * 0.5], [m.x - m.w * 0.12, -m.h * 0.9], [m.x, -m.h]], R = [[m.x + m.w * 0.16, -m.h * 0.82], [m.x + m.w * 0.3, -m.h * 0.68], [m.x + m.w * 0.52, -m.h * 0.38], [m.x + m.w, foot]];
          x.beginPath(); for (const p of [...L, ...R]) x.lineTo(p[0], p[1]); x.closePath(); x.fillStyle = l.c; x.fill();
          x.save(); x.clip(); x.fillStyle = l.lit; x.beginPath(); x.moveTo(m.x, -m.h - 2); for (const p of [[0.1 - m.j * 0.12, 0.72], [-0.06, 0.55], [0.1, 0.32], [-0.04, 0]]) x.lineTo(m.x + m.w * p[0] * sunny, -m.h * p[1]); x.lineTo(m.x + m.w * sunny * 1.2, foot); x.lineTo(m.x + m.w * sunny * 1.2, -m.h - 2); x.closePath(); x.fill();
          if (l.snow) { x.beginPath(); x.moveTo(m.x, -m.h - 3); const s = m.h * 0.3; for (const p of [[-0.62, 0.7], [-0.36, 0.86], [-0.2, 0.62], [0.02, 0.9], [0.2, 0.66], [0.38, 0.9], [0.62, 0.66]]) x.lineTo(m.x + p[0] * s, -m.h + s * p[1] + s * 0.2); x.closePath(); x.fillStyle = l.snow; x.fill(); x.fillStyle = Ink.mix(l.snow, l.c, 0.35); x.beginPath(); x.moveTo(m.x, -m.h - 3); x.lineTo(m.x - sunny * s * 0.7, -m.h + s); x.lineTo(m.x - sunny * s * 0.2, -m.h + s * 0.62); x.lineTo(m.x + sunny * s * 0.04, -m.h + s); x.closePath(); x.fill(); }
          x.restore();
        });
        if (l.deco === 'light') { const m = list[1], s = h * 0.2; wrap(() => { const y = -m.h + s * 0.12; x.fillStyle = Ink.dark(l.c, 0.38); x.beginPath(); x.moveTo(m.x - s * 0.17, y); x.lineTo(m.x - s * 0.1, y - s * 0.8); x.lineTo(m.x + s * 0.1, y - s * 0.8); x.lineTo(m.x + s * 0.17, y); x.fill(); x.fillRect(m.x - s * 0.15, y - s * 0.84, s * 0.3, s * 0.06); x.fillRect(m.x - s * 0.08, y - s, s * 0.16, s * 0.2); x.beginPath(); x.moveTo(m.x - s * 0.13, y - s); x.lineTo(m.x, y - s * 1.16); x.lineTo(m.x + s * 0.13, y - s); x.fill(); x.fillStyle = Ink.light(l.lit, 0.3); x.fillRect(m.x - s * 0.13, y - s * 0.3, s * 0.26, s * 0.12); x.fillRect(m.x - s * 0.11, y - s * 0.62, s * 0.22, s * 0.12); }); }
      },
      // the tops of the clouds, seen from above: rows of round heads, lit from the sky
      sea() { const N = Math.round(P / (l.wave * k * 0.42)); for (let row = 0; row < 3; row++) for (const lit of [0, 1]) for (let i = 0; i < N; i++) { const q0 = Ink.hash(i * 7 + row * 31 + l.seed), q = (i + row * 0.35 + q0 * 0.5) * P / N, w = l.wave * k * (0.2 + 0.16 * Ink.hash(i * 11 + row + l.seed)), y = -h * (0.78 - row * 0.32) * (0.6 + 0.5 * wavy(q)) + w * 0.6; wrap(() => { x.beginPath(); x.ellipse(q - (lit ? sunny * -w * 0.12 : 0), y - (lit ? w * 0.2 : 0), w * (lit ? 0.86 : 1), w * (lit ? 0.56 : 0.72), 0, 0, 7); x.fillStyle = lit ? Ink.mix(l.lit, l.c, row * 0.22) : l.c; x.fill(); }); } x.fillStyle = l.c; x.fillRect(0, -h * 0.05, P, foot + h * 0.05); },
      hills() {
        const f = (q) => h * (0.25 + 0.75 * wavy(q)); ridge(f, l.lit); ridge((q) => f(q) - h * 0.09 - h * 0.05 * wavy(q * 1), l.c);
        const spot = (N, fn) => { for (let i = 0; i < N; i++) { const q = r() * P, y = -f(q); wrap(() => fn(q, y, r)); } };
        if (l.deco === 'firs') for (let i = 0; i < n * 9; i++) { const q = r() * P, dy = r() * h * 0.45, s = (5 + r() * 5) * k; if (wavy(q * 1.0) < 0.35) continue; wrap(() => { x.fillStyle = Ink.dark(l.c, 0.12 + (i % 3) * 0.05); x.beginPath(); x.moveTo(q - s * 0.45, -f(q) + dy + s * 0.2); x.lineTo(q, -f(q) + dy - s * 1.5); x.lineTo(q + s * 0.45, -f(q) + dy + s * 0.2); x.fill(); }); }
        if (l.deco === 'cacti') spot(n * 5, (q, y) => { const s = (4 + r() * 4) * k; y += h * 0.06; x.strokeStyle = Ink.dark(l.c, 0.3); x.lineCap = 'round'; x.lineWidth = s * 0.55; x.beginPath(); x.moveTo(q, y); x.lineTo(q, y - s * 2.6); x.moveTo(q - s, y - s * 1.7); x.lineTo(q - s, y - s * 1.1); x.lineTo(q, y - s); x.moveTo(q + s, y - s * 2); x.lineTo(q + s, y - s * 1.4); x.lineTo(q, y - s * 1.3); x.stroke(); });
        if (l.deco === 'cabins') {                                     // firs and huts with a warm window
          for (let i = 0; i < n * 10; i++) { const q = r() * P, dy = r() * h * 0.5, s = (6 + r() * 5) * k; if (wavy(q) < 0.3) continue; wrap(() => { x.fillStyle = Ink.mix('#6f9fae', l.c, 0.25 + (i % 3) * 0.12); x.beginPath(); x.moveTo(q - s * 0.5, -f(q) + dy + s * 0.2); x.lineTo(q, -f(q) + dy - s * 1.7); x.lineTo(q + s * 0.5, -f(q) + dy + s * 0.2); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(q - s * 0.2, -f(q) + dy - s); x.lineTo(q, -f(q) + dy - s * 1.7); x.lineTo(q + s * 0.2, -f(q) + dy - s); x.fill(); }); }
          spot(n * 2, (q, y) => { const s = 8 * k; y += 9 * k; const g = x.createRadialGradient(q, y - s * 0.2, 0, q, y - s * 0.2, s * 2.6); g.addColorStop(0, 'rgba(255,200,110,.6)'); g.addColorStop(1, 'rgba(255,200,110,0)'); x.fillStyle = g; x.fillRect(q - s * 3, y - s * 3, s * 6, s * 6); x.fillStyle = '#9a6a5c'; x.fillRect(q - s, y - s * 0.8, s * 2, s * 1.1); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(q - s * 1.4, y - s * 0.7); x.lineTo(q, y - s * 1.9); x.lineTo(q + s * 1.4, y - s * 0.7); x.fill(); x.fillStyle = '#ffdc78'; x.fillRect(q - s * 0.5, y - s * 0.5, s * 0.4, s * 0.45); x.fillRect(q + s * 0.15, y - s * 0.5, s * 0.4, s * 0.45); });
        }
        if (l.deco === 'forges') spot(n * 2, (q, y) => {               // the smiths' chimneys: a red window, a spark
          const s = 8 * k; y += 8 * k; const g = x.createRadialGradient(q, y - s * 0.3, 0, q, y - s * 0.3, s * 3); g.addColorStop(0, 'rgba(255,140,70,.6)'); g.addColorStop(1, 'rgba(255,120,60,0)'); x.fillStyle = g; x.fillRect(q - s * 3, y - s * 3.3, s * 6, s * 6); x.fillStyle = Ink.dark(l.c, 0.35); x.fillRect(q - s, y - s, s * 2, s * 1.2); x.fillRect(q + s * 0.35, y - s * 2.3, s * 0.4, s * 1.5); x.beginPath(); x.moveTo(q - s * 1.2, y - s * 0.95); x.lineTo(q - s * 0.2, y - s * 1.7); x.lineTo(q + s * 1.2, y - s * 0.95); x.fill(); x.fillStyle = '#ffb45a'; x.fillRect(q - s * 0.55, y - s * 0.65, s * 0.5, s * 0.45); x.fillRect(q + s * 0.2, y - s * 0.65, s * 0.4, s * 0.45); });
        if (l.deco === 'fields') {
          x.save(); x.beginPath(); x.moveTo(0, foot); for (let q = 0; q <= P; q += 4) x.lineTo(q, -f(q) + h * 0.1); x.lineTo(P, foot); x.clip();
          const cols = ['#c9dd7a', '#b4d982', '#e6dc86', '#86bf78']; for (let i = 0; i < n * 3; i++) { const q = (i + r() * 0.5) * P / (n * 3), y = -f(q) + h * (0.22 + r() * 0.5), w = (34 + r() * 30) * k; x.fillStyle = cols[i % 4]; x.strokeStyle = Ink.dark(l.c, 0.16); x.lineWidth = 1.4 * k; x.beginPath(); x.moveTo(q - w, y + 5 * k); x.quadraticCurveTo(q, y - 9 * k, q + w, y + 2 * k); x.lineTo(q + w * 0.8, y + 19 * k); x.quadraticCurveTo(q, y + 9 * k, q - w * 1.1, y + 22 * k); x.closePath(); x.fill(); x.stroke(); x.globalAlpha = 0.35; for (let s = -2; s < 3; s++) { x.beginPath(); x.moveTo(q + s * w * 0.36, y - 3 * k); x.lineTo(q + s * w * 0.34 - 3 * k, y + 14 * k); x.stroke(); } x.globalAlpha = 1; }
          x.restore();
          spot(n * 2, (q, y) => { const s = 7 * k; x.fillStyle = Ink.dark(l.c, 0.22); for (const o of [-1.3, 0, 1.1]) { x.beginPath(); x.arc(q + o * s, y + 3 * k - Math.abs(o) * -1.5, s * (1 - Math.abs(o) * 0.2), 0, 7); x.fill(); } });
          spot(n + 1, (q, y) => { const s = 8 * k; y += 7 * k; x.fillStyle = '#fbf3df'; x.fillRect(q - s, y - s * 0.9, s * 2, s * 1.1); x.fillStyle = '#dd7458'; x.beginPath(); x.moveTo(q - s * 1.3, y - s * 0.85); x.lineTo(q - s * 0.6, y - s * 1.8); x.lineTo(q + s * 0.6, y - s * 1.8); x.lineTo(q + s * 1.3, y - s * 0.85); x.fill(); x.fillStyle = '#7b6a80'; x.fillRect(q - s * 0.2, y - s * 0.4, s * 0.45, s * 0.6); });
        }
      },
      woods() { const N = Math.round(P / (l.wave * k * 0.3)); for (let row = 0; row < 2; row++) for (let i = 0; i < N; i++) { const q = (i + row * 0.5 + r() * 0.3) * P / N, H2 = h * (0.55 + 0.45 * wavy(q)) * (row ? 0.72 : 1) * (0.8 + r() * 0.35), w = P / N * 0.8; wrap(() => { x.fillStyle = row ? l.lit : l.c; for (let s = 0; s < 3; s++) { x.beginPath(); x.moveTo(q - w * (1 - s * 0.24), -H2 * s * 0.3); x.lineTo(q, -H2 * (0.52 + s * 0.24)); x.lineTo(q + w * (1 - s * 0.24), -H2 * s * 0.3); x.fill(); } x.fillRect(q - w, -H2 * 0.05, w * 2, foot + h * 0.1); }); } },
      mesas() { for (let i = 0; i < n; i++) { const q = (i + r() * 0.4) * P / n, w = l.wave * k * (0.26 + r() * 0.2), H2 = h * (0.6 + r() * 0.4); wrap(() => { const T = [[-1.25, 0.0], [-1.0, 0.45], [-0.9, 0.5], [-0.86, 0.97], [-0.7, 1], [0.72, 1], [0.86, 0.95], [0.9, 0.5], [1.02, 0.44], [1.3, 0]]; x.beginPath(); x.moveTo(q - w * 1.4, foot); for (const p of T) x.lineTo(q + p[0] * w, -p[1] * H2); x.lineTo(q + w * 1.4, foot); x.closePath(); x.fillStyle = l.c; x.fill(); x.save(); x.clip(); x.fillStyle = l.lit; x.fillRect(sunny > 0 ? q + w * 0.1 : q - w * 1.4, -H2 * 1.1, w * 1.3, H2 * 1.1 + foot); x.fillStyle = Ink.alpha(Ink.dark(l.c, 0.3), 0.35); for (const y of [0.86, 0.72, 0.5]) x.fillRect(q - w * 1.4, -H2 * y, w * 2.8, H2 * 0.045); x.restore(); if (l.gate && i % 2) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(q - w * 0.25 * sunny, -H2 * 0.18, w * 0.34, H2 * 0.5, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; } }); } ridge(() => h * 0.06, l.lit); },
      // giant mushrooms between firs, some with a lit window
      shrooms() {
        ridge((q) => h * (0.1 + 0.08 * wavy(q)), l.c);
        const one = (q, H2, w, col, low) => wrap(() => { const s = w * 0.17; x.fillStyle = low ? l.lit : Ink.mix(l.lit, '#fff6e0', 0.3); x.beginPath(); x.moveTo(q - s * 1.7, h * 0.05); x.quadraticCurveTo(q - s * 0.8, -H2 * 0.4, q - s, -H2 * 0.8); x.lineTo(q + s, -H2 * 0.8); x.quadraticCurveTo(q + s * 0.8, -H2 * 0.4, q + s * 1.7, h * 0.05); x.fill(); const y = -H2 * 0.7, u = H2 * 0.42; x.beginPath(); x.moveTo(q - w, y); x.bezierCurveTo(q - w * 0.95, y - u, q + w * 0.95, y - u, q + w, y); x.quadraticCurveTo(q, y - u * 0.22, q - w, y); x.fillStyle = col; x.fill(); x.save(); x.clip(); x.fillStyle = Ink.light(col, 0.28); x.beginPath(); x.ellipse(q + sunny * w * 0.35, y - u * 0.62, w * 0.55, u * 0.2, 0, 0, 7); x.fill(); for (const p of [[-0.55, 0.28, 0.1], [-0.1, 0.5, 0.13], [0.4, 0.3, 0.11], [0.7, 0.18, 0.06]]) { x.beginPath(); x.ellipse(q + p[0] * w, y - p[1] * u, p[2] * w, p[2] * w * 0.7, 0, 0, 7); x.fill(); } x.restore(); if (H2 > h * 0.75) { x.fillStyle = '#fff0a0'; x.beginPath(); x.arc(q, -H2 * 0.36, Math.max(1.5, s * 0.36), 0, 7); x.fill(); } });
        const N = n * 3; for (let i = 0; i < N * 2; i++) { const q = (i + r() * 0.7) * P / (N * 2), H2 = h * (0.3 + r() * 0.3), w = P / N * 0.2; wrap(() => { x.fillStyle = Ink.dark(l.c, 0.06); for (let s = 0; s < 3; s++) { x.beginPath(); x.moveTo(q - w * (1 - s * 0.24), -H2 * s * 0.3); x.lineTo(q, -H2 * (0.52 + s * 0.24)); x.lineTo(q + w * (1 - s * 0.24), -H2 * s * 0.3); x.fill(); } }); }
        for (let i = 0; i < N; i++) { const big = i % 3 === 0, H2 = h * (big ? 0.85 + r() * 0.3 : 0.35 + r() * 0.3); one((i + r() * 0.5) * P / N, H2, H2 * (0.36 + r() * 0.14), l.caps[i % l.caps.length], !big); }
        if (l.beams) for (let i = 0; i < 4; i++) { const q = (i + r() * 0.6) * P / 4, w = (18 + r() * 26) * k; wrap(() => { const g = x.createLinearGradient(0, -h - over, 0, h * 0.1); g.addColorStop(0, 'rgba(255,248,205,0)'); g.addColorStop(0.45, 'rgba(255,248,205,.42)'); g.addColorStop(1, 'rgba(255,248,205,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(q + w * 2.6, -h - over); x.lineTo(q + w * 3.6, -h - over); x.lineTo(q + w * 0.6, h * 0.1); x.lineTo(q - w * 1.2, h * 0.1); x.fill(); }); }
      },
      // volcanoes: a glowing mouth, streams of lava, a plume that the wind bends
      cones() {
        for (let i = 0; i < n; i++) { const q = (i + 0.3 + r() * 0.4) * P / n, w = l.wave * k * 0.5, H2 = h * (i % 2 ? 0.5 + r() * 0.2 : 0.84 + r() * 0.16), top = w * (i % 2 ? 0.12 : 0.17), j = r(), flip = i % 3 === 1 ? -1 : 1; wrap(() => {
          for (let p = 7; p >= 0; p--) { const u = p / 7, y = -H2 - u * over * 0.95, z = top * (0.8 + u * 1.9); x.globalAlpha = 0.34 * (1 - u * 0.8); x.fillStyle = u < 0.25 ? '#ff9d62' : Ink.mix('#c0687a', art.sky[1], u * 0.5); x.beginPath(); x.ellipse(q + sunny * u * u * w * 0.34 + Math.sin(p * 2.1 + j * 6) * top * 0.25, y, z, z * 0.62, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
          const g = x.createRadialGradient(q, -H2, 0, q, -H2, top * 4.2); g.addColorStop(0, 'rgba(255,150,80,.75)'); g.addColorStop(1, 'rgba(255,120,60,0)'); x.fillStyle = g; x.fillRect(q - top * 4.2, -H2 - top * 4.2, top * 8.4, top * 8.4);
          x.beginPath(); x.moveTo(q - w * 1.05, foot); x.quadraticCurveTo(q - w * 0.34, -H2 * 0.36, q - top, -H2); x.lineTo(q - top * 0.5, -H2 + 3 * k); x.lineTo(q + top * 0.3, -H2 + 1.5 * k); x.lineTo(q + top, -H2 - 1 * k); x.quadraticCurveTo(q + w * 0.34, -H2 * 0.36, q + w * 1.05, foot); x.closePath(); x.fillStyle = l.c; x.fill(); x.save(); x.clip();
          x.fillStyle = l.lit; x.beginPath(); x.moveTo(q + sunny * top * 0.2, -H2 - 9); for (const p of [[0.1, 0.8], [0.05, 0.55], [0.2, 0.3], [0.12, 0]]) x.lineTo(q + sunny * w * p[0], -H2 * p[1]); x.lineTo(q + sunny * w * 1.2, foot); x.lineTo(q + sunny * w * 1.2, -H2 - 9); x.fill();
          for (const m of [[-0.1, 0.24, 0.52], [0.3, -0.12, 0.34]]) for (const [col, wd] of [['#e2512c', 5.5], ['#ffc466', 2.2]]) { x.strokeStyle = col; x.lineWidth = wd * k; x.lineCap = 'round'; x.beginPath(); x.moveTo(q + top * m[0] * flip, -H2 + 2 * k); x.bezierCurveTo(q - top * 0.9 * flip, -H2 * 0.86, q + top * 6.4 * m[1] * flip, -H2 * 0.74, q + w * m[1] * 0.6 * flip, -H2 * (1 - m[2])); x.stroke(); }
          x.restore(); x.fillStyle = '#ffc060'; x.beginPath(); x.moveTo(q - top * 0.86, -H2 + 0.4 * k); x.lineTo(q - top * 0.5, -H2 + 3.4 * k); x.lineTo(q + top * 0.3, -H2 + 1.9 * k); x.lineTo(q + top * 0.86, -H2 - 0.4 * k); x.quadraticCurveTo(q, -H2 - 2.6 * k, q - top * 0.86, -H2 + 0.4 * k); x.fill();
        }); }
        x.save(); x.globalCompositeOperation = 'destination-out'; const e = x.createLinearGradient(0, -h - over, 0, -h - over * 0.15); e.addColorStop(0, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = e; x.fillRect(0, -h - over, P, over * 0.85); x.restore();      // the glow ends softly, not at the edge of the picture
      },
      craters() { const f = (q) => h * (0.2 + 0.55 * wavy(q)); ridge(f, l.lit); ridge((q) => f(q) - h * 0.08, l.c); for (let i = 0; i < n * 3; i++) { const q = r() * P, y = -f(q) + h * (0.2 + r() * 0.4), s = (8 + r() * 14) * k; wrap(() => { x.fillStyle = Ink.dark(l.c, 0.2); x.beginPath(); x.ellipse(q, y, s, s * 0.3, 0, 0, 7); x.fill(); x.strokeStyle = l.lit; x.lineWidth = 2 * k; x.beginPath(); x.ellipse(q, y + 1.5 * k, s, s * 0.3, 0, 0.1, 3); x.stroke(); }); }
        if (l.deco === 'domes') for (let i = 0; i < n; i++) { const q = (i + 0.25 + r() * 0.5) * P / n, y = -f(q) + 6 * k, s = (9 + r() * 5) * k; wrap(() => { for (const o of [[-1.2, 0.7], [1.15, 0.6], [0, 1]]) { const z = s * o[1]; x.fillStyle = '#dcdcf0'; x.beginPath(); x.arc(q + o[0] * s, y, z, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(70,60,130,.35)'; x.beginPath(); x.arc(q + o[0] * s, y, z, Math.PI, Math.PI * 1.45); x.lineTo(q + o[0] * s, y); x.fill(); x.fillStyle = '#ffe08a'; x.fillRect(q + o[0] * s - z * 0.2, y - z * 0.55, z * 0.42, z * 0.26); } }); } }
    };
    (DO[l.shape] || DO.hills)();
    // the air between us and the layer: paler at its foot
    x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, -h, 0, foot); g.addColorStop(0, Ink.alpha(art.haze, 0)); g.addColorStop(1, Ink.alpha(art.haze, l.shape === 'sea' ? 0.25 : art.fog || 0.55)); x.fillStyle = g; x.fillRect(0, -h - over, P, h + over + foot);
    return { c: Sprites.freeze(c), P, top: h + over, foot, l, solid: h * (SOLID[l.shape] === undefined ? 0.2 : SOLID[l.shape]) - (SOLID[l.shape] === null ? foot : 0), floor: Ink.mix(l.c, art.haze, l.shape === 'sea' ? 0.25 : art.fog || 0.55), hh: h + over + foot };
  }

  // camX, camY in metres, px = px per metre of the road (without the zoom), t in s, low = px from the top below which the road hides everything
  function draw(ctx, camX, camY, px, t, low = H) {
    if (off) return; low = Math.max(1, Math.min(H, Math.ceil(low))); const R = (v) => Math.round(v * D) / D;       // on whole device pixels a blit is a plain copy
    const ys = strips.map((s) => R(s.l.at * H + soft(camY, s.l.par, px))), hide = (i) => { let v = low; for (let j = i; j < strips.length; j++) v = Math.min(v, Math.ceil(ys[j] - strips[j].solid)); return Math.max(1, v); };
    // whole pictures under a clip, in device pixels: a plain copy; a part of a picture would cost three times as much
    const blit = (c, x, y) => { const l = Math.round(x * D), t = Math.round(y * D); if (l < W * D && l + c.width > 0) ctx.drawImage(c, l, t); }, below = (y) => { ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, Math.ceil(W * D), Math.round(y * D)); ctx.clip(); };
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.save();
    below(hide(0)); blit(sky, 0, 0);
    if (clouds.length) { const k = U / 400; for (let i = 0; i < 5; i++) { const c = clouds[i % 3], span = W + c.w * 2, z = 0.02 + (i % 3) * 0.012, x = (((i / 5 + Ink.hash(i * 9) * 0.12) * span + t * (3 + i % 3 * 2) - camX * px * z) % span + span) % span - c.w; blit(c, R(x), R(H * (0.03 + Ink.hash(i * 5 + 2) * 0.3) + 4 * k + soft(camY, 0.02, px))); } }
    strips.forEach((s, i) => {
      const y = ys[i], end = hide(i + 1), off = ((camX * px * s.l.par - t * (s.l.drift || 0)) % s.P + s.P) % s.P;
      below(end); for (let x = R(-off); x < W; x += s.P) blit(s.c, x, R(y - s.top));
      if (y + s.foot < end) { ctx.fillStyle = s.floor; ctx.fillRect(0, (y + s.foot - 1) * D, W * D, (end - y - s.foot + 2) * D); }
    });
    ctx.restore(); ctx.restore(); ctx.imageSmoothingEnabled = true;
  }
  // the disc of the moon once more, over the darkness of the night
  function moon(ctx) { if (!sky) return; const s = art.sun, r = s.r * Math.max(U, W * 0.45), x = s.x * W, y = s.y * H; ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(sky, 0, 0); ctx.restore(); }
  // the horizon sinks when one climbs, but never leaves the picture
  const soft = (camY, par, px) => { const v = camY * px * par * 0.8, m = H * 0.12; return m * Math.tanh(v / m); };

  return { reset, draw, moon, hide, release, get pixels() { return pixels; } };
})();
