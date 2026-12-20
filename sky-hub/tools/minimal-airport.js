'use strict';

// Sky Hub — places a minimal working airport on a fresh map's start plot (SPEC.md › Starting budget: ≈ 220 M): a
// small domestic terminal, an apron with 3 C stands, a 1 800 m runway, a taxiway, a small tower, a fire station, the
// access road from the highway and a car park — in the order the game asks for (the terminal first, the apron beside it, then
// the runway and the taxiway), all through sim/actions.js as a player would. The layout is in the start
// plot's frame (game.plot.frame, sim/mapgen.js): a along the plot, b across it from the runway's side (b = 0) to the
// highway (b = ph):
//
//   b 0..4   the runway (b = 2) and its safety strip; the taxiway crosses the strip at a = mid and runs on to b = 5
//   b 5..7   the terminal's apron reserve (2026-12-20, RES_ROWS): the apron at b = 6..7 (a = mid−1 … mid+2; stands at b = 7, the row next to the
//            building, where a small terminal opens its four middle tiles); the taxiway on along b = 5 to the fire station beside the reserve
//            (a = mid+5 … mid+6, b = 5..7, turned with its doors to the reserve: two columns, so a terminal fits at a = mid+7 as before)
//   b 8..9   the domestic terminal's plot (a = mid−3 … mid+4), its airside towards the runway; the tower at (mid+6, 9)
//   b 10..   the road along the landside to the highway, the car park (a = mid−2 … mid−1, b = 11..12)
//
// A plain script with one global, MinimalAirport: tools/sim-files.js loads it into the Node context (`{ minimal: true }`);
// in the browser load it with a <script> tag or paste it into the console, then `MinimalAirport.build()`.
// Used by tools/mapgen-check.js, tools/placement-check.js, the recipes of spec/code.md and the bot of session 4.

const MinimalAirport = {
  // the steps: [{ what, tool, o }] in map coordinates
  plan() {
    const P = game.plot, F = P.frame;
    const mid = Math.floor((P.pw - 42) / 2) + 21;
    const tile = (a, b) => [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by];
    // the map rectangle of a local one: its top corner
    const corner = (a0, a1, b0, b1) => {
      const p = tile(a0, b0), q = tile(a1, b1);
      return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]) };
    };
    // the dir facing −b (towards the runway): SIDE_STEP[dir] = (−bx, −by)
    const face = SIDE_STEP.findIndex(([dx, dy]) => dx === -F.bx && dy === -F.by);
    // the dir facing −a (towards the terminal's reserve, from the fire station on its right)
    const left = SIDE_STEP.findIndex(([dx, dy]) => dx === -F.ax && dy === -F.ay);
    const pt = (a, b) => { const t = tile(a, b); return { x: t[0], y: t[1] }; };
    const span = (a0, b0, a1, b1) => { const p = tile(a0, b0), q = tile(a1, b1); return { x0: p[0], y0: p[1], x1: q[0], y1: q[1] }; };
    const last = P.ph - 1;
    return [
      { what: 'terminal', tool: 'terminalDom', o: Object.assign(corner(mid - 3, mid + 4, 8, 9), { dir: face }) },
      { what: 'apron', tool: 'apron', o: span(mid - 1, 6, mid + 2, 7) },
      { what: 'stand', tool: 'standC', o: pt(mid - 1, 7) },
      { what: 'stand', tool: 'standC', o: pt(mid, 7) },
      { what: 'stand', tool: 'standC', o: pt(mid + 1, 7) },
      { what: 'runway', tool: 'runway1800', o: Object.assign(pt(mid, 2), { axis: P.axis }) },
      { what: 'taxiway', tool: 'taxiway', o: span(mid, 3, mid, 5) },
      { what: 'taxiway', tool: 'taxiway', o: span(mid + 1, 5, mid + 4, 5) },
      { what: 'fire', tool: 'fire', o: Object.assign(corner(mid + 5, mid + 6, 5, 7), { dir: left }) },
      { what: 'road', tool: 'road', o: span(mid - 4, 10, mid + 6, 10) },
      { what: 'road', tool: 'road', o: span(mid + 6, 11, mid + 6, last) },
      { what: 'parking', tool: 'parking', o: corner(mid - 2, mid - 1, 11, 12) },
      { what: 'tower', tool: 'towerS', o: pt(mid + 6, 9) }
    ];
  },
  // builds the plan → { ok, cost, built: [{ what, tool, cost, id }], failed: [{ what, tool, reason }], warnings: [{ id, what, list }] }
  build() {
    const money0 = game.money, built = [], failed = [], ids = [];
    for (const s of this.plan()) {
      const r = Actions.place(s.tool, s.o);
      if (r.ok) { built.push({ what: s.what, tool: s.tool, cost: r.cost, id: r.b ? r.b.id : null }); if (r.b) ids.push([r.b.id, s.what]); }
      else failed.push({ what: s.what, tool: s.tool, reason: r.reason });
    }
    const warnings = [];
    for (const [id, what] of ids) {
      const b = run.byId.get(id);
      const list = b ? buildingWarnings(b).filter((w) => what !== 'runway' || !/rosswind|Hills/.test(w)) : [];
      if (list.length) warnings.push({ id, what, list });
    }
    return { ok: !failed.length && !warnings.length, cost: money0 - game.money, built, failed, warnings };
  }
};
