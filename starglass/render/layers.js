'use strict';

// Starglass — the two layers on the screen (session 4a): which of them is shown, the view that goes with a hero through a ring, the change a link makes
// (the view goes there, the ground changes, the view comes back), slow lights under the ice, the marks at the ends of the links one knows of.
//   Layers.two → has this map a lower layer · Layers.show(l, x?, y?) · Layers.swap() → the layer shown now: the same place on the other one (the
//   button and the key of the screens) · Layers.fog(l) → what the player has seen there, for MapView · Layers.busy → a change is being shown
// Used by render/mapview.js (draw, mini) and the screens; hears the events of sim/gates.js and sim/links.js.
const Layers = (() => {
  let sprite = {}, job = 0, going = 0, cut = false;
  // live: there is a map on the screen; a link may also change a map of one layer (session 6a)
  const live = () => typeof G !== 'undefined' && !!G && MapView.on, on = () => live() && World.depth > 1, wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function fog(l) { const a = new Uint8Array(World.w * World.h); for (let y = 0, i = 0; y < World.h; y++) for (let x = 0; x < World.w; x++) a[i++] = Fog.at('you', x, y, l); return a; }
  // changes: how many of the changes of the ground are shown already (Ground.open): the next draw passes on to the newest
  function show(l, x, y, changes) {
    if (!live()) return;
    if (l !== MapView.l || changes !== undefined) MapView.update({ l, seen: fog(l), changes });
    if (x !== undefined) MapView.centre(x, y);
    dispatchEvent(new Event('layer'));
  }
  function swap() { if (on() && !busy()) show(1 - MapView.l, MapView.cam.x / TILE - 0.5, MapView.cam.y / TILE - 0.5); return MapView.l; }
  const busy = () => job > 0 || going > 0;

  // until f() or for ms at most
  async function until(f, ms) { const t0 = performance.now(); while (!f() && performance.now() - t0 < ms && MapView.on) await wait(60); }
  // a link has done its work: there, the change, back to the hero unless the player has taken the view elsewhere
  async function change(e) {
    if (!live() || (World.depth < 2 && e.x === undefined)) return;
    const mine = ++job, back = { l: MapView.l, x: MapView.cam.x / TILE - 0.5, y: MapView.cam.y / TILE - 0.5 }, n = World.build.log.length, grown = n && (World.build.log[n - 1].of === e.id);
    cut = false;
    // first the words of the deed are read (ui/play.js opens them), then the view goes
    await until(() => !MapView.walking, 4000); await wait(500); await until(() => typeof UI === 'undefined' || !UI.busy, 600000); cut = false;
    if (mine !== job) return;
    if (!live()) { job = 0; return; }
    show(e.l, e.x, e.y, grown ? n - 1 : undefined);
    // both pictures of the place are painted first, quicker than usual: nothing moves meanwhile
    MapView.draw(performance.now());
    const t0 = performance.now(); while (!Ground.painted && !Ground.fading && performance.now() - t0 < 12000 && MapView.on) { Ground.work(24); await wait(0); }
    await until(() => Ground.changes === n && !Ground.fading, LINK_MS + 1500); await wait(1500);
    if (mine === job && !cut && live()) show(back.l, back.x, back.y);
    if (mine === job) { job = 0; dispatchEvent(new Event('layer')); }
  }
  addEventListener('pointerdown', () => { cut = true; }, true);
  GameEvents.on('linkDone', change);
  // a hero of the player has gone through a ring: the view follows when his walk on the screen is over
  GameEvents.on('crossed', async (e) => { if (e.side !== 'you' || !on()) return; going++; try { await until(() => MapView.walking, 200); await until(() => !MapView.walking, 9000); } finally { going--; } const h = World.hero(e.hero); if (!on() || job) return; if (h && h.l !== MapView.l) show(h.l, h.x, h.y); else dispatchEvent(new Event('layer')); });

  // ── drawing (ctx in ground px) ──
  function dot(col) {
    if (!sprite[col]) { const c = sprite[col] = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(' + col + ',.95)'); r.addColorStop(0.12, 'rgba(' + col + ',.6)'); r.addColorStop(0.4, 'rgba(' + col + ',.16)'); r.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    return sprite[col];
  }
  // what lives in the dark and has a light: one place in a lattice of 3 tiles, each on a slow loop of its own; some are large and faint
  function motes(ctx, v, t, seen, w) {
    const S = 3 * TILE; ctx.globalCompositeOperation = 'lighter';
    for (let j = Math.floor(v.y0 / S) - 1; j <= v.y1 / S + 1; j++) for (let i = Math.floor(v.x0 / S) - 1; i <= v.x1 / S + 1; i++) {
      const a = hash2(i, j, 951), b = hash2(i, j, 952), c = hash2(i, j, 953); if (a > 0.5) continue;
      const q = t / (9000 + b * 9000) + c * 7, x = (i + b) * S + Math.sin(q * 2) * 26 + Math.sin(q * 3.1 + c * 5) * 12, y = (j + c) * S + Math.cos(q * 1.6 + b * 4) * 18 - 14, tx = Math.floor(x / TILE), ty = Math.floor((y + 14) / TILE);
      if (tx < 0 || ty < 0 || tx >= w || (seen && !seen[ty * w + tx])) continue;
      const big = a < 0.06, r = big ? 62 : 7 + b * 9; ctx.globalAlpha = (big ? 0.3 : 0.75) * (0.62 + 0.38 * Math.sin(t / (1300 + b * 1700) + c * 9)); ctx.drawImage(dot(c < 0.6 ? '128,232,232' : '196,160,255'), x - r, y - r, 2 * r, 2 * r);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const ends = (l) => { const out = []; if (G.links) for (const k of Links.list()) if (!k.done) for (const e of k.ends) if (e.l === l) out.push(e); return out; };
  // a known link that waits: light goes up through the ice (below), or shines out of it (above)
  function marks(ctx, l, t) {
    ctx.globalCompositeOperation = 'lighter';
    for (const e of ends(l)) {
      const x = (e.x + 0.5) * TILE, y = (e.y + 0.5) * TILE + 8, k = 0.5 + 0.5 * Math.sin(t / 900 + e.x), g = ctx.createLinearGradient(0, y - 92, 0, y); g.addColorStop(0, 'rgba(120,196,255,0)'); g.addColorStop(1, 'rgba(120,196,255,' + (0.16 + k * 0.1) + ')');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x - 15, y - 92); ctx.lineTo(x + 15, y - 92); ctx.lineTo(x + 9, y); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 2; i++) { const p = (t / 2600 + i / 2) % 1; ctx.beginPath(); ctx.ellipse(x, y, 10 + p * 26, 5 + p * 13, 0, 0, 7); ctx.strokeStyle = 'rgba(150,214,255,' + 0.5 * (1 - p) + ')'; ctx.lineWidth = 1.6; ctx.stroke(); }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function draw(ctx, l, v, t, seen, build) {
    if (l > 0) motes(ctx, v, t, seen, build.w);
    if (typeof G !== 'undefined' && G && G.links && World.build === build) marks(ctx, l, t);
  }
  // on the small map: rings and the ends of links, in the blue of the ice
  function mini(c, l, things, ox, oy, k, sees) {
    const gem = (x, y, r, col) => { x = ox + (x + 0.5) * k; y = oy + (y + 0.5) * k; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fillStyle = col; c.strokeStyle = 'rgba(14,14,44,.9)'; c.lineWidth = 1; c.fill(); c.stroke(); };
    for (const o of things) if ((o.t === 'portal' || o.t === 'shaft') && (o.l || 0) === l && sees(o.x, o.y)) gem(o.x, o.y, 3.2, o.state === 'cold' ? '#7484b4' : '#8fd8ff');
    if (typeof G !== 'undefined' && G && G.links) for (const e of ends(l)) gem(e.x, e.y, 2.8, '#d7b8ff');
  }
  return { show, swap, fog, draw, mini, get two() { return on(); }, get busy() { return busy(); } };
})();
