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
//   aircraft.png                           session 2: the 15 types at 8 headings in four liveries each (zoom 1), at night,
//                                          in the air with the shadow, at zoom 2; aircraft-full.png all of it bigger,
//                                          aircraft-zoom3.png close-ups
//   vehicles.png                           every vehicle at 8 headings, at night, a baggage train, the jet bridge
//                                          extending, people (every kind, variants, frames), a stand with its turnaround;
//                                          vehicles-full.png bigger
//   emblems.png                            the card logos and the emblems, the fins at zoom 4, the brands' signs
//   interiors.png                          session 2: the nine terminals with their roofs off (TerminalArt.interior) at
//                                          half and full equipment, at night, growing, close-ups, and TerminalArt.zones
//                                          overlaid as coloured outlines and dots
//   snow.png                               session 2: tiles, trees, structures and terminals of Sweden and Greece at snow
//                                          0, 0.5, 1
//   portraits.png                          sessions 3–4: 40 random people of the six countries (PortraitArt.random) in
//                                          every outfit and mood at 48 and 160 px, one face at nine moods, every hair
//                                          style, beard and pair of glasses
//   weather.png                            sessions 3–4: every weather of render/sky.js over a plain map at three t,
//                                          and Sky.light by the hour for Stockholm, Lapland and Athens in June and
//                                          December
// The session 2 sheets draw from sample tables in art-sheet-page.js (SpriteSheets) while data/aircraft.js,
// data/airlines.js and data/brands.js are not loaded.
// Then it draws every look alone (each structure × dir × stage × night × variant, each terminal × size × dir ×
// stage × growth × night, each tile × country × variant; the roofless terminals and snow on all of them) and reports
// any pixel outside the bounds of
// spec/contracts.md § 3, then every aircraft, vehicle, jet bridge and person against the size its module gives, then
// every portrait option and weather (LookSheets.check: errors, the same picture twice, the light of the north and the
// south); it prints the cost of a frame of Sky.draw at 1280 × 720 with every effect on (LookSheets.bench, when the
// weather sheet is drawn), the page's errors (there must be none) and each file's size. Keep the committed
// set in sky-hub/docs/art/ under about 2.6 MB. Look at every picture.
// Environment: ART_SHEETS=growth,terminals-dom draws only those sheets; ART_NOCHECK=1 skips the bounds check;
// ART_BITS=4 cuts the colours to 4 bits a channel (5 by default; the session 2 sheets are written with 256 colours); ART_SCALE=0.5 draws the zoom-1 sheets smaller.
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
  const DOCS = ['tiles', 'terrain-zoom', 'structures', 'structures-build', 'terminals', 'growth-brief', 'zoom-0.4', 'landscapes', 'files', 'aircraft', 'vehicles', 'emblems', 'interiors', 'snow', 'portraits', 'weather'];
  const PNG8 = ['aircraft', 'aircraft-full', 'aircraft-zoom3', 'vehicles', 'vehicles-full', 'emblems', 'interiors', 'snow', 'portraits', 'weather'];
  const docs = process.env.ART_SHEETS === 'docs';
  const only = docs ? DOCS : process.env.ART_SHEETS ? process.env.ART_SHEETS.split(',') : null;
  if (docs || process.env.ART_SCALE) await ev(`ArtSheet.setScale(${Number(process.env.ART_SCALE) || 0.5})`);
  let total = 0;
  for (const name of await ev('ArtSheet.names()')) {
    if (only && !only.includes(name)) continue;
    const t0 = Date.now();
    // the session 2 sheets as 256-colour PNGs (SpriteSheets.png8), the others with their colours cut to ART_BITS
    const data = PNG8.includes(name) ? await ev(`SpriteSheets.png8(${JSON.stringify(name)})`) : await ev(`ArtSheet.png(${JSON.stringify(name)}, ${Number(process.env.ART_BITS) || 5})`);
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
  if (!process.env.ART_NOCHECK) {
    const t0 = Date.now(), r = await ev('SpriteSheets.check()');
    if (typeof r === 'string') log('SPRITE CHECK FAILED: ' + r);
    else {
      log('sprites: ' + r.looks + ' looks drawn, ' + r.out.length + ' outside their size (' + (Date.now() - t0) + ' ms)');
      for (const o of r.out.slice(0, 60)) log('  OUTSIDE ' + o.name + ': left ' + o.left + ' right ' + o.right + ' top ' + o.top + ' bottom ' + o.bottom);
    }
  }
  if (!process.env.ART_NOCHECK) {
    const t0 = Date.now(), r = await ev('LookSheets.check()');
    if (typeof r === 'string') log('PORTRAIT/WEATHER CHECK FAILED: ' + r);
    else {
      log('portraits and weather: ' + r.looks + ' looks drawn, ' + r.problems.length + ' problems (' + (Date.now() - t0) + ' ms)');
      for (const p of r.problems.slice(0, 60)) log('  PROBLEM ' + p);
    }
  }
  if (!only || only.includes('weather')) {
    const r = await ev('LookSheets.bench(120)');
    log(typeof r === 'string' ? 'SKY BENCH FAILED: ' + r : 'Sky.draw at 1280×720, every effect on: ' + r.js + ' ms a frame (script), ' + r.flushed + ' ms with the drawing flushed, worst ' + r.worst + ' ms (' + r.frames + ' frames; an empty frame flushed in ' + r.empty + ' ms; each alone, flushed: ' + Object.entries(r.each).map(([k, v]) => k + ' ' + v).join(', ') + ' ms)');
  }
  const errs = await ev('ArtSheet.errors');
  log(errs.length ? 'ERRORS:\n  ' + errs.slice(0, 40).join('\n  ') : 'no drawing errors');
};
