'use strict';

// Sky Hub — round 10's fixes (spec/playtest-10.md), a steps file for tools/cdp.js. English, a phone 390 × 844.
// new: a finger scroll over a country's picture moves the panel; the next step starts at its top.
// card: the terminal's and the fire station's cards stand still from their first frame (no drop when the build bar folds); Buy 1 first
// with the bigger step beside it; Demolish without ⋯ More.
// drag: in the Load mode a finger drag that starts on a label pans the map; a tap on it opens the card.
// fire: the fire station with 0 trucks and with 3, with its roof and without.
// The log says each result (FAIL where a rule breaks); look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-round10.js <out-dir> --limit 300
//   PARTS=new,card,drag,fire (default all)

const START = `(() => {
  I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 3000 * MIO; Cheats.rank(2);
  Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer('accept');
  Day.runTo(10 * 60); NightReport.hide(); Hud.clearBanner();
  return game.name + ' rank ' + game.rank;
})()`;
const CLOSE = `(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); Cards.close(); return state; })()`;
const FIRE = `game.buildings.find((b) => b.type === 'fire')`;
const TERM = `game.buildings.find((b) => b.type === 'terminal')`;
const LOOK = (b) => `(() => { const b = ${b}; Iso.centerOn(b.x + b.w / 2, b.y + b.h / 2, ZOOM_MAX); return 1; })()`;

module.exports = async (api) => {
  const { page, phone, ev, shot, tap, sleep, log, send } = api;
  const parts = (process.env.PARTS || 'new,card,drag,fire').split(',');
  const fail = (ok, what) => log((ok ? 'ok   ' : 'FAIL ') + what);
  const touchDrag = async (x, y, dx, dy) => {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 8; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 8, y: y + dy * i / 8 }] }); await sleep(30); }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await phone(390, 844);
  await page('sky-hub', 2500);
  await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
  await sleep(400);

  if (parts.includes('new')) {
    await ev(`(() => { I18N.set('en'); openNewGame(); return 1; })()`);
    await sleep(800);
    log('canvas touch-action: ' + await ev(`getComputedStyle(document.querySelector('canvas[data-land]')).touchAction`) + ' · map: ' + await ev(`getComputedStyle(document.getElementById('map')).touchAction`));
    // a finger drag up over the second country's picture
    const r = await ev(`(() => { const c = document.querySelectorAll('canvas[data-land]')[1].getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; })()`);
    const scroller = `(() => { const p = document.getElementById('newGamePanel'), o = document.getElementById('overlay'); return p.scrollTop + o.scrollTop; })()`;
    const before = await ev(scroller);
    // (real touch events: Input.synthesizeScrollGesture scrolls nothing here, not even over text)
    await touchDrag(Math.round(r[0]), Math.round(r[1]), 0, -250);
    await sleep(600);
    const after = await ev(scroller);
    fail(after > before + 50, 'a finger drag over a country picture scrolls the panel: ' + before + ' → ' + after);
    await shot('n01-scrolled');
    await ev(`(() => { document.querySelector('[data-country="se"]').click(); return 1; })()`);
    await sleep(800);
    fail(await ev(scroller) === 0, 'step 2 starts at the top: ' + await ev(scroller));
    await shot('n02-site-top');
    const r2 = await ev(`(() => { const c = document.querySelectorAll('canvas[data-preview]')[1].getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; })()`);
    await touchDrag(Math.round(r2[0]), Math.round(r2[1]), 0, -250);
    await sleep(600);
    const room = await ev(`(() => { const p = document.getElementById('newGamePanel'); return p.scrollHeight - p.clientHeight; })()`);
    fail(await ev(scroller) >= Math.min(50, room - 1), 'a finger drag over a site map scrolls the panel: ' + await ev(scroller) + ' of ' + room);
    await ev(`document.getElementById('ngBack').click()`);
    await sleep(500);
    fail(await ev(scroller) === 0, 'Back starts the step at the top: ' + await ev(scroller));
  }

  if (parts.includes('card') || parts.includes('drag') || parts.includes('fire')) {
    log('start: ' + await ev(START));
    await sleep(1200); await ev(CLOSE);
  }

  if (parts.includes('card')) {
    // the build bar open, then a card: its place right after the open, and a second later
    const pos = await ev(`(() => { BuildBar.show(); const b = ${TERM}; Cards.open(b);
      const r = document.getElementById('card').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; })()`);
    await sleep(1000);
    const pos2 = await ev(`(() => { const r = document.getElementById('card').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; })()`);
    fail(pos[1] === pos2[1], 'the terminal card stands still: bottom ' + pos[1] + ' → ' + pos2[1]);
    await shot('c01-terminal-card');
    await ev(`document.getElementById('card').scrollTop = 1e6`);
    await sleep(300);
    await shot('c02-terminal-card-end');
    log('desk buttons: ' + await ev(`[...document.querySelectorAll('#card .buyStep')].map((s) => [...s.querySelectorAll('.act')].map((a) => a.querySelector('span').textContent).join(' + ')).join(' | ')`));
    fail(await ev(`[...document.querySelectorAll('#card .buyStep')].every((s) => /Buy 1$/.test(s.querySelector('.act span').textContent))`), 'every buy row starts with Buy 1');
    fail(await ev(`!document.querySelector('#card [data-act="more"]') && !!document.querySelector('#card [data-act="demolish"]')`), 'Demolish without ⋯ More');
    await ev(CLOSE);
    await ev(`(() => { BuildBar.show(); return 1; })()`);
    const f1 = await ev(`(() => { Cards.open(${FIRE}); const r = document.getElementById('card').getBoundingClientRect(); return Math.round(r.bottom); })()`);
    await sleep(800);
    const f2 = await ev(`Math.round(document.getElementById('card').getBoundingClientRect().bottom)`);
    fail(f1 === f2, 'the fire station card stands still: bottom ' + f1 + ' → ' + f2);
    log('fire buttons: ' + await ev(`[...document.querySelectorAll('#card .buyStep .act')].map((a) => a.querySelector('span').textContent).join(' + ')`));
    await shot('c03-fire-card');
    await ev(CLOSE);
  }

  if (parts.includes('drag')) {
    await ev(`(() => { BuildBar.pick(null); MapModes.set('load'); return 1; })()`);
    await ev(LOOK(TERM));
    await sleep(1500);
    const lb = await ev(`(() => { const e = [...document.querySelectorAll('.lBadge')].find((x) => x.style.visibility !== 'hidden'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    if (!lb) fail(false, 'no load label on screen');
    else {
      await shot('d01-load');
      const cam0 = await ev(`[Iso.cam.x, Iso.cam.y].map(Math.round).join(',')`);
      await touchDrag(Math.round(lb[0]), Math.round(lb[1]), -120, 90);
      await sleep(400);
      const cam1 = await ev(`[Iso.cam.x, Iso.cam.y].map(Math.round).join(',')`);
      fail(cam0 !== cam1, 'a finger drag from a load label pans the map: ' + cam0 + ' → ' + cam1);
      fail(await ev(`!Cards.building`), 'the drag opened no card');
      await shot('d02-dragged');
      const lb2 = await ev(`(() => { const e = [...document.querySelectorAll('.lBadge')].find((x) => x.style.visibility !== 'hidden'); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
      await sleep(500);
      await tap(Math.round(lb2[0]), Math.round(lb2[1]));
      await sleep(500);
      fail(await ev(`!!Cards.building`), 'a tap on a load label opens its card: ' + await ev(`Cards.building ? Cards.building.type : 'none'`));
    }
    await ev(CLOSE);
    await ev(`(() => { MapModes.set('load'); return MapModes.mode; })()`);
  }

  if (parts.includes('fire')) {
    await ev(`(() => { if (BuildBar.isOpen) BuildBar.toggle(); const b = ${FIRE}; b.up = b.up || {}; b.up.trucks = 0; return 1; })()`);
    await ev(LOOK(FIRE));
    await sleep(1200);
    await shot('f01-fire-0-roof');
    await ev(`MapModes.toggleRoofless()`); await sleep(1000);
    await shot('f02-fire-0-open');
    await ev(`(() => { ${FIRE}.up.trucks = 3; return 1; })()`); await sleep(1000);
    await shot('f03-fire-3-open');
    await ev(`MapModes.toggleRoofless()`); await sleep(1000);
    await shot('f04-fire-3-roof');
  }
};
