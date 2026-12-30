'use strict';

// ============================================================
// Aeropilot — what flashes by: corks and tracers, confetti of a
// popped balloon, smoke, splashes, the trails of the wing tips, the
// streaks of speed, the plane's shadow, the camera's shake. All of
// it lives in fixed pools; the events of the simulation start it.
// ============================================================

const Effects3D = (() => {
  const PUFFS = 260, PAPERS = 320, STREAKS = 34, TRAIL = 46;
  // a particle: place, speed, age, life, size, how much it grows, weight, colour
  const make = (n) => Array.from({ length: n }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, s: 1, grow: 0, g: 0, r: 1, gg: 1, b: 1, a: 0 }));
  const puffs = make(PUFFS), papers = make(PAPERS), streaks = make(STREAKS);
  let pPuff, pPaper, pBullet, pStreak, trails, shadow, np = 0, nq = 0, shake = 0, owed = 0, flash = 0;

  function next(list, i) { const p = list[i % list.length]; p.on = true; p.t = 0; return p; }
  function puff(x, y, z, vx, vy, vz, life, s, grow, g, r, gg, b) { return Object.assign(next(puffs, np++), { x, y, z, vx, vy, vz, life, s, grow, g, r, gg, b, a: Math.random() * 6 }); }
  // smoke from a place that smokes all the time: `share` is how many puffs are due this frame
  function smoke(x, y, z, s, share, r, g, b) {
    if (Math.random() > share) return;
    const c = r === undefined ? 0.9 : r;
    puff(x + (Math.random() - 0.5) * s, y + (Math.random() - 0.5) * s, z + (Math.random() - 0.5) * s, 0, 3, 0, 1.1 + Math.random() * 0.7, s, s * 1.5, -2, c, g === undefined ? c : g, b === undefined ? c : b);
  }
  function burst(x, y, z, n, r, g, b, v) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.random() * 2 - 1, q = Math.sqrt(1 - e * e), w = v * (0.5 + Math.random() * 0.6); puff(x, y, z, Math.cos(a) * q * w, e * w, Math.sin(a) * q * w, 0.5 + Math.random() * 0.45, 1.6 + Math.random() * 2, 1.5, 6, r, g, b); }
  }
  const PAPER = [[1, 0.3, 0.3], [1, 0.8, 0.2], [0.3, 0.8, 0.45], [0.25, 0.65, 1], [0.75, 0.45, 0.95], [1, 1, 1]];
  function confetti(x, y, z, n, v, gold) {
    for (let i = 0; i < n; i++) {
      const p = next(papers, nq++), a = Math.random() * TAU, e = Math.random() * 1.6 - 0.6, w = v * (0.4 + Math.random() * 0.8), c = gold ? [1, 0.75 + Math.random() * 0.2, 0.2] : PAPER[i % 6];
      Object.assign(p, { x, y, z, vx: Math.cos(a) * w, vy: e * w + 6, vz: Math.sin(a) * w, life: 1.3 + Math.random() * 0.9, s: 1 + Math.random() * 1.1, g: 16, r: c[0], gg: c[1], b: c[2], a: Math.random() * 6 });
    }
  }
  function splash(x, y, z, k) {
    for (let i = 0; i < 16 * k; i++) { const a = Math.random() * TAU, w = 6 + Math.random() * 13 * k; puff(x + Math.cos(a) * 2, Math.max(0, y), z + Math.sin(a) * 2, Math.cos(a) * w, 10 + Math.random() * 20 * k, Math.sin(a) * w, 0.7 + Math.random() * 0.5, 1.3 + Math.random() * 1.6 * k, 0.6, 42, 0.88, 0.97, 1); }
  }

  function listen() {
    const on = GameEvents.on;
    on('pop', ({ target: t }) => {
      const big = t.kind === 'carrier' || t.kind === 'engine' || t.kind === 'cannon' || t.kind === 'rope';
      if (t.kind === 'balloon' || t.kind === 'gold') { confetti(t.x, t.y, t.z, t.kind === 'gold' ? 40 : 24, 26, t.kind === 'gold'); burst(t.x, t.y, t.z, 6, 1, 1, 1, 26); }
      else { burst(t.x, t.y, t.z, big ? 26 : 13, 0.35, 0.32, 0.36, big ? 34 : 22); burst(t.x, t.y, t.z, big ? 14 : 8, 1, 0.65, 0.2, big ? 40 : 28); confetti(t.x, t.y, t.z, big ? 40 : 12, 30); }
    });
    on('hit', ({ target: t }) => { const k = t.r / (dist3(t, P) || 1); burst(t.x + (P.x - t.x) * k, t.y + (P.y - t.y) * k, t.z + (P.z - t.z) * k, 4, 1, 0.85, 0.35, 18); });
    on('ring', (e) => { confetti(e.x, e.y, e.z, e.center ? 34 : 18, 24, true); if (e.center) burst(e.x, e.y, e.z, 8, 1, 0.9, 0.4, 30); });
    on('shot', () => { flash = 0.05; });
    on('damage', (e) => { shake = Math.max(shake, 0.8); if (e.by === 'sea') splash(P.x, 0, P.z, 1); else burst(P.x, P.y - 2, P.z, 8, 0.85, 0.75, 0.6, 14); });
    on('crash', (e) => { shake = 1.4; if (e.water) { splash(e.x, 0, e.z, 2); return; } burst(e.x, e.y, e.z, 26, 0.4, 0.38, 0.4, 24); burst(e.x, e.y, e.z, 12, 1, 0.7, 0.25, 30); });
    on('touchdown', (e) => { shake = Math.max(shake, e.grade === 'bumpy' ? 0.7 : 0.2); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) puff(P.x + Math.cos(P.heading) * s * 2, P.y - 2.6, P.z + Math.sin(P.heading) * s * 2, (Math.random() - 0.5) * 6, 2 + Math.random() * 3, (Math.random() - 0.5) * 6, 0.8, 0.8, 2.4, 0, 0.92, 0.9, 0.86); });
    on('landed', (e) => { if (e.grade === 'perfect') for (const s of [-1, 1]) confetti(P.x + Math.sin(P.heading) * 26 + Math.cos(P.heading) * s * 13, P.y + 8, P.z - Math.cos(P.heading) * 26 + Math.sin(P.heading) * s * 13, 40, 17); });
    on('dropHit', (e) => { if (e.kind === 'water') { for (let i = 0; i < 14; i++) puff(e.x + (Math.random() - 0.5) * 26, e.y + 3, e.z + (Math.random() - 0.5) * 26, 0, 14 + Math.random() * 12, 0, 1.5, 3, 7, 0, 0.95, 0.97, 1); } else confetti(e.x, e.y + 6, e.z, 34, 20, e.grade === 'bull'); });
    on('dropMiss', (e) => { if (Terrain.isWater(e.x, e.z)) splash(e.x, 0, e.z, 0.7); else burst(e.x, e.y + 1, e.z, 7, 0.75, 0.66, 0.5, 10); });
    on('bagCatch', () => confetti(P.x + Math.sin(P.heading) * 24, P.y, P.z - Math.cos(P.heading) * 24, 40, 22, true));
    on('fireNew', (e) => burst(e.x, e.y + 4, e.z, 10, 1, 0.55, 0.15, 18));
    on('scoopFull', () => splash(P.x, 0, P.z, 1.2));
    on('feather', () => confetti(P.x + Math.sin(P.heading) * 22, P.y, P.z - Math.cos(P.heading) * 22, 60, 22, true));
    on('missionDone', () => confetti(P.x, P.y + 14, P.z, 90, 24));
    on('bossPart', (e) => { burst(e.x, e.y, e.z, 26, 0.35, 0.32, 0.36, 36); burst(e.x, e.y, e.z, 16, 1, 0.65, 0.2, 40); confetti(e.x, e.y, e.z, 50, 40); shake = Math.max(shake, 0.5); });
    on('respawn', () => { for (const t of trails) t.n = 0; });
  }

  function init(scene) {
    let b = new Kit.Builder(120);
    b.add('ico', 0xffffff, 0, 0, 0, 1); pPuff = Kit.pool(b.build(), Kit.lit, PUFFS, true);
    b = new Kit.Builder(12); b.jit = 0;
    const q = [[-0.5, 0, -0.35], [0.5, 0.12, -0.35], [0.5, 0.12, 0.35], [-0.5, 0, 0.35]]; b.quad(q[3], q[2], q[1], q[0], 0xffffff).quad(q[0], q[1], q[2], q[3], 0xffffff);
    pPaper = Kit.pool(b.build(), Kit.lit, PAPERS, true);
    b = new Kit.Builder(120); b.jit = 0;
    b.add('ico', 0xffd23f, 0, 0, -0.42, 0.5, 0.5, 0.08); b.add('box', 0xfff0a0, 0, 0, 0, 0.34, 0.34, 1);
    pBullet = Kit.pool(b.build(), Kit.bright, 90);
    b = new Kit.Builder(40); b.jit = 0; b.add('box', 0x6f7f8c, 0, 0, 0, 1);
    pStreak = Kit.pool(b.build(), Kit.add, STREAKS);
    // the trails of the wing tips: two ribbons
    trails = [-1, 1].map((side) => {
      const g = new THREE.BufferGeometry(), pos = new Float32Array(TRAIL * 6), col = new Float32Array(TRAIL * 6), idx = [];
      for (let i = 0; i + 1 < TRAIL; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, Kit.add); m.frustumCulled = false; m.visible = false; scene.add(m);
      return { side, m, g, pos, col, n: 0, pts: new Float32Array(TRAIL * 4) };
    });
    // the plane's shadow: a soft cross on the ground, the sign of the height
    b = new Kit.Builder(60); b.jit = 0; b.add('disc12', 0x000000, 0, 0, 0, 1.6, 1, 6.2); b.add('disc12', 0x000000, 0, 0.01, -1, 7.4, 1, 1.7); b.add('disc8', 0x000000, 0, 0.02, 5.4, 2.6, 1, 0.9);
    shadow = new THREE.Mesh(b.build(), Kit.dark.clone()); shadow.rotation.order = 'YXZ'; shadow.frustumCulled = false; shadow.renderOrder = 3;
    scene.add(shadow);
    listen();
  }

  function step(list, dt, f) {
    for (const p of list) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; continue; }
      p.vy -= p.g * dt;
      const k = Math.exp(-1.6 * dt);
      p.vx *= k; p.vz *= k; if (!p.g || p.vy > 0) p.vy *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      f(p, p.t / p.life);
    }
  }

  // the ribbon behind a wing tip: `on` 0–1 how strong it is made now
  function trail(t, view, cam, on, dt) {
    const L = t.pts;
    if (dt > 0) {
      const o = Models3D.local(view, t.side * 7.2, 1, 0.5);
      L.copyWithin(4, 0, (TRAIL - 1) * 4);
      L[0] = o.x; L[1] = o.y; L[2] = o.z; L[3] = on;
      t.n = Math.min(TRAIL, t.n + 1);
      if (P.state === 'crashed' || (t.n > 1 && Math.hypot(L[0] - L[4], L[2] - L[6]) > 60)) t.n = 1;
    }
    let any = false;
    for (let i = 0; i < TRAIL; i++) {
      const j = Math.min(i, Math.max(0, t.n - 1)) * 4, x = L[j], y = L[j + 1], z = L[j + 2], v = i < t.n ? L[j + 3] * Math.pow(1 - i / TRAIL, 1.5) * 0.5 : 0, w = 0.16 + i * 0.012;
      if (v > 0.01) any = true;
      for (let s = 0; s < 2; s++) { const q = (i * 2 + s) * 3; t.pos[q] = x; t.pos[q + 1] = y + (s ? w : -w); t.pos[q + 2] = z; t.col[q] = t.col[q + 1] = t.col[q + 2] = v; }
    }
    t.m.visible = any;
    if (any) t.g.attributes.position.needsUpdate = t.g.attributes.color.needsUpdate = true;
  }

  // view: the drawn plane; from: in the cockpit the trails of the own wings start behind the eye
  function update(dt, cam, view, inCockpit) {
    const t = Kit.U.uTime.value;
    shake = Math.max(0, shake - dt * 1.7); flash = Math.max(0, flash - dt);
    pPuff.begin(); step(puffs, dt, (p, k) => { const s = (p.s + p.grow * k) * Math.min(1, k * 8 + 0.3) * smooth((1 - k) * 2.2); pPuff.put(p.x, p.y, p.z, p.a + t, p.a, 0, s).tint(p.r, p.gg, p.b); }); pPuff.end();
    pPaper.begin(); step(papers, dt, (p, k) => { p.vy = Math.max(p.vy, -9); pPaper.put(p.x, p.y, p.z, p.a + t * 3, p.a * 2 + t * 7, t * 5 + p.a, p.s * smooth((1 - k) * 4)).tint(p.r, p.gg, p.b); }); pPaper.end();
    pBullet.begin();
    for (const b of bullets) { const v = Math.hypot(b.vx, b.vy, b.vz) || 1; pBullet.put(b.x, b.y, b.z, Math.atan2(b.vx, -b.vz), Math.asin(b.vy / v), 0, 1.1, 1.1, 11); }
    pBullet.end();
    // the streaks of speed round the eye in a boost, a little in a dive
    const fast = view.fly ? clamp((view.speed - V_CRUISE * 1.12) / (V_BOOST - V_CRUISE * 1.12), 0, 1) : 0;
    pStreak.begin();
    if (fast > 0.05) for (let i = 0; i < STREAKS; i++) {
      const p = streaks[i];
      if (!p.on || p.t > p.life) { const a = Math.random() * TAU, r = 9 + Math.random() * 20; p.on = true; p.t = 0; p.life = 0.35 + Math.random() * 0.3; const o = Models3D.local(view, Math.cos(a) * r, Math.sin(a) * r, 60 + Math.random() * 40); p.x = o.x; p.y = o.y; p.z = o.z; }
      p.t += dt;
      pStreak.put(p.x, p.y, p.z, view.heading, view.pitch, 0, 0.07, 0.07, 9 * fast);
    }
    pStreak.end();
    const hard = view.fly ? clamp((Math.abs(view.roll) - 0.62) * 3.2, 0, 1) : 0, on = Math.max(hard, fast);
    for (const s of trails) trail(s, view, cam, on, dt);
    // skimming the water: spray under the plane
    if (view.fly && dt > 0 && view.y < 22 && Terrain.isWater(view.x, view.z)) {
      owed += dt * ((P.skim || 0) * 60 + (view.y < 9 ? 22 : 0));
      while (owed > 1) { owed--; const s = Math.random() < 0.5 ? -1 : 1, o = Models3D.local(view, s * (1 + Math.random() * 2), 0, -3); puff(o.x, 0.4, o.z, Math.cos(view.heading) * s * 9, 7 + Math.random() * 8, Math.sin(view.heading) * s * 9, 0.8, 0.8, 1.8, 24, 0.9, 0.98, 1); }
    }
    if (dt > 0 && P.state === 'fly' && P.hp <= 1 && P.hpMax > 1 && !inCockpit && G.mode === 'play') smoke(view.x, view.y, view.z, 1.6, dt * 16, 0.45, 0.43, 0.45);
    // the shadow
    const g = Terrain.ground(view.x, view.z), up = view.y - g, k = clamp(1 - up / 170, 0, 1) * (1 - Kit.U.uNight.value * 0.6);
    shadow.visible = k > 0.02 && P.state !== 'crashed';
    if (shadow.visible) {
      const d = 6, hx = (Terrain.ground(view.x + d, view.z) - Terrain.ground(view.x - d, view.z)) / (2 * d), hz = (Terrain.ground(view.x, view.z + d) - Terrain.ground(view.x, view.z - d)) / (2 * d), ch = Math.cos(view.heading), sh = Math.sin(view.heading);
      shadow.position.set(view.x, g + 0.7, view.z); shadow.rotation.set(Math.atan(hx * sh - hz * ch), -view.heading, Math.atan(hx * ch + hz * sh)); shadow.scale.setScalar(1 + up / 90); shadow.material.opacity = 0.36 * k;
    }
  }

  return { init, update, smoke, burst, confetti, splash, get shake() { return shake; }, get flash() { return flash; } };
})();
