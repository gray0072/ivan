// Heat: pools of lava, hot ground, and the kettle that boils over (run.event of type 'lava'): lava that rises under the whole road.
// Everything here shines by itself, so it is painted after the darkness, and it lights the machine from below. A layer of render/render.js. World metres, y up.

(() => {
  const N = Ink.noise, H = Ink.hash, C = { deep: '#b5261c', body: '#f0541f', hot: '#ff9a35', skin: '#ffe58a', crust: '#7c2430' };
  let track = null, art = null, pools = [], hots = [], holes = [], version = -1;
  const F = { run: null, y: 0, power: 0, state: '' };                             // the lava that rises: how high its surface stands, how much of it is seen
  const ground = (x) => Track.heightAt(track, x);

  function reset(t, a) { track = t; art = a; pools = []; hots = []; version = -1; F.run = null; }
  function sync() {
    if (version === (track.version || 0)) return; version = track.version || 0; pools = []; hots = [];
    for (const z of track.zones) {
      if (z.type === 'hot') hots.push({ z, crack: null, heat: null });
      if (z.type !== 'lava') continue; let hi = -1e9; for (let x = z.x0; x <= z.x1; x += 0.5) hi = Math.max(hi, ground(x)); pools.push({ z, y: Math.min(z.y1, hi + 0.06), gap: ground((z.x0 + z.x1) / 2) > z.y1 + 0.3, path: null });      // a zone that is higher than the road is lava on the road
    }
    skin(); holes = track.zones.filter((z) => z.type === 'pit');
  }

  // the road of a hot surface (constants.js SURFACE.lava: cooled lava) glows like a hot zone; not the floor of a pool
  function skin() { const R = track.road; let from = null; for (let i = 0; i < R.length; i++) { const hot = R[i][2] === 'lava' && !pools.some((p) => R[i][0] >= p.z.x0 - 0.5 && R[i][0] <= p.z.x1 + 0.5); if (hot && from === null) from = R[i][0]; if (!hot && from !== null) { if (R[i][0] - from > 1) hots.push({ z: { x0: from, x1: R[i][0] }, crack: null, heat: null }); from = null; } } }

  // the cracks of the hot ground, once per zone, in metres
  function cracks(h) {
    const p = h.crack = new Path2D(), z = h.z; for (let x = z.x0 + 0.2, i = 0; x < z.x1 - 0.3; x += 0.42 + H(i * 3 + 1) * 0.5, i++) { const y = (q, d) => ground(q) - d, a = H(i * 7) - 0.5, d = 0.2 + H(i * 5) * 0.34; p.moveTo(x, y(x, 0.02)); p.lineTo(x + a * 0.3, y(x + a * 0.3, d * 0.5)); p.lineTo(x + a * 0.1, y(x, d)); if (i % 2) { p.moveTo(x + a * 0.3, y(x + a * 0.3, d * 0.5)); p.lineTo(x + a * 0.3 + 0.26, y(x + 0.3, d * 0.62)); } }
    h.net = new Path2D(); for (let x = z.x0 + 0.5, i = 0; x < z.x1 - 1.4; x += 1.1 + H(i * 11) * 1.5, i++) { const d = 0.16 + H(i * 13) * 0.2, w = 0.5 + H(i * 17) * 0.7; h.net.moveTo(x, ground(x) - d); h.net.lineTo(x + w * 0.35, ground(x + w * 0.35) - d - 0.1); h.net.lineTo(x + w * 0.7, ground(x + w * 0.7) - d + 0.03); h.net.lineTo(x + w, ground(x + w) - d - 0.07); }
    p.addPath && p.addPath(h.net); h.line = new Path2D(); for (let x = z.x0; ; x += 0.5) { const u = Math.min(x, z.x1); h.line[x === z.x0 ? 'moveTo' : 'lineTo'](u, ground(u) - 0.05); if (u >= z.x1) break; }
  }
  function road(ctx, V, o) {
    sync(); for (const h of hots) {
      const z = h.z; if (z.x1 < V.x0 || z.x0 > V.x1) continue; if (!h.crack) cracks(h); if (!h.heat) { const s = Math.min(0.4, 1.6 / (z.x1 - z.x0)); h.heat = ctx.createLinearGradient(z.x0, 0, z.x1, 0); for (const [q, a] of [[0, 0], [s, 1], [1 - s, 1], [1, 0]]) h.heat.addColorStop(q, 'rgba(255,90,34,' + a + ')'); } const k = 0.72 + 0.28 * Math.sin(o.t * 2.6);
      ctx.lineCap = 'butt'; ctx.globalAlpha = 0.34 * k; ctx.strokeStyle = h.heat; ctx.lineWidth = 0.46; ctx.stroke(h.line); ctx.globalAlpha = 1; ctx.strokeStyle = '#c9381f'; ctx.lineWidth = 0.13; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(h.crack); ctx.strokeStyle = '#ffb648'; ctx.lineWidth = 0.055; ctx.stroke(h.crack); ctx.globalAlpha = k; ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 0.07; ctx.stroke(h.line); ctx.globalAlpha = 1;
    }
  }

  // ---------- the surface of lava between two x at the height y(x) ----------
  const wave = (x, t) => Math.sin(x * 1.3 + t * 1.1) * 0.05 + Math.sin(x * 2.9 - t * 1.7) * 0.025;
  function surface(ctx, V, t, x0, x1, y, body) {
    const a = Math.max(x0, V.x0 - 1), b = Math.min(x1, V.x1 + 1); if (b <= a) return; body(); ctx.fillStyle = C.body; ctx.fill(); ctx.save(); ctx.clip();
    const band = (d, h, col) => { ctx.beginPath(); for (let x = a; x <= b + 0.6; x += 0.6) ctx.lineTo(x, y + wave(x, t) - d + N(x * 0.5 + d * 9, 3) * 0.3); if (h) for (let x = b + 0.6; x >= a - 0.6; x -= 0.6) ctx.lineTo(x, y + wave(x, t) - d - h); else { ctx.lineTo(b + 1, V.y0 - 3); ctx.lineTo(a - 1, V.y0 - 3); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    band(0.95, 0, C.deep); band(0.05, 0.3, C.hot);
    // plates of crust that drift on it
    ctx.beginPath(); for (let i = Math.floor((a - t * 0.25) / 1.7); ; i++) { const x = i * 1.7 + t * 0.25 + H(i) * 0.9; if (x > b + 1) break; if (x < a - 1) continue; const w = 0.24 + H(i * 3) * 0.36, q = y + wave(x, t) - 0.13 - H(i * 5) * 0.55; ctx.moveTo(x + w, q); ctx.ellipse(x, q, w, 0.075, 0, 0, 7); } ctx.fillStyle = C.crust; ctx.fill();
    ctx.restore(); ctx.beginPath(); for (let x = a; ; x += 0.5) { const u = Math.min(x, b); ctx.lineTo(u, y + wave(u, t)); if (u >= b) break; } Ink.stroke(ctx, C.skin, 0.1);
    // bubbles that swell and burst
    for (let i = Math.floor(a / 1.9); i < b / 1.9; i++) { const x = (i + 0.2 + H(i * 9) * 0.6) * 1.9, q = (t * (0.5 + H(i) * 0.3) + H(i * 4)) % 1; if (x < a + 0.3 || x > b - 0.3 || q > 0.8) continue; const r = 0.05 + q * 0.17; ctx.beginPath(); ctx.arc(x, y + wave(x, t) - 0.02, r, 0, Math.PI); ctx.fillStyle = C.hot; ctx.fill(); Ink.stroke(ctx, C.skin, 0.04); }
  }
  // its light on the air above: a strip of a picture, pulled wide
  const veil = () => Sprites.get('lava|veil', [0, 0, 0.1, 2.6], (c) => { const g = c.createLinearGradient(0, 0, 0, 2.6); g.addColorStop(0, 'rgba(255,140,60,.5)'); g.addColorStop(0.35, 'rgba(255,120,60,.2)'); g.addColorStop(1, 'rgba(255,110,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 1, 2.6); });      // over the edge: the last column must be as strong as the others, it is pulled wide
  const END = 1.5, veilEnd = () => Sprites.get('lava|veilend', [0, 0, END, 2.6], (c) => { const g = c.createLinearGradient(0, 0, 0, 2.6); g.addColorStop(0, 'rgba(255,140,60,.5)'); g.addColorStop(0.35, 'rgba(255,120,60,.2)'); g.addColorStop(1, 'rgba(255,110,60,0)'); c.fillStyle = g; c.fillRect(0, 0, END, 2.6); c.globalCompositeOperation = 'destination-out'; const e = c.createLinearGradient(0, 0, END, 0); for (const q of [0, 0.25, 0.5, 0.75, 1]) e.addColorStop(q, 'rgba(0,0,0,' + Utils.smooth(q) + ')'); c.fillStyle = e; c.fillRect(0, 0, END, 2.6); }, 0.5);
  function light(ctx, x0, x1, y, k = 1) {
    const p = veil(), e = veilEnd(); ctx.save(); ctx.globalAlpha = k; ctx.imageSmoothingEnabled = false; ctx.translate(0, y); ctx.scale(1, -1); ctx.drawImage(p.c, x0, -p.h, x1 - x0, p.h);
    ctx.drawImage(e.c, x1, -e.h, e.w, e.h); ctx.translate(x0, 0); ctx.scale(-1, 1); ctx.drawImage(e.c, 0, -e.h, e.w, e.h); ctx.restore();
  }

  // ---------- the lava that rises (run.event of type 'lava': `y` is its surface, the same everywhere) ----------
  function update(run, m, dt) {
    const e = run.event; if (!e || e.type !== 'lava' || e.y === undefined) return; if (F.run !== run) { F.run = run; F.power = 0; F.y = e.y; } F.state = e.state;
    if (e.state === 'wait') { F.power = 0; return; } F.power = e.state === 'won' ? Math.max(0, F.power - dt * 0.25) : Math.min(1, F.power + dt * 1.2);
    F.y = e.state === 'won' ? F.y - dt * 1.2 : e.state === 'lost' ? Math.min(e.y + 0.7, F.y + dt * 0.9) : e.y;
    if (e.state !== 'won' && Math.random() < dt * 9) { const x = m.x + (Math.random() - 0.4) * 18; if (F.y > ground(x) + 0.1) Effects.spray(2, (i, r) => ['blob', x + r(-0.4, 0.4), F.y + 0.05, r(-0.8, 0.8), r(1.8, 4.2), r(0.05, 0.12), 0.9, i ? C.hot : C.skin]); }
  }
  // the road is a cut through the earth: there one sees the lava climb under the wheels, a glowing level; where the road lies lower it is a lake
  function flood(ctx, V, o) {
    if (F.run !== o.run || F.power <= 0) return; const t = o.t, y = F.y; if (y < V.y0 - 0.2) { const k = Math.max(0, 1 - (V.y0 - y) / 7) * F.power; if (k > 0.02) light(ctx, V.x0 - 1, V.x1 + 1, V.y0 - 0.5, k * (0.8 + 0.2 * Math.sin(t * 4))); return; }
    const a = V.x0 - 1, b = V.x1 + 1, ST = 0.5, top = (x) => Math.min(y + wave(x, t), ground(x) - 0.42); light(ctx, a, b, y, 0.7 * F.power); ctx.globalAlpha = F.power;
    ctx.beginPath(); for (let x = a; x <= b + ST; x += ST) ctx.lineTo(x, top(x)); ctx.lineTo(b + ST, V.y0 - 2); ctx.lineTo(a, V.y0 - 2); ctx.closePath(); ctx.fillStyle = 'rgba(214,58,30,.62)'; ctx.fill();
    ctx.beginPath(); let on = false; for (let x = a; x <= b + ST; x += ST) { const free = y < ground(x) - 0.42; if (free) ctx[on ? 'lineTo' : 'moveTo'](x, y + wave(x, t)); on = free; } Ink.stroke(ctx, C.hot, 0.2); Ink.stroke(ctx, C.skin, 0.08);
    // it fills the pits, whose floor the height of the road does not know
    for (const z of holes) if (z.x1 > a && z.x0 < b && y > z.y0 + 2 && y < ground((z.x0 + z.x1) / 2)) surface(ctx, V, t, z.x0 + 0.1, z.x1 - 0.1, y, () => { ctx.beginPath(); ctx.rect(z.x0 + 0.1, z.y0, z.x1 - z.x0 - 0.2, y - z.y0 + 0.02); });
    // the lakes: every stretch of the road that lies under the level
    const edge = (x0, x1) => { let p = x0, q = x1; for (let i = 0; i < 6; i++) { const m = (p + q) / 2; if ((ground(m) < y) === (ground(x0) < y)) p = m; else q = m; } return (p + q) / 2; };
    for (let x = a, from = ground(a) < y ? a : null; x < b; x += ST) {
      const n = Math.min(b, x + ST), wet = ground(n) < y; if (wet && from === null) from = edge(x, n); if (from === null || (wet && n < b)) continue; const f = from, e = wet ? b : edge(x, n); from = null; if (e - f < 0.3) continue;
      surface(ctx, V, t, f, e, y, () => { ctx.beginPath(); for (let q = f; ; q += ST) { const u = Math.min(q, e); ctx.lineTo(u, y + wave(u, t)); if (u >= e) break; } for (let q = e; ; q -= ST) { const u = Math.max(q, f); ctx.lineTo(u, Math.min(y, ground(u)) - 0.06); if (u <= f) break; } ctx.closePath(); });
    }
    ctx.globalAlpha = 1;
  }

  function shine(ctx, V, o) {
    sync(); const m = o.m; let near = 0;
    for (const p of pools) {
      const z = p.z; if (z.x1 < V.x0 - 1 || z.x0 > V.x1 + 1) continue; near = Math.max(near, 1 - Math.max(0, z.x0 - m.x, m.x - z.x1) / 3);
      if (!p.path) { const q = p.path = new Path2D(); q.moveTo(z.x1, p.y + 0.12); q.lineTo(z.x0, p.y + 0.12); if (p.gap) { q.lineTo(z.x0 + 0.25, z.y0); q.lineTo(z.x1 - 0.25, z.y0); } else for (let x = z.x0; x <= z.x1 + 0.01; x += 0.4) q.lineTo(x, Math.min(p.y + 0.12, ground(x) - 0.03)); q.closePath(); }
      light(ctx, z.x0 + 0.6, z.x1 - 0.6, p.y); ctx.save(); ctx.clip(p.path); surface(ctx, V, o.t, z.x0, z.x1, p.y, () => { ctx.beginPath(); ctx.rect(z.x0 - 1, V.y0 - 4, z.x1 - z.x0 + 2, p.y - V.y0 + 4.02); }); ctx.restore();
    }
    for (const h of hots) if (m.x > h.z.x0 - 1.5 && m.x < h.z.x1 + 1.5) near = Math.max(near, 0.6);
    flood(ctx, V, o); if (F.run === o.run && F.power > 0) near = Math.max(near, F.power * Math.min(1, 1.5 - (m.y - F.y) / 4));
    if (near > 0.03) { ctx.globalAlpha = Math.min(1, near) * (0.7 + 0.1 * Math.sin(o.t * 6)); Sprites.glow(ctx, Caves.glow('#ff7a34', 2.2), m.x, m.y - 0.75); ctx.globalAlpha = 1; }
  }
  Render.add({ reset, update, road, shine, plan: () => { sync(); const l = [], flows = track.event && track.event.type === 'lava'; if (pools.length || flows) l.push(veil, veilEnd); if (pools.length || hots.length || flows) l.push(() => Caves.glow('#ff7a34', 2.2)); return l; } });
})();
