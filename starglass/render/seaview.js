'use strict';

// Starglass — the sea on the screen (mission 6, session 6a): a hero afloat is drawn in the ship folded for him, guards at sea stand on a floe, the light of the
// sea lamps lies on the water in small strokes, so that one sees where the way is cheap, and before the dam is opened the ground that will fall dry shows
// through the water (SeaView.show(true), or while a hero of the player stands at the dam). Used by render/things.js and render/mapview.js.
const SeaView = (() => {
  let stroke = null, pool = null, bed = null, bedOf = null, forced = false;
  const on = () => typeof G !== 'undefined' && !!G && Sea.on();
  // is this thing or hero on the water now; a hero who walks is where his picture is
  const afloat = (o) => on() && !(o.l || 0) && (o.px === undefined ? Sea.at(o.x, o.y, 0) : Sea.at(Math.floor(o.px / TILE), Math.floor(o.py / TILE), 0));
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function sprites() {
    stroke = canvas(32, 8); let g = stroke.getContext('2d'), r = g.createRadialGradient(16, 4, 0, 16, 4, 16); r.addColorStop(0, 'rgba(255,222,150,.95)'); r.addColorStop(0.5, 'rgba(255,190,104,.5)'); r.addColorStop(1, 'rgba(255,170,90,0)'); g.setTransform(1, 0, 0, 0.22, 0, 3.1); g.fillStyle = r; g.fillRect(0, -16, 32, 40);
    pool = canvas(128, 128); g = pool.getContext('2d'); r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,190,110,.34)'); r.addColorStop(0.5, 'rgba(240,160,96,.15)'); r.addColorStop(1, 'rgba(230,140,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }
  // the ground that will fall dry, from the fine cells, so that its edge is the edge of the shallows
  function shallows() {
    const f = World.build.layers[0].fine; if (bedOf === f.mat) return bed;
    bedOf = f.mat; const tag = World.build.layers[0].tag, c = canvas(f.w, f.h), g = c.getContext('2d'), im = g.createImageData(f.w, f.h); let any = false;
    for (let i = 0; i < f.mat.length; i++) if (f.mat[i] === T_SHALLOW && tag && tag[i]) { any = true; im.data[i * 4] = 244; im.data[i * 4 + 1] = 222; im.data[i * 4 + 2] = 176; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); return (bed = any ? c : null);
  }
  const showing = () => { const t = MISSIONS[G.mission].sea.tide, dam = t && G.objects[Links.def(t.link).from]; return forced || (G.heroes.some((h) => h.side === 'you' && dam && dam.state !== 'done' && h.x === dam.x && h.y === dam.y)); };

  // under the things: v = the visible part in ground px, t = ms, seen = the fog
  function draw(ctx, l, v, t, seen) {
    if (l || !on()) return;
    if (!stroke) sprites();
    if (showing()) { const b = shallows(); if (b) { ctx.globalAlpha = 0.26 + 0.12 * Math.sin(t / 520); ctx.imageSmoothingEnabled = true; const k = TILE / MapBuild.FINE; ctx.drawImage(b, 0, 0, b.width * k, b.height * k); ctx.globalAlpha = 1; } }
    const W = World.w, wet = Sea.water(), lit = Sea.light(), x0 = Math.max(0, Math.floor(v.x0 / TILE)), x1 = Math.min(W - 1, Math.floor(v.x1 / TILE)), y0 = Math.max(0, Math.floor(v.y0 / TILE)), y1 = Math.min(World.h - 1, Math.floor(v.y1 / TILE));
    ctx.globalCompositeOperation = 'screen';
    for (const id in G.objects) { const o = G.objects[id]; if (o.t !== 'sealamp' || o.owner !== 'you') continue; const x = (o.x + 0.5) * TILE, y = (o.y + 0.5) * TILE, r = (SEA.radius + 0.6) * TILE; if (x + r < v.x0 || x - r > v.x1 || y + r < v.y0 || y - r > v.y1) continue; ctx.drawImage(pool, x - r, y - r, 2 * r, 2 * r); }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x; if (!lit[i] || !wet[i] || (seen && !seen[i])) continue;
      for (let k = 0; k < 2; k++) { const a = hash2(x, y, 811 + k), b = hash2(x, y, 821 + k), s = 0.5 + 0.5 * Math.sin(t / (900 + a * 900) + b * 9); if (a < 0.3) continue; ctx.globalAlpha = 0.16 + 0.5 * s * a; const w = 9 + b * 13; ctx.drawImage(stroke, (x + b) * TILE - w / 2, (y + a) * TILE - 2, w, 4); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // on the small map: a point of light for every sea lamp of the player, a ring where one is dark, the bolt of the dam
  function mini(c, ox, oy, k, sees) {
    if (!on()) return;
    for (const id in G.objects) {
      const o = G.objects[id], lamp = o.t === 'sealamp'; if ((!lamp && o.t !== 'stopgap') || !sees(o.x, o.y)) continue;
      const x = ox + (o.x + 0.5) * k, y = oy + (o.y + 0.5) * k; c.beginPath();
      if (!lamp) { if (o.state === 'done') continue; c.rect(x - 3.4, y - 1.4, 6.8, 2.8); c.fillStyle = '#e8c48c'; c.fill(); }
      else if (o.owner === 'you') { c.arc(x, y, SEA.radius * k, 0, 7); c.fillStyle = 'rgba(255,196,110,.2)'; c.fill(); c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fillStyle = '#ffd88c'; c.fill(); }
      else { c.arc(x, y, 1.6, 0, 7); c.strokeStyle = 'rgba(200,214,240,.75)'; c.lineWidth = 1; c.stroke(); }
    }
  }
  return { draw, mini, afloat, show(yes) { forced = !!yes; }, get on() { return on(); } };
})();
