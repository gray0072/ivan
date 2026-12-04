'use strict';

// Sky Hub — screenshots of the played day, a steps file for tools/cdp.js: a minimal airport (tools/minimal-airport.js)
// with jet bridges on its stands and a few airlines, at the busiest moment of a day played by a hands bot (planes on
// final, taxiing, on stand with their vehicles and a jet bridge, taking off), the tray with its tasks, choosing a stand
// (the free stands lit), dragging a plane to a stand, the roofless mode with queues, the Queues and Bottlenecks modes,
// the Airlines screen with an offer, the Finance screen after a loan, the terminal's card, a stand's card, the night
// report and the night — on a desktop (1280 × 720), a phone in landscape (844 × 390) and in portrait (390 × 844). It
// also plays a whole day through the page's loop at 4× with the tray answered through its own cards (taps), checks
// the frame time with the flights on screen and prints it. cdp.js prints the page's errors. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-day.js <out-dir> --limit 300
//   SHOTS=desktop (or phone, portrait; several with commas) to take only those; DAYPLAY=0 skips the played day
//
// Setting the state goes through the console (the recipes of spec/code.md); the tray, the stands, the screens and
// their buttons go through the page's own pointer events.

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  phone: { w: 844, h: 390, touch: true },
  portrait: { w: 390, h: 844, touch: true }
};

// the airport: built, opened, airlines accepted, a few more flights, jet bridges; the day saved at dawn
const SETUP = `(() => {
  I18N.set('en'); Store.clearGame(); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build();
  // four more C stands on a wider apron (the minimal airport's frame: a along the plot, b across it)
  const P = game.plot, F = P.frame, mid = Math.floor((P.pw - 42) / 2) + 21;
  const tile = (a, b) => ({ x: F.ox + a * F.ax + b * F.bx, y: F.oy + a * F.ay + b * F.by });
  const sp = (a0, b0, a1, b1) => { const p = tile(a0, b0), q = tile(a1, b1); return { x0: p.x, y0: p.y, x1: q.x, y1: q.y }; };
  game.money += 200 * MIO;
  Actions.place('apron', sp(mid - 4, 5, mid - 2, 6));
  for (const a of [mid - 4, mid - 3, mid - 2, mid + 2]) Actions.place('standC', tile(a, 6));
  Construction.finishAll();
  Month.skip();
  Actions.answerOffer('accept');
  Cheats.rank(3); game.cheated = true; game.money += 300 * MIO;
  for (let i = 0; i < 8 && Object.keys(game.airlines).length < 4; i++) { game.offer = null; Cheats.offer(); if (game.offer && AIRLINES[game.offer.airline].kind !== 'business' && AIRLINES[game.offer.airline].kind !== 'cargo') Actions.answerOffer('accept'); else game.offer = null; }
  for (const id in game.airlines) game.airlines[id].flights = Math.max(game.airlines[id].flights, 6);
  const st = game.buildings.filter((b) => /^stand/.test(b.type));
  Actions.upgrade(st[0].id, 'bridge');
  Actions.upgrade(game.buildings.find((b) => b.type === 'runway').id, 'lights');
  Month.skip(); NightReport.hide();
  window.__hands = (to) => {
    while (game.phase === 'day' && game.clock < to) { Day.runTo(Math.min(to, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); }
    Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now());
  };
  Store.saveGame(game);
  return Object.keys(game.airlines).map((k) => k + ':' + game.airlines[k].flights).join(' ') + ' · flights ' + game.day.flights.length;
})()`;
// the busiest minute of the day: aircraft in the air, taxiing and on a stand at once, vehicles out (a dry run)
const SCAN = `(() => {
  let best = 0, bt = 9 * 60;
  for (let t = DAY_START + 30; t < DAY_END - 60; t += 2) {
    __hands(t);
    const fl = game.day.flights.filter((f) => f.pos);
    const air = fl.filter((f) => f.pos.z > 1).length, taxi = fl.filter((f) => f.pos.z <= 1 && f.st !== 'turn').length, turn = fl.filter((f) => f.st === 'turn').length;
    const sc = Math.min(air, 1) * 3 + Math.min(taxi, 1) * 3 + Math.min(turn, 2) * 2 + Math.min(Vehicles.list().filter((v) => v.pos).length, 4);
    if (sc > best) { best = sc; bt = t; }
  }
  setGame(Store.loadGame()); showGame(); Month.setSpeed(0);
  return bt;
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log, send } = api;
  const only = (process.env.SHOTS || 'desktop,phone,portrait').split(',');
  let first = true;
  for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    log(name + ' setup: ' + await ev(SETUP));
    const T = await ev(SCAN);
    log(name + ' busiest minute ' + await ev(`Calendar.clock(${T})`));
    const p = name + '-';
    const at = async (x, y) => { if (S.touch) await tap(x, y); else await click(x, y); await sleep(250); };
    const press = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.offsetParent === null) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (!r) { log('missing ' + sel); return false; }
      await at(r[0], r[1]);
      return true;
    };
    const zoom = S.touch ? 1.1 : 1.5;
    const centre = `(() => { const T = game.buildings.find((b) => b.type === 'terminal'), R = game.buildings.find((b) => b.type === 'runway'); return [(T.x + T.w / 2) * 0.6 + (R.x + R.w / 2) * 0.4, (T.y + T.h / 2) * 0.6 + (R.y + R.h / 2) * 0.4]; })()`;

    // ---------- the busiest moment ----------
    await ev(`__hands(${T} - 12); 1`);
    // the tray: run on to the moment with the tasks left in it (not done)
    await ev(`Day.runTo(${T}); Flights.updatePos(game.clock); Vehicles.updatePos(game.clock); 1`);
    const [cu, cv] = await ev(centre);
    await ev(`Iso.centerOn(${cu}, ${cv}, ${zoom * 0.55}); 1`);
    await sleep(1200);
    await shot(p + '01-day-overview');
    log(name + ' on the map: ' + await ev(`game.day.flights.filter((f) => f.pos).map((f) => f.no + ' ' + f.st + ' z' + Math.round(f.pos.z)).join(', ') + ' · vehicles ' + Vehicles.list().filter((v) => v.pos).length + ' · tasks ' + game.day.tasks.length`));
    // close up on the stands
    await ev(`(() => { const s = Stands.list(); const u = s.reduce((a, x) => a + x.u, 0) / s.length, v = s.reduce((a, x) => a + x.v, 0) / s.length; Iso.centerOn(u, v, ${S.touch ? 2.2 : 3}); })(); 1`);
    await sleep(1200);
    await shot(p + '02-stands-close');

    // ---------- the tray and choosing a stand ----------
    // on to the next stand task
    const k = await ev(`(() => { for (let i = 0; i < 400 && !game.day.tasks.some((k) => k.kind === 'stand'); i++) { for (const k of game.day.tasks.slice()) if (k.kind !== 'stand') Actions.doTask(k.id); Day.runTo(game.clock + 0.5); } Flights.updatePos(game.clock); Vehicles.updatePos(game.clock); const k = game.day.tasks.find((k) => k.kind === 'stand'); return k ? k.id : null; })()`);
    await ev(`(() => { const s = Stands.list(); const u = s.reduce((a, x) => a + x.u, 0) / s.length, v = s.reduce((a, x) => a + x.v, 0) / s.length; Iso.centerOn(u, v + 1, ${S.touch ? 1.3 : 1.8}); })(); 1`);
    await sleep(600);
    await shot(p + '03-tray');
    if (k) {
      await press(`.task[data-task="${k}"]`);
      await sleep(400);
      await shot(p + '04-choose-stand');
      // drag the plane out of the card onto a free stand (desktop: the mouse; a phone: the touch)
      const target = await ev(`(() => { const f = Flights.get(game.day.tasks.find((k) => k.kind === 'stand').target), st = Stands.ranked(f).filter((s) => Stands.free(s, f)).pop(); return st ? Iso.mapToScreen(st.u, st.v) : null; })()`);
      const from = await ev(`(() => { const e = document.querySelector('.task[data-task="${k}"]'); const b = e.getBoundingClientRect(); return [b.left + 30, b.top + b.height / 2]; })()`);
      if (target && from) {
        const n = 10, path = [];
        for (let i = 1; i <= n; i++) path.push([from[0] + (target[0] - from[0]) * i / n, from[1] + (target[1] - from[1]) * i / n]);
        if (S.touch) {
          await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] });
          for (const [x, y] of path) await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
          await sleep(200);
          await shot(p + '05-drag-to-stand');
          await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from[0], y: from[1] });
          await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: from[0], y: from[1], button: 'left', clickCount: 1 });
          for (const [x, y] of path) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
          await sleep(200);
          await shot(p + '05-drag-to-stand');
          await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: target[0], y: target[1], button: 'left', clickCount: 1 });
        }
        await sleep(300);
        log(name + ' dragged: ' + await ev(`(() => { const f = Flights.get(${JSON.stringify(await ev(`(() => { const t = game.day.tasks.find((k) => k.id === ${k}); return t ? t.target : null; })()`))}); return 'task left: ' + game.day.tasks.some((x) => x.id === ${k}) + ' · ' + document.getElementById('banner').textContent; })()`));
      }
    }

    // ---------- the roofless mode with queues ----------
    await ev(`(() => { const t = Terminal.list()[0], f = game.day.flights.find((f) => f.std > game.clock + 60 && f.booked > 0); if (f) { __hands(f.std - 75); Actions.setOpen(t.id, 'lanes', 0); Actions.setOpen(t.id, 'counters', 1); Day.runTo(f.std - 40); } Flights.updatePos(game.clock); Vehicles.updatePos(game.clock); const T = t; Iso.centerOn(T.x + T.w / 2, T.y + T.h / 2, ${S.touch ? 1.6 : 2.4}); })(); 1`);
    if (S.touch) await press('#roofBtn'); else await api.key('r', 'KeyR');
    await sleep(1200);
    await shot(p + '06-roofless-queues');
    log(name + ' crowd: ' + await ev(`JSON.stringify(Terminal.crowd(Terminal.list()[0]))`));
    // the Queues mode
    await press('#modeBtn');
    await press('#modeMenu [data-mode="queues"]');
    await sleep(600);
    await shot(p + '07-queues-mode');
    await press('#modeBtn');
    await press('#modeMenu [data-mode="bottlenecks"]');
    await ev(`Iso.centerOn(Iso.screenToMap(Iso.W / 2, Iso.H / 2).u, Iso.screenToMap(Iso.W / 2, Iso.H / 2).v, ${S.touch ? 0.6 : 0.9}); 1`);
    await sleep(1500);
    await shot(p + '08-bottlenecks');
    await press('#modeBtn');
    await press('#modeMenu [data-mode="bottlenecks"]');
    if (S.touch) await press('#roofBtn'); else await api.key('r', 'KeyR');

    // ---------- the terminal's card and a stand's card ----------
    const tc = await ev(`(() => { const T = Terminal.list()[0]; Iso.centerOn(T.x + T.w / 2, T.y + T.h / 2 + 2, ${S.touch ? 0.9 : 1.2}); return Iso.mapToScreen(T.x + T.w / 2, T.y + T.h / 2, 12); })()`);
    await at(tc[0], tc[1]);
    await sleep(400);
    await press('#card [data-act="shop:0"]');
    await sleep(300);
    await shot(p + '09-terminal-card');
    await ev(`Cards.close(); 1`);
    // a stand with its plane (a tap there picks the plane: its flight's card; the stand's own card from the console)
    await ev(`(() => { const s = Stands.list().find((s) => game.day.flights.some((f) => f.stand === s.id && f.st === 'turn')) || Stands.list()[0]; Cards.open(s.b); })(); 1`);
    await sleep(400);
    await shot(p + '10-stand-card');
    await ev(`Cards.close(); 1`);

    // ---------- Airlines with an offer, Finance after a loan ----------
    await ev(`game.offer = null; game.offerNext = 0; Cheats.offer(); game.cheated = true; 1`);
    await sleep(300);
    await shot(p + '11-offer-notice');
    await press('#airlinesBtn');
    await sleep(500);
    await shot(p + '12-airlines');
    await press('#airlinesPanel [data-offer="accept"]');
    await sleep(300);
    await shot(p + '13-airlines-accepted');
    await press('#airlinesPanel [data-act="close"]');
    await press('#moneyChip');
    await press('#financePanel [data-loan="take"]');
    await sleep(300);
    await shot(p + '14-finance-loan');
    log(name + ' loan: ' + await ev(`JSON.stringify(Loans.info())`) + ' state ' + await ev(`state`));
    await press('#financePanel [data-act="close"]');

    // ---------- the night report, the night ----------
    await ev(`Month.night(); 1`);
    await sleep(800);
    await shot(p + '15-night-report');
    await ev(`Month.dawn(); NightReport.hide(); __hands(20 * 60 + 30); (() => { const s = Stands.list(); const u = s.reduce((a, x) => a + x.u, 0) / s.length, v = s.reduce((a, x) => a + x.v, 0) / s.length; Iso.centerOn(u, v, ${S.touch ? 1.2 : 1.6}); })(); 1`);
    await sleep(2500);
    await shot(p + '16-evening');

    // ---------- a whole day through the page's loop, the tray answered by taps; the frame time ----------
    if (first && process.env.DAYPLAY !== '0') {
      first = false;
      await ev(`Month.night(); Month.dawn(); NightReport.hide(); Month.setSpeed(4); const [u, v] = ${centre}; Iso.centerOn(u, v, 0.9); 1`);
      const t0 = Date.now();
      let taps = 0, worst = 0;
      while (Date.now() - t0 < 300000) {
        const s = await ev(`[game.phase, game.month, game.clock, game.day ? game.day.tasks.length : 0]`);
        if (s[0] === 'night') break;
        const r = await ev(`(() => { const e = document.querySelector('#trayList .task[data-task]:not([disabled])'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, game.day.tasks.find((k) => k.id === +e.dataset.task).kind]; })()`);
        if (r) {
          await at(r[0], r[1]);
          // a stand: the second tap takes the best one
          if (r[2] === 'stand') { await sleep(100); await at(r[0], r[1]); }
          taps++;
        } else await sleep(300);
        const ft = await ev(`(() => { const v = Object.assign(Placing.view(), MapModes.view()); const t = performance.now(); for (let i = 0; i < 5; i++) MapView.draw(v); return (performance.now() - t) / 5; })()`);
        worst = Math.max(worst, ft);
      }
      log('played day: ' + Math.round((Date.now() - t0) / 1000) + ' s, ' + taps + ' taps, phase ' + await ev(`game.phase`) + ', month ' + await ev(`game.month`) +
        ', tasks done by the player ' + await ev(`game.day ? game.day.st.tasks.player : 'night'`) + ', worst frame ' + worst.toFixed(1) + ' ms (headless, software)');
      await ev(`Month.setSpeed(0); NightReport.hide(); 1`);
      // a dozen flights on the screen at once: the next day's flights put round the apron and the runway (on the
      // ground, taxiing, in the air) for one measured frame each — the sim's own positions come back at the next update
      if (await ev(`game.phase`) === 'night') await ev(`Month.dawn(); NightReport.hide(); 1`);
      const ft = await ev(`(() => {
        __hands(DAY_START + 60);
        const R = game.buildings.find((b) => b.type === 'runway'), s = Stands.list(), fl = game.day.flights.slice(0, 14);
        const u0 = R.x + R.w / 2, v0 = R.y + R.h / 2, keep = fl.map((f) => [f.pos, f.st]);
        fl.forEach((f, i) => {
          const st = s[i % s.length];
          f.pos = i < 5 ? { u: st.u + (i % 2) * 0.3, v: st.v, z: 0, hdg: st.hdg } : i < 9 ? { u: u0 + (i - 7) * 4, v: v0 + 3, z: 0, hdg: 90 * i } : { u: u0 + (i - 11) * 6, v: v0 - 2, z: 40 * (i - 8), hdg: 45 };
          f.st = i < 5 ? 'turn' : i < 9 ? 'taxiOut' : 'climb';
        });
        const [u, v] = ${centre}; Iso.centerOn(u, v, 1.2);
        const view = Object.assign(Placing.view(), MapModes.view());
        let worst = 0, sum = 0;
        for (let i = 0; i < 20; i++) { const t = performance.now(); MapView.draw(view); const d = performance.now() - t; sum += d; worst = Math.max(worst, d); }
        const on = Traffic.flights().length;
        window.__keep = () => { fl.forEach((f, i) => { f.pos = keep[i][0]; f.st = keep[i][1]; }); Flights.updatePos = window.__upd; };
        window.__upd = Flights.updatePos; Flights.updatePos = () => {};
        return [on, sum / 20, worst];
      })()`);
      log('a dozen flights: ' + ft[0] + ' drawn, frame ' + ft[1].toFixed(1) + ' ms mean, ' + ft[2].toFixed(1) + ' ms worst (headless, software)');
      await sleep(800);
      await shot(p + '17-dozen-flights');
      await ev(`__keep(); Flights.updatePos(game.clock); 1`);
    }
  }
};
