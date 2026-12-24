'use strict';

// Kingdoms of Life — the mentors' portraits and the Earth of the Earth screen (spec/learning.md › Mentors, spec/world.md
// › The goal of the game), schematic like the rest of art/: Art.mentor(id, ctx, x, y, s) — a round badge with a face,
// hair, glasses and a lab coat (data/mentors.js `look`) and the sign of the mentor's science in the corner (a fossil
// shell, a flask, a cell, a volcano); Art.globe(ctx, x, y, r, opts) — the Earth with the Ordovician continents as
// simple shapes and the seas coloured with life once chapter 1 is passed (`life`: 0–1); session 16i: `fill` — the six
// eras' places (seas, coasts, forests, deserts, continents, poles) in their kingdoms' colours. No font glyphs (docs/icons.md).
// Used by ui/mentor.js, ui/results.js, ui/finale.js, ui/atlas.js and the menu.

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const OUT = 'rgba(10,20,30,0.85)';
  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  // the sign of a science, centred at (x, y), about s across
  function sign(kind, ctx, x, y, s) {
    circle(ctx, x, y, s * 0.55, '#0c1c2c', 'rgba(255,255,255,0.7)', Math.max(1, s * 0.06));
    ctx.lineWidth = Math.max(1, s * 0.08); ctx.strokeStyle = '#fff';
    if (kind === 'fossil') {
      // an ammonite: a spiral
      ctx.strokeStyle = '#e8c58a'; ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = s * 0.04 + a * s * 0.025; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.stroke();
    } else if (kind === 'flask') {
      ctx.fillStyle = '#7fd3ff'; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(x - s * 0.08, y - s * 0.32); ctx.lineTo(x - s * 0.08, y - s * 0.08); ctx.lineTo(x - s * 0.3, y + s * 0.28);
      ctx.lineTo(x + s * 0.3, y + s * 0.28); ctx.lineTo(x + s * 0.08, y - s * 0.08); ctx.lineTo(x + s * 0.08, y - s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (kind === 'cell') {
      circle(ctx, x, y, s * 0.3, '#a5d6a7', '#fff', Math.max(1, s * 0.06));
      circle(ctx, x + s * 0.06, y - s * 0.04, s * 0.11, '#6a1b9a');
    } else if (kind === 'volcano') {
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath(); ctx.moveTo(x - s * 0.36, y + s * 0.28); ctx.lineTo(x - s * 0.1, y - s * 0.16); ctx.lineTo(x + s * 0.1, y - s * 0.16); ctx.lineTo(x + s * 0.36, y + s * 0.28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7043';
      ctx.beginPath(); ctx.moveTo(x - s * 0.1, y - s * 0.16); ctx.lineTo(x, y - s * 0.38); ctx.lineTo(x + s * 0.1, y - s * 0.16); ctx.closePath(); ctx.fill();
    }
  }

  // a mentor's portrait: a round badge (the mentor's colour), the coat, the face, the hair and maybe glasses
  Art.mentor = function (id, ctx, x, y, s) {
    const M = MENTORS[id] || MENTORS[MENTOR_IDS[0]], L = M.look, r = s / 2;
    ctx.save();
    circle(ctx, x, y, r, M.color);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    // the coat and the collar
    ctx.fillStyle = L.coat; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.75, r * 0.55, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * 0.18, y + r * 0.42); ctx.lineTo(x, y + r * 0.7); ctx.lineTo(x + r * 0.18, y + r * 0.42); ctx.stroke();
    // long hair behind the head
    if (L.style === 'long') { ctx.fillStyle = L.hair; ctx.beginPath(); ctx.ellipse(x, y + r * 0.02, r * 0.42, r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); }
    // the neck and the head
    ctx.fillStyle = L.skin;
    ctx.fillRect(x - r * 0.1, y + r * 0.15, r * 0.2, r * 0.3);
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.08, r * 0.3, r * 0.36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // the hair
    ctx.fillStyle = L.hair;
    if (L.style === 'bun') {
      circle(ctx, x, y - r * 0.5, r * 0.15, L.hair);
      ctx.beginPath(); ctx.ellipse(x, y - r * 0.26, r * 0.31, r * 0.2, 0, Math.PI, 0); ctx.fill();
    } else if (L.style === 'bald') {
      ctx.beginPath(); ctx.ellipse(x - r * 0.28, y - r * 0.1, r * 0.06, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + r * 0.28, y - r * 0.1, r * 0.06, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      // a moustache
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.08, r * 0.14, r * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(x, y - r * 0.27, r * 0.32, r * 0.2, 0, Math.PI, 0); ctx.fill();
      if (L.style === 'long') { ctx.fillRect(x - r * 0.33, y - r * 0.27, r * 0.08, r * 0.45); ctx.fillRect(x + r * 0.25, y - r * 0.27, r * 0.08, r * 0.45); }
    }
    // the eyes and the smile
    ctx.fillStyle = '#1b1b1b';
    circle(ctx, x - r * 0.11, y - r * 0.08, r * 0.035, '#1b1b1b');
    circle(ctx, x + r * 0.11, y - r * 0.08, r * 0.035, '#1b1b1b');
    ctx.strokeStyle = '#7a3b2e'; ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.beginPath(); ctx.arc(x, y + (L.style === 'bald' ? r * 0.12 : r * 0.06), r * 0.1, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    if (L.glasses) {
      ctx.strokeStyle = '#263238'; ctx.lineWidth = Math.max(1, s * 0.03);
      circle(ctx, x - r * 0.12, y - r * 0.08, r * 0.09, null, '#263238', Math.max(1, s * 0.03));
      circle(ctx, x + r * 0.12, y - r * 0.08, r * 0.09, null, '#263238', Math.max(1, s * 0.03));
      ctx.beginPath(); ctx.moveTo(x - r * 0.03, y - r * 0.08); ctx.lineTo(x + r * 0.03, y - r * 0.08); ctx.stroke();
    }
    ctx.restore();
    circle(ctx, x, y, r, null, 'rgba(255,255,255,0.8)', Math.max(1.5, s * 0.04));
    sign(L.sign, ctx, x + r * 0.7, y + r * 0.62, s * 0.34);
  };

  // the Earth in the Ordovician: the ocean, Gondwana in the south and the small continents (Laurentia, Baltica,
  // Siberia) near the equator; the ice cap at the South Pole once the glaciation came. opts: { life (0–1: the seas
  // glow with life), ice (true: the ice cap) }
  const LANDS = [
    // [cx, cy, rx, ry, rotation] in the globe's radius
    [-0.15, 0.55, 0.62, 0.32, -0.2],   // Gondwana
    [0.42, 0.25, 0.2, 0.14, 0.4],      // Gondwana's arm
    [-0.45, -0.1, 0.2, 0.16, 0.3],     // Laurentia
    [0.1, -0.05, 0.14, 0.1, -0.5],     // Baltica
    [0.45, -0.38, 0.15, 0.11, 0.2]     // Siberia
  ];
  Art.globe = function (ctx, x, y, r, opts) {
    const o = opts || {};
    ctx.save();
    const sea = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    sea.addColorStop(0, '#4aa3d8'); sea.addColorStop(1, '#123e66');
    circle(ctx, x, y, r, sea);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    // life in the seas: soft green glows along the coasts
    if (o.life > 0) {
      ctx.globalAlpha = Math.min(1, o.life) * 0.75;
      for (const [cx, cy, rx, ry, rot] of LANDS) {
        ctx.fillStyle = '#5fe0a0';
        ctx.beginPath(); ctx.ellipse(x + cx * r, y + cy * r, (rx + 0.12) * r, (ry + 0.12) * r, rot, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (const [cx, cy, rx, ry, rot] of LANDS) {
      ctx.fillStyle = '#b59a6a'; ctx.strokeStyle = 'rgba(40,30,15,0.6)'; ctx.lineWidth = Math.max(1, r * 0.02);
      ctx.beginPath(); ctx.ellipse(x + cx * r, y + cy * r, rx * r, ry * r, rot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (o.ice) { ctx.fillStyle = 'rgba(240,250,255,0.92)'; ctx.beginPath(); ctx.ellipse(x - r * 0.1, y + r * 0.85, r * 0.55, r * 0.3, 0, 0, Math.PI * 2); ctx.fill(); }
    if (o.fill) globeFill(ctx, x, y, r, o.fill, o.colors || GLOBE_COLORS());
    // the shading of a sphere
    const sh = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r * 1.05);
    sh.addColorStop(0, 'rgba(255,255,255,0.12)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    circle(ctx, x, y, r, null, 'rgba(255,255,255,0.35)', Math.max(1, r * 0.02));
  };
  // session 16i (the finale "Life on the whole Earth", spec/chapter6.md › 15.1; the Earth screen, spec/world.md › The goal
  // of the game): life fills the globe era by era — opts.fill: six shares 0–1, one per chapter (the seas, the coasts, the
  // forests, the deserts, the continents, the poles), each in its colour (opts.colors; by default each era's `globe`
  // kingdom, data/chapters.js ERAS). Drawn inside the globe's clip, under its shading.
  const GLOBE_COLORS = () => (typeof ERAS !== 'undefined' ? ERAS : []).map((e) => (KINGDOMS[e.globe] || {}).color || '#5fe0a0');
  const FORESTS = [[-0.42, 0.42, 0.16, 0.08, -0.2], [-0.45, -0.14, 0.09, 0.06, 0.3], [0.1, -0.06, 0.07, 0.05, -0.5], [0.4, 0.22, 0.08, 0.05, 0.4]];
  const DESERTS = [[-0.05, 0.6, 0.2, 0.1, -0.2], [0.44, -0.4, 0.08, 0.05, 0.2]];
  function globeFill(ctx, x, y, r, fill, colors) {
    const a = (i) => Math.max(0, Math.min(1, fill[i] || 0));
    const blob = (list, grow) => { ctx.beginPath(); for (const [cx, cy, rx, ry, rot] of list) { ctx.moveTo(x + cx * r + (rx + grow) * r, y + cy * r); ctx.ellipse(x + cx * r, y + cy * r, (rx + grow) * r, (ry + grow) * r, rot, 0, Math.PI * 2); } };
    // the seas: a glow of life round every coast and plankton specks over the open water
    if (a(0)) {
      ctx.globalAlpha = a(0) * 0.55; ctx.fillStyle = colors[0]; blob(LANDS, 0.13); ctx.fill();
      ctx.globalAlpha = a(0) * 0.9;
      for (let i = 0; i < 22; i++) { const px = x + r * (((i * 37) % 100) / 50 - 1), py = y + r * (((i * 61) % 100) / 50 - 1); if (Math.hypot(px - x, py - y) < r * 0.95) { ctx.beginPath(); ctx.arc(px, py, Math.max(1, r * 0.022), 0, Math.PI * 2); ctx.fill(); } }
    }
    // the continents: the whole land tinted
    if (a(4)) { ctx.globalAlpha = a(4) * 0.5; ctx.fillStyle = colors[4]; blob(LANDS, 0); ctx.fill(); }
    // the forests and the deserts: patches inside the land
    if (a(2)) { ctx.globalAlpha = a(2) * 0.95; ctx.fillStyle = colors[2]; blob(FORESTS, 0); ctx.fill(); }
    if (a(3)) { ctx.globalAlpha = a(3) * 0.95; ctx.fillStyle = colors[3]; blob(DESERTS, 0); ctx.fill(); }
    // the coasts: a band along every shore
    if (a(1)) { ctx.globalAlpha = a(1); ctx.strokeStyle = colors[1]; ctx.lineWidth = Math.max(1.5, r * 0.045); for (const [cx, cy, rx, ry, rot] of LANDS) { ctx.beginPath(); ctx.ellipse(x + cx * r, y + cy * r, rx * r, ry * r, rot, 0, Math.PI * 2); ctx.stroke(); } }
    // the poles: both ice caps, ringed with life
    if (a(5)) {
      ctx.globalAlpha = a(5);
      for (const [py, ry] of [[-0.92, 0.22], [0.9, 0.26]]) {
        ctx.fillStyle = 'rgba(240,250,255,0.95)'; ctx.beginPath(); ctx.ellipse(x, y + py * r, r * 0.5, r * ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = colors[5]; ctx.lineWidth = Math.max(1.5, r * 0.04); ctx.stroke();
        ctx.fillStyle = colors[5];
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(x + i * r * 0.14, y + py * r + (py < 0 ? r * 0.1 : -r * 0.1), Math.max(1.2, r * 0.025), 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
  }
})();
