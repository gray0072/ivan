'use strict';

// Pictures of the art sheet and the time a full battle takes to draw. A steps file of tools/cdp.js:
//   node --experimental-websocket tools/cdp.js school-defence/tools/art-shots.js <out-dir> --port 9341
// ART_PARTS="frame zombies" takes only those parts (frame, zombies, posts, people, world, icons), ART_S=1.4 draws bigger.
// Prints the pages' errors (cdp.js does), what SheetCheck found (no figure may throw or change the context) and, with the frame, the milliseconds for 40 zombies and 25 posts.
const path = require('path');
const { pathToFileURL } = require('url');

module.exports = async ({ page, ev, shot, log, send }) => {
  const url = pathToFileURL(path.resolve(__dirname, 'art-sheet.html')).href;
  const parts = (process.env.ART_PARTS || 'frame zombies posts people world icons').split(' '), s = process.env.ART_S || 1, extra = process.env.ART_EXTRA || '';
  let first = true; await send('Emulation.setScrollbarsHidden', { hidden: true });
  for (const p of parts) {
    const size = p === 'frame' ? [873, 393] : [1360, 900];
    await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: p === 'frame' ? 2 : 1.5, mobile: false });
    await page(url + '?' + p + '#' + p + '&s=' + s + extra, first ? 1500 : 900); first = false;
    const h = await ev('document.documentElement.scrollHeight');
    if (p !== 'frame') await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: Math.min(4200, Math.max(200, h)), deviceScaleFactor: 1.5, mobile: false });
    await shot('sheet-' + p);
    if (p === 'frame') {
      const c = await ev('SheetCheck()'); log(c.bad ? c.checked + ' drawings checked, ' + c.bad.length + ' bad' : c, c.bad && c.bad.length ? c.bad.slice(0, 20) : '');
      log('drawn directly', JSON.stringify(await ev('SheetMeasure(40)'))); log('from sprites, warming up', JSON.stringify(await ev('SheetMeasure(200, true)'))); log('from sprites, warm', JSON.stringify(await ev('SheetMeasure(100, true)')), JSON.stringify(await ev('Art.fast.stats()'))); log('from sprites, warm, as the game draws (no pixels read back)', JSON.stringify(await ev('SheetMeasure(120, true, false, false)'))); log('nothing drawn', JSON.stringify(await ev('SheetMeasure(60, true, true)'))); }
  }
};
