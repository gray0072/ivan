'use strict';

// Vesper Drive — the rules of the career: money and points, the garage's trade, districts and leaders, jobs, finds, the Last Lap and
// the one best next goal. Every function works only on the save object it is given (spec/contracts.md, "Save") and returns what
// happened; nothing is drawn or emitted here. A refusal is {ok:false, why, need, have, go}: Career.say() gives its words.

const CAREER_MEMO = new Map();      // build -> stats; only saves time

const Career = {
  // ----- the save -----
  // a new story on this save: one of the three first cars and a fresh Board
  start(save, carId, seed) {
    const id = CARS[carId] && CARS[carId].start ? carId : 'pip';
    save.credits = CAREER.start[id]; save.cars = [Build.default(id)]; save.now = 0; save.owned = {}; save.done = {};
    save.story = { step: 0, leaders: [], tapes: [], finds: [] }; save.jobs = null; save.career = null; save.cheated = false;
    save.board = Board.create(seed >>> 0);
    save.day = 1; save.hour = 18.5;
    Career.ready(save);
    Career.day(save);
    return save;
  },

  // fills what is missing or broken; call it after every load
  ready(save, seed = 1) {
    save.board = Board.restore(save.board, seed);
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), c = obj(save.career);
    const counts = (v, ids) => { const o = {}; v = obj(v); for (const k of ids || Object.keys(v)) if (Number.isFinite(v[k])) o[k] = Math.max(0, v[k]); return o; };
    const runs = {};
    for (const id in obj(c.runs)) { const r = obj(c.runs[id]); if (Number.isFinite(r.tired)) runs[id] = { n: r.n | 0, wins: r.wins | 0, lost: Math.max(0, r.lost | 0), tired: Math.max(0, r.tired), day: r.day | 0 }; }
    save.career = { wins: counts(c.wins, DISTRICT_IDS), runs, tries: counts(c.tries), cars: counts(c.cars, CAR_IDS), lap: c.lap === 'won' ? 'won' : null, mark: Number.isFinite(c.mark) ? c.mark : 100, streak: Math.max(0, c.streak | 0) };
    const st = save.story = Object.assign({ step: 0, leaders: [], tapes: [], finds: [] }, obj(save.story));
    st.leaders = LEADER_IDS.filter(id => st.leaders.includes(id));
    st.tapes = TAPES.map(t => t.id).filter(id => st.tapes.includes(id));
    st.finds = FINDS.map(t => t.id).filter(id => st.finds.includes(id));
    const j = obj(save.jobs);
    save.jobs = { day: j.day | 0, done: Array.isArray(j.done) ? j.done.filter(k => Number.isInteger(k)) : [], had: Array.isArray(j.had) ? j.had.filter(k => typeof k === 'string').slice(0, 60) : [] };
    if (!save.owned) save.owned = {};
    save.cars.forEach((b, i) => { save.owned[i] = Career.fitted(b, save.owned[i]); });
    Career.sync(save);
    return save;
  },

  // the clock has reached save.day: the Board lives through the days, new jobs. Returns {news, calls, days}
  day(save) {
    const b = save.board, days = Utils.clamp((save.day | 0) - b.day, 0, CAREER.days);
    if ((save.day | 0) - b.day > days) b.day = (save.day | 0) - days;
    for (let i = 0; i < days; i++) Board.day(b);
    if (save.jobs.day !== save.day) save.jobs = { day: save.day, done: [], had: save.jobs.had || [] };
    return { news: b.news, calls: b.calls, days };
  },

  // the Board knows the player's car
  sync(save) {
    const r = Board.row(save.board, YOU), b = Career.car(save);
    r.car = b.car; r.power = Career.rating(b);
  },

  // ----- figures -----
  car(save) { return save.cars[save.now] || save.cars[0]; },
  stats(build) {
    const key = [build.car, ...PART_IDS.map(p => build.parts[p]), ...Object.values(build.kind), ...Object.values(build.tune || {})].join();
    let s = CAREER_MEMO.get(key);
    if (!s) { if (CAREER_MEMO.size > 300) CAREER_MEMO.clear(); CAREER_MEMO.set(key, s = Build.stats(build)); }
    return s;
  },
  rating(build) { return Career.stats(build).rating; },
  // what this car becomes with every part, with the kinds that are fitted when nothing is chosen
  best(carId) { return Career.rating(Build.level(carId, 3)); },
  place(save) { return Board.place(save.board, YOU); },
  leaders(save) { return save.story.leaders.length; },
  percent(save) { return Math.max(...save.cars.map(b => Build.percent(b))); },
  classOf(rating) { let i = 0; CAREER.classes.forEach((c, k) => { if (rating >= c.from) i = k; }); return i; },
  time(hour) { const h = CAREER.hours; return hour >= h.night || hour < h.dawn ? 'night' : hour < h.day ? 'dawn' : hour < h.dusk ? 'day' : 'dusk'; },
  // is it the hour for something hidden at `when`? dawn and dusk are longer here than in the sky (CAREER.window)
  isTime(when, hour) { const w = CAREER.window[when]; return when === 'any' || (w ? hour >= w[0] && hour < w[1] : when === Career.time(hour)); },
  isNight(hour) { return Career.time(hour) === 'night'; },
  no(why, need, have, go, more) { return Object.assign({ ok: false, why, need, have, go: go || null }, more); },
  // the words of a refusal: {key, params}; params that are names of districts, cars or times go through tr() too
  say(r) {
    const p = { need: r.need, have: r.have };
    if (r.why === 'money') p.short = r.need - r.have;
    if (r.district) p.district = DISTRICTS[r.district].name;
    if (r.name) p.name = r.name;
    if (r.why === 'hour') p.when = WHEN_NAMES[r.need];
    return { key: (r.need === 1 && REFUSALS[r.why + '1']) || REFUSALS[r.why] || REFUSALS.unknown, params: p };
  },
  // the conditions of the moment, the one source for all rules, cards and the radio; it also brings save.hour and save.day up to the clock
  now(world) {
    const s = world.save, c = world.clock;
    if (s) { s.hour = c.hour; s.day = c.day; }
    return { hour: c.hour, day: c.day, night: Career.isNight(c.hour), time: Career.time(c.hour), tide: world.tide.open, tideNext: world.tide.next, dark: world.dark, cut: world.cut || null, weather: world.weather.kind, district: world.district };
  },

  // ----- power cuts -----
  // the plan of the night that begins on this day: {district, from, to} in hours (over 24 = after midnight), or null. The same for the same save.
  // Only open districts; one that hides something which needs the dark has its turn every second time
  cut(save, day) {
    const C = CAREER.cut, seed = save.board ? save.board.seed : 1, h = (d, k) => Utils.hash(d, (seed % 1e6) + k);
    const on = (d) => d > 1 && (h(d, 31) < C.chance || (d > 2 && !on(d - 1)));
    if (!on(day)) return null;
    const open = save.story ? Career.open(save) : DISTRICT_IDS;
    const hide = save.story ? FINDS.concat(TAPES).filter(f => f.when === 'dark' && f.leaders <= Career.leaders(save) && !save.story.finds.includes(f.id) && !save.story.tapes.includes(f.id)) : [];
    let n = 0; for (let d = 2; d < day; d++) if (on(d)) n++;
    const pick = hide.length && n % 2 === 0 ? hide.map(f => f.district) : open, from = C.from[0] + h(day, 33) * (C.from[1] - C.from[0]);
    return { district: pick[Math.floor(h(day, 32) * pick.length)], from, to: from + C.hours[0] + h(day, 34) * (C.hours[1] - C.hours[0]) };
  },
  // what is planned for this night: {cut, races: ids that can be driven without light}
  tonight(save) {
    const cut = Career.cut(save, Career.time(save.hour) === 'night' && save.hour < 12 ? save.day - 1 : save.day);
    return { cut, races: cut ? Career.races().filter(r => r.district === cut.district && r.night !== false).map(r => r.id) : [] };
  },

  // where money comes from now
  earn(save) { const r = Career.bestRace(save); return r ? { to: 'race', id: r.id } : { to: 'job' }; },

  // ----- districts and leaders -----
  // open for races: every beaten district and the next CAREER.open of the list
  open(save) {
    const beaten = d => save.story.leaders.includes(DISTRICTS[d].leader);
    let left = CAREER.open;
    return DISTRICT_IDS.filter(d => beaten(d) || left-- > 0);
  },
  district(save, id) {
    if (!DISTRICTS[id]) return Career.no('unknown');
    if (Career.open(save).includes(id)) return { ok: true };
    const next = Career.open(save).find(d => !save.story.leaders.includes(DISTRICTS[d].leader));
    return Career.no('district', DISTRICT_IDS.indexOf(id) + 1 - CAREER.open, Career.leaders(save), { to: 'leader', id: DISTRICTS[next].leader }, { district: id, name: RIVAL_BY_ID[DISTRICTS[next].leader].name });
  },

  // what a leader or the champion asks for: {id, beaten, ok, needs:[{why, need, have, ok}], refusal}
  leader(save, id) {
    const champion = id === CHAMPION.id, L = champion ? CHAMPION : LEADERS[id];
    if (!L) return { id, ok: false, beaten: false, needs: [], refusal: Career.no('unknown') };
    const beaten = champion ? save.board.crown : save.story.leaders.includes(id), needs = [];
    const need = (why, n, have, ok, go) => needs.push({ why, need: n, have, ok, go, district: L.district });
    if (champion) need('leaders', LEADER_IDS.length, Career.leaders(save), Career.leaders(save) >= LEADER_IDS.length, null);
    else need('wins', L.wins, save.career.wins[L.district] || 0, (save.career.wins[L.district] || 0) >= L.wins, { to: 'map', id: L.district });
    const place = Career.place(save), build = Career.rating(Career.car(save));
    need('place', L.place, place, place <= L.place, { to: 'board' });
    need('build', L.build, build, build >= L.build, { to: 'garage' });
    let refusal = null;
    if (beaten) refusal = Career.no('done');
    else if (!champion && !Career.district(save, L.district).ok) refusal = Career.district(save, L.district);
    else { const n = needs.find(x => !x.ok); if (n) refusal = Career.no(n.why, n.need, n.have, n.go, { district: n.district }); }
    return { id, champion, district: L.district || null, beaten, ok: !refusal, needs, refusal, pay: L.pay, points: L.points };
  },

  // who drives against the player in a leader's race: one entry like those of Career.grid
  leaderDriver(save, id, more = -Math.min(CAREER.leader.most, Career.help(CAREER.leader, save) * (save.career.tries[id] || 0))) {
    const row = Board.row(save.board, id), H = CAREER.leader, g = CAREER.grid[save.difficulty] || CAREER.grid.medium;
    const move = (H[save.difficulty] || 0) + (id === CHAMPION.id ? H.champion : 0) + more;
    return { id, name: row.name, car: row.car, power: row.power + move, skill: g.skill[1], style: row.style, pace: Career.pace(move) };
  },
  pace(points) { return Utils.clamp(1 + points * CAREER.pacePerPoint, CAREER.pace[0], CAREER.pace[1]); },

  // the race against a leader or the champion is over. Whether it may start is asked before it (Career.leader): the clock runs on meanwhile
  leaderDone(save, id, won, { hits = 0 } = {}) {
    const L = Career.leader(save, id), out = { ok: true, won, credits: 0, points: 0, was: Career.place(save), opened: null };
    if (!L.needs.length || L.beaten) return L.refusal;
    const D = CAREER.difficulty[save.difficulty] || CAREER.difficulty.medium;
    Board.meet(save.board, id, won, { hits });
    out.credits = Career.round(L.pay * D.pay * (won ? 1 : 0.12));
    save.credits += out.credits;
    if (won) {
      const before = Career.open(save);
      if (L.champion) { save.board.crown = true; Board.row(save.board, YOU).rating = Board.row(save.board, id).rating + 1; } else save.story.leaders.push(id);
      out.points = L.points;
      Board.gain(save.board, L.points);
      out.opened = Career.open(save).find(d => !before.includes(d)) || null;
      if (L.champion) Board.cap(save.board);
    } else save.career.tries[id] = (save.career.tries[id] || 0) + 1;
    out.place = Career.place(save); out.mark = Career.mark(save);
    return out;
  },

  // ----- races -----
  round(v) { return Math.round(v / 10) * 10; },
  range(race) { return race.rating || (DISTRICTS[race.district] || DISTRICTS.old).rating; },
  // the build rating the field is made for: the player's own, inside the range of the race
  level(save, race) { const r = Career.range(race); return Utils.clamp(Career.rating(Career.car(save)), r[0], r[1]); },
  // how often this race has been won lately; a day's rest gives a part back
  tired(save, race) {
    const r = save.career.runs[race.id];
    return r ? Math.max(0, r.tired - Math.max(0, save.day - r.day) * CAREER.tired.rest) : 0;
  },

  // money and points for a place. race: {id, kind, district, rating?, prize?, rep?}; prize and rep are factors, 1 when missing
  prize(save, race, place, { night = Career.isNight(save.hour), of = 6, call = false, dark = false } = {}) {
    const C = CAREER.classes[Career.classOf(Career.level(save, race))], K = CAREER.kinds[race.kind] || CAREER.kinds.circuit;
    const D = CAREER.difficulty[save.difficulty] || CAREER.difficulty.medium, t = Career.tired(save, race), n = CAREER.placePay.length - 1;
    const at = (list, x) => Utils.curve(list.map((v, i) => [i, v]), x);
    const p = place <= 1 ? 0 : place >= of ? n : Math.min(n, place - 1);      // the last of a small field gets the last one's share
    const more = (night ? CAREER.night : 1) * (call ? CAREER.call : 1) * (dark ? CAREER.cut.pay : 1);
    return {
      credits: Career.round(C.pay * K.pay * CAREER.placePay[p] * D.pay * more * at(CAREER.tired.pay, t) * (race.prize || 1)),
      points: Math.max(1, Math.round(C.points * K.points * CAREER.placePoints[p] * D.points * more * at(CAREER.tired.points, t) * (race.rep || 1))),
      tired: at(CAREER.tired.pay, t),
    };
  },

  // the losses in a row make the next race easier: points of build rating
  help(of, save) { return of.help[save.difficulty] === undefined ? of.help.medium : of.help[save.difficulty]; },
  easier(save) { return Math.min(CAREER.grid.most, Career.help(CAREER.grid, save) * ((save.career && save.career.streak) || 0)) + Career.beginner(save); },
  // before the first win of a career every field is slower still, more with each race
  beginner(save) {
    const G = CAREER.grid, runs = save.career ? Object.values(save.career.runs) : [];
    if (!save.career || save.story.leaders.length || runs.some(r => r.wins > 0)) return 0;
    const [at, more] = G.first[save.difficulty] || G.first.medium;
    return Math.min(G.firstMost, at + more * runs.reduce((a, r) => a + r.n, 0));
  },
  // the three marks of a trial (s) or a drift event (points) for a car of this rating: the card and the race use the same
  targets(race, rating, save) {
    const T = CAREER.target, level = T[save.difficulty] === undefined ? 'medium' : save.difficulty, [lo, hi] = Career.range(race), streak = Career.easier(save) / Career.help(CAREER.grid, save);      // in losses in a row
    if (race.kind === 'drift') { const k = T.drift[level] * Math.max(T.drift.least, 1 - Career.help(T.drift, save) * streak) * (1 - T.drift.first * Career.beginner(save)); return race.par.map(p => Math.round(p * k / 10) * 10); }
    const mid = (lo + Math.min(hi, 880)) / 2, k = Math.exp(CAREER.timePerPoint * (mid - Utils.clamp(rating, lo, hi) + T[level] + Career.easier(save)));
    return race.par.map(p => Math.round(p * k * 2) / 2);
  },
  // the field of a race with its cars, ready for World.startRace(world, race, {rivals}): as many as its kind has
  rivals(save, race, seed = 1) {
    const n = (race.count || RACE.field[race.kind] || 6) - 1;
    return n > 0 ? Career.grid(save, race, n, seed).map(r => Career.dress(save, r)) : [];
  },
  // a rival met in the street: his own car, moved to the player's level like the field of a duel
  street(save, id) {
    const G = CAREER.grid[save.difficulty] || CAREER.grid.medium, r = Board.row(save.board, id), mine = Career.rating(Career.car(save)), pace = Career.pace(mine + G.to + CAREER.grid.kind.duel - Career.easier(save) - r.power);
    return Career.dress(save, { id, name: r.name, car: r.car, power: Math.round(r.power + (pace - 1) / CAREER.pacePerPoint), pace, skill: G.skill[1], style: r.style });
  },
  dress(save, r) { return Object.assign(r, { build: Board.build(Board.row(save.board, r.id)) }); },

  // all a race card needs. now: Career.now(world), for the power cut
  raceInfo(save, race, now) {
    const dark = !!now && now.dark === race.district && race.night !== false;
    const open = Career.district(save, race.district), [lo, hi] = Career.range(race), mine = Career.rating(Career.car(save));
    return {
      ok: open.ok, refusal: open.ok ? null : open, level: Career.level(save, race), mine, range: [lo, hi],
      cls: CAREER.classes[Career.classOf(Career.level(save, race))].name, hard: mine < lo - 15 ? 'hard' : mine > hi + 15 ? 'easy' : 'even',
      prizes: [1, 2, 3].map(p => Career.prize(save, race, p, { dark })), dark, targets: race.par ? Career.targets(race, mine, save) : null, best: save.done[race.id] || null, wins: (save.career.runs[race.id] || { wins: 0 }).wins,
    };
  },

  // the rivals of a race, picked from the Board near the player's build rating: [{id, name, car, power, pace, skill, style}]
  // power is what they drive like: the car's rating moved by pace (Driver.pace) to where the field should be
  grid(save, race, n = 5, seed = 1) {
    const G = CAREER.grid[save.difficulty] || CAREER.grid.medium, level = Career.level(save, race) - Career.easier(save), used = {}, out = [];
    const rng = Utils.rng((Utils.hashText(String(race.id)) ^ Math.imul(seed | 0, 2654435761)) >>> 0);
    for (let i = 0; i < n; i++) {
      const target = level + Utils.lerp(G.from, G.to, n > 1 ? i / (n - 1) : 1) + (G.kind && G.kind[race.kind] !== undefined ? G.kind[race.kind] : CAREER.grid.kind[race.kind] || 0);
      let best = null, low = Infinity;
      for (const r of save.board.rows) {
        const luck = rng() * CAREER.grid.luck;
        if (r.id === YOU || used[r.id] || Board.isLeader(r.id)) continue;
        const v = Math.abs(r.power - target) + luck + (r.district === race.district ? 0 : CAREER.grid.away) - (r.mood.grudge >= BOARD.grudge.call ? CAREER.grid.foe : 0);
        if (v < low) { low = v; best = r; }
      }
      used[best.id] = true;
      // what the pace cannot carry (a beginner in the slowest car) the driver does
      const pace = Career.pace(target - best.power), power = Math.round(best.power + (pace - 1) / CAREER.pacePerPoint), skill = Utils.lerp(G.skill[0], G.skill[1], n > 1 ? i / (n - 1) : 1);
      out.push({ id: best.id, name: best.name, car: best.car, power, pace, skill: Utils.clamp(skill + Math.min(0, target - power) / CAREER.skillPoints, 0, 1), style: best.style });
    }
    return out;
  },

  // a race is over. result: {place, of, time, hits, order:[ids from first to last, 'you' among them], call: rival id}
  finish(save, race, result) {
    const open = Career.district(save, race.district);
    if (!open.ok) return open;
    const place = Math.max(1, result.place | 0), call = result.call && save.board.calls.some(c => c.id === result.call);
    const p = Career.prize(save, race, place, { of: result.of || 6, call, dark: !!result.dark }), was = Career.place(save), won = place === 1;
    const k = save.career.runs[race.id] || (save.career.runs[race.id] = { n: 0, wins: 0, lost: 0, tired: 0, day: save.day }), first = won && !k.wins, start = !k.n && Career.races().some(r => r.id === race.id) ? CAREER.fresh.pay : 0;
    save.credits += p.credits + start;
    k.tired = Math.min(CAREER.tired.pay.length - 1, Career.tired(save, race) + (won ? 1 : CAREER.tired.lost)); k.day = save.day; k.n++;
    k.lost = won ? 0 : k.lost + 1;
    save.career.streak = won ? 0 : save.career.streak + 1;
    if (won) { k.wins++; save.career.wins[race.district] = (save.career.wins[race.district] || 0) + 1; }
    const goal = won ? Career.carWon(save, race.kind) : null, points = p.points + (goal && goal.now ? CAREER.carGoal : 0), best = save.done[race.id], time = result.time || 0;
    save.done[race.id] = { place: best ? Math.min(best.place || 99, place) : place, time: best && best.time ? (time ? Math.min(best.time, time) : best.time) : time };
    const order = result.order || [], me = order.indexOf(YOU);
    order.forEach((id, i) => { if (i !== me && me >= 0) Board.meet(save.board, id, me < i, { hits: result.hits || 0 }); });
    if (result.call) Board.endCall(save.board, result.call);
    let named = false;                                           // own routes: the street gets the player's name
    const route = race.route !== undefined ? save.routes[race.route] : null;
    if (route && won) { route.wins = (route.wins || 0) + 1; named = route.wins === CAREER.route.wins; }
    return { ok: true, won, credits: p.credits + start, start, points, goal, was, place: Board.gain(save.board, points), mark: Career.mark(save), first, named, tired: p.tired };
  },

  // the goal of a car: {car, kind, have, n, done}
  carGoal(save, id) { const g = CAR_GOALS[id], have = Math.min(g.n, save.career.cars[id] || 0); return { car: id, kind: g.kind, have, n: g.n, done: have >= g.n }; },
  // a race of this kind is won in the car in use: its goal when that counts for it, now = reached with this race; else null
  carWon(save, kind) {
    const id = Career.car(save).car, g = Career.carGoal(save, id);
    if (g.done || g.kind !== kind) return null;
    save.career.cars[id] = g.have + 1;
    return Object.assign(Career.carGoal(save, id), { now: g.have + 1 >= g.n });
  },

  // an own route as a race for the functions above
  route(save, i) { const r = save.routes[i]; return r ? { id: 'route-' + i, route: i, kind: 'circuit', district: r.district || Career.open(save)[0], prize: CAREER.route.pay, rep: CAREER.route.pay } : null; },

  // races known to the game: data/races.js, when it is there
  races() { return typeof RACES !== 'undefined' ? RACES : []; },
  // the race that brings most now among those the car is good enough for (a race made for faster cars counts little); district: only there
  bestRace(save, district) {
    const open = Career.open(save);
    const mine = Career.rating(Career.car(save));
    let best = null, top = -1;
    const F = CAREER.fresh, short = Object.values(save.career.runs).reduce((a, k) => a + k.n, 0) < F.short;      // the first races are short ones
    for (const r of Career.races()) {
      if (r.leader || (district ? r.district !== district : !open.includes(r.district)) || !open.includes(r.district)) continue;
      const p = Career.prize(save, r, 1, { night: r.night === undefined || r.night === null ? Career.isNight(save.hour) : r.night, of: RACE.field[r.kind] });
      const k = save.career.runs[r.id], v = p.credits * (!k ? CAREER.fresh.run : (k.wins ? 1 : CAREER.fresh.win) * Math.pow(CAREER.fresh.lost, Math.min(3, k.lost))) * (Career.range(r)[0] > mine + CAREER.fresh.over ? CAREER.fresh.hard : 1) * (short && r.time > F.time ? F.long : 1);       // something new first
      if (v > top) { top = v; best = r; }
    }
    return best;
  },

  // a race by daylight that was never driven and is not made for faster cars; the best paid, or null
  dayRace(save) {
    const open = Career.open(save), mine = Career.rating(Career.car(save)) + CAREER.fresh.over, pay = r => Career.prize(save, r, 1, { night: false, of: RACE.field[r.kind] }).credits;
    return Career.races().filter(r => !r.leader && r.night !== true && open.includes(r.district) && !save.career.runs[r.id] && Career.range(r)[0] <= mine).sort((a, b) => pay(b) - pay(a))[0] || null;
  },

  // ----- garage -----
  // everything a build carries, joined with what was bought before: 'engine:2', 'kind:turbo:big', 'wing:3', 'paint:matt', 'twotone', 'pattern:keel', 'glow', 'lamp:#…', 'tint:1'
  fitted(b, had) {
    const s = new Set(Array.isArray(had) ? had.filter(x => typeof x === 'string') : []), k = b.look;
    for (const p of PART_IDS) { for (let l = 1; l <= b.parts[p]; l++) s.add(p + ':' + l); if (b.parts[p] >= 3 && KINDS[p]) s.add('kind:' + p + ':' + b.kind[p]); }
    for (const p of LOOK_IDS) if (k[p]) s.add(p + ':' + k[p]);
    if (k.paint && k.paint.kind !== 'gloss') s.add('paint:' + k.paint.kind);
    if (k.paint && k.paint.b) s.add('twotone');
    if (k.pattern) s.add('pattern:' + k.pattern);
    if (k.glow) s.add('glow');
    if (k.lamp && k.lamp !== LAMP_COLOURS[0].hex) s.add('lamp:' + k.lamp);
    if (k.tint) s.add('tint:' + k.tint);
    return [...s];
  },
  key(what, value) { return what === 'glow' || what === 'twotone' ? what : what + ':' + value; },
  has(save, what, value, i = save.now) { return (save.owned[i] || []).includes(Career.key(what, value)); },

  // the price here and now: 0 for what is owned or taken off; a part's level includes the levels not bought before it
  price(save, what, value) {
    const b = Career.car(save);
    if (PARTS[what]) { let sum = 0; for (let l = 1; l <= value; l++) if (!Career.has(save, what, l)) sum += Build.price(what, l, b.car); return sum; }
    if (what === 'colour' || what === 'patternColor' || !value || Career.has(save, what, value)) return 0;
    if (what.startsWith('kind:')) return Career.round(Build.price(what.slice(5), 3, b.car) * CAREER.kindPrice);
    return Build.price(what, value, b.car);
  },

  // may this be fitted to the car in use? {ok, price} or a refusal. what: a part, 'kind:<part>', a look part, 'paint' (kind),
  // 'colour' (hex), 'twotone' (hex|null), 'pattern' (id|null), 'patternColor', 'glow' (hex|null), 'lamp' (hex), 'tint'
  canFit(save, what, value) {
    const b = Career.car(save), hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    let known = true;
    if (PARTS[what]) {
      known = Number.isInteger(value) && value >= 0 && value <= 3;
      const need = known ? CAREER.shop[value] : 0;
      if (known && value > 0 && !Career.has(save, what, value) && Career.leaders(save) < need) return Career.no('leaders', need, Career.leaders(save), Career.toLeader(save));
    } else if (what.startsWith('kind:')) {
      const p = what.slice(5);
      known = !!KINDS[p] && !!KINDS[p][value];
      if (known && b.parts[p] < 3) return Career.no('level', 3, b.parts[p], { to: 'garage', id: p });
    } else if (LOOK[what]) known = !!LOOK[what].items[value];
    else if (what === 'paint') known = !!PAINT_KINDS[value];
    else if (what === 'colour' || what === 'twotone') {
      known = hex(value) || (what === 'twotone' && value === null);
      const c = PAINTS.find(p => p.hex === value), have = Build.style(b);
      if (c && c.style && have < c.style) return Career.no('style', c.style, have, { to: 'garage', id: 'look' });
    } else if (what === 'pattern') known = value === null || PATTERNS.some(p => p.id === value);
    else if (what === 'patternColor') known = hex(value);
    else if (what === 'glow') known = value === null || GLOW.colours.includes(value);
    else if (what === 'lamp') known = LAMP_COLOURS.some(p => p.hex === value);
    else if (what === 'tint') known = value >= 0 && value < TINT.prices.length;
    else known = false;
    if (!known) return Career.no('unknown');
    const price = Career.price(save, what, value);
    if (price > save.credits) return Career.no('money', price, save.credits, Career.earn(save));
    return { ok: true, price };
  },

  // buys if needed and fits; what was bought stays owned and can be put back free
  fit(save, what, value) {
    const can = Career.canFit(save, what, value), b = Career.car(save);
    if (!can.ok) return can;
    save.credits -= can.price;
    if (PARTS[what]) b.parts[what] = value;
    else if (what.startsWith('kind:')) b.kind[what.slice(5)] = value;
    else if (what === 'paint') b.look.paint.kind = value;
    else if (what === 'colour') b.look.paint.a = value;
    else if (what === 'twotone') b.look.paint.b = value;
    else b.look[what] = value;
    save.owned[save.now] = Career.fitted(b, save.owned[save.now]);
    Career.sync(save);
    return { ok: true, what, value, price: can.price, rating: Career.rating(b), percent: Build.percent(b) };
  },

  // trade: the car in use is given in, the price falls by its worth (never below 0)
  canBuyCar(save, id, trade = false) {
    if (!CARS[id]) return Career.no('unknown');
    if (save.cars.some(b => b.car === id)) return Career.no('have');
    if (CARS[id].story || (trade && CARS[Career.car(save).car].story)) return Career.no('story');
    if (Career.leaders(save) < CAR_SHOP[id]) return Career.no('leaders', CAR_SHOP[id], Career.leaders(save), Career.toLeader(save));
    const price = Career.carPrice(save, id, trade);
    return price > save.credits ? Career.no('money', price, save.credits, Career.earn(save)) : { ok: true, price };
  },
  carPrice(save, id, trade) { return Math.max(0, Build.price('car', 0, id) - (trade && !CARS[Career.car(save).car].story ? Career.worth(save, save.now) : 0)); },
  buyCar(save, id, trade = false) {
    const can = Career.canBuyCar(save, id, trade);
    if (!can.ok) return can;
    const old = save.now;
    save.credits -= can.price;
    Career.addCar(save, Build.default(id));
    if (trade) Career.drop(save, old);
    return { ok: true, price: can.price, index: save.now };
  },
  addCar(save, build) {
    save.cars.push(build);
    const i = save.cars.length - 1;
    save.owned[i] = Career.fitted(build);
    Career.use(save, i);
    return i;
  },
  use(save, i) {
    if (!save.cars[i]) return Career.no('unknown');
    save.now = i;
    Career.sync(save);
    return { ok: true, index: i };
  },
  // what the shop gives for a car with everything bought for it
  worth(save, i) {
    const b = save.cars[i];
    let sum = Build.price('car', 0, b.car) * CAREER.sell.car;
    for (const key of save.owned[i] || []) {
      const [what, v] = key.split(':');
      if (PARTS[what] || LOOK[what]) sum += Build.price(what, +v, b.car) * CAREER.sell.part;
    }
    return Career.round(sum);
  },
  canSell(save, i) {
    const b = save.cars[i];
    if (!b) return Career.no('unknown');
    if (CARS[b.car].story) return Career.no('story');
    if (save.cars.length < 2) return Career.no('last', 2, 1, { to: 'garage', id: 'cars' });
    return { ok: true, price: Career.worth(save, i) };
  },
  sellCar(save, i) {
    const can = Career.canSell(save, i);
    if (!can.ok) return can;
    save.credits += can.price;
    Career.drop(save, i);
    return { ok: true, price: can.price };
  },
  // takes a car out of the list; owned is numbered like cars
  drop(save, i) {
    save.cars.splice(i, 1);
    const owned = {};
    save.cars.forEach((b, k) => { owned[k] = save.owned[k < i ? k : k + 1]; });
    save.owned = owned;
    if (save.now > i || save.now >= save.cars.length) save.now = Math.max(0, save.now - 1);
    Career.sync(save);
  },

  // the next step that brings most rating for its price; none: the car has every part that is sold now
  advice(save) {
    const b = Career.car(save), mine = Career.rating(b);
    let best = null, top = -1;
    for (const p of PART_IDS) {
      const l = b.parts[p] + 1;
      if (l > 3 || Career.leaders(save) < CAREER.shop[l]) continue;
      const price = Career.price(save, p, l), t = Object.assign({}, b, { parts: Object.assign({}, b.parts, { [p]: l }) });
      const gain = Career.rating(t) - mine, v = (Math.max(0, gain) + 0.5) / (price + 200);
      if (v > top) { top = v; best = { what: p, value: l, price, gain }; }
    }
    return best;
  },
  // the cheapest look part that still counts for 100 %
  lookAdvice(save) {
    const b = Career.car(save), k = b.look, list = [];
    for (const p of LOOK_IDS) if (!k[p]) list.push([p, 1]);
    if (k.paint.kind === 'gloss' && !k.paint.b) list.push(['paint', 'metal']);
    if (!k.pattern) list.push(['pattern', 'keel']);
    if (!k.glow) list.push(['glow', GLOW.colours[0]]);
    return list.map(([what, value]) => ({ what, value, price: Career.price(save, what, value) })).sort((a, c) => a.price - c.price)[0] || null;
  },

  // what money is for when the car in use has every part that is sold: the cheapest car with a goal of its own that is not in the garage, or a
  // rare paint: {what: 'car' | 'paint', id, price, ok: the money is there}, or null
  wish(save) {
    if (Career.advice(save)) return null;
    const cars = CAR_IDS.filter(c => !CARS[c].story && Career.leaders(save) >= CAR_SHOP[c] && !save.cars.some(b => b.car === c)).map(id => ({ what: 'car', id, price: CARS[id].price }));
    const paints = ['pearl', 'mirror'].filter(id => !Career.has(save, 'paint', id)).map(id => ({ what: 'paint', id, price: Career.price(save, 'paint', id) }));
    const w = cars.concat(paints).sort((a, b) => a.price - b.price)[0];
    return w ? Object.assign(w, { ok: w.price <= save.credits }) : null;
  },

  // ----- jobs and finds -----
  // three jobs for save.day, the same for everybody with this seed. The places come from the city: district and `seed` choose them
  jobs(save) {
    const rng = Utils.rng((save.board.seed ^ Math.imul(save.day, 40503) ^ 0x5bd1) >>> 0), open = Career.open(save), out = [];
    const pick = l => l[Math.floor(rng() * l.length)], pay = CAREER.jobs.pay[Math.min(Career.leaders(save), CAREER.jobs.pay.length - 1)];
    const cars = CAR_IDS.filter(c => !CARS[c].story), D = CAREER.difficulty[save.difficulty] || CAREER.difficulty.medium;
    const kinds = Object.keys(JOB_KINDS), skip = Math.floor(rng() * kinds.length);
    for (let i = 0; i < CAREER.jobs.perDay; i++) {
      const kind = kinds[(i + skip) % kinds.length], K = JOB_KINDS[kind], from = pick(open), to = pick(open);
      const job = { id: save.day * 10 + i, i, kind, from, to, seed: Math.floor(rng() * 1e6), pay: Career.round(pay * K.pay * D.pay * (0.92 + rng() * 0.16)), points: CAREER.jobs.points, done: save.jobs.day === save.day && save.jobs.done.includes(i) };
      // loads and cars take turns, so the same one does not come back for many days; 7 has no common factor with 10 loads and 9 cars
      const turn = (list, k) => list[(Math.floor(Utils.hash(save.board.seed % 1e6, k) * list.length) + save.day * 7 + i) % list.length];
      const item = turn(JOB_KINDS.courier.items, 1), car = turn(cars, 2), goal = pick(JOB_KINDS.test.goals);
      if (kind === 'courier') { job.item = item; job.pace = K.pace[Math.max(0, ['easy', 'medium', 'hard'].indexOf(save.difficulty))]; } else job.car = car;
      if (kind === 'test') {
        const st = Career.stats(Build.default(car)), n = goal.id === 'speed' ? Math.floor(st.top * goal.share / 5) * 5 : goal.id === 'stop' ? Math.ceil(st.brake100 * goal.share) : goal.n;
        job.goal = { id: goal.id, n };
      }
      if (kind === 'clean') job.hits = K.hits;
      out.push(job);
    }
    return out;
  },
  // what makes a job a new one: its kind with its load or its car
  jobKey(job) { return job.kind + ':' + (job.item || job.car); },
  // the job to take now: one with a load or a car never had before, then the best paid; null when all of today are done
  jobNext(save) {
    const had = save.jobs.had || [], old = j => (had.includes(Career.jobKey(j)) ? 1 : 0);
    return Career.jobs(save).filter(j => !j.done).sort((a, b) => old(a) - old(b) || b.pay - a.pay)[0] || null;
  },
  // seconds for a delivery along a route of so many metres
  jobTime(job, metres) { return Math.ceil(metres / (job.pace / 3.6)) + 10; },
  // the words of a job: {key, params}; for a test drive params.goal is itself {key, params}
  jobText(job) {
    const K = JOB_KINDS[job.kind], p = { from: DISTRICTS[job.from].name, to: DISTRICTS[job.to].name };
    if (job.item) p.item = job.item;
    if (job.car) p.car = CARS[job.car].name;
    if (job.goal) p.goal = { key: JOB_KINDS.test.goals.find(g => g.id === job.goal.id).text, params: { n: job.goal.n } };
    return { key: K.text, params: p };
  },
  // well: in time, goal reached, without a scratch
  jobDone(save, i, well) {
    const job = Career.jobs(save)[i];
    if (!job) return Career.no('unknown');
    if (job.done) return Career.no('done');
    const credits = Career.round(job.pay * (well ? 1 : CAREER.jobs.late)), points = well ? job.points : 0, was = Career.place(save);
    save.jobs.done.push(i);
    if (!save.jobs.had) save.jobs.had = [];
    if (!save.jobs.had.includes(Career.jobKey(job))) save.jobs.had.push(Career.jobKey(job));
    save.credits += credits;
    return { ok: true, well: !!well, credits, points, was, place: Board.gain(save.board, points), mark: Career.mark(save) };
  },

  item(id) { return FINDS.find(f => f.id === id) || TAPES.find(f => f.id === id) || null; },
  // may it be found now? where: {tide: the Low Road is dry, dark: id of the district without light}
  canFind(save, id, where = {}) {
    const f = Career.item(id);
    if (!f) return Career.no('unknown');
    if (save.story.finds.includes(id) || save.story.tapes.includes(id)) return Career.no('done');
    if (Career.leaders(save) < f.leaders) return Career.no('leaders', f.leaders, Career.leaders(save), Career.toLeader(save));
    if (f.when === 'tide') return where.tide ? { ok: true } : Career.no('tide', 'tide', null, { to: 'map' });
    if (f.when === 'dark') return where.dark === f.district ? { ok: true } : Career.no('dark', 'dark', null, { to: 'map' }, { district: f.district });
    const now = Career.time(save.hour);
    return Career.isTime(f.when, save.hour) ? { ok: true } : Career.no('hour', f.when, now, { to: 'garage', id: f.when });
  },
  find(save, id, where) {
    const can = Career.canFind(save, id, where);
    if (!can.ok) return can;
    const part = !!Career.item(id).part, list = part ? save.story.finds : save.story.tapes, credits = part ? CAREER.find.part : CAREER.find.tape;
    list.push(id);
    save.credits += credits;
    let car = null;
    if (part && list.length === FINDS.length && !save.cars.some(b => b.car === 'halcyon')) {     // Viggo's car stands complete: every part at level 1
      const b = Build.level('halcyon', 1), now = save.now;
      b.look.paint.a = PAINTS.find(p => p.id === 'halcyon').hex;
      car = Career.addCar(save, b);
      Career.use(save, now);                                     // it waits in the garage; the player takes it when ready
    }
    return { ok: true, id, part, credits, count: list.length, of: part ? FINDS.length : TAPES.length, car };
  },
  // what is hidden, open and not found: for hints; now: only what the hour allows
  findsOpen(save, now) {
    return FINDS.concat(TAPES).filter(f => !save.story.finds.includes(f.id) && !save.story.tapes.includes(f.id) && f.leaders <= Career.leaders(save) && (!now || Career.isTime(f.when, save.hour)));
  },

  // ----- the Last Lap -----
  goals(save) {
    const l = Career.leaders(save), p = Career.place(save), c = Career.percent(save);
    return [
      { why: 'leaders', need: LEADER_IDS.length, have: l, ok: l >= LEADER_IDS.length },
      { why: 'first', need: 1, have: p, ok: p === 1 && save.board.crown },
      { why: 'percent', need: CAREER.lap.need, have: c, ok: c >= CAREER.lap.need },
    ];
  },
  canLap(save) {
    const g = Career.goals(save).find(x => !x.ok);
    if (g) return Career.no(g.why, g.need, g.have, g.why === 'leaders' ? Career.toLeader(save) : g.why === 'first' ? { to: 'board' } : { to: 'garage' });
    return { ok: true };                                          // it waits for no hour: its start lets the time pass to dusk
  },
  // the last four leaders and Noor; each lost Last Lap makes them a little slower
  lapGrid(save) {
    const more = CAREER.lap.move - Math.min(CAREER.lap.most, CAREER.lap.help * (save.career.tries.lap || 0));
    return LEADER_IDS.slice(-4).concat(CHAMPION.id).map(id => Career.leaderDriver(save, id, more));
  },
  lapDone(save, place) {
    if (Career.goals(save).some(g => !g.ok)) return Career.canLap(save);
    const won = place === 1, credits = Career.round(CAREER.lap.pay * (CAREER.difficulty[save.difficulty] || CAREER.difficulty.medium).pay * (won ? 1 : 0.15));
    save.credits += credits;
    if (won) save.career.lap = 'won'; else save.career.tries.lap = (save.career.tries.lap || 0) + 1;
    return { ok: true, won, credits };
  },

  // ----- the next goal -----
  // the unbeaten leader who is nearest: fewest conditions missing, then the order of the districts
  nearest(save) {
    const left = Career.open(save).map(d => DISTRICTS[d].leader).filter(id => !save.story.leaders.includes(id));
    if (!left.length) return save.board.crown ? null : Career.leader(save, CHAMPION.id);
    return left.map(id => Career.leader(save, id)).sort((a, b) => a.needs.filter(n => !n.ok).length - b.needs.filter(n => !n.ok).length)[0];
  },
  // a place of BOARD.marks reached for the first time: the place, else null. Asked by whatever moves the player
  mark(save) {
    const p = Career.place(save), m = BOARD.marks.filter(k => p <= k && k < save.career.mark).pop();
    if (!m) return null;
    save.career.mark = m;
    return m;
  },
  toLeader(save) { const l = Career.nearest(save); return l ? { to: 'leader', id: l.id } : { to: 'board' }; },

  // the next car: one that can meet the champion one day and becomes clearly faster than this one with the parts sold now (or this one
  // never can). Owned first, then the strongest that can be paid, then the cheapest to save for: {own: index|-1, id, price, trade: only with the old car given in}
  carFor(save) {
    const level = CAREER.shop.filter(n => Career.leaders(save) >= n).length - 1, mine = Career.rating(Career.car(save)), end = Career.leaders(save) >= CAREER.shop[3];
    const reach = c => (level >= 3 ? Career.best(c) : Career.rating(Build.level(c, level)));
    const good = c => Career.best(c) >= CHAMPION.build && (end || reach(c) >= mine + CAREER.step);
    const own = save.cars.map((b, i) => ({ own: i, id: b.car, price: 0 })).filter(x => x.own !== save.now && good(x.id)).sort((a, b) => reach(b.id) - reach(a.id))[0];
    if (own) return own;
    const shop = CAR_IDS.filter(c => !CARS[c].story && !save.cars.some(b => b.car === c) && Career.leaders(save) >= CAR_SHOP[c] && good(c)).map(c => { const full = CARS[c].price, trade = full > save.credits; return { own: -1, id: c, trade, price: Career.carPrice(save, c, trade) }; });
    return shop.filter(x => x.price <= save.credits).sort((a, b) => reach(b.id) - reach(a.id))[0] || shop.sort((a, b) => a.price - b.price)[0] || null;
  },

  // a second car once the first is at 100 %: the cheapest that the money at hand makes faster than it, price and parts together
  // (between two levels of parts the rating grows evenly with the money)
  second(save) {
    const mine = Career.rating(Career.car(save)) + CAREER.second, out = [];
    for (const c of CAR_IDS) {
      if (CARS[c].story || save.cars.some(b => b.car === c) || Career.leaders(save) < CAR_SHOP[c]) continue;
      let sum = CARS[c].price, was = Career.rating(Build.default(c)), need = was >= mine ? sum : 0;
      for (let l = 1; l <= 3 && !need; l++) {
        let more = 0; for (const p of PART_IDS) more += Build.price(p, l, c); const r = Career.rating(Build.level(c, l));
        if (r >= mine) need = sum + more * (mine - was) / (r - was); sum += more; was = r;
      }
      if (need && need <= save.credits) out.push({ id: c, price: CARS[c].price, sum: need });
    }
    return out.sort((a, b) => a.sum - b.sum)[0] || null;
  },

  // the one best goal for the goal chip: {kind, key, params, go, have, need}
  next(save) {
    const goal = (kind, key, params, go, have, need) => ({ kind, key: GOALS[key], params: params || {}, go, have, need });
    const g = Career.goals(save), race = d => { const r = Career.bestRace(save, d) || Career.bestRace(save); return { to: 'race', id: r ? r.id : null, district: d || null }; };
    if (save.career.lap === 'won') return goal('free', 'free', {}, race());
    if (g.every(x => x.ok)) return goal('lap', 'lap', {}, { to: 'lap' });
    const L = Career.nearest(save), name = L && RIVAL_BY_ID[L.id].name, where = L && L.district ? DISTRICTS[L.district].name : null;
    // every part that is sold is fitted and the next car is far: something small for the look, it counts for the 100 % too. Also before another try at a leader
    const treat = () => {
      const l = Career.leaders(save) < CAREER.shop[3] && !Career.advice(save) && Career.lookAdvice(save);
      return l && l.price <= save.credits * CAREER.treat ? goal('look', 'look', { part: LOOK[l.what] ? LOOK[l.what].name : LOOK_WORDS[l.what], price: l.price }, { to: 'garage', id: l.what, what: l.what, value: l.value }) : null;
    };
    // lost to this leader and rich enough for a faster car: that first
    const other = L && L.ok && save.career.tries[L.id] && g[2].ok && Career.second(save);
    if (other) return goal('car', 'second', { car: CARS[other.id].name, price: other.price }, { to: 'garage', id: 'cars', car: other.id, trade: false });
    if (L && L.ok && save.career.tries[L.id] && treat()) return treat();
    if (L && L.ok) return L.champion ? goal('leader', 'champion', { name }, { to: 'leader', id: L.id }) : goal('leader', 'leader', { name, district: where }, { to: 'leader', id: L.id });

    // the car: when everything sold for it is fitted, or it can never meet the champion, a stronger one; else the best part; at last the look
    const b = Career.car(save), a = Career.advice(save), late = Career.leaders(save) >= CAREER.shop[3];
    const want = !a && !late || late && Career.best(b.car) < CHAMPION.build ? Career.carFor(save) : null;
    if (want && want.own >= 0) return goal('use', 'use', { car: CARS[want.id].name }, { to: 'garage', id: 'cars', index: want.own });
    if (want && want.price <= save.credits) return goal('car', want.trade ? 'trade' : 'car', { car: CARS[want.id].name, price: want.price, old: CARS[b.car].name }, { to: 'garage', id: 'cars', car: want.id, trade: want.trade });
    if (a && !want && a.price <= save.credits * CAREER.spend) return goal('part', 'part', { part: PARTS[a.what].name, level: a.value, price: a.price }, { to: 'garage', id: a.what, what: a.what, value: a.value });
    if (!a && !want && late) {
      const l = Career.lookAdvice(save);
      if (l && l.price <= save.credits) return goal('look', 'look', { part: LOOK[l.what] ? LOOK[l.what].name : LOOK_WORDS[l.what], price: l.price }, { to: 'garage', id: l.what, what: l.what, value: l.value });
    }

    if (treat()) return treat();

    const more = g[2].ok && Career.second(save);
    if (more) return goal('car', 'second', { car: CARS[more.id].name, price: more.price }, { to: 'garage', id: 'cars', car: more.id, trade: false });

    // by day: Viggo's parts and jobs
    if (!Career.isNight(save.hour)) {
      const f = Career.findsOpen(save, true)[0];
      if (f) return goal('find', 'find', { hint: f.hint }, { to: 'map', id: f.id, district: f.district });
      const j = Career.jobNext(save), day = (!j || (save.jobs.had || []).includes(Career.jobKey(j))) && Career.dayRace(save);      // only jobs known by heart: a new race by daylight
      if (day) return goal('race', 'dayRace', { name: day.name, district: DISTRICTS[day.district].name }, { to: 'race', id: day.id, district: day.district });
      if (j) return goal('job', 'job', { job: JOB_KINDS[j.kind].name, pay: j.pay }, { to: 'job', id: j.i });
    }
    const call = save.board.calls[0];
    if (call) return goal('call', 'call', { name: RIVAL_BY_ID[call.id].name }, { to: 'call', id: call.id, race: race(L && L.district).id });
    const miss = L && L.needs.find(n => !n.ok);
    if (want && (!miss || miss.why === 'build')) return goal('race', want.trade && !CARS[b.car].story ? 'saveTrade' : 'save', { car: CARS[want.id].name, old: CARS[b.car].name, have: save.credits, need: want.price }, race(), save.credits, want.price);
    if (miss && miss.why === 'wins') return goal('race', 'wins', { district: where, have: miss.have, need: miss.need }, race(L.district), miss.have, miss.need);
    if (miss && miss.why === 'place') return goal('race', 'place', { have: miss.have, need: miss.need }, race(), miss.have, miss.need);
    if (miss && miss.why === 'build') return goal('race', 'build', { have: miss.have, need: miss.need }, race(), miss.have, miss.need);
    return goal('race', 'percent', { have: g[2].have }, race(), g[2].have, 100);
  },

  // ----- cheats (Alt + digit, for tests) -----
  // 1…6 beside the leader of that district, who can be challenged at once · 8 place 2 on the Board · 9 every part and car. Gives the English text of the banner, or null
  cheat(n, world, save) {
    const full = b => { for (const p of PART_IDS) b.parts[p] = 3; };
    if (n >= 1 && n <= DISTRICT_IDS.length) {
      const id = DISTRICT_IDS[n - 1], L = LEADERS[DISTRICTS[id].leader], p = world.city.places.find(q => q.type === 'race' && City.districtAt(world.city, q.x, q.z) === id);
      if (!p || world.race) return null;
      for (const d of DISTRICT_IDS.slice(0, Math.max(0, n - CAREER.open))) if (!save.story.leaders.includes(DISTRICTS[d].leader)) save.story.leaders.push(DISTRICTS[d].leader);
      save.career.wins[id] = Math.max(L.wins, save.career.wins[id] || 0);
      for (let i = 0; i < 400 && Career.place(save) > L.place; i++) Board.gain(save.board, 25);
      if (Career.rating(Career.car(save)) < L.build) { full(Career.car(save)); if (Career.rating(Career.car(save)) < L.build) { const b = Build.level('gt', 3), i = save.cars.findIndex(c => c.car === 'gt'); if (i < 0) Career.addCar(save, b); else { save.cars[i].parts = b.parts; Career.use(save, i); } } }
      save.owned[save.now] = Career.fitted(Career.car(save), save.owned[save.now]); Career.sync(save);
      Car.rebuild(world.player.car, Career.car(save)); Car.place(world.player.car, p); world._backN = 0;
      return 'beside the leader of ' + DISTRICTS[id].name;
    }
    if (n === 8) { for (let i = 0; i < 400 && Career.place(save) > CHAMPION.place; i++) Board.gain(save.board, 60); return 'place 2 on the Board'; }
    if (n === 9) {
      for (const id of CAR_IDS) if (!save.cars.some(b => b.car === id)) { save.cars.push(Build.default(id)); }
      save.cars.forEach((b, i) => { full(b); save.owned[i] = Career.fitted(b, save.owned[i]); });
      Career.sync(save); if (!world.race) Car.rebuild(world.player.car, Career.car(save));
      return 'all cars and all parts';
    }
    return null;
  },
};
