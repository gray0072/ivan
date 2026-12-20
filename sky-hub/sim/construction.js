'use strict';

// Sky Hub — building in nights (SPEC.md › Time: "Ready in 3 nights"). A building placed with nights > 0 carries
// `b.build = { nights, left }` until its last night; a terminal growing to its next size carries `from` (the size it
// grows from: it works at half its old capacity meanwhile), a runway being lengthened `fromLen`, `fromX`, `fromY` (its
// old part still drawn whole). Each night takes one off `left`; at 0 the building is done (event `completed`). The
// renderer draws `Construction.stage(b)` (contracts § 3: null = built, 0..1 = under construction).
// Used by sim/month.js (the night), sim/actions.js (placing, Expand, Lengthen), sim/cheats.js, render/ and ui/.

const Construction = {
  // b starts building for `nights` (0 = done at once); `extra` = { from } / { fromLen, fromX, fromY }
  start(b, nights, extra) {
    if (!(nights > 0)) { b.build = null; this.done(b, extra && extra.from !== undefined ? 'expand' : extra && extra.fromLen ? 'extend' : 'new'); return; }
    b.build = Object.assign({ nights, left: nights }, extra || {});
  },
  // how far along it is: null = built, else 0..1 (dayFrac 0..1 moves it on through the played day, for the drawing)
  stage(b, dayFrac = 0) {
    if (!b.build) return null;
    return clamp((b.build.nights - b.build.left + clamp(dayFrac, 0, 1)) / b.build.nights, 0, 1);
  },
  nightsLeft(b) { return b.build ? b.build.left : 0; },
  list() { return game.buildings.filter((b) => b.build); },
  // a building is finished: it works from now on
  done(b, kind) {
    b.build = null;
    run.linksDirty = true;
    if (b.type === 'runway') run.zonesDirty = true;
    // (2026-12-20) a terminal grown to large: the stands of its first row on the lanes between its gates move into the gates (sim/reserve.js)
    const arranged = b.type === 'terminal' && kind === 'expand' && b.size === 2 ? Reserve.arrange(b) : null;
    GameEvents.emit('completed', { b, kind: kind || 'new', arranged });
  },
  finish(b) {
    if (!b.build) return;
    const kind = b.build.from !== undefined ? 'expand' : b.build.fromLen ? 'extend' : 'new';
    this.done(b, kind);
  },
  // the night: every project one night on → the buildings finished tonight
  night() {
    const finished = [];
    for (const b of this.list()) {
      b.build.left--;
      if (b.build.left <= 0) { this.finish(b); finished.push(b); }
    }
    return finished;
  },
  // Shift+B: everything under construction finished now → how many
  finishAll() {
    const list = this.list();
    for (const b of list) this.finish(b);
    return list.length;
  },
  // does b work now? (a new building under construction does not; a growing terminal or a lengthened runway does, as before)
  working(b) { return !b.build || b.build.from !== undefined || !!b.build.fromLen; }
};

// passengers an hour a terminal handles now: its size's, half of its old size's while it grows, none before it opens
// the terminal's refit (round 2 · T2): × the capacity and the desks
function refitK(b) { return 1 + REFIT_K * ((b.up && b.up.refit) || 0); }
function terminalCapacity(b) {
  if (!b.build) return TERMINALS[b.kind][b.size].paxHour * refitK(b);
  if (b.build.from !== undefined) return TERMINALS[b.kind][b.build.from].paxHour * refitK(b) * 0.5;
  return 0;
}
// session 4 · A2: the fire cover (SPEC.md › Building card: the fire cover radius) — what the card highlights: every
// working fire station reaches the tiles within FIRE_COVER (Euclidean, from the nearest tile of its footprint).
//   fireCovers(x, y)  → true when a working station reaches the tile
//   fireCover(b?)     → { r, stations: [{ id, x, y, w, h, cat }], runways: [{ id, share (0..1 of its tiles reached) }], all }
//                       (b: one station only, e.g. the one on the card, or a ghost { x, y, w, h } being placed)
function fireCoverStations(b) {
  if (b) return [b];
  return game.buildings.filter((o) => o.type === 'fire' && !o.build);
}
function fireReach(s, x, y) {
  const dx = Math.max(s.x - x, 0, x - (s.x + s.w - 1)), dy = Math.max(s.y - y, 0, y - (s.y + s.h - 1));
  return dx * dx + dy * dy <= FIRE_COVER * FIRE_COVER;
}
function fireCovers(x, y, b) { return fireCoverStations(b).some((s) => fireReach(s, x, y)); }
function fireCover(b) {
  const st = fireCoverStations(b);
  const runways = game.buildings.filter((o) => o.type === 'runway').map((rw) => {
    let n = 0, in_ = 0;
    eachTile(rw, (x, y) => { n++; if (st.some((s) => fireReach(s, x, y))) in_++; });
    return { id: rw.id, share: n ? Math.round(in_ / n * 100) / 100 : 0 };
  });
  return { r: FIRE_COVER, stations: st.map((s) => ({ id: s.id, x: s.x, y: s.y, w: s.w, h: s.h, cat: FIRE_CATEGORY_BASE + ((s.up && s.up.trucks) || 0) })),
    runways, all: runways.every((r) => r.share >= 1) };
}
// the fire category: the best station's (FIRE_CATEGORY_BASE + its extra trucks), 0 with none working
function fireCategory() {
  let c = 0;
  for (const b of game.buildings) if (b.type === 'fire' && !b.build) c = Math.max(c, FIRE_CATEGORY_BASE + ((b.up && b.up.trucks) || 0));
  return c;
}
