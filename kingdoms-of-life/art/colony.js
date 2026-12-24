'use strict';

// Kingdoms of Life — the pictures of the town screen (ui/colony.js, session 7a): the colony's biome as a backdrop
// (water in the biome's colour, light rays where there is light, the sea floor) and one schematic picture per building,
// drawn with simple shapes and strong outlines so it reads at phone size (spec/tech.md › Prototype graphics). No font
// glyphs on the canvas (docs/icons.md). Every building is centred at (cx, cy) and fits a square of size s (CSS px).
// Real art replaces these later behind the same API: Art.townScene(ctx, w, h, biome), Art.building(key, ctx, cx, cy,
// s, opts). Used by ui/colony.js (and the Town tool button through Art.colony in art/objects.js).

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const OUT = 'rgba(10,20,30,0.85)';
  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  // a colour a bit darker or lighter (#rrggbb, k < 1 darker)
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  // a mound of sand the building stands on
  function mound(ctx, x, y, s, color) {
    ctx.fillStyle = color || '#c9b98f'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.34, s * 0.42, s * 0.11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // the backdrop: water of the biome, light from above where there is light, the sea floor with pebbles
  Art.townScene = function (ctx, w, h, biome) {
    const B = BIOMES[biome] || { color: '#3a7ca5', light: 1 };
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, shade(B.color, 1.15)); g.addColorStop(1, shade(B.color, 0.55));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if ((B.light || 0) > 0) {
      ctx.fillStyle = 'rgba(255,255,230,0.07)';
      for (let i = 0; i < 6; i++) {
        const x = w * (0.08 + i * 0.17);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w * 0.05, 0); ctx.lineTo(x + w * 0.11, h); ctx.lineTo(x + w * 0.02, h); ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(214,196,150,0.35)';
    ctx.beginPath(); ctx.moveTo(0, h * 0.86);
    for (let x = 0; x <= w; x += w / 12) ctx.lineTo(x, h * (0.84 + 0.03 * Math.sin(x / 37)));
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 18; i++) circle(ctx, (i * 97.3) % w, h * (0.9 + 0.06 * ((i * 7) % 3) / 2), 2 + (i % 3), 'rgba(90,80,60,0.35)');
  };

  const DRAW = {
    // (session 15d: the Colony Centre's picture grows with its level, as the colony does on the map)
    centre(ctx, x, y, s, o) { Art.colony({ capital: o.capital !== false, b: { centre: o.lvl || 1 } }, ctx, x, y + s * 0.04, s * 1.05, o.color || '#ff8a50'); },
    garden(ctx, x, y, s) {
      mound(ctx, x, y, s);
      // fronds of algae swaying up, a little sun of light over them
      circle(ctx, x + s * 0.27, y - s * 0.3, s * 0.1, '#ffd54a', OUT, Math.max(1, s * 0.025));
      ctx.lineCap = 'round';
      for (const [dx, h, c] of [[-0.22, 0.55, '#4caf50'], [-0.06, 0.7, '#66bb6a'], [0.1, 0.6, '#388e3c'], [0.24, 0.45, '#81c784']]) {
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * 0.1);
        const bx = x + dx * s, by = y + s * 0.32;
        const path = () => { ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - s * 0.12, by - h * s * 0.5, bx + s * 0.04, by - h * s); };
        path(); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = Math.max(2, s * 0.07); path(); ctx.stroke();
      }
    },
    ventBacteria(ctx, x, y, s) {
      mound(ctx, x, y, s, '#6b5f58');
      // a black smoker: a chimney with dark smoke, bacteria dots round its mouth
      ctx.fillStyle = '#3e3430'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.moveTo(x - s * 0.16, y + s * 0.32); ctx.lineTo(x - s * 0.08, y - s * 0.12); ctx.lineTo(x + s * 0.08, y - s * 0.12); ctx.lineTo(x + s * 0.16, y + s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const [dx, dy, r] of [[0, -0.22, 0.09], [0.06, -0.34, 0.11], [-0.03, -0.42, 0.08]]) circle(ctx, x + dx * s, y + dy * s, r * s, 'rgba(40,40,40,0.85)');
      for (const [dx, dy] of [[-0.12, -0.08], [0.13, -0.02], [-0.18, 0.1], [0.2, 0.15]]) circle(ctx, x + dx * s, y + dy * s, s * 0.035, '#ffcc80', OUT, 1);
    },
    protein(ctx, x, y, s) {
      mound(ctx, x, y, s);
      // a shell workshop with a folded chain of amino-acid beads coming out
      ctx.fillStyle = '#e0c3a0'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.32); ctx.lineTo(x - s * 0.3, y - s * 0.05); ctx.lineTo(x - s * 0.05, y - s * 0.2); ctx.lineTo(x - s * 0.05, y - s * 0.05);
      ctx.lineTo(x + s * 0.2, y - s * 0.2); ctx.lineTo(x + s * 0.2, y + s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
      const cols = ['#ef5350', '#ffca28', '#42a5f5', '#66bb6a', '#ab47bc', '#ff7043'];
      const pts = [[0.1, 0.05], [0.22, -0.05], [0.3, -0.18], [0.24, -0.32], [0.1, -0.36], [-0.02, -0.3]];
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.beginPath(); pts.forEach(([dx, dy], i) => (i ? ctx.lineTo(x + dx * s, y + dy * s) : ctx.moveTo(x + dx * s, y + dy * s))); ctx.stroke();
      pts.forEach(([dx, dy], i) => circle(ctx, x + dx * s, y + dy * s, s * 0.06, cols[i], OUT, Math.max(1, s * 0.02)));
    },
    genes(ctx, x, y, s) {
      mound(ctx, x, y, s);
      // a vault: a rounded stone chamber with a double helix inside
      ctx.fillStyle = '#9fa8b8'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.beginPath(); ctx.moveTo(x - s * 0.28, y + s * 0.32); ctx.lineTo(x - s * 0.28, y - s * 0.1); ctx.quadraticCurveTo(x - s * 0.28, y - s * 0.4, x, y - s * 0.4);
      ctx.quadraticCurveTo(x + s * 0.28, y - s * 0.4, x + s * 0.28, y - s * 0.1); ctx.lineTo(x + s * 0.28, y + s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a3242'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.02, s * 0.17, s * 0.27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = Math.max(1.2, s * 0.04);
      for (const [c, ph] of [['#ba68c8', 0], ['#4dd0e1', Math.PI]]) {
        ctx.strokeStyle = c; ctx.beginPath();
        for (let t = 0; t <= 1.001; t += 0.05) { const px = x + Math.sin(t * Math.PI * 3 + ph) * s * 0.1, py = y - s * 0.21 + t * s * 0.46; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
      }
    },
    exchange(ctx, x, y, s) {
      mound(ctx, x, y, s);
      // a balance: two pans, an atom ball on one and a sugar ball on the other
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.3); ctx.lineTo(x, y - s * 0.3); ctx.moveTo(x - s * 0.32, y - s * 0.24); ctx.lineTo(x + s * 0.32, y - s * 0.24); ctx.stroke();
      for (const dx of [-0.32, 0.32]) {
        ctx.beginPath(); ctx.moveTo(x + dx * s, y - s * 0.24); ctx.lineTo(x + dx * s - s * 0.12, y + s * 0.02); ctx.moveTo(x + dx * s, y - s * 0.24); ctx.lineTo(x + dx * s + s * 0.12, y + s * 0.02); ctx.stroke();
        ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + s * 0.03, s * 0.15, s * 0.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      Art.atomBall('C', ctx, x - s * 0.32, y - s * 0.06, s * 0.08);
      circle(ctx, x + s * 0.32, y - s * 0.06, s * 0.08, '#ef5350', OUT, Math.max(1, s * 0.02));
    },
    incubator(ctx, x, y, s, o) {
      mound(ctx, x, y, s);
      // a big egg with a Leader's flag growing in it
      const g = ctx.createLinearGradient(x, y - s * 0.4, x, y + s * 0.3);
      g.addColorStop(0, '#fffde7'); g.addColorStop(1, '#ffe0b2');
      ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.04);
      ctx.beginPath(); ctx.ellipse(x, y - s * 0.03, s * 0.25, s * 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.03);
      ctx.beginPath(); ctx.moveTo(x - s * 0.04, y + s * 0.15); ctx.lineTo(x - s * 0.04, y - s * 0.2); ctx.stroke();
      ctx.fillStyle = o.color || '#ff8a50';
      ctx.beginPath(); ctx.moveTo(x - s * 0.04, y - s * 0.2); ctx.lineTo(x + s * 0.14, y - s * 0.13); ctx.lineTo(x - s * 0.04, y - s * 0.06); ctx.closePath(); ctx.fill(); ctx.stroke();
    },
    wall(ctx, x, y, s) {
      // session 8a: a curved wall of fan shells (calcium carbonate) on a stone footing
      ctx.fillStyle = '#a39a8c'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.44, s * 0.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const shell = (cx, cy, r) => {
        ctx.fillStyle = '#fff3e0'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
        ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.35); ctx.arc(cx, cy + r * 0.35, r, Math.PI * 1.1, Math.PI * 1.9); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#c8a27a'; ctx.lineWidth = Math.max(0.8, s * 0.018);
        for (let k = 1; k <= 3; k++) { const a = Math.PI * (1.1 + k * 0.2); ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.35); ctx.lineTo(cx + Math.cos(a) * r * 0.95, cy + r * 0.35 + Math.sin(a) * r * 0.95); ctx.stroke(); }
      };
      for (const [dx, dy] of [[-0.3, 0.18], [-0.1, 0.18], [0.1, 0.18], [0.3, 0.18]]) shell(x + dx * s, y + dy * s, s * 0.14);
      for (const [dx, dy] of [[-0.2, 0.02], [0, 0.02], [0.2, 0.02]]) shell(x + dx * s, y + dy * s, s * 0.14);
      shell(x, y - s * 0.14, s * 0.14);
    },
    // session 11c (chapter 2): the Plant Meadow — Cooksonia, green forked stems with spore cups on a mound of soil; its
    // level 3, the Archaeopteris Grove, a tree with a real trunk of wood
    meadow(ctx, x, y, s, o) {
      mound(ctx, x, y, s, '#7a5c3e');
      ctx.lineCap = 'round';
      // session 12c: level 4, the Seed Meadow — a seed fern with plum-sized seeds and a young conifer
      if (o.lvl >= 4) {
        ctx.fillStyle = '#6d4c2f'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
        ctx.beginPath(); ctx.rect(x + s * 0.12, y + s * 0.02, s * 0.07, s * 0.3); ctx.fill(); ctx.stroke();
        for (const [w, ty] of [[0.26, -0.02], [0.2, -0.17], [0.13, -0.3]]) {
          ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.moveTo(x + s * 0.155 - w * s, y + (ty + 0.14) * s); ctx.lineTo(x + s * 0.155, y + (ty - 0.06) * s); ctx.lineTo(x + s * 0.155 + w * s, y + (ty + 0.14) * s); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * 0.08);
        ctx.beginPath(); ctx.moveTo(x - s * 0.18, y + s * 0.32); ctx.lineTo(x - s * 0.18, y - s * 0.12); ctx.stroke();
        ctx.strokeStyle = '#7cb342'; ctx.lineWidth = Math.max(1.6, s * 0.05);
        ctx.beginPath(); ctx.moveTo(x - s * 0.18, y + s * 0.32); ctx.lineTo(x - s * 0.18, y - s * 0.12); ctx.stroke();
        for (const sg of [-1, 1]) for (const k of [0, 1, 2]) {
          ctx.beginPath(); ctx.moveTo(x - s * 0.18, y - s * (0.1 - k * 0.12)); ctx.lineTo(x - s * 0.18 + sg * s * 0.17, y - s * (0.16 - k * 0.12)); ctx.stroke();
        }
        for (const [dx, dy] of [[-0.3, 0.06], [-0.06, 0.1]]) circle(ctx, x + dx * s, y + dy * s, s * 0.05, '#8e5a9b', OUT, Math.max(1, s * 0.02));
        return;
      }
      if (o.lvl >= 3) {
        ctx.fillStyle = '#6d4c2f'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
        ctx.beginPath(); ctx.moveTo(x - s * 0.06, y + s * 0.32); ctx.lineTo(x - s * 0.04, y - s * 0.1); ctx.lineTo(x + s * 0.04, y - s * 0.1); ctx.lineTo(x + s * 0.06, y + s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
        for (const [dx, dy, r, c] of [[-0.16, -0.18, 0.16, '#2e7d32'], [0.16, -0.18, 0.16, '#388e3c'], [0, -0.3, 0.18, '#43a047']]) circle(ctx, x + dx * s, y + dy * s, r * s, c, OUT, Math.max(1, s * 0.025));
        return;
      }
      for (const [dx, h] of [[-0.22, 0.5], [-0.02, 0.66], [0.2, 0.52]]) {
        const bx = x + dx * s, by = y + s * 0.32, top = by - h * s, fork = by - h * s * 0.6;
        for (const [c, w] of [[OUT, Math.max(3, s * 0.08)], ['#7cb342', Math.max(1.6, s * 0.05)]]) {
          ctx.strokeStyle = c; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, fork); ctx.lineTo(bx - s * 0.07, top); ctx.moveTo(bx, fork); ctx.lineTo(bx + s * 0.07, top); ctx.stroke();
        }
        for (const sx of [-0.07, 0.07]) circle(ctx, bx + sx * s, top, s * 0.045, '#c0ca33', OUT, Math.max(1, s * 0.02));
      }
    },
    // session 12c: the Peat Bog — dark swamp water with fallen trunks and moss sinking into brown peat
    peatBog(ctx, x, y, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.fillStyle = '#5d4632'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.18, s * 0.44, s * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3e5a55'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.1, s * 0.38, s * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // two fallen trunks with the scale-tree pattern
      for (const [dx, dy, a] of [[-0.08, 0.06, -0.25], [0.12, 0.14, 0.3]]) {
        ctx.save(); ctx.translate(x + dx * s, y + dy * s); ctx.rotate(a);
        ctx.fillStyle = '#8d6e4c'; ctx.beginPath(); ctx.rect(-s * 0.26, -s * 0.045, s * 0.52, s * 0.09); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6d5236'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(k * s * 0.09, 0, s * 0.02, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
      // moss tufts on the bank
      for (const dx of [-0.36, 0.34]) circle(ctx, x + dx * s, y + s * 0.02, s * 0.07, '#7cb342', OUT, Math.max(1, s * 0.02));
      // a bubble of the swamp
      circle(ctx, x - s * 0.22, y + s * 0.12, s * 0.025, 'rgba(255,255,255,0.7)');
    },
    // session 11c: Roots — a small plant above the ground and its roots spreading down to a drop of water
    roots(ctx, x, y, s) {
      ctx.fillStyle = '#7a5c3e'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.rect(x - s * 0.4, y - s * 0.12, s * 0.8, s * 0.46); ctx.fill(); ctx.stroke();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#7cb342'; ctx.lineWidth = Math.max(2, s * 0.06);
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.12); ctx.lineTo(x, y - s * 0.38); ctx.moveTo(x, y - s * 0.26); ctx.lineTo(x + s * 0.1, y - s * 0.36); ctx.stroke();
      ctx.strokeStyle = '#f3e5c8'; ctx.lineWidth = Math.max(1.2, s * 0.035);
      ctx.beginPath();
      for (const [ex, ey] of [[-0.26, 0.26], [-0.1, 0.3], [0.08, 0.28], [0.24, 0.2]]) { ctx.moveTo(x, y - s * 0.12); ctx.quadraticCurveTo(x + ex * s * 0.4, y + s * 0.05, x + ex * s, y + ey * s); }
      ctx.stroke();
      // a drop of water the roots reach
      ctx.fillStyle = '#4fc3f7'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      const dx = x + s * 0.27, dy = y + s * 0.12;
      ctx.beginPath(); ctx.moveTo(dx, dy - s * 0.1); ctx.quadraticCurveTo(dx + s * 0.07, dy, dx, dy + s * 0.05); ctx.quadraticCurveTo(dx - s * 0.07, dy, dx, dy - s * 0.1); ctx.fill(); ctx.stroke();
    },
    // session 12d: the Town Hall — a hall of bark and mud with two small towers and the kingdom's flag on its roof
    townHall(ctx, x, y, s, o) {
      mound(ctx, x, y, s, '#8d7a5a');
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.035);
      for (const dx of [-0.27, 0.27]) {
        ctx.fillStyle = '#a5845c'; ctx.beginPath(); ctx.rect(x + dx * s - s * 0.07, y - s * 0.12, s * 0.14, s * 0.44); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7a5c3e'; ctx.beginPath(); ctx.moveTo(x + dx * s - s * 0.1, y - s * 0.12); ctx.lineTo(x + dx * s, y - s * 0.26); ctx.lineTo(x + dx * s + s * 0.1, y - s * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#c9a877'; ctx.beginPath(); ctx.rect(x - s * 0.2, y - s * 0.02, s * 0.4, s * 0.34); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.moveTo(x - s * 0.25, y - s * 0.02); ctx.lineTo(x, y - s * 0.22); ctx.lineTo(x + s * 0.25, y - s * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3e2c1c'; ctx.beginPath(); ctx.moveTo(x - s * 0.07, y + s * 0.32); ctx.lineTo(x - s * 0.07, y + s * 0.16); ctx.quadraticCurveTo(x, y + s * 0.07, x + s * 0.07, y + s * 0.16); ctx.lineTo(x + s * 0.07, y + s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.22); ctx.lineTo(x, y - s * 0.44); ctx.stroke();
      ctx.fillStyle = o.color || '#ff8a50'; ctx.beginPath(); ctx.moveTo(x, y - s * 0.44); ctx.lineTo(x + s * 0.17, y - s * 0.38); ctx.lineTo(x, y - s * 0.31); ctx.closePath(); ctx.fill(); ctx.stroke();
    },
    nest(ctx, x, y, s, o) {
      // a ring of eggs in a nest of sand, the creature it raises above it
      ctx.fillStyle = '#b8a27a'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.42, s * 0.13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const dx of [-0.26, -0.09, 0.09, 0.26]) {
        ctx.fillStyle = '#fff8e1'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + s * 0.26, s * 0.07, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (o.unit && UNITS[o.unit]) Art.unit(o.unit, ctx, x, y - s * 0.08, s * 0.72);
    }
  };

  // opts: { color (the kingdom's), unit (a Nest's creature), capital (the centre's dome), dim (not built: a faint
  // outline of it) }
  Art.building = function (key, ctx, x, y, s, opts) {
    const o = opts || {}, f = DRAW[key] || (key.startsWith('nest') ? DRAW.nest : null);
    if (!f) return;
    ctx.save();
    if (o.dim) ctx.globalAlpha = 0.38;
    f(ctx, x, y, s, o);
    ctx.restore();
  };
})();
