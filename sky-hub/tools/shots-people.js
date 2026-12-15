'use strict';

// Sky Hub — screenshots of session 3's screens, a steps file for tools/cdp.js: a minimal airport with a few airlines
// played for some months, then the Finance screen's Ops centre at rank 2 (teams hired through the step control) and
// at rank 3 (a system's payback, the Retrain / Fire choice, buying it), the Departments tab with chiefs' portraits,
// Analytics, the notice and card of a pair of chief candidates (one hired through the card), a union's talks (the
// offer moved with − / +, offered), a strike in the HUD with the tray's strip, a system's breakdown banner with the
// HUD's alert and a building card's link to its service — on a desktop (1280 × 720), a phone in landscape
// (844 × 390) and in portrait (390 × 844). The state is set through the console (the recipes of spec/code.md, no cheat
// keys, so no cheat banner); the screens and their buttons go through the page's own pointer events. cdp.js prints
// the page's errors; the steps log what each action left. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-people.js <out-dir> --limit 300
//   SHOTS=desktop (or phone, portrait; several with commas) to take only those
//   SKYHUB_URL=file:///…/sky-hub/index.html to shoot another copy of the game (e.g. while the sim is mid-change)

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  phone: { w: 844, h: 390, touch: true },
  portrait: { w: 390, h: 844, touch: true }
};

// the airport: built, opened, airlines with more flights, three months played (the history for Analytics)
const SETUP = `(() => {
  I18N.set('en'); Store.clearGame(); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build();
  game.money += 400 * MIO;
  Construction.finishAll();
  Month.skip();
  Actions.answerOffer('accept');
  game.rank = 3; game.cheated = true;
  for (let i = 0; i < 8 && Object.keys(game.airlines).length < 4; i++) { game.offer = null; game.offerNext = 0; Airlines.makeOffer(); if (game.offer && ['business', 'cargo'].indexOf(AIRLINES[game.offer.airline].kind) < 0) Actions.answerOffer('accept'); else game.offer = null; }
  for (const id in game.airlines) game.airlines[id].flights = Math.max(game.airlines[id].flights, 6);
  game.rank = 1;
  for (let k = 0; k < 4; k++) Month.skip();
  NightReport.hide(); Hud.clearBanner();
  window.__hands = (to) => {
    while (game.phase === 'day' && game.clock < to) { Day.runTo(Math.min(to, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); }
    Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now());
  };
  __hands(DAY_START + 120);
  return Object.keys(game.airlines).map((k) => k + ':' + game.airlines[k].flights).join(' ') + ' · traffic ' + JSON.stringify(People.traffic()) + ' · month ' + game.month;
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log } = api;
  const only = (process.env.SHOTS || 'desktop,phone,portrait').split(',');
  for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page(process.env.SKYHUB_URL || 'sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    log(name + ' setup: ' + await ev(SETUP));
    const p = name + '-';
    const at = async (x, y) => { if (S.touch) await tap(x, y); else await click(x, y); await sleep(250); };
    const press = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.offsetParent === null) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (!r) { log('missing ' + sel); return false; }
      await at(r[0], r[1]);
      return true;
    };
    const scrollTo = async (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: 'start' }); return !!e; })()`);
    const status = async () => log(name + ' → ' + await ev(`(() => { const m = document.querySelector('#servicesPanel .opsMsg, #peoplePanel .opsMsg'); return (m ? m.textContent : '') + ' · state ' + state + ' · ' + (Screens.current || '') + ' · levels ' + JSON.stringify(game.domains); })()`));

    // ---------- rank 1: the Services screen before the teams (its HUD button is hidden; opened from the console) ----------
    await ev(`openScreen('services'); 1`);
    await sleep(300);
    await shot(p + '01-ops-rank1');

    // ---------- rank 2: teams hired through the ladder ----------
    await ev(`game.rank = 2; ServicesScreen.render(); 1`);
    for (const dom of ['stands', 'turnaround', 'checkin']) {
      await press(`#servicesPanel [data-ops="lv:${dom}:1"]`);
      await press(`#servicesPanel [data-ops="do:${dom}:1"]`);
    }
    await status();
    await press('#servicesPanel [data-ops="lv:security:1"]');
    await sleep(200);
    await scrollTo('#servicesPanel .svc[data-dom="stands"]');
    await shot(p + '02-ops-rank2');

    // ---------- a department under its service (More about the team) and a pair of candidates ----------
    await ev(`(() => { const d = document.querySelector('#servicesPanel .svc[data-dom="stands"] details[data-team]'); if (d) d.open = true; return 1; })()`);
    await sleep(300);
    await shot(p + '03-departments-no-chiefs');
    await press('#servicesPanel [data-ppl="cands:stands"]');
    await sleep(400);
    await shot(p + '04-candidates');
    await press('#peoplePanel [data-pick="0"]');
    await sleep(200);
    await shot(p + '05-chief-hired');
    await status();
    await press('#peoplePanel [data-act="back"]');
    // the others from the console: a chief for each, then the Departments with their portraits
    await ev(`for (const id of People.list()) if (!People.dept(id).chief && People.candidates(id).length) Actions.hireChief(id, 1); ServicesScreen.render(); 1`);
    await sleep(300);
    await shot(p + '06-departments');

    // ---------- rank 3: a system's payback, the Retrain / Fire choice ----------
    await ev(`game.rank = 3; game.people.traffic = { flights: 60, pax: 7000, intl: 1500 }; ServicesScreen.render(); 1`);
    await press('#servicesPanel [data-ops="lv:checkin:2"]');
    await sleep(200);
    await scrollTo('#servicesPanel .svc[data-dom="checkin"]');
    await shot(p + '07-ops-rank3-payback');
    await press('#servicesPanel [data-ops="how:fire"]');
    await sleep(200);
    await scrollTo('#servicesPanel .svc[data-dom="checkin"] .hows');
    await shot(p + '08-retrain-or-fire');
    await press('#servicesPanel [data-ops="how:retrain"]');
    await press('#servicesPanel [data-ops="do:checkin:2"]');
    await sleep(200);
    await status();
    // the turnaround's system too (it breaks down below), let go
    await press('#servicesPanel [data-ops="lv:turnaround:2"]');
    await press('#servicesPanel [data-ops="how:fire"]');
    await press('#servicesPanel [data-ops="do:turnaround:2"]');
    await status();
    await ev(`document.getElementById('servicesPanel').scrollTop = 0; 1`);
    await sleep(200);
    await shot(p + '09-ops-rank3');

    // ---------- the Charts fold of the Money screen ----------
    await ev(`(() => { closeScreen(); openScreen('finance'); const d = document.querySelector('#financePanel details[data-fold="charts"]'); if (d) { d.open = true; d.scrollIntoView(); } return 1; })()`);
    await sleep(300);
    await shot(p + '10-charts');
    await press('#financePanel [data-act="close"]');

    // ---------- union talks: the notice, the card, the offer ----------
    await ev(`game.people.talks.push({ dept: 'stands', demand: 0.045, until: game.month + 2, made: game.month }); GameEvents.emit('talksDue', { talk: game.people.talks[game.people.talks.length - 1] }); 1`);
    await sleep(600);
    await shot(p + '11-talks-notice');
    await press('#peopleNotice');
    await sleep(300);
    await press('#peoplePanel [data-off="-1"]');
    await press('#peoplePanel [data-off="-1"]');
    await press('#peoplePanel [data-off="-1"]');
    await sleep(200);
    await shot(p + '12-union-talks');
    await press('#peoplePanel [data-act="offer"]');
    await sleep(200);
    await shot(p + '13-talks-answer');
    await status();
    await press('#peoplePanel [data-act="back"]');

    // ---------- a strike in the HUD, the tray's strip ----------
    await ev(`Hud.clearBanner(); game.people.strike = null; game.people.strikeNext = null; People.strike('stands', 'talks', 0.04); __hands(game.clock + 1); 1`);
    // on with the tray left alone, so the striking team's tasks show in it
    await ev(`(() => { for (let i = 0; i < 600 && !game.day.tasks.some((k) => k.kind === 'stand'); i++) Day.runTo(game.clock + 0.5); Flights.updatePos(game.clock); Vehicles.updatePos(game.clock); })(); 1`);
    await sleep(900);
    await shot(p + '14-strike-hud');
    log(name + ' strike: ' + await ev(`document.getElementById('alertChip').textContent + ' · tray ' + game.day.tasks.length + ' · strip ' + document.getElementById('trayTeams').textContent`));

    // ---------- a system's breakdown: the banner (and the trombone), the alert, the building card's link ----------
    await ev(`for (const k of game.day.tasks.slice()) Actions.doTask(k.id); Hud.clearBanner(); Systems.fail('turnaround', 'breakdown'); 1`);
    await sleep(500);
    await shot(p + '15-breakdown-banner');
    log(name + ' breakdown: ' + await ev(`document.getElementById('banner').textContent`));
    const fc = await ev(`(() => { const T = game.buildings.find((b) => b.type === 'standC'); Iso.centerOn(T.x + 0.5, T.y + 0.5, ${S.touch ? 1.4 : 2}); return Iso.mapToScreen(T.x + 0.5, T.y + 0.5, 0); })()`);
    await sleep(500);
    await ev(`document.getElementById('notices').style.visibility = 'hidden'; 1`);
    await at(fc[0], fc[1]);
    await ev(`document.getElementById('notices').style.visibility = ''; 1`);
    await sleep(300);
    await ev(`(() => { const c = document.getElementById('card'); const l = c.querySelector('.svcLinks'); if (l) l.scrollIntoView({ block: 'nearest' }); return 1; })()`);
    await shot(p + '16-card-link');
    if (await press('#card [data-act="ops:stands"]')) {
      await sleep(400);
      await shot(p + '17-ops-from-card');
      await press('#financePanel [data-act="close"]');
    } else await ev(`Cards.close(); 1`);
    // the breakdown's effect in the Ops centre: down, the drill and Drill all
    await press('#alertChip');
    await sleep(300);
    await scrollTo('#servicesPanel .svc[data-dom="turnaround"]');
    await shot(p + '18-ops-down');
    await press('#servicesPanel [data-ops="drillAll"]');
    await status();
    await press('#financePanel [data-act="close"]');

    // ---------- the night report with the people's lines ----------
    await ev(`Cards.close(); Month.night(); 1`);
    await sleep(600);
    await shot(p + '19-night-report');
    log(name + ' errors so far are printed by cdp.js · money ' + await ev(`fmtMoney(game.money)`) + ' · staff ' + await ev(`game.meters.staff`));
  }
};
