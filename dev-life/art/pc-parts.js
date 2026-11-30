'use strict';

// Dev Life — art/pc-parts.js: every part kind drawn by era, for the shop, the desk, the assembly and the Codex, in
// the game's flat look (art/palette.js): muted colours, soft light from the top left, no outlines, no logos and no
// brand marks (spec/computer.md › Names: the name is text the UI draws, never this module). A part is a little
// model of boxes in millimetres whose faces are painted by small functions (a fan, a socket, a row of keys), so one
// model gives every view: the shop's 3/4 product look, the assembly's look from above (what fits a socket or a
// slot), the desk's small low front look and the Codex's large flat diagram (a CPU shows its top and its pins or
// pads). Round things that are not boxes (a mouse, headphones, a chair, a lamp, a plant) are flat drawings. The
// look follows the part's kind and year: a CPU's lid and pins by socket, a board by form factor with its sockets
// and slots, DDR2 → DDR5 and the invented DDR6, HDD → SATA SSD → M.2 NVMe, a graphics card from one blower fan to
// three fans, the huge cards and a future one, a case from a beige 2006 tower to a mesh front with RGB and a small
// future case, stock / tower / AIO coolers, laptops, monitors, keyboards, mice, headsets, webcams and the desk's
// items by slot. Sprites are cached per (part, view, size). Used by ui/shop.js, render/desk.js, render/assembly.js,
// ui/codex.js, render/photo.js; tools/art-sheet.js draws every kind on a sheet. Owner: session 3 · track D (art:
// places and parts). Contract: spec/contracts.md › Drawing.
//
//   PartsArt.draw(ctx, partOrId, x, y, w, h, opts)   the part fitted into the box (aspect kept, centred);
//       partOrId: a data/parts.js part, a MACHINES or DESK_ITEMS entry, an id of one of those, or any { kind, year,
//       …kind fields } (an unknown id draws by the kind guessed from its id, else as a neutral box);
//       opts = { view: 'shop' | 'desk' | 'assembly' | 'codex', year (overrides the part's), lit (a screen or a
//       lamp is on; default on except in the desk view) }
//   PartsArt.aspect(partOrId, view) → w / h          the drawing's own proportions (to size a slot or a tile)
//   PartsArt.anchors(partOrId, x, y, w, h, opts)     for a board or a case in the assembly view, where things go,
//       in the same px as draw: { socket, ram: [], pcie: [], m2: [], atx24, cpu8, sata, io } for a board,
//       { board, psu, bays: [], fans: [] } for a case (the board's I/O corner at board's top left); null otherwise
//   PartsArt.kindOf(partOrId) → 'cpu' | 'board' | … | 'neutral'      PartsArt.clear() empties the caches
//   PartsArt.KINDS                                   every kind it draws
//
// The assembly view's footprints (as seen through the open side of a tower, the board facing us): a CPU, a board,
// an M.2 drive and a cooler from above; a RAM stick and a graphics card by their top edges (they stand on the
// board); a PSU from its label side; a case is its open inside.
//
// CONTRACT: § 13 gives draw only; aspect, anchors, kindOf, clear, KINDS and opts.year / opts.lit are additions. A
// part's year is opts.year, else part.year, else part.from, else guessed from the id.

const PartsArt = (() => {
  const PI = Math.PI, TAU = PI * 2;
  const mix = Palette.mix, shade = Palette.shade, rgba = Palette.rgba;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the colours (purely visual constants) ----------
  const COL = {
    gold: '#d8b25c', chip: '#26282e', chip2: '#34373e', alu: '#c3c8cf', aluDark: '#9aa1aa', steel: '#7f8690',
    black: '#2c2f36', black2: '#3a3e46', grey: '#5d636d', white: '#e9e6df', beige: '#d9cfb6', beige2: '#c4b99d',
    copper: '#c98a5a', label: '#f1ede4', led: '#7ee0a8', screen: '#1d2330', well: '#1d1f24', future: '#e4e1da', mint: '#8fd4c8'
  };
  const PCB = (y) => (y < 2009 ? '#3d7a52' : y < 2014 ? '#2d3c55' : y < 2028 ? '#2a2d33' : '#283039');
  const ACCENTS = ['#c8644f', '#5f7fa8', '#6b9a7a', '#c79a4a', '#8a72a8', '#4f8a96'];
  const RGB = ['#ff8aa6', '#ffc07a', '#a4e08a', '#7fd0ff', '#a99bff'];
  const WALL = ['#f4c9a0', '#9fc0e0', '#e9a3a3', '#b7d4a8'];          // a lit screen's calm wallpaper, by year
  const CACHE_MAX = 260;

  let PX = 4;                                       // px per mm while painting (drops details too small to see)
  const fine = (mm) => mm * PX >= 1.1;

  // ---------- small painters (in a face's own millimetres) ----------
  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    g.beginPath();
    if (!r) { g.rect(x, y, w, h); return; }
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function fill(g, col, x, y, w, h, r) { g.fillStyle = col; rr(g, x, y, w, h, r); g.fill(); }
  function dot(g, col, x, y, r) { g.fillStyle = col; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }
  function line(g, col, lw, x1, y1, x2, y2) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
  const rgbGrad = (g, x0, y0, x1, y1, a) => grad(g, x0, y0, x1, y1, RGB.map((c) => (a == null ? c : rgba(c, a))));
  // brushed metal: a soft diagonal sheen
  const metal = (g, w, h, c, sh) => grad(g, 0, 0, w, h, [sh(shade(c, 0.18)), sh(c), sh(shade(c, -0.12))]);
  // vents: n slits across a box
  function slits(g, col, x, y, w, h, n, vertical) {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      if (vertical) { const sx = x + (i + 0.5) * w / n; rr(g, sx - w / n * 0.2, y, w / n * 0.4, h, w / n * 0.2); }
      else { const sy = y + (i + 0.5) * h / n; rr(g, x, sy - h / n * 0.2, w, h / n * 0.4, h / n * 0.2); }
      g.fill();
    }
  }
  // a mesh: a grid of small holes (a flat tint when too small to see)
  function mesh(g, col, x, y, w, h, step) {
    if (!fine(step * 0.5)) { g.fillStyle = col; g.globalAlpha = 0.45; g.fillRect(x, y, w, h); g.globalAlpha = 1; return; }
    g.fillStyle = col;
    for (let j = 0, yy = y + step / 2; yy < y + h; yy += step * 0.87, j++) {
      for (let xx = x + step / 2 + (j % 2) * step / 2; xx < x + w; xx += step) { g.beginPath(); g.arc(xx, yy, step * 0.3, 0, TAU); g.fill(); }
    }
  }
  // an axial fan from the front: the well, the blades, the hub (an RGB ring on newer ones)
  function fan(g, cx, cy, r, sh, o) {
    o = o || {};
    dot(g, sh(o.well || COL.well), cx, cy, r);
    const n = o.n || 7, rot = o.rot == null ? 0.35 : o.rot;
    g.fillStyle = sh(o.blade || '#3b3f47');
    for (let i = 0; i < n; i++) {
      g.save(); g.translate(cx, cy); g.rotate(rot + i * TAU / n);
      g.beginPath(); g.ellipse(r * 0.53, 0, r * 0.41, r * (o.wide || 0.2), 0.6, 0, TAU); g.fill();
      g.restore();
    }
    if (o.rgb) { g.strokeStyle = rgbGrad(g, cx - r, cy - r, cx + r, cy + r); g.lineWidth = r * 0.08; g.beginPath(); g.arc(cx, cy, r * 0.95, 0, TAU); g.stroke(); }
    dot(g, sh(o.hub || '#2f3239'), cx, cy, r * 0.3);
    dot(g, sh(shade(o.hub || '#2f3239', 0.14)), cx - r * 0.03, cy - r * 0.03, r * 0.2);
  }
  // a radial (blower) fan: many thin curved blades
  function blower(g, cx, cy, r, sh) {
    dot(g, sh(COL.well), cx, cy, r);
    g.strokeStyle = sh('#4a4e57'); g.lineWidth = r * 0.06;
    for (let i = 0; i < 22; i++) {
      const a = i * TAU / 22;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42);
      g.quadraticCurveTo(cx + Math.cos(a + 0.25) * r * 0.7, cy + Math.sin(a + 0.25) * r * 0.7, cx + Math.cos(a + 0.2) * r * 0.92, cy + Math.sin(a + 0.2) * r * 0.92);
      g.stroke();
    }
    dot(g, sh('#2f3239'), cx, cy, r * 0.4);
  }
  // a round fan guard: rings and spokes
  function guard(g, cx, cy, r, col, lw) {
    g.strokeStyle = col; g.lineWidth = lw;
    for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(cx, cy, r * k / 4, 0, TAU); g.stroke(); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; line(g, col, lw, cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  }
  // a calm wallpaper for a lit screen, or a dark glossy one
  function screenFill(g, x, y, w, h, lit, year, sh) {
    if (lit) {
      const c = WALL[Math.abs(Math.floor(year || 2016)) % WALL.length];
      g.fillStyle = grad(g, x, y, x, y + h, [sh('#3b4a74'), sh(mix('#3b4a74', c, 0.55)), sh(c)]);
      g.fillRect(x, y, w, h);
      g.fillStyle = rgba('#1d2a4a', 0.35);
      g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w * 0.35, y + h * 0.62); g.lineTo(x + w * 0.6, y + h * 0.8); g.lineTo(x + w * 0.85, y + h * 0.55); g.lineTo(x + w, y + h * 0.7); g.lineTo(x + w, y + h); g.fill();
    } else {
      g.fillStyle = grad(g, x, y, x + w, y + h, [sh('#2a3140'), sh(COL.screen), sh('#161a24')]);
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255, 255, 255, 0.06)';
      g.beginPath(); g.moveTo(x + w * 0.12, y); g.lineTo(x + w * 0.42, y); g.lineTo(x + w * 0.2, y + h); g.lineTo(x - w * 0.1, y + h); g.fill();
    }
  }
  // a keyboard's keys in a rectangle (rows of rounded caps; stripes when too small)
  function keys(g, x, y, w, h, cap, sh, o) {
    o = o || {};
    const rows = o.rows || 6, cols = o.cols || 15;
    const kh = h / rows, kw = w / cols;
    if (!fine(kw * 0.5)) { for (let r = 0; r < rows; r++) fill(g, sh(cap), x, y + r * kh + kh * 0.12, w, kh * 0.76, kh * 0.2); return; }
    for (let r = 0; r < rows; r++) {
      let cx = x;
      const ky = y + r * kh;
      while (cx < x + w - kw * 0.4) {
        let ww = kw;
        if (r === rows - 1 && cx > x + w * 0.25 && cx < x + w * 0.35) ww = w * 0.36;      // the space bar
        if (r > 0 && r < rows - 1 && cx === x) ww = kw * (1 + r * 0.2);                   // tab, caps, shift
        ww = Math.min(ww, x + w - cx);
        fill(g, sh(o.side || shade(cap, -0.25)), cx + kw * 0.06, ky + kh * 0.08, ww - kw * 0.12, kh * 0.84, kh * 0.16);
        fill(g, sh(cap), cx + kw * 0.12, ky + kh * 0.1, ww - kw * 0.24, kh * (o.flat ? 0.78 : 0.62), kh * 0.14);
        cx += ww;
      }
    }
  }

  // ---------- the little box engine ----------
  // A model: boxes in mm, x to the right, y from the back (0) to the front, z up. A box's face is painted by a
  // function (g, faceW, faceH, sh, box) in the face's own coordinates — top: u right, v back → front; front: u
  // right, v down; right: u front → back, v down — or filled with the box's colour; sh(c) tones a colour for the
  // light (the top lighter, the right side darker). A box with `only: ['front']` is a flat card standing in space;
  // `ghost` boxes only widen the bounds (in the views listed in `boundsIn`). post(g, pr) hooks draw what is not a
  // box (pins, cables, tubes) with pr.pt(x, y, z) → the view's point.
  function model(o) { return Object.assign({ boxes: [], post: [] }, o); }
  function add(m, o) { const b = Object.assign({ x: 0, y: 0, z: 0, w: 1, d: 1, h: 1, c: '#888888' }, o); m.boxes.push(b); return b; }

  const VIEWS = {
    shop: (m) => m.shopView || (m.lie ? { kind: 'obl', kx: 0.36, ky: 0.5, top: 0.12 } : { kind: 'obl', kx: 0.42, ky: 0.3, top: 0.12 }),
    desk: (m) => m.deskView || { kind: 'obl', kx: 0, ky: m.lie ? 0.32 : 0.14, top: 0.1 },
    assembly: (m) => ({ kind: m.asm || 'top' }),
    codex: (m) => ({ kind: m.codex || (m.lie ? 'top' : 'front') })
  };
  const FACES = { obl: ['right', 'top', 'front'], top: ['top'], front: ['front'], side: ['right'] };
  const sep = (a0, a1, b0, b1) => (a1 <= b0 + 1e-6 ? -1 : b1 <= a0 + 1e-6 ? 1 : 0);
  const CMP = {
    obl: (a, b) => sep(a.z, a.z + a.h, b.z, b.z + b.h) || sep(a.y, a.y + a.d, b.y, b.y + b.d) || sep(a.x, a.x + a.w, b.x, b.x + b.w) || (a.order || 0) - (b.order || 0),
    top: (a, b) => sep(a.z, a.z + a.h, b.z, b.z + b.h) || (a.z + a.h) - (b.z + b.h) || (a.order || 0) - (b.order || 0),
    front: (a, b) => sep(a.y, a.y + a.d, b.y, b.y + b.d) || (a.y + a.d) - (b.y + b.d) || (a.order || 0) - (b.order || 0),
    side: (a, b) => sep(a.x, a.x + a.w, b.x, b.x + b.w) || (a.x + a.w) - (b.x + b.w) || (a.order || 0) - (b.order || 0)
  };

  function projector(m, v) {
    const inView = (b) => !b.boundsIn || b.boundsIn.indexOf(v.kind) >= 0;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const b of m.boxes) {
      if (!inView(b)) continue;
      x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.d);
      z0 = Math.min(z0, b.z); z1 = Math.max(z1, b.z + b.h);
    }
    const Y1 = y1, Ymin = y0, Z1 = z1;
    let pt;
    if (v.kind === 'obl') pt = (x, y, z) => [x + (Y1 - y) * v.kx, (Z1 - z) + (y - Ymin) * v.ky];
    else if (v.kind === 'top') pt = (x, y) => [x, y];
    else if (v.kind === 'front') pt = (x, y, z) => [x, Z1 - z];
    else pt = (x, y, z) => [Y1 - y, Z1 - z];
    let sx0 = Infinity, sx1 = -Infinity, sy0 = Infinity, sy1 = -Infinity;
    for (const b of m.boxes) {
      if (!inView(b)) continue;
      for (const cx of [b.x, b.x + b.w]) for (const cy of [b.y, b.y + b.d]) for (const cz of [b.z, b.z + b.h]) {
        const p = pt(cx, cy, cz);
        sx0 = Math.min(sx0, p[0]); sx1 = Math.max(sx1, p[0]); sy0 = Math.min(sy0, p[1]); sy1 = Math.max(sy1, p[1]);
      }
    }
    // the floor's box (no ghosts): where the shop's shadow goes
    let fx0 = Infinity, fx1 = -Infinity, fy0 = Infinity, fy1 = -Infinity, fz = Infinity;
    for (const b of m.boxes) if (!b.ghost) { fx0 = Math.min(fx0, b.x); fx1 = Math.max(fx1, b.x + b.w); fy0 = Math.min(fy0, b.y); fy1 = Math.max(fy1, b.y + b.d); fz = Math.min(fz, b.z); }
    return { v, pt, Y1, Ymin, Z1, floor: { x0: fx0, x1: fx1, y0: fy0, y1: fy1, z: fz }, bx: sx0, by: sy0, bw: Math.max(1, sx1 - sx0), bh: Math.max(1, sy1 - sy0) };
  }
  function faceTf(pr, b, face) {
    const { v, Y1, Ymin, Z1 } = pr;
    if (v.kind === 'obl') {
      const kx = v.kx, ky = v.ky;
      if (face === 'front') return [1, 0, 0, 1, b.x + (Y1 - b.y - b.d) * kx, Z1 - b.z - b.h + (b.y + b.d - Ymin) * ky];
      if (face === 'top') return [1, 0, -kx, ky, b.x + (Y1 - b.y) * kx, Z1 - b.z - b.h + (b.y - Ymin) * ky];
      return [kx, -ky, 0, 1, b.x + b.w + (Y1 - b.y - b.d) * kx, Z1 - b.z - b.h + (b.y + b.d - Ymin) * ky];
    }
    if (v.kind === 'top') return [1, 0, 0, 1, b.x, b.y];
    if (v.kind === 'front') return [1, 0, 0, 1, b.x, Z1 - b.z - b.h];
    return [1, 0, 0, 1, Y1 - b.y - b.d, Z1 - b.z - b.h];
  }
  function paintModel(g, m, pr) {
    const v = pr.v;
    const list = m.boxes.filter((b) => !b.ghost).sort(CMP[v.kind]);
    for (const b of list) {
      for (const f of FACES[v.kind]) {
        if (v.kind === 'obl' && ((f === 'right' && !(v.kx > 0)) || (f === 'top' && !(v.ky > 0)))) continue;
        if (b.only && b.only.indexOf(f) < 0) continue;
        const p = b[f];
        if (p === false) continue;
        const fw = f === 'right' ? b.d : b.w, fh = f === 'top' ? b.d : b.h;
        const t = v.kind === 'obl' ? (f === 'top' ? v.top : f === 'right' ? -0.16 : 0) : 0;
        const sh = t ? (c) => (typeof c === 'string' && c.charAt(0) === '#' ? shade(c, t) : c) : (c) => c;
        g.save();
        g.transform.apply(g, faceTf(pr, b, f));
        if (typeof p === 'function') p(g, fw, fh, sh, b);
        else fill(g, sh(b.c), 0, 0, fw, fh, b.r || 0);
        g.restore();
      }
    }
    for (const fn of m.post) fn(g, pr);
  }

  // ---------- the parts ----------
  const hashOf = (s) => (typeof Rng !== 'undefined' ? Rng.hash(s) : 7);
  const rngOf = (s) => (typeof Rng !== 'undefined' ? Rng.stream(hashOf(s)) : { float: () => 0.5 });
  const accentOf = (P) => ACCENTS[hashOf(P.id || P.kind + P.year) % ACCENTS.length];
  const text = (P) => ((P.id || '') + ' ' + (P.name || '') + ' ' + (P.brand || '')).toLowerCase();

  // CPU: the substrate with the golden triangle, the lid (IHS) by socket and era, pins (AMD to AM4, laptops) or pads
  function cpu(P) {
    const y = P.year, s = String(P.socket || '').toLowerCase(), t = text(P);
    const mobile = /mpga|478|bga|mobile/.test(s) || (!s && (y < 2009 || /core2|t\d{4}/.test(t)));
    const amd = /^am|^fm|^tr|^sp/.test(s) || /amd|ryzen|athlon|threadripper/.test(t);
    const am5 = /am5|am6/.test(s) || (amd && !s && y >= 2022);
    const pins = mobile || (amd && !am5 && !/^sp|^tr/.test(s));
    let w = 37.5, d = 37.5;
    if (mobile) w = d = 35; else if (amd && y < 2030) w = d = 40; else if (y >= 2030) { w = 46; d = 40; } else if (y >= 2021) { w = 45; d = 37.5; }
    const sub = mobile ? '#3f7350' : amd ? '#2f6a50' : y < 2016 ? '#4d7c4a' : '#2f5a44';
    const lid = y >= 2030 ? '#646b76' : '#c9ced5';
    const m = model({ lie: true, asm: 'top', codex: 'top' });
    add(m, { w, d, h: 1.3, c: sub, front: (g, fw, fh, sh) => fill(g, sh(shade(sub, -0.25)), 0, 0, fw, fh),
      top: (g, fw, fh, sh) => {
        fill(g, sh(sub), 0, 0, fw, fh, 0.8);
        if (fine(0.5)) {                     // little capacitors round the lid
          const r = rngOf('caps' + fw);
          for (let i = 0; i < 14; i++) {
            const side = i % 4, k = r.float();
            const cx = side < 2 ? 2 + k * (fw - 6) : side === 2 ? 1.4 : fw - 2.6, cy = side === 0 ? 1.4 : side === 1 ? fh - 2.6 : 2 + k * (fh - 6);
            fill(g, sh('#b9a27a'), cx, cy, 1.2, 0.7);
          }
        }
        g.fillStyle = sh(COL.gold);
        g.beginPath(); g.moveTo(1, fh - 1); g.lineTo(1 + fw * 0.11, fh - 1); g.lineTo(1, fh - 1 - fw * 0.11); g.closePath(); g.fill();
      } });
    if (mobile) {
      add(m, { x: w * 0.3, y: d * 0.28, z: 1.3, w: 12, d: 13, h: 0.7, c: '#3d414a', top: (g, fw, fh, sh) => { fill(g, sh('#3d414a'), 0, 0, fw, fh, 0.4); fill(g, 'rgba(255,255,255,0.12)', 1, 1, fw * 0.4, fh - 2, 0.3); } });
      add(m, { x: w * 0.68, y: d * 0.55, z: 1.3, w: 5, d: 6, h: 0.5, c: '#3d414a' });
    } else {
      const iw = w * (amd ? 0.86 : 0.8), id = d * (amd ? 0.86 : 0.78);
      add(m, { x: (w - iw) / 2, y: (d - id) / 2, z: 1.3, w: iw, d: id, h: 2.6, c: lid,
        front: (g, fw, fh, sh) => fill(g, sh(shade(lid, -0.2)), 0, 0, fw, fh, 0.4),
        top: (g, fw, fh, sh) => {
          fill(g, metal(g, fw, fh, lid, sh), 0, 0, fw, fh, amd ? 2.2 : 0.8);
          if (am5) {                         // the cut-outs on two sides, with capacitors in them
            for (const cx of [fw * 0.3, fw * 0.7]) for (const cy of [0, fh]) {
              fill(g, sh(sub), cx - fw * 0.09, cy - fh * 0.08, fw * 0.18, fh * 0.16, 1);
              if (fine(0.5)) for (let i = 0; i < 3; i++) fill(g, sh('#b9a27a'), cx - fw * 0.06 + i * fw * 0.045, cy ? fh - fh * 0.06 : fh * 0.02, 0.9, fh * 0.035);
            }
          } else if (!amd) {                 // Intel's lid: a raised plate over a wider skirt with notches
            fill(g, sh(shade(lid, 0.08)), fw * 0.08, fh * 0.06, fw * 0.84, fh * 0.88, 0.8);
            for (const cx of [0, fw]) dot(g, sh(sub), cx, fh / 2, fh * 0.07);
          }
          if (y >= 2030) {                   // the invented era: a graphite lid with a small inlaid unit
            fill(g, sh('#4f9a9a'), fw * 0.62, fh * 0.18, fw * 0.2, fh * 0.2, 0.8);
            line(g, sh('#7d848f'), 0.25, fw * 0.12, fh * 0.75, fw * 0.55, fh * 0.75);
          }
          fill(g, 'rgba(255,255,255,0.16)', fw * 0.1, fh * 0.1, fw * 0.35, fh * 0.12, 0.6);
        } });
    }
    if (pins) {
      add(m, { ghost: true, x: 0, y: 0, z: -1.8, w, d, h: 1.8, boundsIn: ['obl', 'front'] });
      m.post.push((g, pr) => {
        if (pr.v.kind === 'top') return;
        g.strokeStyle = COL.gold; g.lineWidth = 0.35;
        const step = fine(1.4) ? 1.4 : 3;
        g.beginPath();
        for (let x = 1; x < w - 0.5; x += step) { const a = pr.pt(x, d - 0.8, 0), b = pr.pt(x, d - 0.8, -1.6); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
        if (pr.v.kind === 'obl' && pr.v.kx > 0) for (let yy = 1; yy < d - 0.5; yy += step) { const a = pr.pt(w - 0.8, yy, 0), b = pr.pt(w - 0.8, yy, -1.6); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
        g.stroke();
      });
    }
    // the Codex shows the underside too: the pins' grid or the gold pads
    m.codexPlus = { w, h: d, paint: (g) => {
      fill(g, sub, 0, 0, w, d, 0.8);
      const step = pins ? 1.6 : 1.2;
      if (!fine(step * 0.4)) { g.fillStyle = rgba(COL.gold, 0.6); g.fillRect(2, 2, w - 4, d - 4); }
      else {
        g.fillStyle = COL.gold;
        for (let yy = 2; yy < d - 1.5; yy += step) for (let xx = 2; xx < w - 1.5; xx += step) {
          if (!pins && Math.abs(xx - w / 2) < w * 0.16 && Math.abs(yy - d / 2) < d * 0.2) continue;
          if (xx + (d - yy) < 6) continue;                       // the keyed corner
          if (pins) { g.beginPath(); g.arc(xx, yy, 0.42, 0, TAU); g.fill(); } else g.fillRect(xx - 0.35, yy - 0.35, 0.7, 0.7);
        }
      }
      if (!pins) { fill(g, shade(sub, -0.1), w * 0.36, d * 0.32, w * 0.28, d * 0.36, 0.5); for (let i = 0; i < 12; i++) fill(g, '#b9a27a', w * 0.38 + (i % 4) * w * 0.065, d * 0.36 + Math.floor(i / 4) * d * 0.1, 0.9, 0.6); }
      g.fillStyle = COL.gold; g.beginPath(); g.moveTo(1, d - 1); g.lineTo(1 + w * 0.11, d - 1); g.lineTo(1, d - 1 - w * 0.11); g.fill();
    } };
    return m;
  }

  // the board's layout (mm, the board seen from the front as it stands in a tower: the I/O at the top left)
  function boardLayout(P) {
    const y = P.year, form = P.form || 'atx', s = String(P.socket || '').toLowerCase(), t = text(P);
    const itx = form === 'itx', matx = form === 'matx';
    const W = itx ? 170 : 244, D = itx ? 170 : matx ? 244 : 305;
    const pga = /^am[234]|^fm/.test(s) || (!s && /am[34]|b350|b450|b550|x370|x470|x570|a320|970a|990fx/.test(t));
    const L = { W, D, y, pga, form };
    if (itx) {
      Object.assign(L, { io: { x: 0, y: 8, w: 24, d: 132 }, socket: { x: 60, y: 30, w: 50, d: 54 }, cpu8: { x: 28, y: 1, w: 18, d: 8 },
        vrm: [{ x: 60, y: 10, w: 62, d: 16 }, { x: 34, y: 30, w: 20, d: 60 }], atx24: { x: 158, y: 20, w: 10, d: 52 }, sata: { x: 158, y: 92, w: 10, d: 26 },
        chipset: null, battery: null, front: { x: 120, y: 160, w: 30, d: 7 } });
      L.ram = [0, 1].slice(0, Math.min(2, P.ramSlots || 2)).map((i) => ({ x: 132 + i * 8.5, y: 16, w: 6, d: 133 }));
      L.pcie16 = [{ x: 8, y: 150, w: 89, d: 7 }]; L.pcie1 = []; L.pci = [];
      L.m2 = (P.m2 ? P.m2.length : y >= 2016 ? 1 : 0) ? [{ x: 20, y: 98, w: 80, d: 22 }] : [];
    } else {
      Object.assign(L, { io: { x: 0, y: 10, w: 30, d: 158 }, socket: { x: 93, y: 52, w: 50, d: 54 }, cpu8: { x: 36, y: 2, w: 18, d: 8 },
        vrm: [{ x: 80, y: 16, w: 80, d: 22 }, { x: 64, y: 50, w: 20, d: 66 }], atx24: { x: 228, y: 100, w: 12, d: 52 },
        sata: { x: 230, y: matx ? 180 : 192, w: 11, d: 46 }, chipset: { x: 168, y: matx ? 192 : 204, w: 38, d: 38 },
        battery: { x: 150, y: matx ? 226 : 268, r: 9 }, front: { x: 192, y: D - 12, w: 32, d: 7 } });
      const n = clamp(P.ramSlots || 4, 2, 4);
      L.ram = []; for (let i = 0; i < n; i++) L.ram.push({ x: 171 + i * 8.6, y: 20, w: 6, d: 133 });
      const rows = matx ? [176, 196, 217, 237] : [176, 196, 217, 237, 257, 278];
      const n16 = P.pcie16 != null ? clamp(P.pcie16, 1, 3) : 1;
      const nm2 = P.m2 ? P.m2.length : y >= 2020 ? 2 : y >= 2015 ? 1 : 0;
      L.pcie16 = [{ x: 30, y: rows[1], w: 89, d: 7 }]; L.pcie1 = [{ x: 30, y: rows[0], w: 25, d: 7 }]; L.pci = []; L.m2 = [];
      if (nm2 > 0) L.m2.push({ x: 36, y: rows[1] + 11, w: 80, d: 22 }); else L.pcie1.push({ x: 30, y: rows[2], w: 25, d: 7 });
      if (n16 > 1) L.pcie16.push({ x: 30, y: rows[3], w: 89, d: 7 }); else if (y < 2014) L.pci.push({ x: 30, y: rows[3], w: 85, d: 7 }); else L.pcie1.push({ x: 30, y: rows[3], w: 25, d: 7 });
      if (!matx) {
        if (nm2 > 1) L.m2.push({ x: 36, y: rows[3] + 11, w: 80, d: 22 }); else if (y < 2014) L.pci.push({ x: 30, y: rows[4], w: 85, d: 7 });
        if (n16 > 2) L.pcie16.push({ x: 30, y: rows[5], w: 89, d: 7 }); else if (y < 2014) L.pci.push({ x: 30, y: rows[5], w: 85, d: 7 }); else L.pcie1.push({ x: 30, y: rows[5], w: 25, d: 7 });
      }
    }
    if (pga) L.socket = { x: L.socket.x + 3, y: L.socket.y + 3, w: 44, d: 48 };
    return L;
  }

  function board(P) {
    const y = P.year;
    if (P.form === 'laptop') return laptopBoard(P);
    const L = boardLayout(P), pcb = PCB(y);
    const m = model({ lie: true, asm: 'top', codex: 'top', anchors: L, deskView: { kind: 'top' } });
    const hsCol = y < 2014 ? '#4f6f9a' : y < 2018 ? '#3d424b' : y < 2028 ? '#4b5059' : '#dcd9d2';
    const slotA = y < 2014 ? '#4d6fa8' : y < 2028 ? '#30333a' : '#e2dfd8', slotB = y < 2014 ? '#2a2d33' : y < 2028 ? '#6a707a' : '#bfc4cb';
    add(m, { w: L.W, d: L.D, h: 1.6, c: pcb, front: (g, fw, fh, sh) => fill(g, sh(shade(pcb, -0.3)), 0, 0, fw, fh),
      top: (g, fw, fh, sh) => {
        fill(g, sh(pcb), 0, 0, fw, fh, 2);
        if (fine(0.4)) {                     // faint traces and the mounting holes
          g.strokeStyle = rgba(sh(shade(pcb, 0.25)), 0.5); g.lineWidth = 0.5;
          const r = rngOf('traces' + y + fw);
          g.beginPath();
          for (let i = 0; i < 26; i++) { const x0 = r.float() * fw, y0 = r.float() * fh, l = 10 + r.float() * 30; g.moveTo(x0, y0); g.lineTo(x0 + l, y0); g.lineTo(x0 + l + 6, y0 + 6); }
          g.stroke();
        }
        for (const [hx, hy] of [[6, 10], [fw - 8, 10], [6, fh - 8], [fw - 8, fh - 8], [fw * 0.55, fh * 0.45]]) { dot(g, sh('#c8ccd2'), hx, hy, 3.2); dot(g, sh(shade(pcb, -0.3)), hx, hy, 1.6); }
        if (L.battery) { dot(g, sh('#c8ccd2'), L.battery.x, L.battery.y, L.battery.r); dot(g, sh('#e3e6ea'), L.battery.x - 1, L.battery.y - 1, L.battery.r * 0.7); }
        if (y >= 2014 && L.form !== 'itx') line(g, rgba('#ffffff', 0.35), 0.6, 2, fh * 0.76, 28, fh * 0.76);   // the audio section's line
        if (y < 2019) for (const s of L.m2) {          // a bare M.2 slot: the drive's outline, its connector and screw
          g.strokeStyle = rgba('#ffffff', 0.25); g.lineWidth = 0.6; g.setLineDash([2, 2]); g.strokeRect(s.x + 4, s.y + 1, s.w - 4, s.d - 2); g.setLineDash([]);
          fill(g, sh(COL.black2), s.x, s.y + 2, 4, s.d - 4); dot(g, sh(COL.gold), s.x + s.w - 2, s.y + s.d / 2, 1.5);
        }
      } });
    // the I/O: bare ports before the covers of 2014, then a plastic cover (with a light strip from 2018)
    const io = L.io;
    if (y < 2014) add(m, { x: -3, y: io.y, z: 1.6, w: 24, d: io.d, h: 16, c: COL.aluDark, top: (g, fw, fh, sh) => {
      fill(g, sh(COL.aluDark), 0, 0, fw, fh, 1);
      const r = rngOf('io');
      for (let yy = 4; yy < fh - 10; yy += 16) fill(g, sh([COL.black2, '#3d6fa8', '#c9c2b0', '#3d8a5a'][Math.floor(r.float() * 4)]), 3, yy, fw - 6, 11, 1);
    } });
    else add(m, { x: io.x, y: io.y, z: 1.6, w: io.w, d: io.d, h: 28, c: y >= 2028 ? COL.future : COL.black, top: (g, fw, fh, sh) => {
      const c = y >= 2028 ? COL.future : COL.black;
      fill(g, sh(c), 0, 0, fw, fh, 3);
      for (let i = 0; i < 5; i++) line(g, sh(shade(c, -0.12)), 0.6, fw * 0.2, fh * (0.15 + i * 0.05), fw * 0.8, fh * (0.15 + i * 0.05));
      if (y >= 2018) { g.fillStyle = y >= 2028 ? sh(COL.mint) : rgbGrad(g, 0, 0, 0, fh); rr(g, fw - 3.5, fh * 0.35, 2, fh * 0.55, 1); g.fill(); }
    } });
    // the VRM heatsinks round the socket
    const hsH = y < 2014 ? 12 : y < 2018 ? 18 : y < 2028 ? 26 : 20;
    L.vrm.forEach((v) => add(m, Object.assign({ z: 1.6, h: hsH, c: hsCol, top: (g, fw, fh, sh) => {
      fill(g, metal(g, fw, fh, hsCol, sh), 0, 0, fw, fh, 1.5);
      const along = fw > fh, n = Math.floor((along ? fw : fh) / (y < 2018 ? 3 : 6));
      for (let i = 1; i < n; i++) { const k = i / n; if (along) line(g, sh(shade(hsCol, -0.25)), 0.5, fw * k, 1, fw * k, fh - 1); else line(g, sh(shade(hsCol, -0.25)), 0.5, 1, fh * k, fw - 1, fh * k); }
      if (y >= 2028) fill(g, sh(COL.mint), along ? fw * 0.1 : fw * 0.4, along ? fh * 0.4 : fh * 0.1, along ? fw * 0.8 : fw * 0.2, along ? fh * 0.2 : fh * 0.8, 1);
    } }, v)));
    if (y < 2014) for (let i = 0; i < 6; i++) add(m, { x: 66 + i * 7, y: 120, z: 1.6, w: 5, d: 5, h: 9, c: '#6a6f78', top: (g, fw, fh, sh) => { dot(g, sh('#9aa1aa'), fw / 2, fh / 2, fw / 2); line(g, sh('#6a6f78'), 0.5, 1, fh / 2, fw - 1, fh / 2); } });
    // the CPU socket: an LGA frame with its load plate, or a PGA's white block of holes, and the lever
    const so = L.socket;
    add(m, { x: so.x, y: so.y, z: 1.6, w: so.w, d: so.d, h: 4, c: L.pga ? '#ece8df' : '#9aa1aa', top: (g, fw, fh, sh) => {
      if (L.pga) {
        fill(g, sh('#ece8df'), 0, 0, fw, fh, 1);
        if (fine(0.5)) { g.fillStyle = sh('#a59f92'); for (let yy = 4; yy < fh - 3; yy += 1.6) for (let xx = 3; xx < fw - 9; xx += 1.6) g.fillRect(xx, yy, 0.6, 0.6); }
        else fill(g, sh('#cfc9bc'), 3, 4, fw - 12, fh - 8);
        fill(g, sh('#c9c3b6'), fw - 6, 2, 3, fh - 4, 1);
        g.fillStyle = sh(COL.gold); g.beginPath(); g.moveTo(3, fh - 2); g.lineTo(9, fh - 2); g.lineTo(3, fh - 8); g.fill();
      } else {
        fill(g, metal(g, fw, fh, '#aeb4bc', sh), 0, 0, fw, fh, 1.5);
        fill(g, sh('#3a3e46'), fw * 0.12, fh * 0.12, fw * 0.76, fh * 0.76, 0.8);
        if (fine(0.45)) { g.fillStyle = rgba(COL.gold, 0.8); for (let yy = fh * 0.16; yy < fh * 0.84; yy += 1.4) for (let xx = fw * 0.16; xx < fw * 0.84; xx += 1.4) g.fillRect(xx, yy, 0.5, 0.5); }
        else fill(g, rgba(COL.gold, 0.55), fw * 0.16, fh * 0.16, fw * 0.68, fh * 0.68);
        g.fillStyle = sh(COL.gold); g.beginPath(); g.moveTo(fw * 0.12, fh * 0.88); g.lineTo(fw * 0.22, fh * 0.88); g.lineTo(fw * 0.12, fh * 0.78); g.fill();
        line(g, sh('#c8ccd2'), 1.4, fw + 2, 2, fw + 2, fh - 2);
      }
    } });
    // the slots: RAM in alternating colours (the dual-channel pairs), PCIe (steel-armoured from 2016), old white PCI
    L.ram.forEach((r, i) => add(m, Object.assign({ z: 1.6, h: 7, c: i % 2 ? slotB : slotA, top: (g, fw, fh, sh) => {
      const c = i % 2 ? slotB : slotA;
      fill(g, sh(c), 0, 0, fw, fh, 1); fill(g, sh(shade(c, -0.4)), fw * 0.35, 3, fw * 0.3, fh - 6);
      fill(g, sh(shade(c, 0.25)), 0, 0, fw, 4, 1); fill(g, sh(shade(c, 0.25)), 0, fh - 4, fw, 4, 1);
    } }, r)));
    const slot = (c, steel) => (g, fw, fh, sh) => {
      if (steel) { fill(g, sh('#b9bec6'), 0, 0, fw, fh, 1); fill(g, sh(c), 1.2, 1.2, fw - 2.4, fh - 2.4, 0.6); } else fill(g, sh(c), 0, 0, fw, fh, 1);
      fill(g, sh(shade(c, -0.4)), 2, fh * 0.38, fw - 4, fh * 0.24);
      fill(g, sh(shade(c, 0.2)), fw - 5, 0, 5, fh, 1);
    };
    L.pcie16.forEach((r) => add(m, Object.assign({ z: 1.6, h: 11, c: slotA, top: slot(slotA, y >= 2016) }, r)));
    L.pcie1.forEach((r) => add(m, Object.assign({ z: 1.6, h: 11, c: slotB, top: slot(slotB, false) }, r)));
    L.pci.forEach((r) => add(m, Object.assign({ z: 1.6, h: 12, c: '#efece4', top: slot('#efece4', false) }, r)));
    if (y >= 2019) L.m2.forEach((r) => add(m, Object.assign({ z: 1.6, h: 4, c: hsCol, top: (g, fw, fh, sh) => { fill(g, metal(g, fw, fh, hsCol, sh), 0, 0, fw, fh, 1.5); for (let i = 1; i < 6; i++) line(g, sh(shade(hsCol, -0.22)), 0.5, fw * i / 6, 2, fw * i / 6, fh - 2); } }, r)));
    if (L.chipset) add(m, Object.assign({ z: 1.6, h: y < 2014 ? 9 : 7, c: hsCol, top: (g, fw, fh, sh) => {
      fill(g, metal(g, fw, fh, hsCol, sh), 0, 0, fw, fh, y < 2014 ? 2 : 5);
      if (y < 2014) for (let i = 1; i < 7; i++) line(g, sh(shade(hsCol, -0.25)), 0.6, 2, fh * i / 7, fw - 2, fh * i / 7);
      else fill(g, sh(shade(hsCol, 0.12)), fw * 0.2, fh * 0.2, fw * 0.6, fh * 0.6, 3);
    } }, L.chipset));
    const connector = (cols, rows, c) => (g, fw, fh, sh) => {
      fill(g, sh(c), 0, 0, fw, fh, 0.8);
      if (!fine(0.6)) return;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) fill(g, sh(shade(c, -0.45)), 0.8 + i * (fw - 1.6) / cols + 0.3, 0.8 + j * (fh - 1.6) / rows + 0.3, (fw - 1.6) / cols - 0.6, (fh - 1.6) / rows - 0.6, 0.3);
    };
    const conCol = y < 2014 ? '#efece4' : COL.black;
    add(m, Object.assign({ z: 1.6, h: 12, c: conCol, top: connector(2, 12, conCol) }, L.atx24));
    add(m, Object.assign({ z: 1.6, h: 12, c: conCol, top: connector(4, 2, conCol) }, L.cpu8));
    add(m, Object.assign({ z: 1.6, h: 8, c: y < 2014 ? '#4d6fa8' : COL.black2, top: connector(1, 4, y < 2014 ? '#4d6fa8' : COL.black2) }, L.sata));
    add(m, Object.assign({ z: 1.6, h: 6, c: COL.black2, top: connector(9, 2, COL.black2) }, L.front));
    return m;
  }
  function laptopBoard(P) {
    const y = P.year, pcb = PCB(y);
    const m = model({ lie: true, asm: 'top', codex: 'top', anchors: { ram: [{ x: 150, y: 20, w: 70, d: 9 }, { x: 150, y: 34, w: 70, d: 9 }], socket: { x: 64, y: 44, w: 32, d: 32 }, pcie16: [], m2: [] } });
    add(m, { w: 260, d: 170, h: 1.4, c: pcb, top: (g, fw, fh, sh) => {
      g.fillStyle = sh(pcb); g.beginPath(); g.moveTo(4, 0); g.lineTo(fw - 50, 0); g.lineTo(fw - 50, 18); g.lineTo(fw, 18); g.lineTo(fw, fh - 30); g.lineTo(fw - 70, fh - 30); g.lineTo(fw - 90, fh); g.lineTo(4, fh); g.lineTo(0, fh - 4); g.lineTo(0, 4); g.closePath(); g.fill();
      dot(g, sh(COL.well), 200, 110, 28);                                    // the fan's opening
      for (const [cx, cy, w, h] of [[24, 30, 18, 18], [24, 70, 14, 10], [120, 110, 22, 22], [40, 120, 12, 16]]) fill(g, sh(COL.chip), cx, cy, w, h, 0.6);
    } });
    add(m, { x: 64, y: 44, z: 1.4, w: 32, d: 32, h: 1.2, c: '#3f7350', top: (g, fw, fh, sh) => { fill(g, sh('#3f7350'), 0, 0, fw, fh, 0.8); fill(g, sh('#3d414a'), fw * 0.3, fh * 0.3, fw * 0.4, fh * 0.4, 0.4); } });
    for (const r of m.anchors.ram) add(m, Object.assign({ z: 1.4, h: 5, c: COL.black2 }, r));
    return m;
  }

  // RAM: a stick by its kind (the key notch moves: DDR2, DDR3, DDR4, DDR5, DDR6), bare or under a heat spreader
  const NOTCH = { ddr2: 0.47, ddr3: 0.41, ddr4: 0.54, ddr5: 0.5, ddr6: 0.56 };
  function ram(P) {
    const y = P.year, t = text(P);
    const kind = P.ram || (t.match(/ddr\d/) || [y < 2009 ? 'ddr2' : y < 2016 ? 'ddr3' : y < 2022 ? 'ddr4' : y < 2031 ? 'ddr5' : 'ddr6'])[0];
    const so = P.form === 'sodimm' || /so-?dimm|-so-/.test(t);
    const W = so ? 67.6 : 133.35;
    const fancy = /vengeance|fury|hyperx|ripjaws|trident|dominator|rgb|lpx/.test(t) || P.tier === 'high';
    const spreader = !so && (fancy || (y >= 2014 && P.tier !== 'budget') || kind === 'ddr6');
    const rgbBar = spreader && (kind === 'ddr5' || kind === 'ddr6' || (y >= 2018 && P.tier === 'high') || /rgb/.test(t));
    const H = so ? 30 : !spreader ? 31 : rgbBar ? 42 : kind === 'ddr3' ? 36 : 33;
    const pcb = y < 2014 || kind === 'ddr2' ? '#3d7a52' : '#2a2d33';
    const sp = kind === 'ddr6' ? '#e2dfd8' : kind === 'ddr3' ? '#3a3f48' : y >= 2022 ? '#4a4f58' : '#2f3239';
    const m = model({ lie: false, asm: 'top', codex: 'front' });
    const nx = (NOTCH[kind] || 0.5) * W * (so ? 0.9 : 1);
    add(m, { y: spreader ? 2.4 : 0.8, w: W, d: spreader ? 1.2 : 3.4, h: so ? 30 : 31, c: pcb, order: -1, right: false,
      top: (g, fw, fh, sh) => { fill(g, sh(pcb), 0, fh * 0.35, fw, fh * 0.3); const n = so ? 4 : 8, cw = (fw - 8) / n; for (let i = 0; i < n; i++) { fill(g, sh(COL.chip), 4 + i * cw + cw * 0.12, 0, cw * 0.76, fh * 0.35); fill(g, sh(COL.chip), 4 + i * cw + cw * 0.12, fh * 0.65, cw * 0.76, fh * 0.35); } },
      front: (g, fw, fh, sh) => {
        g.fillStyle = sh(pcb);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(fw, 0); g.lineTo(fw, fh * 0.45); g.lineTo(fw - 1.5, fh * 0.5); g.lineTo(fw, fh * 0.55); g.lineTo(fw, fh);
        g.lineTo(nx + 1, fh); g.lineTo(nx + 1, fh - 3.5); g.quadraticCurveTo(nx, fh - 4.6, nx - 1, fh - 3.5); g.lineTo(nx - 1, fh); g.lineTo(0, fh);
        g.lineTo(0, fh * 0.55); g.lineTo(1.5, fh * 0.5); g.lineTo(0, fh * 0.45); g.closePath(); g.fill();
        g.fillStyle = sh(COL.gold);                    // the gold fingers
        const step = fine(0.9) ? 0.95 : 2.5;
        for (let x = 2; x < fw - 2; x += step) if (Math.abs(x - nx) > 1.6) g.fillRect(x, fh - 3.6, step * 0.6, 3.4);
        const n = so ? 4 : 8, cw = (fw - 8) / n;      // the chips, when no spreader hides them
        for (let i = 0; i < n; i++) fill(g, sh(COL.chip), 4 + i * cw + cw * 0.12, fh * 0.2, cw * 0.76, fh * 0.42, 0.4);
        fill(g, sh(COL.label), fw * 0.08, fh * 0.05, fw * 0.25, fh * 0.1, 0.3);
      } });
    if (spreader) {
      add(m, { x: 0, y: 0.6, z: 5, w: W, d: 4.8, h: H - 5 - (rgbBar ? 6 : 0), c: sp, front: (g, fw, fh, sh) => {
        g.fillStyle = metal(g, fw, fh, sp, sh);
        g.beginPath();
        if (kind === 'ddr3' && fancy) {               // the 2011 spreaders' jagged crest
          g.moveTo(0, fh); g.lineTo(0, fh * 0.2);
          for (let i = 0; i < 9; i++) g.lineTo(fw * (i + 0.5) / 9, i % 2 ? 0 : fh * 0.12);
          g.lineTo(fw, fh * 0.2); g.lineTo(fw, fh); g.closePath();
        } else rr(g, 0, 0, fw, fh, 1.2);
        g.fill();
        fill(g, sh(shade(sp, -0.12)), fw * 0.06, fh * 0.32, fw * 0.88, fh * 0.42, 1);
        line(g, sh(shade(sp, 0.25)), 0.5, fw * 0.08, fh * 0.28, fw * 0.92, fh * 0.28);
        if (kind === 'ddr6') fill(g, sh(COL.mint), fw * 0.1, fh * 0.5, fw * 0.3, fh * 0.08, 0.5);
      }, top: (g, fw, fh, sh) => fill(g, sh(shade(sp, 0.08)), 0, 0, fw, fh, 0.8) });
      if (rgbBar) add(m, { x: 0, y: 0.6, z: H - 6, w: W, d: 4.8, h: 6, c: '#ece8e0', front: (g, fw, fh, sh) => { fill(g, sh('#f4f1ea'), 0, 0, fw, fh, 1.5); g.fillStyle = kind === 'ddr6' ? sh(COL.mint) : rgbGrad(g, 0, 0, fw, 0, 0.8); rr(g, 1.5, fh * 0.2, fw - 3, fh * 0.6, 1); g.fill(); },
        top: (g, fw, fh, sh) => { g.fillStyle = kind === 'ddr6' ? sh(COL.mint) : rgbGrad(g, 0, 0, fw, 0); rr(g, 0, 0, fw, fh, 1); g.fill(); } });
    }
    return m;
  }

  // storage: a 3.5" or 2.5" hard disk, a 2.5" SATA SSD, an M.2 NVMe stick (a heatsink on the newer fast ones)
  function storage(P) {
    const y = P.year, t = text(P);
    const type = P.type || (/nvme|980|990|970|960|9100|9500|1290|sn\d|m\.?2|pro-\d+t/.test(t) ? 'nvme' : /ssd|m4-|850|860|870|mx\d|evo/.test(t) ? 'sata-ssd' : 'hdd');
    if (type === 'nvme') {
      const heat = (y >= 2021 && P.tier === 'high') || y >= 2028 || /heatsink/.test(t);
      const m = model({ lie: true, asm: 'top', codex: 'top' });
      add(m, { w: 80, d: 22, h: 0.9, c: '#24272d', top: (g, fw, fh, sh) => {
        g.fillStyle = sh('#24272d'); g.beginPath(); g.moveTo(0, 0); g.lineTo(fw - 2, 0); g.arc(fw - 2, fh / 2, 2.2, -PI / 2, PI / 2, true); g.lineTo(fw - 2, fh);
        g.lineTo(0, fh); g.lineTo(0, fh * 0.75); g.lineTo(1.5, fh * 0.72); g.lineTo(1.5, fh * 0.62); g.lineTo(0, fh * 0.6); g.closePath(); g.fill();
        dot(g, sh(COL.gold), fw - 2, fh / 2, 1.3);
        g.fillStyle = sh(COL.gold); for (let yy = 1; yy < fh - 1; yy += 0.8) if (yy < fh * 0.6 || yy > fh * 0.74) g.fillRect(0.3, yy, 2.6, 0.45);
        fill(g, sh(COL.chip2), 8, 4, 12, 14, 0.5);                     // the controller
        fill(g, sh(COL.chip), 26, 3.5, 20, 15, 0.4); fill(g, sh(COL.chip), 50, 3.5, 20, 15, 0.4);   // the flash
        fill(g, sh(COL.label), 24, 2.5, 30, 17, 0.5);
        fill(g, sh(shade(COL.label, -0.1)), 27, 6, 18, 1.4); fill(g, sh(shade(COL.label, -0.1)), 27, 9, 12, 1.4);
      } });
      if (heat) add(m, { x: 5, y: 0.5, z: 0.9, w: 70, d: 21, h: y >= 2028 ? 3 : 6, c: y >= 2028 ? '#dcd9d2' : '#3b4048', top: (g, fw, fh, sh) => {
        const c = y >= 2028 ? '#dcd9d2' : '#3b4048';
        fill(g, metal(g, fw, fh, c, sh), 0, 0, fw, fh, 1.5);
        for (let i = 1; i < 9; i++) line(g, sh(shade(c, -0.25)), 0.4, fw * i / 9, 2, fw * i / 9, fh - 2);
        if (y >= 2028) fill(g, sh(COL.mint), fw * 0.1, fh * 0.42, fw * 0.8, fh * 0.16, 0.6);
      } });
      return m;
    }
    if (type === 'sata-ssd') {
      const c = P.tier === 'budget' ? '#9aa1aa' : '#33363d', band = accentOf(P);
      const m = model({ lie: true, asm: 'top', codex: 'top' });
      add(m, { w: 100, d: 70, h: 7, c, front: (g, fw, fh, sh) => { fill(g, sh(shade(c, -0.15)), 0, 0, fw, fh, 1); fill(g, sh(COL.black), fw * 0.65, fh * 0.2, fw * 0.25, fh * 0.6, 0.5); },
        top: (g, fw, fh, sh) => {
          fill(g, metal(g, fw, fh, c, sh), 0, 0, fw, fh, 3);
          fill(g, sh(shade(c, 0.1)), 4, 4, fw - 8, fh - 8, 2);
          fill(g, sh(band), 4, fh * 0.62, fw - 8, fh * 0.16);
          fill(g, rgba('#ffffff', 0.5), 12, fh * 0.3, fw * 0.3, 3, 1); fill(g, rgba('#ffffff', 0.3), 12, fh * 0.42, fw * 0.18, 2.5, 1);
          for (const [sx, sy] of [[3, 3], [fw - 3, 3], [3, fh - 3], [fw - 3, fh - 3]]) dot(g, sh(shade(c, -0.3)), sx, sy, 1);
        } });
      return m;
    }
    const big = P.form !== '2.5' && !/travelstar|2\.5|laptop|-160$/.test(t) && !(P.gb && P.gb <= 320 && y < 2010);
    const W = big ? 147 : 100, D = big ? 101.6 : 70, H = big ? 26 : 9.5;
    const m = model({ lie: true, asm: 'top', codex: 'top' });
    add(m, { w: W, d: D, h: H, c: '#aab0b8', front: (g, fw, fh, sh) => {
      fill(g, sh('#8e949c'), 0, 0, fw, fh, 1); fill(g, sh('#2f4a3a'), 0, fh * 0.6, fw, fh * 0.4);
      if (fine(1)) for (let i = 0; i < 3; i++) dot(g, sh('#5d636d'), fw * (0.15 + i * 0.35), fh * 0.3, Math.min(1.6, fh * 0.12));
    }, top: (g, fw, fh, sh) => {
      fill(g, metal(g, fw, fh, '#b8bec6', sh), 0, 0, fw, fh, 2);
      const r = fh * 0.42, cx = fw * 0.38, cy = fh / 2;
      g.strokeStyle = rgba('#6e757e', 0.5); g.lineWidth = 0.8; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
      dot(g, sh('#9aa1aa'), cx, cy, r * 0.22); dot(g, sh('#c8ccd2'), cx, cy, r * 0.12);
      g.fillStyle = sh('#a7adb5'); g.beginPath(); g.moveTo(fw * 0.72, fh * 0.15); g.lineTo(fw * 0.92, fh * 0.2); g.lineTo(fw * 0.92, fh * 0.55); g.lineTo(fw * 0.7, fh * 0.45); g.closePath(); g.fill();
      fill(g, sh(COL.label), fw * 0.62, fh * 0.58, fw * 0.32, fh * 0.34, 1);
      fill(g, sh(accentOf(P)), fw * 0.62, fh * 0.58, fw * 0.32, fh * 0.08, 1);
      for (let i = 0; i < 3; i++) fill(g, sh('#c9c3b6'), fw * 0.65, fh * (0.72 + i * 0.06), fw * (0.22 - i * 0.04), 1.2);
      for (const [sx, sy] of [[4, 4], [fw - 4, 4], [4, fh - 4], [fw - 4, fh - 4], [cx, cy - r - 3]]) dot(g, sh('#6e757e'), sx, sy, 1.4);
    } });
    return m;
  }

  // the graphics card by era: one blower fan, two fans, three fans, the huge cards, a future one
  function gpu(P) {
    const y = P.year, t = text(P);
    if ((P.lengthMm === 0 && P.vramGB === 0) || /gma|iris|uhd|igpu|integrated/.test(t)) {
      const m = model({ lie: true, asm: 'top', codex: 'top' });
      add(m, { w: 30, d: 30, h: 1.2, c: '#3f7350', top: (g, fw, fh, sh) => { fill(g, sh('#3f7350'), 0, 0, fw, fh, 0.8); fill(g, sh('#3d414a'), 8, 8, 14, 14, 0.5); fill(g, 'rgba(255,255,255,0.15)', 9, 9, 6, 12, 0.4); } });
      return m;
    }
    const era = y < 2013 ? 'blower' : y < 2017 ? 'dual' : y < 2023 ? 'triple' : y < 2030 ? 'huge' : 'future';
    const L = P.lengthMm || { blower: 240, dual: 265, triple: 285, huge: 320, future: 290 }[era];
    const slots = P.slots || (era === 'huge' && P.tier !== 'budget' ? 3 : era === 'triple' && L > 300 ? 2.5 : 2);
    const H = era === 'huge' ? 132 : era === 'triple' ? 120 : era === 'future' ? 116 : 111;
    const D = slots * 20;
    const ac = accentOf(P);
    const shroud = era === 'future' ? COL.future : era === 'huge' ? '#3b3f47' : era === 'blower' ? '#2f3239' : COL.black;
    const fans = era === 'blower' ? 0 : era === 'dual' ? 2 : era === 'future' ? 1 : (L < 250 ? 2 : 3);
    const power = P.power && P.power.length ? P.power : (y < 2013 ? ['6pin', '6pin'] : y < 2022 ? ['8pin'] : ['16pin']);
    const m = model({ lie: false, asm: 'top', codex: 'front', shopView: { kind: 'obl', kx: 0.42, ky: 0.34, top: 0.12 } });
    add(m, { w: L, d: D, h: H, c: shroud, front: (g, fw, fh, sh) => {
      fill(g, sh(shroud), 0, 0, fw, fh, era === 'future' ? 10 : 4);
      if (era === 'blower') {
        fill(g, sh(shade(shroud, 0.08)), 6, 8, fw - 12, fh - 16, 4);
        g.fillStyle = sh(ac); g.beginPath(); g.moveTo(fw * 0.08, fh * 0.75); g.lineTo(fw * 0.55, fh * 0.75); g.lineTo(fw * 0.6, fh * 0.85); g.lineTo(fw * 0.08, fh * 0.85); g.fill();
        blower(g, fw * 0.8, fh * 0.5, fh * 0.33, sh);
        slits(g, sh(COL.well), fw * 0.08, fh * 0.2, fw * 0.4, fh * 0.4, 6, true);
      } else if (era === 'future') {
        fill(g, sh(shade(shroud, -0.06)), fw * 0.04, fh * 0.08, fw * 0.46, fh * 0.84, 8);
        for (let i = 0; i < 9; i++) line(g, sh(shade(shroud, -0.2)), 1, fw * (0.08 + i * 0.045), fh * 0.16, fw * (0.08 + i * 0.045), fh * 0.84);
        fan(g, fw * 0.74, fh * 0.5, fh * 0.4, sh, { blade: '#c9c6bf', hub: '#bdbab3', well: '#9a9790', n: 11, wide: 0.16 });
        g.fillStyle = sh(COL.mint); rr(g, fw * 0.04, fh * 0.94, fw * 0.92, fh * 0.025, 1); g.fill();
      } else {
        const r = Math.min(fh * 0.4, (fw * 0.92 / fans) / 2 * 0.92);
        g.fillStyle = sh(ac);                        // the shroud's angular accents, then the fans
        g.beginPath(); g.moveTo(0, fh * 0.1); g.lineTo(fw * 0.12, 0); g.lineTo(fw * 0.2, 0); g.lineTo(fw * 0.04, fh * 0.16); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(fw, fh * 0.88); g.lineTo(fw * 0.86, fh); g.lineTo(fw * 0.78, fh); g.lineTo(fw * 0.96, fh * 0.82); g.closePath(); g.fill();
        for (let i = 0; i < fans; i++) {
          const cx = fw * (0.04 + 0.92 * (i + 0.5) / fans);
          dot(g, sh(shade(shroud, 0.12)), cx, fh / 2, r * 1.06);
          fan(g, cx, fh / 2, r, sh, { n: era === 'huge' ? 11 : 9, wide: era === 'huge' ? 0.17 : 0.2, rot: 0.3 + i, rgb: era === 'huge' && P.tier === 'high' });
        }
      }
    }, top: (g, fw, fh, sh) => {
      fill(g, sh(shade(shroud, 0.05)), 0, 0, fw, fh, 2);
      fill(g, sh(era === 'future' ? '#cfccc5' : '#4a4f58'), 0, 0, fw, fh * 0.12);           // the backplate's edge
      if (y >= 2018) { g.fillStyle = era === 'future' ? sh(COL.mint) : rgbGrad(g, 0, 0, fw, 0, 0.9); rr(g, fw * 0.1, fh * 0.42, fw * 0.4, fh * 0.16, 1); g.fill(); }
      let px = fw * 0.88;
      for (const p of power) {                      // the power plugs on the top edge
        const n = p === '6pin' ? 3 : p === '8pin' ? 4 : 6, pw = n * 4.2;
        px -= pw + 3;
        fill(g, sh(COL.black), px, fh * 0.3, pw, fh * 0.42, 1);
        if (fine(0.8)) for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) fill(g, sh('#1a1c20'), px + 0.8 + i * 4.2, fh * 0.34 + j * fh * 0.18, 3, fh * 0.14, 0.4);
      }
    }, right: (g, fw, fh, sh) => { fill(g, sh(shade(shroud, -0.05)), 0, 0, fw, fh, 2); slits(g, sh(COL.well), fw * 0.15, fh * 0.15, fw * 0.7, fh * 0.7, 5, false); } });
    // the bracket, and the gold fingers under the card
    add(m, { x: -3, y: 0, z: -8, w: 3, d: Math.max(20, D * 0.5), h: H + 6, c: '#b9bec6', front: (g, fw, fh, sh) => fill(g, metal(g, fw, fh, '#b9bec6', sh), 0, 0, fw, fh, 0.5) });
    add(m, { x: 12, y: 0.5, z: -7, w: 72, d: 1.4, h: 7, c: COL.gold, top: false, right: false, front: (g, fw, fh, sh) => { fill(g, sh('#2a5a3e'), 0, 0, fw, fh); g.fillStyle = sh(COL.gold); for (let x = 0.5; x < fw; x += fine(1) ? 1 : 3) if (Math.abs(x - 11) > 1.2) g.fillRect(x, 1, 0.6, fh - 1); } });
    return m;
  }

  // the power supply: the fan's guard on top, the cables (or a modular panel) at the front, the rating's sticker
  const RATING = { '80plus': '#eeeeee', bronze: '#b8865a', silver: '#c0c4c8', gold: '#d4af37', platinum: '#d6dbe2', titanium: '#8e9aa6' };
  function psu(P) {
    const y = P.year, t = text(P);
    const watts = P.watts || +(t.match(/(\d{3,4})/) || [0, 0])[1] || (y < 2014 ? 500 : y < 2022 ? 650 : 850);
    const modular = P.modular != null ? !!P.modular : (/rm\d|hx|prime|focus|modular/.test(t) || y >= 2022);
    const rating = P.rating || (y < 2012 ? '80plus' : y < 2018 ? 'bronze' : y < 2030 ? 'gold' : 'platinum');
    const c = y < 2009 ? '#9aa0a8' : y >= 2030 ? COL.future : COL.black;
    const D = watts > 900 ? 180 : 150;
    const m = model({ lie: true, asm: 'side', codex: 'top', shopView: { kind: 'obl', kx: 0.42, ky: 0.4, top: 0.12 } });
    add(m, { w: 150, d: D, h: 86, c, top: (g, fw, fh, sh) => {
      fill(g, metal(g, fw, fh, c, sh), 0, 0, fw, fh, 3);
      const r = Math.min(fw, fh) * 0.4;
      fan(g, fw / 2, fh / 2, r, sh, { blade: '#3f434b' });
      guard(g, fw / 2, fh / 2, r, sh(y >= 2030 ? '#bdbab3' : '#7d838c'), 1.4);
      fill(g, sh(RATING[rating] || '#eeeeee'), fw - 26, fh - 18, 18, 12, 2);
    }, front: (g, fw, fh, sh) => {
      fill(g, sh(shade(c, -0.08)), 0, 0, fw, fh, 2);
      if (modular) for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) fill(g, sh(COL.well), 10 + i * 24, 16 + j * 26, 18, 18, 2);
      else fill(g, sh(COL.well), fw * 0.3, fh * 0.3, fw * 0.3, fh * 0.4, 4);
      slits(g, sh(COL.well), fw * 0.72, fh * 0.15, fw * 0.22, fh * 0.7, 6, true);
    }, right: (g, fw, fh, sh) => {
      fill(g, sh(c), 0, 0, fw, fh, 2);
      fill(g, sh(COL.label), fw * 0.15, fh * 0.2, fw * 0.6, fh * 0.6, 2);
      fill(g, sh(RATING[rating] || '#eeeeee'), fw * 0.15, fh * 0.2, fw * 0.6, fh * 0.12, 2);
      for (let i = 0; i < 4; i++) fill(g, sh('#c9c3b6'), fw * 0.2, fh * (0.42 + i * 0.08), fw * (0.4 - i * 0.05), 2);
    } });
    if (!modular) {                                 // a bundle of sleeved cables out of the front
      add(m, { ghost: true, x: 20, y: D, z: -10, w: 110, d: 55, h: 10, boundsIn: ['obl', 'front'] });
      m.post.push((g, pr) => {
        if (pr.v.kind !== 'obl') return;
        const cols = ['#2a2c31', '#3a3d44', '#2f3237', '#c8644f', '#e0c060'];
        for (let i = 0; i < 6; i++) {
          const a = pr.pt(60 + i * 4, D, 40), b = pr.pt(30 + i * 16, D + 50, -6), c2 = pr.pt(50 + i * 6, D + 30, 30);
          g.strokeStyle = cols[i % cols.length]; g.lineWidth = 3.5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c2[0], c2[1], b[0], b[1]); g.stroke();
          fill(g, COL.black, b[0] - 4, b[1] - 2, 8, 6, 1);
        }
      });
    }
    return m;
  }

  // the case: the left side panel is the face we see, the front panel on the right (a tower's 3/4 look)
  function caseStyle(y) { return y < 2009 ? 'beige' : y < 2014 ? 'quiet' : y < 2018 ? 'window' : y < 2027 ? 'mesh' : 'future'; }
  function caseDims(P) {
    const y = P.year, style = caseStyle(y), form = P.form || (/itx|mini/.test(text(P)) ? 'itx' : 'atx');
    if (style === 'future' || form === 'itx') return { style, form: style === 'future' ? 'itx' : form, W: 330, D: 200, H: 300 };
    if (form === 'matx') return { style, form, W: 400, D: 205, H: 420 };
    return { style, form, W: style === 'beige' ? 430 : 470, D: style === 'beige' ? 190 : 215, H: style === 'beige' ? 420 : 470 };
  }
  // what is seen through a glass side: the board, the cooler, the card, the PSU's cover, a glow
  function interior(g, x, y, w, h, sh, era, rgb) {
    fill(g, sh(era === 'future' ? '#cfccc5' : '#24272d'), x, y, w, h, 3);
    fill(g, sh('#2e3138'), x + w * 0.08, y + h * 0.06, w * 0.62, h * 0.62, 2);                      // the board
    fill(g, sh('#4a4f58'), x + w * 0.3, y + h * 0.12, w * 0.18, h * 0.2, 2);                         // the cooler
    fill(g, sh('#3b3f47'), x + w * 0.1, y + h * 0.44, w * 0.62, h * 0.12, 3);                        // the card
    fill(g, sh(era === 'future' ? '#bdbab3' : '#30333a'), x, y + h * 0.76, w, h * 0.24, 2);          // the PSU's cover
    if (rgb) { const gr = g.createRadialGradient(x + w * 0.4, y + h * 0.4, 1, x + w * 0.4, y + h * 0.4, w * 0.7); gr.addColorStop(0, 'rgba(160, 130, 255, 0.35)'); gr.addColorStop(1, 'rgba(255, 120, 170, 0.06)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
    g.fillStyle = 'rgba(255, 255, 255, 0.08)'; g.beginPath(); g.moveTo(x + w * 0.1, y); g.lineTo(x + w * 0.4, y); g.lineTo(x + w * 0.1, y + h); g.lineTo(x - w * 0.15, y + h); g.fill();
  }
  function pcCase(P) {
    const k = caseDims(P), st = k.style;
    const body = st === 'beige' ? COL.beige : st === 'future' ? COL.future : st === 'quiet' ? '#3a3d44' : COL.black;
    const m = model({ lie: false, asm: 'front', codex: 'front', shopView: { kind: 'obl', kx: 0.5, ky: 0.28, top: 0.14 } });
    add(m, { y: 0, z: 8, w: k.W, d: k.D, h: k.H, c: body, r: st === 'future' ? 14 : 3,
      front: (g, fw, fh, sh) => {              // the left side panel
        fill(g, sh(body), 0, 0, fw, fh, st === 'future' ? 14 : 3);
        if (st === 'beige') slits(g, sh(COL.beige2), fw * 0.15, fh * 0.35, fw * 0.25, fh * 0.2, 8, false);
        else if (st === 'quiet') { fill(g, sh(shade(body, 0.05)), fw * 0.04, fh * 0.04, fw * 0.92, fh * 0.92, 2); slits(g, sh(shade(body, -0.3)), fw * 0.12, fh * 0.2, fw * 0.18, fh * 0.16, 5, false); }
        else if (st === 'future') { mesh(g, sh(shade(body, -0.12)), fw * 0.08, fh * 0.1, fw * 0.84, fh * 0.8, 6); fill(g, sh('#b48555'), fw - 18, fh * 0.1, 8, fh * 0.8, 4); }
        else interior(g, fw * 0.06, fh * 0.06, fw * 0.86, fh * 0.86, sh, st, st === 'mesh');
      },
      right: (g, fw, fh, sh) => {              // the front panel
        fill(g, sh(body), 0, 0, fw, fh, 3);
        if (st === 'beige') {
          for (let i = 0; i < 2; i++) fill(g, sh('#cdc3a8'), fw * 0.1, fh * (0.08 + i * 0.1), fw * 0.8, fh * 0.08, 1);
          fill(g, sh('#a8a08a'), fw * 0.2, fh * 0.11, fw * 0.6, fh * 0.02);                  // the disc tray's slot
          fill(g, sh('#cdc3a8'), fw * 0.3, fh * 0.32, fw * 0.4, fh * 0.05, 1);              // a floppy drive
          dot(g, sh('#b9af95'), fw * 0.5, fh * 0.55, fw * 0.08);
          dot(g, sh('#7ee08a'), fw * 0.35, fh * 0.62, 2);
          slits(g, sh('#b9af95'), fw * 0.15, fh * 0.75, fw * 0.7, fh * 0.15, 6, false);
        } else if (st === 'quiet') {
          fill(g, sh(shade(body, 0.08)), fw * 0.05, fh * 0.03, fw * 0.9, fh * 0.94, 3);       // the door
          fill(g, sh(shade(body, -0.25)), fw * 0.02, fh * 0.1, fw * 0.04, fh * 0.8, 1);
          dot(g, sh('#9fc8ff'), fw * 0.5, fh * 0.06, 2.2);
        } else if (st === 'window') {
          fill(g, sh(shade(body, 0.06)), fw * 0.08, fh * 0.03, fw * 0.84, fh * 0.94, 2);
          mesh(g, sh(COL.well), fw * 0.12, fh * 0.55, fw * 0.76, fh * 0.4, 7);
          fill(g, sh(COL.black2), fw * 0.15, fh * 0.08, fw * 0.7, fh * 0.06, 1);
        } else if (st === 'mesh') {
          fill(g, sh('#1f2126'), fw * 0.06, fh * 0.03, fw * 0.88, fh * 0.94, 3);
          for (let i = 0; i < 3; i++) { const cy = fh * (0.2 + i * 0.28), r = Math.min(fw, fh) * 0.38; g.strokeStyle = rgbGrad(g, 0, cy - r, fw, cy + r, 0.85); g.lineWidth = 4; g.beginPath(); g.arc(fw / 2, cy, r * 0.9, 0, TAU); g.stroke(); }
          mesh(g, sh('#3a3d44'), fw * 0.08, fh * 0.04, fw * 0.84, fh * 0.92, 6);
        } else {
          fill(g, sh('#b48555'), fw * 0.08, fh * 0.06, fw * 0.84, fh * 0.88, 8);
          for (let i = 1; i < 8; i++) line(g, sh('#9a6e44'), 1.4, fw * (0.08 + i * 0.105), fh * 0.08, fw * (0.08 + i * 0.105), fh * 0.92);
          g.strokeStyle = sh('#bfe8de'); g.lineWidth = 2.5; g.beginPath(); g.arc(fw / 2, fh * 0.12, 5, 0, TAU); g.stroke();
        }
      },
      top: (g, fw, fh, sh) => {
        fill(g, sh(body), 0, 0, fw, fh, 3);
        if (st === 'mesh' || st === 'window') mesh(g, sh(COL.well), fw * 0.15, fh * 0.2, fw * 0.6, fh * 0.6, 6);
        if (st !== 'beige') { dot(g, sh(COL.well), fw - 16, fh * 0.5, 4); dot(g, sh('#9fc8ff'), fw - 16, fh * 0.5, 1.4); }
      } });
    for (const fx of [20, k.W - 50]) add(m, { x: fx, y: 10, z: 0, w: 30, d: k.D - 20, h: 8, c: '#2a2c31' });
    // the open side for the assembly: the board's tray with its stand-offs, the PSU's place, the bays, the fans
    const W = k.W, H = k.H;
    const atx = k.form !== 'itx';
    const bw = atx ? 244 : 170, bh = atx ? (k.form === 'matx' ? 244 : 305) : 170;
    const A = { board: { x: 40, y: st === 'beige' ? 104 : 24, w: bw, h: bh }, psu: st === 'beige' ? { x: 14, y: 12, w: 150, h: 86 } : { x: 14, y: H - 86 - 12, w: 150, h: 86 }, bays: [], fans: [] };
    if (atx) for (let i = 0; i < (st === 'beige' ? 4 : 2); i++) A.bays.push({ x: W - 96, y: (st === 'beige' ? 24 : H - 200) + i * 34, w: 80, h: 28 });
    A.fans.push({ x: 10, y: A.board.y + 6, w: 14, h: 120, side: 'rear' });
    if (st !== 'beige') for (let i = 0; i < (atx ? 2 : 1); i++) A.fans.push({ x: W - 24, y: 30 + i * 130, w: 14, h: 120, side: 'front' });
    m.cards = { assembly: { w: W, h: H, anchors: A, paint: (g) => {
      const frame = st === 'beige' ? COL.beige2 : st === 'future' ? '#cfccc5' : '#33363d';
      fill(g, frame, 0, 0, W, H, 6);
      fill(g, st === 'beige' ? '#b3a98f' : st === 'future' ? '#bdbab3' : '#43474f', 8, 8, W - 16, H - 16, 3);          // the tray
      if (st !== 'beige' && st !== 'quiet') fill(g, st === 'future' ? '#a9a69f' : '#2a2d33', 8, A.psu.y - 6, W - 16, H - A.psu.y - 2, 3);   // the PSU's cover
      for (const [sx, sy] of [[10, 10], [bw - 14, 10], [10, bh * 0.45], [bw - 14, bh * 0.45], [10, bh - 14], [bw - 14, bh - 14], [bw * 0.55, bh * 0.45]]) dot(g, COL.gold, A.board.x + sx, A.board.y + sy, 3);
      if (st !== 'beige') for (let i = 0; i < 3; i++) fill(g, '#1f2126', A.board.x + bw + 14, A.board.y + 20 + i * 70, 14, 40, 6);   // the cable holes
      for (const b of A.bays) fill(g, shade(frame, -0.15), b.x, b.y, b.w, b.h, 2);
      for (const f of A.fans) { fill(g, '#1f2126', f.x, f.y, f.w, f.h, 3); for (let i = 1; i < 6; i++) line(g, 'rgba(255,255,255,0.12)', 1, f.x + 3, f.y + f.h * i / 6, f.x + f.w - 3, f.y + f.h * i / 6); }
      fill(g, '#1f2126', 0, A.board.y + 10, 6, 160, 1);                                            // the rear I/O opening
    } } };
    return m;
  }

  // the CPU cooler: the stock one, a tower (one or two), an AIO (a radiator, tubes and the pump on the CPU)
  function cooler(P) {
    const y = P.year, t = text(P);
    const type = P.liquid || /aio|kraken|liquid|h100|h150|arctic-lf/.test(t) ? 'aio'
      : /d15|d17|dark-rock-pro|dual|assassin/.test(t) ? 'dual'
        : /stock|wraith|box/.test(t) || (P.heightMm && P.heightMm < 80) ? 'stock' : P.heightMm || /hyper|nh-|tower|u12|u14|212/.test(t) ? 'tower' : y < 2012 ? 'stock' : 'tower';
    const fanCol = y >= 2030 ? '#e2dfd8' : y >= 2018 ? COL.black : '#3a3e46';
    if (type === 'stock') {
      const m = model({ lie: true, asm: 'top', codex: 'top' });
      const amd = y >= 2017 && y < 2022;
      add(m, { w: 95, d: 95, h: 30, c: '#b9bec6', top: false, front: (g, fw, fh, sh) => { fill(g, sh('#aab0b8'), 0, 0, fw, fh, 2); slits(g, sh('#6e757e'), 2, 2, fw - 4, fh - 4, 18, true); } });
      add(m, { x: 0, y: 0, z: 30, w: 95, d: 95, h: 18, c: amd ? COL.black : '#3a3e46', top: (g, fw, fh, sh) => {
        fill(g, sh(amd ? COL.black : '#3a3e46'), 0, 0, fw, fh, amd ? 8 : fw / 2);
        fan(g, fw / 2, fh / 2, fw * 0.42, sh, { n: 9 });
        if (amd) { g.strokeStyle = rgbGrad(g, 0, 0, fw, fh, 0.7); g.lineWidth = 2; g.beginPath(); g.arc(fw / 2, fh / 2, fw * 0.45, 0, TAU); g.stroke(); }
      } });
      return m;
    }
    if (type === 'aio') {
      const n = /360|420|h150/.test(t) ? 3 : 2, RW = n * 120 + 30;
      const m = model({ lie: false, asm: 'top', codex: 'front' });
      add(m, { w: RW, d: 27, h: 124, y: 0, z: 30, c: COL.black, front: (g, fw, fh, sh) => {
        fill(g, sh(COL.black), 0, 0, fw, fh, 3);
        for (let i = 0; i < n; i++) { const cx = 15 + 60 + i * 120; fill(g, sh(fanCol), cx - 58, 4, 116, fh - 8, 6); fan(g, cx, fh / 2, 54, sh, { rgb: y >= 2018, n: 9 }); }
      }, top: (g, fw, fh, sh) => { fill(g, sh('#3a3e46'), 0, 0, fw, fh, 2); slits(g, sh(COL.well), 6, 2, fw - 12, fh - 4, 40, true); } });
      add(m, { x: RW * 0.62, y: 70, z: 0, w: 64, d: 64, h: 42, c: '#33363d', r: 6, top: (g, fw, fh, sh) => {
        fill(g, sh('#33363d'), 0, 0, fw, fh, fw / 2);
        if (y >= 2022) { fill(g, sh(COL.screen), fw * 0.18, fh * 0.18, fw * 0.64, fh * 0.64, fw * 0.32); screenFill(g, fw * 0.25, fh * 0.25, fw * 0.5, fh * 0.5, true, y, sh); }
        else if (y >= 2017) { g.strokeStyle = rgbGrad(g, 0, 0, fw, fh); g.lineWidth = 3; g.beginPath(); g.arc(fw / 2, fh / 2, fw * 0.38, 0, TAU); g.stroke(); }
        else dot(g, sh('#4a4f58'), fw / 2, fh / 2, fw * 0.3);
      } });
      m.post.push((g, pr) => {
        if (pr.v.kind !== 'obl' && pr.v.kind !== 'front') return;
        g.strokeStyle = '#25272c'; g.lineWidth = 9; g.lineCap = 'round';
        for (const dx of [0, 18]) {
          const a = pr.pt(RW - 8, 14, 60 + dx), b = pr.pt(RW * 0.62 + 20 + dx, 100, 36), c = pr.pt(RW + 20, 60, 50);
          g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]); g.stroke();
        }
      });
      add(m, { ghost: true, x: RW, y: 0, z: 0, w: 30, d: 100, h: 10, boundsIn: ['obl', 'front'] });
      return m;
    }
    // a tower: the fin stack (two for a dual tower), the fans in front, the heat pipes from the base into the fins
    const dual = type === 'dual';
    const H = P.heightMm || (dual ? 165 : 158), finD = dual ? 50 : 55;
    const m = model({ lie: false, asm: 'top', codex: 'front' });
    const fins = y >= 2030 ? '#e2dfd8' : '#c3c8cf';
    const stack = (x, yy) => add(m, { x, y: yy, z: 26, w: 125, d: finD, h: H - 26, c: fins,
      front: (g, fw, fh, sh) => { fill(g, sh(fins), 0, 0, fw, fh, 1); for (let i = 1; i < 40; i++) line(g, sh(shade(fins, -0.22)), 0.6, 2, fh * i / 40, fw - 2, fh * i / 40); },
      right: (g, fw, fh, sh) => { fill(g, sh(fins), 0, 0, fw, fh, 1); for (let i = 1; i < 40; i++) line(g, sh(shade(fins, -0.25)), 0.6, 1, fh * i / 40, fw - 1, fh * i / 40); },
      top: (g, fw, fh, sh) => {
        fill(g, sh(y >= 2014 ? COL.black2 : shade(fins, 0.05)), 0, 0, fw, fh, 2);
        const n = dual ? 6 : 4;
        for (let i = 0; i < n; i++) dot(g, sh(y >= 2014 ? '#9aa1aa' : COL.copper), fw * (0.2 + i * 0.6 / (n - 1)), fh * (i % 2 ? 0.35 : 0.65), 3);
      } });
    const fanBox = (x, yy) => add(m, { x: x + 2, y: yy, z: 32, w: 121, d: 25, h: 121, c: fanCol, front: (g, fw, fh, sh) => {
      fill(g, sh(fanCol), 0, 0, fw, fh, 8);
      fan(g, fw / 2, fh / 2, fw * 0.46, sh, { n: 7, rgb: y >= 2018 && y < 2030 && P.tier !== 'budget' && !/noctua|nh-/.test(t), blade: y >= 2030 ? '#cfccc5' : '#3b3f47' });
      for (const [cx, cy] of [[6, 6], [fw - 6, 6], [6, fh - 6], [fw - 6, fh - 6]]) dot(g, sh(shade(fanCol, -0.2)), cx, cy, 3);
    } });
    add(m, { x: 37, y: dual ? 55 : 15, z: 0, w: 50, d: 40, h: 12, c: '#9aa1aa', top: (g, fw, fh, sh) => fill(g, sh(COL.copper), 2, 2, fw - 4, fh - 4, 2) });
    if (dual) { stack(0, 0); fanBox(0, finD); stack(0, finD + 25); fanBox(0, 2 * finD + 25); }
    else { stack(0, 0); fanBox(0, finD); }
    m.post.push((g, pr) => {
      if (pr.v.kind === 'top') return;
      g.strokeStyle = y >= 2014 ? '#aab0b8' : COL.copper; g.lineWidth = 5; g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const yy = dual ? 75 : 35;
        const a = pr.pt(62 + (i - 1.5) * 6, yy, 12), b = pr.pt(30 + i * 22, yy - 8, 26);
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      }
    });
    return m;
  }

  // a case fan
  function fans(P) {
    const y = P.year, size = /140/.test(text(P)) ? 140 : 120;
    const c = y >= 2030 ? '#e2dfd8' : y >= 2018 ? COL.black : '#3a3e46';
    const m = model({ lie: false, asm: 'front', codex: 'front' });
    add(m, { w: size, d: 25, h: size, c, front: (g, fw, fh, sh) => {
      if (y < 2030) fill(g, sh(c), 0, 0, fw, fh, 8);
      fan(g, fw / 2, fh / 2, fw * 0.46, sh, { rgb: y >= 2018 && y < 2030 && P.tier !== 'budget' && !/noctua|a12/.test(text(P)), n: y >= 2030 ? 11 : 9, blade: y >= 2030 ? '#cfccc5' : '#3b3f47', hub: y >= 2030 ? '#d8d5ce' : null, well: y >= 2030 ? '#bdbab3' : null });
      if (y >= 2030) { g.strokeStyle = sh(COL.mint); g.lineWidth = 2; g.beginPath(); g.arc(fw / 2, fh / 2, fw * 0.47, 0, TAU); g.stroke(); }
      else for (const [cx, cy] of [[6, 6], [fw - 6, 6], [6, fh - 6], [fw - 6, fh - 6]]) dot(g, sh(shade(c, -0.2)), cx, cy, 3);
    }, top: (g, fw, fh, sh) => fill(g, sh(c), 0, 0, fw, fh, 2), right: (g, fw, fh, sh) => fill(g, sh(c), 0, 0, fw, fh, 2) });
    return m;
  }

  // a monitor (or two side by side; AR glasses in the invented years), a laptop's own panel
  function monitor(P, opts) {
    const y = P.year, t = text(P);
    if (/ar-?glass|glasses/.test(t)) return card(P, 160, 70, arGlasses);
    const dual = /dual/.test(t);
    const inch = P.inch || +(t.match(/(\d{2})(?:-|$|”|″|")/) || [0, 0])[1] || (y < 2014 ? 22 : y < 2020 ? 24 : 27);
    const res = P.res || (/uw|ultrawide|34|49/.test(t) ? [3440, 1440] : y < 2012 ? [1680, 1050] : [1920, 1080]);
    const a = res[0] / res[1], diag = inch * 25.4;
    const sw = diag * a / Math.sqrt(1 + a * a), shh = diag / Math.sqrt(1 + a * a);
    const bez = y < 2014 ? 18 : y < 2018 ? 10 : y < 2028 ? 6 : 3;
    const W = sw + bez * 2, H = shh + bez * 2 + (y < 2018 ? bez * 0.6 : 0);
    const thick = y < 2014 ? 50 : y < 2020 ? 38 : y < 2028 ? 28 : 14;
    const body = y < 2014 ? '#2a2c31' : y < 2028 ? '#33363d' : '#d8d5ce';
    const foot = y < 2014 ? '#2a2c31' : y < 2028 ? '#8e949c' : '#cfccc5';
    const lit = opts.lit, curved = a > 2.2;
    const m = model({ lie: false, asm: 'front', codex: 'front', shopView: { kind: 'obl', kx: 0.36, ky: 0.22, top: 0.1 } });
    const standH = y < 2014 ? 90 : 120;
    const one = (x0) => {
      add(m, { x: x0, y: 60, z: standH, w: W, d: thick, h: H, c: body, front: (g, fw, fh, sh) => {
        if (curved) {
          g.fillStyle = sh(body); g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(fw / 2, 16, fw, 6); g.lineTo(fw, fh - 6); g.quadraticCurveTo(fw / 2, fh + 4, 0, fh - 6); g.closePath(); g.fill();
          g.save(); g.beginPath(); g.moveTo(bez, 6 + bez); g.quadraticCurveTo(fw / 2, 14 + bez, fw - bez, 6 + bez); g.lineTo(fw - bez, fh - 6 - bez); g.quadraticCurveTo(fw / 2, fh + 2 - bez, bez, fh - 6 - bez); g.closePath(); g.clip();
          screenFill(g, bez, bez, fw - 2 * bez, fh - 2 * bez + 10, lit, y, sh); g.restore();
        } else {
          fill(g, sh(body), 0, 0, fw, fh, y < 2014 ? 6 : 3);
          screenFill(g, bez, bez, sw, shh, lit, y, sh);
          if (y < 2018) dot(g, sh('#7fb6ff'), fw - bez * 1.4, fh - bez * 0.7, 1.6);
        }
      }, top: (g, fw, fh, sh) => fill(g, sh(shade(body, 0.05)), 0, 0, fw, fh, 2), right: (g, fw, fh, sh) => fill(g, sh(shade(body, -0.05)), 0, 0, fw, fh, 2) });
      // the stand: a neck behind the panel and a foot (oval and glossy in the early 2010s)
      add(m, { x: x0 + W / 2 - 22, y: 46, z: 10, w: 44, d: 14, h: standH + H * 0.3, c: foot });
      add(m, { x: x0 + W / 2 - (y < 2014 ? 110 : 120), y: 30, z: 0, w: y < 2014 ? 220 : 240, d: 150, h: 10, c: foot, r: y < 2014 ? 30 : 6 });
    };
    if (dual) { one(0); one(W + 20); } else one(0);
    return m;
  }
  function screenPanel(P, opts) {
    const y = P.year, inch = P.inch || 15.4, res = P.res || [1280, 800], a = res[0] / res[1];
    const diag = inch * 25.4, sw = diag * a / Math.sqrt(1 + a * a), shh = diag / Math.sqrt(1 + a * a);
    const m = model({ lie: false, asm: 'front', codex: 'front' });
    add(m, { w: sw + 12, d: 5, h: shh + 12, c: COL.black, front: (g, fw, fh, sh) => { fill(g, sh(COL.black), 0, 0, fw, fh, 2); screenFill(g, 6, 6, sw, shh, opts.lit, y, sh); } });
    return m;
  }

  // a laptop: the base with its keys and touchpad, the lid with the screen, by era (a thick 2006 one → thin)
  function laptop(P, opts) {
    const y = P.year, mac = P.mac || /mac/.test(text(P));
    const old = y < 2010;
    const W = y < 2014 ? 360 : 320, D = y < 2014 ? 250 : 222;
    const BH = old ? 34 : y < 2014 ? 26 : y < 2020 ? 17 : y < 2030 ? 15 : 10;
    const body = mac || (y >= 2014 && y < 2030) ? '#c6cbd2' : old ? '#3b3f48' : y < 2014 ? '#4a4e57' : '#bcb4a8';
    const bez = old ? 16 : y < 2014 ? 12 : y < 2020 ? 8 : 4;
    const LH = D * 0.92;
    const m = model({ lie: true, asm: 'top', codex: 'top', shopView: { kind: 'obl', kx: 0.3, ky: 0.42, top: 0.1 }, deskView: { kind: 'obl', kx: 0, ky: 0.28, top: 0.08 } });
    add(m, { w: W, d: D, h: BH, c: body, r: 6, top: (g, fw, fh, sh) => {
      fill(g, metal(g, fw, fh, body, sh), 0, 0, fw, fh, 8);
      const kx = fw * (old ? 0.08 : 0.1), kw = fw - 2 * kx;
      fill(g, sh(shade(body, -0.12)), kx - 3, fh * 0.08, kw + 6, fh * 0.48, 3);
      keys(g, kx, fh * 0.1, kw, fh * 0.44, mac || y >= 2014 ? '#2c2f36' : '#2a2c31', sh, { rows: 6, cols: 15, flat: true, side: '#1d1f24' });
      const tw = old ? fw * 0.24 : y < 2016 ? fw * 0.3 : fw * 0.42;
      fill(g, sh(shade(body, -0.06)), fw / 2 - tw / 2, fh * 0.62, tw, fh * 0.3, 4);
      if (old) { fill(g, sh(shade(body, -0.15)), fw / 2 - tw / 2, fh * 0.86, tw / 2 - 1, fh * 0.07, 2); fill(g, sh(shade(body, -0.15)), fw / 2 + 1, fh * 0.86, tw / 2 - 1, fh * 0.07, 2); dot(g, sh('#7ee08a'), fw * 0.9, fh * 0.9, 2); }
      if (y >= 2015) { slits(g, sh(shade(body, -0.2)), fw * 0.02, fh * 0.12, fw * 0.04, fh * 0.4, 8, false); slits(g, sh(shade(body, -0.2)), fw * 0.94, fh * 0.12, fw * 0.04, fh * 0.4, 8, false); }
    }, front: (g, fw, fh, sh) => { fill(g, sh(shade(body, -0.12)), 0, 0, fw, fh, 3); fill(g, sh(shade(body, -0.3)), fw * 0.45, 0, fw * 0.1, fh * 0.3, 2); } });
    add(m, { x: 0, y: -6, z: BH, w: W, d: old ? 9 : 5, h: LH, c: body, top: (g, fw, fh, sh) => fill(g, sh(body), 0, 0, fw, fh, 2), front: (g, fw, fh, sh) => {
      fill(g, sh(mac || y >= 2014 ? '#1f2126' : shade(body, -0.25)), 0, 0, fw, fh, 8);
      screenFill(g, bez, bez, fw - 2 * bez, fh - 2 * bez - (old ? 6 : 0), opts.lit, y, sh);
      if (y >= 2012 && fine(1)) dot(g, sh('#3a3e46'), fw / 2, bez / 2, 1.6);
    } });
    return m;
  }

  // desk items that are boxes: the desk itself, a keyboard, a router, a UPS, a drive for backups
  function desk(P) {
    const t = text(P);
    const standing = /stand/.test(t), kitchen = /kitchen|table/.test(t), large = /large|big|\bl-desk/.test(t) || standing;
    const W = large ? 1500 : 1100, D = large ? 750 : 600, top = standing ? '#e8e2d6' : kitchen ? Palette.WOOD.light : Palette.WOOD.mid;
    const legs = standing ? '#3a3e46' : kitchen ? Palette.WOOD.dark : '#4b5058';
    const m = model({ lie: false, asm: 'front', codex: 'front', shopView: { kind: 'obl', kx: 0.35, ky: 0.4, top: 0.1 } });
    add(m, { x: 0, y: 0, z: 720, w: W, d: D, h: 28, c: top, top: (g, fw, fh, sh) => { fill(g, sh(top), 0, 0, fw, fh, 10); if (!standing) for (let i = 1; i < 5; i++) line(g, rgba(sh(shade(top, -0.2)), 0.5), 2, 20, fh * i / 5, fw - 20, fh * i / 5 + 10); } });
    if (standing) {
      for (const x of [80, W - 140]) { add(m, { x, y: D / 2 - 30, z: 40, w: 60, d: 60, h: 680, c: legs }); add(m, { x: x - 20, y: 40, z: 0, w: 100, d: D - 80, h: 40, c: legs }); }
      add(m, { x: W - 260, y: D, z: 690, w: 140, d: 20, h: 26, c: COL.black, front: (g, fw, fh, sh) => { fill(g, sh(COL.black), 0, 0, fw, fh, 4); for (let i = 0; i < 3; i++) dot(g, sh('#9aa1aa'), 25 + i * 45, fh / 2, 6); } });
    } else {
      for (const [x, yy] of [[30, 30], [W - 70, 30], [30, D - 70], [W - 70, D - 70]]) add(m, { x, y: yy, z: 0, w: 40, d: 40, h: 720, c: legs });
      if (!kitchen) add(m, { x: W - 460, y: 40, z: 300, w: 400, d: D - 80, h: 420, c: shade(top, -0.05), front: (g, fw, fh, sh) => { fill(g, sh(shade(top, -0.05)), 0, 0, fw, fh, 4); for (let i = 0; i < 3; i++) { fill(g, sh(shade(top, 0.05)), 14, 14 + i * fh / 3, fw - 28, fh / 3 - 22, 4); fill(g, sh(COL.steel), fw / 2 - 30, i * fh / 3 + fh / 6 - 4, 60, 10, 4); } } });
    }
    return m;
  }
  function keyboard(P) {
    const y = P.year, t = text(P);
    const split = /split|ergo/.test(t), mech = /mech|tkl|cherry/.test(t) || (split && y >= 2020);
    const c = y < 2010 ? '#d9d4c6' : y >= 2030 ? COL.future : COL.black, cap = y < 2010 ? '#efeadc' : y >= 2030 ? '#f3f1ec' : mech ? '#3a3e46' : '#33363d';
    const W = split ? 190 : mech && y >= 2016 ? 360 : 440, D = 140, H = mech ? 34 : 24;
    const m = model({ lie: true, asm: 'top', codex: 'top' });
    const half = (x) => add(m, { x, y: 0, w: W, d: D, h: H, c, r: 6, top: (g, fw, fh, sh) => {
      fill(g, sh(c), 0, 0, fw, fh, 8);
      if (mech && y >= 2016 && !split && y < 2030) { g.fillStyle = rgbGrad(g, 0, 0, fw, 0, 0.45); rr(g, 6, 6, fw - 12, fh - 12, 6); g.fill(); }
      keys(g, 8, 10, fw - 16, fh - 20, cap, sh, { rows: 6, cols: split ? 8 : W > 400 ? 21 : 17, flat: !mech, side: mech ? shade(cap, -0.3) : shade(cap, -0.15) });
    }, front: (g, fw, fh, sh) => fill(g, sh(shade(c, -0.12)), 0, 0, fw, fh, 4) });
    if (split) { half(0); half(W + 50); } else half(0);
    return m;
  }
  function boxy(P, kind) {
    const y = P.year, t = text(P);
    const m = model({ lie: true, asm: 'top', codex: 'front' });
    if (kind === 'router') {
      if (y >= 2030 || /mesh/.test(t)) return card(P, 120, 120, (g, w, h) => { fill(g, '#ece9e2', w * 0.1, h * 0.25, w * 0.8, h * 0.6, h * 0.3); g.strokeStyle = COL.mint; g.lineWidth = 3; g.beginPath(); g.ellipse(w / 2, h * 0.32, w * 0.3, h * 0.06, 0, 0, TAU); g.stroke(); });
      const c = y >= 2016 ? COL.black : '#e9e6df';
      add(m, { w: 220, d: 150, h: 34, c, r: 8, top: (g, fw, fh, sh) => { fill(g, sh(c), 0, 0, fw, fh, 10); slits(g, sh(shade(c, -0.15)), fw * 0.2, fh * 0.3, fw * 0.6, fh * 0.4, 9, true); },
        front: (g, fw, fh, sh) => { fill(g, sh(shade(c, -0.08)), 0, 0, fw, fh, 4); for (let i = 0; i < 5; i++) dot(g, sh(i < 3 ? COL.led : '#ffc07a'), fw * (0.25 + i * 0.1), fh / 2, 2.2); } });
      const n = y < 2016 ? 2 : y < 2020 ? 4 : 6;
      for (let i = 0; i < n; i++) add(m, { x: 20 + i * (180 / Math.max(1, n - 1)), y: 10, z: 34, w: 10, d: 10, h: 120, c: c === COL.black ? '#3a3e46' : '#dedad2', r: 4, top: false, right: false });
      m.lie = false;
      return m;
    }
    if (kind === 'ups') {
      add(m, { w: 100, d: 300, h: 180, c: COL.black, front: (g, fw, fh, sh) => { fill(g, sh(COL.black), 0, 0, fw, fh, 6); fill(g, sh('#3b6b8a'), fw * 0.2, fh * 0.15, fw * 0.6, fh * 0.16, 2); dot(g, sh('#9aa1aa'), fw / 2, fh * 0.5, fw * 0.12); dot(g, sh(COL.led), fw / 2, fh * 0.65, 2.4); slits(g, sh(COL.well), fw * 0.2, fh * 0.75, fw * 0.6, fh * 0.15, 4, false); } });
      m.lie = false; return m;
    }
    // backups: an external disk, a NAS with two bays, the cloud
    if (/cloud/.test(t) || P.type === 'cloud') return card(P, 160, 110, cloudArt);
    if (/nas/.test(t) || P.type === 'nas') {
      add(m, { w: 110, d: 220, h: 170, c: COL.black, front: (g, fw, fh, sh) => { fill(g, sh(COL.black), 0, 0, fw, fh, 8); for (let i = 0; i < 2; i++) { fill(g, sh('#3a3e46'), fw * 0.1 + i * fw * 0.42, fh * 0.12, fw * 0.36, fh * 0.7, 3); dot(g, sh(COL.led), fw * 0.28 + i * fw * 0.42, fh * 0.88, 2.2); } } });
      m.lie = false; return m;
    }
    const ac = accentOf(P);
    add(m, { w: 82, d: 115, h: 16, c: ac, r: 8, top: (g, fw, fh, sh) => { fill(g, sh(ac), 0, 0, fw, fh, 10); fill(g, sh(shade(ac, 0.12)), 6, 6, fw - 12, fh - 12, 7); dot(g, sh('#ffffff'), fw / 2, fh - 12, 1.8); } });
    m.codex = 'top';
    return m;
  }

  // ---------- flat drawings: the round things ----------
  function card(P, w, h, paint) { return { card: paint, cw: w, ch: h, P }; }
  function mouseArt(g, w, h, view, P) {
    const y = P.year, t = text(P), vertical = /vertical/.test(t);
    const c = y < 2010 ? '#d9d4c6' : y >= 2030 ? COL.future : COL.black;
    if (vertical) {
      g.fillStyle = c; g.beginPath(); g.moveTo(w * 0.25, h * 0.92); g.quadraticCurveTo(w * 0.1, h * 0.3, w * 0.45, h * 0.1); g.quadraticCurveTo(w * 0.85, h * 0.05, w * 0.82, h * 0.6); g.quadraticCurveTo(w * 0.8, h * 0.92, w * 0.25, h * 0.92); g.fill();
      fill(g, shade(c, 0.15), w * 0.5, h * 0.18, w * 0.18, h * 0.3, 6); dot(g, '#5d636d', w * 0.62, h * 0.24, 3);
      return;
    }
    g.fillStyle = grad(g, 0, 0, w, h, [shade(c, 0.15), c, shade(c, -0.15)]);
    g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.36, h * 0.46, 0, 0, TAU); g.fill();
    line(g, shade(c, -0.3), 1.2, w / 2, h * 0.06, w / 2, h * 0.4);
    fill(g, '#5d636d', w / 2 - 3, h * 0.14, 6, h * 0.14, 3);
    if (y >= 2016 && y < 2030 && P.tier === 'high') { g.fillStyle = rgbGrad(g, 0, h * 0.6, w, h); g.beginPath(); g.ellipse(w / 2, h * 0.82, w * 0.12, h * 0.04, 0, 0, TAU); g.fill(); }
  }
  function headsetArt(g, w, h, view, P) {
    const y = P.year, t = text(P);
    if (/earbud|bud/.test(t)) {
      g.strokeStyle = '#e9e6df'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(w * 0.3, h * 0.3); g.quadraticCurveTo(w * 0.3, h * 0.7, w * 0.5, h * 0.8); g.quadraticCurveTo(w * 0.7, h * 0.7, w * 0.7, h * 0.3); g.moveTo(w * 0.5, h * 0.8); g.lineTo(w * 0.5, h * 0.98); g.stroke();
      for (const x of [0.3, 0.7]) { dot(g, '#f4f1ea', w * x, h * 0.24, w * 0.08); dot(g, '#c9c5bb', w * x, h * 0.24, w * 0.035); }
      return;
    }
    const nc = /nc-|noise|anc/.test(t) || y >= 2024, mic = /headset|mic/.test(t) || P.kind === 'headset' && !P.slot;
    const c = nc ? '#d8d5ce' : COL.black, cup = nc ? '#c9c5bb' : '#3a3e46';
    g.strokeStyle = c; g.lineWidth = w * 0.07; g.lineCap = 'round';
    g.beginPath(); g.arc(w / 2, h * 0.55, w * 0.36, PI * 1.08, PI * 1.92); g.stroke();
    for (const s of [-1, 1]) { fill(g, cup, w / 2 + s * w * 0.36 - w * 0.12, h * 0.42, w * 0.24, h * 0.4, w * 0.1); fill(g, shade(cup, -0.2), w / 2 + s * w * 0.36 - w * 0.07, h * 0.48, w * 0.14, h * 0.28, w * 0.06); }
    if (mic) { g.strokeStyle = '#3a3e46'; g.lineWidth = w * 0.025; g.beginPath(); g.moveTo(w * 0.18, h * 0.75); g.quadraticCurveTo(w * 0.2, h * 0.95, w * 0.42, h * 0.92); g.stroke(); dot(g, '#2c2f36', w * 0.44, h * 0.92, w * 0.03); }
    if (mic && y >= 2018 && y < 2030) { g.fillStyle = rgbGrad(g, 0, 0, w, 0); for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * w * 0.36, h * 0.62, w * 0.04, 0, TAU); g.fill(); } }
  }
  function webcamArt(g, w, h, view, P) {
    const y = P.year, t = text(P);
    if (y < 2016 && !/1080|4k/.test(t)) { dot(g, '#33363d', w / 2, h * 0.4, w * 0.22); dot(g, '#1a1c20', w / 2, h * 0.4, w * 0.1); dot(g, '#5f7fa8', w / 2 - 2, h * 0.38, w * 0.04); fill(g, '#33363d', w * 0.42, h * 0.6, w * 0.16, h * 0.18); fill(g, '#2c2f36', w * 0.25, h * 0.78, w * 0.5, h * 0.08, 4); return; }
    const k = /4k/.test(t) || y >= 2024;
    fill(g, k ? '#3a3e46' : COL.black, w * 0.12, h * 0.3, w * 0.76, h * 0.3, h * 0.14);
    dot(g, '#1a1c20', w / 2, h * 0.45, h * (k ? 0.12 : 0.09)); dot(g, '#5f7fa8', w / 2 - 2, h * 0.43, h * 0.03);
    dot(g, '#7ee08a', w * 0.7, h * 0.45, 2);
    fill(g, '#2c2f36', w * 0.42, h * 0.6, w * 0.16, h * 0.2, 3);
  }
  function micArt(g, w, h) {
    fill(g, '#33363d', w * 0.35, h * 0.08, w * 0.3, h * 0.55, w * 0.15);
    for (let i = 1; i < 6; i++) line(g, '#5d636d', 1, w * 0.38, h * (0.1 + i * 0.07), w * 0.62, h * (0.1 + i * 0.07));
    line(g, '#2c2f36', 4, w / 2, h * 0.63, w / 2, h * 0.88); fill(g, '#2c2f36', w * 0.25, h * 0.88, w * 0.5, h * 0.08, 5);
  }
  function arGlasses(g, w, h) {
    g.strokeStyle = '#3a3e46'; g.lineWidth = h * 0.08;
    for (const x of [0.28, 0.72]) { fill(g, 'rgba(127, 175, 210, 0.55)', w * x - w * 0.18, h * 0.3, w * 0.36, h * 0.42, h * 0.16); rr(g, w * x - w * 0.18, h * 0.3, w * 0.36, h * 0.42, h * 0.16); g.stroke(); }
    line(g, '#3a3e46', h * 0.08, w * 0.46, h * 0.42, w * 0.54, h * 0.42);
    line(g, '#3a3e46', h * 0.06, w * 0.1, h * 0.38, w * 0.02, h * 0.3); line(g, '#3a3e46', h * 0.06, w * 0.9, h * 0.38, w * 0.98, h * 0.3);
    fill(g, COL.mint, w * 0.14, h * 0.36, w * 0.1, h * 0.05, 2);
  }
  function cloudArt(g, w, h) {
    g.fillStyle = '#cfe0f0'; g.beginPath(); g.arc(w * 0.35, h * 0.55, h * 0.25, 0, TAU); g.arc(w * 0.55, h * 0.42, h * 0.3, 0, TAU); g.arc(w * 0.72, h * 0.58, h * 0.22, 0, TAU); g.rect(w * 0.3, h * 0.55, w * 0.45, h * 0.25); g.fill();
    g.strokeStyle = '#5f7fa8'; g.lineWidth = h * 0.06; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w * 0.52, h * 0.72); g.lineTo(w * 0.52, h * 0.42); g.moveTo(w * 0.44, h * 0.5); g.lineTo(w * 0.52, h * 0.42); g.lineTo(w * 0.6, h * 0.5); g.stroke();
  }
  function chairArt(g, w, h, view, P) {
    const t = text(P), tier = typeof P.tier === 'number' ? P.tier : /top/.test(t) ? 3 : /ergo/.test(t) ? 2 : /office|chair/.test(t) ? 1 : 0;
    const steel = '#5d636d', dark = '#2c2f36';
    if (/stool/.test(t) || tier === 0) {
      fill(g, '#c8644f', w * 0.25, h * 0.4, w * 0.5, h * 0.08, 6);
      for (const [x0, x1] of [[0.32, 0.22], [0.68, 0.78], [0.5, 0.5]]) line(g, steel, w * 0.03, w * x0, h * 0.46, w * x1, h * 0.95);
      line(g, steel, w * 0.02, w * 0.28, h * 0.75, w * 0.72, h * 0.75);
      return;
    }
    const seat = tier >= 2 ? '#3a3e46' : '#4a5266', back = tier >= 2 ? '#30333a' : '#4a5266';
    // the base with its wheels, the gas lift, the seat, the back (mesh and a headrest on the good ones)
    for (const [x, k] of [[0.18, 0.8], [0.82, 0.8], [0.35, 1], [0.65, 1], [0.5, 0.86]]) { line(g, steel, w * 0.035, w / 2, h * 0.84, w * x, h * (0.84 + 0.1 * k)); dot(g, dark, w * x, h * (0.86 + 0.1 * k), w * 0.03); }
    line(g, '#9aa1aa', w * 0.05, w / 2, h * 0.62, w / 2, h * 0.84);
    fill(g, seat, w * 0.2, h * 0.55, w * 0.6, h * 0.1, h * 0.04);
    const bx = w * 0.26, bw = w * 0.48, by = tier >= 2 ? h * 0.08 : h * 0.2, bh = h * 0.36 - (by - h * 0.2);
    line(g, steel, w * 0.035, w / 2, h * 0.58, w / 2, by + bh);
    fill(g, back, bx, by, bw, bh, w * 0.1);
    if (tier >= 2) { g.strokeStyle = rgba('#7d848e', 0.6); g.lineWidth = 0.8; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(bx + bw * i / 8, by + 6); g.lineTo(bx + bw * i / 8, by + bh - 6); g.stroke(); } fill(g, '#4a4f58', bx + bw * 0.1, by + bh * 0.6, bw * 0.8, bh * 0.14, 4); }
    if (tier >= 3) { fill(g, back, w * 0.36, by - h * 0.1, w * 0.28, h * 0.08, 6); line(g, steel, w * 0.03, w / 2, by - h * 0.03, w / 2, by); }
    for (const s of [-1, 1]) { line(g, dark, w * 0.03, w / 2 + s * w * 0.3, h * 0.55, w / 2 + s * w * 0.3, h * 0.44); fill(g, dark, w / 2 + s * w * 0.3 - w * 0.08, h * 0.42, w * 0.16, h * 0.04, 4); }
  }
  function lampArt(g, w, h, view, P, opts) {
    const t = text(P), lit = !opts || opts.lit !== false;
    const glow = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(255, 210, 140, ' + a + ')'); gr.addColorStop(1, 'rgba(255, 210, 140, 0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
    if (/ceiling|pendant/.test(t)) {
      line(g, '#5d636d', 1.5, w / 2, 0, w / 2, h * 0.4);
      if (lit) glow(w / 2, h * 0.6, w * 0.5, 0.55);
      g.fillStyle = '#e9d9b8'; g.beginPath(); g.moveTo(w * 0.3, h * 0.6); g.lineTo(w * 0.7, h * 0.6); g.lineTo(w * 0.58, h * 0.4); g.lineTo(w * 0.42, h * 0.4); g.closePath(); g.fill();
      dot(g, lit ? '#fff0c8' : '#d8d2c4', w / 2, h * 0.62, w * 0.06);
      return;
    }
    if (/window/.test(t)) {
      fill(g, '#e9e6df', w * 0.1, h * 0.05, w * 0.8, h * 0.7, 3);
      g.fillStyle = grad(g, 0, h * 0.1, 0, h * 0.7, ['#86b6e6', '#dcebf2']); g.fillRect(w * 0.15, h * 0.1, w * 0.7, h * 0.6);
      fill(g, '#9fb4c8', w * 0.2, h * 0.5, w * 0.12, h * 0.2); fill(g, '#8aa0b8', w * 0.36, h * 0.42, w * 0.1, h * 0.28); fill(g, '#9fb4c8', w * 0.6, h * 0.46, w * 0.16, h * 0.24);
      line(g, '#e9e6df', 3, w / 2, h * 0.1, w / 2, h * 0.7);
      fill(g, Palette.WOOD.mid, w * 0.02, h * 0.78, w * 0.96, h * 0.06, 2);
      return;
    }
    if (/bias|strip|rgb/.test(t)) { fill(g, '#3a3e46', w * 0.05, h * 0.45, w * 0.9, h * 0.1, 4); g.fillStyle = rgbGrad(g, 0, 0, w, 0, lit ? 0.9 : 0.4); rr(g, w * 0.07, h * 0.47, w * 0.86, h * 0.06, 3); g.fill(); return; }
    // the daylight lamp: a big square panel of cool white light on a small foot (not a desk lamp's shade)
    if (/daylight/.test(t)) {
      if (lit) { const gr = g.createRadialGradient(w / 2, h * 0.42, 1, w / 2, h * 0.42, w * 0.6); gr.addColorStop(0, 'rgba(225, 240, 255, 0.6)'); gr.addColorStop(1, 'rgba(225, 240, 255, 0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      fill(g, '#8e949c', w * 0.28, h * 0.9, w * 0.44, h * 0.06, 4);
      fill(g, '#b9bec5', w * 0.45, h * 0.74, w * 0.1, h * 0.17, 2);
      fill(g, '#e4e7eb', w * 0.16, h * 0.08, w * 0.68, h * 0.68, 7);
      g.fillStyle = grad(g, 0, h * 0.12, 0, h * 0.72, lit ? ['#ffffff', '#e2f0ff'] : ['#eef1f4', '#d6dbe1']); rr(g, w * 0.21, h * 0.13, w * 0.58, h * 0.58, 5); g.fill();
      return;
    }
    // the monitor light bar (in the shop and the Codex): a bar clipped on a monitor's top edge, its light falling down
    if (/bar/.test(t) && view !== 'desk') {
      fill(g, '#2b2f36', w * 0.08, h * 0.4, w * 0.84, h * 0.52, 4);
      fill(g, '#3d5a73', w * 0.12, h * 0.45, w * 0.76, h * 0.42, 2);
      if (lit) { g.fillStyle = grad(g, 0, h * 0.36, 0, h * 0.95, ['rgba(255, 236, 200, 0.55)', 'rgba(255, 236, 200, 0)']); g.beginPath(); g.moveTo(w * 0.22, h * 0.36); g.lineTo(w * 0.78, h * 0.36); g.lineTo(w * 0.95, h * 0.95); g.lineTo(w * 0.05, h * 0.95); g.closePath(); g.fill(); }
      fill(g, '#d9dcdf', w * 0.16, h * 0.28, w * 0.68, h * 0.08, 4);
      fill(g, '#9aa1aa', w * 0.44, h * 0.35, w * 0.12, h * 0.09, 1);
      return;
    }
    // the desk lamp: a foot, two arms, the shade with its warm light
    const c = /led|bar/.test(t) ? '#e4e1da' : '#3f6f8a';
    fill(g, c, w * 0.15, h * 0.9, w * 0.4, h * 0.06, 4);
    line(g, c, w * 0.04, w * 0.35, h * 0.9, w * 0.25, h * 0.45); line(g, c, w * 0.04, w * 0.25, h * 0.45, w * 0.6, h * 0.22);
    if (lit) glow(w * 0.72, h * 0.5, w * 0.45, 0.5);
    g.fillStyle = c; g.beginPath(); g.moveTo(w * 0.55, h * 0.18); g.lineTo(w * 0.85, h * 0.32); g.lineTo(w * 0.75, h * 0.44); g.closePath(); g.fill();
    dot(g, lit ? '#fff0c8' : '#d8d2c4', w * 0.78, h * 0.4, w * 0.04);
  }
  function armArt(g, w, h) {
    fill(g, '#5d636d', w * 0.05, h * 0.8, w * 0.14, h * 0.16, 3);
    line(g, '#8e949c', w * 0.05, w * 0.12, h * 0.8, w * 0.12, h * 0.3); line(g, '#8e949c', w * 0.05, w * 0.12, h * 0.3, w * 0.55, h * 0.4); line(g, '#8e949c', w * 0.05, w * 0.55, h * 0.4, w * 0.85, h * 0.3);
    fill(g, '#5d636d', w * 0.82, h * 0.2, w * 0.08, h * 0.2, 2);
  }
  function plantArt(g, w, h, view, P) {
    const big = /big|large/.test(text(P));
    fill(g, '#c8644f', w * 0.3, h * 0.7, w * 0.4, h * 0.28, 4); fill(g, '#b5574a', w * 0.27, h * 0.68, w * 0.46, h * 0.06, 3);
    const r = rngOf(P.id || 'plant');
    for (let i = 0; i < (big ? 11 : 7); i++) {
      const a = -PI / 2 + (r.float() - 0.5) * 2.2, l = h * (big ? 0.55 : 0.4) * (0.6 + r.float() * 0.4);
      g.fillStyle = i % 2 ? '#5f9a58' : '#6fae64';
      g.save(); g.translate(w / 2, h * 0.7); g.rotate(a); g.beginPath(); g.ellipse(l * 0.5, 0, l * 0.5, l * 0.16, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  function decorArt(g, w, h, view, P) {
    const t = text(P);
    if (/shelf|book/.test(t)) { fill(g, Palette.WOOD.mid, w * 0.05, h * 0.75, w * 0.9, h * 0.06, 2); const cols = ['#c8644f', '#5f7fa8', '#6b9a7a', '#c79a4a', '#8a72a8', '#e9e6df']; let x = w * 0.1; for (let i = 0; i < 9; i++) { const bw = w * (0.05 + (i % 3) * 0.02), bh = h * (0.4 + (i % 4) * 0.06); fill(g, cols[i % cols.length], x, h * 0.75 - bh, bw, bh, 1); x += bw + 1; } return; }
    if (/whiteboard/.test(t)) { fill(g, '#9aa1aa', w * 0.05, h * 0.1, w * 0.9, h * 0.7, 3); fill(g, '#f7f6f2', w * 0.08, h * 0.14, w * 0.84, h * 0.62, 2); g.strokeStyle = '#5f7fa8'; g.lineWidth = 2; g.strokeRect(w * 0.15, h * 0.25, w * 0.2, h * 0.14); g.strokeRect(w * 0.55, h * 0.4, w * 0.22, h * 0.16); line(g, '#c8644f', 2, w * 0.35, h * 0.32, w * 0.55, h * 0.48); return; }
    if (/panel|acoustic/.test(t)) { for (let i = 0; i < 5; i++) { const cx = w * (0.2 + (i % 3) * 0.3), cy = h * (0.3 + Math.floor(i / 3) * 0.4) + (i % 2) * h * 0.05; g.fillStyle = ['#6b8a96', '#7f9a8a', '#5f7088'][i % 3]; g.beginPath(); for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; g.lineTo(cx + Math.cos(a) * w * 0.14, cy + Math.sin(a) * w * 0.14); } g.fill(); } return; }
    if (/rug/.test(t)) { g.fillStyle = Palette.FABRIC.rug; g.beginPath(); g.ellipse(w / 2, h * 0.6, w * 0.45, h * 0.22, 0, 0, TAU); g.fill(); g.strokeStyle = '#d98a7a'; g.lineWidth = 2; g.beginPath(); g.ellipse(w / 2, h * 0.6, w * 0.38, h * 0.16, 0, 0, TAU); g.stroke(); return; }
    if (/cat/.test(t)) { g.fillStyle = '#8a72a8'; g.beginPath(); g.ellipse(w / 2, h * 0.65, w * 0.42, h * 0.22, 0, 0, TAU); g.fill(); g.fillStyle = '#c9b8d8'; g.beginPath(); g.ellipse(w / 2, h * 0.6, w * 0.32, h * 0.13, 0, 0, TAU); g.fill(); return; }
    if (/photo|frame/.test(t)) { fill(g, Palette.WOOD.dark, w * 0.2, h * 0.15, w * 0.6, h * 0.7, 3); fill(g, '#cfe0f0', w * 0.26, h * 0.22, w * 0.48, h * 0.56); dot(g, '#e3bea3', w * 0.42, h * 0.45, w * 0.06); dot(g, '#e3bea3', w * 0.58, h * 0.48, w * 0.05); fill(g, '#6b9a7a', w * 0.26, h * 0.6, w * 0.48, h * 0.18); return; }
    if (/rgb|strip|led/.test(t)) { lampArt(g, w, h, view, { id: 'rgb-strip' }, { lit: true }); return; }
    // a poster: shapes, no picture of anyone
    fill(g, '#e9e6df', w * 0.2, h * 0.08, w * 0.6, h * 0.84, 2); fill(g, '#2f3a5a', w * 0.24, h * 0.12, w * 0.52, h * 0.56);
    dot(g, '#f3c26b', w * 0.5, h * 0.36, w * 0.1); fill(g, '#c8644f', w * 0.3, h * 0.74, w * 0.4, h * 0.04); fill(g, '#9aa1aa', w * 0.34, h * 0.81, w * 0.32, h * 0.03);
  }
  function neutral() {
    const m = model({ lie: true, asm: 'top', codex: 'front' });
    add(m, { w: 120, d: 80, h: 40, c: '#8e949c', r: 4, top: (g, fw, fh, sh) => { fill(g, sh('#a3a9b1'), 0, 0, fw, fh, 6); fill(g, sh('#8e949c'), fw * 0.2, fh * 0.3, fw * 0.6, fh * 0.4, 4); }, front: (g, fw, fh, sh) => { fill(g, sh('#7d848e'), 0, 0, fw, fh, 4); dot(g, sh(COL.led), fw * 0.85, fh / 2, 2.4); } });
    return m;
  }

  // ---------- what a part is ----------
  const SLOT_KIND = { headphones: 'headset', shelf: 'decor', whiteboard: 'decor', panels: 'decor', rug: 'decor' };
  // an id with no data: its kind guessed from the words in it (the order matters: a cooler before an SSD's "evo")
  const GUESS = [
    [/^(old-)?laptop|macbook|thinkpad|^mac-|ultrabook|notebook|-laptop/, 'laptop'],
    [/hyper-?\d|nh-[ud]|cooler|wraith|aio|kraken|dark-rock|assassin|stock-cool/, 'cooler'],
    [/ddr\d|vengeance|ripjaws|trident|hyperx|fury|dimm|-ram/, 'ram'],
    [/rtx|gtx|radeon|rx-?\d|gma|geforce|arc-a|iris|-gpu/, 'gpu'],
    [/^(core2|i[3579]-|ryzen|core-ultra|xeon|athlon|pentium|celeron|threadripper|fx-\d)/, 'cpu'],
    [/nvme|ssd|hdd|wd-|barracuda|travelstar|seagate|crucial-m|samsung-\d|970|980|990|850|860|870|mx\d00|sn\d/, 'storage'],
    [/p8[zhp]|z\d\d|b\d50|b\d60|x\d70|tomahawk|prime-[a-z]\d|strix|rog-|tuf-|aorus|proart|asrock|-board|945gm|mainboard/, 'board'],
    [/psu|cx\d|rm\d|hx\d|seasonic|focus|pure-power|straight-power|-\d{3,4}w/, 'psu'],
    [/case|define|meshify|north|h510|h710|lian|o11|pop-air/, 'case'],
    [/fan|a12x25|p12|nf-|af120/, 'fans'],
    [/glasses|monitor|dell-u|-qhd|uhd|ultrawide|-hz|lg-\d|odyssey|display|^dual-\d/, 'monitor'],
    [/arm$|-arm|monitor-arm/, 'arm'], [/keyboard|keys|cherry|tkl/, 'keyboard'], [/mouse|mx-master/, 'mouse'],
    [/headphone|headset|earbud|nc-|airpods/, 'headset'], [/webcam|camera/, 'webcam'], [/mic|yeti/, 'mic'],
    [/ups/, 'ups'], [/nas|backup|external|cloud/, 'backup'], [/router|mesh-wifi|wifi/, 'router'],
    [/desk|table/, 'desk'], [/chair|stool/, 'chair'], [/lamp|light|window-place/, 'lamp'], [/plant/, 'plant'],
    [/shelf|book|whiteboard|panel|rug|poster|photo|cat-bed|decor|strip/, 'decor'], [/screen/, 'screen']
  ];
  // a year from an id with no data (rough: the generation in the name)
  const YEARS = [[/core2|ddr2|gma|travelstar|945/, 2006], [/2500k|p8z|z68|6870|m4-|ddr3|cx500|define-r3|hyper-212/, 2011], [/4690|z97|gtx-9|850-evo/, 2014],
    [/1700|b350|1060|960-evo|ddr4/, 2017], [/3700|3900|b550|30\d0|980-pro|rm750|meshify-c|u12s|a12x25/, 2020], [/7900|13700|b650|40\d0|990-pro|ddr5|d15/, 2023],
    [/9950|50\d0|9100/, 2026], [/13950|x1070|ddr6|1290|80\d0|prime-1000|north-xl|d17/, 2036]];

  function lookup(id) {
    const lists = [typeof PARTS !== 'undefined' ? PARTS : [], typeof MACHINES !== 'undefined' ? MACHINES : [], typeof DESK_ITEMS !== 'undefined' ? DESK_ITEMS : []];
    for (const l of lists) for (const p of l) if (p && p.id === id) return p;
    return null;
  }
  function kindOfRaw(o, id) {
    if (o.slot) return SLOT_KIND[o.slot] || o.slot;
    if (o.kind === 'mac') return 'laptop';
    if (o.kind === 'desktop' || o.kind === 'ready') return 'case';
    if (o.kind) return o.kind;
    const s = String(id || '').toLowerCase();
    for (const [re, k] of GUESS) if (re.test(s)) return k;
    return 'neutral';
  }
  function resolve(p, opts) {
    const id = typeof p === 'string' ? p : (p && p.id) || '';
    const o = (typeof p === 'string' ? lookup(p) : p) || {};
    const kind = kindOfRaw(o, id);
    let year = opts && opts.year;
    if (!year) year = o.year || (typeof o.from === 'string' ? parseInt(o.from, 10) : o.from);
    if (!year) { const s = id.toLowerCase(); for (const [re, yy] of YEARS) if (re.test(s)) { year = yy; break; } }
    if (!year) year = 2016;
    let P = Object.assign({}, o, { id, kind, year });
    // a ready machine is drawn as its case (a laptop as itself)
    if (o.parts && o.parts.case && kind === 'case') { const c = lookup(o.parts.case); if (c) P = Object.assign({}, c, { id: c.id, kind: 'case', year }); }
    if (o.kind === 'mac') P.mac = true;
    P.key = (id || kind) + '@' + year + (id && typeof p === 'string' ? '' : '#' + hashOf(JSON.stringify(o)));
    return P;
  }
  function build(P, opts) {
    switch (P.kind) {
      case 'cpu': return cpu(P);
      case 'board': return board(P);
      case 'ram': return ram(P);
      case 'storage': return storage(P);
      case 'gpu': return gpu(P);
      case 'psu': return psu(P);
      case 'case': return pcCase(P);
      case 'cooler': return cooler(P);
      case 'fans': return fans(P);
      case 'monitor': return monitor(P, opts);
      case 'screen': return screenPanel(P, opts);
      case 'laptop': return laptop(P, opts);
      case 'desk': return desk(P);
      case 'keyboard': return keyboard(P);
      case 'router': case 'ups': case 'backup': return boxy(P, P.kind);
      case 'mouse': return card(P, 70, 110, mouseArt);
      case 'headset': return card(P, 150, 150, headsetArt);
      case 'webcam': return card(P, 110, 90, webcamArt);
      case 'mic': return card(P, 80, 150, micArt);
      case 'chair': return card(P, 140, 200, chairArt);
      case 'lamp': return card(P, 120, 150, lampArt);
      case 'arm': return card(P, 160, 120, armArt);
      case 'plant': return card(P, 100, 140, plantArt);
      case 'decor': return card(P, 140, 120, decorArt);
      default: return neutral(P);
    }
  }

  // ---------- views, fitting, the caches ----------
  const models = new Map();
  function modelOf(P, opts) {
    const key = P.key + '|' + (opts.lit ? 1 : 0);
    let m = models.get(key);
    if (!m) { m = build(P, opts); models.set(key, m); if (models.size > CACHE_MAX) models.delete(models.keys().next().value); }
    return m;
  }
  function optsOf(o) {
    const view = o && VIEWS[o.view] ? o.view : 'shop';
    return { view, year: o && o.year, lit: o && o.lit != null ? !!o.lit : view !== 'desk' };
  }
  // the drawing's layout in its own units: a card, or a model's projection (+ the Codex's second picture)
  function layoutOf(m, view, P, opts) {
    if (m.card) return { card: (g) => m.card(g, m.cw, m.ch, view, P, opts), bx: 0, by: 0, bw: m.cw, bh: m.ch * (view === 'shop' ? 1.06 : 1) };
    if (m.cards && m.cards[view]) { const c = m.cards[view]; return { card: c.paint, anchors: c.anchors, bx: 0, by: 0, bw: c.w, bh: c.h }; }
    const pr = projector(m, VIEWS[view](m));
    const L = { pr, bx: pr.bx, by: pr.by, bw: pr.bw, bh: pr.bh };
    if (view === 'shop') L.bh += pr.bh * 0.06;
    if (view === 'codex' && m.codexPlus) { L.gap = Math.max(pr.bw, pr.bh) * 0.14; L.plusX = pr.bx + pr.bw + L.gap; L.bw += L.gap + m.codexPlus.w; L.bh = Math.max(L.bh, m.codexPlus.h); }
    return L;
  }
  function fitOf(L, w, h, view) {
    const pad = view === 'shop' ? 0.08 : view === 'codex' ? 0.05 : 0.02;
    const sc = Math.min(w * (1 - 2 * pad) / L.bw, h * (1 - 2 * pad) / L.bh);
    return { sc, ox: (w - L.bw * sc) / 2 - L.bx * sc, oy: (h - L.bh * sc) / 2 - L.by * sc };
  }
  function paint(g, P, w, h, opts, k) {
    const m = modelOf(P, opts), view = opts.view;
    const L = layoutOf(m, view, P, opts);
    const f = fitOf(L, w, h, view);
    PX = f.sc * k;
    g.save();
    g.translate(f.ox, f.oy); g.scale(f.sc, f.sc);
    if (view === 'shop') {                        // a soft shadow on the floor
      let cx, cy, rx;
      if (L.pr) {
        const pr = L.pr, F = pr.floor, a = pr.pt(F.x0, F.y1, F.z), b = pr.pt(F.x1, F.y0, F.z), c = pr.pt(F.x1, F.y1, F.z);
        cx = (a[0] + b[0]) / 2; cy = (a[1] + b[1]) / 2 + (c[1] - b[1]) * 0.15; rx = Math.max(10, (c[0] - a[0]) * 0.6 + (b[0] - c[0]) * 0.45);
      } else { cx = m.cw / 2; cy = m.ch * 0.98; rx = m.cw * 0.42; }
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx);
      gr.addColorStop(0, 'rgba(40, 30, 30, 0.22)'); gr.addColorStop(1, 'rgba(40, 30, 30, 0)');
      g.save(); g.translate(cx, cy); g.scale(1, 0.22); g.translate(-cx, -cy); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rx, 0, TAU); g.fill(); g.restore();
    }
    if (L.card) L.card(g);
    else {
      paintModel(g, m, L.pr);
      if (L.plusX != null) { g.save(); g.translate(L.plusX, L.by + (L.bh - m.codexPlus.h) / 2); m.codexPlus.paint(g); g.restore(); }
    }
    g.restore();
  }

  const sprites = new Map();
  function canvasOf(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function draw(ctx, partOrId, x, y, w, h, o) {
    if (!(w > 0 && h > 0)) return;
    const opts = optsOf(o);
    const P = resolve(partOrId, opts);
    const t = ctx.getTransform ? ctx.getTransform() : null;
    const k = t ? Math.max(0.25, Math.hypot(t.a, t.b)) : 1;
    const pw = Math.max(1, Math.ceil(w * k)), ph = Math.max(1, Math.ceil(h * k));
    const key = P.key + '|' + opts.view + '|' + pw + 'x' + ph + '|' + (opts.lit ? 1 : 0);
    let sp = sprites.get(key);
    if (sp) { sprites.delete(key); sprites.set(key, sp); }
    else {
      sp = canvasOf(pw, ph);
      const g = sp.getContext('2d');
      g.scale(pw / w, ph / h);
      paint(g, P, w, h, opts, k);
      sprites.set(key, sp);
      if (sprites.size > CACHE_MAX) sprites.delete(sprites.keys().next().value);
    }
    ctx.drawImage(sp, x, y, w, h);
  }
  function aspect(partOrId, view) {
    const opts = optsOf({ view });
    const P = resolve(partOrId, opts);
    const L = layoutOf(modelOf(P, opts), opts.view, P, opts);
    return L.bw / L.bh;
  }
  function anchors(partOrId, x, y, w, h, o) {
    const opts = optsOf(Object.assign({}, o, { view: 'assembly' }));
    const P = resolve(partOrId, opts);
    const m = modelOf(P, opts);
    const L = layoutOf(m, 'assembly', P, opts), f = fitOf(L, w, h, 'assembly');
    const r = (q) => q && { x: x + f.ox + q.x * f.sc, y: y + f.oy + q.y * f.sc, w: q.w * f.sc, h: (q.d != null ? q.d : q.h) * f.sc };
    if (P.kind === 'board' && m.anchors) {
      const A = m.anchors;
      return { socket: r(A.socket), ram: (A.ram || []).map(r), pcie: (A.pcie16 || []).map(r), m2: (A.m2 || []).map(r), atx24: r(A.atx24), cpu8: r(A.cpu8), sata: r(A.sata), io: r(A.io) };
    }
    if (P.kind === 'case' && L.anchors) {
      const A = L.anchors;
      return { board: r(A.board), psu: r(A.psu), bays: A.bays.map(r), fans: A.fans.map((q) => Object.assign(r(q), { side: q.side })) };
    }
    return null;
  }

  return {
    draw, aspect, anchors,
    kindOf: (p) => resolve(p, {}).kind,
    clear() { sprites.clear(); models.clear(); },
    KINDS: ['cpu', 'board', 'ram', 'storage', 'gpu', 'psu', 'case', 'cooler', 'fans', 'monitor', 'screen', 'laptop', 'keyboard', 'mouse', 'headset', 'webcam', 'mic', 'ups', 'backup', 'router', 'desk', 'chair', 'lamp', 'arm', 'plant', 'decor']
  };
})();
