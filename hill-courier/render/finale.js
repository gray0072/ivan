// The last delivery: the lamp for the lighthouse. All the way up it grows darker; at the top the lamp flies into its room, lights up, the storm opens and below lie all the villages of the journey,
// one light after another. A layer of render/render.js; it is on when the lamp is the cargo. Render.hold(run) says how long the picture wants to stand before a screen covers it;
// Render.vista(t) paints the same view alone for the screens.

(() => {
  const TAU = Math.PI * 2, HOLD = 9, T0 = 0.5, FLY = 1.5, ON = T0 + FLY, FIRST = ON + 1.2, NEXT = 0.55;      // s after the delivery: the lamp sets off, flies, is on; the first village, from one to the next
  const S = { run: null, on: false, since: 0, from: null, item: null, x: 0, y: 0 };
  // the villages of the road, seen from the top: place (shares of the picture), colour of their light
  const PLACE = [['valley', 0.075, 0.71, '#ffe27a'], ['forest', 0.2, 0.6, '#9fe8b0'], ['canyon', 0.325, 0.7, '#ffb27a'], ['snow', 0.42, 0.52, '#d6ecff'], ['volcano', 0.535, 0.63, '#ff8a5a'], ['summit', 0.86, 0.56, '#ffffff']];
  let far = null, key = '';

  const isOn = (run) => !!run && (run.track.n === 30 || run.cargo.some((c) => c.kind === 'lamp')) && !run.track.endless;
  function update(run, m, dt) {
    if (S.run !== run) { S.run = run; S.on = isOn(run); S.since = 0; S.from = S.item = null; Camera.show(null); Sky.hide(false); if (S.on) { S.x = run.track.finishX + 1.5 + 10.5; S.y = Track.heightAt(run.track, S.x) + 0.05; } }
    if (!S.on) return; if (run.over !== 'delivered') { S.since = 0; return; }
    if (!S.since) { S.item = run.cargo.find((c) => c.kind === 'lamp' && !c.lost) || null; Camera.show({ x: S.x - (Render.canvas.height > Render.canvas.width ? 2.8 : 5.6), y: S.y + 4.7, zoom: 0.5, after: 0.35, time: 2.1 }); } S.since += dt;
    if (S.since < T0 || !S.from) S.from = S.item ? [S.item.x, S.item.y] : [m.x, m.y + 1];
  }
  const lamp = () => (S.on ? Utils.smooth((S.since - ON) / 0.7) : 0);
  // the light of the day goes on the way up, and comes back with the lamp
  function dim(run) { if (!S.on || S.run !== run) return 0; const T = run.track, q = Math.max(0, Math.min(1, (run.car.body.x - T.startX) / Math.max(1, T.finishX - T.startX))); return (0.1 + 0.46 * q) * (1 - Utils.smooth((S.since - ON) / 2.2)); }

  // the measure of everything in the view: 1 on the reference phone; an upright one is narrow, there the width decides
  const unit = (W, H) => Math.min(H / 393, W / 640);

  // ---------- the view: painted once for the size of the screen, CSS pixels, y down ----------
  function paint(W, H, D) {
    const k = [W, H, D].join(); if (far && key === k) return far; release(); key = k; const c = Sprites.make(Math.round(W * D), Math.round(H * D)), x = c.getContext('2d', { alpha: false }); x.scale(D, D); const r = Ink.rng(8), u = unit(W, H);
    const g = x.createLinearGradient(0, 0, 0, H * 0.62); g.addColorStop(0, '#1a2458'); g.addColorStop(0.5, '#4d4c92'); g.addColorStop(0.8, '#d98a8c'); g.addColorStop(1, '#ffd08a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 80; i++) { x.globalAlpha = 0.35 + r() * 0.6; x.fillStyle = '#fff8e0'; const q = (0.6 + r() * 1.2) * u; x.fillRect(r() * W, r() * H * 0.36, q, q); } x.globalAlpha = 1;
    // the clouds have opened: their torn edges left and right are lit from below
    for (const s of [0, 1]) for (const [col, dy, z2] of [['#39406f', -0.1, 1.12], ['#d58b98', 0.16, 1], ['#54578c', -0.04, 0.98], ['#6b6da3', -0.24, 0.7]]) for (let i = 0; i < 8; i++) { const h = Ink.hash(i * 7 + s * 3), X = s ? W * (1.05 - i * 0.034) : W * (-0.05 + i * 0.034), Y = H * (0.03 + 0.022 * i + 0.03 * h), z = (50 - i * 4.4) * (0.85 + 0.3 * h) * u; x.fillStyle = col; x.beginPath(); x.ellipse(X, Y + z * dy, z * 1.5 * z2, z * 0.72 * z2, 0, 0, TAU); x.fill(); }
    const ridge = (at, h, wave, col, seed) => { x.beginPath(); x.moveTo(-5, H); for (let q = -5; q <= W + 6; q += 5) x.lineTo(q, H * at - H * h * Ink.noise(q / (wave * u), seed)); x.lineTo(W + 6, H); x.fillStyle = col; x.fill(); };
    ridge(0.52, 0.2, 70, '#8a6c9c', 4); ridge(0.56, 0.16, 46, '#6c5c94', 9); ridge(0.62, 0.12, 120, '#4f5688', 5); ridge(0.70, 0.12, 150, '#3f4f78', 7); ridge(0.79, 0.12, 190, '#334468', 11);
    const at = (n) => { const p = PLACE.find((q) => q[0] === n); return [p[1] * W, p[2] * H]; }, blob = (X, Y, a, b, col) => { x.beginPath(); x.ellipse(X, Y, a * u, b * u, 0, 0, TAU); x.fillStyle = col; x.fill(); }, tri = (X, Y, w, h, col) => { x.beginPath(); x.moveTo(X - w * u, Y); x.lineTo(X, Y - h * u); x.lineTo(X + w * u, Y); x.fillStyle = col; x.fill(); };
    { const [X, Y] = at('snow'); for (const p of [[-34, 6, 40, 46], [30, 8, 44, 58], [2, 10, 30, 34]]) { tri(X + p[0] * u, Y + p[1] * u, p[2], p[3], '#8fa3d2'); tri(X + p[0] * u, Y + (p[1] - p[3] * 0.55) * u, p[2] * 0.45, p[3] * 0.45, '#f2f6ff'); } blob(X, Y + 16 * u, 74, 12, '#b9c9ea'); }
    { const [X, Y] = at('forest'); blob(X, Y + 16 * u, 70, 14, '#3d6b66'); for (const p of [[-40, 24, 13, '#a8605e'], [-20, 38, 17, '#7a64a4'], [26, 34, 16, '#b07c4e'], [46, 22, 11, '#a8605e']]) { x.fillStyle = '#c9b9a8'; x.fillRect(X + (p[0] - 2.5) * u, Y - p[1] * u + 8 * u, 5 * u, p[1] * u); x.beginPath(); x.ellipse(X + p[0] * u, Y - p[1] * u + 10 * u, p[2] * u, p[2] * 0.85 * u, 0, Math.PI, 0); x.fillStyle = p[3]; x.fill(); } }
    { const [X, Y] = at('valley'); blob(X, Y + 16 * u, 84, 20, '#4d7a58'); blob(X + 44 * u, Y + 20 * u, 52, 13, '#5f8c5c'); for (const q of [-44, -34, 38, 50]) { blob(X + q * u, Y - 2 * u, 7, 8, '#3f6b50'); } }
    { const [X, Y] = at('canyon'); blob(X, Y + 16 * u, 74, 14, '#8f5058'); for (const p of [[-46, 24, 30], [34, 30, 36], [4, 14, 22]]) { x.fillStyle = '#a45c5a'; x.beginPath(); x.moveTo(X + (p[0] - p[2] * 0.62) * u, Y + 10 * u); x.lineTo(X + (p[0] - p[2] * 0.42) * u, Y - p[1] * u); x.lineTo(X + (p[0] + p[2] * 0.42) * u, Y - p[1] * u); x.lineTo(X + (p[0] + p[2] * 0.62) * u, Y + 10 * u); x.fill(); x.fillStyle = '#cf8468'; x.fillRect(X + (p[0] - p[2] * 0.42) * u, Y - p[1] * u, p[2] * 0.84 * u, 4 * u); } }
    { const [X, Y] = at('volcano'); const gl = x.createRadialGradient(X + 26 * u, Y - 62 * u, 0, X + 26 * u, Y - 62 * u, 52 * u); gl.addColorStop(0, 'rgba(255,140,80,.75)'); gl.addColorStop(1, 'rgba(255,120,70,0)'); x.fillStyle = gl; x.fillRect(X - 40 * u, Y - 124 * u, 132 * u, 124 * u); x.beginPath(); x.moveTo(X - 44 * u, Y + 14 * u); x.quadraticCurveTo(X + 10 * u, Y - 14 * u, X + 17 * u, Y - 60 * u); x.lineTo(X + 35 * u, Y - 60 * u); x.quadraticCurveTo(X + 42 * u, Y - 14 * u, X + 96 * u, Y + 14 * u); x.fillStyle = '#4a2f56'; x.fill(); x.strokeStyle = '#ff9a4e'; x.lineWidth = 2.4 * u; x.beginPath(); x.moveTo(X + 25 * u, Y - 60 * u); x.quadraticCurveTo(X + 20 * u, Y - 36 * u, X + 32 * u, Y - 22 * u); x.stroke(); blob(X + 26 * u, Y - 60 * u, 9, 2.4, '#ffd070'); }
    { const [X, Y] = at('summit'); for (const p of [[-20, 8, 46, 52], [44, 10, 40, 40]]) tri(X + p[0] * u, Y + p[1] * u, p[2], p[3], '#5a628f'); blob(X + 6 * u, Y + 14 * u, 70, 12, '#6b7aa0'); }
    ridge(0.86, 0.07, 160, '#2c3a5c', 13);
    // the way that was driven: a pale line from village to village, the little houses
    x.strokeStyle = 'rgba(255,226,160,.4)'; x.lineWidth = 2 * u; x.lineCap = 'round'; x.setLineDash([2 * u, 5 * u]); x.beginPath(); PLACE.forEach((p, i) => { const X = p[1] * W, Y = p[2] * H + 8 * u; if (!i) x.moveTo(X, Y); else { const q = PLACE[i - 1]; x.bezierCurveTo(q[1] * W + W * 0.05, q[2] * H + 34 * u, X - W * 0.05, Y + 26 * u, X, Y); } }); x.stroke(); x.setLineDash([]);
    for (const p of PLACE) for (let i = 0; i < 4; i++) { const X = p[1] * W + (i - 1.5) * 13 * u, Y = p[2] * H + 8 * u + (i % 2) * 5 * u; x.fillStyle = '#2b2f55'; x.fillRect(X - 5 * u, Y - 7 * u, 10 * u, 8 * u); x.beginPath(); x.moveTo(X - 7 * u, Y - 6 * u); x.lineTo(X, Y - 13 * u); x.lineTo(X + 7 * u, Y - 6 * u); x.fill(); }
    Sprites.sky += c.width * c.height; far = Sprites.freeze(c); return far;
  }
  function release() { if (far) { Sprites.sky = Math.max(0, Sprites.sky - far.width * far.height); Sprites.free(far); far = null; key = ''; } }
  const star = (col, u) => Sprites.get('star|' + col + Math.round(u * 10), [-1, -1, 1, 1], (c) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, Ink.alpha(col, 0.95)); g.addColorStop(0.25, Ink.alpha(col, 0.42)); g.addColorStop(1, Ink.alpha(col, 0)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); });
  // the lights of the villages: px, y down; s = seconds since the lamp set off
  function lights(ctx, W, H, s, t) {
    const u = unit(W, H); PLACE.forEach((p, i) => {
      const a = Utils.smooth((s - FIRST - i * NEXT) / 0.5); if (a <= 0) return; const X = p[1] * W, Y = p[2] * H + 4 * u, pop = 1 + 0.8 * Math.max(0, 1 - (s - FIRST - i * NEXT) / 0.9);
      const pic = star(p[3], u), z = 46 * u * pop; ctx.globalAlpha = a * (0.8 + 0.1 * Math.sin(t * 2 + i * 1.7)); ctx.drawImage(pic.c, X - z, Y - z * 0.8, z * 2, z * 1.6); ctx.globalAlpha = a; ctx.fillStyle = Ink.mix(p[3], '#ffffff', 0.5);
      for (let j = 0; j < 4; j++) { const x = X + (j - 1.5) * 13 * u, y = Y + (j % 2) * 5 * u; ctx.fillRect(x - 3 * u, y - 2 * u, 2.4 * u, 3 * u); ctx.fillRect(x + 0.8 * u, y - 2 * u, 2.4 * u, 3 * u); } ctx.globalAlpha = 1;
    });
  }
  function view(ctx, W, H, D, a, s, t) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = a; ctx.drawImage(paint(W, H, D), 0, 0); ctx.globalAlpha = 1; ctx.setTransform(D, 0, 0, D, 0, 0); lights(ctx, W, H, s, t); ctx.restore(); }
  function farLayer(ctx, V, o) { if (!S.on || S.run !== o.run || S.since < ON) return; const a = Utils.smooth((S.since - ON) / 1.6); view(ctx, o.W, o.H, o.D, a, S.since, o.t); if (a >= 1) Sky.hide(true); }

  // ---------- the lighthouse and its light, in metres ----------
  function back(ctx, V, o) { if (!S.on || S.run !== o.run || S.x < V.x0 - 4 || S.x > V.x1 + 4) return; ctx.save(); ctx.translate(S.x, S.y); VillageArt.lighthouse(ctx, o.alive && o.run.over !== 'delivered' ? 1 : lamp(), o.t); ctx.restore(); }
  // the light goes round: seen from the side the beam grows, turns past and shrinks; the other end does the opposite
  function beam(ctx, x, y, k, t, L) {
    ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter'; for (const s of [1, -1]) { const c = Math.cos(t * 0.62) * s, l = L * (0.25 + 0.75 * Math.abs(c)) * Math.sign(c), w = 0.35 + 0.115 * Math.abs(l), dy = -0.07 * Math.abs(l); const g = ctx.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,236,160,' + 0.42 * k + ')'); g.addColorStop(1, 'rgba(255,220,130,0)'); ctx.fillStyle = g; for (const f of [1, 0.55]) { ctx.beginPath(); ctx.moveTo(0, 0.24); ctx.lineTo(l, dy + w * f); ctx.lineTo(l, dy - w * f); ctx.lineTo(0, -0.24); ctx.closePath(); ctx.fill(); } } ctx.restore();
    const r = 3.1; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = k * (0.9 + 0.1 * Math.sin(t * 3)); Sprites.put(ctx, Sprites.get('lampglow', [-r, -r, r, r], (c) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,252,220,.95)'); g.addColorStop(0.16, 'rgba(255,236,150,.6)'); g.addColorStop(0.5, 'rgba(255,214,110,.16)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); }, 0.5)); ctx.restore();
  }
  function shine(ctx, V, o) {
    if (!S.on || S.run !== o.run) return; const L = VillageArt.LAMP, X = S.x + L[0], Y = S.y + L[1], k = lamp();
    if (S.since > 0 && S.since < ON + 0.15 && S.from) {                                 // the lamp flies up in a bow, sparks behind it
      const q = Utils.smooth((S.since - T0) / FLY), x = S.from[0] + (X - S.from[0]) * q, y = S.from[1] + (Y - S.from[1]) * q + Math.sin(q * Math.PI) * 2.2; Sprites.glow(ctx, Caves.glow('#ffd98a', 2), x, y); CargoArt.draw(ctx, { kind: 'lamp', x, y, a: Math.sin(q * 9) * 0.12, shape: CARGO.lamp.shape, hp: 1, data: {} }, { t: o.t, fear: 0 });
      if (q > 0.02 && q < 0.98) Effects.spray(1, (i, r) => ['star', x + r(-0.15, 0.15), y - 0.2, r(-0.5, 0.5), r(-0.6, 0.4), 0.07, 0.8, '#ffe05a']);
    }
    if (k > 0.01) beam(ctx, X, Y, k, o.t, 26); else if (o.alive) beam(ctx, X, Y, 1, o.t, 26);
  }
  Render.add({ dry: (run) => S.on && S.run === run && S.since > ON + 0.4, reset: () => { S.run = null; release(); Sky.hide(false); }, update, dim, far: farLayer, back, shine, release, hides: (c) => S.on && c === S.item && S.since > T0, plan: (c, run) => (isOn(run) ? [() => VillageArt.lighthouse(c, 0, 0), () => VillageArt.lighthouse(c, 1, 0), () => Caves.glow('#ffd98a', 2), () => beam(c, 0, 0, 1, 0, 1), () => { for (const p of PLACE) star(p[3], 1); }] : []) });
  const others = Render.hold; Render.hold = (run) => (run.over !== 'delivered' ? 0 : isOn(run) ? HOLD : others(run));
  // the view alone on the main canvas; t in seconds since it was opened: the villages light up one after another, after 5 s all are lit. still: { w (CSS px of the canvas), bottom (px covered by words) }
  Render.vista = (t = 99, still = {}) => {
    let c = Render.canvas; if (!still.w && Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) > 0.01) { Render.resize(); c = Render.canvas; } const x = c.getContext('2d'), D = c.width / (still.w || c.clientWidth || innerWidth), W = c.width / D, H = c.height / D - (still.bottom || 0), u = Math.min(H / 15.4, W / 24); Sprites.stamp++; const was = Sprites.ppm; Sprites.ppm = Math.round(u * D); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; view(x, W, H, D, 1, t + FIRST, t);
    x.setTransform(u * D, 0, 0, -u * D, W * 0.69 * D, H * 0.86 * D); x.beginPath(); x.moveTo(-60, -9); for (let q = -60; q <= 30; q += 2) x.lineTo(q, 0.1 - Math.pow(Math.abs(q) / 14, 1.6) + Ink.noise(q * 0.3, 2) * 0.5); x.lineTo(30, -9); x.fillStyle = '#3c4a5e'; x.fill(); Ink.stroke(x, '#86a05c', 0.28); VillageArt.lighthouse(x, 1, t); beam(x, VillageArt.LAMP[0], VillageArt.LAMP[1], 1, t, 26); x.setTransform(D, 0, 0, D, 0, 0); Sprites.ppm = was;
  };
  globalThis.Finale = { on: isOn, state: S };
})();
