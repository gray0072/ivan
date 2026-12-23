'use strict';

// Kingdoms of Life — ball models of the molecules (spec/tech.md › Prototype graphics: molecules are ball models in the
// standard atom colours). Art.molecule(id, ctx, cx, cy, size) draws a whole molecule of data/molecules.js (its blocks
// joined by their links) fitted into a square of `size` CSS px centred at (cx, cy); Art.ballModel(model, …) one model
// ({ atoms, bonds }), Art.bond(…) a single, double or triple bond between two points (the assembly screen draws its
// lines with it). No font glyphs: an atom is Art.atomBall (art/objects.js), the letter drawn on the ball. Used by the
// Blueprint Book, the Leader card, the object cards and the assembly screen.

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const BOND = 'rgba(225,235,245,0.85)';

  // a bond from (x1, y1) to (x2, y2): `order` parallel lines `gap` apart
  Art.bond = function (ctx, x1, y1, x2, y2, order, width, color, gap) {
    const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
    ctx.strokeStyle = color || BOND; ctx.lineWidth = width; ctx.lineCap = 'round';
    gap = gap || width * 2.2;
    // (session 13c: order 0 is an edge of a crystal between two ions — salt's cube: a thin dashed line, no bond)
    if (order === 0) {
      ctx.setLineDash([Math.max(2, width * 1.5), Math.max(2, width * 1.5)]); ctx.lineWidth = Math.max(1, width * 0.6);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      return;
    }
    for (let k = 0; k < order; k++) {
      const o = (k - (order - 1) / 2) * gap;
      ctx.beginPath(); ctx.moveTo(x1 + nx * o, y1 + ny * o); ctx.lineTo(x2 + nx * o, y2 + ny * o); ctx.stroke();
    }
  };

  // every atom of a molecule in one frame: [{ el, x, y }] and its bonds [{ i, j, o }] (blocks offset by `at`, links
  // between blocks added)
  function flat(id) {
    const m = MOLECULES[id];
    if (m.model) return { atoms: m.model.atoms.map(([el, x, y]) => ({ el, x, y })), bonds: m.model.bonds.map(([i, j, o]) => ({ i, j, o })) };
    const atoms = [], bonds = [], base = [];
    for (const b of m.blocks) {
      base.push(atoms.length);
      for (const [el, x, y] of b.model.atoms) atoms.push({ el, x: x + b.at[0], y: y + b.at[1] });
    }
    m.blocks.forEach((b, k) => { for (const [i, j, o] of b.model.bonds) bonds.push({ i: base[k] + i, j: base[k] + j, o }); });
    for (const [a, i, c, j, o] of m.links || []) bonds.push({ i: base[a] + i, j: base[c] + j, o });
    return { atoms, bonds };
  }

  // draws atoms [{ el, x, y }] and bonds [{ i, j, o }] fitted into `size` px at (cx, cy); hydrogens smaller
  function draw(f, ctx, cx, cy, size, opts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const a of f.atoms) { x0 = Math.min(x0, a.x); y0 = Math.min(y0, a.y); x1 = Math.max(x1, a.x); y1 = Math.max(y1, a.y); }
    const span = Math.max(x1 - x0, y1 - y0) + 0.9, s = Math.min(size / span, (opts && opts.maxScale) || 40);
    const X = (a) => cx + (a.x - (x0 + x1) / 2) * s, Y = (a) => cy + (a.y - (y0 + y1) / 2) * s;
    for (const b of f.bonds) Art.bond(ctx, X(f.atoms[b.i]), Y(f.atoms[b.i]), X(f.atoms[b.j]), Y(f.atoms[b.j]), b.o, Math.max(1, s * 0.07));
    // heavy atoms over the hydrogens
    for (const pass of [0, 1]) for (const a of f.atoms) {
      if ((a.el === 'H') === (pass === 1)) continue;
      const r = s * (a.el === 'H' ? 0.22 : 0.34);
      if (r < 5) drawDot(ctx, X(a), Y(a), r, a.el); else Art.atomBall(a.el, ctx, X(a), Y(a), r);
    }
  }
  // a ball too small for its letter
  function drawDot(ctx, x, y, r, el) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, r), 0, Math.PI * 2);
    ctx.fillStyle = ATOMS[el].color; ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,30,0.85)'; ctx.lineWidth = 1; ctx.stroke();
  }

  Art.molecule = function (id, ctx, cx, cy, size, opts) { draw(flat(id), ctx, cx, cy, size, opts); };
  Art.ballModel = function (model, ctx, cx, cy, size, opts) {
    draw({ atoms: model.atoms.map(([el, x, y]) => ({ el, x, y })), bonds: model.bonds.map(([i, j, o]) => ({ i, j, o })) }, ctx, cx, cy, size, opts);
  };
})();
