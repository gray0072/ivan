'use strict';

// School Defence — the fast way to draw a crowd: Art.fast.zombie, .post, .barricade, .shot take the same arguments as
// Art.zombie, Art.post… but blit a picture kept from before. A figure is drawn once for each frame of its move (16 for a
// walk, "on twos" like a cartoon) at the scale of the canvas, cropped and packed into pages of 1024 × 1024. A frame not
// drawn yet costs 1–3 ms, so only a few are made in one tick: until then the nearest ready frame is shown.
//   Art.fast.warm([[‘zombie’, kind, o], …], ms) → how many are left: draws ahead for at most ms (in a briefing, in a break)
//   Art.fast.clear() forgets all (a new size of the canvas is noticed by itself), Art.fast.stats() → { frames, pages }
// Everything that moves by itself in a kept figure must repeat after Art.kit.BEAT seconds: sin(t * 3 n) or t / BEAT * n.

Art.fast = (function () {
  const { BEAT, clamp, num, shadow } = Art.kit;
  const PAGE = 1024, MAX_PAGES = 26, BUDGET = 5;      // 4 MB a page; ms of new frames in a tick
  const MAX_SCALE = 1.6;                                  // pixels an art unit at most: sharper is not seen, only heavier
  const SEEDS = { walker: 12, bucket: 6, strongman: 1, bus: 1 };     // how many different ones are kept of a kind (others 3)
  const PUPILS = [4, 3, 9, 12, 7];                        // the pupils kept for the posts, five that look different
  let pages = [], strips = new Map(), scale = 0, frames = 0, stamp = -1e9, spent = 0;
  let pad = null, pg = null;

  function clear() { pages = []; strips = new Map(); frames = 0; }
  function place(w, h) {
    let p = pages[pages.length - 1];
    if (p) { if (p.x + w > PAGE) { p.x = 0; p.y += p.row; p.row = 0; } if (p.y + h > PAGE) p = null; }
    if (!p) { if (pages.length >= MAX_PAGES) { let old = 0; for (let i = 1; i < pages.length; i++) if (pages[i].used < pages[old].used) old = i; pages[old].dead = true; pages[old].c.width = 0; pages.splice(old, 1); } const c = document.createElement('canvas'); c.width = c.height = PAGE; p = { c, g: c.getContext('2d'), x: 0, y: 0, row: 0, used: stamp, dead: false }; pages.push(p); }
    const at = { p, x: p.x, y: p.y }; p.x += w; p.row = Math.max(p.row, h); return at;
  }
  // draw a frame aside, find where it has any colour, keep that piece
  function make(bounds, draw) {
    const W = Math.ceil(bounds[2] * scale), H = Math.ceil(bounds[3] * scale);
    if (!pad) { pad = document.createElement('canvas'); pg = pad.getContext('2d', { willReadFrequently: true }); }
    if (pad.width < W || pad.height < H) { pad.width = Math.max(pad.width, W); pad.height = Math.max(pad.height, H); }
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalAlpha = 1; pg.clearRect(0, 0, pad.width, pad.height);
    pg.setTransform(scale, 0, 0, scale, -bounds[0] * scale, -bounds[1] * scale); pg.save(); draw(pg); pg.restore();
    const d = new Uint32Array(pg.getImageData(0, 0, W, H).data.buffer); let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0; y < H; y++) { const r = y * W; let a = 0; while (a < W && !d[r + a]) a++; if (a === W) continue; let b = W - 1; while (!d[r + b]) b--; if (a < x0) x0 = a; if (b > x1) x1 = b; if (y < y0) y0 = y; y1 = y; }
    if (x1 < 0) return { none: true, p: {} };
    const w = Math.min(PAGE - 2, x1 - x0 + 3), h = Math.min(PAGE - 2, y1 - y0 + 3), q = place(w + 2, h + 2);
    q.p.g.drawImage(pad, x0 - 1, y0 - 1, w, h, q.x + 1, q.y + 1, w, h); frames++;
    return { p: q.p, c: q.p.c, sx: q.x + 1, sy: q.y + 1, sw: w, sh: h, x: bounds[0] + (x0 - 1) / scale, y: bounds[1] + (y0 - 1) / scale, w: w / scale, h: h / scale };
  }
  function white(g, draw) { draw(g); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fffaeb'; g.fillRect(0, 0, pad.width, pad.height); }

  function watchScale(ctx) { const m = ctx.getTransform(), s = Math.min(MAX_SCALE, Math.hypot(m.a, m.b)); if (Math.abs(s - scale) > scale * 0.03) { clear(); scale = s || 1; } }
  // frame i of n of the strip `key`; draw(ctx, i) draws it
  function get(key, i, n, bounds, draw, force) {
    let s = strips.get(key); if (!s) strips.set(key, (s = new Array(n)));
    if (s[i] && !s[i].p.dead) return s[i];
    const now = performance.now(); if (now - stamp > 9) { stamp = now; spent = 0; }
    if (!force && spent > BUDGET) for (let d = 1; d < n; d++) { const f = s[(i + d) % n] || s[(i - d + n) % n]; if (f && !f.p.dead) return f; }
    const f = make(bounds, (g) => draw(g, i)); s[i] = f; spent += performance.now() - now; return f;
  }
  const blit = (ctx, f) => { f.p.used = performance.now(); if (!f.none) ctx.drawImage(f.c, f.sx, f.sy, f.sw, f.sh, f.x, f.y, f.w, f.h); };

  // ---- zombies ----
  const FR = { walk: 16, charge: 12, bang: 12, stumble: 10, ko: 12, cast: 14, jump: 8, cured: 12, stun: 14, eat: 10, fly: 10, fall: 6 };
  function flagKey(f) { let s = ''; if (f) for (const k in f) if (f[k] === false || (f[k] && /^(signDown|door|netted|painted|quiet)$/.test(k))) s += k + (typeof f[k] === 'number' ? Math.round(f[k] * 4) : f[k] ? 1 : 0); return s; }
  function zombie(ctx, kind, o = {}, force) {
    watchScale(ctx);
    const act = FR[o.act] ? o.act : 'walk', n = FR[act], t = num(o.t, 0), k = clamp(num(o.k, 0)), many = SEEDS[kind] || 3, seed = Math.abs(Math.round(num(o.seed, 1))) % many, off = seed / many;
    const q = act === 'walk' || act === 'charge' ? num(o.walk, 0) : act === 'bang' ? t : act === 'stun' || act === 'eat' || act === 'fly' || act === 'fall' ? t / BEAT + off : Math.min(k, 0.999), i = Math.floor((q - Math.floor(q)) * n) % n;
    const big = o.boss || kind === 'strongman' || kind === 'bus', a = num(o.armour, 1), arm = a <= 0 ? 0 : a < 0.33 ? 0.25 : a < 0.66 ? 0.5 : 1, up = num(o.y, 0), hurt = clamp(num(o.hurt, 0));
    const key = kind + '|' + (o.look || '') + seed + act + arm + flagKey(o.flags) + (up ? 'u' : ''), bounds = kind === 'bus' ? [-170, -235, 330, 270] : big ? [-150, -260, 270, 290] : [-105, -185, 190, 215];
    const draw = (g, j) => { const v = (j + 0.5) / n; Art.zombie(g, kind, Object.assign({}, o, { seed, act, armour: arm, hurt: 0, y: 0, solid: true, noShadow: up > 0, walk: act === 'walk' || act === 'charge' ? v : 0.1, k: v, t: act === 'bang' ? v : v * BEAT })); };
    const f = get(key, i, n, bounds, draw, force); if (force) return;
    ctx.save(); const fade = act === 'ko' ? 1 - clamp((k - 0.72) / 0.28) : act === 'cured' ? 1 - clamp((k - 0.85) / 0.15) : 1; if (fade < 1) ctx.globalAlpha *= fade;
    if (up) { const wide = (big ? 40 : 24) * clamp(1 - up * 0.3, 0.45); shadow(ctx, wide, wide * 0.28, 5, 0, 0.2); ctx.translate(0, -up * ART_CELL_H); }
    if (hurt > 0.02) ctx.scale(1 + hurt * 0.07, 1 - hurt * 0.07);
    blit(ctx, f); if (hurt > 0.02) { ctx.globalAlpha *= hurt * 0.6; blit(ctx, get(key + 'w', i, n, bounds, (g, j) => white(g, () => draw(g, j)))); }
    ctx.restore();
  }

  // ---- posts ----
  function post(ctx, kind, o = {}, force) {
    watchScale(ctx);
    const t = num(o.t, 0), k = clamp(num(o.shoot, 1)), lv = num(o.level, 1), hp = num(o.hp, 1), h = hp > 0.66 ? 1 : hp > 0.33 ? 0.5 : 0.2, seed = PUPILS[Math.abs(Math.round(num(o.seed, 1))) % PUPILS.length], rest = k >= 1 || o.off, n = rest ? 10 : 12;
    const q = rest ? t / BEAT : k, i = Math.floor((q - Math.floor(q)) * n) % n, key = 'P' + kind + lv + (o.mastery || '') + h + seed + (o.off ? 'o' : '') + (o.boost ? 'b' : '') + (rest ? 'r' : '');
    const f = get(key, i, n, [-90, -160, 190, 185], (g, j) => { const v = (j + 0.3) / n; Art.post(g, kind, Object.assign({}, o, { seed, hp: h, shoot: rest ? 1 : v, t: v * BEAT })); }, force); if (!force) blit(ctx, f);
  }
  function barricade(ctx, o = {}, force) {
    watchScale(ctx); const hp = num(o.hp, 1), h = hp <= 0 ? 0 : hp < 0.15 ? 0.1 : hp < 0.33 ? 0.25 : hp < 0.5 ? 0.45 : hp < 0.66 ? 0.6 : 1, s = num(o.seed, 1) % 5;
    const f = get('B' + num(o.level, 0) + '|' + h + s, 0, 1, [-110, -170, 190, 200], (g) => Art.barricade(g, { level: o.level, hp: h, seed: s }), true); if (!force) blit(ctx, f);
  }
  function shot(ctx, kind, o = {}, force) {
    watchScale(ctx); const n = 12, q = num(o.t, 0) / BEAT * 2, i = Math.floor((q - Math.floor(q)) * n) % n, seed = Math.abs(Math.round(num(o.seed, 1))) % 5;
    const f = get('S' + kind + seed, i, n, [-60, -40, 110, 80], (g, j) => Art.shot(g, kind, { seed, k: 0.5, t: (j / n) * BEAT / 2 }), force); if (!force) blit(ctx, f);
  }

  // draw frames ahead of time, for at most `ms`; the scale is that of the last canvas drawn on (or `s`)
  const what = { zombie, post, barricade, shot };
  let left = null, from = null;
  function warm(list, ms = 6, s) {
    if (list !== from) { from = list; left = []; for (const [type, kind, o] of list) { const n = type === 'zombie' ? FR[(o && o.act) || 'walk'] || 16 : type === 'post' ? 12 : 12; for (let i = 0; i < n; i++) left.push([type, kind, o, (i + 0.5) / n]); } }
    const end = performance.now() + ms, m = s || scale || 1, ctx = { getTransform: () => ({ a: m, b: 0 }) };
    while (left.length && performance.now() < end) { const [type, kind, o, v] = left.shift(); if (type === 'barricade') barricade(ctx, o, true); else if (type === 'zombie') zombie(ctx, kind, Object.assign({}, o, { walk: v, k: v, t: o && o.act === 'bang' ? v : v * BEAT }), true); else if (type === 'post') post(ctx, kind, Object.assign({}, o, { shoot: v, t: v * BEAT }), true); else shot(ctx, kind, Object.assign({}, o, { t: v * BEAT / 2 }), true); }
    return left.length;
  }
  return { zombie, post, barricade, shot, warm, clear, stats: () => ({ frames, pages: pages.length, strips: strips.size, scale }) };
})();
