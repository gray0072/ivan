'use strict';

// Kingdoms of Life — the frame time of the adventure map while panning, with the map layer off, Danger and Life
// (session 10c, spec/tech.md › Performance): a steps file for tools/cdp.js (docs/testing.md). On the reference phone
// size (873 × 393), week 2 of the Arthropods with the whole map seen, it pans the map 120 times for each layer (twice
// over) and prints the time of each whole frame (Render's frame(), timed from Camera.update to the next microtask):
// mean, p50, p95, max, and the frame of the switch (the layer's cache built). The layer should add well under a
// millisecond here; a phone is some 5 × slower.
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/layers-bench.js

module.exports = async ({ page, phone, ev, sleep, log }) => {
  await phone(873, 393);
  await page('kingdoms-of-life', 1200);
  await ev(`Object.keys(localStorage).filter((k) => k.startsWith('kingdomsOfLife.')).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('kingdomsOfLife.lang', 'en');
    localStorage.setItem('kingdomsOfLife.settings.v1', JSON.stringify({ hints: false, mentor: 'ada' })); true`);
  await page('kingdoms-of-life', 1200);
  await ev(`Play.newGame('arthropods', 'medium'); Cheats.revealMap(); Cheats.resources(); Cheats.nextWeek(); UI.closeAll(); Render.reset(); HUD.update(); true`);
  await sleep(500);
  await ev(`UI.closeAll(); window.__ft = []; const cu = Camera.update.bind(Camera); Camera.update = function (now) { const t0 = performance.now(); queueMicrotask(() => window.__ft.push(performance.now() - t0)); return cu(now); }; true`);
  for (const mode of ['off', 'danger', 'life', 'off', 'danger', 'life']) {
    const r = await ev(`(async () => {
      Layers.set('${mode}'); HUD.update();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const first = window.__ft.slice(-2);
      window.__ft = [];
      for (let i = 0; i < 120; i++) {
        Camera.pan((i % 40 < 20 ? 1 : -1) * 14, (i % 20 < 10 ? 1 : -1) * 6); Render.dirty();
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      }
      const a = window.__ft.slice().sort((x, y) => x - y), n = a.length;
      const mean = a.reduce((s, x) => s + x, 0) / n;
      return '${mode}: frames ' + n + ', mean ' + mean.toFixed(2) + ' ms, p50 ' + a[n >> 1].toFixed(2) + ', p95 ' + a[Math.floor(n * 0.95)].toFixed(2) + ', max ' + a[n - 1].toFixed(2) + ' (switch frame ' + first.map((x) => x.toFixed(1)).join('/') + ')';
    })()`);
    log(r);
  }
};
