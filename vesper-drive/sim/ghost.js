'use strict';

// Vesper Drive — ghosts: the best run of a race kept as a short text, and a see-through driver made from the driving line for a mark nobody has
// reached yet. Only numbers here: nothing touches the world. Used by ui/ghosts.js (records, shows, tells the gap) and by tools/races-check.js.
//   Ghost.may(def) a trial or an own route · Ghost.id(def) its name in save.ghosts · Ghost.key(race) changes with the laps, the gates and the city
//   rec = Ghost.recorder(race); Ghost.note(rec, race) after every step; Ghost.entry(rec, race, save) → what is kept, or null
//   Ghost.keep(save, id, entry) → true when it is the best · Ghost.stored(save, race) → run | null (one of another way is thrown away)
//   *Ghost.measure(world, race, build) → [gold, silver, bronze] in s for an own route · Ghost.next(marks, best) → 0…2, the slowest one still ahead
//   *Ghost.pace(world, race, build, time) → run: the driving line of the bots driven in exactly this time, in slices (below a millisecond each)
//   run = {t, step, n, x, y, z, a, gates, car} · Ghost.at(run, t, out) → out {x, y, z, a, pitch} between two samples
// Why the mark drives a line and not a recorded bot: a bot run costs 150 ms at the load and ends some seconds beside the mark, stored runs would not fit
// the car and the difficulty. The line of the bots is there anyway; speeds from its bends and the numbers of the car cost about 5 ms and end on the mark.
//
// The text: 91 signs that JSON leaves alone. A sample is three of them: how far x, z and the angle are from where the last two samples lead. What does not
// fit (a knock, a car put back) is the sign ESC and the full values.

const Ghost = {
  AB: (() => { let s = ''; for (let c = 35; c < 127; c++) if (c !== 92) s += String.fromCharCode(c); return s; })(),
  MID: 91 * 91 * 91 >> 1,                // the middle of what three signs can say
  may(def) { return def.kind === 'trial' || def.route !== undefined; },
  // own routes are known by their way: their numbers change when one is deleted
  id(def) { return def.route === undefined ? String(def.id) : 'way-' + Utils.hashText(JSON.stringify([def.gates, def.laps])).toString(36); },
  key(race) { const d = race.def; return Utils.hashText(JSON.stringify([d.gates, race.laps, !!d.halo, !!d.tide, Math.round(race.length)])).toString(36); },

  // ---------- recording ----------
  recorder(race) { return { race, n: 0, g: 0, every: GHOST.raw, next: 0, last: -1, over: false, S: new Float32Array(GHOST.room * 4), gates: new Float32Array(race.loop ? race.gates.length * race.laps : race.gates.length) }; },
  note(rec, race) {
    if (race.state !== 'run' && race.state !== 'done') return;
    const t = race.t, me = race.me, c = me.car, S = rec.S;
    if (rec.g > me.gate) rec.g = me.gate; while (rec.g < me.gate && rec.g < rec.gates.length) { rec.gates[rec.g] = me.done && rec.g === rec.gates.length - 1 ? me.time : t - Utils.clamp((me.dist - Race.gateAt(race, rec.g)) / MAX(4, Math.abs(c.speed)), 0, 0.1); rec.g++; }
    if (t < rec.last) { while (rec.n && S[(rec.n - 1) * 4] >= t) rec.n--; rec.next = rec.n ? S[(rec.n - 1) * 4] + rec.every : 0; }        // after a rewind what came later never was
    rec.last = t; if (t < rec.next || rec.over) return;
    if (rec.n * 4 >= S.length) { rec.n >>= 1; for (let i = 0; i < rec.n; i++) S.copyWithin(i * 4, i * 8, i * 8 + 4); rec.every *= 2; }      // a very long run: every second sample goes
    const k = rec.n++ * 4; S[k] = t; S[k + 1] = c.x; S[k + 2] = c.z; S[k + 3] = c.a; rec.next = t + rec.every; if (race.state === 'done') rec.over = true;
  },
  // the samples at even times, as [x, z, a] whole numbers of GHOST.unit and GHOST.angle
  even(rec, T, n) {
    const S = rec.S, out = new Int32Array((n + 1) * 3); let k = 0, turn = 0, was = S[3];
    for (let i = 1; i < rec.n; i++) { const a = S[i * 4 + 3]; turn += Utils.angle(a - was); was = a; S[i * 4 + 3] = S[3] + turn; }          // the angle runs on without a jump
    for (let i = 0; i <= n; i++) {
      const t = T * i / n; while (k < rec.n - 2 && S[(k + 1) * 4] < t) k++;
      const p = k * 4, q = MIN(k + 1, rec.n - 1) * 4, f = Utils.clamp((t - S[p]) / MAX(1e-4, S[q] - S[p]), 0, 1), l = (o) => S[p + o] + (S[q + o] - S[p + o]) * f;
      out[i * 3] = Math.round(l(1) / GHOST.unit); out[i * 3 + 1] = Math.round(l(2) / GHOST.unit); out[i * 3 + 2] = Math.round(l(3) / GHOST.angle);
    }
    return out;
  },
  entry(rec, race, save) {
    const me = race.me, T = me.time; if (!me.done || !(T > 5) || rec.n < 20) return null;
    let n = MIN(Math.ceil(T / GHOST.every), GHOST.samples), text = ''; const raw = this.even(rec, T, n); text = this.pack(raw);
    while (text.length > GHOST.text) { n = Math.floor(n * 0.85); text = this.pack(this.even(rec, T, n)); }                              // full of knocks: fewer samples
    let g = ''; const G = rec.gates; for (let i = 0; i < G.length; i++) g += this.put(Math.round(MAX(0, G[i] - (i ? G[i - 1] : 0)) * 50), 2);
    return { k: this.key(race), t: +T.toFixed(3), n, c: me.car.build.car, d: text, g, u: 1, w: save && save.day || 0 };
  },
  put(v, digits) { let s = ''; const B = this.AB.length; v = Utils.clamp(Math.round(v), 0, Math.pow(B, digits) - 1); for (let i = 0; i < digits; i++) { s = this.AB[v % B] + s; v = Math.floor(v / B); } return s; },
  take(text, at, digits) { let v = 0; for (let i = 0; i < digits; i++) { const k = this.AB.indexOf(text[at + i]); if (k < 0) return NaN; v = v * this.AB.length + k; } return v; },
  pack(V) {
    const H = 44, ESC = this.AB[90], M = this.MID; let s = '';
    for (let i = 0; i < V.length; i += 3) {
      let r0 = 99, r1 = 99, r2 = 99;
      if (i >= 6) { r0 = V[i] - 2 * V[i - 3] + V[i - 6]; r1 = V[i + 1] - 2 * V[i - 2] + V[i - 5]; r2 = V[i + 2] - 2 * V[i - 1] + V[i - 4]; }
      if (Math.abs(r0) > H || Math.abs(r1) > H || Math.abs(r2) > H) s += ESC + this.put(V[i] + M, 3) + this.put(V[i + 1] + M, 3) + this.put(V[i + 2] + M, 3);
      else s += this.AB[r0 + H] + this.AB[r1 + H] + this.AB[r2 + H];
    }
    return s;
  },
  // the text → whole numbers again, or null when it is broken
  open(text, n) {
    const V = new Int32Array((n + 1) * 3), H = 44, M = this.MID, A = this.AB; let at = 0;
    for (let i = 0; i < V.length; i += 3) {
      if (at >= text.length) return null;
      if (text[at] === A[90]) { for (let k = 0; k < 3; k++) { const v = this.take(text, at + 1 + k * 3, 3); if (!(v >= 0)) return null; V[i + k] = v - M; } at += 10; continue; }
      if (i < 6) return null;
      for (let k = 0; k < 3; k++) { const v = A.indexOf(text[at + k]); if (v < 0 || v > 2 * H) return null; V[i + k] = 2 * V[i + k - 3] - V[i + k - 6] + v - H; }
      at += 3;
    }
    return at === text.length ? V : null;
  },

  // ---------- keeping ----------
  // one entry of the save: is it whole? core/save.js only looks at the outside of them
  whole(e) { return !!e && typeof e === 'object' && typeof e.k === 'string' && e.k.length < 12 && e.t > 0 && e.t < 3600 && Number.isInteger(e.n) && e.n > 10 && e.n <= GHOST.samples && typeof e.c === 'string' && e.c.length < 20 && typeof e.d === 'string' && e.d.length <= GHOST.text && typeof e.g === 'string' && e.g.length <= 400; },
  keep(save, id, e) {
    const all = save.ghosts || (save.ghosts = {}), was = all[id]; if (!e || (was && was.k === e.k && was.t <= e.t)) return false;
    if (was && was.k === e.k) e.u = was.u; all[id] = e;
    // the least used one goes first, of two the one not driven for longer; never the new one
    const rest = () => Object.keys(all).filter((k) => k !== id).sort((a, b) => all[a].u - all[b].u || all[a].w - all[b].w); let list = rest();
    while (list.length && (list.length >= GHOST.most || JSON.stringify(save).length > GHOST.save)) { delete all[list[0]]; list = rest(); }
    if (JSON.stringify(save).length > GHOST.save) { delete all[id]; return false; }
    return true;
  },
  stored(save, race, city) {
    const id = this.id(race.def), e = save.ghosts && save.ghosts[id]; if (!e) return null;
    const run = this.whole(e) && e.k === this.key(race) ? this.unpack(e, race, city) : null; if (!run) { delete save.ghosts[id]; return null; }
    e.u++; e.w = save.day || 0; return run;
  },
  blank(n, T, gates, car) { return { t: T, step: T / n, n, x: new Float32Array(n + 1), y: new Float32Array(n + 1), z: new Float32Array(n + 1), a: new Float32Array(n + 1), cut: new Uint8Array(n + 1), gates: new Float32Array(gates), car }; },
  unpack(e, race, city) {
    const V = this.open(e.d, e.n), count = race.loop ? race.gates.length * race.laps : race.gates.length; if (!V || e.g.length !== count * 2) return null;
    const run = this.blank(e.n, e.t, count, e.c); let t = 0; for (let i = 0; i < count; i++) { const v = this.take(e.g, i * 2, 2); if (!(v >= 0)) return null; t += v / 50; run.gates[i] = t; }
    for (let i = 0; i <= e.n; i++) { run.x[i] = V[i * 3] * GHOST.unit; run.z[i] = V[i * 3 + 1] * GHOST.unit; run.a[i] = V[i * 3 + 2] * GHOST.angle; if (!(Math.abs(run.x[i]) < 4000 && Math.abs(run.z[i]) < 4000)) return null; }
    this.stand(run, race, city); return run;
  },
  // the height of every sample: the road the way of the race leads over there (bridges, tunnels); where the car was put back nothing is drawn between
  stand(run, race, city) {
    const c = { car: { x: 0, y: run.y[0], z: 0, a: 0, vx: 0, vz: 0 }, i: race.me.i, along: 0, dist: 0, w: 0, side: 0, off: 0, way: 0, look: 0 }, P = race.path; c.i = Race.at(race, race.line - RACE.first).i; c.car.y = P[c.i].y;
    for (let i = 0; i <= run.n; i++) {
      c.car.x = run.x[i]; c.car.z = run.z[i]; Race.track(race, c); const p = P[c.i], q = P[MIN(P.length - 1, c.i + 1)], hint = MAX(p.y, q.y); c.car.y = run.y[i] = City.ground(city, run.x[i], run.z[i], hint + 0.8).y;
      if (i && Math.hypot(run.x[i] - run.x[i - 1], run.z[i] - run.z[i - 1]) > 130 * run.step) run.cut[i] = 1;
    }
  },

  // ---------- the marks ----------
  best(save, def) { const e = save.ghosts && save.ghosts[this.id(def)], d = save.done && save.done[def.id]; return (e && e.t) || (d && d.time) || 0; },
  next(marks, best) { if (!best) return 2; for (let i = 2; i >= 0; i--) if (marks[i] < best) return i; return 0; },
  // seconds of a clean drive along the line, for own routes: their marks are not in the data
  *measure(world, race, build) { const L = yield* this.line(world, race), D = this.drive(race, L, build); const k = D.t * GHOST.route.k; return GHOST.route.marks.map((m) => Math.round(k * m * 2) / 2); },
  *line(world, race) { const use = Driver.use(GHOST.skill), key = (race.loop ? 'o' : '-') + use.toFixed(3), P = race.path; return (P.lines && P.lines.get(key)) || (yield* Driver.plan(P, race.loop, use)); },
  // from the grid to the last gate: the speed that each bend allows, gained and lost as this car can. D.s metres, D.v m/s, D.at s
  drive(race, L, build) {
    const st = Build.stats(build), from = race.me.dist, to = race.goal, step = L.step, n = Math.ceil((to - from) / step) + 1, v = new Float32Array(n), at = new Float32Array(n), G = GHOST.drive, top = st.top / 3.6, push = st.power * 1000 / st.mass;
    const i0 = Math.round(from / step), count = L.count, get = (i) => L.points[race.loop ? (((i0 + i) % count) + count) % count : Utils.clamp(i0 + i, 0, count - 1)], grip = (p) => (PHYS.surface[p.surface] || PHYS.surface.asphalt).grip;
    for (let i = 0; i < n; i++) { const p = get(i); v[i] = MIN(top, Math.sqrt(st.grip * PHYS.g * G.corner * grip(p) / MAX(p.bend, 1e-4))); }
    v[0] = 0; for (let i = 1; i < n; i++) { const u = v[i - 1], a = MIN(G.start, push / MAX(u, 4)) * (1 - Math.pow(MIN(1, u / top), 3)) * G.gas; v[i] = MIN(v[i], Math.sqrt(u * u + 2 * a * step)); }
    for (let i = n - 2; i > 0; i--) v[i] = MIN(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * G.brake * grip(get(i)) * step));
    for (let i = 1; i < n; i++) at[i] = at[i - 1] + step / MAX(0.6, (v[i] + v[i - 1]) / 2);
    return { n, v, at, t: at[n - 1], from, step, get };
  },
  *pace(world, race, build, time) {
    const L = yield* this.line(world, race); yield; const D = this.drive(race, L, build), k = time / D.t, n = MIN(Math.ceil(time / GHOST.every), GHOST.samples), count = race.loop ? race.gates.length * race.laps : race.gates.length, run = this.blank(n, time, count, build.car); yield;
    let j = 0; const X = (i) => D.get(i).X, Z = (i) => D.get(i).Z; let was = 0;
    for (let i = 0; i <= n; i++) {
      const t = time * i / n / k; while (j < D.n - 2 && D.at[j + 1] < t) j++;
      const f = Utils.clamp((t - D.at[j]) / MAX(1e-4, D.at[j + 1] - D.at[j]), 0, 1), dx = X(j + 1) - X(j), dz = Z(j + 1) - Z(j), ex = X(j + 2) - X(j + 1), ez = Z(j + 2) - Z(j + 1), a = Math.atan2(dx + (ex - dx) * f * 0.5, dz + (ez - dz) * f * 0.5);
      run.x[i] = X(j) + dx * f; run.z[i] = Z(j) + dz * f; run.a[i] = i ? was + Utils.angle(a - was) : a; was = run.a[i];
    }
    for (let i = 0, q = 0; i < count; i++) { const s = Race.gateAt(race, i) - D.from; while (q < D.n - 2 && (q + 1) * D.step < s) q++; run.gates[i] = i === count - 1 ? time : (D.at[q] + (D.at[q + 1] - D.at[q]) * Utils.clamp(s / D.step - q, 0, 1)) * k; }
    yield; this.stand(run, race, world.city); return run;
  },

  // ---------- playing ----------
  at(run, t, out) {
    const u = Utils.clamp(t / run.step, 0, run.n - 1e-4), i = u | 0, f = u - i, p = MAX(0, i - 1), q = MIN(run.n, i + 1), r = MIN(run.n, i + 2);
    if (run.cut[q]) { const k = f < 0.5 ? i : q; out.x = run.x[k]; out.y = run.y[k]; out.z = run.z[k]; out.a = run.a[k]; out.pitch = 0; return out; }
    const f2 = f * f, f3 = f2 * f, h0 = 2 * f3 - 3 * f2 + 1, h1 = f3 - 2 * f2 + f, h2 = 3 * f2 - 2 * f3, h3 = f3 - f2, X = run.x, Z = run.z, Y = run.y;
    out.x = h0 * X[i] + h1 * (X[q] - X[run.cut[i] ? i : p]) / 2 + h2 * X[q] + h3 * (X[run.cut[r] ? q : r] - X[i]) / 2;
    out.z = h0 * Z[i] + h1 * (Z[q] - Z[run.cut[i] ? i : p]) / 2 + h2 * Z[q] + h3 * (Z[run.cut[r] ? q : r] - Z[i]) / 2;
    out.y = Y[i] + (Y[q] - Y[i]) * f; out.a = run.a[i] + (run.a[q] - run.a[i]) * f;
    const d = Math.hypot(X[q] - X[i], Z[q] - Z[i]); out.pitch = d > 1 ? Math.atan((Y[q] - Y[i]) / d) : 0; return out;
  },
};
