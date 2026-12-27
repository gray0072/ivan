'use strict';

// City Builder — every building on one table: each look (building, level, variant) of render/sprites.js,
// render/sprites-city.js and render/sprites-fair.js on its lot at the game's zooms (near 2, normal 0.8, far 0.22 on a phone of pixel ratio 2) and as a
// toolbar icon, old and new side by side, and a mocked street with the new ones among the old, drawn by the game's own
// renderer. Run it after a change of a drawing and read the pictures: is it told from every other when it is small?
// A steps file for tools/cdp.js, from the repo's root (under a minute):
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/look-sheet.js <out-dir> --port 9342
//   ONLY=hall,clinic …    only the looks whose key starts so, bigger, on one sheet (while you draw one)
//   NEAR=4 …              with ONLY: how much bigger
//   PICTURES=0 …          only the checks
//
// It prints and checks: "FAIL" when a drawing touches the edge of its image (it is cut there: raise its SPRITE_HEIGHT, or
// keep it inside its lot), when an image is empty, when a height leaves more than SLACK px of nothing over the drawing, or
// when a drawing takes longer than SLOW ms. Then the memory of all the looks at the largest zoom of a phone (pixel ratio
// 3), the old ones and all, and the slowest drawings. A look missing from LOOKS below but known to SPRITE_HEIGHT fails too.
// The looks that are not in data/buildings.js yet get a stand-in there, in this page only.

const SLACK = 12, SLOW = 8;
// drawn for the table and for a tool's icon only: several pictures in one, so its time and its memory do not count
const SETS = ['worldFairFull'];

// key, tiles, and whether it was there before plan 2; the rows are the sheets' groups
const LOOKS = {
  homes: [['house', 1, 1, 'old', 1], ['house', 1, 1, 'old', 2], ['house', 1, 1, 'old', 3], ['house', 1, 1, 'new', 4],
    ['office', 1, 1, 'new'], ['office2', 1, 1, 'new'], ['office3', 1, 1, 'new'], ['hotel', 1, 1, 'new'], ['hotel2', 1, 1, 'new'], ['tvTower', 1, 1, 'new']],
  small: [['shop', 1, 1, 'old'], ['shop2', 1, 1, 'old'], ['shop3', 1, 1, 'new'], ['park', 1, 1, 'old'], ['park2', 1, 1, 'old'], ['park3', 1, 1, 'new'],
    ['embankment', 1, 1, 'old'], ['beach', 1, 1, 'new'], ['sapling', 1, 1, 'new'], ['forest', 1, 1, 'old']],
  services: [['fireStation', 2, 2, 'old'], ['fireStation2', 2, 2, 'old'], ['school', 2, 2, 'old'], ['school2', 2, 2, 'old'],
    ['hall', 2, 2, 'new'], ['hall2', 2, 2, 'new'], ['hall3', 2, 2, 'new'], ['clinic', 2, 2, 'new'], ['clinic2', 2, 2, 'new']],
  work: [['factory', 2, 2, 'old'], ['factory2', 2, 2, 'old'], ['factory3', 2, 2, 'new'], ['harbour', 2, 2, 'new'], ['harbour2', 2, 2, 'new'], ['ruins', 2, 2, 'old']],
  sights: [['stadium', 3, 3, 'old'], ['stadium2', 3, 3, 'old'], ['amusement', 3, 3, 'new'], ['zoo', 3, 3, 'new']],
  airports: [['airport', 4, 8, 'old'], ['airport2', 4, 8, 'old']],
  // render/sprites-fair.js (plan 3): the fair's grounds, alone and with its halls, each hall and its lawn, the square, the station with its two trains
  fair: [['worldFair', 6, 2, 'new'], ['worldFairFull', 6, 2, 'new'], ['station', 4, 2, 'new'], ['stationDay', 4, 2, 'new'], ['oldTown', 1, 1, 'new'],
    ...['Towers', 'Machines', 'Ideas', 'Guests', 'Gardens', 'Shores'].flatMap((k) => [['fair' + k, 1, 2, 'new'], ['lawn' + k, 1, 2, 'new']])]
};

// runs in the page
const PAGE = `(() => {
  const LOOKS = ${JSON.stringify(LOOKS)}, PAD = Scene.PAD;
  const all = [];
  for (const g in LOOKS) for (const [key, w, h, age, level] of LOOKS[g]) {
    const n = key === 'forest' ? 8 : SPRITE_VARIANTS[key] || 1;
    for (let v = 0; v < n; v++) all.push({ group: g, key, w, h, age, level: level || 0, variant: v, n, name: key + (level ? ' ' + level : '') });
  }
  for (const l of all) if (!BUILDINGS[l.key]) BUILDINGS[l.key] = { name: l.key, w: l.w, h: l.h, price: 0, upkeep: 0, unlock: 0, desc: '' };
  makeLevels();
  const heightOf = (l) => l.key === 'forest' ? SPRITE_HEIGHT.forest : spriteHeight(l.key, l.level);
  const paint = (g, l) => l.key === 'forest' ? drawForest(g, l.variant) : drawBuildingSprite(g, l.key, l.level, l.variant, l.w, l.h);
  // the image the renderer keeps of a look (sprite() of render/render.js), at s device px per world px
  function image(l, s) {
    const height = heightOf(l), img = document.createElement('canvas');
    img.width = Math.ceil(((l.w + l.h) * TILE_HW + PAD * 2) * s);
    img.height = Math.ceil(((l.w + l.h) * TILE_HH + height + PAD * 2) * s);
    const g = img.getContext('2d', { willReadFrequently: true });
    g.setTransform(s, 0, 0, s, (l.h * TILE_HW + PAD) * s, (height + PAD) * s);
    const t0 = performance.now();
    paint(g, l);
    g.getImageData(0, 0, 1, 1);
    return { img, g, ms: performance.now() - t0 };
  }
  function check() {
    // (the normal zoom there is 0.8 × 2.5 = 2 device px per world px)
    const fails = [], times = [], step = Math.pow(2, Math.round(Math.log2(ZOOM_MAX * Math.min(3, MAX_DPR)) * 4) / 4);
    const known = new Set(all.map((l) => l.key));
    for (const k in SPRITE_HEIGHT) if (!known.has(k)) fails.push(k + ': not in LOOKS of tools/look-sheet.js');
    let old = 0, fresh = 0, oldN = 0, newN = 0;
    for (const l of all) {
      const s = 2, { img, g } = image(l, s), W = img.width, H = img.height, d = g.getImageData(0, 0, W, H).data;
      const a = (x, y) => d[(y * W + x) * 4 + 3];
      const name = l.name + (l.n > 1 ? ' variant ' + l.variant : ''), cut = [];
      let top = -1;
      for (let y = 0; y < H && top < 0; y++) for (let x = 0; x < W; x++) if (a(x, y) > 40) { top = y; break; }
      if (top < 0) { fails.push(name + ': nothing is drawn'); continue; }
      for (let x = 0; x < W; x++) { if (a(x, 0)) cut[0] = 'top'; if (a(x, H - 1)) cut[1] = 'bottom'; }
      for (let y = 0; y < H; y++) { if (a(0, y)) cut[2] = 'left'; if (a(W - 1, y)) cut[3] = 'right'; }
      if (cut.length) fails.push(name + ': cut at the ' + cut.filter(Boolean).join(', '));
      // above the lot's back corner by this much; the rest of the height is empty
      const slack = Math.round(top / s - PAD);
      if (l.age === 'new' && slack > ${SLACK}) fails.push(name + ': ' + slack + ' px of nothing over it (SPRITE_HEIGHT ' + heightOf(l) + ')');
      if (${JSON.stringify(SETS)}.includes(l.key)) continue;
      // its cost at the largest zoom on a phone of pixel ratio 3: the middle one of three
      const runs = [0, 1, 2].map(() => image(l, step)).sort((p, q) => p.ms - q.ms), big = runs[1];
      const mb = big.img.width * big.img.height * 4 / 1048576;
      if (l.age === 'old') { old += mb; oldN++; } else { fresh += mb; newN++; }
      times.push([+big.ms.toFixed(1), name, +mb.toFixed(1), slack]);
      if (big.ms > ${SLOW}) fails.push(name + ': ' + big.ms.toFixed(1) + ' ms to draw');
    }
    times.sort((p, q) => q[0] - p[0]);
    return { fails, step: +step.toFixed(2), old: Math.round(old), all: Math.round(old + fresh), normal: Math.round((old + fresh) * 4 / step / step), oldN, allN: oldN + newN, slowest: times.slice(0, 8), slack: all.filter((l) => l.age === 'new' && !l.variant).map((l) => l.name + ' ' + (times.find((t) => t[1].split(' variant')[0] === l.name) || [])[3]) };
  }

  // ---------- the sheets ----------
  let cv = null, c = null;
  function begin(w, h) {
    if (cv) cv.remove();
    cv = document.createElement('canvas');
    const r = devicePixelRatio;
    cv.width = w * r; cv.height = h * r;
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:' + w + 'px;height:' + h + 'px';
    document.body.appendChild(cv);
    c = cv.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0);
    c.fillStyle = '#86bf4f'; c.fillRect(0, 0, w, h);
    c.font = '12px sans-serif'; c.textAlign = 'center';
  }
  // a look with its lot's back corner so that the picture's box starts at (x, y), at a zoom; a road runs along its front
  function put(l, x, y, zoom) {
    const r = devicePixelRatio, { img } = image(l, zoom * r), height = heightOf(l);
    const X = x + (l.h * TILE_HW + PAD) * zoom, Y = y + (height + PAD) * zoom;
    c.save(); c.translate(X, Y); c.scale(zoom, zoom);
    flat(c, 0, l.h, l.w, l.h + 0.45, 0, '#62666b');
    c.restore();
    c.drawImage(img, x, y, img.width / r, img.height / r);
  }
  const boxOf = (l, z) => [((l.w + l.h) * TILE_HW + PAD * 2) * z, ((l.w + l.h) * TILE_HH + heightOf(l) + PAD * 2) * z];
  function rows(list, w, near, small) {
    // the looks side by side, standing on one line; under each its name, normal, far and the icon
    let x = 12, y = 12, line = [];
    const flush = () => {
      const tall = Math.max(...line.map((e) => e.b[1])), normal = small ? Math.max(...line.map((e) => boxOf(e.l, 0.8)[1])) : 0;
      for (const e of line) {
        put(e.l, e.x + (e.wide - e.b[0]) / 2, y + tall - e.b[1], near);
        const m = e.x + e.wide / 2, Y = y + tall + 14 * near;
        c.fillStyle = e.l.age === 'new' ? '#b3261e' : '#1b2a10'; c.fillText(e.l.name + (e.l.age === 'new' ? ' · new' : ''), m, Y + 14);
        if (!small) continue;
        const b8 = boxOf(e.l, 0.8), b2 = boxOf(e.l, 0.22), left = m - (b8[0] + b2[0] + 50) / 2;
        put(e.l, left, Y + 22 + normal - b8[1], 0.8);
        put(e.l, left + b8[0] + 6, Y + 22 + normal - b2[1], 0.22);
        icon(e.l, left + b8[0] + b2[0] + 12, Y + 22 + normal - 38, 32);
      }
      y += tall + 14 * near + 22 + (small ? normal + 16 : 0) + 8;
      x = 12; line = [];
    };
    for (const l of list) {
      const b = boxOf(l, near), wide = Math.max(b[0] + 14 * near, small ? boxOf(l, 0.8)[0] + boxOf(l, 0.22)[0] + 52 : 0);
      if (x + wide > w - 8 && line.length) flush();
      line.push({ l, x, b, wide });
      x += wide + 10;
    }
    if (line.length) flush();
    return y;
  }
  // Renderer.toolIcon draws a building's first version, a house of level 2; a level's look has its own key, so it works for all
  function icon(l, x, y, size) {
    if (l.key === 'forest' || l.key === 'ruins' || (l.key === 'house' && l.level !== 2)) return;
    c.fillStyle = '#1d2b3a'; c.fillRect(x - 3, y - 3, size + 6, size + 6);
    c.drawImage(Renderer.toolIcon(l.key, size), x, y, size, size);
  }
  // measured first, then drawn on a canvas of that size
  function sheet(list, w, near, small) { begin(w, 10); const h = Math.ceil(rows(list, w, near, small)); begin(w, h); rows(list, w, near, small); return h; }
  function icons(w) {
    const list = all.filter((l) => l.variant === 0 && l.key !== 'forest' && l.key !== 'ruins' && !(l.key === 'house' && l.level !== 2));
    const h = 24 + Math.ceil(list.length / Math.floor(w / 72)) * 118;
    begin(w, h);
    c.fillStyle = '#1d2b3a'; c.fillRect(0, 0, w, h);
    c.font = '10px sans-serif';
    list.forEach((l, i) => {
      const n = Math.floor(w / 72), x = 6 + (i % n) * 72, y = 10 + Math.floor(i / n) * 118;
      icon(l, x + 10, y, 44); icon(l, x + 16, y + 52, 32);
      c.fillStyle = l.age === 'new' ? '#ffd54f' : '#dfe7ef'; c.fillText(l.key, x + 32, y + 100);
    });
    return h;
  }
  // every look at the smallest zoom, in rows on the grass: is each told from the others?
  function far(w) {
    const list = all.filter((l) => l.variant < 2);
    begin(w, 10);
    const go = () => { let x = 10, y = 14, tall = 0; for (const l of list) { const b = boxOf(l, 0.22); if (x + b[0] > w - 10) { x = 10; y += 64; } put(l, x, y + 54 - b[1], 0.22); x += b[0] + 10; } return y + 66; };
    const h = go(); begin(w, h); go();
    return h;
  }

  // ---------- the street ----------
  // two streets by the river with the old and the new, in a city of the game (not saved); 'x' marks a road
  function street() {
    if (cv) { cv.remove(); cv = null; }
    Math.random = seededRandom(11);
    I18N.set('en'); setSound(false); Storage.clearCity();
    newCity('medium', 7);
    const hy = city.highwayY;
    city.cheatUnlockAll = true; city.money = 1e7;
    for (let y = hy - 9; y <= hy + 9; y++) for (let x = 5; x <= 26; x++) if (city.terrain[idx(x, y)] === T_FOREST) city.terrain[idx(x, y)] = T_GRASS;
    const add = (type, x, y, level = 0, variant = 0) => {
      const d = BUILDINGS[type];
      for (let v = y; v < y + d.h; v++) for (let u = x; u < x + d.w; u++) if (!inMap(u, v) || run.occ[idx(u, v)] || isRoad(u, v) || city.terrain[idx(u, v)] === T_WATER) return;
      const b = { id: city.nextId++, type, x, y, level, residents: 0, workers: 0, happy: 80, happyMonths: 0, sadMonths: 0, damaged: false, fire: 0, ruin: false, connected: true, variant, up: false };
      city.buildings.push(b); run.byId.set(b.id, b);
      for (let v = y; v < y + d.h; v++) for (let u = x; u < x + d.w; u++) run.occ[idx(u, v)] = b.id;
    };
    for (const y of [hy - 3, hy, hy + 3, hy + 6]) applyLine('road', lineTiles(7, y, 25, y));
    for (const x of [7, 16, 25]) applyLine('road', lineTiles(x, hy - 3, x, hy + 6));
    const row = (y, x, list) => { for (const e of list) { const [type, level, variant] = [].concat(e); if (type) add(type, x, y, level || 0, variant || 0); x += type ? BUILDINGS[type].w : 1; } };
    row(hy - 6, 8, ['amusement', 'zoo', '', '', '', 'stadium2', 'stadium']);
    row(hy - 5, 14, ['hall2']);
    row(hy - 5, 23, ['school2']);
    row(hy - 2, 8, [['house', 3, 1], ['house', 4, 1], 'office', 'office2', ['office3', 0, 1], 'tvTower', 'hotel2', ['house', 4, 2]]);
    row(hy - 1, 8, [['house', 2, 3], 'park3', 'shop2', ['shop3', 0, 2], ['house', 2, 5], ['hotel', 0, 1], ['house', 3, 6], 'park']);
    row(hy - 2, 17, ['shop3', ['house', 3, 4], 'hotel', ['house', 2, 1], ['house', 3, 2], ['office3', 0, 0], ['office2', 0, 2], ['house', 4, 5]]);
    row(hy - 1, 17, [['house', 1, 5], ['house', 2, 0], 'sapling', ['house', 1, 6], ['shop', 0, 2], 'park2', ['office', 0, 2], ['hotel2', 0, 1]]);
    row(hy + 1, 8, ['hall3', 'clinic2', 'fireStation2', 'school', '', 'clinic', 'factory3', 'factory', 'factory2']);
    row(hy + 4, 8, [['house', 1, 1], ['house', 2, 6], ['shop', 0, 3], ['house', 1, 2], ['house', 4, 0], ['house', 3, 3], 'park3', ['shop3', 0, 3]]);
    row(hy + 5, 8, [['house', 1, 4], 'sapling', ['house', 1, 7], 'park', ['house', 2, 2], ['shop', 0, 1], ['house', 2, 7], ['house', 1, 0]]);
    row(hy + 4, 17, ['hall', 'fireStation', 'factory3', 'clinic']);
    // on the real shore: the two harbours where the water is before them, beaches and a wall along the rest
    const water = (x, y) => inMap(x, y) && city.terrain[idx(x, y)] === T_WATER;
    const ports = ['harbour', 'harbour2'];
    let at = null;
    for (let y = hy + 8; y < MAP_SIZE - 3; y++) for (let x = 2; x < 30 && ports.length; x++) {
      if (!water(x, y + 2) || !water(x + 1, y + 2) || water(x, y) || water(x + 1, y) || water(x, y + 1) || water(x + 1, y + 1) || run.occ[idx(x, y)] || run.occ[idx(x + 1, y)]) continue;
      for (const [u, v] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) city.terrain[idx(u, v)] = T_GRASS;
      add(ports.shift(), x, y); at = at || [x, y];
    }
    let n = 0;
    if (at) for (let y = at[1] - 6; y < at[1] + 12; y++) for (let x = Math.max(0, at[0] - 8); x < at[0] + 10; x++) {
      if (!inMap(x, y) || water(x, y) || !nextToWater(x, y) || run.occ[idx(x, y)]) continue;
      const sides = DIRS.reduce((m, [dx, dy], k) => m + (water(x + dx, y + dy) ? 1 << k : 0), 0);
      city.terrain[idx(x, y)] = T_GRASS;
      add(++n % 6 > 3 ? 'embankment' : 'beach', x, y, 0, sides + 16 * (n % 2));
    }
    run.linksDirty = true;
    preview = true; overlayOn = false;
    startPlaying();
    run.speed = 0;
    const css = document.createElement('style');
    css.textContent = '#hud, #alerts, #toolbar, #steps, #banner, .moreTools, #tip { display: none !important }';
    document.head.appendChild(css);
    refreshStats();
    // every building as if it stood on the road and its people were happy: no signs over them
    for (const b of city.buildings) { b.connected = true; b.happy = 80; }
    run.rev++;
    return [hy].concat(at || []);
  }
  window.LookSheet = { all, check, sheet, icons, far, street };
  return all.length;
})()`;

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send }) => {
  let fails = 0;
  const call = async (js) => { const r = await ev(js); if (typeof r === 'string' && r.startsWith('EXC')) { fails++; log('FAIL ' + js.slice(0, 60) + ': ' + r); } return r; };
  // a sheet w px wide and as tall as it comes, at pixel ratio r
  const picture = async (name, w, js, r = 1) => {
    const size = (h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: r, mobile: false });
    await size(900);
    const h = await call(js);
    if (typeof h !== 'number') return;
    await size(h);
    await call(js);
    await shot(name);
  };
  await desktop(1500, 900);
  await page('city-builder', 800);
  log(await call(PAGE) + ' looks');

  if (process.env.ONLY) {
    const keys = process.env.ONLY.split(',');
    await picture('only', 1500, `LookSheet.sheet(LookSheet.all.filter((l) => ${JSON.stringify(keys)}.some((k) => l.name.startsWith(k)) && (l.variant < ${+(process.env.VARIANTS || 1)})), 1500, ${+(process.env.NEAR || 4)}, true)`);
  }
  const r = await call('LookSheet.check()');
  if (r && r.fails) {
    for (const f of r.fails) { fails++; log('FAIL ' + f); }
    log('memory of all looks at the largest zoom of a phone (' + r.step + ' px per px): before ' + r.old + ' MB in ' + r.oldN + ' images, now ' + r.all + ' MB in ' + r.allN + '; at the normal zoom 0.8: ' + r.normal + ' MB');
    log('slowest to draw there (ms, look, MB): ' + r.slowest.map((t) => t.slice(0, 3).join(' · ')).join(' | '));
    if (r.slack.length) log('empty px over the new ones: ' + r.slack.join(', '));
  }
  if (!process.env.ONLY && process.env.PICTURES !== '0') {
    for (const g in LOOKS) await picture('sheet-' + g, 1920, `LookSheet.sheet(LookSheet.all.filter((l) => l.group === '${g}' && l.variant === 0), 1920, ${g === 'airports' ? 1 : 2}, true)`);
    await picture('sheet-variants', 1500, `LookSheet.sheet(LookSheet.all.filter((l) => l.age === 'new' && l.n > 1), 1500, 1.1, false)`);
    await picture('sheet-icons', 800, 'LookSheet.icons(800)', 2);
    await picture('sheet-far', 700, 'LookSheet.far(700)', 2);
    await desktop(1500, 900);
    const [hy, sx, sy] = [].concat(await call('LookSheet.street()'));
    if (typeof hy === 'number') {
      const look = async (name, u, v, zoom) => { await call(`Renderer.centerOn(${u}, ${v}, ${zoom}); 0`); await sleep(450); await shot(name); };
      await look('street-normal', 16.5, hy - 0.5, 1.1);
      if (sx) await look('street-shore', sx + 2, sy + 1, 1.4);
      await phone(844, 390);
      await sleep(300);
      await look('street-phone', 14, hy - 1, 0.8);
      await look('street-far', 16.5, hy, 0.22);
    }
  }
  if (fails) throw new Error('FAIL: ' + fails);      // tools/cdp.js then ends with exit code 1
  log('every look is whole');
};
