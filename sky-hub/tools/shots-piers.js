'use strict';

// Sky Hub — the piers and jet bridges of the terminals turned every way (2026-12-21: "the gallery is drawn over the terminal"), a steps file for
// tools/cdp.js. English, a desktop 1280 × 720. A fresh map, rank 5, the ground under the test flattened: a square of taxiways with a runway, and inside
// it four terminals of one kind and size, one facing each side (dir 0..3), their reserves against the square's sides, every contact stand with a bridge:
//   large (SIZE=2)   a gate of six C stands along a pier; an international one also an F and an E at the heads of the other two gates, C stands at
//                    their roots; a domestic one six C in its second gate too
//   medium (SIZE=1)  C stands along the open first row (an international one an E on its first two rows in the middle)
//   <kind><size>-p<dir>a  the terminal from a little way off      <kind><size>-p<dir>b  close on its piers and bridges
// dir 0 and 3 face away from the camera (the piers behind the hall: the hall hides their roots), 1 and 2 face it (the piers in front, joined to
// the hall's wall). With FLIGHTS=1 an aircraft is put on every stand, turning (the bridges docked), and each terminal is shot again (…-p<dir>f, and …-p<dir>fz its first gate at the closest zoom).
// The log says where each terminal stands and its piers; look at every picture.
//
//   [KIND=intl|dom] [SIZE=2|1] [FLIGHTS=1] node --experimental-websocket tools/cdp.js sky-hub/tools/shots-piers.js <out-dir> --limit 300

const KIND = process.env.KIND || 'intl', SIZE = +(process.env.SIZE || 2), FLIGHTS = !!process.env.FLIGHTS;
const RES = 3;     // RES_ROWS

const START = `(() => {
  I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  game.money += 90000 * MIO; Cheats.rank(5);
  Month.skip(); NightReport.hide(); Hud.clearBanner();
  return game.name + ' rank ' + game.rank;
})()`;

// in the page: a square of taxiways round (cx, cy), 45 tiles a side, a runway south of it joined by a taxiway, the ground flattened and yours
const RING = (cx, cy) => `(() => {
  const X0 = ${cx} - 22, X1 = ${cx} + 22, Y0 = ${cy} - 22, Y1 = ${cy} + 22, out = {};
  for (let y = Y0 - 2; y <= Y1 + 14; y++) for (let x = X0 - 2; x <= X1 + 2; x++) if (inMap(x, y) && game.layer[idx(x, y)] !== L_HIGHWAY) { game.terrain[idx(x, y)] = T_GRASS; game.owned[idx(x, y)] = 1; }
  run.terrainV++; reindex(); Ground.invalidate(X0 - 2, Y0 - 2, X1 + 2, Y1 + 14);
  out.rw = Actions.place('runway1800', { x: ${cx}, y: Y1 + 8, axis: 'x', buy: true }); out.rw = out.rw.ok || out.rw.reason;
  for (const [x0, y0, x1, y1] of [[X0, Y0, X1, Y0], [X0, Y1, X1, Y1], [X0, Y0, X0, Y1], [X1, Y0, X1, Y1], [${cx}, Y1, ${cx}, Y1 + 7]]) {
    const r = Actions.tiles('taxiway', x0, y0, x1, y1, true); out[x0 + ',' + y0] = r && (r.ok !== undefined ? r.ok || r.reason : 1);
  }
  Construction.finishAll(); updateLinks();
  return JSON.stringify(out);
})()`;

// in the page: a terminal (KIND, SIZE) facing `dir` with its plot's top corner at (x, y), its reserve paved, a road behind it, the stands and bridges
const BUILD = (dir, x, y) => `(() => {
  const at = (t, p, d) => { const [u, v] = Terminal.resPoint(t, p + 0.5, d + 0.5); return { x: Math.floor(u), y: Math.floor(v) }; };
  const corner = (t, p0, d0, p1, d1) => { const a = at(t, p0, d0), b = at(t, p1, d1); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) }; };
  const r = Actions.place('${{ dom: 'terminalDom', intl: 'terminalIntl', lcc: 'terminalLcc' }[KIND]}', { x: ${x}, y: ${y}, dir: ${dir}, buy: true });
  if (!r.ok) return 'refused: ' + r.reason;
  const t = r.b;
  Construction.finishAll();
  while (t.size < ${SIZE}) { Actions.expand(t.id); Construction.finishAll(); }
  for (const [x, y] of Terminal.resTiles(t)) if (inMap(x, y) && !run.occ[idx(x, y)] && game.layer[idx(x, y)] !== L_APRON) Actions.tiles('apron', x, y, x, y, true);
  updateLinks();
  const out = [], C = (p, d) => out.push(Actions.place('standC', at(t, p, d)).ok);
  if (${SIZE} === 2) {
    const g = TERMINAL_KINDS[t.kind].gates;
    for (const p of [g[0], g[0] + 1]) for (let d = 0; d < 3; d++) C(p, d);
    if (t.kind === 'intl') {
      out.push(Actions.place('standF', corner(t, g[1], 1, g[1] + 1, 2)).ok); C(g[1], 0); C(g[1] + 1, 0);
      out.push(Actions.place('standE', corner(t, g[2], 1, g[2] + 1, 2)).ok); C(g[2], 0); C(g[2] + 1, 0);
    } else for (const p of [g[1], g[1] + 1]) for (let d = 0; d < 3; d++) C(p, d);
  } else {
    const [a0, a1] = Terminal.edgeSpan(t, ${SIZE}), m = Math.floor((a0 + a1) / 2) - 1;
    for (let p = a0; p < a1; p++) if (t.kind !== 'intl' || p < m || p > m + 1) C(p, 0);
    if (t.kind === 'intl') out.push(Actions.place('standE', corner(t, m, 0, m + 1, 1)).ok);
  }
  Construction.finishAll(); updateLinks();
  for (const s of Stands.list().filter((s) => s.term === t.id)) Actions.upgrade(s.id, 'bridge');
  Construction.finishAll(); updateLinks();
  (window.__T = window.__T || {})[${dir}] = t;
  return JSON.stringify({ dir: t.dir, x: t.x, y: t.y, w: t.w, h: t.h, size: t.size, placed: out.filter(Boolean).length + '/' + out.length,
    stands: Stands.list().filter((s) => s.term === t.id).length, bridges: Stands.list().filter((s) => s.term === t.id && s.bridge).length, piers: Terminal.piers(t) });
})()`;
const FOCUS = (dir, z) => `(() => { const t = window.__T[${dir}]; if (!t) return 0; const [u, v] = Terminal.resPoint(t, Terminal.edgeLen(t) / 2, 0); Iso.centerOn(u, v, ${z}); return 1; })()`;
// on the first gate's pier (the middle of the first row at a medium size), at the closest zoom
const GATE = (dir) => `(() => { const t = window.__T[${dir}]; if (!t) return 0; const g = TERMINAL_KINDS[t.kind].gates[0], a = t.size === 2 ? g + 1 : Terminal.edgeLen(t) / 2; const [u, v] = Terminal.resPoint(t, a, 1); Iso.centerOn(u, v, 3); return 1; })()`;
const CLOSE = `(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); return state; })()`;

module.exports = async (api) => {
  const { page, desktop, ev, shot, sleep, log } = api;
  await desktop(1280, 720);
  await page('sky-hub', 2500);
  log('start: ' + await ev(START));
  await sleep(800);
  await ev(CLOSE);
  const c = await ev(`(() => { const F = game.plot.frame, a = Math.floor(game.plot.pw / 2), b = 37; return [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by]; })()`);
  log('centre: ' + JSON.stringify(c));
  log('ring: ' + await ev(RING(c[0], c[1])));
  // the plots inside the square, each with its reserve between it and the square's side it faces
  const { w, h } = await ev(`TERMINAL_KINDS['${KIND}'].plot`), X0 = c[0] - 22, X1 = c[0] + 22, Y0 = c[1] - 22, Y1 = c[1] + 22;
  const P = [[c[0] - (w >> 1), Y0 + 1 + RES], [X1 - RES - h, c[1] - (w >> 1)], [c[0] - (w >> 1), Y1 - RES - h], [X0 + 1 + RES, c[1] - (w >> 1)]];
  for (let dir = 0; dir < 4; dir++) log('dir ' + dir + ': ' + await ev(BUILD(dir, P[dir][0], P[dir][1])));
  await ev(CLOSE);
  const shots = async (tag) => {
    for (let dir = 0; dir < 4; dir++) {
      if (!await ev(FOCUS(dir, 1.3))) continue;
      if (tag === 'a') { await sleep(900); await shot(KIND + SIZE + '-p' + dir + 'a'); }
      await ev(FOCUS(dir, 2.6));
      await sleep(900);
      await shot(KIND + SIZE + '-p' + dir + (tag === 'a' ? 'b' : tag));
      if (tag !== 'a') { await ev(GATE(dir)); await sleep(900); await shot(KIND + SIZE + '-p' + dir + tag + 'z'); }
    }
  };
  await shots('a');
  if (!FLIGHTS) return;
  // the day begun (no airline flies here: no tower, no road), and an aircraft put on every stand of the test, turning, its bridge docked; the game
  // stays paused, so nothing moves them
  log('aircraft: ' + await ev(`(() => {
    Month.skip(); NightReport.hide();
    if (!game.day) Month.begin();
    game.phase = 'day'; game.clock = Math.max(game.clock || 0, 10 * 60);
    const al = Object.keys(AIRLINES)[0], type = { C: 'a320', E: 'a330', F: 'a388' };
    let n = 0;
    for (const st of Stands.list()) {
      const id = 'test' + st.id;
      game.day.flights.push({ id, al, type: type[st.code], st: 'turn', inBlock: game.clock - 60, offBlock: null, tr: { ready: null }, term: st.term,
        pos: { u: st.u, v: st.v, z: 0, hdg: st.hdg } });
      game.day.stands[st.id] = { occ: id, res: null };
      n++;
    }
    return n + ' at ' + game.clock + ', phase ' + game.phase;
  })()`));
  await ev(CLOSE);
  await shots('f');
};
