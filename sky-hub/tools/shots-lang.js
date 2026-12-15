'use strict';

// Sky Hub — the Russian and Swedish UI, a steps file for tools/cdp.js: the start screen (and How to play), the New game
// steps, a fresh map with the build bar, a minimal airport with airlines at mid-day (the HUD, the tray with its tasks,
// a terminal's card), the night report, Finance (Money, Ops centre, Departments), Airlines, Development, the new rank's
// card and the bankruptcy screen — in each language on a desktop (1280 × 720) and a phone in portrait (390 × 844).
// After every picture it logs the elements whose text overflows its box (`overflow:` lines) and, at the end, the texts
// that reached tr() with no entry in the language's table (`untranslated:`). Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-lang.js <out-dir> --limit 600
//   LANGS=ru (or sv), SHOTS=desktop (or portrait) to take only those

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  portrait: { w: 390, h: 844, touch: true }
};

// tr() wrapped: every text the table lacks is kept (a text already in the language, a number or a name is skipped)
const WATCH = `(() => {
  window.__miss = window.__miss || new Set();
  if (!window.__tr0) {
    window.__tr0 = tr;
    window.tr = function (s, p) {
      const t = I18N.tables()[I18N.lang];
      if (t && typeof s === 'string' && /[a-z]{3}/.test(s) && !/[а-яёåäö]/i.test(s) && !Object.prototype.hasOwnProperty.call(t, s)) window.__miss.add(s);
      return window.__tr0(s, p);
    };
  }
  return 1;
})()`;

// the visible elements whose text is cut or runs out of its box or off the screen
const OVERFLOW = `(() => {
  const out = [], W = innerWidth;
  for (const e of document.querySelectorAll('body *')) {
    if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
    if (['CANVAS', 'svg', 'path', 'IMG', 'INPUT', 'OPTION', 'SELECT'].includes(e.tagName) || e.closest('svg') || e.closest('g-ico')) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e);
    const scrolls = /(auto|scroll)/.test(cs.overflowX + cs.overflowY);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const cut = !scrolls && own && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0;
    const off = own && (r.right > W + 1 || r.left < -1) && !e.closest('#mapLabels');
    if (cut || off) out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) +
      (cut ? ' cut ' + e.scrollWidth + '>' + e.clientWidth : ' off ' + Math.round(r.left) + '..' + Math.round(r.right)) + ' «' + e.textContent.trim().slice(0, 50) + '»');
  }
  return out.slice(0, 12).join(' | ');
})()`;

// a minimal airport with four airlines, at 10:30 of a played day with its tasks left in the tray
const SETUP = (lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 150 * MIO;
  Month.skip();
  if (game.offer) Actions.answerOffer('accept');
  for (let i = 0; i < 10 && Object.keys(game.airlines).length < 4; i++) {
    game.offer = null; game.offerNext = game.month; const o = Airlines.makeOffer();
    if (o && AIRLINES[o.airline].kind !== 'business' && AIRLINES[o.airline].kind !== 'cargo') Actions.answerOffer('accept'); else game.offer = null;
  }
  Actions.upgrade(game.buildings.find((b) => b.type === 'runway').id, 'lights');
  Month.skip(); NightReport.hide(); Hud.clearBanner();
  while (game.phase === 'day' && game.clock < 10 * 60) { Day.runTo(Math.min(10 * 60, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); }
  while (game.phase === 'day' && game.clock < 13 * 60 && (game.clock < 10 * 60 + 30 || game.day.tasks.length < 2)) Day.runTo(game.clock + 1);
  Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now());
  focusCamera(); save(); I18N.set('${lang}');
  return 'airlines ' + Object.keys(game.airlines).length + ' · tasks ' + game.day.tasks.length;
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log } = api;
  const langs = (process.env.LANGS || 'ru,sv').split(',');
  const only = (process.env.SHOTS || 'desktop,portrait').split(',');
  for (const lang of langs) for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    await ev(`Store.clearGame(); setSound(false); Hints.setOn(false); I18N.set('${lang}'); Screens.show('menu'); ${WATCH}`);
    const p = (n) => lang + '-' + name + '-' + n;
    const snap = async (n) => { await shot(p(n)); const o = await ev(OVERFLOW); if (o) log('overflow ' + p(n) + ': ' + o); };
    const press = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (!r) { log('missing ' + sel); return; }
      if (S.touch) await tap(r[0], r[1]); else await click(r[0], r[1]);
      await sleep(300);
    };

    // the start screen and the New game steps
    await snap('01-start');
    await ev(`Screens.show('help'); 1`);
    await snap('02-help');
    await ev(`Screens.show('menu'); 1`);
    await press('#newBtn');
    await sleep(800);
    await snap('03-country');
    await press('[data-country="se"]');
    await sleep(1800);
    await snap('04-site');
    await press('[data-choose="capital"]');
    await snap('05-difficulty');
    await press('[data-pickdiff="medium"]');
    await snap('06-name');
    await press('#ngStart');
    await sleep(1500);
    await ev(`Month.setSpeed(0); BuildBar.pick && BuildBar.pick('terminalDom'); 1`);
    await sleep(500);
    await snap('07-buildbar');
    await ev(`BuildBar.pick(null); 1`);

    // the airport at work: the HUD, the tray, a terminal's card
    log(p('setup') + ': ' + await ev(SETUP(lang)));
    await sleep(1500);
    await snap('08-hud-tray');
    await ev(`Cards.open(game.buildings.find((b) => b.type === 'terminal')); 1`);
    await sleep(500);
    await snap('09-terminal-card');
    await ev(`Cards.close(); 1`);

    // the night report
    await ev(`Month.night(); 1`);
    await sleep(800);
    await snap('10-night');
    await ev(`NightReport.hide(); Month.dawn(); Hud.clearBanner(); 1`);

    // the new rank, then the screens
    await ev(`Ranks.up(2, false); 1`);
    await sleep(900);
    await snap('11-rank');
    await ev(`closeScreen(); Hud.clearBanner(); game.money += 500 * MIO; Actions.hireTeam('turnaround'); Actions.hireTeam('checkin'); 1`);
    await ev(`openScreen('finance'); 1`);
    await sleep(500);
    await snap('12-finance');
    await ev(`openScreen('services'); 1`);
    await sleep(500);
    await snap('13-services');
    await ev(`(() => { const b = document.querySelector('[data-ops^="open:turnaround"]'); if (b) b.click(); return 1; })()`);
    await sleep(400);
    await snap('14-ops-service');
    await ev(`(() => { const d = document.querySelector('#servicesPanel details[data-team]'); if (d) d.open = true; return 1; })()`);
    await sleep(500);
    await snap('15-team');
    await ev(`closeScreen(); openScreen('finance'); const d = document.querySelector('#financePanel details[data-fold="charts"]'); if (d) { d.open = true; d.scrollIntoView(); } 1`);
    await sleep(500);
    await snap('16-charts');
    await ev(`closeScreen(); openScreen('airlines'); 1`);
    await sleep(500);
    await snap('17-airlines');
    await ev(`closeScreen(); openScreen('development'); 1`);
    await sleep(500);
    await snap('18-development');
    await ev(`closeScreen(); 1`);

    // the owner's debt letter, then the bankruptcy screen
    await ev(`game.money = -40 * MIO; Month.night(); 1`);
    await sleep(800);
    await snap('19-night-debt');
    await ev(`NightReport.hide(); Month.dawn(); game.money = -60 * MIO; game.debt.months = diff().debtMonths - 1; Month.night(); 1`);
    await sleep(1200);
    await snap('20-bankrupt');
    await ev(`Store.clearGame(); 1`);
    log('untranslated ' + lang + ' ' + name + ': ' + await ev(`JSON.stringify([...window.__miss])`));
  }
};
