'use strict';

// Hill Courier — what bars the road until the machine has the right weight, length or part: the post barrier (a scale or a lock),
// the fence that only the jump spring hops over, and the bad air that puts out every engine that burns. Nothing here is luck or
// speed: a run-up does not help, a barrier stops every machine softly (like the cow) and lets it stand again. Works on `run`
// (sim/sim.js); the pieces 'gate', 'fence' and ['zone', 'gas'] are described in sim/track.js, the numbers are in constants.js.
//
// A gate thing: { type: 'gate', x, y, max | min: kg, len: m, room: m between the arms of a lock, and live: state 'shut' | 'ring' | 'open' | 'past',
//   up: 0..1 the front arm, rear: 0..1 the rear arm of a lock (1: up), bend: m the arm is pushed out, lamp 'wait' | 'come' | 'no' | 'go',
//   on: the machine stands at it, kg: what the scale shows, bad: the cause it will fail with, no: s it has stood there without passing }
// A fence thing: { type: 'fence', x, y, h, lean: -1..1 how far it is pressed over, over: a machine is hopping over it, scared: s since it was touched }

const Barriers = {
  // called for a new run, after a return to a mailbox, and when the endless road has grown
  create(run) {
    run.bars = run.things.filter((q) => q.type === 'gate' || q.type === 'fence');
    for (const q of run.bars) if (q.state === undefined || !run.car) Barriers.reset(q);
    run.gas = 0;
  },
  reset(q) {
    if (q.type === 'gate') Object.assign(q, { state: 'shut', up: 0, rear: q.len ? 1 : 0, bend: 0, lamp: 'wait', on: false, kg: 0, bad: null, no: 0, stand: 0, t: 0, knock: 0, hit: false, touch: -9 });
    else Object.assign(q, { state: 'up', lean: 0, over: false, scared: 9, side: 1, touch: -9 });
  },

  // the ends of the machine in the world
  front(run) { const c = run.car; return Math.max(c.body.x1, c.wheels[0].x + c.wheels[0].r); },
  tail(run) { const c = run.car; return Math.min(c.body.x0, c.wheels[1].x - c.wheels[1].r); },
  weight(run) { let m = run.geometry.mass; for (const c of run.cargo) if (!c.lost) m += CARGO[c.kind].mass; return Math.round(m); },
  // what a gate has against a machine: null or the cause
  refuses(run, q) { return Barriers.verdict(q, Barriers.weight(run), run.geometry.size); },
  verdict(q, kg, size) { return q.max && kg > q.max ? 'tooHeavy' : q.min && kg < q.min ? 'tooLight' : q.len && size > q.len + 0.005 ? 'tooLong' : null; },

  // the barrier the machine stands or pushes at, or null
  at(run) { for (const q of run.bars) if (q.touch > run.t - 0.5) return q; return null; },

  before(run) {
    const b = run.car.body;
    for (const q of run.bars) { if (Math.abs(q.x - b.x) > 16) continue; if (q.type === 'gate') Barriers.gate(run, q); else Barriers.fence(run, q); }
    if (run.gas > 0) Barriers.cough(run);
  },

  // the two figures of a failure at a gate, as the card says them: { own, max }; null when it was no gate
  words(run) {
    const q = run.bars.find((g) => g.bad && g.bad === run.cause); if (!q) return null;
    const num = (v) => (typeof I18N === 'undefined' ? v.toFixed(1) : I18N.num(v, 1));
    return q.len ? { own: num(Math.max(q.len + 0.1, Math.round(run.geometry.size * 10) / 10)), max: num(q.len) } : { own: q.kg, max: q.max || q.min };
  },
  // A soft stop: `deep` metres into it, dir: the way it pushes (-1: back to the left). Whatever the speed, it ends within `give` metres, and then the
  // arm puts the machine back slowly. The same push for every part of the machine and its load, so nothing tips over or falls out.
  stop(run, deep, dir, give) {
    const car = run.car, b = car.body, v = -b.vx * dir; let acc = deep * BARRIER.spring;
    if (v > 0) acc += Math.min(BARRIER.most, v * v / (2 * Math.max(0.06, give - deep))); else acc *= Math.max(0, 1 + v / BARRIER.back);
    acc *= dir;
    b.fx += acc * b.m; for (const w of car.wheels) w.fx += acc * w.m; for (const c of run.cargo) if (c.aboard && !c.lost) c.fx += acc * c.m;
  },

  gate(run, q) {
    const car = run.car, b = car.body, dt = PHYS.dt, G = BARRIER, front = Barriers.front(run), tail = Barriers.tail(run), back = q.len ? q.x - q.room : -Infinity;
    const say = (name, data) => run.emit(name, Object.assign({ x: q.x, y: q.y }, data));
    const near = q.state !== 'past' && front > q.x - G.near && b.x < q.x + 1;
    q.on = near; q.kg = near ? Barriers.weight(run) : 0;
    if (near) q.touch = run.t;
    if (q.state === 'shut') {
      if (tail > q.x) q.state = 'past';                  // it came back to a mailbox behind this gate
      else if (near && Math.abs(b.vx) < G.slow && !run.over) {
        const bad = Barriers.refuses(run, q), inside = tail > back;
        q.bad = bad;
        if (bad) {
          q.lamp = 'no'; q.stand = 0; if (!q.no) say('gateNo', { why: bad });
          q.no += dt;
          if (bad === 'tooLong') {                       // the rear arm knocks politely on its tail
            const was = q.knock; q.knock += dt; q.rear = 1 - 0.34 * Math.abs(Math.sin(q.knock * Math.PI / G.knockS));
            if (Math.floor(was / G.knockS + 0.5) !== Math.floor(q.knock / G.knockS + 0.5)) say('gateKnock');
          }
          if (q.no > G.noS) Sim.fail(run, bad);
        } else if (inside) {
          q.lamp = 'wait'; q.stand += dt; if (q.len) q.rear = Math.max(0, q.rear - dt / G.fallS);
          if (q.stand > G.standS && (!q.len || q.rear <= 0)) { q.state = 'ring'; q.t = 0; q.lamp = 'go'; say('gateBell'); }
        } else q.lamp = 'come';                          // it would fit, but its tail is still out
      } else if (!near) { q.stand = 0; q.no = 0; q.bad = null; q.lamp = 'wait'; if (q.len) q.rear = Math.min(1, q.rear + dt / G.riseS); }
    } else if (q.state === 'ring') { q.t += dt; if (q.t > G.ringS) q.state = 'open'; }
    else if (q.state === 'open') {
      q.up = Math.min(1, q.up + dt / G.riseS);
      if (tail > q.x + 0.35) { q.state = 'past'; q.lamp = 'wait'; say('gateShut'); } else if (front < q.x - G.near - 0.8) { q.state = 'shut'; q.stand = 0; }
    }
    if (q.state !== 'open') q.up = Math.max(0, q.up - dt / G.fallS);
    // the arms: who comes from the left leans on the front one, who has passed leans on it from the right, who is in the lock has the rear one behind
    let bend = 0;
    if (q.state === 'past') { const deep = q.x + G.pad - tail; if (deep > 0) { Barriers.stop(run, deep, 1, G.give); bend = -deep; } }
    else if (q.up < 0.6 && b.x < q.x + G.give) { const deep = front - (q.x - G.pad); if (deep > 0) { Barriers.stop(run, deep, -1, G.give); bend = deep; if (!q.hit) { q.hit = true; say('gateHit', { speed: Math.abs(b.vx) }); } } }
    if (bend <= 0) q.hit = false;
    if (q.len && q.rear < 0.4 && q.state !== 'past' && tail > back - 0.5 && b.x > back) { const deep = back - tail; if (deep > 0) Barriers.stop(run, deep, 1, G.give); }
    q.bend += (bend - q.bend) * Math.min(1, dt * 30);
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
