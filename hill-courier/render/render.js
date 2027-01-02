// The picture of a drive, and single drawings for the screens. Global: Render (see spec/contracts.md "Render").
//   Render.init(canvas), Render.frame(run, alpha, view), Render.car(ctx, build, pose), Render.part(ctx, id, x, y, size, paint),
//   Render.cargo(ctx, kind, x, y, scale, o), Render.driver(ctx, x, y, size, o), Render.profile(ctx, track, box, marks), Render.backdrop(region, t, x),
//   Render.add(layer) (more to draw in a frame: caves, lava, weather, the last delivery; see `layers`),
//   Render.prepare(run) (paints everything the drive will need: call it while a screen still covers the road), Render.setQuality('auto' | 'high' | 'medium' | 'low'), Render.release(), Render.stats.
// No game rule lives here: the run is only read.

const Render = (() => {
  let canvas = null, ctx = null, W = 0, H = 0, D = 1, art = null, track = null, last = 0, auto = true, level = 2, seenRun = null, screenW = 0, screenH = 0;
  const CAP = [1.25, 1.5, 2], NAMES = ['low', 'medium', 'high'];
  // What only some roads have lives in files of its own (render/caves.js, lava.js, weather.js, finale.js). A layer is { reset(track, art), update(run, m, dt), gale(x, t), and, in the order of the
  // frame: far(ctx, V, o) (behind the plants), back (on the verge, before the road), road (on the road's coat, behind the machine), front (over the machine), shine (after the darkness: what gives light),
  // glow(p, V, o) (soft lights, drawn into the small canvas of the darkness: only when it is dark), covers(V) -> [x0, x1] (the stretch where it hides the whole sky, or null),
  // over(ctx, W, H, o) (CSS pixels, over all), dim(run) (how dark it makes the picture, 0 to 1), hides(cargo), dry(run) (no rain or snow now), floor(run) (a height the camera keeps in the picture, or null), release(), plan(ctx, run, art) -> [functions that paint its pictures ahead] }; all but over are drawn in world metres, y up
  const layers = [], add = (l) => layers.push(l), each = (what, ...a) => { for (const l of layers) if (l[what]) l[what](...a); };
  const stats = { work: 0, gap: 16, frames: 0, get quality() { return NAMES[level]; } };

  // ---------- the canvas ----------
  function init(c) {
    canvas = c; ctx = c.getContext('2d', { alpha: false }); Effects.bind(); if (auto) { judge.start(remembered()); level = judge.level; } resize();
    if (init.bound) return; init.bound = true;
    addEventListener('resize', () => { W = 0; }); addEventListener('orientationchange', () => { W = 0; });
    const hide = () => { if (document.visibilityState === 'hidden') release(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') release(); else restore(); });
    addEventListener('pagehide', release); document.addEventListener('freeze', hide); addEventListener('pageshow', restore); document.addEventListener('resume', restore);
  }
  function resize(w, h) {
    screenW = innerWidth; screenH = innerHeight;
    W = Math.round(w || canvas.clientWidth || innerWidth); H = Math.round(h || canvas.clientHeight || innerHeight); D = Math.min(CAP[level], globalThis.devicePixelRatio || 1);
    const a = Math.round(W * D), b = Math.round(H * D); if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; }
    Camera.reset();
  }
  // a hidden page gives its pictures back (docs/mobile.md)
  function release() { Sprites.release(); Sky.release(); each('release'); }
  function restore() {
    if (!canvas) return; last = 0; judge.rest();
    let ok = !(ctx.isContextLost && ctx.isContextLost());
    if (ok) try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fe0102'; ctx.fillRect(0, 0, 1, 1); ok = ctx.getImageData(0, 0, 1, 1).data[0] > 200; } catch (e) { ok = false; }
    if (!ok) { const n = canvas.cloneNode(false); canvas.replaceWith(n); canvas = n; ctx = n.getContext('2d', { alpha: false }); if (Render.onCanvas) Render.onCanvas(n); }
    W = 0;
  }
  function setLevel(n) { if (n !== level || W) release(); level = n; W = 0; }
  function setQuality(q) { auto = q === 'auto' || !NAMES.includes(q); judge.start(auto ? remembered() : 2); setLevel(auto ? judge.level : NAMES.indexOf(q)); }
  // The automatic quality. It looks at 31 frames at a time (the middle one counts, so a single hitch does not) after it let 20 pass: at 25 pictures a second it has found its place after four seconds.
  // Too slow: one step down. If even the lowest is hardly faster than the highest was, the screen itself is slow (30 pictures a second), so it goes back to high once and stays there.
  // Later only three slow looks in a row lower it, and it never goes up again while the game is open: it cannot swing.
  function Judge(slow = 21) {
    const J = { level: 2, fixed: false, start(n) { J.level = n; J.fixed = false; at = {}; bad = seen = 0; J.rest(); }, rest() { skip = 20; list.length = 0; }, push }; let list = [], at = {}, skip = 20, bad = 0, seen = 0;
    function push(gap) {                        // true: the level has changed
      if (J.fixed || gap <= 0 || gap > 250) return false; if (skip > 0) { skip--; return false; } list.push(gap); if (list.length < 31) return false;
      const mid = list.sort((a, b) => a - b)[15], was = J.level; list = []; at[was] = mid; seen++; if (mid <= slow) { bad = 0; return false; }
      if (was === 0) { if (at[2] && seen < 8 && mid > at[2] * 0.93) { J.level = 2; J.fixed = true; J.rest(); return true; } J.fixed = true; return false; }
      if (seen > 4 && ++bad < 3) return false; bad = 0; J.level--; J.rest(); return true;
    }
    return J;
  }
  const judge = Judge(), KEY = 'hillCourier.quality', DAY = 864e5;
  // the next visit begins where this one ended; after a week it tries one step more
  function remembered() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.level >= 0 && s.level < 2) return Date.now() - s.at > 7 * DAY ? s.level + 1 : s.level; } catch (e) { /* no storage */ } return 2; }
  function watch(gap) { if (gap <= 0 || gap > 250) return; stats.gap += (gap - stats.gap) * 0.05; if (!auto || !judge.push(gap)) return; setLevel(judge.level); try { localStorage.setItem(KEY, JSON.stringify({ level: level, at: Date.now() })); } catch (e) { /* no storage */ } }

  // ---------- the machine of the run in the drawing's words ----------
  const M = { lean: 0, up: 0, night: 0 };      // night: how dark it is now, 0 to 1
  function machine(run, alpha) {
    const b = run.car.body, g = run.geometry, p = Things.lerp(b, alpha), c = Math.cos(p[2]), s = Math.sin(p[2]), X = p[0] - (c * g.com.x - s * g.com.y), Y = p[1] - (s * g.com.x + c * g.com.y);
    return { x: p[0], y: p[1], a: p[2], ox: X, oy: Y, vx: b.vx, vy: b.vy, g, gas: run.car.throttle ? Math.abs(run.car.throttle) : 0, grounded: run.car.grounded !== false, airTime: run.car.airTime || 0,
      toWorld: (x, y) => [X + c * x - s * y, Y + s * x + c * y],
      wheels: run.car.wheels.map((w) => { const q = Things.lerp(w, alpha), dx = q[0] - X, dy = q[1] - Y; return { x: c * dx + s * dy, y: -s * dx + c * dy, r: w.r, a: q[2] - p[2], w: w.w || 0, clog: w.clog || 0 }; }) };
  }
  function moodOf(run, m, E) {
    if (run.over === 'delivered') return 'joy';
    if (run.over === 'failed') return E.ouch > 1.9 ? 'ouch' : 'sad';
    if (E.ouch > 0) return 'ouch';
    const tilt = Math.abs(Math.atan2(Math.sin(m.a), Math.cos(m.a)));
    if (m.airTime > 0.28) return tilt > 0.9 || m.vy < -6 || m.airTime > 1.1 ? 'scared' : 'joy';
    if (tilt > 1.1) return 'scared';
    if (E.glee > 0) return E.glee > 0.9 ? 'joy' : 'happy';
    const slope = m.a; if (slope > 0.3 || (run.energy < 0.15 && run.energy > 0)) return 'focus';
    return Math.abs(run.speed) > 8 ? 'happy' : 'calm';
  }

  // view: { w, h (CSS px; the canvas's own size if left out), top, bottom (px covered by the HUD), dt (s), time (s, for a still picture), calm: true (no nod), ghost: { x, y, a, build } }
  const artOf = (tr) => (tr.weather === 'night' ? nightArt : (a) => a)(regionArt(tr.region));
  const gale = (x) => { let g = 0; for (const l of layers) if (l.gale) g += l.gale(x); return g; };
  function frame(run, alpha = 1, view = {}) {
    const now = performance.now(), gap = last ? now - last : 16; last = now; if (view.dt === undefined) watch(gap);
    const dt = view.dt !== undefined ? view.dt : Math.min(0.05, gap / 1000), t = view.time !== undefined ? view.time : now / 1000;
    if (!view.w && (innerWidth !== screenW || innerHeight !== screenH)) W = 0;
    if (!W || (view.w && view.w !== W) || (view.h && view.h !== H)) resize(view.w, view.h);
    if (run.track !== track || artOf(run.track) !== art) { track = run.track; art = artOf(track); Ground.reset(track, art); each('reset', track, art); Camera.reset(); }
    if (run !== seenRun) { seenRun = run; Camera.reset(); M.lean = M.up = 0; M.night = -1; }
    Sprites.stamp++;
    const m = machine(run, alpha); Effects.update(run, m, dt, level); Dangers.update(run, m, dt); each('update', run, m, dt, t);
    const cam = Camera.update(m, track, { w: W, h: H, top: view.top === undefined ? 40 : view.top, bottom: view.bottom || 0, floor: layers.reduce((y, l) => (y === null && l.floor ? l.floor(run) : y), null) }, dt), k = cam.k; Sprites.ppm = cam.base * D; Sky.reset(art, W, H, D);
    const dark = Math.max(run.dark ? 0.66 : 0, track.weather === 'night' && !art.dark ? 0.55 : 0, ...layers.map((l) => (l.dim ? l.dim(run) : 0))); M.night = M.night < 0 ? dark : M.night + (dark - M.night) * Math.min(1, dt * 3);
    const kk0 = k * D, V = { x0: cam.x - W / 2 / k, x1: cam.x + W / 2 / k, y0: cam.y - H / 2 / k, y1: cam.y + H / 2 / k }, o = { t, dt, alpha, quality: level, art, alive: !!view.alive, calm: !!view.calm, wind: 1 + Math.sin(t * 0.37) * 0.5, gale, m, run, W, H, D, px: kk0, night: Math.max(0, M.night), lit: globalThis.Caves && Caves.lit(m, Math.max(0, M.night)), solid: (c) => !run.terrain || run.terrain.solid[track.chains.indexOf(c.src)] !== false };

    Ground.see(V); ahead(run, m, V.x1);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; Sprites.upload(ctx);
    ctx.setTransform(D, 0, 0, D, 0, 0); sky(V, cam, t, k); if (!level) ctx.imageSmoothingEnabled = false;      // a slow phone: the pictures are copied without a filter, a third to a half cheaper
    const kk = k * D, px = (v) => (cam.zoom === 1 ? Math.round(v) : v); ctx.setTransform(kk, 0, 0, -kk, px((W / 2 - cam.x * k) * D), px((H / 2 + (cam.y + (view.calm ? 0 : cam.nod)) * k) * D));
    const still = (on) => { Sprites.copy = on; ctx.imageSmoothingEnabled = !on || (level > 0 && cam.zoom < 0.66); }; still(true); each('far', ctx, V, o);      // between the calm view and a wide one the pictures are copied without a filter: at two device pixels nobody sees it, and it costs a seventh
    Ground.drawBack(ctx, V, o); if (art.mist && level) mist(V, t, kk); Things.back(ctx, run, V, o); each('back', ctx, V, o); Ground.drawLife(ctx, V, o, m.x); Ground.drawWater(ctx, V); Ground.drawRoad(ctx, V, o); each('road', ctx, V, o); Things.solid(ctx, run, V, o); Dangers.draw(ctx, run, V, o);
    still(false); if (view.ghost) ghost(view.ghost, t);
    lost(run, alpha, t, V); Effects.draw(ctx, true);
    drawMachine(run, m, alpha, t, dt);
    Things.winch(ctx, run, m); still(true); Ground.drawFront(ctx, V, o, m.x); still(false); each('front', ctx, V, o); Dangers.front(ctx, run, V, o); Effects.draw(ctx, false);

    const world = ctx.getTransform(); ctx.setTransform(D, 0, 0, D, 0, 0);
    if (M.night > 0.03) darkness(run, m, cam, k, V, o);
    if (layers.length) { ctx.setTransform(world); still(true); each('shine', ctx, V, o); still(false); ctx.setTransform(D, 0, 0, D, 0, 0); each('over', ctx, W, H, o, cam); }
    if (!layers.some((l) => l.dry && l.dry(run))) { const air = () => Effects.air(ctx, art, W, H, t, cam.x, cam.base, gale(cam.x)); if (art.air === 'rain' || art.air === 'snow') outside(V, k, air); else air(); } Effects.speedLines(ctx, W, H, t, Math.hypot(m.vx, m.vy), dt);
    stats.frames++; stats.work += (performance.now() - now - stats.work) * 0.05;
    return cam;
  }

  // only where no cave's wall hides the sky: for the sky itself, and for rain and snow
  function outside(V, k, fn) {
    let x0 = V.x0, x1 = V.x1; for (const l of layers) { const c = l.covers && l.covers(V); if (!c) continue; if (c[0] <= x0) x0 = Math.max(x0, c[1]); if (c[1] >= x1) x1 = Math.min(x1, c[0]); } if (x1 - x0 < 0.01) return;
    const part = x0 > V.x0 || x1 < V.x1; if (part) { const a = Math.floor((x0 - V.x0) * k * D) / D, b = Math.ceil((x1 - V.x0) * k * D) / D; ctx.save(); ctx.beginPath(); ctx.rect(a, 0, b - a, H); ctx.clip(); }
    fn(); if (part) ctx.restore();
  }
  function sky(V, cam, t, k) { const low = H / 2 + (cam.y - Ground.floor(V)) * k; outside(V, k, () => Sky.draw(ctx, cam.x, cam.y, cam.base, t, low)); }

  // ---------- pictures made before they are needed ----------
  // Painting a picture takes some milliseconds: what a drive will need is painted at its start or a little in every frame, never when it comes into the picture.
  let queue = [], queued = {}, scrap = null, turn = 0; const AHEAD = 32;      // m of road right of the picture
  function plan(run, m) {
    const c = scrap || (scrap = Sprites.make(4, 4).getContext('2d', { willReadFrequently: true })), g = run.geometry, b = run.build, art = Ground.art, list = [], base = { t: 1, energy: 1, wheels: m.wheels, gear: run.gear, bowl: run.airless };
    const on = (fn) => list.push(() => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, 0, 4, 4); c.clip(); fn(); c.restore(); });
    for (const mood of People.MOODS) on(() => CarArt.back(c, b, g, { ...base, mood }));
    on(() => { const w = m.wheels.map((q) => ({ ...q, w: 60 })); CarArt.back(c, b, g, { ...base, wheels: w }); CarArt.front(c, b, g, { ...base, wheels: w }); });
    const dirt = art.n === 3 ? '#d9b264' : '#7a5136', both = (p) => { CarArt.back(c, b, g, p); CarArt.front(c, b, g, p); }; for (const mud of [0.3, 0.6, 1]) for (const w of [0, 60]) on(() => both({ ...base, wheels: m.wheels.map((q) => ({ ...q, w })), mud, dirt })); if (art.n > 1) for (const clog of [0.3, 0.6, 1]) on(() => both({ ...base, wheels: m.wheels.map((q) => ({ ...q, clog })), mud: 0.6, dirt })); on(() => both({ ...base, wear: 0.3 })); if (mirrors() && track.road.some((r) => r[2] === 'glaze')) on(() => mirrored(b, g, run.gear));
    for (const k of run.cargo) for (const hp of [0.7, 0.2]) on(() => CargoArt.draw(c, { kind: k.kind, x: 0, y: 0, a: 0, shape: k.shape, hp, data: k.data || {} }, { t: 1, fear: 0 }));
    on(() => Effects.prepare()); if (art.mist) on(bank); on(() => Blocks.behind(c, { x0: -1e9, x1: 1e9 }, track, art, 0)); on(() => { for (const k of ['coin', 'can', 'parcel']) ThingsArt.floating(c, k, 0, 0, 0); });
    for (const k of art.life || []) for (const n of [0, 1]) for (const v of [0, 1, 2]) on(() => PlantsArt.critter(c, k, 0, 0, 0, n, v));
    for (const fn of Things.prepare(c, run, art)) on(fn); for (const l of layers) if (l.plan) for (const fn of l.plan(c, run, art)) on(fn); if (track.event) on(() => Dangers.prepare(c, track));
    return list;
  }
  function ahead(run, m, x1) {
    if (queued.build !== run.build || queued.track !== track || queued.ppm !== Sprites.ppm) { queued = { build: run.build, track, ppm: Sprites.ppm }; Sprites.road = Sprites.stamp; turn = 0; queue = plan(run, m); Ground.cold(); Ground.warm(x1, AHEAD, true); return; }
    if (Ground.warm(x1, AHEAD)) return; const f = queue.shift(); if (f) f();
    else if (++turn % 40 === 0 && Sprites.pixels > Sprites.room * 0.72) for (const l of layers) if (l.plan) for (const g of l.plan(scrap, run, Ground.art)) { scrap.save(); scrap.setTransform(1, 0, 0, 1, 0, 0); g(); scrap.restore(); }      // little room: what the layers will need is still wanted
  }
  // everything at once, behind a screen that still covers the road
  function prepare(run) { frame(run, 1, { dt: 0 }); for (const f of queue) f(); queue = []; Ground.warm(track.startX, 1e9, true); frame(run, 1, { dt: 0 }); last = 0; }

  // Banks of fog that drift over the verge. They keep their size on the screen, whatever the zoom: so they are copied pixel by pixel, seven times cheaper than a scaled picture.
  const bank = () => Sprites.get('mist' + art.mist, [-3.6, -0.75, 3.6, 0.95], (c) => { for (const b of [[-1.7, 0, 1.7, 0.5], [0.4, 0.12, 2.1, 0.62], [2.0, -0.05, 1.4, 0.42]]) { c.save(); c.translate(b[0], b[1]); c.scale(b[2], b[3]); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, Ink.alpha(art.mist, 0.55)); g.addColorStop(0.55, Ink.alpha(art.mist, 0.28)); g.addColorStop(1, Ink.alpha(art.mist, 0)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } });
  function mist(V, t, kk) {
    const pic = bank(), z = Sprites.ppm / kk, far = Math.max(1, Math.round(z)), w = 3.7 * z, dx = pic.x * Sprites.ppm, dy = pic.y * Sprites.ppm; ctx.save(); const q = ctx.getTransform(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    for (let i = Math.ceil((V.x0 - w - 6) / 8 / far) * far; i <= (V.x1 + w) / 8; i += far) { const x = i * 8 + Ink.hash(i * 3) * 4 + Math.sin(t * 0.13 + i) * 1.6; if (x < V.x0 - w || x > V.x1 + w || track.chains.some((c) => c.kind === 'platform' && x > c.pts[0][0] - 3 && x < c.pts[2][0] + 3)) continue; ctx.drawImage(pic.c, Math.round(q.a * x + q.e + dx), Math.round(q.d * (Track.heightAt(track, x) + 0.55 + Ink.hash(i) * 0.5) + q.f + dy)); }
    ctx.restore();
  }

  function cargoOf(c, alpha) { const p = Things.lerp(c, alpha); return { kind: c.kind, x: p[0], y: p[1], a: p[2], shape: c.shape, hp: c.hp, data: c.data && c.data.tilt !== undefined ? { ...c.data, slosh: Math.tan(Math.max(-1, Math.min(1, c.data.tilt))) } : c.data, vx: c.vx }; }
  function lost(run, alpha, t, V) { for (const c of run.cargo) if (c.lost && c.x > V.x0 - 1 && c.x < V.x1 + 1) CargoArt.draw(ctx, cargoOf(c, alpha), { t, fear: 1 }); }

  function drawMachine(run, m, alpha, t, dt) {
    const E = Effects.state, mood = moodOf(run, m, E), acc = m.grounded ? 0 : Math.max(-1, Math.min(1, -m.vy / 7)), k = Math.min(1, dt * 8);
    M.lean += ((m.grounded ? Math.max(-0.7, Math.min(1, m.a * 1.4 + m.gas * 0.15)) : -m.a * 0.4) - M.lean) * k; M.up += (Math.max(0, acc) * 1.2 - M.up) * k;
    const pose = { wheels: m.wheels, t, gas: m.gas, speed: m.vx, heat: run.heat, energy: run.energy, mood, lean: Math.max(-1, Math.min(1, M.lean)), up: M.up, cheer: run.over === 'delivered' || (mood === 'joy' && m.airTime > 0.3), mud: E.mud, wear: Math.min(1, E.wear), dirt: E.dirt, gear: run.gear, boost: E.boost, still: run.energy <= 0 || run.over === 'failed', gale: gale(m.x), bowl: E.airless,
      springOut: run.gadget && run.gadget.type === 'spring' ? Math.max(0, 1 - (run.gadget.ready || 0) * 4) : 0 };
    // a soft shadow on the road keeps the machine on the ground
    const gy = Track.heightAt(run.track, m.x), up = Math.max(0, m.y - gy), sh = Math.max(0, 0.3 - up * 0.035);
    if (sh > 0.02 && !run.track.zones.some((z) => (z.type === 'pit' || z.type === 'lava') && m.x > z.x0 && m.x < z.x1) && !run.bridges.some((b) => b.type !== 'falling' && m.x > b.def.x0 && m.x < b.def.x1)) { ctx.save(); ctx.translate(m.x, gy - 0.05); ctx.rotate(Track.slopeAt(run.track, m.x)); Ink.oval(ctx, 0, 0, (m.g.x1 - m.g.x0) * 0.52, 0.1); ctx.fillStyle = 'rgba(35,15,50,' + sh + ')'; ctx.fill(); ctx.restore(); }
    // ice shows the machine once more, upside down and pale
    if (sh > 0.05 && Track.matAt(run.track, m.x) === 'ice' && level) { ctx.save(); ctx.translate(m.x, gy); ctx.rotate(Track.slopeAt(run.track, m.x)); ctx.beginPath(); ctx.rect(-4, -0.37, 8, 0.34); ctx.clip(); ctx.globalAlpha = 0.42; Ink.oval(ctx, 0, -0.34 - up * 0.1, (m.g.x1 - m.g.x0) * 0.42, 0.24); ctx.fillStyle = CarArt.paintOf(run.build); ctx.fill(); for (const w of m.wheels.slice(0, 2)) { Ink.oval(ctx, w.x, -0.1, w.r * 0.8, 0.2); ctx.fillStyle = '#41679a'; ctx.fill(); } ctx.restore(); }
    // mirror ice shows all of it, upside down and pressed flat, so that it is in the strip of ice; it ends with the ice, at the edge of a gap
    const air = Math.max(0, up - (m.g.com.y - m.g.road)); if (air < 1.2 && mirrors() && Track.matAt(run.track, m.x) === 'glaze') {
      let l = -9, r = 9; for (const z of run.track.zones) if (z.type === 'pit') { if (z.x0 > m.x) r = Math.min(r, z.x0 - m.x); else if (z.x1 < m.x) l = Math.max(l, z.x1 - m.x); else l = r = 0; }
      const q = Track.slopeAt(run.track, m.x, m.g.wheelbase / 2); ctx.save(); ctx.translate(m.x, gy); ctx.rotate(q); if (l > m.g.x0 || r < m.g.x1) { ctx.beginPath(); ctx.rect(l, -0.5, r - l, 0.5); ctx.clip(); }
      ctx.translate(Math.cos(q) * (m.ox - m.x) + Math.sin(q) * (m.oy - gy), -air * 0.1); ctx.globalAlpha = 1 - air / 1.2; Sprites.put(ctx, mirrored(run.build, m.g, run.gear)); ctx.restore();
    }
    const local = () => { ctx.save(); ctx.translate(m.ox, m.oy); ctx.rotate(m.a); };
    local(); CarArt.back(ctx, run.build, m.g, pose); ctx.restore();
    const fear = run.over ? 0 : Math.min(1, (m.airTime > 0.25 ? 0.6 : 0) + Math.abs(m.vx) / 26 + (E.ouch > 0 ? 0.4 : 0));
    for (const c of run.cargo) if (!c.lost && !layers.some((l) => l.hides && l.hides(c))) CargoArt.draw(ctx, cargoOf(c, alpha), { t, fear });
    local(); CarArt.front(ctx, run.build, m.g, pose); ctx.restore();
  }
  const mirrors = () => level > 0 && !(art.names && art.names.glaze);
  // one still picture of the machine for all of the drive: painted anew in every frame it would cost as much as the machine
  const mirrored = (build, g, gear) => Sprites.get('mirror|' + JSON.stringify(build) + gear, [g.x0 - 0.3, -0.46, g.x1 + 0.3, 0], (c) => {
    const p = { t: 1, energy: 1, gear, bowl: !!(track && track.airless) }; c.save(); c.scale(1, -0.32); c.translate(0, 0.08 - g.road); CarArt.back(c, build, g, p); CarArt.front(c, build, g, p); c.restore();
    const f = c.createLinearGradient(0, 0, 0, -0.46); f.addColorStop(0, 'rgba(0,0,0,.25)'); f.addColorStop(0.6, 'rgba(0,0,0,.4)'); f.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = f; c.fillRect(g.x0 - 1, -0.5, g.x1 - g.x0 + 2, 0.6); c.globalCompositeOperation = 'source-over';
  }, 1, true);
  function ghost(gh, t) { const g = Build.geometry(gh.build); ctx.save(); ctx.globalAlpha = 0.34; ctx.translate(gh.x, gh.y); ctx.rotate(gh.a || 0); ctx.translate(-g.com.x, -g.com.y); CarArt.draw(ctx, gh.build, g, { t, still: true, mood: 'happy', bowl: !!(track && track.airless) }); ctx.restore(); ctx.globalAlpha = 1; }

  // Night and caves: the dark lies round the machine in soft steps, a round light and the beam of the lamp together, one outline in the other. Painted on a small canvas, a quarter of the screen each way,
  // and laid over the picture with the nearest pixel: 1.5 ms for the processor; the same steps as paths on the screen cost 6 ms, a smooth scale 10 ms.
  // The glows and the beam are only soft changes of colour: they go into the same small canvas, so that the big one is covered once and not a dozen times.
  // The light round the machine and its beam are two pictures, painted once and only turned: as paths in every frame they were dearer than all the rest of the darkness.
  let shade = null, light = null; const LR = 28;      // px per metre of the two pictures
  function lights() {
    const pic = (x0, y0, x1, y1, fn) => { const c = Sprites.make(Math.ceil((x1 - x0) * LR), Math.ceil((y1 - y0) * LR)), x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(LR, 0, 0, LR, -x0 * LR, -y0 * LR); fn(x); return { c, x: x0, y: y0, w: c.width / LR, h: c.height / LR }; };
    const N = 15, hole = pic(-4, -4, 14.5, 4, (p) => {
      for (let i = N - 1; i >= 0; i--) { const f = i / (N - 1), r = 1.35 + 2.5 * f, L = 6.2 + 5.4 * f, v = 0.07 + 0.13 * f, w = 0.3 + L * v, q = Math.asin(Math.min(1, 0.3 / r + v)); p.beginPath(); p.moveTo(Math.cos(q) * r, Math.sin(q) * r); p.arc(0, 0, r, q, Math.PI * 2 - q); p.arc(L, 0, w, -Math.PI / 2, Math.PI / 2); p.closePath(); p.fillStyle = 'rgba(0,0,0,' + (1 - Utils.smooth(i / N) / Utils.smooth((i + 1) / N)) + ')'; p.fill(); }
    });
    return { hole, beam: pic(-0.1, -2.2, 8.1, 1.6, (p) => CarArt.beam(p, { x1: -0.02, top: -0.1 }, 1)) };
  }
  function darkness(run, m, cam, k, V, o) {
    const cw = Math.ceil(W * D / 4), ch = Math.ceil(H * D / 4); if (!shade || shade.c.width !== cw || shade.c.height !== ch) { const c = Sprites.make(cw, ch); shade = { c, x: c.getContext('2d', { willReadFrequently: true }) }; } if (!light) light = lights();
    const p = shade.x, a = M.night, put = (q) => { p.imageSmoothingEnabled = true; p.drawImage(q.c, q.x, q.y, q.w, q.h); p.imageSmoothingEnabled = false; };
    p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'copy'; p.fillStyle = 'rgba(16,9,44,' + a + ')'; p.fillRect(0, 0, cw, ch); p.globalCompositeOperation = 'source-over';
    p.setTransform(D / 4, 0, 0, D / 4, 0, 0); p.translate(W / 2 - cam.x * k, H / 2 + cam.y * k); p.scale(k, -k); p.imageSmoothingEnabled = false;
    p.save(); p.translate(m.x, m.y + 0.25); p.rotate(m.a - 0.02); p.globalCompositeOperation = 'destination-out'; put(light.hole); p.restore();
    each('glow', p, V, o); p.translate(m.ox, m.oy); p.rotate(m.a); p.translate(m.g.x1 + 0.02, m.g.top + 0.1); p.globalAlpha = Math.min(1, a * 0.7); put(light.beam); p.globalAlpha = 1;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(shade.c, 0, 0, cw * 4, ch * 4); ctx.restore();
    if (art.sun.moon && !run.dark) Sky.moon(ctx);
  }

  // ---------- single drawings for the screens: any 2D context whose units are CSS pixels ----------
  function fitted(c, scale) { const q = c.getTransform(), p = Math.hypot(q.a, q.b) * scale; Sprites.stamp++; const was = Sprites.ppm; Sprites.ppm = Math.min(320, Math.max(20, Math.ceil(p / 12) * 12)); return was; }
  // pose: { x, y (px: the road under the middle of the wheelbase), scale (px per metre), a, t (s), mood, cheer, energy 0..1, cargo: [kinds], roll (m the wheels have rolled), xray (the parts shown over the wheels),
  //         com: true (the centre of mass as a mark), mud, wear, driver: false, still: true, bowl: true (on the Moon: the glass bowl, and the bottle of an engine that burns) }
  function car(c, build, pose = {}) {
    const g = Build.geometry(build), k = pose.scale || 60, was = fitted(c, k);
    c.save(); c.translate(pose.x || 0, pose.y || 0); c.scale(k, -k); if (pose.a) c.rotate(pose.a); c.translate(0, -g.road);
    if (pose.shadow !== false) { Ink.oval(c, 0, g.road, (g.x1 - g.x0) * 0.54, 0.075); c.fillStyle = 'rgba(35,15,50,.26)'; c.fill(); }
    CarArt.draw(c, build, g, { t: 0, ...pose });
    if (pose.com) { const p = g.balance || g.com, r = 0.13; Ink.circle(c, p.x, p.y, r); Ink.ink(c, '#ffffff', 0.05); for (const q of [0, 2]) { c.beginPath(); c.moveTo(p.x, p.y); c.arc(p.x, p.y, r - 0.02, q * Math.PI / 2, (q + 1) * Math.PI / 2); c.closePath(); c.fillStyle = Ink.LINE; c.fill(); } }
    c.restore(); Sprites.ppm = was; return g;
  }
  // a part as a picture in a square of `size` px round x, y
  function part(c, id, x, y, size, paint) { const P = (PARTS.engine[id] || PARTS.energy[id] || {}).box, k = P ? Math.min(size / P[0], size / P[1]) * 0.86 : size / 0.66, was = fitted(c, k); c.save(); c.translate(x, y); c.scale(k, -k); PartsArt.icon(c, id, P ? P[0] / 0.92 : 0.62, P ? P[1] / 0.8 : 0.62, PAINTS[paint] || paint || PAINTS.red); c.restore(); Sprites.ppm = was; }
  // one piece of cargo as large as fits a square of `size` px. o: { hp, t, fear, data }
  function cargo(c, kind, x, y, size, o = {}) { const sh = CARGO[kind] ? CARGO[kind].shape : ['box', 0.36, 0.36], [w, h] = CargoArt.size(sh), tall = kind === 'balloons' ? 3.4 : kind === 'drone' ? 2.4 : kind === 'fireworks' ? 1.35 : 1.05, k = size / Math.max(2.1 * w * (kind === 'balloons' ? 2 : 1), 2 * h * tall), was = fitted(c, k); c.save(); c.translate(x, y + (tall > 1.1 ? h * (tall - 1) * k * 0.9 : 0)); c.scale(k, -k); CargoArt.draw(c, { kind, x: 0, y: 0, a: o.a || 0, shape: sh, hp: o.hp === undefined ? 1 : o.hp, data: o.data || {} }, { t: o.t || 0, fear: o.fear || 0 }); c.restore(); Sprites.ppm = was; }
  // the courier's portrait, `size` px high; o: { mood, t, cheer }. who: 'otto', 'granny', … draws a villager
  function driver(c, x, y, size, o = {}) { const k = size / (o.who ? 1.75 : 0.86), was = fitted(c, k); c.save(); c.translate(x, y); c.scale(k, -k); if (o.who) People.folk(c, o.who, 0, -0.85, o.t || 0, !!o.wave); else { c.beginPath(); c.rect(-1.2, -0.42, 2.4, 1.6); c.clip(); People.courier(c, { x: -0.02, y: 0.06, r: 0.19 }, { t: 0, wind: 2, ...o }); } c.restore(); Sprites.ppm = was; }
  const profile = (c, tr, box, marks) => Profile.draw(c, tr, box, marks);
  // the far scenery alone on the main canvas (title, map); x in metres lets it drift
  function backdrop(region, t = 0, x = 0, view = {}) { if (!W || (view.w && view.w !== W) || (view.h && view.h !== H)) resize(view.w, view.h); const a = regionArt(region); last = 0; track = null; each('release'); Sky.reset(a, W, H, D); ctx.setTransform(D, 0, 0, D, 0, 0); ctx.globalAlpha = 1; Sky.draw(ctx, x, 0, Camera.base(W, H), t); Effects.air(ctx, a, W, H, t, x, 50); }

  return { init, frame, prepare, car, part, cargo, driver, profile, backdrop, setQuality, release, restore, resize, stats, add, layers, Judge, onCanvas: null, hold: () => 0, get canvas() { return canvas; }, get quality() { return NAMES[level]; } };
})();
