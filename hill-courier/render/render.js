// The picture of a drive, and single drawings for the screens. Global: Render (see spec/contracts.md "Render").
//   Render.init(canvas), Render.frame(run, alpha, view), Render.car(ctx, build, pose), Render.part(ctx, id, x, y, size, paint),
//   Render.cargo(ctx, kind, x, y, scale, o), Render.driver(ctx, x, y, size, o), Render.profile(ctx, track, box, marks), Render.backdrop(region, t, x),
//   Render.prepare(run) (paints everything the drive will need: call it while a screen still covers the road), Render.setQuality('auto' | 'high' | 'medium' | 'low'), Render.release(), Render.stats.
// No game rule lives here: the run is only read.

const Render = (() => {
  let canvas = null, ctx = null, W = 0, H = 0, D = 1, art = null, track = null, last = 0, auto = true, level = 2, slow = 0, dead = false, night = null, seenRun = null, screenW = 0, screenH = 0;
  const CAP = [1.25, 1.5, 2], NAMES = ['low', 'medium', 'high'];
  const stats = { work: 0, gap: 16, frames: 0, get quality() { return NAMES[level]; } };

  // ---------- the canvas ----------
  function init(c) {
    canvas = c; ctx = c.getContext('2d', { alpha: false }); Effects.bind(); resize();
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
  function release() { Sprites.release(); Sky.release(); if (night) { night.width = night.height = 0; night = null; } }
  function restore() {
    if (!canvas) return; last = 0; slow = 0;
    let ok = !(ctx.isContextLost && ctx.isContextLost());
    if (ok) try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fe0102'; ctx.fillRect(0, 0, 1, 1); ok = ctx.getImageData(0, 0, 1, 1).data[0] > 200; } catch (e) { ok = false; }
    if (!ok) { const n = canvas.cloneNode(false); canvas.replaceWith(n); canvas = n; ctx = n.getContext('2d', { alpha: false }); if (Render.onCanvas) Render.onCanvas(n); }
    W = 0;
  }
  function setLevel(n) { level = n; release(); W = 0; slow = 0; }
  function setQuality(q) { auto = q === 'auto' || !NAMES.includes(q); setLevel(auto ? 2 : NAMES.indexOf(q)); }
  // three seconds of slow frames lower the quality by one step; it never goes up by itself, so it cannot swing
  function watch(gap) { if (gap <= 0 || gap > 250) return; stats.gap += (gap - stats.gap) * 0.05; if (!auto || level === 0) return; slow = Math.max(0, slow + (gap > 21 ? gap : -gap * 1.5)); if (slow > 3000) setLevel(level - 1); }

  // ---------- the machine of the run in the drawing's words ----------
  const M = { lean: 0, up: 0, night: 0 };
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
  function frame(run, alpha = 1, view = {}) {
    const now = performance.now(), gap = last ? now - last : 16; last = now; if (view.dt === undefined) watch(gap);
    const dt = view.dt !== undefined ? view.dt : Math.min(0.05, gap / 1000), t = view.time !== undefined ? view.time : now / 1000;
    if (!view.w && (innerWidth !== screenW || innerHeight !== screenH)) W = 0;
    if (!W || (view.w && view.w !== W) || (view.h && view.h !== H)) resize(view.w, view.h);
    if (run.track !== track || artOf(run.track) !== art) { track = run.track; art = artOf(track); Ground.reset(track, art); Camera.reset(); }
    if (run !== seenRun) { seenRun = run; Camera.reset(); M.lean = M.up = 0; }
    Sprites.stamp++;
    const m = machine(run, alpha); Effects.update(run, m, dt, level); Dangers.update(run, m, dt);
    const cam = Camera.update(m, track, { w: W, h: H, top: view.top === undefined ? 40 : view.top, bottom: view.bottom || 0 }, dt), k = cam.k; Sprites.ppm = cam.base * D; Sky.reset(art, W, H, D);
    const V = { x0: cam.x - W / 2 / k, x1: cam.x + W / 2 / k, y0: cam.y - H / 2 / k, y1: cam.y + H / 2 / k }, o = { t, dt, alpha, quality: level, art, alive: !!view.alive, wind: 1 + Math.sin(t * 0.37) * 0.5 };

    Ground.see(V); ahead(run, m, V.x1);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; Sprites.upload(ctx);
    ctx.setTransform(D, 0, 0, D, 0, 0); Sky.draw(ctx, cam.x, cam.y, cam.base, t, H / 2 + (cam.y - Ground.floor(V)) * k); if (!level) ctx.imageSmoothingEnabled = false;      // a slow phone: the pictures are copied without a filter, a third to a half cheaper
    const kk = k * D; ctx.setTransform(kk, 0, 0, -kk, (W / 2 - cam.x * k) * D, (H / 2 + (cam.y + (view.calm ? 0 : cam.nod)) * k) * D);
    Ground.drawBack(ctx, V, o); if (art.mist && level) mist(V, t, kk); Things.back(ctx, run, V, o); Ground.drawLife(ctx, V, o, m.x); Ground.drawRoad(ctx, V, o); Things.solid(ctx, run, V, o); Dangers.draw(ctx, run, V, o);
    if (view.ghost) ghost(view.ghost, t);
    lost(run, alpha, t, V); Effects.draw(ctx, true);
    ctx.imageSmoothingEnabled = true; drawMachine(run, m, alpha, t, dt); ctx.imageSmoothingEnabled = level > 0;
    Things.winch(ctx, run, m); Ground.drawFront(ctx, V, o, m.x); Dangers.front(ctx, run, V, o); Effects.draw(ctx, false);

    ctx.setTransform(D, 0, 0, D, 0, 0);
    const dark = Math.max(run.dark ? 0.86 : 0, track.weather === 'night' ? 0.55 : art.light < 0.6 ? 0.42 : 0); M.night += (dark - M.night) * Math.min(1, dt * 3); if (M.night > 0.03) darkness(run, m, cam, k);
    Effects.air(ctx, art, W, H, t, cam.x, cam.base); Effects.speedLines(ctx, W, H, t, Math.hypot(m.vx, m.vy), dt);
    stats.frames++; stats.work += (performance.now() - now - stats.work) * 0.05;
    return cam;
  }

  // ---------- pictures made before they are needed ----------
  // Painting a picture takes some milliseconds: what a drive will need is painted at its start or a little in every frame, never when it comes into the picture.
  let queue = [], queued = {}, scrap = null;
  function plan(run, m) {
    const c = scrap || (scrap = Sprites.make(4, 4).getContext('2d', { willReadFrequently: true })), g = run.geometry, b = run.build, art = Ground.art, list = [], base = { t: 1, energy: 1, wheels: m.wheels, gear: run.gear };
    const on = (fn) => list.push(() => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, 0, 4, 4); c.clip(); fn(); c.restore(); });
    for (const mood of People.MOODS) on(() => CarArt.back(c, b, g, { ...base, mood }));
    on(() => { const w = m.wheels.map((q) => ({ ...q, w: 60 })); CarArt.back(c, b, g, { ...base, wheels: w }); CarArt.front(c, b, g, { ...base, wheels: w }); });
    const dirt = art.n === 3 ? '#d9b264' : '#7a5136'; for (const mud of [0.3, 0.6, 1]) for (const w of [0, 60]) on(() => CarArt.front(c, b, g, { ...base, wheels: m.wheels.map((q) => ({ ...q, w })), mud, dirt })); if (art.n > 1) for (const clog of [0.3, 0.6, 1]) on(() => CarArt.front(c, b, g, { ...base, wheels: m.wheels.map((q) => ({ ...q, clog })), mud: 0.6, dirt })); on(() => CarArt.front(c, b, g, { ...base, wear: 0.3 }));
    for (const k of run.cargo) for (const hp of [0.7, 0.2]) on(() => CargoArt.draw(c, { kind: k.kind, x: 0, y: 0, a: 0, shape: k.shape, hp, data: k.data || {} }, { t: 1, fear: 0 }));
    on(() => Effects.prepare()); if (art.mist) on(bank); on(() => Blocks.behind(c, { x0: -1e9, x1: 1e9 }, track, art, 0)); on(() => { for (const k of ['coin', 'can', 'parcel']) ThingsArt.floating(c, k, 0, 0, 0); });
    for (const k of art.life || []) for (const n of [0, 1]) for (const v of [0, 1, 2]) on(() => PlantsArt.critter(c, k, 0, 0, 0, n, v));
    for (const fn of Things.prepare(c, run, art)) on(fn); if (track.event) on(() => Dangers.prepare(c, track));
    return list;
  }
  function ahead(run, m, x1) {
    if (queued.build !== run.build || queued.track !== track || queued.ppm !== Sprites.ppm) { queued = { build: run.build, track, ppm: Sprites.ppm }; queue = plan(run, m); Ground.cold(); Ground.warm(x1, 45, true); return; }
    if (Ground.warm(x1, 45)) return; const f = queue.shift(); if (f) f();
  }
  // everything at once, behind a screen that still covers the road
  function prepare(run) { frame(run, 1, { dt: 0 }); Ground.warm(track.startX, 1e9, true); for (const f of queue) f(); queue = []; frame(run, 1, { dt: 0 }); last = 0; }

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
    const pose = { wheels: m.wheels, t, gas: m.gas, speed: m.vx, heat: run.heat, energy: run.energy, mood, lean: Math.max(-1, Math.min(1, M.lean)), up: M.up, cheer: run.over === 'delivered' || (mood === 'joy' && m.airTime > 0.3), mud: E.mud, wear: Math.min(1, E.wear), dirt: E.dirt, gear: run.gear, boost: E.boost, still: run.energy <= 0 || run.over === 'failed',
      springOut: run.gadget && run.gadget.type === 'spring' ? Math.max(0, 1 - (run.gadget.ready || 0) * 4) : 0 };
    // a soft shadow on the road keeps the machine on the ground
    const gy = Track.heightAt(run.track, m.x), up = Math.max(0, m.y - gy), sh = Math.max(0, 0.3 - up * 0.035);
    if (sh > 0.02 && !run.bridges.some((b) => b.type !== 'falling' && m.x > b.def.x0 && m.x < b.def.x1)) { ctx.save(); ctx.translate(m.x, gy - 0.05); ctx.rotate(Track.slopeAt(run.track, m.x)); Ink.oval(ctx, 0, 0, (m.g.x1 - m.g.x0) * 0.52, 0.1); ctx.fillStyle = 'rgba(35,15,50,' + sh + ')'; ctx.fill(); ctx.restore(); }
    // ice shows the machine once more, upside down and pale
    if (sh > 0.05 && Track.matAt(run.track, m.x) === 'ice' && level) { ctx.save(); ctx.translate(m.x, gy); ctx.rotate(Track.slopeAt(run.track, m.x)); ctx.beginPath(); ctx.rect(-4, -0.37, 8, 0.34); ctx.clip(); ctx.globalAlpha = 0.42; Ink.oval(ctx, 0, -0.34 - up * 0.1, (m.g.x1 - m.g.x0) * 0.42, 0.24); ctx.fillStyle = CarArt.paintOf(run.build); ctx.fill(); for (const w of m.wheels.slice(0, 2)) { Ink.oval(ctx, w.x, -0.1, w.r * 0.8, 0.2); ctx.fillStyle = '#41679a'; ctx.fill(); } ctx.restore(); }
    const local = () => { ctx.save(); ctx.translate(m.ox, m.oy); ctx.rotate(m.a); };
    local(); CarArt.back(ctx, run.build, m.g, pose); ctx.restore();
    const fear = run.over ? 0 : Math.min(1, (m.airTime > 0.25 ? 0.6 : 0) + Math.abs(m.vx) / 26 + (E.ouch > 0 ? 0.4 : 0));
    for (const c of run.cargo) if (!c.lost) CargoArt.draw(ctx, cargoOf(c, alpha), { t, fear });
    local(); CarArt.front(ctx, run.build, m.g, pose); ctx.restore();
  }
  function ghost(gh, t) { const g = Build.geometry(gh.build); ctx.save(); ctx.globalAlpha = 0.34; ctx.translate(gh.x, gh.y); ctx.rotate(gh.a || 0); ctx.translate(-g.com.x, -g.com.y); CarArt.draw(ctx, gh.build, g, { t, still: true, mood: 'happy' }); ctx.restore(); ctx.globalAlpha = 1; }

  // night and caves: a small dark picture with holes of light, laid over everything
  function darkness(run, m, cam, k) {
    const q = 5, w = Math.ceil(W / q), h = Math.ceil(H / q); if (!night) night = document.createElement('canvas'); if (night.width !== w || night.height !== h) { night.width = w; night.height = h; }
    const n = night.getContext('2d'), S = (p) => [((p[0] - cam.x) * k + W / 2) / q, (H / 2 - (p[1] - cam.y) * k) / q], u = k / q; n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'copy'; n.fillStyle = 'rgba(16,9,44,' + M.night + ')'; n.fillRect(0, 0, w, h); n.globalCompositeOperation = 'destination-out';
    const hole = (p, r, a) => { const c = S(p), g = n.createRadialGradient(c[0], c[1], 0, c[0], c[1], r * u); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.5, 'rgba(0,0,0,' + a * 0.62 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.fillRect(c[0] - r * u, c[1] - r * u, r * u * 2, r * u * 2); };
    hole([m.x, m.y + 0.2], 3.4, 0.95);
    if (art.sun.moon && !run.dark) { const p = [art.sun.x * W / q, art.sun.y * H / q], r = art.sun.r * Math.max(Math.min(H, W * 1.05), W * 0.45) / q * 3, g = n.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.33, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); }
    // the lamp: wedges in each other, so that its edge is soft
    const a = S(m.toWorld(m.g.x1, m.g.top + 0.12)), g = n.createRadialGradient(a[0], a[1], 0, a[0], a[1], 12 * u); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(0.55, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g;
    for (const f of [1, 0.84, 0.68, 0.52, 0.36]) { const e1 = S(m.toWorld(m.g.x1 + 12, m.g.top - 0.5 + 2.5 * f)), e2 = S(m.toWorld(m.g.x1 + 12, m.g.top - 0.5 - 2.6 * f)); n.beginPath(); n.moveTo(a[0], a[1] - 1); n.lineTo(e1[0], e1[1]); n.lineTo(e2[0], e2[1]); n.lineTo(a[0], a[1] + 1); n.fill(); }
    ctx.imageSmoothingEnabled = true; ctx.drawImage(night, 0, 0, W, H);
    ctx.save(); ctx.translate(W / 2 - cam.x * k, H / 2 + cam.y * k); ctx.scale(k, -k); ctx.translate(m.ox, m.oy); ctx.rotate(m.a); CarArt.beam(ctx, m.g, Math.min(1, M.night * 0.7)); ctx.restore();
  }

  // ---------- single drawings for the screens: any 2D context whose units are CSS pixels ----------
  function fitted(c, scale) { const q = c.getTransform(), p = Math.hypot(q.a, q.b) * scale; Sprites.stamp++; const was = Sprites.ppm; Sprites.ppm = Math.min(320, Math.max(20, Math.ceil(p / 12) * 12)); return was; }
  // pose: { x, y (px: the road under the middle of the wheelbase), scale (px per metre), a, t (s), mood, cheer, energy 0..1, cargo: [kinds], roll (m the wheels have rolled), xray (the parts shown over the wheels),
  //         com: true (the centre of mass as a mark), mud, wear, driver: false, still: true }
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
  function cargo(c, kind, x, y, size, o = {}) { const sh = CARGO[kind] ? CARGO[kind].shape : ['box', 0.36, 0.36], [w, h] = CargoArt.size(sh), tall = kind === 'balloons' ? 3.4 : kind === 'drone' || kind === 'fireworks' ? 1.35 : 1.05, k = size / Math.max(2.1 * w * (kind === 'balloons' ? 2 : 1), 2 * h * tall), was = fitted(c, k); c.save(); c.translate(x, y + (tall > 1.1 ? h * (tall - 1) * k * 0.9 : 0)); c.scale(k, -k); CargoArt.draw(c, { kind, x: 0, y: 0, a: o.a || 0, shape: sh, hp: o.hp === undefined ? 1 : o.hp, data: o.data || {} }, { t: o.t || 0, fear: o.fear || 0 }); c.restore(); Sprites.ppm = was; }
  // the courier's portrait, `size` px high; o: { mood, t, cheer }. who: 'otto', 'granny', … draws a villager
  function driver(c, x, y, size, o = {}) { const k = size / (o.who ? 1.75 : 0.86), was = fitted(c, k); c.save(); c.translate(x, y); c.scale(k, -k); if (o.who) People.folk(c, o.who, 0, -0.85, o.t || 0, !!o.wave); else { c.beginPath(); c.rect(-1.2, -0.42, 2.4, 1.6); c.clip(); People.courier(c, { x: -0.02, y: 0.06, r: 0.19 }, { t: 0, wind: 2, ...o }); } c.restore(); Sprites.ppm = was; }
  const profile = (c, tr, box, marks) => Profile.draw(c, tr, box, marks);
  // the far scenery alone on the main canvas (title, map); x in metres lets it drift
  function backdrop(region, t = 0, x = 0, view = {}) { if (!W || (view.w && view.w !== W) || (view.h && view.h !== H)) resize(view.w, view.h); const a = regionArt(region); last = 0; track = null; Sky.reset(a, W, H, D); ctx.setTransform(D, 0, 0, D, 0, 0); ctx.globalAlpha = 1; Sky.draw(ctx, x, 0, Camera.base(W, H), t); Effects.air(ctx, a, W, H, t, x, 50); }

  return { init, frame, prepare, car, part, cargo, driver, profile, backdrop, setQuality, release, restore, resize, stats, onCanvas: null, get canvas() { return canvas; }, get quality() { return NAMES[level]; } };
})();
