'use strict';

// Hill Courier — the machine in motion: makes the bodies from Build.geometry(), turns the pedals into engine pull, braking,
// reverse and the tilt in the air, spends the energy, and gives every wheel the grip of the ground under it.
// Works on `run` (sim/sim.js), whose world comes from sim/physics.js.

const Vehicle = {
  // puts a new machine on the road at x (its middle), wheels touching
  create(run, x) {
    const g = run.geometry, W = run.world, b = run.build, gear = run.gearPart, up = run.up;
    const slope = Track.slopeAt(run.track, x, g.wheelbase / 2), h = Track.heightAt(run.track, x);
    const c = Math.cos(slope), s = Math.sin(slope), oy = -g.road + 0.01;
    const at = (px, py) => [x + c * px - s * (py + oy), h + s * px + c * (py + oy)];
    let [bx, by] = at(g.com.x, g.com.y);
    const body = new Body({ x: bx, y: by, a: slope, m: g.bodyMass, I: g.inertia, cat: CAT.car, mask: CAT.road | CAT.plank | CAT.thing | CAT.cargo });
    body.kind = 'car';
    g.chassis.forEach((poly, i) => body.poly(poly.map((p) => [p[0] - g.com.x, p[1] - g.com.y]), i ? DRIVE.bodyMu : DRIVE.bellyMu, 0));
    body.circle(g.head.x - g.com.x, g.head.y - g.com.y, g.head.r, DRIVE.headMu, 0.1).tag = 'head';
    W.add(body);

    const suspK = 1 + up.suspension, travel = g.travel * (0.6 + 0.4 * suspK), om = 2 * Math.PI * DRIVE.suspHz;
    const n = g.wheels.length; let mean = 0, sq = 0;
    for (const w of g.wheels) mean += w.x / n;
    for (const w of g.wheels) sq += (w.x - mean) ** 2;
    const wheels = [], joints = [];
    g.wheels.forEach((w, i) => {
      const [wx, wy] = at(w.x, w.y);
      const q = new Body({ x: wx, y: wy, m: w.mass, I: 0.6 * w.mass * w.r * w.r, cat: CAT.wheel, mask: CAT.road | CAT.plank | CAT.thing });
      q.kind = 'wheel'; q.i = i; q.r = w.r; q.round = true; q.circle(0, 0, w.r, 1, 0); q.a = slope;
      q.area = Surfaces.area(gear, w.r, g); q.len = Surfaces.contactLen(gear, w.r, g); q.road = !!w.road;
      W.add(q); wheels.push(q);
      const part = Math.max(0.12 / n, 1 / n + (g.com.x - mean) * (w.x - mean) / sq), mass = g.bodyMass * part;
      q.gearK = gear.roadR ? (g.rF + g.rR) / 2 / w.r : 1;
      q.share = part; q.load = mass * PHYS.g;
      joints.push(W.joint(new WheelJoint(body, q, w.x - g.com.x, w.y - g.com.y, {
        k: mass * om * om, d: 2 * DRIVE.suspZeta * suspK * mass * om * (gear.stick ? STICKY.damp : 1), preload: mass * PHYS.g, up: travel, down: travel * DRIVE.droop * (gear.stick ? STICKY.droop : 1) })));
      q.drag = W.joint(new DragJoint(q));
    });
    if (gear.roadR) {
      const order = wheels.slice().sort((p, q) => p.x - q.x);
      for (let i = 1; i < order.length; i++) W.joint(new BeltJoint(order[i - 1], order[i]));
    }
    run.car = { body, wheels, joints, grounded: true, airTime: 0, air: 0, reverse: false, spool: 0, turned: 0, turns: 0, slosh: 0, sloshV: 0,
      wet: 0, stalled: false, touching: false, headHit: 0, speed: 0, pull: 0, throttle: 0, belt: 0, rolls: -9 };
    run.gadget = { type: b.gadget, ready: 1, active: false, rope: null, fuel: b.gadget === 'booster' ? GADGET.booster.time * (1 + up.gadgets) : 0, held: false };
  },

  // share of the full pull the engine gives at a wheel speed (rad/s forward)
  pull(run, omega) {
    const e = run.enginePart, car = run.car;
    let k = Utils.curve(e.curve, omega / run.omegaMax);
    if (e.low) k *= e.low + (1 - e.low) * car.spool;
    if (run.overheated) k *= DRIVE.hotPull;
    if (run.gas > 0) k *= Barriers.air(run);
    return k;
  },

  control(run, input) {
    const car = run.car, body = car.body, e = run.enginePart, dt = PHYS.dt, wheels = car.wheels;
    const alive = run.energy > 0 && !car.stalled && !run.over;
    const gas = run.over ? 0 : Utils.clamp(input.gas || 0, 0, 1), brake = run.over ? (run.over === 'delivered' ? 0.6 : 0) : Utils.clamp(input.brake || 0, 0, 1);
    const v = body.vx * body.c + body.vy * body.s;                    // along the machine
    car.speed = v;
    if (brake > 0 && gas === 0 && !run.over) { if (v < DRIVE.reverseFrom) car.reverse = true; else if (v > 1.5) car.reverse = false; } else car.reverse = false;

    // the turbine: wakes up with the gas, faster at speed
    if (e.low) {
      const want = alive ? gas : 0;
      car.spool = want > car.spool ? Math.min(want, car.spool + dt * e.spoolUp * (1 + Math.min(1, Math.abs(v) / 14))) : Math.max(want, car.spool - dt * e.spoolDown);
    }

    let total = 0;
    for (const w of wheels) total += w.load + 1;
    // the brake eases off while the nose dives, so that a short machine does not roll over it at once
    let dive = Utils.clamp(1 + (body.w * Math.sign(v) + 0.5) * 0.9, 0.3, 1);
    // and lets go when the tail is up from the road: a pedal that is only on or off must not be a trap for a high or short machine
    if (v > 0 && wheels[0].contact && !wheels[1].contact) dive *= Utils.clamp(1 - (Math.atan2(-wheels[0].nx, wheels[0].ny) - body.a - 0.25 * body.w - DRIVE.tailUp) / DRIVE.tailEase, 0, 1);
    // and the pull eases off a little while the nose jumps up
    let rear = Utils.clamp(1 - (body.w - 0.9) * 0.45, 0.5, 1);
    // sticky wheels on a wall: the pull waits until the nose holds again
    if (run.gearPart.stick && !wheels[0].contact && wheels[1].contact && wheels[1].ny < 0.75) rear *= STICKY.noseEase;
    // on a ceiling the tread has to be peeled off with every turn: it goes slowly there, or full gas would throw every machine off at the round edge
    if (run.gearPart.stick && v > 0 && Math.min(...wheels.map((w) => (w.contact ? w.ny : 1))) < STICKY.overhead) rear *= Utils.clamp((STICKY.overheadV - v) / 1.5, 0, 1);
    // the other wheels at a wall: full gas would throw the machine over its tail, so the pull ends while the nose stands up against it, a hand holds the nose, and it rolls back
    const nose = body.s > DRIVE.wallNose || body.c < 0;
    car.rolls = nose && Sim.atWall(run) ? DRIVE.wallRolls : car.rolls - dt;
    // where everything is light, nothing but this holds the nose down: the pull eases off while it stands up from the road
    if (run.gravity < 1 && !wheels[0].contact && wheels[1].contact && gas > 0) rear *= Utils.clamp(1 - DRIVE.liteNose * Math.max(0, Utils.angle(body.a - Math.atan2(-wheels[1].nx, wheels[1].ny))) - DRIVE.liteSpin * Math.max(0, body.w), DRIVE.liteLeast, 1);
    if (car.rolls > 0 || car.rolls > -DRIVE.wallRolls && (nose || !car.grounded)) {      // on its way down (the boards break under it) there is no pull either until it stands on its wheels again
      if (nose && body.w > -1.2) body.tq -= body.I * (DRIVE.wallHold * (body.c < 0 ? 1 : body.s - DRIVE.wallNose) + DRIVE.wallCalm * Math.max(0, body.w));
      rear = 0;
    }
    car.push = gas > 0 && brake === 0 ? Math.min(gas, (car.push || 0) + dt / DRIVE.throttleRise) : 0;
    const T0 = run.torque; let power = 0, pulled = 0;
    for (let i = 0; i < wheels.length; i++) {
      // k: wheels under one belt turn faster when they are smaller, the engine feels the belt
      const w = wheels[i], j = car.joints[i], k = w.gearK, fwd = -(w.w - body.w) / k, omax = run.omegaMax * k;
      // the pull goes to the wheels that carry the load; one in the air keeps a little, so that it spins
      const want = (0.12 / wheels.length + 0.88 * (w.load + 1) / total);
      w.share += (want - w.share) * Math.min(1, dt / DRIVE.splitSmooth);
      power += j.pMotor / run.world.h * (w.w - body.w);               // W given to the wheel in the last step (minus: taken)
      if (gas > 0 && brake === 0) {
        j.motorTarget = -omax; j.motorMax = alive ? car.push * rear * T0 / k * Vehicle.pull(run, fwd) * w.share : 0;
      } else if (brake > 0 && car.reverse) {
        const lim = run.omegaMax * DRIVE.reverseSpeed;
        j.motorTarget = lim * k; j.motorMax = alive ? brake * T0 / k * DRIVE.reverseShare * Utils.clamp((lim + fwd) / (lim * 0.3), 0, 1) * w.share : 0;
      } else if (brake > 0) {
        j.motorTarget = 0; j.motorMax = brake * dive * (DRIVE.brakeMu * w.load * w.r + 60);
      } else {
        j.motorTarget = 0; j.motorMax = T0 * (e.regen && alive ? DRIVE.regenTorque * Utils.clamp((Math.abs(v) - 1.5) / 4, 0, 1) : DRIVE.coastTorque) * w.share / k;
      }
      pulled += j.motorMax * k;
    }
    car.throttle = alive ? Math.max(gas, car.reverse ? brake : 0) : 0;
    car.pull = pulled / T0;

    // energy: the work of the engine, the running engine itself, and what an electric engine takes back
    if (!run.over) {
      let use = 0;
      if (power > 0 && car.throttle > 0) use = power / e.eff + (e.fuel ? DRIVE.idlePower : DRIVE.idlePower * 0.4);
      else if (e.fuel) use = DRIVE.idlePower * 0.5;
      else if (power < 0 && e.regen && car.throttle === 0) use = power * Math.min(0.95, e.regen * (run.energyPart.regen || 1) ** 0.5) * (brake > 0 ? DRIVE.regenBrake : 1);
      if (use > 0 && e.fuel && run.airless) use *= RULES.bottle;      // the bottle of air
      if (run.energyPart.solar && !run.dark && run.track.weather !== 'night') use -= run.energyPart.solar;
      if (run.energy > 0 || use < 0) run.energy = Utils.clamp(run.energy - use * dt / (run.store * (run.cold && run.energyPart.cold ? 1 - (1 - run.energyPart.cold) * run.cold : 1)), 0, 1);
      // heat: only a turbo makes its own
      let heat = -(e.cool || 0.08) * (0.5 + (run.airless ? 0 : Math.min(1, Math.abs(v) / 12)));      // the wind of the road cools it, where there is one
      if (e.heat && car.throttle > 0) heat += e.heat * car.pull;                // by the work it does: a long climb heats it, a fast flat road cools it
      if (run.hot) heat += 0.05 * run.hot * (e.heat ? 1.6 : 1);
      if (run.bars.length && Barriers.rests(run)) heat = -BARRIER.cool;
      run.heat = Utils.clamp(run.heat + heat * dt, 0, 1);
      if (run.heat >= 1 && !run.overheated) { run.overheated = true; run.emit('overheat', {}); }
      if (run.overheated && run.heat < DRIVE.hotUntil) run.overheated = false;
    }

    // where everything is light, dust or a rim that holds the front wheels would turn a slow machine over them: off the gas a hand holds the tail
    // (and behind a wall that threw it back: it comes down on its nose, and who presses the brake to roll back is not to be turned over by it)
    const thrown = car.rolls > 0 && !run.gearPart.stick;
    if ((run.gravity < 1 && gas === 0 || thrown && wheels[0].ny > 0.7) && wheels[0].contact && !wheels[1].contact) {
      const lean = Utils.angle(body.a - Math.atan2(-wheels[0].nx, wheels[0].ny));
      if (lean < 0) body.tq += DRIVE.tiltAcc * run.lite * body.I * Utils.clamp(-lean * DRIVE.levelBy - body.w * DRIVE.levelCalm, 0, 1);
    }

    // a bog stops a fast machine within a few metres: it is stuck, not on its nose
    for (const w of wheels) if (w.contact && MATS[w.contact].soft && MATS[w.contact].soft.flat && w.sink > w.r * 0.1) {
      const lean = Utils.angle(body.a - Track.slopeAt(run.track, body.x, 0.8, body.y));
      body.tq -= body.I * (DRIVE.bogHold * Utils.clamp(lean, -0.5, 0.5) + DRIVE.bogCalm * body.w); break;
    }

    // the tilt in the air
    if (car.grounded) car.fresh = false;      // fresh: the gas was off since the wheels left the ground
    if (!car.grounded && car.air > DRIVE.airDelay) {
      let dir = gas - brake;
      if (gas === 0) car.fresh = true;
      if (thrown || Barriers.hopping(run)) {      // off the wall, or over a fence with the spring: the pedals do not turn it, the hand that held the nose sets it down on its wheels
        dir = -Utils.clamp(Utils.angle(body.a - Track.slopeAt(run.track, body.x, 0.6, body.y)) * DRIVE.levelBy + body.w * DRIVE.levelCalm, -1, 1);
      } else if (run.build.gadget === 'wing' && !run.airless && dir > 0 && !car.fresh) {      // a wing holds its nose a little up for who only goes on holding the gas; the gas pressed again in the air turns the machine as always
        dir = -Utils.clamp((body.a - DRIVE.wingNose) * DRIVE.levelBy + body.w * DRIVE.levelCalm, -1, 1);
      } else if (run.airless && dir !== 0 && (dir < 0 || !car.fresh)) {      // a jump takes seconds here: who only wants to stop, or only holds the gas, is not thrown over. The brake, and the gas held since the ground, turn the machine level with the road below and hold it there; the gas pressed again in the air turns it over
        const lean = Utils.angle(body.a - Track.slopeAt(run.track, body.x + body.vx * DRIVE.levelAhead, 0.6, body.y)) - (dir > 0 ? DRIVE.levelGas : 0);
        dir = -Math.abs(dir) * Utils.clamp(lean * DRIVE.levelBy + body.w * DRIVE.levelCalm, -1, 1);
      }
      const quick = 1 + (dir > 0 && !car.fresh ? 0 : run.up.air);      // the upgrade helps a pedal that is pressed on purpose: who only holds the gas over a hill is not turned over sooner
      if (dir !== 0) {
        if (body.w * dir < DRIVE.tiltMaxW * run.lite * Math.sqrt(quick)) body.tq += dir * DRIVE.tiltAcc * quick * run.lite * body.I * Math.min(1.15, Math.sqrt(DRIVE.tiltIref / body.I)) * (car.touching ? DRIVE.tiltOnBack : 1) * (body.w * dir < 0 ? 1.5 : 1);
      } else body.tq -= body.w * DRIVE.tiltDamp * (1 + 2 * run.up.air) * body.I;
    }

    const air = run.airless ? 0 : DRIVE.airDrag * run.geometry.height * Math.hypot(body.vx, body.vy);
    body.fx -= air * body.vx; body.fy -= air * body.vy;

    // a big tank swings: its weight moves against the acceleration
    if (run.energyPart.slosh && run.energy > 0) {
      const m = run.energyPart.mass * run.energyPart.slosh, acc = (v - (car.lastV || 0)) / dt;
      car.sloshV += (-car.slosh * 38 - car.sloshV * 1.6 - Utils.clamp(acc, -20, 20)) * dt; car.slosh = Utils.clamp(car.slosh + car.sloshV * dt, -0.28, 0.28);
      body.tq -= m * PHYS.g * run.gravity * car.slosh * 2.2 * body.c;
    }
    car.lastV = v;
    Vehicle.gadget(run, input);
  },

  gadget(run, input) {
    const q = run.gadget, car = run.car, body = car.body, dt = PHYS.dt, G = GADGET[q.type], better = 1 + run.up.gadgets;      // better: the upgrade of the gadgets
    if (!q.type) return;
    const press = !!input.gadget && !q.held && !run.over; q.held = !!input.gadget;
    const g = run.geometry, fwd = [body.c, body.s];
    q.active = false;
    if (q.type === 'spring') {
      q.ready = Math.min(1, q.ready + dt / G.reload);
      if (press && q.ready >= 1 && car.grounded) {
        const v = G.speed * Math.sqrt(better), p = body.m * v; body.impulse(-body.s * p, body.c * p, body.x, body.y);      // the root: so much higher, not faster
        for (const w of car.wheels) { w.vx -= body.s * v; w.vy += body.c * v; }
        for (const c of run.cargo) if (!c.lost) { c.vx -= body.s * v; c.vy += body.c * v; }
        q.ready = 0; q.hopT = run.t; run.emit('gadget', { type: q.type });
      }
    } else if (q.type === 'booster') {
      if (input.gadget && q.fuel > 0 && !run.over && !run.smother) { q.fuel -= dt; q.active = true; body.pull(fwd[0] * G.force, fwd[1] * G.force, body.x, body.y); if (press) run.emit('gadget', { type: q.type }); }
      q.ready = Math.max(0, q.fuel / (G.time * better));
    } else if (q.type === 'wing') {
      if (!run.airless) {
        // carries in a jump, and calms the spin
        const v = Math.max(0, car.speed); q.active = !car.grounded;
        if (q.active) { body.fy += Math.min(G.lift * better * v * v, body.m * PHYS.g * G.most * (1 + run.up.gadgets / 2)) * Math.max(0, body.c); body.tq -= body.w * G.damp * body.I * Math.min(1, v / 12) * 0.5; }
      }
    } else if (q.type === 'magnet') {
      q.active = true;
      for (const c of run.cargo) if (!c.lost && c.aboard) {
        const p = c.m * G.force * better * 0.5; c.fx += body.s * p; c.fy -= body.c * p; body.pull(-body.s * p, body.c * p, c.x, c.y);
      }
    } else if (q.type === 'winch') {
      const nose = [g.x1 - g.com.x - 0.05, g.belly + 0.15 - g.com.y];
      if (q.rope) {
        const r = q.rope; q.active = true;
        r.len = Math.max(1.2, Math.min(r.len, r.dist + 0.1) - G.speed * better * dt);
        if (r.p > 0) run.energy = Math.max(0, run.energy - G.drain * dt / run.store);
        if (press || r.dist < 1.9 || run.over || run.energy <= 0) { run.world.unjoint(r); q.rope = null; }
      } else if (press && run.energy > 0) {
        const hook = Vehicle.winchPoint(run, body.x + body.c * nose[0] - body.s * nose[1], body.y + body.s * nose[0] + body.c * nose[1]);
        if (hook) { q.rope = run.world.joint(new RopeJoint(body, nose[0], nose[1], hook[0], hook[1], hook[2], G.force * better * (hook[3] || 1))); q.active = true; run.emit('gadget', { type: q.type }); }
      }
      q.ready = 1;
    }
  },
  // where the winch's hook lands: the farthest point of the road ahead that is in sight, or a hook post
  winchPoint(run, x, y) {
    const R = GADGET.winch.range, T = run.terrain; let best = null;
    for (const t of run.track.things) if (t.type === 'hook' && t.x > x + 1 && Math.hypot(t.x - x, t.y - y) < R * 1.4) best = [t.x, t.y, Math.hypot(t.x - x, t.y - y), BARRIER.hookHolds];
    if (best) return best;
    for (let d = R; d > 2.5; d -= 0.5) {
      const hx = x + d, hy = Track.heightAt(run.track, hx, run.car.body.y) + 0.12, l = Math.hypot(hx - x, hy - y);
      if (l > R || /wood|ice|glaze/.test(Track.matAt(run.track, hx, run.car.body.y))) continue;      // it slides off boards and off ice
      const hit = T.ray(x, y, hx, hy);
      if (!hit || hit.t > 0.97) return [hx, hy, l];
    }
    return null;
  },

  // between finding the contacts and solving them: grip, sinking, resistance, hold
  grip(run, world) {
    const car = run.car, gear = run.gearPart, up = 1 + run.up.grip, cs = world.contacts, dt = PHYS.dt;
    for (const w of car.wheels) { w.contact = null; w.deep = 9; w.drag.max = 0; }
    car.touching = false;
    for (let i = 0; i < world.count; i++) {
      const c = cs[i];
      if (c.b.kind === 'car') { if (c.sep < 0.01 && !(c.a && c.a.cat === CAT.cargo)) car.touching = true; continue; }
      if (c.a && c.a.kind === 'car' && c.b.cat !== CAT.cargo && c.sep < 0.01) car.touching = true;
      let w = null, nx = c.nx, ny = c.ny;
      if (c.b.kind === 'wheel') w = c.b; else if (c.a && c.a.kind === 'wheel') { w = c.a; nx = -nx; ny = -ny; }
      if (!w) continue;
      const other = w === c.b ? c.a : c.b, name = c.mat || (other && other.mat) || 'dirt', m = MATS[name];
      if (m.soft) c.sep += w.sink;
      c.mu = Surfaces.grip(gear, m, name, w.load, w.area, up);
      if (other && other.slick) c.mu *= 0.2;                           // a wheel does not climb a loose rock, it rolls it along
      if (c.sep < STICKY.reach) {
        // the main contact decides the ground of the wheel
        if (c.sep < w.deep) { w.deep = c.sep; w.contact = name; w.nx = nx; w.ny = ny; w.on = other; }
        const hold = Surfaces.hold(gear, m, w.area, w.clog);
        if (hold > 0) { w.fx -= nx * hold; w.fy -= ny * hold; if (other && other.im) { other.fx += nx * hold; other.fy += ny * hold; } }
      }
    }
    if (gear.stick) Vehicle.stick(run);
    let even = 0; if (gear.roadR) for (const w of car.wheels) even += w.load / car.wheels.length;      // a belt spreads the weight: in a bog no single wheel of it sinks
    for (const w of car.wheels) {
      const rim = -w.w * w.r, name = w.contact, m = name && MATS[name];
      let target = 0;
      if (m) {
        const tx = w.ny, ty = -w.nx, v = w.vx * tx + w.vy * ty;             // along the road, forward
        w.slip = Utils.clamp((rim - v) / (Math.abs(rim) + Math.abs(v) + 1), -1, 1);
        const speed = Math.abs(v), force = m.soft && m.soft.flat ? even || w.load * m.soft.cut : w.load;
        target = Surfaces.depth(gear, m, force, w.area, w.len, speed, Math.abs(w.slip), w.r);
        w.drag.tx = tx; w.drag.ty = ty; w.drag.max = Surfaces.drag(gear, m, name, m.soft && m.soft.flat ? Math.max(w.load, w.share * run.geometry.mass * PHYS.g * run.gravity) : w.load, w.sink, w.r);      // a bog holds a wheel also when the belly carries the machine
        if (gear.stick && m.clog) { const was = w.clog; w.clog = Math.min(1, w.clog + m.clog * dt * Math.min(1, Math.abs(rim) / 3)); if (was < 0.5 && w.clog >= 0.5) run.emit('clog', {}); }
      } else w.slip = 0;
      w.sink = Utils.toward(w.sink, target, (target > w.sink ? m && m.soft && m.soft.rise || GROUND.rise : GROUND.fall) * dt);
    }
  },

  // a sticky wheel that has just left the surface is pulled back to it, and the machine swings less while it holds
  stick(run) {
    const T = run.terrain, body = run.car.body, list = Vehicle._near; let held = 0, off = 0;
    for (const w of run.car.wheels) {
      if (w.contact) { if (MATS[w.contact].stick > 0.3) held += 1 - w.clog; continue; }
      off++;
      const R = w.r + STICKY.far; let best = STICKY.far, k = -1;
      for (const s of T.near(w.x - R, w.y - R, w.x + R, w.y + R, list)) {
        const ex = w.x - T.x0[s], ey = w.y - T.y0[s], t = ex * T.ny[s] - ey * T.nx[s], d = ex * T.nx[s] + ey * T.ny[s] - w.r;
        if (t >= -0.05 && t <= T.len[s] + 0.05 && d > -0.05 && d < best) { best = d; k = s; }
      }
      if (k < 0) continue;
      const f = Surfaces.hold(run.gearPart, MATS[T.mat[k]], w.area, w.clog) * (1 - Math.max(0, best) / STICKY.far);
      w.fx -= T.nx[k] * f; w.fy -= T.ny[k] * f;
    }
    if (held > 0 && off > 0) body.tq -= body.w * body.I * STICKY.calm * Math.min(1, held);
  },
  _near: [],

  // after the step: loads, air time, turns
  after(run, world) {
    const car = run.car, body = car.body, dt = PHYS.dt, cs = world.contacts;
    for (const w of car.wheels) w.force = 0;
    let head = false, land = 0;
    for (let i = 0; i < world.count; i++) {
      const c = cs[i];
      if (c.sum <= 0) continue;
      if (c.b.kind === 'wheel') { c.b.force += c.sum / dt; if (-c.vn0 > land) land = -c.vn0; } else if (c.a && c.a.kind === 'wheel') { c.a.force += c.sum / dt; if (-c.vn0 > land) land = -c.vn0; }
      if ((c.sa && c.sa.tag === 'head') || (c.sb && c.sb.tag === 'head')) head = true;
    }
    let on = false;
    for (let i = 0; i < car.wheels.length; i++) {
      const w = car.wheels[i];
      w.load += (w.force - w.load) * Math.min(1, dt / 0.05);
      if (w.force > 1) on = true;
      w.susp = car.joints[i].pos;
      if (w.a > 1e4 || w.a < -1e4) { const k = Math.trunc(w.a / (2 * Math.PI)) * 2 * Math.PI; w.a -= k; w.pa -= k; }
    }
    car.headHit = head ? car.headHit + dt : 0;
    const was = car.grounded;
    if (on) {
      if (car.air > 0.35) { run.emit('airtime', { s: car.air }); if (car.air > run.best.air) run.best.air = car.air; }
      if (!was && land > 2) run.emit('land', { speed: land });
      car.air = 0; car.airTime = 0; car.grounded = true;
      // whole turns made in the air count when it stands on its wheels again
      if (body.c * car.wheels[0].ny > 0.3) {
        const t = Math.round((body.a - car.turned) / (2 * Math.PI));
        if (t !== 0) { car.turned += t * 2 * Math.PI; run.turns += Math.abs(t); run.emit('flip', { turns: t }); }
      }
    } else { car.air += dt; car.airTime = car.air; if (car.air > DRIVE.airDelay) car.grounded = false; }
  },
};
