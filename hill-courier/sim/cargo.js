'use strict';

// Hill Courier — the load in the open bed: loose bodies with a condition. A hard knock lowers it, a piece that touches the
// ground outside the bed is lost. The kinds are in data/cargo.js. Each piece in run.cargo is a Body with kind, shape, hp,
// lost, aboard and data (what only the drawing or its own behaviour needs).

const Cargo = {
  // kinds from the cab to the tailgate, a second layer on top when the bed is full; saved: [{hp, lost}] after a mailbox
  create(run, kinds, saved) {
    const g = run.geometry, body = run.car.body, W = run.world, bed = g.bed, c = body.c, s = body.s;
    let right = bed.x1 - 0.02, floor = bed.y + 0.01, top = floor;
    run.cargo = [];
    kinds.forEach((kind, i) => {
      const def = CARGO[kind], sh = def.shape, [w, h] = Cargo.size(sh);
      const long = w > bed.x1 - bed.x0 - 0.04;
      if (right - w < bed.x0 + 0.01 && !long) { right = bed.x1 - 0.02; floor = top + 0.01; }
      if (long) floor = Math.max(floor, bed.y + bed.wall + 0.01);
      const lx = right - w / 2 - g.com.x, ly = floor + h / 2 - g.com.y;
      const o = { x: body.x + c * lx - s * ly, y: body.y + s * lx + c * ly, a: body.a, m: def.mass, I: Cargo.inertia(def), cat: CAT.cargo,
        mask: CAT.road | CAT.car | CAT.cargo | CAT.plank | CAT.thing, angDamp: def.roll || 0.25, linDamp: 0.02 };
      const b = new Body(o);
      if (sh[0] === 'ball') b.circle(0, 0, sh[1], def.mu, def.bounce); else b.poly(sh[0] === 'box' ? Cargo.box(w, h) : sh[1], def.mu, def.bounce);
      b.kind = kind; b.shape = sh; b.i = i; b.volume = w * h * 0.5;
      b.data = { extra: !!def.extra, t: run.rng() * 1.2 + 0.6, tilt: 0, tiltV: 0, awake: 0, spill: 0 };
      right -= w + 0.015; top = Math.max(top, floor + h);
      if (saved && saved[i]) { b.hp = saved[i].hp; b.lost = saved[i].lost; }
      run.cargo.push(b);
      if (b.lost) { b.aboard = false; b.frozen = true; b.x = -9999; } else W.add(b);
    });
  },
  size(sh) {
    if (sh[0] === 'ball') return [sh[1] * 2, sh[1] * 2];
    if (sh[0] === 'box') return [sh[1], sh[2]];
    const xs = sh[1].map((p) => p[0]), ys = sh[1].map((p) => p[1]);
    return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  },
  box(w, h) { return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; },
  inertia(def) { const [w, h] = Cargo.size(def.shape); return def.shape[0] === 'ball' ? 0.45 * def.mass * w * w / 4 : def.mass * (w * w + h * h) / 12; },

  before(run) {
    const car = run.car.body, net = run.diff.net * (1 + run.up.straps), g = run.geometry;
    for (const b of run.cargo) {
      b.nx = b.vx; b.ny = b.vy;                                  // the speed before the step
      if (b.lost) continue;
      const def = CARGO[b.kind];
      // a loose net holds what still lies in the bed: it pulls down to the floor and slows the piece against the machine
      if (b.aboard) {
        const rx = b.x - car.x, ry = b.y - car.y, high = -car.s * rx + car.c * ry + g.com.y - g.bed.y;
        if (high < g.bed.wall + 0.75) {
          const down = RULES.netPull * net, k = RULES.netDamp * net;
          const fx = b.m * (car.s * down + (car.vx - car.w * ry - b.vx) * k), fy = b.m * (-car.c * down + (car.vy + car.w * rx - b.vy) * k);
          b.pull(fx, fy, b.x, b.y); car.pull(-fx, -fy, b.x, b.y);
        }
      }
      if (def.lift && !run.airless) b.pull(0, def.lift, b.x, b.y + 0.25);
    }
  },

  after(run, world) {
    const dt = PHYS.dt, body = run.car.body, g = run.geometry, cs = world.contacts, keep = Math.exp(-dt / 0.03);
    for (const b of run.cargo) b.on = null;
    for (let i = 0; i < world.count; i++) {
      const c = cs[i];
      if (c.sum <= 0) continue;
      if (c.b.cat === CAT.cargo) c.b.on = c.b.on && !c.a ? c.b.on : c.a || (c.ny > 0.3 ? 'road' : c.b.on);
      if (c.a && c.a.cat === CAT.cargo && c.b.kind === 'plank') c.a.on = 'road';
      if (c.a && c.a.kind === 'plank' && c.b.cat === CAT.cargo) c.b.on = 'road';
      if (!c.a && c.b.cat === CAT.cargo && c.ny > 0.3) c.b.on = 'road';
    }
    for (const b of run.cargo) {
      if (b.lost) { if (!b.frozen && Math.abs(b.x - body.x) > PHYS.freezeDist) b.frozen = true; continue; }
      const def = CARGO[b.kind], d = b.data;
      const dvx = b.vx - b.nx, dvy = b.vy - b.ny + PHYS.g * run.gravity * dt, hit = Math.hypot(dvx, dvy);
      b.shock = b.shock * keep + hit; b.peak = Math.min(b.peak, Math.max(b.shock, def.knock));
      if (b.peak < def.knock) b.peak = def.knock;
      if (b.shock > b.peak && run.t > 0) {
        if (b.shock > def.knock + 0.4 && b.peak === def.knock) { run.emit('knock', { kind: b.kind, force: b.shock, x: b.x, y: b.y }); if (def.sleep) Cargo.wake(run); }      // a hard knock wakes the bear too
        Cargo.harm(run, b, (b.shock - b.peak) * def.frail, true); b.peak = b.shock;
      }
      // in the bed?
      const rx = b.x - body.x, ry = b.y - body.y, lx = body.c * rx + body.s * ry + g.com.x, ly = -body.s * rx + body.c * ry + g.com.y;
      b.aboard = lx > g.x0 - 0.35 && lx < g.x1 + 0.2 && ly > g.bed.y - 0.05 && ly < g.bed.y + 2.6;
      if (b.on === 'road') b.ground += dt; else b.ground = 0;
      if (b.ground > RULES.loseS || Math.hypot(rx, ry) > 9) { Cargo.lose(run, b); continue; }

      if (def.hop && b.on) {
        d.t -= dt;
        if (d.t <= 0) { d.t = def.hop[1] * (0.6 + run.rng() * 0.8); b.vy += def.hop[0]; b.vx += (run.rng() - 0.5) * 0.9; b.w += (run.rng() - 0.5) * 1.2; d.hopped = run.t; }
      }
      if (def.sleep && d.awake > 0 && b.on) {
        d.awake -= dt; d.t -= dt;
        if (d.t <= 0) { d.t = 0.5 + run.rng() * 0.4; const v = 2.4 + run.rng() * 1.4; b.vy += v; b.vx += (run.rng() - 0.5) * 2.4; b.w += (run.rng() - 0.5) * 2; body.vy -= v * b.m / body.m * 0.5; }
      }
      if (def.shake) { d.shake = (d.shake || 0) * Math.exp(-dt / 0.5) + Math.max(0, hit / dt - 14) * dt * 2; if (d.shake > 6) Cargo.harm(run, b, def.shake * (d.shake - 6) * dt, true); }
      if (def.slosh) {
        // the water's surface follows the felt gravity, with a swing; over the edge it is lost
        const ax = dvx / dt, ay = dvy / dt + 0.01, want = Utils.clamp(Math.atan2(-ax, Math.max(2, ay)) - b.a, -1.2, 1.2);
        d.tiltV += ((want - d.tilt) * 42 - d.tiltV * 2.4) * dt; d.tilt += d.tiltV * dt;
        if (Math.abs(d.tilt) > def.spill && run.t > 0) { Cargo.harm(run, b, (Math.abs(d.tilt) - def.spill) * 0.4 * dt); d.spill = 1; } else d.spill = Math.max(0, d.spill - dt * 3);
      }
      if (def.ring) {
        // the bell hangs in its frame: it swings with every push, and the clapper strikes at each turn of a wide swing
        const want = Utils.clamp(Math.atan2(-dvx / dt, Math.max(2, dvy / dt + 0.01)) - b.a, -0.8, 0.8), was = d.tilt;
        d.tiltV += ((want - d.tilt) * 30 - d.tiltV * 1.1) * dt; d.tilt = Utils.clamp(d.tilt + d.tiltV * dt, -0.7, 0.7);
        if (Math.abs(d.tilt) > def.ring && Math.abs(was) <= def.ring && run.t > 0) run.emit('bellRing', { x: b.x, y: b.y, k: Math.min(1, Math.abs(d.tiltV) / 4) });
      }
      if (def.heat && (run.hot || run.heat > 0.6)) {
        const q = def.heat * (run.hot * (run.enginePart.fuel ? RULES.heatFuel : RULES.heatElectric) + Math.max(0, run.heat - 0.6)) * dt;
        d.cooked = (d.cooked || 0) + q / run.diff.tough; Cargo.harm(run, b, q);              // cooked: the share of the harm that the heat did (the failure card)
      }
    }
  },

  // knock: harm by shaking and hitting, which the straps soften; not heat, not spilt water
  harm(run, b, part, knock) {
    if (run.over || b.data.extra) return;
    const was = b.hp; b.hp = Math.max(0, was - Math.min(part, RULES.worstKnock) / (run.diff.tough * (knock ? 1 + run.up.straps : 1)));
    if (was > 0 && b.hp === 0) run.lastBroke = { x: b.x, t: run.t };
  },
  lose(run, b) {
    b.lost = true; b.aboard = false; b.cat = CAT.lost; b.mask = CAT.road | CAT.plank;
    if (!b.data.extra && !run.over) { run.lastLost = { kind: b.kind, x: b.x, t: run.t }; run.emit('cargoLost', { kind: b.kind, x: b.x }); }
  },
  wake(run) { for (const b of run.cargo) if (CARGO[b.kind].sleep && !b.lost && b.data.awake <= 0) { b.data.awake = 5; b.data.t = 0.3; run.emit('bearWakes', {}); } },

  // is enough left for a delivery?
  enough(run) { const c = Cargo.state(run); return !c.total || c.left >= (run.diff.onePiece ? 1 : Math.max(1, Math.ceil(c.total * RULES.minCargoShare))); },
  // {left, total, hp}: pieces still aboard, and the mean condition with a lost piece counted as 0
  state(run) {
    let left = 0, total = 0, hp = 0;
    for (const b of run.cargo) { if (b.data.extra) continue; total++; if (!b.lost && b.hp > 0) { left++; hp += b.hp; } }
    return { left, total, hp: total ? hp / total : 1 };
  },
};
