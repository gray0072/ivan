'use strict';

// Vesper Drive — the way to the end on the real page: index.html itself in Chrome, nothing replaced. The careers are prepared by the bot of
// tools/career-check.js in Node (tools/story-check.js --saves), so the parts do not wait for each other; the races are driven by World.autopilot faster than the clock.
//   first   Tomas lost, tried again and won, Juno, Iris, Berta: the goal on the map, the card, the scene, the race, the result, the scene after it, the gate afterwards
//   second  Elio, Sunny, Noor in the same way
//   lap     the three conditions, the Last Lap lost and won, its strips and hours, the ending, the figures, free driving, a reload
//   finds   a tape found with its card, the help of the radio, a car at a wall, a car in the water, the first race
// A steps file for tools/cdp.js, about two minutes on four slow processors:
//
//   bash vesper-drive/tools/cpu4.sh node --experimental-websocket tools/cdp.js vesper-drive/tools/end-check.js <out-dir> --port 9384 --wait 1800 --limit 290
//   ONLY=first,second,lap,finds   some parts · QUALITY=medium   better pictures · SAVES=<file>   ready saves instead of new ones
//
// The last line is "end: N checks, 0 failed".

const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const url = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');

module.exports = async (first) => {
  let n = 0, bad = 0;
  const { log, sleep } = first, quality = process.env.QUALITY || 'low', only = process.env.ONLY, is = (ok, text) => { n++; if (!ok) { bad++; log('FAIL ' + text); } return ok; };
  let file = process.env.SAVES; if (!file) { file = path.join(os.tmpdir(), 'vesper-end-' + process.pid + '.json'); cp.execFileSync(process.execPath, [path.join(__dirname, 'story-check.js'), '--saves', file, 'child', '2']); }
  const saves = JSON.parse(fs.readFileSync(file, 'utf8')); if (!process.env.SAVES) fs.unlinkSync(file);

  function hands(api, part) {
    const { ev, send, click, key, shot } = api, H = {};
    H.until = async (js, s = 20) => { for (let i = 0; i < s * 20; i++) { if (await ev(js) === true) return true; await sleep(50); } return false; };
    H.start = async (save) => {
      const d = Object.assign({}, save, { v: 1, lang: 'en', sound: 'off', music: 'off', quality, pos: save.pos || { x: -822, y: 8, z: 654, a: 0.85 } });
      await api.desktop(800, 450); await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!localStorage.getItem('vesperDrive.v1')) localStorage.setItem('vesperDrive.v1', ${JSON.stringify(JSON.stringify(d))}); } catch (e) { }` });
      await send('Page.navigate', { url }); await H.until(`document.readyState !== 'loading' && typeof UI === 'object' && UI.name === 'title'`, 40);
      await H.press('[data-act="go"]'); await H.wheel('Continue');
    };
    // another prepared career in the same page: the world keeps its city and gets the save, the car and the hour
    H.take = (save) => ev(`(() => { const d = Save.data, s = ${JSON.stringify(save)}, w = Flow.world; for (const k of ['story', 'career', 'board', 'cars', 'owned', 'now', 'day', 'hour', 'credits', 'jobs', 'routes', 'difficulty', 'seen']) if (s[k] !== undefined) d[k] = s[k]; d.seen = d.seen || {}; Career.ready(d, 1); Story.ready(d); w.clock.day = d.day; w.clock.hour = d.hour; Car.rebuild(w.player.car, Career.car(d)); Flow.drive(); return Save.data.hour; })()`);
    H.press = async (sel) => { let p = null; for (let i = 0; i < 40 && !Array.isArray(p); i++) { p = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetParent !== null || getComputedStyle(x).position === 'fixed'); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (!Array.isArray(p)) await sleep(50); } if (!Array.isArray(p)) { is(false, part + ': nothing to press: ' + sel); return; } await click(...p); await sleep(60); };
    H.quiet = () => ev(`(() => { for (let i = 0; i < 90 && UI.hasDialog; i++) UI.press('next'); Dialog.clear(); return !UI.hasDialog; })()`);
    H.wheel = async (what, s = 90) => { is(await H.until(`!Flow.loading && (Flow.state === 'talk' || Flow.state === 'drive')`, s), what + ': the city is there'); await H.quiet(); is(await H.until(`Flow.state === 'drive' && !UI.hasDialog`), what + ': the wheel is free'); };
    // a bot drives until `stop` is true or the race is over
    H.drive = async (skill, stop = 'false') => { for (let i = 0; i < 200; i++) { const r = await ev(`(() => { const w = Flow.world, t = performance.now(); Intro.stop(); if (!w.auto || w.auto.skill !== ${skill}) World.autopilot(w, ${skill}); while (performance.now() - t < 500) { if (!w.race || w.race.state === 'done') { World.autopilot(w, null); return 'over'; } if (${stop}) return 'stop'; for (let i = 0; i < 60; i++) World.step(w, {}, PHYS.dt); } return ''; })()`); if (r) return r; } return 'late'; };
    H.finish = async (what, skill) => { is(await H.drive(skill) === 'over' && await H.until(`UI.name === 'result'`, 30), what + ' ends with its result'); return ev(`Trips.now.result.won`); };
    H.talk = () => ev(`(() => { const p = document.querySelector('.dialog.talk .say'); return p ? { n: Math.max(1, document.querySelectorAll('.dialog.talk .steps i').length), text: p.textContent.slice(0, 160) } : null; })()`);
    H.gate = async (district) => { await ev(`(() => { const g = Trips.gateOf('${district}'); Car.place(Flow.player(), g); return 1; })()`); await H.until(`HUD.place && HUD.place.type === 'race'`); await sleep(400); await H.quiet(); await H.until(`Flow.state === 'drive'`); await key('Enter', 'Enter'); return H.until(`UI.name === 'card'`); };
    return H;
  }

  // one leader from the goal on the map to the changed gate
  async function leader(api, H, id, { lose, from, pic } = {}) {
    const { ev, key, shot } = api, name = id.split('-')[0], champion = id === 'noor-adair', d = await ev(`Trips.leaderDistrict('${id}')`);
    is(await ev(`(() => { const g = Career.next(Save.data); return g.kind === 'leader' && g.go.id === '${id}'; })()`), name + ' is the goal: ' + await ev(`JSON.stringify(Career.next(Save.data).go)`));
    is(await ev(`!!Flow.world.parked.find((c) => c.who === '${id}')`), name + ' waits beside the gate');
    if (from === 'gate') { is(await H.gate(d), name + ': the gate opens the card'); if (pic) await shot(pic + '-card'); } else { await ev(`Save.data.seen['gate-${d}'] = true; 1`); await key('m', 'KeyM'); is(await H.until(`UI.name === 'map'`), name + ': the map'); await H.press('.mapCard [data-act="goto"]'); is(await H.until(`UI.name === 'card'`), name + ': the map leads to the card'); }
    is(await ev(`document.querySelector('.cardPage h2').textContent === RIVAL_BY_ID['${id}'].name && !document.querySelector('.cardPage .refuse')`), name + ' is on the card and may be asked');
    const race = async (skill) => { await H.until(`(() => { if (!Flow.world.race || Flow.state !== 'drive') return false; World.autopilot(Flow.world, ${skill}); return true; })()`); /* the bot has the wheel before the count is over, however slow the answers are */ const r = await H.finish('the race against ' + name, skill); return r; };
    await H.press('[data-act="start"]'); await H.until(`UI.hasDialog || !!Flow.world.race`); const t = await H.talk(); is(t && t.n >= 3 && t.n <= 5, name + ' speaks before the race: ' + JSON.stringify(t)); if (pic) await shot(pic + '-before'); await H.quiet();
    if (lose) {
      is(await race(lose) === false, name + ' can win too'); is(await ev(`!!document.querySelector('.resultPage [data-act="again"]')`), 'after a lost race it can be tried again at once');
      await H.press('[data-act="on"]'); await H.until(`UI.hasDialog`); const l = await H.talk(); is(!!l, name + ' has words for a lost race: ' + (l && l.text)); await H.quiet(); await H.until(`Flow.state === 'drive'`);
      is(await ev(`!Save.data.story.leaders.includes('${id}') && Career.leader(Save.data, '${id}').ok`), 'a lost race leads on: the leader may be asked again'); await H.gate(d); await ev(`UI.open('card', { leader: '${id}' }); 1`); await H.press('[data-act="start"]'); await H.quiet();
    }
    // like a player: a lost race is tried again from its result, at most twice. On the motorway of Noor's race the careful bot is the better one
    let won = await race(champion ? 0.42 : 1), tries = 1; for (; !won && tries < 3; tries++) { await H.press('[data-act="again"]'); await H.until(`UI.hasDialog || !!Flow.world.race`, 5); await H.quiet(); won = await race(champion ? 0.42 : 1); }
    log(name + ' is beaten at try ' + tries); is(won === true, name + ' is beaten'); is(await ev(champion ? `Save.data.board.crown && Career.place(Save.data) === 1` : `Save.data.story.leaders.includes('${id}')`), name + ' is counted'); if (pic) await shot(pic + '-result');
    await H.press('[data-act="on"]'); await H.until(`UI.hasDialog`); const w = await H.talk(); is(!!w && await ev(`(() => { const g = Trips.gateOf('${d}'), c = Flow.player(); return Math.hypot(g.x - c.x, g.z - c.z) < 14; })()`), name + ' speaks at the gate: ' + (w && w.text)); if (pic) { await sleep(500); await shot(pic + '-won'); } await H.quiet(); await H.until(`Flow.state === 'drive'`);
    if (!champion) is(await H.until(`StoryView.gates.some((q) => q.rope && q.at.id === 'race-${d}') && Trips.marks().some((m) => m.id === 'race-${d}' && m.crown)`), 'lanterns over the gate, a crown on the map: ' + d);
    if (pic) { await ev(`(() => { World.reset(Flow.world); const g = Trips.gateOf('${d}'); Car.place(Flow.player(), { x: g.x + Math.sin(g.a) * 13, y: g.y, z: g.z + Math.cos(g.a) * 13, a: g.a + Math.PI }); Flow.world.clock.hour = 21.5; Dialog.clear(); Flow.eye(); return 1; })()`); await sleep(1500); await shot(pic + '-gate'); }
  }

  async function one(api) { const H = hands(api, 'first'); await H.start(saves['tomas-quill']); await leader(api, H, 'tomas-quill', { lose: 0.1, from: 'gate', pic: 'tomas' }); for (const id of ['juno-kask', 'iris-vane', 'berta-flint']) { await H.take(saves[id]); await H.quiet(); await leader(api, H, id, id === 'berta-flint' ? { pic: 'berta' } : {}); } }
  async function two(api) { const H = hands(api, 'second'); await H.start(saves['elio-marsh']); await leader(api, H, 'elio-marsh', { from: 'gate' }); for (const id of ['sunny-rask', 'noor-adair']) { await H.take(saves[id]); await H.quiet(); await leader(api, H, id, id === 'noor-adair' ? { pic: 'noor' } : {}); } }

  // ---------- the Last Lap ----------
  async function lap(api) {
    const { ev, key, shot } = api, H = hands(api, 'lap'), { until, press } = H; await H.start(saves.lap);
    is(await ev(`Career.goals(Save.data).every((g) => g.ok) && Career.next(Save.data).kind === 'lap'`), 'six leaders, place 1 and a car at 100 % open the Last Lap');
    await key('m', 'KeyM'); await until(`UI.name === 'map'`); is(await ev(`document.querySelectorAll('.mapCard .aim .needs .ok').length === 3 && Trips.marks().some((m) => m.id === 'last-lap')`), 'the map shows the aim with three done conditions'); await shot('lap-map'); await key('Escape', 'Escape'); await H.wheel('out of the map');
    // lost: a slow driver
    is(await H.gate('coast'), 'the start is on the Amber Coast'); is(await ev(`document.querySelector('.cardPage').classList.contains('lapCard')`), 'the first card there is the Last Lap'); await sleep(200); await shot('lap-card'); await press('[data-act="start"]'); await until(`UI.hasDialog`); const t = await H.talk(); is(t && t.n <= 5, 'a scene before it: ' + JSON.stringify(t)); await H.quiet(); await until(`Flow.world.race && Flow.state === 'drive'`); is(await ev(`Intro.on && INTRO.lap > INTRO.time`), 'a start of its own'); await sleep(1200); await shot('lap-start');
    is(await ev(`(() => { const w = Flow.world; return w.race.id === 'last-lap' && w.race.cars.length === 6 && w.clock.hour >= 19 && w.clock.hour < 20 && !w.traffic.length && w.weather.kind === 'clear'; })()`), 'six cars at dusk, no traffic, a clear sky');
    is(await H.finish('the Last Lap', 0) === false, 'a slow driver does not win it'); await press('[data-act="on"]'); await until(`UI.hasDialog`); const l = await H.talk(); is(!!l, 'the lost Last Lap has its scene: ' + (l && l.text)); await H.quiet(); await until(`Flow.state === 'drive'`); is(await ev(`Save.data.career.lap !== 'won' && Save.data.career.tries.lap === 1 && Career.canLap(Save.data).ok && Career.next(Save.data).kind === 'lap'`), 'it can be driven again, it stays the goal');
    // won, with looks on the way
    await ev(`Flow.go({ to: 'lap' }); 1`); await press('[data-act="start"]'); await H.quiet(); await until(`Flow.world.race && Flow.state === 'drive'`);
    const D = [], here = async (share, name) => { is(await H.drive(1, `w.race.me.dist > w.race.goal * ${share}`) === 'stop', 'the way to ' + name); await until(`Dialog.radioOn`, 3); await sleep(900); const s = await ev(`({ hour: +Flow.world.clock.hour.toFixed(1), district: City.districtAt(Flow.world.city, Flow.player().x, Flow.player().z), seen: Save.data.story.seen.filter((x) => /^lap-/.test(x)).concat(Save.data.story.queue.map((x) => '(' + x + ')')).join(' '), place: Flow.world.race.me.place })`); D.push(s); await shot(name); };
    await here(0.03, 'lap-1-coast'); is(await H.drive(1, `StoryView.crowd.userData.clusters.some((q) => { const c = w.player.car, x = q.userData.mid[0] - c.x, z = q.userData.mid[2] - c.z, d = Math.hypot(x, z); return d > 18 && d < 34 && (x * Math.sin(c.a) + z * Math.cos(c.a)) / d > 0.94; })`) === 'stop', 'people with lamps ahead'); await sleep(300); await shot('lap-people'); await here(0.4, 'lap-2-glass'); await here(0.93, 'lap-3-harbour'); log('lap: ' + JSON.stringify(D)); is(D[0].hour > 19 && D[0].hour < 21 && D[2].hour > 3.5 && D[2].hour < 6, 'the night passes on the way, from dusk to dawn: ' + D.map((x) => x.hour)); is(await ev(`!!StoryView.crowd && StoryView.crowd.userData.clusters.length > 12`), 'people stand along the way');
    is(await H.finish('the Last Lap', 1) === true, 'the Last Lap is won'); is(await ev(`['coast', 'iron', 'glass', 'hills', 'old', 'harbour'].every((d) => Story.had(Save.data, 'lap-' + d))`), 'somebody waits in all six districts'); await shot('lap-result'); await press('[data-act="on"]'); await until(`UI.hasDialog`); await H.quiet;
    await ev(`(() => { for (let i = 0; i < 12 && UI.hasDialog && !Film.on; i++) UI.press('next'); return 1; })()`); is(await until(`Film.on`), 'the ending is a film'); is(await ev(`Flow.state !== 'drive' && Flow.world.weather.kind === 'clear' && Flow.world.weather.fog === WORLD.weather.fogOf.clear && Flow.world.clock.hour >= 6.8`), 'a clear morning, and the city stands still');
    const F = await ev(`(() => { const s = Film.script(Story.scene(Save.data, 'ending').lines.map((l) => ({ text: l.key }))); return { n: s.length, s: s.reduce((a, q) => a + Math.max(FILM.least, tr(q.line.text).length * FILM.letter), 0), all: LEADER_IDS.concat('noor-adair', 'mira-', 'pelle-').every((id) => s.some((q) => q.line.text.includes({ tomas: 'Tomas', juno: 'Juno', iris: 'Iris', berta: 'Berta', elio: 'Elio', sunny: 'Sunny', noor: 'Noor', mira: 'Mira', pelle: 'Pelle' }[id.split('-')[0]]))) }; })()`); is(F.s >= 30 && F.s <= 62 && F.all, 'it takes ' + F.s.toFixed(0) + ' s and tells what became of everybody: ' + JSON.stringify(F));
    for (let i = 0; i < F.n; i++) { await sleep(i ? 350 : 900); if ([0, 1, 2, 3, 4, 5, 7, 9].includes(i)) await shot('end-' + i); await ev(`UI.press('next'); 1`); }
    is(await until(`UI.name === 'career'`), 'the figures of the career'); await sleep(200); await shot('end-career'); await press('.careerPage .foot [data-act="close"]'); await H.wheel('after the ending'); is(await ev(`!Film.on && Save.data.story.seen.includes('ending') && Save.data.career.lap === 'won' && Career.next(Save.data).kind !== 'lap'`), 'the game goes on');
    await ev(`World.autopilot(Flow.world, 0.6); for (let i = 0; i < 1200; i++) World.step(Flow.world, {}, PHYS.dt); World.autopilot(Flow.world, null); 1`); await H.quiet(); is(await ev(`!!Career.bestRace(Save.data) && Career.raceInfo(Save.data, Trips.rule(Career.bestRace(Save.data))).ok`), 'the races are open after the end'); await ev(`Flow.pause(); 1`);
    const was = await ev(`JSON.stringify([Save.data.career, Save.data.story.seen.length, Save.data.credits])`); await api.send('Page.navigate', { url }); await until(`document.readyState !== 'loading' && typeof UI === 'object' && UI.name === 'title'`, 40); is(await ev(`JSON.stringify([Save.data.career, Save.data.story.seen.length, Save.data.credits])`) === was, 'a reload keeps the end'); await press('[data-act="go"]'); await H.wheel('Continue after the end'); is(await ev(`!Film.on && !Save.data.story.queue.includes('ending')`), 'the ending does not come twice');
  }

  // ---------- finds, walls, water, the first race ----------
  async function finds(api) {
    const { ev, key, shot } = api, H = hands(api, 'finds'), { until, press } = H; await H.start(saves['juno-kask']);
    await ev(`(() => { const s = Save.data; s.story.tapes = []; s.story.seen = s.story.seen.filter((x) => !/^(tape|heard)-1$/.test(x)); const h = HIDES['tape-1'], w = Flow.world; window._said = []; const r = Dialog.radio; Dialog.radio = (...a) => { _said.push(a[1]); return r(...a); }; World.park; const p = City.ground(w.city, h.x + 60, h.z - 40, null); Car.place(Flow.player(), { x: h.x - 40, y: City.ground(w.city, h.x - 40, h.z, null).y, z: h.z, a: Math.PI / 2 }); Flow.world.clock.hour = 12; Dialog.clear(); return 1; })()`);
    const near = await ev(`(() => { FIND_HELP.after[0] = 3; FIND_HELP.after[1] = 3; for (let k = 0; k < 1500; k++) { Flow.step(1 / 30); if (Flow.state !== 'drive') { for (let q = 0; q < 60 && UI.hasDialog; q++) UI.press('next'); } } return { riddle: _said.includes(HIDES['tape-1'].riddle), side: _said.some((x) => /\\{n\\} m/.test(x)) }; })()`); is(near.riddle && near.side, 'near a hidden thing the radio tells the riddle, later the side: ' + JSON.stringify(near));
    await ev(`(() => { const h = HIDES['tape-1'], c = Flow.player(); Dialog.clear(); Car.place(c, { x: h.x - 3, y: City.ground(Flow.world.city, h.x - 3, h.z, null).y, z: h.z, a: Math.PI / 2 }); return 1; })()`); is(await until(`HUD.place && HUD.place.type === 'find'`), 'the thing is felt'); await key('Enter', 'Enter'); is(await until(`!!document.querySelector('.foundCard')`), 'a find has its card'); await sleep(400); await shot('found'); log('finds: ' + await ev(`document.querySelector('.foundCard').textContent`)); await press('.foundCard [data-act="on"]'); await until(`UI.hasDialog`); const t = await H.talk(); is(t && t.n <= 5, 'the tape is heard: ' + JSON.stringify(t)); await H.quiet(); await until(`Flow.state === 'drive'`); is(await ev(`Story.had(Save.data, 'heard-1')`), 'Mira answers over the radio');
    // a wall
    const W = await ev(`(() => { const w = Flow.world, c = Flow.player(); World.reset(w); c.speed = c.vx = c.vz = 0; let said = 0, back = 0; const off = Events.on('putBack', () => { back = back || w.t; }), t0 = w.t; for (let k = 0; k < 480 && !back; k++) { c.speed = c.vx = c.vz = 0; World.watch(w, { gas: 1 }, 1 / 120); w.t += 1 / 120; if (w.stuck > WORLD.reset.tell && !said) said = w.t; } off(); return [said - t0, back - t0].map((x) => +x.toFixed(2)); })()`); is(W[0] > 1.2 && W[0] < 1.8 && W[1] > 2 && W[1] < 3, 'a car at a wall: told after ' + W[0] + ' s, put back after ' + W[1] + ' s');
    await ev(`Flow.world.stuck = 1.2; Flow.rewind(); 1`); is(await ev(`Flow.world.stuck === 0 && City.ground(Flow.world.city, Flow.player().x, Flow.player().z, Flow.player().y).road >= 0`), 'R helps a stuck car at once');
    // the river: from Heron Quay into the water, back on the quay and not on the other side
    const S = await ev(`(() => { const w = Flow.world, c = Flow.player(), g = w.city.places.find((p) => p.id === w.city.garage), n = City.nearestRoad(w.city, g.x + 30, g.z + 30, null), p = City.at(w.city, n.road, n.s, 0); Car.place(c, { x: p.x, y: p.y, z: p.z, a: g.a }); for (let k = 0; k < 60; k++) World.step(w, {}, PHYS.dt); let x = g.x, z = g.z; for (let d = 40; d < 200; d += 2) { x = g.x + Math.sin(g.a) * d; z = g.z + Math.cos(g.a) * d; const q = City.ground(w.city, x, z, null); if (q.water > 2 && d > 110) break; } Car.place(c, { x, y: City.ground(w.city, x, z, null).y + 1, z, a: g.a }); let back = null; const off = Events.on('putBack', () => { back = [c.x, c.z]; }); for (let k = 0; k < 1200 && !back; k++) World.step(w, {}, PHYS.dt); off(); return back ? [Math.hypot(back[0] - p.x, back[1] - p.z), Math.hypot(x - p.x, z - p.z)] : null; })()`); is(S && S[0] < 40, 'out of the river back on the last road: ' + JSON.stringify(S));
    is(await ev(`(() => { const r = Trips.races('old').find((x) => Career.range(x)[0] <= 150); return RACES.find((x) => x.id === 'old-lamplighter').laps === 1 && !!r; })()`), 'the first race is one lap');
  }

  const parts = [['first', one], ['second', two], ['lap', lap], ['finds', finds]].filter(([k]) => !only || only.split(',').includes(k)), tabs = []; for (let i = 0; i < parts.length; i++) tabs.push(i ? await first.tab() : first);
  await Promise.all(parts.map(async ([k, run], i) => { const t = Date.now(); try { await run(tabs[i]); } catch (e) { is(false, k + ' stopped: ' + (e && e.stack || e)); } log(k + ': ' + ((Date.now() - t) / 1000).toFixed(0) + ' s'); }));
  log('end: ' + n + ' checks, ' + bad + ' failed'); if (bad) throw new Error(bad + ' failed');
};
