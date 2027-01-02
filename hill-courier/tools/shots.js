'use strict';

// Hill Courier — every screen on a phone in landscape and upright and on a desktop, in English and Russian (Swedish for the
// longest ones): a PNG of each, and a check of the page itself: a text that is cut off, buttons or texts that lie over each other,
// something outside the window, a button smaller than 40 px, a dialog that has to be scrolled. A steps file for tools/cdp.js:
//
//   bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/shots.js <out-dir> --port 9413 --limit 280
//   SIZES=land,port,desk,low,flat   LANGS=en,ru,sv   ONLY=garage,fail …   only some of them;   PNG=0   the check without the pictures
//   GAME=<url of another copy of index.html>
//
// The last line is "shots: N screens, 0 problems"; it ends with an error when there are problems.

const SIZES = { land: ['phone', 873, 393], port: ['phone', 393, 873], desk: ['desktop', 1366, 768], low: ['phone', 667, 375], flat: ['phone', 740, 360] };
// the two smallest screens only show what has little room there; ONLY=… shows the rest too
const SMALL = { low: 1, flat: 1 }, TIGHT = ['garage0', 'garage', 'garageLong', 'garageShort', 'garagePile', 'asksGarage9', 'asksGarage7', 'asksGarage6', 'garage17', 'garage18', 'garageMoonBat', 'map5', 'fail'];
const pick = (name, all) => (process.env[name] ? process.env[name].split(',') : all);

// the states of the save, set in the page
const SAVES = `window.shotSave = (n) => {                      // n deliveries done
  Object.assign(Save.data.special, { day: null, id: '', done: {}, sent: false, days: [], count: 0, stamps: {}, more: 0 });
  const d = Save.data, all = Progress.list();
  Object.assign(d, { coins: n ? 145 : 0, done: {}, fails: {}, parts: START_PARTS.slice(), album: n > 2 ? ['dachshund', 'kangaroo'] : [], saved: [], builds: {}, seen: n ? { intro: true, pull: true } : {}, build: Build.default(), endless: n > 1 ? { valley: { easy: 1240 } } : {}, difficulty: 'easy', openTo: 0, upgrades: Object.assign(Object.fromEntries(Object.keys(UPGRADES).map((k) => [k, 0])), n > 2 ? { engine: 2, suspension: 3 } : {}), shop: {}, paints: ['red', 'yellow'] });
  all.slice(0, n).forEach((x, i) => { d.done[x.id] = { easy: { stars: [true, i % 2 === 0, i % 3 === 0], time: 41.5 } }; d.builds[x.id] = Build.default(); });
  if (n > 2) d.saved = [{ name: tr('Machine {n}', { n: 1 }), build: Object.assign(Build.default(), { length: 4, clearance: 1 }) }, { name: tr('Machine {n}', { n: 2 }), build: Object.assign(Build.default(), { clearance: 4, wheelF: 3, wheelR: 3 }) }];
  Progress.sync(); Save.write(); return 1;
};
window.shotParts = () => { for (const k in PARTS) for (const p in PARTS[k]) Progress.givePart(p); Save.data.seen['new.turbo'] = true; return 1; };
window.shotFail = (id, cause, x) => { Flow.start(id); Flow.run.t = 20; Flow.run.mailbox = 0; Flow.run.saved = { x: 60, energy: 1, cargo: null }; Flow.run.distance = x; Save.data.fails[id] = 5; Sim.fail(Flow.run, cause, x); return 1; };
// a delivery that no other picture uses becomes a road that asks for a weight and a shape: 9 a scale and a beam, 7 stumps, a grid and two buttons, 6 a lock and a fence
window.shotAsks = (n) => { const p = { 9: [['flat', 20], ['gate', { max: 480 }], ['flat', 24], ['beam', 1.4], ['flat', 8], ['tunnel', 14, 1.5], ['mailbox'], ['flat', 20]], 7: [['flat', 20], ['stumps', 0.4, 8], ['flat', 24], ['grid', 0.5], ['flat', 24], ['gate', { reach: 3.2 }], ['flat', 24]], 6: [['flat', 20], ['gate', { len: 2.4 }], ['flat', 24], ['fence', 0.9], ['flat', 20], ['on', 'bog'], ['flat', 18], ['on', 'dirt'], ['flat', 20]] }[n], d = Progress.get('forest-' + n); if (d.pieces !== window['asks' + n]) { d.pieces = window['asks' + n] = p; d.event = null; d.parcels = []; } Save.data.seen['region.forest'] = true; return 'forest-' + n; };
// n deliveries done and today's special one is from who, on a level 1, 2 or 3; sent: it is delivered already. The id of its road
window.shotSpecial = (n, who, level, sent) => { shotSave(n); const q = Daily.list.find((x) => x.who === who) || Daily.list[0]; REGIONS.forEach((r) => { Save.data.seen['region.' + r.id] = true; }); Progress.list().forEach((x) => { Save.data.seen['map.' + x.n] = true; }); Save.data.seen.special = true;
  Object.assign(Save.data.special, { day: Daily.today(), id: Daily.idOf(q, level, Daily.TODAY), done: sent ? { easy: { stars: [true, true, false], time: 50 } } : {}, count: 6, stamps: { berta: 2, pip: 1, twins: 1, ugo: 12 } }); return Save.data.special.id; };
window.shotDone = (id, over) => { Flow.start(id); const r = Flow.run; r.t = 55; r.coins = 12; r.over = 'delivered'; r.stars = [true, over > 0, over > 1]; if (over < 1) r.cargo[0].hp = 0.4; return 1; };`;

// name: [what to do in the page, how long to wait, only in these languages]
const SCREENS = {
  title0: ['shotSave(0); UI.show("title")', 700], title: ['shotSave(3); UI.show("title")', 700],
  intro: ['shotSave(0); UI.show("title"); Flow.play()', 250],
  confirm: ['shotSave(3); UI.show("title"); document.querySelector("[data-act=reset]").click()', 250],
  map0: ['shotSave(0); Flow.map()', 250], map3: ['shotSave(3); Flow.map()', 250], map5: ['shotSave(5); Flow.map()', 250],
  scout1: ['shotSave(0); Flow.scout("valley-1")', 250], scout4: ['shotSave(4); shotFail("valley-4","tipBack",95); Flow.scout("valley-4")', 250], scout5: ['shotSave(4); Flow.scout("valley-5")', 250],
  drive: ['shotSave(0); Flow.start("valley-1"); Flow.run.t = 0; Input.press({ code: "ArrowRight" })', 2600],
  drive4: ['shotSave(4); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { gadget: "winch", engine: "turbo", spare: "studs" })); Flow.start("valley-2"); Flow.run.heat = 0.9; Flow.run.energy = 0.15; Flow.run.cargo[0].hp = 0.3; HUD.message(tr("Too hot! Off the gas for a moment"), "bad")', 350],
  test: ['shotSave(2); Flow.garage("valley-3"); Flow.test()', 500],
  pause: ['shotSave(2); Flow.start("valley-3"); Flow.pause()', 300],
  fail: ['shotSave(3); shotFail("valley-4","tipBack",95)', 1800], failBridge: ['shotSave(4); shotFail("valley-5","bridge",150)', 1800],
  failAir: ['shotSave(1); Flow.start("valley-2"); Flow.run.t = 20; Flow.run.mailbox = 0; Flow.run.saved = { x: 60, energy: 1, cargo: null }; Flow.run.distance = 300; Flow.ctx.rolled = { back: true, t: 20 }; Sim.fail(Flow.run, "tipBack", 120)', 1800],
  failLeft: ['shotSave(3); Flow.start("valley-4"); Flow.run.t = 20; Flow.run.mailbox = 0; Flow.run.saved = { x: 60, energy: 1, cargo: null }; Flow.run.distance = 320; Save.data.fails["valley-4"] = 5; Sim.fail(Flow.run, "tipBack", 320)', 1800],
  wrongWay: ['shotSave(0); Flow.start("valley-1"); Flow.run.t = 6; Sim.fail(Flow.run, "tipFront", -11)', 1800],
  endless: ['shotSave(4); Flow.start("endless:valley"); Flow.run.distance = 1312; Flow.run.t = 3; Sim.fail(Flow.run, "energy")', 1800],
  garage0: ['shotSave(1); Save.data.seen.pull = false; Flow.garage("valley-2")', 350],
  garage: ['shotSave(3); shotFail("valley-4","belly",60); Flow.garage("valley-4")', 350],
  garageLong: ['shotSave(5); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { length: 4, clearance: 4, wheelF: 4, wheelR: 4, bed: 2, engine: "electric", energy: "batHeavy", gear: "sticky", gadget: "wing", spare: "tracks" })); Flow.garage("valley-5"); document.querySelector("[data-item=engine]"); 1', 350],
  garageShort: ['shotSave(5); Save.data.build = Build.fix(Object.assign(Build.default(), { length: 0, clearance: 0, wheelF: 0, wheelR: 0, bed: 0 })); Flow.garage("valley-5")', 350],
  garagePile: ['shotSave(23); shotParts(); delete Save.data.seen["new.turbo"]; Save.data.build = Build.fix(Object.assign(Build.default(), { length: 0, engine: "electric", energy: "batLight" }), Save.data.parts); Flow.garage("volcano-24")', 350],
  engines: ['shotSave(5); shotParts(); Flow.garage("valley-5"); document.querySelector("[data-arg=engine]").click()', 350],
  energies: ['shotSave(2); Flow.garage("valley-3"); document.querySelector("[data-arg=energy]").click()', 350],
  gears: ['shotSave(5); shotParts(); Flow.garage("valley-5"); document.querySelector("[data-arg=gear]").click()', 350],
  workshop: ['shotSave(4); Flow.garage("valley-5"); document.querySelector("[data-act=shop]").click()', 300],
  workshopEarly: ['shotSave(3); Flow.garage("valley-4"); document.querySelector("[data-act=shop]").click()', 300],
  workshopLate: ['shotSave(20); Object.assign(Save.data, { coins: 1240, upgrades: { engine: 10, grip: 7, suspension: 9, energy: 6, air: 4, straps: 5, catcher: 8, gadgets: 3 } }); Flow.garage("snow-20"); document.querySelector("[data-act=shop]").click(); UI.press("up", "air")', 90],
  workshopPaint: ['shotSave(4); Flow.garage("valley-5"); document.querySelector("[data-act=shop]").click(); UI.press("tab", "paint")', 300],
  // a road that asks for a weight, a shape, a part
  asksScout9: ['shotSave(8); Flow.scout(shotAsks(9))', 300], asksScout7: ['shotSave(6); Flow.scout(shotAsks(7))', 300],
  asksGarage9: ['shotSave(8); Save.data.build = Build.fix(Object.assign(Build.default(), { clearance: 3 })); Flow.garage(shotAsks(9))', 350], asksGarage7: ['shotSave(6); Flow.garage(shotAsks(7))', 350], asksGarage6: ['shotSave(5); Flow.garage(shotAsks(6))', 350],
  asksHeavy: ['shotSave(8); { const id = shotAsks(9); Flow.start(id); Flow.run.t = 20; const g = Flow.run.bars[0]; g.bad = "tooHeavy"; g.kg = 563; Flow.run.distance = 60; Save.data.fails[id] = 5; Sim.fail(Flow.run, "tooHeavy", 46); }', 1800],
  asksTall: ['shotSave(8); { const id = shotAsks(9); Save.data.build.clearance = 3; Flow.start(id); Flow.run.t = 20; Flow.run.bars[1].bad = "tooTall"; Flow.run.distance = 90; Save.data.fails[id] = 5; Sim.fail(Flow.run, "tooTall", 76); }', 1800],
  asksLow: ['shotSave(6); { const id = shotAsks(7); Flow.start(id); Flow.run.t = 20; Flow.run.bars[0].bad = "tooLow"; Flow.run.distance = 40; Save.data.fails[id] = 5; Sim.fail(Flow.run, "tooLow", 36); }', 1800],
  asksSmall: ['shotSave(6); { const id = shotAsks(7); Flow.start(id); Flow.run.t = 20; Flow.run.bars[1].bad = "smallWheels"; Flow.run.distance = 70; Save.data.fails[id] = 5; Sim.fail(Flow.run, "smallWheels", 66); }', 1800],
  asksShort: ['shotSave(6); { const id = shotAsks(7); Flow.start(id); Flow.run.t = 20; Flow.run.bars[2].bad = "tooShort"; Flow.run.distance = 100; Save.data.fails[id] = 5; Sim.fail(Flow.run, "tooShort", 96); }', 1800],
  asksLong: ['shotSave(5); { const id = shotAsks(6); Progress.get(id).needs = { maxSize: 2.4, gear: ["tracks"] }; Flow.start(id); Flow.run.t = 20; Flow.run.bars[0].bad = "tooLong"; Flow.run.distance = 50; Save.data.fails[id] = 6; Sim.fail(Flow.run, "tooLong", 46); }', 1800],
  asksDrive: ['shotSave(8); Flow.start(shotAsks(9)); Flow.run.t = 0; Input.press({ code: "ArrowRight" })', 4200],
  // it does not get on: the word over the road with the button; limits without a gate; a gap by far too wide
  nudge: ['shotSave(3); Flow.start("valley-4"); Flow.run.t = 20; Object.assign(Flow.run.gained, { x: 1e9, told: 20 }); HUD.nudge("any")', 300], nudgeLong: ['shotSave(3); Flow.start("valley-4"); Flow.run.t = 20; Object.assign(Flow.run.gained, { x: 1e9, told: 20 }); HUD.nudge("any"); HUD.nudge("wall"); HUD.nudge("wall"); HUD.nudge("fence")', 300],
  scout17: ['shotSave(16); shotParts(); Save.data.seen["region.snow"] = true; Save.data.build = Build.fix(Object.assign(Build.default(), { clearance: 3 }), Save.data.parts); Flow.scout("snow-17")', 300], garage17: ['shotSave(16); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { clearance: 3 }), Save.data.parts); Flow.garage("snow-17")', 1500],
  garage18: ['shotSave(17); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { length: 3, engine: "diesel" }), Save.data.parts); Flow.garage("snow-18")', 1500], garage16: ['shotSave(15); shotParts(); Flow.garage("snow-16")', 2500],
  failRoof: ['shotSave(16); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { clearance: 3 }), Save.data.parts); shotFail("snow-17", "roof", 50)', 1800],
  failIce: ['shotSave(17); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { length: 3, engine: "diesel" }), Save.data.parts); Flow.start("snow-18"); Flow.run.bridges[0].broken = true; Flow.run.t = 20; Flow.run.distance = 80; Save.data.fails["snow-18"] = 5; Sim.fail(Flow.run, "bridge", 80)', 1800],
  builds: ['shotSave(4); Flow.garage("valley-4"); document.querySelector("[data-act=builds]").click()', 300],
  album: ['shotSave(4); Flow.map(); document.querySelector("[data-act=album]").click()', 300],
  // the story: Grandpa's letter of a region, the villages of three regions, the end
  region2: ['shotSave(5); Flow.scout("forest-6")', 300], region3: ['shotSave(10); Flow.scout("canyon-11")', 300],
  map10: ['shotSave(10); for (let i = 1; i < 8; i++) Save.data.seen["map." + i] = true; Flow.map()', 1900], map15: ['shotSave(15); Flow.map()', 1900],
  scout8: ['shotSave(7); Save.data.seen["region.forest"] = true; Flow.scout("forest-8")', 300], scout13: ['shotSave(12); Save.data.seen["region.canyon"] = true; Flow.scout("canyon-13")', 300],
  fail13: ['shotSave(12); shotFail("canyon-13", "wall", 80)', 1800], fail10: ['shotSave(9); shotFail("forest-10", "event", 200)', 1800],
  albumFound: ['shotSave(4); Save.data.album = ["dachshund", "bull", "chopper"]; Flow.map(); UI.dialog(AlbumDialog, "chopper")', 300],
  endlessDrive: ['shotSave(4); Flow.start("endless:valley"); Input.press({ code: "ArrowRight" })', 2600],
  endlessRecord: ['shotSave(4); Flow.start("endless:valley"); HUD.message(tr("A new record!"), "record", 9)', 700],
  endlessNew: ['shotSave(4); Save.data.endless = {}; Flow.start("endless:valley"); Flow.run.distance = 582; Flow.run.t = 3; Sim.fail(Flow.run, "energy")', 1800],
  garageEndless: ['shotSave(4); Flow.endless("valley")', 350],
  spare: ['shotSave(5); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { length: 3, spare: "tracks" }), Save.data.parts); Flow.start("valley-5"); { const r = Flow.run, b = r.things.find((q) => q.type === "mailbox"); r.t = 9; Sim._place(r, b.x + 1, null); r.mailbox = b.i || 0; r.saved = { x: b.x, energy: 1, cargo: null }; }', 700],
  curtain: ['shotSave(3); { const f = requestAnimationFrame; window.requestAnimationFrame = () => 0; Flow.start("valley-4"); window.requestAnimationFrame = f; }', 300],
  region7: ['shotSave(30); Flow.scout("moon-31")', 300], scout31: ['shotSave(30); Save.data.seen["region.moon"] = true; Flow.scout("moon-31")', 300],
  garageMoon: ['shotSave(30); Flow.garage("moon-31")', 350], garageMoonBat: ['shotSave(30); shotParts(); Save.data.build = Build.fix(Object.assign(Build.default(), { engine: "electric", energy: "batHeavy" }), Save.data.parts); Flow.garage("moon-31")', 350],
  driveMoon: ['shotSave(30); Flow.start("moon-31"); Input.press({ code: "ArrowRight" })', 2600],
  moon1: ['shotSave(33); UI.show("telescope")', 4500], moon2: ['shotSave(33); UI.show("telescope")', 8600], moonLetter: ['shotSave(33); Flow.scout("moon-33"); UI.press("letter")', 500],
  end1: ['shotSave(15); UI.show("ending")', 5200], end2: ['shotSave(15); UI.show("ending"); for (let i = 0; i < 1; i++) UI.press("next")', 1200], end3: ['shotSave(15); UI.show("ending"); for (let i = 0; i < 2; i++) UI.press("next")', 1200], end4: ['shotSave(15); UI.show("ending"); for (let i = 0; i < 3; i++) UI.press("next")', 1900],
  // the special delivery: its envelope on the map before its time, new and delivered; what it says; the road, the garage, the end; the stamps
  mapNear: ['shotSave(6); Flow.map()', 1900], mapSpecial: ['shotSpecial(12, "ugo", 1); Flow.map()', 300], mapSent: ['shotSpecial(12, "ugo", 1, true); Flow.map()', 300],
  specialNear: ['shotSave(6); Flow.map(); UI.press("special")', 300], specialLetter: ['shotSpecial(12, "ugo", 1); Save.data.seen.special = false; Flow.map(); UI.press("special")', 300], specialSent: ['shotSpecial(12, "ugo", 1, true); Flow.map(); UI.press("special")', 300],
  scoutSpecial: ['Flow.scout(shotSpecial(12, "ugo", 1))', 300], scoutSpecial3: ['Flow.scout(shotSpecial(24, "hanna", 3))', 300], garageSpecial: ['Flow.garage(shotSpecial(24, "dora", 2))', 400],
  resultSpecial: ['shotDone(shotSpecial(12, "berta", 1), 2)', 3600], resultPractice: ['shotDone(shotSpecial(12, "agatha", 2).replace("special", "practice"), 1)', 3600],
  stamps: ['shotSpecial(24, "ugo", 1, true); ["pola", "hilda", "ole", "agatha", "rosa", "omar"].forEach((k) => { Save.data.special.stamps[k] = 1; }); Flow.map(); UI.dialog(StampsDialog, "rosa")', 300], stampsFull: ['shotSpecial(33, "ugo", 1, true); Object.keys(SPECIAL.customers).forEach((k) => { Save.data.special.stamps[k] = 1; }); Flow.map(); UI.dialog(StampsDialog)', 300],
  curtainSpecial: ['{ const id = shotSpecial(12, "pip", 1), f = requestAnimationFrame; window.requestAnimationFrame = () => 0; Flow.start(id); window.requestAnimationFrame = f; }', 300],
  result3: ['shotSave(2); shotDone("valley-3", 2)', 3600], result10: ['shotSave(9); shotDone("forest-10", 2)', 3600], result1: ['shotSave(3); shotDone("valley-4", 0)', 3600]
};
const LONGEST_SV = ['mapNear', 'mapSpecial', 'specialNear', 'specialLetter', 'specialSent', 'scoutSpecial3', 'resultSpecial', 'stamps', 'region3', 'albumFound', 'endlessNew', 'endlessDrive', 'curtain', 'spare', 'end2', 'end3', 'map15', 'title', 'intro', 'garage0', 'garage', 'garageLong', 'gears', 'fail', 'failAir', 'failLeft', 'result1', 'scout4', 'workshop', 'workshopEarly', 'workshopLate', 'workshopPaint', 'pause'];

// runs in the page: [problem, …]
const AUDIT = `(() => {
  const out = [], W = innerWidth, H = innerHeight, name = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).trim().split(/\\s+/).join('.') : '')) + ' "' + (e.textContent || '').trim().slice(0, 34) + '"';
  const dlg = document.getElementById('dialog'), roots = !dlg.hidden ? [dlg] : [document.getElementById('screen'), document.getElementById('hud'), document.getElementById('turn'), document.getElementById('curtain')].filter((r) => !r.hidden);
  const seen = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const scrollers = '.mapScroll, .parts, .album, .stampPage';
  for (const root of roots) {
    const all = [...root.querySelectorAll('*')].filter((e) => !e.closest('svg') && seen(e));
    // the texts: elements with their own words
    const texts = all.filter((e) => !['G-ICO', 'G-TOK', 'G-RUN'].includes(e.tagName) && [...e.childNodes].some((n) => (n.nodeType === 3 && n.nodeValue.trim()) || n.nodeName === 'G-RUN'));
    const rect = (e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); };
    for (const e of texts) {
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline') out.push('cut: ' + name(e) + ' ' + e.scrollWidth + ' > ' + e.clientWidth);
      const r = rect(e), inMap = e.closest(scrollers);
      if (!inMap && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) out.push('outside: ' + name(e) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
      for (let p = inMap ? null : e.parentElement; p && p !== root; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowY !== 'visible' && !p.matches(scrollers)) { const q = p.getBoundingClientRect(); if (r.bottom > q.bottom + 1.5 || r.right > q.right + 1.5 || r.top < q.top - 1.5) out.push('clipped: ' + name(e) + ' by ' + name(p).slice(0, 30)); } }
    }
    const buttons = all.filter((e) => e.tagName === 'BUTTON');
    for (const b of buttons) { const r = b.getBoundingClientRect(), more = b.closest('.langPick') ? 10 : 0; if (r.width < 39.5 || r.height + more < 39.5) out.push('small: ' + name(b) + ' ' + Math.round(r.width) + ' x ' + Math.round(r.height)); }
    for (const p of root.querySelectorAll('.pad')) if (seen(p)) buttons.push(p);
    // nothing over anything: buttons against buttons and against texts, texts against texts
    const items = [...buttons.map((e) => [e, e.getBoundingClientRect()]), ...texts.filter((e) => !e.closest('button')).map((e) => [e, rect(e)])];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const [a, p] = items[i], [b, q] = items[j];
      if (a.contains(b) || b.contains(a)) continue;
      if (a.closest('.logo') && b.closest('.logo')) continue;                                          // the two turned words of the name
      if ([a, b].some((e) => e.matches('.del')) && a.closest('.card') && a.closest('.card') === b.closest('.card')) continue;   // it lies in the corner of its card
      if ([a, b].some((e) => e.closest('.parts, .album, .stampPage')) && [a, b].some((e) => !e.closest('.parts, .album, .stampPage'))) continue;     // scrolled away
      if (a.closest('.side.open .drawerBox') || b.closest('.side.open .drawerBox')) continue;
      if (a.matches('.handle') && b.matches('.handle') && Math.hypot(p.left - q.left, p.top - q.top) > 43) continue;                  // round, the nearest one answers
      const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
      if (w > 3 && h > 3) out.push('over: ' + name(a) + ' and ' + name(b) + ' ' + Math.round(w) + ' x ' + Math.round(h));
    }
    for (const b of root.querySelectorAll('.box, .side, .resBody, .scoutBody, .facts, .gauges')) if (seen(b) && b.scrollHeight > b.clientHeight + 2) out.push('scrolls: ' + name(b).slice(0, 40) + ' ' + b.scrollHeight + ' > ' + b.clientHeight);
  }
  return out;
})()`;

// every letter of the story as it stands on the result beside a new part, and as a dialog: does it fit? No pictures of them
const LETTERS = `(() => {
  const out = [], look = (what) => { const l = ${AUDIT}; if (l.length) out.push(what + ': ' + l.slice(0, 2).join(' | ')); };
  shotSave(15);
  const gain = { newStars: [true, true, true], first: true, record: true, parts: ['sticky'], shape: 'grasshopper' }, result = { stars: [true, true, true], cargoHp: 1, time: 50, coins: 3 };
  for (const n in STORY.letters) { UI.show('result', { d: { n: +n, name: 'x', region: 'valley', id: 'valley-1', cargo: ['crate'] }, result, gain, coins: 99, star: 60, cargoStar: 0.8, next: null, shown: true }); look('result ' + n); showLetter(STORY.letters[n], tr('Close')); look('letter ' + n); }
  for (const r in STORY.regions) { showLetter(STORY.regions[r], tr('To the pickup!')); look('region ' + r); }
  // what people say before every delivery, also of the regions whose roads do not exist yet: each on the scouting screen of the first
  const own = STORY.before[1]; for (const n in STORY.before) { STORY.before[1] = STORY.before[n]; UI.show('scout', 'valley-1'); look('before ' + n); } STORY.before[1] = own;
  // the special deliveries: every customer with three questions before the drive, and the letter with the stamp and a shape
  shotSave(33); for (const who in SPECIAL.customers) { const q = Daily.list.filter((x) => x.who === who).sort((a, b) => (b.third !== '-') - (a.third !== '-'))[0]; if (!q) { out.push('no road for ' + who); continue; } const id = Daily.idOf(q, 3, Daily.TODAY), d = Progress.get(id); if (!SpecialStamps.has(who)) out.push('no stamp of ' + who);
    UI.show('scout', id); look('scout ' + who); UI.show('result', { d, result, gain: { newStars: [true, true, true], first: true, parts: [], shape: 'grasshopper', stamp: { who, n: 12, fresh: false } }, coins: 99, star: 60, cargoStar: 0.8, next: null, shown: true }); look('result ' + who); }
  for (const id in STORY.people) if (Faces.svg(id).length < 700) out.push('no face: ' + id);
  UI.closeAll(); return out;
})()`;

// every failure card with the longest hint of its cause and the badge, on a road that can be tried again from the mailbox: no scroll bar?
const CARDS = `(() => {
  const out = [], track = Track.compile(Track.find('valley-4'), 1), about = { region: 'valley', cargo: ['crate'], event: null }, words = failText;
  for (const k in STORY.fails) {
    const c = k.split('.')[0], list = STORY.hints[c] || STORY.hints.weak, clues = Object.values(STORY.clues).flatMap((o) => Object.values(o)).filter((o) => o.on.split(' ').includes(c)).flatMap((o) => o.say), how = STORY.drive[c] || { say: [], plain: [] }, hint = list.concat(how.say, how.plain).map((h) => h.text).concat(clues).map((t) => tr(t)).sort((a, b) => b.length - a.length)[0];
    window.failText = () => STORY.fails[k];
    UI.closeAll(); UI.dialog(FailDialog, { id: 'valley-4', own: /Heavy|Light|Bridge|thinIce/.test(k) ? { own: 627, max: 580 } : { own: '3.4', max: '2.5' }, kind: 'delivery', track, cause: 'weak', about, x: 200, distance: 200, mailbox: true, hint, farther: k.length % 3 ? 128 : 0, short: k.length % 3 ? 0 : { cm: k.length % 2 ? 880 : 420, of: 1700 } });
    const l = ${AUDIT}; if (l.length) out.push('card ' + k + ': ' + l.slice(0, 2).join(' | '));
  }
  window.failText = words; UI.closeAll(); return out;
})()`;

// every name of a delivery over the garage, and every part in its square, on roads that ask for three things: is every line of the gauges whole inside the panel, and every name inside its square?
const GAUGE_LINES = `(() => {
  const out = [], look = (what) => {
    const s = document.querySelector('.side').getBoundingClientRect(), top = Math.max(...[...document.querySelectorAll('.slot')].map((e) => e.getBoundingClientRect().bottom)), rows = [...document.querySelectorAll('.gauge')].filter((e) => e.offsetHeight);
    if (rows.length < 4) out.push(what + ': only ' + rows.length + ' gauges');
    for (const e of rows) for (const k of [e.querySelector('p'), e.querySelector('.gbar')]) { const r = k.getBoundingClientRect(); if (r.bottom > s.bottom - 1 || r.top < top || k.scrollWidth > k.clientWidth + 1) out.push(what + ': gauge "' + e.textContent + '" ' + [r.top, r.bottom].map(Math.round) + ', the panel ' + [top, s.bottom].map(Math.round)); }
    for (const e of document.querySelectorAll('.slot')) { const r = e.getBoundingClientRect(); for (const k of e.querySelectorAll('small, b')) { const q = document.createRange(); q.selectNodeContents(k); const t = q.getBoundingClientRect(); if (t.bottom > r.bottom - 1 || t.top < r.top || t.left < r.left + 1 || t.right > r.right - 1) out.push(what + ': name "' + k.textContent + '" ' + [t.left - r.left, t.top - r.top, r.right - t.right, r.bottom - t.bottom].map(Math.round)); } if (r.width < 44 || r.height < 44) out.push(what + ': a square of ' + Math.round(r.width) + ' x ' + Math.round(r.height)); }
  };
  shotSave(32); shotParts(); Save.data.seen = { intro: true, pull: true };
  for (const id of ['volcano-23', 'moon-31', 'snow-18']) for (const slot of ['engine', 'energy', 'gear', 'gadget', 'spare']) for (const p of Object.keys(PARTS[slot === 'spare' ? 'gear' : slot])) {
    const b = Object.assign(Build.default(), { length: 3, gear: 'sticky', gadget: 'magnet', spare: 'tracks', engine: 'electric', energy: 'batLight' });
    if (slot === 'energy') b.engine = PARTS.energy[p].fuel ? 'petrol' : 'electric'; if (slot === 'engine') b.energy = PARTS.engine[p].fuel ? 'tankL' : 'batHeavy'; if (slot === 'spare' && p === 'sticky') b.gear = 'plain';
    b[slot] = p; Save.data.build = Build.fix(b, Save.data.parts); Flow.garage(id); look(id + ' ' + p);
  }
  for (const d of Progress.list()) { Flow.garage(d.id); const h = document.querySelector('.bar h1'); if (h.scrollWidth > h.clientWidth) out.push('the name is cut: ' + h.textContent + ' ' + h.scrollWidth + ' > ' + h.clientWidth); }
  return out;
})()`;

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log }) => {
  let n = 0, bad = 0;
  const only = pick('ONLY', Object.keys(SCREENS));
  for (const size of pick('SIZES', Object.keys(SIZES))) {
    const [kind, w, h] = SIZES[size];
    await (kind === 'phone' ? phone : desktop)(w, h);
    await page(process.env.GAME || 'hill-courier', 1500);
    for (let i = 0; i < 60 && await ev(`typeof Flow === 'object' && UI.name`) !== 'title'; i++) await sleep(250);          // a busy computer loads the page slowly
    const ok = await ev(SAVES + ' typeof Flow');
    if (ok !== 'object') throw new Error('the game did not start: ' + ok);
    for (const lang of pick('LANGS', ['en', 'ru', 'sv'])) {
      for (const id of only) {
        if (id === 'letters' || id === 'cards' || id === 'gauges' || SMALL[size] && !process.env.ONLY && !TIGHT.includes(id)) continue;
        if (lang === 'sv' && !process.env.LANGS && !LONGEST_SV.includes(id)) continue;
        const [js, wait] = SCREENS[id];
        const e = await ev(`Flow.map(); I18N.set('${lang}'); ${js}; 1`);
        if (typeof e === 'string') { log(size + ' ' + lang + ' ' + id + ': ' + e); bad++; continue; }
        for (let i = 0; i < 80 && !id.startsWith('curtain') && await ev(`Flow.mode === 'load'`); i++) await sleep(150);        // the pictures of a road are being painted
        await sleep(wait);
        const list = await ev(AUDIT);
        n++;
        if (!Array.isArray(list) || list.length) { bad += Array.isArray(list) ? list.length : 1; log(size + ' ' + lang + ' ' + id + ':\n   ' + [].concat(list).slice(0, 9).join('\n   ')); }
        if (process.env.PNG !== '0') await shot([id, size, lang].join('-'));
        await ev('Input.clear(); 1');
      }
      if (!process.env.ONLY || only.includes('gauges')) {
        const list = await ev(`Flow.map(); I18N.set('${lang}'); ` + GAUGE_LINES);
        n++;
        if (!Array.isArray(list) || list.length) { bad += Array.isArray(list) ? list.length : 1; log(size + ' ' + lang + ' gauges:\n   ' + [].concat(list).slice(0, 14).join('\n   ')); }
        await ev('UI.show("map"); 1');
      }
      if (!process.env.ONLY || only.includes('cards')) {
        const list = await ev(`I18N.set('${lang}'); ` + CARDS);
        n++;
        if (!Array.isArray(list) || list.length) { bad += Array.isArray(list) ? list.length : 1; log(size + ' ' + lang + ' cards:\n   ' + [].concat(list).join('\n   ')); }
      }
      if (process.env.ONLY && !only.includes('letters')) continue;
      const list = await ev(`I18N.set('${lang}'); ` + LETTERS);
      n++;
      if (!Array.isArray(list) || list.length) { bad += Array.isArray(list) ? list.length : 1; log(size + ' ' + lang + ' letters:\n   ' + [].concat(list).join('\n   ')); }
    }
  }
  log('shots: ' + n + ' screens, ' + bad + ' problems');
  if (bad) throw new Error(bad + ' problems');
};
