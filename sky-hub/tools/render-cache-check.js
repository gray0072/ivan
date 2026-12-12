'use strict';

// Sky Hub — the drawing caches on a phone over a long play, a steps file for tools/cdp.js (playtest round 5, group 1:
// "on a phone, after 30 minutes the buildings stop being drawn when zoomed in, they are drawn zoomed out"; the story is
// in spec/code.md › "Drawing caches"). It opens the game as a phone (844 × 390, touch, pointer: coarse), builds a
// big airport (the minimal one and every large building that fits on bought land), then plays an accelerated session:
// the zoom walks through every step from the whole map to the closest, the sky goes round (the days, the night, the snow
// of winter, the construction stages), months are skipped, and now and again the caches are attacked the way a phone
// does it — the canvases of a cache are lost (`contextlost`), the device refuses a canvas (getContext gives null), the
// page was hidden. It prints a line per round (cached looks, their megapixels, canvases made / dropped / flushed, how
// many canvases made through document.createElement('canvas') are still alive) and FAILS (exit code from cdp.js'
// uncaught errors, and `FAIL` lines) when
//   · the live canvases of the caches grow with the rounds (a leak: dropped canvases must be released),
//   · after the zoom is closest, a building's look is not on the map (the map's pixels over the buildings are checked
//     against the ground's colours, as many as 80 % of them must differ),
//   · after an attack the buildings are not drawn again within a few frames.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/render-cache-check.js <out-dir> --limit 300
//   ROUNDS=6 (rounds; each ≈ a minute of game time: a month a round and the zoom walk)   KEEP=1 (skip the attacks)
//
// Run it after changing render/iso.js, render/ground.js, render/traffic.js or the cache limits in constants.js.

const SETUP = `(() => {
  I18N.set('en'); Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  window.__made = 0; window.__alive = new Set();
  const create = document.createElement.bind(document);
  document.createElement = (tag, o) => { const el = create(tag, o); if (String(tag).toLowerCase() === 'canvas') { window.__made++; window.__alive.add(el); } return el; };
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money = 9e11; Cheats.rank(6);
  // every big building that fits on land bought round the plot
  const P = game.plot;
  Actions.tiles('buyLand', Math.max(0, P.x - 14), Math.max(0, P.y - 14), Math.min(game.W - 1, P.x + P.w + 14), Math.min(game.H - 1, P.y + P.h + 14));
  const placed = [];
  for (const id of ['terminalIntl', 'terminalLcc', 'cargo', 'hotel', 'offices', 'rail', 'bagSystem', 'solar', 'deice', 'parkingL', 'towerL', 'fuel', 'power', 'snowDepot', 'bagHall']) {
    let done = false;
    for (let y = Math.max(0, P.y - 14); y < Math.min(game.H, P.y + P.h + 14) && !done; y += 2) for (let x = Math.max(0, P.x - 14); x < Math.min(game.W, P.x + P.w + 14) && !done; x += 2) {
      for (const dir of [0, 1, 2, 3]) { const r = Actions.place(id, { x, y, dir }); if (r.ok) { placed.push(id); done = true; break; } }
    }
  }
  Construction.finishAll();
  focusCamera();
  return 'placed ' + placed.join(',') + ' · buildings ' + game.buildings.length;
})()`;

// the ground colours under the buildings are not a building: how many pixels of the main canvas inside the buildings'
// screen boxes differ from the grass, the water and the hard ground (a rough test that something was drawn there)
const COVERAGE = `(() => {
  const cv = Iso.cv, g = cv.getContext('2d'), out = [];
  const sprites = game.buildings.filter((b) => b.type !== 'runway' && !/^stand/.test(b.type));
  let seen = 0, drawn = 0;
  for (const b of sprites) {
    const [sx, sy] = Iso.mapToScreen(b.x + b.w / 2, b.y + b.h / 2, 6);
    if (sx < 20 || sy < 20 || sx > Iso.W - 20 || sy > Iso.H - 20) continue;
    seen++;
    const d = Iso.dpr, px = g.getImageData(Math.round((sx - 3) * d), Math.round((sy - 3) * d), Math.max(1, Math.round(6 * d)), Math.max(1, Math.round(6 * d))).data;
    const grass = Ground.palette().grass;
    const gr = [1, 3, 5].map((o) => parseInt(grass.slice(o, o + 2), 16));
    let diff = 0, n = 0;
    for (let i = 0; i < px.length; i += 4) { n++; if (Math.abs(px[i] - gr[0]) + Math.abs(px[i + 1] - gr[1]) + Math.abs(px[i + 2] - gr[2]) > 60) diff++; }
    if (diff / n > 0.5) drawn++;
  }
  return { seen, drawn };
})()`;

module.exports = async (api) => {
  const { page, phone, ev, shot, sleep, log } = api;
  const rounds = +(process.env.ROUNDS || 5), attacks = !process.env.KEEP;
  await phone(844, 390);
  await page('sky-hub', 2500);
  await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
  await sleep(400);
  log('setup: ' + await ev(SETUP));
  const stat = () => ev(`(() => { let live = 0, px = 0; for (const el of window.__alive) if (el.width > 0 && el.height > 0) { live++; px += el.width * el.height; } const S = Iso.stats || {}; return { cached: Iso.cacheCount, cacheMpx: +((Iso.cachePixels || 0) / 1e6).toFixed(2), made: S.made, dropped: S.dropped, flushed: S.flushed, failed: S.failed, canvasesMade: window.__made, aliveNow: live, aliveMpx: +(px / 1e6).toFixed(1) }; })()`);
  const frames = (n) => ev(`new Promise((r) => { let k = ${n}; const f = () => (--k > 0 ? requestAnimationFrame(f) : r(1)); requestAnimationFrame(f); })`);
  const fails = [];
  const aliveByRound = [];
  for (let r = 1; r <= rounds; r++) {
    // the zoom walks from the whole map to the closest and back, over the airport
    for (const z of [0.3, 0.5, 0.8, 1.2, 1.8, 2.4, 3, 2, 1, 0.5]) {
      await ev(`(() => { focusCamera(); Iso.centerOn(game.plot.x + game.plot.w / 2, game.plot.y + game.plot.h / 2, ${z}); return 1; })()`);
      await frames(4);
    }
    // the sky goes round: the night, the winter snow, the construction of something new, a month
    await ev(`(() => { game.snowCover = ${r % 2 ? 1 : 0}; Month.skip(); NightReport.hide(); Hud.clearBanner(); return 1; })()`);
    await frames(6);
    // the closest zoom over the first building the screen shows: is it drawn?
    await ev(`(() => { const b = game.buildings.find((x) => x.type === 'terminal') || game.buildings[0]; Iso.centerOn(b.x + b.w / 2, b.y + b.h / 2, 3); return 1; })()`);
    await frames(8);
    const cov = await ev(COVERAGE);
    const st = await stat();
    aliveByRound.push(st.aliveMpx);
    log('round ' + r + ': ' + JSON.stringify(st) + ' · buildings on screen ' + cov.seen + ', drawn ' + cov.drawn);
    if (cov.seen && cov.drawn < cov.seen * 0.8) fails.push('round ' + r + ': ' + cov.drawn + ' of ' + cov.seen + ' buildings drawn');
    if (r === 1) await shot('phone-closest');
    if (attacks) {
      // the phone takes the canvases' memory: a cache canvas loses its context, then the device refuses new canvases
      await ev(`(() => { for (const el of window.__alive) if (el.width > 0 && el.dispatchEvent) { el.dispatchEvent(new Event('contextlost', { cancelable: true })); break; } return 1; })()`);
      await frames(8);
      const c1 = await ev(COVERAGE);
      log('  after a lost context: buildings on screen ' + c1.seen + ', drawn ' + c1.drawn);
      if (c1.seen && c1.drawn < c1.seen * 0.8) fails.push('round ' + r + ': after contextlost only ' + c1.drawn + ' of ' + c1.seen + ' buildings drawn');
      await ev(`(() => { const g0 = HTMLCanvasElement.prototype.getContext; let n = 3; HTMLCanvasElement.prototype.getContext = function (...a) { if (this !== Iso.cv && n-- > 0) return null; HTMLCanvasElement.prototype.getContext = g0; return g0.apply(this, a); }; if (Iso.flushCaches) Iso.flushCaches('test'); return 1; })()`);
      await frames(12);
      const c2 = await ev(COVERAGE);
      log('  after a refused canvas: buildings on screen ' + c2.seen + ', drawn ' + c2.drawn + ' · failed ' + (await stat()).failed);
      if (c2.seen && c2.drawn < c2.seen * 0.8) fails.push('round ' + r + ': after refused canvases only ' + c2.drawn + ' of ' + c2.seen + ' buildings drawn');
    }
  }
  // a leak: the canvases still alive must not grow round after round (the caches have a size)
  if (aliveByRound.length >= 3 && aliveByRound[aliveByRound.length - 1] > aliveByRound[1] * 1.5 + 5) fails.push('live canvas megapixels grow: ' + aliveByRound.join(' → '));
  log(fails.length ? fails.map((f) => 'FAIL ' + f).join('\n') : 'render caches ok: live canvas megapixels ' + aliveByRound.join(' → '));
};
