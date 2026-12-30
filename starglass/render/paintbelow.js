'use strict';

// Starglass — the look of the Underside (session 4a): the same painter (render/paint.js) with other matter and another light. Nothing here is snow under a
// sky: the floor is rime on old stone, the walls are old ice that goes on for ever, and what light there is comes from two places: from below, out of moss,
// fungi and still water, and from above, through the ceiling. The ceiling is not drawn as a roof: one sees the land above by the light it lets through. Under a
// lake a net of blue light moves over the floor, under open snow it is faintly grey, under a forest and under mountains it is dark.
// Used by Paint.region (kind, ceiling, shade) and Paint.overview (map). `Q` is where kind() leaves its answer: colour, height, shade, own light.
const PaintBelow = (() => {
  const { min, max, exp, abs } = Math;
  const Q = new Float32Array(9);                    // r g b · dz · shade · er eg eb (own light) · up (rise of a wall, px)
  const ss = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
  //            rime floor      glow moss       glass fungi     roots           old ice         black ice       still water     silt            paving
  const MID = [[66, 70, 122], [40, 72, 92], [62, 58, 112], [40, 34, 62], [38, 40, 84], [28, 46, 92], [10, 22, 54], [54, 58, 88], [84, 80, 112]];
  const MAP = [[82, 88, 144], [52, 112, 118], [96, 82, 146], [58, 48, 82], [30, 30, 66], [66, 104, 158], [22, 54, 108], [72, 78, 110], [110, 104, 136]];

  // S: Paint's sampler, T: its textures; D: how deep in a wall (tiles); raw: how much of the place is this kind
  function kind(t, x, y, n1, n2, n3, n4, b, b2, D, raw, S, T) {
    const m = MID[t]; let r = m[0], g = m[1], bl = m[2], dz = 0, sh = 0, er = 0, eg = 0, eb = 0, up = 0;
    if (t === T_SNOW) {                             // rime: blown into long low ridges, a glint here and there
      const drift = S(T.R, x * 0.5 + y * 0.42, y * 0.9 - x * 0.3), far = S(T.F, x * 0.12 + 40, y * 0.13 + 9), rime = ss(-0.05, 0.5, n4 + drift * 0.35 + b * 0.12);
      r += far * 16 + b2 * 8 + rime * 40; g += far * 18 + b2 * 8 + rime * 42; bl += far * 18 + b2 * 9 + rime * 42; dz = drift * 2.2 + n3 * 1.3 + rime * 1.6 + b * 0.25;
    } else if (t === T_HEATH) {                      // moss that glows a little, most in its hollows
      const tuft = S(T.F, x * 2.5, y * 2.8), pad = ss(-0.12, 0.42, S(T.F, x * 0.6 + 120, y * 0.66 + 40) + n3 * 0.3), spark = ss(0.42, 0.72, S(T.F, x * 3.7 + 11, y * 3.9 + 71));
      r += tuft * 9 + b2 * 7; g += tuft * 14 + b2 * 9 + pad * 24; bl += tuft * 9 + b2 * 8 + pad * 14; dz = tuft * 1.6 + pad * 2.4 + b * 0.25;
      eg = pad * (15 + tuft * 12) + spark * 46 * pad; eb = pad * (18 + tuft * 9) + spark * 40 * pad; er = spark * 12 * pad;
    } else if (t === T_WOOD) {                       // the floor under the glass fungi: threads, and rings of light where they come up
      const thread = S(T.R, x * 1.1 + n4 * 12, y * 1.0 + n3 * 12), ring = S(T.F, x * 0.7 + 300, y * 0.76 + 17);
      const lit = ss(0.62, 0.95, thread) * ss(-0.2, 0.35, ring);
      r += b2 * 9 + thread * 9 + ring * 14; g += b2 * 8 + thread * 7 + ring * 8; bl += b2 * 9 + thread * 10 + ring * 16; dz = thread * 1.8 + n3 * 1.5;
      er = lit * 58 + ss(0.1, 0.5, ring) * 10; eg = lit * 26 + ss(0.1, 0.5, ring) * 4; eb = lit * 74 + ss(0.1, 0.5, ring) * 18;
    } else if (t === T_THICKET) {                    // roots that came through the ceiling, laid over one another
      const a1 = S(T.R, x * 0.8 + n2 * 22, y * 0.34 + n1 * 18), a2 = S(T.R, x * 0.42 + n1 * 20 + 90, y * 0.95 + n2 * 14 + 33), top = max(a1, a2 - 0.12);
      r += top * 44 + b * 8; g += top * 32 + b * 6; bl += top * 34 + b * 6; dz = top * 5.5 + b * 0.4; sh = -max(0, 0.1 - top) * 0.5;
    } else if (t === T_MOUNTAIN) {                    // old ice: a lit edge, a dark inside with veins, strata that run on under everything
      const strata = S(T.R, x * 0.2 + n2 * 16, y * 0.52 + n1 * 26), vein = S(T.C, x * 0.42 + n3 * 18 + 70, y * 0.5 + n4 * 18), edge = exp(-D / 0.5), deep = 1 - exp(-max(0, D - 0.7) / 1.5);
      r += edge * 34 + strata * 9 * (1 - deep * 0.4) - deep * 19 + b2 * 4; g += edge * 52 + strata * 10 * (1 - deep * 0.4) - deep * 20 + b2 * 4; bl += edge * 74 + strata * 13 * (1 - deep * 0.4) - deep * 34 + b2 * 6;
      const v = (1 - ss(0.01, 0.085, vein)) * ss(-0.05, 0.4, n2 + n4 * 0.5); er = v * 10; eg = v * 24; eb = v * 38;
      const De = 1 - exp(-D / 0.42), r1 = S(T.R, x * 0.55 + n4 * 5, y * 0.4 + n3 * 5); up = ss(0.02, 0.4, D) * De * (31 + r1 * 9 + strata * 4 * (1 - deep));
      dz = n3 * 1.2 + strata * 1.4 + b * 0.2;
    } else if (t === T_ICE) {                         // black ice: one looks into it, not at it
      const ck = S(T.C, x * 0.72 + n3 * 15, y * 0.86 + n4 * 15), sheen = S(T.F, (x + y) * 0.2, (x - y) * 0.86 + 40), rime = ss(0.2, 0.5, n1 * 0.7 + n4 * 0.7 + b * 0.12);
      const crack = (1 - ss(0.012, 0.06, ck)) * ss(-0.3, 0.2, n2 + n4 * 0.4), deep = ss(0.45, 1, raw);
      r += sheen * 16 + rime * 46 - deep * 8; g += sheen * 26 + rime * 54 - deep * 8; bl += sheen * 34 + rime * 52 - deep * 4; dz = rime * 1.8 - crack * 0.8;
      er = crack * 30; eg = crack * 62; eb = crack * 78 + deep * 8;
    } else if (t === T_WATER) {                       // still water with its own slow lights, a bright thread along the edge
      const edge = raw + n3 * 0.05, line = ss(0.06, 0, abs(edge - 0.52)), deep = ss(0.5, 1, raw), spot = ss(0.34, 0.74, S(T.F, x * 0.46 + n4 * 8 + 210, y * 0.6 + n3 * 8)), gl = ss(0.25, 0.6, S(T.F, x * 0.8 + n4 * 10, y * 2.6));
      r += (1 - deep) * 18; g += (1 - deep) * 44 + gl * 14; bl += (1 - deep) * 46 + gl * 24; dz = -4;
      er = line * 40 + spot * deep * 10; eg = line * 120 + spot * deep * 58; eb = line * 126 + spot * deep * 74;
    } else if (t === T_BOG) {                         // silt: smooth tongues and flat pools
      const pool = ss(0.06, 0.26, S(T.F, x * 0.62 + 400, y * 1.15 + 130) + n3 * 0.12), rip = S(T.R, x * 0.5 + n4 * 9, y * 2.1 + n3 * 9);
      r += b2 * 7 + rip * 9 - pool * 32; g += b2 * 7 + rip * 9 - pool * 22; bl += b2 * 7 + rip * 9 - pool * 24; dz = (1 - pool) * (1.2 + rip * 1.1); eg = pool * 7; eb = pool * 9;
    } else {                                         // the paving of the drowned town: stones of uneven size, silt lies over a part of them
      const cx = x + n3 * 7 + n1 * 10, cy = y + n4 * 7 + n2 * 10, st = S(T.C, cx * 6.1, cy * 6.9), tint = S(T.F, x * 0.9 + 33, y * 0.95 + 81), silt = ss(-0.3, 0.2, n2 * 0.8 + n4 * 0.8 + b * 0.12 + S(T.F, x * 0.2 + 500, y * 0.22) * 0.5);
      const gap = 1 - ss(0.05, 0.3, st), on = 1 - silt * 0.85;
      r += b2 * 9 + tint * 16 - gap * 30 * on - silt * 22; g += b2 * 8 + tint * 14 - gap * 29 * on - silt * 16; bl += b2 * 9 + tint * 12 - gap * 26 * on - silt * 8; dz = (st * 2.1 - 1) * on + n3 * 0.8;
    }
    Q[0] = r; Q[1] = g; Q[2] = bl; Q[3] = dz; Q[4] = sh; Q[5] = er; Q[6] = eg; Q[7] = eb; Q[8] = up;
  }

  // what comes through the ceiling: water, wood and rock are how much of each lies above this place, `under` how much is wall here. Adds to Q's own light
  function ceiling(x, y, n1, n2, n3, n4, water, wood, rock, under, S, T) {
    const c1 = S(T.R, x * 0.44 + n3 * 14, y * 0.62 + n4 * 14), c2 = S(T.R, y * 0.5 + n4 * 12 + 200, x * 0.4 + n3 * 12 + 90), net = ss(0.38, 1, max(c1, c2)) * 0.8 + ss(0.5, 1.1, c1 * 0.5 + c2 * 0.5 + 0.35) * 0.4;
    const k = 1 - under * 0.62, w = ss(0.18, 0.8, water + n3 * 0.05), shore = ss(0.24, 0, abs(water - 0.5)) * 0.5;
    const land = max(0, 1 - water - wood * 0.9 - rock) * ss(-0.4, 0.5, S(T.F, x * 0.16 + 60, y * 0.17 + 25) + n1 * 0.25);
    Q[5] = k * (w * (12 + net * 40) + shore * 16 + land * 7); Q[6] = k * (w * (30 + net * 74) + shore * 34 + land * 9); Q[7] = k * (w * (48 + net * 84) + shore * 46 + land * 15);
    Q[4] = -rock * 0.1 - wood * 0.07;
  }

  // ── what stands down there (render/ground.js calls it for the lower layer): fungi and roots thick where nobody walks, single ones elsewhere ──
  function plant({ scatter, matAt, toneAt, free, onRoad, add, w, h }) {
    const wall = (x, y) => { const m = matAt(x, y); return m === T_MOUNTAIN || m === -1; }, open = (x, y) => { const m = matAt(x, y); return m !== T_MOUNTAIN && m !== T_WATER && m !== -1; };
    scatter(0.92, 0.37, 811, (x, y, a, b, c) => {       // the tangle: roots with fungi between them
      const X = min(w - 0.05, max(0.05, x)), Y = min(h - 0.05, max(0.05, y)); if (matAt(X, Y) !== T_THICKET || !free(x, y) || onRoad(x, y)) return;
      const g = Paint.noise(x * 8 + 50, y * 8); add(b < 0.5 ? 'hangroot' : b < 0.72 + g * 0.2 ? 'glasstree' : b < 0.92 ? 'glasscap' : 'shards', x, y, c, 0.72 + a * 0.36, a < 0.5);
    });
    scatter(1.32, 0.6, 821, (x, y, a, b, c) => {        // the open floor
      const m = matAt(x, y); if (m === -1 || m === T_THICKET || m === T_MOUNTAIN || m === T_WATER || !free(x, y) || onRoad(x, y)) return;
      const g = Paint.noise(x * 9 + 300, y * 9 + 40), dull = toneAt(x, y) > 0.45, f = c < 0.5;
      if (m === T_WOOD) { if (a < 0.62 + g * 0.3) add(b < 0.16 ? 'glasstree' : b < 0.72 ? 'glasscap' : b < 0.82 ? 'hangroot' : b < 0.92 ? 'shards' : 'icestone', x, y, c, 0.62 + b * 0.36, f); }
      else if (m === T_HEATH) { if (a < 0.2 + g * 0.24) add(b < 0.5 ? 'glasscap' : b < 0.8 ? 'icestone' : 'reedlight', x, y, c, 0.5 + b * 0.35, f); }
      else if (m === T_SNOW) { if (a < 0.13 + g * 0.3) add(b < 0.42 ? 'icestone' : b < 0.8 ? 'shards' : dull ? 'icestone' : 'glasscap', x, y, c, 0.5 + b * 0.42, f); }
      else if (m === T_ICE) { if (a < 0.07 + g * 0.12) add('shards', x, y, c, 0.5 + b * 0.5, f); }
      else if (m === T_BOG) { if (a < 0.44 + g * 0.2) add(b < 0.74 ? 'reedlight' : 'icestone', x, y, c, 0.7 + b * 0.4, f); }
      else if (m === T_GRAVEL && a < 0.24 + g * 0.12) add(b < 0.32 ? 'drownlamp' : b < 0.62 ? 'icestone' : b < 0.8 ? 'shards' : 'glasscap', x, y, c, b < 0.32 ? 0.8 + c * 0.2 : 0.55 + b * 0.4, f);
    });
    // the houses of the town, one here and there on its paving; roots and shards along the foot of the walls, roots most where a wall is to the north
    scatter(2.5, 0.24, 831, (x, y, a, b, c) => { if (matAt(x, y) === T_GRAVEL && matAt(x, y - 1) !== T_MOUNTAIN && a < 0.8 && free(x, y) && !onRoad(x, y) && !onRoad(x - 0.8, y) && !onRoad(x + 0.8, y)) add('oldwall', x, y, c, 0.78 + b * 0.28, b < 0.5); });
    scatter(0.9, 0.83, 841, (x, y, a, b, c) => {
      if (!open(x, y) || a > 0.5 || !free(x, y) || onRoad(x, y)) return; const north = wall(x, y - 0.6), side = wall(x - 0.6, y) || wall(x + 0.6, y);
      if (!north && !side) return; const root = north && Paint.noise(x * 5 + 700, y * 5) > 0.12;
      if (root ? b < 0.6 : b < 0.72) add(root ? 'hangroot' : b < 0.36 ? 'shards' : 'icestone', x, y, c, root ? 0.6 + b * 0.5 : 0.45 + b * 0.75, c < 0.5);
    });
  }
  // the smallest things, single strokes at (x, y): lit moss, pale stalks in the silt, pebbles and glints
  function stroke(g, t, x, y, a, b, i, j) {
    const { css } = Brush;
    if ((t === T_HEATH && a < 0.5) || (t === T_WOOD && a < 0.16)) {
      const wood = t === T_WOOD, col = wood ? [168, 126, 226] : b < 0.5 ? [84, 178, 170] : [66, 132, 158];
      for (let k = 0, q = 2 + Math.floor(b * 3); k < q; k++) { const o = (k - q / 2) * 2 + b, tall = 2.6 + 3.6 * hash2(k, i + j, 37); g.strokeStyle = css(col, 0.75); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + o, y); g.lineTo(x + o + b * 1.4, y - tall); g.stroke(); if (hash2(k, i * 3 + j, 38) < 0.4) { g.fillStyle = css(wood ? [246, 224, 255] : [206, 255, 240], 0.9); g.fillRect(x + o + b * 1.4 - 0.7, y - tall - 0.9, 1.5, 1.5); } }
    } else if (t === T_BOG && a < 0.2) { g.lineWidth = 0.9; for (let k = 0, q = 1 + Math.floor(b * 2.6); k < q; k++) { const r = hash2(k, i * 5 + j, 39), l = 2.5 + 7 * r, o = (k - 1) * (1.4 + r * 1.6); g.strokeStyle = css([104, 122, 162], 0.3 + 0.35 * r); g.beginPath(); g.moveTo(x + o, y + r); g.quadraticCurveTo(x + o + (r - 0.5) * 2, y - l * 0.6, x + o + (hash2(k, i + j * 7, 40) - 0.5) * 7, y - l); g.stroke(); } }
    else if ((t === T_GRAVEL && a < 0.2) || (t === T_SNOW && a > 0.955)) { const r = 1 + b * 2; g.fillStyle = css([14, 14, 46], 0.45); g.beginPath(); g.ellipse(x + r * 0.5, y + r * 0.4, r * 1.2, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = css([88, 90, 136]); g.beginPath(); g.ellipse(x, y, r, r * 0.7, b, 0, 7); g.fill(); g.fillStyle = css([170, 194, 236], 0.7); g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.3, r * 0.5, r * 0.25, 0, 0, 7); g.fill(); }
    else if ((t === T_SNOW || t === T_ICE) && a < 0.09) { g.fillStyle = 'rgba(214,236,255,' + (0.35 + b * 0.5) + ')'; g.fillRect(x, y, 1.1, 1.1); }
  }
  return { Q, MID, MAP, kind, ceiling, plant, stroke };
})();
