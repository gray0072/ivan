'use strict';

// Vesper Drive — free driving, checked without a picture; the parts "streets" and "dares" of tools/races-check.js (--only streets, --only dares):
//   score: a chain fills, is banked after three calm seconds, is lost by a knock; the same trick in one place pays less and less; ten minutes of the best
//   driving bring about one prize and never more; a race pays nothing; an old save gets its new part · dares: results, marks, a set · surprises: each one
//   from its start to its end, by a player who does what it asks for · people: never on a road, never touched, whatever the car does
// check(G) → [[good, name, more], …] · dares(G, part, of) the same for a share of the dares, driven by the bot of tools/dares.js

function check(G) {
  const { City, World, Car, Events, PHYS, Flair, Dares, Surprise, Folk, FLAIR, FOLK, SURPRISE, Career, Utils } = G, city = G.city, res = [], ok = (name, good, more = '') => res.push([!!good, name, more]);
  const save = (hour = 13) => { const s = Career.ready({ v: 1, credits: 0, cars: [G.Build.level('civet', 1)], now: 0, owned: {}, day: 2, hour, routes: [], story: { step: 0, leaders: [], tapes: [], finds: [] } }); s.career.runs['old-lamplighter'] = 1; return s; };
  const road = (name) => city.roads.filter((r) => r.name === name).sort((a, b) => b.length - a.length)[0], on = (w, r, u, dir = 1, speed = 0) => { const p = City.at(city, r.i, r.length * u); Car.place(w.player.car, { x: p.x, y: p.y, z: p.z, a: dir < 0 ? p.a + Math.PI : p.a, speed }); };
  const heard = [], names = ['flair', 'flairBank', 'flairLost', 'dare', 'dareSeen', 'surprise'], off = names.map((n) => Events.on(n, (e) => heard.push([n, e]))), take = (n) => { const l = heard.filter((h) => h[0] === n).map((h) => h[1]); heard.length = 0; return l; };

  // ---------- the city score ----------
  {
    const s = save(), w = World.create({ city, seed: 5, save: s }), me = w.player.car, calm = (sec) => { for (let i = 0; i < sec * 60; i++) { w.t += 1 / 60; w.tick += 2; Flair.step(w, 1 / 60); } };
    const n = save(); n.career.runs = {}; ok('the city score begins after the first race', Flair.open(s) && !Flair.open(n) && !n.flair);
    on(w, road('Abbey Avenue'), 0.5, 1, 20); World.step(w, {}, PHYS.dt); w.others = [me]; calm(0.1); heard.length = 0; Flair.trick(w, 'miss', 150); calm(1); Flair.trick(w, 'jump', 200); calm(1); const mult = w.flair.mult; me.nitro = 0.2; calm(2.2); const b = take('flairBank')[0];
    ok('tricks fill a chain, three calm seconds bank it', mult === 2 && b && b.points === 700 && b.credits > 0 && s.credits === b.credits && Math.abs(me.nitro - 0.2 - b.nitro) < 0.02 && b.nitro > 0.05, b && `350 × ${mult} = ${b.points}: ${b.credits} credits, ${Math.round(b.nitro * 100)} % nitro`);
    w.flair.when.fill(-1e6); Flair.trick(w, 'miss', 150); Events.emit('hit', { car: me, force: 2 }); calm(0.05); const kept = w.flair.points; Events.emit('hit', { car: me, force: 8 }); calm(0.05); ok('a scratch keeps the chain, a hard knock loses it', kept === 150 && w.flair.points === 0 && take('flairLost').length === 1);
    // the same place again and again
    const paid = []; w.flair.when.fill(-1e6); for (let i = 0; i < 12; i++) { paid.push(Flair.trick(w, 'jump', 100)); w.t += 5; } ok('the same trick in one place pays less and less, then nothing', paid[0] === 100 && paid[1] === 50 && paid[3] === 0 && paid[11] === 0, paid.join(' '));
    Flair.empty(w.flair); w.flair.points = 100; w.flair.n = 1; on(w, road('Bell Street'), 0.5, 1, 20); const c0 = s.credits, prize = Flair.prize(w); let bank = 0;
    // ten minutes of the best driving there can be: a full chain of 6000 points every 12 seconds
    for (let i = 0; i < 50; i++) { w.flair.points = 1200; w.flair.n = 6; w.flair.mult = 5; me.speed = 20; calm(12); bank++; } const got = (s.credits - c0) / prize; ok('ten minutes of the best driving pay about one race of the district, never more than one and a third', got > 0.9 && got < 1.34, `${got.toFixed(2)} of a prize of ${prize}`);
    // in a race
    World.startRace(w, G.RACES.find((r) => r.id === 'old-lamplighter')); w.race.state = 'run'; const c1 = s.credits, n1 = me.nitro; Flair.empty(w.flair); take(''); Flair.trick(w, 'miss', 200); calm(3.1); const r = take('flairBank')[0]; ok('in a race the score is only shown', r && r.race && r.credits === 0 && r.nitro === 0 && s.credits === c1 && me.nitro === n1); World.endRace(w);
    const old = { credits: 5 }; Flair.ready(old); const odd = { flair: { purse: NaN, best: 3 } }; Flair.ready(odd); ok('an old or broken save gets its part', old.flair.purse === FLAIR.purse[0] && odd.flair.purse === FLAIR.purse[0] && typeof odd.flair.best === 'object');
  }

  // ---------- dares ----------
  {
    const s = save(), w = World.create({ city, seed: 5, save: s }), L = Dares.ready(city), by = {}; for (const d of L) by[d.district] = (by[d.district] || 0) + 1;
    ok('dares stand in every district, each on a road, with rising marks', L.length >= 40 && Object.keys(by).length === 6 && Object.values(by).every((n) => n >= 6) && L.every((d) => d.marks[0] < d.marks[1] && d.marks[1] < d.marks[2] && isFinite(d.x + d.y + d.z + d.a)) && new Set(L.map((d) => d.id)).size === L.length, `${L.length}: ${JSON.stringify(by)}`);
    const d = L.find((q) => q.kind === 'speed' && q.district === 'old'); Car.place(w.player.car, { x: d.x - Math.sin(d.a) * 20, y: d.y, z: d.z - Math.cos(d.a) * 20, a: d.a, speed: 30 }); w.traffic.length = 0; heard.length = 0; for (let i = 0; i < 120; i++) { w.traffic.length = 0; World.step(w, { gas: 0.6 }, PHYS.dt); }
    const seen = heard.some((h) => h[0] === 'dareSeen'), e = take('dare')[0]; ok('a speed dare measures at its line and is on the map from then on', seen && e && e.id === d.id && Math.abs(e.value - 108) < 14 && s.flair.best[d.id] === e.value, e && `${e.value} km/h, mark ${e.mark}`);
    let set = 0; for (const q of L) if (q.district === 'harbour') { heard.length = 0; Dares.result(w, q, q.marks[0]); const r = take('dare')[0]; if (r && r.set === 'harbour') set++; } const S = Dares.set(s, city, 'harbour'); ok('a set is told once, with its last mark', set === 1 && S.done && !Dares.set(s, city, 'old').done, `${S.n} of ${S.of}`);
  }

  // ---------- the surprises ----------
  const hours = { light: 14, music: 14, photo: 14, convoy: 5.5, bus: 22.8 }, out = {}, main = city.roads.filter((r) => city.busy[r.i] && ['street', 'avenue'].includes(r.kind) && r.level === 'ground' && r.length > 60);
  for (const kind of [...Surprise.RARE, ...Surprise.ALWAYS]) {
    const s = save(hours[kind]), w = World.create({ city, seed: 3, save: s }), me = w.player.car; let how = 'never began', tries = 0; w._plan = [{ from: 0, kind: 'clear' }]; w._planDay = w.clock.day; on(w, main[0], 0.3, 1, 12); World.step(w, {}, PHYS.dt); World.step(w, {}, PHYS.dt);
    for (let j = 0; j < main.length * 2 && how !== 'won' && tries < 6; j++) {
      const r = main[(j * 13) % main.length], dir = r.oneway || (j % 2 ? 1 : -1); on(w, r, 0.4, dir, 12); me.road = r.i; w.traffic.length = 0; w.wonder.wait = 1e9; heard.length = 0; if (!Surprise.start(w, kind)) continue; tries++; const c0 = s.credits, had = s.flair.got[kind] || 0; s.flair.purse = 0.3; me.nitro = 0.1;
      // the player does what it asks for: beside a moving guest, at the place, through the green light, sideways past the camera
      for (let i = 0; i < 120 * 70 && w.wonder.now; i++) {
        const n = w.wonder.now, g = n.id ? w.traffic.find((c) => c.id === n.id) : null, sn = Math.sin(n.a || 0), cs = Math.cos(n.a || 0);
        if (g) { const k = kind === 'light' ? (n.busy ? 9 : -9) : -14; if (i % 6 === 0) Car.place(me, { x: g.x + Math.sin(g.a) * k, y: g.y, z: g.z + Math.cos(g.a) * k, a: g.a, speed: g.speed }); }
        else if (kind === 'music') { if (i % 60 === 0) Car.place(me, { x: n.x + sn * 5, y: n.y, z: n.z + cs * 5, a: n.a + 1.57, speed: 0 }); }
        else if (kind === 'photo' && i % 220 === 0) { Car.place(me, { x: n.x + sn * 6 - cs * 12, y: n.y, z: n.z + cs * 6 + sn * 12, a: n.a + 1.57 - 0.75, speed: 16 }); me.vx = Math.sin(n.a + 1.57) * 17; me.vz = Math.cos(n.a + 1.57) * 17; }
        World.step(w, { steer: 0, gas: kind === 'photo' ? 1 : 0, brake: kind === 'music' ? 1 : 0 }, PHYS.dt);
      }
      const e = take('surprise'), end = e[e.length - 1]; how = end && end.state === 'won' && end.credits > 0 && s.credits - c0 >= end.credits && s.flair.got[kind] === had + 1 && me.nitro > 0.35 && e[0].state === 'on' && e.some((q) => q.state === 'near') && !w.traffic.some((c) => c.guest) ? 'won' : e.map((q) => q.state).join(' ');
    }
    out[kind] = how;
  }
  ok('every surprise begins, can be won and pays a little', Object.values(out).every((v) => v === 'won'), JSON.stringify(out));
  { const w = World.create({ city, seed: 3, save: save() }); on(w, road('Abbey Avenue'), 0.3, 1, 12); for (let i = 0; i < 240; i++) World.step(w, { gas: 0.3 }, PHYS.dt); w.wonder.wait = 1e9; const began = Surprise.start(w, 'music') || Surprise.start(w, 'photo'); heard.length = 0; World.startRace(w, G.RACES.find((r) => r.id === 'old-lamplighter')); const e = take('surprise')[0]; ok('a race ends a surprise without a word', began && !w.wonder.now && e && e.state === 'off'); World.endRace(w); }

  // ---------- people ----------
  {
    const F = Folk.create(city, FOLK.most.high), w = World.create({ city, seed: 3, save: { hour: 17 } }), c = w.player.car, eye = { x: 0, z: 0, dx: 0, dz: 1 }, roads = F.roads.filter((q) => q.r.length > 120); let touch = 0, least = 9, met = 0, moved = 0, onRoad = 0, most = 0;
    // along the pavements themselves, in the middle of the people
    for (let j = 0; j < 20; j++) {
      const q = roads[(j * 7) % roads.length], e = j % 2 ? 1 : -1, V = [8, 20, 32, 45][j % 4]; F.first = true; for (let i = F.n - 1; i >= 0; i--) Folk.leave(F, i); F.wait = 0; w.district = q.r.district;
      for (let s = q.r.a0 + 3; s < q.r.length - q.r.b0 - 3; s += V / 60) {
        const p = City.at(city, q.r.i, s, e * (q.r.width / 2 + 0.8 + 0.8 * Math.sin(s * 0.2))); Object.assign(c, { x: p.x, y: p.y, z: p.z, a: p.a, vx: Math.sin(p.a) * V, vz: Math.cos(p.a) * V, speed: V }); eye.x = c.x - Math.sin(p.a) * 5; eye.z = c.z - Math.cos(p.a) * 5; eye.dx = Math.sin(p.a); eye.dz = Math.cos(p.a); w.t += 1 / 60; Folk.step(F, w, 1 / 60, eye, FOLK.far.high); most = Math.max(most, F.n);
        for (let i = 0; i < F.n; i++) if (F.show[i] > 0.02) { const g = Folk.gap(c, F.x[i], F.z[i]); if (g < 6) met++; if (F.back[i] > 0.05) moved++; if (Math.abs(F.y[i] - c.y) < 3) { least = Math.min(least, g); if (g < 0.15) touch++; } if (i % 9 === 0 && City.ground(city, F.x[i], F.z[i], F.y[i] + 1).road >= 0) onRoad++; }
      }
    }
    ok('a car on the pavement touches nobody, and nobody stands on a road', !touch && !onRoad && most > 40 && met > 200 && moved > 100, `${most} people at most, nearest ${least.toFixed(2)} m, ${onRoad} on a road`);
    let few = 99, where = ''; for (const r of G.RACES.filter((d, i) => i % 7 === 0 && !d.tide)) { const v = World.create({ city, seed: 3, save: { hour: 20 } }); World.startRace(v, r); const L = Folk.watchers(v, v.race), me = v.player.car; let near = 0; for (let k = 0; k < L.n; k++) if (Math.hypot(L.d[k * 8] - me.x, L.d[k * 8 + 2] - me.z) < 60) near++; if (near < few) { few = near; where = r.id; } World.endRace(v); }
    ok('people stand along the start of a race', few >= 8, `${few} at least, at ${where}`);
    const m = {}; for (const [k, hour, rain] of [['noon', 13], ['evening', 19], ['night', 3], ['rain', 13, 1]]) { F.first = true; for (let i = F.n - 1; i >= 0; i--) Folk.leave(F, i); F.wait = 0; w.clock.hour = hour; w.weather.kind = rain ? 'rain' : 'clear'; w.district = 'old'; on(w, road('Bell Street'), 0.5); eye.x = c.x; eye.z = c.z; for (let i = 0; i < 240; i++) { w.t += 1 / 60; Folk.step(F, w, 1 / 60, eye, FOLK.far.high); } let umb = 0; for (let i = 0; i < F.n; i++) umb += F.umb[i] > 0.5; m[k] = [F.n, umb]; }
    ok('few people late at night, umbrellas in rain', m.night[0] < m.noon[0] * 0.35 && m.evening[0] > m.night[0] * 2 && m.rain[1] > m.rain[0] * 0.4 && !m.noon[1], JSON.stringify(m)); void Utils; void SURPRISE;
  }
  off.forEach((f) => f()); return res;
}

function dares(G, part, of) {
  const T = require('./dares.js').tools(G), L = G.DARES.filter((d, i) => i % of === part), low = []; let gold = 0; for (const d of L) { const r = T.prove(d); if (r.mark > 2) gold++; else low.push(`${d.id} ${r.best} (${d.marks.join('/')})`); }
  return [[!low.length, `the bot reaches the highest mark of ${gold} of ${L.length} dares`, low.join(', ')]];
}
module.exports = { check, dares };
