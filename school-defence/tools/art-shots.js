'use strict';

// Pictures of the art sheet and the time a full battle takes to draw. A steps file of tools/cdp.js:
//   node --experimental-websocket tools/cdp.js school-defence/tools/art-shots.js <out-dir> --port 9341
// ART_PARTS="frame zombies" takes only those parts (see PARTS below), ART_S=1.4 draws bigger. Prints the errors of the page
// (cdp.js does), what SheetCheck found (no figure may throw or change the context) and, with the frame, the milliseconds
// for 40 zombies and 25 posts: the first weeks, and the last ones in the rain at night; the memory of the kept frames.
const path = require('path');
const { pathToFileURL } = require('url');
const PARTS = 'frame zombies late bosses posts masteries people world weather icons';

module.exports = async ({ page, ev, shot, log, send }) => {
  const url = pathToFileURL(path.resolve(__dirname, 'art-sheet.html')).href;
  const parts = (process.env.ART_PARTS || PARTS).split(' '),
    s = process.env.ART_S || 1,
    extra = process.env.ART_EXTRA || '';
  const measure = async (name, o) => log(name, JSON.stringify(await ev('SheetMeasure(' + JSON.stringify(o) + ')')));
  let first = true;
  await send('Emulation.setScrollbarsHidden', { hidden: true });
  for (const p of parts) {
    const size = p === 'frame' ? [873, 393] : [1360, 900],
      dpr = p === 'frame' ? 2 : 1.5,
      metrics = (height) => send('Emulation.setDeviceMetricsOverride', { width: size[0], height, deviceScaleFactor: dpr, mobile: false });
    await metrics(size[1]);
    await page(url + '?' + p + '#' + p + '&s=' + s + extra, first ? 1500 : 900);
    first = false;
    const h = await ev('document.documentElement.scrollHeight');
    if (p !== 'frame') await metrics(Math.min(5400, Math.max(200, h)));
    await shot('sheet-' + p);
    if (p !== 'frame') continue;
    const c = await ev('SheetCheck()');
    log(c.bad ? c.checked + ' drawings checked, ' + c.bad.length + ' bad' : c, c.bad && c.bad.length ? c.bad.slice(0, 20) : '');
    await measure('drawn directly', {});
    for (const late of [false, true]) {
      log(late ? 'the last weeks, rain and night' : 'the first weeks');
      await measure('  from sprites, warm, the pixels read back', { n: 300, fast: true, ready: true, late });
      log('  kept', JSON.stringify(await ev('Art.fast.stats()')));
      await measure('  from sprites, warm, as the game draws', { n: 300, fast: true, read: false, late });
      log('  kept', JSON.stringify(await ev('Art.fast.stats()')));
    }
    await measure('nothing drawn', { n: 60, nothing: true });
  }
};
