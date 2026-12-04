'use strict';

// Sky Hub — session 5's screens, a steps file for tools/cdp.js: the start screen, How to play, the pause (with its
// Pace and the First-game hints switch), a first-game hint on an empty map (the runway, its tool glowing in the build
// bar), the next hint after the first build (the taxiway), the hint of the first tray task and the first offer on a
// working airport — on a desktop (1280 × 720) and a phone in portrait (390 × 844), in English and (LANGS=en,ru) in
// Russian. After every picture it logs the hint's box against the tray's and the build bar's (`overlap:` when they
// cross) and the elements whose text runs out of its box. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-hints.js <out-dir> --limit 300
//   LANGS=en,ru (default en), SHOTS=desktop,portrait (default both)

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  portrait: { w: 390, h: 844, touch: true }
};

// the hint's box against the tray's cards and the build bar (none may be covered on a phone)
const OVERLAP = `(() => {
  const h = document.getElementById('hint');
  if (h.hidden || h.classList.contains('under')) return 'no hint';
  const r = h.getBoundingClientRect(), out = [];
  const hit = (e, name) => { if (!e || e.hidden || !e.offsetParent) return; const q = e.getBoundingClientRect(); if (q.width && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom) out.push(name); };
  document.querySelectorAll('#trayList .task').forEach((e) => hit(e, 'tray'));
  hit(document.getElementById('buildbar'), 'buildbar');
  hit(document.getElementById('notices'), 'notices');
  return (out.length ? 'overlap ' + out.join(',') : 'clear') + ' · ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ' · ' + h.textContent.slice(0, 70);
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log } = api;
  const langs = (process.env.LANGS || 'en').split(',');
  const only = (process.env.SHOTS || 'desktop,portrait').split(',');
  for (const lang of langs) for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    await ev(`Store.clearGame(); setSound(false); Hints.setOn(true); I18N.set('${lang}'); Screens.show('menu'); 1`);
    const p = (n) => lang + '-' + name + '-' + n;
    const snap = async (n) => { await shot(p(n)); log(p(n) + ': ' + await ev(OVERLAP)); };
    const press = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (!r) { log('missing ' + sel); return; }
      if (S.touch) await tap(r[0], r[1]); else await click(r[0], r[1]);
      await sleep(400);
    };

    // the start screen and How to play
    await snap('01-start');
    await press('#helpBtn');
    await snap('02-help');
    await ev(`document.getElementById('helpPanel').scrollTop = 1e4; 1`);
    await sleep(200);
    await snap('03-help-end');
    await press('#helpBack');

    // a new game on an empty map: the first hint, the runway's tool glowing
    await ev(`(() => { NewGame.onStart({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' }); Month.setSpeed(0); return 1; })()`);
    await sleep(2600);
    await snap('04-hint-empty');
    // the first build (the runway through the sim, as the plan places it): the next step, the taxiway
    await ev(`(() => { const s = MinimalAirport.plan()[0]; return Actions.place(s.tool, s.o).ok; })()`);
    await ev(`Hud.clearBanner(); 1`);
    await sleep(1600);
    await snap('05-hint-runway-built');

    // the pause with its Pace and the hints switch
    await ev(`pauseGame(); 1`);
    await sleep(300);
    await snap('06-pause');
    await ev(`resume(); Month.setSpeed(0); 1`);

    // a working airport at mid-day: the first offer's hint, then the first task's
    await ev(`(() => {
      MinimalAirport.build(); Construction.finishAll(); game.money += 150 * MIO;
      Month.skip(); NightReport.hide(); Hud.clearBanner(); Hints.start();
      return 'offer ' + !!game.offer;
    })()`);
    await sleep(2400);
    await snap('07-hint-offer');
    await ev(`(() => {
      if (game.offer) Actions.answerOffer('accept');
      for (let i = 0; i < 3 && !(game.phase === 'day' && game.day.tasks.length); i++) {
        if (i) { Month.skip(); NightReport.hide(); }
        while (game.phase === 'day' && game.clock < 20 * 60 && !game.day.tasks.length) Day.runTo(game.clock + 1);
      }
      Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now()); focusCamera(); Hud.clearBanner();
      return 'tasks ' + game.day.tasks.length;
    })()`);
    await sleep(5500);
    await snap('08-hint-task');
    log(p('errors') + ': ' + await ev(`(window.__errs || []).length`));
  }
};
