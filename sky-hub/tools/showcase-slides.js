'use strict';

// The slides of docs/showcase.gif, from an empty field to the Airport of the year (node --experimental-websocket
// tools/showcase.js sky-hub [slide ...], see the header of tools/showcase.js and docs/testing.md). English, Medium,
// Sweden's capital, seed 1, no cheat banner. The airports are real: the bot-director (tools/bot.js, tools/policy.js)
// plays one game to rank 6 and tools/showcase-saves.js keeps a save at the last dawn of each rank (cached in the
// system temp folder; about two minutes the first time, made before the first browser starts). A slide writes its
// save into localStorage, loads it, finishes what is under construction and plays the day with a pair of hands
// (every task done at once) to its moment — the busiest minute of a window, or a set one — frames the aircraft on the
// ground and lets the clock run at 1× for a moment. Beyond the bot's game: the A380 slide upgrades the fire station
// and lets Emirates join with its A380s (the bot never does), the winter slide makes it snow (Weather.snowNow, the
// Shift+S cheat without its banner) and the last one raises the rank-5 save to rank 6 (Ranks.up: the real card).
// The owner's asks are hidden on the airport slides (shown on the empty field). tools/screenshot.js (the gallery
// card) uses `airport` and `saves` from here.

const Saves = require('./showcase-saves.js');
const saves = Saves.get();     // (on require: in tools/showcase.js before the browsers, then from the cache)

const CLEAN = `I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);`;

// the hands: the day run to `to` (game minutes) with every task done as it comes; `leave` minutes before `to` the
// tasks are left in the tray
const HANDS = `window.__hands = (to, leave = 0) => {
  while (game.phase === 'day' && game.clock < to) {
    Day.runTo(Math.min(to, game.clock + 1));
    if (game.clock < to - leave) for (const k of game.day.tasks.slice()) Actions.doTask(k.id);
  }
  Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now());
};`;

// the busiest minute between `from` and `to` (game minutes): aircraft on stands, taxiing and in the air near the
// stands, vehicles out — a dry run of the day from the dawn, then the save loaded again
const SCAN = (from, to) => `(() => {
  const pack = Store.packGame(game);
  const S = Stands.list(), su = S.reduce((a, s) => a + s.u, 0) / S.length, sv = S.reduce((a, s) => a + s.v, 0) / S.length;
  let best = -1, bt = ${from};
  for (let t = ${from}; t <= ${to}; t += 3) {
    __hands(t);
    const fl = game.day.flights.filter((f) => f.pos && Math.hypot(f.pos.u - su, f.pos.v - sv) < 60);
    const turn = fl.filter((f) => f.st === 'turn').length, taxi = fl.filter((f) => f.pos.z <= 1 && f.st !== 'turn').length, air = fl.length - turn - taxi;
    const sc = Math.min(turn, 12) * 2 + Math.min(taxi, 4) * 3 + Math.min(air, 2) * 2 + Math.min(Vehicles.list().filter((v) => v.pos).length, 8) * 0.5;
    if (sc > best) { best = sc; bt = t; }
  }
  setGame(Store.unpackGame(pack)); showGame(); startPlaying(); Month.setSpeed(0);
  return bt;
})()`;

// a save of tools/showcase-saves.js into the page at its busiest moment between `from` and `to` (game minutes; or
// at `at`, a number or JS), `leave` minutes of tasks left in the tray, the camera at `zoom` on the thickest cluster of
// aircraft on the ground (+ du, dv; `focus`: JS giving [u, v] instead), the build bar folded, the owner's asks and the
// notices hidden; `before` runs once loaded (at the dawn), `js` at the moment; then `run` s at 1× and the banner cleared
async function airport(h, e, { from = 9 * 60, to = 16 * 60, at = null, leave = 4, zoom = 0.75, du = 0, dv = 0, focus = null, before = '', js = '',
  run = 0.3 } = {}) {
  await h.page('sky-hub', 2500);
  await h.ev(`(() => { ${CLEAN} localStorage.setItem(STORE_KEYS.game, ${JSON.stringify(e.save)}); return 1; })()`);
  h.log(await h.ev(`(() => { ${HANDS} setGame(Store.loadGame()); preview = false; showGame(); startPlaying(); Month.setSpeed(0);
    Construction.finishAll(); game.offer = null; game.offerNext = 1e9; ${before}; return 'loaded ' + Calendar.label(); })()`));
  const t = typeof at === 'string' ? await h.ev(at) : at !== null ? at : await h.ev(SCAN(from, to));   // (a string: JS for the minute)
  h.log(e.label + ': ' + await h.ev(`(() => {
    Construction.finishAll(); game.offer = null; game.offerNext = 1e9;
    __hands(${t}, ${leave});
    NightReport.hide(); Hud.clearBanner(); Cards.close(); if (BuildBar.isOpen) BuildBar.toggle();
    document.getElementById('notices').style.visibility = 'hidden';
    const g = game.day.flights.filter((f) => f.pos && f.pos.z <= 1), R = 14 / ${zoom};
    let best = null, bn = 0;
    for (const f of g) { const near = g.filter((x) => Math.hypot(x.pos.u - f.pos.u, x.pos.v - f.pos.v) < R); if (near.length > bn) { bn = near.length; best = near; } }
    const pts = best ? best.map((f) => f.pos) : Stands.list();
    const c = ${focus || 'null'} || [pts.reduce((s, p) => s + p.u, 0) / pts.length, pts.reduce((s, p) => s + p.v, 0) / pts.length];
    Iso.centerOn(c[0] + ${du}, c[1] + ${dv}, ${zoom});
    ${js}
    return 'rank ' + game.rank + ' · ' + Calendar.clock() + ' · on the map ' + game.day.flights.filter((f) => f.pos).length + ' (ground ' + g.length + ', in view ' + bn + ') · tasks ' + game.day.tasks.length + ' · vehicles ' + Vehicles.list().filter((v) => v.pos).length;
  })()`));
  await h.sleep(2000);
  // 1× for a moment: the HUD's speed lit (short: with nothing in the tray a game hour is 6 s); the banner taken away at once
  if (run) { await h.ev(`Month.setSpeed(2); 1`); await h.sleep(run * 1000); }
  await h.ev(`document.getElementById('banner').style.transition = 'none'; Hud.clearBanner(); 1`);
}

module.exports = {
  viewport: [1280, 720],
  gif: ['--no-dither', '--fade', '2'],   // 4 MB; with three fade frames 5.4 MB
  limit: 180,
  airport, saves,
  slides: [
    // New game: the country cards
    { name: '01-new-game', take: async (h) => {
      await h.page('sky-hub', 2500);
      await h.ev(`(() => { ${CLEAN} Screens.renderMenu(); openNewGame(); return 1; })()`);
      await h.sleep(2500);
    } },
    // the empty field: the start plot by the highway, the build bar open, the owner's first asks
    { name: '02-empty-field', take: async (h) => {
      await h.page('sky-hub', 2500);
      h.log(await h.ev(`(() => { ${CLEAN} NewGame.onStart({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
        holdStart(false); Month.setSpeed(0); Day.runTo(11 * 60); Hud.clearBanner(); if (!BuildBar.isOpen) BuildBar.toggle(); BuildBar.pick(null);
        const P = game.plot; Iso.centerOn(P.x + P.w / 2, P.y + P.h / 2, 0.8); return Calendar.label() + ' · ' + fmtMoney(game.money); })()`));
      await h.sleep(2500);
    } },
    // rank 1: the first runway, a small terminal, the first airlines
    { name: '03-rank1-field', take: (h) => airport(h, saves.ranks[1], { at: 16 * 60 + 45, zoom: 1.6, leave: 5 }) },
    // rank 2: a regional airport, the tray busy
    { name: '04-rank2-regional', take: (h) => airport(h, saves.ranks[2], { at: 18 * 60 + 3, zoom: 1.35, leave: 15 }) },
    // rank 3: a city airport, teams doing the work, the Ops centre
    { name: '05-rank3-ops-centre', take: (h) => airport(h, saves.ranks[3], { from: 8 * 60, to: 10 * 60, zoom: 0.8,
      js: `openScreen('finance', { tab: 'ops' });` }) },
    // rank 4: a national airport with two runways
    { name: '06-rank4-two-runways', take: (h) => airport(h, saves.ranks[4], { from: 14 * 60, to: 17 * 60, zoom: 0.55,
      focus: `(() => { const r = Runways.list(); return [r.reduce((s, b) => s + b.x + b.w / 2, 0) / r.length, r.reduce((s, b) => s + b.y + b.h / 2, 0) / r.length]; })()` }) },
    // rank 5: an international airport, big terminals and an A380 (Emirates joins at the dawn with its A380s once the
    // fire station has the trucks for category 10: the day made again)
    { name: '07-rank5-a380', take: (h) => airport(h, saves.ranks[5], { zoom: 1.6, du: -3,
      before: `game.money += 100 * MIO; const fs = game.buildings.find((b) => b.type === 'fire');
        for (let i = 0; i < 4 && fireCategory() < AIRCRAFT.a388.fire; i++) Actions.upgrade(fs.id, 'trucks');
        Construction.finishAll(); Airlines.join('emirates', 2, 'a388'); Day.begin()`,
      at: `(() => { const f = game.day.flights.filter((f) => f.type === 'a388' && f.eta > 10 * 60)[0] || game.day.flights.find((f) => f.type === 'a388'); return f ? f.eta + 14 : 15 * 60; })()`,
      focus: `(() => { const f = game.day.flights.find((f) => f.type === 'a388' && f.pos && f.pos.z <= 1); return f ? [f.pos.u, f.pos.v] : null; })()` }) },
    // rank 6: the world hub with three runways, the late afternoon light of October
    { name: '08-rank6-hub', take: (h) => airport(h, saves.ranks[6], { from: 16 * 60, to: 16 * 60 + 40, zoom: 0.5 }) },
    // a snowy winter day: snow on the ground and falling, a runway closed while the ploughs clear it (the moment they
    // start, after a snowfall from ten), the plough depot
    { name: '09-winter', take: async (h) => {
      await airport(h, saves.winter[4], { at: 10 * 60, zoom: 0.9, leave: 0, before: `game.snowCover = 1`,
        js: `Weather.snowNow(); for (let n = 0; n < 240 && !Runways.list().some((b) => Weather.ploughing(b.id)); n++) __hands(game.clock + 1);
          game.snowCover = 1; Hud.clearBanner();
          const d = game.buildings.find((b) => b.type === 'snowDepot'), r = Runways.list().find((b) => Weather.ploughing(b.id));
          if (d && r) Iso.centerOn((d.x + d.w / 2) * 0.6 + (r.x + r.w / 2) * 0.4, (d.y + d.h / 2) * 0.6 + (r.y + r.h / 2) * 0.4, 0.9);` });
      h.log(await h.ev(`(() => { const r = Runways.list().find((b) => Weather.ploughing(b.id)); if (!r) return 'no plough now';
        Hud.banner('🚜 ' + tr('The ploughs clear the runway: closed {m} min', { m: Math.max(1, Math.round(Weather.wx().plough[r.id] - game.clock)) })); return Calendar.clock() + ' ploughing ' + r.id; })()`));
      await h.sleep(500);
    } },
    // the Airport of the year: the rank card with the Local News over the hub
    { name: '10-airport-of-the-year', take: async (h) => {
      await airport(h, saves.ranks[5], { from: 13 * 60, to: 15 * 60, zoom: 0.5, run: 0 });
      h.log(await h.ev(`(() => { const d = Ranks.up(6, false); return d.rank + ' · ' + d.news; })()`));
      await h.sleep(2000);
    } },
  ],
};
