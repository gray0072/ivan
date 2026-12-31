'use strict';

// Starglass — the things and heroes on the map, drawn by y from pictures kept for each look and scale; the light they throw on the snow;
// which thing is under a point (by its painted shape, not by a tile). Used by render/mapview.js.
//   a thing: { id, t, x, y, l, owner, … } as in the map format · a hero: { id, who, side, x, y, l, facing, walk (0…1 | 0), px, py }
const Things = (() => {
  const cache = new Map(); let scale = 1;
  const SIDE = 0.8;                              // room round a picture, tiles
  function picture(key, w, h, draw) {
    let s = cache.get(key);
    if (!s) {
      const W = (w + SIDE * 2) * TILE, up = (h + 0.45) * TILE, down = 1.1 * TILE;
      const c = document.createElement('canvas'); c.width = Math.ceil(W * scale); c.height = Math.ceil((up + down) * scale);
      const g = c.getContext('2d'); g.scale(scale, scale); g.translate(W / 2, up); draw(g);
      s = { c, w: W, h: up + down, ax: W / 2, ay: up, mask: null }; cache.set(key, s);
    }
    return s;
  }
  // where a picture is solid: a quarter-size copy read back once
  function solid(s, x, y) {
    if (!s.mask) { const w = Math.ceil(s.w / 4), h = Math.ceil(s.h / 4), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s.c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; s.mask = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) s.mask[i] = d[i * 4 + 3] > 150 ? 1 : 0; s.mw = w; s.mh = h; }
    for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { const i = Math.floor((x + s.ax + dx) / 4), j = Math.floor((y + s.ay + dy) / 4); if (i >= 0 && j >= 0 && i < s.mw && j < s.mh && s.mask[j * s.mw + i]) return true; }
    return false;
  }
  const strongest = (o) => (typeof UNIT_ART === 'undefined' ? null : o.guard.filter((q) => q && q.n > 0 && UNIT_ART[q.u]).sort((a, b) => UNITS[b.u].tier - UNITS[a.u].tier || b.n - a.n)[0] || null);
  // somebody sits by a ring, a working or a piece of gear: a small figure of the strongest beside it → { s, x, y } in ground px, or null
  function watch(o, t) {
    if (!o.guard || o.t === 'guard' || o.owner === 'you') return null;
    const q = strongest(o); if (!q) return null;
    const A = UNIT_ART[q.u], k = Math.min(1.35 * TILE / A.h, 1.6 * TILE / A.w), b = Math.floor((t / 2600 % 1) * 6), d = OBJECTS[o.t] || OBJECTS.sign, [x, y] = foot(o);
    return { s: picture('w:' + q.u + b, 1.7, 1.7, (g) => Art.unit(g, q.u, { pose: 'idle', t: b / 2, size: k * 100, facing: 1 })), x: x + Math.min(1.45, d.size[0] / 2 + 0.25) * TILE, y: y + 9 };
  }
  function look(o, t) {
    if (o.who) {
      // on the water: in the ship folded for him (art/sea.js)
      if (SeaView.afloat(o)) { const b = Math.floor((t / 2600 % 1) * 6), go = o.walk ? 1 : 0, face = o.facing < 0 ? -1 : 1; return picture('s:' + o.who + (o.side === 'regent' ? 'r' : 'y') + go + b + face, 4.4, 2.6, (g) => SeaArt.ship(g, o.who, { side: o.side, t: b / 6, walk: go, facing: face })); }
      const f = o.walk ? Math.floor(o.walk * 8) % 8 + 1 : 0, b = o.walk ? 0 : Math.floor((t / 2600 % 1) * 6), face = o.facing < 0 ? -1 : 1;
      return picture('h:' + o.who + (o.side === 'regent' ? 'r' : 'y') + f + '.' + b + '.' + face, HERO_SIZE[0] + 0.3, HERO_SIZE[1] + 0.4, (g) => Art.hero(g, o.who, { side: o.side, walk: f ? (f - 1) / 8 + 0.06 : 0, t: b / 6, facing: face }));
    }
    // a standing guard shows its strongest creature (session 1d); without a picture of it the three hooded watchmen stay
    if (o.t === 'guard' && o.guard && typeof UNIT_ART !== 'undefined') {
      const s = strongest(o);
      if (s) {
        const A = UNIT_ART[s.u], k = Math.min(1.9 * TILE / A.h, 2.3 * TILE / A.w), b = Math.floor((t / 2600 % 1) * 6), sea = SeaView.afloat(o);
        return picture('g:' + s.u + b + (hash2(o.x, o.y, 5) < 0.5 ? 'l' : 'r') + (sea ? '~' : ''), 2.4, 2.4, (g) => { if (sea) { SeaArt.floe(g, 17 + o.x % 5); g.translate(0, -2); } Art.unit(g, s.u, { pose: 'idle', t: b / 2, size: k * 100, facing: hash2(o.x, o.y, 5) < 0.5 ? -1 : 1 }); });
      }
    }
    const d = OBJECTS[o.t] || OBJECTS.sign, lit = o.lit === undefined ? (o.owner === 'you' ? 1 : o.owner === 'regent' ? 0 : o.t === 'castle' ? 0 : 1) : o.lit;
    // a grove that keeps new soldiers of the Regent shows them (sim/treaty.js)
    const stayed = o.stayed !== undefined ? o.stayed : o.t === 'grove' && typeof Treaty !== 'undefined' && Treaty.on() && !!Treaty.castle(o);
    return picture([o.t, o.style, o.res, o.people, o.owner, Math.round(lit * 26), stayed, o.look, o.state, o.falls ? 'notice' : '', o.people === 'rootfolk' || o.people === 'echofolk' || o.people === 'cinderwrights' ? o.unit : '', o.t === 'artifact' ? o.artifact : ''].join(':'), d.size[0], d.size[1], (g) => Art.object(g, o.t, { ...o, lit, stayed, size: 32 }));      // a chest has a size of its own (0–2): that is not a scale
  }
  function setScale(s) { if (s !== scale) { scale = s; release(); } }
  function release() { for (const s of cache.values()) s.c.width = s.c.height = 0; cache.clear(); }
  // the foot of a thing in ground px: a little below the middle of its tile
  const foot = (o) => [o.px !== undefined ? o.px : (o.x + 0.5) * TILE, (o.py !== undefined ? o.py : (o.y + 0.5) * TILE) + 9];

  let lightC = null;
  function lightPic() { if (!lightC) { lightC = document.createElement('canvas'); lightC.width = lightC.height = 128; const g = lightC.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,186,104,.62)'); r.addColorStop(0.3, 'rgba(255,170,96,.32)'); r.addColorStop(0.65, 'rgba(240,140,96,.10)'); r.addColorStop(1, 'rgba(230,120,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } return lightC; }
  // … and amber on snow: a picture to multiply with
  let warmC = null;
  function warmPic() { if (!warmC) { warmC = document.createElement('canvas'); warmC.width = warmC.height = 128; const g = warmC.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,196,122,.72)'); r.addColorStop(0.35, 'rgba(255,200,140,.42)'); r.addColorStop(0.7, 'rgba(255,206,170,.14)'); r.addColorStop(1, 'rgba(255,220,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } return warmC; }
  const LIGHT = { castle: 8.6, working: 3.6, mine: 3.6, dwelling: 3.8, tower: 3.4, mill: 3.6, workshop: 3, well: 2.7, camp: 3.2, chest: 1.5, post: 1.7, lodge: 3.6, village: 4.8, toll: 3.2, council: 5.4, rootway: 2.4, person: 2.2, twin: 0, link: 0, forge: 7.4, coldforge: 1.6, anvil: 4.6, work: 5, citygate: 4, house: 2, siegecamp: 5, tents: 1.6, harbour: 3.6, sealamp: 4.6, attic: 4, chimney: 1.8, crate: 0.9, wreck: 0, stopgap: 0 }, LAMPLIT = { lamp: 4.6, bell: 3.4, boiler: 3.8 };

  // ctx in ground px; box: the visible part
  // l: the layer; under the ice the ground is so dark that a lamp has to add its light to it
  function draw(ctx, list, box, t, l) {
    const near = [];
    for (const o of list) { const s = look(o, t), [x, y] = foot(o); if (x + s.w < box.x0 || x - s.w > box.x1 || y + s.h < box.y0 || y - s.h > box.y1 + 40) { if (!(o.t === 'castle' && o.owner === 'you')) continue; } near.push({ o, s, x, y }); }
    near.sort((a, b) => a.y - b.y || (a.o.who ? 1 : -1));
    for (const mode of l ? ['screen', 'soft-light'] : ['multiply', 'soft-light']) for (const { o, x, y } of near) {     // the snow round a lamp grows warm
      ctx.globalCompositeOperation = mode; const pic = mode === 'multiply' ? warmPic() : lightPic();
      const r = (o.who ? (o.side === 'regent' ? 0 : 3.1) : o.owner === 'regent' ? 0 : o.state === 'done' ? (o.t === 'twin' ? 5 : LAMPLIT[o.look] || 0) : o.state === 'cold' || o.state === 'down' ? 0 : LIGHT[o.t === 'forge' && o.look === 'cold' ? 'coldforge' : o.t] || 0) * TILE * (o.t === 'castle' ? (o.lit === undefined ? (o.owner === 'you' ? 1 : 0) : o.lit) : 1); if (!r) continue;
      ctx.globalAlpha = mode === 'screen' ? 0.55 : 1;
      const f = 1 + Math.sin(t / 730 + x) * 0.012 + Math.sin(t / 311 + y) * 0.01, cy = y - (o.t === 'castle' ? 44 : 8); ctx.drawImage(pic, x - r * f, cy - r * f * 0.74, 2 * r * f, 1.48 * r * f); ctx.drawImage(pic, x - r * f * 0.7, cy - r * f * 0.52, 1.4 * r * f, 1.04 * r * f);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (const { o, s, x, y } of near) { ctx.drawImage(s.c, x - s.ax, y - s.ay, s.w, s.h); Ground.over(ctx, x - s.ax, y - s.ay, x - s.ax + s.w, y - s.ay + s.h, y); const w = watch(o, t); if (w) ctx.drawImage(w.s.c, w.x - w.s.ax, w.y - w.s.ay, w.s.w, w.s.h); }
  }
  // the front thing whose painted shape is at a point (ground px)
  function at(list, x, y, t) {
    let best = null, by = -1;
    for (const o of list) { const w = watch(o, t); if (w && w.y >= by && Math.abs(x - w.x) < w.s.w / 2 && y < w.y + 9 && y > w.y - w.s.ay && solid(w.s, x - w.x, y - w.y)) { best = o; by = w.y; continue; } }
    for (const o of list) { const [fx, fy] = foot(o), s = look(o, t); if (fy < by || Math.abs(x - fx) > s.w / 2 || y < fy - s.ay || y > fy - s.ay + s.h) continue; if (solid(s, x - fx, y - fy)) { best = o; by = fy; } }
    return best;
  }
  return { draw, at, foot, setScale, release, get count() { return cache.size; } };
})();
