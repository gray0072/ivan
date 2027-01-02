// The road and what is under it. Every polyline of the track is cut into chunks of about 12 m; a chunk keeps its shapes as Path2D in metres,
// so a frame only strokes and fills. Layers: verge behind the road, soil in three tones with stones, the coat of the surface, its details,
// the lit edge, the outline, blades of grass. Also places the plants beside the road. Used by render/render.js.
// Blocks: the rock, the roots, the ice or the basalt over a tunnel, what one sees inside and behind it, the wooden decks, the loops, the roofs.

const Ground = (() => {
  const CHUNK = 12, DEPTH = 24;                  // m
  const { LINE } = Ink;
  let hot = [], track = null, art = null, chains = [], version = -1, waters = [], pits = [];

  let gen = 0;
  function reset(t, a) { if (a !== art) Sprites.release(); else Sprites.forget('road|'); track = t; art = a; chains = []; version = -1; waters = []; pits = []; }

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
    waters = track.zones.filter((z) => z.type === 'water').map((z) => ({ z, path: null, ice: track.bridges.some((b) => b.type === 'weak' && b.x0 < z.x1 && b.x1 > z.x0) })); pits = track.zones.filter((z) => z.type === 'pit' || (z.type === 'lava' && Track.heightAt(track, (z.x0 + z.x1) / 2) > z.y1 + 0.3)).map((z) => (z.type === 'pit' ? z : { x0: z.x0, x1: z.x1, y0: z.y0, y1: Math.min(Track.heightAt(track, z.x0), Track.heightAt(track, z.x1)) - 2.2 }));      // a pit may have lava at its bottom
    hot = track.zones.filter((z) => z.type === 'lava' || z.type === 'hot');
  }

  const steepMat = { grass: 1, dirt: 1, sand: 1, dust: 1, snow: 1, mud: 1 };
  const N = Ink.noise, lookOf = (m) => (art.coat && art.coat[m]) || SURFACE_LOOK[m];      // a region may colour a surface its own way: ash instead of grass
  // the finer points of one segment of a chain, without its end, and their surface
  function fine(c, j) {
    const p = c.pts[j], q = c.pts[j + 1]; if (!p || !q) return []; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = c.mat[Math.min(j, c.mat.length - 1)] || 'grass', n = Math.max(1, Math.ceil(l / 0.5)), out = [];
    const steep = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]) * 2 || q[0] < p[0] - 0.001, mat = steep && steepMat[m] ? (c.kind === 'roof' ? 'rock' : 'bare') : m;
    for (let s = 0; s < n; s++) out.push([p[0] + (q[0] - p[0]) * s / n, p[1] + (q[1] - p[1]) * s / n, mat]);
    return out;
  }

  function build(k, i) {
    const c = k.src, a = k.cut[i], b = k.cut[i + 1], platform = c.kind !== 'ground', roof = c.kind === 'roof', closed = platform && !c.open && !roof, pts = [], mats = []; let r0 = 0, r1 = 0;
    // finer points with the surface of the stretch after each
    for (let j = a; j < b; j++) for (const p of fine(c, j)) { pts.push([p[0], p[1]]); mats.push(p[2]); }
    pts.push(c.pts[b].slice()); mats.push(mats[mats.length - 1]); r1 = pts.length - 1;
    // the same first points of the neighbours that they have themselves (one to draw, one more for its normal), so that two pieces meet without a notch; far out at the ends of the road
    let more = [0, 0];
    if (!platform) { const f = i === 0, e = i === k.cut.length - 2; if (f) for (let q = 1; q <= 40; q++) { pts.unshift([c.pts[a][0] - q, c.pts[a][1]]); mats.unshift(mats[0]); } if (e) { const z = pts[pts.length - 1]; for (let q = 1; q <= 40; q++) { pts.push([z[0] + q, z[1]]); mats.push(mats[mats.length - 1]); } } if (!f) { const l = [...(a > 1 ? fine(c, a - 2) : []), ...fine(c, a - 1)].slice(-2); for (const p of l.reverse()) { pts.unshift([p[0], p[1]]); mats.unshift(p[2]); } if (l.length > 1) more[0] = 1; r0 = l.length; r1 += l.length; } else { r0 = 40; r1 += 40; } if (!e) { const l = [...fine(c, b), ...fine(c, b + 1)]; mats[mats.length - 1] = l[0][2]; for (const p of l.slice(1, 3)) { pts.push([p[0], p[1]]); mats.push(p[2]); } if (l.length > 2) more[1] = 1; } }
    // the way into the ground at every point, to the right of the direction: the mean of the two sides, whatever their length
    const dir = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, nor = pts.map((p, j) => { const u = j ? dir(pts[j - 1], p) : null, w = j < pts.length - 1 ? dir(p, pts[j + 1]) : u, x = (u || w)[0] + w[0], y = (u || w)[1] + w[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; });
    if (more[1]) { pts.pop(); mats.pop(); nor.pop(); } if (more[0]) { pts.shift(); mats.shift(); nor.shift(); r0--; r1--; }
    const n = pts.length; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, over = false;
    pts.forEach((p, j) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (j && p[0] < pts[j - 1][0] - 0.02) over = true; });
    const ch = { id: ++gen, src: c, pts, x0, x1, y0, y1, over, platform, coats: [], items: [], plants: [], life: [], body: new Path2D(), top: new Path2D(), soft: null, closed, roof, ring: !!c.gate, gate: c.gate, deck: !!(platform && c.open && !c.gate && !roof) };
    const line = (path, off, from = 0, to = n - 1, first = true) => { for (let j = from; j <= to; j++) { const o = typeof off === 'function' ? off(j) : off; path[first && j === from ? 'moveTo' : 'lineTo'](pts[j][0] + nor[j][0] * o, pts[j][1] + nor[j][1] * o); } };

    if (ch.ring) { line(ch.top, 0); return ch; }                       // a loop: only a band
    if (closed) { line(ch.body, 0); ch.body.closePath(); } else if (roof) { line(ch.body, 0); ch.body.lineTo(pts[n - 1][0], y1 + 18); ch.body.lineTo(pts[0][0], y1 + 18); ch.body.closePath(); } else {
      ch.d1 = pts.map((p) => p[1] - 1.05 - N(p[0] * 0.35, 3) * 0.9); ch.d2 = pts.map((p) => p[1] - 2.9 - N(p[0] * 0.35, 7) * 1.5);      // where the second and the third soil begin
      ch.up = pts.map((p, j) => p[1] + (mats[j] !== 'bare' && Math.abs(nor[j][0]) < 0.72 ? 0.2 + N(p[0] * 0.8, 21) * 0.24 : -0.3));      // the verge behind the road
    }
    // the coat: one band per surface
    for (let j = 0; j < n - 1;) {
      let e = j; while (e < n - 1 && mats[e] === mats[j]) e++;
      const name = mats[j], look = lookOf(name);
      if (look) {
        const band = new Path2D(), low = new Path2D(), edge = new Path2D(), det = new Path2D(), lit = new Path2D(), hair = new Path2D(), wet = new Path2D(), th = (q) => { const x = pts[q][0] * 1.0 + pts[q][1] * 0.6; return look.thick * (0.62 + 0.6 * N(x * 1.9, 5) + (look.kind === 'blades' ? 0.22 * N(x * 7, 9) : 0)); };
        line(band, 0, j, e); for (let q = e; q >= j; q--) { const o = th(q); band.lineTo(pts[q][0] + nor[q][0] * o, pts[q][1] + nor[q][1] * o); low[q === e ? 'moveTo' : 'lineTo'](pts[q][0] + nor[q][0] * o, pts[q][1] + nor[q][1] * o); } band.closePath();
        line(edge, 0.05, j, e);
        for (let q = j; q < e; q++) decorate(look.kind, pts[q], pts[q + 1], nor[q], look, det, lit, hair, Math.round(pts[q][0] * 7 + pts[q][1] * 13), wet);
        ch.coats.push({ look, name, band, low, edge, det, lit, hair, wet, goo: null, x0: Math.min(pts[j][0], pts[e][0]), x1: Math.max(pts[j][0], pts[e][0]) }); if (/mud|bog|snow|sand|dust/.test(name)) ch.soft = true; if (name === 'rock' && !platform) prints(ch.coats[ch.coats.length - 1], pts, nor, j, e);
      }
      j = e;
    }
    line(ch.top, 0); if (closed) ch.top.closePath();
    if (!platform) { bury(ch, pts, mats, r0 === 40 ? x0 : pts[r0][0], pts.length - r1 > 20 ? x1 : pts[r1][0]); grow(ch, pts, mats, r0, r1); }
    cutTiles(ch, pts, nor, closed);
    return ch;
  }

  // The coat is kept as pictures: pieces of the road at most 3 m wide and high, so that a slope and a wall leave little empty picture; a block of rock or roots by its columns, a high one (an overhang) in rows as well
  function cutTiles(ch, pts, nor, closed) {
    const n = pts.length, deep = Math.max(0.2, ...ch.coats.map((m) => m.look.thick)) * 1.45 + 0.06; ch.tiles = [];
    if (closed) { const lo = ch.y0 - 0.2, hi = ch.y1 + 0.3, rows = Math.ceil((hi - lo) / 5), H = (hi - lo) / rows; for (let x = ch.x0 - 0.2; x < ch.x1 + 0.2; x += 4) for (let r = 0; r < rows; r++) ch.tiles.push([x - 0.02, lo + r * H - (r ? 0.02 : 0), Math.min(ch.x1 + 0.2, x + 4) + 0.02, lo + (r + 1) * H + (r < rows - 1 ? 0.02 : 0)]); return; }
    for (let j = 0; j < n - 1;) {
      let a = pts[j][0], b = a, c = pts[j][1], d = c, e = j, steep = false;
      while (e < n - 1) { const p = pts[e + 1], a2 = Math.min(a, p[0]), b2 = Math.max(b, p[0]), c2 = Math.min(c, p[1]), d2 = Math.max(d, p[1]); if (e > j && (b2 - a2 > 3.05 || d2 - c2 > 3.05)) break; a = a2; b = b2; c = c2; d = d2; e++; if (Math.abs(nor[e][0]) > 0.62 || Math.abs(nor[e - 1][0]) > 0.62) steep = true; }
      const side = steep ? deep : 0.03; ch.tiles.push([a - side, c - deep, b + side, d + 0.3]); j = e;
    }
  }

  // the look of a surface between two points: det = darker strokes, lit = lighter strokes, hair = filled blades standing on it
  function decorate(kind, p, q, nr, look, det, lit, hair, seed, wet) {
    const h = (i) => Ink.hash(seed * 31 + i), at = (t, d) => [p[0] + (q[0] - p[0]) * t + nr[0] * d, p[1] + (q[1] - p[1]) * t + nr[1] * d], seg = (path, a, b) => { path.moveTo(a[0], a[1]); path.lineTo(b[0], b[1]); };
    if (kind === 'blades') {
      for (let i = 0; i < 4; i++) { const t = (i + h(i) * 0.8) / 4, a = at(t, 0.05), w = 0.035, l = 0.07 + h(i + 9) * 0.12, d = (h(i + 5) - 0.35) * 0.1; hair.moveTo(a[0] - w, a[1]); hair.lineTo(a[0] + d - nr[0] * l, a[1] - nr[1] * (l + 0.05)); hair.lineTo(a[0] + w, a[1]); hair.closePath(); }
      if (h(2) > 0.35) { const a = at(h(3), 0.1 + h(4) * 0.06); seg(det, a, [a[0] + 0.03, a[1] - 0.09]); }
    } else if (kind === 'pebbles') { for (let i = 0; i < 2; i++) if (h(i) > 0.35) { const a = at(h(i + 3), 0.09 + h(i + 6) * 0.08); seg(i ? det : lit, a, [a[0] + 0.02 + h(i + 8) * 0.07, a[1]]); } }
    else if (kind === 'cracks') { if (h(1) > 0.45) { const a = at(h(2), 0.02), b = at(h(2) + 0.12, 0.17), c = at(h(2) - 0.06, 0.3); seg(det, a, b); seg(det, b, c); } if (h(4) > 0.6) seg(lit, at(0.2, 0.13), at(0.5, 0.12)); }
    else if (kind === 'ripples') { if (h(1) > 0.4) { const a = at(0.1, 0.14 + h(2) * 0.12), b = at(0.7, 0.14 + h(2) * 0.12); seg(h(3) > 0.5 ? det : lit, a, b); } }
    else if (kind === 'wet') { if (h(11) > 0.5) { const d = 0.1 + h(12) * 0.12, l = 0.8 + h(13) * 1.5, a = at(0, d), b = at(l * 0.5, d - 0.05), c = at(l, d), e = at(l * 0.5, d + 0.06); wet.moveTo(a[0], a[1]); wet.quadraticCurveTo(b[0], b[1], c[0], c[1]); wet.quadraticCurveTo(e[0], e[1], a[0], a[1]); } if (h(1) > 0.62) { const d = 0.17 + h(2) * 0.16, a = at(0.05, d), b = at(0.5, d + 0.05), c = at(1, d); lit.moveTo(a[0], a[1]); lit.quadraticCurveTo(b[0], b[1], c[0], c[1]); } if (h(5) > 0.55) { const d = 0.42 + h(4) * 0.2, a = at(-0.2, d), b = at(0.5, d + 0.07), c = at(1.1, d); det.moveTo(a[0], a[1]); det.quadraticCurveTo(b[0], b[1], c[0], c[1]); } if (h(6) > 0.78) { const a = at(h(7), 0.03); hair.moveTo(a[0] + 0.09, a[1]); hair.arc(a[0], a[1], 0.05 + h(8) * 0.05, 0, 7); } }
    else if (kind === 'soft') { if (h(1) > 0.6) seg(det, at(0.1, 0.2 + h(2) * 0.14), at(0.6, 0.2 + h(2) * 0.14)); if (h(4) > 0.7) seg(lit, at(h(5), 0.13), at(h(5) + 0.04, 0.13)); }
    else if (kind === 'shine') { seg(lit, at(0, 0.09), at(0.7 + h(2) * 0.3, 0.09)); if (h(1) > 0.45) { const t = h(3) * 0.6; seg(lit, at(t, 0.13), at(t + 0.1, 0.3)); seg(lit, at(t + 0.14, 0.13), at(t + 0.2, 0.24)); } if (h(5) > 0.7) { const a = at(h(6), 0.02), b = at(h(6) + 0.2, 0.2); seg(det, a, b); seg(det, b, at(h(6) + 0.05, 0.31)); } }
    else if (kind === 'slime') {           // det: drops that hang from it, hair: bubbles, wet: long gleams
      if (h(1) > 0.4) { const a = at(h(2), 0.26), l = 0.16 + h(4) * 0.24; det.moveTo(a[0], a[1]); det.lineTo(a[0], a[1] - l - 0.1); }
      for (let i = 0; i < 2; i++) if (h(i + 5) > 0.45) { const a = at(h(i + 7), 0.16 + h(i + 9) * 0.2), r = 0.03 + h(i + 11) * 0.055; hair.moveTo(a[0] + r, a[1]); hair.arc(a[0], a[1], r, 0, 7); }
      if (h(13) > 0.35) { const d = 0.08 + h(14) * 0.05, l = 0.9 + h(15) * 1.2, a = at(0, d), b = at(l * 0.5, d - 0.05), c = at(l, d), e = at(l * 0.5, d + 0.07); wet.moveTo(a[0], a[1]); wet.quadraticCurveTo(b[0], b[1], c[0], c[1]); wet.quadraticCurveTo(e[0], e[1], a[0], a[1]); }
    }
    else if (kind === 'rivets') { seg(lit, at(0.5, 0.12), at(0.52, 0.12)); }
    else if (kind === 'planks') { seg(det, at(0, 0), at(0, look.thick * 0.8)); }
  }

  // faded marks of sticky wheels on a high wall: somebody has been up here (not on the walls of a pit: nobody comes back from there)
  function prints(m, pts, nor, a, b) {
    const up = []; for (let q = a; q < b; q++) if (Math.abs(nor[q][0]) > 0.85 && Math.abs(pts[q + 1][1] - pts[q][1]) > 0.02 && !pits.some((z) => pts[q][0] > z.x0 - 0.1 && pts[q][0] < z.x1 + 0.1)) up.push(q); if (up.length < 3 || Math.abs(pts[up[up.length - 1]][1] - pts[up[0]][1]) < 1.4) return;
    m.goo = new Path2D(); let last = -9;
    for (const q of up) { const p = pts[q], u = nor[q]; if (Math.abs(p[1] - last) < 0.42) continue; last = p[1]; for (const d of [0.03, 0.17]) { const x = p[0] + u[0] * d, y = p[1] + u[1] * d + (d > 0.1 ? 0.07 : 0), r = 0.035 + d * 0.12; m.goo.moveTo(x + r, y); m.goo.ellipse(x, y, r, 0.085, 0, 0, 7); } }
  }
  function bury(ch, pts, mats, x0, x1) {
    const top = (x) => { let y = -1e9; for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j]; if ((a[0] <= x && b[0] >= x)) y = Math.max(y, a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(0.001, b[0] - a[0])); } return y; };
    for (let x = Math.ceil(x0 / 1.15) * 1.15, i = Math.round(x / 1.15); x < x1; x += 1.15, i++) {
      const h = Ink.hash(i * 5 + 1); if (h < 0.32 || ch.over) continue;
      const px = x + Ink.hash(i * 5 + 2) * 0.8, y = top(px), d = 0.75 + Ink.hash(i * 5 + 3) * 3.2; if (y < -1e8 || px + 0.3 > x1 || top(px + 0.35) < y - d + 0.5 || top(px - 0.35) < y - d + 0.5) continue;
      if (h > 0.93 && d > 0.9) ch.items.push({ bury: art.bury[i % art.bury.length], x: px, y: y - d, a: Ink.hash(i) * 6, k: 1 }); else ch.items.push({ x: px, y: y - d, a: 0, k: 0.35 + Ink.hash(i * 5 + 4) * 0.8, v: i & 7 });
    }
  }
  const pebble = (v) => Sprites.get('peb|' + art.n + v, [-0.32, -0.32, 0.32, 0.32], (c) => {      // turned already in the picture: a turned blit costs the processor twice a scaled one
    c.rotate(Ink.hash(v + 9) * 3);
    const r = Ink.rng(v + 3), p = []; for (let i = 0; i < 7; i++) { const q = i / 7 * Math.PI * 2; p.push([Math.cos(q) * (0.22 + r() * 0.07), Math.sin(q) * (0.14 + r() * 0.05)]); }
    Ink.shape(c, () => Ink.blob(c, p), Ink.mix(art.stone[1], art.soil[1], 0.35), () => { Ink.oval(c, -0.04, 0.06, 0.2, 0.1); c.fillStyle = Ink.mix(art.stone[0], art.soil[1], 0.4); c.fill(); }, 0.035, art.soilLine);
  }, 0.8, true);

  // plants on the verge: tall ones behind, small ones nearer; none where something of the road stands
  const smallOf = (cell, A) => { const h = Ink.hash(cell * 3 + 11); return h < 0.42 ? 'grass' : A.small[Math.floor(Ink.hash(cell * 17) * A.small.length)]; };
  function grow(ch, pts, mats, r0, r1) {
    let last = r0 === 40 ? -1e9 : Math.floor(pts[r0][0] / 1.55);                                 // that cell belongs to the piece before: else its plant would stand twice
    const busy = track.things.filter((t) => (/house|mailbox|sign|cow|boulder|skydrop|gate|fence|beam|grid|stumps|hook/.test(t.type) || PlantsArt.PLANTS.includes(t.type)) && t.x > ch.x0 - 5 && t.x < ch.x1 + 5).concat(Onlookers.places(track)), plat = track.chains.filter((c) => c.kind !== 'ground').map((c) => [Math.min(...c.pts.map((p) => p[0])), Math.max(...c.pts.map((p) => p[0]))]);
    const tree = (n, A) => { const k = A.trees[Math.floor(Ink.hash(n * 11) * A.trees.length)]; return k === 'den' && n % 5 ? A.trees[0] : k; }, caves = art.cave ? track.zones.filter((z) => z.type === 'dark') : [];      // a den is a rare sight
    for (let j = r0 === 40 ? 1 : r0 + 1; j < (r1 >= pts.length - 2 ? r1 + 1 : pts.length); j++) {
      const p = pts[j], q = pts[j - 1], cell = Math.floor(p[0] / 1.55); if (cell === last || ch.over) continue; last = cell;
      const slope = (p[1] - q[1]) / Math.max(0.01, p[0] - q[0]); if (mats[j] === 'bare' || mats[j] === 'wood' || Math.abs(slope) > 0.75) continue;
      if (pits.some((z) => p[0] > z.x0 - 1.2 && p[0] < z.x1 + 1.2) || waters.some((w) => p[0] > w.z.x0 && p[0] < w.z.x1) || plat.some((z) => p[0] > z[0] - 0.8 && p[0] < z[1] + 0.8) || hot.some((z) => p[0] > z.x0 - 1 && p[0] < z.x1 + 1)) continue;
      const h = Ink.hash(cell * 3 + 11), wood = N(cell * 0.21, 33), near = (d) => busy.some((t) => Math.abs(t.x - p[0]) < (t.room ? t.room + d * 0.6 : t.type === 'house' || t.type === 'den' || t.type === 'skydrop' ? d + 2.2 : d)), x = p[0] + (Ink.hash(cell + 77) - 0.5) * 0.9, y = p[1] + 0.08, v = Math.floor(Ink.hash(cell * 7) * 3), A = caves.some((z) => p[0] > z.x0 && p[0] < z.x1) ? art.cave : art, same = smallOf(cell, A) === smallOf(cell - 1, A);
      if (cell % 3 === 0 && h < 0.2 + wood * 0.6 && !near(1.6)) ch.plants.push({ tall: true, kind: tree(cell, A), x, y: y + 0.06, v, k: [0.72, 0.86, 1][v] });
      else if (h > 0.8 && A.life && cell % 4 === 1 && !near(2.4) && Math.abs(slope) < 0.25) ch.life.push({ kind: A.life[Math.floor(Ink.hash(cell * 23) * A.life.length)], x, y: y + 0.02, v: Math.floor(Ink.hash(cell * 29) * 6) });
      else if (h < 0.8 && !near(0.8) && Math.abs(slope) < 0.5 && !((art.bare || A !== art) && (h < 0.42 || same))) ch.plants.push({ kind: same ? 'grass' : smallOf(cell, A), x, y: y + 0.03, v, k: [0.86, 1, 1.14][v], a: Math.abs(slope) < 0.06 || PlantsArt.LIGHT[same ? 'grass' : smallOf(cell, A)] ? 0 : Math.atan(slope) * 0.8 });      // a lamp stands upright, also on a hill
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

  // Paints the road before it comes into the picture: up to `more` metres right of x1. One piece a call (returns true while it did something), or all of them, as far as
  // the memory allows (the rest follows during the drive); what lies far behind is given back
  const NEAR = 8;                         // m
  let turn = 0;
  function warm(x1, more, all) {
    sync(); let did = false; const full = Sprites.pixels > Sprites.room * 0.72;
    if (full) for (const k of chains) for (const c of k.chunks) if (c && c.warm && c.x1 < x1 - 48) { c.warm = 0; Sprites.forget('road|' + c.id + '|'); }
    if (all && art.water && art.water.salt) { saltPic(); for (let i = 0; i < 3; i++) floe(i); }
    if (full && all && more > 100) return false;
    if (full && !all) more = Math.min(more, NEAR);                // little room (a road on two floors): look less far ahead, else the pictures push each other out in turns
    if (full && !all && ++turn % 24 === 0) for (const k of chains) for (const c of k.chunks) if (c && c.grown && c.x1 > x1 && c.x0 < x1 + more) { for (const p of c.plants) if (p.x > x1 - 2 && p.x < x1 + more) PlantsArt.plant(p.kind, art, p.v, p.k); for (let j = 0; j < (c.warm || 0); j++) if (c.tiles[j][2] > x1 && c.tiles[j][0] < x1 + (c.closed ? Math.min(more, 14) : more)) picture(c, j, quality); }      // what is painted ahead is still wanted: not the first to go
    for (const k of chains) for (let i = 0; i < k.chunks.length; i++) {
      if (k.x0 ? k.x0[i] > x1 + more : k.src.pts[0][0] > x1 + more) break; const c = k.chunks[i];
      if (!c || !c.grown) { const n = c || (k.chunks[i] = build(k, i)); n.grown = true; for (const p of n.plants) PlantsArt.plant(p.kind, art, p.v, p.k); for (const p of n.items) if (p.bury) PlantsArt.bury(p.bury, art); else pebble(p.v); did = true; if (!all) return true; }
      const ch = k.chunks[i]; if (!ch.tiles || ch.x1 < x1 - 40) continue;
      for (let j = ch.warm || 0; j < ch.tiles.length; j++) { if (ch.closed && ch.tiles[j][0] > x1 + Math.min(more, 14)) break; ch.warm = j + 1; picture(ch, j, quality); did = true; if (!all) return true; if (more > 100 && Sprites.pixels > Sprites.room * 0.72) return true; }
    }
    return did;
  }
  const cold = () => { turn = 0; for (const k of chains) for (const c of k.chunks) if (c) { c.warm = 0; c.grown = false; } };      // the pictures were given back
  // the lowest point of the road in the picture: below it nothing far away is seen
  function floor(v) { let y = 1e9; for (const c of v.chunks) if (!c.platform) y = Math.min(y, c.y0); return y - 0.4; }

  // o: { t, quality 0..2, wind (a breath, 0.5 to 1.5), gale(x): the storm at a place, -1 to 1 (render/weather.js) }
  function drawBack(ctx, v, o) {
    const shines = o.night > 0.03 ? (p) => { if (!PlantsArt.LIGHT[p.kind]) return false; if (!o.lit || o.lit(p) < 0.98) Sprites.at(ctx, PlantsArt.plant(p.kind, art, p.v, p.k), p.x, p.y, p.a || 0, p.k); return true; } : () => false;      // what glows in the dark is painted after the darkness, not twice, and stands still
    const list = v.chunks, q = o.quality, gale = o.gale || (() => 0);
    const lip = Ink.mix(art.lip, art.haze, 0.2), T = o.t;
    for (const z of pits) { if (z.x1 < v.x0 || z.x0 > v.x1) continue; const y = z.y1 + 1.15; ctx.beginPath(); ctx.moveTo(z.x0 - 0.5, z.y0 - 4); ctx.lineTo(z.x0 - 0.5, y); for (let x = z.x0; x < z.x1; x += 0.9) ctx.lineTo(x, y - Math.sin((x - z.x0) / (z.x1 - z.x0) * Math.PI) * 1.1 - N(x * 1.3, 2) * 0.8); ctx.lineTo(z.x1 + 0.5, y); ctx.lineTo(z.x1 + 0.5, z.y0 - 4); ctx.closePath(); ctx.fillStyle = Ink.mix(art.soil[1], art.haze, 0.42); ctx.fill(); Ink.stroke(ctx, Ink.mix(art.lip, art.haze, 0.45), 0.16); }
    for (const c of list) for (const p of c.plants) if (p.tall && p.x > v.x0 - 2.5 && p.x < v.x1 + 2.5 && !shines(p)) if (q && Math.abs(gale(p.x)) > 0.12) Sprites.at(ctx, PlantsArt.plant(p.kind, art, p.v, p.k), p.x, p.y, 0, p.k, -gale(p.x) * (0.1 + 0.025 * Math.sin(T * 7 + p.x))); else Sprites.breathe(ctx, PlantsArt.plant(p.kind, art, p.v, p.k), p.x, p.y, p.k, q ? Math.sin(T * 1.1 + p.x * 0.7) * 0.014 * o.wind : 0);
    const E = land(list); if (E.length) { ctx.beginPath(); for (const c of E) for (let j = 0; j < c.pts.length; j++) ctx.lineTo(c.pts[j][0], c.up[j]); for (let i = E.length - 1; i >= 0; i--) for (let c = E[i], j = c.pts.length - 1; j >= 0; j--) ctx.lineTo(c.pts[j][0], c.pts[j][1] - 0.4); ctx.closePath(); ctx.fillStyle = lip; ctx.fill(); }
    Blocks.legs(ctx, v, track, art); Blocks.behind(ctx, v, track, art, T); Blocks.posts(ctx, v, track);
    for (const c of list) for (const p of c.plants) if (!p.tall && p.x > v.x0 - 1.5 && p.x < v.x1 + 1.5 && (q || p.kind !== 'grass') && !shines(p)) { const pic = PlantsArt.plant(p.kind, art, p.v, p.k), w = q ? Math.sin(T * 1.7 + p.x * 1.3) * o.wind : 0, g = q && soft[p.kind] ? gale(p.x) : 0; if (Math.abs(g) > 0.08) Sprites.at(ctx, pic, p.x, p.y, p.a, p.k, -g * (0.85 + 0.16 * Math.sin(T * 13 + p.x * 3))); else if (p.kind === 'bush') Sprites.breathe(ctx, pic, p.x, p.y, p.k, w * 0.02); else Sprites.at(ctx, pic, p.x, p.y, p.a, p.k, p.kind === 'grass' || p.kind === 'flowers' ? w * 0.1 : 0); }
  }
  // the small ones who live here: they stand on the verge and mind the machine
  function drawLife(ctx, v, o, carX) { if (!o.quality) return; for (const c of v.chunks) for (const p of c.life) if (p.x > v.x0 - 1 && p.x < v.x1 + 1) PlantsArt.critter(ctx, p.kind, p.x, p.y, o.t, Utils.clamp((6.5 - Math.abs(p.x - carX)) / 3.5, 0, 1), p.v, o.gale ? o.gale(p.x) : 0.2); }
  const soft = { grass: 1, flowers: 1, heather: 1, fern: 1 };
  const land = (list) => list.filter((c) => !c.platform);
  function coat(ctx, c, q) {
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; if (c.closed) Blocks.body(ctx, c, art); if (c.deck) Blocks.boards(ctx, c);
    for (const m of c.coats) {
      if (c.closed && m.name === 'rock' && (art.block === 'roots' || art.block === 'ice')) continue;
      const slime = m.look.kind === 'slime'; if (slime) { ctx.lineCap = 'round'; ctx.strokeStyle = m.look.deep; ctx.lineWidth = 0.17; ctx.stroke(m.det); ctx.strokeStyle = m.look.top; ctx.lineWidth = 0.09; ctx.stroke(m.det); ctx.lineCap = 'butt'; }
      ctx.fillStyle = m.look.top; ctx.fill(m.band); ctx.strokeStyle = m.look.deep; ctx.lineWidth = 0.05; ctx.stroke(m.low);
      if (m.look.kind === 'wet') { ctx.save(); ctx.clip(m.band); ctx.lineCap = 'square'; ctx.strokeStyle = Ink.dark(m.look.deep, 0.1); ctx.lineWidth = 0.62; ctx.globalAlpha = 0.55; ctx.stroke(m.low); ctx.globalAlpha = 0.45; ctx.strokeStyle = Ink.mix('#c9a58c', art.haze, 0.55); ctx.lineWidth = 0.34; ctx.stroke(m.edge); ctx.globalAlpha = 0.75; ctx.fillStyle = Ink.mix('#ffffff', art.haze, 0.4); ctx.fill(m.wet); ctx.restore(); }
      if (slime) { ctx.save(); ctx.clip(m.band); ctx.globalAlpha = 0.5; ctx.strokeStyle = m.look.deep; ctx.lineWidth = 0.34; ctx.stroke(m.low); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#e9dcf4'; ctx.lineWidth = 0.3; ctx.stroke(m.edge); ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fill(m.wet); ctx.fillStyle = '#e9ffe2'; ctx.fill(m.hair); ctx.strokeStyle = m.look.deep; ctx.lineWidth = 0.028; ctx.stroke(m.hair); ctx.restore(); }
      else if (q) { ctx.lineWidth = 0.04; ctx.lineCap = 'round'; ctx.strokeStyle = m.look.deep; ctx.stroke(m.det); ctx.strokeStyle = m.look.edge; ctx.stroke(m.lit); ctx.lineCap = 'butt'; }
      ctx.strokeStyle = m.look.edge; ctx.lineWidth = 0.075; ctx.stroke(m.edge);
    }
    if (c.closed && art.block === 'ice') { ctx.strokeStyle = '#e9fbff'; ctx.lineWidth = 0.2; ctx.stroke(c.top); }
    if (c.coats.length !== 1 || c.coats[0].look.kind !== 'blades') { ctx.strokeStyle = LINE; ctx.lineWidth = 0.055; ctx.stroke(c.top); } else { ctx.strokeStyle = Ink.dark(c.coats[0].look.deep, 0.45); ctx.lineWidth = 0.05; ctx.stroke(c.top); }
    for (const m of c.coats) { if (m.look.kind === 'blades' || m.look.kind === 'wet') { ctx.fillStyle = m.look.top; ctx.fill(m.hair); if (m.look.kind === 'wet') { ctx.strokeStyle = m.look.edge; ctx.lineWidth = 0.03; ctx.stroke(m.hair); } } if (m.goo) { ctx.fillStyle = 'rgba(206,92,228,.62)'; ctx.fill(m.goo); } }
  }
  let quality = 2;
  const picture = (c, i, q) => Sprites.get('road|' + c.id + '|' + i + (q ? '' : 'l'), c.tiles[i], (x) => coat(x, c, q));
  const tile = (ctx, c, i, q) => { quality = q; Sprites.put(ctx, picture(c, i, q)); };
  function drawRoad(ctx, v, o) {
    const q = o.quality, E = land(v.chunks), low = v.y0 - 1, over = E.some((c) => c.over);
    // the soil: three bands over the whole picture
    if (E.length) {
      const path = (top, bottom) => { ctx.beginPath(); for (const c of E) for (let j = 0; j < c.pts.length; j++) ctx.lineTo(c.pts[j][0], top ? c[top][j] : c.pts[j][1]); if (bottom) for (let i = E.length - 1; i >= 0; i--) for (let c = E[i], j = c.pts.length - 1; j >= 0; j--) ctx.lineTo(c.pts[j][0], c[bottom][j] - 0.1); else { const l = E[E.length - 1].pts; ctx.lineTo(l[l.length - 1][0], Math.min(low, l[l.length - 1][1] - 40)); ctx.lineTo(E[0].pts[0][0], Math.min(low, E[0].pts[0][1] - 40)); } ctx.closePath(); };
      if (over) { path(null); ctx.fillStyle = art.soil[0]; ctx.fill(); ctx.save(); ctx.clip(); } else { path(null, 'd1'); ctx.fillStyle = art.soil[0]; ctx.fill(); }
      path('d1', over ? null : 'd2'); ctx.fillStyle = art.soil[1]; ctx.fill(); path('d2'); ctx.fillStyle = art.soil[2]; ctx.fill();
      if (art.strata) strata(ctx, v, E);
      if (over) ctx.restore();
    }
    for (const c of v.chunks) {
      if (c.ring) { Blocks.loop(ctx, c, o); continue; } if (c.roof) { ctx.fillStyle = Blocks.dark(art); ctx.fill(c.body); }
      for (const p of c.items) if (p.y > v.y0 - 0.5 && p.x > v.x0 - 0.5 && p.x < v.x1 + 0.5) Sprites.at(ctx, p.bury ? PlantsArt.bury(p.bury, art) : pebble(p.v), p.x, p.y, p.a, p.k);
      for (let i = 0; i < c.tiles.length; i++) { const t = c.tiles[i]; if (t[2] < v.x0 || t[0] > v.x1 || t[3] < v.y0 || t[1] > v.y1) continue; tile(ctx, c, i, q); }
    }
  }
  // level layers in the rock: bands at fixed heights, cut by the road above them
  function strata(ctx, v, E) {
    ctx.beginPath();
    for (let y = Math.ceil(v.y0 / 2.3) * 2.3; y < v.y1; y += 2.3) {
      const k = Math.round(y / 2.3), h = 0.5 + Ink.hash(k * 3) * 0.6, top = (p) => Math.min(p[1] - 0.45, y + N(p[0] * 0.22, k & 7) * 0.55), low = (p) => Math.min(p[1] - 0.45, y - h + N(p[0] * 0.3, (k + 3) & 7) * 0.45); let first = true;
      for (const c of E) for (let j = 0; j < c.pts.length; j += 2) { ctx[first ? 'moveTo' : 'lineTo'](c.pts[j][0], top(c.pts[j])); first = false; }
      for (let i = E.length - 1; i >= 0; i--) for (let c = E[i], j = (c.pts.length - 1) & ~1; j >= 0; j -= 2) ctx.lineTo(c.pts[j][0], low(c.pts[j])); ctx.closePath();
    }
    ctx.fillStyle = art.strata; ctx.fill();
  }
  // what covers the wheels: soft ground they sink into (its picture once more over them), water, bubbles in the mud
  function drawFront(ctx, v, o, carX) {
    for (const c of v.chunks) if (c.soft && c.x1 > carX - 3 && c.x0 < carX + 3) for (let i = 0; i < c.tiles.length; i++) { const t = c.tiles[i]; if (t[2] > carX - 2.4 && t[0] < carX + 2.4 && t[1] < v.y1 && t[3] > v.y0 && c.coats.some((m) => m.x1 > t[0] && m.x0 < t[2] && /mud|bog|snow|sand|dust/.test(m.name))) tile(ctx, c, i, o.quality); }
    if (o.quality) for (let i = Math.floor(v.x0 / 2.7); i < v.x1 / 2.7; i++) { const x = (i + Ink.hash(i) * 0.8) * 2.7; const M = Track.matAt(track, x); if (M !== 'mud' && M !== 'bog') continue; const q = (o.t * 0.5 + Ink.hash(i * 7)) % 1; if (q > 0.7) continue; const y = Track.heightAt(track, x) - 0.02, r = 0.04 + q * 0.12; Ink.circle(ctx, x, y, r); Ink.ink(ctx, SURFACE_LOOK[M].top, 0.03, SURFACE_LOOK[M].deep); ctx.beginPath(); ctx.arc(x, y, r * 0.62, 1.8, 2.9); Ink.stroke(ctx, '#e6cba6', 0.025); }
    for (const w of waters) {
      const z = w.z; if (z.x1 < v.x0 || z.x0 > v.x1) continue;
      const Q = art.water || WATER_LOOK; ctx.fillStyle = Q.front; ctx.fill(body(w)); ctx.beginPath(); let on = false;
      for (let x = Math.max(z.x0, v.x0 - 1); x <= Math.min(z.x1, v.x1 + 1); x += 0.4) { if (Track.heightAt(track, x) > z.y1) { on = false; continue; } const y = z.y1 + Math.sin(x * 2.1 + o.t * 2.4) * 0.03; ctx[on ? 'lineTo' : 'moveTo'](x, y); on = true; }
      Ink.stroke(ctx, Q.edge, 0.06); if (Q.salt) crust(ctx, v, o, w);
    }
  }
  const body = (w) => { if (!w.path) { const z = w.z, p = w.path = new Path2D(); p.moveTo(z.x1, z.y1 + 0.02); p.lineTo(z.x0, z.y1 + 0.02); for (let x = z.x0; x <= z.x1 + 0.01; x += 0.5) p.lineTo(x, Math.min(z.y1, Track.heightAt(track, x))); p.closePath(); } return w.path; };
  // the water behind the machine: no hills of the distance are seen through a river
  function drawWater(ctx, v) {
    for (const w of waters) { const z = w.z; if (w.ice || z.x1 < v.x0 || z.x0 > v.x1) continue; const Q = art.water || WATER_LOOK; if (!w.deep) { w.deep = 0.4; for (let x = z.x0; x < z.x1; x += 1) w.deep = Math.max(w.deep, z.y1 - Track.heightAt(track, x)); } const g = ctx.createLinearGradient(0, z.y1, 0, z.y1 - w.deep); g.addColorStop(0, Q.back[0]); g.addColorStop(1, Q.back[1]); ctx.fillStyle = g; ctx.fill(body(w)); }
  }
  // salt: a white crust with crystals on both banks, small floes of it on the water
  function crust(ctx, v, o, w) {
    const z = w.z, shore = (dir) => { let x = dir > 0 ? z.x0 : z.x1; while (x > z.x0 - 1 && x < z.x1 + 1 && Track.heightAt(track, x) > z.y1) x += dir * 0.1; return x; }; if (w.a === undefined) { w.a = shore(1); w.b = shore(-1); }
    for (const [x0, s] of [[w.a, -1], [w.b, 1]]) { if (x0 < v.x0 - 3 || x0 > v.x1 + 3) continue; const k = Track.slopeAt(track, x0); ctx.save(); ctx.translate(x0, Track.heightAt(track, x0)); ctx.rotate(k); ctx.scale(s, 1); Sprites.put(ctx, saltPic()); ctx.restore(); }
    for (let i = Math.ceil((Math.max(w.a + 1.4, v.x0 - 1)) / 2.3); i * 2.3 < Math.min(w.b - 1.2, v.x1 + 1); i++) { const x = i * 2.3 + Math.sin(o.t * 0.5 + i) * 0.16, y = z.y1 + Math.sin(x * 2.1 + o.t * 2.4) * 0.03, l = Math.floor(Ink.hash(i * 7) * 3); ctx.save(); ctx.translate(x, y + 0.01); Sprites.put(ctx, floe(l)); ctx.restore(); }
  }
  const floe = (n) => Sprites.get('floe' + n, [-0.5, -0.1, 0.5, 0.1], (c) => { Ink.oval(c, 0, 0, 0.18 + n * 0.1, 0.055); Ink.ink(c, '#fff4ef', 0.025, '#c98a92'); });
  const saltPic = () => Sprites.get('salt', [-0.8, -0.2, 2.1, 0.7], (c) => {
    Ink.blob(c, [[-0.7, -0.05], [-0.3, 0.1], [0.5, 0.13], [1.3, 0.09], [1.95, 0], [1.3, -0.12], [0.2, -0.13]]); Ink.ink(c, '#fff8f4', 0.04, '#c9a0a4');
    for (const [x, h, a] of [[0.05, 0.42, -0.25], [0.28, 0.56, 0.08], [0.5, 0.34, 0.35], [1.1, 0.26, 0.1]]) { c.save(); c.translate(x, 0.04); c.rotate(-a); Ink.poly(c, [[-0.09, 0], [-0.1, h * 0.7], [0, h], [0.1, h * 0.66], [0.08, 0]]); Ink.ink(c, '#ffffff', 0.04, '#a86a74'); Ink.poly(c, [[0.01, 0.03], [0.01, h * 0.86], [0.075, h * 0.62], [0.06, 0.03]]); c.fillStyle = '#ffd6d2'; c.fill(); c.restore(); }
  });
  return { reset, warm, cold, floor, see(v) { sync(); v.chunks = [...visible(v.x0 - 2, v.x1 + 2, v.y0, v.y1)]; }, drawBack, drawWater, drawLife, drawRoad, drawFront, get art() { return art; } };
})();

// The solid blocks one drives under and over. art.block: 'roots' | 'rock' | 'ice' | 'basalt'. Drawn into the pictures of Ground, except what is behind.
const Blocks = (() => {
  const { LINE } = Ink, N = Ink.noise;
  function body(ctx, c, art) {
    const x0 = c.x0, x1 = c.x1, y0 = c.y0, y1 = c.y1, base = art.block === 'roots' ? art.trunk : art.block === 'ice' ? '#a9dcf2' : Ink.light(art.soil[1], 0.06);
    ctx.save(); ctx.clip(c.body); ctx.fillStyle = base; ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
    if (art.block === 'roots') {                                         // thick roots wound along each other
      ctx.fillStyle = Ink.dark(base, 0.3); ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
      for (let i = 0; i < 6; i++) { const y = y0 + 0.16 + (y1 - y0 - 0.3) * ((i * 0.41) % 1), w = 0.36 + Ink.hash(i * 5) * 0.32, p = []; for (let x = x0 - 0.8; x <= x1 + 0.8; x += 0.8) p.push([x, y + Math.sin(x * (0.7 + Ink.hash(i) * 0.5) + i * 2) * 0.3]); Ink.tube(ctx, p, w, i % 2 ? Ink.light(base, 0.13) : base, Ink.dark(base, 0.6), 0.05); Ink.curve(ctx, p.map((q) => [q[0], q[1] + w * 0.22])); Ink.stroke(ctx, Ink.light(base, 0.3), 0.045); }
    } else if (art.block === 'ice') {
      for (let i = 0; i < (x1 - x0) / 1.3; i++) { const x = x0 + i * 1.3 + Ink.hash(i) * 0.8; Ink.poly(ctx, [[x, y1], [x + 0.35, y1], [x - 0.5, y0], [x - 0.9, y0]]); ctx.fillStyle = i % 2 ? 'rgba(236,252,255,.5)' : 'rgba(92,158,210,.3)'; ctx.fill(); }
      ctx.fillStyle = 'rgba(70,120,190,.28)'; ctx.fillRect(x0, y0, x1 - x0, 0.5);
    } else if (art.block === 'basalt') {                                  // six-sided columns side by side
      for (let i = Math.floor(x0 / 0.55); i * 0.55 < x1; i++) { const x = i * 0.55, h = Ink.hash(i * 7), col = Ink.mix(base, i & 1 ? art.stone[0] : art.soil[2], 0.2 + h * 0.3); ctx.fillStyle = col; ctx.fillRect(x, y0 - 1, 0.56, y1 - y0 + 2); ctx.fillStyle = Ink.light(col, 0.13); ctx.fillRect(x + 0.03, y0 - 1, 0.12, y1 - y0 + 2); ctx.fillStyle = Ink.dark(col, 0.42); ctx.fillRect(x, y0 - 1, 0.035, y1 - y0 + 2); for (let y = y0 + h * 0.9; y < y1; y += 0.8 + h * 0.6) ctx.fillRect(x, y, 0.56, 0.035); }
    } else {
      for (let y = Math.floor(y0 / 0.62) * 0.62, i = Math.round(y / 0.62); y < y1; y += 0.62, i++) { ctx.beginPath(); for (let x = x0 - 0.5; x <= x1 + 0.5; x += 0.7) ctx.lineTo(x, y + N(x * 0.6, i & 15) * 0.2); for (let x = x1 + 0.5; x >= x0 - 0.5; x -= 0.7) ctx.lineTo(x, y + 0.3 + N(x * 0.5, (i + 5) & 15) * 0.2); ctx.fillStyle = Ink.mix(base, i & 1 ? art.stone[0] : art.soil[2], 0.4); ctx.fill(); }
    }
    ctx.restore();
  }
  // the hollow under a block: darker than the day, lighter than the machine's outline; beams, lamps, hanging things
  function behind(ctx, v, track, art, t) {
    for (const c of track.chains) {
      if (c.kind !== 'platform' || c.open) continue; const p = c.pts;
      if (c.way !== undefined) {                                         // the block under the high way of a fork is as long as the way: no room behind it, only props every few metres
        const top = [p[0]]; for (let i = 1; i < p.length && p[i][0] >= top[top.length - 1][0] - 0.01; i++) top.push(p[i]); const a = top[0][0], b = top[top.length - 1][0]; if (a > v.x1 + 2 || b < v.x0 - 2) continue; const n = Math.max(1, Math.round((b - a) / 4.5)); ctx.beginPath();
        for (let i = 0; i <= n; i++) { const x = a + 0.7 + (b - a - 1.4) * i / n, j = Math.max(1, top.findIndex((q) => q[0] >= x)), y = Math.min(top[j - 1][1], top[j][1]), g = Track.heightAt(track, x); if (y - g > 1.6) { ctx.moveTo(x, y - 0.3); ctx.lineTo(x, g - 0.1); } }
        const col = art.block === 'ice' ? '#7fb2e0' : '#8a5a3c'; Ink.stroke(ctx, Ink.dark(col, 0.55), 0.26); Ink.stroke(ctx, Ink.mix(col, art.haze, 0.15), 0.16); continue;
      } if (p[1][0] > v.x1 + 5 || p[2][0] < v.x0 - 5 || p.length < 7) continue;
      const a = p[1][0], b = p[2][0], roof = p[4][1], floor = Track.heightAt(track, (a + b) / 2), h = roof - floor; if (h > 5 || h < 0.3) continue;
      if (art.block === 'roots' && b - a > 5) { const x = (a + b) / 2; Sprites.at(ctx, PlantsArt.plant('stumpHouse', art, Math.round(a) % 3), x, p[1][1] - 0.15, 0, 1); }
      ctx.beginPath(); ctx.moveTo(a + 0.12, Track.heightAt(track, a) - 0.2); ctx.lineTo(a + 0.12, roof + 0.4); ctx.lineTo(b - 0.12, roof + 0.4); ctx.lineTo(b - 0.12, Track.heightAt(track, b) - 0.2); ctx.closePath(); ctx.fillStyle = Ink.mix(art.soil[1], art.block === 'ice' ? '#2f5f9e' : LINE, art.block === 'basalt' ? 0.25 : 0.42); ctx.fill();
      const n = Math.max(2, Math.round((b - a) / 3)), w = (b - a - 0.6) / n;
      if (art.block === 'rock' || art.block === 'basalt') { ctx.beginPath(); for (let i = 0; i <= n; i++) { const x = a + 0.3 + i * w; ctx.moveTo(x, floor - 0.1); ctx.lineTo(x, roof + 0.2); } Ink.stroke(ctx, Ink.dark('#8a5a3c', 0.55), 0.24); Ink.stroke(ctx, '#8a5a3c', 0.15); }
      for (let i = 0; i < n; i++) {                                       // one light between two beams
        const x = a + 0.3 + (i + 0.5) * w, y = roof - 0.12 + (art.block === 'roots' ? -h * 0.35 : 0), c2 = art.block === 'roots' ? '#9ff0d0' : art.block === 'ice' ? '#d9f6ff' : '#ffd873'; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 0.8 + Math.sin(t * 2 + i) * 0.15; Sprites.put(ctx, Sprites.get('glow' + c2, [-1.1, -1.1, 1.1, 1.1], (q) => { const g = q.createRadialGradient(0, 0, 0, 0, 0, 1.1); g.addColorStop(0, Ink.alpha(c2, 0.55)); g.addColorStop(0.4, Ink.alpha(c2, 0.2)); g.addColorStop(1, Ink.alpha(c2, 0)); q.fillStyle = g; q.fillRect(-1.1, -1.1, 2.2, 2.2); }, 0.3)); ctx.restore();
        if (art.block === 'roots') { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 0.1, y - 0.14, x + 0.02, y - 0.28); Ink.stroke(ctx, '#d9c7b0', 0.04); ctx.beginPath(); ctx.arc(x, y - 0.02, 0.13, 0, Math.PI); ctx.closePath(); Ink.ink(ctx, c2, 0); } else { Ink.oval(ctx, x, y, 0.07, 0.09); Ink.ink(ctx, c2, 0.03); }
      }
    }
  }
  const dark = (art) => Ink.mix(art.soil[2], LINE, 0.25);
  // a wooden deck that carries only from above: boards on two beams, its posts stand behind the road (posts)
  function boards(ctx, c) {
    const P = c.pts, n = P.length - 1; ctx.lineCap = 'butt'; ctx.beginPath(); P.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1] - 0.2)); ctx.strokeStyle = LINE; ctx.lineWidth = 0.2; ctx.stroke(); ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 0.1; ctx.stroke();
    for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1]; ctx.beginPath(); ctx.moveTo(b[0], b[1] - 0.02); ctx.lineTo(b[0], b[1] - 0.2); ctx.strokeStyle = '#7c4c2c'; ctx.lineWidth = 0.04; ctx.stroke(); }
  }
  function posts(ctx, v, track) {
    for (const c of track.chains) if (c.open && !c.gate && c.kind === 'platform' && c.pts[0][0] < v.x1 + 2 && c.pts[c.pts.length - 1][0] > v.x0 - 2) {
      const P = c.pts, a = P[0][0], b = P[P.length - 1][0], n = Math.max(1, Math.round((b - a) / 3.4)); ctx.beginPath();
      for (let i = 0; i <= n; i++) { const x = a + 0.15 + (b - a - 0.3) * i / n, j = Math.max(1, P.findIndex((p) => p[0] >= x)), k = (x - P[j - 1][0]) / Math.max(0.01, P[j][0] - P[j - 1][0]), y = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * k, g = Track.heightAt(track, x); if (y - g > 0.4) { ctx.moveTo(x, y - 0.1); ctx.lineTo(x, g - 0.1); if (i < n && y - g > 1) { ctx.moveTo(x, y - 0.3); ctx.lineTo(x + 0.6, y - 0.12); } } }
      Ink.stroke(ctx, LINE, 0.24); Ink.stroke(ctx, '#a86a3c', 0.14);
    }
  }
  // A loop of steel: two feet that carry it and lamps that run round it the way one drives. The half that lets the machine pass (o.solid: which chains are solid now) is paler
  function legs(ctx, v, track, art) {
    for (const c of track.chains) { const g = c.gate; if (!g || g.side || g.x + g.r < v.x0 - 1 || g.x - g.r > v.x1 + 1) continue; ctx.beginPath(); for (const s of [-1, 1]) for (const q of [0.35, -0.25]) { const x = g.x + s * Math.cos(q) * g.r, y = g.y + Math.sin(q) * g.r, f = g.x + s * (g.r + 1.1); ctx.moveTo(x, y); ctx.lineTo(f, Track.heightAt(track, f) - 0.1); } ctx.moveTo(g.x - 0.5, g.y + g.r); ctx.lineTo(g.x, g.y + g.r + 0.9); ctx.lineTo(g.x + 0.5, g.y + g.r); Ink.stroke(ctx, Ink.mix(LINE, art.haze, 0.25), 0.2); Ink.stroke(ctx, Ink.mix('#8f7f9c', art.haze, 0.3), 0.1); Ink.star(ctx, g.x, g.y + g.r + 0.95, 0.3); Ink.ink(ctx, '#ffd23f', 0.05); }
  }
  function loop(ctx, c, o) {
    const g = c.gate, on = !o.solid || o.solid(c); ctx.lineCap = 'butt'; ctx.lineWidth = 0.36; ctx.strokeStyle = on ? LINE : '#6a5c78'; ctx.stroke(c.top); ctx.lineWidth = 0.24; ctx.strokeStyle = on ? '#d9694c' : '#a98f9c'; ctx.stroke(c.top); ctx.lineWidth = 0.06; ctx.strokeStyle = on ? '#ffc7a0' : '#cbb9c4'; ctx.stroke(c.top);
    const n = 9, r = g.r + 0.02; for (let i = 0; i < n; i++) { const q = -Math.PI / 2 + (g.side ? Math.PI : 0) + (i + 0.5) / n * Math.PI, lit = ((i + (g.side ? n : 0)) / 18 - o.t * 0.55 % 1 + 2) % 1 > 0.72, x = g.x + Math.cos(q) * r, y = g.y + Math.sin(q) * r; if (lit) { Ink.circle(ctx, x, y, 0.26); ctx.fillStyle = 'rgba(255,220,110,.4)'; ctx.fill(); } Ink.circle(ctx, x, y, 0.075); ctx.fillStyle = lit ? '#fff2b0' : '#7c4a4e'; ctx.fill(); }
  }
  return { body, behind, dark, boards, posts, legs, loop };
})();
