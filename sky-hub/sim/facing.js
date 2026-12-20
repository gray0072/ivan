'use strict';

// Sky Hub — which way things face and what joins what (SPEC.md › Playtest round 5 · group 3): the doors of the buildings
// that stand beside a taxiway, an apron or a road, and where a stand's nose points. `BUILDINGS[type].joins` says what a
// building meets: { front, back } — a layer kind each side (its front is the side `dir` names: the doors of the fire station,
// the loading gate of the fuel farm, the airside of a terminal) — or { any } for one that joins on every side (a car park, a
// hotel, a tower). The kinds: 'air' (a taxiway or an apron tile), 'apron' (an apron tile), 'road' (a road or the highway).
//   · Facing.best(type, kind, cx, cy, fallback)  the dir that turns a building's front to the pavement it touches (the ghost
//     and the minimal airport use it, so a building is built with its doors on the right side without a tap on ↻ / T);
//   · Facing.note(type, fp, dir)                 the ghost's soft warning when it touches the pavement only with its back or flank;
//   · Facing.wrongWay(type, fp, dir)             the spot finder's strict test: the front meets nothing, another side of the footprint would
//   · Facing.standZone(fp) / Facing.apronZone(x, y)   the wrong places beside a terminal for a stand and for an apron tile;
//   · Facing.standCells(type, self)              the free apron tiles a stand of that type (or the stand `self` being moved) can
//     go on, as [x, y] — the tiles the map lights while a stand is placed or moved (round 6 · group 1);
//   · Facing.padLinks(x, y)                      the sides of a taxiway or road tile where a building's pad joins it (what
//     render/airport.js draws as the stub into the building; the same rule the placement checks use: the checker
//     tools/connections-check.js compares them);
//   · Facing.migrate(g)                          an older save: the buildings that gained a front are turned sensibly.
// Used by sim/placement.js, sim/stands.js, sim/state.js, render/airport.js, ui/placing.js and the tools.

const JOIN_LAYERS = { air: [L_TAXIWAY, L_APRON], apron: [L_APRON], road: [L_ROAD, L_HIGHWAY] };

const Facing = {
  joins(type) { return (BUILDINGS[type] && BUILDINGS[type].joins) || null; },
  // does the type have a front (a building that is turned, with a pavement on its front)
  fronted(type) { const j = this.joins(type); return !!(j && j.front); },
  has(kind, x, y) { return inMap(x, y) && JOIN_LAYERS[kind].indexOf(game.layer[idx(x, y)]) >= 0; },
  // how many tiles just outside a side of a footprint are of a kind
  count(fp, dir, kind) {
    let n = 0;
    for (const [x, y] of sideTiles(fp, dir)) if (this.has(kind, x, y)) n++;
    return n;
  },
  // the side facing the start plot's runway (sim/mapgen.js' frame: b = 0 is the runway's side), 0 without a plot
  plotFace() {
    const F = game && game.plot && game.plot.frame;
    if (!F) return 0;
    const k = SIDE_STEP.findIndex(([dx, dy]) => dx === -F.bx && dy === -F.by);
    return k < 0 ? 0 : k;
  },
  // the dir with nothing to go by: the airside front towards the runway's side of the plot, a road front away from it
  fallback(type) {
    const j = type === 'terminal' ? { front: 'apron' } : this.joins(type), face = this.plotFace();
    return j && j.front === 'road' ? (face + 2) % 4 : face;
  },
  // how well a footprint `fp` turned to `dir` meets its pavement: front tiles count three times (the doors), back tiles once
  score(type, fp, dir) {
    const j = type === 'terminal' ? { front: 'apron', back: 'road' } : this.joins(type);
    if (!j || !j.front) return 0;
    return this.count(fp, dir, j.front) * 3 + (j.back ? this.count(fp, (dir + 2) % 4, j.back) : 0);
  },
  // the best turn of a building of `type` (o.kind for a terminal) whose footprint is centred on the point (cx, cy) in tiles:
  // { dir, o: { x, y, dir }, fp, score } — null when no turn touches its pavement at all. A tie keeps `fallback` (the turn the
  // player chose, or the plot's default)
  best(type, kind, cx, cy, fallback) {
    if (type !== 'terminal' && !this.fronted(type)) return null;
    const order = [fallback, 0, 1, 2, 3].filter((d, i, a) => d !== undefined && a.indexOf(d) === i);
    let best = null;
    for (const d of order) {
      const s = footprint(type, { kind, dir: d });
      const fp = { x: Math.floor(cx - s.w / 2 + 0.5), y: Math.floor(cy - s.h / 2 + 0.5), w: s.w, h: s.h, dir: d };
      // (a turn whose footprint would stand on paving or on a building cannot be the one)
      if (rectTiles(fp.x, fp.y, fp.x + fp.w - 1, fp.y + fp.h - 1).some(([x, y]) => game.layer[idx(x, y)] !== L_NONE || run.occ[idx(x, y)])) continue;
      const sc = this.score(type, fp, d);
      if (sc > 0 && (!best || sc > best.score)) best = { dir: d, o: { x: fp.x, y: fp.y, dir: d }, fp, score: sc };
    }
    return best;
  },
  // the spot finder's strict test (sim/placement.js): its front meets nothing while another side of the same footprint would
  wrongWay(type, fp, dir) {
    const j = this.joins(type);
    if (!j || !j.front || this.count(fp, dir, j.front) > 0) return false;
    return [0, 1, 2, 3].some((d) => d !== dir && this.count(fp, d, j.front) > 0);
  },
  // the ghost's note: a building that meets its pavement only with its flank or its back ('' when its front is right or it meets
  // nothing yet)
  note(type, fp, dir) {
    const j = this.joins(type);
    if (!j || !j.front) return '';
    if (FRONT_LOOKS_ONLY.indexOf(type) >= 0) return '';      // (round 9 · 26) it works whichever way it faces
    if (this.count(fp, dir, j.front) > 0) return '';
    // (round 9 · 26) a turn changes the footprint (3 × 2 → 2 × 3): only a turn whose own footprint, about the same centre, would face
    // the pavement and stand on free ground is worth saying
    const cx = fp.x + fp.w / 2, cy = fp.y + fp.h / 2;
    const others = [0, 1, 2, 3].filter((d) => {
      if (d === dir) return false;
      const sz = footprint(type, { dir: d }), f2 = { x: Math.floor(cx - sz.w / 2 + 0.5), y: Math.floor(cy - sz.h / 2 + 0.5), w: sz.w, h: sz.h };
      if (f2.x < 0 || f2.y < 0 || f2.x + f2.w > game.W || f2.y + f2.h > game.H) return false;
      if (rectTiles(f2.x, f2.y, f2.x + f2.w - 1, f2.y + f2.h - 1).some(([x, y]) => game.layer[idx(x, y)] !== L_NONE || (run.occ[idx(x, y)] && !(x >= fp.x && x < fp.x + fp.w && y >= fp.y && y < fp.y + fp.h)))) return false;
      return this.count(f2, d, j.front) > 0;
    });
    if (!others.length) return '';
    return tr('Its front faces away from the {what}: turn it (↻ or T)', { what: j.front === 'road' ? tr('road') : j.front === 'apron' ? tr('apron') : tr('taxiway or apron') });
  },

  // ── stands and aprons beside a terminal ──
  // the plot's side a footprint touches, or -1: the dir of the side of terminal t that a tile just outside it belongs to
  touchSide(t, fp) {
    const mine = new Set();
    for (let y = fp.y; y < fp.y + fp.h; y++) for (let x = fp.x; x < fp.x + fp.w; x++) mine.add(idx(x, y));
    const sides = [];
    for (let d = 0; d < 4; d++) if (sideTiles(t, d).some(([x, y]) => mine.has(idx(x, y)))) sides.push(d);
    return sides;
  },
  // a stand of `type` at fp beside a terminal's flank or landside (not in front of its airside) can face no terminal: the reason, or null.
  // (round 8; 2026-12-20) one on a terminal's apron reserve goes only where the terminal's size lets it (a terminal being built or grown: the size it will
  // have): the middle of the first row at small and medium, a gate at large (sim/terminal.js standFits), and wholly inside the reserve
  standZone(fp, type) {
    const code = STAND_TYPES[type] || 'C';
    for (const t of game.buildings) {
      if (t.type !== 'terminal') continue;
      const cells = [];
      for (let y = fp.y; y < fp.y + fp.h; y++) for (let x = fp.x; x < fp.x + fp.w; x++) { const r = Terminal.resAt(t, x, y); if (r) cells.push(r); }
      if (cells.length) {
        if (cells.length < fp.w * fp.h) return tr('Partly on the terminal\'s apron reserve: a stand goes wholly inside it or outside it');
        const why = Terminal.standWhy(t, cells, code);
        if (why) return why;
        continue;
      }
      if (this.touchSide(t, fp).length) return tr('Wrong side of the terminal: stands go on its plane side');
    }
    return null;
  },
  // (round 6 · group 1) the tiles a stand of `type` can be set down on now: every apron tile that belongs to some footprint that
  // is wholly your apron, free (the stand `self` that is being moved does not count as in the way), outside the runways' safety
  // strips and not on the wrong side of a terminal — the same tests as sim/placement.js' checkBuilding, without the money
  standCells(type, self) {
    const out = [], size = footprint(type, { dir: 0 }), seen = new Set();
    const free = (x, y) => {
      if (!inMap(x, y)) return false;
      const i = idx(x, y);
      return game.owned[i] && game.layer[i] === L_APRON && (!run.occ[i] || (self && run.occ[i] === self.id)) && !run.strip[i];
    };
    for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
      if (game.layer[idx(x, y)] !== L_APRON) continue;
      const fp = { x, y, w: size.w, h: size.h, dir: 0 };
      let ok = true;
      for (let yy = y; yy < y + fp.h && ok; yy++) for (let xx = x; xx < x + fp.w; xx++) if (!free(xx, yy)) { ok = false; break; }
      if (!ok || this.standZone(fp, type)) continue;
      for (let yy = y; yy < y + fp.h; yy++) for (let xx = x; xx < x + fp.w; xx++) {
        const k = idx(xx, yy);
        if (!seen.has(k)) { seen.add(k); out.push([xx, yy]); }
      }
    }
    return out;
  },
  // an apron tile on a terminal's landside (the road side): the reason, or null
  apronZone(x, y) {
    for (const t of game.buildings) {
      if (t.type !== 'terminal') continue;
      if (sideTiles(t, (t.dir + 2) % 4).some(([sx, sy]) => sx === x && sy === y)) return tr('The terminal\'s road side: the apron goes on its plane side');
    }
    return null;
  },

  // ── joins: what a taxiway or road tile reaches ──
  // the building's pad meets a paved tile of kind `kind` on the side `d` of the building (dir index, from the building's side)
  // → does the sim count this tile as its connection? A terminal is joined by a road on its road side only; the others on any side
  accepts(b, kind, d) {
    if (b.type === 'terminal') return kind === 'road' && d === (b.dir + 2) % 4;
    const j = this.joins(b.type);
    if (!j) return false;
    return j.front === kind || j.back === kind || j.any === kind;
  },
  // the sides ([dx, dy] steps out of the tile) of a taxiway or road tile with a building's pad to join
  padLinks(x, y) {
    const lay = inMap(x, y) ? game.layer[idx(x, y)] : L_NONE, out = [];
    const kind = lay === L_TAXIWAY ? 'air' : lay === L_ROAD ? 'road' : null;
    if (!kind) return out;
    for (const [dx, dy] of SIDE_STEP) {
      if (!inMap(x + dx, y + dy)) continue;
      const b = buildingAt(x + dx, y + dy);
      if (!b || b.type === 'runway') continue;
      // a road tunnel: a road joins it only from the tile just outside one of its ends, along its axis
      if (b.type === 'tunnel') { if (kind === 'road' && tunnelEnds(b).some((e) => e.ox === x && e.oy === y)) out.push([dx, dy]); continue; }
      // the side of the building this tile is on: the step from the building to the tile is (−dx, −dy)
      const d = SIDE_STEP.findIndex(([sx, sy]) => sx === -dx && sy === -dy);
      if (this.accepts(b, kind, d)) out.push([dx, dy]);
    }
    return out;
  },

  // ── an older save ──
  // a building that gained a front (the fuel farm) has no `dir`: turned to the pavement it touches among the turns that keep its
  // footprint (a farm cannot change its tiles), else left at 0
  migrate(g) {
    const keep = game;
    game = g;
    try {
      for (const b of g.buildings) {
        if (b.type === 'terminal' || b.type === 'runway' || b.dir !== undefined || !this.fronted(b.type)) continue;
        b.dir = 0;
        let bestScore = this.score(b.type, b, 0);
        for (const d of [2, 1, 3]) {
          const s = footprint(b.type, { dir: d });
          if (s.w !== b.w || s.h !== b.h) continue;
          const sc = this.score(b.type, b, d);
          if (sc > bestScore) { bestScore = sc; b.dir = d; }
        }
      }
    } finally { game = keep; }
  }
};
