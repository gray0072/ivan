'use strict';

// Sky Hub — the road tunnel (spec/building.md › Placement rules), a steps file for tools/cdp.js. English, a desktop 1280 × 720.
// The minimal airport's access road (minimal-airport.js: along b = 10 past the terminal, down to the highway at a = mid + 6) goes
// on to a = mid + 10 and down there instead, and a taxiway at a = mid + 8 cuts it; a tunnel takes the road under the taxiway, and
// the cars go in at one end and out at the other. Shots: t01 the Roads tab with the tunnel's picture, t02 the ghost under the
// pointer on the taxiway (across it by itself), t03 a drag from end to end, t04 the tunnel built with the taxiway over it and the
// cars, t05 its card (Longer / Shorter / Move), t06 after Longer (at the end on the straight road: both roads stay joined), t07–t09
// close up after Shorter, a car going in or out now and then. The log says each result (FAIL where it breaks); look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-tunnel.js <out-dir> --limit 200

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
// a local (a, b) of the start plot → [x, y]
const L = `((a, b) => { const F = game.plot.frame; return [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by]; })`;
const MID = `(Math.floor((game.plot.pw - 42) / 2) + 21)`;
const SCREEN = (a, b) => `(() => { const p = ${L}(${MID} + ${a}, ${b}); const s = Iso.mapToScreen(p[0] + 0.5, p[1] + 0.5, 0); return [Math.round(s[0]), Math.round(s[1])]; })()`;

module.exports = async (api) => {
  const { page, desktop, ev, shot, sleep, log } = api;
  const fail = (ok, what) => log((ok ? 'ok   ' : 'FAIL ') + what);
  await desktop(1280, 720);
  await page('sky-hub', 2500);
  await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
  await sleep(400);
  log('start: ' + await ev(START));
  await sleep(1000);
  await ev(`(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); return state; })()`);     // (the rank's card)
  await sleep(300);
  // the road goes on along b = 10 to a = mid + 10 and down to the highway there; its old way down at a = mid + 6 is taken up; a taxiway
  // at a = mid + 8 (b = 8 … 12) cuts it: its road tile there is taken up first
  log('cut: ' + await ev(`(() => {
    const at = (a, b) => ${L}(${MID} + a, b), bull = (a, b) => { const r = at(a, b); return Actions.tiles('bulldoze', r[0], r[1], r[0], r[1]).ok; };
    Actions.tiles('road', ...at(7, 10), ...at(10, 10)); Actions.tiles('road', ...at(10, 11), ...at(10, 12));
    bull(6, 11); bull(6, 12); bull(8, 10);
    const t = Actions.tiles('taxiway', ...at(8, 8), ...at(8, 12));
    updateLinks();
    const T = game.buildings.find((b) => b.type === 'terminal');
    window.__T = T;
    const p = at(8, 10); Iso.centerOn(p[0] + 0.5, p[1] + 0.5, 1.6);
    return t.count + ' taxiway tiles · terminal: ' + (buildingWarnings(T).join(', ') || 'linked');
  })()`));
  fail(/does not reach the highway/.test(await ev(`buildingWarnings(window.__T).join(', ')`)), 'the cut road leaves the terminal without the highway');
  await ev(`(() => { if (!BuildBar.isOpen) BuildBar.toggle(); BuildBar.pick('tunnel', true); return 1; })()`);
  await sleep(600);
  await shot('t01-tool');
  // the ghost on the taxiway tile: one tile under the ground, across the taxiway by itself
  const c = await ev(SCREEN(8, 10));
  await ev(`Placing.onHover(${c[0]}, ${c[1]}); 1`);
  await sleep(500);
  const g = await ev(`(() => { const v = Placing.view(); return v.ghost ? [v.ghost.check.ok, v.ghost.fp.axis, v.ghost.fp.len, v.ghost.check.reason] : null; })()`);
  log('ghost: ' + JSON.stringify(g));
  fail(g && g[0] && g[2] === 1, 'the ghost on the taxiway stands, one tile long');
  await shot('t02-ghost');
  // a drag from a = mid + 7 to mid + 9: one tile under the ground, the taxiway's
  const a0 = await ev(SCREEN(7, 10)), a1 = await ev(SCREEN(9, 10));
  await ev(`Placing.onDragStart(${a0[0]}, ${a0[1]}, false); Placing.onDragMove(${a1[0]}, ${a1[1]}); 1`);
  await sleep(500);
  const d = await ev(`(() => { const v = Placing.view(); return v.ghost ? [v.ghost.check.ok, v.ghost.fp.len, v.ghost.check.reason, v.ghost.check.cost] : null; })()`);
  log('drag: ' + JSON.stringify(d));
  fail(d && d[0] && d[1] === 1, 'the drag from end to end is one tile under the ground');
  await shot('t03-drag');
  await ev(`Placing.onDragEnd(); 1`);
  await sleep(300);
  const built = await ev(`(() => { const b = game.buildings.find((o) => o.type === 'tunnel'); updateLinks(); return b ? [b.len, buildingWarnings(window.__T).join(', ') || 'linked', buildingWarnings(b).join(', ') || 'roads at both ends'] : null; })()`);
  log('built: ' + JSON.stringify(built));
  fail(built && built[1] === 'linked', 'the terminal reaches the highway through the tunnel');
  await ev(`(() => { BuildBar.pick(null); Placing.onHover(null, null); Hud.clearBanner(); Month.setSpeed(1); return 1; })()`);
  await sleep(2500);
  await ev(`Month.setSpeed(0); 1`);
  await shot('t04-built');
  await ev(`(() => { Cards.open(game.buildings.find((o) => o.type === 'tunnel')); return 1; })()`);
  await sleep(500);
  await shot('t05-card');
  const longer = await ev(`(() => { const b = game.buildings.find((o) => o.type === 'tunnel'); const r = Actions.resizeTunnel(b.id, 1); Cards.refresh(); return [r.ok, b.len, r.reason, buildingWarnings(b).join(', ')]; })()`);
  log('longer: ' + JSON.stringify(longer));
  fail(longer[0] && longer[1] === 2 && !longer[3], 'Longer makes it 2 tiles, both roads still joined');
  await sleep(400);
  await shot('t06-longer');
  const shorter = await ev(`(() => { Cards.close(); const b = game.buildings.find((o) => o.type === 'tunnel'); const r = Actions.resizeTunnel(b.id, -1); Hud.clearBanner();
    const p = ${L}(${MID} + 8, 10); Iso.centerOn(p[0] + 0.5, p[1] + 0.5, ZOOM_MAX); Day.runTo(16 * 60); Month.setSpeed(1); return [r.ok, b.len, r.reason, buildingWarnings(b).join(', ')]; })()`);
  log('shorter: ' + JSON.stringify(shorter));
  fail(shorter[0] && shorter[1] === 1 && !shorter[3], 'Shorter makes it one tile again, both roads still joined');
  for (const n of [7, 8, 9]) { await sleep(1500); await shot('t0' + n + '-close'); }
};
