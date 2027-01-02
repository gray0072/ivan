#!/usr/bin/env node
'use strict';

// Hill Courier — how many tries does a person need who has understood what the road asks for? A hand like a child's drives every delivery:
// it looks four or five times a second, reacts a quarter of a second late, holds the gas all the time at first and learns from its failures
// (after a somersault it lets go of the gas in the air, after a lost melon it drives slower, after a hill that was too steep it holds the gas
// longer). Its second thumb is for the gadget: it comes late, sometimes twice, and sometimes it is forgotten. It goes on from the mailbox, as in
// the game. The bot of balance.js is a good driver and says what a machine can do; this one says how the road feels at the first meeting.
//
// Since round 5 a road asks for something (`needs` in data/tracks/), so the children do not come with the usual machine any more. They have read the
// sign: a third of them takes the usual machine, a third a long low one with the best engine, a third a quick one on big wheels, each with what this road
// asks for (L.sensible), and the upgrades a child has bought by then (L.upgradesAt). Who has failed four times at the same place listens to Greta, goes back to
// the garage and comes with the next of the three. Every road starts with the same children, a bit wiser from region to
// region (child()): so a changed road changes only its own figures. Does the screen SAY what the road asks for? That only a person can tell.
//
// Usage: node hill-courier/tools/child-check.js [children, default 12] [--diff easy|medium|hard|all, default easy] [--only valley-3,snow] [--kind 0|1|2] [--build '{"length":3}'] [--max 12] [--jobs 1] [--fresh]
//   --kind    all children with the same one of the three machines; --build: with this one, whatever the road asks for
// Prints for each delivery: tries until it is delivered (median, mean, worst), the median of those who began with each of the three machines, who arrives within --max tries, the
// stars of the last run, where and why they fail. Results are kept in the temp folder as in gate-check.js. Exit code 1 when a goal is missed:
//   Easy: at most 3 tries in the median, at least 90 % arrive within 12. Medium: 4 and 80 %. Hard: at least 40 % (a crash there is a new start).
//   No road is more than twice as hard (the mean of tries) as the harder one of its neighbours, except the events: nobody should meet a cliff by surprise.

const { Worker, isMainThread, parentPort } = require('worker_threads');
const L = require('./lib.js');

// what a child has learned before delivery n: to calm down in the air, and how early the foot comes off the gas when the nose rises
const child = (n, i) => ({ calm: n < 3 ? 0 : n < 11 ? 1 : 1 + i % 2, top: 99, nose: n < 11 ? 0.75 : 0.6 });
function hand(G, k, rnd) {
  let next = 0, now = [0, 0], still = 0, swap = 0; const q = [], thumb = { at: null, until: 0, again: 0, asleep: 0 };
  // does it look like a moment for the gadget? Only what a child sees
  const wants = (r) => {
    const t = r.build.gadget, x = r.car.body.x, front = G.Barriers.front(r), mat = G.Track.matAt(r.track, x, r.car.body.y);
    if (t === 'winch') return !r.gadget.rope && (still > 0.7 || r.track.things.some((h) => h.type === 'hook' && h.x > front + 2.5 && h.x < front + 14 && G.Track.heightAt(r.track, h.x) > G.Track.heightAt(r.track, front) + 1.5));
    if (t === 'spring') return r.gadget.ready >= 1 && (still > 0.7 || r.bars.some((f) => (f.type === 'fence' || f.type === 'stumps') && f.x > x && f.x - front < 1.6 && r.speed < 3));
    if (t === 'booster') return r.gadget.fuel > 0 && (/ice|glaze/.test(mat) && r.car.grounded || still > 0.7 || r.event && r.event.state === 'on' && x - r.event.x < 9 || r.track.zones.some((z) => z.type === 'pit' && z.x1 - z.x0 > 30 && x > z.x0 - 14 && x < z.x1 - 20));      // and at a hole as wide as a football field
    return false;
  };
  const press = (r) => {
    const t = r.build.gadget; if (!t || t === 'wing' || t === 'magnet' || t === 'floats') return false;
    if (r.t < thumb.until) return true;
    if (thumb.again && r.t > thumb.again) { thumb.again = 0; thumb.until = r.t + 0.15; return true; }                    // once more, to be sure
    if (!wants(r)) { thumb.at = null; return false; }
    if (r.t < thumb.asleep) return false;
    if (thumb.at === null) { thumb.at = r.t + 0.25 + rnd() * 0.6; if (rnd() < 0.15) thumb.asleep = r.t + 2; return false; }      // forgotten: it comes two seconds later
    if (r.t < thumb.at) return false;
    thumb.at = null; thumb.until = r.t + (t === 'booster' ? 1.2 + rnd() * 1.6 : 0.15); if (t !== 'booster' && rnd() < 0.15) thumb.again = r.t + 0.6; if (t === 'winch') thumb.asleep = r.t + 1.5;
    return true;
  };
  return (r) => {
    const b = r.car.body, T = r.track;
    if (r.t >= next) {
      next = r.t + 0.18 + rnd() * 0.09;
      let gas = 1, brake = 0; const v = r.speed, air = r.car.air || 0, bend = G.Track.slopeAt(T, b.x + 3 + v * 0.5) - G.Track.slopeAt(T, b.x + 1);
      const swims = r.build.gadget === 'floats' && T.zones.some((z) => z.type === 'water' && b.x > z.x0 && b.x < z.x1 && b.y0 < z.y1);      // the game says that the wheels are the paddles
      if (swims) gas = 1;
      else if (k.calm > 0 && air > 0.1) { gas = b.a < -0.35 ? 1 : 0; if (k.calm > 1 && b.a > 0.35) brake = 1; }             // the pedals turn the machine in the air
      else { const w = r.car.wheels, both = w[0].contact && w[w.length - 1].contact, lift = both ? 0 : b.a - G.Track.slopeAt(T, b.x, 1); if (lift > k.nose || (lift > k.nose * 0.6 && b.w > 0.6)) gas = 0; }       // the nose rises from the road: off the gas
      const leap = T.zones.some((z) => z.type === 'pit' && z.x0 > b.x && z.x0 < b.x + 45);                                  // the sign says it: before a gap everybody goes flat out
      if (!swims && !leap && (v > k.top || (k.top < 13 && bend < -0.25 && v > k.top * 0.75))) gas = 0;
      if (v > k.top + 3 && !leap) brake = 1;
      // a second pair of wheels: it stops at the mailbox when the road after it looks like the other pair
      const box = r.build.spare && r.things.find((m) => m.type === 'mailbox' && m.x > b.x - 5 && m.x < b.x + 11);
      if (box && swap !== box.x) { const nextBox = r.things.find((m) => m.type === 'mailbox' && m.x > box.x + 1), to = nextBox ? nextBox.x : T.finishX; if (G.Bot.suits(r, r.build.spare, box.x, to) < G.Bot.suits(r, r.build.gear, box.x, to) * 0.9) { gas = b.x < box.x + 0.3 && v < 1.5 ? 1 : 0; brake = v > (b.x < box.x ? 4 : 0.7) ? 1 : 0; if (b.x > box.x + 0.3 && Math.abs(v) < 0.7) { swap = box.x; r.wantSwap = true; } } else swap = box.x; }
      q.push([r.t + 0.2 + rnd() * 0.15, [gas, brake]]);
    }
    while (q.length && q[0][0] <= r.t) now = q.shift()[1];
    still = Math.abs(r.speed) < 0.6 ? still + G.PHYS.dt : 0;
    return { gas: now[0], brake: now[1], horn: r.t % 5 < 0.2 && r.t > 5 && !r.kinds.includes('bear'), gadget: press(r) };
  };
}
function learn(k, cause, rnd) {
  if (cause === 'tipBack' || cause === 'tipFront') { k.calm = Math.min(2, k.calm + (rnd() < 0.6 ? 1 : 0)); if (rnd() < 0.5) k.nose = Math.max(0.35, k.nose - 0.12); if (k.calm > 1 && rnd() < 0.5) k.top = Math.max(7, Math.min(13, k.top) - 1); }
  else if (cause === 'cargo') k.top = Math.max(6.5, Math.min(13, k.top) - 1.5);
  else { k.top = Math.min(99, k.top + 4); k.nose = Math.min(0.9, k.nose + 0.1); }                                                    // too slow, too short, too weak: more gas
}
// one child at one delivery: { tries, pass, sec, stars, why: ['cause@x', …] }
function play(G, { d, track, builds, diff, i, max }) {
  const rnd = G.Utils.rng(1000 * d.n + i + 1), k = child(d.n, i), start = (build) => G.Sim.create({ track, build, cargo: d.cargo, difficulty: diff, upgrades: L.upgradesAt(d.n), quiet: true, seed: 1 }), why = []; let sec = 0, r = start(builds[0]), kind = 0, at = {};
  for (let n = 1; ; n++) {
    const drive = hand(G, k, rnd), t0 = r.t; let far = r.car.body.x, farT = r.t;
    while (!r.over && r.t - t0 < 150 && r.t - farT < 20) { G.Sim.step(r, drive(r)); if (r.wantSwap) { r.wantSwap = false; G.Sim.swapGear(r); } if (r.car.body.x > far + 0.5) { far = r.car.body.x; farT = r.t; } }
    sec += r.t - t0;
    if (r.over === 'delivered') return { tries: n, pass: true, sec, stars: r.stars, why, kind };
    if (!r.over) { r.over = 'failed'; r.cause = 'slow'; r.causeX = r.car.body.x; }
    why.push(r.cause + '@' + Math.round(r.causeX / 10) * 10); learn(k, r.cause, rnd);
    const place = Math.round(r.causeX / 15); at[place] = (at[place] || 0) + 1;
    if (n >= max) return { tries: max + 1, pass: false, sec, stars: [false, false, false], why, kind };
    if (at[place] >= 4 && kind + 1 < builds.length) { r = start(builds[++kind]); at = {}; continue; }                       // another machine, from the start of the road
    if (G.DIFF[diff].noMailbox) { r.mailbox = -1; r.saved = null; }
    G.Sim.respawn(r);
  }
}

if (!isMainThread) {
  const G = L.load(), tracks = {};
  parentPort.on('message', (j) => { const d = G.Track.find(j.id), track = tracks[j.id] || (tracks[j.id] = G.Track.compile(d, 1)); parentPort.postMessage(Object.assign({ k: j.k }, play(G, Object.assign({ d, track }, j)))); });
  return;
}

const args = process.argv.slice(2), G = L.load(), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const fresh = args.includes('--fresh') && !!args.splice(args.indexOf('--fresh'), 1), diffs = opt('--diff', 'easy'), only = opt('--only', null), MAX = +opt('--max', 12), JOBS = Math.min(3, +opt('--jobs', 1)), kind = opt('--kind', null), own = opt('--build', null), N = +args[0] || 12;
const list = G.Track.all().filter((d) => !only || only.split(',').some((k) => d.id === k || d.region === k)), memo = L.store('kids', [child, hand, learn, play].join(), fresh);
const med = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1], mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, pc = (v) => Math.round(v * 100) + ' %';

(async () => {
  let bad = 0; const goal = (ok, text) => { if (!ok) { bad++; console.log('FAIL: ' + text); } return ok; };
  const machines = new Map(list.map((d) => [d.id, own ? [Object.assign(G.Build.default(), JSON.parse(own))] : L.sensible(G, d, 3)]));
  const jobs = [], keyOf = (j) => [j.diff, j.max, j.i, JSON.stringify(j.builds)].join(' '), ask = [];
  for (const diff of diffs === 'all' ? ['easy', 'medium', 'hard'] : [diffs]) for (const d of list) for (let i = 0; i < N; i++) { const l = machines.get(d.id), m = (kind === null ? i : +kind) % l.length, j = { id: d.id, d, diff, i, m, max: MAX, builds: [...l.slice(m), ...l.slice(0, m)] }; if (own || kind !== null) j.builds.length = 1; ask.push(j); if (!memo.of(d)[keyOf(j)]) jobs.push(j); }
  if (jobs.length) await new Promise((done, fail) => {
    let next = 0, left = jobs.length; const open = {}; for (const j of jobs) open[j.id] = (open[j.id] || 0) + 1;
    for (let w = 0; w < Math.min(JOBS, jobs.length); w++) {
      const worker = new Worker(__filename), give = () => { if (next >= jobs.length) { worker.terminate(); return; } const { d, m, ...j } = jobs[next]; worker.postMessage(Object.assign(j, { k: next++ })); };
      worker.on('error', fail); worker.on('message', (r) => { const j = jobs[r.k]; delete r.k; memo.of(j.d)[keyOf(j)] = r; if (!--open[j.id]) memo.save(j.d); if (!--left) { worker.terminate(); done(); } else give(); }); give();
    }
  });
  for (const diff of diffs === 'all' ? ['easy', 'medium', 'hard'] : [diffs]) {
    const most = { easy: 3, medium: 4 }[diff], arrive = { easy: 0.9, medium: 0.8, hard: 0.4 }[diff], rows = [];
    console.log(`child-check: ${N} children, ${diff}, at most ${MAX} tries${own ? ', ' + L.name(machines.get(list[0].id)[0]) : ''}`);
    for (const d of list) {
      const res = ask.filter((j) => j.d === d && j.diff === diff).map((j) => Object.assign({ m: j.m }, memo.of(d)[keyOf(j)])), tries = res.map((r) => r.tries), why = {}, row = { d, med: med(tries), mean: mean(tries), pass: res.filter((r) => r.pass).length / res.length };
      res.forEach((r) => r.why.forEach((c) => { why[c] = (why[c] || 0) + 1; })); rows.push(row);
      console.log(`  ${d.id.padEnd(10)} tries ${String(row.med).padStart(2)} (mean ${row.mean.toFixed(1)}, worst ${Math.max(...tries)}; usual, long, quick: ${machines.get(d.id).map((b, m) => { const l = res.filter((r) => r.m === m); return l.length ? med(l.map((r) => r.tries)) : '-'; }).join(' ')}), arrive ${pc(row.pass)}, ${mean(res.map((r) => r.sec)).toFixed(0)} s, stars ${[0, 1, 2].map((i) => res.filter((r) => r.stars[i]).length).join('/')}   ` +
        Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => c + ' ×' + n).join(', '));
    }
    if (own) continue;
    for (const r of rows) {
      if (most) goal(r.med <= most, `${r.d.id}, ${diff}: ${r.med} tries in the median (at most ${most})`);
      goal(r.pass >= arrive, `${r.d.id}, ${diff}: ${pc(r.pass)} arrive within ${MAX} tries (at least ${pc(arrive)})`);
    }
    if (diff !== 'hard') for (const r of rows) { const by = rows.filter((q) => Math.abs(q.d.n - r.d.n) === 1).map((q) => q.mean); if (by.length === 2 && !r.d.event) goal(r.mean <= 2 * Math.max(1.5, ...by), `${r.d.id}, ${diff}: ${r.mean.toFixed(1)} tries in the mean, its neighbours ${by.map((v) => v.toFixed(1)).join(' and ')} (at most twice)`); }
  }
  console.log(bad ? `child-check: ${bad} goals missed` : 'child-check: OK');
  process.exit(bad ? 1 : 0);
})();
