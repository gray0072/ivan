'use strict';

// Sky Hub — round 6 · group 2's screens, a steps file for tools/cdp.js: a system that fails (the news line with what it
// means, the red badge in the HUD, the Ops centre's failure card with its Drill day button), a long queue with every desk
// open (the red badge ⏳ and its tap opening the terminal), on a desktop (1280 × 720) and a phone in portrait
// (390 × 844), in English and (LANGS=en,ru) in Russian. The state is set through the console (no cheat keys); look at
// every picture. The throttle itself is checked in Node by tools/notify-check.js.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-notify.js <out-dir> --limit 300
//   LANGS=en,ru (default en), SHOTS=desktop,portrait (default both)

const SIZES = { desktop: { w: 1280, h: 720, touch: false }, portrait: { w: 390, h: 844, touch: true } };

const SETUP = (lang) => `(() => {
  I18N.set('${lang}'); Store.clearGame(); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build();
  game.money += 400 * MIO;
  Construction.finishAll();
  Month.skip();
  Actions.answerOffer('accept');
  game.cheated = true; game.rank = 3;
  for (let k = 0; k < 2; k++) Month.skip();
  NightReport.hide(); Hud.clearBanner();
  Actions.setLevel('checkin', 2, 'retrain');
  Actions.setLevel('security', 2, 'retrain');
  window.__to = (to) => { while (game.phase === 'day' && game.clock < to) { Day.runTo(Math.min(to, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); } };
  __to(DAY_START + 120);
  return 'rank ' + game.rank + ' · levels ' + JSON.stringify(game.domains) + ' · phase ' + game.phase;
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
    // ---------- a system breaks down: the line, the badge ----------
    log('failure: ' + await ev(`(() => { Month.setSpeed(0); Systems.fail('checkin', 'breakdown'); return JSON.stringify(Systems.failure('checkin')); })()`));
    await sleep(700);
    log('banner: ' + await ev(`document.getElementById('banner').textContent + ' | chip: ' + document.getElementById('alertText').textContent + ' | title: ' + document.getElementById('alertChip').title`));
    await shot(p + '01-failure-hud');
    // ---------- the Ops centre: the failure card ----------
    await press('#alertChip');
    await sleep(500);
    await shot(p + '02-failure-ops');
    log('card: ' + await ev(`(document.querySelector('#servicesPanel .opsFail') || {}).textContent`));
    await press('#servicesPanel .opsFail [data-ops^="drill:"]');
    await sleep(300);
    await shot(p + '03-after-drill');
    await ev(`closeScreen(); 1`);
    // ---------- a queue with every desk open: the badge ----------
    log('queue: ' + await ev(`(() => {
      game.day.down = {}; const b = Terminal.list()[0], s = Terminal.state(b);
      for (const k of ['checkin', 'security', 'passport']) s.q[k].push([0, 300, game.clock, 0]);
      for (const w of ['counters', 'lanes', 'booths']) Terminal.setOpen(b, w, Terminal.usable(b, w));
      Hud.clearBanner();
      Hud.refresh();
      return JSON.stringify(Passengers.longQueues().map((q) => [q.which, q.minutes]));
    })()`));
    await sleep(1300);
    log('chip: ' + await ev(`document.getElementById('alertText').textContent + ' | ' + document.getElementById('alertChip').title + ' | go ' + document.getElementById('alertChip').dataset.go`));
    await shot(p + '04-queue-badge');
  }
};
