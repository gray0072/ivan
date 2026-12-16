'use strict';

// Sky Hub — round 9's screens (spec/playtest-9.md), a steps file for tools/cdp.js. Group 3, the newcomer: (a) a new game, the terminal in hand
// over the map (its ghost and tip) and over the build bar (no ghost, no tip: item 23); the terminal set down, a stand in hand next to it — the calm
// "Works once the next steps…" line instead of yellow warnings (24); the runway in hand with the colours' legend (29) and the runway's panel ("Needed
// to open the airport", 25); the fire station being built: its card (26); "No more hints" asks first (28); the meters show "–" before the first
// flight (37). (b) the minimal airport working: the Services screen's callout and open row (33), Money's charges (33), the night report's money (34).
// Desktop 1280 × 720, English. Look at every picture; the log says where the tip is and what it holds.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-round9.js <out-dir> --limit 300
//   PARTS=a,b (default both)

const NEW = `(() => {
  I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(true);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  return game.name;
})()`;
const TIP = `(() => { const t = document.getElementById('tip'); return t.style.display + ' · ' + t.textContent.slice(0, 600); })()`;

module.exports = async (api) => {
  const { page, desktop, ev, shot, sleep, log, send } = api;
  const parts = (process.env.PARTS || 'a,b').split(',');
  const move = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(350); };
  await desktop(1280, 720);
  await page('sky-hub', 2500);
  await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
  await sleep(400);

  if (parts.includes('a')) {
    log('new: ' + await ev(NEW));
    await sleep(1500);
    await shot('a01-start');
    // the terminal in hand: over the map, then over the build bar
    await ev(`(() => { BuildBar.show(); BuildBar.pick('terminalDom', true); return BuildBar.tool; })()`);
    const c = JSON.parse(await ev(`(() => { const P = game.plot, p = Iso.mapToScreen(P.x + P.w / 2, P.y + P.h / 2, 0); return JSON.stringify(p); })()`));
    await move(c[0], c[1]);
    log('tip over the map: ' + await ev(TIP));
    await shot('a02-terminal-over-map');
    const bb = JSON.parse(await ev(`(() => { const r = document.getElementById('buildbar').getBoundingClientRect(); return JSON.stringify([r.left + 60, r.top + 20]); })()`));
    await move(bb[0], bb[1]);
    log('tip over the build bar (23: hidden): ' + await ev(TIP));
    await shot('a03-terminal-over-bar');
    // set it down where the ghost was, then a stand in hand beside it
    await move(c[0], c[1]);
    log('placed: ' + await ev(`(() => { const v = Placing.view(); const g = v && v.ghost; if (!g) return 'no ghost'; const r = Actions.place('terminalDom', g.o); BuildBar.pick(null); return JSON.stringify({ ok: r.ok, lacks: r.lacks }); })()`));
    await ev(`(() => { BuildBar.pick('standC', true); return 1; })()`);
    const t = JSON.parse(await ev(`(() => { const t = game.buildings.find((b) => b.type === 'terminal'); const s = SIDE_STEP[t.dir]; const p = Iso.mapToScreen(t.x + t.w / 2 + s[0] * 3, t.y + t.h / 2 + s[1] * 3, 0); return JSON.stringify(p); })()`));
    await move(t[0], t[1]);
    log('stand tip (24: no yellow "Not connected"): ' + await ev(TIP));
    await shot('a04-stand-beside');
    // the runway in hand: the legend (29) and its panel (25)
    await ev(`(() => { BuildBar.pick('runway1800', true); return 1; })()`);
    await move(c[0] + 200, c[1] - 120);
    log('runway tip (29): ' + await ev(TIP));
    log('runway panel (25): ' + await ev(`(() => { const e = document.querySelector('.biPays'); return e ? e.textContent : 'none'; })()`));
    await shot('a05-runway');
    // the fire station being built: its card (26)
    log('fire build: ' + await ev(`(() => { BuildBar.pick(null); Store.clearGame(); newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' }); preview = false; showGame(); startPlaying(); Month.setSpeed(0); const r = MinimalAirport.build(); return JSON.stringify(r.failed); })()`));
    log('fire card (26): ' + await ev(`(() => { const f = game.buildings.find((b) => b.type === 'fire'); if (!f) return 'no fire'; Cards.open(f); const c = document.getElementById('card'); return c ? c.textContent.replace(/\\s+/g, ' ').slice(0, 400) : 'no card'; })()`));
    await shot('a06-fire-card');
    await ev(`(() => { Cards.close(); return 1; })()`);
    log('meters before the first flight (37): ' + await ev(`(() => document.getElementById('mAir').textContent + ' ' + document.getElementById('mSafe').textContent)()`));
    // "No more hints" asks first (28)
    log('hint: ' + await ev(`(() => { const b = document.querySelector('#hint [data-hact="off"]'); if (!b) return 'no hint button'; b.click(); return document.getElementById('hint').textContent; })()`));
    await sleep(300);
    await shot('a07-hints-off-asks');
    log('still on: ' + await ev(`(() => String(Hints.on))()`));
  }

  if (parts.includes('b')) {
    log('new b: ' + await ev(NEW));
    await sleep(800);
    await ev(`(() => { MinimalAirport.build(); Construction.finishAll(); game.money += 3000 * MIO; Cheats.rank(2); Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer('accept');
      Day.runTo(12 * 60); NightReport.hide(); Hud.clearBanner(); return game.rank; })()`);
    await sleep(800);
    await ev(`(() => { openScreen('services'); return 1; })()`);
    await sleep(600);
    await shot('b01-services');
    await ev(`(() => { closeScreen(); openScreen('finance'); return 1; })()`);
    await sleep(600);
    await shot('b02-money');
    await ev(`(() => { closeScreen(); Month.skip(); return 1; })()`);
    await sleep(1200);
    await shot('b03-night');
    log('night: ' + await ev(`(() => { const n = document.getElementById('nightCard'); return n.hidden ? 'hidden' : n.textContent.replace(/\\s+/g, ' ').slice(0, 500); })()`));
  }
};
