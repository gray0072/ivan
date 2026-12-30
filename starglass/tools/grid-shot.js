'use strict';

// Starglass — the measure of tools/checks/grid.js on the map as the player sees it: ground, trees, stones and things, zoom 1. A steps file:
//   node starglass/tools/t.js tools/cdp.js starglass/tools/grid-shot.js <outdir> --port 9341
// Reads the painted canvas in several places of mission 1 and prints the ratios of each and of all together. In one view a few straight
// walls can fall on a border by chance; the figure that counts is the one of all views (limit 1.05), a failure throws.
const { measure, LIMIT } = require('./checks/grid'), { openMap } = require('./map-demo');
module.exports = async ({ page, desktop, ev, log }) => {
  await desktop(1280, 720); await page('starglass', 700); await ev(openMap('m1'));
  let sx = 0, sy = 0, n = 0;
  for (const [x, y] of [[20, 11.5], [28, 11.5], [20, 24], [28, 24], [20, 36], [28, 36]]) {
    await ev(`MapView.setZoom(1); MapView.centre(${x}, ${y})`);
    await ev(`new Promise((r) => { const f = () => Ground.ready ? r(1) : setTimeout(f, 100); setTimeout(f, 300); })`);
    const s = await ev(`(() => { MapView.draw(performance.now()); const c = document.getElementById('map'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(32 + ((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) | 0)); return { s, w: c.width, h: c.height, x0: Math.round(MapView.cam.x - c.width / 2), y0: Math.round(MapView.cam.y - c.height / 2) }; })()`);
    const px = new Uint8Array(s.w * s.h * 4); for (let i = 0; i < s.w * s.h; i++) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = s.s.charCodeAt(i) - 32;
    const r = measure(px, s.w, s.h, 32, s.x0, s.y0); sx += r.x; sy += r.y; n++;
    log('view at ' + x + ', ' + y + ': x ' + r.x.toFixed(3) + ', y ' + r.y.toFixed(3));
  }
  log('all views: x ' + (sx / n).toFixed(3) + ', y ' + (sy / n).toFixed(3) + ' (limit ' + LIMIT + ')');
  if (Math.max(sx, sy) / n > LIMIT) throw new Error('tiles show in the picture');
};
