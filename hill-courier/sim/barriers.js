'use strict';

// Hill Courier — what bars the road until the machine has the right weight, length or part: the post barrier (a scale or a lock),
// the fence that only the jump spring hops over, and the bad air that puts out every engine that burns. Nothing here is luck or
// speed: a run-up does not help, a barrier stops every machine softly (like the cow) and lets it stand again. Works on `run`
// (sim/sim.js); the pieces 'gate', 'fence' and ['zone', 'gas'] are described in sim/track.js, the numbers are in constants.js.
//
// A gate thing: { type: 'gate', x, y, max | min: kg, len: m, room: m between the arms of a lock, and live: state 'shut' | 'ring' | 'open' | 'past',
//   up: 0..1 the front arm, rear: 0..1 the rear arm of a lock (1: up), bend: m the arm is pushed out, lamp 'wait' | 'come' | 'no' | 'go',
//   side: 1 | -1 the arm comes down to the right or, behind a machine that has passed, to the left: nobody stands across it,
//   on: the machine stands at it, kg: what the scale shows, bad: the cause it will fail with, no: s it has stood there without passing }
// A fence thing: { type: 'fence', x, y, h, lean: -1..1 how far it is pressed over, over: a machine is hopping over it, scared: s since it was touched }
// A beam thing: { type: 'beam', x, y, h, lean: -1..1, scared } it hangs h over the road; only the height of the machine as it stands counts (geometry.height)
// A grid thing: { type: 'grid', x, y, r, len, scared, stuck: 0..1 how deep the wheel sits } a cattle grid from x to x + len: a wheel smaller than r falls between its bars,
// a track does not
// A stumps thing: { type: 'stumps', x, y, h, len, over, scared } from x to x + len, between the wheels; what counts is the air under the belly (geometry.clearance)

const Barriers = {
  TYPES: ['gate', 'fence', 'beam', 'stumps', 'grid'],
  // called for a new run, after a return to a mailbox, and when the endless road has grown
  create(run) {
    run.bars = run.things.filter((q) => Barriers.TYPES.includes(q.type));
    for (const q of run.bars) if (q.state === undefined || !run.car) Barriers.reset(q);
    run.gas = 0;
    if (!run.hard) run.hard = run.track.endless ? [] : Barriers.stretches(run.track);
  },
  // the long places that ask for a part: a bog, slime or mirror ice, a sheet of thin ice, a deep river: [{ type, x, end }]
  stretches(track) {
    const out = [], r = track.road, D = BARRIER.hard;
    for (let i = 0; i < r.length - 1; i++) { const m = r[i][2], l = out[out.length - 1]; if (m !== 'bog' && m !== 'glaze') continue; if (l && l.type === m && r[i][0] - l.end < 0.01) l.end = r[i + 1][0]; else out.push({ type: m, x: r[i][0], end: r[i + 1][0] }); }
    for (const b of track.bridges) if (b.ice && b.limitKg) out.push({ type: 'ice', x: b.x0, end: b.x1 });
    for (const z of track.zones) if (z.type === 'water' && !out.some((q) => q.x < z.x1 && q.end > z.x0)) out.push({ type: 'water', x: z.x0, end: z.x1 });
    return out.filter((q) => q.end - q.x >= D).sort((a, b) => a.x - b.x);
  },
  // who got past one of them on its own wheels: said once in a run, for the small reward (render/onlookers.js). A return to a mailbox does not make it new
  solved(run) {
    if (run.over) return; const tail = Barriers.tail(run), far = (q) => tail > (q.end || q.x + (q.type === 'gate' ? 0 : q.len || 0)) + 0.35;
    for (const l of [run.bars, run.hard]) for (const q of l) if (!q.done && far(q) && (q.type !== 'gate' || q.state === 'past')) { q.done = true; if (tail < (q.end || q.x + (q.len || 0)) + 4) run.emit('barPassed', { kind: q.type, x: q.x, y: q.y }); }
  },
  // the tunnels that are too low for the tallest machine: [{ type: 'roof', x, x1, h }], for the signs (render/barriers.js, ui/garage.js). One with a beam before it that is no higher has its sign there
  roofs(track) {
    const out = []; if (track.endless) return out;
    for (const c of track.chains) { if (c.kind !== 'platform' || c.open || c.pts.length !== 7) continue; const x = c.pts[0][0], h = Math.round((c.pts[4][1] - Track.heightAt(track, (x + c.pts[2][0]) / 2)) * 100) / 100; if (h < BARRIER.lowRoof && !track.things.some((q) => q.type === 'beam' && q.h <= h && q.x < x)) out.push({ type: 'roof', x, x1: c.pts[2][0], h }); }
    return out;
  },
  reset(q) {
    if (q.type === 'gate') Object.assign(q, { state: 'shut', side: 1, up: 0, rear: q.len ? 1 : 0, bend: 0, lamp: 'wait', on: false, kg: 0, bad: null, no: 0, stand: 0, t: 0, knock: 0, hit: false, touch: -9 });
    else Object.assign(q, { state: 'up', lean: 0, over: false, scared: 9, side: 1, touch: -9, bad: null, stuck: 0, wheel: 0, sat: null });
  },

  // the ends of the machine in the world
  front(run) { const c = run.car; return Math.max(c.body.x1, c.wheels[0].x + c.wheels[0].r); },
  tail(run) { const c = run.car; return Math.min(c.body.x0, c.wheels[1].x - c.wheels[1].r); },
  weight(run) { let m = run.geometry.mass; for (const c of run.cargo) if (!c.lost) m += CARGO[c.kind].mass; return Math.round(m); },
  // what a barrier has against a machine: null or the cause. g: Build.geometry() or { size, height, clearance }
  refuses(run, q) { return Barriers.verdict(q, Barriers.weight(run), run.geometry); },
  verdict(q, kg, g) {
    if (q.type === 'roof') return g.height > q.h + Barriers.ROOF_GIVES ? 'tooTall' : null;      // it stands a little lower on its springs than on paper
    if (q.type === 'beam') return g.height > q.h + 0.005 ? 'tooTall' : null;
    if (q.type === 'stumps') return g.clearance < q.h - 0.005 ? 'tooLow' : null;
    if (q.type === 'grid') return !(g.wheels && g.wheels.length > 2) && Math.min(g.rF, g.rR) < q.r - 0.005 ? 'smallWheels' : null;
    return q.max && kg > q.max ? 'tooHeavy' : q.min && kg < q.min ? 'tooLight' : q.len && g.size > q.len + 0.005 ? 'tooLong' : q.reach && g.size < q.reach - 0.005 ? 'tooShort' : null;
  },

  // the barrier the machine stands or pushes at, or null
  at(run) { for (const q of run.bars) if (q.touch > run.t - 0.5) return q; return null; },
  // the fence, beam, stumps or grid that holds it: it may swing back for a moment before it pushes again
  // x: the farthest point it came to, when it has gone back for another run-up since
  holds(run, x) { for (const q of run.bars) if (q.type !== 'gate' && q.touch > (x === undefined ? run.t - 3 : 0) && Math.abs(q.x - (x === undefined ? run.car.body.x : x)) < 6 + (q.len || 0)) return q; return null; },

  // an arm that is still down holds the machine: the engine only leans on it
  rests(run) { return run.bars.some((q) => q.on && (q.state === 'shut' || q.state === 'ring')); },

  before(run) {
    const b = run.car.body;
    for (const q of run.bars) { if (q.x - b.x > 16 || b.x - q.x > 16 + (q.len && q.type !== 'gate' ? q.len : 0)) continue; Barriers[q.type](run, q); }
    if (run.gas > 0) Barriers.cough(run);
  },

  // what a road allows where no gate stands: { kg: of the thin ice or the weak bridge that every machine has to cross, roof: m of the lowest tunnel, roofX: where }, both
  // undefined where nothing limits. A fork over mud, a tunnel behind a lower beam and a roof no machine reaches do not count
  ROOF_GIVES: 0.05,                       // m: springs and round corners let a machine through that is so much higher
  limits(track) {
    const out = {}; if (track.endless) return out;
    for (const b of track.bridges) if (b.limitKg && b.limitKg < BARRIER.heaviest && (!b.soft || b.ice)) { const deep = !b.soft || track.zones.some((z) => z.type === 'water' && z.x1 > b.x0 && z.x0 < b.x1); if (deep && !(b.limitKg > out.kg)) { out.kg = b.limitKg; out.ice = !!b.ice; out.kgX = (b.x0 + b.x1) / 2; } }
    const beams = track.things.filter((q) => q.type === 'beam').map((q) => q.h), low = Math.min(BARRIER.tallest, ...beams);
    for (const c of track.chains) { if (c.kind !== 'platform' || c.way !== undefined) continue; const x0 = Math.min(...c.pts.map((p) => p[0])), x1 = Math.max(...c.pts.map((p) => p[0])), x = (x0 + x1) / 2, h = Math.min(...c.pts.map((p) => p[1])) - Track.heightAt(track, x); if (h > 0.5 && h + Barriers.ROOF_GIVES < low && !(h > out.roof)) { out.roof = Math.round(h * 100) / 100; out.roofX = x; } }
    return out;
  },
  // the two figures of a failure, as the card says them: { own, max, say: the words it gets in STORY.fails }; null when it had no limit
  words(run) {
    const num = (v) => (typeof I18N === 'undefined' ? v.toFixed(1) : I18N.num(v, 1)), ten = (v) => Math.round(v * 10) / 10, g = run.geometry;
    if (run.cause === 'bridge') { const b = run.bridges.find((q) => q.broken && q.limitKg && Math.abs(run.causeX - (q.def.x0 + q.def.x1) / 2) < (q.def.x1 - q.def.x0) / 2 + 6), kg = Barriers.weight(run); return b && kg > b.limitKg ? { own: kg, max: b.limitKg, say: b.ice ? 'thinIce' : 'weakBridge' } : null; }
    if (run.cause === 'roof') { const l = Barriers.limits(run.track); return l.roof && Math.abs(run.causeX - l.roofX) < 20 && g.height > l.roof ? { own: num(Math.max(l.roof + 0.1, ten(g.height))), max: num(l.roof), say: 'lowRoof' } : null; }
    const q = run.bars.find((k) => k.bad && k.bad === run.cause); if (!q) return null;
    if (q.type === 'beam') return { own: num(Math.max(q.h + 0.1, ten(g.height))), max: num(q.h) };
    if (q.type === 'stumps') return { own: Math.round(g.clearance * 100), max: Math.round(q.h * 100) };
    if (q.type === 'grid') return { own: Math.round(Math.min(g.rF, g.rR) * 200), max: Math.round(q.r * 200) };
    if (q.reach) return { own: num(Math.min(q.reach - 0.1, ten(g.size))), max: num(q.reach) };
    return q.len ? { own: num(Math.max(q.len + 0.1, Math.round(run.geometry.size * 10) / 10)), max: num(q.len) } : { own: q.kg, max: q.max || q.min };
  },
  // A soft stop: `deep` metres into it, dir: the way it pushes (-1: back to the left). Whatever the speed, it ends within `give` metres, and then the
  // arm puts the machine back slowly. The same push for every part of the machine and its load, so nothing tips over or falls out.
  stop(run, deep, dir, give) {
    const car = run.car, b = car.body, v = -b.vx * dir; let acc = deep * BARRIER.spring;
    if (v > 0) acc += Math.min(BARRIER.most, v * v / (2 * Math.max(0.06, give - deep))); else acc *= Math.max(0, 1 + v / BARRIER.back);
    acc *= dir;
    b.fx += acc * b.m; for (const w of car.wheels) w.fx += acc * w.m; for (const c of run.cargo) if (c.aboard && !c.lost) c.fx += acc * c.m;
    // and it holds the machine level: who keeps a pedal pressed against it would climb up on its own pull, and over its nose when it backs into an arm
    b.tq += b.I * Utils.clamp(-BARRIER.level * Utils.angle(b.a - Track.slopeAt(run.track, b.x, run.geometry.wheelbase / 2)) - BARRIER.levelCalm * b.w, -45, 45);
  },

  gate(run, q) {
    const car = run.car, b = car.body, dt = PHYS.dt, G = BARRIER, front = Barriers.front(run), tail = Barriers.tail(run), back = q.len ? q.x - q.room : -Infinity;
    const say = (name, data) => run.emit(name, Object.assign({ x: q.x, y: q.y }, data));
    const near = q.state !== 'past' && front > q.x - G.near && b.x < q.x + 1;
    q.on = near; q.kg = near ? Barriers.weight(run) : 0;
    if (near) q.touch = run.t;
    if (q.state === 'shut') {
      if (tail > q.x) { q.state = 'past'; q.side = -1; }                  // it came back to a mailbox behind this gate
      else if (near && Math.abs(b.vx) < G.slow && !run.over) {
        const bad = Barriers.refuses(run, q), inside = tail > back;
        q.bad = bad;
        if (q.reach && front < q.x - G.button) { q.lamp = 'come'; q.stand = q.no = 0; q.bad = null; }      // not on the front button yet
        else if (bad) {
          q.lamp = 'no'; q.stand = 0; if (!q.no) say('gateNo', { why: bad });
          q.no += dt;
          if (bad === 'tooLong') {                       // the rear arm knocks politely on its tail
            const was = q.knock; q.knock += dt; q.rear = 1 - 0.34 * Math.abs(Math.sin(q.knock * Math.PI / G.knockS));
            if (Math.floor(was / G.knockS + 0.5) !== Math.floor(q.knock / G.knockS + 0.5)) say('gateKnock');
          }
          if (q.no > G.noS) Sim.fail(run, bad);
        } else if (inside) {
          q.lamp = 'wait'; q.stand += dt; if (q.len) q.rear = Math.max(0, q.rear - dt / G.fallS);
          if (q.stand > G.standS && (!q.len || q.rear <= 0)) { q.state = 'ring'; q.t = 0; q.from = front; q.lamp = 'go'; say('gateBell'); }
        } else q.lamp = 'come';                          // it would fit, but its tail is still out
      } else if (!near) { q.stand = 0; q.no = 0; q.bad = null; q.lamp = 'wait'; if (q.len) q.rear = Math.min(1, q.rear + dt / G.riseS); }
    } else if (q.state === 'ring') { q.t += dt; if (q.t > G.ringS) q.state = 'open'; }
    else if (q.state === 'open') {
      q.up = Math.min(1, q.up + dt / G.riseS);
      if (tail > q.x + 0.35) { q.state = 'past'; q.side = -1; q.lamp = 'wait'; say('gateShut'); } else if (front < q.from - G.roll) { q.state = 'shut'; q.stand = 0; }      // no run-up through an open barrier: a hop back with the spring, or a start from farther away
    }
    if (q.state !== 'open') q.up = Math.max(0, q.up - dt / G.fallS);
    // the arms: who comes from the left leans on the front one, who has passed leans on it from the right, who is in the lock has the rear one behind
    let bend = 0;
    if (q.state === 'past') { const deep = q.x + G.pad - tail; if (deep > 0) { Barriers.stop(run, deep, 1, G.giveBack); bend = -deep; } }
    else if (q.up < 0.6 && b.x < q.x + G.give) { const deep = front - (q.x - G.pad); if (deep > 0) { Barriers.stop(run, deep, -1, G.give); bend = deep; if (!q.hit) { q.hit = true; say('gateHit', { speed: Math.abs(b.vx) }); } } }
    if (bend <= 0) q.hit = false;
    if (q.len && q.rear < 0.4 && q.state !== 'past' && tail > back - 0.5 && b.x > back) { const deep = back - tail; if (deep > 0) Barriers.stop(run, deep, 1, G.give); }
    q.bend += (bend - q.bend) * Math.min(1, dt * 30);
  },

  // a beam over the road: who is taller bumps against it with the part that is, softly; who is not never notices it
  beam(run, q) {
    const g = run.geometry, b = run.car.body, G = BARRIER; let lean = 0; q.scared += PHYS.dt;
    if (Barriers.verdict(q, 0, g)) {
      const over = (y) => y - g.road > q.h, X = (x) => b.x + (x - g.com.x) * b.c, x1 = X(over(g.hood.y + g.hood.h) ? g.x1 : g.head.x + g.head.r), x0 = X(over(g.bed.y + g.bed.wall) ? g.x0 : g.head.x - g.head.r);
      if (x1 < q.x - G.pad) q.side = 1; else if (Barriers.tail(run) > q.x + G.give) q.side = -1;      // it swings with who pushes it, and nobody gets under it
      const deep = q.side > 0 ? x1 - (q.x - G.pad) : q.x + G.pad - x0;
      if (deep > 0 && deep < g.size + 3) {
        if (q.scared > 1) run.emit('beamHit', { x: q.x, y: q.y + q.h, speed: Math.abs(b.vx) });
        q.scared = 0; q.touch = run.t; q.bad = 'tooTall'; Barriers.stop(run, deep, -q.side, G.give); lean = q.side * Math.min(1, deep / G.give);
      }
    }
    q.lean += Utils.clamp(lean - q.lean, -PHYS.dt * 9, PHYS.dt * 9);
  },

  // tree stumps between the wheels: a belly that is lower is stopped softly before the first one; who comes down on them from above sits on them
  stumps(run, q) {
    const car = run.car, b = car.body, G = BARRIER, c = run.geometry.clearance, end = q.x + q.len, touch = b.x1 > q.x - G.pad && b.x0 < end + G.pad; q.scared += PHYS.dt;
    if (!touch) { q.side = b.x < (q.x + end) / 2 ? 1 : -1; q.over = false; q.sat = null; }
    if (!touch || !Barriers.verdict(q, 0, run.geometry)) return;
    const room = Barriers.lift(run) + c - q.h, deep = q.side > 0 ? b.x1 - (q.x - G.pad) : end + G.pad - b.x0;
    if (!q.over && !car.grounded && room > 0 && Barriers.lift(run) > G.leap && q.scared > 0.6) q.over = true;      // a real jump, not a hop from the knock
    if (q.over && q.sat === null && room < -0.02 && (q.side > 0 ? end - b.x0 : b.x1 - q.x) > 0.6) q.sat = b.x;      // it came down in the middle of the row: there it sits
    if (q.over ? q.sat === null : deep <= 0) return;
    if (q.scared > 1) run.emit('stumpHit', { x: q.over ? b.x : q.side > 0 ? q.x : end, y: q.y + q.h, speed: Math.hypot(b.vx, b.vy) });
    q.scared = 0; q.touch = run.t; q.bad = 'tooLow';
    if (!q.over) { Barriers.stop(run, deep, -q.side, G.give); return; }
    const hold = Utils.clamp((q.sat - b.x) * G.sit * 0.5 - b.vx * G.sitCalm, -60, 60), push = (o, up) => { o.fy += up * o.m; o.fx += hold * o.m; }, up = room > 0 ? 0 : Math.min(G.most, Math.max(0, PHYS.g * run.gravity * 1.1 + G.sit * -room - G.sitCalm * b.vy));
    push(b, up); for (const w of car.wheels) push(w, 0); for (const k of run.cargo) if (k.aboard && !k.lost) push(k, up * 0.6);
  },

  // how many slots a grid has: about one and a half radii wide
  bars(q) { return Math.max(2, Math.round(q.len / (q.r * 1.5))); },
  // a cattle grid: the wheel that is too small drops between the bars and is held there; the others roll over it
  grid(run, q) {
    const car = run.car, G = BARRIER, end = q.x + q.len, slot = 1.5 * q.len / Barriers.bars(q) - 0.45; let stuck = 0;      // under full gas it comes to rest in the middle of the second slot
    q.scared += PHYS.dt;
    if (Barriers.verdict(q, 0, run.geometry)) {
      if (Barriers.front(run) < q.x) q.side = 1; else if (Barriers.tail(run) > end) q.side = -1;
      for (const w of car.wheels) {
        if (w.r >= q.r - 0.005 || w.y - w.r > q.y + 0.5) continue;
        const deep = q.side > 0 ? w.x - q.x - slot : end - slot - w.x; if (deep < 0 || w.x < q.x - 0.3 || w.x > end + 0.3) continue;
        if (q.scared > 1) run.emit('gridHit', { x: w.x, y: q.y, speed: Math.abs(car.body.vx) });
        q.scared = 0; q.touch = run.t; q.bad = 'smallWheels'; q.wheel = w.x; stuck = 1; Barriers.stop(run, deep, -q.side, G.give); break;
      }
    }
    q.stuck += Utils.clamp(stuck - (q.stuck || 0), -PHYS.dt * 4, PHYS.dt * 8);
  },

  // the lowest point of the wheels over the road
  lift(run) { let low = Infinity; for (const w of run.car.wheels) low = Math.min(low, w.y - w.r - Track.heightAt(run.track, w.x)); return low; },
  // the next fence ahead within d metres of the front, or null
  fenceAhead(run, d) { const f = Barriers.front(run), x = run.car.body.x; for (const q of run.bars) if (q.type === 'fence' && q.x > x && q.x - f < d) return q; return null; },

  // the spring carries the machine over a fence just now: it stays level by itself, whatever the pedals say
  hopping(run) { const t = run.gadget && run.gadget.type === 'spring' && run.gadget.hopT; return t !== undefined && t !== false && run.t - t < 2 && run.bars.some((q) => q.type === 'fence' && Math.abs(q.x - run.car.body.x) < run.geometry.size + 3); },

  fence(run, q) {
    const car = run.car, b = car.body, dt = PHYS.dt, G = BARRIER, front = Barriers.front(run), tail = Barriers.tail(run), touch = front > q.x - G.pad && tail < q.x + G.pad;
    if (!touch) { q.side = b.x < q.x ? 1 : -1; q.over = false; }
    q.scared += dt;
    const deep = q.side > 0 ? front - (q.x - G.pad) : q.x + G.pad - tail, lift = Barriers.lift(run);
    if (touch && !q.over && !car.grounded && lift > q.h * G.hopShare) { q.over = true; q.scared = 0; run.emit('fenceHop', { x: q.x, y: q.y }); }
    let lean = 0;
    if (q.over) lean = q.side;
    else if (deep > 0 && tail < q.x + 2) {
      if (q.scared > 1) run.emit('fenceHit', { x: q.x, y: q.y, speed: Math.abs(b.vx) });
      q.scared = 0; q.touch = run.t; Barriers.stop(run, deep, -q.side, G.give); lean = q.side * Math.min(0.75, deep / G.give);
    }
    // the spring throws the machine up; over a fence it also carries it on: up first, then forward
    const t = run.t - (run.gadget.hopT === undefined ? -9 : run.gadget.hopT);
    if (run.build.gadget === 'spring' && t < G.hopS && !car.grounded && q.side * (q.x - b.x) > -run.geometry.size && (q.side > 0 ? q.x - front : tail - q.x) < G.hopFrom && lift > q.h * G.hopShare && b.vx * q.side < G.hopV) {
      const acc = G.hopAcc * q.side; b.fx += acc * b.m; for (const w of car.wheels) w.fx += acc * w.m; for (const c of run.cargo) if (c.aboard && !c.lost) c.fx += acc * c.m;
    }
    q.lean += Utils.clamp(lean - q.lean, -dt * 9, dt * 9);
  },

  // bad air: who burns fuel coughs, loses the pull within a second and is out after two; a battery does not breathe. run.gas: s without air
  breathe(run, inside) {
    if (!run.enginePart.fuel) { run.gas = 0; return; }
    const was = run.gas, G = BARRIER;
    run.gas = inside ? was + PHYS.dt : Math.max(0, was - PHYS.dt * G.airBack);
    if (!inside) return;
    for (const t of G.coughs) if (was < t && run.gas >= t) run.emit('cough', { x: run.car.body.x, y: run.car.body.y, n: t });
    if (run.gas >= G.airS) Sim.fail(run, 'noAir');
  },
  // the share of the pull that is left
  air(run) { return Utils.clamp(1 - run.gas / BARRIER.airPull, 0, 1); },
  // the machine shakes with each cough
  cough(run) { if (run.over || !run.car.grounded) return; for (const t of BARRIER.coughs) { const d = run.gas - t; if (d >= 0 && d < PHYS.dt * 1.5) run.car.body.vy += 0.5; } },
};
