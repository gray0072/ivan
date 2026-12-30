'use strict';

// School Defence — the yard on the screen (spec/contracts.md › Render): where a cell lies, what is under a finger, and the
// order in which a frame is drawn. The figures and shots are in render/crowd.js, the marks of building in render/marks.js,
// weather and night in render/light.js, what flashes and flies in render/effects.js, the big moments of the bosses in
// render/shows.js, the yard behind the start screen in render/backdrop.js. It reads S and changes nothing in it.
//
// The sim steps 30 times a second and the screen draws 60: game.js calls View.stepped() after every simStep and sets
// View.blend (0–1, how far the clock is on the way to the next step); positions are drawn between the last two steps.

const View = (() => {
  const FEET = 0.86;                 // the line of the feet in a lane, a share of its height
  const WIDE = 12.2;                 // cells across the screen: the school 1.85, the lanes 9, the street
  const SCHOOL = 1.85;
  const OVER = 1.22;                 // from the feet of lane 0 up to the strip, of a cell's width: a bucket on a head is seen whole
  const FLAT = 0.72;                 // a cell is never flatter than this, …
  const TALL = 0.84;                 // … nor taller (height / width)
  const DOOR = 0.52;                 // of a cell's width left of the lanes: no zombie comes further; the repair buttons end here
  const ON_ZOMBIE = 4;               // px round a zombie that still are the zombie while a card is picked
  const OVER_AT = [0.45, 0.58, 0.7]; // of a cell's height: where a finger lands that means the cell
  const HAND = 27;                   // how far the hero reaches to the right, art units
  // build: a post's kind, teacher: an id, hover: { lane, x }, post: the id of the one whose card is open;
  // aim: the id of the zombie under the mouse, tip: what a hint points at: 'zombie' | { lane, col } | null
  const mark = { build: null, teacher: null, hover: null, post: null, aim: null, tip: null };
  let canvas = null, ctx = null, W = 0, H = 0, k = 1, dirty = true, asleep = false;
  let geo = null, still = null, stillKey = '', clock = 0;
  const api = {
    mark, blend: 1,
    resize, draw, stepped, release, restore, prepare, warm, cellRect, mendRect, toPx, cellAtPx, laneXAtPx, zombieAtPx, zombieNear, zombieToCure, bossOver, ON_ZOMBIE, barricadeAtPx, headPx,
    get geo() { return geo; }, get ctx() { return ctx; }, get clock() { return clock; }, get size() { return { w: W, h: H, k }; }
  };

  // ---------- where everything lies ----------
  // The same scale with the strip and the bar shown or not, so that the kept frames made in the briefing fit the battle.
  function field() {
    const hud = Dom.$('hud');
    if (hud && !hud.hidden) {
      const st = getComputedStyle(hud), rem = Dom.rem(), f = Hud.field();
      return { y: f.y, h: f.h, l: Math.max(0, parseFloat(st.paddingLeft) - 0.6 * rem), r: Math.max(0, parseFloat(st.paddingRight) - 0.5 * rem) };
    }
    const st = getComputedStyle(document.documentElement), rem = Dom.rem();
    const top = parseFloat(st.getPropertyValue('--hudH')) * rem, bar = parseFloat(st.getPropertyValue('--barH')) * rem;
    return { y: top, h: H - top - bar, l: 0, r: 0 };
  }
  function layout() {
    const f = field(), w = W - f.l - f.r;
    let cw = w / WIDE, ch = Math.min(cw * TALL, (f.h - 4 - cw * OVER) / (LANES - FEET));
    if (ch < cw * FLAT) { cw = (f.h - 4) / (OVER + (LANES - FEET) * FLAT); ch = cw * FLAT; }
    const wide = w - cw * WIDE, spare = Math.max(0, f.h - 4 - cw * OVER - ch * (LANES - FEET));
    geo = { cw, ch, s: cw / 100, x0: f.l + cw * SCHOOL + wide * 0.45, y0: f.y + cw * OVER - ch * FEET + spare * 0.55, field: f };
    // the repair buttons stand on the wall between the hero and the doors, one to a lane
    const bw = Math.max(40, cw * 0.52), bh = Math.max(40, Math.min(ch - 2, cw * 0.66));
    geo.mend = { x: geo.x0 - cw * DOOR - bw, y: ch * 0.42 - bh / 2, w: bw, h: bh };
    const spot = Art.schoolSpot(geo.x0, H, { rows: LANES, y0: geo.y0, cell: { w: cw, h: ch } });
    geo.hero = { x: Math.min(spot.x, geo.mend.x - 3 - HAND * spot.s), y: spot.y, s: spot.s };
  }
  function resize() {
    canvas = Dom.$('game');
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    k = Util.canvasScale(W, H);
    const w = Math.round(W * k), h = Math.round(H * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx = canvas.getContext('2d', { alpha: false });
    layout();
    Art.fast.at(isCoarsePointer ? Math.min(FRAMES_SHARP_PHONE, geo.s * k) : geo.s * k);
    Art.fast.limit(isCoarsePointer ? FRAMES_MB_PHONE : FRAMES_MB_DESK);
    stillKey = '';
    dirty = true;
  }

  function cellRect(lane, col) { return { x: geo.x0 + col * geo.cw, y: geo.y0 + lane * geo.ch, w: geo.cw, h: geo.ch }; }
  // the place of the repair button of a lane, beside the bodies of its zombies
  function mendRect(lane) { const m = geo.mend; return { x: m.x, y: geo.y0 + lane * geo.ch + m.y, w: m.w, h: m.h }; }
  function toPx(lane, x) { return { x: geo.x0 + x * geo.cw, y: geo.y0 + (lane + FEET) * geo.ch }; }
  function laneAt(py) {
    const l = (py - geo.y0) / geo.ch;
    return l < -0.3 || l > LANES + 0.25 ? null : Util.clamp(Math.floor(l), 0, LANES - 1);
  }
  function cellAtPx(px, py) {
    const lane = laneAt(py), col = Math.floor((px - geo.x0) / geo.cw);
    return lane === null || col < 0 || col >= COLS ? null : { lane, col };
  }
  function laneXAtPx(px, py) {
    const lane = laneAt(py), x = (px - geo.x0) / geo.cw;
    return lane === null || x < -0.6 || x > COLS + 0.6 ? null : { lane, x: Util.clamp(x, 0, COLS) };
  }
  // the middle of a zombie's body and its height, in px
  function headPx(z) {
    const p = Crowd.place(z), f = Crowd.fit(z), tall = Crowd.tall(z) * geo.s * f.k;
    return { x: p.x, y: p.y - f.y * ART_CELL_H * geo.s, tall, half: (z.boss ? 0.42 : 0.17) * geo.cw };
  }
  // how far a point is from the picture of a zombie: 0 on it. The sign over one that asks for a stone is a part of it
  function away(z, px, py) {
    const b = headPx(z), sign = Effects.signOf(z);
    if (sign && Math.hypot(px - sign.x, py - sign.y) <= sign.r) return 0;
    if (Bodies.has(z)) { const q = geo.s * Crowd.fit(z).k; return Bodies.away(z, (px - b.x) / q, (py - b.y) / q) * q; }
    const dx = Math.max(0, Math.abs(px - b.x) - b.half), dy = Math.max(0, b.y - b.tall * 0.95 - py, py - b.y);
    return Math.hypot(dx, dy);
  }
  const ROUND = 60;                    // art units: arms and hats reach so far out of the box round a body
  // The zombie a tap means. The finger's own zombie first: of several under it the one whose middle it is on; of those as
  // near as the nearest one, the one nearest the school. lane: only those of this lane (a finger on a post)
  // and the drawn bodies of the big ones, that cover it from other lanes. Who asks for a stone right now goes first; then, in a
  // crowd, the one whose picture is on top under the finger
  function zombieAtPx(px, py, reach = TAP_RADIUS, lane = null) {
    let best = null, near = Infinity, mid = Infinity;
    const list = [];
    let seen = null, top = -Infinity;
    for (const z of S.zombies) {
      if (zombieOut(z)) continue;
      const d = away(z, px, py), sign = Effects.signOf(z);
      if (d === 0 && sign) return z;
      if (lane !== null && !inLane(z, lane) && !(d === 0 && Bodies.has(z))) continue;
      // a raised road sign or a hat is a part of the picture too, however far it is from the body (not with a card in the hand)
      if ((d === 0 || (lane === null && reach >= TAP_BESIDE && d < ROUND * geo.s)) && Light.shown(z) && Crowd.front(z) > top && Crowd.covers(z, px, py)) { seen = z; top = Crowd.front(z); }
      if (d > reach) continue;
      const m = d > 0 ? Infinity : Math.abs(px - headPx(z).x);
      list.push([z, d, m]); near = Math.min(near, d); mid = Math.min(mid, m);
    }
    if (seen) return seen;
    for (const [z, d, m] of list) if ((near > 0 ? d <= near + TAP_SAME : m <= mid + TAP_SAME / 2) && (!best || z.x < best.x)) best = z;
    return best;
  }
  // is a boss drawn over the middle of a cell? A tap there is a stone, so the cell is not shown as a free one
  function bossOver(lane, col) {
    const r = cellRect(lane, col);
    return S.zombies.some((z) => z.boss && !zombieOut(z) && OVER_AT.some((q) => away(z, r.x + r.w / 2, r.y + r.h * q) <= ON_ZOMBIE));
  }
  // the zombie nearest to a finger that stays down, whatever is under it
  function zombieNear(px, py, cells) {
    let best = zombieAtPx(px, py, 0), near = cells * geo.cw;
    if (best) return best;
    for (const z of S.zombies) { if (zombieOut(z)) continue; const d = away(z, px, py); if (d < near) { near = d; best = z; } }
    return best;
  }
  // the last morning: every tap is a dose for somebody, and every dose counts: who is under the finger, else the nearest one
  function zombieToCure(px, py) { return zombieNear(px, py, COLS * 2); }
  // a barricade leans with the wall, so its picture is higher than its lane
  function barricadeAtPx(px, py) {
    if (px < geo.x0 - geo.cw * 0.95 || px > geo.x0 + geo.cw * 0.2) return null;
    const lane = Math.round((py + 48 * geo.s - geo.y0) / geo.ch - FEET);
    return lane >= 0 && lane < LANES ? lane : null;
  }

  // ---------- what stands still: drawn once ----------
  function stillYard(o) {
    const key = [W, H, k, o.lanes, JSON.stringify(o.blocked), o.weather.rain, o.weather.night, geo.x0, geo.y0].join('|');
    if (key === stillKey && still && still.width) return still;
    stillKey = key;
    if (!still) still = document.createElement('canvas');
    still.width = canvas.width; still.height = canvas.height;
    const g = still.getContext('2d', { alpha: false }), cell = { w: geo.cw, h: geo.ch };
    g.setTransform(k, 0, 0, k, 0, 0);
    Art.yard(g, W, H, { cell, x0: geo.x0, y0: geo.y0, lanes: o.lanes, blocked: o.blocked, weather: o.weather, day: o.day });
    Art.school(g, geo.x0, H, { rows: LANES, y0: geo.y0, cell, day: o.day, night: o.weather.night, rain: o.weather.rain });
    return still;
  }

  // ---------- the kept frames of a day ----------
  let list = null, listFor = '';
  // called when the briefing of a day opens (or the day itself): the frames of its figures are drawn ahead by warm()
  function prepare(day) {
    if (!geo) resize();
    const def = DAYS[day], p = Prefs.progress, key = day + '|' + geo.s.toFixed(3) + '|' + k;
    if (key === listFor) return;
    listFor = key;
    const levels = [];
    for (let l = 1; l <= Math.min(2, Progress.maxLevel(day)); l++) levels.push(l);
    const posts = Briefing.offer(day).loadout.posts;
    list = Art.fast.day({ zombies: Progress.dayZombies(day), posts, levels, wet: false });
    if (def.boss) list.push(['zombie', def.boss, { act: 'cast', seed: 0, flags: {}, armour: 1 }]);
    if (posts.includes('drone')) list.push(['drone', '', {}]);
    for (const id of posts) if (POSTS[id].shot) list.push(['shot', POSTS[id].shot, { seed: 0 }], ['shot', POSTS[id].shot, { seed: 1 }], ['shot', POSTS[id].shot, { seed: 2 }]);
  }
  // → how many are left
  function warm(ms) {
    const left = list && geo ? Art.fast.warm(list, ms) : 0;
    if (!left) list = null;
    return left;
  }

  // ---------- a frame ----------
  function stepped() { Crowd.stepped(); }
  // the canvas in the units of a figure standing at (x, y) in px, z times bigger
  api.at = (x, y, z = 1) => { const q = k * geo.s * z; ctx.setTransform(q, 0, 0, q, k * (x + shX), k * (y + shY)); };
  // the canvas in CSS px
  api.flat = () => ctx.setTransform(k, 0, 0, k, k * shX, k * shY);
  let shX = 0, shY = 0;

  function draw(dt) {
    if (!ctx || asleep) return;
    const battle = !!S && !Dom.$('hud').hidden;
    if (!battle && !Backdrop.shown()) return;
    if (battle && dt <= 0 && !dirty) return;               // the pause: the picture stands
    dirty = false;
    clock += dt;
    ctx.globalAlpha = 1;
    if (!battle) { shX = shY = 0; Backdrop.draw(stillYard(Backdrop.yard), clock); return; }
    Effects.tick(dt);
    const sh = Effects.shaken();
    shX = sh.x; shY = sh.y;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const pic = stillYard(S);
    if (shX || shY) ctx.drawImage(pic, 0, 0);              // no gap at the edge while it shakes
    ctx.drawImage(pic, Math.round(k * shX), Math.round(k * shY));
    api.flat();
    Light.under();
    Marks.under();
    Shows.under();
    Crowd.ground();
    Crowd.school();
    for (let lane = 0; lane < LANES; lane++) Crowd.lane(lane);
    Crowd.air();
    Effects.draw();
    api.flat();
    Light.over(dt);
    Crowd.stones();
    api.flat();
    Shows.draw(dt);
    Effects.over();
    api.flat();
    Crowd.bars();
    Marks.over();
    Effects.words();
    Crowd.flyers();
    ctx.globalAlpha = 1;
  }

  // ---------- the page is hidden and shown again (docs/mobile.md) ----------
  function release() {
    asleep = true;
    if (!isCoarsePointer) return;
    Art.fast.clear(); listFor = '';
    if (still) { still.width = still.height = 0; }
    stillKey = '';
  }
  function restore() {
    asleep = false;
    if (!canvas) return;
    if (!alive()) {
      // a phone did not give the memory back: a new canvas in the same place
      const n = canvas.cloneNode(false);
      canvas.replaceWith(n);
      canvas = n; still = null;
      Field.attach(n);
    }
    resize();
    if (S) prepare(S.day);
  }
  // paints a pixel and reads it back
  function alive() {
    try {
      if (!ctx || (ctx.isContextLost && ctx.isContextLost())) return false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#ff0000'; ctx.fillRect(0, 0, 1, 1);
      return ctx.getImageData(0, 0, 1, 1).data[0] > 200;
    } catch (e) { return location.protocol === 'file:'; }
  }

  GameEvents.on('dayStart', () => { dirty = true; mark.aim = mark.tip = null; Crowd.clear(); Effects.clear(); Light.clear(); Shows.clear(); });
  return api;
})();
