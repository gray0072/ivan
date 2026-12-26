'use strict';

// City Builder — what a frame costs (a steps file for tools/cdp.js; it needs headless Chrome, so run-order.sh leaves it out).
// The seeded cities of tools/perf-city.js run on a phone's viewport (844 × 390, pixel ratio 2, touch) and on a desktop
// (1366 × 800), with Chrome's CPU slowed 4 times (CPU=4), and each case is measured for a few seconds. For each a ROW line:
//   fps      frames of the main loop a second; draws: the ones that drew the map again (none is right when nothing moves)
//   js       ms of JavaScript a frame: average / 95th percentile / worst (the frame a month ends in is in the worst)
//   sim, map, ui   of it: cityUpdate + trafficUpdate, Renderer.draw, the HUD, toolbar, cards and the price tip
//   task     ms a second the page's main thread is busy in all (scripts, layout, style, recording the picture)
//   gpu      CPU of Chrome's GPU process, % of one core: here it draws the canvas in software, so it stands for the
//            work of a phone's GPU (Windows only; compare it between runs only)
// and with PARTS=1 a PARTS line: ms a frame by function (inclusive), from a sampling profile taken after the measurement.
// Then per city the MONTH line (monthStep; build: the first frame after a house is placed) and the SAVE line (ms, KB).
// Compare the figures between runs on one machine (before / after a change), not with a phone.
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/perf-check.js [out-dir] --port 9342 --limit 300
//   CASES=metropolis/phone/1x,town/phone PARTS=1 SEC=4 CPU=4 …    (CASES: starts of case names; CPU=1: not slowed)
//   SHOTS=1 …    (a screenshot of each case into out-dir)
//   GAME=<path of another copy of city-builder/index.html> …      (an older version, to compare: git worktree / git archive)

const { execSync } = require('child_process');
const path = require('path');
const { SOURCE } = require('./perf-city.js');
const SEC = +(process.env.SEC || 3), SETTLE = +(process.env.SETTLE || 1.2), CPU = +(process.env.CPU || 4);
const ONLY = process.env.CASES ? process.env.CASES.split(',') : null;
const GAME = process.env.GAME ? 'file:///' + path.resolve(process.env.GAME).replace(/\\/g, '/') : 'city-builder';
const SHOTS = !!process.env.SHOTS;

// CPU seconds of the GPU process of this run's Chrome (found by its --user-data-dir), or NaN off Windows
let gpuPid = 0;
function gpuCpu() {
  if (process.platform !== 'win32') return NaN;
  const run = (ps) => execSync('powershell -NoProfile -Command "' + ps.replace(/"/g, '\\"') + '"').toString().trim();
  try {
    if (!gpuPid) {
      const port = process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : '9333';
      gpuPid = +run(`$all = Get-CimInstance Win32_Process -Filter "name='chrome.exe'"; $root = $all | Where-Object { $_.CommandLine -like '*remote-debugging-port=${port}*' -and $_.CommandLine -notlike '*--type=*' } | Select-Object -First 1; ($all | Where-Object { $_.ParentProcessId -eq $root.ProcessId -and $_.CommandLine -like '*--type=gpu-process*' } | Select-Object -First 1).ProcessId`);
    }
    return +run(`(Get-Process -Id ${gpuPid}).TotalProcessorTime.TotalSeconds.ToString([Globalization.CultureInfo]::InvariantCulture)`);
  } catch (e) { return NaN; }
}

// the main loop and its parts timed in the page
const METER = `(() => {
  if (window.Perf) return;
  const P = window.Perf = { reset() { this.t0 = performance.now(); this.loops = []; this.sim = 0; this.map = 0; this.ui = 0; this.draws = 0; }, each: null };
  P.reset();
  const L = window.loop;
  let n = 0;
  window.loop = function (now) {
    const t0 = performance.now();
    if (P.each) P.each(n++);
    const t1 = performance.now(), before = P.touched;
    P.touched = 0;
    try { return L(now); } finally { const d = performance.now() - t1; if (P.touched || d > 0.3) P.loops.push(d); }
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
      sim: r(P.sim / f), map: r(P.map / f), ui: r(P.ui / f) };
  };
})()`;

const START = (kind) => `(() => {
  I18N.set('en'); setSound(false); Storage.clearCity();
  perfCity(${JSON.stringify(kind)}, 7);
  preview = false; run.speed = 1; overlayOn = false; focusCamera(); startPlaying();
  return city.buildings.length + ' buildings, ' + city.stats.population + ' residents, ' + run.cars.length + ' cars';
})()`;
const NORMAL = `if (state === 'paused') resume(); Toolbar.pick(null); clearPlacing(); Info.close(); overlayOn = false; hover = null; Perf.each = null; run.speed = 1;
  if (city.buildings.length > 100) Renderer.centerOn(24, 24, isCoarsePointer ? ZOOM_START_PHONE : ZOOM_START); else focusCamera();`;
const CASES = {
  '1x': '',
  '4x': 'run.speed = 3;',
  far: 'Renderer.centerOn(24, 24, isCoarsePointer ? 0.26 : 0.45);',
  near: 'Renderer.cam.zoom = 2;',
  faces: 'overlayOn = true;',
  drag: 'Perf.each = (n) => Renderer.panBy(n % 240 < 120 ? 7 : -7, n % 160 < 80 ? 3 : -3);',
  pinch: 'Perf.each = (n) => Renderer.zoomAt(n % 120 < 60 ? 1.02 : 1 / 1.02, innerWidth / 2, innerHeight / 2);',
  tool: `Toolbar.pick('house'); Perf.each = (n) => { if (n % 6 === 0) { const a = n / 40; Input.handlers.hover(innerWidth / 2 + Math.cos(a) * 150, innerHeight / 2 + Math.sin(a) * 80); } };`,
  stopped: 'run.speed = 0;',
  'stopped-tool': `run.speed = 0; Toolbar.pick('park'); Input.handlers.hover(innerWidth / 2, innerHeight / 2);`,
  paused: 'pauseGame();',
  disaster: `startFlood(); city.buildings.filter((b) => b.type === 'house').slice(0, 6).forEach((b) => startFire(b)); Hud.onShowMe();`
};
const PLAN = {
  'metropolis/phone': ['1x', '4x', 'far', 'near', 'faces', 'drag', 'pinch', 'tool', 'stopped', 'stopped-tool', 'paused', 'disaster'],
  'metropolis/desktop': ['1x', 'far', 'drag', 'tool', 'stopped'],
  'town/phone': ['1x', 'far', 'stopped'],
  'empty/phone': ['1x', 'stopped']
};
const PARTS = ['drawGround', 'drawBoard', 'drawObjects', 'drawSky', 'drawIcons', 'drawCar', 'visibleRange', 'refreshStats', 'fireUpdate', 'trafficUpdate', 'monthStep', 'houseHappiness',
  'currentView', 'updateTip', 'update', 'updateAlerts', 'refresh', 'saveCity', 'swap', 'sort', 'drawImage', 'fill', 'stroke', '(garbage collector)'];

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
  await send('Performance.enable', {});
  if (process.env.PARTS) { await send('Profiler.enable', {}); await send('Profiler.setSamplingInterval', { interval: 300 }); }
  const task = async () => (await send('Performance.getMetrics', {})).result.metrics.find((m) => m.name === 'TaskDuration').value;
  for (const where in PLAN) {
    const names = PLAN[where].filter((c) => !ONLY || ONLY.some((o) => (where + '/' + c).startsWith(o)));
    if (!names.length) continue;
    const [kind, device] = where.split('/');
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (device === 'phone') await phone(844, 390); else await desktop(1366, 800);
    await page(GAME, 1500);
    await ev(SOURCE + '; 1');
    log('CITY ' + where + ' · ' + await ev(START(kind)) + ' · canvas ' + await ev(`document.getElementById('game').width + ' × ' + document.getElementById('game').height`));
    const m = await ev(METER);
    if (m) log('METER ' + m);
    await send('Emulation.setCPUThrottlingRate', { rate: CPU });
    for (const c of names) {
      const e = await ev(`(() => { ${NORMAL} ${CASES[c]} return 0; })()`);
      if (e) log('CASE ' + c + ' ' + e);
      await sleep(SETTLE * 1000);
      const g0 = gpuCpu(), t0 = await task(), w0 = Date.now();
      await ev('Perf.reset(); 1');
      await sleep(SEC * 1000);
      const s = await ev('Perf.stats()');
      const t1 = await task(), w1 = Date.now(), g1 = gpuCpu(), w2 = Date.now();
      log('ROW ' + (where + '/' + c).padEnd(32) + ' fps ' + s.fps + ' draws ' + s.draws + ' js ' + s.js.join(' / ') + ' sim ' + s.sim + ' map ' + s.map + ' ui ' + s.ui +
        ' task ' + Math.round((t1 - t0) / (w1 - w0) * 1e6) + ' gpu ' + Math.round((g1 - g0) / (w2 - w0) * 1e5) + ' %');
      if (SHOTS) await shot((where + '-' + c).replace(/\//g, '-'));
      if (process.env.PARTS) {
        await ev('Perf.reset(); 1');
        await send('Profiler.start', {});
        await sleep(2000);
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
  }
};
