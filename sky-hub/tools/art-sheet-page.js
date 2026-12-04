'use strict';

// Sky Hub — tools/art-sheet-page.js: the review sheets of the drawings, the page side of tools/art-sheet.js (opened in
// tools/art-sheet.html, which loads only art/landscapes.js and render/{palette,art,scenery,structures,terminals}.js).
// Each sheet is drawn into a canvas of its own: the terrain and scenery of every country with a small map patch,
// every structure (day, night, dir 0 and 1, the construction stages), the nine terminals at all four dirs, their
// growth, the night, the zoomed-out look (0.4) and the New game pictures with the flags. Under each sprite a ground
// diamond of its footprint and, dashed, the bounds of spec/contracts.md § 3 it must stay inside. `checkBounds()`
// draws every look alone and reports any pixel outside its bounds. Opened by hand (file://) it shows every sheet;
// with '#none' it waits for the steps file.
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
  // s = { what: 'structure', type, o } | { what: 'terminal', o } | { what: 'tile', kind, pal, variant, density, height }
  function info(s) {
    if (s.what === 'structure') {
      const T = StructureArt.TYPES[s.type], dir = T.oriented ? (s.o.dir || 0) & 3 : 0;
      return { w: dir & 1 ? T.h : T.w, h: dir & 1 ? T.w : T.h, top: StructureArt.height(s.type, s.o) };
    }
    if (s.what === 'terminal') {
      const P = TerminalArt.PLOTS[s.o.kind], dir = (s.o.dir || 0) & 3;
      return { w: dir & 1 ? P.h : P.w, h: dir & 1 ? P.w : P.h, top: TerminalArt.height(s.o) };
    }
    return { w: 1, h: 1, top: SceneryArt.tileHeight(s.kind, s.variant, s.height) };
  }
  function paint(g, s) {
    if (s.what === 'structure') StructureArt.draw(g, s.type, s.o);
    else if (s.what === 'terminal') TerminalArt.draw(g, s.o);
    else if (s.kind === 'forest') SceneryArt.forestTile(g, s.pal, s.variant);
    else if (s.kind === 'town') SceneryArt.townTile(g, s.pal, s.variant, s.density);
    else if (s.kind === 'hill') SceneryArt.hillTile(g, s.pal, s.variant);
    else if (s.kind === 'mountain') SceneryArt.mountainTile(g, s.pal, s.variant, s.height);
    else if (s.kind === 'tree') SceneryArt.tree(g, 0.5, 0.5, s.tree, 1, 0);
  }
  function nameOf(s) {
    if (s.what === 'structure') return s.type + ' d' + (s.o.dir || 0) + (s.o.stage != null ? ' s' + s.o.stage : '') + (s.o.night ? ' night' : '');
    if (s.what === 'terminal') return s.o.kind + s.o.size + ' d' + (s.o.dir || 0) + (s.o.from != null ? ' from' + s.o.from : '') + (s.o.stage != null ? ' s' + s.o.stage : '') + (s.o.night ? ' night' : '');
    return s.kind + ' ' + (s.pal && s.pal.country) + ' v' + (s.variant || 0) + (s.density != null ? ' d' + s.density : '') + (s.height ? ' h' + s.height : '');
  }
  // the sprite on a sheet at (x, y) (the top left of its bounds), scaled by zoom like the renderer's cache
  function place(g, s, x, y, zoom, night) {
    const I = info(s), ox = x + I.h * 32 * zoom, oy = y + I.top * zoom;
    g.save();
    g.translate(ox, oy); g.scale(zoom, zoom);
    const gr = (s.pal || (s.o && s.o.palette) || PALETTES.se).grass;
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
  return { setScale: (k) => { SCALE = k; }, names: () => Object.keys(SHEETS), render: (n) => SHEETS[n](), png, look, checkBounds, showFiles, errors };
})();
