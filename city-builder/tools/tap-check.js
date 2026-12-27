'use strict';

// City Builder — does a tap open the building that is under the finger? A village, a city and a metropolis played by the bot
// (tools/bot.js, `careful`, medium, seed 3), on a phone and on a desktop, in several places of each. The check paints the
// buildings and trees once more by itself, each in a colour of its own, back to front, so it knows what is seen at every
// pixel without asking the game's own answer (Pick.at). Then it taps, with real touches and clicks:
//   - the middle of what can be seen of a building: at least 95 % open the right card
//   - the grass beside the buildings: nothing opens; and trees that stand before a building: nothing either
//   - the signs over the buildings: what the sign is about opens
//   - on the desktop, that moving the mouse marks the building the click then opens, and the Bulldozer marks and takes the same
//   - on the phone, that the Bulldozer marks first and takes it with the second tap
// A steps file for tools/cdp.js — run it from the repo's root:
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/tap-check.js <out-dir> --port 9341 --limit 200
//   STAGES=village,metropolis …   DEVICES=phone,desktop …   only some of them;  TAPS=40 …  so many taps on buildings for each of them
//   GAME=<path of another copy of city-builder/index.html> …      an older version, to compare

const path = require('path');
const { saveAt } = require('./bot');

const MONTHS = { village: 14, city: 100, metropolis: 245 };
const STAGES = (process.env.STAGES || Object.keys(MONTHS).join()).split(',');
const TAPS = +process.env.TAPS || 40;
const GAME = process.env.GAME ? 'file:///' + path.resolve(process.env.GAME).replace(/\\/g, '/') : 'city-builder';
const NEED = 0.95;

// In the page: what can be seen now, in CSS px. { buildings: [[x, y, id, px]], ground, trees, signs: [[x, y, id]] }
const SEEN = `(() => {
  const W = innerWidth, H = innerHeight, k = Renderer.cam.zoom, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }), one = document.createElement('canvas'), q = one.getContext('2d', { willReadFrequently: true });
  one.width = Math.ceil(460 * k) + 8; one.height = Math.ceil(620 * k) + 8;
  const X = (wx) => (wx - Renderer.cam.x) * k + W / 2, Y = (wy) => (wy - Renderer.cam.y) * k + H / 2;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  Scene.list.forEach((o, i) => {
    if (X(o.x1) < 0 || X(o.x0) > W || Y(o.y1) < 0 || Y(o.y0) > H) return;
    const b = o.b, n = b ? i + 1 : 60000, ox = Math.round(o.h * 32 * k) + 4, oy = Math.round((o.height + 10) * k) + 4;
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, one.width, one.height);
    q.setTransform(k, 0, 0, k, ox, oy);
    if (b) { const look = o.look || Scene.lookOf(b); drawBuildingSprite(q, look, look === 'house' ? b.level : 0, b.variant % (SPRITE_VARIANTS[look] || 1), o.w, o.h); }
    else if (o.young) drawSapling(q, o.variant % 3); else drawForest(q, o.variant);
    // (a shadow is not the building: only what covers the ground counts)
    const px = q.getImageData(0, 0, one.width, one.height), d = px.data;
    for (let p = 0; p < d.length; p += 4) { const on = d[p + 3] > 140; d[p] = n >> 8; d[p + 1] = n & 255; d[p + 2] = 77; d[p + 3] = on ? 255 : 0; }
    q.putImageData(px, 0, 0);
    g.drawImage(one, Math.round(X((o.x - o.y) * 32) - ox), Math.round(Y((o.x + o.y) * 16) - oy));
  });
  const d = g.getImageData(0, 0, W, H).data, id = new Int32Array(W * H);
  for (let i = 0; i < id.length; i++) id[i] = d[i * 4 + 2] === 77 ? d[i * 4] * 256 + d[i * 4 + 1] : 0;
  // the signs lie over the buildings
  const signs = [], r = clamp(16 / k, 10, 40) * k * 0.82, asks = Wishes.signs(null);
  const over = [...Scene.marked.filter((b) => !b.fire).map((b) => [b, 'mark']), ...(asks ? asks.list.map(([b]) => [b, 'wish']) : []), ...Scene.full.map((b) => [b, 'full'])];
  for (const [b, kind] of over) {
    const t = def(b), x = X((b.x - b.y + (t.w - t.h) / 2) * 32), y = Y((b.x + b.y + (t.w + t.h) / 2) * 16 - Scene.heightOf(b) - 14);
    signs.push([Math.round(x), Math.round(y), b.id, kind]);
    for (let v = Math.max(0, Math.floor(y - r - 2)); v < Math.min(H, y + r + 2); v++) for (let u = Math.max(0, Math.floor(x - r - 2)); u < Math.min(W, x + r + 2); u++) id[v * W + u] = -1;
  }
  // (a tap close to a button is the button's, for a finger the browser sees to it)
  const free = (x, y) => [[0, 0], [-16, 0], [16, 0], [0, -16], [0, 16], [-11, -11], [11, -11], [-11, 11], [11, 11]].every(([u, v]) => { const e = document.elementFromPoint(clamp(x + u, 0, W - 1), clamp(y + v, 0, H - 1)); return !!e && e.id === 'game'; });
  // well inside: the pixels round it are the same thing (a finger is no needle)
  const inside = (x, y, n, m) => { if (x < m || y < m || x >= W - m || y >= H - m) return false; for (const [u, v] of [[-m, 0], [m, 0], [0, -m], [0, m], [0, 0]]) if (id[(y + v) * W + x + u] !== n) return false; return true; };
  const parts = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = id[y * W + x]; if (n > 0 && n < 60000) { const p = parts.get(n) || parts.set(n, { x: 0, y: 0, c: 0 }).get(n); p.x += x; p.y += y; p.c++; } }
  const buildings = [], ground = [], trees = [];
  for (const [n, p] of parts) {
    const o = Scene.list[n - 1], cx = p.x / p.c, cy = p.y / p.c;
    let best = null, far = Infinity;
    for (let y = Math.max(0, Math.floor(Y(o.y0))); y < Math.min(H, Y(o.y1)); y++) for (let x = Math.max(0, Math.floor(X(o.x0))); x < Math.min(W, X(o.x1)); x++) {
      const at = Math.hypot(x - cx, y - cy);
      if (at < far && inside(x, y, n, 2)) { far = at; best = [x, y]; }
    }
    if (best && p.c >= 40 && free(...best)) buildings.push([...best, o.b.id, p.c]);
  }
  for (let y = 6; y < H; y += 7) for (let x = 6; x < W; x += 7) {
    const n = id[y * W + x], t = Renderer.tileAt(x, y);
    if (!t || (n !== 0 && n !== 60000) || !inside(x, y, n, 3) || !free(x, y)) continue;
    const near = city.buildings.some((b) => Math.abs(b.x - t.x) < 4 && Math.abs(b.y - t.y) < 4);
    if (n === 0 && near && !buildingAt(t.x, t.y)) ground.push([x, y]);
    if (n === 60000 && near) trees.push([x, y]);
  }
  return { buildings, ground, trees, signs: signs.filter(([x, y]) => x > 0 && y > 0 && x < W && y < H && free(x, y)) };
})()`;

module.exports = async ({ page, phone, desktop, ev, shot, tap, click, send, sleep, log }) => {
  const saves = {}, rows = [];
  let fails = 0;
  const begun = Date.now();
  for (const s of STAGES) saves[s] = saveAt('careful', 'medium', 3, MONTHS[s]).save;
  const some = (list, n) => { const step = Math.max(1, list.length / n), out = []; for (let k = 0; k < list.length && out.length < n; k += step) out.push(list[Math.floor(k)]); return out; };
  const judge = (ok, text) => { if (!ok) fails++; log((ok ? 'ok   ' : 'FAIL ') + text); };
  const opened = `(Info.building ? Info.building.id : 0)`;
  const frame = () => ev(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))`);

  for (const device of (process.env.DEVICES || 'phone,desktop').split(',')) for (const stage of STAGES) {
    if (device === 'phone') await phone(390, 844); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }      // (a phone before it leaves the mouse a finger)
    await ev(`typeof state === 'undefined' || (state = 'menu', preview = true)`);
    await page(GAME, 300);
    await ev(`state = 'menu'; preview = true; localStorage.setItem('cityBuilder.save.v1', ${JSON.stringify(saves[stage])}); localStorage.setItem('cityBuilder.lang', 'en')`);
    await page(GAME, 900);
    await ev(`document.getElementById('continueBtn').click(); run.speed = 0; city.floodNext = null; for (const b of city.buildings) b.fire = 0; run.rev++; city.told = new Proxy({}, { get: () => ({ at: 1e9, on: true }) }); refreshStats()`);
    await sleep(600);
    const press = device === 'phone' ? tap : click, name = stage + ' on a ' + device;
    const count = { house: [0, 0], ground: [0, 0], tree: [0, 0], sign: [0, 0], mark: [0, 0], take: [0, 0] }, wrong = [];
    const spots = await ev(`(() => { const h = city.buildings.filter((b) => b.type !== 'embankment'), at = (k) => [h[Math.floor(k * (h.length - 1))].x, h[Math.floor(k * (h.length - 1))].y]; const z = isCoarsePointer ? ZOOM_START_PHONE : ZOOM_START; return [[...at(0.5), z], [...at(0.15), z], [...at(0.85), z * 0.6]]; })()`);
    for (const [u, v, zoom] of spots) {
      await ev(`closeCards(); Toolbar.pick(null); Renderer.centerOn(${u}, ${v}, ${zoom})`);
      await sleep(250);
      const seen = await ev(SEEN);
      if (typeof seen === 'string') { judge(false, name + ': ' + seen); continue; }
      const go = async (kind, list, want) => {
        for (const [x, y, id, what] of list) {
          await press(x, y);
          // the answer, and all as it was before the tap (a card may have moved the map, a wish has taken a tool)
          const got = await ev(`(() => { const r = ${kind === 'sign' && what === 'wish' ? `(Info.building || Title.isOpen || Toolbar.tool || pending) ? ${id} : 0` : opened};
            closeCards(); clearPlacing(); Toolbar.pick(null); Renderer.centerOn(${u}, ${v}, ${zoom}); return r; })()`);
          count[kind][1]++;
          if (got === (want ? id : 0)) count[kind][0]++; else wrong.push(kind + ' ' + (id || '') + ' at ' + x + ',' + y + ' gave ' + got);
        }
      };
      const share = Math.ceil(TAPS / spots.length), known = await ev(`typeof Pick !== "undefined"`);
      await go('house', some(seen.buildings, share), true);
      await go('ground', some(seen.ground, 5), false);
      await go('tree', some(seen.trees, 3), false);
      await go('sign', some(seen.signs, 4), true);
      if (!known) continue;
      // what is marked is what is meant: with the empty hand and with the Bulldozer
      for (const tool of ['', 'bulldoze']) for (const [x, y, id] of some(seen.buildings, 5)) {
        await ev(`closeCards(); Toolbar.pick(${tool ? `'bulldoze'` : 'null'})`);
        if (device === 'phone') { if (!tool) continue; await press(x, y); } else await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        await frame();
        const got = await ev(`(() => { const m = currentView().mark; return m ? m.id : 0; })()`);
        count.mark[1]++;
        if (got === id) count.mark[0]++; else wrong.push('mark ' + (tool || 'hand') + ' ' + id + ' at ' + x + ',' + y + ' gave ' + got);
      }
      // (it is taken in a copy: the city is put back)
      const last = some(seen.buildings, 3).pop();
      if (last) {
        await ev(`Toolbar.pick('bulldoze'); city.money = 1e6; window.had = city.buildings.length`);
        await press(last[0], last[1]);
        if (device === 'phone') { const still = await ev(`city.buildings.length === had`); if (!still) wrong.push('the first tap of the Bulldozer took it'); await press(last[0], last[1]); }
        const gone = await ev(`!run.byId.has(${last[2]}) && city.buildings.length === had - 1`);
        count.take[1]++;
        if (gone) count.take[0]++; else wrong.push('the Bulldozer did not take ' + last[2]);
        await ev(`Toolbar.pick(null)`);
      }
    }
    await shot('tap-' + stage + '-' + device);
    const all = ([a, b]) => a + ' / ' + b;
    judge(count.house[0] >= count.house[1] * NEED && count.house[1] >= Math.min(TAPS, 10), name + ': buildings ' + all(count.house));
    for (const k of ['ground', 'tree', 'sign', 'mark', 'take']) if (count[k][1]) judge(count[k][0] === count[k][1], name + ': ' + { ground: 'grass that opens nothing', tree: 'trees that open nothing', sign: 'signs', mark: 'marked as meant', take: 'taken by the Bulldozer' }[k] + ' ' + all(count[k]));
    if (wrong.length) log('     ' + wrong.slice(0, 6).join('; '));
    rows.push([name, all(count.house)]);
    // what a tap and a moving mouse cost
    const cost = await ev(`typeof Pick === "undefined" ? null : (() => { const n = 400, t = []; for (let i = 0; i < n; i++) { const x = (i * 97) % innerWidth, y = (i * 57) % innerHeight, a = performance.now(); Pick.at(x, y); t.push(performance.now() - a); } t.sort((a, b) => a - b); return { middle: t[n / 2], most: t[n - 1] }; })()`);
    if (cost) judge(cost.middle < 0.5 && cost.most < 12, name + ': one question costs ' + cost.middle.toFixed(3) + ' ms, at most ' + cost.most.toFixed(1) + ' ms');
  }
  log((fails ? fails + ' FAILED' : 'all ok') + ', ' + Math.round((Date.now() - begun) / 1000) + ' s');
};
