#!/usr/bin/env node
'use strict';

// Hill Courier — how many tries does a person need? A hand like a child's drives every delivery with the usual machine (or the one
// given): it looks four or five times a second, reacts a quarter of a second late, starts with "gas all the time" and learns from
// its failures: after a somersault it lets go of the gas in the air, after a lost melon it drives slower, after a hill that was
// too steep it holds the gas longer. It goes on from the mailbox, as in the game. The bot of balance.js is a good driver and
// says what a shape can do; this one says how the road feels at the first meeting.
//
// Usage: node hill-courier/tools/child-check.js [children, default 12] [--diff easy|medium|hard] [--build '{"length":3}'] [--only valley-3,forest-6] [--max 15] [--know '{"calm":2,"top":9}']
// Prints for each delivery: tries until delivered (median, worst), who gave up after --max tries, the causes and the places, the
// stars of the delivered run. The children learn from road to road; --know: what they know before the first one (see child()). A road is unfair for a beginner when the median is over about 6 tries or many give up.

const L = require('./lib.js'), G = L.load(), args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const diff = opt('--diff', 'easy'), only = opt('--only', null), know = JSON.parse(opt('--know', '{}')), MAX = +opt('--max', 15), build = Object.assign(G.Build.default(), JSON.parse(opt('--build', '{}')));
const N = +args[0] || 12, rnd = G.Utils.rng(5);

// what a child has learned so far
const child = () => ({ calm: 0, top: 99, nose: 0.75, ...know });
function hand(k) {
  let next = 0, now = [0, 0]; const q = [];
  return (r) => {
    const b = r.car.body;
    if (r.t >= next) {
      next = r.t + 0.18 + rnd() * 0.09;
      let gas = 1, brake = 0; const v = r.speed, air = r.car.air || 0, bend = G.Track.slopeAt(r.track, b.x + 3 + v * 0.5) - G.Track.slopeAt(r.track, b.x + 1);
      if (k.calm > 0 && air > 0.1) { gas = b.a < -0.35 ? 1 : 0; if (k.calm > 1 && b.a > 0.35) brake = 1; }             // the pedals turn the machine in the air
      else { const w = r.car.wheels, both = w[0].contact && w[w.length - 1].contact, lift = both ? 0 : b.a - G.Track.slopeAt(r.track, b.x, 1); if (lift > k.nose || (lift > k.nose * 0.6 && b.w > 0.6)) gas = 0; }       // the nose rises from the road: off the gas
      if (v > k.top || (k.top < 13 && bend < -0.25 && v > k.top * 0.75)) gas = 0;
      if (v > k.top + 3) brake = 1;
      q.push([r.t + 0.2 + rnd() * 0.15, [gas, brake]]);
    }
    while (q.length && q[0][0] <= r.t) now = q.shift()[1];
    return { gas: now[0], brake: now[1], horn: r.t % 5 < 0.2 && r.t > 5 };
  };
}
function learn(k, cause) {
  if (cause === 'tipBack' || cause === 'tipFront') { k.calm = Math.min(2, k.calm + (rnd() < 0.6 ? 1 : 0)); if (rnd() < 0.5) k.nose = Math.max(0.35, k.nose - 0.12); if (k.calm > 1 && rnd() < 0.5) k.top = Math.max(7, Math.min(13, k.top) - 1); }
  else if (cause === 'cargo') k.top = Math.max(6.5, Math.min(13, k.top) - 1.5);
  else if (cause === 'jump' || cause === 'fell' || cause === 'weak' || cause === 'grip' || cause === 'event' || cause === 'energy' || !cause) { k.top = Math.min(99, k.top + 4); k.nose = Math.min(0.9, k.nose + 0.1); }
}

const med = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1];
console.log(`child-check: ${N} children, ${diff}, ${L.name(build)}`);
const kids = Array.from({ length: N }, child);
for (const d of G.Track.all()) {
  if (only && !only.split(',').includes(d.id)) continue;
  const track = G.Track.compile(d, 1), tries = [], why = {}, stars = [0, 0, 0]; let gone = 0, sec = 0;
  for (const k of kids) {
    const r = G.Sim.create({ track, build, cargo: d.cargo, difficulty: diff, quiet: true, seed: 1 }); let n = 1;
    for (;;) {
      const drive = hand(k), t0 = r.t; while (!r.over && r.t - t0 < 120) G.Sim.step(r, drive(r));
      sec += r.t - t0;
      if (r.over === 'delivered') { tries.push(n); G.Sim.result(r).stars.forEach((s, i) => { if (s) stars[i]++; }); break; }
      const c = (r.cause || 'slow') + '@' + Math.round(r.causeX / 10) * 10; why[c] = (why[c] || 0) + 1; learn(k, r.cause);
      if (n++ >= MAX) { gone++; tries.push(MAX + 1); break; }
      if (G.DIFF[diff].noMailbox) r.mailbox = -1, r.saved = null;
      G.Sim.respawn(r);
    }
  }
  console.log(`  ${d.id.padEnd(10)} tries ${String(med(tries)).padStart(2)} (worst ${Math.max(...tries)}), gave up ${gone}, ${(sec / N).toFixed(0)} s of driving, stars ${stars.join('/')}   ` +
    Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => c + ' ×' + n).join(', '));
}
