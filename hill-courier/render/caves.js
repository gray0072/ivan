// Caves: where a zone is dark one drives inside the mountain. The wall behind the road with its niches, the mountain's face at both mouths, stalactites, and after the darkness what gives light:
// crystals, glowing mushrooms, lanterns, and the edges of low roofs. Everything safe glows calm and cool, everything one can hit glows warm. A layer of render/render.js. World metres, y up.

(() => {
  const { LINE } = Ink, N = Ink.noise, H = Ink.hash, SIDE = 13;                 // m the mountain's face reaches out of the mouth
  let track = null, art = null, caves = [], lips = [], version = -1;
  const toneOf = (a) => a.cave || { wall: Ink.mix(a.soil[1], '#2b1c4c', 0.45), near: Ink.mix(a.soil[1], '#2b1c4c', 0.62), deep: Ink.mix(a.soil[2], '#1c1238', 0.65), plain: true };

  function reset(t, a) { track = t; art = a; caves = []; lips = []; version = -1; }
  function sync() {
    if (version === track.version && version !== -1 || (!track.version && version === 0)) return; version = track.version || 0;
    const z = track.zones.filter((q) => q.type === 'dark').map((q) => [q.x0, q.x1]).sort((a, b) => a[0] - b[0]); caves = [];
    for (const q of z) { const l = caves[caves.length - 1]; if (l && q[0] - l.x1 < 4) l.x1 = Math.max(l.x1, q[1]); else caves.push({ x0: q[0], x1: q[1] }); }
    // where a roof hangs low: its underside, its nose, the room below it
    lips = [];
    for (const c of track.chains) {
      if (c.kind === 'ground' || c.gate || c.oneway || (c.open && c.kind !== 'roof')) continue; const runs = []; let last = -9;      // a block may have more than one underside: the ceiling of an overhang is a road of its own
      for (let i = 0; i < c.pts.length - 1; i++) { const a = c.pts[i], b = c.pts[i + 1]; if (b[0] < a[0] - 0.01 && Math.abs(b[1] - a[1]) < (a[0] - b[0]) * 1.6) { if (last !== i - 1) runs.push([a]); runs[runs.length - 1].push(b); last = i; } }
      for (const under of runs) { const nose = under[under.length - 1], tail = under[0], room = Math.min(...under.map((p) => p[1] - Track.heightAt(track, p[0]))); if (tail[0] - nose[0] > 1 && room < 3.4) lips.push({ pts: under, x0: nose[0], x1: tail[0], room, nose: under[under.length - 2][1] < nose[1] ? under[under.length - 2] : nose, dark: caves.some((q) => tail[0] > q.x0 && nose[0] < q.x1), way: c.way }); }
    }
  }
  const ground = (x) => Track.heightAt(track, x);
  const inside = (x) => caves.some((q) => x > q.x0 && x < q.x1);

  // ---------- kept pictures: what hangs and stands at the wall ----------
  const pic = (key, b, fn, s) => Sprites.get('cave|' + art.n + key, b, fn, s, true);
  const drip = (v) => pic('drip' + v, [-1.7, -2.5, 1.7, 0.3], (c) => { const T = toneOf(art), r = Ink.rng(v * 7 + 2), col = Ink.mix(T.deep, art.stone[1], 0.34); for (let i = 0; i < 6; i++) { const x = -1.3 + i * 0.5 + r() * 0.2, w = 0.16 + r() * 0.16, l = 0.6 + r() * (i % 3 === 1 ? 1.8 : 0.8); Ink.shape(c, () => { c.beginPath(); c.moveTo(x - w, 0.3); c.quadraticCurveTo(x - w * 0.3, -l * 0.4, x, -l); c.quadraticCurveTo(x + w * 0.3, -l * 0.4, x + w, 0.3); c.closePath(); }, col, () => { c.fillStyle = Ink.light(col, 0.16); c.fillRect(x - w, -4, w * 0.7, 5); }, 0.045, Ink.dark(T.deep, 0.4)); } });
  const NICHE = [-2.1, -1.6, 2.1, 1.7], SMITHY = [-1.5, -1.5, 1.5, 1.5];
  function paintNiche(c, v) {
    const T = toneOf(art), col = ['#7fd8e6', '#b79af0', '#8fe3c4'][v % 3]; Ink.shape(c, () => Ink.poly(c, [[-2, -0.95], [-1.72, 0.1], [-1.05, 0.42], [-0.62, 1.3], [0.2, 1.05], [0.72, 1.42], [1.25, 0.55], [1.7, 0.3], [2, -0.8], [1.1, -1.3], [-0.9, -1.38]], 0.12), T.deep, () => {
      const g = c.createRadialGradient(0, -0.5, 0, 0, -0.5, 2); g.addColorStop(0, Ink.alpha(col, 0.42)); g.addColorStop(1, Ink.alpha(col, 0)); c.fillStyle = g; c.fillRect(-3, -3, 6, 6);
      c.beginPath(); c.moveTo(-3, -3); c.lineTo(-3, -0.86); for (let i = 0; i <= 8; i++) c.lineTo(-2.1 + i * 0.52, -0.98 + H(i * 3 + v) * 0.2); c.lineTo(3, -3); c.closePath(); c.fillStyle = Ink.mix(T.wall, art.stone[0], 0.3); c.fill();      // the floor of the niche
      for (const p of [[-0.9, 0.26, 1.0, 0.35], [0.8, 0.24, 1.15, -0.3], [-0.35, 0.3, 1.5, 0.1], [0.3, 0.26, 1.25, -0.08]]) { c.save(); c.translate(p[0], -1.12); c.rotate(p[3]); Ink.poly(c, [[-p[1] * 0.7, 0], [p[1] * 0.7, 0], [p[1], p[2] * 0.75], [0, p[2]], [-p[1], p[2] * 0.72]]); c.fillStyle = Ink.mix(col, T.deep, 0.22); c.fill(); Ink.poly(c, [[-p[1] * 0.6, 0.1], [-p[1] * 0.2, 0.1], [-p[1] * 0.3, p[2] * 0.75], [-p[1] * 0.75, p[2] * 0.66]]); c.fillStyle = Ink.mix(col, '#ffffff', 0.5); c.fill(); c.restore(); }
    }, 0.05, Ink.dark(T.wall, 0.3));
  }
  function paintSmithy(c) {          // somebody has his forge in the rock
    const T = toneOf(art), g = c.createRadialGradient(0, 0, 0.2, 0, 0, 1.45); g.addColorStop(0, 'rgba(255,170,80,.6)'); g.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = g; c.fillRect(-1.5, -1.5, 3, 3);
    Ink.box(c, -0.62, -0.7, 0.62, 0.72, [0.02, 0.02, 0.6, 0.6]); Ink.ink(c, Ink.mix(T.wall, art.stone[0], 0.4), 0.05, Ink.dark(T.deep, 0.4)); Ink.shape(c, () => Ink.box(c, -0.45, -0.58, 0.45, 0.56, [0.02, 0.02, 0.44, 0.44]), '#ffb558', () => { Ink.circle(c, 0.1, -0.5, 0.42); c.fillStyle = '#ffe28a'; c.fill(); Ink.box(c, -0.3, -0.6, -0.02, -0.12, 0.05); c.fillStyle = '#6b3344'; c.fill(); Ink.circle(c, -0.16, 0.02, 0.13); c.fill(); }, 0.045, '#4a2438'); c.beginPath(); c.moveTo(0, -0.58); c.lineTo(0, 0.56); c.moveTo(-0.45, 0); c.lineTo(0.45, 0); Ink.stroke(c, '#6b3344', 0.06);
  }
  // Both as they are seen in the dark, with a quarter of it over them: far from the machine they are copied once, after the darkness; near it the wall shows them and its lamp lights them
  const veiled = (name, b, fn, a) => pic(name, b, (c) => { fn(c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(16,9,44,' + a + ')'; c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); });
  const lamps = (p) => (p.kind === 'niche' ? veiled('niche' + p.v, NICHE, (c) => paintNiche(c, p.v), 0.165) : veiled('smithy', SMITHY, paintSmithy, 0.03));
  const near = (p, y, o) => Math.max(0, Math.min(1, (Math.hypot(p.x - o.m.x, y - o.m.y) - 1.9) / 1.4)) * Math.min(1, o.night / 0.6);      // 1: it shines by itself, 0: beside the machine
  // what stands at which place of the wall: every 5.5 m one thing, high enough that the machine never hides it for long
  const at = (i) => { const h = H(i * 13 + 5), x = i * 5.5 + (h - 0.5) * 1.6; return { x, y: 2.75 + H(i * 7) * 0.8, kind: art.cave && !lips.some((l) => x > l.x0 - 2.6 && x < l.x1 + 2.6) ? (h < 0.24 ? 'smithy' : h < 0.8 ? 'niche' : 'none') : 'none', v: Math.floor(H(i * 3) * 3) }; };

  // ---------- behind the road ----------
  const roofY = (x) => ground(x) + 4.7 + N(x * 0.16, 4) * 1.3;                   // the cave's own ceiling: scenery, far above the machine
  function far(ctx, V, o) {
    sync(); const T = toneOf(art);
    for (const q of caves) {
      if (q.x1 + SIDE < V.x0 || q.x0 - SIDE > V.x1) continue; const top = V.y1 + 2, low = V.y0 - 2;
      // the mountain's face: it rises before the mouth and falls after it
      const face = Ink.mix(art.soil[0], art.haze, 0.22), h = (x) => { const d = x < q.x0 ? (q.x0 - x) / SIDE : x > q.x1 ? (x - q.x1) / SIDE : 0; return Math.pow(Math.max(0, 1 - d), 1.7) * 15 + N(x * 0.5, 8) * 0.9; };
      for (const s of [0, 1]) {
        const a = s ? q.x1 - 0.5 : q.x0 - SIDE, b = s ? q.x1 + SIDE : q.x0 + 0.5; if (b < V.x0 || a > V.x1) continue;
        ctx.beginPath(); ctx.moveTo(a, low); for (let x = a; x <= b + 0.01; x += 0.75) ctx.lineTo(x, ground(x) - 0.4 + h(x)); ctx.lineTo(b, low); ctx.closePath(); ctx.fillStyle = face; ctx.fill(); Ink.stroke(ctx, Ink.dark(face, 0.3), 0.09);
        ctx.beginPath(); for (let i = 0; i < 9; i++) { const x = a + (i + 0.4) / 9 * (b - a), y = ground(x) + h(x) * (0.25 + 0.55 * H(i * 5 + s)); ctx.moveTo(x - 0.5, y); ctx.lineTo(x, y + 0.28); ctx.lineTo(x + 0.55, y + 0.05); } Ink.stroke(ctx, Ink.dark(face, 0.2), 0.08);
      }
      // the wall inside, a darker band low down, the ceiling
      const x0 = Math.max(q.x0, V.x0 - 1), x1 = Math.min(q.x1, V.x1 + 1); if (x1 <= x0) continue; const deep = Math.max(low, Ground.floor(V) - 1.5);      // below it the earth hides everything
      const mouth = (y, s) => (N(y * 0.7, s ? 12 : 11) - 0.5) * 0.8;
      const span = (f0, f1, st = 0.9) => { ctx.beginPath(); for (let x = x0; ; x += st) { const u = Math.min(x, x1); ctx.lineTo(u, f0(u)); if (u >= x1) break; } for (let x = x1; ; x -= st) { const u = Math.max(x, x0); ctx.lineTo(u, f1(u)); if (u <= x0) break; } ctx.closePath(); };
      ctx.beginPath(); if (x0 === q.x0) for (let y = deep; y < top; y += 0.7) ctx.lineTo(q.x0 + mouth(y, 0), y); else { ctx.moveTo(x0, deep); ctx.lineTo(x0, top); } if (x1 === q.x1) for (let y = top; y > deep; y -= 0.7) ctx.lineTo(q.x1 + mouth(y, 1), y); else { ctx.lineTo(x1, top); ctx.lineTo(x1, deep); } ctx.closePath(); ctx.fillStyle = T.wall; ctx.fill();
      span((x) => ground(x) + 1.5 + N(x * 0.45, 2) * 1.5, () => deep); ctx.fillStyle = T.near; ctx.fill();
      for (let i = Math.ceil((x0 + 1) / 5.5); i * 5.5 < x1 - 1; i++) { const p = at(i); if (p.kind === 'none' || p.x < q.x0 + 2.4 || p.x > q.x1 - 2.4) continue; const y = ground(p.x) + p.y; if (near(p, y, o) < 1) Sprites.at(ctx, lamps(p), p.x, y); }
      span(() => top, roofY); ctx.fillStyle = T.deep; ctx.fill();
      for (let i = Math.ceil((x0 - 1) / 3.7); i * 3.7 < x1 + 1; i++) { const x = i * 3.7 + H(i) * 1.2; if (x > q.x0 + 1.6 && x < q.x1 - 1.6) Sprites.at(ctx, drip(i % 3 < 0 ? i % 3 + 3 : i % 3), x, roofY(x) + 0.1); }
    }
  }

  // ---------- after the darkness: what gives light ----------
  const glow = (col, r) => Sprites.get('shine|' + col + r, [-r, -r, r, r], (c) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, Ink.alpha(col, 0.62)); g.addColorStop(0.3, Ink.alpha(col, 0.3)); g.addColorStop(0.65, Ink.alpha(col, 0.09)); g.addColorStop(1, Ink.alpha(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); }, 0.5);
  // how much a glowing plant shines, 0 to 1: near the machine nothing is painted over it
  const lit = (m, night) => { const k = Math.min(1, night / 0.6); return (p) => (k > 0.05 ? Math.max(0, Math.min(1, (Math.abs(p.x - m.x) - 1.7) / 1.5)) * k : 0); };
  // the soft lights: into the small canvas of the darkness
  function glows(p, V, o) {
    sync(); const k = Math.min(1, o.night / 0.6), m = o.m;
    if (k > 0.05) for (const c of V.chunks) for (const q of c.plants) { const L = PlantsArt.LIGHT[q.kind]; if (!L || q.x < V.x0 - 2 || q.x > V.x1 + 2) continue; const a = o.lit(q); if (a < 0.03) continue; p.globalAlpha = a * (0.85 + 0.12 * Math.sin(o.t * 2 + q.x)); Sprites.glow(p, glow(L[0], L[1]), q.x, q.y + L[2] * q.k); }
    p.globalAlpha = 1; if (art.cave || k > 0.05) for (const l of lips) if (l.x1 > V.x0 - 1 && l.x0 < V.x1 + 1) Sprites.glow(p, glow('#ffb45a', 1.5), l.nose[0] + 0.1, l.nose[1] + 0.3);
  }
  function covers(V) { sync(); for (const q of caves) if (q.x0 + 0.5 < V.x1 && q.x1 - 0.5 > V.x0) return [q.x0 + 0.5, q.x1 - 0.5]; return null; }
  function shine(ctx, V, o) {
    sync(); const k = Math.min(1, o.night / 0.6), m = o.m;
    if (k > 0.05) {
      for (const c of V.chunks) for (const p of c.plants) {
        const L = PlantsArt.LIGHT[p.kind]; if (!L || p.x < V.x0 - 2 || p.x > V.x1 + 2) continue; const a = o.lit(p); if (a < 0.03) continue;      // near the machine its own lamp does it, and nothing is painted over it
        ctx.globalAlpha = a; Sprites.at(ctx, PlantsArt.plant(p.kind, art, p.v, p.k), p.x, p.y, p.a || 0, p.k); ctx.globalAlpha = 1;
      }
      if (art.cave) for (const q of caves) for (let i = Math.ceil((Math.max(q.x0, V.x0 - 2)) / 5.5); i * 5.5 < Math.min(q.x1, V.x1 + 2); i++) { const p = at(i); if (p.kind === 'none' || p.x < q.x0 + 2.4 || p.x > q.x1 - 2.4) continue; const y = ground(p.x) + p.y, a = near(p, y, o); if (a < 0.03) continue; ctx.globalAlpha = a; Sprites.at(ctx, lamps(p), p.x, y); ctx.globalAlpha = 1; }
    }
    // the edges of low roofs: a warm line on the underside, a striped board with two lamps on the nose: seen as soon as it comes into the picture
    if (art.cave || k > 0.05) for (const l of lips) {
      if (l.x1 < V.x0 - 1 || l.x0 > V.x1 + 1) continue; const low = l.room < 2.35, P = l.pts; ctx.beginPath(); P.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1] + 0.05)); ctx.globalAlpha = 0.3; Ink.stroke(ctx, low ? '#ff7a3c' : '#ffb45a', 0.26); ctx.globalAlpha = 1; Ink.stroke(ctx, low ? '#ff9a4e' : '#ffc77a', 0.075);
      ctx.beginPath(); for (let x = l.x0 + 1.6; x < l.x1 - 0.6; x += 2.6) { const y = under(P, x) - 0.05; ctx.moveTo(x + 0.09, y); ctx.arc(x, y, 0.09, 0, 7); } ctx.fillStyle = '#ffe9b0'; ctx.fill();
      const n = l.nose; if (o.night <= 0.03) Sprites.glow(ctx, glow('#ffb45a', 1.5), n[0] + 0.1, n[1] + 0.3); Sprites.at(ctx, board(), n[0] + 0.02, n[1] + 0.02);
    }
    ctx.globalAlpha = 1;
  }
  function under(P, x) { for (let i = 1; i < P.length; i++) if (P[i][0] <= x) { const a = P[i], b = P[i - 1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(0.01, b[0] - a[0]); } return P[P.length - 1][1]; }
  const board = () => Sprites.get('cave|board', [-0.3, -0.1, 0.5, 0.95], (c) => { Ink.shape(c, () => Ink.box(c, -0.12, 0, 0.18, 0.72, 0.05), '#ffd23f', () => { for (let i = -1; i < 5; i++) { Ink.poly(c, [[-0.3, i * 0.26], [0.4, i * 0.26 + 0.3], [0.4, i * 0.26 + 0.43], [-0.3, i * 0.26 + 0.13]]); c.fillStyle = LINE; c.fill(); } }, 0.05); Ink.circle(c, 0.03, 0.8, 0.1); Ink.ink(c, '#fff0b0', 0.045); });

  Render.add({ reset, far, shine, glow: glows, covers, plan: (c) => { sync(); const l = []; if (caves.length) { for (const v of [0, 1, 2]) { l.push(() => drip(v)); if (art.cave) l.push(() => lamps({ kind: 'niche', v })); } if (art.cave) l.push(() => lamps({ kind: 'smithy' })); for (const k of Object.values(PlantsArt.LIGHT)) l.push(() => glow(k[0], k[1])); } if (lips.length) { l.push(board); l.push(() => glow('#ffb45a', 1.5)); } return l; } });
  globalThis.Caves = { inside, lit, glow, tone: () => toneOf(art) };
})();
