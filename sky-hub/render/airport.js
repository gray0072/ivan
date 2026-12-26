'use strict';

// Sky Hub — the airport on the map (spec/contracts.md § 1, 3): the paved tile layers (the highway with its bridges
// over water, roads with their dashes, taxiways with the yellow centreline joining their neighbours, the apron's
// concrete slabs, fences), the runways with real markings (threshold bars, the designators from the axis' heading with
// map north up — x runs NW–SE, so 14 / 32, y NE–SW, 05 / 23 —, touchdown and aiming-point marks, the dashed
// centreline, the edges, the edge lights once bought) and their construction (graded earth, then asphalt laid along),
// the painted stands C / E / F with their lead-in lines and jet bridges, the road tunnels' ends (ramps down into their mouths), and the buildings and terminals from track B's
// drawings (render/structures.js, render/terminals.js; a plain box of the footprint while a drawing is missing), each
// cached per zoom step (render/iso.js). Also the build bar's little pictures of each tool, and (session 2) a
// terminal without its roof for the roofless mode — `interiorSprite(b, stage, night)`: TerminalArt.interior with its
// counters, lanes and booths installed and open, its shops' brands, a lounge and a playground, cached by
// `interiorKey`, the key render/traffic.js also uses for the zones where its people stand. Session 4: the snow (the
// ground's step, render/ground.js) dusts the paved layers and lies on the buildings' roofs (o.snow, a look per step),
// a runway whitens with the snow lying on it (Weather.snowOn) and shows white crosses while it is closed — by snow,
// the ploughs, fog without ILS, ash, an animal or Safety (`runwayMarks`).
// Used by render/ground.js (the layers, baked into the ground), render/map.js, render/traffic.js and ui/buildbar.js.

const Airport = (() => {
  const P = (u, v, z) => Iso.P(u, v, z);
  const LIGHT = '#fff3c4';

  // ---------- the tile layers ----------
  const lay = (x, y) => (inMap(x, y) ? game.layer[idx(x, y)] : L_NONE);
  function isRunway(x, y) { if (!inMap(x, y)) return false; const b = run.byId.get(run.occ[idx(x, y)]); return !!b && b.type === 'runway'; }
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // a band from the tile's centre towards each linked side, half-width hw (in tiles), into path p at height z
  function band(p, x, y, links, hw, z) {
    const cx = x + 0.5, cy = y + 0.5;
    Iso.quad(p, [[cx - hw, cy - hw], [cx + hw, cy - hw], [cx + hw, cy + hw], [cx - hw, cy + hw]], z);
    for (const [dx, dy] of links) {
      // every quad wound the same way (low u, v first), so the union fills without holes
      if (dx) { const e = dx > 0 ? x + 1.02 : x - 0.02, a = Math.min(cx, e), b = Math.max(cx, e); Iso.quad(p, [[a, cy - hw], [b, cy - hw], [b, cy + hw], [a, cy + hw]], z); }
      else { const e = dy > 0 ? y + 1.02 : y - 0.02, a = Math.min(cy, e), b = Math.max(cy, e); Iso.quad(p, [[cx - hw, a], [cx + hw, a], [cx + hw, b], [cx - hw, b]], z); }
    }
  }
  function centreLines(p, x, y, links, z) {
    const c = P(x + 0.5, y + 0.5, z);
    for (const [dx, dy] of links) {
      const e = P(x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5, z);
      p.moveTo(c[0], c[1]); p.lineTo(e[0], e[1]);
    }
  }
  // a bridge's ramp: from the tile's centre (at height z) down to its edge on the link's side (at the land's level), half-width hw
  const BRIDGE_Z = 5;           // the deck's height over the water, px
  function ramp(p, x, y, [dx, dy], hw, z) {
    const cx = x + 0.5, cy = y + 0.5, ex = cx + dx * 0.52, ey = cy + dy * 0.52;
    // wound like band()'s quads (low u, v first), so the union with the deck's box fills without holes
    const lo = (c, e) => Math.min(c, e), hi = (c, e) => Math.max(c, e);
    const zAt = (u, v) => (dx ? (u === cx ? z : 0) : (v === cy ? z : 0));
    const q = dx
      ? [[lo(cx, ex), cy - hw], [hi(cx, ex), cy - hw], [hi(cx, ex), cy + hw], [lo(cx, ex), cy + hw]]
      : [[cx - hw, lo(cy, ey)], [cx + hw, lo(cy, ey)], [cx + hw, hi(cy, ey)], [cx - hw, hi(cy, ey)]];
    q.forEach(([u, v], i) => { const r = P(u, v, zAt(u, v)); if (i) p.lineTo(r[0], r[1]); else p.moveTo(r[0], r[1]); });
    p.closePath();
  }
  // the paved layers of a tile range into g (part of the ground, render/ground.js)
  function drawLayers(g, x0, y0, x1, y1, pal) {
    const edge = new Path2D(), asph = new Path2D(), apron = new Path2D(), joints = new Path2D(), taxiEdge = new Path2D();
    const taxiLine = new Path2D(), dashes = new Path2D(), hwEdge = new Path2D(), hw = new Path2D(), hwDash = new Path2D();
    const deck = new Path2D(), rails = new Path2D(), piers = new Path2D(), wire = new Path2D(), posts = new Path2D();
    let any = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const L = game.layer[idx(x, y)];
      if (L === L_NONE) continue;
      any = true;
      if (L === L_APRON) {
        Iso.diamond(apron, x, y, 0, 0.012);
        const a = P(x, y), b = P(x + 1, y), d = P(x + 1, y + 1);
        joints.moveTo(a[0], a[1]); joints.lineTo(b[0], b[1]); joints.lineTo(d[0], d[1]);
      } else if (L === L_TAXIWAY) {
        // (round 5 · group 3) … and the pad of a building that meets it (the fuel farm, the fire station: Facing.padLinks)
        const links = SIDES.filter(([dx, dy]) => { const n = lay(x + dx, y + dy); return n === L_TAXIWAY || n === L_APRON || isRunway(x + dx, y + dy); }).concat(Facing.padLinks(x, y));
        const ls = links.length ? links : [[1, 0], [-1, 0]];
        band(taxiEdge, x, y, ls, 0.36, 0);
        band(asph, x, y, ls, 0.3, 0);
        centreLines(taxiLine, x, y, links.filter(([dx, dy]) => lay(x + dx, y + dy) !== L_APRON).length ? links.filter(([dx, dy]) => lay(x + dx, y + dy) !== L_APRON) : ls, 0);
      } else if (L === L_ROAD) {
        const links = SIDES.filter(([dx, dy]) => { const n = lay(x + dx, y + dy); return n === L_ROAD || n === L_HIGHWAY; }).concat(Facing.padLinks(x, y));
        const ls = links.length ? links : [[1, 0], [-1, 0]];
        band(edge, x, y, ls, 0.27, 0);
        band(asph, x, y, ls, 0.22, 0);
        centreLines(dashes, x, y, ls, 0);
      } else if (L === L_HIGHWAY) {
        const links = SIDES.filter(([dx, dy]) => { const n = lay(x + dx, y + dy); return n === L_HIGHWAY || n === L_ROAD; });
        // beyond the map's edge the highway goes on
        if (x === 0) links.push([-1, 0]); if (y === 0) links.push([0, -1]);
        if (x === game.W - 1) links.push([1, 0]); if (y === game.H - 1) links.push([0, 1]);
        const water = game.terrain[idx(x, y)] === T_WATER, z = water ? BRIDGE_Z : 0;
        const big = links.filter(([dx, dy]) => lay(x + dx, y + dy) === L_HIGHWAY || !inMap(x + dx, y + dy));
        if (water) {
          // (playtest round 5) the deck stands BRIDGE_Z high over the water; where the road goes on over land (or ends at the
          // map's edge it goes on past) a ramp runs down to the land's level, so no strip of water shows between the two
          const onDeck = ([dx, dy]) => !inMap(x + dx, y + dy) || (game.terrain[idx(x + dx, y + dy)] === T_WATER && lay(x + dx, y + dy) === L_HIGHWAY);
          const level = big.filter((l) => onDeck(l)), ramps = big.filter((l) => !onDeck(l));
          band(deck, x, y, level, 0.44, z);
          band(hw, x, y, level, 0.38, z);
          for (const l of ramps) { ramp(deck, x, y, l, 0.44, z); ramp(hw, x, y, l, 0.38, z); }
          const [px, py] = P(x + 0.5, y + 0.5, 0);
          piers.rect(px - 2.5, py - z, 5, z + 2);
          for (const [dx, dy] of big) {
            const zEnd = onDeck([dx, dy]) ? z : 0;
            for (const sgn of [-1, 1]) {
              const a = dx ? P(x + 0.5, y + 0.5 + sgn * 0.44, z + 3) : P(x + 0.5 + sgn * 0.44, y + 0.5, z + 3);
              const b = dx ? P(x + 0.5 + dx * 0.5, y + 0.5 + sgn * 0.44, zEnd + 3) : P(x + 0.5 + sgn * 0.44, y + 0.5 + dy * 0.5, zEnd + 3);
              rails.moveTo(a[0], a[1]); rails.lineTo(b[0], b[1]);
            }
          }
          for (const [dx, dy] of big) {
            const c = P(x + 0.5, y + 0.5, z), e = P(x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5, onDeck([dx, dy]) ? z : 0);
            hwDash.moveTo(c[0], c[1]); hwDash.lineTo(e[0], e[1]);
          }
        } else {
          band(hwEdge, x, y, big, 0.44, z);
          band(hw, x, y, big, 0.38, z);
          centreLines(hwDash, x, y, big, z);
        }
        for (const [dx, dy] of links) if (lay(x + dx, y + dy) === L_ROAD) band(asph, x, y, [[dx, dy]], 0.22, 0);
      } else if (L === L_FENCE) {
        const links = SIDES.filter(([dx, dy]) => lay(x + dx, y + dy) === L_FENCE);
        const ls = links.length ? links : [[1, 0], [-1, 0]];
        for (const z of [3, 7]) centreLines(wire, x, y, ls, z);
        for (const [dx, dy] of ls.concat([[0, 0]])) {
          const [px, py] = P(x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5, 0);
          posts.moveTo(px, py); posts.lineTo(px, py - 8);
        }
      }
    }
    if (!any) return;
    const S = Ground.snowy;       // the pavements dusted with the snow on the ground
    g.fillStyle = S(pal.roadEdge || '#a8a28c'); g.fill(edge);
    g.fillStyle = S('#7d8079'); g.fill(taxiEdge);
    g.fillStyle = S(pal.apron || '#c3bfb5'); g.fill(apron);
    g.strokeStyle = 'rgba(0,0,0,0.09)'; g.lineWidth = 1; g.stroke(joints);
    g.fillStyle = S(pal.asphalt || '#46494e'); g.fill(asph);
    g.fillStyle = '#5b5f55'; g.fill(piers);
    g.fillStyle = S(pal.roadEdge || '#a8a28c'); g.fill(hwEdge);
    g.fillStyle = S('#8a8f94'); g.fill(deck);
    g.fillStyle = S('#3b3f45'); g.fill(hw);
    g.lineCap = 'butt';
    g.strokeStyle = pal.taxiLine || '#f2c230'; g.lineWidth = 1.6; g.stroke(taxiLine);
    g.setLineDash([5, 6]);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1; g.stroke(dashes);
    g.setLineDash([8, 7]);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.3; g.stroke(hwDash);
    g.setLineDash([]);
    g.strokeStyle = '#d6d8da'; g.lineWidth = 1.2; g.stroke(rails);
    g.strokeStyle = '#7a7f86'; g.lineWidth = 1.4; g.stroke(posts);
    g.strokeStyle = 'rgba(150,155,160,0.9)'; g.lineWidth = 0.8; g.stroke(wire);
  }

  // ---------- runways ----------
  // the designators at the low end (landing towards +axis) and the high end
  function designators(axis) { return axis === 'x' ? ['14', '32'] : ['23', '05']; }
  // a map point of runway b: s tiles along it from its first end, t across it (0..1)
  function rp(b, s, t, z) { return b.axis === 'x' ? P(b.x + s, b.y + t, z) : P(b.x + t, b.y + s, z); }
  function rband(g, b, s0, s1, t0, t1, fill) {
    const a = rp(b, s0, t0), c = rp(b, s1, t0), d = rp(b, s1, t1), e = rp(b, s0, t1);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath();
    g.fillStyle = fill; g.fill();
  }
  // text lying on the runway: its top towards +s (up = 1) or −s (up = −1), centred on (s, t)
  function groundText(g, b, text, s, t, up, size, colour) {
    const [X, Y] = rp(b, s, t);
    // the map's unit vectors on the screen
    const ux = [TILE_HW, TILE_HH], vx = [-TILE_HW, TILE_HH];
    const along = b.axis === 'x' ? ux : vx, across = b.axis === 'x' ? vx : ux;
    // facing along the runway, its right: x → +v when heading +u; y → −u when heading +v
    const rightSign = (b.axis === 'x' ? 1 : -1) * up;
    const k = 1 / 40;
    g.save();
    g.transform(across[0] * rightSign * k, across[1] * rightSign * k, -along[0] * up * k, -along[1] * up * k, X, Y);
    g.font = '700 ' + size + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = colour; g.fillText(text, 0, 0);
    g.restore();
  }
  function drawRunway(g, b, stage) {
    const pal = Ground.palette(), L = RUNWAY_TILES[b.len];
    const white = pal.marking || '#f4f4f0';
    // the part already built (a lengthened runway's old one) and the part being built
    let s0 = 0, s1 = L, done = !b.build;
    if (b.build && b.build.fromLen) {
      const from = RUNWAY_TILES[b.build.fromLen];
      s0 = b.axis === 'x' ? b.build.fromX - b.x : b.build.fromY - b.y;
      s1 = s0 + from;
      done = true;
    }
    if (b.build) {
      const st = stage || 0;
      rband(g, b, 0, L, 0.02, 0.98, '#9c7f5a');
      const laid = clamp((st - 1 / 3) / (2 / 3), 0, 1);
      if (st > 0.15) rband(g, b, 0, L, 0.1, 0.9, '#a39d90');
      if (laid > 0) rband(g, b, 0, L * laid, 0.1, 0.9, pal.asphalt || '#46494e');
      if (!(b.build.fromLen)) {
        // a roller and a paver at work
        const s = Math.max(1, L * laid);
        for (const [ds, col] of [[0, '#e0b13a'], [2.2, '#d9822b']]) {
          const [x, y] = rp(b, Math.min(L - 1, s + ds), 0.5, 0);
          g.fillStyle = col; g.fillRect(x - 6, y - 8, 12, 7);
          g.fillStyle = '#2b2b2b'; g.fillRect(x - 6, y - 2, 12, 2);
        }
        return;
      }
    }
    if (!b.build) { rband(g, b, 0, L, 0.04, 0.96, '#7d8079'); rband(g, b, 0, L, 0.1, 0.9, pal.asphalt || '#46494e'); }
    else { rband(g, b, s0, s1, 0.04, 0.96, '#7d8079'); rband(g, b, s0, s1, 0.1, 0.9, pal.asphalt || '#46494e'); }
    if (!done) return;
    const len = s1 - s0, A = s0, Z = s1;
    // edge lines
    rband(g, b, A + 0.1, Z - 0.1, 0.12, 0.145, white);
    rband(g, b, A + 0.1, Z - 0.1, 0.855, 0.88, white);
    // threshold bars: eight stripes along the runway at each end
    for (const [e, dir] of [[A, 1], [Z, -1]]) {
      for (let k = 0; k < 8; k++) {
        const t0 = 0.17 + k * 0.085 + (k >= 4 ? 0.03 : 0);
        const a = e + dir * 0.15, c = e + dir * 1.05;
        rband(g, b, Math.min(a, c), Math.max(a, c), t0, t0 + 0.05, white);
      }
      // touchdown zone marks and the aiming point
      for (const [d, w, n] of [[3.2, 0.7, 3], [5, 1.1, 0], [7, 0.6, 2], [8.6, 0.6, 1]]) {
        if (d + w > len / 2) continue;
        const a = e + dir * d, c = e + dir * (d + w);
        if (n === 0) { rband(g, b, Math.min(a, c), Math.max(a, c), 0.22, 0.32, white); rband(g, b, Math.min(a, c), Math.max(a, c), 0.68, 0.78, white); continue; }
        for (let k = 0; k < n; k++) {
          const t0 = 0.2 + k * 0.06;
          rband(g, b, Math.min(a, c), Math.max(a, c), t0, t0 + 0.035, white);
          rband(g, b, Math.min(a, c), Math.max(a, c), 1 - t0 - 0.035, 1 - t0, white);
        }
      }
    }
    // the designators
    const [lo, hi] = designators(b.axis);
    groundText(g, b, lo, A + 1.75, 0.5, 1, 24, white);
    groundText(g, b, hi, Z - 1.75, 0.5, -1, 24, white);
    // the centreline
    for (let s = A + 2.7; s < Z - 2.7; s += 1) rband(g, b, s, Math.min(s + 0.55, Z - 2.7), 0.485, 0.515, white);
  }
  // the runway's lights: dots by day, glows after dark
  function runwayLights(g, b, dark) {
    if (!(b.up && b.up.lights) || b.build) return;
    const L = RUNWAY_TILES[b.len];
    const pts = [];
    for (let s = 0; s <= L; s += 1) for (const t of [0.06, 0.94]) pts.push([rp(b, s, t, 0.5), LIGHT]);
    for (let t = 0.1; t <= 0.9; t += 0.1) { pts.push([rp(b, -0.05, t, 0.5), '#7dff9a']); pts.push([rp(b, L + 0.05, t, 0.5), '#7dff9a']); }
    if (dark > 0.2) {
      g.globalCompositeOperation = 'lighter';
      for (const [[x, y], col] of pts) {
        const gr = g.createRadialGradient(x, y, 0, x, y, 7);
        gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = clamp(dark * 1.4, 0, 1);
        g.fillStyle = gr; g.fillRect(x - 7, y - 7, 14, 14);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    } else {
      g.fillStyle = '#f2efe0';
      for (const [[x, y]] of pts) g.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
  }

  // the snow lying on a runway (mm, Weather.snowOn) as a white veil, and white crosses at both ends and the middle
  // while it is closed by the weather, a crosswind, an animal or Safety (not the night without lights)
  const CLOSED_MARK = { snow: 1, plough: 1, fog: 1, ash: 1, animal: 1, safety: 1, wind: 1 };
  function runwayMarks(g, b) {
    if (b.build || !game.day || game.phase !== 'day') return;
    const L = RUNWAY_TILES[b.len];
    const mm = Weather.snowOn(b.id);
    if (mm > 0.2) {
      const a = clamp(mm / SNOW_CLOSE_MM, 0, 1) * RUNWAY_SNOW_ALPHA;
      rband(g, b, 0, L, 0.08, 0.92, 'rgba(242,246,250,' + a.toFixed(2) + ')');
    }
    const why = Runways.closedWhy(b, game.clock);
    if (!why || !CLOSED_MARK[why]) return;
    const cross = (s) => {
      const p = [rp(b, s - 0.55, 0.22), rp(b, s + 0.55, 0.78), rp(b, s - 0.55, 0.78), rp(b, s + 0.55, 0.22)];
      g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.moveTo(p[2][0], p[2][1]); g.lineTo(p[3][0], p[3][1]);
      g.stroke();
    };
    g.lineCap = 'butt';
    g.strokeStyle = why === 'safety' ? '#ffd54f' : '#ffffff'; g.lineWidth = 3.2;
    for (const s of [2.4, L / 2, L - 2.4]) cross(s);
  }

  // ---------- stands ----------
  // the stand's nose: the side towards the nearest terminal's front (sim/stands.js, the same rule that turns the parked aircraft)
  function standNose(b) { return Stands.nose(b); }
  // (perf, 2026-12-26) the markings of all the stands as four lines' paths and their letters, made once (render/map.js keeps them until the
  // map or a terminal changes) and drawn at once: one by one, with each stand's nose and edge looked up, they were a fifth of a zoomed-out frame.
  // The same drawing as drawStand below: a change to one goes into the other
  function standMarks(list) {
    const m = { box: new Path2D(), line: new Path2D(), bar: new Path2D(), cross: new Path2D(), letters: [] }, i = 0.08;
    const seg = (p, a, b) => { p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); };
    for (const b of list) {
      const x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, [sx, sy] = SIDE_STEP[standNose(b)];
      Iso.quad(m.box, [[x0 + i, y0 + i], [x1 - i, y0 + i], [x1 - i, y1 - i], [x0 + i, y1 - i]]);
      seg(m.line, P(cx - sx * b.w * 0.5, cy - sy * b.h * 0.5), P(cx + sx * b.w * 0.3, cy + sy * b.h * 0.3));
      if (sx) seg(m.bar, P(cx + sx * b.w * 0.3, cy - 0.2), P(cx + sx * b.w * 0.3, cy + 0.2));
      else seg(m.bar, P(cx - 0.2, cy + sy * b.h * 0.3), P(cx + 0.2, cy + sy * b.h * 0.3));
      const [tx, ty] = P(cx - sx * b.w * 0.22 + (sx ? 0 : 0.22), cy - sy * b.h * 0.22 + (sy ? 0 : 0.22));
      m.letters.push({ b, code: b.type.slice(-1), tx, ty, px: b.w > 1 ? 22 : 13 });
      const edge = b.id ? Stands.edge(b) : null;
      if (edge && !edge.open) { seg(m.cross, P(x0 + 0.2, y0 + 0.2), P(x1 - 0.2, y1 - 0.2)); seg(m.cross, P(x1 - 0.2, y0 + 0.2), P(x0 + 0.2, y1 - 0.2)); }
    }
    return m;
  }
  function drawStandMarks(g, m, inView) {
    const pal = Ground.palette(), yl = pal.taxiLine || '#f2c230', k = Iso.scale();
    g.strokeStyle = pal.marking || '#f4f4f0'; g.lineWidth = 1.3; g.stroke(m.box);
    g.strokeStyle = yl; g.lineWidth = 1.6; g.stroke(m.line);
    g.lineWidth = 2.2; g.stroke(m.bar);
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = yl; g.scale(1, 0.5);
    for (const px of [13, 22]) {
      if (px * k < STAND_LETTER_MIN_PX) continue;
      g.font = '700 ' + px + 'px Arial, sans-serif';
      for (const l of m.letters) if (l.px === px && inView(l.b)) g.fillText(l.code, l.tx, l.ty * 2);
    }
    g.restore();
    g.strokeStyle = '#ffb02e'; g.lineWidth = 2.4; g.stroke(m.cross);
  }
  function drawStand(g, b) {
    const pal = Ground.palette(), yl = pal.taxiLine || '#f2c230', white = pal.marking || '#f4f4f0';
    const x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h, i = 0.08;
    const box = new Path2D();
    Iso.quad(box, [[x0 + i, y0 + i], [x1 - i, y0 + i], [x1 - i, y1 - i], [x0 + i, y1 - i]]);
    g.strokeStyle = white; g.lineWidth = 1.3; g.stroke(box);
    const nose = standNose(b), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const [sx, sy] = SIDE_STEP[nose];
    // the lead-in line from the open side to the stop bar near the nose
    const a = P(cx - sx * b.w * 0.5, cy - sy * b.h * 0.5), e = P(cx + sx * b.w * 0.3, cy + sy * b.h * 0.3);
    g.strokeStyle = yl; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke();
    const q = sx ? [P(cx + sx * b.w * 0.3, cy - 0.2), P(cx + sx * b.w * 0.3, cy + 0.2)] : [P(cx - 0.2, cy + sy * b.h * 0.3), P(cx + 0.2, cy + sy * b.h * 0.3)];
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke();
    // the code letter on the ground
    const code = b.type.slice(-1);
    const [tx, ty] = P(cx - sx * b.w * 0.22 + (sx ? 0 : 0.22), cy - sy * b.h * 0.22 + (sy ? 0 : 0.22));
    g.save(); g.translate(tx, ty); g.scale(1, 0.5);
    g.font = '700 ' + (b.w > 1 ? 22 : 13) + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = yl; g.fillText(code, 0, 0);
    g.restore();
    // (round 8) a stand on a part of a terminal's edge its size has not opened (or at a terminal still built) takes no aircraft: a cross over it
    const edge = b.id && typeof Stands !== 'undefined' ? Stands.edge(b) : null;
    if (edge && !edge.open) {
      const c1 = P(x0 + 0.2, y0 + 0.2), c2 = P(x1 - 0.2, y1 - 0.2), c3 = P(x1 - 0.2, y0 + 0.2), c4 = P(x0 + 0.2, y1 - 0.2);
      g.strokeStyle = '#ffb02e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(c1[0], c1[1]); g.lineTo(c2[0], c2[1]); g.moveTo(c3[0], c3[1]); g.lineTo(c4[0], c4[1]); g.stroke();
    }
  }
  // a road tunnel, flat on the ground like a runway (everything over the tiles between its ends — a taxiway, a building, cars — is drawn
  // after it): at each end the road runs down a ramp between two concrete walls into the dark mouth under the headwall; the tiles
  // between the ends are not drawn. b: a tunnel or a footprint { x, y, axis, len }
  function drawTunnel(g, b) {
    const pal = Ground.palette();
    for (const e of tunnelEnds(b)) {
      // a point of the end's tile: s from its outer edge (0) to its inner edge (1), t across it (−0.5 … 0.5 from the middle)
      const at = (s, t, z) => {
        const u = e.dx ? (e.dx > 0 ? e.x + s : e.x + 1 - s) : e.x + 0.5 + t;
        const v = e.dy ? (e.dy > 0 ? e.y + s : e.y + 1 - s) : e.y + 0.5 + t;
        return P(u, v, z || 0);
      };
      const quad = (pts, fill) => {
        g.beginPath(); pts.forEach(([s, t, z], k) => { const p = at(s, t, z); if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
        g.closePath(); g.fillStyle = fill; g.fill();
      };
      const hw = 0.3, wall = 0.4;
      // the concrete of the cutting, then the road down it: asphalt at the top, darker as it goes down
      quad([[0, -wall, 0], [1, -wall, 0], [1, wall, 0], [0, wall, 0]], pal.roadEdge || '#a8a28c');
      quad([[0, -hw, 0], [0.45, -hw, 0], [0.45, hw, 0], [0, hw, 0]], pal.asphalt || '#46494e');
      quad([[0.45, -hw, 0], [0.82, -hw, 0], [0.82, hw, 0], [0.45, hw, 0]], '#33363a');
      // the mouth under the headwall
      quad([[0.82, -hw, 0], [1, -hw, 0], [1, hw, 0], [0.82, hw, 0]], '#141518');
      // the walls along the ramp, rising from the ground at the top to the headwall, and the headwall across the mouth
      g.lineCap = 'round';
      g.strokeStyle = '#d9d4c8'; g.lineWidth = 1.6;
      for (const t of [-hw - 0.04, hw + 0.04]) { const a = at(0.15, t, 0), c = at(0.88, t, 3); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); }
      const h1 = at(0.88, -wall, 4), h2 = at(0.88, wall, 4), h3 = at(0.88, -wall, 0), h4 = at(0.88, wall, 0);
      g.beginPath(); g.moveTo(h3[0], h3[1]); g.lineTo(h1[0], h1[1]); g.lineTo(h2[0], h2[1]); g.lineTo(h4[0], h4[1]); g.closePath();
      g.fillStyle = '#c9c3b6'; g.fill();
      g.strokeStyle = '#8f897c'; g.lineWidth = 0.8; g.stroke();
      // the road's centre dashes down to the mouth
      const d1 = at(0.05, 0, 0), d2 = at(0.78, 0, 0);
      g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(d1[0], d1[1]); g.lineTo(d2[0], d2[1]); g.stroke(); g.setLineDash([]);
    }
  }
  // a jet bridge: a grey tube from the terminal's side to the stand's nose (an object, drawn with the buildings)
  function drawBridge(g, b) {
    const nose = standNose(b), [sx, sy] = SIDE_STEP[nose];
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const a = P(cx + sx * b.w * 0.55, cy + sy * b.h * 0.55, 9), e = P(cx + sx * b.w * 0.12, cy + sy * b.h * 0.12, 9);
    g.lineCap = 'round';
    g.strokeStyle = '#5e646b'; g.lineWidth = 6; g.beginPath(); g.moveTo(a[0], a[1] + 1); g.lineTo(e[0], e[1] + 1); g.stroke();
    g.strokeStyle = '#c9cdd1'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke();
    const [fx, fy] = P(cx + sx * b.w * 0.15, cy + sy * b.h * 0.15, 0);
    g.strokeStyle = '#3b3f45'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 8); g.stroke();
  }

  // ---------- buildings and terminals ----------
  function hasArt(type) {
    if (type === 'terminal') return typeof TerminalArt !== 'undefined';
    return typeof StructureArt !== 'undefined' && !!StructureArt.TYPES[type];
  }
  // the drawing's options for a building b (or a ghost: { type, kind, x, y, w, h, dir }) with stage and night
  function artOpts(b, stage, night) {
    const o = { w: b.w, h: b.h, dir: b.dir || 0, palette: Ground.palette(), variant: b.variant || 0, stage: stage === undefined ? null : stage, night: !!night, snow: Ground.snow };
    if (b.type === 'terminal') {
      o.kind = b.kind; o.size = b.size || 0; o.from = b.build && b.build.from !== undefined ? b.build.from : null;
      // (2026-12-21) the front gallery along the jet bridges of a small or medium terminal (render/traffic.js frontSpan)
      o.front = typeof Traffic !== 'undefined' && Traffic.frontSpan ? Traffic.frontSpan(b) : null;
    }
    if (b.type === 'fire') o.engines = fireEngines(b);    // (round 10) the trucks it has, on the apron in front (a ghost or a new station: none)
    return o;
  }
  // (round 10) the fire trucks a station has: the ones bought (BUILDINGS.fire.upgrades.trucks), at most its four bays
  function fireEngines(b) { return Math.min(4, (b.up && b.up.trucks) || 0); }
  function artHeight(type, o) {
    if (!hasArt(type)) return 40;
    try { return type === 'terminal' ? TerminalArt.height(o) : StructureArt.height(type, o); } catch (e) { return 40; }
  }
  // (perf, 2026-12-26) the height by the look's key: artHeight builds the whole model of the building, and it was asked every frame
  const heights = new Map();
  function lookHeight(key, type, o) {
    let h = heights.get(key);
    if (h === undefined) { if (heights.size > 2000) heights.clear(); heights.set(key, h = artHeight(type, o)); }
    return h;
  }
  function fallbackBox(g, w, h, type) {
    const z = type === 'terminal' ? 26 : BUILDINGS[type] && BUILDINGS[type].tall ? 40 : 18;
    const wall = (a, b) => {
      const p = new Path2D(), A0 = P(a[0], a[1]), B0 = P(b[0], b[1]), A1 = P(a[0], a[1], z), B1 = P(b[0], b[1], z);
      p.moveTo(A0[0], A0[1]); p.lineTo(B0[0], B0[1]); p.lineTo(B1[0], B1[1]); p.lineTo(A1[0], A1[1]); p.closePath();
      return p;
    };
    const top = new Path2D();
    Iso.quad(top, [[0.1, 0.1], [w - 0.1, 0.1], [w - 0.1, h - 0.1], [0.1, h - 0.1]], z);
    g.fillStyle = '#9aa3ab'; g.fill(wall([0.1, h - 0.1], [w - 0.1, h - 0.1]));
    g.fillStyle = '#7b848c'; g.fill(wall([w - 0.1, 0.1], [w - 0.1, h - 0.1]));
    g.fillStyle = '#c9cfd4'; g.fill(top);
  }
  // the cached drawing of a building now: stage quantised so the cache does not grow every frame
  function sprite(b, stage, night) {
    const q = stage === null || stage === undefined ? null : Math.round(stage * 12) / 12;
    const o = artOpts(b, q, night);
    const key = 'b:' + game.country + ':' + b.type + ':' + (o.kind || '') + (o.size || 0) + ':' + o.w + 'x' + o.h + ':' + o.dir + ':' + o.variant + ':' +
      (q === null ? '-' : q) + ':' + (o.from === null || o.from === undefined ? '-' : o.from) + (o.engines !== undefined ? ':e' + o.engines : '') + (o.front ? ':f' + o.front.join('-') : '') + (night ? ':n' : '');
    return Iso.sprite(o.snow ? key + ':s' + o.snow : key, b.w, b.h, lookHeight(o.snow ? key + ':s' + o.snow : key, b.type, o) + 4, (g) => {
      if (hasArt(b.type)) { if (b.type === 'terminal') TerminalArt.draw(g, o); else StructureArt.draw(g, b.type, o); }
      else fallbackBox(g, b.w, b.h, b.type);
    }, undefined, key);
  }
  function height(b, stage) { return artHeight(b.type, artOpts(b, stage, false)); }

  // ---------- a terminal with its roof off (the roofless mode, contracts § 7) ----------
  // the drawing's options from the sim's numbers: counters, lanes and booths installed and open now, the brand of each
  // shop place, a lounge in the domestic and international terminals from the medium size (and every international
  // one), a playground from the medium size
  function interiorOpts(b, night, stage) {
    const o = artOpts(b, stage === undefined ? null : stage, night);
    const working = Construction.working(b);
    const n = (what) => ({ installed: Terminal.installed(b, what), open: working && game.day && game.phase === 'day' ? Terminal.open(b, what) : 0 });
    o.counters = n('counters'); o.lanes = n('lanes'); o.booths = n('booths');
    o.shops = (b.shops || []).map((id) => (id && BRANDS[id]) || null);
    o.lounge = b.kind === 'intl' || (b.kind === 'dom' && b.size >= 1);
    o.playground = b.size >= 1;
    return o;
  }
  function interiorKey(b, o) {
    const d = (x) => x.installed + '.' + x.open;
    return o.kind + o.size + ':' + o.dir + ':' + d(o.counters) + ':' + d(o.lanes) + ':' + d(o.booths) + ':' +
      (b.shops || []).map((id) => id || '-').join(',') + ':' + (o.from === null || o.from === undefined ? '-' : o.from) + ':' + (o.lounge ? 1 : 0) + (o.playground ? 1 : 0);
  }
  // ---------- a service building with its roof off (round 5 · group 4) ----------
  // what the sim has inside it now, drawn by StructureArt (o.open) and walked by render/traffic.js: the crew is the building's staff
  // (Finance.staff), `on` the airport working in the played day; then per type the fire engines the station has (one for each bought
  // truck, 4 bays; round 10: none before the first is bought), the fuel trucks at home (the farm's own less those the day's fuelling keeps busy now), a shortage of fuel (the event),
  // the controllers at their screens (by the tower's staff), the ploughs the depot has (one and each bought, 3 bays), the belts' bags while a baggage cart is out and a jam
  // (the event), the cargo flights on the apron, the generators running in a power cut
  function insideOf(b) {
    const on = !!(game.day && game.phase === 'day' && Construction.working(b)), crew = Finance.staff(b), up = b.up || {};
    const o = { on, crew: Math.min(crew, 40) };
    const ev = typeof Events !== 'undefined' && Events.today ? Events.today() : null, evOn = (id) => !!(ev && ev.id === id && ev.on && !ev.over);
    switch (b.type) {
      case 'fire': o.engines = fireEngines(b); break;
      case 'fuel': {
        const n = Turnaround.trucks(), busy = game.day && game.day.trucks ? game.day.trucks.slice(0, n).filter((t) => t > game.clock).length : 0;
        o.trucks = Math.max(0, n - busy); o.shortage = evOn('fuel');
        break;
      }
      case 'towerS': case 'towerL': o.ctl = on ? Math.min(b.type === 'towerS' ? 2 : 4, Math.max(1, Math.ceil(crew / (b.type === 'towerS' ? 3 : 5)))) : 0; o.desk = on ? Math.min(5, Math.max(1, Math.ceil(crew / 4))) : 0; break;
      case 'snowDepot': o.ploughs = Math.min(3, 1 + (up.ploughs || 0)); break;
      case 'bagHall': case 'bagSystem': o.bags = on && Vehicles.list().some((v) => v.type === 'bagCart' || v.type === 'bagTug'); o.jam = evOn('bags'); break;
      case 'cargo': o.busy = on && Vehicles.list().some((v) => v.type === 'loader'); break;
      case 'power': o.running = evOn('power'); break;
    }
    return o;
  }
  function insideKey(o) { return Object.keys(o).sort().map((k) => k + '=' + (o[k] === true ? 1 : o[k] === false ? 0 : o[k])).join(','); }
  function hasInterior(b) { return b.type === 'terminal' || (typeof StructureArt !== 'undefined' && !!StructureArt.hasInterior && StructureArt.hasInterior(b.type)); }
  function interiorSprite(b, stage, night) {
    if (b.type !== 'terminal') {
      // a finished building only; the rest is drawn as it is
      if (typeof StructureArt === 'undefined' || !StructureArt.hasInterior || !StructureArt.hasInterior(b.type) || (stage !== null && stage !== undefined)) return sprite(b, stage, night);
      const o = artOpts(b, null, night);
      o.inside = insideOf(b);
      const key = 'in:' + game.country + ':' + b.type + ':' + o.w + 'x' + o.h + ':' + o.dir + ':' + o.variant + ':' + insideKey(o.inside) + (night ? ':n' : '');
      return Iso.sprite(o.snow ? key + ':s' + o.snow : key, b.w, b.h, lookHeight(o.snow ? key + ':s' + o.snow : key, b.type, o) + 4, (g) => StructureArt.interior(g, b.type, o), undefined, key);
    }
    if (typeof TerminalArt === 'undefined' || !TerminalArt.interior) return sprite(b, stage, night);
    const q = stage === null || stage === undefined ? null : Math.round(stage * 12) / 12;
    const o = interiorOpts(b, night, q);
    const key = 'in:' + game.country + ':' + interiorKey(b, o) + ':' + o.variant + ':' + (q === null ? '-' : q) + (o.front ? ':f' + o.front.join('-') : '') + (night ? ':n' : '');
    return Iso.sprite(o.snow ? key + ':s' + o.snow : key, b.w, b.h, lookHeight(o.snow ? key + ':s' + o.snow : key, 'terminal', o) + 4, (g) => TerminalArt.interior(g, o), undefined, key);
  }

  // ---------- the build bar's pictures ----------
  function toolPicture(tool, wpx, hpx) {
    const img = document.createElement('canvas');
    const r = Math.min(window.devicePixelRatio || 1, 3);
    img.width = Math.round(wpx * r); img.height = Math.round(hpx * r);
    const g = img.getContext('2d');
    const pal = Ground.palette();
    const emoji = { buyLand: '🏷️', buyHouses: '🏘️', reclaim: '🏗️', levelHills: '⛰️', bulldoze: '🚜' }[tool.id];
    if (emoji) {
      const s = img.height * 0.9;
      Icons.image(emoji, null, (im) => g.drawImage(im, (img.width - s) / 2, (img.height - s) / 2, s, s));
      return img;
    }
    let w = 1, h = 1, top = 14, paint;
    const fit = () => {
      const bw = (w + h) * TILE_HW, bh = (w + h) * TILE_HH + top;
      const s = Math.min(img.width * 0.94 / bw, img.height * 0.94 / bh);
      g.setTransform(s, 0, 0, s, (img.width - bw * s) / 2 + h * TILE_HW * s, (img.height - bh * s) / 2 + top * s);
    };
    const tileFill = (x, y, fill) => { const p = new Path2D(); Iso.diamond(p, x, y); g.fillStyle = fill; g.fill(p); };
    if (tool.type === 'runway') {
      w = 4; h = 1; top = 4; fit();
      const b = { axis: 'x', x: 0, y: 0, len: 1800, up: {} };
      g.fillStyle = pal.grass; const p = new Path2D(); Iso.quad(p, [[0, -0.6], [4, -0.6], [4, 1.6], [0, 1.6]]); g.fill(p);
      rband(g, b, 0, 4, 0.1, 0.9, pal.asphalt);
      for (let k = 0; k < 6; k++) rband(g, b, 0.15, 0.9, 0.18 + k * 0.11, 0.24 + k * 0.11, '#f4f4f0');
      for (let s = 1.6; s < 4; s += 0.8) rband(g, b, s, s + 0.4, 0.47, 0.53, '#f4f4f0');
      const big = { 1800: 0, 2500: 1, 3300: 2 }[tool.len];
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.font = '700 ' + Math.round(img.height * 0.34) + 'px Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
      g.fillStyle = '#fff'; g.fillText(['S', 'M', 'L'][big], img.width - 2, 1);
      return img;
    }
    if (tool.type === 'taxiway' || tool.type === 'road' || tool.type === 'fence' || tool.type === 'apron') {
      w = 2; h = 2; top = 10; fit();
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tileFill(x, y, pal.grass);
      if (tool.type === 'apron') { for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tileFill(x, y, pal.apron); return img; }
      const p = new Path2D(), lines = new Path2D();
      band(p, 0, 0.5, [[1, 0], [-1, 0]], tool.type === 'road' ? 0.22 : 0.3, 0); band(p, 1, 0.5, [[1, 0], [-1, 0]], tool.type === 'road' ? 0.22 : 0.3, 0);
      if (tool.type === 'fence') {
        g.strokeStyle = '#7a7f86'; g.lineWidth = 2;
        for (let k = 0; k <= 4; k++) { const [x, y] = P(k * 0.5, 1); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 12); g.stroke(); }
        g.strokeStyle = '#9aa0a6'; g.lineWidth = 1.2;
        for (const z of [4, 10]) { const a = P(0, 1, z), b = P(2, 1, z); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        return img;
      }
      g.fillStyle = pal.asphalt; g.fill(p);
      const a = P(0, 1), b = P(2, 1);
      lines.moveTo(a[0], a[1]); lines.lineTo(b[0], b[1]);
      g.strokeStyle = tool.type === 'road' ? '#fff' : pal.taxiLine; g.lineWidth = 2.5;
      if (tool.type === 'road') g.setLineDash([6, 6]);
      g.stroke(lines); g.setLineDash([]);
      return img;
    }
    // a road tunnel: its two ends, and a taxiway over the tile between them
    if (tool.type === 'tunnel') {
      w = 3; h = 1; top = 6; fit();
      for (let x = 0; x < 3; x++) tileFill(x, 0, pal.grass);
      const p = new Path2D(), line = new Path2D();
      band(p, 1, 0, [[0, 1], [0, -1]], 0.3, 0);
      g.fillStyle = pal.asphalt; g.fill(p);
      centreLines(line, 1, 0, [[0, 1], [0, -1]], 0);
      g.strokeStyle = pal.taxiLine || '#f2c230'; g.lineWidth = 2; g.stroke(line);
      drawTunnel(g, { x: 0, y: 0, axis: 'x', len: 1 });
      return img;
    }
    if (/^stand/.test(tool.type)) {
      const n = BUILDINGS[tool.type].w;
      w = n; h = n; top = 6; fit();
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) tileFill(x, y, pal.apron);
      g.strokeStyle = pal.taxiLine; g.lineWidth = 2.5;
      const a = P(n / 2, 0), b = P(n / 2, n * 0.8); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.font = '700 ' + Math.round(img.height * 0.4) + 'px Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
      g.fillStyle = '#fff'; g.fillText(tool.type.slice(-1), img.width - 2, 0);
      return img;
    }
    // a building or a terminal (a terminal at its small size, its front towards the viewer)
    const type = tool.type;
    const dir = type === 'terminal' || (BUILDINGS[type] && BUILDINGS[type].oriented) ? 2 : 0;
    const size = type === 'terminal' ? footprint('terminal', { kind: tool.kind, dir }) : footprint(type, { dir });
    w = size.w; h = size.h;
    const fake = { type, kind: tool.kind, size: 0, w, h, dir, variant: 1 };
    const o = artOpts(fake, null, false);
    o.snow = 0;
    top = artHeight(type, o);
    fit();
    paint = () => { if (hasArt(type)) { if (type === 'terminal') TerminalArt.draw(g, o); else StructureArt.draw(g, type, o); } else fallbackBox(g, w, h, type); };
    try { paint(); } catch (e) { /* a picture missing: the button keeps its name */ }
    return img;
  }

  return { drawLayers, drawRunway, runwayLights, runwayMarks, drawStand, standMarks, drawStandMarks, drawTunnel, drawBridge, sprite, height, artOpts, artHeight, toolPicture, designators, standNose,
    interiorOpts, interiorKey, interiorSprite, insideOf, hasInterior };
})();
