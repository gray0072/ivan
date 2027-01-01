'use strict';

// Hill Courier — the machine as a drawing and as a body: turns a build (the garage's settings) into geometry, weight and
// figures, and says which builds are possible. No physics here: sim/vehicle.js makes the bodies from Build.geometry().
// Chassis coordinates: x forward, y up, origin in the middle between the axles at axle height at rest (with different
// wheels: at the mean of the two axle heights; the bed is level at rest).

const Build = {
  FIELDS: { length: 5, clearance: 5, wheelF: 5, wheelR: 5, bed: 3 },
  PLACES: ['front', 'mid', 'rear'],
  _cache: new Map(),

  default() {
    return { length: 2, clearance: 2, wheelF: 2, wheelR: 2, engineAt: 'front', engineHigh: false, energyAt: 'rear', energyHigh: false,
      bed: 1, engine: 'petrol', energy: 'tankS', gear: 'plain', gadget: null, spare: null, paint: 'red' };
  },

  key(b) {
    return `${b.length}${b.clearance}${b.wheelF}${b.wheelR}${b.bed}|${b.engineAt}${b.engineHigh ? '+' : '-'}${b.engine}|${b.energyAt}${b.energyHigh ? '+' : '-'}${b.energy}|${b.gear}|${b.gadget}|${b.spare}`;
  },

  // what is wrong with a build: [] or [{field, reason}]. Reasons: 'range' (no such setting), 'locked' (part not open yet),
  // 'fuel' (this engine needs another kind of energy), 'wheels' (they would touch), 'bed' (no room left for cargo).
  // openParts: a list or a Set of part ids; leave it out to allow everything.
  check(b, openParts) {
    const out = [], open = openParts && (openParts instanceof Set ? openParts : new Set(openParts));
    for (const f in Build.FIELDS) if (!Number.isInteger(b[f]) || b[f] < 0 || b[f] >= Build.FIELDS[f]) out.push({ field: f, reason: 'range' });
    for (const f of ['engineAt', 'energyAt']) if (!Build.PLACES.includes(b[f])) out.push({ field: f, reason: 'range' });
    for (const f of ['engine', 'energy', 'gear']) {
      if (!Object.hasOwn(PARTS[f], b[f])) out.push({ field: f, reason: 'range' });
      else if (open && !open.has(b[f])) out.push({ field: f, reason: 'locked' });
    }
    for (const [f, table] of [['gadget', PARTS.gadget], ['spare', PARTS.gear]]) {
      if (b[f] == null) continue;
      if (!Object.hasOwn(table, b[f])) out.push({ field: f, reason: 'range' });
      else if (open && !open.has(b[f])) out.push({ field: f, reason: 'locked' });
    }
    if (out.some((e) => e.reason === 'range')) return out;
    if (PARTS.engine[b.engine].fuel !== PARTS.energy[b.energy].fuel) out.push({ field: 'energy', reason: 'fuel' });
    if (SHAPE.wheel[b.wheelF] + SHAPE.wheel[b.wheelR] + SHAPE.wheelGap > SHAPE.length[b.length]) out.push({ field: 'length', reason: 'wheels' });
    const g = Build.geometry(b);
    if (g.bed.x1 - g.bed.x0 < SHAPE.minBed) out.push({ field: 'bed', reason: 'bed' });
    return out;
  },

  // the nearest legal build (a new object)
  fix(build, openParts) {
    const d = Build.default(), b = Object.assign(d, build || {});
    const open = openParts && (openParts instanceof Set ? openParts : new Set(openParts));
    const def = Build.default();
    for (const f in Build.FIELDS) b[f] = Number.isFinite(b[f]) ? Utils.clamp(Math.round(b[f]), 0, Build.FIELDS[f] - 1) : def[f];
    for (const f of ['engineAt', 'energyAt']) if (!Build.PLACES.includes(b[f])) b[f] = def[f];
    b.engineHigh = !!b.engineHigh; b.energyHigh = !!b.energyHigh;
    const ok = (table, id) => id != null && Object.hasOwn(table, id) && (!open || open.has(id));
    for (const f of ['engine', 'gear']) if (!ok(PARTS[f], b[f])) b[f] = def[f];
    if (!ok(PARTS.gadget, b.gadget)) b.gadget = null;
    if (!ok(PARTS.gear, b.spare)) b.spare = null;
    const fuel = PARTS.engine[b.engine].fuel;
    if (!ok(PARTS.energy, b.energy) || PARTS.energy[b.energy].fuel !== fuel) {
      const same = Object.keys(PARTS.energy).filter((id) => PARTS.energy[id].fuel === fuel && (!open || open.has(id)));
      if (same.length) b.energy = same[0];
      else { b.engine = def.engine; b.energy = def.energy; }
    }
    // too short for its wheels: make it longer (the longest fits any wheels)
    while (b.length < 4 && SHAPE.wheel[b.wheelF] + SHAPE.wheel[b.wheelR] + SHAPE.wheelGap > SHAPE.length[b.length]) b.length++;
    for (let i = 0; i < 6; i++) {
      const g = Build.geometry(b);
      if (g.bed.x1 - g.bed.x0 >= SHAPE.minBed) break;
      if (b.length < 4) b.length++; else if (b.energyHigh) b.energyHigh = false; else b.engineHigh = false;
    }
    return b;
  },

  // see spec/contracts.md. The result is cached and must not be changed by the caller.
  geometry(b) {
    const key = Build.key(b);
    let g = Build._cache.get(key);
    if (g) return g;
    if (Build._cache.size > 400) Build._cache.clear();
    Build._cache.set(key, g = Build._make(b));
    return g;
  },

  _make(b) {
    const S = SHAPE, W = S.length[b.length], clear = S.clearance[b.clearance], rF = S.wheel[b.wheelF], rR = S.wheel[b.wheelR];
    const yRoad = -(rF + rR) / 2;                      // the road at rest
    const axleF = { x: W / 2, y: yRoad + rF }, axleR = { x: -W / 2, y: yRoad + rR };
    const x0 = -W / 2 - S.overhang, x1 = W / 2 + S.overhang, belly = yRoad + clear, top = belly + S.frameH;
    const engine = PARTS.engine[b.engine], energy = PARTS.energy[b.energy], gear = PARTS.gear[b.gear];
    const parts = [];                                  // {m, x, y, w, h} for the centre of mass and the inertia
    const chassis = [];
    const rect = (ax, ay, bx, by) => [[ax, ay], [bx, ay], [bx, by], [ax, by]];

    // the frame: its lower corners rise at the ends
    const ch = Math.min(S.chamfer, S.frameH * 0.7);
    chassis.push([[x0 + ch * 1.6, belly], [x1 - ch * 1.6, belly], [x1, belly + ch], [x1, top], [x0, top], [x0, belly + ch]]);
    parts.push({ m: MASS.frame + MASS.framePerM * W, x: 0, y: belly + S.frameH / 2, w: x1 - x0, h: S.frameH });

    // from the front: hood, cab, (high boxes in the middle), bed, rear wall, (high boxes at the rear)
    const hoodL = Math.max(0.3, S.hoodShare * (x1 - x0)), hoodTop = top + S.hoodH;
    const cab = { x: x1 - hoodL - S.cabW, y: top, w: S.cabW, h: S.cabH };
    chassis.push([[x1 - hoodL, top], [x1 - 0.04, top], [x1 - 0.04, hoodTop - 0.1], [x1 - hoodL, hoodTop]]);
    chassis.push([[cab.x, top], [cab.x + cab.w, top], [cab.x + cab.w, hoodTop], [cab.x + cab.w - 0.12, top + S.cabH], [cab.x, top + S.cabH]]);
    parts.push({ m: MASS.hood, x: x1 - hoodL / 2, y: top + S.hoodH / 2, w: hoodL, h: S.hoodH });
    parts.push({ m: MASS.cab, x: cab.x + cab.w / 2, y: top + S.cabH * 0.45, w: cab.w, h: S.cabH });
    const head = { x: cab.x + cab.w * 0.42, y: top + S.cabH + S.headR * 0.85, r: S.headR };
    parts.push({ m: MASS.driver, x: head.x, y: top + S.cabH * 0.7, w: 0.3, h: 0.7 });

    // the engine and the energy at their places; both at one place stand side by side (high in front: one on the other)
    let bedX1 = cab.x, bedX0 = x0, frontHigh = hoodTop, midHigh = 0, rearHigh = 0;
    const boxes = {};
    const place = (name, part, at, high, other) => {
      const [w, h] = part.box, same = other.at === at && !!other.high === !!high;
      let x, y;
      if (!high) {
        x = at === 'front' ? x1 - Math.max(hoodL, 0.44) / 2 - 0.02 : at === 'mid' ? 0 : x0 + 0.36;
        if (same) x += (name === 'engine' ? 1 : -1) * 0.27 * (at === 'front' ? 1 : 1) - (at === 'front' ? 0.2 : at === 'rear' ? -0.2 : 0);
        y = belly + Math.max(S.frameH * 0.5, h / 2 - 0.02);
      } else if (at === 'front') {
        x = x1 - hoodL / 2 - 0.02; y = frontHigh + h / 2 - 0.05; frontHigh = y + h / 2;
      } else if (at === 'mid') {
        x = cab.x - S.highBox * (midHigh + 0.5); y = top + 0.12 + h / 2; midHigh++;
      } else {
        x = x0 + S.highBox * (rearHigh + 0.5); y = top + 0.12 + h / 2; rearHigh++;
      }
      // a high box stands upright where the bed has to give way
      const bw = high && at !== 'front' ? Math.min(w, S.highBox - 0.04) : w, bh = high && at !== 'front' ? w * h / bw : h;
      const cy = high && at !== 'front' ? top + bh / 2 : y;
      boxes[name] = { x, y: cy, w: bw, h: bh, at, high: !!high };
      parts.push({ m: part.mass, x, y: cy, w: bw, h: bh });
      if (high) chassis.push(rect(x - bw / 2, cy - bh / 2, x + bw / 2, cy + bh / 2));
    };
    place('engine', engine, b.engineAt, b.engineHigh, { at: b.energyAt, high: b.energyHigh });
    place('energy', energy, b.energyAt, b.energyHigh, { at: b.engineAt, high: b.engineHigh });
    bedX1 -= midHigh * S.highBox;
    bedX0 += rearHigh * S.highBox + S.wallT;

    const wall = S.bedWall[b.bed];
    chassis.push(rect(bedX0 - S.wallT, top, bedX0, top + wall));
    parts.push({ m: MASS.bedWall[b.bed], x: (bedX0 + bedX1) / 2, y: top + wall / 2, w: Math.max(0.1, bedX1 - bedX0), h: wall });
    const bed = { x0: bedX0, x1: bedX1, y: top, wall };

    parts.push({ m: MASS.legPerM * clear, x: 0, y: (belly + yRoad + (rF + rR) / 2) / 2, w: W, h: 0.2 });
    if (gear.mass) parts.push({ m: gear.mass, x: 0, y: 0, w: W, h: 0.3 });
    if (b.gadget) {
      const m = GADGET[b.gadget].mass;
      parts.push(b.gadget === 'winch' ? { m, x: x1 - 0.1, y: belly + 0.15, w: 0.2, h: 0.2 }
        : b.gadget === 'booster' ? { m, x: x0 + 0.05, y: top - 0.1, w: 0.4, h: 0.2 }
          : b.gadget === 'wing' ? { m, x: x0 + 0.3, y: top + 0.6, w: 0.6, h: 0.1 }
            : { m, x: 0, y: belly + 0.05, w: W * 0.6, h: 0.15 });
    }

    // the chassis body: mass, centre, inertia
    let m = 0, cx = 0, cy = 0;
    for (const p of parts) { m += p.m; cx += p.m * p.x; cy += p.m * p.y; }
    cx /= m; cy = cy / m + MASS.lift;
    let I = 0;
    for (const p of parts) I += p.m * ((p.w * p.w + p.h * p.h) / 12 + (p.x - cx) ** 2 + (p.y - cy) ** 2);

    // the wheels: [0] front, [1] rear, then the road wheels inside a track
    const wm = (r) => (MASS.axle + MASS.wheelPerR2 * r * r) * gear.wheelMass;
    const wheels = [{ x: axleF.x, y: axleF.y, r: rF, driven: true, mass: wm(rF) }, { x: axleR.x, y: axleR.y, r: rR, driven: true, mass: wm(rR) }];
    if (gear.roadR) {
      const free = W - rF * 0.8 - rR * 0.8, n = Math.max(1, Math.round(free / gear.roadGap) - 0), r = Math.min(gear.roadR, rF, rR);
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + rR * 0.8 + free * (i + 0.5) / n;
        wheels.push({ x, y: yRoad + r + 0.005, r, driven: true, road: true, mass: 9 });
      }
    }
    let wM = 0, tx = m * cx, ty = m * cy;
    for (const w of wheels) { wM += w.mass; tx += w.mass * w.x; ty += w.mass * w.y; }
    const mass = m + wM;

    let height = Math.max(head.y + head.r, bed.y + wall);
    for (const poly of chassis) for (const p of poly) height = Math.max(height, p[1]);
    return {
      size: Math.max(x1, W / 2 + rF) - Math.min(x0, -W / 2 - rR),      // the whole length, from wheel to wheel or from end to end
      wheelbase: W, clearance: clear, rF, rR, axleF, axleR, chassis, bed, cab, head,
      hood: { x: x1 - hoodL, y: top, w: hoodL - 0.04, h: S.hoodH },
      engineBox: boxes.engine, energyBox: boxes.energy,
      x0, x1, belly, road: yRoad, top,
      height: height - yRoad,                          // over the road, with the driver
      mass,                                            // everything, without cargo
      com: { x: cx, y: cy },                           // of the chassis body: what run.car.body.x, y is
      balance: { x: tx / mass, y: ty / mass },         // of the whole machine: what the garage draws
      bodyMass: m, inertia: I, wheels,
      travel: Math.min(DRIVE.travelMax, DRIVE.travelBase + DRIVE.travelPerClear * clear),
    };
  },

  // honest figures for the garage's gauges
  stats(b, upgrades) {
    const g = Build.geometry(b), up = upgradeValues(upgrades), e = PARTS.engine[b.engine], en = PARTS.energy[b.energy], gear = PARTS.gear[b.gear];
    const k = 1 + up.engine, rMean = (g.rF + g.rR) / 2;
    const pull = e.torque * gear.torque * k / rMean, topSpeed = e.omega * gear.omega * rMean * 0.95;
    const store = en.store * (1 + up.energy) * e.eff;
    const v = topSpeed * 0.6, perM = g.mass * PHYS.g * (MATS.grass.roll * gear.roll + 0.035) + DRIVE.airDrag * g.height * v * v + DRIVE.idlePower / v;
    const hy = g.balance.y - g.road, back = g.balance.x + g.wheelbase / 2, front = g.wheelbase / 2 - g.balance.x;
    return {
      mass: g.mass, pull, power: pull * topSpeed * 0.5, topSpeed, range: store / perM,
      comHeight: hy, comX: g.balance.x, height: g.height, clearance: g.clearance, bedLength: g.bed.x1 - g.bed.x0,
      tipBack: Math.atan2(back, hy), tipFront: Math.atan2(front, hy),     // rad: the slope on which it tips over at rest
      climb: Math.atan(Math.min(MATS.grass.mu * gear.grip, Math.tan(Math.asin(Math.min(0.99, pull / (g.mass * PHYS.g)))))),
      pressure: Surfaces.pressure(b),                                     // kPa on soft ground
    };
  },

  // the blueprint this build is close to, or null
  shapeName(b) {
    const g = Build.geometry(b);
    for (const p of BLUEPRINTS) {
      let ok = !(p.maxMass && g.mass > p.maxMass) && !(p.minMass && g.mass < p.minMass);
      for (const f of ['length', 'clearance', 'wheelF', 'wheelR']) if (p[f] && (b[f] < p[f][0] || b[f] > p[f][1])) ok = false;
      if (ok) return p.id;
    }
    return null;
  },
};
