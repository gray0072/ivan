'use strict';

// Sky Hub — building in nights (SPEC.md › Время: "Готово через 3 ночи"). A building placed with nights > 0 carries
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
    GameEvents.emit('completed', { b, kind: kind || 'new' });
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
function terminalCapacity(b) {
  if (!b.build) return TERMINALS[b.kind][b.size].paxHour;
  if (b.build.from !== undefined) return TERMINALS[b.kind][b.build.from].paxHour * 0.5;
  return 0;
}
// the fire category: the best station's (FIRE_CATEGORY_BASE + its extra trucks), 0 with none working
function fireCategory() {
  let c = 0;
  for (const b of game.buildings) if (b.type === 'fire' && !b.build) c = Math.max(c, FIRE_CATEGORY_BASE + ((b.up && b.up.trucks) || 0));
  return c;
}
