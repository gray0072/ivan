'use strict';

// Sky Hub — round 6 · group 7's screens, a steps file for tools/cdp.js: the lengthening preview on the map (the new runway green, the land to buy amber, the water to fill blue) with the
// card's one-click button and its sum, the same with too little money, a new runway's ghost that buys land with the click (the tip says how much), the refusal for water beside the runway
// (red tiles, the count) and its one-click at rank 3 (blue tiles), and the Level hills tool: its info panel, the hills lit, a drag with its price, the ground after — on a desktop
// (1280 × 720) and a phone in portrait (390 × 844), in English and (LANGS=en,ru,sv) in the other languages. After every picture it logs the elements whose text runs out of its
// box. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-terrain.js <out-dir> --limit 400
//   LANGS=en,ru,sv (default en), SHOTS=desktop,portrait (default both)

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  portrait: { w: 390, h: 844, touch: true }
};

const OVERFLOW = `(() => {
  const out = [], W = innerWidth;
  for (const e of document.querySelectorAll('body *')) {
    if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
    if (['CANVAS', 'svg', 'path', 'IMG', 'INPUT', 'OPTION', 'SELECT'].includes(e.tagName) || e.closest('svg') || e.closest('g-ico')) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e);
    const scrolls = /(auto|scroll)/.test(cs.overflowX + cs.overflowY);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const cut = !scrolls && own && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.closest('.tools') && !e.closest('.tabs');
    const off = own && (r.right > W + 1 || r.left < -1) && !e.closest('#mapLabels');
    if (cut || off) out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) +
      (cut ? ' cut ' + e.scrollWidth + '>' + e.clientWidth : ' off ' + Math.round(r.left) + '..' + Math.round(r.right)) + ' «' + e.textContent.trim().slice(0, 50) + '»');
  }
  return out.slice(0, 12).join(' | ');
})()`;

// a new game on a map, the minimal airport built, rank and money; the camera on the first runway
const START = (country, site, seed, rank, lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: ${JSON.stringify(country)}, site: ${JSON.stringify(site)}, seed: ${seed}, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 3000 * MIO; game.rank = ${rank};
  Month.skip(); NightReport.hide(); Hud.clearBanner();
  game.stats.firstFlight = game.stats.firstFlight || 1;
  I18N.set('${lang}');
  return game.name + ' rank ' + game.rank;
})()`;
const CENTRE = (u, v, z) => `(() => { Iso.centerOn(${u}, ${v}, ${z}); return 1; })()`;

// the first spot on the map where a 1 800 m runway's tiles are dry and its strip has water (the walk of tools/terrain-check.js); sets the game's first runway aside
const FIND_WET = `(() => {
  for (const [co, si] of [['is', 'capital'], ['se', 'coast'], ['es', 'coast'], ['fi', 'capital']]) for (let sd = 1; sd <= 6; sd++) {
    newGame({ country: co, site: si, seed: sd, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
    preview = false; showGame(); startPlaying(); Month.setSpeed(0);
    MinimalAirport.build(); Construction.finishAll();
    game.money += 3000 * MIO; game.rank = 2;
    for (const b of game.buildings.slice()) if (b.type === 'runway') Actions.demolish(b.id);
    for (let y = 2; y < game.H - 2; y++) for (let x = 2; x < game.W - 2; x++) for (const ax of ['x', 'y']) {
      const z = runwayZones(ax, x, y, RUNWAY_TILES[1800]);
      if (z.tiles.some(([a, b]) => !inMap(a, b) || (game.terrain[idx(a, b)] !== T_GRASS && game.terrain[idx(a, b)] !== T_FIELD))) continue;
      const w = z.strip.filter(([a, b]) => inMap(a, b) && game.terrain[idx(a, b)] === T_WATER).length;
      if (w < 4 || w > 14) continue;
      if (z.tiles.concat(z.strip).some(([a, b]) => !inMap(a, b) || game.layer[idx(a, b)] !== L_NONE || run.occ[idx(a, b)])) continue;
      const cc = checkRunway(1800, { axis: ax }, { start: [x, y], ignoreLand: true, ignoreMoney: true });
      if (!cc.ok && cc.soft && cc.water.length >= 4) { window.__wet = { co, si, sd, x, y, ax, cx: ax === 'x' ? x + 18 : x, cy: ax === 'y' ? y + 18 : y }; Month.skip(); NightReport.hide(); Hud.clearBanner(); return JSON.stringify(window.__wet); }
    }
  }
  return 'none';
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log } = api;
  const langs = (process.env.LANGS || 'en').split(',');
  const only = (process.env.SHOTS || 'desktop,portrait').split(',');
  for (const lang of langs) for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    const p = (n) => lang + '-' + name + '-' + n;
    const snap = async (n) => { await shot(p(n)); const o = await ev(OVERFLOW); if (o) log('overflow ' + p(n) + ': ' + o); };
    const z = S.touch ? 0.5 : 0.62;
    const at = (u, v) => ev(`(() => { const s = Iso.mapToScreen(${u}, ${v}, 0); return JSON.stringify(s); })()`).then((s) => JSON.parse(s));

    // 1. the lengthening: the card of the first runway with the plan on the map
    log(p('start') + ': ' + await ev(START('se', 'capital', 1, 5, lang)));
    await sleep(900);
    await ev(`(() => { const r = Runways.list()[0]; window.__rw = r; Iso.centerOn(r.x + r.w / 2, r.y + r.h / 2, ${z}); Cards.open(r); return 1; })()`);
    await sleep(700);
    await ev(`(() => { const b = document.querySelector('#card button[data-act^="extend"]'); if (b) b.scrollIntoView({ block: "center" }); return 1; })()`);
    await snap('10-lengthen-plan');
    log(p('buttons') + ': ' + await ev(`[...document.querySelectorAll('#card button[data-act^="extend"]')].map((b) => b.textContent.trim()).join(' || ')`));
    // the land of the runway row bought by hand (the owner's way): the plan is the strip beside it
    await ev(`(() => { const c = extendCheck(window.__rw, 2500, { buyLand: true, ignoreMoney: true }); for (const [x, y] of c.zones.tiles) if (inMap(x, y)) game.owned[idx(x, y)] = 1; mapChanged(0, 0, game.W - 1, game.H - 1); Cards.refresh(); return 1; })()`);
    await sleep(600);
    await ev(`(() => { const b = document.querySelector('#card button[data-act^="extend"]'); if (b) b.scrollIntoView({ block: "center" }); return 1; })()`);
    await snap('11-lengthen-row-bought');
    // too little money: the button says the whole sum
    await ev(`(() => { game.money = Math.round(extendCheck(window.__rw, 2500, { buyLand: true, ignoreMoney: true }).cost * 0.5); Cards.refresh(); return 1; })()`);
    await sleep(500);
    await ev(`(() => { const b = document.querySelector('#card button[data-act^="extend"]'); if (b) b.scrollIntoView({ block: "center" }); return 1; })()`);
    await snap('12-lengthen-poor');
    log(p('poor') + ': ' + await ev(`[...document.querySelectorAll('#card button[data-act^="extend"]')].map((b) => (b.disabled ? '[off] ' : '') + b.textContent.trim()).join(' || ')`));
    // the one-click
    await ev(`(() => { game.money = 3000 * MIO; Cards.refresh(); return 1; })()`);
    await sleep(400);
    log(p('click') + ': ' + await ev(`(() => { const b = document.querySelector('#card button[data-act^="extend"]'); if (!b) return 'no button'; b.click(); if (b.dataset.act && Cards.building) { const again = document.querySelector('#card button.sure'); if (again) again.click(); } return Runways.list()[0].len + ' m, owned ' + game.owned.reduce((s, v) => s + (v ? 1 : 0), 0); })()`));
    await sleep(500);
    await snap('13-lengthen-done');
    await ev(`Cards.close(); 1`);

    // 2. a new runway's ghost that buys land with the click
    log(p('start2') + ': ' + await ev(START('se', 'capital', 1, 5, lang)));
    await sleep(900);
    const spot = JSON.parse(await ev(`(() => {
      const axis = Runways.list()[0].axis === 'x' ? 'y' : 'x';
      for (let y = 4; y < game.H - 4; y += 3) for (let x = 4; x < game.W - 4; x += 3) {
        const cc = placeCheck('runway1800', { x, y, axis, buy: true });
        if (cc.ok && cc.buy.length > 0 && cc.water.length === 0 && !placeCheck('runway1800', { x, y, axis }).ok) return JSON.stringify({ x, y, axis });
      }
      return 'null';
    })()`) || 'null');
    if (spot) {
      await ev(`(() => { Iso.centerOn(${spot.x}, ${spot.y}, ${z}); BuildBar.pick('runway1800'); ${spot.axis === 'y' ? 'Placing.rotate();' : ''} return 1; })()`);
      await sleep(400);
      const s = await at(spot.x + 0.5, spot.y + 0.5);
      if (S.touch) { await ev(`Placing.onTap(${s[0]}, ${s[1]}, true); 1`); } else { await ev(`Placing.onHover(${s[0]}, ${s[1]}); 1`); }
      await sleep(700);
      await snap('20-new-runway-buys');
      log(p('tip') + ': ' + await ev(`document.getElementById('tip').innerText`));
      await ev(`Placing.clear(); BuildBar.pick(null); 1`);
    } else log(p('spot') + ': none');

    // 3. water beside a runway: the refusal and its one-click
    const wet = await ev(FIND_WET);
    log(p('wet') + ': ' + wet);
    if (wet !== 'none') {
      const W = JSON.parse(wet);
      await ev(`(() => { game.rank = 2; Iso.centerOn(${W.cx}, ${W.cy}, ${z}); BuildBar.pick('runway1800'); ${W.ax === 'y' ? 'Placing.rotate();' : ''} return 1; })()`);
      await sleep(400);
      const s = await at(W.cx + 0.5, W.cy + 0.5);
      if (S.touch) { await ev(`Placing.onTap(${s[0]}, ${s[1]}, true); 1`); } else { await ev(`Placing.onHover(${s[0]}, ${s[1]}); 1`); }
      await sleep(700);
      await snap('30-water-refused');
      log(p('tip-water') + ': ' + await ev(`document.getElementById('tip').innerText`));
      await ev(`game.rank = 3; MapView.draw; 1`);
      if (S.touch) { await ev(`Placing.onTap(${s[0] + 1}, ${s[1]}, true); Placing.onTap(${s[0]}, ${s[1]}, true); 1`); }
      else { await ev(`Placing.onHover(${s[0] + 1}, ${s[1]}); Placing.onHover(${s[0]}, ${s[1]}); 1`); }
      await sleep(700);
      await snap('31-water-reclaim-ok');
      log(p('tip-reclaim') + ': ' + await ev(`document.getElementById('tip').innerText`));
      await ev(`Placing.clear(); BuildBar.pick(null); 1`);
    }

    // 4. the Level hills tool
    log(p('start4') + ': ' + await ev(START('no', 'valley', 6, 5, lang)));
    await sleep(900);
    const hills = JSON.parse(await ev(`(() => {
      const rw = Runways.list()[0], add = RUNWAY_TILES[2500] - RUNWAY_TILES[1800], ux = rw.axis === 'x' ? 1 : 0, uy = 1 - ux;
      let best = null;
      for (let k = 0; k <= add; k++) {
        const z = runwayZones(rw.axis, rw.x - k * ux, rw.y - k * uy, RUNWAY_TILES[2500]);
        const tiles = z.tiles.concat(z.strip).filter(([x, y]) => inMap(x, y));
        if (tiles.some(([x, y]) => game.terrain[idx(x, y)] === T_MOUNTAIN || game.terrain[idx(x, y)] === T_TOWN)) continue;
        const h = tiles.filter(([x, y]) => game.terrain[idx(x, y)] === T_HILL);
        if (!best || h.length < best.h.length) best = { h };
      }
      if (!best || !best.h.length) return 'null';
      const xs = best.h.map((p) => p[0]), ys = best.h.map((p) => p[1]);
      return JSON.stringify({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), n: best.h.length });
    })()`) || 'null');
    if (hills) {
      log(p('hills') + ': ' + JSON.stringify(hills) + ' · reach 2500: ' + await ev(`Runways.reach(2500)`));
      await ev(`(() => { Iso.centerOn(${(hills.x0 + hills.x1) / 2}, ${(hills.y0 + hills.y1) / 2}, ${z}); BuildBar.pick('levelHills'); return 1; })()`);
      await sleep(700);
      await snap('40-level-tool');
      const a = await at(hills.x0 + 0.5, hills.y0 + 0.5), b = await at(hills.x1 + 0.5, hills.y1 + 0.5);
      await ev(`Placing.onDragStart(${a[0]}, ${a[1]}, ${S.touch}); Placing.onDragMove(${b[0]}, ${b[1]}); 1`);
      await sleep(500);
      await snap('41-level-drag');
      log(p('tip-level') + ': ' + await ev(`document.getElementById('tip').innerText`));
      await ev(`Placing.onDragEnd(); 1`);
      await sleep(300);
      // a dear purchase asks; answer it
      await ev(`(() => { if (Placing.confirmable) Placing.confirm(); return 1; })()`);
      await sleep(900);
      await ev(`BuildBar.pick(null); Placing.clear(); 1`);
      await sleep(400);
      await snap('42-level-done');
      log(p('after') + ': hills left in the box ' + await ev(`(() => { let n = 0; for (let y = ${hills.y0}; y <= ${hills.y1}; y++) for (let x = ${hills.x0}; x <= ${hills.x1}; x++) if (game.terrain[idx(x, y)] === T_HILL) n++; return n + ' · reach 2500: ' + Runways.reach(2500); })()`));
    } else log(p('hills') + ': none');
  }
};
