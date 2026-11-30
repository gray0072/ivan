'use strict';

// Dev Life — art/furniture.js: the homes' furniture in the side cut-away, drawn in Canvas 2D in metres in the look of
// art/rooms.js (flat vector, soft contact shadows, the wood and fabric swatches of art/palette.js): beds (a single, a
// double, a kid's, a crib), sofas and an armchair, the dining table with its chairs, kitchens by style (a kitchenette,
// a plain 2010s one, a modern one, a 2030s one, the parents' old one), a wardrobe, a dresser, bookshelves, a TV by
// era, plants, the cat's bed, a kid's desk, toys, lamps, rugs, stairs and doors, the workshop (a bench, a pegboard,
// a bike, a car by era) and the garden (a fence, a swing, a raised bed, a bench, a bush, the robot mower). The
// desk's items (data/desk.js ids: the desks, the chairs, the lamp, the plants and the extras) are drawn at the room's
// scale here, in the colours art/pc-parts.js gives them in the shop, and composed into the home office by
// 'workplace' (what S.desk holds chooses the look; the machine and its screens stay render/scene.js's). Used by
// art/rooms.js (the homes of session 4), and the tools' sheets (tools/homes-sheet.js). Owner: session 4 · track D
// (art: homes and family). Contract: spec/contracts.md › Drawing.
//
//   FurnitureArt.draw(ctx, id, x, y, scale, opts) → { w, h } | null   (x, y) = the floor under the item's LEFT edge
//       (px), scale = px per metre (1 inside a ctx already in metres); opts (all optional) = { w: width in metres,
//       facing: 1 | -1 (a chair: the way the sitter looks; a bed: the head's side, -1 = left; stairs: 1 = rising
//       to the right), color, year, seed, lit, style (a kitchen: 'kitchenette' | 'basic' | 'modern' | 'future' |
//       'old'), h (stairs: the rise), open (a door: -1 | 1, the side its leaf is on), items / extras (the
//       workplace: S.desk.items / S.desk.extras), seat (the workplace: the sitter's x from the desk's left edge),
//       room: { x0, x1 } (the workplace: the wall it may use, metres from the desk's left edge), chairs ('both' |
//       'left' | 'right' | 'none'), highchair ('left' | 'right'), drawing (a child's drawing on the fridge), t,
//       above (the workplace: false when a window is over the desk — the shelf and the panels go elsewhere) }
//       An unknown id draws a neutral box (spec/contracts.md › Drawing: unknown ids draw something).
//   FurnitureArt.size(id, opts) → { w, h }  the item's box in metres (the default width unless opts.w)
//   FurnitureArt.SEAT_H, DESK_H, MATTRESS_H, KID_MATTRESS_H, CRIB_MATTRESS_H   heights above the floor (metres) the
//       people's spots use
//   FurnitureArt.IDS                          every id drawn (aliases: ikea-bed, kids-cot, kids-beds, garden-swing …)
//
// CONTRACT: § 13 gives draw only; size, the constants, IDS, the return value and opts are additions. (x, y) is
// the item's left edge on the floor (not its centre), so a layout lines things up along the wall from the left.

const FurnitureArt = (() => {
  const PI = Math.PI, TAU = 2 * PI;
  const WD = Palette.WOOD, FB = Palette.FABRIC, MT = Palette.METAL;
  const shade = Palette.shade, rgba = Palette.rgba;
  const SEAT_H = 0.46, DESK_H = 0.76, MATTRESS_H = 0.52, KID_MATTRESS_H = 0.4, CRIB_MATTRESS_H = 0.42;

  // ---------- helpers (metres; the floor is y = 0, up is negative) ----------
  function rrect(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function box(g, x, y, w, h, col, r) { rrect(g, x, y, w, h, r === undefined ? 0.015 : r); g.fillStyle = col; g.fill(); }
  function line(g, x1, y1, x2, y2, col, w) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
  function dot(g, x, y, r, col) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); }
  function shadow(g, x, y, w, h) { g.fillStyle = 'rgba(60, 40, 30, 0.10)'; rrect(g, x, y, w, h, 0.04); g.fill(); }
  function floorShadow(g, x, w) { g.fillStyle = 'rgba(40, 25, 15, 0.12)'; g.beginPath(); g.ellipse(x + w / 2, 0.03, w / 2 + 0.04, 0.035, 0, 0, TAU); g.fill(); }
  const rng = (o, id) => Rng.stream(Rng.hash('furniture', id, (o && o.seed) || 0));
  const SPINES = ['#b5574a', '#4f7a9a', '#d9b25a', '#6b8f6a', '#8a6aa0', '#e4ddd0', '#3e5266', '#c8784a'];

  // a row of book spines standing on y, from x; returns the x after them
  function books(g, x, y, n, r, maxH) {
    for (let i = 0; i < n; i++) {
      const h = r.range(0.15, maxH || 0.24), w = r.range(0.03, 0.05), c = SPINES[r.int(0, SPINES.length - 1)];
      box(g, x, y - h, w, h, c, 0.005);
      line(g, x + 0.006, y - h * 0.75, x + w - 0.006, y - h * 0.75, shade(c, 0.3), 0.006);
      x += w + 0.004;
    }
    return x + 0.02;
  }
  function potPlant(g, cx, y, k, r, leaf) {
    box(g, cx - 0.06 * k, y - 0.1 * k, 0.12 * k, 0.1 * k, '#c97c5d', 0.012 * k);
    for (let i = 0; i < 6; i++) {
      const a = -PI / 2 + (i - 2.5) * 0.38 + r.range(-0.1, 0.1);
      g.save(); g.translate(cx, y - 0.1 * k); g.rotate(a + PI / 2);
      g.beginPath(); g.ellipse(0, -0.09 * k, 0.03 * k, 0.09 * k, 0, 0, TAU);
      g.fillStyle = i % 2 ? (leaf || '#6f9e64') : '#88b276'; g.fill();
      g.restore();
    }
  }
  function mug(g, x, y, c) {
    box(g, x - 0.035, y - 0.09, 0.07, 0.09, c, 0.012);
    g.beginPath(); g.arc(x + 0.04, y - 0.05, 0.022, -PI / 2, PI / 2); g.strokeStyle = c; g.lineWidth = 0.012; g.stroke();
  }

  // ---------- beds ----------
  // a wooden bed: the head's board on the `facing` side (-1 left), the mattress, the sheet, the pillow(s), the duvet
  function bed(g, w, o, double) {
    const left = (o.facing || -1) < 0;
    const top = -MATTRESS_H, wood = o.wood || WD.mid, duvet = o.color || FB.blanket;
    shadow(g, 0.04, top - 0.02, w, MATTRESS_H);
    // the head's board (upholstered on a double), the foot's board
    if (double) {
      const hb = o.board || '#8a7a8c';
      box(g, left ? -0.04 : w - 0.1, top - 0.66, 0.14, 0.66 + MATTRESS_H, shade(hb, -0.12), 0.04);
      box(g, left ? 0.02 : w - 0.08, top - 0.6, 0.06, 0.5, hb, 0.03);
    } else {
      box(g, left ? -0.04 : w - 0.04, top - 0.48, 0.08, 0.48 + MATTRESS_H, wood, 0.02);
    }
    box(g, left ? w - 0.06 : -0.02, top - 0.16, 0.08, 0.16 + MATTRESS_H, wood, 0.02);
    // the frame's side and the legs
    box(g, 0, top + 0.12, w, 0.16, wood, 0.012);
    box(g, 0.04, top + 0.28, 0.06, MATTRESS_H - 0.28, shade(wood, -0.2), 0.01);
    box(g, w - 0.1, top + 0.28, 0.06, MATTRESS_H - 0.28, shade(wood, -0.2), 0.01);
    // the mattress, the sheet
    box(g, 0.03, top - 0.02, w - 0.06, 0.16, FB.sheet, 0.04);
    // the pillows
    const px = left ? 0.08 : w - 0.52;
    if (double) box(g, px + (left ? 0.05 : -0.05), top - 0.17, 0.44, 0.15, shade(FB.pillow, -0.07), 0.07);
    box(g, px, top - 0.12, 0.44, 0.15, FB.pillow, 0.07);
    // the duvet over the foot's two thirds, its hanging edge, its folds
    const dx = left ? w * 0.36 : 0.03, dw = w * 0.61;
    box(g, dx, top - 0.09, dw, 0.2, duvet, 0.06);
    box(g, dx, top + 0.06, dw, 0.12, shade(duvet, -0.08), 0.03);
    g.strokeStyle = shade(duvet, -0.15); g.lineWidth = 0.012;
    for (let i = 1; i < 4; i++) { const fx = dx + dw * i / 4; g.beginPath(); g.moveTo(fx, top - 0.06); g.quadraticCurveTo(fx + 0.04, top + 0.02, fx - 0.02, top + 0.1); g.stroke(); }
  }
  function kidsBed(g, w, o) {
    const top = -KID_MATTRESS_H, wood = o.wood || '#e8d6b8', duvet = o.color || '#e3a35a', toy = o.toy || '#b98a6a';
    const left = (o.facing || -1) < 0;
    shadow(g, 0.04, top - 0.02, w, KID_MATTRESS_H);
    box(g, left ? -0.03 : w - 0.05, top - 0.42, 0.08, 0.42 + KID_MATTRESS_H, wood, 0.03);
    box(g, left ? w - 0.05 : -0.03, top - 0.22, 0.08, 0.22 + KID_MATTRESS_H, wood, 0.03);
    box(g, 0, top + 0.1, w, 0.14, wood, 0.012);
    box(g, 0.03, top - 0.02, w - 0.06, 0.14, FB.sheet, 0.04);
    box(g, left ? 0.06 : w - 0.42, top - 0.1, 0.36, 0.13, FB.pillow, 0.06);
    const dx = left ? w * 0.34 : 0.03, dw = w * 0.63;
    box(g, dx, top - 0.08, dw, 0.18, duvet, 0.06);
    for (let i = 0; i < 5; i++) dot(g, dx + dw * (0.12 + i * 0.19), top + (i % 2) * 0.04, 0.014, shade(duvet, 0.35));
    // a soft toy at the foot
    const tx = left ? w - 0.22 : 0.18;
    dot(g, tx, top - 0.13, 0.07, toy); dot(g, tx, top - 0.23, 0.05, toy);
    dot(g, tx - 0.035, top - 0.27, 0.018, shade(toy, -0.15)); dot(g, tx + 0.035, top - 0.27, 0.018, shade(toy, -0.15));
  }
  // the crib: the back panel's bars, the two ends, the mattress (the near side is open: the cut-away), a mobile
  function crib(g, w, o) {
    const wood = o.wood || '#f1e6d2', top = -CRIB_MATTRESS_H;
    shadow(g, 0.04, -0.95, w, 0.95);
    box(g, 0.04, -0.92, w - 0.08, 0.04, shade(wood, -0.08), 0.015);
    for (let x = 0.1; x < w - 0.08; x += 0.075) line(g, x, -0.9, x, top, shade(wood, -0.1), 0.022);
    box(g, 0, -0.98, 0.07, 0.98, wood, 0.02);
    box(g, w - 0.07, -0.98, 0.07, 0.98, wood, 0.02);
    box(g, 0.06, top - 0.04, w - 0.12, 0.1, '#f6f2ea', 0.03);
    box(g, w * 0.55, top - 0.07, w * 0.36, 0.08, o.color || '#a9c7d8', 0.03);
    box(g, 0.04, top + 0.06, w - 0.08, 0.06, wood, 0.015);
    box(g, 0.04, -0.3, w - 0.08, 0.035, wood, 0.015);
    if (o.mobile !== false) {
      line(g, 0.12, -0.98, 0.12, -1.32, wood, 0.02);
      line(g, 0.12, -1.32, 0.42, -1.32, wood, 0.016);
      const cols = ['#e8b7b0', '#a9cbe0', '#f2d58a'];
      for (let i = 0; i < 3; i++) { const mx = 0.22 + i * 0.1; line(g, mx, -1.32, mx, -1.2 + (i % 2) * 0.04, '#c8c2b6', 0.006); dot(g, mx, -1.18 + (i % 2) * 0.04, 0.03, cols[i]); }
    }
  }

  // ---------- sofas, armchair ----------
  // a sofa seen from the front against the back wall: the back, the cushions, the arms, a throw
  function sofa(g, w, o) {
    const c = o.color || '#7d93a8', seat = SEAT_H - 0.02;
    const n = Math.max(2, Math.round((w - 0.3) / 0.75)), cw = (w - 0.3) / n;
    floorShadow(g, 0, w);
    shadow(g, 0.05, -0.9, w, 0.9);
    box(g, 0.12, -0.9, w - 0.24, 0.5, shade(c, -0.06), 0.08);
    for (let i = 0; i < n; i++) box(g, 0.15 + i * cw, -0.86, cw - 0.03, 0.42, shade(c, 0.04), 0.07);
    box(g, 0.08, -seat - 0.04, w - 0.16, 0.2, c, 0.05);
    g.strokeStyle = shade(c, -0.15); g.lineWidth = 0.012;
    for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(0.15 + i * cw, -seat - 0.03); g.lineTo(0.15 + i * cw, -seat + 0.13); g.stroke(); }
    box(g, 0.06, -seat + 0.14, w - 0.12, seat - 0.2, shade(c, -0.12), 0.03);
    box(g, 0, -0.66, 0.16, 0.6, shade(c, -0.04), 0.07);
    box(g, w - 0.16, -0.66, 0.16, 0.6, shade(c, -0.04), 0.07);
    line(g, 0.1, -0.06, 0.1, 0, WD.dark, 0.03); line(g, w - 0.1, -0.06, w - 0.1, 0, WD.dark, 0.03);
    if (o.throw !== false) box(g, w * 0.56, -0.88, w * 0.2, 0.58, rgba(o.throwColor || '#e9dcc6', 0.9), 0.04);
    g.save(); g.translate(0.34, -seat - 0.16); g.rotate(-0.25); box(g, -0.13, -0.12, 0.26, 0.24, o.cushion || '#e3b04a', 0.06); g.restore();
    if (w > 1.7) { g.save(); g.translate(w - 0.36, -seat - 0.14); g.rotate(0.2); box(g, -0.12, -0.11, 0.24, 0.22, o.cushion2 || '#c8784a', 0.06); g.restore(); }
  }
  function armchair(g, w, o) {
    const c = o.color || '#b5674f';
    floorShadow(g, 0, w);
    box(g, 0.1, -0.95, w - 0.2, 0.55, shade(c, -0.06), 0.1);
    box(g, 0.06, -SEAT_H - 0.02, w - 0.12, 0.2, c, 0.05);
    box(g, 0.04, -SEAT_H + 0.16, w - 0.08, SEAT_H - 0.24, shade(c, -0.12), 0.03);
    box(g, 0, -0.64, 0.14, 0.56, shade(c, -0.04), 0.06); box(g, w - 0.14, -0.64, 0.14, 0.56, shade(c, -0.04), 0.06);
    line(g, 0.1, -0.08, 0.08, 0, WD.dark, 0.03); line(g, w - 0.1, -0.08, w - 0.08, 0, WD.dark, 0.03);
  }

  // ---------- tables and chairs ----------
  // a wooden chair in profile at cx (the seat's middle), the sitter looking `facing`
  function woodChair(g, cx, facing, col) {
    const seat = -SEAT_H, back = cx - facing * 0.2;
    shadow(g, cx - 0.22, seat, 0.44, SEAT_H);
    line(g, back, seat - 0.48, back, 0, shade(col, -0.25), 0.04);
    line(g, cx + facing * 0.18, seat, cx + facing * 0.18, 0, shade(col, -0.25), 0.04);
    line(g, back + facing * 0.02, -0.12, cx + facing * 0.17, -0.12, shade(col, -0.25), 0.02);
    box(g, Math.min(back, cx + facing * 0.2) - 0.01, seat - 0.03, 0.42, 0.05, col, 0.015);
    box(g, back - 0.03, seat - 0.46, 0.06, 0.3, col, 0.02);
  }
  function highchair(g, cx) {
    const c = '#f2efe8';
    line(g, cx - 0.2, 0, cx - 0.12, -0.75, '#d6d0c4', 0.03); line(g, cx + 0.2, 0, cx + 0.12, -0.75, '#d6d0c4', 0.03);
    box(g, cx - 0.17, -0.82, 0.34, 0.06, c, 0.02);
    box(g, cx - 0.16, -1.12, 0.06, 0.32, c, 0.03);
    box(g, cx - 0.12, -0.96, 0.34, 0.04, '#a9cbe0', 0.015);
  }
  // the dining table: chairs at its ends facing it (the 'eat' spots are their seats: x - 0.12 and x + w + 0.12)
  function table(g, w, o) {
    const top = -0.74, wood = o.wood || WD.light, ch = o.chairs || 'both', cc = o.chairColor || WD.mid;
    if (o.highchair === 'left') highchair(g, -0.2); else if (ch === 'both' || ch === 'left') woodChair(g, -0.12, 1, cc);
    if (o.highchair === 'right') highchair(g, w + 0.2); else if (ch === 'both' || ch === 'right') woodChair(g, w + 0.12, -1, cc);
    shadow(g, 0, top, w, 0.74);
    box(g, 0, top, w, 0.05, wood, 0.01);
    g.fillStyle = shade(wood, -0.3); g.fillRect(0, top + 0.045, w, 0.012);
    line(g, 0.1, top + 0.05, 0.1, 0, shade(wood, -0.35), 0.04);
    line(g, w - 0.1, top + 0.05, w - 0.1, 0, shade(wood, -0.35), 0.04);
    if (o.set !== false) {
      for (const [dx, c] of [[-0.07, '#e3a33a'], [0.02, '#c84f43'], [0.09, '#9cc77a']]) dot(g, w / 2 + dx, top - 0.06, 0.045, c);
      g.fillStyle = '#e8dcc6'; g.beginPath(); g.ellipse(w / 2, top - 0.02, 0.16, 0.06, 0, 0, PI); g.fill();
      box(g, 0.12, top - 0.02, 0.2, 0.02, '#f4eee2', 0.008);
      box(g, w - 0.32, top - 0.02, 0.2, 0.02, '#f4eee2', 0.008);
    }
  }

  // ---------- kitchens ----------
  const KITCHEN = {
    kitchenette: { base: '#eef0f0', top: '#b9a68e', upper: '#eef0f0', tile: '#f4f1ea', handle: MT.mid, fridge: '#e9ecee' },
    basic:       { base: '#f2efe8', top: '#7d756a', upper: '#f2efe8', tile: '#f6f3ec', handle: MT.mid, fridge: '#e9ecee' },
    modern:      { base: '#4f5866', top: '#d8cfc0', upper: '#f1eee8', tile: '#e4dfd6', handle: '#c9b48a', fridge: '#d6d9dc' },
    future:      { base: '#8fa58f', top: '#ece6da', upper: '#e9e6dd', tile: '#e0e6dc', handle: '#e8e2d6', fridge: '#e7e4dc' },
    old:         { base: '#c9a46a', top: '#e9dcc0', upper: '#d6b682', tile: '#e8e0c8', handle: '#6e4a31', fridge: '#f1eee4' }
  };
  // a kitchen run along the back wall: the fridge (tall on the left; the kitchenette's small one on the right), the
  // counter with the stove and the sink, the cupboards over it; the people's 'cook' spot is at x + 0.95 (the stove)
  function kitchen(g, w, o) {
    const k = KITCHEN[o.style] || KITCHEN.basic, r = rng(o, 'kitchen');
    const ctop = -0.9, small = o.style === 'kitchenette';
    const fw = small ? 0.55 : 0.64, fh = small ? 0.86 : 1.82;
    const cx = small ? 0 : fw + 0.04, cw = w - cx - (small ? fw + 0.02 : 0);
    // the tiles and the upper cupboards
    g.fillStyle = k.tile; g.fillRect(cx, ctop - 0.56, cw, 0.56);
    const tl = shade(k.tile, -0.08);
    for (let i = 0; i <= 4; i++) line(g, cx, ctop - 0.56 + i * 0.14, cx + cw, ctop - 0.56 + i * 0.14, tl, 0.008);
    for (let x = cx; x <= cx + cw + 0.001; x += 0.15) line(g, x, ctop - 0.56, x, ctop, tl, 0.008);
    const un = Math.max(1, Math.round(cw / 0.55)), uw = cw / un;
    shadow(g, cx + 0.03, ctop - 1.2, cw, 0.6);
    for (let i = 0; i < un; i++) {
      if (o.style === 'future' && i === un - 1) { box(g, cx + i * uw + 0.02, ctop - 0.95, uw - 0.04, 0.03, WD.light, 0.01); potPlant(g, cx + i * uw + uw / 2, ctop - 0.95, 0.8, r); continue; }
      box(g, cx + i * uw + 0.01, ctop - 1.2, uw - 0.02, 0.6, k.upper, 0.015);
      box(g, cx + i * uw + (i % 2 ? 0.05 : uw - 0.11), ctop - 0.72, 0.06, 0.02, k.handle, 0.008);
    }
    // the base cupboards and the counter
    shadow(g, cx + 0.03, ctop, cw, 0.9);
    box(g, cx, ctop + 0.04, cw, 0.86, k.base, 0.01);
    const bn = Math.max(1, Math.round(cw / 0.5)), bw = cw / bn;
    for (let i = 0; i < bn; i++) {
      g.strokeStyle = shade(k.base, -0.14); g.lineWidth = 0.01;
      rrect(g, cx + i * bw + 0.03, ctop + 0.1, bw - 0.06, 0.72, 0.01); g.stroke();
      box(g, cx + i * bw + bw / 2 - 0.05, ctop + 0.16, 0.1, 0.02, k.handle, 0.008);
    }
    box(g, cx - 0.02, ctop - 0.02, cw + 0.04, 0.06, k.top, 0.01);
    // the stove: a dark top, a pot on it, the oven's door in the base; the hood over it
    const sx = cx + Math.min(0.1, cw * 0.05);
    box(g, sx, ctop - 0.035, 0.5, 0.02, '#2b2e35', 0.005);
    box(g, sx + 0.06, ctop - 0.2, 0.3, 0.17, '#9aa2a8', 0.02);
    box(g, sx + 0.04, ctop - 0.22, 0.34, 0.03, '#7d848c', 0.01);
    line(g, sx + 0.36, ctop - 0.16, sx + 0.49, ctop - 0.16, '#3e4450', 0.025);
    if (!small) {
      box(g, sx + 0.02, ctop + 0.12, 0.46, 0.42, shade(k.base, -0.1), 0.02); box(g, sx + 0.07, ctop + 0.2, 0.36, 0.22, '#2b2e35', 0.02); box(g, sx + 0.1, ctop + 0.14, 0.3, 0.025, k.handle, 0.01);
      if (o.style !== 'old') {
        box(g, sx + 0.1, ctop - 1.22, 0.3, 0.42, shade(k.upper, -0.05), 0.02);
        g.beginPath(); g.moveTo(sx - 0.02, ctop - 0.72); g.lineTo(sx + 0.52, ctop - 0.72); g.lineTo(sx + 0.42, ctop - 0.82); g.lineTo(sx + 0.08, ctop - 0.82); g.closePath(); g.fillStyle = shade(k.upper, -0.12); g.fill();
      }
    }
    // the sink and the tap; a dishwasher's front beside the stove
    const kx = Math.min(cx + cw - 0.45, sx + 0.8);
    box(g, kx, ctop - 0.02, 0.36, 0.02, '#b9bec6', 0.005);
    line(g, kx + 0.3, ctop - 0.02, kx + 0.3, ctop - 0.28, MT.mid, 0.02);
    line(g, kx + 0.3, ctop - 0.28, kx + 0.18, ctop - 0.24, MT.mid, 0.02);
    if (!small && cw > 1.6 && o.style !== 'old') { const dx = kx - 0.04; box(g, dx, ctop + 0.08, 0.48, 0.78, shade(k.base, 0.05), 0.01); box(g, dx + 0.05, ctop + 0.12, 0.38, 0.03, k.handle, 0.01); dot(g, dx + 0.42, ctop + 0.2, 0.012, '#7ee0a8'); }
    // the coffee machine (or a kettle) and a mug at the counter's far end
    if (cw > 1.3) {
      const ex = cx + cw - 0.3;
      if (o.coffee || o.style === 'modern' || o.style === 'future') {
        box(g, ex, ctop - 0.34, 0.22, 0.32, o.style === 'future' ? '#e9e6dd' : '#2b2e35', 0.03);
        box(g, ex + 0.04, ctop - 0.12, 0.1, 0.1, '#f2c28a', 0.01);
      } else {
        box(g, ex + 0.02, ctop - 0.24, 0.16, 0.22, '#d5d9de', 0.05);
        box(g, ex + 0.04, ctop - 0.27, 0.12, 0.03, '#4b5058', 0.01);
      }
      mug(g, ex - 0.1, ctop - 0.02, '#c25b4b');
    }
    // the old kitchen: a calendar on the tiles; the others: a rail with utensils
    if (o.style === 'old') { box(g, cx + cw - 0.32, ctop - 0.52, 0.18, 0.24, '#fbf8f2', 0.004); g.fillStyle = '#c84f43'; g.fillRect(cx + cw - 0.32, ctop - 0.52, 0.18, 0.05); }
    else if (!small) { line(g, kx - 0.4, ctop - 0.4, kx + 0.36, ctop - 0.4, MT.mid, 0.012); for (let i = 0; i < 4; i++) line(g, kx - 0.32 + i * 0.12, ctop - 0.4, kx - 0.32 + i * 0.12, ctop - 0.26, MT.dark, 0.012); }
    // the fridge
    const fx = small ? w - fw : 0;
    shadow(g, fx + 0.03, -fh + 0.02, fw, fh);
    box(g, fx, -fh, fw, fh, k.fridge, 0.04);
    if (!small) {
      line(g, fx + 0.02, -fh + 0.62, fx + fw - 0.02, -fh + 0.62, shade(k.fridge, -0.12), 0.012);
      line(g, fx + fw - 0.08, -fh + 0.26, fx + fw - 0.08, -fh + 0.46, '#9aa2a8', 0.02);
      line(g, fx + fw - 0.08, -fh + 0.72, fx + fw - 0.08, -fh + 0.98, '#9aa2a8', 0.02);
      box(g, fx + 0.1, -fh + 0.74, 0.2, 0.16, '#fff3a8', 0.006);
      dot(g, fx + 0.2, -fh + 0.75, 0.014, '#c84f43');
      if (o.drawing) { box(g, fx + 0.12, -fh + 1.0, 0.28, 0.22, '#fbf8f2', 0.004); dot(g, fx + 0.2, -fh + 1.08, 0.04, '#f2c84a'); line(g, fx + 0.16, -fh + 1.17, fx + 0.36, -fh + 1.15, '#6b9a7a', 0.02); line(g, fx + 0.3, -fh + 1.16, fx + 0.3, -fh + 1.06, '#8a6040', 0.016); dot(g, fx + 0.3, -fh + 1.05, 0.035, '#6b9a7a'); }
    } else {
      line(g, fx + 0.04, -fh + 0.3, fx + fw - 0.04, -fh + 0.3, shade(k.fridge, -0.12), 0.012);
      box(g, fx + fw - 0.1, -fh + 0.36, 0.02, 0.14, '#9aa2a8', 0.008);
      box(g, fx + 0.04, -fh - 0.3, fw - 0.08, 0.3, '#d8dadc', 0.02); box(g, fx + 0.08, -fh - 0.25, fw * 0.5, 0.2, '#3a3e46', 0.01);
    }
  }

  // ---------- storage ----------
  function wardrobe(g, w, o) {
    const h = o.h || 2.0, c = o.color || '#e6dccb';
    shadow(g, 0.04, -h + 0.02, w, h);
    box(g, 0, -h, w, h - 0.08, c, 0.015);
    box(g, 0.02, -0.1, w - 0.04, 0.1, shade(c, -0.25), 0.01);
    line(g, w / 2, -h + 0.04, w / 2, -0.14, shade(c, -0.15), 0.01);
    box(g, w / 2 - 0.06, -h * 0.55, 0.02, 0.2, MT.mid, 0.008); box(g, w / 2 + 0.04, -h * 0.55, 0.02, 0.2, MT.mid, 0.008);
    if (o.suitcase !== false) { box(g, 0.1, -h - 0.22, w * 0.6, 0.22, '#5f7fa8', 0.03); box(g, 0.1 + w * 0.25, -h - 0.27, w * 0.1, 0.05, '#3e4450', 0.01); }
  }
  function dresser(g, w, o) {
    const c = o.color || WD.light, h = 0.82;
    shadow(g, 0.04, -h + 0.02, w, h);
    box(g, 0, -h, w, h - 0.06, c, 0.015);
    for (let i = 0; i < 3; i++) { g.strokeStyle = shade(c, -0.2); g.lineWidth = 0.01; rrect(g, 0.04, -h + 0.05 + i * 0.24, w - 0.08, 0.2, 0.01); g.stroke(); box(g, w / 2 - 0.06, -h + 0.14 + i * 0.24, 0.12, 0.02, shade(c, -0.4), 0.008); }
    line(g, 0.06, -0.06, 0.06, 0, shade(c, -0.4), 0.03); line(g, w - 0.06, -0.06, w - 0.06, 0, shade(c, -0.4), 0.03);
    if (o.top !== false) { const r = rng(o, 'dresser'); potPlant(g, w * 0.22, -h, 0.8, r); box(g, w * 0.55, -h - 0.22, 0.18, 0.22, WD.dark, 0.01); box(g, w * 0.57, -h - 0.2, 0.14, 0.18, '#cfe0f0', 0.004); }
  }
  function nightstand(g, w, o) {
    const c = o.color || WD.mid;
    shadow(g, 0.03, -0.52, w, 0.52);
    box(g, 0, -0.5, w, 0.46, c, 0.015);
    box(g, 0.04, -0.44, w - 0.08, 0.16, shade(c, 0.08), 0.01); box(g, w / 2 - 0.04, -0.37, 0.08, 0.02, shade(c, -0.4), 0.008);
    line(g, 0.05, -0.05, 0.05, 0, shade(c, -0.4), 0.02); line(g, w - 0.05, -0.05, w - 0.05, 0, shade(c, -0.4), 0.02);
    box(g, w / 2 - 0.04, -0.6, 0.08, 0.1, '#d8cfc0', 0.02);
    g.beginPath(); g.moveTo(w / 2 - 0.12, -0.6); g.lineTo(w / 2 + 0.12, -0.6); g.lineTo(w / 2 + 0.08, -0.78); g.lineTo(w / 2 - 0.08, -0.78); g.closePath(); g.fillStyle = o.shade || '#f0dcb0'; g.fill();
    box(g, 0.02, -0.53, w * 0.36, 0.03, '#4f7a9a', 0.006);
  }
  function bookshelf(g, w, o) {
    const h = o.h || 1.9, c = o.color || WD.light, r = rng(o, 'bookshelf');
    const n = Math.max(3, Math.round(h / 0.38));
    shadow(g, 0.04, -h + 0.02, w, h);
    box(g, 0, -h, w, h, shade(c, -0.12), 0.012);
    box(g, 0.03, -h + 0.03, w - 0.06, h - 0.06, shade(c, -0.3), 0.008);
    for (let i = 0; i < n; i++) {
      const y = -h + (i + 1) * (h / n);
      box(g, 0.02, y - 0.03, w - 0.04, 0.03, c, 0.005);
      if (i === n - 1) continue;
      let x = 0.06;
      if (r.chance(0.35)) { potPlant(g, x + 0.1, y - 0.03, 0.7, r); x += 0.22; }
      x = books(g, x, y - 0.03, r.int(3, Math.max(3, Math.floor((w - x - 0.12) / 0.05))), r, Math.min(0.3, h / n - 0.06));
      if (x < w - 0.2 && r.chance(0.5)) box(g, x + 0.02, y - 0.13, 0.12, 0.1, ['#c9a46a', '#a9cbe0', '#e8b7b0'][r.int(0, 2)], 0.01);
    }
  }

  // ---------- the TV by era: a 2010 one with a thick bezel on a foot, a slim one, a 2030s frame on the wall ----------
  function tv(g, w, o) {
    const year = o.year || 2016, r = rng(o, 'tv');
    const sh = 0.45, c = o.color || (year < 2020 ? '#f2efe8' : year < 2030 ? WD.mid : '#e9e6dd');
    shadow(g, 0.04, -sh, w, sh);
    box(g, 0, -sh, w, sh - 0.06, c, 0.015);
    for (let i = 0; i < 3; i++) { g.strokeStyle = shade(c, -0.18); g.lineWidth = 0.01; rrect(g, 0.04 + i * (w - 0.08) / 3, -sh + 0.05, (w - 0.08) / 3 - 0.03, sh - 0.17, 0.01); g.stroke(); }
    line(g, 0.06, -0.06, 0.06, 0, shade(c, -0.4), 0.025); line(g, w - 0.06, -0.06, w - 0.06, 0, shade(c, -0.4), 0.025);
    const sw = year < 2014 ? Math.min(w * 0.6, 0.8) : year < 2030 ? Math.min(w * 0.8, 1.25) : Math.min(w * 0.95, 1.5);
    const shH = sw * 0.57, sx = (w - sw) / 2;
    const bez = year < 2014 ? 0.04 : year < 2030 ? 0.015 : 0.03;
    const sy = year < 2030 ? -sh - 0.08 - shH : -sh - 0.32 - shH;
    if (year < 2030) { box(g, w / 2 - 0.04, -sh - 0.09, 0.08, 0.09, '#2b2e35', 0.01); box(g, w / 2 - 0.16, -sh - 0.02, 0.32, 0.02, '#2b2e35', 0.008); }
    shadow(g, sx + 0.02, sy + 0.02, sw, shH);
    box(g, sx, sy, sw, shH, year < 2030 ? '#202228' : '#d8d2c6', 0.012);
    if (year >= 2030 && !o.lit) {
      // the frame TV shows a painting when it is "off"
      box(g, sx + bez, sy + bez, sw - 2 * bez, shH - 2 * bez, '#9fc3d8', 0.004);
      g.fillStyle = '#c3dbb0'; g.beginPath(); g.moveTo(sx + bez, sy + shH * 0.7); g.quadraticCurveTo(sx + sw * 0.4, sy + shH * 0.45, sx + sw - bez, sy + shH * 0.62); g.lineTo(sx + sw - bez, sy + shH - bez); g.lineTo(sx + bez, sy + shH - bez); g.closePath(); g.fill();
      dot(g, sx + sw * 0.7, sy + shH * 0.3, shH * 0.1, '#f3d9a0');
    } else {
      box(g, sx + bez, sy + bez, sw - 2 * bez, shH - 2 * bez, o.lit ? '#5f7fa8' : '#262a33', 0.006);
      if (!o.lit) { g.fillStyle = 'rgba(255, 255, 255, 0.06)'; g.beginPath(); g.moveTo(sx + sw * 0.1, sy + bez); g.lineTo(sx + sw * 0.35, sy + bez); g.lineTo(sx + sw * 0.15, sy + shH - bez); g.lineTo(sx + bez, sy + shH - bez); g.closePath(); g.fill(); }
    }
    // a console (2014–2029), a speaker (2020+), a plant
    if (year >= 2014 && year < 2030) box(g, 0.1, -sh - 0.05, 0.28, 0.05, '#2b2e35', 0.01);
    if (year >= 2020) box(g, w - 0.34, -sh - 0.2, 0.1, 0.2, '#3a3e46', 0.04);
    potPlant(g, w - 0.12, -sh, 0.6, r);
  }

  // ---------- plants, lamps, rugs, small things ----------
  function plantFloor(g, w, o) {
    const r = rng(o, 'plant-floor'), h = o.h || 1.2, cx = w / 2, pot = o.pot || '#d9cdb8';
    for (let i = 0; i < 9; i++) {
      const a = -PI / 2 + (i - 4) * 0.22 + r.range(-0.08, 0.08), len = (h - 0.4) * r.range(0.55, 1);
      const ex = cx + Math.cos(a) * len * 0.5, ey = -0.38 + Math.sin(a) * len;
      line(g, cx, -0.38, ex, ey + 0.08, '#5a7d4c', 0.014);
      g.save(); g.translate(ex, ey); g.rotate(a + PI / 2 + r.range(-0.4, 0.4));
      g.beginPath(); g.ellipse(0, 0, 0.09, 0.16, 0, 0, TAU); g.fillStyle = i % 2 ? '#5f9a58' : '#6fae64'; g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, 0.25)'; g.lineWidth = 0.008; g.beginPath(); g.moveTo(0, -0.14); g.lineTo(0, 0.14); g.stroke();
      g.restore();
    }
    box(g, cx - 0.16, -0.36, 0.32, 0.36, pot, 0.05);
    box(g, cx - 0.18, -0.38, 0.36, 0.05, shade(pot, -0.1), 0.02);
  }
  function floorLamp(g, w, o) {
    const cx = w / 2;
    box(g, cx - 0.14, -0.03, 0.28, 0.03, '#3e4450', 0.012);
    line(g, cx, -0.03, cx, -1.42, '#3e4450', 0.022);
    g.beginPath(); g.moveTo(cx - 0.12, -1.62); g.lineTo(cx + 0.12, -1.62); g.lineTo(cx + 0.2, -1.38); g.lineTo(cx - 0.2, -1.38); g.closePath(); g.fillStyle = o.shade || '#f0dcb0'; g.fill();
  }
  function catBed(g, w, o) {
    const c = o.color || '#8a72a8';
    g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, -0.09, w / 2, 0.1, 0, 0, TAU); g.fill();
    g.fillStyle = shade(c, 0.45); g.beginPath(); g.ellipse(w / 2, -0.13, w / 2 - 0.06, 0.05, 0, 0, TAU); g.fill();
    g.fillStyle = shade(c, -0.12); g.beginPath(); g.ellipse(w / 2, -0.04, w / 2 - 0.02, 0.05, 0, 0, PI); g.fill();
  }
  // a rug lies on the floor band in front (y > 0: the doll's house's floor seen a little from above)
  function rug(g, w, o) {
    const c = o.color || FB.rug;
    g.fillStyle = c; rrect(g, 0, 0.06, w, 0.2, 0.06); g.fill();
    g.strokeStyle = shade(c, 0.25); g.lineWidth = 0.014; rrect(g, 0.06, 0.1, w - 0.12, 0.12, 0.04); g.stroke();
    g.strokeStyle = shade(c, 0.4); g.lineWidth = 0.01;
    for (let x = 0.04; x < w; x += 0.06) { g.beginPath(); g.moveTo(x, 0.26); g.lineTo(x, 0.29); g.stroke(); }
  }
  function playMat(g, w, o) {
    const cols = ['#e8b7b0', '#a9cbe0', '#c3dbb0', '#f2d58a'];
    const n = Math.max(2, Math.round(w / 0.3)), tw = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = cols[(i + j * 2) % 4]; g.fillRect(i * tw, 0.05 + j * 0.1, tw, 0.1); }
    const r = rng(o, 'mat');
    for (let i = 0; i < 4; i++) box(g, r.range(0.05, w - 0.15), 0.02 - (i % 2) * 0.08, 0.08, 0.08, ['#c84f43', '#4f7a9a', '#e3b04a', '#6b9a7a'][i], 0.01);
  }
  function toyBox(g, w, o) {
    const c = o.color || '#e3b04a';
    shadow(g, 0.03, -0.42, w, 0.42);
    box(g, 0, -0.4, w, 0.4, c, 0.03);
    box(g, -0.02, -0.44, w + 0.04, 0.06, shade(c, -0.15), 0.02);
    dot(g, w * 0.3, -0.2, 0.05, '#ffffff'); dot(g, w * 0.7, -0.22, 0.04, '#c84f43');
    dot(g, w + 0.14, -0.1, 0.1, '#5f7fa8'); line(g, w + 0.05, -0.1, w + 0.23, -0.1, '#f3f0ea', 0.02);
  }
  function kidsDesk(g, w, o) {
    const c = o.color || '#f2efe8', top = -0.64, r = rng(o, 'kids-desk');
    shadow(g, 0.04, top, w, -top);
    box(g, 0.03, top + 0.04, 0.05, -top - 0.04, '#9fb6da', 0.01);
    box(g, w - 0.08, top + 0.04, 0.05, -top - 0.04, '#9fb6da', 0.01);
    box(g, -0.02, top - 0.02, w + 0.04, 0.05, c, 0.012);
    box(g, w - 0.2, top - 0.02, 0.1, 0.02, '#e5704f', 0.01); line(g, w - 0.15, top - 0.02, w - 0.2, top - 0.32, '#e5704f', 0.016);
    g.beginPath(); g.moveTo(w - 0.28, top - 0.36); g.lineTo(w - 0.14, top - 0.33); g.lineTo(w - 0.18, top - 0.25); g.closePath(); g.fillStyle = '#e5704f'; g.fill();
    books(g, w * 0.42, top - 0.02, 3, r, 0.18);
    box(g, 0.08, top - 0.1, 0.06, 0.08, '#4f7a9a', 0.01);
    if (o.board !== false) {
      box(g, 0.05, top - 0.98, w * 0.62, 0.45, '#c9a46a', 0.01);
      box(g, 0.1, top - 0.93, 0.16, 0.12, '#fbf8f2', 0.003); box(g, 0.3, top - 0.89, 0.14, 0.16, '#cfe0f0', 0.003); box(g, 0.15, top - 0.75, 0.2, 0.12, '#f2d58a', 0.003);
    }
    if (o.chair !== false) smallChair(g, 0.22, 1, o.chairColor || '#9fb6da');
  }
  function smallChair(g, cx, facing, col) {
    const seat = -0.4, back = cx - facing * 0.15;
    line(g, back, seat - 0.34, back, 0, shade(col, -0.25), 0.03);
    line(g, cx + facing * 0.14, seat, cx + facing * 0.14, 0, shade(col, -0.25), 0.03);
    box(g, Math.min(back, cx + facing * 0.15) - 0.01, seat - 0.03, 0.32, 0.04, col, 0.012);
    box(g, back - 0.025, seat - 0.32, 0.05, 0.22, col, 0.015);
  }
  function washer(g, w) {
    shadow(g, 0.03, -0.85, w, 0.85);
    box(g, 0, -0.85, w, 0.85, '#f1f2f2', 0.03);
    box(g, 0.04, -0.8, w - 0.08, 0.1, '#e1e3e4', 0.01);
    dot(g, w / 2, -0.4, 0.2, '#d1d5d8'); dot(g, w / 2, -0.4, 0.15, '#9fb2c0'); dot(g, w / 2 - 0.05, -0.45, 0.04, 'rgba(255, 255, 255, 0.5)');
  }
  function coatRack(g, w, o) {
    box(g, 0, -1.75, w, 0.05, WD.mid, 0.01);
    const coats = o.coats || [['#7a5a46', 0.32], ['#5f7fa8', 0.26], ['#c25b4b', 0.22]];
    coats.forEach(([c, h], i) => {
      const cx = 0.12 + i * (w - 0.24) / Math.max(1, coats.length - 1);
      box(g, cx - 0.01, -1.72, 0.02, 0.05, MT.dark, 0.005);
      g.fillStyle = c; g.beginPath(); g.moveTo(cx - 0.05, -1.68); g.lineTo(cx + 0.05, -1.68); g.lineTo(cx + 0.09, -1.68 + h * 2); g.lineTo(cx - 0.09, -1.68 + h * 2); g.closePath(); g.fill();
    });
    box(g, 0.05, -0.16, 0.12, 0.16, '#3a2f2a', 0.03); box(g, 0.2, -0.16, 0.12, 0.16, '#3a2f2a', 0.03);
    box(g, w - 0.3, -0.1, 0.22, 0.1, '#e9e4da', 0.04);
  }

  // ---------- stairs and doors ----------
  // stairs rising from (0, 0) to (w, -h) when facing 1 (up to the right), the mirror for -1; a handrail
  function stairs(g, w, o) {
    const h = o.h || 2.94, n = Math.max(8, Math.round(h / 0.18)), up = (o.facing || 1) > 0;
    const c = o.color || WD.mid, sx = (i) => (up ? i * w / n : w - (i + 1) * w / n);
    g.beginPath();
    if (up) { g.moveTo(0, 0); g.lineTo(w, -h); g.lineTo(w, -h + 0.3); g.lineTo(0.35, 0); }
    else { g.moveTo(w, 0); g.lineTo(0, -h); g.lineTo(0, -h + 0.3); g.lineTo(w - 0.35, 0); }
    g.closePath(); g.fillStyle = shade(c, -0.22); g.fill();
    for (let i = 0; i < n; i++) {
      const y = -(i + 1) * h / n;
      box(g, sx(i), y + 0.05, w / n, h / n - 0.02, shade(c, -0.1), 0.004);
      box(g, sx(i) - 0.01, y, w / n + 0.03, 0.05, c, 0.008);
    }
    const rx0 = up ? 0.05 : w - 0.05, rx1 = up ? w - 0.05 : 0.05;
    line(g, rx0, -0.9, rx1, -h - 0.9 + h / n, '#3e4450', 0.03);
    for (let i = 0; i <= 4; i++) { const k = i / 4, x = rx0 + (rx1 - rx0) * k, y = -(h - h / n) * k; line(g, x, y - 0.02, x, y - 0.9, '#3e4450', 0.016); }
  }
  // a door in the back wall: panels, a handle; open (-1 | 1): the dark doorway and the leaf against the wall
  function door(g, w, o) {
    const h = 2.05, c = o.color || '#e8e2d6';
    shadow(g, -0.02, -h - 0.02, w + 0.08, h + 0.02);
    box(g, -0.06, -h - 0.06, w + 0.12, h + 0.06, '#f3efe8', 0.01);
    if (o.open) {
      box(g, 0, -h, w, h, '#4e423e', 0.01);
      g.fillStyle = 'rgba(255, 230, 180, 0.10)'; g.fillRect(0, -h, w * 0.6, h);
      box(g, o.open < 0 ? 0 : w - 0.14, -h, 0.14, h, c, 0.01);
      return;
    }
    box(g, 0, -h, w, h, c, 0.01);
    g.strokeStyle = shade(c, -0.14); g.lineWidth = 0.014;
    rrect(g, 0.09, -h + 0.12, w - 0.18, 0.72, 0.02); g.stroke();
    rrect(g, 0.09, -h + 1.0, w - 0.18, 0.86, 0.02); g.stroke();
    box(g, w - 0.12, -h + 1.02, 0.07, 0.025, '#c9b48a', 0.01);
    if (o.sign) box(g, w / 2 - 0.12, -h + 0.4, 0.24, 0.1, o.sign, 0.01);
    if (o.peephole) { dot(g, w / 2, -h + 0.5, 0.018, '#8e949c'); box(g, w / 2 - 0.12, -h + 1.55, 0.24, 0.05, '#c9b48a', 0.01); }
  }

  // ---------- the workshop and the car ----------
  function workbench(g, w, o) {
    const top = -0.9, c = o.color || WD.mid;
    // the pegboard with its tools
    box(g, 0.05, -2.0, w - 0.1, 0.85, '#d9c39a', 0.01);
    g.fillStyle = shade('#d9c39a', -0.18);
    for (let x = 0.12; x < w - 0.1; x += 0.08) for (let y = -1.95; y < -1.2; y += 0.08) { g.beginPath(); g.arc(x, y, 0.008, 0, TAU); g.fill(); }
    line(g, 0.25, -1.85, 0.25, -1.5, '#c84f43', 0.03); box(g, 0.2, -1.88, 0.1, 0.06, '#3e4450', 0.01);
    line(g, 0.45, -1.88, 0.45, -1.55, MT.mid, 0.016); line(g, 0.55, -1.88, 0.55, -1.6, '#e3b04a', 0.02);
    g.strokeStyle = MT.mid; g.lineWidth = 0.02; g.beginPath(); g.arc(0.8, -1.7, 0.1, 0, TAU); g.stroke();
    box(g, w - 0.5, -1.9, 0.35, 0.22, '#5f7fa8', 0.02);
    // the bench: a thick top, legs, a shelf with boxes; an open PC case being built, a vise
    shadow(g, 0.04, top, w, -top);
    box(g, 0, top - 0.02, w, 0.08, c, 0.012);
    box(g, 0.05, top + 0.06, 0.07, -top - 0.06, shade(c, -0.25), 0.01); box(g, w - 0.12, top + 0.06, 0.07, -top - 0.06, shade(c, -0.25), 0.01);
    box(g, 0.05, -0.3, w - 0.1, 0.04, shade(c, -0.1), 0.01);
    for (let i = 0; i < 3; i++) box(g, 0.15 + i * (w - 0.3) / 3, -0.48, (w - 0.3) / 3 - 0.06, 0.18, ['#c9a46a', '#8e949c', '#6b8f6a'][i], 0.01);
    if (o.project !== false) {
      box(g, w * 0.35, top - 0.44, 0.24, 0.42, '#2c2f36', 0.012); box(g, w * 0.35 + 0.03, top - 0.4, 0.18, 0.3, '#3d4450', 0.008);
      box(g, w * 0.35 + 0.05, top - 0.32, 0.12, 0.03, '#7ee0a8', 0.004);
    }
    box(g, 0.1, top - 0.12, 0.16, 0.1, '#3e4450', 0.01);
  }
  function bike(g, w, o) {
    const c = o.color || '#c84f43', R = 0.32, y = -R;
    for (const x of [R, w - R]) {
      g.strokeStyle = '#2b2e35'; g.lineWidth = 0.03; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
      g.lineWidth = 0.006; for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.stroke(); }
    }
    const bb = [w * 0.44, y], seat = [w * 0.36, y - 0.52], head = [w - R - 0.08, y - 0.5];
    g.strokeStyle = c; g.lineWidth = 0.03; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(R, y); g.lineTo(bb[0], bb[1]); g.lineTo(seat[0], seat[1]); g.lineTo(R, y); g.moveTo(bb[0], bb[1]); g.lineTo(head[0], head[1]); g.lineTo(seat[0] + 0.02, seat[1] + 0.04); g.moveTo(head[0], head[1]); g.lineTo(w - R, y); g.stroke();
    box(g, seat[0] - 0.1, seat[1] - 0.05, 0.2, 0.05, '#2b2e35', 0.02);
    line(g, head[0], head[1], head[0] - 0.05, head[1] - 0.12, '#2b2e35', 0.025); line(g, head[0] - 0.12, head[1] - 0.12, head[0] + 0.06, head[1] - 0.12, '#2b2e35', 0.025);
  }
  // a car in the garage: a 2010s hatchback, an electric car (2020s, a charger on the wall), a 2030s pod
  function car(g, w, o) {
    const year = o.year || 2025, c = o.color || (year < 2020 ? '#8a9aa8' : year < 2030 ? '#e9e6df' : '#9db29c');
    const h = year >= 2030 ? 1.3 : 1.45, wr = 0.32;
    g.fillStyle = 'rgba(30, 24, 30, 0.18)'; g.beginPath(); g.ellipse(w / 2, 0.02, w / 2, 0.05, 0, 0, TAU); g.fill();
    g.beginPath();
    g.moveTo(0, -0.3); g.lineTo(0, -0.75);
    g.quadraticCurveTo(0.05, -h + 0.05, year >= 2030 ? w * 0.3 : w * 0.45, -h);
    g.lineTo(w - 0.1, -h + 0.02);
    g.quadraticCurveTo(w, -h + 0.1, w, -0.7);
    g.lineTo(w, -0.3); g.closePath();
    g.fillStyle = c; g.fill();
    g.fillStyle = '#3e4a5a';
    g.beginPath(); g.moveTo(year >= 2030 ? w * 0.32 : w * 0.48, -h + 0.08); g.lineTo(w - 0.15, -h + 0.08); g.lineTo(w - 0.12, -0.92); g.lineTo(year >= 2030 ? w * 0.12 : w * 0.3, -0.92); g.closePath(); g.fill();
    box(g, -0.02, -0.72, 0.07, 0.16, '#d9694f', 0.02);
    if (year >= 2030) box(g, 0.02, -0.98, w - 0.08, 0.03, '#f3d9a0', 0.01);
    for (const x of [0.55, w - 0.6]) { dot(g, x, -wr, wr, '#2b2e35'); dot(g, x, -wr, wr * 0.55, '#8e949c'); }
    box(g, -0.02, -0.34, w + 0.04, 0.08, shade(c, -0.25), 0.03);
    if (year >= 2020) {
      box(g, w + 0.15, -1.45, 0.2, 0.3, '#e9e6df', 0.03); dot(g, w + 0.25, -1.36, 0.02, '#7ee0a8');
      g.strokeStyle = '#2b2e35'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(w + 0.25, -1.15); g.quadraticCurveTo(w + 0.25, -0.3, w - 0.05, -0.85); g.stroke();
    }
  }

  // ---------- the garden ----------
  function fence(g, w, o) {
    const c = o.color || '#f1ece2', h = o.h || 0.9;
    box(g, 0, -h * 0.72, w, 0.05, shade(c, -0.08), 0.01);
    box(g, 0, -h * 0.3, w, 0.05, shade(c, -0.08), 0.01);
    for (let x = 0.02; x < w - 0.05; x += 0.15) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -h + 0.06); g.lineTo(x + 0.045, -h); g.lineTo(x + 0.09, -h + 0.06); g.lineTo(x + 0.09, 0); g.closePath();
      g.fillStyle = c; g.fill();
    }
  }
  function swing(g, w, o) {
    const h = 2.0, c = o.color || WD.mid, t = o.t || 0;
    line(g, 0.05, 0, 0.3, -h, shade(c, -0.15), 0.06); line(g, 0.55, 0, 0.3, -h, c, 0.06);
    line(g, w - 0.05, 0, w - 0.3, -h, shade(c, -0.15), 0.06); line(g, w - 0.55, 0, w - 0.3, -h, c, 0.06);
    line(g, 0.25, -h, w - 0.25, -h, c, 0.07);
    // the seat on its ropes (the people's 'swing' spot sits on it: x + w / 2, 0.45 above the floor)
    const a = 0.06 * Math.sin(t * 1.6), cx = w / 2, L = h - 0.45;
    const sx = cx + Math.sin(a) * L, sy = -h + Math.cos(a) * L;
    line(g, cx - 0.2, -h, sx - 0.2, sy, '#d9c39a', 0.012); line(g, cx + 0.2, -h, sx + 0.2, sy, '#d9c39a', 0.012);
    box(g, sx - 0.24, sy - 0.02, 0.48, 0.05, '#e5704f', 0.015);
  }
  function gardenBed(g, w, o) {
    const r = rng(o, 'garden-bed'), c = o.color || WD.mid;
    box(g, 0, -0.36, w, 0.36, c, 0.01);
    for (let x = 0.2; x < w - 0.05; x += 0.4) line(g, x, -0.34, x, -0.02, shade(c, -0.2), 0.008);
    box(g, 0.02, -0.4, w - 0.04, 0.06, '#6e4a31', 0.02);
    for (let x = 0.12; x < w - 0.08; x += 0.18) {
      const h = r.range(0.14, 0.3);
      for (let i = -1; i <= 1; i++) { g.save(); g.translate(x, -0.4); g.rotate(i * 0.4); g.beginPath(); g.ellipse(0, -h / 2, 0.03, h / 2, 0, 0, TAU); g.fillStyle = i ? '#6f9e64' : '#88b276'; g.fill(); g.restore(); }
      if (r.chance(0.5)) dot(g, x + 0.04, -0.4 - h * 0.6, 0.03, r.chance(0.5) ? '#d9694f' : '#e3b04a');
    }
  }
  function bench(g, w, o) {
    const c = o.color || '#8fa58f';
    line(g, 0.12, 0, 0.12, -0.44, shade(c, -0.3), 0.04); line(g, w - 0.12, 0, w - 0.12, -0.44, shade(c, -0.3), 0.04);
    box(g, 0, -0.46, w, 0.05, c, 0.012);
    box(g, 0.04, -0.84, w - 0.08, 0.05, c, 0.012); box(g, 0.04, -0.72, w - 0.08, 0.05, c, 0.012);
    line(g, 0.12, -0.46, 0.1, -0.84, shade(c, -0.3), 0.035); line(g, w - 0.12, -0.46, w - 0.1, -0.84, shade(c, -0.3), 0.035);
  }
  function bush(g, w, o) {
    const r = rng(o, 'bush'), h = o.h || 0.7;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 9; i++) {
      const x = r.range(0.12, w - 0.12), y = -r.range(0.12, h - 0.15);
      dot(g, x, y, r.range(0.12, 0.2), pass ? (i % 2 ? '#6f9e64' : '#88b276') : '#4e7a48');
    }
    if (o.flowers) for (let i = 0; i < 7; i++) dot(g, r.range(0.1, w - 0.1), -r.range(0.15, h - 0.1), 0.03, o.flowers);
  }
  function mower(g, w) {
    g.beginPath(); g.ellipse(w / 2, -0.1, w / 2, 0.1, 0, PI, TAU); g.fillStyle = '#e9e6df'; g.fill();
    box(g, 0.02, -0.08, w - 0.04, 0.06, '#8fa58f', 0.02);
    dot(g, w * 0.7, -0.15, 0.015, '#7ee0a8');
    dot(g, 0.1, -0.03, 0.035, '#2b2e35'); dot(g, w - 0.1, -0.03, 0.035, '#2b2e35');
  }
  function grill(g, w) {
    line(g, 0.1, 0, 0.18, -0.6, '#2b2e35', 0.025); line(g, w - 0.1, 0, w - 0.18, -0.6, '#2b2e35', 0.025);
    g.beginPath(); g.arc(w / 2, -0.66, w / 2 - 0.04, 0, PI); g.fillStyle = '#2b2e35'; g.fill();
    g.beginPath(); g.arc(w / 2, -0.7, w / 2 - 0.04, PI, TAU); g.fillStyle = '#3a3e46'; g.fill();
    line(g, w / 2 - 0.06, -0.98, w / 2 + 0.06, -0.98, '#8e949c', 0.02);
  }

  // ---------- the desk's items at the room's scale (data/desk.js ids, the colours of art/pc-parts.js) ----------
  const deskKind = (id) => (/stand/.test(id) ? 'standing' : /kitchen|table/.test(id) ? 'kitchen' : /large|big|\bl-desk/.test(id) ? 'large' : 'small');
  function deskItem(g, id, w) {
    const kind = deskKind(id || 'small-desk'), top = -DESK_H;
    shadow(g, 0.04, top, w, DESK_H);
    if (kind === 'standing') {
      // a white top on two T-legs with their columns, the control buttons under the front
      const legs = '#3a3e46';
      for (const x of [0.16, w - 0.22]) { box(g, x, top + 0.03, 0.07, DESK_H - 0.06, legs, 0.01); box(g, x + 0.01, top + 0.03, 0.05, 0.3, '#4b5058', 0.008); box(g, x - 0.12, -0.04, 0.3, 0.04, legs, 0.012); }
      box(g, -0.02, top - 0.03, w + 0.04, 0.045, '#e8e2d6', 0.012);
      g.fillStyle = shade('#e8e2d6', -0.25); g.fillRect(-0.02, top + 0.01, w + 0.04, 0.01);
      box(g, w - 0.36, top + 0.02, 0.14, 0.03, '#2c2f36', 0.008); dot(g, w - 0.32, top + 0.035, 0.006, '#9aa1aa'); dot(g, w - 0.28, top + 0.035, 0.006, '#9aa1aa');
      return;
    }
    if (kind === 'kitchen') {
      box(g, -0.02, top - 0.02, w + 0.04, 0.05, WD.light, 0.01);
      line(g, 0.08, top + 0.03, 0.08, 0, WD.dark, 0.04); line(g, w - 0.08, top + 0.03, w - 0.08, 0, WD.dark, 0.04);
      return;
    }
    // the small and the large desk: legs, a drawer block at the right end (three drawers on the large one)
    const c = WD.mid, large = kind === 'large';
    box(g, 0.04, top + 0.04, 0.05, DESK_H - 0.04, '#4b5058', 0.01);
    box(g, w - 0.09, top + 0.04, 0.05, DESK_H - 0.04, '#4b5058', 0.01);
    const bx = w - 0.42, bh = large ? 0.66 : 0.42, n = large ? 3 : 2, dh = (bh - 0.04) / n;
    box(g, bx, top + 0.04, 0.36, bh, shade(c, -0.05), 0.015);
    for (let i = 0; i < n; i++) { g.strokeStyle = shade(c, -0.3); g.lineWidth = 0.01; rrect(g, bx + 0.02, top + 0.07 + i * dh, 0.32, dh - 0.03, 0.01); g.stroke(); box(g, bx + 0.14, top + 0.06 + i * dh + dh / 2 - 0.01, 0.08, 0.02, WD.edge, 0.008); }
    box(g, -0.02, top - 0.02, w + 0.04, 0.06, WD.light, 0.012);
    g.fillStyle = WD.edge; g.fillRect(-0.02, top + 0.03, w + 0.04, 0.012);
  }
  const chairTier = (id) => (/stool/.test(id) ? 0 : /top/.test(id) ? 3 : /ergo/.test(id) ? 2 : /office|chair/.test(id) ? 1 : 0);
  // a desk chair in profile at cx (the seat's middle), the sitter looking `facing`
  function deskChair(g, id, cx, facing) {
    const tier = chairTier(id || 'stool'), seat = -SEAT_H;
    if (tier === 0) {
      shadow(g, cx - 0.17, seat, 0.34, SEAT_H);
      line(g, cx - 0.13, seat, cx - 0.16, 0, '#3e4450', 0.03); line(g, cx + 0.13, seat, cx + 0.16, 0, '#3e4450', 0.03);
      line(g, cx - 0.14, -0.15, cx + 0.14, -0.15, '#3e4450', 0.02);
      box(g, cx - 0.18, seat - 0.04, 0.36, 0.06, '#c8644f', 0.03);
      return;
    }
    const steel = '#5d636d', dark = '#2c2f36';
    const seatC = tier >= 2 ? '#3a3e46' : '#4a5266', backC = tier >= 2 ? '#30333a' : '#4a5266';
    const bx = cx - facing * 0.25;
    // the five-star base in profile, its wheels, the gas lift
    line(g, cx - 0.28, -0.07, cx + 0.28, -0.07, steel, 0.03);
    for (const x of [-0.27, 0, 0.27]) dot(g, cx + x, -0.035, 0.035, dark);
    line(g, cx, -0.08, cx, seat + 0.04, '#9aa1aa', 0.04);
    // the back on its bar: taller, curved and mesh on the ergonomic ones, a headrest on the top one
    const bTop = tier >= 2 ? seat - 0.66 : seat - 0.5, bBot = seat - 0.12;
    line(g, cx - facing * 0.1, seat, bx, seat - 0.06, steel, 0.03);
    line(g, bx, seat - 0.06, bx, bBot, steel, 0.03);
    g.save(); g.translate(bx, 0); g.scale(facing, 1);
    g.beginPath();
    g.moveTo(-0.05, bBot);
    g.quadraticCurveTo(tier >= 2 ? -0.09 : -0.06, (bTop + bBot) / 2, -0.04, bTop);
    g.quadraticCurveTo(0, bTop - 0.02, 0.04, bTop + 0.02);
    g.quadraticCurveTo(tier >= 2 ? -0.02 : 0.03, (bTop + bBot) / 2 + 0.05, 0.05, bBot);
    g.closePath();
    g.fillStyle = backC; g.fill();
    if (tier >= 2) {
      g.strokeStyle = rgba('#7d848e', 0.55); g.lineWidth = 0.006;
      for (let k = 1; k < 6; k++) { const y = bTop + (bBot - bTop) * k / 6; g.beginPath(); g.moveTo(-0.05, y); g.lineTo(0.03, y); g.stroke(); }
      box(g, -0.02, bBot - 0.22, 0.07, 0.09, '#4a4f58', 0.03);
    }
    if (tier >= 3) { line(g, 0, bTop, 0.0, bTop - 0.08, steel, 0.02); box(g, -0.06, bTop - 0.19, 0.12, 0.11, backC, 0.04); }
    g.restore();
    // the seat and the armrest
    box(g, cx - 0.24, seat - 0.05, 0.48, 0.08, seatC, 0.035);
    line(g, cx - facing * 0.1, seat - 0.04, cx - facing * 0.08, seat - 0.22, dark, 0.025);
    box(g, Math.min(cx - facing * 0.2, cx + facing * 0.06), seat - 0.25, 0.26, 0.035, dark, 0.015);
  }
  // the desk lamp's look at the room's scale (art/pc-parts.js lampArt): a foot, two arms, the shade
  function deskLamp(g, x, top, dir, id) {
    // the daylight lamp: a square panel of cool light on a small foot (art/pc-parts.js lampArt)
    if (/daylight/.test(id || '')) {
      box(g, x - 0.06, top - 0.02, 0.12, 0.02, '#8e949c', 0.008);
      line(g, x, top - 0.02, x, top - 0.09, '#b9bec5', 0.02);
      box(g, x - 0.12, top - 0.33, 0.24, 0.25, '#e4e7eb', 0.02);
      box(g, x - 0.1, top - 0.31, 0.2, 0.21, '#f6fbff', 0.015);
      return;
    }
    const c = /led|bar/.test(id || '') ? '#e4e1da' : '#3f6f8a';
    box(g, x - 0.07, top - 0.025, 0.14, 0.025, c, 0.01);
    line(g, x, top - 0.02, x - dir * 0.06, top - 0.32, c, 0.018);
    line(g, x - dir * 0.06, top - 0.32, x + dir * 0.12, top - 0.42, c, 0.018);
    g.save(); g.translate(x + dir * 0.16, top - 0.42); g.rotate(dir * 0.7);
    g.beginPath(); g.moveTo(-0.05, -0.04); g.lineTo(0.05, -0.04); g.lineTo(0.08, 0.06); g.lineTo(-0.08, 0.06); g.closePath(); g.fillStyle = c; g.fill();
    g.restore();
  }
  // the extras on the wall: a shelf of books, the whiteboard, acoustic panels, a poster
  function wallShelf(g, x, y, w, r) {
    shadow(g, x + 0.02, y + 0.03, w, 0.04);
    box(g, x, y, w, 0.035, WD.light, 0.008);
    line(g, x + 0.08, y + 0.035, x + 0.12, y + 0.13, MT.mid, 0.015); line(g, x + w - 0.08, y + 0.035, x + w - 0.12, y + 0.13, MT.mid, 0.015);
    const cx = books(g, x + 0.04, y, Math.max(3, Math.floor((w - 0.25) / 0.05)), r);
    if (cx < x + w - 0.15) box(g, cx, y - 0.1, 0.12, 0.1, '#c9a46a', 0.01);
  }
  function whiteboard(g, x, y, w, h) {
    shadow(g, x + 0.02, y + 0.03, w, h);
    box(g, x, y, w, h, '#9aa1aa', 0.012);
    box(g, x + 0.025, y + 0.025, w - 0.05, h - 0.07, '#f7f6f2', 0.008);
    g.strokeStyle = '#5f7fa8'; g.lineWidth = 0.012;
    g.strokeRect(x + w * 0.12, y + h * 0.2, w * 0.22, h * 0.18); g.strokeRect(x + w * 0.56, y + h * 0.42, w * 0.26, h * 0.2);
    line(g, x + w * 0.34, y + h * 0.29, x + w * 0.56, y + h * 0.52, '#c8644f', 0.012);
    line(g, x + w * 0.15, y + h * 0.62, x + w * 0.45, y + h * 0.62, '#6b9a7a', 0.01); line(g, x + w * 0.15, y + h * 0.72, x + w * 0.38, y + h * 0.72, '#6b9a7a', 0.01);
    box(g, x + w * 0.3, y + h - 0.05, w * 0.4, 0.03, '#7d848e', 0.008);
  }
  function panels(g, x, y, w) {
    const cols = ['#6b8a96', '#7f9a8a', '#5f7088'];
    for (let i = 0; i < 5; i++) {
      const cx = x + w * (0.15 + (i % 3) * 0.35) + (i >= 3 ? w * 0.17 : 0), cy = y + (i >= 3 ? 0.27 : 0) + 0.14, rr = 0.14;
      g.fillStyle = cols[i % 3]; g.beginPath();
      for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    }
  }
  function posterSpace(g, x, y, w, h) {
    shadow(g, x + 0.02, y + 0.025, w, h);
    box(g, x, y, w, h, '#2f3a5a', 0.004);
    dot(g, x + w * 0.66, y + h * 0.32, w * 0.14, '#f3c26b');
    dot(g, x + w * 0.3, y + h * 0.6, w * 0.08, '#c8644f');
    g.fillStyle = '#e9e6df'; for (let i = 0; i < 9; i++) g.fillRect(x + w * ((i * 37) % 100) / 100, y + h * ((i * 53) % 70) / 100, 0.01, 0.01);
    g.fillStyle = '#e9dcc6'; g.fillRect(x + w * 0.15, y + h * 0.84, w * 0.7, h * 0.04);
  }
  function photoFrame(g, x, top) {
    box(g, x, top - 0.2, 0.16, 0.2, WD.dark, 0.01);
    box(g, x + 0.02, top - 0.18, 0.12, 0.16, '#cfe0f0', 0.004);
    dot(g, x + 0.055, top - 0.1, 0.022, '#e3bea3'); dot(g, x + 0.1, top - 0.095, 0.018, '#e3bea3'); dot(g, x + 0.08, top - 0.065, 0.014, '#e3bea3');
    g.fillStyle = '#6b9a7a'; g.fillRect(x + 0.02, top - 0.06, 0.12, 0.04);
  }

  // the home office (x = the desk's left edge, w = its width): the wall's extras, the floor's plants and the cat's
  // bed, the desk and the chair at o.seat (the sitter's x from the desk's left edge), the lamp, the small plants and
  // the family's photo on the desk; o.room = the wall it may use ({ x0, x1 } from the desk's left edge)
  function workplace(g, w, o) {
    const it = o.items || {}, ex = o.extras || [], r = rng(o, 'workplace');
    const seat = o.seat === undefined ? 0.18 : o.seat;
    const room = o.room || { x0: -0.5, x1: w + 0.8 };
    const has = (id) => ex.indexOf(id) >= 0, count = (id) => ex.filter((e) => e === id).length;
    const top = -DESK_H;
    // the wall: panels above the desk, the shelf, a poster, the whiteboard beside the desk (or over it); with a
    // window over the desk (o.above === false) what hangs over it goes beside it where there is room, else not at all
    const above = o.above !== false, side = room.x1 - w > 1.05, left = -room.x0 > 0.62;
    if (has('acoustic-panels') && above) panels(g, w * 0.08, top - 1.5, Math.min(0.95, w * 0.6));
    if (has('shelf-books')) {
      if (above) wallShelf(g, w * 0.32, top - (has('acoustic-panels') ? 0.64 : 0.86), Math.min(0.95, w * 0.62), r);
      else if (left) wallShelf(g, Math.max(room.x0 + 0.05, -0.9), top - 0.7, Math.min(0.85, -room.x0 - 0.1), r);
    }
    if (has('poster-space') && (above || left)) posterSpace(g, Math.max(room.x0 + 0.05, -0.62), top - 1.3, 0.46, 0.62);
    if (has('whiteboard')) {
      if (side) whiteboard(g, w + 0.12, top - 1.25, 0.9, 0.6);
      else if (above) whiteboard(g, Math.max(room.x0 + 0.05, w * 0.05), top - 1.55, Math.min(0.9, w * 0.55), 0.5);
    }
    // the floor beside the desk: the big plants, the cat's bed
    const bigs = count('plant-big');
    for (let i = 0; i < bigs; i++) { const px = Math.min(room.x1 - 0.5, w + 0.06 + i * 0.46); g.save(); g.translate(px, 0); plantFloor(g, 0.45, { seed: i + 3, h: 1.15 - i * 0.25 }); g.restore(); }
    // the desk and the chair
    deskItem(g, it.desk || 'small-desk', w);
    if (has('cat-bed')) { g.save(); g.translate(w - 0.58, 0); catBed(g, 0.5, {}); g.restore(); }
    deskChair(g, it.chair || 'stool', seat, 1);
    // on the desk: the lamp at the far end, the small plants, the family's photo, else a mug
    const lamp = it.lamp || 'ceiling-light';
    if (!/ceiling|window|bias|strip|rgb/.test(lamp)) deskLamp(g, w - 0.12, top - 0.02, -1, lamp);
    const smalls = count('plant-small');
    for (let i = 0; i < smalls; i++) potPlant(g, w - 0.38 - i * 0.16, top - 0.02, 0.85, r);
    if (has('family-photo')) photoFrame(g, w - 0.66 - smalls * 0.12, top - 0.02);
    if (!has('family-photo') && !smalls) mug(g, w - 0.42, top - 0.02, '#f2c28a');
  }

  // ---------- the registry: id → [default width, height, painter(g, w, o)] ----------
  const ITEMS = {
    bed: [1.95, 1.0, (g, w, o) => bed(g, w, o, false)],
    'double-bed': [2.05, 1.2, (g, w, o) => bed(g, w, o, true)],
    'kids-bed': [1.65, 0.85, kidsBed],
    crib: [1.25, 1.35, crib],
    sofa: [2.0, 0.9, sofa],
    'small-sofa': [1.5, 0.9, sofa],
    'big-sofa': [2.6, 0.9, sofa],
    armchair: [0.9, 0.95, armchair],
    table: [1.2, 0.8, table],
    'dining-table': [1.6, 0.8, table],
    highchair: [0.4, 1.15, (g, w) => highchair(g, w / 2)],
    kitchen: [2.6, 2.1, kitchen],
    wardrobe: [1.0, 2.2, wardrobe],
    dresser: [1.0, 1.05, dresser],
    nightstand: [0.42, 0.8, nightstand],
    bookshelf: [0.9, 1.9, bookshelf],
    tv: [1.5, 1.4, tv],
    'plant-floor': [0.5, 1.3, plantFloor],
    'floor-lamp': [0.4, 1.65, floorLamp],
    'cat-bed': [0.5, 0.2, catBed],
    rug: [1.6, 0, rug],
    'play-mat': [1.2, 0.2, playMat],
    'toy-box': [0.6, 0.45, toyBox],
    'kids-desk': [0.95, 1.6, kidsDesk],
    'kids-chair': [0.4, 0.75, (g, w, o) => smallChair(g, w / 2, o.facing || 1, o.color || '#9fb6da')],
    washer: [0.6, 0.85, washer],
    'coat-rack': [0.8, 1.8, coatRack],
    stairs: [2.4, 2.94, stairs],
    door: [0.82, 2.1, door],
    workbench: [1.8, 2.0, workbench],
    bike: [1.6, 1.0, bike],
    car: [3.0, 1.5, car],
    fence: [3.0, 0.9, fence],
    swing: [1.8, 2.0, swing],
    'garden-bed': [1.2, 0.6, gardenBed],
    bench: [1.3, 0.9, bench],
    bush: [1.0, 0.8, bush],
    mower: [0.55, 0.2, mower],
    grill: [0.6, 1.0, grill],
    workplace: [1.3, 2.2, workplace],
    // the desk's items (data/desk.js) at the room's scale
    'kitchen-table': [1.1, DESK_H, (g, w) => deskItem(g, 'kitchen-table', w)],
    'small-desk': [1.15, DESK_H, (g, w) => deskItem(g, 'small-desk', w)],
    'large-desk': [1.6, DESK_H, (g, w) => deskItem(g, 'large-desk', w)],
    'standing-desk': [1.5, DESK_H, (g, w) => deskItem(g, 'standing-desk', w)],
    stool: [0.4, SEAT_H, (g, w, o) => deskChair(g, 'stool', w / 2, o.facing || 1)],
    'office-chair-basic': [0.56, 1.0, (g, w, o) => deskChair(g, 'office-chair-basic', w / 2, o.facing || 1)],
    'ergonomic-chair': [0.56, 1.15, (g, w, o) => deskChair(g, 'ergonomic-chair', w / 2, o.facing || 1)],
    'top-ergonomic-chair': [0.56, 1.35, (g, w, o) => deskChair(g, 'top-ergonomic-chair', w / 2, o.facing || 1)],
    'dining-chair': [0.44, 0.95, (g, w, o) => woodChair(g, w / 2, o.facing || 1, o.color || WD.mid)],
    'desk-lamp': [0.3, 0.45, (g, w, o) => deskLamp(g, w / 2, 0, o.facing || 1, 'desk-lamp')],
    'plant-small': [0.2, 0.3, (g, w, o) => potPlant(g, w / 2, 0, 1, rng(o, 'plant-small'))],
    'plant-big': [0.45, 1.1, (g, w, o) => plantFloor(g, w, Object.assign({ h: 1.1 }, o))],
    'shelf-books': [0.9, 0.3, (g, w, o) => wallShelf(g, 0, 0, w, rng(o, 'shelf'))],
    whiteboard: [0.9, 0.62, (g, w, o) => whiteboard(g, 0, -(o.h || 0.62), w, o.h || 0.62)],
    'acoustic-panels': [0.9, 0.56, (g, w) => panels(g, 0, -0.56, w)],
    'poster-space': [0.46, 0.62, (g, w) => posterSpace(g, 0, -0.62, w, 0.62)],
    'family-photo': [0.16, 0.2, (g) => photoFrame(g, 0, 0)]
  };
  // other names the state uses (S.home.furniture, the spec)
  const ALIAS = { 'ikea-bed': 'bed', 'single-bed': 'bed', 'kids-cot': 'crib', cot: 'crib', 'kids-beds': 'kids-bed', 'garden-swing': 'swing', couch: 'sofa', 'tv-stand': 'tv', 'plant-tall': 'plant-floor' };
  const resolve = (id) => (ITEMS[id] ? id : ALIAS[id] && ITEMS[ALIAS[id]] ? ALIAS[id] : null);

  function size(id, opts) {
    const k = resolve(id);
    const d = k ? ITEMS[k] : [0.8, 0.8];
    return { w: (opts && opts.w) || d[0], h: d[1] };
  }
  // an unknown id: a neutral box, so a fixture's id still draws
  function neutral(g, w, h) {
    shadow(g, 0.03, -h + 0.02, w, h);
    box(g, 0, -h, w, h, '#cfc6b8', 0.03);
    box(g, 0.05, -h + 0.05, w - 0.1, h * 0.35, '#ddd5c8', 0.02);
  }

  function draw(ctx, id, x, y, scale, opts) {
    if (!ctx || !(scale > 0)) return null;
    const o = opts || {};
    const k = resolve(id);
    const s = size(id, o);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (k) ITEMS[k][2](ctx, s.w, o); else neutral(ctx, s.w, s.h);
    ctx.restore();
    return s;
  }

  return { draw, size, IDS: Object.keys(ITEMS), SEAT_H, DESK_H, MATTRESS_H, KID_MATTRESS_H, CRIB_MATTRESS_H };
})();
