'use strict';

// School Defence — which lane breaks first? For every open lane: how many seconds until its first zombie is through the
// door, if nobody were knocked out any more: its way, the posts and the barricade in front of it and the fists behind it.
// Only a guess for the picture (render/marks.js shows the worst one at its door); the rules know nothing of it.
//
//   Danger.worst()      the lane with the least time, or null while no lane has less than SOON
//   Danger.urgent()     … and has it less than NOW?        Danger.left(lane)   the seconds, 99: nobody comes

const Danger = (() => {
  const SOON = 28, NOW = 11;            // s
  const EVERY = 0.4, KEEP = 3;          // s between two looks; the mark goes to another lane only when that one is worse by so many s
  const FISTS = 5, NEAR = 1.4;          // so many at most bang at one thing: those within so many cells of the first one
  const PACE = 0.3;                     // cells a second: a runner counts as no faster, one of them is a stone, a crowd at a wall is not
  let at = -9, lane = null, times = [];

  const def = (z) => z.def || ZOMBIES[z.kind];
  function left(l) {
    const list = S.zombies.filter((z) => !zombieOut(z) && !z.flight && inLane(z, l) && z.x < COLS).sort((a, b) => a.x - b.x), first = list[0], b = S.barricades[l];
    if (!first) return 99;
    let bang = 0;
    for (const z of list.slice(0, FISTS)) if (z.x - first.x < NEAR) bang += def(z).bang;
    const flies = first.flags.balloon, held = first.stunUntil > S.time ? first.stunUntil - S.time : 0;
    let wall = b.broken ? 0 : b.hp;
    if (!flies) for (const p of S.posts) if (p.lane === l && !POSTS[p.kind].floor && p.col + 0.5 < first.x && !(def(first).dodges && !POSTS[p.kind].wall)) wall += p.hp;
    return held + Math.max(0, first.x - BARRICADE_X) / Util.clamp(first.speed || def(first).speed, 0.05, PACE) + wall / Math.max(1, bang);
  }
  function look() {
    if (S.time - at < EVERY && S.time >= at) return;
    at = S.time;
    times = S.barricades.map((b, l) => (S.lanes.includes(l) ? left(l) : 99));
    if (S.result || S.curing || S.phase === 'ready') { lane = null; return; }
    let best = 0;
    for (let l = 1; l < LANES; l++) if (times[l] < times[best]) best = l;
    if (times[best] > SOON) lane = null; else if (lane === null || times[lane] > times[best] + KEEP) lane = best;
  }
  GameEvents.on('dayStart', () => { at = -9; lane = null; });
  return { worst() { look(); return lane; }, urgent() { look(); return lane !== null && times[lane] < NOW; }, left };
})();
