'use strict';

// Hill Courier — a fair driver for the checks and the balance table: decides ten times a second like a person, looks some
// metres ahead, slows down for sharp tops and frail cargo, levels the machine in the air, takes a run-up when it gets stuck.
// It knows only what a player sees. Used by tools/; the game can use it for a demo drive.

const Bot = {
  EVERY: 12,            // steps between two decisions
  NERVE: 1.9,           // how much faster than "all wheels stay on the road" it takes a top

  drive(run) {
    const b = run.bot || (run.bot = { n: 0, slow: 0, mode: 'go', until: 0, tries: 0, tryX: 0, input: { gas: 0, brake: 0, horn: false, gadget: false }, frail: Bot.frail(run) });
    if (b.n++ % Bot.EVERY) return b.input;
    const car = run.car, body = car.body, T = run.track, x = body.x, v = car.speed, inp = b.input;
    inp.gas = 0; inp.brake = 0; inp.horn = false; inp.gadget = false;

    if (!car.grounded) {
      // level it to the road where it will come down
      const want = Bot.landing(run), err = Utils.angle(body.a - want) + body.w * 0.32;
      if (err > 0.14) inp.brake = 1; else if (err < -0.14) inp.gas = 1;
      return inp;
    }
    for (const q of run.things) if (q.type === 'cow' && !q.gone && !q.angry && q.x > x && q.x - x < 9 && !run.kinds.includes('bear')) inp.horn = true;

    // stuck: go back for a run-up, then full gas
    if (b.mode === 'back') { if (run.t < b.until && x > 3) { inp.brake = 1; return inp; } b.mode = 'rush'; b.until = run.t + 4; }
    if (b.mode === 'rush' && run.t > b.until) b.mode = 'go';
    if (Math.abs(v) < 0.6 && b.mode === 'go') b.slow += 0.1; else b.slow = Math.max(0, b.slow - 0.2);
    if (b.slow > 1 && run.t > 2) {
      b.slow = 0;
      if (run.build.gadget === 'winch' || run.build.gadget === 'spring') { if (!run.gadget.active) inp.gadget = true; }
      if (Math.abs(x - b.tryX) > 12) { b.tries = 0; b.tryX = x; }
      if (b.tries < 3 && !run.gadget.active) { b.mode = 'back'; b.until = run.t + 1.6 + b.tries * 0.9; b.tries++; }
    }

    const target = b.mode === 'rush' ? 99 : Bot.speedFor(run, x, v, b.frail);
    const lift = Utils.angle(body.a - Track.slopeAt(T, x, run.geometry.wheelbase / 2));      // the nose rises from the road
    if (lift > 0.3 && body.w > -0.3) { if (lift > 0.6) inp.brake = 0.6; return inp; }
    if (lift < -0.45 && v > 1) { inp.gas = 1; return inp; }
    if (v < target - 0.4) inp.gas = 1;
    else if (v > target + 1.2) inp.brake = v > target + 3 ? 1 : 0.6;
    return inp;
  },

  // 0 (tough) .. 1 (an egg): how careful the load makes it
  frail(run) {
    let f = 0;
    for (const k of run.kinds) { const c = CARGO[k]; if (!c.extra) f = Math.max(f, Utils.clamp((3.8 - c.knock) / 2, 0, 1), c.roll ? 0.35 : 0); }
    return f;
  },

  // the speed that still allows to pass everything in sight
  speedFor(run, x, v, frail) {
    const T = run.track, W = run.geometry.wheelbase, look = 5 + Math.max(0, v) * 1.5, d = Math.max(0.9, W * 0.45), nerve = Bot.NERVE * (1 - 0.45 * frail);
    let best = 40;
    for (let s = 0; s < look; s += 0.8) {
      const q = x + s, h0 = Track.heightAt(T, q - d), h1 = Track.heightAt(T, q), h2 = Track.heightAt(T, q + d), bend = (h0 + h2 - 2 * h1) / (d * d);
      let lim = 40;
      if (bend < -0.02) lim = Math.sqrt(PHYS.g * nerve / -bend);
      else if (bend > 0.05) lim = Math.sqrt(PHYS.g * nerve * 1.7 / bend);
      lim = Math.max(lim, 2.6);
      const now = Math.sqrt(lim * lim + 2 * 4.5 * s);
      if (now < best) best = now;
    }
    return best;
  },

  // the slope of the road at the point where the machine comes down
  landing(run) {
    const b = run.car.body, T = run.track, g = PHYS.g * run.gravity, h = b.y - Track.heightAt(T, b.x);
    let x = b.x, y = b.y - Math.min(h, run.geometry.com.y - run.geometry.road), vy = b.vy;
    for (let i = 0; i < 40; i++) { x += b.vx * 0.06; vy -= g * 0.06; y += vy * 0.06; if (y < Track.heightAt(T, x)) break; }
    return Track.slopeAt(T, x, run.geometry.wheelbase / 2);
  },
};
