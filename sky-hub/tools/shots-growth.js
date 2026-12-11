'use strict';

// Sky Hub — screenshots of session 4's growth screens, a steps file for tools/cdp.js: a minimal airport with a few
// airlines at mid-day (the HUD with its rank, weather and meters, the owner's ask line), the Development screen (and
// scrolled), the new rank's card with its newspaper (a real rank: a record) and the final ("Airport of the year",
// Cheats.rank(6)), Finance with session 4's lines and the payback block, snow (Cheats.snow(), two hours of it), fog and a
// thunderstorm on the map, the night report with the owner's debt letter, the bankruptcy screen and a restore from a
// checkpoint, the pause's Saves and the records on the start screen — on a desktop (1280 × 720) and a phone in
// portrait (390 × 844); SHOTS=landscape adds a phone in landscape (844 × 390). It prints the frame time of the map with
// the weather on and the drawings that failed. cdp.js prints the page's errors. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-growth.js <out-dir> --limit 400
//   SHOTS=desktop (or portrait, landscape; several with commas) to take only those
//
// The state is set through the console (the recipes of spec/code.md: newGame, MinimalAirport, Ranks.up, Cheats,
// Month.night, Debt, Checkpoints), the screens through game.js' own functions and their buttons.

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  portrait: { w: 390, h: 844, touch: true },
  landscape: { w: 844, h: 390, touch: true }
};

// a minimal airport with three or four airlines and no cheat (so a new rank keeps its record); the day at 10:30
const SETUP = `(() => {
  I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  window.__warns = []; const w0 = console.warn; console.warn = (...a) => { window.__warns.push(a.join(' ')); w0.apply(console, a); };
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
  window.__hands = (to) => {
    while (game.phase === 'day' && game.clock < to) { Day.runTo(Math.min(to, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); }
    Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now());
  };
  __hands(10 * 60 + 30);
  focusCamera(); save();
  return 'airlines ' + Object.keys(game.airlines).length + ' · asks ' + Asks.list().map((a) => a.id).join(',') + ' · cheated ' + !!game.cheated + ' · checkpoints ' + Checkpoints.list().length;
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, key, sleep, log } = api;
  const only = (process.env.SHOTS || 'desktop,portrait').split(',');
  for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    log(name + ' setup: ' + await ev(SETUP));
    const p = (n) => name + '-' + n;
    await sleep(1500);
    await shot(p('01-play'));

    // the Development screen
    await ev(`openScreen('development'); 1`);
    await sleep(500);
    await shot(p('02-development'));
    await ev(`document.getElementById('devPanel').scrollTop = 99999; document.getElementById('overlay').scrollTop = 99999; 1`);
    await sleep(300);
    await shot(p('03-development-end'));
    await ev(`closeScreen(); 1`);

    // a real new rank (a record), then the final by the cheat
    log('rank 2: ' + await ev(`(() => { const d = Ranks.up(2, false); return d.rank + ' ' + d.news; })()`));
    await sleep(900);
    log('screen: ' + await ev(`Screens.current + ' record ' + (RankCard.data && RankCard.data.record)`));
    await shot(p('04-rank'));
    await ev(`closeScreen(); 1`);
    await ev(`Cheats.rank(6); 1`);
    await sleep(900);
    await shot(p('05-rank-final'));
    await ev(`closeScreen(); Hud.clearBanner(); 1`);

    // Finance with the new lines and the payback block
    await ev(`openScreen('finance'); 1`);
    await sleep(500);
    log('finance lines: ' + await ev(`(() => { const h = game.finance.history[game.finance.history.length - 1] || { in: {}, out: {} }; const c = game.finance.cur;
      return FINANCE_IN.concat(FINANCE_OUT).filter((k) => (h.in[k] || h.out[k] || c.in[k] || c.out[k])).join(','); })()`));
    await shot(p('06-finance'));
    await ev(`document.getElementById('financePanel').scrollTop = 99999; document.getElementById('overlay').scrollTop = 99999; 1`);
    await sleep(300);
    await shot(p('07-finance-payback'));
    await ev(`closeScreen(); 1`);

    // snow: Shift+S, then two hours of it
    await ev(`Cheats.snow(); 1`);
    await ev(`__hands(game.clock + 120); Hud.clearBanner(); 1`);
    await sleep(2500);
    log('snow: ' + await ev(`'cover ' + Weather.cover().toFixed(2) + ' · ground step ' + Ground.snow + ' · runway mm ' + Weather.snowOn(Runways.list()[0].id).toFixed(1) + ' · closed ' + Runways.closedWhy(Runways.list()[0], game.clock)`));
    await shot(p('08-snow'));
    const ft = await ev(`(() => { const v = Object.assign(Placing.view(), MapModes.view()); const t = performance.now(); for (let i = 0; i < 10; i++) MapView.draw(v); return ((performance.now() - t) / 10).toFixed(1); })()`);
    log('frame ms with snow: ' + ft);
    // deep winter: the ground white all over (the cover kept across the months)
    await ev(`game.snowCover = 1; 1`);
    await sleep(2500);
    await shot(p('08b-deep-snow'));
    log('frame ms with full cover: ' + await ev(`(() => { const v = Object.assign(Placing.view(), MapModes.view()); const t = performance.now(); for (let i = 0; i < 10; i++) MapView.draw(v); return ((performance.now() - t) / 10).toFixed(1); })()`));
    await ev(`game.snowCover = 0; 1`);

    // fog, then a thunderstorm
    await ev(`(() => { const wx = game.day.wx, h = Weather.hour(); for (const k of ['snow', 'rain', 'storm']) wx[k].fill(0); for (let i = h - 1; i < h + 3; i++) wx.fog[i] = 0.95; return 1; })()`);
    await sleep(800);
    await shot(p('09-fog'));
    await ev(`(() => { const wx = game.day.wx, h = Weather.hour(); wx.fog.fill(0); for (let i = h - 1; i < h + 3; i++) { wx.storm[i] = 1; wx.rain[i] = 1; } return 1; })()`);
    await sleep(1200);
    await shot(p('10-storm'));
    log('frame ms with a storm: ' + await ev(`(() => { const v = Object.assign(Placing.view(), MapModes.view()); const t = performance.now(); for (let i = 0; i < 10; i++) MapView.draw(v); return ((performance.now() - t) / 10).toFixed(1); })()`));
    await ev(`(() => { const wx = game.day.wx; wx.storm.fill(0); wx.rain.fill(0); return 1; })()`);

    // the night with the owner's debt letter
    await ev(`game.money = -40 * MIO; Month.night(); 1`);
    await sleep(800);
    await shot(p('11-night-debt'));

    // the bankruptcy screen, then back from a checkpoint
    await ev(`NightReport.hide(); Month.dawn(); game.money = -60 * MIO; game.debt.months = diff().debtMonths - 1; Month.night(); 1`);
    await sleep(1200);
    log('bankrupt: ' + await ev(`Screens.current + ' · over ' + !!game.over + ' · checkpoints ' + Checkpoints.list().length`));
    await shot(p('12-bankrupt'));
    await ev(`(() => { const b = document.querySelector('#bankruptPanel [data-act=restore]'); if (b) b.click(); return 1; })()`);
    await sleep(1500);
    log('restored: ' + await ev(`state + ' · over ' + !!game.over + ' · ' + Calendar.label() + ' · money ' + fmtMoney(game.money)`));
    await shot(p('13-restored'));

    // the pause's Saves, then the start screen's records
    await ev(`pauseGame(); CheckpointsUI.openSaves(); 1`);
    await sleep(500);
    await shot(p('14-saves'));
    await ev(`toMenu(); 1`);
    await sleep(600);
    await shot(p('15-menu-records'));
    log('warnings: ' + await ev(`JSON.stringify(window.__warns || [])`));
  }
};
