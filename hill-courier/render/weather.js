// The storm, seen: how strong it blows at a place (the wind zones of the track with the gusts of sim/hazards.js), wind socks where it begins, streaks in the air, scraps of cloud, the old cable
// road with its gondolas, soft lightning. A layer of render/render.js, for the summit and for every road with wind zones. World metres, y up.

(() => {
  const { LINE } = Ink, H = Ink.hash, TAU = Math.PI * 2, STEP = 21;                // m between two pylons
  let track = null, art = null, zones = [], version = -1, now = 0, stormy = false, wind = 0, streaks = [], bolt = { at: 6, x: 0.3, seed: 1 };

  function reset(t, a) { track = t; art = a; zones = []; version = -1; stormy = a.air === 'rain'; wind = 0; streaks = []; bolt = { at: 5, x: 0.3, seed: 1 }; }
  function sync() { if (version === (track.version || 0)) return; version = track.version || 0; zones = track.zones.filter((z) => z.type === 'wind'); }
  function update(run) { sync(); now = run.t; }
  const gust = () => 0.75 + 0.25 * Math.sin(now * 1.7) + 0.2 * Math.sin(now * 4.1);
  // -1 (against the machine) to 1; the mountain always has a breeze
  function gale(x) { let g = 0; for (const z of zones) if (x > z.x0 - 2 && x < z.x1 + 2) { const k = Math.min(1, (x - z.x0 + 2) / 2, (z.x1 + 2 - x) / 2); g += z.value / 1500 * gust() * k; } return Math.max(-1.2, Math.min(1.2, g + (stormy ? 0.14 + 0.05 * Math.sin(now * 0.9 + x * 0.05) : 0))); }

  // ---------- far: scraps of cloud, lightning ----------
  const scrap = (v) => Sprites.get('scrap' + art.n + v, [-3.2, -0.8, 3.2, 0.9], (c) => { const r = Ink.rng(v * 5 + 4);                                               // torn: a round head in the wind, long thin tails behind it, two tones
    const rag = (x0, x1, y, h, col) => { const n = 7, up = [], low = []; for (let i = 0; i <= n; i++) { const q = i / n, x = x0 + (x1 - x0) * q, b = Math.pow(q, 0.8) * Math.sqrt(Math.max(0, 1 - Math.pow(q, 6))); up.push([x, y + h * b * (0.75 + r() * 0.5)]); low.push([x + r() * 0.2, y - h * b * (i % 2 ? 0.62 : 0.2)]); } Ink.blob(c, [...up, ...low.reverse().slice(1, -1)]); c.fillStyle = col; c.fill(); };
    rag(-3.1, 2.6, -0.1, 0.62, 'rgba(206,214,234,.5)'); rag(-2.2, 2.9, 0.06, 0.42, 'rgba(238,242,251,.6)'); rag(-3.0, -0.4, 0.34, 0.16, 'rgba(238,242,251,.42)'); rag(-1.6, 1.2, -0.5, 0.14, 'rgba(206,214,234,.5)'); });
  const way = [0, 1, 2, 3, 4].map((i) => H(i * 7));
  function far(ctx, V, o) {
    if (!stormy) return; const cx = (V.x0 + V.x1) / 2, w = V.x1 - V.x0, h = V.y1 - V.y0;
    if (!o.calm && o.quality) flash(ctx, V, o, w, h);
    // Each scrap has its place as a share of the way across, kept from frame to frame: the width of the picture changes with the speed of the machine, and the wind with every gust.
    // At a stand one needs at least 6 s from edge to edge, also in the strongest gust (tools/render-check.js)
    wind += (gale(cx) - wind) * Math.min(1, o.dt / 1.5);
    for (let i = 0; i < 5; i++) { way[i] += Math.max(-0.095, Math.min(0.095, 0.014 + H(i * 3) * 0.012 + 0.075 * wind)) * o.dt; const q = way[i] - cx * (0.35 + H(i) * 0.4) * 0.007; Sprites.at(ctx, scrap(i % 3), V.x0 + ((q - Math.floor(q)) * 1.7 - 0.35) * w, V.y0 + h * (0.3 + 0.5 * H(i * 11))); }
    cable(ctx, V, o);
  }
  // one stroke every 9 to 16 s, far behind the mountains: the sky grows a little lighter and dark again within a second, nothing blinks
  function flash(ctx, V, o, w, h) {
    const d = o.t - bolt.at; if (d > 1.1 || d < -30) { bolt = { at: o.t + (d < -30 ? 3 : 9 + H(bolt.seed * 7) * 7), x: 0.12 + H(bolt.seed * 13) * 0.75, seed: bolt.seed + 1 }; return; } if (d < 0) return;
    const k = d < 0.16 ? d / 0.16 : Math.max(0, 1 - (d - 0.16) / 0.9); ctx.globalAlpha = 0.15 * k; ctx.fillStyle = '#fff6e0'; ctx.fillRect(V.x0, V.y0, w, h); ctx.globalAlpha = k; const r = Ink.rng(bolt.seed); let x = V.x0 + w * bolt.x, y = V.y1 + 0.2; const p = [[x, y]]; for (let i = 0; i < 6; i++) { x += (r() - 0.45) * w * 0.045; y -= h * 0.075; p.push([x, y]); }
    ctx.beginPath(); p.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.moveTo(p[3][0], p[3][1]); ctx.lineTo(p[3][0] + w * 0.03, p[3][1] - h * 0.07); Ink.stroke(ctx, 'rgba(255,240,190,.4)', 0.16); Ink.stroke(ctx, '#fffbe8', 0.05); ctx.globalAlpha = 1;
  }

  // ---------- the cable road: masts behind the verge, a rope from one to the next, a gondola that swings ----------
  const free = (x) => !track.zones.some((z) => (z.type === 'pit' || z.type === 'water') && x > z.x0 - 1.5 && x < z.x1 + 1.5) && !track.chains.some((c) => c.kind !== 'ground' && x > Math.min(c.pts[0][0], c.pts[c.pts.length - 1][0]) - 2 && x < Math.max(...c.pts.map((p) => p[0])) + 2) && !track.things.some((q) => q.type === 'house' && Math.abs(q.x + (q.kind === 'finish' ? 6 : 0) - x) < (q.kind === 'finish' ? 13 : 6));
  let masts = new Map(); const mast = (i) => { const key = i + '|' + track.version; if (!masts.has(key)) { if (masts.size > 60) masts.clear(); let r = null; for (const d of [0, 3, -3, 6, -6]) { const x = i * STEP + d; if (free(x)) { r = { x, y: Track.heightAt(track, x) + 0.02 }; break; } } masts.set(key, r); } return masts.get(key); };
  const gondola = () => Sprites.get('gondola', [-0.8, -1.9, 0.8, 0.12], (c) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.7); Ink.stroke(c, '#3a3556', 0.09); Ink.circle(c, 0, 0, 0.09); Ink.ink(c, '#d6dbea', 0.035, '#3a3556'); Ink.shape(c, () => Ink.box(c, -0.68, -1.78, 0.68, -0.68, 0.22), '#d5705f', () => { c.fillStyle = '#f0a08a'; c.fillRect(-1, -0.86, 2, 0.12); c.fillStyle = '#a84f50'; c.fillRect(-1, -1.9, 2, 0.24); }, 0.05, '#3a3556'); for (const x of [-0.33, 0.33]) { Ink.box(c, x - 0.24, -1.32, x + 0.24, -0.92, 0.06); Ink.ink(c, '#dcecf8', 0.035, '#3a3556'); } });
  function cable(ctx, V, o) {
    const a = Math.floor(V.x0 / STEP) - 1, b = Math.ceil(V.x1 / STEP) + 1, top = (m) => m.y + 5.95 * 0.86; let last = null;
    for (let i = a; i <= b; i++) {
      const m = mast(i); if (!m) { last = null; continue; }
      if (last && m.x - last.x < STEP * 1.6) {
        const y0 = top(last), y1 = top(m), sag = 1.0, Y = (k) => y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * sag; ctx.beginPath(); for (let j = 0; j <= 8; j++) ctx.lineTo(last.x + (m.x - last.x) * j / 8, Y(j / 8)); Ink.stroke(ctx, 'rgba(58,53,86,.75)', 0.05);
        if (i % 2 === 0) { const k = 0.52, x = last.x + (m.x - last.x) * k; ctx.save(); ctx.translate(x, Y(k)); ctx.rotate(gale(x) * 0.42 + Math.sin(o.t * 1.5 + i) * 0.06); ctx.scale(0.86, 0.86); Sprites.put(ctx, gondola()); ctx.restore(); }
      }
      Sprites.at(ctx, PlantsArt.plant('pylon', art, 0, 0.86), m.x, m.y - 0.05, 0, 0.86); last = m;
    }
  }

  // ---------- on the verge: a wind sock where the storm begins and where it ends ----------
  function back(ctx, V, o) {
    for (const z of zones) for (const x of [z.x0 + 0.3, z.x1 - 0.3]) { if (x < V.x0 - 2 || x > V.x1 + 2 || !o.quality && x !== z.x0 + 0.3) continue; const y = Track.heightAt(track, x), g = gale(x), h = 2.7, at = [x, y]; if (inPit(x)) continue; Ink.tube(ctx, [at, [x, y + h]], 0.08, '#f4ecdc'); Ink.circle(ctx, x, y + h + 0.05, 0.08); Ink.ink(ctx, '#ffd23f', 0.04); PlantsArt.cloth(ctx, x, y + h - 0.02, 1.25, 0.42, g, o.t, '#ff7a3c', true); }
  }
  const inPit = (x) => track.zones.some((z) => z.type === 'pit' && x > z.x0 && x < z.x1);
  // the wind itself: long thin lines that bend and curl, only where it blows, faster and more of them when it is strong
  function front(ctx, V, o) {
    if (!o.quality) return; const n = o.quality > 1 ? 11 : 6, w = V.x1 - V.x0 + 8; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffff';
    for (let i = 0; i < n; i++) {
      const s = 1.2 + H(i * 3) * 0.8, life = 1.1 + H(i * 5) * 0.7, u = o.t / life + H(i * 9), k = Math.floor(u), q = u - k; let b = streaks[i];
      if (!b || b.k !== k) { const x0 = V.x0 - 4 + H(i * 17 + k * 5) * w + o.m.vx * life * 0.4; b = streaks[i] = { k, x0, g: gale(x0), y: Track.heightAt(track, x0) + 0.7 + H(i * 29 + k * 3) * 4.2 }; }      // its place and its wind stay as they were when it began
      const G = Math.abs(b.g); if (G < 0.3 || H(i * 23 + k) > G * 1.1) continue; const d = Math.sign(b.g), y = b.y, l = (1.6 + 2.6 * G) * s, x = b.x0 + d * q * 9 * s * G;
      ctx.globalAlpha = 0.6 * Math.min(1, G) * Math.sin(q * Math.PI); ctx.lineWidth = 0.05 + 0.03 * H(i); ctx.beginPath(); ctx.moveTo(x - d * l, y - 0.12); ctx.bezierCurveTo(x - d * l * 0.6, y + 0.22, x - d * l * 0.3, y - 0.18, x, y + 0.02); if (i % 3 === 0) ctx.arc(x, y + 0.26, 0.24, -Math.PI / 2, d > 0 ? Math.PI * 0.7 : -Math.PI * 1.7, d < 0); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  Render.add({ reset, update, gale, far, back, front, plan: (c) => { sync(); return stormy ? [() => PlantsArt.plant('pylon', art, 0, 0.86), gondola, () => scrap(0), () => scrap(1), () => scrap(2)] : []; } });
})();
