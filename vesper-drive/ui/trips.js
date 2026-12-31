'use strict';

// Vesper Drive — what the player is out for: a race, a leader, a duel, the Last Lap, a job, a hidden thing. It joins the world (sim/world.js) to
// the rules (sim/career.js, sim/story.js): takes the field from the Board, starts the race, gives its result to the career and tells
// what came of it as events. No HTML here; the cards and the HUD ask it. Used by game.js, ui/card.js, ui/map.js, ui/guide.js.

const Trips = (() => {
  const save = () => Save.data, lines = new Map();
  let now = null, job = null;                       // the race on the road: see start(); the job on the road: see take()

  // ---------- races ----------
  // the race as the career wants it: prize and rep are factors there, a sum in the data is left out
  function rule(def) {
    const f = (v) => (typeof v === 'number' && v < 20 ? v : undefined);
    return { id: def.id, kind: def.kind, district: def.district, rating: def.rating, night: def.night, par: def.par, prize: def.rep > 5 ? undefined : f(def.prize), rep: def.rep > 5 ? undefined : f(def.rep), route: def.route };
  }
  const race = (id) => (String(id).startsWith('route-') ? own(+String(id).slice(6)) : RACES.find((r) => r.id === id) || null);
  // an own route as a race: once round, or twice when it is short
  function own(i) {
    const r = save().routes[i], k = r && Career.route(save(), i);
    return r ? { id: k.id, route: i, name: r.name, kind: 'circuit', district: k.district, gates: r.gates, laps: r.laps || 1, night: null, rating: [0, 1000], prize: k.prize, rep: k.rep } : null;
  }
  // the races of a district: first those the car is strong enough for, among them the one that brings most
  function races(district) {
    const s = save(), mine = Career.rating(Career.car(s)), best = Career.bestRace(s, district), v = (r) => (mine < Career.range(r)[0] - 15 ? -Career.range(r)[0] : best && r.id === best.id ? 1e9 : Career.prize(s, rule(r), 1, { night: r.night !== false }).credits);
    return RACES.filter((r) => r.district === district && !r.leader).sort((a, b) => v(b) - v(a));
  }
  const gateOf = (district) => Flow.world.city.places.find((p) => p.type === 'race' && p.id === 'race-' + district);
  // a race starts at the gate of its district; whoever has been there may start from the map
  const known = (district) => !!save().seen['gate-' + district];
  // the line of a race, worked out once: { pts, length, loop } or null when there is no way
  function line(def) {
    const key = def.id + JSON.stringify(def.gates);
    if (!lines.has(key)) { let L = null; try { const F = Race.build(Flow.world.city, def); L = { pts: F.pts, length: F.length, loop: def.laps > 0 }; } catch (e) { /* no way between two gates */ } lines.set(key, L); }
    return lines.get(key);
  }
  // the hour a race is driven at: the world lets the time pass to it (World.startRace)
  function hourOf(def) { const h = Flow.world.clock.hour, dark = h >= 20.5 || h < 5; return def.night === true && !dark ? 22 : def.night === false && dark ? 11 : h; }

  // the race against each leader is a race of the district that suits the leader, for two
  const LEADER_RACE = { 'tomas-quill': 'old-needle-thread', 'juno-kask': 'harbour-night-cargo', 'iris-vane': 'glass-cold-neon', 'berta-flint': 'iron-three-halls', 'elio-marsh': 'hills-cold-brakes', 'sunny-rask': 'coast-hotel-row', 'noor-adair': 'halo-half-moon' };
  function leaderDef(id) { const r = RACES.find((x) => x.leader === id) || RACES.find((x) => x.id === LEADER_RACE[id]); return Object.assign({}, r, { id: 'leader-' + id, count: 2, traffic: 0 /* the leader keeps the road free: skill decides, not a van */, name: RIVAL_BY_ID[id].name, title: r.name }); }
  const leaderDistrict = (id) => (id === CHAMPION.id ? 'glass' : LEADERS[id].district);
  // from the beach through every district home to the garage; at the harbour gate the race goes straight on, the Low Road goes down on the right. It begins at
  // dusk and ends at dawn: the hours follow the way (World.clock), the roads are closed for traffic. The gates are crossings: a gate in the middle of a street would turn the race round there
  const LAP = { id: 'last-lap', name: 'The Last Lap', kind: 'sprint', district: 'coast', gates: ['race-coast', 'iron:2,4', 'glass:5,1', 'cedar+millrace', 'old:8,8', 'harbour:2,1', 'garage'], laps: 0, night: true, hours: [19.6, 29.7], weather: 'clear', traffic: 0, count: 6, halo: false, rating: [0, 1000] };
  const LAP_WAY = ['coast', 'iron', 'glass', 'hills', 'old', 'harbour'];
  function lapDef() {
    const P = Flow.world.city.places;
    return Object.assign({}, LAP, { gates: LAP.gates.map((id) => { const p = P.find((x) => x.id === id); return p ? [p.x, p.z] : id; }) });
  }

  // who stands on the grid: rivals for World.startRace with their row of the Board
  const driver = (g) => { const row = Board.row(save().board, g.id); return { id: g.id, name: g.name, build: Board.build(row), skill: g.skill, style: g.style, pace: g.pace, power: g.power, row }; };
  function field(def) {
    const n = (def.count || RACE.field[def.kind]) - 1, runs = save().career.runs[def.id];
    return n > 0 ? Career.grid(save(), rule(def), n, save().day * 31 + (runs ? runs.n : 0)).map(driver) : [];
  }
  const leaderField = (id) => [driver(Career.leaderDriver(save(), id))];
  const lapField = () => Career.lapGrid(save()).map(driver);
  // a duel starts where the player is; the district only says who is paid
  function duel(id) {
    const s = save(), open = Career.open(s), w = Flow.world, row = Board.row(s.board, id), d = open.includes(w.district) ? w.district : open[0], g = CAREER.grid[s.difficulty] || CAREER.grid.medium;
    const mine = Career.rating(Career.car(s)), aim = Utils.clamp(row.power, mine - 110, mine + g.to + 20), pace = Career.pace(aim - row.power);
    return { type: 'duel', rule: { id: 'duel-' + id, kind: 'duel', district: d, rating: [0, 1000] }, call: s.board.calls.some((c) => c.id === id) ? id : null, rivals: [driver({ id, name: row.name, skill: g.skill[1], style: row.style, pace, power: Math.round(aim) })] };
  }

  // a rival of the street has taken the call: World has started the race itself, here it becomes the player's trip, counted and paid like any duel
  Events.on('duel', (e) => {
    const w = Flow.world, s = save(), c = w && w.player.car, open = Career.open(s);
    if (!w || w.race !== e.race) return;
    tryOff();
    now = { type: 'duel', street: true, rule: { id: e.def.id, kind: 'duel', district: open.includes(e.def.district) ? e.def.district : open[0], rating: [0, 1000] }, call: s.board.calls.some((q) => q.id === e.id) ? e.id : null, rivals: [e.rival], from: { x: c.x, y: c.y, z: c.z, a: c.a }, out: null };
    HUD.atPlace(null); Flow.clock(); Flow.eye();
  });

  // t: { type: 'race' | 'leader' | 'lap' | 'duel', def, rule, rivals, leader, call }
  function start(t) {
    const w = Flow.world, c = w.player.car;
    if (job) drop(); tryOff();
    if (w.race) World.endRace(w); else t.from = { x: c.x, y: c.y, z: c.z, a: c.a };
    if (!t.from && now) t.from = now.from;
    now = t; t.out = null;
    const r = t.type === 'duel' ? World.duel(w, t.rivals[0], { name: tr('You') }) : World.startRace(w, t.def, { rivals: t.rivals, name: tr('You') });
    Flow.clock();                                                      // the hour may have been moved
    return r;
  }
  function again() { if (now) start(Object.assign({}, now, { rivals: now.type === 'race' ? field(now.def) : now.type === 'leader' ? leaderField(now.leader) : now.type === 'lap' ? lapField() : now.rivals })); }
  // out of the race: finished or given up; a race given up costs nothing and brings the car back to where it stood
  function end() {
    const w = Flow.world;
    if (!w.race) { now = null; return; }
    const t = now, done = !!(t && t.out); World.endRace(w); now = null;
    // after a leader the car stands at the gate where the two have met; after the Last Lap in front of the garage; else on the road where the race ended
    const p = t && (!done ? t.from : t.type === 'leader' ? gateOf(leaderDistrict(t.leader)) : t.type === 'lap' ? w.city.places.find((q) => q.id === w.city.garage) : null);
    if (p) Car.place(w.player.car, p); else World.reset(w);
  }

  // the race is over: the career counts it at once, so nothing is lost if the page closes on the result
  function finish(res) {
    const t = now, s = save();
    if (!t || t.out) return null;
    Flow.clock();
    const order = res.cars.map((c) => (c.me ? YOU : c.id)).filter(Boolean);
    let out;
    if (t.type === 'leader') out = Career.leaderDone(s, t.leader, res.won, { hits: res.hits });
    else if (t.type === 'lap') out = Object.assign({ was: Career.place(s), place: Career.place(s), points: 0 }, Career.lapDone(s, res.place));
    else out = Career.finish(s, t.rule, { place: res.place, of: res.of, time: res.time, hits: res.hits, order, call: t.call, dark: res.dark });
    t.out = out; t.result = res;
    if (out.credits) Events.emit('money', { sum: out.credits });
    if (t.type === 'leader') { Story.on(s, 'leaderEnd', { id: t.leader, won: res.won }); if (out.opened) Story.on(s, 'opened', { id: out.opened }); }
    else if (t.type === 'lap') Story.on(s, 'lapEnd', { won: res.won });
    else { Story.on(s, 'raceEnd', { won: res.won }); if (out.named) Story.on(s, 'street', { words: { street: s.routes[t.rule.route].name } }); }
    if (out.place < out.was) { Story.on(s, 'board'); Events.emit('board', { place: out.place, was: out.was }); }
    Save.write();
    return t;
  }

  // ---------- jobs ----------
  const spots = new Map();
  // a stopping place at the kerb of a street of the district, the same for the same seed
  function spot(district, seed) {
    const key = district + seed, city = Flow.world.city;
    if (!spots.has(key)) {
      const list = city.roads.filter((r) => r.district === district && (r.kind === 'street' || r.kind === 'avenue') && r.level === 'ground' && !r.closed && r.length > 60), r = list[Math.floor(Utils.hash(seed % 99991, 3) * list.length)], p = City.at(city, r.i, r.length / 2, City.lane(city, r.i, 1, 0));
      spots.set(key, { x: p.x, y: p.y, z: p.z, a: p.a, road: r.name });
    }
    return spots.get(key);
  }
  const jobFrom = (j) => spot(j.from, j.seed);
  function jobTo(j) { const a = jobFrom(j); let best = null, far = -1; for (let k = 1; k < 7; k++) { const p = spot(j.to, j.seed + k * 137), d = Math.hypot(p.x - a.x, p.z - a.z); if (d > 700) return p; if (d > far) { far = d; best = p; } } return best; }
  const jobsNow = () => (Career.isNight(save().hour) ? [] : Career.jobs(save()).filter((j) => !j.done));
  function jobInfo(j) {
    const a = jobFrom(j), b = jobTo(j), length = j.kind === 'test' ? 0 : City.route(Flow.world.city, a, b, {}).length;
    return { from: a, to: b, length, time: j.kind === 'courier' ? Career.jobTime(j, length) : 0 };
  }
  function take(j) {
    const I = jobInfo(j), c = Flow.world.player.car; tryOff();
    job = { j, to: j.kind === 'test' ? null : I.to, left: I.time, hits: 0, hitT: 0, best: 0, stop: null };
    if (j.car) Car.rebuild(c, Build.default(j.car));                     // the shop's car; the own one waits
    return job;
  }
  function drop() { if (job && job.j.car) Car.rebuild(Flow.world.player.car, Career.car(save())); job = null; }
  function endJob(well) {
    const j = job.j, s = save(); drop();
    Flow.clock();
    const out = Career.jobDone(s, j.i, well);
    if (!out.ok) return;
    if (out.credits) Events.emit('money', { sum: out.credits });
    if (out.place < out.was) Story.on(s, 'board');
    HUD.message((well ? tr('Job done') : j.kind === 'courier' ? tr('Too late, but it is there') : tr('It has a scratch now')) + ' · +' + UI.count(out.credits) + ' ' + tr('cr'), well ? 'good' : '', 4);
    Save.write(); Guide.goal();
  }
  Events.on('hit', (e) => { if (job && job.j.kind === 'clean' && e.car === Flow.player() && Flow.world.t - job.hitT > 0.8) { job.hits++; job.hitT = Flow.world.t; if (job.hits <= job.j.hits) HUD.message(tr('Careful! One more knock and the pay is small'), 'bad', 3); } });

  // a part tried on in the garage, on the road before it is bought: TRY_S seconds as the car is, TRY_S with the part, then the garage again
  const TRY_S = 20;
  let test = null;
  function tryOn(build, what, focus) { tryOff(); test = { build, what, focus, left: TRY_S, after: false }; Flow.player().nitro = 1; HUD.message(tr('First your car as it is'), '', 3); }
  function tryOff() { if (test && test.after) Car.rebuild(Flow.player(), Career.car(save())); test = null; }
  function trying(dt) {
    if (!test || Flow.world.race || (test.left -= dt) > 0) return;
    if (!test.after) { test.after = true; test.left = TRY_S; Car.rebuild(Flow.player(), test.build); Flow.player().nitro = 1; HUD.message(tr('Now with: {part}', { part: test.what }), 'good', 3); return; }
    const f = test.focus; tryOff(); Flow.open('garage', { focus: f });
  }

  // the drive goes on: is the job done?
  function step(dt) {
    trying(dt); if (Flow.state !== 'drive') return;
    Flow.world.calls = !job && !test;                                           // with a load on board nobody is called: the race would end the job
    if (!job || Flow.world.race) return;
    const c = Flow.player(), v = Math.abs(c.speed), g = job.j.goal;
    if (job.to) { job.left -= dt; if (Math.hypot(c.x - job.to.x, c.z - job.to.z) < 14 && v < 3) endJob(job.j.kind === 'courier' ? job.left > 0 : job.hits <= job.j.hits); return; }
    if (g.id === 'speed') job.best = Math.max(job.best, v * 3.6);
    else if (g.id === 'drift') job.best = Math.max(job.best, c.drift.on ? c.drift.time : 0);
    else if (g.id === 'air') job.best = Math.max(job.best, c.air || 0);
    else {                                                               // the way from 100 km/h to a stand
      if (v >= 27.8) job.stop = { m: 0 }; else if (job.stop) { job.stop.m += v * dt; if (c.gas > 0.5 && !c.braking) job.stop = null; else if (v < 0.4) { const m = job.stop.m; job.stop = null; if (m <= g.n) return endJob(true); HUD.message(tr('{n} m. Brake harder, from 100 km/h', { n: Math.round(m) }), 'bad', 3); } }
      return;
    }
    if (job.best >= g.n) endJob(true);
  }
  // the words of the chip while a job runs: { text, note }
  function jobText() {
    if (test) return { text: test.after ? tr('After: {part}', { part: test.what }) : tr('Before: your car as it is'), note: Math.ceil(Math.max(0, test.left)) + ' ' + tr('s') };
    if (!job) return null;
    const j = job.j, c = Flow.player(), g = j.goal;
    if (job.to) return { text: Words.say(Career.jobText(j)), note: Words.dist(Math.hypot(c.x - job.to.x, c.z - job.to.z)) + (j.kind === 'courier' ? ' · ' + (job.left > 0 ? UI.time(job.left, 0) : tr('late')) : ' · ' + tr('knocks: {n}', { n: job.hits })) };
    return { text: Words.say(Career.jobText(j)), note: g.id === 'speed' ? Math.round(job.best) + ' / ' + g.n + ' ' + tr('km/h') : g.id === 'stop' ? '' : I18N.num(job.best, 1) + ' / ' + g.n + ' ' + tr('s') };
  }

  // ---------- hidden things ----------
  const where = () => Career.now(Flow.world);
  function find(id) {
    const s = save(); Flow.clock();
    const f = Career.find(s, id, where());
    if (!f.ok) { UI.toast(Words.say(Career.say(f)), 'warn'); return false; }
    const left = Career.findsOpen(s).filter((x) => x.district === Career.item(id).district).length;
    last = { id, count: f.count, of: f.of, credits: f.credits, left, part: f.part };
    Events.emit('found', { id }); if (f.credits) Events.emit('money', { sum: f.credits });
    Story.on(s, 'found', { id, built: f.car !== null });
    Save.write(); return true;
  }
  let last = null;                                                    // the thing just found, for its card (ui/film.js)

  // ---------- everything the map shows ----------
  // [{ type, id, x, z, glyph, group, name, dim }]; a hidden thing is only a circle: its riddle leads the rest of the way
  const GLYPH = { garage: 'home', shop: 'wrench', paint: 'paint', fuel: 'fuel', race: 'flag', view: 'eye', oval: 'loop', tide: 'tide' }, GROUP = { garage: 'work', shop: 'work', paint: 'work', fuel: 'work', race: 'race', oval: 'race', view: 'sight', tide: 'sight' };
  function marks() {
    const s = save(), open = Career.open(s), out = Flow.world.city.places.map((p) => ({ type: p.type, id: p.id, x: p.x, z: p.z, glyph: GLYPH[p.type] || 'star', group: GROUP[p.type] || 'sight', name: tr(p.name), dim: p.type === 'race' && !open.includes(p.id.slice(5)), crown: p.type === 'race' && s.story.leaders.includes(DISTRICTS[p.id.slice(5)].leader) }));
    { const p = gateOf('coast'); if (p) out.push({ type: 'lap', id: 'last-lap', x: p.x - 150, z: p.z + 40, glyph: 'crown', group: 'race', name: tr('The Last Lap'), big: true }); }      // the aim of the game, seen from the first hour
    for (const j of jobsNow()) { const p = jobFrom(j); out.push({ type: 'job', id: j.i, x: p.x, z: p.z, glyph: 'box', group: 'job', name: tr(JOB_KINDS[j.kind].name) }); }
    for (const f of Career.findsOpen(s)) { const h = HIDES[f.id], n = Utils.hashText(f.id) % 9973, a = Utils.hash(n, 1) * 6.28, r = 60 + Utils.hash(n, 2) * 110; out.push({ type: 'find', id: f.id, x: h.x + Math.cos(a) * r, z: h.z + Math.sin(a) * r, r: 200, glyph: 'star', group: 'find', name: tr(f.name) }); }
    for (const d of Dares.ready(Flow.world.city)) { const q = Dares.state(s, d); if (q.seen) out.push({ type: 'dare', id: d.id, x: d.x, z: d.z, glyph: Streets.GLYPH[d.kind], group: 'dare', name: tr(Dares.KINDS[d.kind].name), crown: q.mark > 2 }); }
    s.routes.forEach((r, i) => { const L = line(own(i)); if (L) out.push({ type: 'route', id: 'route-' + i, x: L.pts[0].x, z: L.pts[0].z, glyph: 'pen', group: 'race', name: r.name }); });
    return out;
  }
  // what is here and is no place of the city: a rival who can be called, a job to take, a thing to pick up
  function here() {
    const c = Flow.player(), w = Flow.world, q = !w.race && !w.hail && w.calls ? Cruise.beside(w) : null;
    if (q && !q.raced) return { type: 'rival', id: q.id, name: q.name };
    if (Flow.world.race || job || Math.abs(c.speed) > 4) return null;
    const n = Story.near(save(), c.x, c.z);
    if (n && n.here) return { type: 'find', id: n.id };
    for (const j of jobsNow()) { const p = jobFrom(j); if (Math.hypot(p.x - c.x, p.z - c.z) < 12) return { type: 'job', id: j.i }; }
    return null;
  }
  return {
    rule, race, races, gateOf, known, line, hourOf, leaderDef, leaderDistrict, lapDef, LAP_WAY, field, leaderField, lapField, duel, start, again, end, finish, jobFrom, jobTo, jobInfo, jobsNow, take, drop, tryOn, tryOff, step, jobText, find, marks, here, GLYPH,
    get now() { return now; }, get job() { return job; }, get found() { return last; }
  };
})();
