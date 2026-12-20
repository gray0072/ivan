'use strict';

// Sky Hub — the apron reserve and the gates of the large terminals (2026-12-20, spec/building.md › Sizes), a steps file for tools/cdp.js. English, a
// desktop 1280 × 720. From the minimal airport (minimal-airport.js: the domestic terminal's plot at b = 8..9, its reserve b = 5..7) at rank 5:
//   r01  a stand in hand at the small terminal: the reserve lit (blue the four middle tiles, amber the rest)
//   r02  the domestic terminal grown to large with no stand: the hall only, no pier, no bridge; the stand tool shows its gates and lanes
//   r03  its two gates full (12 C stands along two piers, some with jet bridges), flights on them
//   r04  an international terminal (10 × 3) to the left, large: a gate of six C, an F and an E at the heads of the other two (with bridges)
//   r05  close: the piers and their bridges at the international terminal
//   r06  a low-cost terminal grown from medium to large: the first row's stands on the lanes moved into the gates, no pier (its people walk)
//   r07  close: apron buses to a remote stand while a flight boards
//   r08  an older save loaded: the card "What changed in your airport", the game paused
// The log says each result (FAIL where it breaks); look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-reserve.js <out-dir> --limit 200

const START = `(() => {
  I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 30000 * MIO; Cheats.rank(5);
  Month.skip(); NightReport.hide(); Hud.clearBanner();
  return game.name + ' rank ' + game.rank;
})()`;
// a local (a, b) of the start plot → [x, y]
const L = `((a, b) => { const F = game.plot.frame; return [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by]; })`;
const MID = `(Math.floor((game.plot.pw - 42) / 2) + 21)`;
// helpers in the page: the reserve's tile (p along, d out) of terminal t, paving and a stand there
const HELP = `(() => {
  window.__at = (t, p, d) => { const [u, v] = Terminal.resPoint(t, p + 0.5, d + 0.5); return { x: Math.floor(u), y: Math.floor(v) }; };
  window.__pave = (t) => { for (const [x, y, p, d] of Terminal.resTiles(t)) if (!run.occ[idx(x, y)] && game.layer[idx(x, y)] !== L_APRON) Actions.tiles('apron', x, y, x, y); };
  window.__corner = (t, p0, d0, p1, d1) => { const a = __at(t, p0, d0), b = __at(t, p1, d1); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) }; };
  window.__grow = (t, to) => { while (t.size < to) { Actions.expand(t.id); Construction.finishAll(); } };
  return 1;
})()`;
const FOCUS = (a, b, z) => `(() => { const p = ${L}(${MID} + ${a}, ${b}); Iso.centerOn(p[0] + 0.5, p[1] + 0.5, ${z}); return 1; })()`;

module.exports = async (api) => {
  const { page, desktop, ev, shot, sleep, log } = api;
  const fail = (ok, what) => log((ok ? 'ok   ' : 'FAIL ') + what);
  await desktop(1280, 720);
  await page('sky-hub', 2500);
  await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
  await sleep(400);
  log('start: ' + await ev(START));
  await ev(HELP);
  await sleep(1000);
  await ev(`(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); return state; })()`);
  await sleep(300);

  // r01: the small terminal's reserve with a stand in hand
  await ev(FOCUS(0, 7, 1.3));
  await ev(`(() => { if (!BuildBar.isOpen) BuildBar.toggle(); BuildBar.pick('standC', true); return 1; })()`);
  await sleep(700);
  await shot('r01-small-reserve');
  await ev(`(() => { BuildBar.pick(null); return 1; })()`);

  // r02: grown to large with no stand: the hall only
  log('large dom: ' + await ev(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal'); window.__T = t;
    for (const b of game.buildings.filter((b) => STAND_TYPES[b.type])) Actions.demolish(b.id);
    __grow(t, 2);
    const at = (a, b) => ${L}(${MID} + a, b);
    Actions.tiles('taxiway', ...at(-4, 4), ...at(5, 4));
    __pave(t); updateLinks();
    return t.size + ' piers ' + Terminal.piers(t).length;
  })()`));
  await ev(FOCUS(0, 7, 1.3));
  await ev(`(() => { BuildBar.pick('standC', true); return 1; })()`);
  await sleep(700);
  await shot('r02-large-empty');
  await ev(`(() => { BuildBar.pick(null); return 1; })()`);

  // r03: two gates full, some bridges, flights
  const r3 = await ev(`(() => {
    const t = window.__T, out = [];
    for (const g of TERMINAL_KINDS.dom.gates) for (const p of [g, g + 1]) for (let d = 0; d < 3; d++) { const r = Actions.place('standC', __at(t, p, d)); out.push(r.ok ? 1 : r.reason); }
    const st = Stands.list().filter((s) => s.term === t.id);
    st.slice(0, 7).forEach((s) => Actions.upgrade(s.id, 'bridge'));
    return JSON.stringify({ placed: out.filter((x) => x === 1).length, refused: out.filter((x) => x !== 1), contact: st.length, piers: Terminal.piers(t) });
  })()`);
  log('dom gates: ' + r3);
  fail(/"placed":12/.test(r3) && /"contact":12/.test(r3), 'twelve C stands in the two gates, every one contact');
  await ev(`(() => { for (let k = 0; k < 6; k++) { game.offer = null; Cheats.offer(); Actions.answerOffer('accept'); } Month.skip(); NightReport.hide(); Day.runTo(6 * 60); if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); return 1; })()`);
  // on until three aircraft stand at the gates
  let onGates = 0;
  for (let k = 0; k < 60 && onGates < 3; k++) onGates = await ev(`(() => { Day.runTo(game.clock + 5); return game.day.flights.filter((f) => f.term === window.__T.id && f.inBlock && !f.offBlock).length; })()`);
  log('on the gates: ' + onGates + ' aircraft at ' + await ev('game.clock'));
  await ev(FOCUS(0, 7, 1.5));
  await sleep(800);
  await shot('r03-dom-gates');
  await ev(FOCUS(0, 6, 3));
  await sleep(800);
  await shot('r03b-dom-close');

  // r04: an international terminal to the left, large, mixed gates
  const r4 = await ev(`(() => {
    const at = (a, b) => ${L}(${MID} + a, b), F = Facing.plotFace();
    const p = at(-15, 8), q = at(-6, 10);
    const r = Actions.place('terminalIntl', { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), dir: F, buy: true });
    if (!r.ok) return 'refused: ' + r.reason;
    const t = r.b; window.__I = t;
    Actions.tiles('road', ...at(-15, 11), ...at(-4, 11));
    Construction.finishAll(); __grow(t, 2);
    Actions.tiles('taxiway', ...at(-16, 4), ...at(-5, 4));
    __pave(t); updateLinks();
    const out = [];
    for (const p of [1, 2]) for (let d = 0; d < 3; d++) out.push(Actions.place('standC', __at(t, p, d)).ok);
    out.push(Actions.place('standF', __corner(t, 4, 1, 5, 2)).ok, Actions.place('standC', __at(t, 4, 0)).ok, Actions.place('standC', __at(t, 5, 0)).ok);
    out.push(Actions.place('standE', __corner(t, 7, 1, 8, 2)).ok, Actions.place('standC', __at(t, 7, 0)).ok, Actions.place('standC', __at(t, 8, 0)).ok);
    for (const s of Stands.list().filter((s) => s.term === t.id)) Actions.upgrade(s.id, 'bridge');
    updateLinks();
    return JSON.stringify({ ok: out.every(Boolean), out, contact: Stands.list().filter((s) => s.term === t.id).length, bridges: Stands.list().filter((s) => s.term === t.id && s.bridge).length, piers: Terminal.piers(t), warn: buildingWarnings(t) });
  })()`);
  log('intl gates: ' + r4);
  fail(/"ok":true/.test(r4) && /"contact":12/.test(r4), 'the international terminal: 6 C, an F and an E at the heads with 4 C at their roots');
  await ev(`(() => { for (let k = 0; k < 6; k++) { game.offer = null; Cheats.offer(); Actions.answerOffer('accept'); } return 1; })()`);
  await ev(FOCUS(-10, 7, 1.2));
  await sleep(800);
  await shot('r04-intl-gates');
  await ev(FOCUS(-10, 6, 2.6));
  await sleep(800);
  await shot('r05-intl-close');

  // r06: a low-cost terminal grown from medium to large: the stands on the lanes moved
  const r6 = await ev(`(() => {
    const at = (a, b) => ${L}(${MID} + a, b), F = Facing.plotFace();
    const p = at(9, 8), q = at(16, 9);
    const r = Actions.place('terminalLcc', { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), dir: F, buy: true });
    if (!r.ok) return 'refused: ' + r.reason;
    const t = r.b; window.__C = t;
    Actions.tiles('road', ...at(9, 10), ...at(16, 10));
    Construction.finishAll(); __grow(t, 1);
    Actions.tiles('taxiway', ...at(6, 4), ...at(17, 4));
    __pave(t); updateLinks();
    for (let p = 0; p < 8; p++) Actions.place('standC', __at(t, p, 0));
    const lanes = () => game.buildings.filter((b) => STAND_TYPES[b.type] && (() => { const r = Terminal.resAt(t, b.x, b.y); return r && Terminal.lane(t, r.pos); })()).length;
    const before = lanes();
    __grow(t, 2);
    return JSON.stringify({ before, after: lanes(), contact: Stands.list().filter((s) => s.term === t.id).length, piers: Terminal.piers(t).length });
  })()`);
  log('lcc grown: ' + r6);
  fail(/"before":4,"after":0,"contact":8,"piers":0/.test(r6), 'the low-cost terminal grown: four stands off the lanes, eight contact, no pier');
  await ev(FOCUS(12, 7, 1.5));
  await sleep(800);
  await shot('r06-lcc-grown');

  // r07: apron buses to a remote stand: a fresh airport whose only stands are remote, left of the reserve
  const r7 = await ev(`(() => {
    Store.clearGame();
    newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
    preview = false; showGame(); startPlaying(); Month.setSpeed(0);
    MinimalAirport.build(); Construction.finishAll(); game.money += 3000 * MIO; Cheats.rank(2);
    const at = (a, b) => ${L}(${MID} + a, b);
    for (const b of game.buildings.filter((b) => STAND_TYPES[b.type])) Actions.demolish(b.id);
    Actions.tiles('taxiway', ...at(-8, 4), ...at(0, 4));
    Actions.tiles('apron', ...at(-8, 5), ...at(-5, 6));
    const p = [Actions.place('standC', { x: at(-8, 5)[0], y: at(-8, 5)[1] }).ok, Actions.place('standC', { x: at(-6, 5)[0], y: at(-6, 5)[1] }).ok];
    updateLinks();
    Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer('accept'); Month.skip(); NightReport.hide(); Hud.clearBanner();
    Day.runTo(6 * 60);
    return JSON.stringify({ p, remote: Stands.list().filter((s) => !s.contact).length, flights: game.day ? game.day.flights.length : -1 });
  })()`);
  log('remote: ' + r7);
  await ev(`(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); return 1; })()`);
  // run on until a bus is on the apron
  let buses = 0;
  for (let k = 0; k < 80 && !buses; k++) buses = await ev(`(() => { Day.runTo(game.clock + 5); Vehicles.updatePos(game.clock); return Vehicles.list().filter((v) => v.type === 'paxBus' && v.pos).length; })()`);
  const bp = await ev(`(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); const v = Vehicles.list().find((v) => v.type === 'paxBus' && v.pos); if (!v) return null; Iso.centerOn(v.pos.u, v.pos.v, 2.4); return [+v.pos.u.toFixed(1), +v.pos.v.toFixed(1), Vehicles.list().filter((x) => x.type === 'paxBus').length, game.clock]; })()`);
  log('buses: ' + JSON.stringify(bp));
  fail(buses > 0, 'an apron bus is on its way to a remote stand');
  await sleep(800);
  await shot('r07-buses');
  await ev(`(() => { Month.setSpeed(1); return 1; })()`);
  await sleep(1500);
  await ev(`(() => { Month.setSpeed(0); return 1; })()`);
  await shot('r07b-buses');

  // r08: an older save: the plot a row deeper, the stands on the row outside it, a bus stop on today's reserve
  const r8 = await ev(`(() => {
    Store.clearGame();
    newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
    MinimalAirport.build(); Construction.finishAll();
    const t = game.buildings.find((b) => b.type === 'terminal'), out = SIDE_STEP[t.dir];
    for (const b of game.buildings.filter((b) => STAND_TYPES[b.type])) { b.x += out[0]; b.y += out[1]; game.layer[idx(b.x, b.y)] = L_APRON; }
    if (t.dir === 0) { t.y -= 1; t.h += 1; } else if (t.dir === 2) t.h += 1; else if (t.dir === 3) { t.x -= 1; t.w += 1; } else t.w += 1;
    const [fx, fy] = Terminal.resPoint(t, 6.5, 1.5);
    game.buildings.push({ id: game.nextId++, type: 'busStop', x: Math.floor(fx), y: Math.floor(fy), w: 1, h: 1, dir: 0, value: 7 * MIO, build: null });
    delete game.resRule; reindex();
    Store.saveGame(game);
    preview = true; state = 'menu';
    continueGame();
    return JSON.stringify(game.resReport);
  })()`);
  log('old save: ' + r8);
  await sleep(1500);
  const shown = await ev(`Screens.current + ' speed ' + run.speed`);
  log('shown: ' + shown);
  fail(/^changes speed 0$/.test(shown), 'the card "What changed" is open and the game paused');
  await shot('r08-old-save');
};
