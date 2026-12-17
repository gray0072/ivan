'use strict';

// Sky Hub — the frame meter, for measuring the game on a real device: open the page with ?perf
// (https://gray0072.github.io/ivan/sky-hub/?perf) and a small box on the left shows, over the last second: the frames run
// a second and the frame requests a second (the screen's own refresh), the cap of a phone (spec/code.md › "The frame loop's
// cost"), the main loop's JS time a frame (the average and the worst), the map's redraws a second and their average cost,
// the canvas's pixel ratio ("low" in the simple drawing) and the last autosave's time. It always counts (a few additions a
// frame) and is shown only with ?perf; tools/perf-check.js reads PerfMeter.stats(). English only and out of the hints and the
// translations: it is a tool, not a text for the player. Used by game.js every frame (request, frame, map) and by its save().

const PerfMeter = (() => {
  const shown = /[?&]perf(=|&|$)/.test(location.search);
  const WINDOW_MS = 1000;           // the box shows the figures of the last this many ms
  const zero = () => ({ at: performance.now(), requests: 0, frames: 0, loopMs: 0, loopMax: 0, maps: 0, mapMs: 0, saves: 0, saveMs: 0, saveMax: 0 });
  let total = zero();               // since the last reset() (tools/perf-check.js)
  let win = zero();                 // the box's window
  let cap = 0, lastSave = 0, box = null;

  function request(now) {
    total.requests++; win.requests++;
    if (shown && now - win.at >= WINDOW_MS) { render(now); win = zero(); win.at = now; }
  }
  function frame(ms, capMs) {
    cap = capMs;
    for (const o of [total, win]) { o.frames++; o.loopMs += ms; if (ms > o.loopMax) o.loopMax = ms; }
  }
  function map(ms) { for (const o of [total, win]) { o.maps++; o.mapMs += ms; } }
  function save(ms) {
    lastSave = ms;
    for (const o of [total, win]) { o.saves++; o.saveMs += ms; if (ms > o.saveMax) o.saveMax = ms; }
  }

  function render(now) {
    if (!box) {
      box = document.createElement('div');
      box.id = 'perfMeter';
      document.body.appendChild(box);
    }
    const s = Math.max(0.001, (now - win.at) / 1000), f = win.frames || 1;
    const fps = Math.round(win.frames / s), hz = Math.round(win.requests / s);
    box.textContent =
      fps + ' fps · ' + hz + ' Hz' + (cap ? ' · cap ' + Math.round(1000 / cap) : '') + '\n' +
      'JS ' + (win.loopMs / f).toFixed(1) + ' ms · max ' + win.loopMax.toFixed(0) + '\n' +
      'map ' + Math.round(win.maps / s) + '/s · ' + (win.maps ? (win.mapMs / win.maps).toFixed(1) : '0') + ' ms\n' +
      'dpr ' + Iso.dpr + (Iso.low ? ' low' : '') + ' · save ' + lastSave.toFixed(0) + ' ms';
  }

  // the figures since the last reset: rates a second and averages a frame (tools/perf-check.js)
  function stats() {
    const t = total, s = Math.max(0.001, (performance.now() - t.at) / 1000), f = t.frames || 1;
    return {
      seconds: +s.toFixed(2), fps: +(t.frames / s).toFixed(1), hz: +(t.requests / s).toFixed(1), cap: cap ? Math.round(1000 / cap) : 0,
      loopMs: +(t.loopMs / f).toFixed(2), loopMax: +t.loopMax.toFixed(1), mapsPerS: +(t.maps / s).toFixed(1), mapMs: t.maps ? +(t.mapMs / t.maps).toFixed(2) : 0,
      jsMsPerS: +(t.loopMs / s).toFixed(0), saves: t.saves, saveMs: t.saves ? +(t.saveMs / t.saves).toFixed(1) : 0, saveMax: +t.saveMax.toFixed(1)
    };
  }
  function reset() { total = zero(); }

  return { shown, request, frame, map, save, stats, reset };
})();
