'use strict';

// Kingdoms of Life — the mentors' portraits and the Earth of the Earth screen (spec/learning.md › Mentors, spec/world.md
// › The goal of the game), schematic like the rest of art/: Art.mentor(id, ctx, x, y, s) — a round badge with a face,
// hair, glasses and a lab coat (data/mentors.js `look`) and the sign of the mentor's science in the corner (a fossil
// shell, a flask, a cell, a volcano); Art.globe(ctx, x, y, r, opts) — the Earth with the Ordovician continents as
// simple shapes and the seas coloured with life once chapter 1 is passed (`life`: 0–1). No font glyphs (docs/icons.md).
// Used by ui/mentor.js, ui/results.js and the menu.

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
    // the shading of a sphere
    const sh = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r * 1.05);
    sh.addColorStop(0, 'rgba(255,255,255,0.12)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    circle(ctx, x, y, r, null, 'rgba(255,255,255,0.35)', Math.max(1, r * 0.02));
  };
})();
