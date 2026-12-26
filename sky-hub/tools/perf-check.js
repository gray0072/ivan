'use strict';

// Sky Hub — what a frame costs, on a phone's viewport (a steps file for tools/cdp.js). The bot's airport of a rank
// (tools/showcase-saves.js, rank 5 by default: 64 stands, 3 runways, ~95 buildings) is loaded at 11:00 in a phone's 844 × 390
// (pixel ratio 2, touch), and each case runs a few seconds: 1×, 4×, ⏸ (speed 0), ⏸ with the hands busy (a touch every 100 ms),
// the pause menu, zoomed out and zoomed in. For each it prints a ROW line: the frames run a second and the frame requests
// (PerfMeter.stats, ui/perfmeter.js), the main loop's JS a frame (average, worst) and a second, the map's redraws a second and
// their cost, the renderer's main-thread task time a second (Performance.getMetrics), the CPU of all Chrome's processes (% of one
// core, Windows only; headless Chrome alone takes ~55 %), and a PARTS line with the JS a frame of the drawing's and the UI's parts
// (inclusive: map.draw holds the ground, the sprites …) and their worst call. Then the autosave's time and size.
// Headless Chrome draws in software on a desktop CPU: compare the figures between runs (before / after a change, git stash),
// not with a phone (3–5 × slower). The measures of 2026-12-17 are in spec/code.md › "The frame loop's cost".
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/perf-check.js [out-dir] --limit 240
//   RANK=6 CPU=4 CASES=1x,zoomed-out,far-roofless …      (CPU: Chrome's CPU slowed this many times, nearer to a phone; rank 6 has 4 runways)
//   RANK=3 SEC=8 SETTLE=4 CASES=1x,paused node --experimental-websocket tools/cdp.js sky-hub/tools/perf-check.js

const { execSync } = require('child_process');
const Saves = require('./showcase-saves.js');
const saves = Saves.get();
const RANK = +(process.env.RANK || 5);
const SEC = +(process.env.SEC || 6);
const SETTLE = +(process.env.SETTLE || 4);    // seconds each case runs before it is measured (the caches drawn at a new zoom)
const ONLY = process.env.CASES ? process.env.CASES.split(',') : null;

// the CPU seconds of the Chrome tree tools/cdp.js started (its port), or NaN off Windows
function chromeCpu() {
  if (process.platform !== 'win32') return NaN;
  const ps = `$all = Get-CimInstance Win32_Process -Filter "name='chrome.exe'"; $root = $all | Where-Object { $_.CommandLine -like '*remote-debugging-port=9333*' } | Select-Object -First 1; if (-not $root) { 0; exit }; $ids = @($root.ProcessId); $more = $true; while ($more) { $more = $false; foreach ($p in $all) { if ($ids -contains $p.ParentProcessId -and -not ($ids -contains $p.ProcessId)) { $ids += $p.ProcessId; $more = $true } } }; $t = 0; foreach ($p in $all) { if ($ids -contains $p.ProcessId) { $t += $p.UserModeTime + $p.KernelModeTime } }; $t / 1e7`;
  try { return +execSync('powershell -NoProfile -Command "' + ps.replace(/"/g, '\\"') + '"').toString().trim(); } catch (e) { return NaN; }
}

// the parts timed in the page (inclusive): object, method, label
const PARTS = `[[MapView,'draw','map.draw'],[Ground,'draw','ground.draw'],[Surround,'draw','surround.draw'],[Ground,'drawNearTile','ground.nearTiles'],
  [Traffic,'objects','traffic.objects'],[Traffic,'tick','traffic.tick'],[Traffic,'air','traffic.air'],[Airport,'sprite','airport.sprite'],
  [Airport,'drawRunway','airport.runways'],[Airport,'drawStand','airport.stands'],[Iso,'drawSprite','iso.drawSprite'],[Sky,'draw','sky.weather'],
  [Month,'update','month.update'],[Hud,'update','hud.update'],[Tray,'update','tray.update'],[MapModes,'update','mapmodes.update'],[Hints,'update','hints.update'],
  [Sounds,'update','sounds.update'],[BuildBar,'refresh','buildbar.refresh'],[Cards,'refresh','cards.refresh'],[AskLine,'update','askline.update'],[Store,'saveGame','store.saveGame']]`;
const INSTR = `(() => {
  const P = window.__parts = { t: {}, max: {}, reset() { this.t = {}; this.max = {}; } };
  // a game from before the frame meter (git stash, to compare): its counts from the loop and the map, as PerfMeter.stats gives them
  if (typeof PerfMeter === 'undefined') {
    let T;
    const z = () => { T = { at: performance.now(), frames: 0, loopMs: 0, loopMax: 0, maps: 0, mapMs: 0 }; };
    z();
    const L = window.loop, D = MapView.draw;
    window.loop = function (now) { const t0 = performance.now(); try { return L(now); } finally { const d = performance.now() - t0; T.frames++; T.loopMs += d; if (d > T.loopMax) T.loopMax = d; } };
    MapView.draw = function () { const t0 = performance.now(); try { return D.apply(this, arguments); } finally { T.maps++; T.mapMs += performance.now() - t0; } };
    window.PerfMeter = { reset: z, stats() { const s = (performance.now() - T.at) / 1000, f = T.frames || 1;
      return { seconds: +s.toFixed(2), fps: +(T.frames / s).toFixed(1), hz: +(T.frames / s).toFixed(1), cap: 0, loopMs: +(T.loopMs / f).toFixed(2), loopMax: +T.loopMax.toFixed(1),
        mapsPerS: +(T.maps / s).toFixed(1), mapMs: T.maps ? +(T.mapMs / T.maps).toFixed(2) : 0, jsMsPerS: +(T.loopMs / s).toFixed(0), old: true }; } };
  }
  for (const [o, n, l] of ${PARTS}) {
    const f = o[n]; if (typeof f !== 'function') continue;
    o[n] = function () { const t0 = performance.now(); try { return f.apply(this, arguments); } finally { const d = performance.now() - t0; P.t[l] = (P.t[l] || 0) + d; if (d > (P.max[l] || 0)) P.max[l] = d; } };
  }
  return 'parts timed';
})()`;
const CENTRE = `const S = Stands.list(); Iso.centerOn(S.reduce((a, s) => a + s.u, 0) / S.length, S.reduce((a, s) => a + s.v, 0) / S.length, ZOOM_START_PHONE)`;

module.exports = async ({ page, phone, ev, sleep, log, send }) => {
  await phone(844, 390);
  await page('sky-hub', 2500);
  const e = saves.ranks[RANK];
  await ev(`(() => { I18N.set('en'); Store.clearGame(); Store.setCheckpoints([]); setSound(false); Hints.setOn(false); localStorage.setItem(STORE_KEYS.game, ${JSON.stringify(e.save)}); return 1; })()`);
  log(await ev(`(() => { setGame(Store.loadGame()); preview = false; showGame(); startPlaying(); Month.setSpeed(0);
    Construction.finishAll(); game.offer = null; game.offerNext = 1e9;
    while (game.phase === 'day' && game.clock < 11 * 60) { Day.runTo(Math.min(11 * 60, game.clock + 1)); for (const k of game.day.tasks.slice()) Actions.doTask(k.id); }
    NightReport.hide(); Cards.close(); ${CENTRE};
    return 'rank ' + game.rank + ' · ' + Calendar.clock() + ' · pixel ratio ' + Iso.dpr + ' · canvas ' + Iso.cv.width + '×' + Iso.cv.height + ' · coarse ' + isCoarsePointer +
      ' · buildings ' + game.buildings.length + ' · flights a day ' + game.day.flights.length; })()`));
  log(await ev(INSTR));
  await send('Performance.enable', {});
  if (+process.env.CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU });
  const metrics = async () => { const r = await send('Performance.getMetrics', {}); const m = {}; for (const x of r.result.metrics) m[x.name] = x.value; return m; };

  // [name, js to set it up, js run every 100 ms while it is measured]
  const cases = [
    ['1x', `Month.setSpeed(2)`],
    ['4x', `Month.setSpeed(4)`],
    ['paused', `Month.setSpeed(0)`],
    ['paused-touched', `Month.setSpeed(0)`, `window.dispatchEvent(new PointerEvent('pointermove'))`],
    ['pause-menu', `Month.setSpeed(2); pauseGame()`],
    ['zoomed-out', `if (state === 'paused') resume(); Month.setSpeed(2); Iso.cam.zoom = Iso.zoomMin(); Iso.clampCam()`],
    ['far-roofless', `if (state === 'paused') resume(); Month.setSpeed(2); Iso.cam.zoom = Iso.zoomMin(); Iso.clampCam(); if (!MapModes.roofless) MapModes.toggleRoofless()`],
    ['zoomed-in', `if (state === 'paused') resume(); Month.setSpeed(2); if (MapModes.roofless) MapModes.toggleRoofless(); const S = Stands.list(); Iso.centerOn(S[0].u, S[0].v, 1.2)`],
  ].filter((c) => !ONLY || ONLY.includes(c[0]));
  for (const [name, js, every] of cases) {
    await ev(`(() => { ${js}; return 1; })()`);
    await sleep(SETTLE * 1000);
    await ev(`PerfMeter.reset(); __parts.reset(); 1`);
    const m0 = await metrics(), c0 = chromeCpu(), w0 = Date.now();
    if (every) { const end = Date.now() + SEC * 1000; while (Date.now() < end) { await ev(every + '; 1'); await sleep(100); } } else await sleep(SEC * 1000);
    const m1 = await metrics(), c1 = chromeCpu(), secs = (Date.now() - w0) / 1000;
    const r = await ev(`(() => { const s = PerfMeter.stats(), f = Math.max(1, s.fps * s.seconds), parts = {};
      for (const k in __parts.t) { const per = __parts.t[k] / f; if (per >= 0.02 || __parts.max[k] >= 2) parts[k] = [+per.toFixed(2), +__parts.max[k].toFixed(1)]; }
      return { s, parts, low: Iso.low, dpr: Iso.dpr, zoom: +Iso.cam.zoom.toFixed(2), clock: Calendar.clock() }; })()`);
    const row = Object.assign({ name }, r.s, { taskMsPerS: Math.round((m1.TaskDuration - m0.TaskDuration) / secs * 1000), chromeCpuPct: Math.round((c1 - c0) / secs * 100),
      low: r.low, dpr: r.dpr, zoom: r.zoom, clock: r.clock });
    log('ROW ' + JSON.stringify(row));
    log('PARTS ' + name + ' (ms a frame, worst call) ' + JSON.stringify(Object.entries(r.parts).sort((a, b) => b[1][0] - a[1][0])));
  }
  await ev(`(() => { if (state === 'paused') resume(); return 1; })()`);
  log('SAVE ' + await ev(`(() => { const a = []; for (let i = 0; i < 5; i++) { const t0 = performance.now(); Store.saveGame(game); a.push(+(performance.now() - t0).toFixed(1)); }
    return 'Store.saveGame ms ' + a.join(', ') + ' · ' + Math.round(Store.packGame(game).length / 1024) + ' KB'; })()`));
};
