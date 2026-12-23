'use strict';

// Kingdoms of Life — a Leader on the map: a flag on a pole in the kingdom's colour with its emblem (a trilobite, a
// shell, a cell), on a round base so it stands out from the tile (spec/tech.md › Prototype graphics). Centred at
// (cx, cy), fitting a tile of size s; `wave` (0–1) sways the cloth during a step. Real art replaces it later behind
// the same API: Art.leader(kingdom, ctx, cx, cy, s, opts). Used by render/adventure.js and the tool button's picture.

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const OUT = 'rgba(10,15,25,0.95)';

  function emblem(kind, ctx, x, y, r) {
    ctx.fillStyle = 'rgba(20,20,30,0.85)'; ctx.strokeStyle = 'rgba(20,20,30,0.85)'; ctx.lineWidth = Math.max(1, r * 0.18);
    if (kind === 'trilobite') {
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.75, r, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
      for (const dy of [-0.35, 0.15, 0.6]) { ctx.beginPath(); ctx.moveTo(x - r * 0.7, y + dy * r); ctx.lineTo(x + r * 0.7, y + dy * r); ctx.stroke(); }
    } else if (kind === 'shell') {
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.04) { const a = t * Math.PI * 3.2, rr = r * (0.15 + 0.85 * t); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    } else if (kind === 'leaf') {
      // session 12b, Flora: a leaf with its midrib and veins
      ctx.beginPath(); ctx.moveTo(x - r * 0.9, y + r * 0.6); ctx.quadraticCurveTo(x - r * 0.7, y - r * 0.9, x + r * 0.9, y - r * 0.8);
      ctx.quadraticCurveTo(x + r * 0.6, y + r * 0.7, x - r * 0.9, y + r * 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - r * 0.9, y + r * 0.6); ctx.lineTo(x + r * 0.5, y - r * 0.45); ctx.stroke();
    } else if (kind === 'scale') {
      // session 13b, the Reptiles: three rows of overlapping scales, like a lizard's skin
      ctx.lineWidth = Math.max(1, r * 0.16);
      for (const [row, n, off] of [[-0.55, 3, 0], [0, 2, 0.5], [0.55, 3, 0]]) for (let k = 0; k < n; k++) {
        const cx = x + (k - (n - 1) / 2) * r * 0.62 + off * 0, cy = y + row * r;
        ctx.beginPath(); ctx.arc(cx, cy - r * 0.18, r * 0.33, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x - r * 0.15, y + r * 0.05, r * 0.35, 0, Math.PI * 2); ctx.fill();
    }
  }

  // opts: { wave, selected }
  Art.leader = function (kingdom, ctx, x, y, s, opts) {
    const k = KINGDOMS[kingdom], o = opts || {};
    // the base: a disc in the kingdom's colour
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.3, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = k.color; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.04);
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.26, s * 0.24, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // the pole
    const px = x - s * 0.12, top = y - s * 0.44;
    ctx.lineWidth = Math.max(1.8, s * 0.06); ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(px, y + s * 0.26); ctx.lineTo(px, top); ctx.stroke();
    // the cloth, swaying a little
    const w = s * 0.5, h = s * 0.34, sway = Math.sin((o.wave || 0) * Math.PI * 2) * s * 0.03;
    // session 13b: the Reptiles' flag flies before a small sun (the desert is their home; they bask in it)
    if (kingdom === 'reptiles') {
      const sx = px + w * 0.95, sy = top - s * 0.02, sr = s * 0.1;
      ctx.strokeStyle = '#ffb300'; ctx.lineWidth = Math.max(1, s * 0.03);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * sr * 1.25, sy + Math.sin(a) * sr * 1.25); ctx.lineTo(sx + Math.cos(a) * sr * 1.75, sy + Math.sin(a) * sr * 1.75); ctx.stroke(); }
      ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, s * 0.02);
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(px, top);
    ctx.quadraticCurveTo(px + w * 0.5, top - s * 0.05 + sway, px + w, top + sway);
    ctx.lineTo(px + w, top + h + sway);
    ctx.quadraticCurveTo(px + w * 0.5, top + h - s * 0.05 - sway, px, top + h);
    ctx.closePath();
    ctx.fillStyle = k.color; ctx.fill(); ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.stroke();
    emblem(k.emblem, ctx, px + w * 0.52, top + h * 0.5 + sway * 0.5, s * 0.11);
    // session 12b: Flora's Leader is the Spore Wind — a swirl of spores and seeds blows from its flag
    if (kingdom === 'flora') {
      ctx.strokeStyle = 'rgba(240,255,235,0.85)'; ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.beginPath(); ctx.arc(px + w * 1.02, top + h * 0.45 + sway, s * 0.12, -2.2, 0.9); ctx.stroke();
      ctx.fillStyle = '#e8f5c8'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, s * 0.015);
      for (const [dx, dy, rr] of [[1.16, -0.05, 0.035], [1.3, 0.25, 0.03], [1.08, 0.62, 0.028], [1.38, 0.62, 0.024]]) {
        ctx.beginPath(); ctx.arc(px + w * dx, top + h * dy + sway, s * rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.arc(px, top, s * 0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
})();
