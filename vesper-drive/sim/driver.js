'use strict';

// Vesper Drive — a bot at the wheel: follows a path {x, y, z, w, s, surface} and returns the same input a player gives.
// Used by sim/race.js for rivals and by the checks. It works out a driving line once (Driver.create), then looks ahead
// along it: steers to a point in front, brakes for the bends from the grip the car has, passes other cars, uses nitro on
// straights, and gets itself out when it is stuck or turned round.
//   driver.s   metres driven along the path (grows over laps) · driver.lap · driver.done at the end of an open path
//   driver.pace  1 = as skilled; the race may set 0.88…1.08 to keep the field together · driver.lost: s without progress
//   driver.sight  m it sees: all, or in a power cut (env.dark = the district) what its lamps show
const Driver = {
  // the driving line along a path: {points, count, step, length}. It is kept on the path (path.lines), so a second driver of the same skill
  // gets it at once. plan() is the same work in slices of about a millisecond: call .next() once a step until done, then create() costs nothing
  line(path, loop, use) {
    const key = (loop ? 'o' : '-') + use.toFixed(3), had = path.lines && path.lines.get(key); if (had) return had;
    const work = this.plan(path, loop, use); let r; do r = work.next(); while (!r.done); return r.value;
  },
  loops(path) { const a = path[0], b = path[path.length - 1]; return Math.hypot(a.x - b.x, a.z - b.z) < 12; },
  use(skill) { return BOT.line[0] + (BOT.line[1] - BOT.line[0]) * skill; },
  *plan(path, loop, use) {
    const n0 = path.length;
    // even points along the path
    const len = []; let L = 0;
    for (let i = 0; i < n0; i++) { len.push(L); const q = path[i + 1]; if (q) L += Math.hypot(q.x - path[i].x, q.z - path[i].z); }
    const n = MAX(4, Math.round(L / BOT.step)), step = L / n, count = loop ? n : n + 1, P = [];
    for (let i = 0, k = 0; i < count; i++) {
      const s = i * step;
      while (k < n0 - 2 && len[k + 1] < s) k++;
      const p = path[k], q = path[k + 1], t = Utils.clamp((s - len[k]) / MAX(1e-6, len[k + 1] - len[k]), 0, 1), l = (x, y) => x + (y - x) * t;
      P.push({ x: l(p.x, q.x), z: l(p.z, q.z), y: l(p.y || 0, q.y || 0), w: l(p.w || 8, q.w || 8), surface: p.surface || 'asphalt', tx: 0, tz: 1, side: 0, X: 0, Z: 0, curve: 0, v: 99, bend: 0 });
    }
    yield;
    const at = i => P[loop ? (i % count + count) % count : i < 0 ? 0 : i >= count ? count - 1 : i];
    for (let i = 0; i < count; i++) { const p = at(i - 1), q = at(i + 1), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; P[i].tx = (q.x - p.x) / l; P[i].tz = (q.z - p.z) / l; }
    // the line: a rubber band inside the road, smoothed at three scales
    const X = P.map(p => p.x), Z = P.map(p => p.z); let work = 0;
    for (const hop of [6, 3, 1]) for (let round = 0; round < BOT.relax / hop; round++) { this.relax(P, X, Z, hop, use, loop); work += count; if (work > BOT.slice) { work = 0; yield; } }
    const idx = i => loop ? (i % count + count) % count : Utils.clamp(i, 0, count - 1);
    for (let i = 0; i < count; i++) {
      const p = idx(i - 2), q = idx(i + 2), ax = X[i] - X[p], az = Z[i] - Z[p], bx = X[q] - X[i], bz = Z[q] - Z[i], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), lc = Math.hypot(ax + bx, az + bz);
      const w = P[i];
      w.X = X[i]; w.Z = Z[i]; w.curve = la * lb * lc > 1e-6 ? 2 * (az * bx - ax * bz) / (la * lb * lc) : 0;   // + = to the left
    }
    for (let i = 0; i < count; i++) P[i].bend = Math.max(Math.abs(at(i - 1).curve), Math.abs(P[i].curve), Math.abs(at(i + 1).curve));
    const out = { points: P, count, step, length: L }; (path.lines || (path.lines = new Map())).set((loop ? 'o' : '-') + use.toFixed(3), out); return out;
  },
  relax(P, X, Z, hop, use, loop) {
    const count = P.length;
    for (let i = loop ? 0 : 1; i < (loop ? count : count - 1); i++) {
      let e = i - hop, f = i + hop; if (loop) { if (e < 0) e += count; if (e < 0) e = (e % count + count) % count; if (f >= count) f %= count; } else { if (e < 0) e = 0; if (f >= count) f = count - 1; }
      const p = P[i], room = MAX(0, p.w / 2 - BOT.margin) * use, mx = (X[e] + X[f]) / 2 - X[i], mz = (Z[e] + Z[f]) / 2 - Z[i], rx = -p.tz, rz = p.tx;
      p.side = Utils.clamp(p.side + (mx * rx + mz * rz) * 0.6, -room, room);
      X[i] = p.x + rx * p.side; Z[i] = p.z + rz * p.side;
    }
  },

  create(opt) {
    const path = opt.path, loop = opt.loop !== undefined ? opt.loop : this.loops(path);
    const style = Object.assign({ brave: 0.5, clean: 0.5, dirty: 0 }, opt.style), rng = Utils.rng((opt.seed || 1) >>> 0);
    const skill = Utils.clamp(opt.skill === undefined ? 0.5 : opt.skill, 0, 1), mix = k => BOT[k][0] + (BOT[k][1] - BOT[k][0]) * skill;
    const { points: P, count, step, length: L } = this.line(path, loop, this.use(skill));
    return {
      points: P, count, step, loop, length: L, skill, style, rng, pace: opt.pace || 1,
      corner: (style.drift ? BOT.drift.corner[0] + (BOT.drift.corner[1] - BOT.drift.corner[0]) * skill : mix('corner')) + (style.brave - 0.5) * 2 * BOT.brave, brake: mix('brake'), gas: mix('gas'), nitroUse: mix('nitro'),
      i: -1, s: 0, lap: 0, done: false, off: 0, offWant: 0, limit: 99, lo: -99, hi: 99, still: 0, back: 0, backSteer: 0, tries: 0, turn: 0, turnT: 0, turnTo: 1, halt: 0, lost: 0, far: -1e9, slide: 0, phase: rng() * 6.28, t: 0, sight: 999, nitroOk: true, human: !!opt.human, err: 0, errT: BOT.human.every * rng() + 8, wasStraight: false, tick: 0, seen: [], dt: 0, stuckAt: null,
      input: { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, shift: 0, manual: false },
    };
  },

  // the nearest point: near the last one, or anywhere at the start and after a long loss
  locate(d, car) {
    const P = d.points, n = d.count;
    let best = -1, dist = 1e12;
    if (d.i < 0) for (let i = 0; i < n; i++) { const q = (P[i].x - car.x) ** 2 + (P[i].z - car.z) ** 2 + (P[i].y - car.y) ** 2 * 4; if (q < dist) { dist = q; best = i; } }
    else for (let k = -6; k <= 14; k++) {
      let i = d.i + k;
      if (d.loop) i = ((i % n) + n) % n; else if (i < 0 || i >= n) continue;
      const q = (P[i].x - car.x) ** 2 + (P[i].z - car.z) ** 2;
      if (q < dist) { dist = q; best = i; }
    }
    if (d.i >= 0 && d.loop) { const m = best - d.i; if (m < -n / 2) d.lap++; else if (m > n / 2) d.lap--; }
    d.i = best;
    const p = P[best];
    d.s = d.lap * d.length + best * d.step + (car.x - p.x) * p.tx + (car.z - p.z) * p.tz;
    if (d.s > d.far + 2 || d.s < d.far - 60) { d.far = d.s; d.lost = 0; }        // real progress only: to and fro before a wall is none
    if (!d.loop && d.s > d.length - 4) d.done = true;
    return p;
  },

  input(d, car, env) {
    const out = d.input, dt = d.dt || (car.simple ? PHYS.dtSimple : PHYS.dt), P = d.points, n = d.count, c = car.stats.c;
    d.t += dt; d.tick++; d.lost += dt;
    const here = Driver.locate(d, car), V = Math.sqrt(car.vx * car.vx + car.vz * car.vz);
    const get = i => P[d.loop ? ((i % n) + n) % n : i < 0 ? 0 : i < n ? i : n - 1];
    const sin = Math.sin(car.a), cos = Math.cos(car.a), along = sin * here.tx + cos * here.tz;
    const mine = (car.x - here.x) * -here.tz + (car.z - here.z) * here.tx;       // m to the right of the middle
    out.shift = 0; out.manual = false; out.hand = false; out.nitro = false;
    if (d.done) { out.steer = 0; out.gas = 0; out.brake = V > 1 ? 0.7 : 0; return out; }

    // ---- turned round: to and fro between the edges of the road, full lock, until it looks along its way ----
    if (d.turn ? along < 0.6 : along < BOT.turn.from && V < BOT.turn.v) {
      const T = BOT.turn, across = -sin * here.tz + cos * here.tx, left = here.tx * cos - here.tz * sin;      // across: how far the nose points to the right of the road; left > 0: the way is to the left of the nose
      if (!d.turn) { d.turn = 1; d.turnT = 0; d.turnTo = Math.abs(left) > 0.3 ? (left > 0 ? -1 : 1) : mine > 0 ? 1 : -1; }      // straight against the way: over the side with more room
      d.turnT += dt; d.halt = V < 0.5 ? d.halt + dt : 0; d.lost = MIN(d.lost, 3);
      const edge = here.w / 2 + T.edge, nose = mine + across * T.room * d.turn;
      if ((d.turnT > T.slides && d.turn > 0 && along < -0.8) /* it slides along a wall and does not turn */ || (d.turnT > (car.speed * d.turn > 0.5 ? 0.3 : 1.2) && (d.halt > T.halt || (Math.abs(nose) > edge && Math.abs(nose) > Math.abs(mine) + 1)))) { d.turn = -d.turn; d.turnT = d.halt = 0; }
      out.steer = d.turnTo * (car.speed > 0.4 ? 1 : car.speed < -0.4 ? -1 : d.turn); out.gas = d.turn > 0 ? (V < T.speed || car.speed < 0 ? 1 : 0.2) : 0; out.brake = d.turn < 0 ? 1 : V > T.speed + 1.5 && car.speed > 0 ? 0.6 : 0; d.still = d.back = 0; d.tries = 0;
      return out;
    }
    if (d.turn) { d.turn = 0; d.still = -1; d.lost = 0; }

    // ---- stuck ----
    if (d.back > 0) {
      d.back -= dt;
      out.gas = 0; out.brake = 1; out.steer = d.backSteer;
      if (d.back <= 0 || (!d.tries && along > 0.8 && Math.abs(mine) < here.w * 0.3)) { d.back = 0; d.still = -0.8; }
      return out;
    }
    d.still = V < BOT.stuck.v || (V < BOT.stuck.push && d.lost > BOT.stuck.after) ? d.still + dt : MIN(d.still, 0) + (d.still < 0 ? dt : 0);
    if (d.still > BOT.stuck.after) {
      d.tries = d.stuckAt && Math.hypot(car.x - d.stuckAt.x, car.z - d.stuckAt.z) < BOT.stuck.same ? MIN(3, d.tries + 1) : 0; d.stuckAt = { x: car.x, z: car.z };
      d.back = BOT.stuck.back + d.tries * BOT.stuck.more; d.still = 0;
      // backwards the nose swings against the wheel: steer away from the way we want to look
      const toX = get(d.i + 3).x - car.x, toZ = get(d.i + 3).z - car.z, left = toX * cos - toZ * sin;
      d.backSteer = (left > 0 ? 1 : -1) * [1, 0, -1, 1][d.tries];                   // the same post again: straight back, then the other side
      return out;
    }

    // ---- other cars ----
    if (env.others && d.tick % 3 === 0) {
      const B = BOT.pass, look = B.near + (V + 16) * B.look;
      let soon = B.look, near = look, who = null, whoSide = 0, whoV = 0, whoW = 0, lo = -99, hi = 99, m = 0; const seen = d.seen;
      for (let i = 0; i < env.others.length; i++) {
        const o = env.others[i];
        if (o === car) continue;
        const dx = o.x - car.x, dz = o.z - car.z, f = dx * here.tx + dz * here.tz;
        if (f < -16 || f > look || Math.abs(o.y - car.y) > 4) continue;
        // side by side, or soon so: leave it room, also where it is going to be when it changes its lane. A quicker one behind counts before it is there
        const come = o.vx * here.tx + o.vz * here.tz - V;
        if (Math.abs(f) < car.hl + o.hl + 1 || (f < 0 && f > -car.hl - o.hl - 1 - MAX(0, come) * B.behind) || (f > 0 && f < car.hl + o.hl + 1 - MIN(0, come) * B.behind * 0.5)) {
          const s = (o.x - here.x) * -here.tz + (o.z - here.z) * here.tx, vs = Utils.clamp((o.vx - car.vx) * -here.tz + (o.vz - car.vz) * here.tx, -4, 4), g = car.hw + o.hw + B.gap * (1 - 0.7 * d.style.dirty);
          if (Math.abs(s - mine) > car.hw + o.hw - 0.4) { if (s > mine) hi = MIN(hi, s - g + MIN(0, vs) * B.see); else lo = MAX(lo, s + g + MAX(0, vs) * B.see); }
        }
        if (f < -1) continue;
        const q = get(d.i + MAX(0, Math.round(f / d.step))), ov = o.vx * q.tx + o.vz * q.tz, side = (o.x - q.x) * -q.tz + (o.z - q.z) * q.tx + Utils.clamp(o.vz * q.tx - o.vx * q.tz, -3, 3) * B.see;
        if (Math.abs(side) > q.w / 2 + 2 || ov > V + 1) continue;
        // the first one it would reach, by time: somebody who comes towards it is seen from farther away; a car that lies across the road is as wide as it is long
        const t = (f - car.hl - o.hl - 3) / MAX(1, V - ov); if (t >= B.look) continue;
        const turn = Math.abs(Math.sin(o.a) * q.tx + Math.cos(o.a) * q.tz), w = o.hw * turn + o.hl * Math.sqrt(MAX(0, 1 - turn * turn));
        const e = seen[m] || (seen[m] = { o: null, t: 0, side: 0, w: 0 }); m++; e.o = o; e.t = t; e.side = side; e.w = MIN(o.hl, w);
        if (t < soon) { soon = t; near = f; who = o; whoSide = side; whoV = ov; whoW = e.w; }
      }
      d.offWant = 0; d.limit = 99; d.lo = lo; d.hi = hi;
      if (who) {
        const q = get(d.i + Math.round(near / d.step)), gap = car.hw + whoW + B.gap * (1.5 - d.style.dirty + 0.4 * d.style.clean), edge = q.w / 2 - car.hw - 0.25, line = q.side;
        const right = whoSide + gap, left = whoSide - gap, okR = right < edge, okL = left > -edge;
        if (Math.abs(line - whoSide) < gap) {
          let go;
          if (okR && okL) {
            // the side on which nobody else comes soon; else the nearer one
            const free = (x) => { let t = B.look; for (let i = 0; i < m; i++) { const e = seen[i]; if (e.o !== who && Math.abs(e.side - x) < car.hw + e.w + B.gap * 0.6 && e.t < t) t = e.t; } return t - Math.abs(x - mine) * B.near2; };
            go = free(right) > free(left) ? right : left;
          } else if (okR) go = right; else if (okL) go = left;
          if (go === undefined) {      // no room: stay behind; a wreck across a narrow road never goes, so it is pushed aside on its wider side
            d.limit = MAX(0, whoV) + MAX(0, near - car.hl - who.hl - 2) * 0.7;
            if (whoV < 1 && Math.abs(who.speed) < 1) { d.offWant = (whoSide > 0 ? -edge : edge) - line; d.limit = MAX(d.limit, B.squeeze); }
          }
          else { d.offWant = go - line; const lack = gap - Math.abs(mine - whoSide); if (lack > 0.4 && V > whoV && (near < car.hl + who.hl + 4 || soon < lack / B.rate + B.late)) d.limit = MAX(0, whoV) + 2 + MAX(0, near - car.hl - who.hl) * 0.6; }
        }
      }
    }
    d.off = Utils.toward(d.off, d.offWant, BOT.pass.rate * dt);

    // ---- a human mistake now and then (rivals on Easy): too late into a bend, a lift where none is needed, or wide ----
    const H = BOT.human; let slip = 0;
    if (d.human) { if ((d.errT -= dt) <= 0) { if (d.err) { d.err = 0; d.errT = H.every * (0.5 + d.rng()); } else { d.err = 1 + Math.floor(d.rng() * 3); d.errT = H.last * (0.6 + 0.8 * d.rng()); } } slip = d.err; }

    // ---- steering to a point ahead ----
    const ahead = d.tries && Math.abs(mine) > here.w / 2 + 1 ? BOT.look : BOT.look + V * BOT.lookT, k = ahead / d.step, i0 = d.i + Math.floor(k), fr = k - Math.floor(k), p = get(i0), q = get(i0 + 1);
    const weave = Math.sin(d.t * 0.55 + d.phase) * BOT.wander * (1 - d.skill) + d.off + (slip === 3 ? (here.curve > 0 ? 1 : -1) * H.wide : 0), room = p.w / 2 - car.hw - 0.2;
    const lo = MAX(-room, MIN(d.lo, room)), hi = MIN(room, MAX(d.hi, -room));
    const o1 = Utils.clamp(p.side + weave, lo, MAX(lo, hi)) - p.side, o2 = Utils.clamp(q.side + weave, lo, MAX(lo, hi)) - q.side;
    const tx = (p.X - p.tz * o1) * (1 - fr) + (q.X - q.tz * o2) * fr - car.x, tz = (p.Z + p.tx * o1) * (1 - fr) + (q.Z + q.tx * o2) * fr - car.z;
    // against the way it moves, not the way it looks: a slide is caught by itself
    const mv = V > 6 && car.speed > 0 ? 0.55 : 0, hx = sin * (1 - mv) + (mv ? car.vx / V : 0) * mv, hz = cos * (1 - mv) + (mv ? car.vz / V : 0) * mv;
    const f = tx * hx + tz * hz, r = -tx * hz + tz * hx, dist2 = tx * tx + tz * tz;
    let steer = Car.steerFor(car, 2 * r / MAX(dist2, 9));
    if (f < 0) steer = r > 0 ? 1 : -1;
    if (car.drift.on) steer = Utils.clamp(steer - car.slip * 1.6, -1, 1);
    out.steer = steer;

    // ---- in a power cut it sees only as far as its lamps reach: it can stop inside its own light, and bends beyond it come as a surprise ----
    if (env.dark !== undefined && d.tick % 30 === 1) d.sight = env.dark && City.districtAt(env.city, car.x, car.z) === env.dark ? car.stats.lamps * BOT.sight[0] + BOT.sight[1] * d.skill : 999;

    // ---- the speed the road ahead allows ----
    const side = Car.sideGrip(car) * d.corner * d.corner * d.pace * d.pace * (slip === 1 ? H.late : 1), stop = c.brake * d.brake * Car.surfaceGrip(c, car.surface, car.wet) * 0.92;
    const far = MIN(d.sight, V * V / (2 * stop) + 12), m = MIN(Math.ceil(far / d.step), d.loop ? n - 1 : n - 1 - d.i), wetG = car.wet, near = car.surface;
    // the bend it is in counts as well as those ahead: no gas before the way out
    const inBend = MAX(here.bend, get(d.i + 1).bend);
    let vNow = Math.min(d.limit, Math.sqrt(side / MAX(inBend, 1e-4)) + BOT.inBend, d.sight > 900 ? 99 : Math.sqrt(2 * stop * d.sight)), straight = 0, open = true, lastName = near, lastG = 1;
    for (let j = 1; j <= m; j++) {
      const w = get(d.i + j);
      if (w.surface !== lastName) { lastName = w.surface; lastG = Car.surfaceGrip(c, lastName, wetG) / MAX(0.2, Car.surfaceGrip(c, near, wetG)); }
      const v2 = side * lastG / MAX(w.bend, 1e-4), can = v2 + 2 * stop * MIN(1, lastG) * MAX(0, j * d.step - BOT.early);
      if (can < vNow * vNow) vNow = Math.sqrt(can);
    }
    for (let j = 1, e = Math.ceil(BOT.nitroRoom / d.step); j <= e && open; j++) { if (get(d.i + j).bend > 0.0045) open = false; else straight += d.step; }
    // off the road or looking away: slowly back
    if (Math.abs(mine) > here.w / 2 + 1.5) vNow = MIN(vNow, 16);
    if (d.sight < BOT.nitroRoom) open = false;
    if (along < 0.5) vNow = MIN(vNow, along < 0 ? 6 : 11);
    const over = V - vNow;
    out.gas = over > 0.4 ? 0 : over > -1.5 ? Utils.clamp(0.25 - over * 0.45, 0, 1) * d.gas : d.gas;
    if (d.pace < 1) out.gas = MIN(out.gas, V > c.vTop * (0.86 + (d.pace - 0.9)) ? 0.4 : 1);
    if (slip === 2) out.gas = MIN(out.gas, 0.25);
    out.brake = over > 0.8 && V > 3 ? Utils.clamp(over * 0.32, 0.12, 1) : 0;
    if (car.gear < 0 && V > 0.5) { out.gas = 1; out.brake = 0; }
    if (along < -0.3 && V > 7) { out.brake = 1; out.gas = 0; }

    // ---- style.drift: throws the car into the bends with the handbrake and holds it there with gas (drift events) ----
    if (d.style.drift) {
      let bend = here.curve; for (let j = 1; j <= 2; j++) { const w = get(d.i + j); if (Math.abs(w.curve) > Math.abs(bend)) bend = w.curve; }
      const D = BOT.drift, fit = Math.sqrt(side / MAX(Math.abs(bend), 1e-4)), near = Math.abs(mine) < here.w / 2 && along > 0.6;
      if (!car.drift.on) {
        if (d.slide <= 0 && near && Math.abs(bend) > D.bend && V > D.minV && V < fit * D.fast) d.slide = D.pull;
        if (d.slide > 0) { d.slide -= dt; out.hand = true; out.steer = bend > 0 ? -1 : 1; out.gas = 0.5; out.brake = 0; }
      } else {
        d.slide = 0; out.gas = over > 2 ? 0.2 : MAX(out.gas, 0.9); out.brake = over > 4 ? 0.3 : 0;
        // the body angle comes from the bend: more steering into it where it is tight, against it where the road opens
        const turn = 2 * r / MAX(dist2, 9), need = turn * V * V / MAX(side, 1);
        out.steer = Math.abs(bend) < D.bend * 0.6 ? steer : Utils.clamp(need * D.hold - car.slip * D.counter, -1, 1);
      }
    }

    // ---- nitro: once per straight it decides whether to use it ----
    if (open && !d.wasStraight) d.nitroOk = d.rng() < d.nitroUse;
    d.wasStraight = open;
    out.nitro = open && d.nitroOk && out.gas > 0.7 && V > 12 && Math.abs(steer) < 0.35 && (car.nitroOn || car.nitro > 0.35) && V < c.vTop * 1.08;
    return out;
  },
};
