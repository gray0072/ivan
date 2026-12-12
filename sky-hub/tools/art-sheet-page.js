'use strict';

// Sky Hub — tools/art-sheet-page.js: the review sheets of the drawings, the page side of tools/art-sheet.js (opened in
// tools/art-sheet.html, which loads only art/{landscapes,emblems,brands,portraits}.js and render/{palette,art,scenery,
// structures,terminals,aircraft,vehicles,people,sky}.js). Session 2's sheets (aircraft, vehicles, people, emblems,
// signs) and the sample tables they draw from are in `SpriteSheets` at the end of the file; sessions 3–4's portraits
// and weather in `LookSheets` after them.
// Each sheet is drawn into a canvas of its own: the terrain and scenery of every country with a small map patch,
// every structure (day, night, dir 0 and 1, the construction stages), the nine terminals at all four dirs, their
// growth, the night, the zoomed-out look (0.4) and the New game pictures with the flags. Under each sprite a ground
// diamond of its footprint and, dashed, the bounds of spec/contracts.md § 3 it must stay inside. `checkBounds()`
// draws every look alone and reports any pixel outside its bounds. Opened by hand (file://) it shows every sheet;
// with '#none' it waits for the steps file. Session 2's roofless terminals and snow sheets are in `InteriorSheets` at
// the very end (s.what 'interior' and 'zones' below; a look's snow is s.snow for a tile, s.o.snow for the others).
//
//   ArtSheet.names() → [sheet names]   ArtSheet.render(name) → canvas   ArtSheet.png(name) → a PNG data URL (5-bit)
//   ArtSheet.checkBounds() → { looks, out: [{ name, left, right, top, bottom }] } the px outside its bounds
//   ArtSheet.look(s, zoom, night) → a PNG data URL of one look, scaled (a close-up)
//   ArtSheet.showFiles() puts the flags and the icons in the page for a screenshot   ArtSheet.errors → [messages]
//   ArtSheet.setScale(k) draws the sheets meant for zoom 0.5 and more k times smaller (the committed docs set)

const ArtSheet = (() => {
  const COUNTRIES = ['se', 'no', 'fi', 'is', 'es', 'gr'];
  const CNAME = { se: 'Sweden', no: 'Norway', fi: 'Finland', is: 'Iceland', es: 'Spain', gr: 'Greece' };
  const BG = '#efece4', BG_NIGHT = '#1c2333', INK = '#3a3a3a';
  const errors = [];
  let SCALE = 1;
  // a sheet's zoom after the docs scale (the zoomed-out sheets stay as they are), and its title saying so
  const scaled = (zoom) => (zoom > 0.45 ? Math.round(zoom * SCALE * 100) / 100 : zoom);
  const retitle = (title, zoom) => (scaled(zoom) === zoom ? title : title.replace(/\(zoom [\d.]+\)/,'(zoom ' + scaled(zoom) + ')'));

  function canvas(w, h, bg) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w); c.height = Math.ceil(h);
    const g = c.getContext('2d');
    g.fillStyle = bg || BG; g.fillRect(0, 0, c.width, c.height);
    return [c, g];
  }
  function label(g, text, x, y, o) {
    o = o || {};
    g.font = o.font || '12px Segoe UI, Arial, sans-serif';
    g.fillStyle = o.color || INK; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic';
    g.fillText(text, x, y);
  }

  // ---------- sprites ----------
  // s = { what: 'structure', type, o } | { what: 'terminal' | 'interior' | 'zones', o } | { what: 'tile', kind, pal,
  //   variant, density, height, snow }
  const snowOf = (s) => (s.o ? s.o.snow : s.snow) || 0;
  function info(s) {
    if (s.what === 'structure') {
      const T = StructureArt.TYPES[s.type], dir = T.oriented ? (s.o.dir || 0) & 3 : 0;
      return { w: dir & 1 ? T.h : T.w, h: dir & 1 ? T.w : T.h, top: StructureArt.height(s.type, s.o) };
    }
    if (s.what === 'terminal' || s.what === 'interior' || s.what === 'zones') {
      const P = TerminalArt.PLOTS[s.o.kind], dir = (s.o.dir || 0) & 3;
      return { w: dir & 1 ? P.h : P.w, h: dir & 1 ? P.w : P.h, top: TerminalArt.height(s.o) };
    }
    return { w: 1, h: 1, top: SceneryArt.tileHeight(s.kind, s.variant, s.height) };
  }
  function paint(g, s) {
    if (s.what === 'structure') StructureArt.draw(g, s.type, s.o);
    else if (s.what === 'terminal') TerminalArt.draw(g, s.o);
    else if (s.what === 'interior') TerminalArt.interior(g, s.o);
    else if (s.what === 'zones') { TerminalArt.interior(g, s.o); InteriorSheets.overlay(g, TerminalArt.zones(s.o)); }
    else if (s.kind === 'forest') SceneryArt.forestTile(g, s.pal, s.variant, { snow: s.snow || 0 });
    else if (s.kind === 'town') SceneryArt.townTile(g, s.pal, s.variant, s.density, { snow: s.snow || 0 });
    else if (s.kind === 'hill') SceneryArt.hillTile(g, s.pal, s.variant, { snow: s.snow || 0 });
    else if (s.kind === 'mountain') SceneryArt.mountainTile(g, s.pal, s.variant, s.height, { snow: s.snow || 0 });
    else if (s.kind === 'tree') SceneryArt.tree(g, 0.5, 0.5, s.tree, 1, 0, { snow: s.snow || 0 });
  }
  function nameOf(s) {
    const sn = snowOf(s) ? ' snow' + snowOf(s) : '';
    if (s.what === 'terminal' || s.what === 'interior' || s.what === 'zones') return (s.what === 'terminal' ? '' : s.what + ' ') + s.o.kind + s.o.size + ' d' + (s.o.dir || 0) + (s.o.from != null ? ' from' + s.o.from : '') + (s.o.stage != null ? ' s' + s.o.stage : '') + (s.o.night ? ' night' : '') + (s.o.counters && s.o.counters.installed ? ' full' : '') + sn;
    if (s.what === 'structure') return s.type + ' d' + (s.o.dir || 0) + (s.o.stage != null ? ' s' + s.o.stage : '') + (s.o.night ? ' night' : '') + sn;
    return s.kind + ' ' + (s.pal && s.pal.country) + ' v' + (s.variant || 0) + (s.density != null ? ' d' + s.density : '') + (s.height ? ' h' + s.height : '') + (s.tree ? ' ' + s.tree : '') + sn;
  }
  // the sprite on a sheet at (x, y) (the top left of its bounds), scaled by zoom like the renderer's cache
  function place(g, s, x, y, zoom, night) {
    const I = info(s), ox = x + I.h * 32 * zoom, oy = y + I.top * zoom;
    g.save();
    g.translate(ox, oy); g.scale(zoom, zoom);
    const pl = s.pal || (s.o && s.o.palette) || PALETTES.se, gr = snowOf(s) ? Art.mix(pl.grass, pl.snowGround, snowOf(s)) : pl.grass;
    g.fillStyle = night ? Art.mix(gr, '#121a2c', 0.62) : gr;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(I.w * 32, I.w * 16); g.lineTo((I.w - I.h) * 32, (I.w + I.h) * 16); g.lineTo(-I.h * 32, I.h * 16); g.closePath(); g.fill();
    try { paint(g, s); } catch (e) { errors.push(nameOf(s) + ': ' + (e && e.message)); }
    g.restore();
    g.save();
    g.strokeStyle = night ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.18)'; g.setLineDash([3, 3]); g.lineWidth = 1;
    g.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round((I.w + I.h) * 32 * zoom), Math.round((I.top + (I.w + I.h) * 16) * zoom));
    g.restore();
    return I;
  }
  const sizeOf = (s, zoom) => { const I = info(s); return [(I.w + I.h) * 32 * zoom, (I.top + (I.w + I.h) * 16) * zoom]; };

  // a sheet of sprites in rows: rows = [{ title, items: [{ s, label }] }]
  function grid(title, rows, zoom, night, maxW, fixed) {
    if (!fixed) { title = retitle(title, zoom); zoom = scaled(zoom); }
    maxW = maxW || 2000;
    const gap = 14, lh = 16, layout = [];
    let y = 40, W = 0;
    for (const row of rows) {
      const y0 = y;
      y += row.title ? 22 : 0;
      let x = 12, rh = 0;
      const placed = [];
      for (const it of row.items) {
        const [w, h] = sizeOf(it.s, zoom);
        if (x > 12 && x + w > maxW) { y += rh + lh + gap; x = 12; rh = 0; }
        placed.push({ it, x, y, w, h });
        x += w + gap; rh = Math.max(rh, h); W = Math.max(W, x);
      }
      layout.push({ row, placed, y0 });
      y += rh + lh + gap;
    }
    const [c, g] = canvas(Math.max(W, 400, title.length * 7.4 + 24), y + 6, night ? BG_NIGHT : BG);
    const ink = night ? '#d8dde6' : INK;
    label(g, title, 12, 24, { font: '600 15px Segoe UI, Arial, sans-serif', color: ink });
    for (const L of layout) {
      if (L.row.title) label(g, L.row.title, 12, L.y0 + 16, { font: '600 13px Segoe UI, Arial, sans-serif', color: ink });
      for (const p of L.placed) {
        place(g, p.it.s, p.x, p.y, zoom, night);
        label(g, p.it.label, p.x + p.w / 2, p.y + p.h + 12, { align: 'center', font: '11px Segoe UI, Arial, sans-serif', color: night ? '#aab3c0' : '#6a6460' });
      }
    }
    return c;
  }

  // ---------- the terrain: a small map patch, the ground colours, the tiles and the trees by country ----------
  const PATCH = [
    'MMmhggf',
    'Mmhgfff',
    'mhgFfff',
    'hgdwgff',
    'gdwWstt',
    'gdswtTT',
    'ggstTTt'
  ];
  function patch(g, pal, x0, y0, zoom) {
    const n = PATCH.length, ground = [], stand = [];
    const ice = pal.country === 'is', south = pal.style === 'med';
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
      let k = PATCH[v][u];
      if (ice && (u + v * 3) % 5 === 0 && k === 'g') k = 'L';
      ground.push({ u, v, k });
      if ('MmhfFtT'.includes(k)) stand.push({ u, v, k });
    }
    const col = (k, u, v) => ({ g: pal.grass, d: pal.field[(u + v) % 3], w: pal.water, W: pal.waterDeep, s: pal.shore, L: pal.lava || pal.rock, t: pal.town, T: pal.town, f: pal.forestFloor, F: pal.forestFloor, h: pal.hill, m: pal.mountain, M: pal.mountain }[k] || (south ? pal.dryGrass : pal.grass2));
    g.save(); g.translate(x0 + n * 32 * zoom, y0); g.scale(zoom, zoom);
    for (const t of ground) {
      g.save(); g.translate((t.u - t.v) * 32, (t.u + t.v) * 16);
      Art.poly(g, [[0, 0], [32, 16], [0, 32], [-32, 16]], col(t.k, t.u, t.v));
      g.restore();
    }
    stand.sort((a, b) => a.u + a.v - b.u - b.v);
    for (const t of stand) {
      g.save(); g.translate((t.u - t.v) * 32, (t.u + t.v) * 16);
      const vr = (t.u * 3 + t.v * 5) & 7;
      try {
        if (t.k === 'M') SceneryArt.mountainTile(g, pal, vr, t.u + t.v === 0 ? 3 : 2);
        else if (t.k === 'm') SceneryArt.mountainTile(g, pal, vr, 1);
        else if (t.k === 'h') SceneryArt.hillTile(g, pal, vr);
        else if (t.k === 'f' || t.k === 'F') SceneryArt.forestTile(g, pal, vr);
        else SceneryArt.townTile(g, pal, vr, t.k === 'T' ? 0.85 : 0.25 + (vr % 3) * 0.15);
      } catch (e) { errors.push('patch ' + pal.country + ': ' + e.message); }
      g.restore();
    }
    g.restore();
  }
  function terrain(title, list, zoom) {
    // the patch takes the docs scale, the tiles stay at zoom 1
    const right = zoom >= 1 ? 1180 : 0;
    if (right && SCALE !== 1) title = title.replace('(zoom 1)', '(the tiles at zoom 1, the patch at ' + scaled(zoom) + ')');
    zoom = scaled(zoom);
    const PW = 7 * 64 * zoom, rowH = Math.max(7 * 32 * zoom + 180 * zoom, right ? 400 : 150);
    const [c, g] = canvas(PW + right + 40, 40 + list.length * (rowH + 20));
    label(g, title, 12, 24, { font: '600 15px Segoe UI, Arial, sans-serif' });
    list.forEach((k, i) => {
      const pal = PALETTES[k], y = 40 + i * (rowH + 20);
      label(g, CNAME[k] + ' (' + k + ')', 12, y + 14, { font: '600 13px Segoe UI, Arial, sans-serif' });
      patch(g, pal, 12, y + 20 + 150 * zoom, zoom);
      if (!right) return;
      // the ground colours
      const keys = ['grass', 'grass2', 'field', 'forestFloor', 'water', 'waterDeep', 'shore', 'rock', 'hill', 'mountain', 'snowCap', 'snowGround', 'town', 'roadEdge', 'lava', 'lawn', 'dryGrass', 'sand', 'concrete', 'asphalt', 'apron'];
      let x = PW + 40;
      for (const key of keys) {
        const v = pal[key];
        if (!v) continue;
        const cols = Array.isArray(v) ? v : [v];
        cols.forEach((cc, j) => {
          g.save(); g.translate(x + 20, y + 22 + j * 4); Art.poly(g, [[0, 0], [20, 10], [0, 20], [-20, 10]], cc); g.restore();
        });
        label(g, key, x + 20, y + 58, { align: 'center', font: '9px Segoe UI, Arial, sans-serif', color: '#6a6460' });
        x += 52;
      }
      // the tiles
      const tiles = [];
      for (let v = 0; v < 3; v++) tiles.push({ s: { what: 'tile', kind: 'forest', pal, variant: v }, label: 'forest ' + v });
      for (const d of [0, 0.2, 0.45, 0.7, 1]) tiles.push({ s: { what: 'tile', kind: 'town', pal, variant: 1, density: d }, label: 'town ' + d });
      for (let v = 0; v < 2; v++) tiles.push({ s: { what: 'tile', kind: 'hill', pal, variant: v }, label: 'hill ' + v });
      for (let h = 1; h <= 3; h++) tiles.push({ s: { what: 'tile', kind: 'mountain', pal, variant: 2, height: h }, label: 'mountain ' + h });
      x = PW + 40;
      const ty = y + 80;
      for (const t of tiles) {
        place(g, t.s, x, ty + (160 - info(t.s).top), 1, false);
        label(g, t.label, x + 32, ty + 160 + 46, { align: 'center', font: '10px Segoe UI, Arial, sans-serif', color: '#6a6460' });
        x += 76;
      }
      // the trees of the country (and all kinds, smaller, on the first row)
      const kinds = i === 0 ? ['pine', 'spruce', 'birch', 'olive', 'palm', 'cypress', 'shrub'] : pal.trees;
      x = PW + 40;
      kinds.forEach((kind) => {
        g.save(); g.translate(x + 20, y + 330); SceneryArt.tree(g, 0, 0, kind, 1, 0); g.restore();
        label(g, kind + (pal.trees.includes(kind) ? '' : ' *'), x + 20, y + 352, { align: 'center', font: '10px Segoe UI, Arial, sans-serif', color: '#6a6460' });
        x += 56;
      });
      label(g, 'trees: ' + pal.trees.join(', ') + (i === 0 ? '   (* every kind, for comparison)' : ''), PW + 40, y + 372, { font: '10px Segoe UI, Arial, sans-serif', color: '#6a6460' });
    });
    return c;
  }

  // ---------- structures ----------
  const TYPES = Object.keys(StructureArt.TYPES);
  const st = (type, o) => ({ s: { what: 'structure', type, o: Object.assign({ palette: PALETTES.se, variant: 1 }, o) }, label: type + (o.label || '') });
  function structures(night) {
    const rows = [{ title: 'dir 0 (oriented ones also at dir 1, 2, 3 in the next row)', items: TYPES.map((t) => st(t, { dir: 0, night, variant: night ? 2 : 1 })) }];
    rows.push({ title: 'the oriented ones at dir 1, 2, 3', items: TYPES.filter((t) => StructureArt.TYPES[t].oriented).flatMap((t) => [1, 2, 3].map((d) => st(t, { dir: d, night, label: ' d' + d }))) });
    if (!night && SCALE === 1) rows.push({ title: 'other variants and countries', items: [st('hotel', { palette: PALETTES.es, variant: 2, label: ' es v2' }), st('offices', { variant: 3, label: ' v3' }), st('parking', { variant: 4, label: ' v4' }), st('busStop', { variant: 2, dir: 1, label: ' v2 d1' }), st('fuel', { variant: 2, label: ' v2' }), st('cargo', { variant: 3, dir: 1, label: ' v3 d1' })] });
    return grid('Sky Hub — StructureArt, ' + (night ? 'night' : 'day') + ' (zoom 1)', rows, 1, night, 2200);
  }
  function structuresBuild() {
    const stages = [0.05, 0.25, 0.6, 0.95];
    // two types a row, each at the four stages
    const rows = [];
    for (let i = 0; i < TYPES.length; i += 2) {
      const two = TYPES.slice(i, i + 2);
      rows.push({ title: two.join(', then '), items: two.flatMap((t) => stages.map((s) => ({ s: st(t, { dir: StructureArt.TYPES[t].oriented ? 1 : 0, stage: s }).s, label: String(s) }))) });
    }
    return grid('Sky Hub — StructureArt under construction: a site with machines, a slab, walls rising with a crane, nearly done (zoom 0.7)', rows, 0.7, false, 2300);
  }

  // ---------- terminals ----------
  const tm = (o, lab) => ({ s: { what: 'terminal', o: Object.assign({ palette: PALETTES.se }, o) }, label: lab });
  const SIZE = ['small', 'medium', 'large'];
  function terminals(kind) {
    const rows = [0, 1, 2].map((size) => ({ title: kind + ' ' + SIZE[size], items: [0, 1, 2, 3].map((dir) => tm({ kind, size, dir }, 'dir ' + dir)) }));
    return grid('Sky Hub — TerminalArt ' + kind + ': three sizes at the four dirs (airside: dir 0 upper right, 1 lower right, 2 lower left, 3 upper left)', rows, 1, false, 2400);
  }
  function terminalsNight() {
    const rows = ['dom', 'intl', 'lcc'].map((kind) => ({ title: kind, items: [0, 1, 2].flatMap((size) => [0, 1].map((dir) => tm({ kind, size, dir, night: true, palette: PALETTES.es }, SIZE[size] + ' d' + dir))) }));
    return grid('Sky Hub — TerminalArt at night (zoom 0.6)', rows, 0.6, true, 2400);
  }
  function growth(brief) {
    const rows = [];
    for (const kind of ['dom', 'intl', 'lcc']) {
      const items = [tm({ kind, size: 0, dir: 1 }, 'small')];
      for (const s of [0.05, 0.25, 0.6, 0.95]) items.push(tm({ kind, size: 1, from: 0, stage: s, dir: 1 }, 'small → medium ' + s));
      items.push(tm({ kind, size: 1, dir: 1 }, 'medium'));
      for (const s of [0.05, 0.25, 0.6, 0.95]) items.push(tm({ kind, size: 2, from: 1, stage: s, dir: 1 }, 'medium → large ' + s));
      items.push(tm({ kind, size: 2, dir: 1 }, 'large'));
      rows.push({ title: kind + ': growing on its plot (dir 1)', items });
      if (!brief) rows.push({ title: kind + ': a new small one built (dir 0), and the growth at dir 0 / 3', items: [0.05, 0.25, 0.6, 0.95].map((s) => tm({ kind, size: 0, stage: s, dir: 0 }, 'new small ' + s)).concat([tm({ kind, size: 2, from: 1, stage: 0.6, dir: 0 }, 'M → L 0.6 d0'), tm({ kind, size: 1, from: 0, stage: 0.95, dir: 3 }, 'S → M 0.95 d3')]) });
    }
    return grid('Sky Hub — TerminalArt growth: the old building whole, the new parts by stage (zoom 0.6)', rows, 0.6, false, 2400);
  }
  // every country's tiles at zoom 1, without the map patch
  function tiles() {
    const rows = COUNTRIES.map((k) => {
      const pal = PALETTES[k], items = [];
      for (let v = 0; v < 2; v++) items.push({ s: { what: 'tile', kind: 'forest', pal, variant: v }, label: 'forest ' + v });
      for (const d of [0.1, 0.45, 0.8]) items.push({ s: { what: 'tile', kind: 'town', pal, variant: 2, density: d }, label: 'town ' + d });
      items.push({ s: { what: 'tile', kind: 'hill', pal, variant: 1 }, label: 'hill' });
      for (let h = 1; h <= 3; h++) items.push({ s: { what: 'tile', kind: 'mountain', pal, variant: 1, height: h }, label: 'mountain ' + h });
      return { title: CNAME[k] + ' (' + k + '), trees: ' + pal.trees.join(', '), items };
    });
    return grid('Sky Hub — the tiles of every country (zoom 1)', rows, 1, false, 2000, true);
  }
  // the nine terminals at dir 0 and 1
  function terminalsAll() {
    const rows = ['dom', 'intl', 'lcc'].map((kind) => ({ title: kind, items: [0, 1, 2].flatMap((size) => [0, 1].map((dir) => tm({ kind, size, dir }, SIZE[size] + ' d' + dir))) }));
    return grid('Sky Hub — TerminalArt, the nine at dir 0 and 1 (zoom 1)', rows, 1, false, 3000);
  }
  function zoomed() {
    const rows = [
      { title: 'terminals, dir 0 and dir 1', items: ['dom', 'intl', 'lcc'].flatMap((kind) => [0, 1, 2].flatMap((size) => [0, 1].map((dir) => tm({ kind, size, dir, palette: PALETTES.no }, kind + SIZE[size][0].toUpperCase() + ' d' + dir)))) },
      { title: 'structures', items: TYPES.map((t) => st(t, { dir: StructureArt.TYPES[t].oriented ? 1 : 0, label: '' })) },
      { title: 'at night', items: TYPES.map((t) => st(t, { dir: 0, night: true, label: '' })).concat([0, 1, 2].map((size) => tm({ kind: 'intl', size, dir: 1, night: true }, 'intl ' + SIZE[size]))) }
    ];
    return grid('Sky Hub — zoomed out (0.4): what the map shows from afar', rows, 0.4, false, 1800);
  }
  function landscapes() {
    const w = 320, h = 180, [c, g] = canvas(12 + 3 * (w + 16), 40 + 2 * (h + 60));
    label(g, 'Sky Hub — LandscapeArt (the New game cards) and the flags', 12, 24, { font: '600 15px Segoe UI, Arial, sans-serif' });
    COUNTRIES.forEach((k, i) => {
      const x = 12 + (i % 3) * (w + 16), y = 40 + Math.floor(i / 3) * (h + 60);
      const pic = document.createElement('canvas'); pic.width = w; pic.height = h;
      try { LandscapeArt.draw(pic, k); } catch (e) { errors.push('landscape ' + k + ': ' + e.message); }
      g.drawImage(pic, x, y);
      const sq = document.createElement('canvas'); sq.width = 80; sq.height = 80;
      try { LandscapeArt.draw(sq, k); } catch (e) { errors.push('landscape ' + k + ' square: ' + e.message); }
      g.drawImage(sq, x + w - 84, y + h + 4, 40, 40);
      label(g, CNAME[k] + ', and square', x, y + h + 18, { font: '600 13px Segoe UI, Arial, sans-serif' });
    });
    return c;
  }
  // the flags and the icons as images in the page (an image from file:// would taint a canvas): for a screenshot
  function showFiles() {
    const out = document.getElementById('out');
    out.textContent = '';
    document.body.style.margin = '0'; document.body.style.background = BG; document.body.style.font = '13px Segoe UI, Arial, sans-serif';
    const row = (title) => { const d = document.createElement('div'); d.style.padding = '8px 12px'; const t = document.createElement('div'); t.textContent = title; t.style.fontWeight = '600'; t.style.marginBottom = '6px'; d.appendChild(t); out.appendChild(d); return d; };
    const img = (parent, src, w, h, css) => { const i = document.createElement('img'); i.src = src; i.width = w; i.height = h; i.style.marginRight = '14px'; i.style.verticalAlign = 'middle'; Object.assign(i.style, css || {}); parent.appendChild(i); return i; };
    const f = row('Flags: se no fi is es gr, and gb ru for the language switcher');
    for (const k of COUNTRIES.concat(['gb', 'ru'])) img(f, '../art/flag-' + k + '.svg', 90, 60, { boxShadow: '0 0 0 1px #0002' });
    const ic = row('icon.svg at 256, 64, 32, 16 px; icon-maskable.svg, then cropped to the circle of two thirds (what a launcher may show)');
    for (const s of [256, 64, 32, 16]) img(ic, '../icon.svg', s, s);
    img(ic, '../icon-maskable.svg', 256, 256);
    img(ic, '../icon-maskable.svg', 256, 256, { clipPath: 'circle(33.4%)' });
    img(ic, '../icon-maskable.svg', 48, 48, { clipPath: 'circle(33.4%)' });
  }

  const SHEETS = {
    'terrain-north': () => terrain('Sky Hub — the land of Sweden, Norway and Finland: a map patch, the ground colours, the tiles, the trees (zoom 1)', ['se', 'no', 'fi'], 1),
    'terrain-south': () => terrain('Sky Hub — the land of Iceland, Spain and Greece (zoom 1)', ['is', 'es', 'gr'], 1),
    'terrain-zoom': () => terrain('Sky Hub — the map patches of every country zoomed out (0.4)', COUNTRIES, 0.4),
    structures: () => structures(false),
    'structures-night': () => structures(true),
    'structures-build': structuresBuild,
    'terminals-dom': () => terminals('dom'),
    'terminals-intl': () => terminals('intl'),
    'terminals-lcc': () => terminals('lcc'),
    'terminals-night': terminalsNight,
    growth: () => growth(false),
    'growth-brief': () => growth(true),
    tiles,
    terminals: terminalsAll,
    'zoom-0.4': zoomed,
    landscapes
  };

  // the look of every option, alone, against its bounds: the px that fall outside on each side
  function checkBounds() {
    const looks = [];
    for (const t of TYPES) for (const dir of [0, 1, 2, 3]) for (const stage of [null, 0.05, 0.25, 0.6, 0.95]) for (const night of [false, true]) {
      if (!StructureArt.TYPES[t].oriented && dir) continue;
      if (stage !== null && night) continue;
      for (const variant of stage === null ? [0, 1, 2, 3] : [1]) looks.push({ what: 'structure', type: t, o: { dir, stage, night, variant, palette: PALETTES[COUNTRIES[variant % 6]] } });
    }
    for (const kind of ['dom', 'intl', 'lcc']) for (let size = 0; size < 3; size++) for (const dir of [0, 1, 2, 3]) {
      looks.push({ what: 'terminal', o: { kind, size, dir } }, { what: 'terminal', o: { kind, size, dir, night: true } });
      for (const stage of [0.05, 0.25, 0.6, 0.95]) {
        looks.push({ what: 'terminal', o: { kind, size, dir, stage } });
        if (size) looks.push({ what: 'terminal', o: { kind, size, dir, stage, from: size - 1 } });
      }
    }
    // session 2: the roofless terminals (half and full equipment, by night, growing) and snow on everything
    if (typeof InteriorSheets !== 'undefined') looks.push(...InteriorSheets.looks());
    for (const k of COUNTRIES) for (let v = 0; v < 8; v++) {
      const pal = PALETTES[k];
      looks.push({ what: 'tile', kind: 'forest', pal, variant: v }, { what: 'tile', kind: 'hill', pal, variant: v });
      for (const d of [0, 0.2, 0.45, 0.7, 1]) looks.push({ what: 'tile', kind: 'town', pal, variant: v, density: d });
      for (let h = 1; h <= 3; h++) looks.push({ what: 'tile', kind: 'mountain', pal, variant: v, height: h });
    }
    const out = [], M = 60;
    for (const s of looks) {
      if (s.o && !s.o.palette) s.o.palette = PALETTES.se;
      const I = info(s), bw = (I.w + I.h) * 32, bh = I.top + (I.w + I.h) * 16;
      const [c, g] = canvas(bw + 2 * M, bh + 2 * M, 'rgba(0,0,0,0)');
      g.clearRect(0, 0, c.width, c.height);
      g.translate(M + I.h * 32, M + I.top);
      try { paint(g, s); } catch (e) { errors.push(nameOf(s) + ': ' + e.message); continue; }
      const d = g.getImageData(0, 0, c.width, c.height).data, over = { left: 0, right: 0, top: 0, bottom: 0 };
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3] < 40) continue;
        if (x < M - 1) over.left = Math.max(over.left, M - x);
        if (x > M + bw) over.right = Math.max(over.right, x - M - bw);
        if (y < M - 1) over.top = Math.max(over.top, M - y);
        if (y > M + bh) over.bottom = Math.max(over.bottom, y - M - bh);
      }
      if (over.left || over.right || over.top || over.bottom) out.push(Object.assign({ name: nameOf(s) }, over));
    }
    return { looks: looks.length, out };
  }

  // a sheet as a PNG data URL, its colours cut to `bits` per channel (5 by default) to keep the file small
  function png(name, bits) {
    const c = SHEETS[name](), mask = (0xFF << (8 - (bits || 5))) & 0xFF;
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { d[i] &= mask; d[i + 1] &= mask; d[i + 2] &= mask; }
    g.putImageData(im, 0, 0);
    return c.toDataURL('image/png');
  }
  // one look alone, scaled (a close-up for debugging): s as in info(), e.g. { what: 'terminal', o: { kind: 'dom', size: 1 } }
  function look(s, zoom, night) {
    if (s.o && !s.o.palette) s.o.palette = PALETTES[s.o.country || 'se'];
    if (s.what === 'tile' && !s.pal) s.pal = PALETTES[s.country || 'se'];
    const [w, h] = sizeOf(s, zoom), [c, g] = canvas(w + 16, h + 16, night ? BG_NIGHT : BG);
    place(g, s, 8, 8, zoom, night);
    return c.toDataURL('image/png');
  }
  window.addEventListener('load', () => {
    if (location.hash === '#none') return;
    const out = document.getElementById('out');
    for (const n of Object.keys(SHEETS)) { const c = SHEETS[n](); c.style.display = 'block'; c.style.marginBottom = '12px'; out.appendChild(c); }
  });
  // more sheets from another part of the page (the session 2 sheets below: aircraft, vehicles, people, emblems)
  const add = (name, fn) => { SHEETS[name] = fn; };
  return { setScale: (k) => { SCALE = k; }, getScale: () => SCALE, names: () => Object.keys(SHEETS), render: (n) => SHEETS[n](), png, look, checkBounds, showFiles, errors, add, canvas, label, grid, info };
})();

// ---------- session 2: aircraft, vehicles, people, emblems and signs ----------
// The sim's data/aircraft.js, data/airlines.js and data/brands.js do not exist yet when these sheets are made, so the
// page keeps sample tables in their formats (spec/contracts.md § 6): the 15 types with their drawing fields (real
// dimensions), a dozen real airlines' liveries (simplified, made for the game, never copied logos) and a few brands.
// They stand in for the real tables only when those are not loaded.
//
//   SpriteSheets.check() → { looks, out: [{ name, left, right, top, bottom }] }  every aircraft (8 headings, day and
//     night, with its shadow), vehicle (16 headings, night, loads), jet bridge and person drawn alone against the
//     size its art module gives (AircraftArt.size, VehicleArt.size / bridgeSize, PeopleArt.BOX): the px outside
const SpriteSheets = (() => {
  const SAMPLE_AIRCRAFT = {
    atr72: { name: 'ATR 72-600', span: 27.05, length: 27.17, engines: 'prop', engineCount: 2, mount: 'wing', wing: 'high', tail: 't', decks: 1, cargo: false },
    dh8d: { name: 'De Havilland Dash 8-400', span: 28.4, length: 32.8, engines: 'prop', engineCount: 2, mount: 'wing', wing: 'high', tail: 't', decks: 1, cargo: false },
    e190: { name: 'Embraer E190', span: 28.72, length: 36.24, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    a220: { name: 'Airbus A220-300', span: 35.1, length: 38.7, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    a320: { name: 'Airbus A320neo', span: 35.8, length: 37.57, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    a321: { name: 'Airbus A321neo', span: 35.8, length: 44.51, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    b738: { name: 'Boeing 737-800', span: 35.79, length: 39.47, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    b38m: { name: 'Boeing 737 MAX 8', span: 35.92, length: 39.52, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    a330: { name: 'Airbus A330-300', span: 60.3, length: 63.66, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    b789: { name: 'Boeing 787-9', span: 60.12, length: 62.81, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    b77w: { name: 'Boeing 777-300ER', span: 64.8, length: 73.86, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    a359: { name: 'Airbus A350-900', span: 64.75, length: 66.8, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false },
    a388: { name: 'Airbus A380-800', span: 79.75, length: 72.72, engines: 'jet', engineCount: 4, mount: 'wing', wing: 'low', tail: 'low', decks: 2, cargo: false },
    b748f: { name: 'Boeing 747-8F', span: 68.4, length: 76.25, engines: 'jet', engineCount: 4, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: true },
    gl7t: { name: 'Bombardier Global 7500', span: 31.7, length: 33.8, engines: 'jet', engineCount: 2, mount: 'tail', wing: 'low', tail: 't', decks: 1, cargo: false }
  };
  // arlanda-rising's livery format without from/to: { top, belly, line, line2, tail, titles, emblem } (+ nose, engine)
  const SAMPLE_LIVERIES = {
    sas: { name: 'SAS', top: '#f6f7f8', belly: '#d3dbe6', line: '#f6f7f8', tail: '#0d1f5c', engine: '#0d1f5c', titles: 'SAS', emblem: ['text', 'SAS', '#ffffff'] },
    norwegian: { name: 'Norwegian', top: '#f7f7f7', belly: '#e3e5e7', line: '#f7f7f7', tail: '#d81939', nose: '#d81939', titles: 'norwegian', emblem: ['hero', '#f1dfcf', '#d81939'] },
    finnair: { name: 'Finnair', top: '#f7f8f9', belly: '#e6e9ec', line: '#f7f8f9', tail: '#f7f8f9', titles: 'FINNAIR', emblem: ['text', 'F', '#0b1560', 'plain'] },
    icelandair: { name: 'Icelandair', top: '#f5f6f7', belly: '#11335f', line: '#f0b323', tail: '#11335f', titles: 'ICELANDAIR', emblem: ['swoosh', '#f0b323'] },
    wideroe: { name: 'Widerøe', top: '#f7f8f8', belly: '#e1e6e8', line: '#1f8a8a', line2: '#9fd3d0', tail: '#1c5c74', titles: 'WIDERØE', emblem: ['bands', ['#ffffff', '#62c0c8']] },
    iberia: { name: 'Iberia', top: '#f7f7f7', belly: '#e9e9e9', line: '#f7f7f7', tail: '#d7192d', titles: 'IBERIA', emblem: ['bands', ['#f9b000', '#f47a20']] },
    vueling: { name: 'Vueling', top: '#f8f8f8', belly: '#8d8f91', line: '#ffcc00', tail: '#ffcc00', titles: 'vueling', emblem: ['text', 'V', '#585a5c', 'plain'] },
    aegean: { name: 'Aegean', top: '#f7f8fa', belly: '#e4e8ee', line: '#f7f8fa', tail: '#0b2e6f', titles: 'AEGEAN', emblem: ['bird', '#7fb8ea'] },
    ryanair: { name: 'Ryanair', top: '#f7f8fa', belly: '#073590', line: '#f1c933', tail: '#073590', titles: 'RYANAIR', emblem: ['harp', '#f1c933'] },
    easyjet: { name: 'easyJet', top: '#f8f8f8', belly: '#ff6600', line: '#f8f8f8', tail: '#ff6600', titles: 'easyJet', emblem: ['text', 'easyJet', '#ffffff', 'lower'] },
    wizz: { name: 'Wizz Air', top: '#f8f8f8', belly: '#c6007e', line: '#f8f8f8', tail: '#c6007e', engine: '#2a1a5e', titles: 'WIZZ', emblem: ['text', 'W', '#ffffff', 'plain'] },
    lufthansa: { name: 'Lufthansa', top: '#f8f8f8', belly: '#eceff2', line: '#f8f8f8', tail: '#0a1d3f', engine: '#0a1d3f', titles: 'Lufthansa', emblem: ['ring', '#ffffff'] },
    emirates: { name: 'Emirates', top: '#f8f8f7', belly: '#ebe9e5', line: '#f8f8f7', tail: '#f8f8f7', titles: 'Emirates', emblem: ['flag', 'ae'] },
    qatar: { name: 'Qatar Airways', top: '#eeedeb', belly: '#d8d4cf', line: '#eeedeb', tail: '#5c0632', titles: 'QATAR', emblem: ['oryx', '#ffffff'] },
    dhl: { name: 'DHL', top: '#ffcc00', belly: '#ffcc00', line: '#d40511', tail: '#ffcc00', engine: '#ffcc00', titles: 'DHL', emblem: ['text', 'DHL', '#d40511'] },
    bizjet: { name: 'a private jet', top: '#f6f6f4', belly: '#c9ced3', line: '#7a8794', line2: '#b88a3c', tail: '#f6f6f4', emblem: null },
    bizjet2: { name: 'a private jet, dark', top: '#f4f4f2', belly: '#1f2c3d', line: '#1f2c3d', line2: '#c3a15a', tail: '#1f2c3d', emblem: ['text', 'G', '#c3a15a', 'serif'] }
  };
  // the four liveries each type is shown in
  const PAIRS = {
    atr72: ['aegean', 'finnair', 'iberia', 'sas'], dh8d: ['wideroe', 'sas', 'icelandair', 'aegean'],
    e190: ['wideroe', 'finnair', 'lufthansa', 'iberia'], a220: ['lufthansa', 'aegean', 'iberia', 'sas'],
    a320: ['sas', 'vueling', 'easyjet', 'wizz'], a321: ['finnair', 'aegean', 'wizz', 'iberia'],
    b738: ['norwegian', 'ryanair', 'icelandair', 'sas'], b38m: ['ryanair', 'icelandair', 'norwegian', 'sas'],
    a330: ['finnair', 'iberia', 'lufthansa', 'qatar'], b789: ['norwegian', 'qatar', 'icelandair', 'lufthansa'],
    b77w: ['emirates', 'qatar', 'lufthansa', 'sas'], a359: ['finnair', 'qatar', 'iberia', 'lufthansa'],
    a388: ['emirates', 'qatar', 'lufthansa', 'emirates'], b748f: ['dhl', 'lufthansa', 'qatar', 'emirates'],
    gl7t: ['bizjet', 'bizjet2', 'bizjet', 'bizjet2']
  };
  // the brands' format: sign [background, text], glyph, name
  const SAMPLE_BRANDS = {
    pressbyran: { name: 'Pressbyrån', sign: ['#d71920', '#ffffff'], glyph: 'P' },
    espresso: { name: 'Espresso House', sign: ['#8e1b2a', '#ffffff'], glyph: 'E' },
    narvesen: { name: 'Narvesen', sign: ['#e30613', '#ffffff'], glyph: 'N' },
    rkioski: { name: 'R-kioski', sign: ['#004a99', '#ffffff'], glyph: 'R' },
    starbucks: { name: 'Starbucks', sign: ['#00704a', '#ffffff'], glyph: 'S' },
    burgerking: { name: 'Burger King', sign: ['#f5ebdc', '#d62300'], glyph: 'BK' },
    everest: { name: 'Everest', sign: ['#1d3f8f', '#ffffff'], glyph: 'E' },
    hertz: { name: 'Hertz', sign: ['#ffd100', '#1a1a1a'], glyph: 'H' },
    avis: { name: 'Avis', sign: ['#d4002a', '#ffffff'], glyph: 'A' },
    marimekko: { name: 'Marimekko', sign: ['#ffffff', '#1a1a1a'], glyph: 'M' }
  };
  if (typeof AIRCRAFT === 'undefined') window.AIRCRAFT = SAMPLE_AIRCRAFT;
  if (typeof BRANDS === 'undefined') window.BRANDS = SAMPLE_BRANDS;
  const TYPES = Object.keys(SAMPLE_AIRCRAFT);
  const VTYPES = ['fuelTruck', 'bagTug', 'bagCart', 'pushTug', 'catering', 'stairs', 'paxBus', 'coach', 'car', 'taxi', 'plough', 'sweeper', 'fireTruck', 'deicer', 'followMe', 'loader', 'gpu'];
  const KINDS = ['pax', 'business', 'tourist', 'child', 'worker', 'crew'];
  const HDG = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k * Math.PI / 4);
  const BG = '#efece4', APRON = '#c4c4bc', GRASS = '#6f9a4e', NIGHT = '#1c2333', INK = '#3a3a3a';
  const errors = ArtSheet.errors;
  const liv = (id) => SAMPLE_LIVERIES[id];
  const AZ = () => (typeof AircraftArt !== 'undefined' ? AircraftArt.Z_PER_M : 1);

  // a sprite's box around its origin at a heading: { l, r, t, b } px at zoom 1
  function acBox(type, hdg, lift) {
    const s = AircraftArt.shape(type), ch = Math.cos(hdg), sh = Math.sin(hdg);
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (const [x, y] of [[-s.B / 2, -s.L / 2], [s.B / 2, -s.L / 2], [s.B / 2, s.L / 2], [-s.B / 2, s.L / 2]]) {
      const U = y * ch - x * sh, V = y * sh + x * ch, px = (U - V) * 0.64, py = (U + V) * 0.32;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    return { l: -x0 + 4, r: x1 + 4, t: -y0 + (s.top0 + s.fin + (s.hump ? s.hump[1] : 0)) * AZ() + 4 + (lift || 0), b: y1 + 4 };
  }
  const sq = (r) => ({ l: r, r, t: r, b: r });
  const acCell = (type, livId, hdg, o, lab) => ({
    box: acBox(type, hdg, o && o.lift), label: lab,
    paint: (g) => {
      if (o && o.lift) { AircraftArt.shadow(g, type, hdg); g.translate(0, -o.lift); AircraftArt.draw(g, type, liv(livId), hdg, Object.assign({}, o, { shadow: false })); }
      else AircraftArt.draw(g, type, liv(livId), hdg, Object.assign({ shadow: true }, o));
    }
  });

  // a sheet of centred sprites in sections: [{ title, zoom, night, bg, rows: [{ title, cells: [{ box, paint, label }] }] }]
  function sheet(title, sections, maxW) {
    maxW = maxW || 2000;
    const gap = 10, lh = 14, plan = [];
    let y = 36, W = 0;
    for (const sec of sections) {
      const z = sec.zoom, y0 = y, rows = [];
      y += 24;
      for (const row of sec.rows) {
        const ry = y;
        if (row.title) y += 18;
        let x = 12, rh = 0;
        const cells = [];
        for (const cell of row.cells) {
          const bw = (cell.box.l + cell.box.r) * z, w = Math.max(bw, (cell.label || '').length * 5.4), h = (cell.box.t + cell.box.b) * z;
          if (x > 12 && x + w > maxW) { y += rh + lh + gap; x = 12; rh = 0; }
          cells.push({ cell, x, y, w, h, dx: (w - bw) / 2 });
          x += w + gap; rh = Math.max(rh, h); W = Math.max(W, x);
        }
        rows.push({ row, ry, cells });
        y += rh + lh + gap;
      }
      plan.push({ sec, y0, y1: y, rows });
      y += 8;
    }
    const [c, g] = ArtSheet.canvas(Math.max(W + 4, title.length * 7.4 + 24), y + 4, BG);
    ArtSheet.label(g, title, 12, 22, { font: '600 15px Segoe UI, Arial, sans-serif' });
    for (const P of plan) {
      const s = P.sec, dark = !!s.night;
      g.fillStyle = s.bg || (dark ? NIGHT : APRON);
      g.fillRect(6, P.y0, c.width - 12, P.y1 - P.y0);
      const ink = dark ? '#d8dde6' : INK, sub = dark ? '#aab3c0' : '#5a5550';
      ArtSheet.label(g, s.title, 12, P.y0 + 17, { font: '600 13px Segoe UI, Arial, sans-serif', color: ink });
      for (const R of P.rows) {
        if (R.row.title) ArtSheet.label(g, R.row.title, 12, R.ry + 13, { font: '600 11px Segoe UI, Arial, sans-serif', color: ink });
        for (const C of R.cells) {
          g.save();
          g.translate(C.x + C.dx + C.cell.box.l * s.zoom, C.y + C.cell.box.t * s.zoom);
          g.scale(s.zoom, s.zoom);
          try { C.cell.paint(g); } catch (e) { errors.push((C.cell.label || '?') + ': ' + (e && e.stack || e)); }
          g.restore();
          if (C.cell.label) ArtSheet.label(g, C.cell.label, C.x + C.w / 2, C.y + C.h + 11, { align: 'center', font: '10px Segoe UI, Arial, sans-serif', color: sub });
        }
      }
    }
    return c;
  }

  // ---------- aircraft ----------
  // a leaner set (fewer close-ups, smaller zooms) when window.ART_LEAN is set; the committed set is written with 256
  // colours (png8) and needs it no more
  const lean = () => !!window.ART_LEAN;
  function aircraft(full) {
    const sections = [], z2 = lean() ? [HDG[1]] : [HDG[1], HDG[6]];
    sections.push({
      title: 'By day, zoom 1: eight headings (0, 45°, … 315° from +u), the four liveries in turn; on the ground with its shadow',
      // two types a row
      zoom: 1, rows: TYPES.filter((t, i) => i % 2 === 0).map((t, i) => {
        const two = TYPES.slice(i * 2, i * 2 + 2);
        return { title: two.map((v) => v + ' · ' + SAMPLE_AIRCRAFT[v].name + ' (' + SAMPLE_AIRCRAFT[v].length + ' × ' + SAMPLE_AIRCRAFT[v].span + ' m)').join(', then '),
          cells: two.flatMap((v) => HDG.map((h, k) => acCell(v, PAIRS[v][k % 4], h, {}, PAIRS[v][k % 4] + ' ' + k * 45 + '°'))) };
      })
    });
    sections.push({
      title: 'At night, zoom 1: navigation lights (red left, green right, white tail), the beacons, the cabin lit', zoom: 1, night: true,
      rows: [{ cells: TYPES.flatMap((t, i) => (full ? HDG : lean() ? [HDG[i % 2 ? 6 : 1]] : [HDG[1], HDG[6]]).map((h, k) => acCell(t, PAIRS[t][k % 4], h, { night: true }, t))) }]
    });
    sections.push({
      title: 'In the air: the shadow on the ground, the aircraft raised 40 px (zoom 1)', zoom: 1, bg: GRASS,
      rows: [{ cells: ['atr72', 'a320', 'b789', 'a388', 'gl7t'].map((t, k) => acCell(t, PAIRS[t][k % 4], HDG[(k * 3 + 1) % 8], { lift: 40 }, t + ' climbing')) }]
    });
    sections.push({
      title: 'Zoom 2: each type at ' + (z2.length > 1 ? 'two headings' : 'a heading'), zoom: 2,
      rows: [{ cells: TYPES.flatMap((t, i) => z2.map((h, k) => acCell(t, PAIRS[t][(k + i) % 2], z2.length > 1 ? h : HDG[i % 2 ? 6 : 1], { scale: 2 }, t + ' ' + PAIRS[t][(k + i) % 2]))) }]
    });
    return sheet('Sky Hub — AircraftArt: the 15 types to scale (1 tile = 50 m), sample liveries', sections, full ? 2600 : 2100);
  }
  function aircraftZoom3() {
    return sheet('Sky Hub — AircraftArt close up (zoom 3)', [{
      title: 'Zoom 3, heading 45° and 300°', zoom: 3,
      rows: [{ cells: TYPES.flatMap((t) => [acCell(t, PAIRS[t][2], HDG[1], { scale: 3 }, t + ' ' + PAIRS[t][2]), acCell(t, PAIRS[t][3], 300 / 180 * Math.PI, { scale: 3 }, t + ' ' + PAIRS[t][3])]) }]
    }], 2600);
  }

  // ---------- vehicles, the jet bridge, people ----------
  function boxOf(pts, up) {
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    return { l: -x0 + 3, r: x1 + 3, t: -y0 + up + 3, b: y1 + 3 };
  }
  function vBox(t, hdg, night) {
    const d = VehicleArt.dims(t), f = d.length / 2 + (night ? 6.5 : 0.5), w = d.halfWidth + (night ? 2 : 0.3);
    return boxOf([[-d.length / 2 - 0.5, -w], [f, -w], [f, w], [-d.length / 2 - 0.5, w]].map(([a, b]) => VehicleArt.offset(hdg, a, b)), d.height * VehicleArt.Z_PER_M + (night ? 2.5 : 0));
  }
  const vCell = (t, hdg, o, lab) => ({ box: vBox(t, hdg, o && o.night), label: lab, paint: (g) => VehicleArt.draw(g, t, hdg, o) });
  // a baggage train as the renderer would place it: the tug, then the carts behind it, drawn back to front
  function trainCell(hdg, carts, loads, night, lab) {
    const L = VehicleArt.LENGTH, items = [{ a: 0, t: 'bagTug' }];
    for (let i = 0; i < carts; i++) items.push({ a: -(L.bagTug / 2 + 0.6 + (i + 0.5) * (L.bagCart + 0.6)), t: 'bagCart', load: loads[i % loads.length] });
    const back = L.bagTug / 2 + carts * (L.bagCart + 0.6) + 1;
    const box = boxOf([[-back, -1.5], [L.bagTug / 2 + 1, -1.5], [L.bagTug / 2 + 1, 1.5], [-back, 1.5]].map(([a, b]) => VehicleArt.offset(hdg, a, b)), 2.5 * VehicleArt.Z_PER_M);
    return { box, label: lab, paint: (g) => {
      items.map((it) => ({ it, p: VehicleArt.offset(hdg, it.a, 0) })).sort((x, y) => x.p[1] - y.p[1]).forEach(({ it, p }) => {
        g.save(); g.translate(p[0], p[1]); VehicleArt.draw(g, it.t, hdg, { night, load: it.load, variant: 1 }); g.restore();
      });
    } };
  }
  const bCell = (o, lab) => {
    const R = VehicleArt.bridgeReach(o) + 1;
    return { box: boxOf([[-3, -3], [R, -3], [R, 3], [-3, 3]].map(([a, b]) => VehicleArt.offset(o.hdg, a, b)), ((o.z == null ? 4 : o.z) + 3.3) * VehicleArt.Z_PER_M + 3), label: lab, paint: (g) => VehicleArt.jetbridge(g, o) };
  };
  const pCell = (kind, v, f, o, lab) => ({ box: PeopleArt.BOX, label: lab, paint: (g) => PeopleArt.person(g, kind, v, f, o) });

  // an aircraft at a stand with its turnaround round it, everything placed in map metres and drawn back to front
  function standCell(type, livId, night, lab) {
    const hdg = Math.PI, s = AircraftArt.shape(type), d = AircraftArt.door(type);
    const ch = Math.cos(hdg), sh = Math.sin(hdg), W = (x, y) => [y * ch - x * sh, y * sh + x * ch];
    const items = [];
    const at = (U, V, fn) => items.push({ U, V, fn });
    at(0, 0, (g) => AircraftArt.draw(g, type, liv(livId), hdg, { night, shadow: true, scale: 2 }));
    // the jet bridge from a rotunda ahead and to the left of the nose, to the front left door
    const [dU, dV] = W(d.x, d.y), rU = dU - 14, rV = dV + 16, dist = Math.hypot(dU - rU, dV - rV);
    const bo = { length: dist / 50 / 0.95, hdg: Math.atan2(dV - rV, dU - rU), z: d.z, night };
    bo.extended = Math.max(0, Math.min(1, ((dist - 2.1) / (bo.length * 50) - 0.55) / 0.45));
    at(rU, rV, (g) => VehicleArt.jetbridge(g, bo));
    // the belt loader at the rear hold on the near side, the baggage train behind it, the workers
    const [hU, hV] = W(-s.dia / 2 - 4.2, -s.L * 0.2), lh = Math.atan2(-W(1, 0)[1], -W(1, 0)[0]);
    at(hU, hV, (g) => VehicleArt.draw(g, 'loader', lh + Math.PI, { night, load: 1, variant: 0 }));
    const [tU, tV] = W(-s.dia / 2 - 11, -s.L * 0.12);
    at(tU, tV, (g) => VehicleArt.draw(g, 'bagTug', hdg, { night, variant: 0 }));
    for (let i = 0; i < 3; i++) { const [cU, cV] = W(-s.dia / 2 - 11, -s.L * 0.12 - 3.4 - i * 4.3); at(cU, cV, (g) => VehicleArt.draw(g, 'bagCart', hdg, { night, load: [1, 0.6, 0.2][i], variant: i })); }
    // the fuel truck under the far wing, the catering truck at the far rear door, the GPU by the nose
    const [fU, fV] = W(s.B * 0.22, s.L / 2 - s.wingAt * s.L + 3); at(fU, fV, (g) => VehicleArt.draw(g, 'fuelTruck', hdg + Math.PI / 2, { night }));
    const [kU, kV] = W(s.dia / 2 + 4.5, -s.L * 0.36); at(kU, kV, (g) => VehicleArt.draw(g, 'catering', hdg - Math.PI / 2, { night, load: 1, variant: 1 }));
    const [gU, gV] = W(-3.5, s.L / 2 - 4); at(gU, gV, (g) => VehicleArt.draw(g, 'gpu', hdg + 0.4, { night }));
    const [pU, pV] = W(0, s.L / 2 + 6); at(pU, pV, (g) => VehicleArt.draw(g, 'pushTug', hdg + Math.PI, { night }));
    // people: the workers by the hold and the nose, a pilot walking round the aircraft
    [[-s.dia / 2 - 2.2, -s.L * 0.24, 'worker', 0, 1], [-s.dia / 2 - 7, -s.L * 0.16, 'worker', 1, 2], [-s.dia / 2 - 7.5, -s.L * 0.27, 'worker', 2, 0],
      [-2.5, s.L / 2 + 2, 'worker', 3, 3], [-s.dia / 2 - 3, s.L * 0.05, 'crew', 0, 1], [s.dia / 2 + 3, -s.L * 0.3, 'worker', 4, 1]]
      .forEach(([x, y, kind, v, f]) => { const [U, V] = W(x, y); at(U, V, (g) => PeopleArt.person(g, kind, v, f, { night })); });
    items.sort((a, b) => a.U + a.V - (b.U + b.V));
    const R = Math.hypot(s.L / 2 + 14, s.B / 2 + 4);
    return { box: { l: R * 0.8, r: R * 0.8, t: R * 0.4 + 12, b: R * 0.4 }, label: lab, paint: (g) => {
      for (const it of items) { g.save(); g.translate((it.U - it.V) * 0.64, (it.U + it.V) * 0.32); it.fn(g); g.restore(); }
    } };
  }

  function vehicles(full) {
    const sections = [], vz = full ? 6 : lean() ? 3 : 4;
    sections.push({
      title: 'Every vehicle at eight headings (zoom ' + vz + '; the variant goes with the heading, loads on the odd ones)', zoom: vz,
      // two vehicles a row
      rows: VTYPES.filter((t, i) => i % 2 === 0).map((t, i) => {
        const two = VTYPES.slice(i * 2, i * 2 + 2);
        return { title: two.map((v) => v + ' (' + VehicleArt.LENGTH[v] + ' m)').join(', then '), cells: two.flatMap((v) => HDG.map((h, k) => vCell(v, h, { variant: k, load: k % 2 ? 1 : 0 }, k * 45 + '°'))) };
      })
    });
    sections.push({ title: 'At night (zoom 3): headlights and their pool of light, tail lights, the amber beacons', zoom: 3, night: true,
      rows: [{ cells: VTYPES.flatMap((t) => [vCell(t, HDG[1], { night: true, variant: 2 }, t), vCell(t, HDG[6], { night: true, variant: 3, load: 1 }, '')]) }] });
    sections.push({ title: 'A baggage train placed by VehicleArt.offset: a tug and three carts, loads 1, 0.6, 0.2 (zoom 3)', zoom: 3,
      rows: [{ cells: [HDG[0], HDG[3], HDG[5], HDG[6]].map((h, k) => trainCell(h, 3, [1, 0.6, 0.2], false, k ? '' : 'tug + 3 carts')) }] });
    sections.push({ title: 'The jet bridge (1 tile at full length) extending: 0, 0.5, 1 — from its rotunda at the origin (zoom ' + (lean() ? 1.5 : 2) + ')', zoom: lean() ? 1.5 : 2,
      rows: [{ cells: [0, 3, 5, 6].flatMap((k) => [0, 0.5, 1].map((e) => bCell({ length: 1, hdg: HDG[k], extended: e }, k * 45 + '° ext ' + e))
        .concat([bCell({ length: 1, hdg: HDG[k], extended: 1, night: true }, 'night')])) }] });
    sections.push({ title: 'People (zoom ' + (lean() ? 4 : 6) + '): six variants of each kind, the frames 0–3 in turn; then at zoom 1 and 2, and at night', zoom: lean() ? 4 : 6,
      rows: [0, 2, 4].map((i) => ({ title: KINDS[i] + ', then ' + KINDS[i + 1], cells: KINDS.slice(i, i + 2).flatMap((kind) => [0, 1, 2, 3, 4, 5].map((v) => pCell(kind, v, v % 4, null, 'v' + v + ' f' + (v % 4))).concat([0, 1, 2, 3].map((f) => pCell(kind, 0, f, null, 'f' + f)))) })) });
    sections.push({ title: 'People at zoom 1 and 2 (the size they are in the game) and at night', zoom: 2,
      rows: [{ cells: KINDS.flatMap((kind) => [0, 1, 2].map((v) => pCell(kind, v, v, null, ''))) }] });
    sections.push({ title: '', zoom: 1, rows: [{ cells: KINDS.flatMap((kind) => [0, 1, 2, 3].map((v) => pCell(kind, v, v, null, ''))) }] });
    sections.push({ title: 'night', zoom: 3, night: true, rows: [{ cells: KINDS.flatMap((kind) => [0, 1].map((v) => pCell(kind, v, v + 1, { night: true }, kind))) }] });
    sections.push({ title: 'A stand: an A320 with its jet bridge and turnaround — zoom ' + (lean() ? 2 : 3) + ', and the same at zoom 1 and at night', zoom: lean() ? 2 : 3,
      rows: [{ cells: [standCell('a320', 'sas', false, 'a320'), standCell('b789', 'norwegian', false, 'b789')] }] });
    sections.push({ title: '', zoom: 1, rows: [{ cells: [standCell('a320', 'sas', false, 'zoom 1'), standCell('b738', 'ryanair', false, ''), standCell('a320', 'sas', true, 'night')] }] });
    return sheet('Sky Hub — VehicleArt and PeopleArt: the vehicles to scale (1 tile = 50 m), the jet bridge, people, a stand', sections, full ? 2600 : 2000);
  }

  // ---------- emblems, card logos, the fins, the brands' signs ----------
  function emblems() {
    const ids = Object.keys(SAMPLE_LIVERIES), col = 118;
    const [c, g] = ArtSheet.canvas(1220, 1000, BG);
    const lab = (t, x, y, o) => ArtSheet.label(g, t, x, y, Object.assign({ font: '10px Segoe UI, Arial, sans-serif', color: '#5a5550', align: 'center' }, o || {}));
    ArtSheet.label(g, 'Sky Hub — EmblemArt (the card logos and the emblems alone, by EmblemArt.logo and .draw), the fins at zoom 4, BrandArt signs', 12, 22, { font: '600 15px Segoe UI, Arial, sans-serif' });
    ids.forEach((id, i) => {
      const L = liv(id), x = 12 + (i % 9) * col, y = 44 + Math.floor(i / 9) * 150;
      try {
        EmblemArt.logo(g, L, x, y, 64);
        EmblemArt.logo(g, L, x + 70, y, 32);
        EmblemArt.logo(g, L, x + 70, y + 38, 20);
        g.fillStyle = L.tail; g.fillRect(x, y + 72, 100, 48);
        if (L.emblem) EmblemArt.draw(g, L.emblem, x + 50, y + 96, 34);
      } catch (e) { errors.push('emblem ' + id + ': ' + e.message); }
      lab(L.name, x + 50, y + 134);
    });
    // the fins: each livery on a narrow-body seen from the side, zoom 4
    const fz = lean() ? 3 : 4, cw = fz * 48, ch = fz * 28, per = Math.floor(1200 / (cw + 6)), nr = Math.ceil(ids.length / per);
    ArtSheet.label(g, 'The fins at zoom ' + fz + ' (an A320 seen from its left and from its right), and the titles on the side', 12, 352, { font: '600 13px Segoe UI, Arial, sans-serif' });
    ids.forEach((id, i) => {
      const x = 12 + (i % per) * (cw + 6), y = 362 + Math.floor(i / per) * (ch + 8), t = id.startsWith('biz') ? 'gl7t' : 'a320';
      g.save(); g.fillStyle = APRON; g.fillRect(x, y, cw, ch); g.beginPath(); g.rect(x, y, cw, ch); g.clip();
      g.translate(x + cw / 2, y + ch * 0.66); g.scale(fz, fz);
      try { AircraftArt.draw(g, t, liv(id), i % 2 ? -Math.PI / 4 : 3 * Math.PI / 4, { scale: fz, shadow: true }); } catch (e) { errors.push('fin ' + id + ': ' + e.message); }
      g.restore();
      lab(id, x + cw / 2, y + ch - 4);
    });
    // the brands' signs at three sizes
    const by = 362 + nr * (ch + 8) + 20;
    ArtSheet.label(g, 'BrandArt.sign at 160 × 40, 110 × 26 and 30 × 30 (the disc alone)', 12, by, { font: '600 13px Segoe UI, Arial, sans-serif' });
    Object.keys(SAMPLE_BRANDS).forEach((id, i) => {
      const x = 12 + (i % 5) * 236, y = by + 12 + Math.floor(i / 5) * 50;
      try {
        BrandArt.sign(g, SAMPLE_BRANDS[id], x, y, 160, 40);
        BrandArt.sign(g, id, x + 168, y + 5, 30, 30);
        BrandArt.sign(g, SAMPLE_BRANDS[id], 12 + i * 118, by + 12 + 2 * 50, 110, 26);
      } catch (e) { errors.push('brand ' + id + ': ' + e.message); }
    });
    // crop to what was drawn
    const H = by + 12 + 2 * 50 + 36, out = ArtSheet.canvas(c.width, H, BG);
    out[1].drawImage(c, 0, 0);
    return out[0];
  }

  // ---------- registering ----------
  const add = (n, f) => ArtSheet.add(n, f);
  add('aircraft', () => aircraft(false));
  add('aircraft-full', () => aircraft(true));
  add('aircraft-zoom3', aircraftZoom3);
  add('vehicles', () => vehicles(false));
  add('vehicles-full', () => vehicles(true));
  add('emblems', emblems);

  // ---------- the check: every look alone against its size ----------
  function check() {
    const looks = [];
    for (const t of TYPES) {
      const r = AircraftArt.size(t).r;
      for (const h of HDG.concat([0.3, 2.9, 4.4])) for (const night of [false, true]) {
        looks.push({ name: t + ' ' + Math.round(h * 180 / Math.PI) + (night ? ' night' : ''), r, paint: (g) => AircraftArt.draw(g, t, liv(PAIRS[t][0]), h, { night, shadow: true, scale: 1 }) });
      }
    }
    if (typeof VehicleArt !== 'undefined') {
      for (const v of VTYPES) {
        const r = VehicleArt.size(v).r;
        for (let k = 0; k < 16; k++) for (const night of [false, true]) {
          const h = k * Math.PI / 8;
          looks.push({ name: v + ' ' + k + (night ? ' night' : ''), r, paint: (g) => VehicleArt.draw(g, v, h, { night, variant: k, load: 1 }) });
        }
      }
      for (const len of [1, 1.5]) for (const ext of [0, 1]) for (let k = 0; k < 8; k++) {
        const o = { length: len, hdg: k * Math.PI / 4, extended: ext, night: k % 2 === 1 };
        looks.push({ name: 'jetbridge ' + len + ' ' + ext + ' ' + k, r: VehicleArt.bridgeSize(o).r, paint: (g) => VehicleArt.jetbridge(g, o) });
      }
    }
    if (typeof PeopleArt !== 'undefined') {
      const B = PeopleArt.BOX;
      for (const kind of KINDS) for (let v = 0; v < 6; v++) for (let f = 0; f < 4; f++) {
        looks.push({ name: kind + ' v' + v + ' f' + f, box: B, paint: (g) => PeopleArt.person(g, kind, v, f) });
      }
    }
    const out = [], M = 40;
    for (const L of looks) {
      const b = L.box || sq(L.r), w = b.l + b.r, h = b.t + b.b;
      const [c, g] = ArtSheet.canvas(w + 2 * M, h + 2 * M, 'rgba(0,0,0,0)');
      g.clearRect(0, 0, c.width, c.height);
      g.translate(M + b.l, M + b.t);
      try { L.paint(g); } catch (e) { errors.push(L.name + ': ' + e.message); continue; }
      const d = g.getImageData(0, 0, c.width, c.height).data, over = { left: 0, right: 0, top: 0, bottom: 0 };
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3] < 40) continue;
        if (x < M - 1) over.left = Math.max(over.left, M - x);
        if (x > M + w) over.right = Math.max(over.right, x - M - w);
        if (y < M - 1) over.top = Math.max(over.top, M - y);
        if (y > M + h) over.bottom = Math.max(over.bottom, y - M - h);
      }
      if (over.left || over.right || over.top || over.bottom) out.push(Object.assign({ name: L.name }, over));
    }
    return { looks: looks.length, out };
  }

  // ---------- a sheet as a 256-colour PNG (the committed set stays small) ----------
  // The colours cut to 5 bits a channel, the 256 most used kept as the palette and every other mapped to the nearest
  // of them; deflated by the browser (CompressionStream), so no library is needed. → a Promise of a data URL
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function chunk(type, data) {
    const out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer);
    dv.setUint32(0, data.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    let c = 0xffffffff;
    for (let i = 4; i < 8 + data.length; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
    dv.setUint32(8 + data.length, (c ^ 0xffffffff) >>> 0);
    return out;
  }
  async function png8(name) {
    const cv = ArtSheet.render(name), w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
    const keys = new Uint32Array(w * h), count = new Map();
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      const k = ((d[i] & 0xf8) << 16) | ((d[i + 1] & 0xf8) << 8) | (d[i + 2] & 0xf8);
      keys[p] = k; count.set(k, (count.get(k) || 0) + 1);
    }
    const pal = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 256).map((e) => e[0]);
    const index = new Map(pal.map((k, i) => [k, i]));
    const near = (k) => {
      let best = 0, bd = Infinity;
      const r = k >> 16, g = (k >> 8) & 255, b = k & 255;
      pal.forEach((q, i) => { const dr = r - (q >> 16), dg = g - ((q >> 8) & 255), db = b - (q & 255), dd = 2 * dr * dr + 4 * dg * dg + db * db; if (dd < bd) { bd = dd; best = i; } });
      index.set(k, best);
      return best;
    };
    const raw = new Uint8Array((w + 1) * h);
    for (let y = 0, p = 0; y < h; y++) { raw[y * (w + 1)] = 0; for (let x = 0; x < w; x++, p++) { const k = keys[p], i = index.get(k); raw[y * (w + 1) + 1 + x] = i === undefined ? near(k) : i; } }
    const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    const ihdr = new Uint8Array(13), hv = new DataView(ihdr.buffer);
    hv.setUint32(0, w); hv.setUint32(4, h); ihdr[8] = 8; ihdr[9] = 3;
    const plte = new Uint8Array(pal.length * 3);
    pal.forEach((k, i) => { plte[i * 3] = k >> 16; plte[i * 3 + 1] = (k >> 8) & 255; plte[i * 3 + 2] = k & 255; });
    const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('PLTE', plte), chunk('IDAT', z), chunk('IEND', new Uint8Array(0))];
    const blob = new Blob(parts, { type: 'image/png' });
    return await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
  }

  return { check, png8, standCell, trainCell, bCell, pCell, SAMPLE_AIRCRAFT, SAMPLE_LIVERIES, SAMPLE_BRANDS, PAIRS, sheet, acCell, liv };
})();

// ---------- session 2: the roofless terminals and snow ----------
// The sheets 'interiors' (the nine with their roofs off at half and full equipment, at night, growing, close-ups, and
// the zones of TerminalArt.zones overlaid) and 'snow' (the tiles, trees, structures and terminals of Sweden and
// Greece at snow 0, 0.5 and 1). Drawn at zoom 1 (close-ups 2) by default, at half of it for the committed set
// (ArtSheet.setScale); the tiles and trees of the snow sheet stay at zoom 1. Brands: SpriteSheets.SAMPLE_BRANDS.
//
//   InteriorSheets.overlay(c, zones)   the zones on a sprite: polygons tinted and outlined, the points as dots
//   InteriorSheets.looks()             the looks the bounds check adds (interiors, growth, snow on everything)
//   InteriorSheets.full / half(kind, size, o)   the equipment options used on the sheets
const InteriorSheets = (() => {
  const SIZE = ['small', 'medium', 'large'], KINDS = ['dom', 'intl', 'lcc'];
  const BR = () => Object.values(SpriteSheets.SAMPLE_BRANDS);
  // everything installed (a few counters closed), every shop let but a few, the lounge and the playground
  function full(kind, size, o) {
    const N = TerminalArt.places(kind, size), br = BR();
    return Object.assign({
      counters: { installed: N.counters, open: N.counters - Math.ceil(N.counters / 6) },
      lanes: { installed: N.lanes, open: Math.max(1, N.lanes - 1) },
      booths: { installed: N.booths, open: Math.max(1, N.booths - 1) },
      shops: Array.from({ length: N.shops }, (_, i) => (i % 5 === 3 ? null : br[(i * 3 + size) % br.length])),
      lounge: true, playground: true, kind, size
    }, o);
  }
  // what a new terminal starts with: half installed, one counter closed, a third of the shops let
  function half(kind, size, o) {
    const N = TerminalArt.places(kind, size), br = BR(), c = Math.ceil(N.counters / 2);
    return Object.assign({
      counters: { installed: c, open: c - 1 },
      shops: Array.from({ length: N.shops }, (_, i) => (i < Math.ceil(N.shops / 3) ? br[(i * 7 + size * 2) % br.length] : null)), kind, size
    }, o);
  }
  const it = (what, o, label) => ({ s: { what, o: Object.assign({ palette: PALETTES.se }, o) }, label });

  // ---------- the zones overlaid ----------
  const ZC = {
    kerb: '#59606a', checkinQueue: '#7fcf7f', checkin: '#1f9a3f', securityQueue: '#f08a8a', security: '#d0302a',
    passportQueue: '#c8a8e8', passport: '#7b3fb0', airside: '#2f7fd8', claim: '#e07b1a', arrivals: '#d4a800',
    lounge: '#8a2040', playground: '#f05a8a'
  };
  const DOTS = { gates: '#14207a', counters: '#1f9a3f', lanes: '#d0302a', booths: '#7b3fb0', shops: '#8a5a2a', entrances: '#111111' };
  function overlay(c, z) {
    const P = (p) => [(p.u - p.v) * 32, (p.u + p.v) * 16];
    c.save();
    for (const k in ZC) {
      const pg = z[k];
      if (!pg) continue;
      c.beginPath();
      pg.forEach((p, i) => { const [x, y] = P(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
      c.closePath();
      c.fillStyle = Art.rgba(ZC[k], 0.3); c.fill();
      c.strokeStyle = ZC[k]; c.lineWidth = 1.2; c.stroke();
    }
    const dot = (p, col, r) => { const [x, y] = P(p); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 0.6; c.stroke(); };
    for (const k in DOTS) for (const p of z[k] || []) dot(p, p.open === false ? '#3a3a3a' : DOTS[k], k === 'gates' ? 2.6 : 1.6);
    c.restore();
  }
  function legend(width) {
    const [c, g] = ArtSheet.canvas(width, 30);
    let x = 12;
    const sw = (col, text, dot) => {
      if (dot) { g.beginPath(); g.arc(x + 6, 15, 4, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
      else { g.fillStyle = Art.rgba(col, 0.35); g.fillRect(x, 9, 12, 12); g.strokeStyle = col; g.strokeRect(x + 0.5, 9.5, 11, 11); }
      ArtSheet.label(g, text, x + 16, 19, { font: '11px Segoe UI, Arial, sans-serif' });
      x += 22 + text.length * 5.6;
    };
    for (const k in ZC) sw(ZC[k], k);
    for (const k in DOTS) sw(DOTS[k], k, true);
    sw('#3a3a3a', 'closed', true);
    return c;
  }
  // a close-up: the look drawn at `zoom`, cropped to its building (the rects on the plot) and a margin, with a label
  function closeup(o, zoom, label, zonesToo) {
    o = Object.assign({ palette: PALETTES.se }, o);
    const P0 = TerminalArt.PLOTS[o.kind], dir = (o.dir || 0) & 3, W = P0.w, H = P0.h;
    const T = (a, b) => (dir === 1 ? [H - b, a] : dir === 2 ? [W - a, H - b] : dir === 3 ? [b, W - a] : [a, b]);
    const size = o.from != null && o.stage != null ? Math.max(o.size, o.from) : o.size;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const r of TerminalArt.rects(o.kind, size)) for (const [a, b] of [[r[0], r[1]], [r[2], r[1]], [r[2], r[3] + 0.12], [r[0], r[3] + 0.12]]) {
      const [u, v] = T(a, b), x = (u - v) * 32, y = (u + v) * 16;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const top = 34, mg = 10, w = (x1 - x0 + 2 * mg) * zoom, h = (y1 - y0 + top + mg) * zoom;
    const cw = Math.max(w, label.length * 5.6 + 10), [c, g] = ArtSheet.canvas(cw, h + 16, o.night ? '#1c2333' : undefined);
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    g.scale(zoom, zoom); g.translate(-x0 + mg, -y0 + top);
    try { TerminalArt.interior(g, o); if (zonesToo) overlay(g, TerminalArt.zones(o)); } catch (e) { ArtSheet.errors.push('closeup ' + label + ': ' + (e && e.stack || e)); }
    g.restore();
    ArtSheet.label(g, label, cw / 2, h + 12, { align: 'center', font: '11px Segoe UI, Arial, sans-serif', color: o.night ? '#aab3c0' : '#6a6460' });
    return c;
  }
  // canvases side by side, wrapped at maxW, under a title
  function band(title, cells, maxW) {
    const rows = [[]];
    let x = 12;
    for (const c of cells) { if (x > 12 && x + c.width > maxW) { rows.push([]); x = 12; } rows[rows.length - 1].push(c); x += c.width + 14; }
    const W = Math.max(...rows.map((r) => r.reduce((t, c) => t + c.width + 14, 12)), title.length * 7 + 24);
    const H = rows.reduce((t, r) => t + Math.max(...r.map((c) => c.height)) + 10, 30);
    const [out, g] = ArtSheet.canvas(W, H);
    ArtSheet.label(g, title, 12, 18, { font: '600 13px Segoe UI, Arial, sans-serif' });
    let y = 28;
    for (const r of rows) { let xx = 12; for (const c of r) { g.drawImage(c, xx, y); xx += c.width + 14; } y += Math.max(...r.map((c) => c.height)) + 10; }
    return out;
  }
  // canvases one under the other
  function stack(title, parts) {
    const W = Math.max(...parts.map((p) => p.width), title.length * 7.4 + 24), H = parts.reduce((t, p) => t + p.height, 36);
    const [c, g] = ArtSheet.canvas(W, H);
    ArtSheet.label(g, title, 12, 24, { font: '600 16px Segoe UI, Arial, sans-serif' });
    let y = 36;
    for (const p of parts) { g.drawImage(p, 0, y); y += p.height; }
    return c;
  }

  function interiors() {
    const k = ArtSheet.getScale(), z = k, zc = 2 * k, grid = (t, rows, zoom, night, maxW) => ArtSheet.grid(t, rows, zoom, night, maxW, true);
    const parts = [];
    for (const kind of KINDS) {
      parts.push(grid(kind + ': half the equipment as built (dir 0, a third of the shops let), then all of it with the lounge and the playground (dir 1) — zoom ' + z, [
        { items: [0, 1, 2].map((size) => it('interior', half(kind, size, { dir: 0 }), SIZE[size] + ', half, d0')) },
        { items: [0, 1, 2].map((size) => it('interior', full(kind, size, { dir: 1 }), SIZE[size] + ', full, d1')) }
      ], z, false, 3200));
    }
    parts.push(grid('At night, growing (the old hall open, the new parts built round it), low-cost with passport booths, snow, the other dirs — zoom ' + z, [{ items: [
      it('interior', full('intl', 1, { dir: 0, night: true, palette: PALETTES.es }), 'intl medium, night'),
      it('interior', half('dom', 1, { dir: 0, from: 0, stage: 0.6 }), 'dom small → medium 0.6'),
      it('interior', full('intl', 2, { dir: 1, from: 1, stage: 0.25 }), 'intl medium → large 0.25'),
      it('interior', full('lcc', 1, { dir: 2, booths: { installed: 4, open: 3 } }), 'lcc medium, 4 booths, d2'),
      it('interior', full('dom', 2, { dir: 3, snow: 1 }), 'dom large, d3, snow 1')
    ] }], z, false, 3200));
    parts.push(band('Close up (zoom ' + zc + ', cropped to the building): what the roofless view shows when a player looks into a terminal', [
      closeup(full('dom', 0, { dir: 0 }), zc, 'dom small, full, d0'),
      closeup(half('lcc', 0, { dir: 1, booths: { installed: 2, open: 1 } }), zc, 'lcc small, half, 2 booths, d1'),
      closeup(full('intl', 0, { dir: 0, night: true }), zc, 'intl small, full, night'),
      closeup(full('intl', 1, { dir: 2 }), zc, 'intl medium, full, d2'),
      closeup(full('dom', 1, { dir: 3 }), zc, 'dom medium, full, d3')
    ], 2600 * k));
    // (round 5 · group 4) the service buildings with their roofs off: the tower's cab and hall, the fire station with its engines, the fuel farm with
    // the trucks at home, the baggage hall and system with bags (and a jam), the cargo terminal, the snow depot, the power station, the station, the pad's hut
    const svc = (type, dir, inside, o) => ({ s: { what: 'structure', type, o: Object.assign({ palette: PALETTES.se, variant: 1, dir, open: true, inside }, o) }, label: type + ' d' + dir + (o && o.night ? ' night' : '') });
    parts.push(grid('Service buildings with their roofs off (StructureArt.interior; o.inside from the sim) — zoom ' + z, [
      { items: [svc('towerS', 0, { on: true, ctl: 2 }), svc('towerL', 0, { on: true, ctl: 4, desk: 5 }), svc('fire', 1, { on: true, engines: 4, crew: 12 }), svc('fuel', 0, { on: true, trucks: 3, crew: 6 }), svc('power', 0, { on: true, running: true, crew: 2 })] },
      { items: [svc('bagHall', 1, { on: true, bags: true, crew: 8 }), svc('bagSystem', 0, { on: true, bags: true, crew: 10 }), svc('snowDepot', 2, { on: true, ploughs: 3, crew: 6 }), svc('rail', 3, { on: true, crew: 2 }), svc('deice', 0, { on: true, crew: 4 }), svc('busStop', 1, {})] },
      { items: [svc('cargo', 0, { on: true, busy: true, crew: 20 }), svc('fire', 3, { on: false, engines: 2 }), svc('bagSystem', 2, { on: true, jam: true, crew: 6 }), svc('towerL', 1, { on: false }), svc('fuel', 2, { on: true, trucks: 1, shortage: true, crew: 4 }, { night: true })] }
    ], z, false, 3200));
    parts.push(legend(1400));
    parts.push(grid('TerminalArt.zones overlaid: queues, desks, security, passport, the airside, the gates, claim and arrivals, the doors and the shops — zoom ' + z, [
      { items: KINDS.flatMap((kind) => [0, 1, 2].map((size) => it('zones', full(kind, size, { dir: 0, booths: kind === 'lcc' ? { installed: 2 } : undefined }), kind + ' ' + SIZE[size] + ' d0'))).slice(0, 6) },
      { items: KINDS.flatMap((kind) => [0, 1, 2].map((size) => it('zones', full(kind, size, { dir: 0 }), kind + ' ' + SIZE[size] + ' d0'))).slice(6) },
      { items: [it('zones', half('intl', 2, { dir: 1 }), 'intl large, half, d1'), it('zones', half('dom', 1, { dir: 2 }), 'dom medium, half, d2'), it('zones', half('lcc', 2, { dir: 3 }), 'lcc large, half, d3'), it('zones', half('dom', 1, { dir: 1, from: 0, stage: 0.5 }), 'dom S → M growing: the old one\'s')] }
    ], z, false, 3200));
    return stack('Sky Hub — TerminalArt.interior: the nine terminals with their roofs off, and TerminalArt.zones', parts);
  }

  function snowSheet() {
    const k = Math.max(ArtSheet.getScale(), 0.85), grid = (t, rows, zoom, maxW) => ArtSheet.grid(t, rows, zoom, false, maxW, true), LV = [0, 0.5, 1], parts = [];
    for (const c of ['se', 'gr']) {
      const pal = PALETTES[c], name = c === 'se' ? 'Sweden' : 'Greece';
      const tiles = [['forest', { variant: 1 }], ['town', { variant: 2, density: 0.1 }], ['town', { variant: 1, density: 0.8 }], ['hill', { variant: 1 }], ['mountain', { variant: 1, height: 1 }], ['mountain', { variant: 2, height: 3 }]];
      parts.push(grid(name + ': the tiles at snow 0, 0.5, 1 (zoom 1)', [{ items: tiles.flatMap(([kind, o]) => LV.map((sn) => ({ s: Object.assign({ what: 'tile', kind, pal, snow: sn }, o), label: kind + (o.density != null ? ' ' + o.density : o.height ? ' ' + o.height : '') + ' · ' + sn }))) },
        { items: ['pine', 'spruce', 'birch', 'olive', 'palm', 'cypress', 'shrub'].flatMap((tree) => LV.map((sn) => ({ s: { what: 'tile', kind: 'tree', tree, pal, snow: sn }, label: tree + ' · ' + sn }))) }], 1, 2400));
      const st = [['towerS', 0], ['fire', 1], ['snowDepot', 1], ['hotel', 0], ['parking', 0], ['fuel', 0]];
      parts.push(grid(name + ': structures and terminals at snow 0, 0.5, 1 (zoom ' + Math.round(60 * k) / 100 + ' and ' + Math.round(40 * k) / 100 + ')', [
        { items: st.flatMap(([type, dir]) => LV.map((sn) => ({ s: { what: 'structure', type, o: { dir, palette: pal, variant: 1, snow: sn } }, label: sn ? String(sn) : type + ' 0' }))) }
      ], 0.6 * k, 2400));
      parts.push(grid('', [
        { items: [['dom', 1, 0], ['lcc', 1, 1]].flatMap(([kind, size, dir]) => LV.map((sn) => it('terminal', { kind, size, dir, palette: pal, snow: sn }, sn ? String(sn) : kind + ' ' + SIZE[size] + ' 0'))) },
        { items: LV.map((sn) => it('terminal', { kind: 'intl', size: 2, dir: 0, palette: pal, snow: sn }, sn ? String(sn) : 'intl large 0')).concat([it('interior', full('intl', 1, { dir: 1, palette: pal, snow: 1 }), 'roofless, snow 1'), it('terminal', { kind: 'dom', size: 2, from: 1, stage: 0.6, dir: 1, palette: pal, snow: 1 }, 'growing, snow 1')]) }
      ], 0.4 * k, 2400));
    }
    return stack('Sky Hub — snow on the land, the trees, the structures and the terminals (o.snow, SceneryArt … { snow })', parts);
  }

  // the looks the bounds check adds
  function looks() {
    const out = [], C = ['se', 'no', 'fi', 'is', 'es', 'gr'];
    for (const kind of KINDS) for (let size = 0; size < 3; size++) for (const dir of [0, 1, 2, 3]) {
      out.push({ what: 'interior', o: half(kind, size, { dir, palette: PALETTES.se }) });
      out.push({ what: 'interior', o: full(kind, size, { dir, palette: PALETTES.es, night: dir === 1, snow: dir === 2 ? 1 : 0, booths: kind === 'lcc' && dir === 3 ? { installed: 9 } : undefined }) });
      if (size) out.push({ what: 'interior', o: full(kind, size, { dir, from: size - 1, stage: [0.25, 0.6, 0.95, 0.05][dir], palette: PALETTES.no }) });
      out.push({ what: 'terminal', o: { kind, size, dir, snow: 1, palette: PALETTES.gr, night: dir === 3 } });
    }
    for (const t of Object.keys(StructureArt.TYPES)) for (const dir of [0, 1, 2, 3]) {
      if (!StructureArt.TYPES[t].oriented && dir) continue;
      out.push({ what: 'structure', type: t, o: { dir, snow: dir % 2 ? 0.5 : 1, variant: dir, palette: PALETTES[C[dir + 1]], night: dir === 2 } });
    }
    for (const t of Object.keys(StructureArt.TYPES)) if (StructureArt.hasInterior(t)) for (const dir of [0, 1, 2, 3]) {
      if (!StructureArt.TYPES[t].oriented && dir) continue;
      out.push({ what: 'structure', type: t, o: { dir, open: true, inside: { on: true, crew: 12, engines: 4, trucks: 4, ploughs: 3, ctl: 4, desk: 5, bags: true, busy: true, running: true }, snow: dir % 2 ? 0.5 : 0, variant: dir, palette: PALETTES[C[dir + 1]], night: dir === 2 } });
    }
    for (const c of C) {
      const pal = PALETTES[c];
      for (let v = 0; v < 4; v++) for (const sn of [0.5, 1]) {
        out.push({ what: 'tile', kind: 'forest', pal, variant: v, snow: sn }, { what: 'tile', kind: 'hill', pal, variant: v, snow: sn });
        for (const d of [0.1, 0.5, 0.9]) out.push({ what: 'tile', kind: 'town', pal, variant: v, density: d, snow: sn });
        for (let h = 1; h <= 3; h++) out.push({ what: 'tile', kind: 'mountain', pal, variant: v, height: h, snow: sn });
      }
    }
    for (const tree of ['pine', 'spruce', 'birch', 'olive', 'palm', 'cypress', 'shrub']) for (const sn of [0, 0.5, 1]) out.push({ what: 'tile', kind: 'tree', tree, pal: PALETTES.se, snow: sn });
    return out;
  }

  ArtSheet.add('interiors', interiors);
  ArtSheet.add('snow', snowSheet);
  return { overlay, looks, full, half, legend, closeup };
})();

// ---------- sessions 3–4: the portraits and the weather ----------
// The sheets 'portraits' (40 random faces across the six countries, every outfit and mood, at 48 and 160 px; one face
// at nine moods; every hair style, beard and pair of glasses) and 'weather' (stills of every weather of render/sky.js
// over a plain map at three values of t, and Sky.light by the hour for Stockholm, Lapland and Athens in June and
// December). Loaded only when art/portraits.js and render/sky.js are.
//
//   LookSheets.check() → { looks, problems: [text] }  every portrait option drawn at 48 and 160 px (errors, the same
//     picture twice for a descriptor), Sky.draw with every effect alone and together (a 2× context too), Sky.light
//     over the year (the northern summer night light, the deep south night dark)
//   LookSheets.bench(frames) → { js, flushed, worst } ms a frame of Sky.draw at 1280 × 720 with every effect on
const LookSheets = (() => {
  const C = ['se', 'no', 'fi', 'is', 'es', 'gr'], INK = '#3a3a3a';
  const label = ArtSheet.label;
  const errors = ArtSheet.errors;

  // ---------- portraits ----------
  function forty() {
    const out = [], O = PortraitArt.OUTFITS;
    for (let i = 0; i < 40; i++) {
      const country = C[i % 6], p = PortraitArt.random(1000 + i * 7, country);
      p.outfit = O[(i + Math.floor(i / 6)) % 6];
      p.mood = Math.round((-1 + 2 * ((i * 17) % 40) / 39) * 100) / 100;
      out.push({ p, country });
    }
    return out;
  }
  function face(g, p, x, y, s) {
    try { PortraitArt.draw(g, p, { x, y, w: s, h: s }); } catch (e) { errors.push('portrait ' + JSON.stringify(p) + ': ' + e.message); }
  }
  function portraits() {
    const list = forty(), W = 1400;
    const [c, g] = ArtSheet.canvas(W, 1572);
    label(g, 'Sky Hub — PortraitArt: 40 random people of the six countries (PortraitArt.random), every outfit and mood', 12, 24, { font: '600 15px Segoe UI, Arial, sans-serif' });
    let y = 44;
    label(g, 'At 48 px (the size of a list in the UI), numbered as below', 12, y + 12, { font: '600 13px Segoe UI, Arial, sans-serif' });
    y += 22;
    list.forEach((it, i) => {
      const x = 12 + (i % 20) * 58, yy = y + Math.floor(i / 20) * 66;
      face(g, it.p, x, yy, 48);
      label(g, String(i + 1), x + 24, yy + 60, { align: 'center', font: '10px Segoe UI, Arial, sans-serif' });
    });
    y += 140;
    label(g, 'At 160 px: country · outfit · age, gender · mood', 12, y + 12, { font: '600 13px Segoe UI, Arial, sans-serif' });
    y += 22;
    list.forEach((it, i) => {
      const x = 12 + (i % 8) * 172, yy = y + Math.floor(i / 8) * 196, p = it.p;
      face(g, p, x, yy, 160);
      label(g, (i + 1) + '. ' + it.country + ' · ' + p.outfit + ' · ' + p.age + ' ' + p.gender + ' · ' + (p.mood > 0 ? '+' : '') + p.mood.toFixed(2), x, yy + 176, { font: '11px Segoe UI, Arial, sans-serif' });
      label(g, p.hair + (p.beard ? ', ' + p.beard : '') + (p.glasses ? ', ' + p.glasses + ' glasses' : ''), x, yy + 189, { font: '10px Segoe UI, Arial, sans-serif', color: '#777' });
    });
    y += 5 * 196 + 6;
    label(g, 'Two faces at nine moods, −1 … +1 (70 px)', 12, y + 12, { font: '600 13px Segoe UI, Arial, sans-serif' });
    y += 22;
    const moods = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
    const pa = PortraitArt.random(77, 'es'), pb = PortraitArt.random(4242, 'no');
    pa.gender = 'f'; pa.hair = 'bob'; pa.outfit = 'suit'; pb.gender = 'm'; pb.hair = 'short'; pb.beard = 'stubble'; pb.outfit = 'hivis';
    moods.forEach((m, i) => {
      face(g, Object.assign({}, pa, { mood: m }), 12 + i * 74, y, 70);
      face(g, Object.assign({}, pb, { mood: m }), 700 + i * 74, y, 70);
      label(g, (m > 0 ? '+' : '') + m, 12 + i * 74 + 35, y + 84, { align: 'center', font: '10px Segoe UI, Arial, sans-serif' });
      label(g, (m > 0 ? '+' : '') + m, 700 + i * 74 + 35, y + 84, { align: 'center', font: '10px Segoe UI, Arial, sans-serif' });
    });
    y += 98;
    label(g, 'Every hair style (age 30 and 58; the helmet of a firefighter would hide it), the beards and the glasses (80 px)', 12, y + 12, { font: '600 13px Segoe UI, Arial, sans-serif' });
    y += 22;
    let x = 12;
    const cell = (p, text) => {
      if (x + 80 > W) { x = 12; y += 104; }
      face(g, p, x, y, 80);
      label(g, text, x + 40, y + 94, { align: 'center', font: '10px Segoe UI, Arial, sans-serif' });
      x += 86;
    };
    PortraitArt.STYLES.f.forEach((h, i) => cell({ seed: 500 + i, gender: 'f', hair: h, age: i % 2 ? 58 : 30, outfit: PortraitArt.OUTFITS[i % 5], skin: (i * 3) % 8, mood: 0.3, glasses: false }, h + ' ' + (i % 2 ? 58 : 30)));
    PortraitArt.STYLES.m.forEach((h, i) => cell({ seed: 600 + i, gender: 'm', hair: h, age: i % 2 ? 30 : 58, outfit: PortraitArt.OUTFITS[(i + 2) % 5], skin: (i * 5 + 1) % 8, mood: 0.3, beard: false, glasses: false }, h + ' ' + (i % 2 ? 30 : 58)));
    PortraitArt.BEARDS.forEach((b, i) => cell({ seed: 700 + i, gender: 'm', hair: 'short', age: 40, beard: b, outfit: 'casual', skin: i * 2, mood: 0.2, glasses: false }, b));
    cell({ seed: 710, gender: 'f', hair: 'long', age: 44, glasses: 'round', outfit: 'it', mood: 0.1 }, 'round');
    cell({ seed: 711, gender: 'm', hair: 'side', age: 52, glasses: 'square', outfit: 'suit', mood: 0.1, beard: false }, 'square');
    return c;
  }

  // ---------- weather ----------
  // a plain map patch in a country's colours: grass (or snow), a lake, a runway with its marks, an apron, a terminal
  function mapBg(g, x, y, w, h, pal, snow) {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
    const k = w / 320;
    g.fillStyle = snow ? Art.mix(pal.grass, pal.snowGround, snow) : pal.grass; g.fillRect(0, 0, w, h);
    g.fillStyle = snow ? Art.mix(pal.grass2, pal.snowGround, snow * 0.9) : pal.grass2;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse((40 + i * 53) * k, (30 + (i * 37) % 140) * k, 26 * k, 12 * k, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = pal.water; g.beginPath(); g.ellipse(262 * k, 150 * k, 46 * k, 18 * k, 0, 0, Math.PI * 2); g.fill();
    const iso = (u, v) => [w / 2 + (u - v) * 1.0 * k, h / 2 + (u + v) * 0.5 * k];
    const quad = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...iso(...p)) : g.moveTo(...iso(...p)))); g.closePath(); g.fillStyle = fill; g.fill(); };
    quad([[-150, -14], [150, -14], [150, 6], [-150, 6]], pal.asphalt);
    g.strokeStyle = '#f4f4f0'; g.lineWidth = Math.max(1, k); g.setLineDash([6 * k, 6 * k]);
    g.beginPath(); g.moveTo(...iso(-140, -4)); g.lineTo(...iso(140, -4)); g.stroke(); g.setLineDash([]);
    quad([[-40, 16], [40, 16], [40, 50], [-40, 50]], snow ? Art.mix(pal.apron, '#ffffff', snow * 0.3) : pal.apron);
    quad([[-30, 56], [30, 56], [30, 76], [-30, 76]], '#9aa2ac');
    g.fillStyle = '#cdd3da'; g.beginPath(); const a = iso(-30, 56), b = iso(30, 56), cc = iso(30, 76), d = iso(-30, 76);
    g.moveTo(a[0], a[1] - 14 * k); g.lineTo(b[0], b[1] - 14 * k); g.lineTo(cc[0], cc[1] - 14 * k); g.lineTo(d[0], d[1] - 14 * k); g.closePath(); g.fill();
    g.fillStyle = '#7d8590'; g.beginPath(); g.moveTo(d[0], d[1]); g.lineTo(cc[0], cc[1]); g.lineTo(cc[0], cc[1] - 14 * k); g.lineTo(d[0], d[1] - 14 * k); g.closePath(); g.fill();
    g.fillStyle = Art.shade(pal.forestFloor, -0.1);
    for (let i = 0; i < 26; i++) { const tx = ((i * 97) % 300 + 10) * k, ty = ((i * 61) % 60 + (i % 2 ? 4 : 130)) * k; g.beginPath(); g.arc(tx, ty, 3.4 * k, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  const ROWS = [
    { title: 'Snow (Sweden): snow 0.7, wind 0.25 to the right', c: 'se', snowGround: 0.8, o: { snow: 0.7, wind: 0.25, windDir: 0.2 }, light: [13, 0, 59.3] },
    { title: 'A blizzard (Norway): snow 1, wind 0.9, storm 0.4', c: 'no', snowGround: 1, o: { snow: 1, wind: 0.9, windDir: 0.35, storm: 0.4 }, light: [11, 1, 63] },
    { title: 'Rain (Sweden): rain 0.8, wind 0.3', c: 'se', o: { rain: 0.8, wind: 0.3, windDir: 1.2 }, light: [15, 9, 59.3] },
    { title: 'A storm (Iceland): rain 1, wind 0.8, storm 1 — lightning in the last still', c: 'is', o: { rain: 1, wind: 0.8, windDir: 0.5, storm: 1 }, light: [14, 10, 64], flash: true },
    { title: 'Fog (Finland): fog 0.9, wind 0.1', c: 'fi', o: { fog: 0.9, wind: 0.1 }, light: [9, 10, 60.3] },
    { title: 'Heat haze (Greece): heat 1 — the shimmering bands rise slowly', c: 'gr', o: { heat: 1 }, light: [14, 6, 37.9] },
    { title: 'Volcanic ash (Iceland): ash 1, wind 0.4', c: 'is', o: { ash: 1, wind: 0.4, windDir: 0.4 }, light: [12, 4, 64] },
    { title: 'The aurora (Lapland, December, 22:00): aurora 1 over the night tint, light snow', c: 'fi', snowGround: 1, o: { aurora: 1, snow: 0.25 }, light: [22, 11, 67.9] },
    { title: 'Everything at once at night (the frame measured): snow, rain, fog, wind, storm, heat, ash, aurora', c: 'no', snowGround: 0.5, o: { snow: 1, rain: 1, fog: 0.6, wind: 0.7, windDir: 0.4, storm: 1, heat: 1, ash: 1, aurora: 1 }, light: [23, 11, 68], flash: true }
  ];
  // a t with a lightning flash just begun
  function flashT(storm, from) { for (let t = from; t < from + 200; t += 0.01) if (Sky.flash(t, storm) > 0.9) return Math.round(t * 100) / 100; return from; }
  // one still: the map, the light, the weather — in a canvas of its own (the heat haze reads it back)
  function still(row, t, w, h, cam) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), pal = PALETTES[row.c];
    mapBg(g, 0, 0, w, h, pal, row.snowGround || 0);
    const L = Sky.light(...row.light);
    Sky.shade(g, w, h, L);
    try { Sky.draw(g, w, h, Object.assign({ t, hour: row.light[0], night: L.night, zoom: 1, camX: cam || 0, camY: (cam || 0) * 0.4 }, row.o)); } catch (e) { errors.push('Sky.draw ' + row.title + ': ' + e.message); }
    return cv;
  }
  function weather() {
    const cw = 320, ch = 180, gap = 12, W = 150 + 24 * 42 + 10;
    const [c, g] = ArtSheet.canvas(W, 40 + ROWS.length * (ch + 40) + 38 + 6 * 46 + 8);
    label(g, 'Sky Hub — the weather (render/sky.js Sky.draw) over a plain map, at three values of t (s), 320 × 180 px', 12, 24, { font: '600 15px Segoe UI, Arial, sans-serif' });
    let y = 40;
    for (const row of ROWS) {
      label(g, row.title, 12, y + 14, { font: '600 13px Segoe UI, Arial, sans-serif' });
      const ts = row.flash ? [1, 4.4, flashT(row.o.storm, 6)] : [1, 4.4, 9.7];
      ts.forEach((t, i) => {
        g.drawImage(still(row, t, cw, ch, i * 37), 12 + i * (cw + gap), y + 22);
        label(g, 't = ' + t + (i === 2 ? ', the camera moved' : ''), 12 + i * (cw + gap), y + ch + 34, { font: '10px Segoe UI, Arial, sans-serif', color: '#777' });
      });
      y += ch + 40;
    }
    label(g, 'Sky.light by the hour (0–23) over a map patch: the tint, and the sun\'s elevation under each', 12, y + 14, { font: '600 13px Segoe UI, Arial, sans-serif' });
    y += 26;
    const PL = [['Stockholm 59.3° N', 59.3, 'se'], ['Lapland 67.9° N', 67.9, 'fi'], ['Athens 37.9° N', 37.9, 'gr']];
    const lw = 40, lh = 30, x0 = 150;
    for (let hr = 0; hr < 24; hr++) label(g, String(hr), x0 + hr * (lw + 2) + lw / 2, y + 8, { align: 'center', font: '10px Segoe UI, Arial, sans-serif' });
    y += 12;
    for (const [name, lat, k] of PL) for (const [mn, m] of [['June', 5], ['December', 11]]) {
      label(g, name + ', ' + mn, 12, y + 19, { font: '11px Segoe UI, Arial, sans-serif' });
      for (let hr = 0; hr < 24; hr++) {
        const x = x0 + hr * (lw + 2), L = Sky.light(hr, m, lat);
        mapBg(g, x, y, lw, lh, PALETTES[k], m === 11 && lat > 50 ? 1 : 0);
        g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, lw, lh); g.clip(); Sky.shade(g, lw, lh, L); g.restore();
        label(g, L.sun.toFixed(0) + '°', x + lw / 2, y + lh + 11, { align: 'center', font: '9px Segoe UI, Arial, sans-serif', color: L.night > 0.5 ? '#3a4a8a' : '#777' });
      }
      y += lh + 16;
    }
    return c;
  }

  // ---------- checks ----------
  function same(a, b) {
    const da = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, db = b.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    for (let i = 0; i < da.length; i++) if (da[i] !== db[i]) return false;
    return true;
  }
  function check() {
    const problems = [];
    let looks = 0;
    const cv = (s) => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
    // every option of a portrait, at 48 and 160 px
    for (const gender of ['f', 'm']) for (const hair of PortraitArt.STYLES[gender]) for (const outfit of PortraitArt.OUTFITS) for (const beard of [false].concat(PortraitArt.BEARDS)) {
      if (gender === 'f' && beard) continue;
      for (const glasses of [false, 'round', 'square']) for (const mood of [-1, -0.4, 0, 0.5, 1]) {
        const p = { seed: looks, gender, hair, outfit, beard, glasses, mood, age: 20 + (looks % 46), skin: looks % 8 };
        for (const s of looks % 9 ? [48] : [48, 160]) {
          try { PortraitArt.draw(cv(s), p); } catch (e) { problems.push('portrait ' + JSON.stringify(p) + ' at ' + s + ': ' + e.message); }
          looks++;
        }
      }
    }
    // the same picture for the same descriptor; random() the same twice; a partial descriptor drawn as its full one
    for (let i = 0; i < 24; i++) {
      const k = C[i % 6], r1 = PortraitArt.random(i * 13, k), r2 = PortraitArt.random(i * 13, k);
      if (JSON.stringify(r1) !== JSON.stringify(r2)) problems.push('random(' + i * 13 + ', ' + k + ') differs between calls');
      const a = cv(64), b = cv(64), f1 = cv(64), f2 = cv(64);
      PortraitArt.draw(a, r1); PortraitArt.draw(b, r2);
      if (!same(a, b)) problems.push('portrait random(' + i * 13 + ', ' + k + ') drawn twice differs');
      PortraitArt.draw(f1, { seed: i }); PortraitArt.draw(f2, PortraitArt.full({ seed: i }));
      if (!same(f1, f2)) problems.push('portrait { seed: ' + i + ' } differs from its full descriptor');
      looks += 3;
    }
    // the countries' looks: lighter in the north, darker hair in the south
    const avg = (k, f) => { let s = 0; for (let i = 0; i < 300; i++) s += f(PortraitArt.random(i, k)); return s / 300; };
    const light = (p) => (PortraitArt.SKIN.indexOf(p.skin) <= 1 ? 1 : 0);
    if (!(avg('se', light) > avg('gr', light) + 0.2)) problems.push('random: Sweden is not lighter-skinned than Greece on average');
    // Sky.draw: every effect alone and all together, small and large, a 2× context, a moving camera
    const keys = ['snow', 'rain', 'fog', 'storm', 'heat', 'ash', 'aurora'];
    for (const [w, h, k] of [[320, 180, 1], [1280, 720, 1], [390, 844, 2]]) {
      const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
      for (const key of keys.concat(['all'])) for (const t of [0, 0.37, 13.1, 600.5]) {
        const o = { t, hour: 22, wind: 0.6, windDir: 2.5, zoom: 2, camX: t * 40, camY: -t * 10 };
        if (key === 'all') keys.forEach((q) => { o[q] = 1; }); else o[key] = 1;
        g.fillStyle = '#6f9a4e'; g.fillRect(0, 0, w, h);
        try { Sky.draw(g, w, h, o); } catch (e) { problems.push('Sky.draw ' + key + ' ' + w + '×' + h + '@' + k + ' t ' + t + ': ' + e.message); }
        looks++;
      }
    }
    // Sky.light over the year and the latitudes
    for (const lat of [37.9, 59.3, 67.9]) for (let m = 0; m < 12; m++) for (let hr = 0; hr < 24; hr += 0.5) {
      const L = Sky.light(hr, m, lat);
      if (!(L.alpha >= 0 && L.alpha <= 0.8 && L.night >= 0 && L.night <= 1 && /^rgb\(/.test(L.tint))) problems.push('Sky.light(' + hr + ', ' + m + ', ' + lat + ') → ' + JSON.stringify(L));
      looks++;
    }
    const L = (hr, m, lat) => Sky.light(hr, m, lat);
    if (!(L(0, 5, 67.9).night < 0.15)) problems.push('Lapland in June: the midnight is not light (' + JSON.stringify(L(0, 5, 67.9)) + ')');
    if (!(L(0, 5, 59.3).alpha < L(0, 5, 37.9).alpha * 0.75)) problems.push('Stockholm\'s June night is not lighter than Athens\'s');
    if (!(L(12, 11, 67.9).alpha > L(12, 11, 59.3).alpha + 0.05)) problems.push('Lapland\'s December noon is not darker than Stockholm\'s');
    if (!(L(0, 11, 37.9).night > 0.99)) problems.push('Athens\'s December midnight is not night');
    return { looks, problems };
  }

  // the cost of a frame of Sky.draw at 1280 × 720 with every effect on: the script's time, and with the drawing
  // flushed (a 1-px read back after it), averaged over the frames
  // (and each effect alone, flushed, less an empty frame's flush)
  function bench(frames) {
    frames = frames || 120;
    const w = 1280, h = 720, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), bg = document.createElement('canvas'); bg.width = w; bg.height = h;
    mapBg(bg.getContext('2d'), 0, 0, w, h, PALETTES.no, 0.5);
    const r = (v) => Math.round(v * 100) / 100;
    const run = (o, n) => {
      let js = 0, fl = 0, worst = 0;
      for (let i = -10; i < n; i++) {
        g.drawImage(bg, 0, 0); g.getImageData(0, 0, 1, 1);
        o.t = 5 + i / 60; o.camX = i * 2; o.camY = i;
        const t0 = performance.now();
        if (o.none) g.fillRect(0, 0, 1, 1); else Sky.draw(g, w, h, o);
        const t1 = performance.now();
        g.getImageData(0, 0, 1, 1);
        const t2 = performance.now();
        if (i < 0) continue;
        js += t1 - t0; fl += t2 - t0; worst = Math.max(worst, t2 - t0);
      }
      return { js: r(js / n), flushed: r(fl / n), worst: r(worst) };
    };
    const base = { wind: 0.7, windDir: 0.4, hour: 23, night: 1, zoom: 1 };
    const all = run(Object.assign({ snow: 1, rain: 1, fog: 1, storm: 1, heat: 1, ash: 1, aurora: 1 }, base), frames);
    const empty = run({ none: true }, 30).flushed, each = {};
    for (const k of ['snow', 'rain', 'fog', 'storm', 'heat', 'ash', 'aurora']) each[k] = r(run(Object.assign({ [k]: 1 }, base), 30).flushed - empty);
    return Object.assign(all, { frames, empty, each });
  }

  ArtSheet.add('portraits', portraits);
  ArtSheet.add('weather', weather);
  return { check, bench, forty, still, mapBg };
})();
