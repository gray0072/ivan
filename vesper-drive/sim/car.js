'use strict';

// Vesper Drive — the car on the road: steering, tyres, drift, engine and gears, nitro, springs, jumps, walls, and cars
// against cars. Used by sim/world.js for the player (help, full step at PHYS.dt) and for bots (simple step at
// PHYS.dtSimple). No drawing, no sound: it only changes the car and emits events (shift, hit, land, nitro, driftStart,
// driftEnd, splash). The model:
//   grip   — two axles with a tyre curve each, plus a pull of the turning rate towards what the steering asks;
//   drift  — a state of its own: the steering and the gas ask for a body angle, the car turns to it and the road pulls it
//            round the bend. k (0..1) blends between the two, so a slide starts and ends without a jump.
// Signs: the body frame is (u forward, v right); r is the turning rate to the right (car.w = −r, as the heading grows to
// the left). car.slip is the angle of the nose to the right of the way it moves. Model: rotation.set(−pitch, a, roll, 'YXZ').

const MAX = (a, b) => (a > b ? a : b), MIN = (a, b) => (a < b ? a : b);      // of two numbers; Math.max leaves a number on the heap at every call until its caller is fully optimised
const CAR_HIT = [];                 // reused result of City.hits
const CAR_G = [0, 0, 0, 0];         // ground heights under the wheels, reused

const Car = {
  create(build, at, opt) {
    const stats = Build.stats(build), c = stats.c, o = opt || {};
    const wheel = (x, z) => ({ x, z, y: c.wheel, steer: 0, spin: 0, susp: 0, slip: 0, surface: 'asphalt' });
    const car = {
      build, stats, mass: c.mass, hw: c.hw, hl: c.hl, help: o.help === undefined ? 0.5 : o.help, simple: !!o.simple,
      wheels: [wheel(c.tr / 2, c.lf), wheel(-c.tr / 2, c.lf), wheel(c.tr / 2, -c.lr), wheel(-c.tr / 2, -c.lr)],
      drift: { on: false, angle: 0, time: 0, score: 0 },
      name: '', flash: false, home: null, landV: 0, flair: null,      // every field is named here or in place(): one shape for all cars, or a step makes kilobytes of garbage
      power: 1,                       // × the engine: the catch-up of a race, 0.94…1.06
    };
    return Car.place(car, at || { x: 0, y: 0, z: 0, a: 0 });
  },

  // puts the car somewhere, standing or rolling at at.speed; also after a fall into water
  place(car, at) {
    car.x = car.px = at.x; car.y = car.py = at.y || 0; car.z = car.pz = at.z; car.a = car.pa = at.a || 0;
    const v = at.speed || 0;
    car.vx = Math.sin(car.a) * v; car.vz = Math.cos(car.a) * v; car.vy = 0; car.w = 0; car.speed = v; car.slip = 0;
    car.pitch = car.roll = car.wp = car.wr = 0; car.ax = car.ay = 0;
    car.steer = 0; car.rpm = 0.12; car.gear = 1; car.shiftT = 0; car.sinceShift = 1; car.gasEase = 0; car.wasGas = 0; car.liftT = 0;
    car.nitro = 1; car.nitroOn = false; car.boost = 0; car.spinning = 0; car.air = 0; car.airT = 0; car.lastAir = 0;
    car.k = 0; car.dir = 0; car.endT = 0; car.dist = 0; car.draft = 0; car.hitT = 0; car.wallT = 0; car.tick = 0;
    car.wet = 0; car.braking = false; car.hand = false; car.water = 0; car.sunk = false; car.surface = 'asphalt'; car.road = -1;
    car.nx = 0; car.ny = 1; car.nz = 0; car.shakeP = 0; car.kick = 0; car.kickT = 0;      // kick: m/s² for kickT seconds, a good start or a good shift
    car.drift.on = false; car.drift.angle = car.drift.time = car.drift.score = 0;
    if (v) { const c = car.stats.c; while (car.gear < c.n && v > c.up[car.gear] * 0.92) car.gear++; car.rpm = MIN(1, v / c.vg[car.gear]); }
    for (const w of car.wheels) { w.steer = w.susp = w.slip = 0; w.comp = 0; w.y = car.stats.c.wheel; }
    return car;
  },

  // new parts on a car that stays where it is
  rebuild(car, build) {
    car.build = build; car.stats = Build.stats(build);
    const c = car.stats.c, w = car.wheels;
    car.mass = c.mass; car.hw = c.hw; car.hl = c.hl; car.gear = MIN(car.gear, c.n);
    w[0].x = w[2].x = c.tr / 2; w[1].x = w[3].x = -c.tr / 2; w[0].z = w[1].z = c.lf; w[2].z = w[3].z = -c.lr;
    return car;
  },

  // rewind: all that moves as a flat list of numbers; restore puts it back exactly
  KEYS: ['x', 'y', 'z', 'a', 'vx', 'vy', 'vz', 'w', 'speed', 'slip', 'pitch', 'roll', 'wp', 'wr', 'ax', 'ay', 'steer', 'rpm', 'gear', 'shiftT', 'sinceShift', 'gasEase', 'wasGas',
    'liftT', 'nitro', 'boost', 'spinning', 'air', 'airT', 'lastAir', 'k', 'dir', 'endT', 'dist', 'draft', 'hitT', 'wallT', 'tick', 'shakeP', 'nx', 'ny', 'nz', 'water', 'kick', 'kickT'],
  snapshot(car, out) {
    const s = out || [], K = Car.KEYS, d = car.drift;
    let n = 0;
    for (; n < K.length; n++) s[n] = car[K[n]];
    s[n++] = car.nitroOn ? 1 : 0; s[n++] = d.on ? 1 : 0; s[n++] = d.angle; s[n++] = d.time; s[n++] = d.score;
    for (let i = 0; i < 4; i++) { const w = car.wheels[i]; s[n++] = w.spin; s[n++] = w.susp; s[n++] = w.comp; s[n++] = w.steer; }
    return s;
  },
  restore(car, s) {
    const K = Car.KEYS, d = car.drift;
    let n = 0;
    for (; n < K.length; n++) car[K[n]] = s[n];
    car.nitroOn = !!s[n++]; d.on = !!s[n++]; d.angle = s[n++]; d.time = s[n++]; d.score = s[n++];
    for (let i = 0; i < 4; i++) { const w = car.wheels[i]; w.spin = s[n++]; w.susp = s[n++]; w.comp = s[n++]; w.steer = s[n++]; w.y = car.stats.c.wheel + w.susp; }
    car.px = car.x; car.py = car.y; car.pz = car.z; car.pa = car.a; car.sunk = false;
    return car;
  },

  // the most the front wheels turn at speed V: the ideal bend for the grip there is, and a little more
  lock(car, V) {
    const c = car.stats.c, P = PHYS.steer;
    const ideal = Math.atan(c.lb * c.side * PHYS.g / MAX(V * V, 1));
    return MIN(P.lock, ideal + P.extra + (P.extraHelp - P.extra) * car.help);
  },
  // the steering input that gives a bend of this curvature (1/m, + = right); for bots
  steerFor(car, curve) {
    const c = car.stats.c, V = Math.abs(car.speed), use = MIN(1, V * V * Math.abs(curve) / (c.side * PHYS.g));
    return Utils.clamp((Math.atan(c.lb * curve) + Math.sign(curve) * use * 0.02) / Car.lock(car, V), -1, 1);
  },
  // side grip in m/s² where the car is now
  sideGrip(car) { const c = car.stats.c; return c.side * PHYS.g * Car.surfaceGrip(c, car.surface, car.wet) * Car.down(c, Math.abs(car.speed)); },
  down(c, V) { const q = V / 70; return 1 + c.down * MIN(1.6, q * q); },

  surfaceGrip(c, name, wet) {
    const s = PHYS.surface[name] || PHYS.surface.asphalt;
    let g = s.grip;
    if (s.loose) { g += (0.97 - g) * c.loose * 0.75; if (c.wet < 0.9) g *= 0.9; }
    else if (name === 'wet') g *= c.wet;
    else {
      if (s.rough) g *= 1 - s.rough * c.rough;
      if (wet > 0) g *= 1 + (PHYS.wetGrip * c.wet - 1) * wet;
    }
    return g;
  },

  // side force of a tyre as a share of its best, by slip angle / peak angle: up to 1, then a soft fall
  curve(x) {
    const a = x < 0 ? -x : x;
    const f = a < 1 ? a * (1.5 - 0.5 * a * a) : 1 - PHYS.tyre.fall * MIN(1, (a - 1) / 3);
    return x < 0 ? -f : f;
  },

  step(car, input, dt, env) {
    const c = car.stats.c, T = PHYS.tyre, D = PHYS.drift, help = car.help, city = env.city, wet = env.wet || 0;
    car.px = car.x; car.py = car.y; car.pz = car.z; car.pa = car.a; car.wet = wet; car.tick++;
    const gas = Utils.clamp(input.gas || 0, 0, 1), foot = Utils.clamp(input.brake || 0, 0, 1), hand = !!input.hand;
    const want = Utils.clamp(input.steer || 0, -1, 1);
    let sin = Math.sin(car.a), cos = Math.cos(car.a);
    let u = car.vx * sin + car.vz * cos, v = -car.vx * cos + car.vz * sin, r = -car.w;
    const V = Math.sqrt(u * u + v * v), speed0 = u;

    // ---- the ground ----
    const wh = car.wheels;
    let onF, onR, gripF, gripR, roll;
    if (car.simple) {
      const Q = City.Q; Q[0] = car.x; Q[1] = car.z; Q[2] = car.y + 0.6; const g = City.groundQ(city, false);
      car.nx = g.nx; car.ny = g.ny; car.nz = g.nz; car.surface = g.surface; car.road = g.road; car.water = MAX(0, (g.water || 0) - MAX(0, car.y - g.y));
      onF = onR = Car.bounceSimple(car, c, g.y, dt);
      gripF = gripR = Car.surfaceGrip(c, car.surface, wet);
      const s = PHYS.surface[car.surface] || PHYS.surface.asphalt; roll = (s.drag + (s.fast && V > PHYS.soft ? s.fast * (V - PHYS.soft) : 0)) * (1 - 0.7 * c.loose);
      for (let i = 0; i < 4; i++) wh[i].surface = car.surface;
    } else {
      roll = 0; gripF = 0; gripR = 0;
      let water = 0;
      for (let i = 0; i < 4; i++) {
        const w = wh[i], Q = City.Q; Q[0] = car.x + w.z * sin + w.x * cos; Q[1] = car.z + w.z * cos - w.x * sin; Q[2] = car.y + 0.6; const g = City.groundQ(city, false);
        CAR_G[i] = g.y; w.surface = g.surface;
        if (g.water > water) water = g.water;
        if (i === 0) { car.nx = g.nx; car.ny = g.ny; car.nz = g.nz; car.road = g.road; }
        const s = PHYS.surface[g.surface] || PHYS.surface.asphalt, gr = Car.surfaceGrip(c, g.surface, wet);
        roll += (s.drag + (s.fast && V > PHYS.soft ? s.fast * (V - PHYS.soft) : 0)) * 0.25 * (1 - 0.7 * c.loose);
        if (i < 2) gripF += gr * 0.5; else gripR += gr * 0.5;
      }
      car.surface = wh[2].surface; car.water = water > 0 ? MAX(0, water - MAX(0, car.y - (CAR_G[0] + CAR_G[3]) / 2)) : 0;      // a car in the air above a canal is not in it
      // the slope from the four wheels: calmer than the normal of one point
      const f = (CAR_G[0] + CAR_G[1] - CAR_G[2] - CAR_G[3]) / (2 * c.lb), l = (CAR_G[0] + CAR_G[2] - CAR_G[1] - CAR_G[3]) / (2 * c.tr);
      if (Math.abs(f) < 1 && Math.abs(l) < 1) { car.nx = -(f * sin + l * cos); car.nz = -(f * cos - l * sin); car.ny = 1 / Math.sqrt(1 + f * f + l * l); car.nx *= car.ny; car.nz *= car.ny; }
      const on = Car.springs(car, c, dt);
      onF = on & 3 ? 1 : 0; onR = on & 12 ? 1 : 0;
    }
    const onRoad = onF || onR;
    if (onRoad) {
      if (car.airT > 0.16) { car.lastAir = car.airT; Events.emit('land', { car, force: car.landV || 0 }); }
      car.airT = car.air = 0;
    } else { if (car.airT === 0 && car.surface !== 'metal') car.vy = MIN(car.vy, MAX(PHYS.air.hop, V * PHYS.air.rise)); car.airT += dt; car.air = car.airT; }

    // ---- the steering: a keyboard's −1, 0, 1 becomes a hand that moves; slower at speed ----
    {
      const S = PHYS.steer, t = MIN(1, V / 60);
      let rate = (S.rateLow + (S.rateHigh - S.rateLow) * t) * c.quick;
      if (car.steer * want < 0 || Math.abs(want) < Math.abs(car.steer)) rate *= S.back;
      car.steer = Utils.toward(car.steer, want, rate * dt);
    }
    const steer = car.steer, lock = Car.lock(car, V), delta = steer * lock;

    // ---- gas, brake and gears ----
    let push = 0, brake = 0;                    // N, m/s²
    if (gas < 0.3 && car.wasGas > 0.5) car.liftT = 0.45;
    car.wasGas += (gas - car.wasGas) * MIN(1, dt * 12);
    if (car.liftT > 0) car.liftT -= dt;
    const back = car.gear < 0;
    if (back) { if (gas > 0.05 && u > -0.8) car.gear = 1; } else if (foot > 0.3 && gas < 0.1 && u < 0.5 && u > -3 && V < 3 && !hand) { car.gear = -1; car.shiftT = 0; }
    car.sinceShift += dt;
    if (car.gear < 0) {
      if (gas > 0.05) brake = gas * c.brake;
      else if (foot > 0 && u > -PHYS.brake.reverse) push = -foot * PHYS.brake.reverseG * c.mass;
      car.rpm += (MIN(1, 0.15 + Math.abs(u) / PHYS.brake.reverse * 0.6) - car.rpm) * MIN(1, dt * 10);
      car.boost = MAX(0, car.boost - dt / PHYS.boost.off);
    } else {
      push = Car.engine(car, c, input, gas, u, V, hand, dt) * car.power;
      brake = foot * c.brake;
    }
    car.braking = car.gear < 0 ? gas > 0.05 : foot > 0.05;
    car.hand = hand;

    // ---- nitro ----
    const N = PHYS.nitro;
    let nitro = 0;
    const nOn = !!input.nitro && car.gear > 0 && car.nitro > (car.nitroOn ? 0 : N.min) && foot < 0.2 && V > 2;
    if (nOn !== car.nitroOn) { car.nitroOn = nOn; Events.emit('nitro', { car, on: nOn }); }
    if (nOn) {
      car.nitro = MAX(0, car.nitro - dt / c.nTime);
      nitro = c.nPush * Utils.clamp((c.vTop * N.over - V) / (c.vTop * N.fade), 0, 1);
    } else if (V > 5) car.nitro = MIN(1, car.nitro + dt * (N.idle + (car.drift.on ? N.drift : 0) + (onRoad ? 0 : N.air)));

    // ---- forces in the body frame ----
    let au = 0, av = 0, ar = 0, spin = 0;
    const g = PHYS.g, down = Car.down(c, V), k0 = car.k;
    const slipNow = V > 2 ? -Math.atan2(v, u) : 0;       // the nose to the right of the way
    if (onRoad) {
      // the weight on the axles, as far as the grip feels it
      const shift = Utils.clamp(car.ax * PHYS.body.lean / (g * c.lb), -0.2, 0.2) * T.transfer;
      const nF = MAX(0.1, 1 - shift / c.front), nR = MAX(0.1, 1 + shift / (1 - c.front));
      const slack = c.slide * (car.liftT > 0 && gas < 0.3 ? T.lift : 0) * (1 - 0.6 * help);
      const capF = c.side * g * down * gripF * nF * onF, capR = c.side * g * down * gripR * nR * onR * (T.rearF - T.rearSlide * c.slide - slack);

      // lengthwise: what the driven wheels can take, the rest spins them
      const limit = c.long * g * down * c.pull * (gripF * c.driveF + gripR * (1 - c.driveF)) * (c.driveF === 0 ? nR : 1);
      let drive = push / c.mass;
      if (Math.abs(drive) > limit) { spin = MIN(1, Math.abs(drive) / limit - 1); drive = Math.sign(drive) * limit * (1 - 0.08 * MIN(1, spin) * (1 - help)); }
      let stop = MIN(brake, c.long * g * down * MIN(gripF, gripR) * c.brake / (c.long * g));
      if (gas < 0.05 && car.gear > 0) stop += PHYS.brake.coast + (c.electric ? 1.6 : 1) * PHYS.brake.engine * car.rpm * (car.shiftT > 0 ? 0 : 1) * (1 - k0);
      if (hand) stop += PHYS.brake.hand * gripR * (1 - 0.72 * k0);
      stop += c.roll + roll;
      if (car.water > PHYS.water.slow) stop += PHYS.water.drag * car.water * V * 0.5;

      // the grip that braking and driving take from the sides; the help keeps some for the steering
      const share = 0.8 - 0.45 * help, qb = MIN(1, brake / (c.brake + 1e-6)), qd = MIN(1, Math.abs(push / c.mass) / (limit + 1e-6));
      const over = 1 + spin * (1 - help) * 0.5;
      const takeF = MIN(0.9, share * (qb * qb * 0.8 + (c.driveF > 0 ? c.driveF * qd * qd * 0.55 * over : 0)));
      const takeR = MIN(0.9, share * (qb * qb * 0.7 + (c.driveF < 1 ? (1 - c.driveF) * qd * qd * 0.6 * over : 0)) + (hand ? 0.45 : 0));

      // --- grip: two axles ---
      const base = Math.max(Math.abs(u), T.minU, Math.abs(v) * 0.6), cd = Math.cos(delta), sd = Math.sin(delta);
      const slipF = ((v + c.lf * r) * cd - u * sd) / base, slipR = (v - c.lr * r) / base;
      const fF = -capF * Car.curve(slipF / T.peak) * Math.sqrt(1 - takeF) * c.front, fR = -capR * Car.curve(slipR / T.peak) * Math.sqrt(1 - takeR) * (1 - c.front);
      let gu = -fF * sd * 0.5, gv = fF * cd + fR, gr = (c.lf * fF * cd - c.lr * fR) / PHYS.body.iz;
      const moving = u > 0 ? 1 : -1;
      // the turning rate the steering asks for, within the grip
      const most = capF / MAX(V, 3), ask = Utils.clamp(u * Math.tan(delta) / c.lb, -most, most);
      if (V > 1) gr += (ask - r) * PHYS.steer.assist * c.quick * (hand ? 0.3 : 1) * onF - r * PHYS.steer.yawDamp;
      // walking speed: the car follows its wheels
      const kin = V < T.kinematic && !(hand && V > 4) ? 1 - V / T.kinematic : 0;
      if (kin > 0) {
        const rr = u * Math.tan(delta) / c.lb, f = MIN(1 / dt, 22);
        gr += ((rr - r) * f - gr) * kin; gv += ((c.lr * rr - v) * f + u * r - gv) * kin; gu *= 1 - kin;
      }
      gu += drive;

      // --- drift: asked angle, pull round the bend ---
      let du = 0, dv = 0, dr = 0, k = k0;
      const wasOn = car.drift.on;
      if (!wasOn) {
        const byHand = hand && V > D.minV && u > 0 && (Math.abs(steer) > 0.2 || Math.abs(slipNow) > 0.1);
        const itself = V > D.minV + 1.5 && u > 0 && Math.abs(slipNow) > D.natural && Math.abs(slipR) > T.peak * 1.4;
        if (byHand || itself) {
          car.drift.on = true; car.drift.time = 0; car.drift.score = 0; car.endT = 0;
          car.dir = Math.abs(slipNow) > 0.14 ? Math.sign(slipNow) : Math.sign(steer) || 1;
          Events.emit('driftStart', { car, score: 0 });
        }
      }
      if (car.drift.on || k > 0) {
        const d = slipNow, dir = car.dir, toward = steer * dir, ease = Utils.clamp(Math.abs(d) / 0.26, 0, 1);
        const range = D.range + (D.rangeHelp - D.range) * help;
        let aim = dir * (D.base + D.baseSlide * c.slide) * (D.lift + (1 - D.lift) * MAX(gas, nOn ? 1 : 0)) * (1 - 0.8 * foot) * (toward < 0 ? 1 + 0.9 * toward : 1) + steer * range + (hand ? dir * D.hand : 0);
        aim = dir * Utils.clamp(aim * dir, -0.15, D.max);    // counter-steering ends the slide, it never throws it over by itself
        const pullSide = c.side * g * down * gripR * D.side * (D.lineMid + D.lineSteer * toward) * ease * Math.sign(d || dir);
        const scrub = c.side * g * gripR * D.scrub * Math.sin(MIN(1.57, Math.abs(d))) * (1 - 0.3 * MIN(1, c.slide));
        const along = drive * Math.cos(d) * D.push - scrub, iv = 1 / MAX(V, 3);
        const eu = u * iv, ev = v * iv;                    // the way it moves; to its right: (−ev, eu)
        du = eu * along - ev * pullSide; dv = ev * along + eu * pullSide;
        const rate = pullSide * iv + D.follow * c.quick * (aim - d);
        dr = (rate - r) * D.yaw;
        car.drift.angle = d;
        if (car.drift.on) {
          car.drift.time += dt; car.drift.score += Math.abs(d) * V * dt;
          // thrown to the other side: steer over with the handbrake
          if (Math.abs(d) < 0.14 && steer * dir < -0.4 && hand) { car.dir = -dir; car.endT = 0; }
          if (Math.abs(d) < D.end && !hand) car.endT += dt; else car.endT = 0;
          if (car.endT > 0.14 || (d * car.dir < 0.02 && toward < 0 && !hand && car.drift.time > 0.4) || V < D.keepV || Math.abs(d) > 1.75) Car.endDrift(car);
        }
      }
      k = car.drift.on ? MIN(1, k + D.in * dt) : MAX(0, k - D.out * dt);
      car.k = k;
      au = gu + (du - gu) * k; av = gv + (dv - gv) * k; ar = gr + (dr - gr) * k;

      // brakes and rolling resistance work against the movement and never turn it round
      const s = V > 1e-4 ? MIN(stop, V / dt) / V : 0;
      if (k > 0.5 || V < 1.5) { au -= u * s; av -= v * s; } else au -= moving * MIN(stop, Math.abs(u) / dt);
      // slopes pull; a car that is left alone stands still
      const slope = g * car.ny, sx = car.nx * slope, sz = car.nz * slope;
      if (V < 0.5 && !push && Math.abs(car.nx) + Math.abs(car.nz) < 0.4) { au = -u / dt * 0.5; av = -v / dt * 0.5; ar = -r / dt * 0.5; }
      else { au += sx * sin + sz * cos; av += -sx * cos + sz * sin; }
      if (nitro) au += nitro;
      if (car.kickT > 0) { car.kickT -= dt; if (gas > 0.3) au += car.kick; }
    } else {
      // in the air: the nose may be turned a little, the body comes level
      if (car.drift.on) Car.endDrift(car);
      car.k = MAX(0, car.k - dt * 2);
      ar = (steer * 0.5 - r) * 1.6;
      if (nitro) au += nitro * 0.5;
    }
    // the air drags along the movement
    {
      if (!car.simple && env.others && car.tick % 8 === 0) car.draft += (Car.findDraft(car, env.others, sin, cos, V) - car.draft) * 0.25;
      let drag = c.cAir * V / c.mass * (1 - PHYS.draft.cut * car.draft);
      if (V > c.vMax) drag += (V - c.vMax) * 3 / V;
      au -= u * drag; av -= v * drag;
    }

    // ---- move ----
    const wx = au * sin - av * cos, wz = au * cos + av * sin;
    car.vx += wx * dt; car.vz += wz * dt;
    r += ar * dt;
    r = Utils.clamp(r, -4.5, 4.5);
    car.w = -r;
    car.a += car.w * dt;
    if (car.a > Math.PI) car.a -= Math.PI * 2; else if (car.a < -Math.PI) car.a += Math.PI * 2;
    car.x += car.vx * dt; car.z += car.vz * dt; car.y += car.vy * dt;
    if (!car.simple) { car.pitch += car.wp * dt; car.roll += car.wr * dt; }
    car.dist += V * dt;
    Car.walls(car, c, city, V, dt);

    // ---- what others read ----
    sin = Math.sin(car.a); cos = Math.cos(car.a);
    u = car.vx * sin + car.vz * cos; v = -car.vx * cos + car.vz * sin;
    car.speed = u;
    car.slip = Math.sqrt(u * u + v * v) > 2 ? (car.gear < 0 && u < 0 ? Math.atan2(v, -u) : -Math.atan2(v, u)) : 0;   // backing up is not a slide
    const f = MIN(1, dt * 9);
    car.ax += (Utils.clamp((u - speed0) / dt, -16, 16) - car.ax) * f; car.ay += (Utils.clamp(av, -18, 18) - car.ay) * f;
    if (!onRoad) { car.ax *= 1 - f; car.ay *= 1 - f; }
    car.spinning = spin;
    const counter = car.k > 0 ? Utils.clamp(delta * (1 - car.k) + car.k * (-car.slip * 0.75 + steer * 0.2), -0.62, 0.62) : delta;
    const side = MIN(1, Math.abs(car.slip) * 3.2 * (V > 4 ? 1 : 0));
    for (let i = 0; i < 4; i++) {
      const w = wh[i], driven = i < 2 ? c.driveF > 0 : c.driveF < 1;
      w.steer = i < 2 ? -counter : 0;                  // as rotation.y of the wheel: + = left
      const lockUp = hand && i > 1, extra = driven ? spin * 14 + car.k * gas * 9 : 0;
      w.spin += (lockUp ? 0 : (u + extra) / c.wheel) * dt;
      if (w.spin > 6283) w.spin -= 6283.1853;
      w.slip = onRoad ? MIN(1, Math.max(i < 2 ? side * 0.6 : side, driven ? spin : 0, lockUp && V > 3 ? 0.8 : 0, foot > 0.9 && help < 0.3 && V > 6 ? 0.35 : 0)) : 0;
    }
    if (car.water > 0.12 && V > 4 && car.tick % 30 === 0) Events.emit('splash', { car, x: car.x, z: car.z, force: V });
    if (car.water > PHYS.water.sunk) car.sunk = true;
    if (car.hitT > 0) car.hitT -= dt;
    return car;
  },

  endDrift(car) {
    const d = car.drift;
    d.on = false; car.endT = 0;
    Events.emit('driftEnd', { car, score: d.score, time: d.time });
  },

  // engine and gears: returns the push in N; keeps rpm, gear and boost. Changes are calm: a change up waits for the speed at
  // which the next gear pushes more, a change down for a speed well below it, and there is a pause between two.
  engine(car, c, input, gas, u, V, hand, dt) {
    const G = PHYS.gear, still = hand && V < 2;
    car.gasEase += (gas - car.gasEase) * MIN(1, dt * (gas > car.gasEase ? 5 : 0.9));
    if (car.gear === 0 && !still) car.gear = 1;
    if (still) {                                       // on the line: the engine turns free, the brake holds
      car.gear = 0;
      const to = 0.14 + gas * 0.62;
      car.rpm += (to - car.rpm) * MIN(1, dt * 6);
      car.boost = Utils.toward(car.boost, c.turbo ? gas * 0.5 : 0, dt / c.spool);
      return 0;
    }
    const v = car.k > 0.3 ? V : MAX(0, u);
    if (car.shiftT > 0) car.shiftT -= dt;
    else if (c.n > 1) {
      let to = car.gear;
      if (input.manual) {
        if (input.shift > 0 && to < c.n) to++;
        else if (input.shift < 0 && to > 1 && v < c.vg[to - 1] * 1.02) to--;
      } else if (car.airT === 0 && car.spinning < 0.35) {
        const want = G.calm + (1 - G.calm) * MIN(1, car.gasEase * 1.25);     // little gas: change up early
        if (to < c.n && gas > 0.05 && car.sinceShift > G.gap && v > c.up[to] * want && (car.k < 0.3 || v > c.vg[to] * 0.97)) to++;
        else if (car.sinceShift > (car.braking ? 0.2 : G.gap)) while (to > 1 && v < c.up[to - 1] * want * G.down) to--;
      }
      if (to !== car.gear) { Events.emit('shift', { car, gear: to, up: to > car.gear }); car.gear = to; car.shiftT = c.shift; car.sinceShift = 0; }
    }
    const x = v / c.vg[car.gear], cut = car.shiftT > 0;
    // the needle: from the wheels, held by the clutch at the start, flares with spinning wheels
    let to = MAX(x, 0.13);
    if (car.gear === 1 && !c.electric) to = MAX(to, 0.13 + (G.clutch - 0.13) * gas);
    to = MIN(1, to + (gas > 0.2 ? car.spinning * 0.12 + car.k * 0.07 : 0));
    car.rpm += (to - car.rpm) * MIN(1, dt * (cut ? 13 : 18));
    if (c.turbo || c.electric) car.boost = Utils.toward(car.boost, gas > 0.4 && (car.rpm > 0.2 || c.electric) ? gas : 0, dt / (gas > 0.4 ? c.spool : PHYS.boost.off));
    if (cut || gas <= 0 || x >= 1) return 0;
    return gas * Build.torque(c, MAX(x, c.electric ? 0 : G.clutch), car.boost) * c.red / c.vg[car.gear];
  },

  // four springs: moves vy, pitch and roll. Returns the wheels on the road as bits. Ground heights are in CAR_G.
  springs(car, c, dt) {
    const B = PHYS.body, g = PHYS.g, o = c.hz * 6.2832, k = o * o, damp = 2 * B.zeta * o, sag = g / k;
    const m = car.wheels, sp = car.pitch, sr = car.roll;
    let force = 0, mp = 0, mr = 0, on = 0, deep = 0;
    // rough roads shake the wheels, by the way driven, the same every time
    const V = Math.abs(car.speed), rough = (PHYS.surface[car.surface] || PHYS.surface.asphalt).rough * B.shake * MIN(1, V / 14) * (c.rough > 0.1 ? 1.3 : c.rough < 0.05 ? 0.6 : 1);
    for (let i = 0; i < 4; i++) {
      const w = m[i], bump = rough ? rough * Math.sin(car.dist * (1.9 + i * 0.37) + i * 1.7) : 0;
      let comp = CAR_G[i] + bump - (car.y + w.z * sp + w.x * sr);
      const rate = Utils.clamp((comp - w.comp) / dt, -B.rate, B.rate);
      w.comp = comp;
      const share = (i < 2 ? c.front : 1 - c.front) * 0.5;     // the weight this wheel carries
      if (comp > -sag) {
        on |= 1 << i;
        const f = MAX(0, share * (g + k * comp + damp * rate * (rate < 0 ? 0.8 : 1)));
        force += f; mp += w.z * f; mr += w.x * f;
      }
      if (comp > deep) deep = comp;
      const show = Utils.clamp(comp, -MIN(0.1, sag + 0.03), B.bump * 0.6);
      w.susp += (show - w.susp) * MIN(1, dt * 30);
      w.y = c.wheel + w.susp - c.height;
    }
    const wasAir = car.airT > 0;
    if (on && wasAir) car.landV = MAX(0, -car.vy);
    let pull = 1; if (!on) { pull = PHYS.air.g; if (car.ny < 0.97) pull += MAX(0, car.y - (CAR_G[0] + CAR_G[3]) / 2 - PHYS.air.near) * PHYS.air.down * MIN(1, (0.97 - car.ny) * 12); }
    car.vy += (force - g * pull) * dt;
    if (on) {
      // the body leans back when it pushes, forward when it brakes, out of the bend
      mp += car.ax * B.lean * 0.7; mr -= car.ay * B.lean * 0.55;
      car.wp += mp / B.ip * dt; car.wr += mr / B.ir * dt;
      car.wp *= 1 - MIN(1, 2.5 * dt); car.wr *= 1 - MIN(1, 3 * dt);
    } else {
      const s = MAX(6, Math.sqrt(car.vx * car.vx + car.vz * car.vz)), to = Utils.clamp(car.vy / s * 0.55, -0.28, 0.35), l = B.airLevel;
      car.wp += ((to - car.pitch) * l * 1.6 - car.wp) * MIN(1, l * dt); car.wr += (-car.roll * l * 1.6 - car.wr) * MIN(1, l * dt);
    }
    if (deep > B.bump) {                                // the stop: lift the body, no bounce
      car.y += (deep - B.bump) * 0.5;
      const f = (CAR_G[0] + CAR_G[1] - CAR_G[2] - CAR_G[3]) / (2 * c.lb), rise = Utils.clamp(f, -0.6, 0.6) * car.speed;
      if (deep > B.step || f > 0.6) car.vy = MIN(car.vy, B.hop); else if (car.vy < rise) car.vy = rise;      // so deep in one step is an edge, not a slope: it lifts, it does not throw
    }
    if (car.pitch > 0.6) { car.pitch = 0.6; car.wp = MIN(0, car.wp); } else if (car.pitch < -0.6) { car.pitch = -0.6; car.wp = MAX(0, car.wp); }
    if (car.roll > 0.5) { car.roll = 0.5; car.wr = MIN(0, car.wr); } else if (car.roll < -0.5) { car.roll = -0.5; car.wr = MAX(0, car.wr); }
    return on;
  },

  // one spring for a simple car; pitch and roll follow the ground
  bounceSimple(car, c, y, dt) {
    const B = PHYS.body, g = PHYS.g, o = B.hz * 6.2832, k = o * o, comp = y - car.y, w0 = car.wheels[0];
    const rate = Utils.clamp((comp - w0.comp) / dt, -B.rate, B.rate), on = comp > -g / k ? 1 : 0;
    for (let i = 0; i < 4; i++) { const w = car.wheels[i]; w.comp = comp; w.susp = Utils.clamp(comp, -0.08, 0.1); w.y = c.wheel + w.susp; }
    if (on && car.airT > 0) car.landV = MAX(0, -car.vy);
    car.vy += ((on ? MAX(0, g + k * comp + 2 * B.zeta * o * rate) : 0) - g * (on ? 1 : PHYS.air.g)) * dt;
    const sin = Math.sin(car.a), cos = Math.cos(car.a), ny = MAX(0.5, car.ny);
    const up = -(car.nx * sin + car.nz * cos) / ny, left = -(car.nx * cos - car.nz * sin) / ny;
    if (comp > B.bump) { car.y += (comp - B.bump) * 0.6; const rise = Utils.clamp(up, -0.6, 0.6) * car.speed; if (comp > B.step) car.vy = MIN(car.vy, B.hop); else if (car.vy < rise) car.vy = rise; }
    const f = MIN(1, dt * 10);
    car.pitch += ((on ? Utils.clamp(up + car.ax * 0.004, -0.5, 0.5) : 0) - car.pitch) * (on ? f : f * 0.2);
    car.roll += ((on ? Utils.clamp(left - car.ay * 0.005, -0.4, 0.4) : 0) - car.roll) * (on ? f : f * 0.2);
    return on;
  },

  // slipstream: 0..1 behind a car that goes the same way
  findDraft(car, others, sin, cos, V) {
    const D = PHYS.draft;
    let best = 0;
    if (V > 18) for (let i = 0; i < others.length; i++) {
      const o = others[i];
      if (o === car) continue;
      const dx = o.x - car.x, dz = o.z - car.z, f = dx * sin + dz * cos;
      if (f < 2 || f > D.len) continue;
      const s = Math.abs(-dx * cos + dz * sin);
      if (s > D.wide || o.vx * sin + o.vz * cos < V * 0.6) continue;
      best = MAX(best, (1 - f / D.len * 0.6) * (1 - s / D.wide * 0.5));
    }
    return best;
  },

  // solid things of the city: three circles along the body, out of the wall, along it, the nose turned with it
  walls(car, c, city, V, dt) {
    const W = PHYS.wall, rad = c.hw + W.skin, reach = c.hl - c.hw;
    const Q = City.Q; Q[0] = car.x; Q[1] = car.z; Q[2] = car.y; Q[3] = c.hl + 0.25;
    if (!City.hitsQ(city, CAR_HIT)) { car.wallT = MAX(0, car.wallT - dt * 0.3); return; }
    let worst = 0, hx = 0, hz = 0, kind = null, prop = null, touch = false;
    for (let j = 1; j >= -1; j--) {
      const sin = Math.sin(car.a), cos = Math.cos(car.a), off = j * reach;
      const x = car.x + sin * off, z = car.z + cos * off; Q[0] = x; Q[1] = z; Q[2] = car.y; Q[3] = rad; const n = City.hitsQ(city, CAR_HIT);
      for (let i = 0; i < n; i++) {
        const h = CAR_HIT[i];
        if (!(h.depth > 0)) continue;
        touch = true;
        const out = MIN(h.depth, 0.6);
        car.x += h.nx * out; car.z += h.nz * out;
        const vn = car.vx * h.nx + car.vz * h.nz;
        if (vn < 0) {
          const f = -vn;
          if (f > worst) { worst = f; hx = x - h.nx * rad; hz = z - h.nz * rad; kind = h.kind; prop = h.prop; }
          car.vx += h.nx * f * (1 + W.bounce); car.vz += h.nz * f * (1 + W.bounce);
          const tx = -h.nz, tz = h.nx, vt = car.vx * tx + car.vz * tz, lose = MIN(Math.abs(vt), f * W.rub);
          car.vx -= tx * Math.sign(vt) * lose; car.vz -= tz * Math.sign(vt) * lose;
        }
        // the nose turns along the wall, the way the car already leans; gas against a wall can never hold it there
        if (j !== 0) {
          const facing = (sin * h.nx + cos * h.nz) * j;           // −1: this end points straight at the wall
          if (facing < -0.04) {
            const side = sin * h.nz - cos * h.nx;                 // > 0: a smaller heading takes the nose away from the wall
            // head-on: stop, and let the driver reverse; who stays on the gas is turned away after a moment, to the side he steers to
            const on = MIN(1, MAX(0, car.wallT - W.hold) * 2), slow = facing < -0.94 ? 0.12 + 0.88 * on : 1;
            const turn = W.turn * slow * MIN(1, -facing * 1.6) * MIN(1, 0.25 + V / 12 + on * 0.5), pick = facing < -0.97 && car.wallT > W.hold && Math.abs(car.steer) > 0.2 ? car.steer * j : side;
            car.a += (pick > 0 ? -j : j) * turn * dt;
            car.w *= 1 - MIN(1, 8 * dt);
            // a knock turns the nose at once: about to the line of the wall, less when it was head-on
            if (vn < -0.5 && slow === 1) car.w = (side > 0 ? -j : j) * MIN(W.kick, Math.asin(MIN(1, -facing)) * 6);
          }
        }
      }
    }
    if (worst > 2 && car.vy > 0) car.vy *= MAX(0, 1 - worst / MAX(V, 1));      // who climbs into a wall is stopped, not thrown up along it
    if (touch || V < 1) car.wallT = MIN(1.6, car.wallT + dt); else car.wallT = MAX(0, car.wallT - dt * 0.3);      // pushed out for a step and still standing there is against the wall
    if (worst > W.event && car.hitT <= 0) { car.hitT = 0.18; Events.emit('hit', { car, force: worst, x: hx, z: hz, kind: kind || 'wall', prop }); }
  },
};

// Cars against cars. Every car is a line with round ends (hl, hw); needs x, y, z, a, vx, vz, w, mass, hl, hw. Pushes them
// apart by their weights, lets them slide along each other, and turns them a little. Call it once a step after all moved.
const Cars = {
  collide(list) {
    const n = list.length;
    let count = 0;
    for (let i = 0; i < n; i++) {
      const p = list[i];
      for (let j = i + 1; j < n; j++) {
        const q = list[j], dx = q.x - p.x, dz = q.z - p.z, far = p.hl + q.hl;
        if (dx > far || dx < -far || dz > far || dz < -far) continue;
        if (Math.abs(q.y - p.y) > PHYS.cars.high) continue;
        if (Cars.pair(p, q, dx, dz)) count++;
      }
    }
    return count;
  },
  pair(p, q, dx, dz) {
    // the closest points of the two middle lines
    const lp = p.hl - p.hw, lq = q.hl - q.hw, ax = Math.sin(p.a), az = Math.cos(p.a), bx = Math.sin(q.a), bz = Math.cos(q.a);
    const b = ax * bx + az * bz, d = ax * dx + az * dz, e = bx * dx + bz * dz, den = 1 - b * b;
    let s = den > 1e-4 ? Utils.clamp((d - b * e) / den, -lp, lp) : Utils.clamp(d * 0.5, -lp, lp), t = Utils.clamp(b * s - e, -lq, lq);
    s = Utils.clamp(b * t + d, -lp, lp);
    let nx = dx + bx * t - ax * s, nz = dz + bz * t - az * s, dist = Math.sqrt(nx * nx + nz * nz);
    const need = p.hw + q.hw;
    if (dist >= need) return false;
    if (dist < 1e-3) { const l = Math.sqrt(dx * dx + dz * dz) || 1; nx = l > 1e-3 ? dx / l : 1; nz = dz / l; dist = 0; } else { nx /= dist; nz /= dist; }
    const C = PHYS.cars, ip = 1 / p.mass, iq = 1 / q.mass, sum = ip + iq, deep = MIN(need - dist, 0.5);
    p.x -= nx * deep * ip / sum; p.z -= nz * deep * ip / sum; q.x += nx * deep * iq / sum; q.z += nz * deep * iq / sum;
    const rx = q.vx - p.vx, rz = q.vz - p.vz, vn = rx * nx + rz * nz;
    if (vn >= 0) return true;
    const imp = -vn * (1 + C.bounce) / sum;
    p.vx -= nx * imp * ip; p.vz -= nz * imp * ip; q.vx += nx * imp * iq; q.vz += nz * imp * iq;
    const tx = -nz, tz = nx, vt = rx * tx + rz * tz, rub = Utils.clamp(-vt / sum, -imp * C.rub, imp * C.rub);
    p.vx -= tx * rub * ip; p.vz -= tz * rub * ip; q.vx += tx * rub * iq; q.vz += tz * rub * iq;
    // a push at an end turns the car: heading grows for a force to its left at the front
    const tp = (az * nx - ax * nz) * s, tq = (bz * nx - bx * nz) * t;
    p.w += Utils.clamp(-tp * imp * ip * C.turn, -C.maxTurn, C.maxTurn) * 0.5; q.w += Utils.clamp(tq * imp * iq * C.turn, -C.maxTurn, C.maxTurn) * 0.5;
    if (-vn > C.event) {
      const x = p.x + ax * s + nx * p.hw, z = p.z + az * s + nz * p.hw;
      if (!(p.hitT > 0)) { p.hitT = 0.25; Events.emit('hit', { car: p, force: -vn, x, z, kind: 'car', other: q }); }
      if (!(q.hitT > 0)) { q.hitT = 0.25; Events.emit('hit', { car: q, force: -vn, x, z, kind: 'car', other: p }); }
    }
    return true;
  },
};
