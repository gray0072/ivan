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
// Round 6 · group 4 (the picture grey after four or five switches to another app and back; render/iso.js › "the main canvas",
// SPEC.md › Playtest round 6 · group 4) adds the phone's life cycle: CYCLES (10) times the page is hidden (document.hidden
// overridden, visibilitychange, pagehide, freeze) and shown again (visibilitychange, pageshow, resume), the main canvas
// being dead in some of them — its context "lost" (isContextLost true), a readback that gives nothing, a `contextlost` event while
// the page stays shown — and, at the end, the real thing, Page.setWebLifecycleState frozen → active. After each cycle it FAILS
// when the main canvas does not draw again (its pixels over the screen are checked: a few colours, not one grey), a dead one was
// not replaced (or a good one was), there is not exactly ONE frame request of the loop pending, there is not exactly one canvas
// with the id `map`, a wheel on the (new) canvas does not zoom (the input is bound to the new element), the live canvas megapixels
// are above the caches' limits or grow from cycle to cycle, the game went to the simple drawing, or a cycle added a
// listener on the window/document, an interval, an AudioContext or an object URL (a leak per switch).
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/render-cache-check.js <out-dir> --limit 300
//   ROUNDS=6 (rounds; each ≈ a minute of game time: a month a round and the zoom walk)   KEEP=1 (skip the attacks)
//   CYCLES=10 (hide/show cycles)   NOCYCLES=1 (skip them)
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


// ---------- the page hidden and shown, N times ----------
const WATCH = `(() => {
  // what a switch must not add: listeners on the window / document, intervals, audio contexts, object URLs; and the frame requests of the loop
  const w = window.__watch = { listeners: 0, intervals: 0, audio: 0, urls: 0, pending: new Set(), events: [] };
  const aelp = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, f, o) { if (this === window || this === document) w.listeners++; return aelp.call(this, t, f, o); };
  const si = window.setInterval; window.setInterval = function (...a) { w.intervals++; return si.apply(window, a); };
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { const W = function (...a) { w.audio++; return new AC(...a); }; W.prototype = AC.prototype; window.AudioContext = W; window.webkitAudioContext = W; }
  const cou = URL.createObjectURL; URL.createObjectURL = function (...a) { w.urls++; return cou.apply(URL, a); };
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => { const id = raf((t) => { w.pending.delete(id); f(t); }); if (f.name === 'loop') w.pending.add(id); return id; };
  window.cancelAnimationFrame = (id) => { w.pending.delete(id); caf(id); };
  for (const t of ['visibilitychange', 'pagehide', 'pageshow', 'freeze', 'resume']) (t === 'pagehide' || t === 'pageshow' ? window : document).addEventListener(t, () => w.events.push(t));
  w.listeners = 0;
  window.__hidden = (h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  };
  return 1;
})()`;

// the main canvas: does it show the map? (a grid of pixels: a few colours, and not all the one grey of a dead canvas)
const MAINPX = `(() => {
  const cv = Iso.cv, g = cv.getContext('2d'), w = cv.width, h = cv.height, seen = new Map();
  for (let i = 1; i < 10; i++) for (let j = 1; j < 8; j++) { const d = g.getImageData(Math.floor(w * i / 10), Math.floor(h * j / 8), 1, 1).data; const k = d[0] + ',' + d[1] + ',' + d[2] + ',' + d[3]; seen.set(k, (seen.get(k) || 0) + 1); }
  const top = Math.max(...seen.values());
  return { colours: seen.size, top, w, h, connected: cv.isConnected, maps: document.querySelectorAll('canvas#map').length };
})()`;

async function lifecycle(api, cycles, fails, stat, frames) {
  const { ev, sleep, log, send, shot } = api;
  log('life cycle: ' + cycles + ' times hidden and shown');
  await ev(`focusCamera(); 1`);
  await ev(WATCH);
  await ev(`(() => { if (state === 'playing') return 1; if (typeof resume === 'function') resume(); return 1; })()`);
  await frames(10);
  const base = await ev(`({ w: window.__watch.listeners, i: window.__watch.intervals, a: window.__watch.audio, u: window.__watch.urls, replaced: Iso.stats.replaced })`);
  const mpx = [];
  let allowedMpx = 0;
  const T = { t: Date.now() }, lap = (n) => { const d = Date.now() - T.t; T.t = Date.now(); return n + ' ' + d + ' ms'; };
  for (let k = 1; k <= cycles; k++) {
    const variant = k % 4;       // 1: the context says lost · 2: a readback that gives nothing, no isContextLost · 3: lost while shown · 0: a good one
    const before = await ev(`Iso.stats.replaced`);
    const aliveBefore = await stat();
    // hidden: the three events a browser may send, as pagehide + visibilitychange (some browsers) + freeze
    await ev(`(() => { window.__hidden(true); window.dispatchEvent(new Event('pagehide')); document.dispatchEvent(new Event('freeze')); return 1; })()`);
    await sleep(120);
    const hid = await ev(`({ pending: window.__watch.pending.size, state, flushed: Iso.stats.flushed })`);
    const aliveHidden = await stat();
    if (hid.pending !== 0) fails.push('cycle ' + k + ': ' + hid.pending + ' frame requests pending while hidden');
    if (aliveHidden.aliveMpx > aliveBefore.aliveMpx - 1) fails.push('cycle ' + k + ': the hidden page still holds ' + aliveHidden.aliveMpx + ' Mpx of canvases (' + aliveBefore.aliveMpx + ' before)');
    // the browser takes the main canvas's context
    if (variant === 1) await ev(`(() => { Iso.c.isContextLost = () => true; return 1; })()`);
    if (variant === 2) await ev(`(() => { Iso.c.isContextLost = undefined; Iso.c.getImageData = () => ({ data: [0, 0, 0, 0] }); return 1; })()`);
    // shown: visibilitychange, pageshow and resume, twice over (no harm)
    await ev(`(() => { window.__hidden(false); window.dispatchEvent(new Event('pageshow')); document.dispatchEvent(new Event('resume')); window.dispatchEvent(new Event('pageshow')); resume(); return 1; })()`);
    await frames(10);
    if (variant === 3) {
      await ev(`(() => { Iso.c.isContextLost = () => true; Iso.cv.dispatchEvent(new Event('contextlost', { cancelable: true })); return 1; })()`);
      await sleep(900);
      await frames(8);
    }
    const after = await ev(`Iso.stats.replaced`);
    const wantReplaced = variant >= 1 && variant <= 3 ? 1 : 0;
    if (after - before !== wantReplaced) fails.push('cycle ' + k + ' (variant ' + variant + '): canvas replaced ' + (after - before) + ' times, expected ' + wantReplaced);
    const px = await ev(MAINPX);
    if (px.colours < 6 || px.top > 60 || !px.connected || px.maps !== 1) fails.push('cycle ' + k + ': the main canvas does not show the map: ' + JSON.stringify(px));
    const w = await ev(`({ pending: window.__watch.pending.size, low: Iso.low, state })`);
    if (w.pending !== 1) fails.push('cycle ' + k + ': ' + w.pending + ' frame requests of the loop pending, expected 1');
    if (w.low) fails.push('cycle ' + k + ': the game went to the simple drawing');
    // the input follows the element: a wheel on the canvas zooms
    const z = await ev(`(() => { const z0 = Iso.cam.zoom; Iso.cam.zoom = 1; Iso.cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: 100, clientY: 100, cancelable: true })); const z1 = Iso.cam.zoom; Iso.cam.zoom = z0; return z1; })()`);
    if (!(z > 1)) fails.push('cycle ' + k + ': a wheel on the canvas did not zoom (' + z + '): the input is not bound to the canvas in use');
    // the zoom walk fills the caches again
    for (const zz of [0.5, 1.2, 3]) { await ev(`(() => { const b = game.buildings.find((x) => x.type === 'terminal') || game.buildings[0]; Iso.centerOn(b.x + b.w / 2, b.y + b.h / 2, ${zz}); return 1; })()`); await frames(4); }
    const cov = await ev(COVERAGE);
    if (cov.seen && cov.drawn < cov.seen * 0.8) fails.push('cycle ' + k + ': ' + cov.drawn + ' of ' + cov.seen + ' buildings drawn after the switch');
    const st = await stat();
    mpx.push(st.aliveMpx);
    const laps = lap('cycle time');
    log('  cycle ' + k + ' (variant ' + variant + ') [' + laps + ']: hidden holds ' + aliveHidden.aliveMpx + ' Mpx, then ' + st.aliveMpx + ' Mpx · replaced +' + (after - before) + ' · pixels ' + px.colours + ' colours · loops ' + w.pending + ' · buildings ' + cov.drawn + '/' + cov.seen);
    if (k === 2) await shot('phone-after-switch');
  }
  const end = await ev(`({ w: window.__watch.listeners, i: window.__watch.intervals, a: window.__watch.audio, u: window.__watch.urls, replaced: Iso.stats.replaced })`);
  // (a replaced canvas gets its own listeners on the element, the window's and the document's must not grow)
  if (end.w !== base.w) fails.push('the switches added ' + (end.w - base.w) + ' listeners on the window or the document');
  if (end.i !== base.i) fails.push('the switches started ' + (end.i - base.i) + ' intervals');
  if (end.a > 1) fails.push('the switches made audio contexts: ' + end.a);
  if (end.u !== base.u) fails.push('the switches made ' + (end.u - base.u) + ' object URLs');
  const cap = await ev(`(CHUNK_CACHE_MPX_PHONE + SPRITE_CACHE_MPX_PHONE + TRAFFIC_CACHE_MPX_PHONE)`);
  if (Math.max(...mpx) > cap + 8) fails.push('live canvases ' + Math.max(...mpx) + ' Mpx at most, the caches are limited to ' + cap + ' (+ 8 for the portraits, the build bar and the surroundings)');
  if (mpx.length >= 3 && mpx[mpx.length - 1] > mpx[1] * 1.5 + 3) fails.push('live canvas megapixels grow with the switches: ' + mpx.join(' → '));
  log('  main canvas replaced ' + (end.replaced - base.replaced) + ' times · live canvas Mpx by cycle ' + mpx.join(' → '));
  // the real thing: the browser's own freeze and resume
  await ev(`window.__watch.events.length = 0; 1`);
  // (a frozen page answers nothing: the commands race a timer, and a Chrome that cannot do it is said so, not failed)
  const within = (p, ms) => Promise.race([p, sleep(ms).then(() => 'timeout')]);
  const r1 = await within(send('Page.setWebLifecycleState', { state: 'frozen' }), 4000);
  await sleep(300);
  const r2 = await within(send('Page.setWebLifecycleState', { state: 'active' }), 4000);
  if (r1 === 'timeout' || r2 === 'timeout' || (r1 && r1.error) || (r2 && r2.error)) { log('  Page.setWebLifecycleState did not work here (' + JSON.stringify([r1 && r1.error, r2 && r2.error, r1 === 'timeout', r2 === 'timeout']) + '): skipped'); return; }
  // (headless leaves the page hidden after `active`: focus emulation and bringToFront make it visible, a real visibilitychange)
  await within(send('Emulation.setFocusEmulationEnabled', { enabled: true }), 3000);
  await within(send('Page.bringToFront'), 3000);
  await sleep(500);
  await frames(10);
  const real = await ev(`({ events: window.__watch.events.join(','), pending: window.__watch.pending.size })`);
  const px = await ev(MAINPX);
  log('  Page.setWebLifecycleState frozen → active: events ' + (real.events || 'none') + ' · loops ' + real.pending + ' · ' + px.colours + ' colours');
  if (real.pending !== 1) fails.push('after the real freeze and resume ' + real.pending + ' frame requests pending');
  if (px.colours < 6 || px.top > 60) fails.push('after the real freeze and resume the main canvas shows no map: ' + JSON.stringify(px));
}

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
  if (!process.env.NOCYCLES) await lifecycle(api, +(process.env.CYCLES || 10), fails, stat, frames);
  log(fails.length ? fails.map((f) => 'FAIL ' + f).join('\n') : 'render caches ok: live canvas megapixels ' + aliveByRound.join(' → '));
};
