'use strict';

// Sky Hub — round 9 · group 4's screens (spec/playtest-9.md: layout and graphics), a steps file for tools/cdp.js. English.
// (portrait) 390 × 844: the HUD at rank 2 with 👷 — ⏸ in view (42); Services' ladder (50); the bankruptcy screen's buttons in view (44).
// (land) 844 × 390: the Load mode with the build bar open — the legend above the bar (43); the rank card's buttons (46); an offer with the asks
// folded (48); the pause in two columns (52); the new game's site step with Choose in view (47).
// (desk) 1440 × 900: the red alert chip and the tray's first card apart (49); Services' action buttons in one column (50); Iceland's lava (53).
// The log says where each thing is; look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-round9g4.js <out-dir> --limit 400
//   PARTS=portrait,land,desk (default all)

const START = (rank, country, site) => `(() => {
  I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: '${country || 'se'}', site: '${site || 'capital'}', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 3000 * MIO; Cheats.rank(${rank});
  Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer('accept');
  Day.runTo(10 * 60); NightReport.hide(); Hud.clearBanner();
  return game.name + ' rank ' + game.rank;
})()`;
const CLOSE = `(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); Cards.close(); return state; })()`;
const RECT = (sel) => `(() => { const e = document.querySelector('${sel}'); if (!e || e.hidden || !e.getClientRects().length) return 'none'; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + ' / ' + innerWidth + '×' + innerHeight; })()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, sleep, log } = api;
  const parts = (process.env.PARTS || 'portrait,land,desk').split(',');
  const load = async () => {
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
  };

  if (parts.includes('portrait')) {
    await phone(390, 844); await load();
    log('start: ' + await ev(START(2)));
    await sleep(1200); await ev(CLOSE); await sleep(500);
    log('42 speeds: ' + await ev(RECT('#speeds')) + ' · services button ' + await ev(RECT('#servicesBtn')));
    await shot('p01-hud');
    await ev(`(() => { openScreen('services'); const b = document.querySelector('[data-ops^="open:"]'); if (b) b.click(); return 1; })()`);
    await sleep(600);
    log('50 ladder steps: ' + await ev(`[...document.querySelectorAll('.svc.open .ladder .step')].map((e) => Math.round(e.getBoundingClientRect().width)).join(' ')`));
    await shot('p02-services');
    await ev(CLOSE);
    await ev(`(() => { game.money = -40 * MIO; Month.night(); return 1; })()`);
    await sleep(800);
    await ev(`(() => { NightReport.hide(); Month.dawn(); game.money = -60 * MIO; game.debt.months = diff().debtMonths - 1; Month.night(); return 1; })()`);
    await sleep(1200);
    log('44 bankrupt: ' + await ev(`Screens.current`) + ' · buttons ' + await ev(RECT('#bankruptPanel .bankGo')));
    await shot('p03-bankrupt');
  }

  if (parts.includes('land')) {
    await phone(844, 390); await load();
    log('start: ' + await ev(START(3)));
    await sleep(1200); await ev(CLOSE);
    await ev(`(() => { BuildBar.show(); BuildBar.setOpen && BuildBar.setOpen(true); MapModes.set('load'); return 1; })()`);
    await sleep(1500);
    log('43 legend ' + await ev(RECT('#modeLegend')) + ' · bar ' + await ev(RECT('#buildbar')));
    await shot('l01-load-bar');
    await ev(`(() => { MapModes.set('load'); BuildBar.pick(null); return 1; })()`);
    log('46 rank: ' + await ev(`(() => { const d = Ranks.up(4, false); return d.rank; })()`));
    await sleep(1200);
    log('46 rank buttons ' + await ev(RECT('.panel.rankCard .btnRow')));
    await shot('l02-rank');
    await ev(CLOSE);
    log('48 offer made: ' + await ev(`(() => { game.offer = null; game.offerNext = 0; Cheats.offer(); return game.offer ? game.offer.airline : 'none'; })()`));
    await sleep(1500);
    log('48 offer ' + await ev(RECT('#offerNotice')) + ' · asks cover ' + await ev(`document.body.classList.contains('asksCover')`));
    await shot('l03-offer');
    await ev(`(() => { pauseGame(); return 1; })()`);
    await sleep(600);
    log('52 hints row ' + await ev(RECT('#pausePanel [data-hints="off"]')));
    await shot('l04-pause');
    await ev(`(() => { Screens.show('pause'); openNewGame(); return 1; })()`);
    await sleep(600);
    await ev(`(() => { const c = document.querySelector('[data-country]'); if (c) c.click(); return 1; })()`);
    await sleep(2500);
    log('47 choose ' + await ev(RECT('[data-choose]')));
    await shot('l05-site');
  }

  if (parts.includes('desk')) {
    await desktop(1440, 900); await load();
    log('start: ' + await ev(START(2)));
    await sleep(1200); await ev(CLOSE);
    await ev(`(() => { const r = game.buildings.find((b) => b.type === 'runway'); game.safety.closed = { id: r.id, what: 'runway', why: 'wear' }; return 1; })()`);
    await sleep(1500);
    log('49 alert ' + await ev(RECT('#alertChip')) + ' · first task ' + await ev(RECT('#trayList > .task')) + ' · tray ' + await ev(RECT('#tray')));
    await shot('d01-alert-tray');
    await ev(`(() => { game.safety.closed = null; openScreen('services'); return 1; })()`);
    await sleep(600);
    log('50 action x: ' + await ev(`[...document.querySelectorAll('.svcAct')].map((e) => Math.round(e.getBoundingClientRect().left)).join(' ')`));
    await shot('d02-services');
    await ev(CLOSE);
    log('iceland: ' + await ev(START(1, 'is', 'island')));
    await sleep(2500); await ev(CLOSE);
    await shot('d03-iceland');
  }
};
