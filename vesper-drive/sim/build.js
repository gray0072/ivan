'use strict';

// Vesper Drive — a car with its parts turned into numbers: what the garage shows and what sim/car.js drives with.
// Build.stats(build) is the only place where parts become driving. Used by the garage, the Board, the car and the checks.

const BUILD_N = 32;            // steps of the torque table between 0 and the red line

const Build = {
  default(carId) {
    const parts = {};
    for (const p of PART_IDS) parts[p] = 0;
    return {
      car: CARS[carId] ? carId : 'pip', parts,
      kind: { turbo: 'small', gearbox: 'short', suspension: 'stiff', tyres: 'road' },
      tune: { gear: 0, height: 0, brake: 0, steer: 0, nitro: 0 },
      look: { front: 0, rear: 0, bonnet: 0, wing: 0, skirts: 0, wheels: 0, exhaust: 0, paint: { kind: 'gloss', a: '#e9e6dc', b: null }, pattern: null, patternColor: '#141a2b', glow: null, lamp: LAMP_COLOURS[0].hex, tint: 0 },
    };
  },

  // every technical part at one level (rivals, tests)
  level(carId, level, kind) {
    const b = Build.default(carId);
    for (const p of PART_IDS) b.parts[p] = level;
    if (kind) Object.assign(b.kind, kind);
    return b;
  },

  // the kind that works: only at level 3
  kindOf(build, part) {
    if ((build.parts[part] | 0) < 3 || !KINDS[part]) return null;
    return KINDS[part][build.kind && build.kind[part]] || KINDS[part][Object.keys(KINDS[part])[0]];
  },

  stats(build) {
    const C = CARS[build.car] || CARS.pip, P = build.parts, T = build.tune || {}, S = C.size;
    const lv = p => Utils.clamp(P[p] | 0, 0, 3), tune = k => Utils.clamp(+T[k] || 0, -1, 1);
    const up = v => 1 + (v - 1) * C.reach;                     // a part's effect on this car
    const electric = C.curve === 'electric';
    const kGear = Build.kindOf(build, 'gearbox'), kSusp = Build.kindOf(build, 'suspension'), kTyre = Build.kindOf(build, 'tyres') || KINDS.tyres.road;
    const kTurbo = lv('turbo') === 3 ? (build.kind && build.kind.turbo) || 'small' : 'mid';

    const mass = C.mass * up(PARTS.weight.mass[lv('weight')]);
    // engine: torque at BUILD_N + 1 points, without and with full boost
    const red = C.redline * Math.PI / 30, eng = up(PARTS.engine.power[lv('engine')]) / up(PARTS.gearbox.waste[lv('gearbox')]) * (kGear && !electric ? kGear.push : 1);
    let peak = 0;
    for (let i = 0; i <= 100; i++) peak = Math.max(peak, i / 100 * Utils.curve(CURVES[C.curve], i / 100));
    const maxNm = C.power * 1000 / (red * peak);
    const gain = PARTS.turbo.gain[lv('turbo')] * C.reach * (kTurbo === 'big' ? 1.35 : 1);
    const tb = new Float64Array(BUILD_N + 2), tt = new Float64Array(BUILD_N + 2);
    let power = 0, powerAt = 1;
    for (let i = 0; i <= BUILD_N; i++) {
      const x = i / BUILD_N, base = maxNm * eng * Utils.curve(CURVES[C.curve], x);
      const shape = electric ? 1 : kTurbo === 'small' ? Utils.curve([[0, 0.3], [0.25, 1.15], [0.6, 1.1], [1, 0.72]], x)
        : kTurbo === 'big' ? Utils.curve([[0, 0], [0.4, 0.1], [0.62, 0.9], [0.8, 1], [1, 1]], x)
        : Utils.curve([[0, 0.1], [0.4, 0.8], [0.65, 1], [1, 0.92]], x);
      tb[i] = base; tt[i] = base * gain * shape;
      const w = (tb[i] + tt[i]) * red * x;
      if (w > power) { power = w; powerAt = x; }
    }
    tb[BUILD_N + 1] = tb[BUILD_N]; tt[BUILD_N + 1] = tt[BUILD_N];

    // air drag from the top speed as bought; the top speed now from the power now
    const roll = 0.12, v0 = C.top / 3.6;
    const cAir = (C.power * 1000 / v0 - roll * C.mass) / (v0 * v0);
    let vTop = v0;
    for (let i = 0; i < 30; i++) vTop = Math.cbrt(Math.max(1, power - roll * mass * vTop) / cAir) * 0.5 + vTop * 0.5;

    // gears: speeds at the red line, first to last with shrinking steps
    const n = electric ? 1 : Math.min(6, C.gears + (lv('gearbox') >= 2 ? 1 : 0));
    const len = (kGear ? kGear.len : 1) * (1 + tune('gear') * TUNE.gear.size);
    const last = vTop * Utils.clamp(PHYS.gear.top * len, 0.93, 1.3) * (electric ? 1.05 : 1);
    const vg = [0];
    for (let i = 1; i <= n; i++) {
      const t = n > 1 ? (i - 1) / (n - 1) : 1;
      vg.push(n > 1 ? PHYS.gear.first * Math.pow(last / PHYS.gear.first, Math.pow(t, 0.84)) : last);
    }
    const torque = (x, boost) => { const p = Utils.clamp(x, 0, 1) * BUILD_N, i = p | 0, f = p - i; return tb[i] + (tb[i + 1] - tb[i]) * f + boost * (tt[i] + (tt[i + 1] - tt[i]) * f); };
    const force = (g, v, boost) => torque(v / vg[g], boost) * red / vg[g];
    const up1 = [0];                                            // speed of the change up out of each gear at full gas
    for (let g = 1; g <= n; g++) {
      let v = vg[g] * PHYS.gear.up;
      if (g < n) for (let x = 0.6; x < PHYS.gear.up; x += 0.01) if (force(g + 1, vg[g] * x, 1) >= force(g, vg[g] * x, 1)) { v = vg[g] * x; break; }
      up1.push(g < n ? v : Infinity);
    }

    // grip
    const mu = (C.grip + PARTS.tyres.grip[lv('tyres')] * C.reach);
    const long = mu * kTyre.long * 0.97;
    const height = tune('height');                              // low = more side grip, touches the ground earlier
    const side = mu * kTyre.side * up(PARTS.suspension.side[lv('suspension')]) * (kSusp ? kSusp.side : 1) * (1 - height * 0.012);
    const light = 1 + (1 - mass / C.mass) * 0.35;                 // a lighter car changes direction more willingly
    const slide = Utils.clamp(C.slide + kTyre.slide - tune('brake') * 0.12, 0, 1.2);
    const loose = Utils.clamp(C.loose + kTyre.loose + height * 0.08, 0, 1);
    const wDrive = PHYS.share[C.drive], pull = long * PHYS.g * wDrive;
    const brakeG = long * PHYS.g * C.brake * Math.min(1.13, up(PARTS.brakes.power[lv('brakes')])) * (1 - 0.03 * Math.abs(tune('brake'))) * PHYS.brake.all;

    const shot = 1 + tune('nitro') * TUNE.nitro.size;
    const c = {
      mass, tb, tt, red, vg, up: up1, n, cAir, roll, vTop, vMax: vTop * PHYS.cap,
      shift: electric ? 0 : PARTS.gearbox.time[lv('gearbox')], spool: PHYS.boost[kTurbo], turbo: gain > 0, electric,
      long, side: side * PHYS.tyre.lat, light, slide, loose, wet: kTyre.wet, down: C.down,
      driveF: C.drive === 'front' ? 1 : C.drive === 'all' ? 0.45 : 0, pull: wDrive, front: S.front,
      brake: brakeG, balance: Utils.clamp(0.62 + tune('brake') * TUNE.brake.size, 0.4, 0.8),
      quick: C.quick * up(PARTS.suspension.quick[lv('suspension')]) * (kSusp ? kSusp.quick : 1) * light * (1 + tune('steer') * TUNE.steer.size),
      rough: kSusp ? kSusp.rough : 0.08, land: kSusp ? kSusp.land : C.soft ? 1.35 : 1,
      hz: C.soft ? PHYS.body.hzSoft : kSusp === KINDS.suspension.soft ? PHYS.body.hzSoft : kSusp ? PHYS.body.hzStiff : PHYS.body.hz + lv('suspension') * 0.15,
      height: height * TUNE.height.size,
      nPush: PARTS.nitro.push[lv('nitro')] * shot, nTime: PARTS.nitro.time[lv('nitro')] / shot,
      lb: S.wb, lf: S.wb * (1 - S.front), lr: S.wb * S.front, tr: S.tr, wheel: S.r, hw: S.w / 2, hl: S.l / 2,
    };
    const table = [];
    for (let i = 2; i <= BUILD_N; i += 2) table.push([Math.round(i / BUILD_N * C.redline), Math.round(tb[i] + tt[i])]);
    const run = Build.run(c);
    const corner = c.side * (1 + c.down * 0.3);                    // side grip in g at about 140 km/h
    const st = {
      power: power / 1000, torque: table, redline: C.redline, powerAt: Math.round(powerAt * C.redline), mass, grip: corner, drag: cAir,
      top: run.top * 3.6, t100: run.t100, pull: run.pull, brake100: Build.stop(c), drift: slide, lamps: PARTS.lamps.range[lv('lamps')],
      gears: n, nitro: { push: c.nPush, time: c.nTime }, rating: 0, c,
    };
    st.rating = Build.rate(st);
    return st;
  },

  // torque at rpm x (0..1) and boost, from the tables
  torque(c, x, boost) {
    const p = (x < 0 ? 0 : x > 1 ? 1 : x) * BUILD_N, i = p | 0, f = p - i, a = c.tb, b = c.tt;
    return a[i] + (a[i + 1] - a[i]) * f + boost * (b[i] + (b[i + 1] - b[i]) * f);
  },

  // a start on a straight road worked out on paper with the same rules as Car.step (without nitro)
  run(c, points) {
    const dt = 1 / 60, max = c.long * PHYS.g * c.pull;
    let v = 0, t = 0, g = 1, wait = 0, boost = 0, t100 = 0, top = 0, ax = 0, t80 = 0, t160 = 0;
    for (; t < 90; t += dt) {
      if (wait > 0) wait -= dt;
      else if (g < c.n && v > c.up[g]) { g++; wait = c.shift; }
      boost += (1 - boost) * Math.min(1, dt / c.spool);
      const x = v / c.vg[g];
      let a = wait > 0 ? 0 : Build.torque(c, Math.max(x, c.electric ? 0 : PHYS.gear.clutch), boost) * c.red / c.vg[g] / c.mass;
      if (x > 1) a = 0;
      // rear wheels are pressed down by the push, as in Car.step
      const press = c.driveF === 0 ? 1 + Math.min(0.2, ax * PHYS.body.lean / (PHYS.g * c.lb)) * PHYS.tyre.transfer / (1 - c.front) : 1;
      a = Math.min(a, max * press) - c.roll - c.cAir * v * v / c.mass;
      ax += (a - ax) * Math.min(1, dt * 9);
      const was = v;
      v += a * dt;
      if (points) points.push([t, v * 3.6]);
      if (!t80 && v >= 22.2222) t80 = t + dt;
      if (!t100 && v >= 27.7778) t100 = t + dt;
      if (!t160 && v >= 44.4444) t160 = t + dt;
      if (v > top) top = v;
      if (t > 8 && wait <= 0 && t100 && v - was < 0.0004 * dt * 60) break;
    }
    return { t100: t100 || 99, top, pull: t160 ? t160 - t80 : 99 };   // pull: seconds from 80 to 160 km/h
  },

  // metres from 100 km/h to a stand on a dry road, with the engine and the air helping
  stop(c) {
    let v = 27.7778, s = 0;
    const dt = 1 / 120, x = PHYS.brake;
    while (v > 0.05) { v -= (c.brake + x.coast + (c.electric ? 1.6 : 1) * x.engine * 0.45 + c.roll + c.cAir * v * v / c.mass) * dt; s += v * dt; }
    return s;
  },

  // the dyno of the garage: power and torque over rpm, and the start: [seconds, km/h]
  dyno(build) {
    const st = Build.stats(build), c = st.c, curve = [], run = [];
    for (let i = 1; i <= BUILD_N; i++) { const nm = c.tb[i] + c.tt[i]; curve.push([Math.round(i / BUILD_N * st.redline), Math.round(nm * c.red * i / BUILD_N / 1000), Math.round(nm)]); }
    Build.run(c, run);
    return { curve, run, stats: st };
  },

  rate(st) {
    let sum = 0;
    const at = (key, v) => { const r = RATING[key]; sum += r[2] * Utils.clamp((v - r[0]) / (r[1] - r[0]), -0.2, 1.1); };
    at('t100', st.t100); at('top', st.top); at('corner', st.grip); at('brake', st.brake100); at('nitro', (st.nitro.push * st.nitro.time - 5.7) / 16);
    return Math.round(Utils.clamp(RATING.low + (RATING.high - RATING.low) * (sum - RATING.from) / (RATING.to - RATING.from), 1, 1000));
  },

  // how far the car is built, 0..100: technical parts 70, look 30
  percent(build) {
    let t = 0, l = 0;
    for (const p of PART_IDS) t += Utils.clamp(build.parts[p] | 0, 0, 3);
    const k = build.look;
    for (const p of LOOK_IDS) if (k[p]) l++;
    if (k.paint && (k.paint.kind !== 'gloss' || k.paint.b)) l++;
    if (k.pattern) l++;
    if (k.glow) l++;
    return Math.round(t / (PART_IDS.length * 3) * 70 + l / (LOOK_IDS.length + 3) * 30);
  },

  // price of one step: a technical part's level, a look part's item, 'paint' (level = kind), 'twotone', 'pattern' (id), 'glow', 'lamp' (hex), 'tint' (0..2), 'car'
  price(what, level, carId) {
    const cost = (CARS[carId] || CARS.pip).cost, round = v => Math.round(v / 10) * 10;
    if (PARTS[what]) return round((PARTS[what].levels[level] || { price: 0 }).price * cost);
    if (LOOK[what]) return round((LOOK[what].items[level] || { price: 0 }).price * (0.6 + 0.4 * cost));
    switch (what) {
      case 'paint': return PAINT_KINDS[level] ? PAINT_KINDS[level].price : 0;
      case 'twotone': return TWO_TONE.price;
      case 'pattern': { const p = PATTERNS.find(q => q.id === level); return p ? p.price : 0; }
      case 'glow': return GLOW.price;
      case 'lamp': { const p = LAMP_COLOURS.find(q => q.hex === level); return p ? p.price : 0; }
      case 'tint': return TINT.prices[level] || 0;
      case 'car': return CARS[carId] ? CARS[carId].price : 0;
    }
    return 0;
  },

  // points of the look, about 0..130; opens paints and guests, never speed
  style(build) {
    const k = build.look;
    let s = 0;
    for (const p of LOOK_IDS) { const it = LOOK[p].items[k[p] | 0]; if (it) s += it.style; }
    if (k.paint) s += (PAINT_KINDS[k.paint.kind] || PAINT_KINDS.gloss).style + (k.paint.b ? TWO_TONE.style : 0);
    if (k.pattern) { const p = PATTERNS.find(q => q.id === k.pattern); if (p) s += p.style; }
    if (k.glow) s += GLOW.style;
    const lamp = LAMP_COLOURS.find(q => q.hex === k.lamp);
    if (lamp) s += lamp.style;
    return s + (TINT.style[k.tint | 0] || 0);
  },
};
