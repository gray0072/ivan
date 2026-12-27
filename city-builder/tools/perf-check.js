'use strict';

// City Builder — what a frame costs, and whether a phone can hold it (a steps file for tools/cdp.js; it needs headless
// Chrome, so run-order.sh leaves it out). The seeded cities of tools/perf-city.js run on a phone's viewport (844 × 390,
// touch) at pixel ratio 2.5, the most the game draws at, and on a desktop (1366 × 800), with Chrome's CPU slowed 4 times
// (CPU=4); each case is measured for a few seconds. For each a ROW line:
//   fps      frames of the main loop a second; draws: the ones that drew the map again (none is right when nothing moves)
//   js       ms of JavaScript a frame: average / 95th percentile / worst (the frame a month ends in is in the worst)
//   gap      the longest time between two frames, ms: with the page's layout and painting, and with whatever else this
//            machine does, so it is not a target
//   sim, map, ui   of js: cityUpdate + trafficUpdate, Renderer.draw, the HUD, toolbar, cards and the price tip
//   task     ms a second the page's main thread is busy in all (scripts, layout, style, recording the picture)
//   MB       the most memory the page's canvases held during the case (images, layers, the screen and the toolbar)
// with GPU=1 the CPU of Chrome's GPU process, % of one core: here it draws the canvas in software, so it stands for the
// work of a phone's GPU (Windows only; compare it between runs only), and with PARTS=1 a PARTS line: ms a frame by function
// (inclusive), from a sampling profile taken after the measurement.
// Then per city the MONTH line (monthStep; build: the first frame after a house is placed), the SAVE line (ms, KB) and the
// LOAD line (the page opened with that city saved: when its first picture is there, the longest task on the way).
//
// THE TARGETS, on every phone case (FAIL and exit code 1 when one is missed twice in a row; the first month of a page, with
// its sounds and its save run for the first time, is therefore only in the first ROW of 1x): FPS_MIN frames a second, no
// frame's JavaScript over FRAME_MAX ms, no more than MEMORY_MAX MB in canvases.
// Compare the figures between runs on one machine (before / after a change), not with a phone.
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/perf-check.js <out-dir> --port 9342 --limit 400
//   … --quick        the four dearest cases of the capital on a phone, about 20 s (or QUICK=1; the out-dir must stand before it)
//   ALL=1 …          every case of every city (some three minutes)
//   CASES=metropolis/phone/1x,town/phone PARTS=1 SEC=4 CPU=4 …    (CASES: starts of case names; CPU=1: not slowed)
//   SHOTS=1 …        a screenshot of each case into out-dir
//   GAME=<path of another copy of city-builder/index.html> …      (an older version, to compare: git worktree / git archive)

const { execSync } = require('child_process');
const path = require('path');
const { SOURCE } = require('./perf-city.js');
const FPS_MIN = 55, FRAME_MAX = 50, MEMORY_MAX = 120;
const SEC = +(process.env.SEC || 2.6), SETTLE = +(process.env.SETTLE || 0.7), CPU = +(process.env.CPU || 4);
const ONLY = process.env.CASES ? process.env.CASES.split(',') : null;
const QUICK = !!process.env.QUICK || process.argv.includes('--quick'), ALL = !!process.env.ALL || !!ONLY;
const GAME = process.env.GAME ? 'file:///' + path.resolve(process.env.GAME).replace(/\\/g, '/') : 'city-builder';
const SHOTS = !!process.env.SHOTS;

// CPU seconds of the GPU process of this run's Chrome (found by its --user-data-dir), or NaN off Windows
let gpuPid = 0;
function gpuCpu() {
  if (process.platform !== 'win32' || !process.env.GPU) return NaN;
  const run = (ps) => execSync('powershell -NoProfile -Command "' + ps.replace(/"/g, '\\"') + '"').toString().trim();
  try {
    if (!gpuPid) {
      const port = process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : '9333';
      gpuPid = +run(`$all = Get-CimInstance Win32_Process -Filter "name='chrome.exe'"; $root = $all | Where-Object { $_.CommandLine -like '*remote-debugging-port=${port}*' -and $_.CommandLine -notlike '*--type=*' } | Select-Object -First 1; ($all | Where-Object { $_.ParentProcessId -eq $root.ProcessId -and $_.CommandLine -like '*--type=gpu-process*' } | Select-Object -First 1).ProcessId`);
    }
    return +run(`(Get-Process -Id ${gpuPid}).TotalProcessorTime.TotalSeconds.ToString([Globalization.CultureInfo]::InvariantCulture)`);
  } catch (e) { return NaN; }
}

// before the page's own scripts: every canvas it makes is known (while it lives), and the long tasks of the start
const EARLY = `(() => {
  const made = [], create = Document.prototype.createElement;
  Document.prototype.createElement = function (name) {
    const e = create.apply(this, arguments);
    if (String(name).toLowerCase() === 'canvas') made.push(new WeakRef(e));
    return e;
  };
  window.canvasMemory = () => {
    let n = 0;
    for (let i = made.length - 1; i >= 0; i--) { const e = made[i].deref(); if (e) n += e.width * e.height * 4; else made.splice(i, 1); }
    for (const e of document.querySelectorAll('body > canvas')) if (e.id === 'game') n += e.width * e.height * 4;
    return n / 1048576;
  };
  window.longTasks = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) longTasks.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch (e) { /* not there */ }
  addEventListener('DOMContentLoaded', () => { requestAnimationFrame(() => setTimeout(() => { window.firstPicture = performance.now(); })); });
})()`;

// the main loop and its parts timed in the page
const METER = `(() => {
  if (window.Perf) return;
  const P = window.Perf = { reset() { this.t0 = performance.now(); this.loops = []; this.last = 0; this.gap = 0; this.mb = 0; this.sim = 0; this.map = 0; this.ui = 0; this.draws = 0; }, each: null };
  P.reset();
  if (typeof WayOut !== 'undefined') WayOut.watch = () => {};      // its card would open by itself and stop the time
  const L = window.loop;
  let n = 0;
  window.loop = function (now) {
    const t0 = performance.now();
    if (P.last) P.gap = Math.max(P.gap, t0 - P.last);
    P.last = t0;
    if (P.each) P.each(n++);
    const t1 = performance.now();
    P.touched = 0;
    try { return L(now); } finally { const d = performance.now() - t1; if (P.touched || d > 0.3) { P.loops.push(d); P.mb = Math.max(P.mb, canvasMemory()); } }
  };
  const wrap = (o, name, key) => { const f = o[name]; o[name] = function () { const t0 = performance.now(); try { return f.apply(this, arguments); } finally { P[key] += performance.now() - t0; P.touched = 1; } }; };
  wrap(window, 'cityUpdate', 'sim'); wrap(window, 'trafficUpdate', 'sim');
  wrap(Hud, 'update', 'ui'); wrap(Toolbar, 'refresh', 'ui'); wrap(Info, 'refresh', 'ui'); wrap(window, 'updateTip', 'ui');
  const D = Renderer.draw;
  Renderer.draw = function (v) { const t0 = performance.now(), r = D(v); P.map += performance.now() - t0; P.touched = 1; if (r !== false) P.draws++; return r; };
  P.stats = () => {
    const s = (performance.now() - P.t0) / 1000, l = P.loops.slice().sort((a, b) => a - b), f = l.length || 1;
    const r = (v) => +v.toFixed(2);
    return { fps: +(l.length / s).toFixed(1), draws: +(P.draws / s).toFixed(1), js: [r(l.reduce((a, b) => a + b, 0) / f), r(l[Math.floor(f * 0.95)] || 0), r(l[l.length - 1] || 0)],
      gap: Math.round(P.gap), mb: Math.round(P.mb), sim: r(P.sim / f), map: r(P.map / f), ui: r(P.ui / f) };
  };
})()`;

const START = (kind) => `(() => {
  I18N.set('en'); setSound(false); Storage.clearCity();
  perfCity(${JSON.stringify(kind)}, 7);
  preview = false; run.speed = 1; overlayOn = false; focusCamera(); startPlaying();
  return city.buildings.length + ' buildings, ' + city.stats.population + ' residents, ' + run.cars.length + ' cars';
})()`;
const NORMAL = `if (state === 'paused') resume(); if (state === 'milestone') resume(); Toolbar.pick(null); clearPlacing(); closeCards(); overlayOn = false; hover = null; Perf.each = null; run.speed = 1; if (city.festival) { city.festival = null; run.statsDirty = true; }
  if (city.buildings.length > 100) Renderer.centerOn(24, 24, isCoarsePointer ? ZOOM_START_PHONE : ZOOM_START); else focusCamera();`;
const FESTIVAL = (id) => `if (typeof FESTIVALS !== 'undefined') { const b = festivalAt(festivalKind('${id}')); city.festival = { kind: '${id}', b: b.id, from: city.month, came: 0 }; Renderer.centerOn(b.x + 1, b.y + 1, Renderer.cam.zoom); }`;
const CASES = {
  '1x': '',
  '2x': 'run.speed = 2;',
  '4x': 'run.speed = 3;',
  far: 'Renderer.centerOn(24, 24, isCoarsePointer ? 0.26 : 0.45);',
  near: 'Renderer.cam.zoom = 2;',
  faces: 'overlayOn = true;',
  drag: 'Perf.each = (n) => Renderer.panBy(n % 240 < 120 ? 7 : -7, n % 160 < 80 ? 3 : -3);',
  // a fast finger over the whole map: new streets come in with every frame
  fling: 'Perf.each = (n) => Renderer.panBy(n % 100 < 50 ? 26 : -26, n % 140 < 70 ? 9 : -9);',
  pinch: 'Perf.each = (n) => Renderer.zoomAt(n % 120 < 60 ? 1.02 : 1 / 1.02, innerWidth / 2, innerHeight / 2);',
  // from the whole map to one house and back over another corner, with rests in which the map is painted sharp
  zooms: `Renderer.centerOn(24, 24, ZOOM_MIN); Perf.each = (n) => { const k = n % 336; if (k % 28 < 14) Renderer.zoomAt(k < 168 ? 1.031 : 1 / 1.031, innerWidth * 0.4, innerHeight * 0.6); };`,
  tool: `Toolbar.pick('house'); Perf.each = (n) => { if (n % 6 === 0) { const a = n / 40; Input.handlers.hover(innerWidth / 2 + Math.cos(a) * 150, innerHeight / 2 + Math.sin(a) * 80); } };`,
  // a house is built, or sold again, five times a second: faster than a finger
  build: `city.money = 1e6; { const free = []; for (let y = 12; y < 36; y++) for (let x = 12; x < 36; x++) if (placeCheck('house', x, y).ok) free.push([x, y]);
    let b = null, k = 0; Perf.each = (n) => { if (n % 12) return; if (b) { demolish(b); b = null; } else b = placeBuilding('house', ...free[k++ % free.length]); }; }`,
  stopped: 'run.speed = 0;',
  'stopped-tool': `run.speed = 0; Toolbar.pick('park'); Input.handlers.hover(innerWidth / 2, innerHeight / 2);`,
  paused: 'pauseGame();',
  // a festival that goes on, its place in the middle: the stalls and people of the fair, the lights of a concert, fireworks
  fair: FESTIVAL('fair'),
  concert: FESTIVAL('concert'),
  cityDay: FESTIVAL('cityDay'),
  show: FESTIVAL('show'),
  games: FESTIVAL('games'),
  // the Central Station in the middle: its train comes and goes
  station: `{ const b = typeof standing === 'function' && standing('station'); if (b) Renderer.centerOn(b.x + 2, b.y + 1, Renderer.cam.zoom); }`,
  disaster: `startFlood(); city.buildings.filter((b) => b.type === 'house').slice(0, 6).forEach((b) => startFire(b)); Hud.onShowMe();`
};
const LONG = { zooms: 5.7 };                     // s: a case that takes longer than SEC to go through
// a month ends in every case that runs the time: here a second after the start of the measurement
const TICK = 'if (run.speed) city.tick = MONTH_SECONDS - 1.2 * SPEEDS[run.speed];';
const PLANS = {
  quick: { 'capital/phone': ['4x', 'fling', 'zooms', 'disaster'] },
  usual: {
    'capital/phone': ['1x', '4x', 'far', 'faces', 'fling', 'zooms', 'tool', 'build', 'cityDay', 'station', 'disaster'],
    'capital/desktop': ['4x', 'zooms'],
    'town/phone': ['1x', 'stopped']
  },
  all: {
    'capital/phone': ['1x', '2x', '4x', 'far', 'near', 'faces', 'drag', 'fling', 'pinch', 'zooms', 'tool', 'build', 'stopped', 'stopped-tool', 'paused', 'fair', 'show', 'concert', 'games', 'cityDay', 'station', 'disaster'],
    'capital/desktop': ['1x', '4x', 'far', 'drag', 'zooms', 'tool', 'stopped'],
    'metropolis/phone': ['1x', '4x', 'far', 'near', 'faces', 'drag', 'pinch', 'tool', 'stopped', 'stopped-tool', 'paused', 'disaster'],
    'metropolis/desktop': ['1x', 'far', 'drag', 'tool', 'stopped'],
    'town/phone': ['1x', 'far', 'stopped'],
    'empty/phone': ['1x', 'stopped']
  }
};
const PLAN = ALL ? PLANS.all : QUICK ? PLANS.quick : PLANS.usual;
const PARTS = ['drawGround', 'drawBoard', 'drawObject', 'drawObjects', 'drawSky', 'drawIcons', 'drawCar', 'drawMovers', 'drawInFront', 'drawWaves', 'visibleRange', 'refreshStats', 'fireUpdate', 'trafficUpdate', 'monthStep', 'houseHappiness',
  'currentView', 'updateTip', 'update', 'updateAlerts', 'refresh', 'saveCity', 'swap', 'sort', 'drawImage', 'fill', 'stroke', 'sprite', 'paint', 'syncLayers', 'moveLayers', 'copyLayer', 'setOrder', 'crowdSigns', 'updateEffects', 'shareVisitors', 'recount', '(garbage collector)'];

// ms a frame by function name (inclusive, a recursion counted once) from a V8 CPU profile
function partsOf(profile, frames) {
  const by = new Map(profile.nodes.map((n) => [n.id, n])), parent = {};
  for (const n of profile.nodes) for (const c of n.children || []) parent[c] = n.id;
  const t = {};
  profile.samples.forEach((id, i) => {
    const dt = profile.timeDeltas[i] / 1000, seen = new Set();
    for (let k = id; k; k = parent[k]) { const f = by.get(k).callFrame.functionName; if (PARTS.includes(f) && !seen.has(f)) { seen.add(f); t[f] = (t[f] || 0) + dt; } }
  });
  return Object.entries(t).map(([k, v]) => [k, +(v / frames).toFixed(2)]).filter((x) => x[1] >= 0.02).sort((a, b) => b[1] - a[1]);
}

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send }) => {
  const missed = [];
  await send('Performance.enable', {});
  await send('Page.addScriptToEvaluateOnNewDocument', { source: EARLY });
  if (process.env.PARTS) { await send('Profiler.enable', {}); await send('Profiler.setSamplingInterval', { interval: 300 }); }
  const task = async () => (await send('Performance.getMetrics', {})).result.metrics.find((m) => m.name === 'TaskDuration').value;
  const slow = (rate) => send('Emulation.setCPUThrottlingRate', { rate });
  for (const where in PLAN) {
    const names = PLAN[where].filter((c) => !ONLY || ONLY.some((o) => (where + '/' + c).startsWith(o)));
    if (!names.length) continue;
    const [kind, device] = where.split('/');
    await slow(1);
    if (device === 'phone') {
      await phone(844, 390);
      await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: +(process.env.DPR || 2.5), mobile: true });
    } else await desktop(1366, 800);
    await page(GAME, 900);
    await ev(SOURCE + '; 1');
    log('CITY ' + where + ' · ' + await ev(START(kind)) + ' · canvas ' + await ev(`document.getElementById('game').width + ' × ' + document.getElementById('game').height`));
    const m = await ev(METER);
    if (m) log('METER ' + m);
    await sleep(1300);                               // a player comes from the menu: the overview of render.js is made there
    await slow(CPU);
    const measure = async (c) => {
      const sec = LONG[c] || SEC;
      const e = await ev(`(() => { ${NORMAL} ${CASES[c]} return 0; })()`);
      if (e) log('CASE ' + c + ' ' + e);
      await sleep(SETTLE * 1000);
      const g0 = gpuCpu();
      // what the browser has not taken back yet does not count as held
      await send('HeapProfiler.collectGarbage', {});
      const t0 = await task(), w0 = Date.now();
      await ev(`Perf.reset(); ${TICK} 1`);
      await sleep(sec * 1000);
      const s = await ev('Perf.stats()');
      const t1 = await task(), w1 = Date.now(), g1 = gpuCpu(), w2 = Date.now();
      log('ROW ' + (where + '/' + c).padEnd(27) + ' fps ' + s.fps + ' draws ' + s.draws + ' js ' + s.js.join(' / ') + ' gap ' + s.gap + ' sim ' + s.sim + ' map ' + s.map + ' ui ' + s.ui +
        ' task ' + Math.round((t1 - t0) / (w1 - w0) * 1e6) + ' MB ' + s.mb + (process.env.GPU ? ' gpu ' + Math.round((g1 - g0) / (w2 - w0) * 1e5) + ' %' : ''));
      const why = [];
      if (device === 'phone' && s.fps < FPS_MIN) why.push(s.fps + ' frames a second, under ' + FPS_MIN);
      if (device === 'phone' && s.js[2] > FRAME_MAX) why.push('a frame of ' + s.js[2] + ' ms, over ' + FRAME_MAX);
      if (s.mb > MEMORY_MAX) why.push(s.mb + ' MB in canvases, over ' + MEMORY_MAX);
      return why;
    };
    for (const c of names) {
      let why = await measure(c);
      if (why.length && !process.env.ONCE) why = await measure(c);        // something else may have run on this machine
      if (why.length) { missed.push(c); log('FAIL ' + where + '/' + c + ': ' + why.join('; ')); }
      if (SHOTS) await shot((where + '-' + c).replace(/\//g, '-'));
      if (process.env.PARTS) {
        await ev('Perf.reset(); 1');
        await send('Profiler.start', {});
        await sleep((LONG[c] || 2) * 1000);
        const p = (await send('Profiler.stop', {})).result.profile;
        const frames = await ev('Math.max(1, Perf.loops.length)');
        log('PARTS ' + c + ' ' + partsOf(p, frames).map(([k, v]) => k + ' ' + v).join(', '));
      }
    }
    log('MONTH ' + where + ' ' + await ev(`(() => { ${NORMAL} run.speed = 0; const a = [], b = []; const t = (l, f) => { const t0 = performance.now(); f(); l.push(performance.now() - t0); };
      const save = Storage.saveCity; Storage.saveCity = () => {};
      for (let i = 0; i < 8; i++) t(a, monthStep);
      for (let i = 0; i < 5; i++) { run.linksDirty = true; t(b, refreshStats); }
      Storage.saveCity = save;
      const f = (l) => (l.reduce((x, y) => x + y, 0) / l.length).toFixed(1) + ' / ' + Math.max(...l).toFixed(1);
      return 'ms average / worst: monthStep ' + f(a) + ' · build ' + f(b); })()`));
    log('SAVE ' + where + ' ' + await ev(`(() => { const a = []; for (let i = 0; i < 5; i++) { const t0 = performance.now(); Storage.saveCity(city); a.push((performance.now() - t0).toFixed(1)); }
      return 'ms ' + a.join(', ') + ' · ' + Math.round(localStorage.getItem('cityBuilder.save.v1').length / 1024) + ' KB'; })()`));
    // the page opened again with this city saved (as it is left it saves the city once more), the stand-ins of the capital replaced
    if (kind === 'capital' && !QUICK) {
      await ev('perfCity.plain(); 1');
      await page(GAME, 2500);
      for (let k = 0; k < 20 && !await ev('!!window.firstPicture'); k++) await sleep(250);
      const loaded = await ev(`'first picture after ' + Math.round(firstPicture) + ' ms, long tasks ' + (longTasks.join(', ') || 'none') + ' ms, ' + city.stats.population + ' residents'`);
      log('LOAD ' + where + ' ' + loaded);
      await ev('localStorage.clear(); preview = true; 1');
    }
  }
  if (missed.length) throw new Error('FAIL: targets missed in ' + missed.length + ' cases');      // tools/cdp.js then ends with exit code 1
  log('every target is met: ' + FPS_MIN + ' frames a second, no frame over ' + FRAME_MAX + ' ms, under ' + MEMORY_MAX + ' MB');
};
