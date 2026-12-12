'use strict';

// Sky Hub — round 5 · group 2's screens, a steps file for tools/cdp.js: the terminal card (the shops summary, a brand's
// money rows, the charge text), the fuel farm's card, the tray's task and the night report's fuel line when the supplier's
// truck fuels the planes (no farm, then a farm with one truck and busy trucks), on a desktop (1280 × 720) and a phone
// (390 × 844), in English. Look at every picture; the log lists the texts that run out of their box.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-money.js <out-dir> --limit 200
//   SHOTS=desktop,portrait (default both)

const SIZES = { desktop: { w: 1280, h: 720, touch: false }, portrait: { w: 390, h: 844, touch: true } };

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, sleep, log } = api;
  const only = (process.env.SHOTS || 'desktop,portrait').split(',');
  for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    await ev(`Store.clearGame(); setSound(false); Hints.setOn(false); I18N.set('en'); Screens.show('menu'); 1`);
    await ev(`(() => { NewGame.onStart({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' }); Month.setSpeed(0); return 1; })()`);
    await sleep(1500);
    // a working airport with some months behind it, so the terminal has flights and shops
    log(await ev(`(() => {
      MinimalAirport.build(); Construction.finishAll(); game.money += 150 * MIO;
      Month.skip(); NightReport.hide(); Hud.clearBanner();
      if (game.offer) Actions.answerOffer('accept');
      for (let i = 0; i < 3; i++) { Month.skip(); if (game.offer) Actions.answerOffer('accept'); NightReport.hide(); }
      while (game.phase === 'day' && game.clock < 14 * 60) Day.runTo(game.clock + 1);
      Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now()); focusCamera(); Hud.clearBanner();
      return 'airport: ' + game.buildings.length + ' buildings, rank ' + game.rank + ', tray ' + game.day.tasks.length;
    })()`));
    await sleep(1500);
    const p = (n) => name + '-' + n;
    const fits = `(() => { const out = []; document.querySelectorAll('#card *, #nightReport *, #tray *').forEach((e) => { if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible') out.push((e.textContent || '').slice(0, 40)); }); return out.join(' | ') || 'fits'; })()`;
    // the tray: the supplier's truck (no farm yet)
    await shot(p('01-tray-no-farm'));
    log(p('tray') + ': ' + await ev(`game.day.tasks.map((t) => Tasks.label(t).text).join(' / ')`));
    // the terminal card
    await ev(`(() => { const b = game.buildings.find((x) => x.type === 'terminal'); Cards.open(b); return 1; })()`);
    await sleep(600);
    await shot(p('02-terminal-card'));
    await ev(`(() => { const c = document.querySelector('#card .cardBody, #card'); const e = [...document.querySelectorAll('#card *')].find((x) => /Raise to|Lower to/.test(x.textContent) && x.children.length === 0); if (e) e.scrollIntoView({ block: 'center' }); return 1; })()`);
    await sleep(300);
    await shot(p('03-terminal-charges'));
    log(p('card fit') + ': ' + await ev(fits));
    await ev(`(() => { const e = [...document.querySelectorAll('#card *')].find((x) => /Shops and caf/.test(x.textContent) && x.children.length === 0); if (e) e.scrollIntoView({ block: 'start' }); return 1; })()`);
    await sleep(300);
    await shot(p('04-terminal-shops'));
    // the picker of the first shop place: what each brand pays the airport
    await ev(`(() => { const e = document.querySelector('#card [data-act="shop:0"]'); if (e) e.click(); return !!e; })()`);
    await sleep(400);
    await ev(`(() => { const e = document.querySelector('#card .brandPick'); if (e) e.scrollIntoView({ block: 'start' }); return !!e; })()`);
    await sleep(300);
    await shot(p('04b-brand-picker'));
    log(p('picker fit') + ': ' + await ev(fits));
    await ev(`Cards.close && Cards.close(); 1`);
    // a day with the supplier's truck, then the night report
    await ev(`(() => { Month.skip(); return game.phase; })()`);
    await sleep(500);
    await shot(p('05-night-no-farm'));
    log(p('night') + ': ' + await ev(fits));
    log(p('fuel line') + ': ' + await ev(`((document.getElementById('nightCard').textContent.match(/⛽[^⛽]*?(?:price|costs)[^.]*\\.[^.]*\\./) || ['none'])[0])`));
    await ev(`(() => { const e = [...document.querySelectorAll('#nightCard *')].find((x) => x.children.length === 0 && /fuel/i.test(x.textContent) && x.textContent.indexOf('⛽') >= 0); if (e) e.scrollIntoView({ block: 'center' }); return !!e; })()`);
    await sleep(300);
    await shot(p('05b-night-fuel-line'));
    // a farm with its one truck (flights keep coming, so the trucks are busy at the peak), its card, a night report
    log(await ev(`(() => {
      NightReport.hide();
      let r = { ok: false };
      for (let y = 4; y < game.H - 4 && !r.ok; y++) for (let x = 4; x < game.W - 4 && !r.ok; x++) {
        const o = { x, y, dir: 0 };
        if (placeCheck('fuel', o).ok) r = Actions.place('fuel', o);
      }
      game.money += 50 * MIO; Construction.finishAll();
      return 'farm ' + r.ok + ', trucks ' + Turnaround.trucks();
    })()`));
    await ev(`(() => { Month.skip(); NightReport.hide(); return 1; })()`);
    await ev(`(() => { Cards.open(game.buildings.find((x) => x.type === 'fuel')); return 1; })()`);
    await sleep(600);
    await shot(p('06-farm-card'));
    log(p('farm card') + ': ' + await ev(fits));
    await ev(`Cards.close && Cards.close(); (() => { Month.skip(); return 1; })()`);
    await sleep(500);
    await shot(p('07-night-farm'));
    log(p('night farm') + ': ' + await ev(fits));
    log(p('fuel line farm') + ': ' + await ev(`((document.getElementById('nightCard').textContent.match(/⛽[^⛽]*?(?:price|costs)[^.]*\\.[^.]*\\./) || ['none'])[0])`));
    await ev(`(() => { const e = [...document.querySelectorAll('#nightCard *')].find((x) => x.children.length === 0 && /fuel/i.test(x.textContent) && x.textContent.indexOf('⛽') >= 0); if (e) e.scrollIntoView({ block: 'center' }); return !!e; })()`);
    await sleep(300);
    await shot(p('07b-night-fuel-line-farm'));
    log(p('errors') + ': ' + await ev(`(window.__errs || []).length`));
  }
};
