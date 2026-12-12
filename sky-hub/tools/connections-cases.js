'use strict';

// Sky Hub — the cases of the connections checks: every building that joins a taxiway, an apron or a road (BUILDINGS[type].joins,
// sim/facing.js) on each of its four sides, as a layout on a cleared map. A plain script with one global, ConnCases: loaded by
// tools/connections-check.js (Node, the sim only) and by tools/connections-shots.js (the browser, the picture and the pixels).
//
//   ConnCases.list()                        → [{ id, type, tool, dir, pieces: [{ side, kind }] }]
//       a building with a front: turned to `dir`, its front side meets a `joins.front` pavement and its back side a `joins.back` one;
//       a building that joins on any side: `dir` is the side the pavement is on; a terminal: front = apron, back = road
//   ConnCases.prepare()                     the whole map plain, owned, empty (rank 6, money no object) — run before a layout
//   ConnCases.layout(c, ox, oy, opts)       the case in the cell whose corner is (ox, oy): the building placed through Actions.place and
//       three pavement tiles outward from the middle of each of its sides that join → { ok, reason, b, fp, pave: [{ side, kind, tiles }] };
//       opts.pave = false lays no pavement (the caller does), opts.building = false only the pavement
//   ConnCases.size(c)                       the cell's side in tiles

const ConnCases = {
  KIND_LAYER: { air: L_TAXIWAY, apron: L_APRON, road: L_ROAD },
  list() {
    const out = [];
    for (const tool of BUILD_TOOLS) {
      const type = tool.type;
      if (tool.drag || type === 'runway') continue;
      if (type === 'terminal') { if (tool.kind !== 'dom') continue; }
      const j = type === 'terminal' ? { front: 'apron', back: 'road' } : BUILDINGS[type] && BUILDINGS[type].joins;
      if (!j) continue;
      for (let k = 0; k < 4; k++) {
        const pieces = j.any ? [{ side: k, kind: j.any }] : [{ side: k, kind: j.front }].concat(j.back ? [{ side: (k + 2) % 4, kind: j.back }] : []);
        out.push({ id: tool.id + ' dir ' + k, type, tool: tool.id, kind: tool.kind, dir: j.any ? 0 : k, side: k, pieces, joins: j });
      }
    }
    return out;
  },
  footprint(c) { return footprint(c.type, { kind: c.kind, dir: c.dir }); },
  size(c) { const s = this.footprint(c); return Math.max(s.w, s.h) + 8; },
  prepare() {
    game.rank = 6; game.money = 1e12;
    const n = game.W * game.H;
    for (let i = 0; i < n; i++) { game.terrain[i] = T_GRASS; game.owned[i] = 1; game.layer[i] = L_NONE; game.dens[i] = 0; game.elev[i] = 0; }
    game.buildings.length = 0;
    reindex();
  },
  layout(c, ox, oy, opts) {
    const s = this.footprint(c), x = ox + 4, y = oy + 4, fp = { x, y, w: s.w, h: s.h };
    const r = opts && opts.building === false ? { ok: true, b: null } : Actions.place(c.tool, { x, y, dir: c.dir });
    const out = { ok: r.ok, reason: r.reason, b: r.b || null, fp, pave: [] };
    if (!r.ok || (opts && opts.pave === false)) return out;
    for (const p of c.pieces) {
      const side = sideTiles(fp, p.side), m = side[Math.floor(side.length / 2)], step = SIDE_STEP[p.side], tiles = [];
      for (let k = 0; k < 3; k++) {
        const tx = m[0] + step[0] * k, ty = m[1] + step[1] * k;
        game.layer[idx(tx, ty)] = this.KIND_LAYER[p.kind];
        tiles.push([tx, ty]);
      }
      out.pave.push({ side: p.side, kind: p.kind, tiles });
    }
    mapChanged(ox, oy, ox + this.size(c), oy + this.size(c));
    return out;
  }
};
if (typeof globalThis !== 'undefined') globalThis.ConnCases = ConnCases;
