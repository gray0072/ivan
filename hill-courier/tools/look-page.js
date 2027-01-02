'use strict';
// The sheets of tools/look.html: Look.sheet('cars' | 'parts' | 'cargo' | 'faces' | 'plants' | 'folk2' | 'far' | 'profiles') and Look.scene(delivery, options).

// To measure: look.html?soft keeps every canvas in main memory, drawn by the processor alone; ?card keeps the bitmaps on the graphics card.
// (Without either, reading a pixel back throws Chrome from one way into the other in every frame.)
if (location.search) for (const C of location.search === '?soft' ? [HTMLCanvasElement, OffscreenCanvas] : [HTMLCanvasElement]) { const get = C.prototype.getContext; C.prototype.getContext = function (k, o) { return get.call(this, k, { ...o, willReadFrequently: true }); }; }

const Look = (() => {
  let canvas = document.getElementById('c'), ctx, W, H, dpr;
  function size() { if (Render.canvas) canvas = Render.canvas; dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function back(a = '#a9dcf2', b = '#e9f4d8') { size(); const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  const text = (s, x, y, px = 11) => { ctx.fillStyle = '#3b2a44'; ctx.font = '600 ' + px + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s, x, y); };
  const B = (o) => Build.fix(Object.assign(Build.default(), o));

  // machines of every kind, also the extremes
  const CARS = [
    ['default', {}], ['dachshund', { length: 4, clearance: 0, wheelF: 0, wheelR: 0, paint: 'orange', engine: 'electric', energy: 'batHeavy', energyAt: 'mid' }],
    ['grasshopper', { length: 2, clearance: 4, wheelF: 4, wheelR: 4, paint: 'green' }], ['mosquito', { length: 0, clearance: 2, wheelF: 1, wheelR: 1, bed: 0, paint: 'yellow', engine: 'electric', energy: 'batLight', engineAt: 'mid' }],
    ['bull', { length: 4, clearance: 2, wheelF: 3, wheelR: 4, engine: 'diesel', energy: 'tankL', bed: 2, paint: 'blue' }], ['tractor', { length: 2, clearance: 3, wheelF: 1, wheelR: 4, engine: 'diesel', energy: 'tankS', paint: 'green' }],
    ['tracks', { gear: 'tracks', paint: 'teal', engine: 'diesel', energy: 'tankL', energyAt: 'mid' }], ['tracks long', { gear: 'tracks', length: 4, clearance: 1, wheelF: 2, wheelR: 2, paint: 'yellow', bed: 2 }],
    ['tracks tall', { gear: 'tracks', length: 3, clearance: 4, wheelF: 3, wheelR: 1, paint: 'violet' }], ['sticky', { gear: 'sticky', paint: 'white', engine: 'electric', energy: 'batQuick' }],
    ['studs', { gear: 'studs', paint: 'blue', engine: 'electric', energy: 'batHeavy', energyAt: 'mid', wheelF: 3, wheelR: 3 }], ['fast low', { gear: 'fast', length: 3, clearance: 0, engine: 'turbo', energy: 'tankS', paint: 'red', gadget: 'wing', engineAt: 'rear', energyAt: 'front', bed: 0 }],
    ['turbo high', { gear: 'fast', engine: 'turbo', engineHigh: true, energyAt: 'mid', paint: 'black', length: 3 }], ['engine mid', { engineAt: 'mid', energyAt: 'front', paint: 'pink' }],
    ['engine rear high', { engineAt: 'rear', engineHigh: true, energyAt: 'rear', length: 3, paint: 'gold' }], ['both high mid', { engineAt: 'mid', engineHigh: true, energyAt: 'mid', energyHigh: true, length: 4, paint: 'teal' }],
    ['solar', { engine: 'electric', energy: 'batSolar', energyHigh: true, energyAt: 'rear', length: 3, paint: 'white' }], ['booster', { gadget: 'booster', paint: 'orange', engine: 'turbo', energyAt: 'mid' }],
    ['floats', { gadget: 'floats', paint: 'yellow', clearance: 3 }], ['magnet', { gadget: 'magnet', paint: 'violet', bed: 2 }],
    ['spring', { gadget: 'spring', paint: 'green', clearance: 3, wheelF: 1, wheelR: 1 }], ['winch', { gadget: 'winch', paint: 'red', engine: 'diesel', clearance: 3, wheelF: 3, wheelR: 3 }],
    ['tiny wheels tall', { clearance: 4, wheelF: 0, wheelR: 0, length: 1, paint: 'pink' }], ['big front', { wheelF: 4, wheelR: 0, clearance: 1, length: 3, paint: 'blue' }],
    ['big and low', { wheelF: 4, wheelR: 4, clearance: 0, length: 4, paint: 'black', bed: 2 }], ['all front', { engine: 'diesel', energy: 'tankL', engineAt: 'front', energyAt: 'front', paint: 'orange', length: 3 }],
    ['all rear', { engine: 'electric', energy: 'batHeavy', engineAt: 'rear', energyAt: 'rear', length: 3, paint: 'teal' }], ['short deep', { length: 1, wheelF: 2, wheelR: 2, bed: 2, paint: 'gold' }]
  ];
  const LOADS = [['crate', 'crate'], ['melon', 'melon', 'melon'], ['cake'], ['sheep', 'sheep'], ['anvil'], ['bell'], ['crate', 'crate', 'crate']];
  function cars(from = 0, cols = 7, rows = 4, pose = {}) {
    back(); const w = W / cols, h = H / rows, k = Math.min(w / 4.6, h / 2.9); Sprites.stamp++; Sprites.ppm = k * dpr;
    CARS.slice(from, from + cols * rows).forEach(([name, o], i) => {
      const x = (i % cols + 0.5) * w, y = (Math.floor(i / cols) + 0.86) * h; ctx.fillStyle = '#8fc46a'; ctx.fillRect(x - w * 0.46, y, w * 0.92, 3);
      Render.car(ctx, B(o), { x, y, scale: k, t: 1.2 + i, cargo: LOADS[i % LOADS.length], mood: People.MOODS[i % 7], energy: 0.9 - (i % 5) * 0.18, still: true, ...pose }); text(name, x, y + 14, 10);
    });
  }
  // is the load seen? The same melons in every running gear, wheel size, clearance and depth of the bed; k: px per metre (small: as in a fast jump)
  function loads(k = 0, kinds = ['melon', 'melon', 'melon'], pose = {}) {
    back(); const rows = [['plain', 2], ['tracks', 2], ['tracks', 3], ['plain', 4], ['tracks', 4], ['sticky', 3]], cols = []; for (const [length, clearance] of [[1, 2], [2, 1], [2, 2], [2, 3], [4, 0], [4, 2]]) for (const bed of [0, 1, 2]) if (length !== 1 || bed === 1) cols.push([length, clearance, bed]);
    const w = W / 8, h = H / 12, q = k || Math.min(w / 4, h / 1.9); Sprites.stamp++; Sprites.ppm = q * dpr;
    rows.forEach(([gear, r], j) => cols.forEach(([length, clearance, bed], i) => {
      const x = (i % 8 + 0.5) * w, y = (j * 2 + Math.floor(i / 8) + 0.86) * h, o = { gear, wheelF: r, wheelR: r, length, clearance, bed, paint: ['red', 'blue', 'green', 'yellow', 'white', 'violet'][j] }; ctx.fillStyle = '#8fc46a'; ctx.fillRect(x - w * 0.46, y, w * 0.92, 2);
      Render.car(ctx, B(o), { x, y, scale: q, t: 1.2 + i, cargo: kinds, energy: 0.8, still: true, ...pose }); text(gear + ' ' + r + ' L' + length + ' H' + clearance + ' bed ' + bed, x, y + 9, 8);
    }));
  }
  function parts() {
    back(); const list = [...PartsArt.engines, ...PartsArt.energies, 'plain', 'fast', 'tracks', 'sticky', 'studs', ...PartsArt.gadgets], cols = 7, w = W / cols, h = H / 3, k = Math.min(w, h) / 0.85; Sprites.ppm = k * dpr;
    list.forEach((id, i) => { const x = (i % cols + 0.5) * w, y = (Math.floor(i / cols) + 0.45) * h; ctx.save(); ctx.translate(x, y); ctx.scale(k, -k); const p = (PARTS.engine[id] || PARTS.energy[id] || {}).box, q = p ? Math.min(0.62 / p[0], 0.5 / p[1]) : 1; if (p) ctx.scale(q, q); PartsArt.icon(ctx, id, p ? p[0] / 0.88 : 0.62, p ? p[1] / 0.8 : 0.52); ctx.restore(); text(id, x, y + h * 0.46); });
  }
  function cargo(t = 1.1) {
    back(); const kinds = Object.keys(CARGO), cols = kinds.length, w = W / cols, h = H / 3, k = Math.min(w / 0.95, h / 1.5); Sprites.ppm = k * dpr;
    kinds.forEach((kind, i) => [1, 0.7, 0.2].forEach((hp, s) => { const x = (i + 0.5) * w, y = (s + 0.7) * h, d = CARGO[kind].shape, q = Math.min(1, 0.95 / (CargoArt.size(d)[0] * 2)); ctx.save(); ctx.translate(x, y); ctx.scale(k * q, -k * q); CargoArt.draw(ctx, { kind, x: 0, y: 0, a: s === 1 ? 0.15 : 0, shape: d, hp, data: { awake: s === 2, heat: s } }, { t: t + i, fear: s === 1 ? 1 : 0 }); ctx.restore(); if (!s) text(kind, x, 14); }));
  }
  function faces() {
    back(); const n = People.MOODS.length, w = W / n, k = w / 0.75; Sprites.ppm = k * dpr;
    People.MOODS.forEach((m, i) => { const x = (i + 0.55) * w; ctx.save(); ctx.translate(x, H * 0.32); ctx.scale(k, -k); People.courier(ctx, { x: 0, y: 0, r: 0.17 }, { mood: m, t: 1 + i, wind: i * 2, cheer: m === 'joy', up: m === 'scared' ? 1 : 0 }); ctx.restore(); text(m, x, H * 0.62); });
    const kk = H * 0.3 / 1.7; Sprites.ppm = kk * dpr; Object.keys(People.FOLK).forEach((f, i) => { ctx.save(); ctx.translate((i + 0.5) * W / 10, H * 0.97); ctx.scale(kk, -kk); People.folk(ctx, f, 0, 0, 1 + i, i % 2 === 0); ctx.restore(); });
  }

  function plants(region = 'valley') {
    back(); const art = regionArt(region), P = PlantsArt.PLANTS, T = ['house', 'postbox', 'coin', 'can', 'parcel'], cols = 13, w = W / cols, h = H / 5.6; Sprites.stamp++; Sprites.ppm = 40 * dpr;
    P.forEach((k, i) => { const x = (i % cols + 0.5) * w, y = (Math.floor(i / cols) + 0.9) * h, q = h / 5.6; ctx.save(); ctx.translate(x, y); ctx.scale(q, -q); Sprites.put(ctx, PlantsArt.plant(k, art, 1)); ctx.restore(); text(k, x, y + 14); });
    Sprites.ppm = 60 * dpr; T.forEach((k, i) => { const q = k === 'house' ? h / 3.6 : h / 1.6; ctx.save(); ctx.translate((i + 0.6) * W / 8, H * 0.8 - (i > 1 ? h * 0.3 : 0)); ctx.scale(q, -q); ThingsArt.pic(ctx, k, k === 'house' ? 1 : ''); ctx.restore(); });
    ThingsArt.SIGNS.forEach((k, i) => { ctx.save(); ctx.translate((i + 0.5) * W / ThingsArt.SIGNS.length, H * 0.98); ctx.scale(Math.min(50, W / ThingsArt.SIGNS.length), -Math.min(50, W / ThingsArt.SIGNS.length)); ThingsArt.pic(ctx, 'sign', k); ctx.restore(); });
    ['graze', 'look', 'moo', 'run'].forEach((m, i) => { ctx.save(); ctx.translate(W * (0.66 + i * 0.09), H * 0.8); ctx.scale(60, -60); ThingsArt.cow(ctx, 0, 0, 1.3 + i, { mood: m }); ctx.restore(); });
  }
  // the houses, the landmarks asleep and awake, SkyDrop's moods, the inhabitants
  function folk2(t = 1.3, regions = ['valley', 'forest', 'canyon', 'snow'], from = 0) {
    back(); Sprites.stamp++; Sprites.ppm = 46 * dpr; const put = (x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, -k); fn(); ctx.restore(); };
    regions.forEach((r, i) => [0, 1].forEach((on) => { const x = (i * 2 + on + 0.5) * W / (regions.length * 2), art = regionArt(r); put(x - 38, H * 0.24, 34, () => VillageArt.house(ctx, art, i, on, t)); put(x, H * 0.56, 34, () => VillageArt.mark(ctx, art, on, t)); if (!on) text(r, x + 60, 16); }));
    Sprites.ppm = 95 * dpr; SkyDropArt.MOODS.forEach((m, i) => { put((i + 0.4) * W / 5, H * 0.78, 95, () => SkyDropArt.draw(ctx, 0, 0, t + i, { mood: m, parcel: i < 2, say: [null, 'snail', 'clock', null, 'cup'][i], ground: m === 'sulk' })); text(m, (i + 0.4) * W / 5, H * 0.86); });
    PlantsArt.CRITTERS.slice(from, from + 8).forEach((k, i) => [0, 1].forEach((n) => put((i * 2 + n + 0.5) * W / 16, H * 0.985, 70, () => PlantsArt.critter(ctx, k, 0, 0, t + 0.6 + i, n, i, n * 0.9))));
  }
  function profiles() { back(); const list = Track.all().filter((d) => d.region !== 'look' && d.n < 200), n = list.length; list.forEach((d, i) => { const t = Track.compile(d, 1), h = (H - 20) / n; Render.profile(ctx, t, { x: 8, y: 6 + i * h, w: W - 16, h: h * 0.72 }, { fail: i % 2 ? 90 : undefined }); Render.profile(ctx, t, { x: W * 0.2, y: 8 + i * h + h * 0.74, w: W * 0.6, h: h * 0.2 }, { strip: true, car: 40 + i * 20, fail: 120 }); }); }

  // ---------- scenes: a delivery driven by the bot up to a place, then drawn as in the game ----------
  let run = null;
  // o: { build, at (metres: the machine is put there first), x (metres to reach) | t (seconds more), input: fn(run) instead of the bot, endless, region (other colours), weather, event: false (no avalanche), view }
  function scene(id, o = {}) {
    stop(); if (!Render.canvas) Render.init(canvas); size(); Render.resize();
    const track = o.endless ? Track.endless(id, o.seed || 3) : Track.compile(Track.find(id), 7); if (o.region) track.region = o.region; if (o.weather) track.weather = o.weather; if (o.event === false) track.event = null;
    run = Sim.create({ track, build: B(o.build || {}), cargo: o.cargo || (o.endless ? ['crate', 'crate'] : Track.find(id).cargo), difficulty: 'medium', seed: 5 });
    if (o.at !== undefined) { Sim._place(run, o.at, null); Render.frame(run, 1, { dt: 0 }); } const t0 = run.t;
    const goal = () => (o.x !== undefined ? run.car.body.x >= o.x : run.t - t0 >= (o.t || 0)) && (!o.air || run.car.airTime > o.air); let n = 0;
    const view = { dt: 1 / 60, ...o.view }; if (o.view && o.view.prepare) Render.prepare(run); Render.frame(run, 1, { ...view, time: 0 });
    while (n++ < 120 * 90 && !run.over && !goal()) { Sim.step(run, o.input ? o.input(run) : Bot.drive(run)); if (n % 2 === 0) { if (o.fast) Camera.update({ x: run.car.body.x, y: run.car.body.y, vx: run.car.body.vx, vy: run.car.body.vy, grounded: run.car.grounded, airTime: run.car.airTime }, track, { w: W, h: H, top: 40, bottom: 0 }, 1 / 60); else Render.frame(run, 1, { ...view, time: run.t }); } }
    for (let i = 0; i < (o.after || 0) * 120; i++) { Sim.step(run, { gas: 0, brake: 0 }); if (i % 2) Render.frame(run, 1, { ...view, time: run.t + i / 120 }); }
    Render.frame(run, 1, { ...view, time: run.t }); return { x: +run.car.body.x.toFixed(1), t: +run.t.toFixed(1), over: run.over, cause: run.cause, live: Effects.live, sprites: Sprites.count + ' / ' + (Sprites.pixels / 1e6).toFixed(1) + ' Mpx', sky: (Sky.pixels / 1e6).toFixed(1) + ' Mpx' };
  }
  // Waits until everything that was drawn is really there. ?soft, ?card: a pixel of the canvas is read; without either the canvas lives on the graphics card and is copied
  // into a small canvas that is read (reading the big one itself would move it off the card).
  let probe = null;
  function settle() { const c = Render.canvas; if (location.search) { c.getContext('2d').getImageData(0, 0, 1, 1); return; } if (!probe) { probe = document.createElement('canvas'); probe.width = probe.height = 1; probe = probe.getContext('2d', { willReadFrequently: true }); } probe.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); probe.getImageData(0, 0, 1, 1); }
  // ms per frame with the raster really done: every frame is followed by settle(). `worst`: [frame, ms, new pictures] of the slowest ones; the work that waits from before is done first
  function perf(frames = 240) {
    settle(); settle(); const all = [], js = [], slow = [];
    for (let i = 0; i < frames; i++) { Sim.step(run, Bot.drive(run)); Sim.step(run, Bot.drive(run)); const n = Sprites.made, a = performance.now(); Render.frame(run, 1, { dt: 1 / 60, time: run.t }); const b = performance.now(); settle(); const e = performance.now() - a; js.push(b - a); all.push(e); slow.push([i, +e.toFixed(1), Sprites.made - n]); if (run.over) break; }
    const med = (l, q) => +l.sort((a, b) => a - b)[Math.floor(l.length * q)].toFixed(2); slow.sort((a, b) => b[1] - a[1]); return { frames: all.length, size: Render.canvas.width + 'x' + Render.canvas.height, best10: med(all, 0.1), median: med(all, 0.5), p95: med(all, 0.95), p99: med(all, 0.99), max: med(all, 0.999), jsOnly: med(js, 0.5), jsMax: med(js, 0.999), worst: slow.slice(0, 4), quality: Render.quality };
  }
  // a real drive on the screen's own clock, nothing read back: the longest gaps between two frames and the longest work of our own
  function smooth(seconds = 8) {
    return new Promise((done) => { const gaps = [], work = [], made = Sprites.made; let last = 0, acc = 0; const t0 = performance.now(); const loop = (now) => { if (last) gaps.push(now - last); acc = Math.min(0.1, acc + (last ? (now - last) / 1000 : 0)); last = now; while (acc >= Sim.DT) { Sim.step(run, Bot.drive(run)); acc -= Sim.DT; } const a = performance.now(); Render.frame(run, acc / Sim.DT, { dt: 1 / 60 }); work.push(performance.now() - a); if (now - t0 < seconds * 1000 && !run.over) return requestAnimationFrame(loop); const top = (l) => l.sort((x, y) => y - x).slice(0, 5).map((v) => +v.toFixed(1)); const n = work.length, mid = +work.slice().sort((x, y) => x - y)[n >> 1].toFixed(2); done({ frames: n, gaps: top(gaps), work: top(work), workMedian: mid, newPictures: Sprites.made - made }); }; requestAnimationFrame(loop); });
  }
  // ms of each part of a frame: every part is followed by reading a pixel back, so its raster work is counted with it
  function cost(frames = 80) {
    const sum = {}, undo = []; let inner = 0, now = {}; const read = settle;
    const wrap = (o, n, k) => { const f = o[n]; undo.push(() => { o[n] = f; }); o[n] = function (...a) { if (inner) return f.apply(o, a); inner = 1; read(); const t = performance.now(), r = f.apply(o, a); read(); now[k] = (now[k] || 0) + performance.now() - t; inner = 0; return r; }; };
    wrap(Sky, 'draw', 'sky'); wrap(Ground, 'drawBack', 'plants'); wrap(Things, 'back', 'things'); wrap(Ground, 'drawLife', 'life'); wrap(Dangers, 'draw', 'danger'); wrap(Ground, 'drawRoad', 'road'); wrap(Ground, 'drawFront', 'front'); wrap(CarArt, 'back', 'car back'); wrap(CarArt, 'front', 'car front'); wrap(CargoArt, 'draw', 'cargo'); wrap(Effects, 'draw', 'effects'); wrap(Effects, 'air', 'air');
    wrap(CarArt, 'beam', 'beam'); Render.layers.forEach((l, i) => { for (const n of ['far', 'back', 'road', 'front', 'shine', 'over']) if (l[n]) wrap(l, n, ['caves', 'lava', 'weather', 'barriers', 'onlookers', 'finale', 'telescope'][i] + ' ' + n); });
    wrap(Effects, 'speedLines', 'nothing (the cost of reading back)');
    for (let i = 0; i < frames && !run.over; i++) { Sim.step(run, Bot.drive(run)); Sim.step(run, Bot.drive(run)); now = {}; if (i % 2) { inner = 1; read(); const a = performance.now(); Render.frame(run, 1, { dt: 1 / 60, time: run.t }); read(); now['whole frame'] = performance.now() - a; inner = 0; } else Render.frame(run, 1, { dt: 1 / 60, time: run.t }); for (const k in now) (sum[k] = sum[k] || []).push(now[k]); }
    undo.forEach((f) => f()); for (const k in sum) { const l = sum[k].sort((a, b) => a - b), q = (p) => +l[Math.floor(l.length * p)].toFixed(2); sum[k] = [q(0.1), q(0.5)]; } return sum;      // [the best tenth, the middle]: the first is the cost on a quiet computer
  }
  // drive yourself: arrows
  function play(id = 'valley-1', o = {}) { scene(id, { ...o, t: 0 }); const K = {}; onkeydown = (e) => { K[e.key] = 1; }; onkeyup = (e) => { K[e.key] = 0; }; let last = performance.now(), acc = 0; const loop = (now) => { raf = requestAnimationFrame(loop); acc = Math.min(0.1, acc + (now - last) / 1000); last = now; while (acc >= Sim.DT) { Sim.step(run, { gas: K.ArrowRight || 0, brake: K.ArrowLeft || 0, horn: !!K[' '], gadget: !!K.ArrowUp }); acc -= Sim.DT; } Render.frame(run, acc / Sim.DT); }; raf = requestAnimationFrame(loop); }

  const far = () => folk2(1.3, ['volcano', 'summit', 'moon'], 5);
  function bars() { back(); const t = Track.compile(Track.find('look-bars'), 1); Render.profile(ctx, t, { x: 0, y: 0, w: W, h: 210 }, { load: { kg: 800, size: 4, height: 1.5, clearance: 0.33, rF: 0.33, rR: 0.33 } }); Render.profile(ctx, t, { x: 0, y: 220, w: W, h: 200 }, { from: 0, to: 90 }); ctx.fillStyle = '#8fc7d8'; ctx.fillRect(0, 430, W, 300); [['gate', { max: 480 }], ['gate', { min: 900 }], ['gate', { len: 2.8 }], ['gate', {}], ['fence', {}], ['hook', {}], ['gas', {}], ['gate', { reach: 3.5 }], ['beam', { h: 1.4 }], ['stumps', { h: 0.4 }], ['grid', { r: 0.5 }]].forEach(([type, o], i) => { const x = 60 + (i % 7) * 130, y = 500 + (i > 6 ? 110 : 0); BarrierArt.tag(ctx, x, y, { type, ...o }, 1); BarrierArt.tag(ctx, x, y + 50, { type, ...o }, 0.72, 0, i < 3 || i > 6); }); const t2 = Track.compile(Track.find('look-shapes'), 1); ctx.fillStyle = '#eee'; Render.profile(ctx, t2, { x: 560, y: 560, w: W - 580, h: 150 }, { load: { kg: 800, size: 4, height: 1.5, clearance: 0.33, rF: 0.33, rR: 0.33 } }); }
  const SHEETS = { cars, loads, parts, cargo, faces, plants, folk2, far, profiles, bars };
  function sheet(name, ...a) { stop(); Sprites.stamp++; SHEETS[name](...a); }
  let raf = 0; function stop() { cancelAnimationFrame(raf); raf = 0; }
  const nav = document.getElementById('nav');
  for (const n of Object.keys(SHEETS)) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => sheet(n); nav.append(b); }
  for (const id of ['valley-1', 'valley-3', 'valley-5', 'look-forest', 'look-canyon', 'look-snow', 'look-race']) { const b = document.createElement('button'); b.textContent = 'drive ' + id; b.onclick = () => play(id); nav.append(b); }
  return { sheet, scene, play, perf, cost, smooth, SHEETS, CARS, B, get run() { return run; } };
})();
