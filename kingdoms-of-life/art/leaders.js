'use strict';

// Kingdoms of Life — a Leader on the map: a living creature of its kingdom's line carrying the kingdom's flag (session
// 15d, the owner's note 5: "a living creature of the kingdom carrying the flag, which walks and turns; Leaders differ
// but share the flag"). Arthropods: a trilobite (the second Leader a spiny sea scorpion); Sea Dwellers: a nautilus in its
// coiled shell (the second an Orthoceras in a straight one); Microworld: an amoeba on its pseudopods (the second a
// paramecium with its cilia); Flora: a walking fern sprout with a fiddlehead, spores blowing behind it — the Spore Wind
// (the second a horsetail with a cone); Reptiles: a little two-legged dinosaur (the second a green one with back
// plates); Mammals (session 16b): a small furry Purgatorius with a long tail (the second a round Norway lemming, black
// and golden). Every creature is drawn side-on with paths (no font glyphs, docs/icons.md), facing right; `face: -1` mirrors
// it (the way it walks); `walk` (0–1, a stride) moves its legs, tentacles, pseudopods or roots and bobs it — only while
// a step is drawn, so a Leader at rest costs no frames. The flag is the kingdom's colour with its emblem (a trilobite,
// a shell, a cell, a leaf, scales, a paw): Art.flag draws it for the Leader and, small, on everything the player owns
// (art/objects.js: a colony, a settlement, a captured source or dwelling, the beaten Master's lair). Centred at (cx, cy),
// fitting a tile of size s, the feet near cy + 0.29 s (render/adventure.js draws the selection ring there).
// API: Art.leader(kingdom, ctx, cx, cy, s, { who, face, walk, wave }), Art.flag(kingdom, ctx, x, y, h, { sway, dir }).
// Used by render/adventure.js, ui/hud.js (the Leader button), ui/cards.js, ui/colony.js, ui/chapter.js, ui/results.js,
// ui/start.js.

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const OUT = 'rgba(10,15,25,0.95)';
  const TAU = Math.PI * 2;

  function emblem(kind, ctx, x, y, r) {
    ctx.fillStyle = 'rgba(20,20,30,0.85)'; ctx.strokeStyle = 'rgba(20,20,30,0.85)'; ctx.lineWidth = Math.max(1, r * 0.18);
    if (kind === 'trilobite') {
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.75, r, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
      for (const dy of [-0.35, 0.15, 0.6]) { ctx.beginPath(); ctx.moveTo(x - r * 0.7, y + dy * r); ctx.lineTo(x + r * 0.7, y + dy * r); ctx.stroke(); }
    } else if (kind === 'shell') {
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.04) { const a = t * Math.PI * 3.2, rr = r * (0.15 + 0.85 * t); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    } else if (kind === 'leaf') {
      ctx.beginPath(); ctx.moveTo(x - r * 0.9, y + r * 0.6); ctx.quadraticCurveTo(x - r * 0.7, y - r * 0.9, x + r * 0.9, y - r * 0.8);
      ctx.quadraticCurveTo(x + r * 0.6, y + r * 0.7, x - r * 0.9, y + r * 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - r * 0.9, y + r * 0.6); ctx.lineTo(x + r * 0.5, y - r * 0.45); ctx.stroke();
    } else if (kind === 'scale') {
      ctx.lineWidth = Math.max(1, r * 0.16);
      for (const [row, n] of [[-0.55, 3], [0, 2], [0.55, 3]]) for (let k = 0; k < n; k++) {
        const cx = x + (k - (n - 1) / 2) * r * 0.62, cy = y + row * r;
        ctx.beginPath(); ctx.arc(cx, cy - r * 0.18, r * 0.33, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
      }
    } else if (kind === 'paw') {
      // session 16b, the Mammals: a paw print — the big pad and four toes above it
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.32, r * 0.46, r * 0.38, 0, 0, TAU); ctx.fill();
      for (const [dx, dy] of [[-0.62, -0.18], [-0.22, -0.56], [0.22, -0.56], [0.62, -0.18]]) { ctx.beginPath(); ctx.ellipse(x + dx * r, y + dy * r, r * 0.2, r * 0.25, dx * 0.5, 0, TAU); ctx.fill(); }
    } else {
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(x - r * 0.15, y + r * 0.05, r * 0.35, 0, TAU); ctx.fill();
    }
  }

  // the kingdom's flag: a pole standing at (x, y), h high, its cloth flying to `dir` (1 right, −1 left) with the
  // emblem on it (left out when the flag is too small to read it); `sway` (px) waves the cloth; `color` paints the
  // cloth plainly (a dead colony's grey); `poleless`: the caller drew the pole (a Leader holds it)
  Art.flag = function (kingdom, ctx, x, y, h, opts) {
    const k = KINGDOMS[kingdom] || KINGDOMS.arthropods, o = opts || {}, dir = o.dir || 1, sway = o.sway || 0;
    const top = y - h, w = h * 0.62 * dir, ch = h * 0.42;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, h * 0.07);
    if (!o.poleless) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x, top);
    ctx.quadraticCurveTo(x + w * 0.5, top - h * 0.06 + sway, x + w, top + sway);
    ctx.lineTo(x + w, top + ch + sway);
    ctx.quadraticCurveTo(x + w * 0.5, top + ch - h * 0.06 - sway, x, top + ch);
    ctx.closePath();
    ctx.fillStyle = o.color || k.color; ctx.fill(); ctx.lineWidth = Math.max(1, h * 0.05); ctx.stroke();
    if (h >= 15 && !o.color) emblem(k.emblem, ctx, x + w * 0.52, top + ch * 0.5 + sway * 0.5, h * 0.13);
    ctx.fillStyle = '#fff'; ctx.lineWidth = Math.max(0.8, h * 0.04);
    ctx.beginPath(); ctx.arc(x, top, Math.max(1.2, h * 0.06), 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  };

  // ── the creatures (local units: u = the tile, the origin at the tile's centre, facing right, ground at 0.29 u) ──
  function fillStroke(ctx, fill, lw) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
  function eye(ctx, x, y, r) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(0.8, r * 0.3); ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + r * 0.3, y, r * 0.55, 0, TAU); ctx.fill();
  }
  const G0 = 0.29;   // the ground line

  const DRAW = {
    // a trilobite walking on its many legs; the second Leader a sea scorpion with spines on its back and a tail spike
    arthropods(ctx, u, ph, two, lw) {
      const body = two ? '#d9714a' : '#e9a86a';
      // the legs: five pairs, a wave running along them
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, u * 0.03); ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const lx = (-0.2 + i * 0.085) * u, sw = Math.sin(ph * TAU + i * 1.3) * u * 0.035;
        ctx.beginPath(); ctx.moveTo(lx, 0.17 * u); ctx.lineTo(lx + sw, G0 * u); ctx.stroke();
      }
      if (two) {
        // a tail spike behind
        ctx.beginPath(); ctx.moveTo(-0.26 * u, 0.1 * u); ctx.lineTo(-0.44 * u, 0.0 * u); ctx.lineTo(-0.26 * u, 0.15 * u); ctx.closePath(); fillStroke(ctx, body, lw);
      }
      // the domed body: head shield in front, the tail shield behind
      ctx.beginPath(); ctx.moveTo(-0.3 * u, 0.18 * u);
      ctx.bezierCurveTo(-0.3 * u, -0.1 * u, 0.2 * u, -0.12 * u, 0.25 * u, 0.12 * u);
      ctx.lineTo(0.25 * u, 0.18 * u); ctx.closePath(); fillStroke(ctx, body, lw);
      ctx.strokeStyle = 'rgba(60,30,10,0.55)'; ctx.lineWidth = Math.max(0.8, u * 0.018);
      for (const sx of [-0.18, -0.1, -0.02, 0.06]) { ctx.beginPath(); ctx.moveTo(sx * u, 0.17 * u); ctx.quadraticCurveTo((sx + 0.02) * u, 0.02 * u, (sx + 0.05) * u, -0.03 * u); ctx.stroke(); }
      if (two) for (const sx of [-0.16, -0.04, 0.08]) { ctx.beginPath(); ctx.moveTo((sx - 0.03) * u, -0.02 * u); ctx.lineTo(sx * u, -0.11 * u); ctx.lineTo((sx + 0.03) * u, -0.02 * u); ctx.closePath(); fillStroke(ctx, '#f3c09a', Math.max(0.8, lw * 0.7)); }
      // the antennae, swaying a little
      const an = Math.sin(ph * TAU) * u * 0.02;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, u * 0.025);
      ctx.beginPath(); ctx.moveTo(0.22 * u, 0.06 * u); ctx.quadraticCurveTo(0.34 * u, -0.02 * u, 0.4 * u, 0.06 * u + an); ctx.stroke();
      eye(ctx, 0.15 * u, 0.04 * u, u * 0.045);
      // the front leg raised to the pole
      ctx.lineWidth = Math.max(1.2, u * 0.035); ctx.beginPath(); ctx.moveTo(0.16 * u, 0.14 * u); ctx.lineTo(0.2 * u, 0.02 * u); ctx.stroke();
    },
    // a nautilus in its coiled, striped shell, walking on its tentacles; the second an Orthoceras in a long straight shell
    sea(ctx, u, ph, two, lw) {
      // the tentacles in front: a wave along them
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const bx = (0.08 + i * 0.035) * u, sw = Math.sin(ph * TAU + i * 1.6) * u * 0.04;
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2, u * 0.05);
        ctx.beginPath(); ctx.moveTo(bx, 0.1 * u); ctx.quadraticCurveTo(bx + 0.06 * u + sw, 0.2 * u, bx + 0.04 * u - sw, G0 * u); ctx.stroke();
        ctx.strokeStyle = '#f0b48a'; ctx.lineWidth = Math.max(1, u * 0.028); ctx.stroke();
      }
      if (two) {
        // the straight cone, its tip behind, with its chamber lines
        ctx.beginPath(); ctx.moveTo(0.12 * u, -0.06 * u); ctx.lineTo(-0.44 * u, 0.08 * u); ctx.lineTo(0.12 * u, 0.2 * u); ctx.closePath(); fillStroke(ctx, '#efe2c6', lw);
        ctx.strokeStyle = '#b06a3a'; ctx.lineWidth = Math.max(1, u * 0.025);
        for (const sx of [-0.26, -0.12, 0.0]) { const hh = (sx + 0.44) / 0.56; ctx.beginPath(); ctx.moveTo(sx * u, (0.08 - 0.14 * hh) * u); ctx.lineTo(sx * u, (0.08 + 0.12 * hh) * u); ctx.stroke(); }
      } else {
        // the coiled shell, with tiger stripes
        const cx = -0.08 * u, cy = 0.04 * u, r = 0.2 * u;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); fillStroke(ctx, '#f5ead2', lw);
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
        ctx.strokeStyle = '#c0703a'; ctx.lineWidth = Math.max(1.2, u * 0.035);
        for (const a of [-2.6, -1.9, -1.2, -0.5]) { ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35); ctx.quadraticCurveTo(cx + Math.cos(a + 0.4) * r * 0.8, cy + Math.sin(a + 0.4) * r * 0.8, cx + Math.cos(a + 0.2) * r * 1.1, cy + Math.sin(a + 0.2) * r * 1.1); ctx.stroke(); }
        ctx.restore();
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, u * 0.025);
        ctx.beginPath();
        for (let t = 0; t <= 1.001; t += 0.05) { const a = t * Math.PI * 2.2 + 1, rr = r * (0.15 + 0.6 * t); const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
      }
      // the head out of the shell's mouth, with its hood and a big eye
      ctx.beginPath(); ctx.ellipse(0.13 * u, 0.07 * u, 0.09 * u, 0.08 * u, 0, 0, TAU); fillStroke(ctx, '#f0b48a', lw);
      ctx.beginPath(); ctx.ellipse(0.11 * u, 0.0, 0.1 * u, 0.04 * u, -0.2, Math.PI, TAU); fillStroke(ctx, two ? '#b06a3a' : '#c0703a', Math.max(0.8, lw * 0.8));
      eye(ctx, 0.16 * u, 0.06 * u, u * 0.04);
      // one tentacle holds the pole
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2, u * 0.05);
      ctx.beginPath(); ctx.moveTo(0.18 * u, 0.12 * u); ctx.quadraticCurveTo(0.26 * u, 0.1 * u, 0.24 * u, 0.0); ctx.stroke();
      ctx.strokeStyle = '#f0b48a'; ctx.lineWidth = Math.max(1, u * 0.028); ctx.stroke();
    },
    // an amoeba flowing on its pseudopods (the bumps of its edge travel round it); the second a slipper-shaped
    // paramecium rowing with its cilia
    micro(ctx, u, ph, two, lw) {
      if (two) {
        // the cilia round the slipper, beating in a wave
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, u * 0.018);
        for (let i = 0; i < 18; i++) {
          const a = i / 18 * TAU, bx = Math.cos(a) * 0.26 * u, by = 0.08 * u + Math.sin(a) * 0.16 * u, sw = Math.sin(ph * TAU + i * 0.9) * 0.4;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + sw) * 0.06 * u, by + Math.sin(a + sw) * 0.06 * u); ctx.stroke();
        }
        ctx.beginPath(); ctx.ellipse(0, 0.08 * u, 0.26 * u, 0.16 * u, -0.1, 0, TAU); fillStroke(ctx, '#9ad7e8', lw);
        // the oral groove and the nucleus
        ctx.strokeStyle = 'rgba(20,60,80,0.6)'; ctx.lineWidth = Math.max(1, u * 0.02);
        ctx.beginPath(); ctx.moveTo(0.18 * u, 0.02 * u); ctx.quadraticCurveTo(0.04 * u, 0.1 * u, 0.0, 0.08 * u); ctx.stroke();
        ctx.fillStyle = 'rgba(60,40,120,0.75)'; ctx.beginPath(); ctx.ellipse(-0.08 * u, 0.08 * u, 0.06 * u, 0.04 * u, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(0.12 * u, 0.12 * u, 0.025 * u, 0, TAU); ctx.fill();
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, u * 0.03);
        ctx.beginPath(); ctx.moveTo(0.2 * u, 0.04 * u); ctx.lineTo(0.24 * u, -0.02 * u); ctx.stroke();
        return;
      }
      // the blob: its edge bulges into pseudopods that move round it; the lower ones are its feet
      ctx.beginPath();
      const n = 22;
      for (let i = 0; i <= n; i++) {
        const a = i / n * TAU, bump = 1 + 0.16 * Math.sin(a * 4 - ph * TAU) + 0.06 * Math.sin(a * 7 + 1);
        const px = Math.cos(a) * 0.25 * u * bump, py = 0.08 * u + Math.sin(a) * 0.19 * u * bump;
        i ? ctx.lineTo(px, Math.min(py, G0 * u)) : ctx.moveTo(px, Math.min(py, G0 * u));
      }
      ctx.closePath(); fillStroke(ctx, 'rgba(190,150,240,0.92)', lw);
      // the nucleus, a food vacuole, granules
      ctx.fillStyle = 'rgba(80,40,130,0.8)'; ctx.beginPath(); ctx.arc(-0.04 * u, 0.1 * u, 0.06 * u, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(120,200,110,0.9)'; ctx.beginPath(); ctx.arc(0.08 * u, 0.15 * u, 0.035 * u, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (const [gx, gy] of [[-0.14, 0.0], [0.1, 0.02], [-0.12, 0.18]]) { ctx.beginPath(); ctx.arc(gx * u, gy * u, 0.018 * u, 0, TAU); ctx.fill(); }
      // a pseudopod reaching up to the pole
      ctx.beginPath(); ctx.moveTo(0.14 * u, 0.02 * u); ctx.quadraticCurveTo(0.22 * u, -0.02 * u, 0.24 * u, -0.06 * u);
      ctx.quadraticCurveTo(0.28 * u, -0.02 * u, 0.2 * u, 0.08 * u); ctx.closePath(); fillStroke(ctx, 'rgba(190,150,240,0.92)', Math.max(0.8, lw * 0.8));
    },
    // the Spore Wind: a plump fern sprout walking on its roots, a curled fiddlehead growing from its head, spores
    // blowing off behind it; the second a horsetail sprout, its body in green segments, a spore cone on its head
    flora(ctx, u, ph, two, lw) {
      // spores drifting behind (they blow further while it walks)
      ctx.fillStyle = '#e8f5c8'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.6, u * 0.012);
      const drift = ph * 0.08;
      for (const [dx, dy, r] of [[-0.27, -0.12, 0.03], [-0.36, 0.0, 0.026], [-0.3, 0.12, 0.022], [-0.44, -0.08, 0.02]]) {
        ctx.beginPath(); ctx.arc((dx - drift) * u, (dy - drift * 0.5) * u, r * u, 0, TAU); ctx.fill(); ctx.stroke();
      }
      // the roots: three of them stepping
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const bx = (-0.07 + i * 0.07) * u, sw = Math.sin(ph * TAU + i * 2.1) * u * 0.05;
        for (const [c, w] of [[OUT, Math.max(2.4, u * 0.06)], ['#c9a46a', Math.max(1.2, u * 0.035)]]) {
          ctx.strokeStyle = c; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(bx * 0.6, 0.17 * u); ctx.quadraticCurveTo(bx + sw * 0.5, 0.24 * u, bx + sw, G0 * u); ctx.stroke();
        }
      }
      const green = two ? '#8bc34a' : '#5fae4a';
      // a leaf at its back
      ctx.beginPath(); ctx.moveTo(-0.08 * u, 0.02 * u); ctx.quadraticCurveTo(-0.22 * u, -0.08 * u, -0.27 * u, 0.04 * u); ctx.quadraticCurveTo(-0.16 * u, 0.08 * u, -0.08 * u, 0.06 * u); fillStroke(ctx, '#7cc35a', Math.max(0.8, lw * 0.8));
      // the body: a plump bud
      ctx.beginPath(); ctx.ellipse(0, 0.05 * u, 0.13 * u, 0.15 * u, 0, 0, TAU); fillStroke(ctx, green, lw);
      if (two) {
        // the horsetail's segments and the spore cone on its head
        ctx.strokeStyle = 'rgba(30,60,20,0.6)'; ctx.lineWidth = Math.max(1, u * 0.022);
        for (const wy of [-0.04, 0.05, 0.14]) { ctx.beginPath(); ctx.moveTo(-0.12 * u, wy * u); ctx.quadraticCurveTo(0, (wy + 0.03) * u, 0.12 * u, wy * u); ctx.stroke(); }
        ctx.beginPath(); ctx.ellipse(0.02 * u, -0.15 * u, 0.045 * u, 0.065 * u, 0.2, 0, TAU); fillStroke(ctx, '#a1784a', lw);
        ctx.strokeStyle = 'rgba(40,25,10,0.6)'; ctx.lineWidth = Math.max(0.8, u * 0.015);
        for (const cy of [-0.18, -0.15, -0.12]) { ctx.beginPath(); ctx.moveTo(-0.015 * u, cy * u); ctx.lineTo(0.06 * u, cy * u); ctx.stroke(); }
      } else {
        // the fiddlehead: a frond curled like a snail, growing from the top of the head
        const curl = () => { ctx.beginPath(); ctx.moveTo(-0.02 * u, -0.08 * u); for (let t = 0; t <= 1.001; t += 0.08) { const a = Math.PI + t * Math.PI * 2.2, rr = u * (0.07 - 0.05 * t); ctx.lineTo(0.04 * u + Math.cos(a) * rr, -0.15 * u + Math.sin(a) * rr); } ctx.stroke(); };
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2.6, u * 0.065); curl();
        ctx.strokeStyle = '#7cc35a'; ctx.lineWidth = Math.max(1.4, u * 0.038); curl();
      }
      eye(ctx, 0.06 * u, 0.02 * u, u * 0.04);
      // a leaf arm on the pole
      ctx.beginPath(); ctx.moveTo(0.08 * u, 0.1 * u); ctx.quadraticCurveTo(0.16 * u, 0.1 * u, 0.2 * u, 0.0); ctx.quadraticCurveTo(0.14 * u, 0.04 * u, 0.08 * u, 0.06 * u); fillStroke(ctx, '#7cc35a', Math.max(0.8, lw * 0.8));
    },
    // a little dinosaur on two legs, its tail out behind, its small arms holding the pole; the second a green one with
    // plates along its back
    reptiles(ctx, u, ph, two, lw) {
      const skin = two ? '#7fbf6a' : '#d9b35a', far = two ? '#5f9a4c' : '#b08a3a';
      // the far leg, the near leg: they swing in turn
      const leg = (k, col) => {
        const sw = Math.sin(ph * TAU + k * Math.PI) * u * 0.07, kx = -0.02 * u + sw * 0.4;
        for (const [c, w] of [[OUT, Math.max(3, u * 0.075)], [col, Math.max(1.6, u * 0.045)]]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(-0.04 * u, 0.1 * u); ctx.lineTo(kx + 0.03 * u, 0.2 * u); ctx.lineTo(kx - 0.01 * u + sw, G0 * u - 0.01 * u); ctx.lineTo(kx + 0.05 * u + sw, G0 * u - 0.01 * u); ctx.stroke();
        }
      };
      leg(1, far);
      // the body and the tail in one shape, the neck and the head
      ctx.beginPath(); ctx.moveTo(-0.46 * u, 0.02 * u + Math.sin(ph * TAU) * u * 0.015);
      ctx.quadraticCurveTo(-0.24 * u, -0.04 * u, -0.06 * u, -0.02 * u);
      ctx.quadraticCurveTo(0.06 * u, -0.04 * u, 0.1 * u, -0.12 * u);
      ctx.quadraticCurveTo(0.14 * u, -0.2 * u, 0.24 * u, -0.17 * u);
      ctx.quadraticCurveTo(0.3 * u, -0.14 * u, 0.28 * u, -0.1 * u);
      ctx.lineTo(0.17 * u, -0.08 * u);
      ctx.quadraticCurveTo(0.12 * u, 0.06 * u, 0.0, 0.13 * u);
      ctx.quadraticCurveTo(-0.16 * u, 0.15 * u, -0.24 * u, 0.06 * u);
      ctx.closePath();
      if (two) {
        // the back plates first, so the body covers their feet
        for (const [px, py, h] of [[-0.26, -0.01, 0.07], [-0.16, -0.035, 0.09], [-0.05, -0.035, 0.08]]) {
          ctx.save(); ctx.beginPath(); ctx.moveTo((px - 0.045) * u, (py + 0.02) * u); ctx.lineTo(px * u, (py - h) * u); ctx.lineTo((px + 0.045) * u, (py + 0.02) * u); ctx.closePath(); fillStroke(ctx, '#e0a040', Math.max(0.8, lw * 0.8)); ctx.restore();
        }
        ctx.beginPath(); ctx.moveTo(-0.46 * u, 0.02 * u + Math.sin(ph * TAU) * u * 0.015);
        ctx.quadraticCurveTo(-0.24 * u, -0.04 * u, -0.06 * u, -0.02 * u);
        ctx.quadraticCurveTo(0.06 * u, -0.04 * u, 0.1 * u, -0.12 * u);
        ctx.quadraticCurveTo(0.14 * u, -0.2 * u, 0.24 * u, -0.17 * u);
        ctx.quadraticCurveTo(0.3 * u, -0.14 * u, 0.28 * u, -0.1 * u);
        ctx.lineTo(0.17 * u, -0.08 * u);
        ctx.quadraticCurveTo(0.12 * u, 0.06 * u, 0.0, 0.13 * u);
        ctx.quadraticCurveTo(-0.16 * u, 0.15 * u, -0.24 * u, 0.06 * u);
        ctx.closePath();
      }
      fillStroke(ctx, skin, lw);
      // stripes on the back
      ctx.strokeStyle = 'rgba(70,45,15,0.45)'; ctx.lineWidth = Math.max(1, u * 0.025);
      for (const sx of [-0.3, -0.2, -0.1]) { ctx.beginPath(); ctx.moveTo(sx * u, -0.01 * u); ctx.lineTo((sx + 0.02) * u, 0.05 * u); ctx.stroke(); }
      leg(0, skin);
      eye(ctx, 0.2 * u, -0.145 * u, u * 0.032);
      // the mouth line
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, u * 0.018);
      ctx.beginPath(); ctx.moveTo(0.27 * u, -0.11 * u); ctx.lineTo(0.2 * u, -0.105 * u); ctx.stroke();
      // the little arm on the pole
      ctx.lineWidth = Math.max(1.4, u * 0.035); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0.1 * u, -0.02 * u); ctx.lineTo(0.17 * u, 0.0); ctx.lineTo(0.2 * u, -0.03 * u); ctx.stroke();
    },
    // session 16b, the Mammals: a small furry Purgatorius (the line's level 1: the first primate relative) on four legs,
    // its long tail out behind, its whiskers twitching, a front paw raised to the pole; the second a round Norway lemming,
    // black on the head and the back, golden on the sides, with a stub of a tail
    warm(ctx, u, ph, two, lw) {
      const fur = two ? '#d9a45a' : '#9c6b43', far = two ? '#a87a3a' : '#74492b', belly = two ? '#f0d29a' : '#e2c49a';
      // a leg: a short furry stroke from the body to a paw on the ground, swinging with the stride
      const leg = (x0, k, col) => {
        const sw = Math.sin(ph * TAU + k * Math.PI) * u * 0.05;
        for (const [c, w] of [[OUT, Math.max(3, u * 0.075)], [col, Math.max(1.6, u * 0.045)]]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x0 * u, 0.16 * u); ctx.lineTo(x0 * u + sw, G0 * u - 0.015 * u); ctx.stroke();
        }
      };
      if (!two) {
        // the long tail, curving up behind (it swings a little while it walks)
        const tw = Math.sin(ph * TAU) * u * 0.03;
        for (const [c, w] of [[OUT, Math.max(3, u * 0.07)], [fur, Math.max(1.6, u * 0.04)]]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-0.18 * u, 0.1 * u); ctx.bezierCurveTo(-0.36 * u, 0.16 * u, -0.46 * u, 0.02 * u + tw, -0.4 * u, -0.1 * u + tw); ctx.stroke();
        }
      }
      // the far legs (darker), then the body
      leg(two ? -0.12 : -0.14, 1, far); leg(two ? 0.08 : 0.1, 0, far);
      if (two) {
        // the lemming: one round body with the head in front
        ctx.beginPath(); ctx.ellipse(-0.01 * u, 0.12 * u, 0.21 * u, 0.15 * u, 0, 0, TAU); fillStroke(ctx, fur, lw);
        ctx.beginPath(); ctx.ellipse(0.16 * u, 0.09 * u, 0.1 * u, 0.09 * u, 0.2, 0, TAU); fillStroke(ctx, fur, lw);
        // the black cap over the head and the back
        ctx.save(); ctx.beginPath(); ctx.ellipse(-0.01 * u, 0.12 * u, 0.21 * u, 0.15 * u, 0, 0, TAU); ctx.ellipse(0.16 * u, 0.09 * u, 0.1 * u, 0.09 * u, 0.2, 0, TAU); ctx.clip();
        ctx.fillStyle = '#2b2320'; ctx.beginPath(); ctx.ellipse(0.02 * u, -0.02 * u, 0.26 * u, 0.1 * u, 0.12, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.beginPath(); ctx.ellipse(0.16 * u, 0.09 * u, 0.1 * u, 0.09 * u, 0.2, 0, TAU); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke();
        // the tiny ear and the stub of a tail
        ctx.beginPath(); ctx.arc(0.1 * u, 0.01 * u, 0.03 * u, 0, TAU); fillStroke(ctx, '#3a2e28', Math.max(0.8, lw * 0.7));
        ctx.beginPath(); ctx.ellipse(-0.22 * u, 0.12 * u, 0.035 * u, 0.025 * u, 0.3, 0, TAU); fillStroke(ctx, fur, Math.max(0.8, lw * 0.7));
        eye(ctx, 0.19 * u, 0.06 * u, u * 0.03);
        ctx.fillStyle = '#3a2420'; ctx.beginPath(); ctx.arc(0.255 * u, 0.1 * u, 0.018 * u, 0, TAU); ctx.fill();
      } else {
        // Purgatorius: a long low body, a pointed snout, a round ear, a pale belly
        ctx.beginPath(); ctx.ellipse(-0.03 * u, 0.12 * u, 0.19 * u, 0.1 * u, 0, 0, TAU); fillStroke(ctx, fur, lw);
        ctx.save(); ctx.beginPath(); ctx.ellipse(-0.03 * u, 0.12 * u, 0.19 * u, 0.1 * u, 0, 0, TAU); ctx.clip();
        ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(-0.01 * u, 0.22 * u, 0.17 * u, 0.06 * u, 0, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.beginPath(); ctx.ellipse(-0.03 * u, 0.12 * u, 0.19 * u, 0.1 * u, 0, 0, TAU); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke();
        // the fur on the back: short tufts
        ctx.strokeStyle = 'rgba(60,35,15,0.6)'; ctx.lineWidth = Math.max(0.8, u * 0.018);
        for (const sx of [-0.15, -0.07, 0.01]) { ctx.beginPath(); ctx.moveTo(sx * u, 0.04 * u); ctx.lineTo((sx - 0.025) * u, 0.0); ctx.stroke(); }
        // the head with its snout
        ctx.beginPath(); ctx.moveTo(0.09 * u, 0.02 * u);
        ctx.quadraticCurveTo(0.2 * u, -0.04 * u, 0.33 * u, 0.07 * u);
        ctx.quadraticCurveTo(0.22 * u, 0.15 * u, 0.1 * u, 0.15 * u); ctx.closePath(); fillStroke(ctx, fur, lw);
        ctx.beginPath(); ctx.arc(0.14 * u, -0.01 * u, 0.045 * u, 0, TAU); fillStroke(ctx, '#c08a5e', Math.max(0.8, lw * 0.8));
        eye(ctx, 0.2 * u, 0.04 * u, u * 0.03);
        ctx.fillStyle = '#2b1a12'; ctx.beginPath(); ctx.arc(0.325 * u, 0.07 * u, 0.02 * u, 0, TAU); ctx.fill();
        // the whiskers (they twitch while it walks)
        const wk = Math.sin(ph * TAU * 2) * u * 0.01;
        ctx.strokeStyle = 'rgba(20,15,10,0.7)'; ctx.lineWidth = Math.max(0.6, u * 0.01);
        for (const dy of [-0.02, 0.01]) { ctx.beginPath(); ctx.moveTo(0.29 * u, 0.08 * u); ctx.lineTo(0.38 * u, (0.08 + dy) * u + wk); ctx.stroke(); }
      }
      // the near hind leg; the near front paw is raised to the pole (the lemming holds it up over its head)
      leg(two ? -0.08 : -0.1, 0, fur);
      for (const [c, w] of [[OUT, Math.max(3, u * 0.07)], [fur, Math.max(1.6, u * 0.04)]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
        ctx.beginPath();
        if (two) { ctx.moveTo(0.05 * u, 0.06 * u); ctx.quadraticCurveTo(0.09 * u, -0.03 * u, 0.15 * u, -0.04 * u); } else { ctx.moveTo(0.06 * u, 0.15 * u); ctx.quadraticCurveTo(0.12 * u, 0.14 * u, 0.15 * u, 0.06 * u); }
        ctx.stroke();
      }
    }
  };

  // opts: { who (0 the first Leader, 1 the second: another creature of the line), face (1 right, −1 left), walk (0–1 of
  // a stride while it steps; null at rest), wave (the old step progress: taken as walk) }
  Art.leader = function (kingdom, ctx, x, y, s, opts) {
    const o = opts || {}, f = DRAW[kingdom] || DRAW.arthropods;
    const walk = o.walk != null ? o.walk : o.wave ? o.wave : 0, face = o.face === -1 ? -1 : 1, two = (o.who || 0) % 2 === 1;
    const bob = walk ? Math.abs(Math.sin(walk * TAU)) * s * 0.025 : 0;
    const lw = Math.max(1.2, s * 0.04);
    ctx.save();
    // the shadow on the ground
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.28, s * 0.07, 0, 0, TAU); ctx.fill();
    ctx.translate(x, y - bob); ctx.scale(face, 1);
    ctx.lineJoin = 'round';
    // the creature in a layer of its own: the flag's pole first (behind), then the creature, the flag's cloth trailing
    // behind it; the hand it holds the pole with tells where the pole stands
    const hand = HANDS[kingdom] || HANDS.arthropods;
    const px = hand[0] * s, top = -0.5 * s;
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.6, s * 0.05); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, (hand[1] + 0.12) * s); ctx.lineTo(px, top); ctx.stroke();
    f(ctx, s, walk, two, lw);
    // the cloth flies back from the pole's top, waving while it walks
    const sway = walk ? Math.sin(walk * TAU * 2) * s * 0.03 : 0;
    Art.flag(kingdom, ctx, px, (hand[1] + 0.12) * s, (hand[1] + 0.12) * s - top, { dir: -1, sway, poleless: true });
    ctx.restore();
  };
  // which Leader it is, from its id ('L1' the first, 'L2' the second): its look stays when the other one is gone
  Art.leaderWho = function (l) { return l && l.id ? Math.max(0, (parseInt(String(l.id).slice(1), 10) || 1) - 1) : 0; };
  // where each creature's hand is (as its drawing returns): the pole stands there
  const HANDS = { arthropods: [0.2, 0.0], sea: [0.24, 0.0], micro: [0.24, -0.04], flora: [0.2, 0.0], reptiles: [0.2, -0.02], warm: [0.15, 0.04] };
})();
