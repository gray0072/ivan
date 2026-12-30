'use strict';

// Starglass — shows a mission's map without the rules: a steps file for tools/cdp.js.
//   node starglass/tools/t.js tools/cdp.js starglass/tools/map-demo.js <outdir> --port 9341 --limit 200
// SHOTS (names, comma separated) takes only some; MISSION another map. Shots: home, middle, regent, trail (the way of a hero over two days),
// far (zoom 0.6), near (zoom 1.6), fog, phone, phone-fog, mini. Prints the painting time of a chunk and the frame time while dragging.
// `openMap` is a recipe for the console as well: it opens the map with plain lists, before the logic exists.
const openMap = (id) => `(() => { const m = MISSIONS['${id}'], b = MapBuild.build('${id}'); window.DEMO = b;
  MapView.open({ canvas: document.getElementById('map'), build: b, things: m.things, seen: null, on: {},
    heroes: [{ id: 'h1', who: 'ilva', side: 'you', x: m.start.x + 1, y: m.start.y, l: 0 }].concat(m.regent.captains.map((c, i) => ({ id: 'r' + i, who: c.who, side: 'regent', x: c.x, y: c.y, l: c.l, facing: -1 }))) }); return b.w; })()`;
const ready = `new Promise((r) => { const t0 = Date.now(), f = () => { if ((Ground.ready && Ground.stats.chunks) || Date.now() - t0 > 60000) r(Date.now() - t0); else setTimeout(f, 100); }; setTimeout(f, 400); })`;
const fog = (cx, cy, r) => `(() => { const b = DEMO, s = new Uint8Array(b.w * b.h); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const d = Math.hypot(x - ${cx}, y - ${cy}), e = Math.min(d, Math.hypot(x - 20, y - 33) + 2); s[y * b.w + x] = d < ${r} ? 2 : e < ${r} + 3.5 ? 1 : 0; } MapView.update({ seen: s }); })()`;

module.exports = async ({ page, desktop, phone, ev, shot, log, sleep, send }) => {
  const want = (process.env.SHOTS || '').split(',').filter(Boolean), id = process.env.MISSION || 'm1', yes = (n) => !want.length || want.includes(n);
  const at = async (x, y, z) => { await ev(`MapView.setZoom(${z}); MapView.centre(${x}, ${y})`); const ms = await ev(ready); await sleep(150); return ms; };
  if (['home', 'middle', 'regent', 'trail', 'far', 'near', 'fog', 'mini', 'drag', 'art'].some(yes)) {
    await desktop(1280, 720); await page('starglass', 700);
    log('map', await ev(openMap(id)));
    if (yes('home')) { log('home painted in ms', await at(16, 37, 1)); await shot('home'); }
    log('chunks', JSON.stringify(await ev('({ ...Ground.stats, mean: Ground.stats.ms / Ground.stats.chunks })')));
    if (yes('drag')) log('drag', JSON.stringify(await ev(`new Promise((r) => { const gaps = []; let n = 0, last = performance.now(); MapView.times.length = 0; const f = () => { const t = performance.now(); gaps.push(t - last); last = t; MapView.centre(14 + n * 0.12, 36 - n * 0.1); if (++n < 150) requestAnimationFrame(f); else { const s = (a) => { a = a.slice().sort((x, y) => x - y); return { median: +a[a.length >> 1].toFixed(1), p95: +a[Math.floor(a.length * 0.95)].toFixed(1), max: +a[a.length - 1].toFixed(1) }; }; r({ draw: s(MapView.times), gap: s(gaps), slice: +Ground.stats.slice.toFixed(1) }); } }; f(); })`)));
    if (yes('middle')) { await at(28, 24, 1); await shot('middle'); }
    if (yes('regent')) { await at(36, 11, 1); await shot('regent'); }
    if (yes('trail')) { await at(20, 34, 1); await ev(`MapView.trail([[11,41,1],[12,41,1],[13,40,1],[14,39,1],[15,39,1],[16,38,1],[17,37,1],[18,36,1],[19,35,1],[19,34,1],[20,33,1],[21,32,1],[22,32,1],[23,32,2],[24,31,2],[25,31,2],[26,30,2],[27,30,2]].map(([x, y, day]) => ({ x, y, day }))); MapView.ring({ x: 27, y: 30 })`); await sleep(300); await shot('trail'); await ev('MapView.trail(null); MapView.ring(null)'); }
    if (yes('far')) { await at(24, 26, 0.6); await shot('far'); }
    if (yes('near')) { await at(13, 37, 1.6); await shot('near'); }
    if (yes('fog')) { await ev(fog(12, 39, 8)); await at(18, 34, 1); await sleep(300); await shot('fog'); }
    if (yes('mini')) { await ev(`(() => { const c = document.createElement('canvas'); c.width = c.height = 240; c.id = 'mini'; c.className = 'demo-mini'; Object.assign(c.style, { position: 'fixed', right: '12px', bottom: '12px', zIndex: 9 }); document.body.append(c); MapView.minimap(c.getContext('2d'), 240, 240); })()`); await shot('mini'); }
    if (yes('art')) {                       // every thing on one sheet, twice its size
      await ev(`(() => { MapView.stop(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 10 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#a2abd2'; g.fillRect(0, 0, 1280, 720);
        const put = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); };
        [['observatory', 'you'], ['regency', 'regent'], ['regency', 'you']].forEach(([style, owner], i) => put(150 + i * 265, 236, 1.2, () => Art.object(g, 'castle', { style, owner })));
        ['ilva', 'yrsa', 'odo'].forEach((w, i) => put(860 + i * 95, 150, 1.8, () => Art.hero(g, w, { side: 'you' }))); put(1160, 160, 1.8, () => Art.hero(g, 'rusk', { side: 'regent' })); put(1010, 240, 1.2, () => Art.object(g, 'guard', {}));
        ['timber', 'stone', 'gold', 'glass', 'copper', 'stardust', 'frostsalt'].forEach((res, i) => { put(85 + i * 172, 405, 1.4, () => Art.object(g, 'working', { res, owner: i === 1 ? 'regent' : i % 2 ? undefined : 'you' })); put(60 + i * 75, 690, 1.6, () => Art.object(g, 'pile', { res })); });
        ['observatory', 'rootfolk', 'regency'].forEach((people, i) => put(90 + i * 165, 580, 1.4, () => Art.object(g, 'dwelling', { people, owner: i === 2 ? 'regent' : undefined })));
        ['tower', 'mill', 'workshop', 'shrine', 'portal', 'camp'].forEach((t, i) => put(560 + i * 125, 580, 1.4, () => Art.object(g, t, {}))); ['well', 'sign', 'chest', 'artifact'].forEach((t, i) => put(640 + i * 90, 690, 1.6, () => Art.object(g, t, {})));
        ['spruce', 'larch', 'birch', 'dead', 'rock', 'bush'].forEach((k, i) => put(990 + i * 52, 690, 1.2, () => SceneryArt.draw(g, k, i))); })()`);
      await shot('art');
    }
  }
  if (yes('phone') || yes('phone-fog')) {
    await phone(873, 393); await page('starglass', 700); await ev(openMap(id)); log('phone painted in ms', await at(16, 37, 1));
    if (yes('phone')) await shot('phone'); if (yes('phone-fog')) { await ev(fog(12, 39, 8)); await sleep(400); await shot('phone-fog'); }
  }
};
module.exports.openMap = openMap;
