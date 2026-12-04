'use strict';

// Sky Hub — render/scenery.js: the land's standing things, one map tile each (spec/contracts.md § 3): the trees of
// every country (pine, spruce, birch, olive, palm, cypress, low shrub), a tile of forest, a tile of town in the
// country's style by density (detached houses with gardens when sparse, terraces, then blocks of flats — red and
// yellow wooden houses with white corners in Scandinavia, colourful corrugated ones in Iceland, white cubes under
// terracotta or flat roofs by the Mediterranean), hills and mountains with snow caps by country (Norway's steeper).
// Each tile is drawn with its top corner at the context's origin, inside x ∈ [−32, 32], y ∈ [−tileHeight, 32];
// deterministic for its arguments. Snow (spec/contracts.md § 7, session 2 · art track): every function takes an extra
// last argument { snow } (0..1): the ground turns to the palette's snowGround, snow lies on the crowns of the pines,
// on the tiers of the spruces, the birches stand bare with snow on their twigs, the roofs of the town go white and
// the snow line of a mountain comes down. Uses render/art.js. Owner: session 1 · track B; snow session 2 · art track.
//
//   SceneryArt.tree(c, u, v, kind, scale, tone, { snow })   a tree standing at map point (u, v); tone −0.3..0.3
//   SceneryArt.treeAt(c, x, y, kind, scale, tone, snow)     the same at a screen point (snow a number)
//   SceneryArt.forestTile(c, palette, variant, { snow })    variant 0..7
//   SceneryArt.townTile(c, palette, variant, density, { snow })  density 0..1
//   SceneryArt.hillTile(c, palette, variant, { snow })   SceneryArt.mountainTile(c, palette, variant, height, { snow })
//   SceneryArt.tileHeight(kind, variant, height)            'forest' | 'town' | 'hill' | 'mountain' (height optional: 3)

const SceneryArt = (() => {
  const { P, poly, line, shade, mix, tint, rand, groundEllipse } = Art;
  const TAU = Math.PI * 2;
  const MOUNT_H = [0, 36, 54, 76];
  const SNOW = Art.SNOW, SNOW_SH = '#d9e1ea';
  // the snow of an options object ({ snow }) or a number
  const snowOf = (so) => Math.max(0, Math.min(1, (so && typeof so === 'object' ? +so.snow : +so) || 0));

  // ---------- trees (drawn in screen space at the foot x, y) ----------
  function blob(c, x, y, rx, ry, fill) { c.fillStyle = tint(fill); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function treeAt(c, x, y, kind, s, tone, snow) {
    const t = tone || 0, g = (col) => shade(col, t), sn = snowOf(snow);
    // a cap of snow on the upper part of a crown blob (inside the blob's own top, so the tree keeps its height)
    const cap = (bx, by, rx, ry) => { if (sn > 0.08) blob(c, bx - rx * 0.1, by - ry * 0.42, rx * (0.45 + 0.4 * sn), ry * (0.3 + 0.28 * sn), SNOW); };
    if (kind !== 'shrub') { c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(x + 3 * s, y + 0.5, 7 * s, 3 * s, 0, 0, TAU); c.fill(); }
    switch (kind) {
      case 'pine': {
        // a Scots pine: a tall bare trunk, orange near the top, a flat dark crown
        c.fillStyle = tint('#6a4a34'); c.fillRect(x - 1.2 * s, y - 22 * s, 2.4 * s, 22 * s);
        c.fillStyle = tint('#b36a3e'); c.fillRect(x - 0.9 * s, y - 30 * s, 1.8 * s, 12 * s);
        blob(c, x + 1.5 * s, y - 27 * s, 7.5 * s, 4.5 * s, g('#243c26'));
        blob(c, x - 3 * s, y - 30 * s, 6.5 * s, 4.2 * s, g('#2e4a30'));
        blob(c, x + 2.5 * s, y - 33 * s, 5.5 * s, 3.4 * s, g('#36573a'));
        blob(c, x - 4 * s, y - 22 * s, 3.8 * s, 2.4 * s, g('#2a452c'));
        blob(c, x - 4.5 * s, y - 31.5 * s, 2.6 * s, 1.6 * s, g('#4b6b44'));
        cap(x + 1.5 * s, y - 27 * s, 7.5 * s, 4.5 * s); cap(x - 3 * s, y - 30 * s, 6.5 * s, 4.2 * s); cap(x + 2.5 * s, y - 33 * s, 5.5 * s, 3.4 * s);
        if (sn > 0.3) cap(x - 4 * s, y - 22 * s, 3.8 * s, 2.4 * s);
        break;
      }
      case 'spruce': {
        c.fillStyle = tint('#4a3426'); c.fillRect(x - 1 * s, y - 5 * s, 2 * s, 5 * s);
        const tiers = 5;
        for (let i = 0; i < tiers; i++) {
          const yb = y - 3 * s - i * 5.6 * s, w = (8.5 - i * 1.4) * s, top = yb - 9 * s;
          poly(c, [[x, top], [x - w, yb], [x + w, yb]], g('#1f3a28'));
          poly(c, [[x, top], [x, yb + 0.5 * s], [x + w, yb]], g('#162b1d'));
          poly(c, [[x, top], [x - w * 0.55, yb - 2.5 * s], [x - w * 0.15, yb - 3 * s]], g('#2e5038'));
          // snow on the tier: its upper part white, lit on the left, in shade on the right
          if (sn > 0.08) {
            const k = 0.35 + 0.5 * sn, yy = top + (yb - top) * k;
            poly(c, [[x, top], [x - w * k * 0.95, yy + 0.6 * s], [x - w * k * 0.3, yy - 0.6 * s], [x, yy]], SNOW);
            poly(c, [[x, top], [x, yy], [x + w * k * 0.4, yy - 0.5 * s], [x + w * k * 0.9, yy + 0.4 * s]], SNOW_SH);
          }
        }
        break;
      }
      case 'birch': {
        c.fillStyle = tint('#eeeae0'); c.fillRect(x - 1 * s, y - 19 * s, 2 * s, 19 * s);
        c.fillStyle = tint('#2b2b2b');
        for (let i = 1; i < 5; i++) c.fillRect(x - 1 * s, y - i * 4.2 * s, (i % 2 ? 1.4 : 2) * s, 0.8 * s);
        if (sn > 0.3) {
          // a winter birch: bare, its branches and a haze of fine twigs, snow along the twigs
          for (const [dx, dy, ex, ey] of [[0, -14, -6, -24], [0, -16, 6, -25], [0, -19, -2, -31], [0, -12, 5, -18], [0, -11, -5, -16]])
            line(c, [[x + dx * s, y + dy * s], [x + ex * s, y + ey * s]], 0.7 * s, '#6e625a');
          c.save(); c.globalAlpha = 0.55;
          blob(c, x + 2 * s, y - 20 * s, 6.5 * s, 8 * s, '#8a7a6c');
          blob(c, x - 1.5 * s, y - 23 * s, 6 * s, 7.5 * s, '#9a8b7c');
          c.restore();
          blob(c, x - 2.5 * s, y - 27.5 * s, 3 * s, 1.4 * s, SNOW);
          blob(c, x + 2.5 * s, y - 25 * s, 2.6 * s, 1.1 * s, SNOW);
          blob(c, x - 4.5 * s, y - 21 * s, 2 * s, 0.9 * s, SNOW_SH);
        } else {
          blob(c, x + 2 * s, y - 20 * s, 6.5 * s, 8 * s, g('#5f8a3a'));
          blob(c, x - 1.5 * s, y - 23 * s, 6 * s, 7.5 * s, g('#78a24a'));
          blob(c, x - 3 * s, y - 26 * s, 3.5 * s, 3.6 * s, g('#9cc464'));
          cap(x - 1.5 * s, y - 23 * s, 6 * s, 7.5 * s * 0.6);
        }
        break;
      }
      case 'olive': {
        line(c, [[x, y], [x - 1.5 * s, y - 5 * s], [x + 0.5 * s, y - 9 * s]], 2.2 * s, '#6d5a44');
        line(c, [[x + 0.5 * s, y], [x + 2 * s, y - 6 * s]], 1.6 * s, '#6d5a44');
        blob(c, x + 1 * s, y - 11 * s, 9 * s, 5.5 * s, g('#6b7a4a'));
        blob(c, x - 1.5 * s, y - 13 * s, 7.5 * s, 4.8 * s, g('#8c9a63'));
        blob(c, x - 3.5 * s, y - 15 * s, 3.5 * s, 2.2 * s, g('#aeb886'));
        cap(x + 1 * s, y - 11 * s, 9 * s, 5.5 * s); cap(x - 1.5 * s, y - 13 * s, 7.5 * s, 4.8 * s);
        break;
      }
      case 'palm': {
        const tx = x + 3 * s, ty = y - 28 * s;
        c.strokeStyle = tint('#8a6a4a'); c.lineWidth = 2.2 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 1 * s, y - 16 * s, tx, ty); c.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.3, ex = tx + Math.cos(a) * 11 * s, ey = ty + Math.sin(a) * 4 * s + 5 * s;
          c.strokeStyle = tint(i % 2 ? g('#3f7a33') : g('#5a9a40')); c.lineWidth = 1.8 * s;
          c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 7 * s, ty + Math.sin(a) * 3 * s - 4 * s, ex, ey); c.stroke();
        }
        blob(c, tx, ty, 2 * s, 1.6 * s, '#5a4a2a');
        if (sn > 0.08) { blob(c, tx - 3 * s, ty - 1.5 * s, (2.5 + 2 * sn) * s, 1.2 * s, SNOW); blob(c, tx + 4 * s, ty - 0.5 * s, (2 + 1.5 * sn) * s, 1 * s, SNOW_SH); }
        break;
      }
      case 'cypress': {
        c.fillStyle = tint('#4a3426'); c.fillRect(x - 0.8 * s, y - 3 * s, 1.6 * s, 3 * s);
        const top = y - 34 * s, w = 4.6 * s;
        c.fillStyle = tint(g('#2d4a2a'));
        c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x - w * 1.5, y - 14 * s, x - w * 0.6, y - 2 * s); c.lineTo(x + w * 0.6, y - 2 * s); c.quadraticCurveTo(x + w * 1.5, y - 14 * s, x, top); c.fill();
        c.fillStyle = tint(g('#203a20'));
        c.beginPath(); c.moveTo(x, top); c.lineTo(x, y - 2 * s); c.lineTo(x + w * 0.6, y - 2 * s); c.quadraticCurveTo(x + w * 1.5, y - 14 * s, x, top); c.fill();
        c.fillStyle = tint(g('#3d6238'));
        c.beginPath(); c.ellipse(x - w * 0.45, y - 17 * s, w * 0.35, 9 * s, 0, 0, TAU); c.fill();
        if (sn > 0.08) {
          c.fillStyle = tint(SNOW);
          c.beginPath(); c.ellipse(x - w * 0.5, y - 19 * s, w * 0.28, (5 + 6 * sn) * s, -0.12, 0, TAU); c.fill();
          c.beginPath(); c.ellipse(x - w * 0.1, y - 29 * s, w * 0.22, 2.5 * s, 0, 0, TAU); c.fill();
        }
        break;
      }
      default: {
        // a low shrub (Iceland's scrub, the south's maquis)
        c.fillStyle = 'rgba(0,0,0,0.14)'; c.beginPath(); c.ellipse(x + 2 * s, y + 0.5, 6 * s, 2.4 * s, 0, 0, TAU); c.fill();
        blob(c, x + 2 * s, y - 3 * s, 4.2 * s, 3.2 * s, g('#56703c'));
        blob(c, x - 2 * s, y - 3.5 * s, 4 * s, 3.4 * s, g('#6b8a48'));
        blob(c, x - 0.5 * s, y - 6 * s, 3.2 * s, 2.6 * s, g('#7f9c58'));
        cap(x - 0.5 * s, y - 6 * s, 3.2 * s, 2.6 * s); cap(x + 2 * s, y - 3 * s, 4.2 * s, 3.2 * s);
      }
    }
  }
  function tree(c, u, v, kind, scale, tone, so) { const [x, y] = P(u, v, 0); treeAt(c, x, y, kind, scale || 1, tone || 0, snowOf(so)); }

  // the tile's ground diamond
  function diamond(c, fill, z) { poly(c, [P(0, 0, z || 0), P(1, 0, z || 0), P(1, 1, z || 0), P(0, 1, z || 0)], fill); }
  // a tree kind of the palette, the first the most common
  function pickTree(pal, r) {
    const t = pal.trees, x = r();
    if (t.length === 1) return t[0];
    return x < 0.55 ? t[0] : x < 0.85 || t.length === 2 ? t[1] : t[2 + Math.floor(r() * (t.length - 2))];
  }

  // ---------- forest ----------
  function forestTile(c, pal, variant, so) {
    const r = rand(1543 + (variant || 0) * 7919), sn = snowOf(so);
    const floor = sn > 0 ? mix(pal.forestFloor, pal.snowGround || SNOW, 0.85 * sn) : pal.forestFloor;
    diamond(c, floor);
    for (let i = 0; i < 5; i++) groundEllipse(c, 0.2 + r() * 0.6, 0.2 + r() * 0.6, 0.08 + r() * 0.1, 0.06 + r() * 0.08, 0.1, shade(floor, (r() - 0.5) * (0.18 - 0.1 * sn)));
    const scrub = pal.trees.length === 1 && pal.trees[0] === 'shrub';
    const n = scrub ? 7 : 4 + Math.floor(r() * 3), pts = [];
    for (let i = 0; i < n; i++) {
      // spread over the tile on a jittered grid so trees do not pile up
      const gx = i % 3, gy = Math.floor(i / 3) % 3;
      let u = 0.2 + gx * 0.3 + (r() - 0.5) * 0.18, v = 0.2 + gy * 0.3 + (r() - 0.5) * 0.18;
      u = Math.max(0.16, Math.min(0.86, u)); v = Math.max(0.16, Math.min(0.86, v));
      if (u + v > 1.7) { u -= 0.08; v -= 0.08; }
      pts.push({ u, v, kind: scrub ? 'shrub' : pickTree(pal, r), s: (scrub ? 1.1 : 0.8) + r() * 0.35, t: (r() - 0.5) * 0.18 });
    }
    pts.sort((p, q) => p.u + p.v - q.u - q.v);
    for (const p of pts) tree(c, p.u, p.v, p.kind, p.s, p.t, sn);
  }

  // ---------- town ----------
  const STOREY = 3.2 * Art.ZM;
  // a house of the country's style in a scene: footprint a0..a1 × b0..b1, ridge along `axis`
  function house(S, pal, r, a0, b0, a1, b1, storeys, axis) {
    const wall = pal.houseWalls[Math.floor(r() * pal.houseWalls.length)];
    const roof = pal.houseRoofs[Math.floor(r() * pal.houseRoofs.length)];
    const h = storeys * STOREY, trim = pal.houseTrim, style = pal.style;
    const win = (w) => {
      const n = Math.max(1, Math.round(w.len / 0.09));
      for (let j = 0; j < Math.ceil(storeys); j++) {
        const z0 = j * STOREY + 1, z1 = z0 + 2.6;
        for (let i = 0; i < n; i++) {
          const s0 = w.s0 + (w.len * (i + 0.3)) / n, s1 = w.s0 + (w.len * (i + 0.7)) / n;
          if (style !== 'med') w.rect(s0 - 0.006, s1 + 0.006, z0 - 0.5, z1 + 0.5, trim);
          w.rect(s0, s1, z0, z1, Art.isNight() && r() < 0.6 ? '!#ffd98a' : '#3d4b58');
          if (style === 'med') { w.rect(s0 - 0.012, s0, z0, z1, pal.accent); w.rect(s1, s1 + 0.012, z0, z1, pal.accent); }
        }
      }
      if (style !== 'med') { w.rect(w.s0, w.s0 + 0.012, 0, h, trim); w.rect(w.s1 - 0.012, w.s1, 0, h, trim); }
      if (style === 'iceland') for (let s = w.s0 + 0.02; s < w.s1; s += 0.025) w.rect(s, s + 0.004, 0, h, shade(wall, -0.12));
    };
    const flatRoof = style === 'med' && r() < pal.flatRoofs;
    S.box(a0, b0, a1, b1, 0, h, wall, { faces: { all: win }, top: flatRoof ? shade(wall, -0.06) : undefined, role: 'deco' });
    if (flatRoof) {
      // a roof terrace: a parapet line and a small stair hut
      S.box(a0 + 0.03, b0 + 0.03, a0 + 0.1, b0 + 0.1, h, h + 3, wall, { role: 'deco' });
    } else if (style === 'med') {
      S.hip(a0 - 0.01, b0 - 0.01, a1 + 0.01, b1 + 0.01, h, 4, roof, { role: 'deco' });
    } else {
      S.gable(a0 - 0.015, b0 - 0.015, a1 + 0.015, b1 + 0.015, h, 6.5, roof, wall, axis, { role: 'deco' });
      if (r() < 0.6) S.box(a0 + (a1 - a0) * 0.25, b0 + (b1 - b0) * 0.3, a0 + (a1 - a0) * 0.25 + 0.035, b0 + (b1 - b0) * 0.3 + 0.035, h + 2, h + 8, '#6d5a50', { role: 'deco' });
    }
  }
  // a block of flats
  function block(S, pal, r, a0, b0, a1, b1, storeys) {
    const wall = pal.blockWalls[Math.floor(r() * pal.blockWalls.length)], h = storeys * STOREY, med = pal.style === 'med';
    const seed = Math.floor(r() * 1000);
    S.box(a0, b0, a1, b1, 0, h, wall, {
      role: 'deco', top: med ? shade(wall, -0.08) : '#5b5f63',
      faces: { all: (w) => {
        w.windows(w.s0, w.s1, 0, h, Math.max(2, Math.round(w.len / 0.08)), storeys, '#3d4b58', { seed, lit: 0.55 });
        if (med) for (let j = 1; j < storeys; j++) w.rect(w.s0, w.s1, j * STOREY - 0.2, j * STOREY + 0.5, shade(wall, 0.15));
        w.rect(w.s0, w.s1, 0, 1.2, shade(wall, -0.15));
      } }
    });
    if (!med && pal.style !== 'iceland') S.gable(a0 - 0.01, b0 - 0.01, a1 + 0.01, b1 + 0.01, h, 4, '#4a4e53', wall, a1 - a0 >= b1 - b0 ? 'a' : 'b', { role: 'deco' });
    else if (pal.style === 'iceland') S.gable(a0 - 0.01, b0 - 0.01, a1 + 0.01, b1 + 0.01, h, 3.5, pal.houseRoofs[Math.floor(r() * pal.houseRoofs.length)], wall, a1 - a0 >= b1 - b0 ? 'a' : 'b', { role: 'deco' });
    else S.box(a0 + 0.04, b0 + 0.04, a0 + 0.12, b0 + 0.12, h, h + 3.5, wall, { role: 'deco' });
  }
  const CAR = ['#c8382c', '#2f6fb3', '#e9ebee', '#3b4148', '#9aa3ab', '#2f8f5a'];
  function townTile(c, pal, variant, density, so) {
    const r = rand(7741 + (variant || 0) * 131 + Math.round((density || 0) * 10) * 17), d = Math.max(0, Math.min(1, density || 0));
    const sn = snowOf(so);
    diamond(c, sn > 0 ? mix(pal.town, pal.snowGround || SNOW, 0.75 * sn) : pal.town);
    const S = Art.scene({ W: 1, H: 1, dir: 0, snow: sn, snowGround: pal.snowGround });
    const lawn = mix(pal.grass, pal.town, 0.25);
    if (d < 0.3) {
      // one or two detached houses in gardens
      S.ground(0.08, 0.08, 0.92, 0.92, lawn);
      const two = d > 0.12 || r() < 0.4;
      const lots = two ? [[0.14, 0.14, 0.48, 0.42], [0.52, 0.5, 0.86, 0.8]] : [[0.3, 0.28, 0.7, 0.62]];
      lots.forEach(([a0, b0, a1, b1], i) => house(S, pal, r, a0, b0, a1, b1, pal.style === 'med' ? 2 : 1.5, i % 2 ? 'b' : 'a'));
      const kind = pal.trees[pal.trees.length > 2 ? 2 : 0];
      if (kind !== 'shrub' || r() < 0.5) S.tree(two ? 0.75 : 0.78, two ? 0.24 : 0.78, kind, 0.65, 0);
      S.tree(two ? 0.24 : 0.22, two ? 0.78 : 0.8, pal.trees[0], 0.6, 0.05);
      if (two) S.car(0.6, 0.86, 'a', CAR[(variant || 0) % CAR.length]);
    } else if (d < 0.65) {
      // a street of smaller houses, in two rows
      S.ground(0.06, 0.44, 0.94, 0.56, shade(pal.town, -0.08));
      const n = 3, wa = 0.84 / n;
      for (let i = 0; i < n; i++) {
        const a = 0.08 + i * wa;
        house(S, pal, r, a + 0.03, 0.12, a + wa - 0.03, 0.38, pal.style === 'med' ? 2 : 1.5, 'b');
        if (i < 2 || r() < 0.5) house(S, pal, r, a + 0.03, 0.62, a + wa - 0.03, 0.86, pal.style === 'med' ? 2 : 1.5, 'b');
        else S.tree(a + wa / 2, 0.74, pal.trees[0], 0.6, 0);
      }
      S.car(0.3 + r() * 0.4, 0.5, 'a', CAR[Math.floor(r() * CAR.length)]);
    } else {
      // blocks of flats round a yard
      S.ground(0.08, 0.08, 0.92, 0.92, shade(pal.town, -0.05));
      S.ground(0.4, 0.4, 0.86, 0.86, lawn);
      const st = 3 + Math.floor(d * 3 + r() * 1.5);
      block(S, pal, r, 0.1, 0.1, 0.9, 0.36, st);
      block(S, pal, r, 0.1, 0.4, 0.34, 0.9, Math.max(3, st - 1));
      S.tree(0.62, 0.62, pal.trees[0], 0.6, 0);
      S.car(0.55, 0.82, 'a', CAR[Math.floor(r() * CAR.length)]);
      S.car(0.76, 0.82, 'a', CAR[Math.floor(r() * CAR.length)]);
    }
    S.draw(c);
  }

  // ---------- hills ----------
  // a hill: a dome of stacked rings over the tile, lit from the lower left; rocks or trees on its flanks
  function hillTile(c, pal, variant, so) {
    const sn = snowOf(so), r = rand(3301 + (variant || 0) * 977), base = sn > 0 ? mix(pal.hill, pal.snowGround || SNOW, 0.86 * sn) : pal.hill;
    diamond(c, shade(base, -0.05));
    const h = 13 + (variant % 3) * 3 + r() * 2, cu = 0.5 + (r() - 0.5) * 0.12, cv = 0.5 + (r() - 0.5) * 0.12, R = 0.47;
    const N = 16;
    for (let k = 0; k < N; k++) {
      const t = k / N, z = h * t, rr = R * Math.sqrt(1 - t);
      groundEllipse(c, cu + 0.02, cv - 0.004, rr, rr * 0.97, z, shade(base, -0.16 + t * 0.06));
      groundEllipse(c, cu - 0.006, cv + 0.008, rr * 0.97, rr * 0.95, z + 0.4, shade(base, -0.05 + t * 0.13));
    }
    const surf = (u, v) => { const dd = Math.hypot(u - cu, v - cv) / R; return dd < 1 ? h * (1 - dd * dd) : 0; };
    const iceland = pal.trees[0] === 'shrub';
    const things = [];
    for (let i = 0; i < 4; i++) {
      const a = r() * TAU, dd = 0.15 + r() * 0.22, u = cu + Math.cos(a) * dd, v = cv + Math.sin(a) * dd;
      things.push({ u, v, rock: iceland || r() < 0.4 });
    }
    things.sort((p, q) => p.u + p.v - q.u - q.v);
    for (const t of things) {
      const [x, y] = P(t.u, t.v, surf(t.u, t.v));
      if (t.rock) {
        blob(c, x + 1, y - 1, 3.2, 2, shade(iceland ? pal.lava || pal.rock : pal.rock, -0.15)); blob(c, x, y - 1.8, 2.6, 1.6, iceland ? pal.lava || pal.rock : pal.rock);
        if (sn > 0.2) blob(c, x - 0.3, y - 2.4, 2.2 * Math.min(1, sn + 0.2), 1, SNOW);
      } else treeAt(c, x, y, pickTree(pal, r), 0.48, 0, sn);
    }
  }

  // ---------- mountains ----------
  // a faceted massif over the tile: a summit, a ring of shoulders half-way down and a ring round the tile's edge; each
  // face shaded by its slope (lit from the upper left), the top under snow by the country (palette.snowShare by
  // height; Norway's mountains steeper)
  function mountainTile(c, pal, variant, height, so) {
    const r = rand(9127 + (variant || 0) * 389 + (height || 1) * 53), hi = Math.max(1, Math.min(3, height || 1)), sn = snowOf(so);
    const h = MOUNT_H[hi] * (pal.steep || 1) * (0.92 + r() * 0.16);
    diamond(c, sn > 0 ? mix(shade(pal.mountain, -0.08), pal.snowGround || SNOW, 0.8 * sn) : shade(pal.mountain, -0.08));
    const pu = 0.5 + (r() - 0.5) * 0.16, pv = 0.5 + (r() - 0.5) * 0.16, peak = [pu, pv, h];
    const outer = [[0.02, 0.02], [0.5, 0], [0.98, 0.02], [1, 0.5], [0.98, 0.98], [0.5, 1], [0.02, 0.98], [0, 0.5]]
      .map(([u, v], i) => [u, v, i % 2 ? h * (0.04 + r() * 0.08) : 0]);
    const inner = outer.map(([u, v]) => { const t = 0.42 + r() * 0.2; return [pu + (u - pu) * t, pv + (v - pv) * t, h * (0.48 + r() * 0.18)]; });
    // the snow line: the country's share of the summit under snow, coming down to the foot with the winter's snow
    const share0 = (pal.snowShare || [0, 0, 0])[hi - 1], share = share0 + (0.8 - share0) * sn;
    const snowFrom = share > 0 ? h * (1 - share) : h;
    const L = [-0.35, 0.75, 0.9], Ln = Math.hypot(...L);
    const light = (p, q, s) => {
      const e1 = [(q[0] - p[0]) * 32, (q[1] - p[1]) * 32, q[2] - p[2]], e2 = [(s[0] - p[0]) * 32, (s[1] - p[1]) * 32, s[2] - p[2]];
      let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (n[2] < 0) n = n.map((x) => -x);
      const lum = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / ((Math.hypot(...n) || 1) * Ln);
      return Math.max(-0.32, Math.min(0.12, -0.3 + 0.42 * lum));
    };
    const faces = [];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      faces.push({ pts: [peak, inner[i], inner[j]], k: light(peak, inner[i], inner[j]) });
      faces.push({ pts: [inner[i], outer[i], outer[j], inner[j]], k: light(inner[i], outer[i], outer[j]), low: true });
    }
    for (const fc of faces) fc.depth = fc.pts.reduce((s, p) => s + p[0] + p[1], 0) / fc.pts.length;
    faces.sort((p, q) => p.depth - q.depth);
    const rock = hi === 1 ? mix(pal.mountain, pal.hill, 0.35) : pal.mountain;
    // the part of a face above a height (a convex polygon cut by a level plane)
    const above = (pts, z) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], ia = a[2] >= z, ib = b[2] >= z;
        if (ia) out.push(a);
        if (ia !== ib) { const t = (z - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z]); }
      }
      return out;
    };
    for (const fc of faces) {
      poly(c, fc.pts.map((p) => P(...p)), shade(rock, fc.k));
      if (fc.low) {
        // a crease of darker rock down the lower face
        const a = [(fc.pts[0][0] + fc.pts[3][0]) / 2, (fc.pts[0][1] + fc.pts[3][1]) / 2, (fc.pts[0][2] + fc.pts[3][2]) / 2];
        const b = [(fc.pts[1][0] + fc.pts[2][0]) / 2, (fc.pts[1][1] + fc.pts[2][1]) / 2, (fc.pts[1][2] + fc.pts[2][2]) / 2];
        line(c, [P(a[0] + (b[0] - a[0]) * 0.15, a[1] + (b[1] - a[1]) * 0.15, a[2] + (b[2] - a[2]) * 0.15), P(a[0] + (b[0] - a[0]) * 0.75, a[1] + (b[1] - a[1]) * 0.75, a[2] + (b[2] - a[2]) * 0.75)], 0.7, shade(rock, fc.k - 0.12));
      }
      if (snowFrom < h - 1) {
        const s = above(fc.pts, snowFrom);
        const sk = Math.min(0, fc.k * (0.45 + 0.35 * sn));
        if (s.length >= 3) poly(c, s.map((p) => P(...p)), shade(pal.snowCap, sk));
        // a tongue of snow down the middle of an upper face
        if (!fc.low && s.length >= 3 && snowFrom > h * 0.45) {
          const cut = s.filter((p) => Math.abs(p[2] - snowFrom) < 1e-6);
          if (cut.length === 2) {
            const m = [(cut[0][0] + cut[1][0]) / 2, (cut[0][1] + cut[1][1]) / 2], dz = h * 0.07, t = dz / Math.max(1, h - snowFrom);
            const tip = [m[0] + (m[0] - pu) * t, m[1] + (m[1] - pv) * t, snowFrom - dz];
            poly(c, [P(...cut[0]), P(...tip), P(...cut[1])], shade(pal.snowCap, sk));
          }
        }
      }
    }
    // trees or scrub at the foot, on the near side
    if (pal.trees[0] !== 'shrub' && hi < 3) {
      for (const [u, v] of [[0.86, 0.8], [0.74, 0.92]]) if (r() < 0.75) tree(c, u, v, pal.trees[0], 0.5, -0.05, sn);
    } else if (pal.lava) {
      for (const [u, v] of [[0.85, 0.8], [0.7, 0.9]]) { const [x, y] = P(u, v, 0); blob(c, x, y - 1.5, 3.4, 1.8, pal.lava); if (sn > 0.2) blob(c, x - 0.4, y - 2.3, 2.4 * Math.min(1, sn + 0.2), 0.9, SNOW); }
    }
  }

  function tileHeight(kind, variant, height) {
    switch (kind) {
      case 'forest': return 46;
      case 'town': return 44;
      case 'hill': return 30;
      case 'mountain': return Math.ceil(MOUNT_H[Math.max(1, Math.min(3, height || 3))] * 1.2 * 1.08) + 4;
      default: return 40;
    }
  }

  return { tree, treeAt, forestTile, townTile, hillTile, mountainTile, tileHeight };
})();
