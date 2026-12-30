'use strict';

// School Defence — the fast way to draw a crowd: Art.fast.zombie, .post, .barricade, .shot, .drone take the same arguments
// as Art.zombie, Art.post… but blit a picture kept from before. A figure is drawn once for each frame of its move (14 for
// a walk, "on twos" like a cartoon) at the scale of the canvas, cropped and packed into pages of 1024 × 1024. A frame not
// drawn yet costs 1–3 ms, so only a few are made in one tick: until then the nearest ready frame is shown.
//
// How the render uses it, so that a phone keeps under 60 MB (14 pages of 4 MB at most; when they are full, the page not
// used for the longest time is wiped for new frames):
//   const list = Art.fast.day({ zombies: [kinds of the day], posts: [the loadout], levels: [1, 2], wet, looks });
//        when a day opens: forgets the frames of the day before and gives the list of what this one needs, the soonest first
//   Art.fast.warm(list, 6) → how many are left: draws ahead for at most 6 ms; call it every tick of the briefing and of a
//        break until 0. An entry is ['zombie' | 'post' | 'shot' | 'barricade' | 'drone', kind, o]: add the `cast` of a boss
//   Art.fast.limit(120) → more memory where there is plenty (a computer); Art.fast.clear() forgets all (a new scale is
//        noticed by itself); Art.fast.stats() → { frames, pages, mb, full: how much of the pages is used, strips, made }
// What keeps it small: few different ones of a kind (SEEDS, PUPILS), fewer frames for the slow acts (FR), the short acts
// less sharp (SHORT), no copy for the white blink of a hit, wet / slowed / netted as pictures of their own over any figure.
// Everything that moves by itself in a kept figure must repeat after Art.kit.BEAT seconds: sin(t * 3 n) or t / BEAT * n.

Art.fast = (function () {
  const { BEAT, clamp, num, shadow } = Art.kit;
  const PAGE = 1024,
    PAGE_H = 1024,
    MB = 4, // of a page
    BUDGET = 5, // ms of new frames in a tick
    FULL_BUDGET = 1.5; // … once the memory is full: a new frame pushes out another, so the nearest ready one is better
  const MAX_SCALE = 1.4; // pixels an art unit at most: sharper is not seen, only heavier
  // how many different ones are kept of a kind (others 2); a walker is one of six townspeople
  const SEEDS = { walker: 6 };
  const BOSSES = ['strongman', 'bus', 'rockstar', 'digger', 'circus', 'mayor'];
  const PUPILS = [4, 3, 9]; // the pupils kept for the posts, three that look different
  const NOBODY = ['soap', 'lantern']; // posts without a pupil
  let pages = [],
    strips = new Map(),
    max = 14, // pages
    scale = 0,
    made = 0,
    stamp = -1e9,
    spent = 0;
  let pad = null,
    pg = null;

  function clear() {
    for (const p of pages) p.c.width = p.c.height = 0; // a phone gives the memory back at once
    pages = [];
    strips = new Map();
  }
  // a place of w × h: on the shelf of any page that wastes the least height, else on a new shelf, else on a new page
  function place(w, h) {
    let shelf = null;
    for (const p of pages)
      for (const f of p.shelves) if (f.x + w <= PAGE && f.h >= h && f.h <= h * 1.3 + 8 && (!shelf || f.h < shelf.h)) shelf = f;
    if (!shelf) {
      const H = Math.min(PAGE_H, Math.ceil(h / 12) * 12);
      let p = pages.find((q) => q.y + H <= PAGE_H);
      if (!p) pages.push((p = page()));
      shelf = { p, x: 0, y: p.y, h: H };
      p.shelves.push(shelf);
      p.y += H;
    }
    const at = { p: shelf.p, x: shelf.x, y: shelf.y };
    shelf.x += w;
    shelf.p.n++;
    shelf.p.area += w * h;
    return at;
  }
  function page() {
    let c = null;
    if (pages.length >= max) {
      // full: the page nobody has looked at for the longest time is wiped, its frames are drawn again when needed
      let old = 0;
      for (let i = 1; i < pages.length; i++) if (pages[i].used < pages[old].used) old = i;
      const o = pages.splice(old, 1)[0];
      o.dead = true;
      c = o.c;
    } else {
      c = document.createElement('canvas');
      c.width = PAGE;
      c.height = PAGE_H;
    }
    const g = c.getContext('2d');
    g.clearRect(0, 0, PAGE, PAGE_H);
    return { c, g, y: 0, n: 0, area: 0, shelves: [], used: performance.now(), dead: false };
  }
  // draw a frame aside, find where it has any colour, keep that piece
  function make(bounds, draw, sharp) {
    const sc = scale * sharp,
      W = Math.ceil(bounds[2] * sc),
      H = Math.ceil(bounds[3] * sc);
    if (!pad) {
      pad = document.createElement('canvas');
      pg = pad.getContext('2d', { willReadFrequently: true });
    }
    if (pad.width < W || pad.height < H) {
      pad.width = Math.max(pad.width, W);
      pad.height = Math.max(pad.height, H);
    }
    pg.setTransform(1, 0, 0, 1, 0, 0);
    pg.globalAlpha = 1;
    pg.clearRect(0, 0, pad.width, pad.height);
    pg.setTransform(sc, 0, 0, sc, -bounds[0] * sc, -bounds[1] * sc);
    pg.save();
    draw(pg);
    pg.restore();
    const d = new Uint32Array(pg.getImageData(0, 0, W, H).data.buffer);
    let x0 = W,
      x1 = -1,
      y0 = H,
      y1 = -1;
    for (let y = 0; y < H; y++) {
      const r = y * W;
      let a = 0;
      while (a < W && !d[r + a]) a++;
      if (a === W) continue;
      let b = W - 1;
      while (!d[r + b]) b--;
      if (a < x0) x0 = a;
      if (b > x1) x1 = b;
      if (y < y0) y0 = y;
      y1 = y;
    }
    if (x1 < 0) return { none: true, p: {} };
    const w = Math.min(PAGE - 2, x1 - x0 + 3),
      h = Math.min(PAGE_H - 2, y1 - y0 + 3),
      q = place(w + 2, h + 2);
    q.p.g.drawImage(pad, x0 - 1, y0 - 1, w, h, q.x + 1, q.y + 1, w, h);
    made++;
    return {
      p: q.p,
      c: q.p.c,
      sx: q.x + 1,
      sy: q.y + 1,
      sw: w,
      sh: h,
      x: bounds[0] + (x0 - 1) / sc,
      y: bounds[1] + (y0 - 1) / sc,
      w: w / sc,
      h: h / sc,
    };
  }
  // Art.fast.at(s): the render says the scale of the figures itself (px of the canvas an art unit); then a figure drawn a
  // little bigger or squeezed for a moment does not throw all the frames away. at(0): noticed by itself again.
  let given = false;
  function at(s) {
    given = false;
    if (s) watchScale({ getTransform: () => ({ a: s, b: 0 }) });
    given = !!s;
  }
  function watchScale(ctx) {
    if (given) return;
    const m = ctx.getTransform(),
      s = Math.min(MAX_SCALE, Math.hypot(m.a, m.b));
    if (Math.abs(s - scale) > scale * 0.03) {
      clear();
      scale = s || 1;
    }
  }
  // frame i of n of the strip `key`; draw(ctx, i) draws it
  function get(key, i, n, bounds, draw, force, sharp = 1) {
    let s = strips.get(key);
    if (!s) strips.set(key, (s = new Array(n)));
    if (s[i] && !s[i].p.dead) return s[i];
    const now = performance.now();
    if (now - stamp > 9) {
      stamp = now;
      spent = 0;
    }
    if (!force && spent > (pages.length < max ? BUDGET : FULL_BUDGET))
      for (let d = 1; d < n; d++) {
        const f = s[(i + d) % n] || s[(i - d + n) % n];
        if (f && !f.p.dead) return f;
      }
    const f = make(bounds, (g) => draw(g, i), sharp);
    s[i] = f;
    spent += performance.now() - now;
    return f;
  }
  const blit = (ctx, f) => {
    f.p.used = performance.now();
    if (!f.none) ctx.drawImage(f.c, f.sx, f.sy, f.sw, f.sh, f.x, f.y, f.w, f.h);
  };

  // ---- zombies ----
  const FR = { walk: 14, charge: 10, bang: 8, stumble: 8, ko: 6, cast: 12, jump: 6, cured: 8, stun: 8, eat: 8, wait: 8, fly: 8, fall: 4 };
  const SHORT = { stumble: 0.8, ko: 0.8, stun: 0.8, jump: 0.8, fall: 0.8, eat: 0.8, cured: 0.8 }; // soon over: less sharp
  const STATES = { slowed: 6, wet: 8, netted: 6 }; // frames of a picture that lies over the figure
  // what of the flags changes the figure: all that is taken from it (false), and these
  const SHOWN = /^(signDown|door|painted|quiet|playing|empty|balloons|cure|load)$/;
  function flagKey(f) {
    let s = '';
    if (f)
      for (const k in f) {
        const v = f[k];
        if (v === false ? !STATES[k] : (v || v === 0) && SHOWN.test(k))
          s += k + (typeof v === 'number' ? (k === 'balloons' ? Math.round(v) : Math.round(v * 4)) : v === true ? 1 : v ? v : 0);
      }
    return s;
  }
  function zombie(ctx, kind, o = {}, force) {
    watchScale(ctx);
    const act = FR[o.act] ? o.act : 'walk',
      n = FR[act],
      t = num(o.t, 0),
      k = clamp(num(o.k, 0)),
      big = o.boss || BOSSES.includes(kind),
      many = big ? 1 : kind === 'walker' && o.look ? 2 : SEEDS[kind] || 2,
      seed = Math.abs(Math.round(num(o.seed, 1))) % many,
      off = seed / many;
    const q =
        act === 'walk' || act === 'charge'
          ? num(o.walk, 0)
          : act === 'bang'
            ? t
            : act === 'stun' || act === 'eat' || act === 'wait' || act === 'fly' || act === 'fall'
              ? t / BEAT + off
              : Math.min(k, 0.999),
      i = Math.floor((q - Math.floor(q)) * n) % n;
    const a = num(o.armour, 1),
      arm = a <= 0 ? 0 : a < 0.33 ? 0.25 : a < 0.66 ? 0.5 : 1,
      up = num(o.y, 0),
      hurt = clamp(num(o.hurt, 0));
    const key = kind + '|' + (o.look || '') + seed + act + arm + flagKey(o.flags) + (o.phase || '') + (up ? 'u' : ''),
      bounds = big ? [-190, -290, 380, 318] : [-140, -215, 260, 245];
    const draw = (g, j) => {
      const v = (j + 0.5) / n;
      Art.zombie(
        g,
        kind,
        Object.assign({}, o, {
          seed,
          act,
          armour: arm,
          hurt: 0,
          y: 0,
          solid: true,
          noStates: true,
          noShadow: up > 0,
          walk: act === 'walk' || act === 'charge' ? v : 0.1,
          k: v,
          t: act === 'bang' ? v : v * BEAT,
        }),
      );
    };
    const f = get(key, i, n, bounds, draw, force, big ? 1 : SHORT[act]);
    if (force) return;
    ctx.save();
    const fade = act === 'ko' ? 1 - clamp((k - 0.72) / 0.28) : act === 'cured' ? 1 - clamp((k - 0.85) / 0.15) : 1;
    if (fade < 1) ctx.globalAlpha *= fade;
    if (up) {
      const wide = (big ? 40 : 24) * clamp(1 - up * 0.3, 0.45);
      shadow(ctx, wide, wide * 0.28, 5, 0, 0.2);
      ctx.translate(0, -up * ART_CELL_H);
    }
    if (hurt > 0.02) ctx.scale(1 + hurt * 0.07, 1 - hurt * 0.07);
    blit(ctx, f);
    if (hurt > 0.02) {
      ctx.globalAlpha *= hurt * 0.7;
      ctx.globalCompositeOperation = 'lighter';
      blit(ctx, f);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = fade;
    }
    if (o.flags && !(kind === 'mayor' && o.phase === 1)) for (const k in STATES) if (o.flags[k]) state(ctx, k, kind, big, t + off * BEAT);
    ctx.restore();
  }
  // wet, slowed, netted: the same picture over every figure of a size; what is drawn whole (WHOLE) shows no states
  const WHOLE = ['bus', 'digger'];
  function state(ctx, k, kind, big, t, force) {
    if (WHOLE.includes(kind)) return;
    const z = big ? 2 : kind === 'big' || kind === 'piggy' ? 1 : 0,
      n = STATES[k],
      q = t / BEAT,
      f = get(
        'Z' + k + z,
        Math.floor((q - Math.floor(q)) * n) % n,
        n,
        [-140, -220, 280, 250],
        (g, j) => {
          Art.kit.figure(g, true, () =>
            Art.zombieStates(g, { [k]: true }, { t: ((j + 0.5) / n) * BEAT, tall: [98, 128, 172][z], wide: [26, 42, 40][z] }),
          );
        },
        force,
      );
    if (!force) blit(ctx, f);
  }

  // ---- posts ----
  function post(ctx, kind, o = {}, force) {
    watchScale(ctx);
    const t = num(o.t, 0),
      k = clamp(num(o.shoot, 1)),
      lv = num(o.level, 1),
      hp = num(o.hp, 1),
      h = hp > 0.66 ? 1 : hp > 0.33 ? 0.5 : 0.2,
      seed = NOBODY.includes(kind) ? 1 : PUPILS[Math.abs(Math.round(num(o.seed, 1))) % PUPILS.length],
      rest = k >= 1 || o.off,
      n = rest ? 6 : 8;
    const q = rest ? t / BEAT : k,
      i = Math.floor((q - Math.floor(q)) * n) % n,
      key = 'P' + kind + lv + (o.mastery || '') + h + seed + (o.off ? 'o' : '') + (o.boost ? 'b' : '') + (rest ? 'r' : '');
    const f = get(
      key,
      i,
      n,
      [-100, -185, 290, 215],
      (g, j) => {
        const v = (j + 0.3) / n;
        Art.post(g, kind, Object.assign({}, o, { seed, hp: h, shoot: rest ? 1 : v, t: v * BEAT }));
      },
      force,
    );
    if (!force) blit(ctx, f);
  }
  function barricade(ctx, o = {}, force) {
    watchScale(ctx);
    const hp = num(o.hp, 1),
      h = hp <= 0 ? 0 : hp < 0.15 ? 0.1 : hp < 0.33 ? 0.25 : hp < 0.5 ? 0.45 : hp < 0.66 ? 0.6 : 1,
      s = num(o.seed, 1) % 5;
    const f = get(
      'B' + num(o.level, 0) + '|' + h + s,
      0,
      1,
      [-110, -170, 190, 200],
      (g) => Art.barricade(g, { level: o.level, hp: h, seed: s }),
      true,
    );
    if (!force) blit(ctx, f);
  }
  function shot(ctx, kind, o = {}, force) {
    watchScale(ctx);
    const n = 8,
      q = (num(o.t, 0) / BEAT) * 2,
      i = Math.floor((q - Math.floor(q)) * n) % n,
      seed = Math.abs(Math.round(num(o.seed, 1))) % 3;
    const f = get(
      'S' + kind + seed,
      i,
      n,
      [-90, -60, 180, 120],
      (g, j) => Art.shot(g, kind, { seed, k: 0.5, t: ((j / n) * BEAT) / 2 }),
      force,
    );
    if (!force) blit(ctx, f);
  }

  // the drone in the air; o.y (in cells) is a shift here, so a drone may bob and dive from the same frames
  function drone(ctx, o = {}, force) {
    watchScale(ctx);
    const k = clamp(num(o.k, 1)),
      rest = k >= 1,
      n = 8,
      q = rest ? num(o.t, 0) / BEAT : k,
      y = num(o.y, 1.35);
    const f = get(
      'D' + (o.net ? 1 : 0) + (o.second ? 1 : 0) + (rest ? 'r' : ''),
      Math.floor((q - Math.floor(q)) * n) % n,
      n,
      [-80, -110, 160, 160],
      (g, j) => Art.drone(g, Object.assign({}, o, { y: 0, noShadow: true, k: rest ? 1 : (j + 0.3) / n, t: ((j + 0.3) / n) * BEAT })),
      force,
    );
    if (force) return;
    ctx.save();
    if (!o.noShadow) shadow(ctx, 25, 7, -4, 0, 0.18);
    ctx.translate(0, -y * ART_CELL_H);
    blit(ctx, f);
    ctx.restore();
  }

  // what a day needs, the soonest first; forgets the day before. o: { zombies, posts, levels, wet, looks: of the walkers }
  function day(o = {}) {
    clear();
    const list = [],
      kinds = o.zombies || [],
      each = (act, more) => {
        for (const kind of kinds)
          for (let seed = 0; seed < (BOSSES.includes(kind) ? 1 : SEEDS[kind] || 2); seed++) {
            const p = Object.assign({ act, seed, flags: {}, armour: 1 }, more);
            if (kind === 'walker' && o.looks) p.look = o.looks[seed % o.looks.length];
            list.push(['zombie', kind, p]);
          }
      };
    for (const kind of o.posts || [])
      for (const level of o.levels || [1])
        for (let seed = 0; seed < (NOBODY.includes(kind) ? 1 : PUPILS.length); seed++) list.push(['post', kind, { level, seed, hp: 1 }]);
    each('walk');
    each('bang');
    each('stumble', { armour: 1 });
    each('ko', { armour: 0 });
    if (o.wet) list.push(['state', 'wet', {}]);
    return list;
  }

  // draw frames ahead of time, for at most `ms`; the scale is that of the last canvas drawn on (or `s`)
  let left = null,
    from = null;
  function warm(list, ms = 6, s) {
    if (list !== from) {
      from = list;
      left = [];
      for (const [type, kind, o] of list) {
        const n = type === 'zombie' ? FR[(o && o.act) || 'walk'] || 16 : type === 'post' ? 8 : type === 'barricade' ? 1 : 8;
        for (let i = 0; i < n; i++) left.push([type, kind, o, (i + 0.5) / n]);
        if (type === 'post') for (let i = 0; i < 6; i++) left.push(['rest', kind, o, (i + 0.5) / 6]);
      }
    }
    const end = performance.now() + ms,
      m = s || scale || 1,
      ctx = { getTransform: () => ({ a: m, b: 0 }) };
    while (left.length && performance.now() < end) {
      // full, and every page is in use: what is still on the list would only push out what stands before it
      const room = pages.length < max || pages.some((p) => p.used < end - 15000);
      if (!room) return (left.length = 0);
      const [type, kind, o, v] = left.shift(),
        t = v * BEAT,
        more = (p) => Object.assign({}, o, p);
      if (type === 'barricade') barricade(ctx, o, true);
      else if (type === 'zombie') zombie(ctx, kind, more({ walk: v, k: v, t: o && o.act === 'bang' ? v : t }), true);
      else if (type === 'post') post(ctx, kind, more({ shoot: v, t }), true);
      else if (type === 'rest') post(ctx, kind, more({ shoot: 1, t }), true);
      else if (type === 'state') (watchScale(ctx), state(ctx, kind, 'walker', false, t, true));
      else if (type === 'drone') drone(ctx, more({ k: 1, t }), true);
      else shot(ctx, kind, more({ t: t / 2 }), true);
    }
    return left.length;
  }
  const stats = () => ({
    frames: pages.reduce((n, p) => n + p.n, 0),
    pages: pages.length,
    mb: pages.length * MB,
    full: pages.reduce((n, p) => n + p.area, 0) / Math.max(1, pages.length * PAGE * PAGE_H), // how much of the pages is used
    strips: strips.size,
    scale,
    made,
  });
  // how much memory the frames may take: 56 MB unless told otherwise; a computer with a big screen may have 120
  function limit(mb) {
    max = Math.max(4, Math.floor(mb / MB));
    if (pages.length > max) clear();
  }
  return { zombie, post, barricade, shot, drone, day, warm, limit, at, clear, stats };
})();
