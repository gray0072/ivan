'use strict';

// Sky Hub — round 6 · group 8's screens, a steps file for tools/cdp.js: the Ops centre's technical service row (the ladder, the numbers
// before → after, the price), a failure card with the express repair (refused while there is no service, with its price once there is
// one), the news line "the technical service shortened it", on a desktop (1280 × 720) and a phone in portrait (390 × 844), in English and
// (LANGS=en,ru,sv) in the other languages. The state is set through the console (no cheat keys); look at every picture. The numbers are
// checked in Node by tools/failures-check.js.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-service.js <out-dir> --limit 400
//   LANGS=en,ru (default en), SHOTS=desktop,portrait (default both)

const SIZES = { desktop: { w: 1280, h: 720, touch: false }, portrait: { w: 390, h: 844, touch: true } };

const SETUP = (lang) => `(() => {
  I18N.set('${lang}'); Store.clearGame(); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build();
  game.money += 900 * MIO;
  Construction.finishAll();
  Month.skip();
  Actions.answerOffer('accept');
  game.cheated = true; game.rank = 4;
  for (let k = 0; k < 2; k++) Month.skip();
  NightReport.hide(); Hud.clearBanner();
  for (const k of ['checkin', 'security', 'stands', 'turnaround', 'baggage', 'info']) Actions.setLevel(k, 2, 'retrain');
  Actions.setLevel('stands', 3, 'retrain'); Actions.setLevel('turnaround', 3, 'retrain');
  for (let i = 0; i < 6; i++) game.service.log.push({ m: game.month - 6 + i, n: 2, min: 110 });
  window.__to = (to) => { while (game.phase === 'day' && game.clock < to) { Day.runTo(Math.min(to, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); } };
  __to(DAY_START + 120);
  return 'rank ' + game.rank + ' · systems ' + Systems.list().length + ' · phase ' + game.phase;
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log } = api;
  const langs = (process.env.LANGS || 'en').split(','), only = (process.env.SHOTS || 'desktop,portrait').split(',');
  for (const lang of langs) for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    log(name + ' ' + lang + ' setup: ' + await ev(SETUP(lang)));
    const p = name + '-' + lang + '-';
    const at = async (x, y) => { if (S.touch) await tap(x, y); else await click(x, y); await sleep(250); };
    const press = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.offsetParent === null) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; })()`);
      if (!r) { log('missing ' + sel); return false; }
      await at(r[0], r[1]);
      return true;
    };
    const scrollTo = async (sel) => { await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: 'start' }); return 1; })()`); await sleep(200); };
    // ---------- a failure with no service: the card says what the service would do ----------
    log('failure: ' + await ev(`(() => { Month.setSpeed(0); Systems.fail('checkin', 'breakdown'); return JSON.stringify(Systems.failure('checkin').remedies); })()`));
    await sleep(700);
    log('banner: ' + await ev(`document.getElementById('banner').textContent + ' | chip: ' + document.getElementById('alertText').textContent + ' | title: ' + document.getElementById('alertChip').title`));
    await shot(p + '01-failure-hud');
    await press('#alertChip');
    await sleep(500);
    await shot(p + '02-failure-ops-no-service');
    log('card: ' + await ev(`(document.querySelector('#financePanel .opsFail') || {}).textContent`));
    // ---------- the service row: level 1 → 2 ----------
    await scrollTo('#financePanel .svc[data-dom="service"]');
    await shot(p + '03-service-row');
    log('row: ' + await ev(`(document.querySelector('#financePanel .svc[data-dom="service"]') || {}).textContent`));
    await press('#financePanel [data-ops="svc:2"]');
    await sleep(300);
    await shot(p + '04-service-level2-picked');
    await press('#financePanel [data-ops="svcDo:2"]');
    await sleep(400);
    log('bought: ' + await ev(`TechService.level() + ' · ' + (document.querySelector('#financePanel .opsMsg') || {}).textContent`));
    await shot(p + '05-service-bought');
    // ---------- the failure card with the express repair; a new failure shortened by the service ----------
    await ev(`closeScreen(); 1`);
    await ev(`(() => { game.day.down = {}; Hud.clearBanner(); Systems.fail('security', 'breakdown'); return 1; })()`);
    await sleep(900);
    log('news: ' + await ev(`document.getElementById('banner').textContent`));
    await shot(p + '06-news-shortened');
    await press('#alertChip');
    await sleep(500);
    await scrollTo('#financePanel .opsFail');
    await shot(p + '07-failure-with-express');
    log('card: ' + await ev(`(document.querySelector('#financePanel .opsFail') || {}).textContent`));
    await press('#financePanel .opsFail [data-ops^="repair:"]');
    await sleep(500);
    await shot(p + '08-after-express');
    log('after: ' + await ev(`JSON.stringify(Systems.down('security')) + ' · ' + (document.querySelector('#financePanel .opsMsg') || {}).textContent`));
    // ---------- the level-3 card (nothing more to buy) ----------
    await ev(`(() => { game.money += 500 * MIO; Actions.setService(3); closeScreen(); openScreen('finance', { tab: 'ops' }); return 1; })()`);
    await sleep(500);
    await scrollTo('#financePanel .svc[data-dom="service"]');
    await shot(p + '09-service-top');
    await ev(`closeScreen(); 1`);
  }
};
