// The road and what is under it. Every polyline of the track is cut into chunks of about 12 m; a chunk keeps its shapes as Path2D in metres,
// so a frame only strokes and fills. Layers: verge behind the road, soil in three tones with stones, the coat of the surface, its details,
// the lit edge, the outline, blades of grass. Also places the plants beside the road. Used by render/render.js.

const Ground = (() => {
  const CHUNK = 12, DEPTH = 24;                  // m
  const { LINE } = Ink;
  let track = null, art = null, chains = [], version = -1, waters = [], pits = [];

  let gen = 0;
  function reset(t, a) { Sprites.forget('road|'); track = t; art = a; chains = []; version = -1; waters = []; pits = []; }

  // the points of a chain where it can be cut: nothing before is farther right, nothing after is farther left
  function cuts(p) {
    const n = p.length, min = new Float64Array(n + 1); min[n] = Infinity;
    for (let i = n - 1; i >= 0; i--) min[i] = Math.min(min[i + 1], p[i][0]);
    const out = [0]; let max = -Infinity, last = p[0][0];
    for (let i = 0; i < n; i++) { if (p[i][0] >= max && min[i + 1] > p[i][0] + 0.01 && p[i][0] - last >= CHUNK) { out.push(i); last = p[i][0]; } max = Math.max(max, p[i][0]); }
    if (out[out.length - 1] !== n - 1) out.push(n - 1);
    return out;
  }
  function sync() {
    if (version === track.version && chains.length) return;
    version = track.version;
    track.chains.forEach((c, i) => {
      const k = chains[i] || (chains[i] = { src: c, chunks: [], cut: null, n: 0 });
      if (k.n === c.pts.length) return;
      k.n = c.pts.length;
      if (c.kind === 'ground') { const p = c.pts, n = p.length; k.skip = p[0][0] === p[1][0] && p[0][1] - p[1][1] > 20 ? 1 : 0; k.end = !track.endless && p[n - 1][0] === p[n - 2][0] && p[n - 1][1] - p[n - 2][1] > 20 ? n - 2 : n - 1; }
      if (c.kind !== 'ground') { k.cut = [0, c.pts.length - 1]; k.chunks = [null]; k.whole = true; return; }
      const cut = cuts(c.pts.slice(0, k.end + 1)), old = k.cut; k.cut = cut; cut[0] = k.skip;                                                  // the last chunk of an endless road is made again
      k.chunks = cut.slice(0, -1).map((from, j) => (old && old[j] === from && old[j + 1] === cut[j + 1] ? k.chunks[j] : null));
      k.x0 = cut.slice(0, -1).map((from) => c.pts[from][0]);
    });
    waters = track.zones.filter((z) => z.type === 'water').map((z) => ({ z, path: null })); pits = track.zones.filter((z) => z.type === 'pit');
  }

  const steepMat = { grass: 1, dirt: 1, sand: 1, snow: 1, mud: 1 };
  const N = Ink.noise;

  function build(k, i) {
    const c = k.src, a = k.cut[i], b = k.cut[i + 1], platform = c.kind !== 'ground', closed = platform && !c.open, pts = [], mats = [];
    // finer points with the surface of the stretch after each
    for (let j = a; j < b; j++) {
      const p = c.pts[j], q = c.pts[j + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = c.mat[Math.min(j, c.mat.length - 1)] || 'grass', n = Math.max(1, Math.ceil(l / 0.5));
      const steep = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]) * 2 || q[0] < p[0] - 0.001;
      for (let s = 0; s < n; s++) { pts.push([p[0] + (q[0] - p[0]) * s / n, p[1] + (q[1] - p[1]) * s / n]); mats.push(steep && steepMat[m] ? 'bare' : m); }
    }
    pts.push(c.pts[b].slice()); mats.push(mats[mats.length - 1]);
    // a little of the neighbours, so that no seam shows; far out at the ends of the road
    const step = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };
    if (!platform) { const f = i === 0, e = i === k.cut.length - 2; if (f) for (let q = 1; q <= 40; q++) { pts.unshift([c.pts[a][0] - q, c.pts[a][1]]); mats.unshift(mats[0]); } if (e) { const z = pts[pts.length - 1]; for (let q = 1; q <= 40; q++) { pts.push([z[0] + q, z[1]]); mats.push(mats[mats.length - 1]); } } if (!f) { pts.unshift(step(c.pts[a], c.pts[a - 1], 0.12)); mats.unshift(mats[0]); } if (!e) { pts.push(step(c.pts[b], c.pts[b + 1], 0.12)); mats.push(mats[mats.length - 1]); } }
    const n = pts.length; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, over = false;
    pts.forEach((p, j) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (j && p[0] < pts[j - 1][0] - 0.02) over = true; });
    // the way into the ground at every point: to the right of the direction
    const nor = pts.map((p, j) => { const q = pts[Math.min(n - 1, j + 1)], o = pts[Math.max(0, j - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [(q[1] - o[1]) / l, -(q[0] - o[0]) / l]; });
    const ch = { id: ++gen, pts, x0, x1, y0, y1, over, platform, coats: [], items: [], plants: [], body: new Path2D(), top: new Path2D(), soft: null, ring: platform && c.open };
    const line = (path, off, from = 0, to = n - 1, first = true) => { for (let j = from; j <= to; j++) { const o = typeof off === 'function' ? off(j) : off; path[first && j === from ? 'moveTo' : 'lineTo'](pts[j][0] + nor[j][0] * o, pts[j][1] + nor[j][1] * o); } };

    if (ch.ring) { line(ch.top, 0); return ch; }                       // a loop: only a band
    if (closed) { line(ch.body, 0); ch.body.closePath(); } else {
      ch.d1 = pts.map((p) => p[1] - 1.05 - N(p[0] * 0.35, 3) * 0.9); ch.d2 = pts.map((p) => p[1] - 2.9 - N(p[0] * 0.35, 7) * 1.5);      // where the second and the third soil begin
      ch.up = pts.map((p, j) => p[1] + (mats[j] !== 'bare' && Math.abs(nor[j][0]) < 0.72 ? 0.2 + N(p[0] * 0.8, 21) * 0.24 : -0.3));      // the verge behind the road
    }
    // the coat: one band per surface
    for (let j = 0; j < n - 1;) {
      let e = j; while (e < n - 1 && mats[e] === mats[j]) e++;
      const name = mats[j], look = SURFACE_LOOK[name];
      if (look) {
        const band = new Path2D(), low = new Path2D(), edge = new Path2D(), det = new Path2D(), lit = new Path2D(), hair = new Path2D(), th = (q) => { const x = pts[q][0] * 1.0 + pts[q][1] * 0.6; return look.thick * (0.62 + 0.6 * N(x * 1.9, 5) + (look.kind === 'blades' ? 0.22 * N(x * 7, 9) : 0)); };
        line(band, 0, j, e); for (let q = e; q >= j; q--) { const o = th(q); band.lineTo(pts[q][0] + nor[q][0] * o, pts[q][1] + nor[q][1] * o); low[q === e ? 'moveTo' : 'lineTo'](pts[q][0] + nor[q][0] * o, pts[q][1] + nor[q][1] * o); } band.closePath();
        line(edge, 0.05, j, e);
        for (let q = j; q < e; q++) decorate(look.kind, pts[q], pts[q + 1], nor[q], look, det, lit, hair, Math.round(pts[q][0] * 7 + pts[q][1] * 13));
        const front = look.kind === 'wet' || name === 'snow' || name === 'sand' ? (() => { const f = new Path2D(); line(f, 0.035, j, e); for (let q = e; q >= j; q--) { const o = Math.max(0.3, th(q)); f.lineTo(pts[q][0] + nor[q][0] * o, pts[q][1] + nor[q][1] * o); } f.closePath(); return f; })() : null;
        ch.coats.push({ look, name, band, low, edge, det, lit, hair, front, x0: pts[j][0], x1: pts[e][0] }); if (front) ch.soft = true;
      }
      j = e;
    }
    line(ch.top, 0); if (closed) ch.top.closePath();
    if (!closed) {
      // the coat is kept as pictures of 4 m; only a high wall is drawn from its paths every time
      ch.tiles = []; const deep = Math.max(...ch.coats.map((m) => m.look.thick)) * 1.45 + 0.06; for (let q = x0; q < x1 - 0.01; q += 4) { let lo = 1e9, hi = -1e9; const r = Math.min(x1, q + 4); for (let j = 1; j < n; j++) { const s = pts[j - 1], t = pts[j]; if (Math.max(s[0], t[0]) < q - 0.05 || Math.min(s[0], t[0]) > r + 0.05) continue; const f = (x) => (Math.abs(t[0] - s[0]) < 1e-6 ? s[1] : s[1] + (t[1] - s[1]) * Math.max(0, Math.min(1, (x - s[0]) / (t[0] - s[0])))), u = Math.abs(t[0] - s[0]) < 1e-6 ? [s[1], t[1]] : [f(q - 0.05), f(r + 0.05)]; lo = Math.min(lo, ...u); hi = Math.max(hi, ...u); } ch.tiles.push([q - 0.03, lo - deep, r + 0.03, hi + 0.3]); }
      if (over || ch.tiles.some((q) => q[3] - q[1] > 6)) ch.tiles = null; bury(ch, pts, mats, x0, x1); grow(ch, pts, mats); }
    return ch;
  }

  // the look of a surface between two points: det = darker strokes, lit = lighter strokes, hair = filled blades standing on it
  function decorate(kind, p, q, nr, look, det, lit, hair, seed) {
    const h = (i) => Ink.hash(seed * 31 + i), at = (t, d) => [p[0] + (q[0] - p[0]) * t + nr[0] * d, p[1] + (q[1] - p[1]) * t + nr[1] * d], seg = (path, a, b) => { path.moveTo(a[0], a[1]); path.lineTo(b[0], b[1]); };
    if (kind === 'blades') {
      for (let i = 0; i < 4; i++) { const t = (i + h(i) * 0.8) / 4, a = at(t, 0.05), w = 0.035, l = 0.07 + h(i + 9) * 0.12, d = (h(i + 5) - 0.35) * 0.1; hair.moveTo(a[0] - w, a[1]); hair.lineTo(a[0] + d - nr[0] * l, a[1] - nr[1] * (l + 0.05)); hair.lineTo(a[0] + w, a[1]); hair.closePath(); }
      if (h(2) > 0.35) { const a = at(h(3), 0.1 + h(4) * 0.06); seg(det, a, [a[0] + 0.03, a[1] - 0.09]); }
    } else if (kind === 'pebbles') { for (let i = 0; i < 2; i++) if (h(i) > 0.35) { const a = at(h(i + 3), 0.09 + h(i + 6) * 0.08); seg(i ? det : lit, a, [a[0] + 0.02 + h(i + 8) * 0.07, a[1]]); } }
    else if (kind === 'cracks') { if (h(1) > 0.45) { const a = at(h(2), 0.02), b = at(h(2) + 0.12, 0.17), c = at(h(2) - 0.06, 0.3); seg(det, a, b); seg(det, b, c); } if (h(4) > 0.6) seg(lit, at(0.2, 0.13), at(0.5, 0.12)); }
    else if (kind === 'ripples') { if (h(1) > 0.4) { const a = at(0.1, 0.14 + h(2) * 0.12), b = at(0.7, 0.14 + h(2) * 0.12); seg(h(3) > 0.5 ? det : lit, a, b); } }
    else if (kind === 'wet') { if (h(1) > 0.5) seg(lit, at(0.1, 0.1), at(0.5 + h(2) * 0.3, 0.1)); if (h(5) > 0.6) seg(det, at(0.3, 0.22), at(0.5, 0.22)); }
    else if (kind === 'shine') { if (h(1) > 0.5) seg(lit, at(0.1, 0.05), at(0.35, 0.24)); }
    else if (kind === 'rivets') { seg(lit, at(0.5, 0.12), at(0.52, 0.12)); }
    else if (kind === 'planks') { seg(det, at(0, 0), at(0, look.thick * 0.8)); }
  }

  function bury(ch, pts, mats, x0, x1) {
    const top = (x) => { let y = -1e9; for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j]; if ((a[0] <= x && b[0] >= x)) y = Math.max(y, a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(0.001, b[0] - a[0])); } return y; };
    for (let x = Math.ceil(x0 / 1.15) * 1.15, i = Math.round(x / 1.15); x < x1; x += 1.15, i++) {
      const h = Ink.hash(i * 5 + 1); if (h < 0.32 || ch.over) continue;
      const px = x + Ink.hash(i * 5 + 2) * 0.8, y = top(px), d = 0.75 + Ink.hash(i * 5 + 3) * 3.2; if (y < -1e8 || px + 0.3 > x1 || top(px + 0.35) < y - d + 0.5 || top(px - 0.35) < y - d + 0.5) continue;
      if (h > 0.93 && d > 0.9) ch.items.push({ bury: art.bury[i % art.bury.length], x: px, y: y - d, a: Ink.hash(i) * 6, k: 1 }); else ch.items.push({ x: px, y: y - d, a: Ink.hash(i + 9) * 3, k: 0.35 + Ink.hash(i * 5 + 4) * 0.8, v: i & 3 });
    }
  }
  const pebble = (v) => Sprites.get('peb|' + art.n + v, [-0.32, -0.24, 0.32, 0.24], (c) => {
    const r = Ink.rng(v + 3), p = []; for (let i = 0; i < 7; i++) { const q = i / 7 * Math.PI * 2; p.push([Math.cos(q) * (0.22 + r() * 0.07), Math.sin(q) * (0.14 + r() * 0.05)]); }
    Ink.shape(c, () => Ink.blob(c, p), Ink.mix(art.stone[1], art.soil[1], 0.35), () => { Ink.oval(c, -0.04, 0.06, 0.2, 0.1); c.fillStyle = Ink.mix(art.stone[0], art.soil[1], 0.4); c.fill(); }, 0.035, art.soilLine);
  }, 0.8);

  // plants on the verge: tall ones behind, small ones nearer; none where something of the road stands
  function grow(ch, pts, mats) {
    let last = -1;
    const busy = track.things.filter((t) => /house|mailbox|sign|cow|boulder/.test(t.type) && t.x > ch.x0 - 5 && t.x < ch.x1 + 5), plat = track.chains.filter((c) => c.kind !== 'ground').map((c) => [Math.min(...c.pts.map((p) => p[0])), Math.max(...c.pts.map((p) => p[0]))]);
    for (let j = 1; j < pts.length; j++) {
      const p = pts[j], q = pts[j - 1], cell = Math.floor(p[0] / 1.55); if (cell === last || ch.over) continue; last = cell;
      const slope = (p[1] - q[1]) / Math.max(0.01, p[0] - q[0]); if (mats[j] === 'bare' || mats[j] === 'wood' || Math.abs(slope) > 0.75) continue;
      if (pits.some((z) => p[0] > z.x0 - 1.2 && p[0] < z.x1 + 1.2) || waters.some((w) => p[0] > w.z.x0 && p[0] < w.z.x1) || plat.some((z) => p[0] > z[0] - 0.8 && p[0] < z[1] + 0.8)) continue;
      const h = Ink.hash(cell * 3 + 11), wood = N(cell * 0.21, 33), near = (d) => busy.some((t) => Math.abs(t.x - p[0]) < (t.type === 'house' ? d + 2.2 : d)), x = p[0] + (Ink.hash(cell + 77) - 0.5) * 0.9, y = p[1] + 0.08, v = Math.floor(Ink.hash(cell * 7) * 3);
      if (cell % 3 === 0 && h < 0.2 + wood * 0.6 && !near(1.6)) ch.plants.push({ tall: true, kind: art.trees[Math.floor(Ink.hash(cell * 11) * art.trees.length)], x, y: y + 0.06, v, k: 0.7 + Ink.hash(cell * 13) * 0.3 });
      else if (h < 0.8 && !near(0.8) && Math.abs(slope) < 0.5) ch.plants.push({ kind: h < 0.42 ? 'grass' : art.small[Math.floor(Ink.hash(cell * 17) * art.small.length)], x, y: y + 0.03, v, k: 0.85 + Ink.hash(cell * 19) * 0.35, a: Math.abs(slope) < 0.06 ? 0 : Math.atan(slope) * 0.8 });
    }
  }

  // the chunks between two x
  function* visible(x0, x1, y0, y1) {
    for (const k of chains) for (let i = 0; i < k.chunks.length; i++) {
      if (k.x0) { if (k.x0[i] > x1 || (i + 1 < k.x0.length ? k.x0[i + 1] : 1e9) < x0) continue; }
      const c = k.chunks[i] || (k.chunks[i] = build(k, i));
      if (c.x1 < x0 || c.x0 > x1) continue;
      if (c.platform && (c.y0 > y1 || c.y1 < y0)) continue;
      yield c;
    }
  }

  // makes everything of a road at once (a short road), or one chunk ahead of the picture (an endless one)
  function warm(x1) {
    sync(); for (const k of chains) for (let i = 0; i < k.chunks.length; i++) if (!k.chunks[i] && (!track.endless || (k.x0 && k.x0[i] < x1 + 40))) { const c = k.chunks[i] = build(k, i); for (const p of c.plants) ThingsArt.plant(p.kind, art, p.v); if (track.endless) return; }
  }
  // the lowest point of the road in the picture: below it nothing far away is seen
  function floor(v) { let y = 1e9; for (const c of v.chunks) if (!c.platform) y = Math.min(y, c.y0); return y - 0.4; }

  // o: { t, quality 0..2, wind }
  function drawBack(ctx, v, o) {
    const list = v.chunks, q = o.quality;
    const lip = Ink.mix(art.lip, art.haze, 0.2), T = o.t;
    for (const z of pits) { if (z.x1 < v.x0 || z.x0 > v.x1) continue; const y = z.y1 + 1.15; ctx.beginPath(); ctx.moveTo(z.x0 - 0.5, z.y0 - 4); ctx.lineTo(z.x0 - 0.5, y); for (let x = z.x0; x < z.x1; x += 0.9) ctx.lineTo(x, y - Math.sin((x - z.x0) / (z.x1 - z.x0) * Math.PI) * 1.1 - N(x * 1.3, 2) * 0.8); ctx.lineTo(z.x1 + 0.5, y); ctx.lineTo(z.x1 + 0.5, z.y0 - 4); ctx.closePath(); ctx.fillStyle = Ink.mix(art.soil[1], art.haze, 0.42); ctx.fill(); Ink.stroke(ctx, Ink.mix(art.lip, art.haze, 0.45), 0.16); }
    for (const c of list) for (const p of c.plants) if (p.tall && p.x > v.x0 - 2.5 && p.x < v.x1 + 2.5) Sprites.breathe(ctx, ThingsArt.plant(p.kind, art, p.v), p.x, p.y, p.k, q ? Math.sin(T * 1.1 + p.x * 0.7) * 0.014 * o.wind : 0);
    const E = land(list); if (E.length) { ctx.beginPath(); for (const c of E) for (let j = 0; j < c.pts.length; j++) ctx.lineTo(c.pts[j][0], c.up[j]); for (let i = E.length - 1; i >= 0; i--) for (let c = E[i], j = c.pts.length - 1; j >= 0; j--) ctx.lineTo(c.pts[j][0], c.pts[j][1] - 0.4); ctx.closePath(); ctx.fillStyle = lip; ctx.fill(); }
    for (const c of list) for (const p of c.plants) if (!p.tall && p.x > v.x0 - 1.5 && p.x < v.x1 + 1.5 && (q || p.kind !== 'grass')) { const pic = ThingsArt.plant(p.kind, art, p.v), w = q ? Math.sin(T * 1.7 + p.x * 1.3) * o.wind : 0; if (p.kind === 'bush') Sprites.breathe(ctx, pic, p.x, p.y, p.k, w * 0.02); else Sprites.at(ctx, pic, p.x, p.y, p.a, p.k, p.kind === 'grass' || p.kind === 'flowers' ? w * 0.1 : 0); }
  }
  const land = (list) => list.filter((c) => !c.platform);
  function coat(ctx, c, q, v) {
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    for (const m of c.coats) {
      if (v && (m.x1 < v.x0 - 1 || m.x0 > v.x1 + 1)) continue;
      ctx.fillStyle = m.look.top; ctx.fill(m.band); ctx.strokeStyle = m.look.deep; ctx.lineWidth = 0.05; ctx.stroke(m.low);
      if (q) { ctx.lineWidth = 0.04; ctx.lineCap = 'round'; ctx.strokeStyle = m.look.deep; ctx.stroke(m.det); ctx.strokeStyle = m.look.edge; ctx.stroke(m.lit); ctx.lineCap = 'butt'; }
      ctx.strokeStyle = m.look.edge; ctx.lineWidth = 0.075; ctx.stroke(m.edge);
    }
    if (c.coats.length !== 1 || c.coats[0].look.kind !== 'blades') { ctx.strokeStyle = LINE; ctx.lineWidth = 0.055; ctx.stroke(c.top); } else { ctx.strokeStyle = Ink.dark(c.coats[0].look.deep, 0.45); ctx.lineWidth = 0.05; ctx.stroke(c.top); }
    for (const m of c.coats) if (m.look.kind === 'blades') { ctx.fillStyle = m.look.top; ctx.fill(m.hair); }
  }
  function drawRoad(ctx, v, o) {
    const q = o.quality, E = land(v.chunks), low = v.y0 - 1, over = E.some((c) => c.over);
    // the soil: three bands over the whole picture
    if (E.length) {
      const path = (top, bottom) => { ctx.beginPath(); for (const c of E) for (let j = 0; j < c.pts.length; j++) ctx.lineTo(c.pts[j][0], top ? c[top][j] : c.pts[j][1]); if (bottom) for (let i = E.length - 1; i >= 0; i--) for (let c = E[i], j = c.pts.length - 1; j >= 0; j--) ctx.lineTo(c.pts[j][0], c[bottom][j] - 0.1); else { const l = E[E.length - 1].pts; ctx.lineTo(l[l.length - 1][0], Math.min(low, l[l.length - 1][1] - 40)); ctx.lineTo(E[0].pts[0][0], Math.min(low, E[0].pts[0][1] - 40)); } ctx.closePath(); };
      if (over) { path(null); ctx.fillStyle = art.soil[0]; ctx.fill(); ctx.save(); ctx.clip(); } else { path(null, 'd1'); ctx.fillStyle = art.soil[0]; ctx.fill(); }
      path('d1', over ? null : 'd2'); ctx.fillStyle = art.soil[1]; ctx.fill(); path('d2'); ctx.fillStyle = art.soil[2]; ctx.fill();
      if (over) ctx.restore();
    }
    for (const c of v.chunks) {
      if (c.ring) { ctx.lineCap = 'butt'; ctx.lineWidth = 0.34; ctx.strokeStyle = LINE; ctx.stroke(c.top); ctx.lineWidth = 0.22; ctx.strokeStyle = SURFACE_LOOK.metal.top; ctx.stroke(c.top); ctx.lineWidth = 0.06; ctx.strokeStyle = SURFACE_LOOK.metal.edge; ctx.stroke(c.top); continue; }
      if (c.platform) { ctx.fillStyle = Ink.light(art.soil[1], 0.06); ctx.fill(c.body); }
      for (const p of c.items) if (p.y > v.y0 - 0.5 && p.x > v.x0 - 0.5 && p.x < v.x1 + 0.5) Sprites.at(ctx, p.bury ? ThingsArt.bury(p.bury, art) : pebble(p.v), p.x, p.y, p.a, p.k);
      if (!c.tiles) { coat(ctx, c, q, v); continue; }
      c.tiles.forEach((t, i) => { if (t[2] < v.x0 || t[0] > v.x1 || t[3] < v.y0 || t[1] > v.y1) return; Sprites.put(ctx, Sprites.get('road|' + c.id + '|' + i + (q ? '' : 'l'), t, (x) => coat(x, c, q))); });
    }
  }
  // what covers the wheels: soft ground they sink into, water
  function drawFront(ctx, v, o, carX) {
    for (const c of v.chunks) if (c.soft && c.x1 > carX - 5 && c.x0 < carX + 5) for (const m of c.coats) if (m.front && m.x1 > carX - 5 && m.x0 < carX + 5) { ctx.fillStyle = m.look.top; ctx.fill(m.front); }
    for (const w of waters) {
      const z = w.z; if (z.x1 < v.x0 || z.x0 > v.x1) continue;
      if (!w.path) { const p = w.path = new Path2D(); p.moveTo(z.x1, z.y1 + 0.02); p.lineTo(z.x0, z.y1 + 0.02); for (let x = z.x0; x <= z.x1 + 0.01; x += 0.5) p.lineTo(x, Math.min(z.y1, Track.heightAt(track, x))); p.closePath(); }
      ctx.fillStyle = 'rgba(58,150,214,.55)'; ctx.fill(w.path); ctx.beginPath(); let on = false;
      for (let x = Math.max(z.x0, v.x0 - 1); x <= Math.min(z.x1, v.x1 + 1); x += 0.4) { if (Track.heightAt(track, x) > z.y1) { on = false; continue; } const y = z.y1 + Math.sin(x * 2.1 + o.t * 2.4) * 0.03; ctx[on ? 'lineTo' : 'moveTo'](x, y); on = true; }
      Ink.stroke(ctx, '#d9f6ff', 0.06);
    }
  }
  return { reset, warm, floor, see(v) { sync(); v.chunks = [...visible(v.x0 - 2, v.x1 + 2, v.y0, v.y1)]; }, drawBack, drawRoad, drawFront, get art() { return art; } };
})();
