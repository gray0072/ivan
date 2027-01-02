'use strict';

// Hill Courier — a fair driver for the checks and the balance table: decides ten times a second like a person, looks some
// metres ahead, slows down for sharp tops and frail cargo, levels the machine in the air, takes a run-up when it gets stuck,
// and picks a way at a fork: under the rock when it fits, over it with a run-up when it does not.
// It knows only what a player sees. Used by tools/; the game can use it for a demo drive.

const Bot = {
  EVERY: 12,            // steps between two decisions
  NERVE: 1.9,           // how much faster than "all wheels stay on the road" it takes a top

  drive(run) {
    const b = run.bot || (run.bot = { n: 0, slow: 0, mode: 'go', until: 0, tries: 0, tryX: 0, input: { gas: 0, brake: 0, horn: false, gadget: false }, frail: Bot.frail(run), slosh: run.kinds.some((k) => CARGO[k].slosh), tall: Bot.tall(run), way: [], backTo: 0, leaps: 0 });
    if (b.n++ % (run.driver && run.driver.every || Bot.EVERY)) return b.input;
    const car = run.car, body = car.body, T = run.track, x = body.x, v = car.speed, inp = b.input;
    inp.gas = 0; inp.brake = 0; inp.horn = false; inp.gadget = false;
    const fork = Bot.fork(run, b, x), wall = T.walls.find((w) => x > w.foot0 - 7 && x < w.foot0 + w.wall);

    if (!car.grounded && run.gadget && run.gadget.type === 'floats' && T.zones.some((z) => z.type === 'water' && x > z.x0 && x < z.x1 && body.y0 < z.y1)) { inp.gas = 1; return inp; }      // it swims: the wheels are the paddles
    if (!car.grounded) {
      // level it to the road where it will come down
      const want = Bot.landing(run), err = Utils.angle(body.a - want) + body.w * 0.32;
      if (err > 0.14) inp.brake = 1; else if (err < -0.14) inp.gas = 1;
      if (T.airless && run.build.gadget === 'booster' && body.a > -0.1 && body.a < 1 && T.zones.some((z) => z.type === 'pit' && x > z.x0 - 1 && x < z.x1 - 12)) inp.gadget = true;      // over a crater it holds the button: nothing else pushes there
      return inp;
    }
    for (const q of run.things) if (q.type === 'cow' && !q.gone && !q.angry && q.x > x && q.x - x < 9 && !run.kinds.includes('bear')) inp.horn = true;

    if ((run.bars.length || run.build.gadget === 'winch' && T.things.some((q) => q.type === 'hook')) && Bot.bars(run, b, x, v, inp)) return inp;

    // in a loop: all it has (sticky wheels: slowly), no levelling against the road below
    for (const q of T.loops) if (Math.hypot(x - q.x, body.y - q.y) < q.r && (body.y > q.y - q.r * 0.45 || Math.abs(body.a - car.turned) > 0.5)) { const slow = run.gearPart.stick && v > 5; inp.gas = slow ? 0 : 1; b.slow = Math.abs(v) < 0.5 ? b.slow + 0.1 : 0; if (b.slow > 1.5) { inp.gas = 0; } return inp; }
    if (fork && fork.over && run.gearPart.stick && (x > fork.foot0 - 1 || body.y > fork.over.top - fork.over.h) && x > fork.over.edge - 3) return Bot.overhang(run, b, fork, v, inp);

    // stuck: go back for a run-up, then full gas. Too tall for a tunnel: far back, and over it
    const nose = b.mode === 'leap' || b.mode === 'back' ? Utils.angle(body.a - Track.slopeAt(T, x, run.geometry.wheelbase / 2, body.y)) : 0;      // backwards with a soft foot when the tail comes up
    if (nose < -0.16 && v < -0.5) return inp;
    if (b.mode === 'leap') { if (x > b.backTo && run.t < b.until) { inp.brake = 1; return inp; } b.mode = 'rush'; b.until = run.t + 9; }
    if (b.mode === 'back') { if (run.t < b.until && x > 3) { inp.brake = 1; return inp; } b.mode = 'rush'; b.until = run.t + 4; }
    if (b.mode === 'rush' && run.t > b.until) b.mode = 'go';
    if (Math.abs(v) < 0.6 && b.mode === 'go') b.slow += 0.1; else b.slow = Math.max(0, b.slow - 0.2);
    if (fork && fork.air && run.roofT > 0.8 && b.leaps < 2 && Math.abs(v) < 0.8) {
      b.leaps++; b.way[T.ways.indexOf(fork)] = 'high'; b.mode = 'leap'; b.backTo = Math.max(2, fork.x0 - Bot.RUNUP); b.until = run.t + 16; b.slow = 0;
      inp.brake = 1; return inp;
    }
    // a wall it cannot climb: back to look for another way (the boards break, the long way goes on below)
    if (fork && fork.loop && b.mode === 'go' && !run.gearPart.stick && b.way[T.ways.indexOf(fork)] === 'high' && x > fork.loop.x - 9 && x < fork.loop.x - 6 && v < 8.6) { b.mode = 'leap'; b.until = run.t + 14; b.backTo = fork.x0 - 6; }      // much too slow for it: a look is enough
    if (fork && fork.loop && b.mode === 'go' && b.slow > 0.5 && x > fork.loop.x - 3 * fork.loop.r && b.way[T.ways.indexOf(fork)] === 'high') {      // too slow for the loop: once more with all the run-up, then the other way
      b.slow = 0; b.leaps++; b.mode = 'leap'; b.until = run.t + 14; b.backTo = b.leaps < 2 ? fork.from + 11 : fork.x0 - 6;
    }
    // upside down the load falls out, unless a magnet holds it or the speed does: sticky wheels without a magnet turn back at once
    if (fork && (fork.loop || fork.over) && run.gearPart.stick && run.build.gadget !== 'magnet' && run.cargo.some((c) => !c.lost) && b.mode === 'go' && b.way[T.ways.indexOf(fork)] === 'high' && x > fork.x0 + 11 && x < fork.x0 + 20 && body.c > 0.8) { b.mode = 'leap'; b.backTo = fork.x0 - 6; b.until = run.t + 12; b.slow = 0; }
    if (fork && fork.wall && b.mode === 'go' && (b.slow > (run.gearPart.stick && b.tries < 2 ? 3 : 0.6) || !run.gearPart.stick && car.wheels[0].x > fork.foot0 + 0.4) && b.way[T.ways.indexOf(fork)] === 'high' && x > fork.x0) { b.mode = 'leap'; b.backTo = fork.x0 - 6; b.until = run.t + 12; b.slow = 0; }
    if (b.slow > 1 && run.t > 2) {
      b.slow = 0;
      if (run.build.gadget === 'winch' || run.build.gadget === 'spring') { if (!run.gadget.active) inp.gadget = true; }
      if (Math.abs(x - b.tryX) > 12) { b.tries = 0; b.tryX = x; }
      if (b.tries < 3 && !run.gadget.active) { b.mode = 'back'; b.until = run.t + 1.6 + b.tries * 0.9; b.tries++; }
    }

    const lift0 = Utils.angle(body.a - Math.atan2(-car.wheels[1].nx, car.wheels[1].ny));
    const up0 = fork && fork.wall && b.way[T.ways.indexOf(fork)] === 'high' && x > fork.foot0 - 7 && x < fork.foot0 + fork.wall ? fork : wall;
    if (up0 && run.gearPart.stick && b.mode === 'go') {
      const over = car.wheels[0].y > Track.heightOn(up0.road, up0.foot0) + up0.wall - 0.1;      // the front wheel is over the edge
      const up = !car.wheels[0].contact && (body.w > 0.15 || lift0 > 0.5 && !over);          // the nose comes off the wall: foot off, or it goes over backwards
      if (!up && v < 5) inp.gas = 1; else if (up && v > 2) inp.brake = 0.3;                  // and not too fast, or it flies over the edge
      return inp;
    }
    if (fork && fork.wall && !run.gearPart.stick && b.way[T.ways.indexOf(fork)] === 'high' && x > fork.foot0 - 7 && x < fork.foot0 && b.mode === 'go') { if (v < 2.6) inp.gas = 1; else if (v > 3.6) inp.brake = 0.4; return inp; }      // plain wheels only touch the wall, then they know
    // a mailbox and a spare gear that suits the next stretch better: stop and change (tools/lib.js does the change)
    if (run.build.spare && Bot.swap(run, b, x, v, inp)) return inp;
    const target = b.mode === 'rush' && !(fork && fork.wall) ? 99 : Bot.speedFor(run, x, v, b.frail);
    const lift = Utils.angle(body.a - Track.slopeAt(T, x, run.geometry.wheelbase / 2, body.y));      // the nose rises from the road
    if (lift > (car.wheels[0].contact === 'wood' ? 0.75 : 0.3) && body.w > -0.3) { if (lift > 0.6) inp.brake = 0.6; return inp; }
    if (lift < -0.45 && v > 1) { inp.gas = 1; return inp; }
    if (v < target - 0.4) inp.gas = b.slosh && b.mode === 'go' && target < 90 && lift < 0.12 && Track.slopeAt(T, x, 1, body.y) < 0.12 ? 0.55 : 1;      // water aboard: a soft foot
    else if (v > target + 1.2) inp.brake = v > target + 3 ? 1 : 0.6;
    const e = run.event;
    // up a slope where no wheel holds the booster is the engine, also from a stand
    if (run.build.gadget === 'booster' && run.gear !== 'studs' && inp.gas && /ice|glaze/.test(Track.matAt(T, x + 1, body.y)) && Math.max(Track.slopeAt(T, x + 1), Track.slopeAt(T, x + 3)) > 0.12) { inp.gas = 1; inp.gadget = true; }
    if (run.build.gadget === 'booster' && v > 3 && inp.gas && (target > 90 || e && e.state === 'on' && e.type !== 'race' && x - e.x < 13 && v < target - 1)) inp.gadget = true;
    return inp;
  },
  // what bars the road (sim/barriers.js): it stops at a gate and waits for the bell, hops over a fence with the spring, and takes the winch at a post with a hook.
  // true: the pedals are set
  bars(run, b, x, v, inp) {
    const front = Barriers.front(run);
    for (const q of run.bars) {
      const d = q.x - front;
      if (q.type === 'gate') {
        if (q.state === 'past' || q.up > 0.6 || x > q.x || d > 7) continue;
        b.slow = 0; b.mode = 'go';
        const lim = d < 0.5 ? 0 : Math.sqrt(2 * 3 * (d - 0.4));
        if (v > lim + 0.3 && v > 0.7) inp.brake = v > lim + 2 ? 1 : 0.5;                      // no brake when it stands: that is the reverse
        else if (v < lim - 0.3 && (d > 1.4 || q.lamp === 'come')) inp.gas = 0.5;
        return true;
      }
      if (q.type === 'stumps' && run.build.gadget === 'spring' && run.geometry.clearance < q.h && q.len * (run.track.gravity || 1) <= 3 && d > 0 && d < 4 && v > 2 && run.gadget.ready >= 1) { inp.gas = 1; inp.gadget = true; return true; }      // over a short row it jumps, on the Moon over a long one
      if (q.type !== 'fence' || run.build.gadget !== 'spring' || q.over || q.side < 0 || d > 7 || x > q.x) continue;
      b.slow = 0; b.mode = 'go';
      const lim = d < 1.3 ? 0.9 : Math.sqrt(2 * 3 * (d - 1.1) + 1);
      if (d < 1.6 && v < 2.5 && run.gadget.ready >= 1) inp.gadget = true;
      if (v > lim + 0.4 && v > 0.7) inp.brake = v > lim + 2 ? 1 : 0.5; else if (v < lim - 0.3) inp.gas = 0.6;
      return true;
    }
    if (run.build.gadget !== 'winch' || run.energy <= 0) return false;
    if (run.gadget.rope) { b.slow = 0; b.mode = 'go'; inp.gas = 1; return true; }
    const hook = run.track.things.find((t) => t.type === 'hook' && t.x > front + 2.5 && Math.hypot(t.x - front, t.y - run.car.body.y) < GADGET.winch.range * 1.3);
    if (!hook || Track.heightAt(run.track, hook.x) - Track.heightAt(run.track, front) < 1.5) return false;
    inp.gas = 1; inp.gadget = true;
    return true;
  },

  // up a wall, along the ceiling and round its edge: slowly, and the foot off when the nose lets go
  overhang(run, b, fork, v, inp) {
    const car = run.car, F = car.wheels[0], R = car.wheels[1], loose = !F.contact && R.contact;
    b.slow = Math.abs(v) < 0.4 ? b.slow + 0.1 : 0;
    if (b.slow > 3) { b.slow = 0; if (car.body.y < fork.over.top - fork.over.h) { b.mode = 'leap'; b.backTo = fork.x0 - 6; b.until = run.t + 12; } }
    if (car.body.x < fork.over.edge + 0.6 && car.body.y > fork.over.top - 2 * fork.over.r - 0.5) { if (v < 4.6) inp.gas = 1; return inp; }      // round the edge there is no letting go
    if (loose && car.body.w > 0.4) { inp.brake = v > 2.5 ? 0.3 : 0; return inp; }
    if (v < (car.body.c < 0.3 ? 3 : 4.2)) inp.gas = 1; else if (v > 5) inp.brake = 0.4;
    return inp;
  },

  // which of two gears suits the road from x to the next mailbox (or the end): the surfaces' weak gears, weighed by their length
  suits(run, gear, from, to) {
    const T = run.track, g = PARTS.gear[gear]; let bad = 0;
    for (let q = from; q < to; q += 1) {
      const m = Track.matAt(T, q), up = Math.max(0, Track.slopeAt(T, q));
      if (m === 'ice' || m === 'glaze') bad += up > 0.05 ? 4 / (g.ice || 1) : 1.5 / (g.ice || 1);
      else if (m === 'bog') bad += gear === 'tracks' ? 0.5 : 8;                       // nothing else gets through
      else if (MATS[m].soft) bad += 1.2 / (g.width * g.tread);
      else bad += 0.6 / g.omega + (g.rockAdd && m === 'rock' ? 0.3 : 0);
    }
    for (const w of T.ways) if (w.wall && w.x0 > from && w.x0 < to) bad += g.stick ? -40 : 0;
    return bad;
  },
  swap(run, b, x, v, inp) {
    const box = run.things.find((q) => q.type === 'mailbox' && q.x > x - 5 && q.x < x + 14);
    if (!box || b.swapped === box.x) return false;
    if (b.better === undefined || b.asked !== box.x) {
      const next = run.things.find((q) => q.type === 'mailbox' && q.x > box.x + 1), to = Math.min(next ? next.x : run.track.finishX, box.x + 400);
      b.asked = box.x; b.better = Bot.suits(run, run.build.spare, box.x, to) < Bot.suits(run, run.build.gear, box.x, to) * 0.9;
    }
    if (!b.better) return false;
    if (x > box.x + 0.3) { if (Math.abs(v) > 0.7) { inp.brake = 1; return true; } b.swapped = box.x; run.wantSwap = true; return true; }
    const lim = Math.max(1.2, Math.sqrt(2 * 3.5 * Math.max(0, box.x - x)));
    if (v > lim) { inp.brake = 1; return true; }
    return false;
  },
  RUNUP: 30,            // m, the run-up for a jump over an opening

  // 0 (tough) .. 1 (an egg): how careful the load makes it
  frail(run) {
    let f = 0;
    for (const k of run.kinds) { const c = CARGO[k]; if (!c.extra) f = Math.max(f, Utils.clamp((3.8 - c.knock) / 2, 0, 1), c.roll ? 0.35 : 0); }
    return f;
  },
  // height of the machine with its load over the road
  tall(run) {
    let top = run.geometry.height; const road = Track.heightAt(run.track, run.car.body.x);
    for (const c of run.cargo) if (!c.lost) top = Math.max(top, c.y1 - road);
    return top;
  },

  // the next fork in sight or the one it is in, with the way it will take in b.way
  fork(run, b, x) {
    const list = run.track.ways, y = run.car.body.y;
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (x > w.x1 || x < w.x0 - 60) continue;
      if (w.kind === 'top') { if (Track.wayAt(run.track, x, y) !== w || run.car.body.c < 0.3) { b.way[i] = 'low'; continue; } b.way[i] = 'high'; return w; }
      if (!b.way[i]) b.way[i] = w.air ? (b.tall < w.clear - 0.05 ? 'low' : 'high') : 'high';
      if (w.wall && y < Track.heightOn(w.road, w.x0) - 0.2 && x > w.x0 && b.way[i] === 'high') { b.way[i] = 'low'; if (b.mode === 'leap') b.mode = 'go'; }
      else if (x > w.from + 1 && !w.wall) { const up = !!Track.wayAt(run.track, x, y); if (b.mode !== 'leap') b.way[i] = up ? 'high' : 'low'; }
      return w;
    }
    return null;
  },
  // the road as the driver sees it on the way it takes
  height(run, x) {
    const list = run.track.ways, way = run.bot.way;
    for (let i = 0; i < list.length; i++) if (way[i] === 'high' && x > list[i].x0 && x < list[i].x1) return Track.heightOn(list[i].road, x);
    return Track.heightAt(run.track, x);
  },

  // the speed that still allows to pass everything in sight
  speedFor(run, x, v, frail) {
    const T = run.track, W = run.geometry.wheelbase, look = 5 + Math.max(0, v) * 1.5, d = Math.max(0.9, W * 0.45), e = run.event, g = PHYS.g * run.lite;      // where one lands softly it dares more than the weight allows
    const chased = e && e.state === 'on' && (e.type === 'race' || run.car.body.x - e.x < 22), way = run.bot.way;
    const nerve = Bot.NERVE * (run.driver && run.driver.nerve || 1) * (1 - 0.45 * frail) * (chased ? 1.35 : 1);
    let best = 40;
    // over the opening of a fork: all it has from the run-up on, and no look at what lies under it
    for (let i = 0; i < T.ways.length; i++) {
      const w = T.ways[i];
      if (w.air && way[i] === 'high' && x > w.x0 - Bot.RUNUP * 0.8 && x < w.from) return 99;
      if (w.air && way[i] === 'low' && x < w.from && x > w.x0 - look) best = Math.min(best, Math.sqrt(16 + 9 * Math.max(0, w.x0 - x)));       // slowly over the lip, down into the tunnel
      if (w.loop && x > w.from && x < w.loop.x + 1 && way[i] === 'high') return run.gearPart.stick ? 5 : 99;
      if (w.wall && x <= w.x0) best = Math.min(best, Math.sqrt(25 + 6 * (w.x0 - x)));
      if (w.wall && x > w.x0 && x < w.x1 && way[i] === 'high') return run.gearPart.stick ? (x < w.foot0 - 1 ? 6 : 99) : x > w.foot0 - 3 ? 1.6 : 4;    // plain wheels only touch the wall
    }
    for (const q of T.loops) if (x > q.x - 30 && x < q.x + 1 && !T.ways.some((w) => w.loop === q)) return run.gearPart.stick ? 6 : 99;
    // a canyon that this machine can fly over: all it has
    for (const lip of T.lips) if (x > lip[0] - Bot.RUNUP * 0.85 && x < lip[0] + 0.5 && Bot.leaps(run, lip)) return 99;
    for (const q of run.bars) if (q.x > x && (q.type === 'gate' ? q.state !== 'past' && q.up < 0.6 : q.type === 'fence' && run.build.gadget === 'spring')) best = Math.min(best, Math.sqrt(4 + 2 * 3.5 * Math.max(0, q.x - 2 - x - W / 2)));      // it will stop there
    for (let s = 0; s < look; s += 0.8) {
      const q = x + s, h0 = Bot.height(run, q - d), h1 = Bot.height(run, q), h2 = Bot.height(run, q + d), bend = (h0 + h2 - 2 * h1) / (d * d);
      let lim = 40;
      if (bend < -0.02) lim = Math.sqrt(g * nerve / -bend);
      else if (bend > 0.05) lim = Math.sqrt(g * nerve * 1.7 / bend);
      for (const [x0, x1] of T.trenches) if (q > x0 - 1.6 && q < x1 + 1.6) lim = Math.max(lim, 8 - 3 * frail);     // a trench is taken with a swing
      for (const x0 of T.drops) if (Math.abs(q - x0) < d + 1) lim = Math.max(lim, 8.5 - 2 * frail);      // off an edge with speed, or the nose goes down first
      const mat = Track.matAt(T, q);
      lim = Math.max(lim, mat === 'sand' ? 8 : mat === 'mud' || mat === 'snow' || mat === 'bog' ? 5 : mat === 'lava' ? 6 : 2.6);                          // in soft ground speed is the only help
      if (mat === 'wood' && lim > 8 - 4 * frail && !T.bridges.some((r) => r.type === 'falling' && q > r.x0 && q < r.x1)) lim = 8 - 4 * frail;                             // boards swing
      const now = Math.sqrt(lim * lim + 2 * 4.5 * s);
      if (now < best) best = now;
    }
    // what lies on the road: slowly over it
    for (const q of run.things) if (q.body && !q.gone && q.x > x && q.x < x + look && !(q.loose && q.body.vx > 1.5)) {
      const lim = (q.loose ? 8 : Utils.clamp(8.5 - 11 * q.r, 2.6, 7)), now = Math.sqrt(lim * lim + 2 * 4.5 * Math.max(0, q.x - x - 1.5)); if (now < best) best = now;
    }
    return best;
  },

  // does its speed carry it from the lip of a ramp to the far side?
  leaps(run, [x0, slope]) {
    const known = run.bot.leap || (run.bot.leap = {}); if (known[x0] !== undefined) return known[x0];
    const T = run.track, h0 = Track.heightAt(T, x0), W = run.geometry.wheelbase; let deep = false, far = null;
    for (let q = x0 + 1; q < x0 + 26; q += 0.5) { const h = Track.heightAt(T, q); if (h < h0 - 1.6) deep = true; else if (deep && h > h0 - 1.2 && Math.abs(Track.slopeAt(T, q + 0.5)) < 0.25) { far = q; break; } }
    const pit = T.zones.find((z) => z.type === 'pit' && z.x0 > x0 - 1 && z.x0 < x0 + 2);      // over a pit there is no question: all it has
    if (pit) return known[x0] = true;
    if (far === null) return known[x0] = false;
    const v = run.omegaMax * run.car.wheels[0].r * 0.9, c = Math.cos(Math.atan(slope)), up = v * slope * c, dy = h0 - Track.heightAt(T, far), s = up * up + 2 * PHYS.g * run.gravity * dy;
    return known[x0] = s > 0 && v * c * (up + Math.sqrt(s)) / (PHYS.g * run.gravity) > far - x0 + W * 0.5;
  },

  // the slope of the road at the point where the machine comes down
  landing(run) {
    const b = run.car.body, T = run.track, g = PHYS.g * run.gravity, h = b.y - Track.heightAt(T, b.x, b.y);
    let x = b.x, y = b.y - Math.min(h, run.geometry.com.y - run.geometry.road), vy = b.vy;
    for (let i = 0; i < 40; i++) { x += b.vx * 0.06; vy -= g * 0.06; y += vy * 0.06; if (y < Track.heightAt(T, x, y + 0.6)) break; }
    return Track.slopeAt(T, x, run.geometry.wheelbase / 2, y + 0.6);
  },
};
