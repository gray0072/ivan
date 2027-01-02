'use strict';

// Hill Courier — one run: puts the machine, the cargo and the road together, steps them in a fixed order, and decides when a
// run is over and why. The state it returns is described in spec/contracts.md "Run". Same build, track, seed and input:
// the same run, step by step.

const Sim = {
  DT: PHYS.dt,

  // { track, build, cargo: [kinds], difficulty: 'easy' | 'medium' | 'hard', upgrades, seed, quiet: no events }
  create(o) {
    const build = Object.assign(Build.default(), o.build), geometry = Build.geometry(build), track = o.track, up = upgradeValues(o.upgrades);
    const enginePart = PARTS.engine[build.engine], energyPart = PARTS.energy[build.energy], gearPart = PARTS.gear[build.gear], diff = DIFF[o.difficulty || 'medium'];
    const run = {
      t: 0, over: null, cause: null, causeX: 0, energy: 1, heat: 0, distance: 0, speed: 0, coins: 0, stars: [false, false, false], mailbox: -1,
      car: null, cargo: [], bridges: [], things: null, event: null, geometry, gear: build.gear, gadget: null, parcels: [], turns: 0,
      track, build, difficulty: o.difficulty || 'medium', diff, upgrades: o.upgrades || {}, up /* what the levels give: upgradeValues() */, seed: o.seed || track.seed || 1,
      enginePart, energyPart, gearPart, gravity: track.gravity || 1, airless: !!track.airless, lite: Math.sqrt(track.gravity || 1),      // lite: a jump takes 1 / lite² as long there, the spin in it is slower by lite
      torque: enginePart.torque * gearPart.torque * (1 + up.engine), omegaMax: enginePart.omega * gearPart.omega,
      store: energyPart.store * (1 + up.energy) * diff.energy, overheated: false,
      kinds: (o.cargo || []).concat(build.spare ? ['spare'] : []), cargoMass: 0, best: { air: 0 }, saved: null, quiet: !!o.quiet,
      dark: false, hot: 0, cold: 0, burn: 0, scorch: 0, inWater: 0, wetNow: false, splashed: 0, horn: false, bars: [], gas: 0, smother: false, lastLost: null, lastBroke: null, broke: false, bedWet: false, soaked: false, swam: false, low: false,
      world: null, terrain: null, rng: null, bot: null, stuck: null, gained: null, tip: 0, empty: 0, roofT: 0, flew: -99, short: -99,
      emit(name, data) { if (!run.quiet && run.t > 0) Events.emit(name, data); },
    };
    for (const k of run.kinds) run.cargoMass += CARGO[k].mass;
    run.terrain = new Terrain(track.chains);
    Sim._place(run, track.startX, null);
    return run;
  },

  // builds the world and lets the machine and its load settle at x
  _place(run, x, saved) {
    run.rng = Utils.rng(run.seed * 7919 + 13 + (run.mailbox + 1) * 104729);
    run.world = new World(run.terrain); run.world.gy = -PHYS.g * run.gravity;
    run.bot = null; run.over = null; run.cause = null; run.tip = 0; run.empty = 0; run.roofT = 0; run.flew = -99; run.short = -99; run.burn = 0; run.scorch = 0; run.drown = 0; run.heat = 0; run.overheated = false; run.lastLost = null; run.lastBroke = null; run.broke = false; run.bedWet = false; run.soaked = false;
    Hazards.create(run);
    Vehicle.create(run, x);
    Cargo.create(run, run.kinds, saved);
    run.stuck = { x, y: 0, t: 0 }; run.gained = Sim.fresh(x);
    const t = run.t, e = run.energy, quiet = run.quiet, none = { gas: 0, brake: 0.5 };
    run.quiet = true; run.settling = true;
    for (let i = Math.round(RULES.countdownSettle / PHYS.dt); i > 0; i--) Sim.step(run, none);
    for (const b of run.cargo) { b.shock = 0; b.peak = 0; if (!saved) b.hp = 1; else b.hp = saved[b.i].hp; }
    run.quiet = quiet; run.settling = false; run.t = t; run.energy = e; run.stuck.t = 0;
  },

  step(run, input) {
    const world = run.world, car = run.car;
    if (run.track.endless && Track.extend(run.track, car.body.x + 120)) { run.track.chains.forEach((c, i) => { if (i < run.terrain.chains.length) run.terrain.extend(i); else run.terrain.addChain(c); }); Hazards.sync(run); }
    if (!run.settling && !run.over) run.t += PHYS.dt;           // the clock of a finished run stands: a card is read without haste
    Hazards.before(run);
    if (run.up.catcher > 0 && !run.settling) Sim.attract(run);
    if (run.settling) { Vehicle.control(run, NO_INPUT); for (const j of car.joints) { j.motorTarget = 0; j.motorMax = 400; } } else Vehicle.control(run, input);
    Cargo.before(run);
    world.step(run._grip || (run._grip = (w) => Vehicle.grip(run, w)));
    Vehicle.after(run, world);
    Cargo.after(run, world);
    Hazards.after(run, world, run.settling ? NO_INPUT : input);
    run.speed = Math.hypot(car.body.vx, car.body.vy) * (car.speed < 0 ? -1 : 1);
    if (!run.settling && !run.over) Sim._judge(run, input);
  },

  // the coin catcher: coins near the machine jump to it, also out of the other way of a fork (nearly all the coins that are left lying
  // are there), and Hazards takes them when they arrive. Cans and parcels only from a little farther than without it, never through rock:
  // they may be the reward of a part. What was left behind (a return to a mailbox) goes back to its place
  attract(run) {
    const body = run.car.body, x = body.x, T = run.track;
    for (const q of run.things) {
      if (q.taken || q.type !== 'coin' && q.type !== 'can' && q.type !== 'parcel' || q.x < x - 30) continue;
      if (q.x > x + 30) break;
      const dx = Utils.clamp(q.x, body.x0, body.x1) - q.x, dy = Utils.clamp(q.y, body.y0, body.y1) - q.y, d = Math.hypot(dx, dy);
      if (q.home) { if (d > CATCHER.lost) { q.x = q.home[0]; q.y = q.home[1]; q.home = null; continue; } } else {
        if (d > RULES.grabCoin + CATCHER.reach * run.up.catcher * (q.type === 'coin' ? 1 : CATCHER.heavy)) continue;
        if (q.type !== 'coin' && (q.way !== undefined ? body.y < Track.heightOn(T.ways[q.way].road, q.x) : Track.wayAt(T, q.x, body.y))) continue;
        q.home = [q.x, q.y];
      }
      if (d < 0.01) continue;
      const k = CATCHER.speed * PHYS.dt / d;
      q.x += body.vx * PHYS.dt + dx * Math.min(1, k); q.y += body.vy * PHYS.dt + dy * Math.min(1, k);
    }
  },

  _judge(run, input) {
    const car = run.car, body = car.body, dt = PHYS.dt;
    if (body.x > run.distance) run.distance = body.x;
    if (body.x > run.track.finishX) {
      run.over = 'delivered'; run.endT = run.t; const c = Cargo.state(run);
      run.stars = [true, c.hp >= RULES.cargoStar, Math.floor(run.t) <= Math.floor(Sim.par(run))];      // whole seconds, as the clock shows them
      run.emit('delivered', { stars: run.stars }); return;
    }
    if (run.energy < 0.2 && !run.low) { run.low = true; run.emit('energyLow', {}); } else if (run.energy > 0.3) run.low = false;

    // on its back or on its nose
    const slope = Track.slopeAt(run.track, body.x, 0.6, body.y); let up = body.c * Math.cos(slope) + body.s * Math.sin(slope);
    if (run.gearPart.stick) for (const w of car.wheels) if (w.contact) { up = body.c * w.ny - body.s * w.nx; break; }      // on a wall: against the wall, not against the road below
    const hangs = !car.wheels[0].contact || !car.wheels[1].contact, lies = car.touching || (car.grounded && !run.gearPart.stick);
    if (up < RULES.tipUp && hangs && lies && (Math.hypot(body.vx, body.vy) < 1.6 || car.touching && !car.wheels[0].contact && !car.wheels[1].contact)) run.tip += dt * (Math.hypot(body.vx, body.vy) < 1.6 ? 1 : 0.75); else run.tip = Math.max(0, run.tip - dt * 2);
    if (run.tip > RULES.tipS) return Sim.fail(run, body.a - car.turned > 0 ? 'tipBack' : 'tipFront');

    // the cargo (while the machine lies on its back that is the cause, not the load that fell out)
    if (up > 0.35 && run.kinds.length) {
      if (!Cargo.enough(run)) { const out = run.lastLost, bad = run.lastBroke; run.broke = !!bad && (!out || bad.t >= out.t); return Sim.fail(run, run.soaked ? 'soaked' : 'cargo', run.broke ? bad.x : out ? out.x : body.x); }      // what ended it: a piece that fell out, or one that broke in the bed
    }
    // no energy and standing
    if (run.energy <= 0 && Math.abs(run.speed) < RULES.emptySpeed) { run.empty += dt; if (run.empty > RULES.emptyS) return Sim.fail(run, 'energy'); } else run.empty = 0;
    // pressing without getting anywhere
    const st = run.stuck, press = (input.gas || 0) > 0.5 || (input.brake || 0) > 0.5;
    for (let i = 0; i < run.world.count; i++) { const c = run.world.contacts[i]; if ((c.b.kind === 'car' || c.b.cat === CAT.cargo) && c.sum > 0 && !c.a && (c.ny < -0.5 || (c.ny < 0.35 && c.nx < 0 && run.terrain.chains[run.terrain.chain[c.seg]].way !== undefined && c.y > body.y - 0.1))) { run.roofT = 1; break; } }
    run.roofT = Math.max(0, run.roofT - dt * 0.4);
    // it flew too short and hit the front edge of the high way
    if (car.air > 0.12) run.flew = run.t;
    if (run.t - run.flew < 0.3) for (let i = 0; i < run.world.count; i++) { const c = run.world.contacts[i]; if (c.b.cat & (CAT.car | CAT.wheel) && c.sum > 0 && !c.a && c.nx < -0.5 && run.terrain.chains[run.terrain.chain[c.seg]].way !== undefined && run.track.ways[run.terrain.chains[run.terrain.chain[c.seg]].way].air) { run.short = run.t; break; } }
    if (Math.hypot(body.x - st.x, body.y - st.y) > RULES.stuckDist || (run.gadget && run.gadget.active && run.gadget.type === 'winch')) { st.x = body.x; st.y = body.y; st.t = 0; }
    else if (press) st.t += dt; else st.t = Math.max(0, st.t - dt * 0.5);
    const bar = Barriers.at(run);
    if (bar && bar.type === 'gate' && !run.over) { st.t = 0; run.gained = Sim.fresh(run.gained.x); }      // a gate decides for itself
    // at a wall there is another way: time to go back, and a word about it
    const wall = (st.t > 0.6 || car.rolls > 0) && Sim.atWall(run);
    if (wall) { run.told = run.told || {}; if (!run.told[wall.x0]) { run.told[wall.x0] = true; run.emit('wall', { x: wall.foot0, only: !!wall.main }); } }
    // tried again and again and not a step farther: an icy hill, a hill too steep
    if (Sim._nowhere(run, input)) return;
    if (st.t > RULES.stuckS * (wall && !wall.main ? 2.5 : 1)) Sim.fail(run, up < RULES.tipUp && hangs ? (body.a - car.turned > 0 ? 'tipBack' : 'tipFront') : Sim.why(run));
  },

  // The farthest point since the last mailbox, and what was tried there since. t: s with a pedal pressed, work: s a gadget pulled or pushed, from: the point a run-up began, or null,
  // vain: run-ups that came no farther, told: run.t of the word about it, or 0, y: as high as sticky wheels came up a wall there
  fresh: (x, y = -Infinity) => ({ x, y, t: 0, work: 0, from: null, vain: 0, told: 0 }),
  // no way on: first a word about it, then the run is over. Never while it still gains ground, and not while a gadget is at work. true: it is over
  _nowhere(run, input) {
    const car = run.car, body = car.body, dt = PHYS.dt, gas = (input.gas || 0) > 0.5, brake = (input.brake || 0) > 0.5, g = run.gadget, R = RULES; let far = run.gained;
    if (body.x > far.x + 0.5) { run.gained = Sim.fresh(body.x, body.y); return false; }
    if (run.gearPart.stick && body.y > far.y + 0.5 && car.wheels.some((w) => w.contact && w.ny < 0.7)) { run.gained = Sim.fresh(far.x, body.y); return false; }
    const works = g && (g.active && (g.type === 'winch' || g.type === 'booster') || g.type === 'spring' && g.hopT !== undefined && run.t - g.hopT < 1.6);
    const other = run.track.ways.some((w) => w.wall && !w.main && far.x > w.x0 && far.x < w.foot0 + 5);      // there the boards break under who rolls back
    if (works) far.work += dt; else if (gas || brake && !other) far.t += dt;
    // a run-up: some metres back (not a slide with the gas pressed), then forward again until it stops
    if (!gas && body.x < far.x - R.runUp && (far.from === null || body.x < far.from)) far.from = body.x;
    if (far.from !== null && body.x > far.from + R.runUp / 2 && body.vx < 0.3 && gas) { far.from = null; far.vain++; }
    // at a wall without another way two tries are enough, and the wall is the reason, whatever the wheels do at that moment
    if (far.t > R.wallS && Sim.reason(run) === 'wall') { Sim.fail(run, 'wall', far.x); return true; }
    const tries = far.from !== null;                                                                          // in the middle of a run-up
    if (!works && !other && !far.told && (!tries && far.t > R.noWayS || far.vain > 1 || far.t > R.giveUpS)) { far.told = run.t; run.emit('noWay', { x: far.x, cause: Sim.reason(run) }); }
    if (far.t + far.work > R.nowhereS || !works && !other && !tries && far.told && run.t - far.told > R.wordS && (far.t > R.giveUpS || far.vain > 1)) { Sim.fail(run, Sim.reason(run), far.x); return true; }
    return false;
  },
  // why it did not get farther than run.gained
  reason(run) {
    const x = run.gained.x;
    if (!run.gearPart.stick && run.track.walls.some((w) => x > w.foot0 - 6 && x < w.foot0 + 5)) return 'wall';
    return run.car.wheels.some((w) => w.contact === 'ice' || w.contact === 'glaze') || /^(ice|glaze)$/.test(Track.matAt(run.track, x)) ? 'grip' : run.track.ways.some((w) => w.air && x > w.x0 - 8 && x < w.x1 + 1) ? 'jump' : Sim.why(run, x);
  },

  // the way whose wall the machine stands at without wheels that climb it, or null
  atWall(run) {
    if (run.gearPart.stick) return null;
    const b = run.car.body;
    for (const w of Track.wallsOf(run.track)) if (b.x > w.foot0 - 2.5 && b.x < w.foot0 + 3 && b.y > Track.heightOn(w.road, w.x0) - 0.2) return w;
    return null;
  },

  // why a machine does not move although the pedal is pressed
  why(run, x) {
    const car = run.car; let load = 0, slip = 0, soft = null, off = 0;
    for (const w of car.wheels) {
      load += w.load; slip = Math.max(slip, Math.abs(w.slip));
      if (!w.contact) off++; else if (MATS[w.contact].soft && w.sink > w.r * 0.15) soft = w.contact;
    }
    if (car.stalled) return 'drown';
    { const q = Barriers.holds(run, x); if (q) return q.type === 'fence' ? 'fence' : q.bad; }
    if (Sim.atWall(run)) return 'wall';
    if (run.roofT > 0) return 'roof';
    const hung = car.touching && (off > 0 || load < run.geometry.mass * PHYS.g * run.gravity * 0.92);
    if (hung && !soft) return 'belly';
    if (soft) return soft;
    if (run.energy <= 0) return 'energy';
    for (const [x0, x1] of run.track.trenches) if (car.wheels[0].x > x0 && car.wheels[1].x < x1) return 'trench';
    return car.touching ? 'belly' : slip > 0.3 ? 'grip' : 'weak';
  },

  fail(run, cause, x) {
    if (run.over || run.settling) return;
    const at = x === undefined ? run.car.body.x : x;      // the short jump counts only as long as the machine is still at that opening
    if (run.t - run.short < 7 && run.track.ways.some((w) => w.air && at > w.x0 - 8 && at < w.x1 + 1) && ['tipFront', 'tipBack', 'roof', 'belly', 'weak', 'grip'].includes(cause)) cause = 'jump';
    run.over = 'failed'; run.cause = cause; run.causeX = at;
    run.emit('crash', { cause, x: run.causeX }); run.emit('failed', { cause, x: run.causeX });
  },

  checkpoint(run, q) {
    run.mailbox = q.i;
    run.saved = { x: q.x, energy: run.energy, cargo: run.cargo.map((b) => ({ hp: b.hp, lost: b.lost })) };
    run.emit('mailbox', { i: q.i, x: q.x });
  },
  // back to the last mailbox (or to the start): the same run goes on, its clock too
  respawn(run) {
    const s = run.saved;
    if (run.gadget && run.gadget.rope) run.gadget.rope = null;
    run.energy = s ? Math.max(s.energy, RULES.mailboxEnergy) : 1;
    run.t += RULES.respawnPenalty;
    if (!s) run.t = 0;
    Sim._place(run, s ? s.x : run.track.startX, s ? s.cargo.map((c) => ({ hp: c.lost ? c.hp : Math.max(c.hp, RULES.mailboxCargo), lost: c.lost })) : null);
  },
  // the spare running gear, changed at a mailbox: the machine is rebuilt where it stands
  swapGear(run) {
    const b = run.build;
    if (!b.spare || run.mailbox < 0 || Math.abs(run.car.body.x - run.saved.x) > 6 || Math.abs(run.speed) > 1) return false;
    run.build = Object.assign({}, b, { gear: b.spare, spare: b.gear });
    run.geometry = Build.geometry(run.build); run.gear = run.build.gear; run.gearPart = PARTS.gear[run.gear];
    run.torque = run.enginePart.torque * run.gearPart.torque * (1 + run.up.engine); run.omegaMax = run.enginePart.omega * run.gearPart.omega;
    const e = run.energy; Sim._place(run, run.car.body.x, run.cargo.map((c) => ({ hp: c.hp, lost: c.lost }))); run.energy = e;
    return true;
  },

  // the time for the third star, s
  par(run) { return (run.track.par || 60) * run.diff.time; },

  result(run) {
    const c = Cargo.state(run), delivered = run.over === 'delivered', stars = delivered ? run.stars.slice() : [false, false, false];
    return { delivered, stars, coins: run.coins * RULES.coinValue + run.parcels.length * RULES.parcelValue + stars.filter(Boolean).length * RULES.starValue,
      time: delivered && run.endT || run.t, par: Sim.par(run), cargoHp: c.hp, cargoLeft: c.left, cargoTotal: c.total, broke: run.broke, cause: run.cause, causeX: run.causeX, distance: run.distance,
      shape: Build.shapeName(run.build), parcels: run.parcels.slice(), turns: run.turns };
  },
};
const NO_INPUT = { gas: 0, brake: 0, horn: false, gadget: false };
