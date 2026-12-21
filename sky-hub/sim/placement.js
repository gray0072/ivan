'use strict';

// Sky Hub — where each thing may stand and what it costs (SPEC.md › Placement rules): one `placeCheck(tool, o)` for
// every tool of the build bar → { ok, cost, reason, warnings, tiles, skipped, fp }, the runways' zones (the safety
// strip, the approach zone, the noise footprint), what is linked to a runway and to the highway, the warnings a
// building's card shows, and the checks behind the card's buttons (Expand, Lengthen, an upgrade). Reasons and warnings
// are short texts already through tr(). Nothing here changes the game: sim/actions.js does, after asking here.
// Used by sim/actions.js, ui/ (the ghost, the card, the noise view) and the tools.
//
// o by tool:  a runway — { x, y, axis: 'x' | 'y' } its centre tile;  a terminal — { x, y, dir } the plot's top corner;
//             a building — { x, y, dir } its top corner (dir only for oriented ones);  a line tool (taxiway, road,
//             fence, bulldoze) — { x0, y0, x1, y1 }, an L from the first tile, the longer side first;  a rect tool
//             (apron, buyLand, buyHouses) — { x0, y0, x1, y1 } the rectangle's corners;  a road tunnel — { x0, y0, x1, y1 } its
//             two ends, or one tile (or { x, y }) with { axis, len } for the middle of a tunnel `len` tiles long (tunnelSpan).

const TOOL_BY_ID = {};
for (const t of BUILD_TOOLS) TOOL_BY_ID[t.id] = t;

const SIDE_STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // dir → the step out of that side

function lockedReason(rank) { return game.rank < rank ? Lacks.locked(rank) : null; }

// the rank that opens the runway after `count` built ones (RUNWAY_COUNT_RANK; on a tight site the second one opens earlier:
// RUNWAY2_RANK_TIGHT)
function runwayCountRank(count) {
  const n = RUNWAY_COUNT_RANK[Math.min(count, RUNWAY_COUNT_RANK.length - 1)];
  const s = curSite();
  return count === 1 && (s.tight || s.early2) ? Math.min(n, RUNWAY2_RANK_TIGHT) : n;
}

// ── geometry ──

// the tiles from (x0, y0) to (x1, y1): first along the longer side, then the shorter one (an L; city-builder)
function lineTiles(x0, y0, x1, y1) {
  const out = [];
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  let x = x0, y = y0;
  const push = () => { if (inMap(x, y)) out.push([x, y]); };
  const alongX = () => { while (x !== x1) { x += dx; push(); } };
  const alongY = () => { while (y !== y1) { y += dy; push(); } };
  push();
  if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) { alongX(); alongY(); } else { alongY(); alongX(); }
  return out;
}
function rectTiles(x0, y0, x1, y1) {
  const out = [];
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (inMap(x, y)) out.push([x, y]);
  return out;
}

// a runway's tiles and zones from its first tile (sx, sy), axis and tile count: { tiles, strip, approach } as [x, y]
// lists (zones may run off the map)
function runwayZones(axis, sx, sy, n) {
  const ux = axis === 'x' ? 1 : 0, uy = 1 - ux, vx = uy, vy = ux;
  const tiles = [], strip = [], approach = [];
  for (let k = 0; k < n; k++) {
    tiles.push([sx + k * ux, sy + k * uy]);
    for (let s = 1; s <= RUNWAY_STRIP; s++) {
      strip.push([sx + k * ux + s * vx, sy + k * uy + s * vy]);
      strip.push([sx + k * ux - s * vx, sy + k * uy - s * vy]);
    }
  }
  for (const k0 of [-APPROACH_LEN, n]) for (let k = k0; k < k0 + APPROACH_LEN; k++) for (let s = -APPROACH_HALF; s <= APPROACH_HALF; s++) {
    approach.push([sx + k * ux + s * vx, sy + k * uy + s * vy]);
  }
  return { tiles, strip, approach };
}
// the runway's noise footprint: fn(x, y, level 0..1) for every tile of it on the map
function runwayNoise(axis, sx, sy, n, len, fn) {
  const ux = axis === 'x' ? 1 : 0, uy = 1 - ux, vx = uy, vy = ux;
  const L = Math.round(NOISE_APPROACH * len / 1800);
  for (let k = -L; k < n + L; k++) {
    let half = NOISE_SIDE, lvl = 1;
    if (k < 0 || k >= n) {
      const f = (k < 0 ? -k : k - n + 1) / L;
      half = Math.round(lerp(NOISE_HALF_NEAR, NOISE_HALF_FAR, f));
      lvl = lerp(1, NOISE_FAR_LEVEL, f);
    }
    for (let s = -half; s <= half; s++) {
      const x = sx + k * ux + s * vx, y = sy + k * uy + s * vy;
      if (inMap(x, y)) fn(x, y, lvl * (1 - 0.4 * Math.abs(s) / (half + 1)));
    }
  }
}

// the houses a runway's noise footprint would cover, in house units (noiseHouses' unit: ×10 is what the warnings say)
function noiseUnits(axis, sx, sy, n, len) {
  let sum = 0;
  runwayNoise(axis, sx, sy, n, len, (x, y) => { if (inMap(x, y) && game.terrain[idx(x, y)] === T_TOWN) sum += game.dens[idx(x, y)]; });
  return Math.round(sum / 100);
}

// the tiles just outside one side of a footprint (dir 0..3, contracts § 1), on the map
function sideTiles(fp, dir) {
  const out = [];
  if (dir === 0 || dir === 2) { const y = dir === 0 ? fp.y - 1 : fp.y + fp.h; for (let x = fp.x; x < fp.x + fp.w; x++) if (inMap(x, y)) out.push([x, y]); }
  else { const x = dir === 3 ? fp.x - 1 : fp.x + fp.w; for (let y = fp.y; y < fp.y + fp.h; y++) if (inMap(x, y)) out.push([x, y]); }
  return out;
}
function ringTiles(fp) { return [0, 1, 2, 3].flatMap((d) => sideTiles(fp, d)); }

// the building of a small or medium terminal on its plot, in tiles from the plot's top corner: { x, y, w, h }
// (fractional; contracts § 1: in the middle of the plot's landside half; the large one fills the plot)
function terminalBuildingRect(b, size) {
  const k = TERMINAL_KINDS[b.kind].plot, bd = TERMINALS[b.kind][size === undefined ? b.size : size].building;
  const along = (k.w - bd.w) / 2;
  let across = size === 2 || bd.h >= k.h ? 0 : k.h * 0.75 - bd.h / 2;   // across: from the airside edge
  across = clamp(across, 0, k.h - bd.h);
  switch (b.dir) {
    case 0: return { x: along, y: across, w: bd.w, h: bd.h };
    case 2: return { x: along, y: k.h - across - bd.h, w: bd.w, h: bd.h };
    case 3: return { x: across, y: along, w: bd.h, h: bd.w };
    default: return { x: k.h - across - bd.h, y: along, w: bd.h, h: bd.w };
  }
}

// ── zones and links (rebuilt when dirty) ──

function updateZones() {
  if (!run.zonesDirty) return;
  run.strip.fill(0); run.approach.fill(0); run.noise.fill(0);
  for (const b of game.buildings) {
    if (b.type !== 'runway') continue;
    const n = RUNWAY_TILES[b.len], z = runwayZones(b.axis, b.x, b.y, n);
    for (const [x, y] of z.strip) if (inMap(x, y)) run.strip[idx(x, y)]++;
    for (const [x, y] of z.approach) if (inMap(x, y)) run.approach[idx(x, y)]++;
    runwayNoise(b.axis, b.x, b.y, n, b.len, (x, y, l) => { const i = idx(x, y); if (l > run.noise[i]) run.noise[i] = l; });
  }
  run.zonesDirty = false;
}

// `jumps` (optional): a Map tile → [tiles] reached from it as if they were its neighbours (the road through a tunnel)
function floodFill(out, seeds, pass, jumps) {
  out.fill(0);
  const q = [];
  for (const i of seeds) { out[i] = 1; q.push(i); }
  while (q.length) {
    const i = q.pop(), x = i % game.W, y = (i - x) / game.W;
    for (const [dx, dy] of SIDE_STEP) {
      const nx = x + dx, ny = y + dy;
      if (!inMap(nx, ny)) continue;
      const j = idx(nx, ny);
      if (!out[j] && pass(j)) { out[j] = 1; q.push(j); }
    }
    const far = jumps && jumps.get(i);
    if (far) for (const j of far) if (!out[j] && pass(j)) { out[j] = 1; q.push(j); }
  }
}
// the road through the tunnels: the tile outside one end → the tile outside the other (a Map of tile indexes, both ways). A road reaches
// a tunnel only along its axis, at its ends: the tiles under the ground and the ends' sides are not linked
function tunnelJumps() {
  const out = new Map();
  for (const b of game.buildings) {
    if (b.type !== 'tunnel' || b.build) continue;
    const [a, c] = tunnelEnds(b);
    if (!inMap(a.ox, a.oy) || !inMap(c.ox, c.oy)) continue;
    const i = idx(a.ox, a.oy), j = idx(c.ox, c.oy);
    if (!out.has(i)) out.set(i, []);
    if (!out.has(j)) out.set(j, []);
    out.get(i).push(j); out.get(j).push(i);
  }
  return out;
}
function updateLinks() {
  updateZones();
  if (!run.linksDirty) return;
  const runwayTiles = [], highway = [];
  for (const b of game.buildings) if (b.type === 'runway') eachTile(b, (x, y, i) => runwayTiles.push(i));
  for (let i = 0; i < game.layer.length; i++) if (game.layer[i] === L_HIGHWAY) highway.push(i);
  floodFill(run.taxiLinked, runwayTiles, (j) => game.layer[j] === L_TAXIWAY || game.layer[j] === L_APRON);
  floodFill(run.roadLinked, highway, (j) => game.layer[j] === L_ROAD, tunnelJumps());
  run.linksDirty = false;
  run.netVersion++;               // the taxi paths and the stands are worked out again (sim/runways.js Taxi)
}

// what a building at `fp` (of type `type`, facing `dir`) lacks to work: the card's and the ghost's warnings
function needsWarnings(type, fp, dir, self) {
  updateLinks();
  const d = BUILDINGS[type], out = [];
  const roadState = (list) => {
    if (list.some(([x, y]) => run.roadLinked[idx(x, y)])) return null;
    return list.some(([x, y]) => game.layer[idx(x, y)] === L_ROAD) ? tr('The road does not reach the highway') : tr('No road');
  };
  for (const need of d.needs || []) {
    if (need === 'road') { const w = roadState(ringTiles(fp)); if (w) out.push(w); }
    else if (need === 'taxi') {
      const own = d.onApron ? rectTiles(fp.x, fp.y, fp.x + fp.w - 1, fp.y + fp.h - 1) : [];
      const ring = ringTiles(fp);
      const linked = own.some(([x, y]) => run.taxiLinked[idx(x, y)]) || ring.some(([x, y]) => run.taxiLinked[idx(x, y)]);
      // (round 9 · 5) a building beside no paving at all (the fuel farm, the fire station) says what to draw, not "a runway": the newcomer read it as "move the runway"
      const paved = d.onApron || ring.some(([x, y]) => game.layer[idx(x, y)] === L_TAXIWAY || game.layer[idx(x, y)] === L_APRON);
      if (!linked) out.push(paved ? tr('Not connected to a runway') : tr('No taxiway or apron next to it: draw a taxiway to it'));
    } else if (need === 'apron') {
      if (!ringTiles(fp).some(([x, y]) => game.layer[idx(x, y)] === L_APRON)) out.push(tr('No apron next to it'));
    } else if (need === 'airside') {
      const air = sideTiles(fp, dir);
      if (!air.some(([x, y]) => game.layer[idx(x, y)] === L_APRON)) out.push(tr('No apron on the plane side'));
      else if (!air.some(([x, y]) => run.taxiLinked[idx(x, y)])) out.push(tr('Not connected to a runway'));
    } else if (need === 'landside') {
      const w = roadState(sideTiles(fp, (dir + 2) % 4));
      if (w) out.push(w);
    }
  }
  return out;
}

// the share of the wind rose blowing across a runway of this axis hard enough to close it (the crosswind sine passes
// CROSSWIND_SIN, the limit Runways.closedWhy uses; 0..1); x runs NW–SE (135°), y NE–SW (45°)
// (playtest A35: `limit` is the crosswind sine, CROSSWIND_SIN or, in a gale, CROSSWIND_SIN_GALE; `axes` the runways' axes that must ALL
// be crossed — two runways on both axes close only in a wind that crosses both)
function crosswindShare(axis, limit, axes) {
  return crosswindDirs(axis, limit, axes).reduce((s, k) => s + game.wind.rose[k], 0);
}
// the rose's directions (0 = N … 7 = NW: where the wind blows from) that cross a runway of this axis hard enough to close it
function crosswindDirs(axis, limit, axes) {
  const out = [], lim = limit === undefined ? CROSSWIND_SIN : limit, list = axes || [axis];
  for (let k = 0; k < 8; k++) if (list.every((a) => Math.abs(Math.sin((k * 45 - (a === 'x' ? 135 : 45)) * Math.PI / 180)) > lim)) out.push(k);
  return out;
}
// what the sky does in an average hour of a year here: { gale: the share of the hours in a gale, strong: the chance of a strong-wind
// hour outside a gale } per month (the climate's windiness as Runways.makeWind draws it, the gales as Weather.make does)
function skyYear() {
  const W = Weather.def(), S = Weather.site(), k = diff().weather, C = countryDef().climateByMonth;
  let len = 0, n = 0;
  for (let from = GALE_START[0]; from <= GALE_START[1]; from++) for (let h = GALE_HOURS[0]; h <= GALE_HOURS[1]; h++) { len += Math.min(24, from + h) - from; n++; }
  const out = [];
  for (let m = 0; m < 12; m++) {
    const days = clamp((W.gale[m] || 0) / DAYS_PER_MONTH * S.wind * k, 0, 0.92);
    out.push({ gale: days * (len / n) / 24, strong: clamp(C.wind[m] * WIND_STRONG_SHARE * k, 0, 1) });
  }
  return out;
}
// the share of the time a runway of this axis (or runways on all of `axes`) is closed by a crosswind (0..1): the rose's crossing share
// × the chance of a strong-wind hour, and in a gale hour the share crossing at the gale's lower limit (playtest A6: the gale's hours
// are not left out any more — they closed a third more of Iceland's hours than the figure said)
function crosswindClosed(axis, axes) {
  let p = 0;
  const calm = crosswindShare(axis, CROSSWIND_SIN, axes), gale = crosswindShare(axis, CROSSWIND_SIN_GALE, axes);
  for (const m of skyYear()) p += m.gale * gale + (1 - m.gale) * m.strong * calm;
  return p / 12;
}
// the names of the compass points, as the rose lists them: 0 = N … 7 = NW
function compassName(k) { return tr(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][k]); }

// round 3 · U14, playtest A35: the crosswind warning of a runway axis — the figure, and what a second runway would do: with one axis
// clearly worse the other axis's figure beside it; with the two alike (a wind from N, E, S or W crosses both) the second runway's
// worth. An island or a valley with one axis gives the player nothing to choose: '' then.
// Round 4b · I3: `others` are the axes of the runways that already stand (not this one). A runway beside an existing one on the same
// axis says plainly that the closing does not change (only the other axis would); on the other axis, what the two axes together make;
// on a built runway's card with other runways (`card`), the figure of the whole airport
function crosswindWarning(axis, others, card) {
  const other = axis === 'x' ? 'y' : 'x', here = crosswindClosed(axis), alt = crosswindClosed(other), rest = others || [];
  const pct = (v) => Math.round(v * 100);
  if (curSite().runwayAxis) return '';
  if (here <= CROSSWIND_WARN) {
    // (final playtest · 6) a quiet axis beside a runway on the other one still cuts the airport's closing a lot: say it (capital seed 1: x 10 %, y 9 %, both 6 %)
    if (!card && rest.length && rest.indexOf(axis) < 0) {
      const now = crosswindClosed(rest[0]), both = crosswindClosed(axis, ['x', 'y']);
      if (now - both >= CROSSWIND_GAIN) return tr('On the other axis: with two axes the airport will be closed by crosswind about {m} % of the time (now about {n} %)', { n: pct(now), m: pct(both) });
    }
    return '';
  }
  if (rest.length) {
    const all = rest.indexOf(axis) >= 0 ? rest : rest.concat(axis), whole = crosswindClosed(axis, all), n = pct(here);
    if (card) {
      return pct(whole) >= n - 1 ? tr('Closed by crosswind about {n} % of the time; the runways are parallel, so the airport is closed just as often', { n })
        : tr('Closed by crosswind about {n} % of the time (the airport with all its runways: about {m} %)', { n, m: pct(whole) });
    }
    if (rest.indexOf(other) >= 0 && rest.indexOf(axis) >= 0) return tr('Closed by crosswind about {n} % of the time; the airport already has both axes: another runway does not cut it further', { n });
    if (rest.indexOf(axis) >= 0) return tr('Parallel to the first runway: the airport stays closed by crosswind about {n} % of the time, this changes nothing; only a runway on the other axis would (to about {m} %)', { n, m: pct(crosswindClosed(axis, ['x', 'y'])) });
    return tr('On the other axis: with two axes the airport will be closed by crosswind about {m} % of the time (now about {n} %)', { n: pct(crosswindClosed(rest[0])), m: pct(crosswindClosed(axis, ['x', 'y'])) });
  }
  if (Math.abs(here - alt) >= CROSSWIND_AXIS_GAP) return tr('Closed by crosswind about {n} % of the time (the other axis: about {m} %)', { n: pct(here), m: pct(alt) });
  return tr('Closed by crosswind about {n} % of the time on either axis: a second runway on the other axis would cut that to about {m} %, a parallel one would not help',
    { n: pct(here), m: pct(crosswindClosed(axis, ['x', 'y'])) });
}
// the axes of the runways standing, but `self`
function otherAxes(self) { return game.buildings.filter((o) => o.type === 'runway' && o !== self).map((o) => o.axis); }

// the town tiles inside the noise footprints: { tiles, houses } (houses = the density summed, 100 = one full tile)
function noiseHouses() {
  updateZones();
  let tiles = 0, houses = 0;
  for (let i = 0; i < run.noise.length; i++) if (run.noise[i] > 0 && game.terrain[i] === T_TOWN) { tiles++; houses += game.dens[i]; }
  return { tiles, houses: Math.round(houses / 100) };
}

// (round 7 · К) what buying the house tiles `tiles` ([x, y]) does: { tiles, houses (about how many: the density summed ÷ 10), loud (of them under
// the noise now), pts (the Neighbours points the noise would stop taking off at today's traffic) }. A quiet house changes no meter: Neighbours counts
// only the houses under the noise (sim/meters.js neighboursTarget), so buying the town away from it is neutral — it buys land, not happiness
function housesEffect(tiles) {
  updateZones();
  let n = 0, dens = 0, loud = 0;
  for (const [x, y] of tiles) {
    if (!inMap(x, y)) continue;
    const i = idx(x, y);
    if (game.terrain[i] !== T_TOWN) continue;
    n++; dens += game.dens[i];
    if (run.noise[i] > 0) loud += game.dens[i];
  }
  let pts = 0;
  if (loud > 0) {
    let all = 0;
    for (let i = 0; i < run.noise.length; i++) if (run.noise[i] > 0 && game.terrain[i] === T_TOWN) all += game.dens[i];
    const t = Meters.traffic(), k = Programmes.noiseK();
    pts = (Meters.noisePoints(all / 100, t.flights, t.night) - Meters.noisePoints((all - loud) / 100, t.flights, t.night)) * k;
  }
  return { tiles: n, houses: Math.max(n ? 1 : 0, Math.round(dens / 10)), loud: loud > 0 ? Math.max(1, Math.round(loud / 10)) : 0, pts };
}
// the share of its movements an hour a runway keeps with `hills` hill or mountain tiles under its approaches (playtest A38:
// Runways.movesHourRaw and the warning below take it from here)
function runwayHillsK(hills) { return Math.max(RUNWAY_HILL_MIN, 1 - RUNWAY_HILL_X * hills); }
// "Hills under the approach: 6 tiles, about −24 % (18 movements an hour)": what the hills cost the runway with the tower the airport has
function hillsWarning(hills) {
  const k = runwayHillsK(hills), tower = game.buildings.some((o) => o.type === 'towerL' && !o.build) ? TOWER_L_X : 1;
  const m = RUNWAY_MOVES_HOUR * tower * k * (game.site === 'valley' ? VALLEY_RUNWAY_X : 1);
  return tr('Hills under the approach: {n} tiles, about −{p} % ({m} take-offs and landings an hour)', { n: hills, p: Math.round((1 - k) * 100), m: Math.round(m) });
}

// what `units` house units under the noise take off Neighbours at a small and a busy airport (the ghost's and the card's line), or ''
function neighboursLine(units) {
  const p = NOISE_PREVIEW_FLIGHTS.map((f) => Math.round(Meters.noisePoints(units, f, NOISE_PREVIEW_NIGHT)));
  return p[0] >= 1 ? tr('Neighbours: about −{a} points at {f} flights a day, −{b} at {g}', { a: p[0], f: NOISE_PREVIEW_FLIGHTS[0], b: p[1], g: NOISE_PREVIEW_FLIGHTS[1] }) : '';
}
// (playtest round 4b · I4) the houses under all the runways' noise after runway b is lengthened to `len` from its first tile `start`:
// { before, after } in house units (×10 is what the texts say). The union: the other runways' noise stays
function extendNoise(b, len, start) {
  updateZones();
  const seen = new Set();
  let before = 0, after = 0;
  for (let i = 0; i < run.noise.length; i++) if (run.noise[i] > 0 && game.terrain[i] === T_TOWN) { before += game.dens[i]; after += game.dens[i]; seen.add(i); }
  runwayNoise(b.axis, start[0], start[1], RUNWAY_TILES[len], len, (x, y) => {
    const i = idx(x, y);
    if (game.terrain[i] === T_TOWN && !seen.has(i)) { seen.add(i); after += game.dens[i]; }
  });
  return { before: Math.round(before / 100), after: Math.round(after / 100) };
}
// "Houses in the noise: from 0 to 73 · Neighbours about −29 points …" for the Lengthen buttons ('' when the noise gains no house)
function extendNoiseText(b, len, start) {
  const n = extendNoise(b, len, start);
  if (n.after <= n.before) return '';
  const p = NOISE_PREVIEW_FLIGHTS.map((f) => Math.round(Meters.noisePoints(n.after, f, NOISE_PREVIEW_NIGHT) - Meters.noisePoints(n.before, f, NOISE_PREVIEW_NIGHT)));
  const head = tr('Houses in the noise: from {a} to {b}', { a: n.before * 10, b: n.after * 10 });
  return p[0] >= 1 ? head + ' · ' + tr('Neighbours: about −{a} points at {f} flights a day, −{b} at {g}', { a: p[0], f: NOISE_PREVIEW_FLIGHTS[0], b: p[1], g: NOISE_PREVIEW_FLIGHTS[1] }) : head;
}

// (round 4b · I4) what a built runway's noise costs, for its card: the houses under it and the Neighbours points — [] with none. Not among
// buildingWarnings: those say what keeps the thing from working (the minimal airport and the checks read them as "not ok")
function runwayNoiseLines(b) {
  const units = noiseUnits(b.axis, b.x, b.y, RUNWAY_TILES[b.len], b.len);
  if (units < 1) return [];
  const out = [tr('Houses in its noise: about {n}', { n: units * 10 })], nl = neighboursLine(units);
  if (nl) out.push(nl);
  return out;
}

// the warnings on a built (or building) thing's card
function buildingWarnings(b) {
  if (b.type === 'runway') {
    const out = [];
    if (!game.buildings.some((o) => o.type === 'towerS' || o.type === 'towerL')) out.push(tr('No control tower: no flights'));
    if (!game.buildings.some((o) => o.type === 'fire')) out.push(tr('No fire station: no flights'));
    if (!b.build && !Runways.serves(b, null)) out.push(tr('No taxiway joins it to a stand: no flights use it'));
    const cwText = crosswindWarning(b.axis, otherAxes(b), true);
    if (cwText) out.push(cwText);
    let hills = 0;
    const z = runwayZones(b.axis, b.x, b.y, RUNWAY_TILES[b.len]);
    for (const [x, y] of z.approach) if (inMap(x, y) && (game.terrain[idx(x, y)] === T_HILL || game.terrain[idx(x, y)] === T_MOUNTAIN)) hills++;
    if (hills) out.push(hillsWarning(hills));
    return out;
  }
  // a road tunnel: a road at each end (the tile just outside it, along its axis), else it carries no car
  if (b.type === 'tunnel') {
    const road = tunnelRoadEnds(b);
    return road === 2 ? [] : road === 1 ? [tr('A road at one end only: draw one to the other end too')] : [tr('No road at its ends yet: draw a road to each end')];
  }
  return needsWarnings(b.type, b, b.dir, b);
}

// ── the ground under one tile ──

// can this tile take `kind` ('building' | 'pave' — runway, taxiway, apron, road: water is filled — | 'fence')?
// → { reason } or { extra, fill, clear }: the terrain's extra cost (embankment, forest, rock). `soft` (round 7 · Ж): a hill, and water
// under a building, are not refused here — groundFix() counts them with the land, as what is levelled or filled with the building
function groundCheck(x, y, kind, ignoreLand, soft) {
  if (!inMap(x, y)) return { reason: tr('Outside the map') };
  const i = idx(x, y), t = game.terrain[i];
  if (!ignoreLand && !game.owned[i]) return { reason: tr('Not your land') };
  if (t === T_TOWN) return { reason: tr('In the town') };
  if (t === T_MOUNTAIN) return { reason: tr('Mountains') };
  if (t === T_HILL) return soft ? { extra: 0, fill: 0, clear: 0 } : { reason: tr('Hills') };
  if (game.layer[i] === L_HIGHWAY) return { reason: tr('The highway is here') };
  if (t === T_WATER) {
    if (soft && kind !== 'pave') return { extra: 0, fill: 0, clear: 0 };
    if (kind !== 'pave') return { reason: tr('Can\'t build on water') };
    return { extra: Math.round(FILL_PRICE * priceMul()), fill: 1, clear: 0 };
  }
  if (t === T_FOREST) return { extra: Math.round(FOREST_CLEAR_PRICE * priceMul()), fill: 0, clear: 1 };
  if (t === T_ROCK && kind !== 'fence') return { extra: Math.round(ROCK_CLEAR_PRICE * priceMul()), fill: 0, clear: 1 };
  return { extra: 0, fill: 0, clear: 0 };
}

// a refusal with how many tiles it concerns: `placeResult` takes it as { reason, detail: "Mountains: 3 tiles" } and
// keeps `reason` the plain text (the bot and the checks compare it) and `detail` for the player (one tile: just the
// reason); `bad(x, y)` tells whether a tile of `tiles` has this reason
function many(reason, tiles, bad) {
  let n = 0;
  for (const [x, y] of tiles) if (inMap(x, y) && bad(x, y)) n++;
  return n > 1 ? { reason, detail: tr('{reason}: {n} tiles', { reason, n }) } : reason;
}
// the same for the ground's own reasons (groundCheck)
function manyGround(reason, tiles, kind, ignoreLand) {
  return many(reason, tiles, (x, y) => groundCheck(x, y, kind, ignoreLand).reason === reason);
}

// (round 7 · Ж, docs/game-ui.md rule 4: a refusal names the way out) the ground a building or a terminal needs made ready on its footprint:
// the land to buy (`buy`, `land` their price), the hills to level (`hills`, `level`: the Level hills tool's price, from HILLS_RANK) and the
// water to fill (`water`, `fill`: the Reclaim tool's price, from RECLAIM_RANK) — null when it needs nothing. `go`: `take` (the ghost's o.buy,
// as a runway's one-click purchase since round 6 · group 7) and nothing locked, so it is done with the building (takeGround in sim/actions.js);
// else the refusal's `reason` (the plain first one: the bot and the checks compare it) and `lines` (each part with its price, and the rank
// a locked part opens at). `extra` = land + level + fill; `head` the action's words ("Buy the land and build", "Level and build", …).
function groundFix(tiles, take) {
  const buy = [], hills = [], water = [], seen = new Set();
  let land = 0, level = 0;
  for (const [x, y] of tiles) {
    if (!inMap(x, y)) continue;
    const i = idx(x, y);
    if (seen.has(i)) continue;
    seen.add(i);
    const t = game.terrain[i];
    if (!game.owned[i]) { buy.push([x, y]); land += landPrice(x, y); }
    if (t === T_HILL) { hills.push([x, y]); level += levelPrice(x, y); } else if (t === T_WATER) water.push([x, y]);
  }
  if (!buy.length && !hills.length && !water.length) return null;
  const fill = water.length * Math.round(RECLAIM_PRICE * priceMul());
  const lockHills = hills.length && game.rank < HILLS_RANK ? Lacks.locked(HILLS_RANK) : null;
  const lockWater = water.length && game.rank < RECLAIM_RANK ? Lacks.locked(RECLAIM_RANK) : null;
  const f = { buy, land: Math.round(land), hills, level: Math.round(level), water, fill, lockHills, lockWater };
  f.extra = f.land + f.level + f.fill;
  f.go = !!take && !lockHills && !lockWater;
  f.reason = buy.length ? tr('Not your land') : hills.length ? tr('Hills') : tr('Can\'t build on water');
  f.lines = groundLines(f);
  f.head = groundHead(f);
  return f;
}
// what a groundFix takes, a line a part: "Land to buy: 6 tiles, 3 M", "A hill: level it for 4 M" ("Hills: 4 tiles, level them for 18 M"),
// "Water: fill 2 tiles for 28 M"; a locked part ends with the rank it opens at (Lacks.rank)
function groundLines(f) {
  const out = [];
  if (f.buy.length) out.push(tr('Land to buy: {n} tile, {money}|Land to buy: {n} tiles, {money}', { n: f.buy.length, money: fmtMoney(f.land) }));
  if (f.hills.length) out.push(tr('A hill: level it for {money}|Hills: {n} tiles, level them for {money}', { n: f.hills.length, money: fmtMoney(f.level) }) + (f.lockHills ? ' · ' + Lacks.text({ ok: false, reason: f.lockHills }) : ''));
  if (f.water.length) out.push(tr('Water: fill {n} tile for {money}|Water: fill {n} tiles for {money}', { n: f.water.length, money: fmtMoney(f.fill) }) + (f.lockWater ? ' · ' + Lacks.text({ ok: false, reason: f.lockWater }) : ''));
  return out;
}
// a refusal for the hills among `tiles` (a runway and its strip, a drawn line): what levelling them costs (the Level hills tool) and, before
// HILLS_RANK, the rank it opens at — { reason: "Hills", detail: "Hills: 12 tiles, level them for 60 M" }
function hillsRefusal(tiles) {
  const f = groundFix(tiles.filter(([x, y]) => inMap(x, y) && game.terrain[idx(x, y)] === T_HILL), false);
  if (!f) return tr('Hills');
  return { reason: tr('Hills'), detail: groundLines({ buy: [], hills: f.hills, level: f.level, water: [], lockHills: f.lockHills }).join(' · ') };
}
// the words of the one click that does it all: the action the player takes, by what the ground needs
function groundHead(f) {
  const kinds = (f.buy.length ? 1 : 0) + (f.hills.length ? 1 : 0) + (f.water.length ? 1 : 0);
  if (kinds > 1) return tr('Prepare the ground and build');
  if (f.buy.length) return tr('Buy the land and build');
  if (f.hills.length) return tr('Level and build');
  return tr('Fill {n} tile and build|Fill {n} tiles and build', { n: f.water.length });
}
// the refusal or the extras of a building's ground (checkBuilding, checkTerminal): { refuse } a placeResult when it cannot go on, else
// { extra } the price of the ground taken with it
function groundStep(f, cost, warnings, tiles, extras) {
  if (!f) return { extra: 0 };
  // a part not open yet is the one blocker: said alone, first (the land to buy would only bury it)
  const lock = f.lockHills || f.lockWater;
  if (!f.go && lock) {
    const only = groundLines({ buy: [], hills: f.lockHills ? f.hills : [], level: f.level, water: f.lockWater ? f.water : [], fill: f.fill, lockHills: f.lockHills, lockWater: f.lockWater });
    return { refuse: placeResult(false, cost, { reason: f.lockHills ? tr('Hills') : tr('Can\'t build on water'), detail: only.join(' · ') }, warnings, tiles, Object.assign(extras, { fix: f, soft: false, total: Math.round(cost + f.extra) })) };
  }
  if (!f.go) return { refuse: placeResult(false, cost, { reason: f.reason, detail: f.lines.join(' · ') }, warnings, tiles, Object.assign(extras, { fix: f, soft: !f.lockHills && !f.lockWater, total: Math.round(cost + f.extra) })) };
  return { extra: f.extra };
}

function placeResult(ok, cost, reason, warnings, tiles, extra) {
  const detail = reason && typeof reason === 'object' ? reason.detail : null;
  if (detail) reason = reason.reason;
  const out = Object.assign({ ok, cost: Math.round(cost), reason: reason || null, detail: detail || reason || null, warnings: warnings || [], tiles: tiles || [], skipped: [] }, extra || {});
  // (track C) the money a refusal lacks: the UI shows "Not enough money: 3 M short" (lackText) and the bank's offer
  if (!ok && out.reason && out.reason === tr('Not enough money') && out.short === undefined) out.short = Math.max(0, Math.round(cost - game.money));
  return out;
}
// the money and the terrain's extras as warnings
function extrasWarnings(fill, clear) {
  const w = [];
  if (fill) w.push(tr('Embankment over water: {cost}', { cost: fmtMoney(fill) }));
  if (clear) w.push(tr('Clearing the ground: {cost}', { cost: fmtMoney(clear) }));
  return w;
}

// ── the checks, tool by tool ──

function placeCheck(toolId, o) {
  if (!game) return placeResult(false, 0, tr('No game'));
  const tool = TOOL_BY_ID[toolId];
  if (!tool) return placeResult(false, 0, tr('No such tool'));
  updateLinks();
  if (tool.type === 'runway') return checkRunway(tool.len, o);     // (o.buy: the land and the water beside it are bought and filled with it)
  if (tool.type === 'terminal') return checkTerminal(tool.kind, o);
  if (tool.type === 'tunnel') return checkTunnel(o);
  if (tool.drag) return checkTiles(tool, tool.drag === 'line' ? lineTiles(o.x0, o.y0, o.x1, o.y1) : rectTiles(o.x0, o.y0, o.x1, o.y1), !!o.buy);
  return checkBuilding(tool.type, o);
}

// (round 9 · 5: "set the fuel farm by the apron" had no free place on the minimal airport, and the newcomer tried every tile) the nearest place to the paving
// where a building of tool `toolId` stands on land already yours and works at once (no warning): { x, y, dir } or null — the asks' Show me goes there,
// and with null the ask says to draw a taxiway out first. Only the tiles within SPOT_REACH of a taxiway or the apron are tried
function spotFor(toolId) {
  const tool = TOOL_BY_ID[toolId];
  if (!game || !tool || tool.drag || tool.type === 'runway' || tool.type === 'terminal') return null;
  updateLinks();
  const near = new Uint8Array(game.W * game.H);
  for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
    if (!run.taxiLinked[idx(x, y)]) continue;
    for (let dy = -SPOT_REACH; dy <= SPOT_REACH; dy++) for (let dx = -SPOT_REACH; dx <= SPOT_REACH; dx++) {
      const u = x + dx, v = y + dy;
      if (u >= 0 && v >= 0 && u < game.W && v < game.H) near[idx(u, v)] = 1;
    }
  }
  const T = game.buildings.find((b) => b.type === 'terminal'), cx = T ? T.x + T.w / 2 : game.W / 2, cy = T ? T.y + T.h / 2 : game.H / 2;
  let best = null;
  for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
    if (!near[idx(x, y)]) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (best && d >= best.d) continue;
    for (let dir = 0; dir < 4; dir++) {
      // (it works there: nothing it needs is missing, it faces its pavement; a clearing of a few trees is fine, a hill to level or water to fill is not)
      const c = checkBuilding(tool.type, { x, y, dir }, { ignoreMoney: true });
      if (c.ok && c.fp && !needsWarnings(tool.type, c.fp, c.fp.dir).length && !Facing.wrongWay(tool.type, c.fp, c.fp.dir)
        && !(c.total > BUILDINGS[tool.type].price * priceMul() * SPOT_EXTRA_MAX)) { best = { x, y, dir, d }; break; }
    }
  }
  return best && { x: best.x, y: best.y, dir: best.dir };
}

// a building on its footprint (not a runway, a terminal or a tile layer)
function checkBuilding(type, o, opts) {
  const d = BUILDINGS[type], dir = d.oriented ? (o.dir | 0) & 3 : 0;
  const size = footprint(type, { dir });
  const fp = { x: o.x, y: o.y, w: size.w, h: size.h, dir };
  const tiles = rectTiles(fp.x, fp.y, fp.x + fp.w - 1, fp.y + fp.h - 1);
  let cost = d.price * priceMul(), fill = 0, clear = 0;
  if (d.snowOnly && !countryDef().snow) return placeResult(false, cost, tr('Only in countries with snow'), [], tiles, { fp });
  const lock = lockedReason(d.unlock);
  if (lock) return placeResult(false, cost, lock, [], tiles, { fp });
  if (tiles.length < fp.w * fp.h) return placeResult(false, cost, tr('Outside the map'), [], tiles, { fp });
  // (round 5 · group 3) a stand beside a terminal's flank or road side faces nothing; (round 8) one on the part of its airside edge the terminal's size has
  // not opened waits for that size: refused with the reason before the apron is asked for (paving there would not help)
  if (d.onApron) { const zone = Facing.standZone(fp, type); if (zone) return placeResult(false, cost, zone, [], tiles, { fp }); }
  // (2026-12-20) a terminal's apron reserve takes only the apron, taxiways and stands
  else { const res = tiles.filter(([x, y]) => Terminal.reserveAt(x, y)); if (res.length) return placeResult(false, cost, many(RESERVE_ONLY(), tiles, (x, y) => !!Terminal.reserveAt(x, y)), [], tiles, { fp }); }
  for (const [x, y] of tiles) {
    const i = idx(x, y);
    if (d.onApron) {
      if (!game.owned[i]) return placeResult(false, cost, many(tr('Not your land'), tiles, (x, y) => !game.owned[idx(x, y)]), [], tiles, { fp });
      if (game.layer[i] !== L_APRON) return placeResult(false, cost, many(tr('Stands go on the apron'), tiles, (x, y) => game.layer[idx(x, y)] !== L_APRON), [], tiles, { fp });
    } else {
      const g = groundCheck(x, y, 'building', true, true);       // (round 7 · Ж: the land, a hill, water are counted by groundFix below)
      if (g.reason) return placeResult(false, cost, manyGround(g.reason, tiles, 'building', true), [], tiles, { fp });
      if (game.layer[i] !== L_NONE) return placeResult(false, cost, many(tr('Something is already here'), tiles, (x2, y2) => game.layer[idx(x2, y2)] !== L_NONE || !!run.occ[idx(x2, y2)]), [], tiles, { fp });
      cost += g.extra; clear += g.extra;
    }
    if (run.occ[i]) return placeResult(false, cost, many(tr('Something is already here'), tiles, (x2, y2) => game.layer[idx(x2, y2)] !== L_NONE || !!run.occ[idx(x2, y2)]), [], tiles, { fp });
    if (run.strip[i]) return placeResult(false, cost, many(tr('Runway safety strip: nothing may stand here'), tiles, (x2, y2) => !!run.strip[idx(x2, y2)]), [], tiles, { fp });
    if (d.tall && run.approach[i]) return placeResult(false, cost, many(tr('Approach zone: nothing tall here'), tiles, (x2, y2) => !!run.approach[idx(x2, y2)]), [], tiles, { fp });
  }
  const warnings = extrasWarnings(fill, opts && opts.moving ? 0 : clear).concat(needsWarnings(type, fp, dir));
  // … and a building that meets its pavement with its flank or back says so (turn it): a note, not a refusal
  const note = Facing.note(type, fp, dir);
  if (note) warnings.push(note);
  // (round 7 · Ж) the land to buy, the hills to level, the water to fill: done with the building (o.buy) or the refusal says what and for how much
  const fix = d.onApron ? null : groundFix(tiles, (o && o.buy) || (opts && opts.buyLand)), gs = groundStep(fix, cost, warnings, tiles, { fp });
  if (gs.refuse) return gs.refuse;
  const total = Math.round(cost + gs.extra), ext = { fp, fix, total };
  if (!(opts && opts.ignoreMoney) && game.money < total) return placeResult(false, cost, tr('Not enough money'), warnings, tiles, Object.assign(ext, { short: Math.max(0, Math.round(total - game.money)) }));
  return placeResult(true, cost, null, warnings, tiles, ext);
}

// (2026-12-20) the refusal of anything but the apron, a taxiway or a stand on a terminal's apron reserve
function RESERVE_ONLY() { return tr('The terminal\'s apron reserve: only the apron, taxiways and stands go here'); }
// the reserve of a terminal of `kind` at the footprint fp (dir): its tiles [x, y], every one (some may be off the map)
function reserveOfFp(kind, fp) { return Terminal.resTiles({ kind, x: fp.x, y: fp.y, w: fp.w, h: fp.h, dir: fp.dir }).map(([x, y]) => [x, y]); }
// a terminal's whole plot (contracts § 1): the building at size 0, the rest its reserve
function checkTerminal(kind, o, opts) {
  const dir = (o.dir | 0) & 3, size = footprint('terminal', { kind, dir });
  const fp = { x: o.x, y: o.y, w: size.w, h: size.h, dir };
  const tiles = rectTiles(fp.x, fp.y, fp.x + fp.w - 1, fp.y + fp.h - 1);
  let cost = TERMINALS[kind][0].price * priceMul(), clear = 0;
  const lock = lockedReason(TERMINALS[kind][0].unlock);
  if (lock) return placeResult(false, cost, lock, [], tiles, { fp });
  if (tiles.length < fp.w * fp.h) return placeResult(false, cost, tr('Outside the map'), [], tiles, { fp });
  for (const [x, y] of tiles) {
    const i = idx(x, y), g = groundCheck(x, y, 'building', true, true);       // (round 7 · Ж: the land, a hill, water: groundFix below)
    if (g.reason) return placeResult(false, cost, manyGround(g.reason, tiles, 'building', true), [], tiles, { fp });
    if (game.layer[i] !== L_NONE || run.occ[i]) return placeResult(false, cost, many(tr('Something is already here'), tiles, (x2, y2) => game.layer[idx(x2, y2)] !== L_NONE || !!run.occ[idx(x2, y2)]), [], tiles, { fp });
    if (run.strip[i]) return placeResult(false, cost, many(tr('Runway safety strip: nothing may stand here'), tiles, (x2, y2) => !!run.strip[idx(x2, y2)]), [], tiles, { fp });
    if (run.approach[i]) return placeResult(false, cost, many(tr('Approach zone: nothing tall here'), tiles, (x2, y2) => !!run.approach[idx(x2, y2)]), [], tiles, { fp });
    cost += g.extra; clear += g.extra;
    if (Terminal.reserveAt(x, y)) return placeResult(false, cost, many(RESERVE_ONLY(), tiles, (x2, y2) => !!Terminal.reserveAt(x2, y2)), [], tiles, { fp });
  }
  // (2026-12-20) the apron reserve in front of it: RES_ROWS rows of ground for the apron and the stands — no building but a stand, no road, no runway's
  // strip, not another terminal's reserve; its land is bought with the plot (a hill levelled, water filled, forest cleared as for the plot)
  const res = reserveOfFp(kind, fp), self = opts && opts.self;
  if (res.some(([x, y]) => !inMap(x, y))) return placeResult(false, cost, tr('Outside the map'), [], tiles, { fp, res });
  for (const [x, y] of res) {
    const i = idx(x, y), lay = game.layer[i], b = buildingAt(x, y), other = Terminal.reserveAt(x, y);
    const bad = (why, test) => placeResult(false, cost, many(why, res, test), [], res, { fp, res });
    if ((b && !STAND_TYPES[b.type] && b !== self) || (lay !== L_NONE && lay !== L_APRON && lay !== L_TAXIWAY)) return bad(tr('The apron reserve in front of it must be free: only the apron, taxiways and stands may stand there'), (x2, y2) => { const b2 = buildingAt(x2, y2), l2 = game.layer[idx(x2, y2)]; return (b2 && !STAND_TYPES[b2.type] && b2 !== self) || (l2 !== L_NONE && l2 !== L_APRON && l2 !== L_TAXIWAY); });
    if (other && other !== self) return bad(tr('Another terminal\'s apron reserve is here'), (x2, y2) => { const o2 = Terminal.reserveAt(x2, y2); return !!o2 && o2 !== self; });
    if (run.strip[i]) return bad(tr('Runway safety strip: the terminal\'s apron reserve cannot lie on it'), (x2, y2) => !!run.strip[idx(x2, y2)]);
    if (lay === L_NONE) {
      const g = groundCheck(x, y, 'building', true, true);
      if (g.reason) return placeResult(false, cost, manyGround(g.reason, res, 'building', true), [], res, { fp, res });
      cost += g.extra; clear += g.extra;
    }
  }
  const warnings = extrasWarnings(0, opts && opts.moving ? 0 : clear).concat(needsWarnings('terminal', fp, dir));
  const lacks = terminalLacks(warnings);
  const fix = groundFix(tiles.concat(res.filter(([x, y]) => game.layer[idx(x, y)] === L_NONE)), (o && o.buy) || (opts && opts.buyLand)), gs = groundStep(fix, cost, warnings, tiles, { fp, lacks, res });
  if (gs.refuse) return gs.refuse;
  const total = Math.round(cost + gs.extra), ext = { fp, lacks, fix, total, res };
  if (!(opts && opts.ignoreMoney) && game.money < total) return placeResult(false, cost, tr('Not enough money'), warnings, tiles, Object.assign(ext, { short: Math.max(0, Math.round(total - game.money)) }));
  return placeResult(true, cost, null, warnings, tiles, ext);
}
// what a terminal on its plot lacks to work at all, as short phrases (the ghost says "This terminal will not work yet: …")
function terminalLacks(warnings) {
  const out = [];
  for (const [w, s] of [['No apron on the plane side', 'no apron'], ['Not connected to a runway', 'no taxiway to a runway'], ['No road', 'no road (draw one to the highway)'], ['The road does not reach the highway', 'the road does not reach the highway']]) {
    if (warnings.indexOf(tr(w)) >= 0) out.push(tr(s));
  }
  return out;
}

// ── a road tunnel ──

// the price of a tunnel `len` tiles long under the ground, at this country's prices
function tunnelPrice(len) { return (BUILDINGS.tunnel.price + Math.max(0, (len | 0) - 1) * TUNNEL_TILE_PRICE) * priceMul(); }
// how many of a tunnel's ends (b or a footprint) have a road or the highway on the tile just outside them, along its axis — the only
// place a road joins a tunnel: 0, 1 or 2
function tunnelRoadEnds(b) {
  return tunnelEnds(b).filter((e) => inMap(e.ox, e.oy) && (game.layer[idx(e.ox, e.oy)] === L_ROAD || game.layer[idx(e.ox, e.oy)] === L_HIGHWAY)).length;
}
// the axis a tunnel takes under tile (x, y) by itself: across the taxiway (or the road, the runway) that runs there, else `fallback`
function tunnelAxisAt(x, y, fallback) {
  if (!inMap(x, y)) return fallback;
  const paved = (u, v) => {
    if (!inMap(u, v)) return false;
    const l = game.layer[idx(u, v)], b = buildingAt(u, v);
    return l === L_TAXIWAY || l === L_APRON || l === L_ROAD || (!!b && b.type === 'runway');
  };
  if (!paved(x, y)) return fallback;
  const alongX = paved(x - 1, y) || paved(x + 1, y), alongY = paved(x, y - 1) || paved(x, y + 1);
  if (alongX && !alongY) return 'y';
  if (alongY && !alongX) return 'x';
  return fallback;
}
// a tunnel's place from what the player did → { x, y, axis, len } (x, y its first end; len may be out of range: checkTunnel says so).
// o: { x0, y0, x1, y1 } a drag from one end to the other (the longer side sets the axis); the same tile twice (a tap) or { x, y } is the
// middle of a tunnel `o.len` (1) tiles long under the ground along `o.axis`
function tunnelSpan(o) {
  if (o.x0 !== undefined && (o.x0 !== o.x1 || o.y0 !== o.y1)) {
    const dx = o.x1 - o.x0, dy = o.y1 - o.y0, axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    const n = axis === 'x' ? Math.abs(dx) : Math.abs(dy);
    return { x: axis === 'x' ? Math.min(o.x0, o.x1) : o.x0, y: axis === 'y' ? Math.min(o.y0, o.y1) : o.y0, axis, len: n - 1 };
  }
  const cx = o.x0 !== undefined ? o.x0 : o.x, cy = o.y0 !== undefined ? o.y0 : o.y;
  const axis = o.axis === 'y' ? 'y' : 'x', len = Math.max(1, o.len | 0), back = Math.floor((len + 1) / 2);
  return { x: axis === 'x' ? cx - back : cx, y: axis === 'y' ? cy - back : cy, axis, len };
}
// a road tunnel (o as tunnelSpan's; o.buy: the land under its ends is bought, a hill levelled, water filled, as a building's). Its two
// ends stand like a road (not on a runway's safety strip, on empty ground or on a road, which they take over); the tiles between them
// are not checked: anything may be there or come later. opts: { self } the tunnel being moved or made longer or shorter (its own ends
// are free, and it pays only for the tiles beyond what it was bought for: made shorter, nothing comes back), { ignoreMoney, moving }
function checkTunnel(o, opts) {
  opts = opts || {};
  const s = tunnelSpan(o), self = opts.self || null;
  const size = footprint('tunnel', s), fp = { x: s.x, y: s.y, w: size.w, h: size.h, axis: s.axis, len: s.len, dir: 0 };
  const ends = tunnelEnds(fp), tiles = ends.map((e) => [e.x, e.y]);
  let cost = self ? Math.max(0, tunnelPrice(s.len) - self.value) : tunnelPrice(s.len);
  const fail = (reason) => placeResult(false, cost, reason, [], tiles, { fp });
  const lock = lockedReason(BUILDINGS.tunnel.unlock);
  if (lock) return fail(lock);
  if (s.len < 1) return fail(tr('A tunnel needs at least one tile between its ends'));
  if (s.len > TUNNEL_LEN_MAX) return fail(tr('A tunnel is at most {n} tiles long under the ground', { n: TUNNEL_LEN_MAX }));
  if (!inMap(fp.x, fp.y) || !inMap(fp.x + fp.w - 1, fp.y + fp.h - 1)) return fail(tr('Outside the map'));
  const mine = (i) => self && run.occ[i] === self.id;
  let clear = 0;
  for (const [x, y] of tiles) {
    const i = idx(x, y), g = groundCheck(x, y, 'building', true, true);     // (the land, a hill, water: groundFix below, as a building's)
    if (g.reason) return fail(manyGround(g.reason, tiles, 'building', true));
    if (mine(i)) continue;
    if ((game.layer[i] !== L_NONE && game.layer[i] !== L_ROAD) || run.occ[i]) return fail(many(tr('Something is already here'), tiles, (x2, y2) => { const j = idx(x2, y2); return !mine(j) && ((game.layer[j] !== L_NONE && game.layer[j] !== L_ROAD) || !!run.occ[j]); }));
    if (run.strip[i]) return fail(many(tr('Runway safety strip: nothing may stand here'), tiles, (x2, y2) => !!run.strip[idx(x2, y2)]));
    if (Terminal.reserveAt(x, y)) return fail(many(RESERVE_ONLY(), tiles, (x2, y2) => !!Terminal.reserveAt(x2, y2)));
    if (!opts.moving) { cost += g.extra; clear += g.extra; }      // (a move clears its new place for nothing)
  }
  const road = tunnelRoadEnds(fp);
  const warnings = extrasWarnings(0, opts.moving ? 0 : clear);
  if (!road) warnings.push(tr('No road at its ends yet: draw a road to each end'));
  else if (road === 1) warnings.push(tr('A road at one end only: draw one to the other end too'));
  const fix = groundFix(tiles, (o && o.buy) || opts.buyLand), gs = groundStep(fix, cost, warnings, tiles, { fp, under: tunnelUnder(fp) });
  if (gs.refuse) return gs.refuse;
  const total = Math.round(cost + gs.extra), ext = { fp, fix, total, under: tunnelUnder(fp) };
  if (!opts.ignoreMoney && game.money < total) return placeResult(false, cost, tr('Not enough money'), warnings, tiles, Object.assign(ext, { short: Math.max(0, Math.round(total - game.money)) }));
  return placeResult(true, cost, null, warnings, tiles, ext);
}

// why a tunnel's end cannot stand on tile (x, y) (the card's Longer / Shorter: the land must be yours already, no hill, no water) — null when it can
function tunnelEndRefusal(x, y) {
  const g = groundCheck(x, y, 'building');
  if (g.reason) return g.reason;
  const i = idx(x, y);
  if ((game.layer[i] !== L_NONE && game.layer[i] !== L_ROAD) || run.occ[i]) return tr('Something is already here');
  if (run.strip[i]) return tr('Runway safety strip: nothing may stand here');
  if (Terminal.reserveAt(x, y)) return RESERVE_ONLY();
  return null;
}
// the tunnel card's Longer (delta 1: an end goes out one tile) or Shorter (-1: an end comes in), at either end, without doing it (a
// cheap look for the card's buttons; Actions.resizeTunnel checks it in full and picks the end) → placeResult with the cost: the new
// tile, or 0
function tunnelResizeCheck(b, delta) {
  const [a, e] = tunnelEnds(b), len = b.len + (delta > 0 ? 1 : -1), cost = Math.max(0, tunnelPrice(len) - b.value), k = delta > 0 ? -1 : 1;
  if (len < 1) return placeResult(false, 0, tr('A tunnel needs at least one tile between its ends'));
  if (len > TUNNEL_LEN_MAX) return placeResult(false, cost, tr('A tunnel is at most {n} tiles long under the ground', { n: TUNNEL_LEN_MAX }));
  const r = tunnelEndRefusal(e.x + k * e.dx, e.y + k * e.dy) && tunnelEndRefusal(a.x + k * a.dx, a.y + k * a.dy);
  if (r) return placeResult(false, cost, r);
  if (delta < 0) return placeResult(true, 0, null);
  if (game.money < cost) return placeResult(false, cost, tr('Not enough money'));
  return placeResult(true, cost, null);
}

// a runway of `len` m by its centre and axis; opts: { self } a runway being lengthened (its own tiles and zones do not
// count), { start: [sx, sy] } its first tile instead of the centre, { ignoreLand, ignoreMoney } for the tools,
// (round 6 · group 7) { buyLand } the land of the runway and its strip that is not yours is bought with it, { reclaim } the water within RUNWAY_STRIP of
// it is filled with the Reclaim tool's price (rank RECLAIM_RANK unless ignoreLock); o.buy is both (the ghost, the card's one-click Move).
// The result carries what is left to buy or fill whether it is ok or not: buy [[x, y]], land (their price), water [[x, y]] (the strip's water),
// reclaim (what filling it costs when reclaim is on, else 0), total = cost + land + reclaim, soft (true when only land or water refuses it and
// buying or filling would fix it)
function checkRunway(len, o, opts) {
  opts = opts || {};
  if (o && o.buy && !opts.buyLand) opts = Object.assign({}, opts, { buyLand: true, reclaim: true });
  const axis = o.axis === 'y' ? 'y' : 'x', n = RUNWAY_TILES[len], self = opts.self || null;
  const sx = opts.start ? opts.start[0] : axis === 'x' ? o.x - Math.floor(n / 2) : o.x;
  const sy = opts.start ? opts.start[1] : axis === 'y' ? o.y - Math.floor(n / 2) : o.y;
  const z = runwayZones(axis, sx, sy, n);
  const fp = { x: sx, y: sy, w: axis === 'x' ? n : 1, h: axis === 'x' ? 1 : n, axis, len };
  const tiles = z.tiles.filter(([x, y]) => inMap(x, y));
  const D = BUILDINGS.runway;
  let cost = self ? (D.price[len] - D.price[self.len]) * (1 + EXPAND_EXTRA) * priceMul() : D.price[len] * priceMul();
  let fill = 0, clear = 0;
  const fail = (reason, w) => placeResult(false, cost, reason, w || [], tiles, { fp, zones: z });
  let lock = opts.ignoreLock ? null : lockedReason(D.unlock[len]);     // (ignoreLock: Runways.canReach asks about the map, not the rank)
  if (!self) {
    const count = game.buildings.filter((b) => b.type === 'runway').length;
    if (count >= RUNWAYS_MAX) return fail(tr('Four runways at most'));
    lock = lock || (opts.ignoreLock ? null : lockedReason(runwayCountRank(count)));
  }
  if (lock) return fail(lock);
  // session 4: the neighbours took the airport to court — no new runway until they are happier (sim/meters.js)
  if (!self && !opts.moving && game.buildings.some((b) => b.type === 'runway') && typeof Meters !== 'undefined' && Meters.court()) return fail(tr('The neighbours took you to court: no new runway until they are happier'));
  const site = curSite();
  if (site.runwayAxis && axis !== site.runwayAxis) return fail(tr('In the valley a runway runs only along it'));
  // the strips of the other runways (a lengthened runway's own strip does not count against it)
  const selfStrip = new Set();
  if (self) for (const [x, y] of runwayZones(self.axis, self.x, self.y, RUNWAY_TILES[self.len]).strip) if (inMap(x, y)) selfStrip.add(idx(x, y));
  const stripOf = (i) => run.strip[i] - (selfStrip.has(i) ? 1 : 0);
  const mine = (i) => self && run.occ[i] === self.id;
  for (const [x, y] of z.tiles) {
    const g = groundCheck(x, y, 'pave', true);      // (the land is counted below, as one soft problem with the strip's)
    if (g.reason === tr('Hills')) return fail(hillsRefusal(z.tiles.concat(z.strip)));      // (round 7 · Ж: with the price of levelling them)
    if (g.reason) return fail(manyGround(g.reason, z.tiles, 'pave', true));
    const i = idx(x, y);
    if (mine(i)) continue;
    if (game.layer[i] !== L_NONE || run.occ[i]) return fail(many(tr('Something is already here'), z.tiles, (x2, y2) => { const j = idx(x2, y2); return !mine(j) && (game.layer[j] !== L_NONE || !!run.occ[j]); }));
    if (stripOf(i)) return fail(many(tr('Runway safety strip: nothing may stand here'), z.tiles, (x2, y2) => { const j = idx(x2, y2); return !mine(j) && !!stripOf(j); }));
    if (Terminal.reserveAt(x, y)) return fail(many(RESERVE_ONLY(), z.tiles, (x2, y2) => !!Terminal.reserveAt(x2, y2)));
    cost += g.extra;
    if (g.fill) fill += g.extra; else clear += g.extra;
  }
  const water = [];
  for (const [x, y] of z.strip) {
    if (!inMap(x, y)) return fail(tr('Outside the map'));
    const i = idx(x, y), t = game.terrain[i];
    const terr = (x2, y2, v) => game.terrain[idx(x2, y2)] === v;
    if (t === T_TOWN) return fail(many(tr('In the town'), z.strip, (x2, y2) => terr(x2, y2, T_TOWN)));
    if (t === T_MOUNTAIN) return fail(many(tr('Mountains'), z.strip, (x2, y2) => terr(x2, y2, T_MOUNTAIN)));
    if (t === T_HILL) return fail(hillsRefusal(z.tiles.concat(z.strip)));
    if ((run.occ[i] && !mine(i)) || game.layer[i] === L_ROAD || game.layer[i] === L_FENCE || game.layer[i] === L_HIGHWAY) {
      return fail(many(tr('Runway safety strip: nothing may stand here'), z.strip, (x2, y2) => { const j = idx(x2, y2); return (run.occ[j] && !mine(j)) || game.layer[j] === L_ROAD || game.layer[j] === L_FENCE || game.layer[j] === L_HIGHWAY; }));
    }
    if (t === T_FOREST) { const c = Math.round(FOREST_CLEAR_PRICE * priceMul()); cost += c; clear += c; }
    // (round 6 · group 7) water beside the runway: fill it first (a runway that stands with water in its strip is grandfathered: only the strip it did not have counts)
    if (t === T_WATER && !selfStrip.has(i)) water.push([x, y]);
  }
  let hills = 0;
  for (const [x, y] of z.approach) {
    if (!inMap(x, y)) continue;
    const i = idx(x, y), b = run.byId.get(run.occ[i]);
    if (b && b !== self && (b.type === 'terminal' || BUILDINGS[b.type].tall)) return fail(tr('Approach zone: nothing tall here'));
    if (game.terrain[i] === T_HILL || game.terrain[i] === T_MOUNTAIN) hills++;
  }
  const warnings = extrasWarnings(fill, opts.moving ? 0 : clear);
  if (hills) warnings.push(hillsWarning(hills));
  const cwText = crosswindWarning(axis, otherAxes(self), !!self);
  if (cwText) warnings.push(cwText);
  const units = noiseUnits(axis, sx, sy, n, len);
  if (units >= 1) {
    // round 3 · U14, track C: where turning the runway (T) helps, say how much; or that a turned runway does not fit (the valley
    // allows one axis only: no choice)
    let w = tr('Houses in its noise: about {n}', { n: units * 10 });
    if (!opts.noTurn && !self && !site.runwayAxis) {
      const t = checkRunway(len, { x: o.x, y: o.y, axis: axis === 'x' ? 'y' : 'x' }, { ignoreMoney: true, noTurn: true, moving: opts.moving, buyLand: opts.buyLand, reclaim: opts.reclaim, ignoreLock: opts.ignoreLock });
      if (t.ok) { if (t.noiseUnits < units * 0.8) w = tr('Houses in its noise: about {n} (turned: about {m})', { n: units * 10, m: t.noiseUnits * 10 }); }
      else w = t.reason === tr('Not your land') ? tr('Houses in its noise: about {n} (a turned runway needs more land)', { n: units * 10 }) : tr('Houses in its noise: about {n} (a turned runway does not fit here)', { n: units * 10 });
    }
    warnings.push(w);
    // what that does to Neighbours (the real formula, Meters.noisePoints), at a small and a busy airport
    const nl = neighboursLine(units);
    if (nl) warnings.push(nl);
  }
  // (playtest A40, opts.buyLand: the land the runway and its strip stand on that is not yours is bought with it — `buy` lists the tiles,
  // `land` is their price, on top of `cost`; the runway to be lengthened asks for it as one button.) Round 6 · group 7: the tiles are listed
  // (and priced) whether the refusal is for them or not, and so is the strip's water (`water`, filled at the Reclaim tool's price when opts.reclaim)
  let land = 0;
  const buy = [];
  if (!opts.ignoreLand) {
    const seen = new Set();
    for (const [x, y] of z.tiles.concat(z.strip)) {
      if (!inMap(x, y)) continue;
      const i = idx(x, y);
      if (seen.has(i) || game.owned[i]) continue;
      seen.add(i); buy.push([x, y]); land += landPrice(x, y);
    }
    land = Math.round(land);
  }
  const lockWater = opts.reclaim && !opts.ignoreLock && game.rank < RECLAIM_RANK ? lockedReason(RECLAIM_RANK) : null;
  const reclaimDue = water.length * Math.round(RECLAIM_PRICE * priceMul()), reclaim = opts.reclaim && !lockWater ? reclaimDue : 0;
  const extras = { fp, zones: z, land, buy, water, reclaim, reclaimDue, reclaimLock: lockWater, noiseUnits: units };
  const landBlocks = buy.length > 0 && !opts.buyLand, waterBlocks = water.length > 0 && !(opts.reclaim && !lockWater);
  if (landBlocks || waterBlocks) {
    const parts = [];
    if (landBlocks) parts.push(buy.length > 1 ? tr('{reason}: {n} tiles', { reason: tr('Not your land'), n: buy.length }) : tr('Not your land'));
    if (waterBlocks) {
      parts.push((water.length > 1 ? tr('Water beside the runway: fill it in first ({n} tile)|Water beside the runway: fill it in first ({n} tiles)', { n: water.length }) : tr('Water beside the runway: fill it in first')) + (lockWater ? ' · ' + Lacks.rank(RECLAIM_RANK) : ''));
    }
    const reason = landBlocks ? tr('Not your land') : tr('Water beside the runway: fill it in first');
    return placeResult(false, cost, { reason, detail: parts.join(' · ') }, warnings, tiles, Object.assign(extras, { soft: true, total: cost + land + reclaimDue }));
  }
  const total = cost + land + reclaim;
  extras.total = Math.round(total);
  if (!opts.ignoreMoney && game.money < total) return placeResult(false, cost, tr('Not enough money'), warnings, tiles, Object.assign(extras, { short: Math.max(0, Math.round(total - game.money)) }));
  return placeResult(true, cost, null, warnings, tiles, extras);
}

// (playtest round 4b · I1) is there a place anywhere on the map for a NEW runway of `len` m — the land bought with it, the money, the rank
// and the court ignored? `without`: a runway that is lifted first (as the card's Move does it; its ground is then free). A cheap pass
// over the terrain (a rectangle of the runway and its strip with no town, hill, mountain or highway in it) finds the places, the real
// checkRunway the first one that stands; the valley allows one axis only
function runwayRoomFor(len, without) {
  const n = RUNWAY_TILES[len], S = RUNWAY_STRIP, W = game.W, H = game.H, site = curSite();
  if (!n) return false;
  const bad = new Int32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y), t = game.terrain[i];
    const b = t === T_TOWN || t === T_HILL || t === T_MOUNTAIN || game.layer[i] === L_HIGHWAY ? 1 : 0;
    bad[(y + 1) * (W + 1) + x + 1] = b + bad[y * (W + 1) + x + 1] + bad[(y + 1) * (W + 1) + x] - bad[y * (W + 1) + x];
  }
  const clean = (x0, y0, x1, y1) => x0 >= 0 && y0 >= 0 && x1 < W && y1 < H &&
    bad[(y1 + 1) * (W + 1) + x1 + 1] - bad[y0 * (W + 1) + x1 + 1] - bad[(y1 + 1) * (W + 1) + x0] + bad[y0 * (W + 1) + x0] === 0;
  let at = -1;
  if (without) {
    at = game.buildings.indexOf(without);
    eachTile(without, (x, y, i) => { if (run.occ[i] === without.id) run.occ[i] = 0; });
    game.buildings.splice(at, 1);
    run.zonesDirty = run.linksDirty = true;
  }
  try {
    updateLinks();
    if (game.buildings.filter((b) => b.type === 'runway').length >= RUNWAYS_MAX) return false;
    for (const axis of site.runwayAxis ? [site.runwayAxis] : ['x', 'y']) {
      for (let sy = 0; sy < H; sy++) for (let sx = 0; sx < W; sx++) {
        if (axis === 'x' ? !clean(sx, sy - S, sx + n - 1, sy + S) : !clean(sx - S, sy, sx + S, sy + n - 1)) continue;
        if (checkRunway(len, { axis }, { start: [sx, sy], buyLand: true, reclaim: true, ignoreMoney: true, ignoreLock: true, moving: true, noTurn: true }).ok) return true;
      }
    }
    return false;
  } finally {
    if (without) {
      game.buildings.splice(at, 0, without);
      eachTile(without, (x, y, i) => { run.occ[i] = without.id; });
      run.zonesDirty = run.linksDirty = true;
      updateLinks();
    }
  }
}

// (round 6 · group 7) the price of levelling hill tile (x, y): HILLS_PRICE × the price level, up to (1 + HILLS_DEEP_K) times that in the middle of a ridge
// (hills have one height in the map: how many of the 8 neighbours are hills or mountains stands for how deep the tile is)
function levelPrice(x, y) {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const nx = x + dx, ny = y + dy;
    if (inMap(nx, ny) && (game.terrain[idx(nx, ny)] === T_HILL || game.terrain[idx(nx, ny)] === T_MOUNTAIN)) n++;
  }
  return Math.round(HILLS_PRICE * priceMul() * (1 + HILLS_DEEP_K * n / 8));
}

// what one tile of a line or a rectangle tool does: { cost, fill, clear, b, land, level } or { reason } (skipped) or { have } (done).
// (round 7 · Ж) `take` (the drawn line's o.buy): a paving or a fence buys the land under it (`land`) and levels a hill (`level`, from HILLS_RANK)
function tileStep(tool, x, y, take) {
  const i = idx(x, y), lay = game.layer[i], t = game.terrain[i];
  switch (tool.type) {
    case 'taxiway': case 'apron': case 'road': case 'fence': {
      const want = { taxiway: L_TAXIWAY, apron: L_APRON, road: L_ROAD, fence: L_FENCE }[tool.type];
      if (lay === want) return { have: true };
      if (tool.type === 'apron') { const zone = Facing.apronZone(x, y); if (zone) return { reason: zone }; }
      // (2026-12-20) a terminal's apron reserve: no road or fence; the apron may be laid over a taxiway there (the gates' stands need it)
      if ((tool.type === 'road' || tool.type === 'fence') && Terminal.reserveAt(x, y)) return { reason: RESERVE_ONLY() };
      if (tool.type === 'apron' && lay === L_TAXIWAY && !run.occ[i] && Terminal.reserveAt(x, y)) return { cost: Math.round(BUILDINGS.apron.price * priceMul()), fill: 0, clear: 0, land: 0, level: 0 };
      const hill = !!take && t === T_HILL && game.rank >= HILLS_RANK;
      const g = groundCheck(x, y, tool.type === 'fence' ? 'fence' : 'pave', !!take, hill);
      if (g.reason) return g;
      if (lay !== L_NONE || run.occ[i]) return { reason: tr('Something is already here') };
      if ((tool.type === 'road' || tool.type === 'fence') && run.strip[i]) return { reason: tr('Runway safety strip: nothing may stand here') };
      const land = take && !game.owned[i] ? landPrice(x, y) : 0, level = hill ? levelPrice(x, y) : 0;
      return { cost: Math.round(BUILDINGS[tool.type].price * priceMul()) + g.extra + land + level, fill: g.fill ? g.extra : 0, clear: g.clear ? g.extra : 0, land, level };
    }
    case 'buyLand':
      if (game.owned[i]) return { have: true };
      if (t === T_TOWN) return { reason: tr('In the town') };
      if (t === T_MOUNTAIN) return { reason: tr('Mountains') };
      if (lay === L_HIGHWAY) return { reason: tr('The highway is here') };
      return { cost: landPrice(x, y) };
    case 'reclaim': {
      // (round 2 · T2) water within RECLAIM_REACH of dry airport land becomes grass; the land under it is bought with it
      if (t !== T_WATER) return { have: true };
      if (lay === L_HIGHWAY) return { reason: tr('The highway is here') };
      let near = false;
      for (let dy = -RECLAIM_REACH; dy <= RECLAIM_REACH && !near; dy++) for (let dx = -RECLAIM_REACH; dx <= RECLAIM_REACH && !near; dx++) {
        const nx = x + dx, ny = y + dy;
        if (inMap(nx, ny) && game.owned[idx(nx, ny)] && game.terrain[idx(nx, ny)] !== T_WATER) near = true;
      }
      if (!near) return { reason: tr('Too far from your land') };
      const land = game.owned[i] ? 0 : landPrice(x, y);
      return { cost: Math.round(RECLAIM_PRICE * priceMul()) + land, land };
    }
    case 'levelHills': {
      // (round 6 · group 7) a hill becomes flat ground you own; the land under it is bought with it; a mountain is never levelled
      if (t === T_MOUNTAIN) return { reason: tr('Mountains cannot be levelled') };
      if (t !== T_HILL) return { have: true };
      const land = game.owned[i] ? 0 : landPrice(x, y);
      return { cost: levelPrice(x, y) + land, land };
    }
    case 'buyHouses':
      // (round 7 · К) any house on the map, not only under the noise: one price everywhere (the land × HOUSE_BUY_MUL × its density)
      if (t !== T_TOWN) return { have: true };
      return { cost: Math.round(landPrice(x, y) * HOUSE_BUY_MUL * (0.5 + game.dens[i] / 100)) };
    case 'bulldoze': {
      const b = buildingAt(x, y);
      if (b) return { cost: 0, b };
      if (lay !== L_NONE && lay !== L_HIGHWAY) return { cost: Math.round(BULLDOZE_PRICE * priceMul()) };
      if (t === T_FOREST) return { cost: Math.round(FOREST_CLEAR_PRICE * priceMul()), clear: 1 };
      return { reason: tr('Nothing to remove here') };
    }
  }
  return { reason: tr('No such tool') };
}

// a line or a rectangle: the tiles it changes (`steps`, in order, built as far as the money goes), the tiles it
// cannot (`skipped`: [x, y, reason]) and its whole cost
function checkTiles(tool, tiles, take) {
  const lock = lockedReason(tool.unlock || (BUILDINGS[tool.type] && BUILDINGS[tool.type].unlock) || 1);
  const steps = [], skipped = [], seen = new Set();
  let cost = 0, fill = 0, clear = 0;
  if (lock) return placeResult(false, 0, lock, [], tiles, { steps, skipped: tiles.map(([x, y]) => [x, y, lock]) });
  for (const [x, y] of tiles) {
    const s = tileStep(tool, x, y, take);
    if (s.have) continue;
    if (s.reason) { skipped.push([x, y, s.reason]); continue; }
    if (s.b) { if (seen.has(s.b.id)) continue; seen.add(s.b.id); }
    steps.push({ x, y, cost: s.cost, b: s.b || null, land: s.land || 0, level: s.level || 0 });
    cost += s.cost; fill += s.fill || 0; clear += s.clear && tool.type !== 'bulldoze' ? s.clear : 0;
  }
  const out = placeResult(false, cost, null, extrasWarnings(fill, clear), steps.map((s) => [s.x, s.y]), { steps, skipped });
  if (!steps.length) {
    out.reason = skipped.length ? skipped[0][2] : tr('Nothing to do here');
    // the reason of the first skipped tile and how many tiles share it
    const same = skipped.filter((s) => s[2] === out.reason), n = same.length;
    out.detail = n > 1 ? tr('{reason}: {n} tiles', { reason: out.reason, n }) : out.reason;
    // (round 7 · Ж, rule 4) the land and the hills say their price and the way out (the hills: the rank that opens levelling)
    if (out.reason === tr('Hills')) out.detail = hillsRefusal(same.map((s) => [s[0], s[1]])).detail || out.detail;
    else if (out.reason === tr('Not your land')) {
      const f = groundFix(same.map((s) => [s[0], s[1]]), false);
      if (f) out.detail = groundLines({ buy: f.buy, land: f.land, hills: [], water: [] }).join(' · ');
    }
    return out;
  }
  if (game.money < steps[0].cost) { out.reason = tr('Not enough money'); out.short = Math.max(0, Math.round(cost - game.money)); return out; }
  if (game.money < cost) {
    let m = game.money, k = 0;
    for (const s of steps) { if (m < s.cost) break; m -= s.cost; k++; }
    out.warnings.push(tr('Money for {k} of {n} tiles', { k, n: steps.length }));
  }
  out.ok = true;
  return out;
}

// ── the card's buttons ──

// can terminal b grow to its next size now? → { ok, cost, reason, to, nights }
function expandCheck(b) {
  if (!b || b.type !== 'terminal') return placeResult(false, 0, tr('Not a terminal'));
  if (b.size >= 2) return placeResult(false, 0, tr('Already the largest size'));
  const cur = TERMINALS[b.kind][b.size], next = TERMINALS[b.kind][b.size + 1];
  const cost = (next.price - cur.price) * (1 + EXPAND_EXTRA) * priceMul();
  const extra = { to: b.size + 1, nights: next.nights };
  if (b.build) return placeResult(false, cost, tr('Wait until it is built'), [], [], extra);
  // (round 6 · group 3) every missing requirement, not only the first: `needs` (Lacks.text says them with the price)
  const lock = lockedReason(next.unlock), needs = [];
  if (lock) needs.push(lock);
  if (game.money < cost) needs.push(tr('Not enough money'));
  if (needs.length) return placeResult(false, cost, needs[0], [], [], Object.assign(extra, { needs }));
  return placeResult(true, cost, null, [], [], extra);
}

// can runway b be lengthened to `len` m where it lies, at one end or both? → the best fit, with `start` [sx, sy] and
// the runway check's fields; opts as checkRunway's
function extendCheck(b, len, opts) {
  if (!b || b.type !== 'runway') return placeResult(false, 0, tr('Not a runway'));
  if (!(len > b.len) || !RUNWAY_TILES[len]) return placeResult(false, 0, tr('Already this long'));
  if (b.build) return placeResult(false, 0, tr('Wait until it is built'));
  const add = RUNWAY_TILES[len] - RUNWAY_TILES[b.len];
  const ux = b.axis === 'x' ? 1 : 0, uy = 1 - ux;
  // (round 6 · group 7) the refusal that is shown is the one of the placement that is NEAREST to working, not the centred one (the owner bought land for one
  // end and was told "Not your land" about the other): the cheapest that works, else the one the money alone stops, else the one with the fewest tiles
  // still to buy or fill, else the centred one
  const tot = (r) => r.cost + (r.land || 0) + (r.reclaim || 0);
  let best = null, centred = null, poor = null, near = null;
  for (let k = 0; k <= add; k++) {
    const start = [b.x - k * ux, b.y - k * uy];
    const r = checkRunway(len, { axis: b.axis }, Object.assign({}, opts, { self: b, start }));
    r.start = start;
    const off = Math.abs(k - add / 2);
    if (!centred || off < centred.off) centred = Object.assign(r, { off });
    if (r.ok) { if (!best || tot(r) < tot(best) || (tot(r) === tot(best) && off < best.off)) best = Object.assign(r, { off }); continue; }
    if (r.reason === tr('Not enough money')) { if (!poor || tot(r) < tot(poor)) poor = Object.assign(r, { off }); continue; }
    if (r.soft) { const n = r.buy.length + r.water.length; if (!near || n < near.n || (n === near.n && off < near.off)) near = Object.assign(r, { off, n }); }
  }
  const out = best || poor || near || centred;
  out.nights = BUILDINGS.runway.nights[len];
  return out;
}

// is stand b a contact stand: on a terminal's apron reserve where the terminal's size lets it stand (2026-12-20)?
function isContactStand(b) {
  const e = Stands.edge(b);
  return !!(e && (e.open || e.built));
}
// (2026-12-21) why stand b can never have a jet bridge, or null: a low-cost terminal has none (spec/building.md › Kinds: its people walk to the aircraft,
// and it draws no pier to hang one on) — its stands' cards and the terminal's card do not offer one
function bridgeBarred(b) {
  const e = b && STAND_TYPES[b.type] ? Stands.edge(b) : null;
  return e && e.t.kind === 'lcc' ? tr('A low-cost terminal has no jet bridges: its passengers walk to the aircraft') : null;
}

// the price of upgrade u of building b: its own, or (a terminal's refit) a share of the terminal's price at its size, dearer by half
// for each level bought
function upgradeCost(b, u) {
  const base = u.share ? TERMINALS[b.kind][b.size].price * u.share * (1 + ((b.up && b.up.refit) || 0) * 0.5) : u.price;
  return base * priceMul();
}
// can upgrade `key` of building b be bought now? → { ok, cost, reason, level, max }
function upgradeCheck(b, key) {
  const u = b && BUILDINGS[b.type].upgrades && BUILDINGS[b.type].upgrades[key];
  if (!u) return placeResult(false, 0, tr('No such upgrade'));
  const level = (b.up && b.up[key]) || 0, cost = upgradeCost(b, u), extra = { level, max: u.max };
  if (level >= u.max) return placeResult(false, cost, tr('Already at the most'), [], [], extra);
  if (b.build) return placeResult(false, cost, tr('Wait until it is built'), [], [], extra);
  if (u.size !== undefined && b.size < u.size) return placeResult(false, cost, tr('Only on a medium or large terminal'), [], [], extra);
  // (round 6 · group 3) every missing requirement in order — the rank, the upgrade it follows, the stand's place, the money — in `needs`
  const needs = [], lock = lockedReason(u.unlock);
  if (lock) needs.push(lock);
  if (u.after && !(b.up && b.up[u.after])) needs.push(tr('Needs {name} first', { name: tr(BUILDINGS[b.type].upgrades[u.after].name) }));
  if (u.contact && !isContactStand(b)) needs.push(tr('Only on a stand next to a terminal'));
  if (key === 'bridge' && bridgeBarred(b)) needs.push(bridgeBarred(b));
  if (game.money < cost) needs.push(tr('Not enough money'));
  if (needs.length) return placeResult(false, cost, needs[0], [], [], Object.assign(extra, { needs }));
  return placeResult(true, cost, null, [], [], extra);
}

// (round 6 · group 5) what buying `count` levels of upgrade `key` in a row comes to (the fuel trucks, fire trucks and ploughs are levels of the card), without
// buying: count a number or Infinity (all). The price of each level is its own (a refit's grows). → { ok (at least one), n, wanted, room (levels left), cost (of the n),
// rest (the next levels the money did not reach, counted to `wanted`), unit (the first level's price), stop: null | 'money' | 'max' | 'no', reason, needs }; a requirement that is not
// the money (the rank, the stand's place, "wait until it is built") stops it at 0 with that reason
function upgradePlan(b, key, count) {
  const u = b && BUILDINGS[b.type].upgrades && BUILDINGS[b.type].upgrades[key];
  if (!u) return { ok: false, n: 0, wanted: 0, room: 0, unit: 0, cost: 0, rest: 0, stop: 'no', reason: tr('No such upgrade'), needs: null };
  const c = upgradeCheck(b, key), level = c.level || 0, room = Math.max(0, u.max - level);
  const ask = count === undefined || count === Infinity ? room : Math.max(0, Math.floor(count));
  const out = { ok: false, n: 0, wanted: ask, room, unit: Math.round(c.cost), cost: 0, rest: 0, left: 0, stop: null, reason: null, needs: c.needs || null };
  const hard = (c.needs || []).filter((r) => !Lacks.isMoney(r));
  if (room <= 0 || b.build || (u.size !== undefined && b.size < u.size) || hard.length) return Object.assign(out, { stop: 'no', reason: hard.length ? hard[0] : c.reason, needs: hard.length ? hard : null });
  let spent = 0, n = 0;
  const price = (k) => Math.round((u.share ? TERMINALS[b.kind][b.size].price * u.share * (1 + (level + k) * 0.5) : u.price) * priceMul());
  const take = Math.min(ask, room);
  while (n < take && game.money - spent >= price(n)) { spent += price(n); n++; }
  let rest = 0;
  for (let k = n; k < take; k++) rest += price(k);
  Object.assign(out, { n, cost: spent, rest, left: take - n, ok: n > 0, stop: n >= ask ? null : n < take ? 'money' : 'max' });
  if (!out.ok) out.reason = out.stop === 'money' ? tr('Not enough money') : tr('Already at the most');
  return out;
}

// ── moving a building (the card's Move) ──

// the build-bar tool a building was made with (its type, a runway's length, a terminal's kind)
function toolOfBuilding(b) {
  return BUILD_TOOLS.find((t) => t.type === b.type && (b.type === 'runway' ? t.len === b.len : b.type === 'terminal' ? t.kind === b.kind : true)) || null;
}
function moveFee(b) { return Math.round(b.value * MOVE_SHARE); }
// is an aircraft about in the played day (on the airport or on its way in or out)? Not at night, not while flights are
// only scheduled
function aircraftAbout() {
  return game.phase === 'day' && !!game.day && game.day.flights.some((f) => MOVE_BUSY_STATES.indexOf(f.st) >= 0);
}
// a runway or a terminal that waits for the night (or for the airport to be quiet): the card offers "Move tonight"
function moveWaitsForNight(b) { return !growing(b) && (b.type === 'runway' || b.type === 'terminal') && aircraftAbout(); }
// a terminal growing to its next size or a runway being lengthened (they keep working and carry the old size)
function growing(b) { return !!b.build && (b.build.from !== undefined || !!b.build.fromLen); }
// why b cannot be picked up now (null = it can): growing, or busy in the played day. A new building under construction
// moves with its nights (round 5 · H6: the first runway is often put in the wrong place, and Move was refused for its two
// nights). A runway or a terminal goes when no aircraft is about (or at night); a stand when its own aircraft has left
function moveBlock(b) {
  if (growing(b)) return tr('Wait until it is built');
  if (game.phase === 'day' && game.day) {
    if (b.type === 'runway' || b.type === 'terminal') { if (aircraftAbout()) return tr('Aircraft are at the airport: move it when none are there, or at night'); }
    else {
      const st = game.day.stands && game.day.stands[b.id];
      if (st && (st.occ || st.res)) return tr('An aircraft is on it: move it later');
    }
  }
  return null;
}
// (playtest round 4b · I5) what a move silently breaks, said before and after it: the stands next to a terminal that lose it (the
// contact stands become remote ones), and a runway set down where no taxiway joins it to a stand
// (round 8: `t` the terminal — only the stands on the part of the edge its size opens count, a stand left on a closed part takes no aircraft)
function contactStandsAt(fp, dir, t) {
  const at = Object.assign({}, fp, { dir, kind: t.kind }), size = Terminal.edgeSize(t);
  return game.buildings.filter((s) => STAND_TYPES[s.type] && !s.build && (() => {
    const cells = [];
    let n = 0;
    eachTile(s, (x, y) => { n++; const r = Terminal.resAt(at, x, y); if (r) cells.push(r); });
    return cells.length === n && (!!s.edgeOld || Terminal.standFits(at, cells, size, STAND_TYPES[s.type]));
  })());
}
// does a taxiway or apron path join the runway tiles `seed` (tile indexes) to a stand? (the stands' own tiles are not crossed)
function joinsAStand(seed) {
  const stands = game.buildings.filter((s) => STAND_TYPES[s.type] && !s.build);
  if (!stands.length) return true;
  const seen = new Set(seed), q = seed.slice();
  while (q.length) {
    const i = q.pop(), x = i % game.W, y = (i - x) / game.W;
    for (const [dx, dy] of SIDE_STEP) {
      const nx = x + dx, ny = y + dy;
      if (!inMap(nx, ny)) continue;
      const j = idx(nx, ny), l = game.layer[j];
      if (seen.has(j) || (l !== L_TAXIWAY && l !== L_APRON) || Taxi.blocked(j)) continue;
      seen.add(j); q.push(j);
    }
  }
  return stands.some((s) => ringTiles(s).some(([x, y]) => inMap(x, y) && seen.has(idx(x, y))));
}
function moveWarnings(b, c) {
  const out = [];
  if (b.type === 'terminal') {
    const was = contactStandsAt(b, b.dir, b).length, now = contactStandsAt(c.fp, c.fp.dir || 0, b).length;
    if (now < was) out.push(tr('Contact stands that would become remote ones (apron buses): {n}', { n: was - now }));
  } else if (b.type === 'runway' && c.zones) {
    const now = c.zones.tiles.filter(([x, y]) => inMap(x, y)).map(([x, y]) => idx(x, y)), old = [];
    eachTile(b, (x, y, i) => old.push(i));
    if (joinsAStand(old) && !joinsAStand(now)) out.push(tr('There the taxiways do not reach it: no taxiway would join it to a stand, and no flight would use it'));
  }
  return out;
}
// where b may stand if moved to o (as placeCheck's o for its tool) → placeResult with the cost = the moving fee
// (MOVE_SHARE, 0) + a new embankment over water; clearing forest or rock at the new place is free; the building's own
// place counts as free
function moveCheck(b, o) {
  if (!game) return placeResult(false, 0, tr('No game'));
  const tool = toolOfBuilding(b), fee = moveFee(b);
  if (!tool) return placeResult(false, fee, tr('No such tool'));
  const block = moveBlock(b);
  if (block) return placeResult(false, fee, block);
  const at = game.buildings.indexOf(b);
  eachTile(b, (x, y, i) => { if (run.occ[i] === b.id) run.occ[i] = 0; });
  game.buildings.splice(at, 1);
  run.zonesDirty = run.linksDirty = true;
  let c;
  try {
    updateLinks();
    if (b.type === 'runway') c = checkRunway(b.len, o, { ignoreMoney: true, moving: true });
    else if (b.type === 'terminal') c = checkTerminal(b.kind, o, { ignoreMoney: true, moving: true });
    else if (b.type === 'tunnel') c = checkTunnel(o, { ignoreMoney: true, moving: true, self: b });
    else c = checkBuilding(b.type, o, { ignoreMoney: true, moving: true });
  } finally {
    game.buildings.splice(at, 0, b);
    eachTile(b, (x, y, i) => { run.occ[i] = b.id; });
    run.zonesDirty = run.linksDirty = true;
  }
  if (c.ok && c.fp) { c.moveWarnings = moveWarnings(b, c); c.warnings = c.moveWarnings.concat(c.warnings || []); }   // (first: the ghost's tip lists four at most)
  // the ground is cleared for nothing; the one extra a move can cost is a new embankment (a runway on water tiles)
  let fill = 0;
  if (b.type === 'runway' && c.zones) for (const [x, y] of c.zones.tiles) if (inMap(x, y) && game.terrain[idx(x, y)] === T_WATER) fill += Math.round(FILL_PRICE * priceMul());
  // a tunnel made longer pays for its new tiles under the ground (checkTunnel's cost; made shorter, nothing comes back)
  const cost = fee + fill + (b.type === 'tunnel' ? c.cost || 0 : 0);
  // (round 6 · group 7) o.buy: the land and the water beside the runway at the new place are bought and filled with the move; `total` is all of it
  // (round 7 · Ж) a building's or a terminal's ground (groundFix: land, hills, water) likewise
  const total = cost + (c.land || 0) + (c.soft ? c.reclaimDue || 0 : c.reclaim || 0) + (c.fix ? c.fix.extra : 0);
  if (c.ok && c.fp.x === b.x && c.fp.y === b.y && (c.fp.dir || 0) === (b.dir || 0) && (c.fp.axis || b.axis) === b.axis && (c.fp.len || b.len) === b.len) return Object.assign(c, { ok: false, cost, total, reason: tr('It stands here already') });
  if (c.ok && game.money < total) return Object.assign(c, { ok: false, cost, total, reason: tr('Not enough money'), short: Math.round(total - game.money) });
  return Object.assign(c, { cost, total });
}

// ── what a newcomer needs to know about the money (playtest track C) ──

// does a purchase that really spends `spend` ask "Build for X?" first, and why (ui/placing.js asks; round 5 · H8: a single
// costly building asks too, not only a line or a rectangle): 'share' when it is more than CONFIRM_SHARE of the money, 'keep'
// when it leaves less than CONFIRM_KEEP, null when it just goes ahead (under CONFIRM_FLOOR nothing asks)
function confirmKind(spend) {
  const price = countryDef().price;
  if (!(spend >= CONFIRM_FLOOR * price)) return null;
  if (spend > game.money * CONFIRM_SHARE) return 'share';
  if (game.money - spend < CONFIRM_KEEP * price) return 'keep';
  return null;
}

// "Needs 25 M: you have 4 M, 21 M short" (Lacks.money, the one wording of money short — round 7 · Ж, rule 6) and, with `loan`, what the
// bank would lend (a refusal's banner and the ghost's tip); `cost` the whole price (without it: the money + the gap)
function lackText(short, loan, cost) {
  const price = cost > 0 ? cost : Math.max(0, game.money) + short, m = Lacks.money(price, price - short);
  let s = m ? m.text : tr('Not enough money');
  if (loan) { const a = loanAdvice(short); if (a) s += ' · ' + a; }
  return s;
}
// (playtest round 4b · I4) the question a purchase of `spend` asks before it is made — the same rule as ui/placing.js for the lines
// (CONFIRM_SHARE of the money, or too little left; never under CONFIRM_FLOOR) — for the buttons of a card (Lengthen); '' = just do it
function spendQuestion(spend) {
  const price = countryDef().price;
  if (!(spend >= CONFIRM_FLOOR * price)) return '';
  const left = game.money - spend, p = Math.round(spend / Math.max(1, game.money) * 100);
  if (spend > game.money * CONFIRM_SHARE) return tr('Build for {money}? ({p} % of your money)', { money: fmtMoney(spend), p });
  if (left < CONFIRM_KEEP * price) return tr('Build for {money}? Only {left} would be left', { money: fmtMoney(spend), left: fmtMoney(Math.max(0, left)) });
  return '';
}
// (round 6 · group 7) what a runway's one-click purchase takes with it, as lines for the ghost's tip and the card: the land to buy and the water beside the runway to fill,
// each with its tiles and its price (c: a checkRunway / extendCheck / moveCheck result; the water's price is the one that would be paid, filled or not)
function runwayBuyLines(c) {
  const out = [];
  if (c && c.buy && c.buy.length) out.push(tr('Land to buy: {n} tile, {money}|Land to buy: {n} tiles, {money}', { n: c.buy.length, money: fmtMoney(c.land) }));
  if (c && c.water && c.water.length) out.push(tr('Water beside the runway to fill: {n} tile, {money}|Water beside the runway to fill: {n} tiles, {money}', { n: c.water.length, money: fmtMoney(c.reclaim > 0 ? c.reclaim : c.reclaimDue || 0) }));
  return out;
}
// the one-click label's middle: "Buy 24 tiles", "Reclaim 4 tiles", "Buy 24 tiles, reclaim 4" ('' with nothing to buy or fill)
function runwayBuyWords(c) {
  const land = c && c.buy ? c.buy.length : 0, water = c && c.reclaim > 0 && c.water ? c.water.length : 0;
  if (land && water) return tr('Buy {n} tiles, fill {m}', { n: land, m: water });
  if (land) return tr('Buy {n} tile|Buy {n} tiles', { n: land });
  if (water) return tr('Fill {m} tile|Fill {m} tiles', { m: water });
  return '';
}
// "Land 36 M + reclaiming 28 M + the runway 12 M = 76 M" under a one-click button ('' when it has only the runway's own price)
function runwayTotalLine(c, what) {
  const parts = [];
  if (c.land > 0) parts.push(tr('Land {money}', { money: fmtMoney(c.land) }));
  if (c.reclaim > 0) parts.push(tr('filling {money}', { money: fmtMoney(c.reclaim) }));
  if (!parts.length) return '';
  parts.push(what + ' ' + fmtMoney(c.cost));
  return parts.join(' + ') + ' = ' + fmtMoney(c.cost + c.land + c.reclaim);
}
// (the water beside a runway that stands, for its card: it works as it did, a new one would need the land filled) — '' with none; a runway is "grandfathered"
function runwayWaterLine(b) {
  const z = runwayZones(b.axis, b.x, b.y, RUNWAY_TILES[b.len]);
  let n = 0;
  for (const [x, y] of z.strip) if (inMap(x, y) && game.terrain[idx(x, y)] === T_WATER) n++;
  return n ? tr('Water beside the runway: {n} tile. It works as it is; a new runway would need that water filled first|Water beside the runway: {n} tiles. It works as it is; a new runway would need that water filled first', { n }) : '';
}

// the bank's offer for a gap: '' when it cannot lend
function loanAdvice(short) {
  const room = typeof Loans !== 'undefined' && game ? Loans.room() : 0;
  if (!(room > 0)) return '';
  return short <= room ? tr('the bank would lend {money}: 🪙 Money', { money: fmtMoney(room) }) : tr('the bank would lend only {money}: 🪙 Money', { money: fmtMoney(room) });
}
// the price of what the smallest airport buys in `country` at `site` (× its prices), without the ground's extras
function firstAirportCost(country, site) {
  const mul = COUNTRIES[country].price * siteDef(country, site || 'capital').buildMul;
  let sum = 0;
  for (const id in MINIMAL_AIRPORT.tools) {
    const t = TOOL_BY_ID[id];
    const base = t.type === 'runway' ? BUILDINGS.runway.price[t.len] : t.type === 'terminal' ? TERMINALS[t.kind][0].price : BUILDINGS[t.type].price;
    sum += base * MINIMAL_AIRPORT.tools[id];
  }
  for (const k in MINIMAL_AIRPORT.tiles) sum += BUILDINGS[k].price * MINIMAL_AIRPORT.tiles[k];
  return sum * mul;
}
// the start of a game: { cost (the smallest airport), budget, short (what lacks with FIRST_RESERVE for the first months;
// ≤ 0 = enough), loan (a loan in LOAN_STEPs that covers it; 0 = none needed) }
function startLoan(country, site, difficulty) {
  const price = COUNTRIES[country].price, cost = firstAirportCost(country, site), budget = DIFFICULTY[difficulty].budget * price * (siteDef(country, site || 'capital').startMul || 1);
  const short = cost + FIRST_RESERVE * price - budget;
  return { cost, budget, short, loan: short > 0 ? Math.ceil(short / LOAN_STEP) * LOAN_STEP : 0 };
}
