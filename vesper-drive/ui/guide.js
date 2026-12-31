'use strict';

// Vesper Drive — who talks to the player and where to go next: the scenes of the story one by one while nothing moves, their strips and the
// radio while driving, each hint once at its moment (data/hints.js says when), the one goal of the chip and the way to it on the
// minimap. Rules and texts: sim/story.js, sim/career.js. Guide.frame(dt) runs with the drive; game.js calls the rest.

const Guide = (() => {
  const save = () => Save.data;
  let stuckSaid = false, t = 0, tick = 0, still = 0, goal = null, spot = null, aim = null, way = 0, hits = 0, slow = 0, told = null;

  // ---------- scenes ----------
  const speech = (sc) => sc.lines.map((l) => ({ who: l.who, name: l.name, role: l.role, text: l.key, params: words(l.params), title: sc.title }));
  const words = (p) => { const o = {}; for (const k in p || {}) o[k] = typeof p[k] === 'string' ? tr(p[k]) : p[k]; return o; };
  // the next scene that needs a still world, then the one after it, then `then`; false when there is none
  function scenes(then) {
    const sc = Story.next(save(), false);
    if (!sc) return false;
    const on = () => { Story.done(save(), sc.id); Save.write(); if (!scenes(then)) then(); };
    // the ending is a film on Heron Quay, then the figures of this career; where nothing can be drawn it is told like the others
    if (sc.id === 'ending') Film.ending(speech(sc), on); else Dialog.talk(speech(sc), on);
    return true;
  }
  // a strip counts as told when its last line is on the screen: a pause or a race that cuts it off brings it again from its first line
  let telling = null;
  function strips() {
    const sc = Story.next(save(), true);
    if (!sc || (telling === sc.id && Dialog.radioOn)) return;
    const L = speech(sc); telling = sc.id;
    L.forEach((l, i) => Dialog.radio(l.who, l.text, l.params, i < L.length - 1 ? l : Object.assign(l, { shown() { Story.done(save(), sc.id); telling = null; } })));
  }
  // a leader has something to say when the player passes and when he passes the player, each once in a race
  let sides = null;
  function passing(r) {
    if (!sides || sides.race !== r) { sides = { race: r, is: {}, said: {} }; for (const c of r.cars) if (c !== r.me && c.id) sides.is[c.id] = c.dist > r.me.dist; return; }
    if (r.t < 6 || Dialog.radioOn) return;
    for (const c of r.cars) {
      const P = c !== r.me && PASSING[c.id], d = c.dist - r.me.dist; if (!P || c.done || Math.abs(d) < 5 || sides.is[c.id] === d > 0) continue;
      sides.is[c.id] = d > 0; const k = c.id + (d > 0); if (sides.said[k]) continue; sides.said[k] = true;
      Dialog.radio(c.id, P[d > 0 ? 1 : 0], {}, { name: RIVAL_BY_ID[c.id].name }); return;
    }
  }
  function hint(name) {
    if (!save().hints || Dialog.radioOn) return;
    const h = Story.hint(save(), name, { input: Input.device, t });
    if (h) { if (Flow.world && Flow.world.race) first++; Dialog.radio('hint', h.key, words(h.params), { hint: true }); }
  }

  // ---------- the goal and the way ----------
  // where a goal of the career lies: { x, z } or null
  function spotOf(go) {
    if (!go) return null;
    const w = Flow.world, c = w.player.car, P = w.city.places, near = (types) => P.filter((p) => types.includes(p.type)).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    switch (go.to) {
      case 'garage': return near(LOOK[go.id] || ['paint', 'pattern', 'glow', 'look', 'lamp', 'tint', 'colour'].includes(go.id) ? ['garage', 'paint'] : go.id === 'cars' || PARTS[go.id] ? ['garage', 'shop'] : ['garage']);
      case 'race': { const r = go.id && Trips.race(go.id); return Trips.gateOf(r ? r.district : go.district || Career.open(save())[0]); }
      case 'leader': return Trips.gateOf(Trips.leaderDistrict(go.id));
      case 'job': { const j = Trips.jobsNow().find((x) => x.i === go.id) || Trips.jobsNow()[0]; return j ? Trips.jobFrom(j) : null; }
      case 'map': { const m = Trips.marks().find((x) => x.id === go.id); return m || (go.id && Trips.gateOf(go.id)) || null; }
      case 'lap': return Trips.gateOf('coast');
      default: return null;
    }
  }
  // before the first race nobody but the story talks: no radio, no calls, no tips about the city
  const begun = () => Object.keys(save().career.runs).length > 0;
  // the first evening has one goal: the race the story talks about
  function next() {
    const s = save();
    if (!begun()) { const r = Trips.races('old').find((x) => Career.range(x)[0] <= 150) || Career.bestRace(s, 'old'); return { kind: 'race', key: 'Drive to Wallgate: your first race starts there.', params: {}, go: { to: 'race', id: r.id, district: 'old' } }; }
    return Career.next(s);
  }
  function setGoal() {
    if (!Flow.world) return;
    goal = next(); way = 0;
    const p = aim || spotOf(goal.go); spot = p;
    HUD.goal({ text: aim ? aim.name : Words.say(goal), said: true, x: p ? p.x : undefined, z: p ? p.z : undefined, note: () => { const j = Trips.jobText(); return j ? j.note : null; }, job: () => Trips.jobText() });
  }
  // a way the player has chosen on the map goes before the goal; null takes it away
  function go(a) { aim = a; setGoal(); }
  function route() {
    const w = Flow.world, c = w.player.car, job = Trips.job, p = w.race ? null : job ? job.to : aim || spotOf(goal && goal.go);
    if (!p) { w.route = null; return; }
    const d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d < 25) { w.route = null; if (aim && !job) go(null); return; }
    const old = w.route && w.route.x === p.x && w.route.z === p.z ? w.route : null;
    if (old) {                                                         // on the way: what lies behind is cut off
      let k = 0, b = 1e9; for (let i = 0; i < Math.min(old.pts.length, 60); i++) { const e = Math.hypot(old.pts[i].x - c.x, old.pts[i].z - c.z); if (e < b) { b = e; k = i; } }
      if (b < 45) { if (k) old.pts.splice(0, k); return; }
    }
    const R = City.route(w.city, c, p, { tide: w.tide.open && !w.tide.warn, avoid: (r) => r.steps });
    w.route = { pts: R.pts.slice(), x: p.x, z: p.z, length: R.length };
  }
  // the way that is left, m along the streets, and where it goes from here: the angle to the point `m` metres ahead on it (+ = to the right); null without a way
  const left = { far: 0, turn: 0 };
  function ahead(m) {
    const w = Flow.world, c = w.player.car, P = w.route && w.route.pts; if (!P || P.length < 2) return null;
    let b = 0, e = 1e9, s = 0, q = null; for (let i = 0; i < Math.min(P.length, 60); i++) { const d = Math.hypot(P[i].x - c.x, P[i].z - c.z); if (d < e) { e = d; b = i; } }
    for (let i = b + 1; i < P.length; i++) { s += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); if (!q && s >= m) q = P[i]; }
    q = q || P[P.length - 1]; left.far = s + e; left.turn = -Utils.angle(Math.atan2(q.x - c.x, q.z - c.z) - c.a); return left;
  }
  // the place of the goal opens its door from further away than the others: nobody hits a circle of 9 m at the first try
  function atGoal(w, c) { return !w.at && !w.race && !Trips.job && !aim && spot && ['race', 'garage', 'shop', 'paint'].includes(spot.type) && Math.hypot(spot.x - c.x, spot.z - c.z) < ARRIVE.reach ? spot : null; }
  // with the automatic gas nobody can stop with one thumb: near the place of the goal the car slows down by itself and stands there until the screen is touched again
  let there = null;
  function arrive(input) {
    const w = Flow.world, c = w.player.car, j = Trips.job; if (w.race || Input.device !== 'touch' || !Save.data.autoGas) return;
    const p = j ? j.to : aim || spot; if (!p) return;
    const d = Math.hypot(p.x - c.x, p.z - c.z), v = Math.abs(c.speed); if (d > ARRIVE.free) { there = null; return; } if (there === p || d > ARRIVE.from) return;
    const want = d < ARRIVE.at ? 0 : ARRIVE.v + (d - ARRIVE.at) * ARRIVE.slope;
    if (v > want) { input.gas = 0; input.nitro = false; input.brake = Math.max(input.brake, Math.min(1, (v - want) / 5)); }
    if (want === 0 && v < 1) { there = p; Input.halt(); }
  }

  // ---------- the drive ----------
  // a bend: how much the way ahead turns between a and b metres
  function bendAhead(w, a, b) {
    const P = w.race ? w.race.path : w.route && w.route.pts;
    if (!P || P.length < 3) return 0;
    let i = w.race ? w.race.me.i : 0, s = 0, k = 0, h = null;
    for (let n = 0; n < 80 && i + 1 < P.length; n++, i++) { const l = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z), q = Math.atan2(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z); if (s >= a && h !== null) k += Math.abs(Utils.angle(q - h)); h = q; s += l; if (s > b) break; }
    return k;
  }
  // no word about the nitro where the player is about to stop: at a gate, a shop or the end of the way
  const roomy = (w, c) => !w.at && !w.city.places.some((p) => Math.abs(p.x - c.x) < 220 && Math.abs(p.z - c.z) < 220 && Math.hypot(p.x - c.x, p.z - c.z) < 220);
  // the first race has enough to look at: three hints at most
  let first = 0;
  function hints(w, c) {
    const r = w.race, v = Math.abs(c.speed), run = r && r.state === 'run', surface = c.surface;
    if (r && !begun() && first >= 3) return;
    if (r && r.state === 'grid') { for (const k of ['drag', 'drift', 'trial', 'chase', 'duel']) if (r.kind === k) hint(k); }
    if (r && !run) return;
    if (v > 16 && bendAhead(w, 40, 95) > 1) hint(surface === 'cobble' ? 'cobble' : 'corner');
    if (v > 14 && run && bendAhead(w, 10, 50) > 1.1) hint('slide');
    if (v > 18 && c.nitro > 0.95 && bendAhead(w, 0, 160) < 0.12 && (r ? r.goal - r.me.dist > 260 : w.route && roomy(w, c))) hint('nitro');
    if (c.nitro < 0.05) hint('nitroEmpty');
    if (w.env.wet > 0.6 && v > 10) hint('wet');
    if (['gravel', 'dirt', 'sand'].includes(surface) && v > 6) hint('gravel');
    if (c.draft > 0.4 && v > 20) hint('draft');
    if (hits === 1) hint('wall'); if (run && hits > 1 && r.rewinds > 0) hint('rewind');
    const dark = Career.isNight(w.clock.hour);
    if (dark && v > 27 && Career.car(save()).parts.lamps < 2 && !run) hint('lamp');
    if (r) return;
    if (w.at && still > 1.5) hint('place');
    if (!begun()) return;
    if (v > 8) hint('map');
    if (dark) hint('night'); else if (!dark && w.clock.hour > 7 && w.clock.hour < 18 && v > 8) hint('traffic');
    if (w.tide.warn && c.surface === 'seabed') hint('tide'); if (w.at && w.at.type === 'tide' && !w.tide.open) hint('tideShut');
    if (save().board.calls.length) hint('call'); if (Object.values(save().career.wins).some((n) => n > 1)) hint('route');
    const near = Story.near(save(), c.x, c.z); if (near && Career.canFind(save(), near.id, { tide: w.tide.open, dark: w.dark }).ok) hint('find');
    for (const p of w.city.ramps) if (v > 12 && Math.abs(p.x - c.x) < 75 && Math.abs(p.z - c.z) < 75 && ((p.x - c.x) * Math.sin(c.a) + (p.z - c.z) * Math.cos(c.a)) > 30) { hint('jump'); break; }
  }
  // whoever drives round a hidden thing for long gets help from the radio: first its riddle, later how far it is and on which side
  const seek = { id: null, t: 0, n: 0 };
  function nearFind(w, c) {
    const n = Story.near(save(), c.x, c.z, FIND_HELP.reach); if (!n || Trips.job) { if (!n) seek.t = Math.max(0, seek.t - 0.05); return; }
    if (n.id !== seek.id) { seek.id = n.id; seek.t = seek.n = 0; }
    if (!Career.canFind(save(), n.id, { tide: w.tide.open, dark: w.dark }).ok) return;
    seek.t += 0.25; if (seek.t < FIND_HELP.after[Math.min(seek.n, 1)] || Dialog.radioOn) return; seek.t = 0; seek.n++;
    const h = HIDES[n.id];
    if (seek.n === 1) { Dialog.radio('mira', h.riddle, {}, {}); return; }
    const a = -Utils.angle(Math.atan2(h.x - c.x, h.z - c.z) - c.a), side = Math.abs(a) < 0.6 ? 'I think it is right in front of you, about {n} m.' : Math.abs(a) > 2.5 ? 'You have passed it. It is behind you, about {n} m.' : a > 0 ? 'Look to the right, about {n} m away.' : 'Look to the left, about {n} m away.';
    Dialog.radio('mira', side, { n: Math.max(5, Math.round(n.dist / 5) * 5) }, {});
  }
  function frame(dt) {
    const w = Flow.world, c = w.player.car; t += dt;
    if (w.stuck > WORLD.reset.tell && !stuckSaid) { stuckSaid = true; HUD.message(tr('Stuck? The car is put back on the road') + (Input.device === 'keys' ? ' · R' : ''), '', 2); } else if (!w.stuck) stuckSaid = false;
    still = Math.abs(c.speed) < 2 ? still + dt : 0;
    if ((tick -= dt) > 0) return;
    tick = 0.25;
    const quiet = w.race && w.race.state !== 'run';
    // a place counts when the car stops there
    if (!w.race && w.at && still > 0.2 && told !== w.at.id) { told = w.at.id; if (w.at.type === 'race') { save().seen['gate-' + w.at.id.slice(5)] = true; } Story.on(save(), 'at', { type: w.at.type, id: w.at.id }); }
    if (!w.at) told = null;
    const h = Trips.here() || atGoal(w, c), p = HUD.place;
    if (h && (!p || p.type !== h.type || p.id !== h.id) && !w.at) HUD.atPlace(h); else if (!h && p && (!w.at || p.type === 'job' || p.type === 'find' || p.type === 'rival')) HUD.atPlace(w.at ? { id: w.at.id, type: w.at.type } : null);
    if (!w.race && !Trips.job && still > 0.5 && Story.next(save(), false)) { Flow.drive(); return; }      // stops the world and shows it
    if (w.race && !quiet) passing(w.race); if (!w.race && begun()) nearFind(w, c);
    if (!quiet) { hint('start'); strips(); hints(w, c); }           // how to drive comes before everything else
    if (!w.race && begun()) {
      const r = Story.radio(save(), Career.now(w));
      if (r) Dialog.radio(r.who, r.key, words(r.params));
    }
    if ((way -= 0.25) <= 0) { way = 1; route(); }
    if ((slow += 0.25) > 10) { slow = 0; if (!Trips.job) { const k = next(); if (JSON.stringify(k) !== JSON.stringify(goal)) setGoal(); } }
  }
  Events.on('hit', (e) => { if (e.car === Flow.player() && e.force > 4) hits++; });
  Events.on('go', () => { hits = 0; });
  Events.on('district', (e) => { if (Flow.state === 'drive') Story.on(save(), Flow.world.race && Trips.now && Trips.now.type === 'lap' ? 'lapDistrict' : 'district', { id: e.id }); });
  return { scenes, hint, frame, goal: setGoal, go, next, spotOf, words, ahead, arrive, reset() { first = 0; telling = null; t += 99; /* a new game does not wait for the gap after the hint of the last one */ goal = null; aim = null; told = null; there = null; }, get aim() { return aim; }, get now() { return goal; } };
})();
