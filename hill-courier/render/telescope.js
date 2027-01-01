// The last picture of the Moon, after delivery 33: what everybody at home sees when it lands. Night over the valley, people on the roofs, Otto at Selma's telescope, and on the
// big Moon a tiny pickup whose tracks draw an envelope with a heart, as if somebody signed it. SkyDrop flies past with the parcels on one string, then the Moon blinks: three short, one long.
// A layer of render/render.js. Render.hold(run) says how long it stands before the result covers it. Used by nothing else; Otto's letter 33 tells the same.

(() => {
  const TAU = Math.PI * 2, HOLD = 10, FROM = 0.7, FADE = 0.7, SIGN = 1.9, LONG = 4.2, HEART = SIGN + LONG, BLINK = HEART + 0.7;      // s after the delivery: the picture comes, the pickup sets off, how long it signs, the heart lights up, the Moon blinks
  const S = { run: null, on: false, since: 0 };
  let far = null, key = '';
  const isOn = (run) => !!run && run.track.id === 'moon-33';
  function update(run, m, dt) { if (S.run !== run) { S.run = run; S.on = isOn(run); S.since = 0; } if (!S.on) return; S.since = run.over === 'delivered' ? S.since + dt : 0; }

  // the way of the pickup on the Moon, in shares of its radius, y down: the envelope, its flap, then the heart, in one go like a signature
  const WAY = (() => {
    const out = [], line = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.03); for (let i = 0; i < n; i++) out.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); };
    const P = [[-0.84, 0.36], [-0.56, 0.36], [0.56, 0.36], [0.56, -0.38], [-0.56, -0.38], [-0.56, 0.36], [-0.56, -0.38], [-0.14, 0.02]]; for (let i = 1; i < P.length; i++) line(P[i - 1], P[i]);
    const heart = (a) => [0.018 * 16 * Math.sin(a) ** 3 * 0.86, 0.02 - 0.0145 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; const h = []; for (let i = 0; i <= 40; i++) h.push(heart(Math.PI + i / 40 * TAU));
    line(P[P.length - 1], h[0]); out.push(...h); const n = h[h.length - 1]; line(n, [0.14, 0.02]); line([0.14, 0.02], [0.56, -0.38]); return out;
  })();
  // the Moon in the picture: x, y, r in px
  const place = (W, H) => (W > H ? [W * 0.5, H * 0.385, H * 0.315] : [W * 0.5, H * 0.33, Math.min(W * 0.4, H * 0.26)]);

  // what stands still: the sky, the Moon with its craters, the hills. Painted once for the size of the screen
  function paint(W, H, D) {
    const k = [W, H, D].join(); if (far && key === k) return far; release(); key = k; const c = Sprites.make(Math.round(W * D), Math.round(H * D)), x = c.getContext('2d', { alpha: false }), r = Ink.rng(5); x.scale(D, D); const [mx, my, R] = place(W, H);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0f1440'); g.addColorStop(0.6, '#33376f'); g.addColorStop(1, '#6d5f95'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { x.globalAlpha = 0.3 + r() * 0.6; x.fillStyle = '#fff8e0'; const q = 1 + r() * 1.3; x.fillRect(r() * W, r() * H * 0.72, q, q); } x.globalAlpha = 1;
    { const h = x.createRadialGradient(mx, my, R * 0.9, mx, my, R * 1.7); h.addColorStop(0, 'rgba(233,228,250,.42)'); h.addColorStop(1, 'rgba(200,190,240,0)'); x.fillStyle = h; x.fillRect(mx - R * 1.7, my - R * 1.7, R * 3.4, R * 3.4); }
    x.save(); x.beginPath(); x.arc(mx, my, R, 0, TAU); x.fillStyle = '#d9d4ea'; x.fill(); x.clip(); x.beginPath(); x.arc(mx - R * 0.18, my - R * 0.16, R * 1.02, 0, TAU); x.fillStyle = '#efecf8'; x.fill();
    for (const [u, v, q] of [[-0.62, -0.56, 0.16], [0.72, 0.12, 0.13], [-0.8, 0.06, 0.1], [0.3, -0.72, 0.15], [-0.18, 0.7, 0.18], [0.44, 0.62, 0.11], [-0.24, -0.76, 0.07], [0.74, -0.34, 0.07], [0.12, 0.88, 0.08]]) { x.beginPath(); x.ellipse(mx + u * R, my + v * R, q * R, q * R * 0.86, 0, 0, TAU); x.fillStyle = '#c4bedb'; x.fill(); x.beginPath(); x.ellipse(mx + u * R + q * R * 0.12, my + v * R + q * R * 0.14, q * R * 0.8, q * R * 0.66, 0, 0, TAU); x.fillStyle = '#d3cee6'; x.fill(); } x.restore();
    x.beginPath(); x.arc(mx, my, R, 0, TAU); x.strokeStyle = '#2b2740'; x.lineWidth = Math.max(2, R * 0.022); x.stroke();
    const hill = (at, h, wave, col, seed) => { x.beginPath(); x.moveTo(-5, H); for (let q = -5; q <= W + 6; q += 5) x.lineTo(q, H * at - H * h * Ink.noise(q / wave, seed)); x.lineTo(W + 6, H); x.fillStyle = col; x.fill(); }; hill(0.86, 0.13, 130, '#40437a', 4); hill(0.93, 0.1, 170, '#33366a', 8);
    Sprites.sky += c.width * c.height; far = Sprites.freeze(c); return far;
  }
  function release() { if (far) { Sprites.sky = Math.max(0, Sprites.sky - far.width * far.height); Sprites.free(far); far = null; key = ''; } }

  // draw in metres, y up, the foot at x, y (px), k px per metre
  function stand(c, x, y, k, fn) { const was = Sprites.ppm; Sprites.ppm = Math.max(20, Math.ceil(k * c.getTransform().a / 12) * 12); c.save(); c.translate(x, y); c.scale(k, -k); fn(); c.restore(); Sprites.ppm = was; }
  const box = (c, x, y, z, a, i) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z); Dangers.box(c, i); c.restore(); };

  // s: seconds since the delivery, t: the clock, a: how much of the picture is there
  function scene(c, W, H, D, s, t, build) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(paint(W, H, D), 0, 0); c.setTransform(D, 0, 0, D, 0, 0); const [mx, my, R] = place(W, H), tall = W < H, U = Math.min(H, W * 0.86);
    // three short, one long
    const b = s - BLINK, on = b < 0 ? 0 : b < 1.35 ? (b % 0.45 < 0.22 ? 1 : 0) : b < 2.5 ? 1 : 0; if (on) { const g = c.createRadialGradient(mx, my, R * 0.85, mx, my, R * 2); g.addColorStop(0, 'rgba(255,236,150,.75)'); g.addColorStop(1, 'rgba(255,226,130,0)'); c.fillStyle = g; c.fillRect(mx - R * 2, my - R * 2, R * 4, R * 4); c.beginPath(); c.arc(mx, my, R, 0, TAU); c.fillStyle = 'rgba(255,240,170,.45)'; c.fill(); }
    // the signature and the one who writes it
    const q = Math.max(0, Math.min(1, (s - SIGN) / LONG)), n = Math.floor(q * (WAY.length - 1)), px = (p) => [mx + p[0] * R, my + p[1] * R];
    if (n > 0) { const way = () => { c.beginPath(); for (let i = 0; i <= n; i++) { const p = px(WAY[i]); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } }; c.lineCap = c.lineJoin = 'round'; way(); c.strokeStyle = 'rgba(255,214,90,.5)'; c.lineWidth = R * 0.085; c.stroke(); way(); c.strokeStyle = '#8a5fc0'; c.lineWidth = R * 0.042; c.stroke(); }
    if (s > HEART - 0.4) { const k = Utils.smooth((s - HEART + 0.4) / 0.4) * (1 + 0.06 * Math.sin(t * 5)); c.save(); c.translate(mx, my + R * 0.01); c.scale(R * 0.95 * k, -R * 0.95 * k); Ink.blob(c, [[0, -0.2], [-0.27, 0.06], [-0.14, 0.23], [0, 0.1], [0.14, 0.23], [0.27, 0.06]]); c.fillStyle = '#ff5a78'; c.fill(); Ink.stroke(c, '#2b2740', 0.035); c.restore(); }
    { const p = px(WAY[n]), z = px(WAY[Math.min(WAY.length - 1, n + 2)]), back = z[0] < p[0] - 0.5, g = Build.geometry(build), k = R * Math.min(0.46 / (g.x1 - g.x0), 0.2); const lean = Math.atan2(z[1] - p[1], Math.abs(z[0] - p[0]) + 0.01) * 0.55, hop = q > 0 && q < 1 ? Math.abs(Math.sin(t * 7)) * R * 0.025 : 0; c.save(); c.translate(p[0], p[1] - hop); if (back) c.scale(-1, 1); c.rotate(lean); Render.car(c, build, { scale: k, t, mood: 'joy', cheer: q >= 1, shadow: false, bowl: true }); c.restore(); }
    // SkyDrop brings the parcels home, all on one string
    { const f = (s - SIGN - 0.6) / 5.6, x = W * (-0.1 + 1.45 * f), y = H * (tall ? 0.075 : 0.13), k = U * 0.15; if (f > 0 && f < 1.1) { const P = []; for (let i = 0; i < 9; i++) P.push([x - k * (0.95 + i * 0.52), y + k * (0.3 + 0.17 * Math.sin(t * 3 - i * 0.9) + i * 0.02)]); c.beginPath(); c.moveTo(x, y + k * 0.2); for (const p of P) c.lineTo(p[0], p[1]); c.strokeStyle = '#efe6ff'; c.lineWidth = Math.max(1.4, k * 0.03); c.stroke(); P.forEach((p, i) => box(c, p[0], p[1], k * (0.85 + 0.25 * Ink.hash(i)), Math.sin(t * 3 - i) * 0.3, i)); stand(c, x, y, k, () => SkyDropArt.draw(c, 0, 0, t, { mood: 'joy', say: 'heart', k: 1 })); } }
    // at home: people on the roofs and Otto at the telescope
    const y = H * 0.985, k = U / 7.6, wave = (kind, x, up, big = 1) => stand(c, x, up, k * big, () => People.folk(c, kind, 0, 0, t + x, true));
    for (const [u, v, who, dx] of tall ? [[0.17, 0, 'girl', 0.1], [0.86, 1, 'granny', -0.1]] : [[0.1, 0, 'girl', 0.25], [0.275, 2, 'farmer', 0.1], [0.92, 1, 'granny', -0.2]]) { stand(c, u * W, y, k * 0.8, () => VillageArt.house(c, regionArt('valley'), v, 1, t)); wave(who, u * W + dx * k, y - k * 0.8 * ROOF[v], 0.62); }
    const ox = W * (tall ? 0.52 : 0.62); stand(c, ox, y, k, () => { for (const p of [[-0.75, 0], [-0.2, 0.02], [-0.5, -0.02]]) Ink.tube(c, [[-0.47, 1.05], [p[0], p[1]]], 0.06, '#8a5a3c'); const a = Math.atan2((y - my) - k * 1.1, mx - ox + k * 0.47); c.save(); c.translate(-0.47, 1.1); c.rotate(a); Ink.box(c, -0.42, -0.1, 0.42, 0.1, 0.03); Ink.ink(c, '#e0a93c', 0.045); Ink.box(c, 0.4, -0.13, 0.86, 0.13, 0.03); Ink.ink(c, '#c8842c', 0.045); Ink.box(c, -0.56, -0.06, -0.42, 0.06, 0.02); Ink.ink(c, '#5b557c', 0.04); c.restore(); });
    wave('otto', ox + k * 0.42, y); wave('selma', ox + k * 1.25, y);
    c.restore();
  }
  const ROOF = [2.3, 2.3, 2.3];
  function over(ctx, W, H, o) { if (!S.on || S.run !== o.run || S.since < FROM) return; const a = Utils.smooth((S.since - FROM) / FADE); if (a >= 0.5) scene(ctx, W, H, o.D, S.since, o.t, S.run.build); if (a < 1) { ctx.fillStyle = 'rgba(15,20,64,' + (1 - Math.abs(a * 2 - 1)) + ')'; ctx.fillRect(0, 0, W, H); } }      // through a moment of night
  const hold = Render.hold; Render.hold = (run) => (isOn(run) && run.over === 'delivered' ? HOLD : hold(run));
  Render.add({ reset: () => { S.run = null; release(); }, update, over, release, plan: (c, run) => (isOn(run) ? [() => { for (let i = 0; i < 5; i++) Dangers.box(c, i); }] : []) });
  globalThis.Telescope = { on: isOn, covers: (run) => S.on && S.run === run && S.since > FROM + FADE / 2, state: S, HOLD, scene };
})();
