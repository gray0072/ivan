'use strict';

// Sky Hub — tools/art-sheet.js: the review sheets of the game's drawings (render/palette, art, scenery, structures,
// terminals; art/landscapes and the flags; the icons). A steps file for tools/cdp.js (docs/testing.md; one Chrome at
// a time — a run may wait for another track's), from the repo root:
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/art-sheet.js [out-dir]
//   ART_SHEETS=docs ART_NOCHECK=1 node --experimental-websocket tools/cdp.js sky-hub/tools/art-sheet.js sky-hub/docs/art
//
// It opens sky-hub/tools/art-sheet.html (tools/art-sheet-page.js draws each sheet into a canvas) and writes into the
// out-dir (default: sky-hub-art in the system temp folder):
//   terrain-north.png, terrain-south.png   each country: a map patch, the ground colours, the tiles, the trees
//   terrain-zoom.png                       the six patches at zoom 0.4
//   tiles.png                              every country's tiles at zoom 1, without the patch
//   structures.png, structures-night.png   every structure at dir 0, the oriented ones at dir 1–3, variants
//   structures-build.png                   every structure at four construction stages
//   terminals-dom.png, -intl.png, -lcc.png the three sizes of a kind at the four dirs; terminals.png the nine at dir 0, 1
//   terminals-night.png, growth.png        the nine at night; growth small → medium → large by stage (growth-brief:
//                                          only the growth at dir 1)
//   zoom-0.4.png                           terminals and structures zoomed out, by day and night
//   landscapes.png                         the New game pictures
//   files.png                              the flags and the icons (a screenshot of the page)
// Then it draws every look alone (each structure × dir × stage × night × variant, each terminal × size × dir ×
// stage × growth × night, each tile × country × variant) and reports any pixel outside the bounds of
// spec/contracts.md § 3; it prints the page's errors (there must be none) and each file's size. Keep the committed
// set in sky-hub/docs/art/ under about 1.5 MB. Look at every picture.
// Environment: ART_SHEETS=growth,terminals-dom draws only those sheets; ART_NOCHECK=1 skips the bounds check;
// ART_BITS=4 cuts the colours to 4 bits a channel (5 by default); ART_SCALE=0.5 draws the zoom-1 sheets smaller.
// The committed set: ART_SHEETS=docs (a choice of sheets at ART_SCALE 0.5 by default, the tiles at zoom 1) with sky-hub/docs/art as the
// out-dir; the full set at zoom 1 goes to the temp folder for a closer look.

const fs = require('fs');
const path = require('path');
const os = require('os');

module.exports = async ({ page, desktop, ev, shot, sleep, log }) => {
  const out = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--')))[1] || path.join(os.tmpdir(), 'sky-hub-art');
  fs.mkdirSync(out, { recursive: true });
  const url = 'file:///' + path.join(__dirname, 'art-sheet.html').replace(/\\/g, '/') + '#none';
  await desktop(1400, 900);
  await page(url, 1500);
  log('loaded: ' + await ev(`[typeof ArtSheet, typeof StructureArt, typeof TerminalArt, typeof SceneryArt, typeof LandscapeArt, Object.keys(PALETTES).join(',')].join(' ')`));
  // the committed set (ART_SHEETS=docs): the sheets that say most, the zoom-1 ones drawn smaller to stay under 1.5 MB
  const DOCS = ['tiles', 'terrain-zoom', 'structures', 'structures-build', 'terminals', 'growth-brief', 'zoom-0.4', 'landscapes', 'files'];
  const docs = process.env.ART_SHEETS === 'docs';
  const only = docs ? DOCS : process.env.ART_SHEETS ? process.env.ART_SHEETS.split(',') : null;
  if (docs || process.env.ART_SCALE) await ev(`ArtSheet.setScale(${Number(process.env.ART_SCALE) || 0.5})`);
  let total = 0;
  for (const name of await ev('ArtSheet.names()')) {
    if (only && !only.includes(name)) continue;
    const t0 = Date.now();
    const data = await ev(`ArtSheet.png(${JSON.stringify(name)}, ${Number(process.env.ART_BITS) || 5})`);
    if (typeof data !== 'string' || !data.startsWith('data:image/png')) { log('FAILED ' + name + ': ' + String(data).slice(0, 300)); continue; }
    const buf = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
    fs.writeFileSync(path.join(out, name + '.png'), buf);
    total += buf.length;
    log(name + '.png ' + Math.round(buf.length / 1024) + ' KB (' + (Date.now() - t0) + ' ms)');
  }
  if (!only || only.includes('files')) {
    await desktop(1220, 430);
    await ev('ArtSheet.showFiles()');
    await sleep(600);
    const f = await shot('files');
    const n = fs.statSync(f).size;
    total += n;
    log('files.png ' + Math.round(n / 1024) + ' KB');
  }
  log('total ' + Math.round(total / 1024) + ' KB');
  if (!process.env.ART_NOCHECK) {
    const t0 = Date.now(), r = await ev('ArtSheet.checkBounds()');
    if (typeof r === 'string') log('BOUNDS CHECK FAILED: ' + r);
    else {
      log('bounds: ' + r.looks + ' looks drawn, ' + r.out.length + ' outside their bounds (' + (Date.now() - t0) + ' ms)');
      for (const o of r.out.slice(0, 60)) log('  OUTSIDE ' + o.name + ': left ' + o.left + ' right ' + o.right + ' top ' + o.top + ' bottom ' + o.bottom);
    }
  }
  const errs = await ev('ArtSheet.errors');
  log(errs.length ? 'ERRORS:\n  ' + errs.slice(0, 40).join('\n  ') : 'no drawing errors');
};
