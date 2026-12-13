'use strict';

// Sky Hub — the runways at work and the taxi network (SPEC.md › Map, › Market, airlines, flights): each runway's geometry (its centre
// line in map units, the threshold of each direction, the touchdown point, the turn-offs), the direction in use into
// the day's wind, why it is closed now (a strong crosswind, the dark without runway lights), its movements an hour (a
// large tower, hills under the approach and the valley lower them) and its slots — every landing and take-off holds
// the runway for its separation, so an arrival gets the first free slot (it holds, then diverts after HOLD_MAX) and a
// departure waits at the holding point. The taxi network is every taxiway and apron tile linked to a runway plus the
// runways themselves; `Taxi` finds the paths (a Dijkstra distance field per target, cached until the network changes:
// run.netVersion). Used by sim/flights.js, sim/stands.js, sim/turnaround.js (the vehicles' ways), sim/schedule.js
// (the daylight window) and sim/market.js (the runway's capacity).

const Runways = {
  // the runways that take movements: built (or being lengthened), not under first construction
  list() { return game.buildings.filter((b) => b.type === 'runway' && Construction.working(b)); },
  // { axis, n, ux, uy, vx, vy, cu, cv0 … }: the centre line. Along the axis the runway covers [s0, s0 + n) in map units
  // (s = u for axis x, v for y); across it the centre is at c (v for axis x, u for y). A runway being lengthened works
  // on its old part.
  geo(b) {
    let x = b.x, y = b.y, n = RUNWAY_TILES[b.len];
    if (b.build && b.build.fromLen) { x = b.build.fromX; y = b.build.fromY; n = RUNWAY_TILES[b.build.fromLen]; }
    const ax = b.axis === 'x';
    return { axis: b.axis, n, x, y, s0: ax ? x : y, c: (ax ? y : x) + 0.5, ux: ax ? 1 : 0, uy: ax ? 0 : 1 };
  },
  // a map point (u, v) at `s` along the axis and `off` across it
  at(g, s, off) { return g.axis === 'x' ? [s, g.c + (off || 0)] : [g.c + (off || 0), s]; },
  // the compass heading (°, 0 = map north = screen up) of moving towards +axis: x runs to the south-east, y to the
  // south-west (contracts § 2; sim/placement.js crosswindShare)
  compass(axis, dir) { return ((axis === 'x' ? 135 : 225) + (dir ? 180 : 0)) % 360; },
  // the map heading (radians: 0 = +u, π/2 = +v) of a movement in direction dir (0 towards +axis, 1 towards −axis)
  hdg(g, dir) { return (g.axis === 'x' ? 0 : Math.PI / 2) + (dir ? Math.PI : 0); },
  // the position along the axis of the threshold of direction dir, and the sign of the movement
  thr(g, dir) { return dir ? { s: g.s0 + g.n, sg: -1 } : { s: g.s0, sg: 1 }; },
  // the runway tile at `k` tiles from the threshold of dir
  tileAt(g, dir, k) {
    const i = dir ? g.n - 1 - k : k;
    return g.axis === 'x' ? idx(g.x + i, g.y) : idx(g.x, g.y + i);
  },

  // ── the day's wind ── { from: 0..7 (N, NE … NW), strong: [hour 0..23 → bool] }, from the rose and the month
  makeWind(rnd) {
    const rose = game.wind.rose;
    let r = rnd(), from = 0;
    for (let k = 0; k < 8; k++) { r -= rose[k]; if (r <= 0) { from = k; break; } from = k; }
    const p = Calendar.climate().wind * WIND_STRONG_SHARE * diff().weather;
    const strong = [];
    for (let h = 0; h < 24; h++) strong.push(rnd() < p);
    return { from, strong };
  },
  wind() { return (game.day && game.day.wind) || { from: game.wind.main || 0, strong: [] }; },
  // the direction in use: landing and taking off into the day's wind
  dir(b) {
    const w = this.wind(), from = w.from * 45, h0 = this.compass(b.axis, 0);
    return Math.cos((from - h0) * Math.PI / 180) >= 0 ? 0 : 1;
  },
  crossSin(b) { return Math.abs(Math.sin((this.wind().from * 45 - this.compass(b.axis, 0)) * Math.PI / 180)); },
  // (playtest A35) the spells of the day's strong wind that close a runway, known from the dawn: [{ from, to (minutes), rws: [ids closed in
  // some hour of it], all: every runway is closed in it, gale: the spell lies inside a gale (told as one) }] — Weather.step tells them ahead
  windSpells() {
    const d = game.day, w = d && d.wind;
    if (!w || !w.strong) return [];
    const list = this.list(), out = [];
    let cur = null;
    for (let h = 0; h < 24; h++) {
      const closed = w.strong[h] ? list.filter((b) => this.crossSin(b) > Weather.crossLimit(h * 60)) : [];
      if (!closed.length) { cur = null; continue; }
      if (!cur) out.push(cur = { from: h * 60, to: h * 60, ids: new Set(), gale: true });
      cur.to = h * 60 + 60;
      for (const b of closed) cur.ids.add(b.id);
      if (!Weather.at('gale', h * 60)) cur.gale = false;
    }
    return out.filter((s) => s.to > DAY_START && s.from < DAY_END).map((s) => ({ from: s.from, to: s.to, rws: [...s.ids], all: s.ids.size >= list.length, gale: s.gale }));
  },
  // the daylight of the month: [sunrise, sunset] in minutes of the day (data/countries.js climate light, around 12:30)
  daylight() {
    const L = Calendar.climate().light * 60;
    return [Math.round(750 - L / 2), Math.round(750 + L / 2)];
  },
  lit(b) { return !!(b.up && b.up.lights); },
  // why runway b takes no movement at minute t, or null: 'wind' (a strong crosswind), 'dark' (no runway lights)
  // session 4: the weather ('ash', 'plough', 'snow', 'fog'), an animal on it (Events: 'animal'), a safety closure
  // ('safety'), and a gale closes it at a smaller crosswind (Weather.crossLimit)
  closedWhy(b, t) {
    if (!b) return 'none';
    const why = Weather.closedWhy(b, t) || Events.closedWhy(b) || Meters.closedRunway(b);
    if (why) return why;
    const w = this.wind();
    if (w.strong[Math.floor(t / 60) % 24] && this.crossSin(b) > Weather.crossLimit(t)) return 'wind';
    if (!this.lit(b)) { const [a, z] = this.daylight(); if (t < a + DARK_MARGIN || t > z - DARK_MARGIN) return 'dark'; }
    return null;
  },
  // the runway for a movement at t: the first open one (arrivals prefer the longest; departures the second when two
  // are open), or null when every runway is closed. Session 4: with two or more open the tower balances them — the
  // preferred one unless another is clearly less busy for its movements an hour over the next half hour
  // `st`: the stand it comes from or goes to (the flight's; null: any stand) — only a runway the taxi network joins to it
  // takes the movement (a runway across a town with a taxiway that reaches no stand takes none). Session 4 · A1: the
  // aircraft already queued for a runway (pushed back or holding short, not yet booked) count in its load.
  pick(t, dep, needLen, st) {
    const open = this.list().filter((b) => !this.closedWhy(b, t) && this.workLen(b) >= (needLen || 0) && this.serves(b, st))
      .sort((a, b) => this.workLen(b) - this.workLen(a) || a.id - b.id);
    if (!open.length) return null;
    const pref = dep && open.length > 1 ? open[1] : open[0];
    if (open.length < 2 || !game.day) return pref;
    const queued = (b) => game.day.flights.reduce((n, f) => n + ((f.st === 'push' || f.st === 'holdShort') && f.rw === b.id ? 1 : 0), 0);
    const busy = (b) => (this.slots(b).filter((s) => s[1] > t - 5 && s[0] < t + 30).length + queued(b)) / Math.max(1, this.movesHour(b)) + (b === pref ? 0 : 0.08);
    return open.reduce((best, b) => (busy(b) < busy(best) ? b : best), pref);
  },
  workLen(b) { return b.build && b.build.fromLen ? b.build.fromLen : b.len; },
  // (playtest A39, round 4b · I1) can this airport have a runway `len` m long at all, whatever the rank and the money? → how: 'have' (one that
  // long is built or being built), 'lengthen' (the longest runway can be lengthened to it: land is bought, an embankment is paid for),
  // 'new' (a new runway that long fits somewhere else: a second one), 'move' (it fits only where a runway stands now: move that one and
  // lengthen it), or null: the map has no room — the valley and the island often have none for 2 500 or 3 300 m, and what depends on it (the
  // owner's asks, the airlines that need it) is then said not to fit here. With no runway yet nothing is known: 'have'. Kept for the month
  // and the buildings as they are.
  reach(len) {
    const rws = game.buildings.filter((b) => b.type === 'runway');
    if (!rws.length || rws.some((b) => b.len >= len)) return 'have';
    const key = game.month + ':' + run.terrainV + ':' + len + ':' + game.buildings.length + ':' + rws.map((b) => b.id + b.len + b.x + b.y + (b.build ? 'b' : '')).join(',');
    if (!run.reachCache || run.reachCache.game !== game) run.reachCache = { game, k: {} };
    const c = run.reachCache.k;
    if (c[key] === undefined) {
      const first = rws.filter((b) => !b.build).sort((a, b) => b.len - a.len);
      c[key] = !first.length ? 'have'
        : first.some((b) => extendCheck(b, len, { buyLand: true, reclaim: true, ignoreMoney: true, ignoreLock: true }).ok) ? 'lengthen'
          : runwayRoomFor(len, null) ? 'new'
            : first.some((b) => runwayRoomFor(len, b)) ? 'move' : null;
    }
    return c[key];
  },
  canReach(len) { return this.reach(len) !== null; },
  // (round 4b · I9) is there room anywhere for one more runway, however short, with the land bought? 'new' (a place for it as the runways
  // stand), 'move' (only if one of them is lifted and set down elsewhere), or null. Kept as reach() is
  roomForAnother() {
    const rws = game.buildings.filter((b) => b.type === 'runway');
    if (rws.length >= RUNWAYS_MAX) return null;
    const key = 'another:' + game.month + ':' + run.terrainV + ':' + game.buildings.length + ':' + rws.map((b) => b.id + b.len + b.x + b.y + b.axis).join(',');
    if (!run.reachCache || run.reachCache.game !== game) run.reachCache = { game, k: {} };
    const c = run.reachCache.k, len = RUNWAY_LENGTHS[0];
    if (c[key] === undefined) c[key] = runwayRoomFor(len, null) ? 'new' : rws.filter((b) => !b.build).some((b) => runwayRoomFor(len, b)) ? 'move' : null;
    return c[key];
  },
  // a runway's name with its designators, for the texts that name one: "Runway 1 800 m 14/32"
  label(b) { return bName(b) + ' ' + (b.axis === 'x' ? '14/32' : '05/23'); },
  // the runways that work but have no taxiway to a stand while stands are built (they carry no flights)
  idle() { return this.list().filter((b) => !this.serves(b, null)); },
  // can an aircraft taxi between runway b and stand `st` (null: any stand)? The runway's taxiways must be in the same
  // part of the network (Taxi.parts) as one of the stand's neighbours. With no stand built yet every runway counts (nothing to join
  // it to); (round 4b · I5) with stands built but none on the network (a runway moved away from them) none does: Stands.list() holds
  // the stands the network reaches only
  serves(b, st) {
    Taxi.sync();
    const key = b.id + ':' + (st ? st.id : '*'), hit = Taxi.reach.get(key);
    if (hit !== undefined) return hit;
    const stands = st ? [st] : Stands.list();
    let ok = !stands.length && !game.buildings.some((o) => STAND_TYPES[o.type] && !o.build);
    if (!ok) {
      const part = Taxi.parts(), p = part[this.tileAt(this.geo(b), 0, 0)];
      ok = p > 0 && stands.some((s) => ringTiles(s.b).some(([x, y]) => inMap(x, y) && part[idx(x, y)] === p));
    }
    Taxi.reach.set(key, ok);
    return ok;
  },
  // the runways with a taxiway to a stand: the ones that carry flights (the rest take none and add no capacity)
  usable() { const l = this.list(); const u = l.filter((b) => this.serves(b, null)); return u.length ? u : l; },

  // ── capacity ──
  // movements an hour on runway b: the tower, the hills under its approaches, the valley
  movesHour(b) {
    // kept for the month (the hills do not move; a tower or a runway changes the count of buildings)
    const key = game.month + ':' + run.terrainV + ':' + b.id + ':' + b.len + ':' + game.buildings.length;
    if (!run.movesCache || run.movesCache.game !== game) run.movesCache = { game, k: {} };
    const c = run.movesCache.k;
    if (c[b.id] && c[b.id][0] === key) return c[b.id][1];
    const v = this.movesHourRaw(b);
    c[b.id] = [key, v];
    return v;
  },
  movesHourRaw(b) {
    let k = game.buildings.some((o) => o.type === 'towerL' && !o.build) ? TOWER_L_X : 1;
    const g = this.geo(b), z = runwayZones(b.axis, g.x, g.y, g.n);
    let hills = 0;
    for (const [x, y] of z.approach) if (inMap(x, y) && (game.terrain[idx(x, y)] === T_HILL || game.terrain[idx(x, y)] === T_MOUNTAIN)) hills++;
    k *= runwayHillsK(hills);
    if (game.site === 'valley') k *= VALLEY_RUNWAY_X;
    return RUNWAY_MOVES_HOUR * k;
  },
  // … now, with the weather (fog, a storm, snow falling: Weather.movesK)
  movesNow(b, t) { return this.movesHour(b) * Weather.movesK(b, t === undefined ? game.clock : t); },
  // every runway's movements an hour together (open or not)
  capacity() { return this.usable().reduce((s, b) => s + this.movesHour(b), 0); },
  sep(b) { return 60 / this.movesNow(b); },

  // ── slots: [from, to] minutes the runway is held ──
  slots(b) {
    const d = game.day;
    if (!d.rw[b.id]) d.rw[b.id] = { slots: [] };
    return d.rw[b.id].slots;
  },
  free(b, a, z) { return !this.slots(b).some((s) => s[0] < z && a < s[1]); },
  // the first start ≥ t0 when the runway is free and open for `dur` minutes (searched in DAY_STEP steps up to `max`
  // minutes ahead), or null
  firstFree(b, t0, dur, max) {
    const hold = Math.max(dur, this.sep(b));
    for (let t = t0; t <= t0 + max; t += DAY_STEP) if (!this.closedWhy(b, t) && this.free(b, t, t + hold)) return t;
    return null;
  },
  hold(b, a, dur) {
    const s = this.slots(b);
    s.push([a, a + Math.max(dur, this.sep(b))]);
    // forget the slots long past
    const now = game.clock;
    for (let i = s.length - 1; i >= 0; i--) if (s[i][1] < now - 60) s.splice(i, 1);
  },

  // the runway tiles with a taxiway or apron beside them (the turn-offs and the entries), as runway tile indexes
  turnoffs(b) {
    const g = this.geo(b), out = [];
    for (let k = 0; k < g.n; k++) {
      const i = this.tileAt(g, 0, k), x = i % game.W, y = (i - x) / game.W;
      for (const [dx, dy] of SIDE_STEP) {
        const nx = x + dx, ny = y + dy;
        if (inMap(nx, ny) && Taxi.passable(idx(nx, ny)) && !Taxi.isRunway(idx(nx, ny))) { out.push(k); break; }
      }
    }
    return out;
  }
};

// ── the taxi network and its paths ──
const Taxi = {
  cache: new Map(),
  reach: new Map(),               // Runways.serves answers
  partOf: null,
  version: -1,
  // the network changed (sim/placement.js updateLinks bumps run.netVersion): forget the fields
  sync() {
    updateLinks();
    if (this.version !== run.netVersion) { this.cache.clear(); this.reach.clear(); this.partOf = null; this.version = run.netVersion; this.rwTiles = null; }
  },
  // the network's connected parts: tile → part number (0: not on the network). A stand's own tiles are not crossed.
  parts() {
    this.sync();
    if (this.partOf) return this.partOf;
    const W = game.W, n = W * game.H, part = new Int32Array(n);
    let k = 0;
    for (let s = 0; s < n; s++) {
      if (part[s] || !this.passable(s) || this.blocked(s)) continue;
      k++; part[s] = k;
      const q = [s];
      while (q.length) {
        const i = q.pop(), x = i % W, y = (i - x) / W;
        for (const [dx, dy] of SIDE_STEP) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= game.H) continue;
          const j = ny * W + nx;
          if (!part[j] && this.passable(j) && !this.blocked(j)) { part[j] = k; q.push(j); }
        }
      }
    }
    return (this.partOf = part);
  },
  runwayTiles() {
    if (!this.rwTiles) {
      this.rwTiles = new Map();
      for (const b of Runways.list()) { const g = Runways.geo(b); for (let k = 0; k < g.n; k++) this.rwTiles.set(Runways.tileAt(g, 0, k), b.id); }
    }
    return this.rwTiles;
  },
  isRunway(i) { return this.runwayTiles().has(i); },
  // a tile aircraft may roll on: a working runway's, or a taxiway or apron linked to a runway
  passable(i) {
    if (this.isRunway(i)) return true;
    const l = game.layer[i];
    return (l === L_TAXIWAY || l === L_APRON) && run.taxiLinked[i] === 1;
  },
  cost(i) {
    if (this.isRunway(i)) return TAXI_COST.runway;
    return game.layer[i] === L_APRON ? TAXI_COST.apron : TAXI_COST.taxiway;
  },
  // a stand's tiles are closed to every aircraft but the one going to it
  blocked(i, allow) {
    const id = run.occ[i];
    if (!id || (allow && allow.has(i))) return false;
    const b = run.byId.get(id);
    return !!b && (b.type === 'standC' || b.type === 'standE' || b.type === 'standF');
  },
  // the distance field to a set of target tiles (Float64Array; Infinity where unreachable), cached by `key`
  field(key, targets, opts) {
    this.sync();
    const hit = this.cache.get(key);
    if (hit) return hit;
    const W = game.W, n = game.W * game.H, dist = new Float64Array(n).fill(Infinity);
    const allow = new Set(targets), vehicles = opts && opts.vehicles, pass = opts && opts.pass, cost = opts && opts.cost;
    const heap = [];
    const push = (d, i) => {
      heap.push([d, i]);
      let k = heap.length - 1;
      while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
        }
      }
      return top;
    };
    for (const i of targets) { dist[i] = 0; push(0, i); }
    while (heap.length) {
      const [d, i] = pop();
      if (d > dist[i]) continue;
      const x = i % W, y = (i - x) / W;
      for (const [dx, dy] of SIDE_STEP) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= game.H) continue;
        const j = ny * W + nx;
        if (pass ? !pass(j) : (!this.passable(j) || (vehicles && this.isRunway(j)) || this.blocked(j, allow))) continue;
        const nd = d + (cost ? cost(j) : this.cost(j));
        if (nd < dist[j]) { dist[j] = nd; push(nd, j); }
      }
    }
    this.cache.set(key, dist);
    return dist;
  },
  // the tiles from `from` down the field to a target (inclusive), or null when it cannot get there
  path(from, dist) {
    if (!(dist[from] < Infinity)) return null;
    const W = game.W, out = [from];
    let i = from;
    for (let guard = 0; dist[i] > 0 && guard < 5000; guard++) {
      const x = i % W, y = (i - x) / W;
      let best = -1, bd = dist[i];
      for (const [dx, dy] of SIDE_STEP) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= game.H) continue;
        const j = ny * W + nx;
        if (dist[j] < bd) { bd = dist[j]; best = j; }
      }
      if (best < 0) return null;
      out.push(best); i = best;
    }
    return out;
  },
  // tile indexes → map points at their centres, the straight runs joined (only the corners kept)
  points(tiles) {
    const W = game.W, pts = tiles.map((i) => [i % W + 0.5, Math.floor(i / W) + 0.5]);
    const out = [];
    for (let k = 0; k < pts.length; k++) {
      if (k > 0 && k < pts.length - 1) {
        const a = pts[k - 1], b = pts[k], c = pts[k + 1];
        if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) === 0) continue;
      }
      out.push(pts[k]);
    }
    return out;
  },
  // the network tile nearest to a map point (searching rings out to `r` tiles), or −1
  nearest(u, v, r, vehicles) {
    this.sync();
    const x0 = Math.floor(u), y0 = Math.floor(v);
    let best = -1, bd = Infinity;
    for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) {
      if (!inMap(x, y)) continue;
      const i = idx(x, y);
      if (!this.passable(i) || this.blocked(i) || (vehicles && this.isRunway(i))) continue;
      const d = Math.hypot(x + 0.5 - u, y + 0.5 - v);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
};

// ── tracks: a moving thing's way through time, read every frame ──
// a track is [[t, u, v, z, hdg]…]; between two points the thing moves in a straight line at a steady speed; `hdg` is
// the heading it shows on the segment that ends at that point (a pushback shows the nose the other way)
const Track = {
  // add a point; hdg: the heading on the way to it (null: worked out from the move, or kept when it does not move)
  add(tr, t, u, v, z, rev) {
    const last = tr[tr.length - 1];
    let h = last ? last[4] : 0;
    if (last) {
      const du = u - last[1], dv = v - last[2];
      if (Math.abs(du) + Math.abs(dv) > 1e-6) h = Math.atan2(dv, du) + (rev ? Math.PI : 0);
    }
    tr.push([t, u, v, z || 0, h]);
    return tr;
  },
  // a polyline of map points from time t0 at `speed` tiles a minute → the time it ends
  line(tr, t0, pts, speed, z, rev) {
    let t = t0, prev = tr.length ? tr[tr.length - 1] : null;
    for (const [u, v] of pts) {
      if (prev) t += Math.hypot(u - prev[1], v - prev[2]) / speed;
      this.add(tr, t, u, v, z, rev);
      prev = tr[tr.length - 1];
    }
    return t;
  },
  end(tr) { return tr.length ? tr[tr.length - 1][0] : 0; },
  length(pts) { let s = 0; for (let k = 1; k < pts.length; k++) s += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return s; },
  // the position at time t: { u, v, z, hdg }
  at(tr, t, out) {
    out = out || {};
    if (!tr || !tr.length) return null;
    if (t <= tr[0][0]) { const p = tr[0]; out.u = p[1]; out.v = p[2]; out.z = p[3]; out.hdg = tr.length > 1 ? tr[1][4] : p[4]; return out; }
    const last = tr[tr.length - 1];
    if (t >= last[0]) { out.u = last[1]; out.v = last[2]; out.z = last[3]; out.hdg = last[4]; return out; }
    let lo = 0, hi = tr.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tr[m][0] <= t) lo = m; else hi = m; }
    const a = tr[lo], b = tr[hi], k = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1;
    out.u = a[1] + (b[1] - a[1]) * k; out.v = a[2] + (b[2] - a[2]) * k; out.z = a[3] + (b[3] - a[3]) * k; out.hdg = b[4];
    return out;
  }
};
