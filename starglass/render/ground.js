'use strict';

// Starglass — the ground of the map in chunks: the painter's pixels (render/paint.js), small plants and stones, bridges, and the trees and
// rocks that stand on it, all painted once in slices (Ground.work) and kept. Until a chunk is ready the small overview shows through.
// Nothing here is placed by a tile: plants and trees stand on turned, jittered lattices of their own. Used by render/mapview.js.
//   Ground.open(build, l, things) · Ground.draw(ctx, view) · Ground.work(ms) → busy · Ground.over(ctx, x0, y0, x1, y1, footY): the
//   trees in front of a moving thing · Ground.release()
// Ground that hangs on the sky (build.phase, set by World.turn): the chunks it touches are kept in each kind they were seen in. When the
// phase changes the old picture stays until every chunk in sight is painted anew; then one soft mask over all of them lets the ice grow
// from the banks, or the water open from the middle, in FREEZE_MS.
// The same passes the picture on when a link has changed the ground for good (MapBuild.change, sim/links.js): the state on the screen is
// phase + '~' + the number of changes, each state keeps its own build, plants and overview. The lower layer is planted by render/paintbelow.js.
const Ground = (() => {
  let build = null, layer = 0, things = [], chunks = new Map(), queue = [], job = null, small = null, scale = 1, plants = null, sprites = new Map(), tick = 0, nx = 0, ny = 0;
  let shown = '', fade = null, vary = new Set(), touched = [], kinds = {};     // the state on the screen, the change under way, chunks a phase or the nth change paints anew, builds, plants and overviews by state
  const stats = { chunks: 0, ms: 0, worst: 0, slice: 0 };
  const G2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---- what stands where ----
  let soil = null;                               // the ground plants stand on: that of the state being painted, without the ice of a phase
  function matAt(x, y) { const f = soil.fine, i = Math.floor(x * MapBuild.FINE), j = Math.floor(y * MapBuild.FINE); return i < 0 || j < 0 || i >= f.w || j >= f.h ? -1 : f.mat[j * f.w + i]; }
  function toneAt(x, y) { const f = soil.fine, i = Math.max(0, Math.min(f.w - 1, Math.floor(x * MapBuild.FINE))), j = Math.max(0, Math.min(f.h - 1, Math.floor(y * MapBuild.FINE))); return f.tone[j * f.w + i] / 255; }

  // the points of a lattice turned by `turn`, jittered, over the map: f(x, y, r1, r2, r3) in tiles
  function scatter(step, turn, salt, f) {
    const { w, h } = build, c = Math.cos(turn), s = Math.sin(turn), R = Math.ceil(Math.hypot(w, h) / step) + 1;
    for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) {
      const u = (i + 0.5 * (j & 1) + hash2(i, j, salt) * 0.86) * step, v = (j + hash2(i, j, salt + 1) * 0.86) * step * 0.88, x = w / 2 + u * c - v * s, y = h / 2 + u * s + v * c;
      if (x < -0.5 || y < -0.5 || x > w + 0.5 || y > h + 1.2) continue;
      f(x, y, hash2(i, j, salt + 2), hash2(i, j, salt + 3), hash2(i, j, salt + 4));
    }
  }

  function plant() {
    const list = [], L = soil, roads = L.roads, near = new Uint8Array(build.w * build.h);
    for (const r of roads) for (let i = 0; i < r.pts.length; i += 3) for (let a = 0; a < 6; a++) { const x = Math.floor(r.pts[i] + Math.cos(a * 1.05) * 0.75), y = Math.floor(r.pts[i + 1] + Math.sin(a * 1.05) * 0.75); if (x >= 0 && y >= 0 && x < build.w && y < build.h) near[y * build.w + x] = 1; }
    // a thing keeps the place it is drawn on, and a little in front, free
    const boxes = things.map((o) => { const s = OBJECTS[o.t].size; return [o.x + 0.5 - s[0] / 2 - 0.2, o.y + 0.9 - s[1] * 0.8, o.x + 0.5 + s[0] / 2 + 0.2, o.y + 1.5]; });
    const free = (x, y) => { for (const b of boxes) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return false; return true; };
    const onRoad = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i >= 0 && j >= 0 && i < build.w && j < build.h && near[j * build.w + i]; };
    const add = (kind, x, y, r, s, flip) => list.push({ kind, v: Math.floor(r * 1e4) % SceneryArt.KINDS[kind][0], x: x * TILE, y: y * TILE, s, flip });
    const wall = (x, y) => { const m = matAt(x, y); return m === T_THICKET || m === -1; };
    if (layer) PaintBelow.plant({ scatter, matAt, toneAt, free, onRoad, add, w: build.w, h: build.h });
    else {
    scatter(0.66, 0.31, 501, (x, y, a, b, c) => {
      const inX = Math.max(0.05, Math.min(build.w - 0.05, x)), inY = Math.max(0.05, Math.min(build.h - 0.05, y)), m = matAt(inX, inY);
      if (m !== T_THICKET || !free(x, y) || onRoad(x, y)) return;
      const so = toneAt(inX, inY), edge = !(wall(x - 0.6, y) && wall(x + 0.6, y) && wall(x, y - 0.6) && wall(x, y + 0.6));
      const grove = Paint.noise(x * 7, y * 7), kind = so > 0.35 + a * 0.5 ? (b < 0.62 ? 'dead' : 'spruce') : edge && b < 0.24 ? 'young' : grove > 0.34 && b < 0.72 ? 'larch' : grove < -0.42 && b < 0.6 ? 'birch' : 'spruce';
      add(kind, x, y, c, (edge ? 0.72 : 0.86) + a * 0.34, b * 97 % 1 < 0.5);
    });
    scatter(1.5, 0.52, 601, (x, y, a, b, c) => {
      const m = matAt(x, y); if (m === -1 || m === T_THICKET || !free(x, y) || onRoad(x, y)) return;
      const so = toneAt(x, y), clump = Paint.noise(x * 9 + 100, y * 9), flip = c < 0.5;
      if (m === T_WOOD && a < 0.62) add(so > 0.4 ? 'dead' : b < 0.3 ? 'spruce' : b < 0.55 ? 'young' : b < 0.7 ? 'birch' : b < 0.86 ? 'larch' : 'bush', x, y, c, 0.66 + b * 0.3, flip);
      else if (m === T_SNOW && clump > 0.2 && a < 0.42) add(b < 0.34 ? 'young' : b < 0.6 ? 'bush' : b < 0.82 ? 'rock' : so > 0.3 ? 'dead' : 'birch', x, y, c, 0.6 + b * 0.35, flip);
      else if (m === T_HEATH && a < 0.2) add(b < 0.5 ? 'bush' : b < 0.8 ? 'rock' : 'birch', x, y, c, 0.7 + b * 0.3, flip);
      else if (m === T_GRAVEL && a < 0.3) add(b < 0.75 ? 'rock' : so > 0.3 ? 'dead' : 'stump', x, y, c, 0.6 + b * 0.4, flip);
      else if (m === T_BOG && a < 0.24) add(b < 0.5 ? 'dead' : 'bush', x, y, c, 0.6 + b * 0.3, flip);
    });
    // stones that fell from the mountains, along their feet
    scatter(0.8, 0.77, 701, (x, y, a, b, c) => { const m = matAt(x, y); if (m === T_MOUNTAIN || m === T_WATER || m === T_ICE || m === T_THICKET || m === -1 || a > 0.4 || !free(x, y) || onRoad(x, y)) return; if (matAt(x, y - 0.7) === T_MOUNTAIN || matAt(x - 0.7, y) === T_MOUNTAIN || matAt(x + 0.7, y) === T_MOUNTAIN) add('rock', x, y, c, 0.45 + b * 0.75, b < 0.5); });
    }
    list.sort((p, q) => p.y - q.y);
    // buckets by chunk, for painting and for what stands in front of a hero
    const cells = new Map();
    list.forEach((p, i) => {
      const k = SceneryArt.KINDS[p.kind]; p.x0 = p.x - k[1] * p.s; p.x1 = p.x + k[1] * p.s; p.y0 = p.y - k[2] * p.s; p.y1 = p.y + k[3] * p.s;
      for (let cy = Math.floor((p.y0 - CHUNK_PAD) / CHUNK); cy <= Math.floor((p.y1 + CHUNK_PAD) / CHUNK); cy++) for (let cx = Math.floor((p.x0 - CHUNK_PAD) / CHUNK); cx <= Math.floor((p.x1 + CHUNK_PAD) / CHUNK); cx++) { const id = cy * 4096 + cx; if (!cells.has(id)) cells.set(id, []); cells.get(id).push(i); }
    });
    return { list, cells };
  }

  // a tree or a stone as a picture, one for each variant and scale
  function sprite(kind, v) {
    const id = kind + v; let s = sprites.get(id);
    if (!s) { const k = SceneryArt.KINDS[kind], r = scale * 1.15; s = { c: G2(Math.ceil(k[1] * 2 * r), Math.ceil((k[2] + k[3]) * r)), k }; const g = s.c.getContext('2d'); g.scale(r, r); g.translate(k[1], k[2]); SceneryArt.draw(g, kind, v); sprites.set(id, s); }
    return s;
  }
  function put(g, p) {
    const s = sprite(p.kind, p.v), k = s.k;
    if (p.flip && p.kind !== 'rock') { g.save(); g.translate(p.x, p.y); g.scale(-p.s, p.s); g.drawImage(s.c, -k[1], -k[2], k[1] * 2, k[2] + k[3]); g.restore(); }
    else g.drawImage(s.c, p.x - k[1] * p.s, p.y - k[2] * p.s, k[1] * 2 * p.s, (k[2] + k[3]) * p.s);
  }

  // grass, reeds, pebbles, glints of the snow: single strokes on lattices of their own
  function* small1(g, X, Y, S) {
    const { css, mix } = Brush, step = 11, c = Math.cos(0.41), s = Math.sin(0.41); let n = 0;
    const m = 14, corners = [[X - m, Y - m], [X + S + m, Y - m], [X - m, Y + S + m], [X + S + m, Y + S + m]].map(([x, y]) => [(x * c + y * s) / step, (y * c - x * s) / step]);
    const i0 = Math.floor(Math.min(...corners.map((p) => p[0]))), i1 = Math.ceil(Math.max(...corners.map((p) => p[0]))), j0 = Math.floor(Math.min(...corners.map((p) => p[1]))), j1 = Math.ceil(Math.max(...corners.map((p) => p[1])));
    g.lineCap = 'round';
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = (i + hash2(i, j, 31)) * step, v = (j + hash2(i, j, 32)) * step, x = u * c - v * s, y = u * s + v * c;
      if (x < X - m || y < Y - m || x > X + S + m || y > Y + S + m) continue;
      const t = matAt(x / TILE, y / TILE), a = hash2(i, j, 33), b = hash2(i, j, 34), so = toneAt(x / TILE, y / TILE);
      if (layer) { PaintBelow.stroke(g, t, x, y, a, b, i, j); if (!(++n & 127)) yield; continue; }
      if (t === T_HEATH || t === T_BOG || (t === T_WOOD && a < 0.3) || (t === T_SNOW && a < 0.05 && Paint.noise(x * 0.5 + 60, y * 0.5) > 0.22)) {
        if (a > 0.6 || (t === T_BOG && a > 0.45)) continue;
        const tall = t === T_BOG ? 7 + b * 8 : 3 + b * 4.5, col = mix(t === T_BOG ? [156, 130, 92] : b < 0.4 ? [166, 146, 92] : [86, 106, 92], [104, 102, 122], so * 0.8);
        for (let k = 0, q = 3 + Math.floor(b * 3); k < q; k++) { const o = (k - q / 2) * 1.7 + b, dx = o * 0.8 + 1.4; g.strokeStyle = css(mix(col, k & 1 ? [40, 44, 82] : [236, 214, 170], 0.22 + 0.2 * hash2(k, i + j, 35)), 0.85); g.lineWidth = 0.8 + (k === 1 ? 0.4 : 0); g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + dx * 0.2, y - tall * 0.6, x + o + dx, y - tall * (0.7 + 0.4 * hash2(k, i * 3 + j, 36))); g.stroke(); }
        if (t === T_BOG && b > 0.6) { g.strokeStyle = css([98, 66, 66]); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 2, y - tall); g.lineTo(x + 2.5, y - tall - 3.6); g.stroke(); }
      } else if ((t === T_GRAVEL && a < 0.34) || (t === T_WOOD && a > 0.93) || (t === T_SNOW && a > 0.985)) {
        const r = 1.1 + b * 2.4; g.fillStyle = css([44, 40, 88], 0.4); g.beginPath(); g.ellipse(x + r * 0.5, y + r * 0.35, r * 1.2, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = css(mix([112, 106, 134], [146, 134, 146], b)); g.beginPath(); g.ellipse(x, y, r, r * 0.72, b, 0, 7); g.fill(); g.fillStyle = css([230, 226, 238], 0.8); g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.3, r * 0.55, r * 0.28, 0, 0, 7); g.fill();
      } else if (t === T_SNOW && a > 0.915) { g.fillStyle = 'rgba(255,255,255,' + (0.5 + b * 0.4) + ')'; g.fillRect(x, y, 1.1, 1.1); }
      if (!(++n & 127)) yield;
    }
  }

  // ---- painting ----
  function* paintChunk(cx, cy, rs, ph) {
    const S = CHUNK + 2 * CHUNK_PAD, X = cx * CHUNK - CHUNK_PAD, Y = cy * CHUNK - CHUNK_PAD;
    const K = kind(ph), P = kind(ph.replace(/^[^~]*/, '')), px = yield* Paint.region(K.build, layer, X, Y, S, S);
    const raw = G2(S, S); raw.getContext('2d').putImageData(new ImageData(px, S, S), 0, 0);
    const c = rs === 1 ? raw : G2(Math.round(S * rs), Math.round(S * rs)), g = c.getContext('2d');
    if (c !== raw) { g.imageSmoothingQuality = 'high'; g.drawImage(raw, 0, 0, c.width, c.height); }
    yield;
    g.setTransform(rs, 0, 0, rs, -X * rs, -Y * rs);
    const G1 = small1(g, X, Y, S); soil = P.build.layers[layer]; while (!G1.next().done) { yield; soil = P.build.layers[layer]; }
    for (const b of K.build.layers[layer].bridges) if (Math.max(b.x0, b.x1) * TILE > X - 60 && Math.min(b.x0, b.x1) * TILE < X + S + 60 && Math.max(b.y0, b.y1) * TILE > Y - 60 && Math.min(b.y0, b.y1) * TILE < Y + S + 60) drawBridge(g, b.x0 * TILE, b.y0 * TILE, b.x1 * TILE, b.y1 * TILE, 30);
    const plants = P.plants || (P.plants = planted(P)), list = plants.cells.get(cy * 4096 + cx) || [];
    let n = 0, made = sprites.size; for (const i of list) { put(g, plants.list[i]); if (sprites.size !== made || !(++n & 15)) { made = sprites.size; yield; } }
    return c;
  }

  const key = (cx, cy) => cy * 4096 + cx;
  // ---- the states of the ground: 'phase~changes' ----
  const rev = () => (build.log || []).length, split = (st) => { const i = st.indexOf('~'); return i < 0 ? [st, 0] : [st.slice(0, i), +st.slice(i + 1)]; };
  const phaseNow = () => (build.phase && build.layers[layer].phases && build.layers[layer].phases[build.phase] ? build.phase : '') + (rev() ? '~' + rev() : '');
  function keyIn(cx, cy, st) { const k = key(cx, cy), [ph, n] = split(st); let r = n; while (r && !(touched[r] && touched[r].has(k))) r--; return k + (ph && vary.has(k) ? '|' + ph : '') + (r ? '~' + r : ''); }
  const differs = (cx, cy, a, b) => a !== b && keyIn(cx, cy, a) !== keyIn(cx, cy, b);
  // the ground before a change stays in build.log (MapBuild.change)
  function kind(st) {
    if (!kinds[st]) { const [ph, n] = split(st); kinds[st] = { build: { ...build, layers: (n < rev() ? build.log[n].was : build.layers).map((L) => ({ ...L, fine: ph ? MapBuild.fineIn(L, ph) : L.fine })) }, small: null, plants: null }; if (ph) kind(st.slice(ph.length)); }
    return kinds[st];
  }
  // a lamp that is turned every other day (sim/light.js) changes the ground a hundred times: what is more than one change old is built again if it is ever asked for
  function forget() { for (const st in kinds) if (split(st)[1] < rev() - 1) { for (const c of [kinds[st].small, kinds[st].veil]) if (c && c !== small) c.width = c.height = 0; delete kinds[st]; } }
  function planted(K) { soil = K.build.layers[layer]; return plant(); }
  const plantsNow = () => { const K = kind(shown.replace(/^[^~]*/, '')); return K.plants || (K.plants = planted(K)); };
  // the chunks the changes of links have touched; below also those whose light from above has changed
  function findTouched() {
    const f = build.layers[layer].fine, per = CHUNK / TILE * MapBuild.FINE;
    for (let r = touched.length || 1; r <= rev(); r++) {
      const set = new Set(), mark = (cells, edge) => { for (const i of cells || []) { const x = i % f.w, y = (i - x) / f.w; for (const a of [-edge, edge]) for (const b of [-edge, edge]) { const cx = Math.floor((x + a) / per), cy = Math.floor((y + b) / per); if (cx >= 0 && cy >= 0 && cx < nx && cy < ny) set.add(key(cx, cy)); } } };
      mark(build.log[r - 1][layer], 14); if (layer) mark(build.log[r - 1][layer - 1], 10); touched[r] = set;
    }
  }
  function overview(ph) {
    const k = kind(ph);
    if (!k.small) { const o = Paint.overview(k.build, layer); if (ph) markPhase(o, k.build.layers[layer].fine); k.small = G2(o.w, o.h); k.small.getContext('2d').putImageData(new ImageData(o.data, o.w, o.h), 0, 0); }
    return k.small;
  }
  // what shows where a chunk is not painted yet: the overview without its cells, four soft copies laid over each other, twice as fine
  function veil(ph) {
    const k = kind(ph); if (k.veil) return k.veil;
    let a = overview(ph); const w = a.width, h = a.height;
    for (const [z, r] of [[1, 0.9], [2, 1.1]]) {
      const b = G2(w * z, h * z), g = b.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, b.width, b.height);
      [[-r, -r * 0.4], [r, r * 0.4], [-r * 0.4, r], [r * 0.4, -r]].forEach(([x, y], i) => { g.globalAlpha = 1 / (i + 2); g.drawImage(a, x * z, y * z, b.width, b.height); });
      if (a !== k.small) a.width = a.height = 0; a = b;
    }
    return (k.veil = a);
  }
  // on the small map the river that has frozen must be told from the snow at a glance: a clear blue road
  function markPhase(o, fine) {
    const was = build.layers[layer].fine.mat, C = [96, 208, 250];
    for (let i = 0; i < was.length; i++) if (was[i] !== fine.mat[i]) for (let j = 0; j < 3; j++) o.data[i * 4 + j] = o.data[i * 4 + j] * 0.25 + C[j] * 0.75;
  }
  // which chunks another phase paints otherwise (a cell of its edge counts for the neighbour too)
  function findVary() {
    vary = new Set(); const L = build.layers[layer], f = L.fine, per = CHUNK / TILE * MapBuild.FINE, edge = 6;
    for (const ph in L.phases || {}) { const m = L.phases[ph].mat; for (let i = 0; i < m.length; i++) if (m[i] !== f.mat[i]) { const x = i % f.w, y = (i - x) / f.w; for (const a of [-edge, edge]) for (const b of [-edge, edge]) { const cx = Math.floor((x + a) / per), cy = Math.floor((y + b) / per); if (cx >= 0 && cy >= 0 && cx < nx && cy < ny) vary.add(key(cx, cy)); } } }
  }
  // the order in which the cells turn, 0…1: by the way from the bank, with a ragged edge
  function startFade(to) {
    const f = build.layers[layer].fine, a = kind(shown).build.layers[layer].fine.mat, b = kind(to).build.layers[layer].fine.mat, n = f.w * f.h, d = new Float32Array(n), link = split(shown)[1] !== split(to)[1], ice = link || !!to;
    for (let i = 0; i < n; i++) d[i] = a[i] === b[i] ? 0 : 99;
    for (let i = 0; i < n; i++) if (d[i]) { if (i % f.w) d[i] = Math.min(d[i], d[i - 1] + 1); if (i >= f.w) d[i] = Math.min(d[i], d[i - f.w] + 1); }
    for (let i = n - 1; i >= 0; i--) if (d[i]) { if (i % f.w < f.w - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (i < n - f.w) d[i] = Math.min(d[i], d[i + f.w] + 1); }
    let wide = 9; if (link) for (let i = 0; i < n; i++) wide = Math.max(wide, d[i]);
    for (let i = 0; i < n; i++) { const far = Math.min(1, d[i] / wide), rag = 0.5 + 0.5 * Paint.noise((i % f.w) * 5, Math.floor(i / f.w) * 5); d[i] = d[i] ? (ice ? far : 1 - far) * 0.68 + clamp(rag, 0, 1) * 0.32 : ice ? 0 : 0.5; }
    const mask = G2(f.w, f.h); fade = { to, ms: link ? LINK_MS : FREEZE_MS, t0: performance.now(), order: d, mask, g: mask.getContext('2d'), pic: null, tmp: G2(8, 8) }; fade.pic = fade.g.createImageData(f.w, f.h);
  }
  function fadeMask(p) {
    const e = p * 1.25, D = fade.order, px = fade.pic.data;
    for (let i = 0; i < D.length; i++) px[i * 4 + 3] = clamp((e - D[i]) * 4, 0, 1) * 255;
    fade.g.putImageData(fade.pic, 0, 0);
  }
  // the new chunk where the mask lets it through
  function through(c, cx, cy) {
    const t = fade.tmp, S = CHUNK + 2 * CHUNK_PAD, k = MapBuild.FINE / TILE; if (t.width !== c.c.width) t.width = t.height = c.c.width;
    const g = t.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(c.c, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true;
    g.drawImage(fade.mask, (cx * CHUNK - CHUNK_PAD) * k, (cy * CHUNK - CHUNK_PAD) * k, S * k, S * k, 0, 0, t.width, t.height);
    return t;
  }

  // While the ground is still being painted no straight edge may show: each chunk in sight has a presence that grows from 0 to 1, and a
  // chunk is drawn through a soft ragged mask that fades towards every side and corner where a neighbour is not there yet.
  const SOFT = 27, GROW_MS = 380, SHRINK_MS = 120; let here = new Map(), softAt = 0, soft = null, growing = false;
  const there = (cx, cy) => { const a = here.get(key(cx, cy)); return a === undefined || cx < 0 || cy < 0 || cx >= nx || cy >= ny ? 1 : a; };   // out of sight counts as painted
  function presence(cx0, cy0, cx1, cy1, has) {
    const now = performance.now(), first = !softAt, dt = now - softAt, next = new Map(); softAt = now; growing = false;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const k = key(cx, cy), yes = has(cx, cy), old = here.get(k), a = first || old === undefined ? (first && !yes ? 0 : 1) : clamp(old + (yes ? Math.min(dt, 50) / GROW_MS : -dt / SHRINK_MS), 0, 1);
      next.set(k, a); if (yes && a < 1) growing = true;
    }
    here = next;
  }
  // nothing when the chunk is whole, else the chunk through its mask
  function softly(c, cx, cy) {
    const m = there(cx, cy), a = []; let whole = true;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = Math.min(m, there(cx + i, cy), there(cx, cy + j), there(cx + i, cy + j)); a.push(v); if (v < 1) whole = false; }
    if (whole) return null;
    if (!soft) { const p = G2(SOFT, SOFT), g = p.getContext('2d'); soft = { p, g, pic: g.createImageData(SOFT, SOFT), tmp: G2(8, 8) }; }
    const px = soft.pic.data, ease = (v) => v * v * (3 - 2 * v);
    for (let j = 0; j < SOFT; j++) for (let i = 0; i < SOFT; i++) {
      const u = i / (SOFT - 1) * 2, v = j / (SOFT - 1) * 2, p = Math.min(1, Math.floor(u)), q = Math.min(1, Math.floor(v)), fu = ease(u - p), fv = ease(v - q), o = q * 3 + p;
      const l = (a[o] * (1 - fu) + a[o + 1] * fu) * (1 - fv) + (a[o + 3] * (1 - fu) + a[o + 4] * fu) * fv;
      const rag = 0.5 + 0.5 * Paint.noise((cx + u / 2) * CHUNK * 0.8, (cy + v / 2) * CHUNK * 0.8);
      px[(j * SOFT + i) * 4 + 3] = ease(clamp(l * 1.7 - clamp(rag, 0, 1) * 0.7, 0, 1)) * 255;
    }
    soft.g.putImageData(soft.pic, 0, 0);
    const t = soft.tmp; if (t.width !== c.c.width) t.width = t.height = c.c.width;
    const g = t.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(c.c, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(soft.p, 0.5, 0.5, SOFT - 1, SOFT - 1, 0, 0, t.width, t.height);
    return t;
  }

  // changes: begin with the ground as it was after so many changes; the next draws pass on to the newest
  function open(b, l, list, changes) {
    release(); build = b; layer = l || 0; things = list || []; nx = Math.ceil(b.w * TILE / CHUNK); ny = Math.ceil(b.h * TILE / CHUNK);
    Paint.init(); findVary(); touched = []; findTouched(); shown = phaseNow(); if (changes !== undefined && changes < rev()) shown = shown.replace(/~.*$/, '') + (changes ? '~' + changes : ''); plants = plantsNow(); small = overview(shown);
  }
  function release() { for (const c of chunks.values()) c.c.width = c.c.height = 0; for (const s of sprites.values()) s.c.width = s.c.height = 0; chunks.clear(); sprites.clear(); here = new Map(); softAt = 0; job = null; queue = []; fade = null; kinds = {}; if (build) { shown = phaseNow(); plants = null; } }

  // the scale the chunks are painted in: a phone keeps one for every zoom
  function pickScale(dpr, zoom) { return dpr >= 1.5 ? 2 : dpr * zoom > 1.12 ? 1.5 : 1; }

  // view: { x0, y0, x1, y1 (ground px), k (device px per ground px), dpr, zoom }; ctx is in device px
  function draw(ctx, v) {
    const want = pickScale(v.dpr, v.zoom); tick++;
    if (want !== scale) { scale = want; for (const s of sprites.values()) s.c.width = s.c.height = 0; sprites.clear(); job = null; }
    ctx.imageSmoothingEnabled = true;
    const W = build.w * TILE, H = build.h * TILE, sx = (x) => (x - v.x0) * v.k, sy = (y) => (y - v.y0) * v.k;
    const cx0 = Math.max(0, Math.floor(v.x0 / CHUNK)), cx1 = Math.min(nx - 1, Math.floor(v.x1 / CHUNK)), cy0 = Math.max(0, Math.floor(v.y0 / CHUNK)), cy1 = Math.min(ny - 1, Math.floor(v.y1 / CHUNK));
    queue = []; let holes = false;
    const now = phaseNow(), show = [];
    if (!plants) plants = plantsNow(); if (touched.length <= rev()) findTouched(); kind(now);
    if (fade && fade.to !== now) { shown = fade.to; fade = null; small = overview(shown); plants = plantsNow(); forget(); }      // it changed again on the way
    let late = false;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = chunks.get(keyIn(cx, cy, shown)), two = differs(cx, cy, now, shown), n = two ? chunks.get(keyIn(cx, cy, now)) : null;
      if (c) c.used = tick; if (n) n.used = tick;
      if (c || n) show.push([cx, cy, c || n, c ? n : null]); else holes = true;
      if (two && !c && split(now)[1] !== split(shown)[1]) late = true;      // the change of a link is shown from the old picture to the new one
      if (two && (!n || n.rs !== scale)) { late = true; queue.push([cx, cy, now]); }
      if ((!c || c.rs !== scale) && !(two && fade)) queue.push([cx, cy, shown]);
    }
    if (now !== shown && !fade && !late) startFade(now);
    const p = fade ? clamp((performance.now() - fade.t0) / fade.ms, 0, 1) : 0;
    if (fade) fadeMask(p * p * (3 - 2 * p));
    presence(cx0, cy0, cx1, cy1, (cx, cy) => chunks.has(keyIn(cx, cy, shown)) || (differs(cx, cy, now, shown) && chunks.has(keyIn(cx, cy, now))));
    if (holes || growing) ctx.drawImage(veil(shown), sx(0), sy(0), W * v.k, H * v.k);
    for (const [cx, cy, c, n] of show) {
      const x = Math.floor(sx(cx * CHUNK - CHUNK_PAD)), y = Math.floor(sy(cy * CHUNK - CHUNK_PAD)), x2 = Math.ceil(sx((cx + 1) * CHUNK + CHUNK_PAD)), y2 = Math.ceil(sy((cy + 1) * CHUNK + CHUNK_PAD));
      ctx.drawImage(softly(c, cx, cy) || c.c, x, y, x2 - x, y2 - y);
      if (fade && n) ctx.drawImage(through(n, cx, cy), x, y, x2 - x, y2 - y);
    }
    if (fade && p >= 1) { shown = fade.to; fade = null; small = overview(shown); plants = plantsNow(); forget(); }
    // the nearest to the middle first, then a ring round the view
    const mx = (v.x0 + v.x1) / 2 / CHUNK - 0.5, my = (v.y0 + v.y1) / 2 / CHUNK - 0.5, d = (p) => (p[0] - mx) * (p[0] - mx) + (p[1] - my) * (p[1] - my);
    queue.sort((a, b) => d(a) - d(b));
    if (!queue.length) for (let cy = Math.max(0, cy0 - 1); cy <= Math.min(ny - 1, cy1 + 1); cy++) for (let cx = Math.max(0, cx0 - 1); cx <= Math.min(nx - 1, cx1 + 1); cx++) { const c = chunks.get(keyIn(cx, cy, now)); if (!c || c.rs !== scale) queue.push([cx, cy, now]); else c.used = Math.max(c.used, tick - 1); }
    return holes;
  }

  function work(ms) {
    if (!build) return false;
    const t0 = performance.now(); let last = t0;
    while (last - t0 < ms) {
      if (!job) { const q = queue.shift(); if (!q) return false; const old = chunks.get(keyIn(...q)); if (old && old.rs === scale) continue; job = { q, rs: scale, gen: paintChunk(q[0], q[1], scale, vary.has(key(q[0], q[1])) ? q[2] : q[2].replace(/^[^~]*/, '')), ms: 0 }; }
      const s = job.gen.next(), now = performance.now(); job.ms += now - last; stats.slice = Math.max(stats.slice, now - last); last = now;
      if (s.done) { const id = keyIn(...job.q), old = chunks.get(id); if (old) old.c.width = old.c.height = 0; chunks.set(id, { c: s.value, rs: job.rs, used: tick }); stats.chunks++; stats.ms += job.ms; stats.worst = Math.max(stats.worst, job.ms); job = null; trim(); }
    }
    return true;
  }
  function trim() {
    let sum = 0; for (const c of chunks.values()) sum += c.c.width * c.c.height;
    if (sum < GROUND_CACHE_MP * 1e6) return;
    for (const [k, c] of [...chunks].sort((a, b) => a[1].used - b[1].used)) { if (c.used >= tick - 1 || sum < GROUND_CACHE_MP * 0.85e6) break; sum -= c.c.width * c.c.height; c.c.width = c.c.height = 0; chunks.delete(k); }
  }

  // the trees whose foot is below footY and that reach into the box, again, over what was just drawn there (ctx in ground px)
  function over(ctx, x0, y0, x1, y1, footY) {
    if (!plants) return;
    let on = false; const seen = new Set();
    for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor(y1 / CHUNK); cy++) for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++) for (const i of (chunks.has(keyIn(cx, cy, shown)) && plants.cells.get(key(cx, cy))) || []) {   // where nothing is painted yet no half trees
      const p = plants.list[i]; if (p.y <= footY || p.x1 < x0 || p.x0 > x1 || p.y1 < y0 || p.y0 > y1 || seen.has(i)) continue;
      seen.add(i); if (!on) { on = true; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); } put(ctx, p);
    }
    if (on) ctx.restore();
  }
  return { open, draw, work, over, release, stats, get small() { return small; }, get painted() { return !job && !queue.length && !fade; }, get ready() { return this.painted && !growing; }, get phase() { return split(shown)[0]; }, get changes() { return split(shown)[1]; }, get fading() { return !!fade; }, get plants() { return plants; }, pickScale };
})();
