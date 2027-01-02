'use strict';

// Hill Courier — what stands, lies and happens on the road: bridges, coins, cans, mailboxes, parcels, cows, boulders, puddles,
// the zones (water, wind, dark, cold, hot, lava, pits), loops, the decks of forks and the big events. Works on `run` (sim/sim.js).

const Hazards = {
  // the bodies of the road; called for a new run and again after a return to a mailbox (what was taken stays taken)
  create(run) {
    const T = run.track;
    run.bridges = T.bridges.map((b, i) => Hazards.bridge(run, b, i));
    if (!run.things) { run.things = []; run.thingN = 0; }
    for (const q of run.things) if (!q.gone) Hazards.body(run, q);
    Hazards.sync(run);
    run.gates = []; run.gateN = 0; Hazards.gates(run);
    for (const q of run.things) if (Barriers.TYPES.includes(q.type)) Barriers.reset(q);      // after a return every barrier is shut again
    Barriers.create(run);
    run.rocks = [];
    if (T.event && (!run.event || run.event.state !== 'won')) {
      run.event = Object.assign({ state: 'wait', x: 0, y: 0, t: 0, warn: 0 }, T.event);
      if (T.event.type === 'rockfall' || T.event.type === 'avalanche' || T.event.type === 'parcels') Hazards.pile(run);
      if (T.event.type === 'lava') run.event.y = Track.heightAt(T, T.startX) - (T.event.deep || 8);
      if (T.event.type === 'race') { run.event.x = T.event.from || T.startX; run.event.y = Track.heightAt(T, run.event.x) + EVENT.flyHigh; }
    }
  },
  // the halves of loops and the decks of forks: chains that are solid only sometimes
  gates(run) {
    const list = run.track.chains;
    for (; run.gateN < list.length; run.gateN++) {
      const c = list[run.gateN];
      if (c.gate) run.terrain.solid[run.gateN] = c.gate.side === 0;
      if (c.gate || c.oneway) run.gates.push(run.gateN);
    }
  },
  // takes over the things and bridges that the endless road has added
  sync(run) {
    const list = run.track.things, br = run.track.bridges;
    while (run.bridges.length < br.length) run.bridges.push(Hazards.bridge(run, br[run.bridges.length], run.bridges.length));
    for (; run.thingN < list.length; run.thingN++) {
      const q = Object.assign({ a: 0, taken: false, gone: false, body: null, t: 0 }, list[run.thingN]);
      run.things.push(q); Hazards.body(run, q);
    }
    if (run.gates) { Hazards.gates(run); Barriers.create(run); }
  },
  body(run, q) {
    if (q.type === 'boulder' || q.type === 'log') {
      const rock = q.type === 'boulder', m = (rock ? (q.loose ? 750 : 1500) : 420) * q.r * q.r + 5;
      const b = new Body({ x: q.x, y: q.y, m, I: 0.5 * m * q.r * q.r, fixed: rock && !q.loose, cat: CAT.thing, mask: 0xffff & ~CAT.lost, angDamp: rock ? 0.5 : 0.9 });
      b.kind = q.type; b.mat = rock ? 'rock' : 'wood'; b.slick = rock && !!q.loose; if (b.slick) b.push = 0;
      if (rock) b.poly(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + 0.2, r = q.r * (0.88 + 0.12 * Utils.hash(i, Math.round(q.x * 10))); return [r * Math.cos(a), r * Math.sin(a)]; }), 0.8, 0.05);
      else { b.circle(0, 0, q.r, 0.8, 0.05); }
      q.body = run.world.add(b);
    }
  },

  bridge(run, def, index) {
    const dx = def.x1 - def.x0, dy = def.y1 - def.y0, n = def.planks, W = run.world, th = BRIDGE.thick, off = th / 2;
    const at = (q) => [def.x0 + dx * q, def.y0 + dy * q - off - def.sag * 4 * q * (1 - q)];
    const rigid = def.type === 'falling' || !!def.soft;      // lying boards do not swing
    const br = { type: def.type, ice: !!def.ice, planks: [], joints: [], broken: false, load: 0, over: 0, cracked: 0, def, limitKg: def.limitKg, len: 0, thick: th, front: null, wait: 0 };
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), len = Math.hypot(q[0] - p[0], q[1] - p[1]), m = BRIDGE.massPerM * len;
      const b = new Body({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, a: Math.atan2(q[1] - p[1], q[0] - p[0]), m, I: m * (len * len + th * th) / 12,
        fixed: rigid, cat: CAT.plank, mask: CAT.car | CAT.wheel | CAT.cargo | CAT.lost | CAT.thing, linDamp: 0.15, angDamp: 0.3 });
      b.kind = 'plank'; b.mat = def.ice ? 'ice' : 'wood'; b.i = i; b.data = index; b.len = len;
      b.poly(Cargo.box(len + 0.02, th), 0.8, 0); b.frozen = !rigid;
      W.add(b); br.planks.push(b);
      if (!rigid) {
        const prev = br.planks[i - 1];
        br.joints.push(W.joint(prev ? new PinJoint(prev, b, prev.len / 2, 0, -len / 2, 0, 3) : new PinJoint(null, b, p[0], p[1], -len / 2, 0, 3)));
        if (i === n - 1) br.joints.push(W.joint(new PinJoint(null, b, q[0], q[1], len / 2, 0, 3)));
      }
    }
    br.crossed = false;
    return br;
  },
  release(b) {
    if (!b.fixed) return;
    b.fixed = false; b.im = 1 / b.m; b.ii = 1 / b.I; b.vy = -0.4; b.w = (Utils.hash(b.i, 7) - 0.5) * 2; b.mask = CAT.wheel | CAT.car;
  },
  breakBridge(run, br, i) {
    br.broken = true;
    if (br.def.soft) {                                  // boards over a hollow: all fall away and let the machine down
      for (const p of br.planks) { p.fixed = false; p.im = 1 / p.m; p.ii = 1 / p.I; p.mask = 0; p.cat = CAT.lost; p.w += (Utils.hash(p.i, 3) - 0.5) * 5; p.vy -= 1.5; }
    } else for (const k of [i, i + 1]) if (br.joints[k]) br.joints[k].broken = true;
    run.emit('bridgeBreaks', { x: br.planks[i].x });
  },

  before(run) {
    const body = run.car.body, x = body.x, dt = PHYS.dt;
    run.dark = false; run.hot = run.scorch > 0 ? RULES.hotGround : 0; run.cold = 0; run.inWater = 0; let gas = false;
    for (const z of run.track.zones) {
      if (x < z.x0 - 6 || x > z.x1 + 6) continue;
      const inside = x >= z.x0 && x <= z.x1 && body.y >= z.y0 && body.y <= z.y1;
      if (z.type === 'water') Hazards.water(run, z);
      else if (!inside) continue;
      else if (z.type === 'wind') {
        const f = z.value * run.geometry.height * run.geometry.wheelbase * 0.5 * (0.75 + 0.25 * Math.sin(run.t * 1.7) + 0.2 * Math.sin(run.t * 4.1));
        body.pull(f, 0, body.x, body.y + run.geometry.height * 0.25);
        for (const c of run.cargo) if (!c.lost) c.fx += z.value * c.volume * 0.7;
      } else if (z.type === 'dark') run.dark = true;
      else if (z.type === 'hot') run.hot = Math.max(run.hot, z.value);
      else if (z.type === 'cold') run.cold = z.value;
      else if (z.type === 'gas') gas = true;
      else if (z.type === 'lava') { run.burn = (run.burn || 0) + dt; if (run.burn > 0.7) Sim.fail(run, 'burn'); }
      else if (z.type === 'pit') Sim.fail(run, run.bridges.some((b) => b.def.x0 < z.x1 && b.def.x1 > z.x0) ? 'bridge' : 'fell');
    }
    if (gas || run.gas > 0) Barriers.breathe(run, gas);
    run.smother = gas;                                    // no flame burns in it, the booster's neither
    if (run.bars.length) Barriers.before(run); else if (run.gas > 0) Barriers.cough(run);
    if (run.bars.length || run.hard.length) Barriers.solved(run);
    for (const q of run.things) if (q.type === 'cow' && !q.gone && !(q.angry && q.t > 0.35) && Math.abs(q.x - x) < 6) Hazards.cushion(run, q);
    // loose things and bridges far away stand still
    const D = PHYS.freezeDist;
    for (const br of run.bridges) {
      if (br.type === 'falling') continue;
      const far = br.def.x1 < x - D || br.def.x0 > x + D;
      if (br.planks[0].frozen !== far) for (const p of br.planks) p.frozen = far;
    }
    for (const q of run.things) if (q.body) q.body.frozen = Math.abs(q.body.x - x) > D || q.gone;
  },

  water(run, z) {
    const car = run.car, dt = PHYS.dt, floats = run.build.gadget === 'floats';
    const swim = (b, volume) => {
      if (b.x < z.x0 || b.x > z.x1) return 0;
      const f = Utils.clamp((z.y1 - b.y0) / Math.max(0.05, b.y1 - b.y0), 0, 1);
      if (f <= 0 || b.y1 < z.y0) return 0;
      b.fy += WATER.rho * PHYS.g * volume * f; b.fx -= b.vx * b.m * 1.5 * f; b.fy -= b.vy * b.m * 2.5 * f; b.tq -= b.w * b.I * 3 * f;
      return f;
    };
    const f = swim(car.body, 0.2 + (floats ? GADGET.floats.volume : 0));
    if (f > 0 && floats) car.body.tq -= Math.sin(car.body.a) * car.body.I * 90 * f;
    for (const w of car.wheels) {
      const k = swim(w, 0.03);
      if (k > 0) { w.clog = Math.max(0, w.clog - STICKY.washPerS * dt); if (floats && !w.contact) car.body.fx += Utils.clamp(-w.w * w.r * 160, -1200, 1200) * k; }
    }
    for (const c of run.cargo) if (!c.lost) {
      swim(c, c.volume * 0.5);
      const wet = CARGO[c.kind].wet;                       // the river comes over the bed: the load that must not get wet is spoilt
      if (wet && c.aboard && c.x > z.x0 && c.x < z.x1 && c.y0 < z.y1 - 0.03) { if (!run.bedWet) { run.bedWet = true; run.emit('bedWet', { x: c.x, y: c.y0 }); } Cargo.harm(run, c, wet * dt); if (c.hp <= 0) run.soaked = true; }
    }
    if (f > 0) {
      if (floats && !run.swam && !car.wheels.some((w) => w.contact)) { run.swam = true; run.emit('swim', { x: car.body.x }); }
      if (!run.splashed) { run.splashed = 0.6; if (Math.abs(car.speed) > 2) run.emit('splash', { speed: Math.abs(car.speed) }); }
      const b = car.body, g = run.geometry, high = (lx, ly) => b.y + b.s * (lx - g.com.x) + b.c * (ly - g.com.y);
      if (run.enginePart.fuel && high(g.engineBox.x, g.engineBox.y) < z.y1) run.wetNow = true;
      if (high(g.head.x, g.head.y) < z.y1) run.inWater = 1;
    }
  },

  after(run, world, input) {
    const car = run.car, body = car.body, dt = PHYS.dt, x0 = body.x0, x1 = body.x1, x = body.x;
    // a wet engine stops until it has dried
    if (run.wetNow) car.wet += dt; else car.wet = Math.max(0, car.wet - dt);
    car.stalled = car.stalled ? car.wet > 0.4 : car.wet > WATER.engineDryS;
    car.wet = Math.min(car.wet, WATER.engineDryS + 1); run.wetNow = false;
    run.drown = run.inWater ? (run.drown || 0) + dt : 0;
    if (run.drown > WATER.drownS) Sim.fail(run, run.bridges.some((b) => b.def.ice && b.broken && x > b.def.x0 - 2 && x < b.def.x1 + 2) ? 'bridge' : 'drown');      // who broke the ice first was too heavy, not too low
    if (run.splashed) run.splashed = Math.max(0, run.splashed - dt);

    // hot ground burns wheels that stand on it: run.scorch 0..1
    let burns = 0; for (const w of car.wheels) if (w.contact && MATS[w.contact].burn) burns = MATS[w.contact].burn;
    if (burns) {
      const was = run.scorch; run.scorch += dt * burns / RULES.scorchS * Math.max(0.1, 1 - Math.abs(car.speed) / RULES.scorchSpeed);
      if (was < 0.35 && run.scorch >= 0.35) run.emit('sizzle', { x });
      if (run.scorch >= 1) Sim.fail(run, 'burn');
    } else run.scorch = Math.max(0, run.scorch - dt * RULES.scorchCool);

    // the load on bridges
    const cs = world.contacts;
    for (const br of run.bridges) br.now = 0;
    for (let i = 0; i < world.count; i++) {
      const c = cs[i]; if (c.sum <= 0) continue;
      if (c.a && c.a.push !== undefined && c.b.cat & (CAT.car | CAT.wheel)) c.a.push += dt; else if (c.a && c.b.push !== undefined && c.a.cat & (CAT.car | CAT.wheel)) c.b.push += dt;
      const p = c.a && c.a.kind === 'plank' ? c.a : c.b.kind === 'plank' ? c.b : null;
      if (!p) continue;
      const br = run.bridges[p.data], other = p === c.a ? c.b : c.a;
      if (other && other.kind !== 'plank') { const f = c.sum / dt * Math.abs(c.ny); br.now += f; if (f > (p.load || 0)) p.load = f; }
    }
    for (const br of run.bridges) {
      if (br.type === 'falling') { Hazards.fall(run, br); continue; }
      if (br.planks[0].frozen) continue;
      br.load += (br.now / PHYS.g - br.load) * Math.min(1, dt / BRIDGE.loadSmooth);
      let worst = 0; for (const p of br.planks) { if (p.load > br.planks[worst].load) worst = p.i; }
      if (br.limitKg && !br.broken) {
        const k = br.load / br.limitKg;
        if (k > BRIDGE.crackAt && br.cracked <= 0) { br.cracked = 0.5; run.emit('crack', { x: br.planks[worst].x }); }
        br.cracked -= dt;
        br.over = k > 1 ? br.over + dt * (k > 1.3 ? 2 : 1) : Math.max(0, br.over - dt);
        if (br.over > BRIDGE.breakS) Hazards.breakBridge(run, br, worst);
      }
      if (br.def.once && !br.broken) {                    // old boards carry one crossing: they creak, and break when it comes back
        if (!br.crossed && x > br.def.x1 + 1.2) { br.crossed = true; run.emit('crack', { x: br.def.x1 }); }
        if (br.crossed && br.load > 60 && x < br.def.x1 - 0.4) Hazards.breakBridge(run, br, worst);
      }
      for (const p of br.planks) p.load *= 0.9;
    }

    // things
    for (const q of run.things) {
      if (q.body && !q.gone) { q.x = q.body.x; q.y = q.body.y; q.a = q.body.a; }
      // a loose rock that is pushed along crumbles: nobody has to push a heap of them up a hill
      if (q.loose && !q.gone && q.body.push > EVENT.crumble) { q.gone = true; q.body.frozen = true; q.body.mask = 0; q.body.cat = CAT.lost; run.emit('crumble', { x: q.x, y: q.y, r: q.r }); }
      if (q.taken || q.gone || q.x < x - 30) continue;
      if (q.x > x + 30) break;
      const near = q.x > x0 - RULES.grabCoin && q.x < x1 + RULES.grabCoin && q.y > body.y0 - 1 && q.y < body.y1 + RULES.grabCoin;
      if (q.type === 'coin') { if (near) { q.taken = true; run.coins++; run.emit('coin', { x: q.x, y: q.y }); } }
      else if (q.type === 'can') { if (near) { q.taken = true; run.energy = Math.min(1, run.energy + RULES.canEnergy); run.emit('can', { x: q.x, y: q.y }); } }
      else if (q.type === 'parcel') { if (near) { q.taken = true; run.parcels.push(q.id); run.emit('parcel', { id: q.id, x: q.x, y: q.y }); } }
      else if (q.type === 'rockdrop') {                   // hangs over the road, falls when the machine comes near, then it is a boulder
        if (x > q.x - q.lead && !run.over) { q.type = 'boulder'; q.loose = true; q.y += q.high; q.fell = run.t; Hazards.body(run, q); q.body.vy = -2; run.emit('rock', { x: q.x, y: q.y, r: q.r }); }
      } else if (q.type === 'mailbox') { if (x > q.x && !run.over && Cargo.enough(run)) { q.taken = true; Sim.checkpoint(run, q); } }      // who tumbles past it with the load already lost gets no return to here: every try would end at once
      else if (q.type === 'puddle') {
        for (const w of car.wheels) if (w.contact && Math.abs(w.x - q.x) < q.w / 2) {
          const was = w.clog; w.clog = Math.max(0, w.clog - STICKY.washPerS * dt);
          if (was > 0.3 && w.clog <= 0.3) run.emit('wash', {});
          if (!run.splashed) { run.splashed = 0.5; if (Math.abs(car.speed) > 3) run.emit('splash', { speed: Math.abs(car.speed) }); }
        }
      } else if (q.type === 'cow') {
        const d = q.x - x;
        if (q.angry) { q.t += dt; q.gone = q.t > 2.5; }
        else if (input.horn && Math.abs(d) < RULES.hornRange || q.push > COW.patience) { q.angry = true; q.t = 0; run.emit('moo', { x: q.x }); }
      }
    }
    Hazards.horn(run, input);
    Hazards.loops(run);
    Hazards.happen(run);
  },

  // a cow is soft: it stops the machine like a cushion, from both sides, and does not make it tip over
  cushion(run, q) {
    const car = run.car, b = car.body;
    if (Math.abs(b.x - q.x) > 4) q.side = b.x < q.x;                  // the side it came from
    const left = q.side === undefined ? b.x < q.x : q.side, deep = left ? Math.max(b.x1, car.wheels[0].x + car.wheels[0].r) - (q.x - COW.half) : q.x + COW.half - Math.min(b.x0, car.wheels[1].x - car.wheels[1].r);
    if (deep <= 0 || b.y > q.y + COW.high + 0.6) return;
    const dir = left ? -1 : 1, v = b.vx * dir, acc = Math.min(COW.most, Math.max(0, deep * COW.stiff - v * COW.damp)) * dir;
    b.fx += acc * b.m; for (const w of car.wheels) w.fx += acc * w.m; for (const c of run.cargo) if (c.aboard) c.fx += acc * c.m;
    if (!q.push) { run.emit('moo', { x: q.x }); q.push = 0; }
    q.push += PHYS.dt;
  },

  horn(run, input) {
    const h = !!input.horn && !run.over;
    if (h && !run.horn) { run.emit('horn', {}); Cargo.wake(run); if (run.event && run.event.type === 'avalanche' && run.event.state === 'wait' && run.event.horn) Hazards.start(run); }
    run.horn = h;
  },

  // the planks of a falling bridge drop behind the machine; a heavy one makes them drop faster
  fall(run, br) {
    if (br.front === null) { if (br.now <= 0) return; br.front = br.def.x0 - 0.5; br.wait = 0.5; run.emit('eventStart', { type: 'collapse' }); if (run.event) run.event.state = 'on'; run.emit('crack', { x: br.def.x0 }); }
    if (br.wait > 0) { br.wait -= PHYS.dt; return; }
    const mass = run.geometry.mass + run.cargoMass;
    br.front += br.def.speed * Math.sqrt(mass / 700) * PHYS.dt;
    let last = 0;
    for (const p of br.planks) if (p.fixed) { if (p.x < br.front) { Hazards.release(p); if (p.i % 3 === 0) run.emit('crack', { x: p.x }); } } else last++;
    if (!br.broken && last > 0) { br.broken = true; run.emit('bridgeBreaks', { x: br.def.x0 }); }
    if (run.event && run.event.state === 'on' && run.car.body.x > br.def.x1 + 1.5) { run.event.state = 'won'; run.emit('eventEnd', { type: 'collapse', won: true }); }
  },

  // a loop lets the machine in on the right half and out on the left one; a deck carries only who comes from above
  loops(run) {
    const b = run.car.body, S = run.terrain.solid, T = run.track;
    for (const i of run.gates) {
      const c = T.chains[i], g = c.gate;
      if (c.oneway) {
        if (b.x < c.x0 - 6 || b.x > c.x1 + 6) continue;
        let any = false, above = true, below = false;
        for (const w of run.car.wheels) {
          if (w.x < c.x0 - 0.2 || w.x > c.x1 + 0.1) continue;
          const gap = w.y - w.r - Track.heightOn(T.ways[c.way].road, w.x);
          any = true; if (gap < -0.02) above = false; if (gap < -0.35) below = true;
        }
        if (any) { if (S[i] && below) S[i] = false; else if (!S[i] && above) S[i] = true; }
        continue;
      }
      if (g.side !== 0) continue;
      const dx = b.x - g.x, dy = b.y - g.y;
      // in the upper half both are solid (the wheels are on both), below it the one on whose side the machine came down
      if (Math.hypot(dx, dy) < g.r) { if (dy > 0) S[i] = S[i + 1] = true; else if (S[i] && S[i + 1]) { S[i] = dx > 0; S[i + 1] = !S[i]; } }
      else if (Math.abs(dx) > g.r + 2) { S[i] = dx < 0; S[i + 1] = !S[i]; }
    }
  },

  // The big events. A front that chases (rockfall, avalanche, lava) or a rival who flies ahead (race), both at their own speed.
  // def.event = { type, from: x where it starts, gap: m behind the machine at the start, speed, grow (m/s²), to: x where it is over,
  //   warn: s between the first sign and the start, must: a lost race ends the run, legs: [[from x, speed], …] another speed from
  //   there on, stops: [[x, s], …] the rival drops his parcel there and picks it up again, rocks: how many bodies a rockfall has }
  start(run) {
    const e = run.event, x = run.car.body.x;
    e.state = 'on'; e.t = 0; e.warn = e.warn || 0; e.x = x - (e.gap === undefined ? 20 : e.gap);
    if (e.type === 'lava') e.y = Math.min(...run.car.wheels.map((w) => w.y - w.r)) - (e.deep || 8);
    e.left = (e.stops || []).filter((q) => q[0] > e.x + 2).map((q) => q.slice()); e.doing = 'fly';
    run.emit('eventStart', { type: e.type });
  },
  happen(run) {
    const e = run.event, x = run.car.body.x, dt = PHYS.dt;
    if (run.rocks.length) Hazards.rocks(run);
    if (!e || e.type === 'collapse' || run.over) return;
    if (e.state === 'wait') { if (e.from !== undefined && x > e.from && !run.settling) Hazards.start(run); return; }
    if (e.state !== 'on') return;
    if (e.warn > 0) { e.warn -= dt; return; }
    e.t += dt;
    let v = (e.speed + (e.grow || 0) * e.t) * run.diff.event;
    if (e.keep && x - e.x > e.keep) v += (x - e.x - e.keep) * EVENT.pull;      // never out of sight behind a fast one
    if (e.legs) for (const [from, speed] of e.legs) if (e.x >= from) v = speed * run.diff.event;
    if (e.type === 'lava') { Hazards.lava(run, e); return; }
    if (e.type === 'avalanche' || e.type === 'parcels') v += Math.max(-1.5, -Math.tan(Track.slopeAt(run.track, e.x, 2)) * EVENT.slope) * run.diff.event;
    if (e.type === 'race') {
      const stop = e.left[0], road = Track.heightAt(run.track, e.x);
      e.doing = stop && e.x >= stop[0] ? 'pick' : 'fly';
      if (e.doing === 'pick') { v = 0; stop[1] -= dt * run.diff.event; if (stop[1] <= 0) e.left.shift(); }
      e.y += (road + (e.doing === 'pick' ? EVENT.pickHigh : EVENT.flyHigh + Math.sin(e.t * 2.3) * 0.25) - e.y) * Math.min(1, dt * 3);
      e.v = Utils.toward(e.v || 0, v, dt * EVENT.rivalAcc); e.x += e.v * dt;
      if (e.x > (e.to || run.track.finishX)) { e.state = 'lost'; run.emit('eventEnd', { type: e.type, won: false }); if (e.must) { Sim.fail(run, 'event'); return; } }
    } else {
      e.x += v * dt; e.v = v;
      if (e.type === 'avalanche') {                      // the wind before it pushes the machine on, more the nearer it is
        const near = Utils.clamp(1 - (x - e.x) / EVENT.windFar, 0, 1) * EVENT.windPush;
        if (near > 0) { run.car.body.fx += near * run.car.body.m; for (const c of run.cargo) if (!c.lost) c.fx += near * c.m * 0.8; }
      }
      if (e.x > x) { e.state = 'lost'; run.emit('eventEnd', { type: e.type, won: false }); Sim.fail(run, run.energy <= 0 ? 'energy' : 'event'); return; }
    }
    if (x > (e.to || run.track.finishX) - 0.1) { e.state = 'won'; run.emit('eventEnd', { type: e.type, won: true }); }
  },

  // lava that rises: event.y is its surface everywhere, event.x a figure for the HUD (as far behind as it is below, three times).
  // def: { type: 'lava', from, deep: m below the start of the road at first, warn, speed: m/s upwards, grow, keep: m it is below the machine at most, to }
  lava(run, e) {
    const b = run.car.body, dt = PHYS.dt; let low = Infinity;
    for (const w of run.car.wheels) low = Math.min(low, w.y - w.r);
    let v = (e.speed + (e.grow || 0) * e.t) * run.diff.event;
    if (e.keep && low - e.y > e.keep) v += (low - e.y - e.keep) * EVENT.pull;
    e.v = v; e.y += v * dt; e.x = b.x - Math.max(0, low - e.y) * 3;
    e.over = low < e.y + EVENT.lavaNear ? (e.over || 0) + dt : 0;
    if (e.over > 0) run.hot = 1;
    if (e.over > EVENT.lavaS) { e.state = 'lost'; run.emit('eventEnd', { type: e.type, won: false }); Sim.fail(run, run.energy <= 0 ? 'energy' : 'event'); return; }
    if (b.x > (e.to || run.track.finishX) - 0.1) { e.state = 'won'; run.emit('eventEnd', { type: e.type, won: true }); }
  },

  // the falling rocks of a rockfall, the lumps of an avalanche, the parcels that all want to go home at once (on the Moon): a few bodies used again and again. They come down along the front, roll after the machine
  // and hit it, so the front is something one sees and feels, not a line
  pile(run) {
    const e = run.event, post = e.type === 'parcels', snow = post || e.type === 'avalanche';      // parcels are as light and slippery as lumps of snow
    for (let i = 0; i < (e.rocks || (snow ? EVENT.lumps : EVENT.rocks)); i++) {
      const r = (snow ? 0.3 : 0.22) + (snow ? 0.4 : 0.34) * Utils.hash(i, 11), m = (snow ? 110 : 900) * r * r + 5;
      const b = new Body({ x: -9999, y: 0, m, I: 0.45 * m * r * r, cat: CAT.thing, mask: CAT.road | CAT.car | CAT.wheel | CAT.cargo, angDamp: 0.3 });
      b.kind = post ? 'box' : snow ? 'lump' : 'boulder'; b.mat = post ? 'wood' : snow ? 'snow' : 'rock'; b.slick = true; b.r = r; b.live = false; b.frozen = true; b.i = i;
      if (post) b.poly(Cargo.box(r * 1.7, r * 1.4), 0.7, 0); else b.poly(Array.from({ length: 7 }, (_, k) => { const a = k * Math.PI * 2 / 7, q = r * (0.85 + 0.15 * Utils.hash(k, i)); return [q * Math.cos(a), q * Math.sin(a)]; }), 0.7, snow ? 0 : 0.15);
      run.rocks.push(run.world.add(b));
    }
    run.nextRock = 0;
  },
  rocks(run) {
    const e = run.event, x = run.car.body.x;
    for (const b of run.rocks) if (b.live && (b.x < e.x - EVENT.rockBehind || Math.abs(b.x - x) > PHYS.freezeDist)) { b.live = false; b.frozen = true; b.x = b.px = -9999; }
    if (e.state !== 'on' || run.over && run.cause !== 'event' || x - e.x > 34) return;
    run.nextRock -= PHYS.dt;
    if (run.nextRock > 0) return;
    const snow = e.type === 'avalanche' || e.type === 'parcels';
    run.nextRock = (snow ? EVENT.lumpEvery : EVENT.rockEvery) * (0.6 + 0.8 * run.rng());
    const b = run.rocks.find((q) => !q.live);
    if (!b) return;
    const at = e.x - run.rng() * EVENT.rockSpread + (e.warn > 0 ? 0 : 1);
    b.live = true; b.frozen = false; b.x = b.px = at; b.y = b.py = Track.heightAt(run.track, Math.max(-12, at), 1e6) + (snow ? 1.4 : EVENT.rockHigh) * (0.8 + 0.4 * run.rng()); b.a = b.pa = run.rng() * 6;
    b.vx = snow ? (e.v || e.speed) * 1.1 : e.speed * 0.75; b.vy = snow ? 1 : -4; b.w = -b.vx / b.r * 0.5; b.update();
    if (!snow) run.emit('rock', { x: b.x, y: b.y, r: b.r });
  },
};
