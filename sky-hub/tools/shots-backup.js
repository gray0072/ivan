'use strict';

// Sky Hub — round 7 · Л's screens, a steps file for tools/cdp.js: the Services screen at rank 5 with every service integrated (13 in Sweden) — each
// system's row with its breakdowns a year, the last one and "one stops 13 services at once", a team's strike risk, an integrated row unfolded with
// its link to the backup servers, the backup servers' row (folded and unfolded: without → with) —, a shared failure (the one news line, the HUD's
// badge, the one failure card with the backup's button), and the screen after buying the backup servers (a failure stops one service). Russian on
// a phone 844 × 390 and English on a desktop 1440 × 900 (RUNS=ru-phone,en-desktop). The state is set through the console (no cheat keys); look at
// every picture. The numbers are checked in Node by tools/failures-check.js.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-backup.js <out-dir> --limit 400

const RUNS = { 'ru-phone': { lang: 'ru', w: 844, h: 390, touch: true }, 'en-desktop': { lang: 'en', w: 1440, h: 900, touch: false } };

const SETUP = (lang) => `(() => {
  I18N.set('${lang}'); Store.clearGame(); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build();
  game.money += 3000 * MIO;
  Construction.finishAll();
  Month.skip();
  Actions.answerOffer('accept');
  game.cheated = true; game.rank = 5;
  for (let k = 0; k < 2; k++) Month.skip();
  NightReport.hide(); Hud.clearBanner();
  for (const k of Systems.ids()) if (k !== 'fire') Actions.setLevel(k, 3, 'retrain');
  Actions.setLevel('fire', 1);
  game.people.depts.fire.morale = 42;
  Actions.setService(1);
  for (let i = 0; i < 6; i++) game.service.log.push({ m: game.month - 6 + i, n: 2, min: 110 });
  game.systems.checkin.last = { m: game.month - 2, t: 9 * 60 + 40 };
  window.__to = (to) => { while (game.phase === 'day' && game.clock < to) { Day.runTo(Math.min(to, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); } };
  __to(DAY_START + 120);
  game.day.down = {};
  return 'rank ' + game.rank + ' · systems ' + Systems.list().length + ' · integrated ' + Systems.list().filter((k) => Systems.level(k) >= 3).length + ' · phase ' + game.phase;
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log } = api;
  const runs = (process.env.RUNS || 'ru-phone,en-desktop').split(',');
  for (const run of runs) {
    const S = RUNS[run];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    log(run + ' setup: ' + await ev(SETUP(S.lang)));
    const p = run + '-';
    const at = async (x, y) => { if (S.touch) await tap(x, y); else await click(x, y); await sleep(250); };
    const press = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.offsetParent === null) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; })()`);
      if (!r) { log('missing ' + sel); return false; }
      await at(r[0], r[1]);
      return true;
    };
    const scrollTo = async (sel) => { await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: 'start' }); return 1; })()`); await sleep(200); };
    const text = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent`);
    // ---------- Services at rank 5: the risk on every row, a team's strike risk, the backup's row ----------
    await ev(`openScreen('services'); 1`);
    await sleep(500);
    await shot(p + '01-services-risk');
    log('row checkin: ' + await text('#servicesPanel .svc[data-dom="checkin"] .svcName'));
    log('row fire: ' + await text('#servicesPanel .svc[data-dom="fire"] .svcName'));
    await press('#servicesPanel .svc[data-dom="checkin"] .svcName');
    await sleep(300);
    await scrollTo('#servicesPanel .svc[data-dom="checkin"]');
    await shot(p + '02-integrated-row-open');
    log('open checkin: ' + await text('#servicesPanel .svc[data-dom="checkin"] .svcOpen'));
    await scrollTo('#servicesPanel .svc[data-dom="backup"]');
    await shot(p + '03-backup-folded');
    log('backup folded: ' + await text('#servicesPanel .svc[data-dom="backup"]'));
    await press('#servicesPanel .svc[data-dom="backup"] .svcName');
    await sleep(300);
    await scrollTo('#servicesPanel .svc[data-dom="backup"]');
    await shot(p + '04-backup-open');
    log('backup open: ' + await text('#servicesPanel .svc[data-dom="backup"]'));
    await ev(`closeScreen(); 1`);
    // ---------- a shared failure: one line, the badge, one card ----------
    await ev(`(() => { Hud.clearBanner(); Systems.fail('checkin', 'breakdown', 70); return 1; })()`);
    await sleep(1200);
    log('news: ' + await ev(`document.getElementById('banner').textContent + ' | chip: ' + document.getElementById('alertText').textContent`));
    await shot(p + '05-shared-failure-hud');
    await press('#alertChip');
    await sleep(500);
    await shot(p + '06-shared-failure-services');
    log('cards: ' + await ev(`document.querySelectorAll('#servicesPanel .opsFail').length + ' · ' + (document.querySelector('#servicesPanel .opsFail') || {}).textContent`));
    // ---------- the backup's button on the card → its row → buy ----------
    await press('#servicesPanel .opsFail [data-ops="go:backup"]');
    await sleep(500);
    await shot(p + '07-backup-from-card');
    await press('#servicesPanel .svc[data-dom="backup"] .svcOpen [data-ops="bkDo:1"]');
    await sleep(400);
    log('bought: ' + await ev(`Redundancy.on() + ' · ' + (document.querySelector('#servicesPanel .opsMsg') || {}).textContent`));
    await scrollTo('#servicesPanel .svc[data-dom="backup"]');
    await shot(p + '08-backup-bought');
    await ev(`closeScreen(); 1`);
    // ---------- after: a failure stops one service ----------
    await ev(`(() => { game.day.down = {}; Hud.clearBanner(); game.clock += 120; Systems.fail('security', 'breakdown', 60); return Object.keys(game.day.down).length; })()`);
    await sleep(1200);
    log('after news: ' + await ev(`document.getElementById('banner').textContent + ' | chip: ' + document.getElementById('alertText').textContent`));
    await ev(`openScreen('services'); 1`);
    await sleep(500);
    await shot(p + '09-after-backup-services');
    log('row checkin after: ' + await text('#servicesPanel .svc[data-dom="checkin"] .svcName'));
    await ev(`closeScreen(); 1`);
  }
};
