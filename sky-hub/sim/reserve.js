'use strict';

// Sky Hub — the apron reserve kept in order (2026-12-20, spec/building.md › Sizes: a terminal's RES_ROWS rows of apron reserve, the gates of a large
// terminal): the stands on a terminal's reserve put where its size lets them stand —
//   · when a terminal grows to large: a stand of the medium size's first row that is now on a lane between the gates moves into a gate, an E / F stand
//     to a gate's head (sim/construction.js done → `arrange`; the event `completed` carries what moved);
//   · once for an older save (`migrate`, game.resRule): its terminals had a deeper plot and one row of contact stands just outside it. The plot is made
//     shallower on its airside (the landside — the road, the kerb — stays where it was), the reserve in front of it is cleared (any building but a stand
//     sold for its whole value, the roads and fences on it taken up and paid back, its land given), its stands moved to where the size lets them stand.
//     What changed is kept in game.resReport for the player (ui/changes.js shows it; the game waits, paused).
// A stand moves with the apron under it paved for nothing, and the free ground beside it on the reserve paved too when it would have no way in; a stand
// that finds no place keeps working where it is (b.edgeOld, as an older save's stand did in round 8).
//   Reserve.arrange(t)   → { moved, kept }
//   Reserve.migrate()    → the report, or null (nothing to do)
// Used by sim/state.js (setGame), sim/construction.js and the tools.

const Reserve = {
  // a tile a moved stand may take: on the reserve, no other building, the ground or the apron or a taxiway, not water, a hill, a mountain or a town,
  // not on a runway's strip
  free(i, self) {
    const o = run.occ[i], t = game.terrain[i], l = game.layer[i];
    return (!o || o === self) && !run.strip[i] && (l === L_NONE || l === L_APRON || l === L_TAXIWAY) &&
      t !== T_WATER && t !== T_HILL && t !== T_MOUNTAIN && t !== T_TOWN && t !== T_ROCK;
  },
  // the places on terminal t's reserve where stand b may stand at the terminal's size: [{ x, y, cells }]
  places(t, b) {
    const code = STAND_TYPES[b.type], out = [];
    for (const [x0, y0] of Terminal.resTiles(t)) {
      const cells = [];
      let ok = true;
      for (let y = y0; y < y0 + b.h && ok; y++) for (let x = x0; x < x0 + b.w; x++) {
        const r = inMap(x, y) ? Terminal.resAt(t, x, y) : null;
        if (!r || !this.free(idx(x, y), b.id)) { ok = false; break; }
        cells.push(r);
      }
      if (ok && Terminal.standFits(t, cells, t.size, code)) out.push({ x: x0, y: y0, cells });
    }
    return out;
  },
  // does stand b have a way in (a passable tile beside it that is no stand)?
  hasWay(b) { return ringTiles(b).some(([x, y]) => inMap(x, y) && (game.layer[idx(x, y)] === L_APRON || game.layer[idx(x, y)] === L_TAXIWAY) && !Taxi.blocked(idx(x, y))); },
  pave(i) { if (game.layer[i] === L_NONE || game.layer[i] === L_TAXIWAY) game.layer[i] = L_APRON; if (game.terrain[i] === T_FOREST) game.terrain[i] = T_GRASS; game.owned[i] = 1; },
  // moves stand b to (x, y): its apron paved, nothing paid
  move(b, x, y) {
    eachTile(b, (xx, yy, i) => { if (run.occ[i] === b.id) run.occ[i] = 0; });
    const x0 = b.x, y0 = b.y;
    b.x = x; b.y = y;
    delete b.edgeOld;
    eachTile(b, (xx, yy, i) => { run.occ[i] = b.id; this.pave(i); });
    mapChanged(Math.min(x0, x), Math.min(y0, y), Math.max(x0, x) + b.w - 1, Math.max(y0, y) + b.h - 1);
  },
  // the stands of terminal t's reserve (any tile on it)
  standsOn(t) { return game.buildings.filter((b) => STAND_TYPES[b.type] && !b.build && (() => { let on = false; eachTile(b, (x, y) => { if (Terminal.resAt(t, x, y)) on = true; }); return on; })()); },
  // every stand of terminal t's reserve where its size lets it stand: the wide-bodies first (they need the gates' heads), each to the nearest free place
  arrange(t) {
    const out = { moved: 0, kept: 0 };
    const order = { F: 0, E: 1, C: 2 };
    const list = this.standsOn(t).sort((a, b) => order[STAND_TYPES[a.type]] - order[STAND_TYPES[b.type]] || a.id - b.id);
    for (const b of list) {
      const cells = [];
      let n = 0;
      eachTile(b, (x, y) => { n++; const r = Terminal.resAt(t, x, y); if (r) cells.push(r); });
      if (cells.length === n && Terminal.standFits(t, cells, t.size, STAND_TYPES[b.type])) { delete b.edgeOld; continue; }
      const ps = this.places(t, b);
      if (!ps.length) { b.edgeOld = true; out.kept++; continue; }
      const dist = (p) => Math.hypot(p.x - b.x, p.y - b.y) + 0.01 * p.cells.reduce((s, c) => s + c.d, 0);
      ps.sort((p, q) => dist(p) - dist(q));
      this.move(b, ps[0].x, ps[0].y);
      out.moved++;
    }
    // a stand left with no way in: the free ground beside it on the reserve is paved
    for (const b of this.standsOn(t)) {
      if (this.hasWay(b)) continue;
      for (const [x, y] of ringTiles(b)) if (inMap(x, y) && Terminal.resAt(t, x, y) && !run.occ[idx(x, y)] && this.free(idx(x, y), 0)) this.pave(idx(x, y));
    }
    if (out.moved) { run.linksDirty = true; Stands.cache = null; }
    return out;
  },
  // a building sold to clear a reserve: its whole value back
  sell(b) {
    eachTile(b, (x, y, i) => { if (run.occ[i] === b.id) run.occ[i] = 0; });
    game.buildings.splice(game.buildings.indexOf(b), 1);
    run.byId.delete(b.id);
    const value = Math.round(b.value || 0);
    Finance.earn('refund', value);
    return value;
  },
  // an older save, once: the terminals' plots, their reserves cleared, their stands in order → the report, or null
  migrate() {
    if (game.resRule) return null;
    game.resRule = 1;
    game.edgeRule = 1;
    const terms = game.buildings.filter((t) => t.type === 'terminal');
    if (!terms.length) return null;
    const rep = { terms: terms.length, shallower: 0, sold: [], roads: 0, refund: 0, moved: 0, kept: 0 };
    // the plot made shallower on its airside
    for (const t of terms) {
      const k = TERMINAL_KINDS[t.kind].plot, along = t.dir === 0 || t.dir === 2, W = along ? k.w : k.h, H = along ? k.h : k.w;
      if (t.w === W && t.h === H) continue;
      eachTile(t, (x, y, i) => { if (run.occ[i] === t.id) run.occ[i] = 0; });
      if (t.dir === 0) t.y += t.h - H;
      if (t.dir === 3) t.x += t.w - W;
      t.w = W; t.h = H;
      eachTile(t, (x, y, i) => { run.occ[i] = t.id; });
      rep.shallower++;
    }
    // the reserves cleared and their land given
    const roadPrice = Math.round(BUILDINGS.road.price * priceMul());
    for (const t of terms) {
      for (const [x, y] of Terminal.resTiles(t)) {
        if (!inMap(x, y)) continue;
        const i = idx(x, y), b = buildingAt(x, y);
        if (b && !STAND_TYPES[b.type] && b.type !== 'terminal' && b.type !== 'runway') {
          const v = this.sell(b);
          rep.sold.push({ type: b.type, name: bName(b), value: v });
          rep.refund += v;
        }
        if (game.layer[i] === L_ROAD || game.layer[i] === L_FENCE) { game.layer[i] = L_NONE; rep.roads++; rep.refund += roadPrice; Finance.earn('refund', roadPrice); }
        if (game.terrain[i] !== T_TOWN && game.terrain[i] !== T_MOUNTAIN) game.owned[i] = 1;
      }
    }
    // the stands where the sizes let them stand
    for (const t of terms) { const r = this.arrange(t); rep.moved += r.moved; rep.kept += r.kept; }
    run.linksDirty = run.zonesDirty = true;
    Stands.cache = null;
    mapChanged(0, 0, game.W - 1, game.H - 1);
    game.resReport = rep;
    return rep;
  }
};

