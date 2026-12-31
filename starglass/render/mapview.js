'use strict';

// Starglass — the adventure map on the screen: the camera (drag with a glide, pinch, wheel, keys, bounds), what is under the pointer,
// the trail of lamps, the soft ring, a hero's walk, the small map. It knows nothing of the rules: it is given the build of a map and
// plain lists, and answers with calls. Used by game.js and ui/hud.js.
//   MapView.open({ canvas, build, l, things, heroes, seen, on }) · update({ things, heroes, seen, l, changes }) · close() · l: the layer shown (render/layers.js)
//     on = { tap(hit), info(hit), hover(hit), camera() }; hit = { x, y, l, kind: 'hero'|'thing'|'ground', id, thing }
//     seen: Uint8Array w × h, 0 unseen · 1 seen · 2 in sight; null: no fog
//   centre(x, y, smooth) in tiles · setZoom(z, sx, sy) · trail(steps | null): Path's steps [{ x, y, day, l? }], from the hero's tile on (l: only the part
//   on the layer shown is drawn, and a walk takes the view through a ring) ·
//   ring({ x, y, l? } | null) · walk(heroId, steps, done) · minimap(ctx, w, h) · fromMinimap(px, py, w, h) → tile · start() / stop()
const MapView = (() => {
  let cv = null, ctx = null, build = null, l = 0, things = [], heroes = [], seen = null, on = {}, raf = 0, W = 0, H = 0, dpr = 1;
  const cam = { x: 0, y: 0, z: 1, vx: 0, vy: 0, to: null }, ptr = new Map(), keys = new Set();
  let press = null, pinch = null, hover = null, ringAt = null, dots = null, walking = null, mouse = null, prev = 0, moved = 0, mini = null, edge = null;
  const times = [];                              // ms of the last frames' work

  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  // the camera stays over the map; a small rim outside may show, a map smaller than the screen sits in the middle
  function bound() {
    const hw = W / 2 / cam.z, hh = H / 2 / cam.z, mw = build.w * TILE, mh = build.h * TILE;
    const x = hw * 2 > mw ? mw / 2 : clamp(cam.x, hw, mw - hw), y = hh * 2 > mh ? mh / 2 : clamp(cam.y, hh, mh - hh);
    if (x !== cam.x) cam.vx = 0; if (y !== cam.y) cam.vy = 0; cam.x = x; cam.y = y;
  }
  const view = () => { const k = cam.z * dpr, x0 = Math.round((cam.x - W / 2 / cam.z) * k) / k, y0 = Math.round((cam.y - H / 2 / cam.z) * k) / k; return { x0, y0, x1: x0 + W / cam.z, y1: y0 + H / cam.z, k, dpr, zoom: cam.z }; };
  const toWorld = (sx, sy) => [cam.x + (sx - W / 2) / cam.z, cam.y + (sy - H / 2) / cam.z];
  const toScreen = (x, y) => [(x * TILE + TILE / 2 - cam.x) * cam.z + W / 2, (y * TILE + TILE / 2 - cam.y) * cam.z + H / 2];
  function setZoom(z, sx = W / 2, sy = H / 2) { const [x, y] = toWorld(sx, sy); cam.z = clamp(z, ZOOM_MIN, ZOOM_MAX); cam.x = x - (sx - W / 2) / cam.z; cam.y = y - (sy - H / 2) / cam.z; cam.to = null; bound(); moved = performance.now(); if (on.camera) on.camera(); }
  function centre(x, y, smooth) { const t = [x * TILE + TILE / 2, y * TILE + TILE / 2]; cam.vx = cam.vy = 0; if (smooth) cam.to = t; else { cam.x = t[0]; cam.y = t[1]; cam.to = null; bound(); } }

  const sees = (x, y) => !seen || x < 0 || y < 0 || x >= build.w || y >= build.h ? 2 : seen[y * build.w + x];
  // what the player may see: nothing moving outside sight, nothing at all in the unseen
  const shown = () => { const a = things.filter((o) => (o.l || 0) === l && sees(o.x, o.y)); for (const h of heroes) if ((h.l || 0) === l && (h.side !== 'regent' || sees(h.x, h.y) === 2)) a.push(h); return a; };
  // a house of the town or a piece of wall: nobody goes there, so a touch means what stands behind or before it
  function hitAt(sx, sy) {
    const [wx, wy] = toWorld(sx, sy), x = clamp(Math.floor(wx / TILE), 0, build.w - 1), y = clamp(Math.floor(wy / TILE), 0, build.h - 1), list = shown(), wall = (k) => k.t === 'house' || k.t === 'rampart' || k.t === 'tents';
    let o = Things.at(list, wx, wy, 0);
    if (o && wall(o)) o = Things.at(list.filter((k) => !wall(k)), wx, wy, 0) || (World.passable(x, y, l) ? null : o);
    return o ? { x: o.x, y: o.y, l, kind: o.who ? 'hero' : 'thing', id: o.id, thing: o } : { x, y, l, kind: 'ground', id: null, thing: null };
  }

  // ---- the trail: lamps on a smooth curve through the steps ----
  function curveOf(steps) {
    const P = steps.map((s) => [s.x * TILE + TILE / 2, s.y * TILE + TILE / 2 + 5, s.day || 1, s.l]), Q = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4, p[2], p[3]] : p), out = [];
    for (let i = 0; i < Q.length - 1; i++) { const a = Q[i - 1] || Q[i], b = Q[i], c = Q[i + 1], d = Q[i + 2] || c; for (let k = 0; k < 10; k++) { const t = k / 10, t2 = t * t, t3 = t2 * t, f = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3); out.push([f(0), f(1), c[2], b[3]]); } }
    out.push(Q[Q.length - 1]); return out;
  }
  function trail(steps) {
    dots = null; if (!steps || steps.length < 2) return;
    const c = curveOf(steps), list = []; let rest = 15;
    for (let i = 1; i < c.length; i++) { const dx = c[i][0] - c[i - 1][0], dy = c[i][1] - c[i - 1][1], d = Math.hypot(dx, dy); let at = rest; while (at <= d) { list.push([c[i - 1][0] + dx * at / d, c[i - 1][1] + dy * at / d, c[i][2], c[i][3]]); at += 15; } rest = at - d; }
    const end = c[c.length - 1]; while (list.length && Math.hypot(list[list.length - 1][0] - end[0], list[list.length - 1][1] - end[1]) < 12) list.pop();
    dots = { list, end, days: end[2], l: end[3] };
  }
  function drawTrail(t) {
    if (!dots) return;
    const bead = (x, y, r, warm, glow) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4); g.addColorStop(0, warm ? 'rgba(255,196,96,' + glow + ')' : 'rgba(140,196,255,' + glow + ')'); g.addColorStop(1, warm ? 'rgba(255,170,80,0)' : 'rgba(120,170,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8); ctx.beginPath(); ctx.ellipse(x + 0.8, y + 1.6, r, r * 0.8, 0, 0, 7); ctx.fillStyle = 'rgba(32,28,70,.55)'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = warm ? '#d9863a' : '#5f8fc6'; ctx.fill(); ctx.beginPath(); ctx.arc(x - r * 0.15, y - r * 0.2, r * 0.68, 0, 7); ctx.fillStyle = warm ? '#fff0c0' : '#e4f3ff'; ctx.fill(); };
    const here = (q) => q === undefined || q === l;
    dots.list.forEach((p, i) => { if (!here(p[3])) return; const wave = Math.max(0, Math.sin(t / 420 - i * 0.55)); bead(p[0], p[1], 3 + wave * 0.6, p[2] <= 1, 0.4 + wave * 0.35); });
    if (!here(dots.l)) return;
    const [x, y] = dots.end, warm = dots.days <= 1; bead(x, y, 7, warm, 0.75);
    if (dots.days > 1) { ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fillStyle = '#e4f3ff'; ctx.fill(); ctx.fillStyle = '#24305c'; ctx.fillText(dots.days, x, y + 0.6); }
  }
  // a soft double ring, wider round a large thing
  function drawRing(at, t, strong) {
    if (!at) return;
    const o = at.thing, wide = o && !o.who ? Math.max(1, OBJECTS[o.t].size[0]) * 0.46 : 0.62, r = wide * TILE * (1 + Math.sin(t / 480) * 0.03), x = at.x * TILE + TILE / 2, y = at.y * TILE + TILE / 2 + 6 - (o && OBJECTS[o.t] && OBJECTS[o.t].block.length > 4 ? r * 0.18 : 0);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.56); const g = ctx.createRadialGradient(0, 0, r * 0.62, 0, 0, r * 1.22), a = strong ? 0.95 : 0.6; g.addColorStop(0, 'rgba(255,226,160,0)'); g.addColorStop(0.42, 'rgba(255,226,160,' + a * 0.55 + ')'); g.addColorStop(0.56, 'rgba(255,240,200,' + a + ')'); g.addColorStop(0.7, 'rgba(255,196,110,' + a * 0.5 + ')'); g.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, 7); ctx.fill(); ctx.restore();
  }

  // ---- walking ----
  function walk(id, steps, done) {
    const h = heroes.find((q) => q.id === id); if (!h || steps.length < 2) { if (done) done(); return; }
    walking = { h, c: curveOf(steps), t: 0, n: steps.length - 1, steps, done };
  }
  function stepWalk(dt) {
    if (!walking) return; const w = walking; w.t += dt / HERO_STEP_MS; const u = Math.min(w.c.length - 1, w.t * 10), i = Math.floor(u), a = w.c[i], b = w.c[Math.min(w.c.length - 1, i + 1)], f = u - i;
    w.h.px = a[0] + (b[0] - a[0]) * f; w.h.py = a[1] - 5 + (b[1] - a[1]) * f; w.h.walk = (w.t * 0.8 % 1) || 0.01; if (Math.abs(b[0] - a[0]) > 0.4) w.h.facing = b[0] < a[0] ? -1 : 1;
    const s = w.steps[Math.min(w.n, Math.floor(w.t))]; if (s.l !== undefined && s.l !== w.h.l) { w.h.l = s.l; if (w.h.side === 'you') Layers.show(s.l, s.x, s.y); }
    if (w.t >= w.n) { walking = null; delete w.h.px; delete w.h.py; w.h.walk = 0; if (w.done) w.done(); }
  }

  // ---- the frame ----
  function frame(now) {
    raf = requestAnimationFrame(frame); draw(now);
  }
  function draw(now) {
    const t0 = performance.now(), dt = Math.min(60, prev ? now - prev : 16); prev = now; size();
    if (!press && !pinch && (cam.vx || cam.vy)) { cam.x -= cam.vx * dt / cam.z; cam.y -= cam.vy * dt / cam.z; const f = Math.exp(-DRAG_GLIDE * dt); cam.vx *= f; cam.vy *= f; if (Math.hypot(cam.vx, cam.vy) < 0.02) cam.vx = cam.vy = 0; moved = now; }
    if (keys.size) { const s = KEY_PAN * dt / cam.z; if (keys.has('l')) cam.x -= s; if (keys.has('r')) cam.x += s; if (keys.has('u')) cam.y -= s; if (keys.has('d')) cam.y += s; cam.to = null; moved = now; }
    if (cam.to) { const f = 1 - Math.exp(-0.009 * dt); cam.x += (cam.to[0] - cam.x) * f; cam.y += (cam.to[1] - cam.y) * f; if (Math.hypot(cam.to[0] - cam.x, cam.to[1] - cam.y) < 0.6) cam.to = null; }
    bound(); stepWalk(dt);
    const v = view(); Things.setScale(Ground.pickScale(dpr, cam.z));
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#20244a'; if (v.x0 < 0 || v.y0 < 0 || v.x1 > build.w * TILE || v.y1 > build.h * TILE) ctx.fillRect(0, 0, cv.width, cv.height);
    const holes = Ground.draw(ctx, v);
    ctx.setTransform(v.k, 0, 0, v.k, -v.x0 * v.k, -v.y0 * v.k);
    SeaView.draw(ctx, l, v, now, seen); LightView.draw(ctx, l, v, now);
    drawTrail(now); if (ringAt && (ringAt.l === undefined || ringAt.l === l)) drawRing(ringAt, now, true); if (hover && !press) drawRing(hover, now, false);
    Things.draw(ctx, shown(), v, now, l);
    Layers.draw(ctx, l, v, now, seen, build); SiegeMarks.draw(ctx, l, v, now); LightView.over(ctx, l, v, now, seen);
    ctx.setTransform(1, 0, 0, 1, 0, 0); FogView.draw(ctx, v, now);
    if (!edge || edge.w !== cv.width || edge.h !== cv.height) { const g = ctx.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * 0.45, cv.width / 2, cv.height / 2, Math.hypot(cv.width, cv.height) * 0.56); g.addColorStop(0, 'rgba(22,20,62,0)'); g.addColorStop(1, 'rgba(22,20,62,.36)'); edge = { g, w: cv.width, h: cv.height }; }
    ctx.fillStyle = edge.g; ctx.fillRect(0, 0, cv.width, cv.height);          // dusk gathers at the edges
    const mine = performance.now() - t0; times.push(mine); if (times.length > 240) times.shift();
    const still = !press && !pinch && !walking && now - moved > 140;
    Ground.work(holes && still ? PAINT_MS_IDLE * 1.6 : still ? PAINT_MS_IDLE : PAINT_MS_BUSY);
  }

  // ---- input ----
  function down(e) {
    if (e.button === 2) return;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.offsetX, e.offsetY]); cam.vx = cam.vy = 0; cam.to = null;
    if (ptr.size === 1) { const p = { x: e.offsetX, y: e.offsetY, lx: e.offsetX, ly: e.offsetY, t: performance.now(), drag: false, long: 0, touch: e.pointerType === 'touch' }; press = p; if (p.touch) p.long = setTimeout(() => ask(p, 3), LONG_PRESS_MS); }
    else if (ptr.size === 2) { if (press) clearTimeout(press.long); press = null; const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: cam.z, at: toWorld((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; }
  }
  // a slow frame can keep the finger's lift waiting behind this timer: a few turns more, and only a finger still down asks
  function ask(p, turns) {
    if (press !== p || p.drag) return;
    if (turns) { p.long = setTimeout(() => ask(p, turns - 1), 16); return; }
    p.asked = true; if (on.info) on.info(hitAt(p.x, p.y));
  }
  function move(e) {
    if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pinch && ptr.size >= 2) { const [a, b] = [...ptr.values()], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; cam.z = clamp(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, ZOOM_MIN, ZOOM_MAX); cam.x = pinch.at[0] - (mx - W / 2) / cam.z; cam.y = pinch.at[1] - (my - H / 2) / cam.z; bound(); moved = performance.now(); return; }
    if (!press) { if (e.pointerType === 'mouse') { mouse = [e.offsetX, e.offsetY]; setHover(hitAt(e.offsetX, e.offsetY)); } return; }
    const p = press; if (!p.drag && Math.hypot(e.offsetX - p.x, e.offsetY - p.y) > DRAG_START) { p.drag = true; clearTimeout(p.long); }
    if (p.drag) { const now = performance.now(), dt = Math.max(4, now - p.t), dx = e.offsetX - p.lx, dy = e.offsetY - p.ly; cam.x -= dx / cam.z; cam.y -= dy / cam.z; cam.vx = cam.vx * 0.6 + dx / dt * 0.4; cam.vy = cam.vy * 0.6 + dy / dt * 0.4; p.lx = e.offsetX; p.ly = e.offsetY; p.t = now; moved = now; bound(); }
  }
  function up(e) {
    ptr.delete(e.pointerId); if (pinch) { if (ptr.size < 2) { pinch = null; const r = [...ptr.values()][0]; if (r) press = { x: r[0], y: r[1], lx: r[0], ly: r[1], t: performance.now(), drag: true, long: 0 }; } return; }
    const p = press; press = null; if (!p) return; clearTimeout(p.long);
    if (p.drag) { if (performance.now() - p.t > 70) cam.vx = cam.vy = 0; if (on.camera) on.camera(); } else if (!p.asked && e.type !== 'pointercancel' && on.tap) on.tap(hitAt(p.x, p.y));
  }
  function setHover(h) { const same = hover && h && hover.x === h.x && hover.y === h.y && hover.id === h.id; hover = h; if (!same && on.hover) on.hover(h); }
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  const typing = (e) => e.altKey || e.ctrlKey || e.metaKey || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName));
  const LISTEN = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', () => { if (!press) setHover(null); }],
    ['contextmenu', (e) => { e.preventDefault(); if (on.info) on.info(hitAt(e.offsetX, e.offsetY)); }], ['wheel', (e) => { e.preventDefault(); setZoom(cam.z * Math.exp(-clamp(e.deltaY, -120, 120) * 0.0016), e.offsetX, e.offsetY); }]];
  const keyDown = (e) => { const k = KEYS[e.code]; if (k && raf && !typing(e) && (!on.keys || on.keys())) { keys.add(k); e.preventDefault(); } }, keyUp = (e) => keys.delete(KEYS[e.code]);

  // ---- a phone takes the memory of a hidden page: give the pictures back first, build them again after ----
  function hide() { stop(); if (matchMedia('(pointer: coarse)').matches) { Ground.release(); Things.release(); FogView.release(); } }
  function show() { if (!build || document.hidden || raf) return; if (ctx.isContextLost && ctx.isContextLost()) { const n = cv.cloneNode(false); cv.replaceWith(n); bind(n); } start(); }
  function bind(c) { cv = c; ctx = cv.getContext('2d', { alpha: false }); for (const [k, f] of LISTEN) cv.addEventListener(k, f, k === 'wheel' ? { passive: false } : undefined); }
  addEventListener('keydown', keyDown); addEventListener('keyup', keyUp); addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (!build) return; if (document.hidden) hide(); else show(); }); addEventListener('pagehide', () => build && hide()); addEventListener('pageshow', show);

  function open(o) {
    if (cv !== o.canvas) bind(o.canvas); build = o.build; l = o.l || 0; on = o.on || {}; dots = ringAt = hover = walking = null; cam.vx = cam.vy = 0; cam.to = null;
    things = o.things || []; heroes = o.heroes || []; seen = o.seen || null; Ground.open(build, l, things.filter((q) => (q.l || 0) === l)); FogView.set(build.w, build.h, seen, l); mini = null; size(); bound(); start();
  }
  function update(o) {
    if (o.things) things = o.things; if (o.heroes) heroes = o.heroes;
    if (o.l !== undefined && (o.l !== l || o.changes !== undefined)) { l = o.l; mini = null; hover = null; Ground.open(build, l, things.filter((q) => (q.l || 0) === l), o.changes); if (o.seen === undefined) FogView.set(build.w, build.h, seen, l); }
    if (o.seen !== undefined) { seen = o.seen; FogView.set(build.w, build.h, seen, l); mini = null; }
  }
  function start() { if (!raf) { prev = 0; raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; keys.clear(); }
  function close() { stop(); Ground.release(); Things.release(); FogView.clear(); build = null; }

  // ---- the small map: the overview, the fog, the owners' lights, the view ----
  const OWNER = { you: '#ffc76b', regent: '#4a4468' };
  function miniFit(w, h) { const k = Math.min(w / build.w, h / build.h); return [k, (w - build.w * k) / 2, (h - build.h * k) / 2]; }
  // a grove on the small map: a green crown, a brown stump, a ring when a notice hangs there
  function groveMark(c, o, x, y, r) {
    c.beginPath();
    if (o.state === 'felled') c.rect(x - r * 0.7, y - r * 0.5, r * 1.4, r); else { c.moveTo(x, y - r * 1.5); c.lineTo(x + r * 1.15, y + r * 0.8); c.lineTo(x - r * 1.15, y + r * 0.8); c.closePath(); }
    c.fillStyle = o.state === 'felled' ? '#b07a4e' : o.state === 'young' ? '#c9f0b8' : '#6fd08a'; c.strokeStyle = 'rgba(20,18,50,.9)'; c.lineWidth = 1.2; c.stroke(); c.fill();
    if (o.falls && o.state === 'stands') { c.strokeStyle = '#ff8a72'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y - r * 0.2, r * 2, 0, 7); c.stroke(); }
  }
  function minimap(c, w, h) {
    const [k, ox, oy] = miniFit(w, h);
    if (!mini) { mini = document.createElement('canvas'); mini.width = build.w; mini.height = build.h; const g = mini.getContext('2d'), im = g.createImageData(build.w, build.h); for (let i = 0; i < build.w * build.h; i++) { const s = seen ? seen[i] : 2; im.data[i * 4] = l ? 22 : 44; im.data[i * 4 + 1] = l ? 24 : 46; im.data[i * 4 + 2] = l ? 58 : 88; im.data[i * 4 + 3] = s ? (s === 1 ? 70 : 0) : 255; } g.putImageData(im, 0, 0); }
    c.imageSmoothingEnabled = true; c.drawImage(Ground.small, ox, oy, build.w * k, build.h * k); c.drawImage(mini, ox, oy, build.w * k, build.h * k);
    for (const o of shown()) if (o.t === 'grove') groveMark(c, o, ox + (o.x + 0.5) * k, oy + (o.y + 0.5) * k, Math.max(2.4, k * 1.3));
    for (const o of shown()) { const big = o.t === 'castle', me = o.who; if (!big && !me && o.t !== 'working' && o.t !== 'mine') continue; const x = ox + (o.x + 0.5) * k, y = oy + (o.y + 0.5) * k, r = Math.max(big ? 3.6 : me ? 2.8 : 1.8, k * (big ? 1.5 : 0.8)); c.beginPath(); c.arc(x, y, r + 1, 0, 7); c.fillStyle = 'rgba(20,18,50,.85)'; c.fill(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = me ? (o.side === 'regent' ? '#8c84b0' : '#fff4d4') : OWNER[o.owner] || '#d8dcec'; c.fill(); }
    if (build.layers.length > 1) Layers.mini(c, l, things, ox, oy, k, sees); else { SeaView.mini(c, ox, oy, k, sees); SiegeMarks.mini(c, ox, oy, k, sees); LightView.mini(c, ox, oy, k, sees); }
    const v = view(); c.strokeStyle = 'rgba(255,236,196,.9)'; c.lineWidth = 1.5; c.strokeRect(ox + v.x0 / TILE * k, oy + v.y0 / TILE * k, (v.x1 - v.x0) / TILE * k, (v.y1 - v.y0) / TILE * k);
  }
  function fromMinimap(px, py, w, h) { const [k, ox, oy] = miniFit(w, h); return { x: clamp((px - ox) / k - 0.5, 0, build.w - 1), y: clamp((py - oy) / k - 0.5, 0, build.h - 1) }; }

  return { open, update, close, start, stop, centre, setZoom, trail, walk, minimap, fromMinimap, hitAt, toScreen, draw, times, cam, ring: (p) => { ringAt = p; }, get walking() { return !!walking; }, get l() { return l; }, get on() { return !!build; }, get zoom() { return cam.z; } };
})();
