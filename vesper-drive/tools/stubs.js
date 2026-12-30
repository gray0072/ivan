'use strict';

// Vesper Drive — stand-ins for the parts that are not built yet, loaded only by tools/stub.html: Utils, Events, City, Car, Build, World,
// Scene. They are put on `window`, and a real module declares its global with `const`, which hides the stand-in: so the real parts take
// over one by one, by themselves, whatever the order of loading. The stub world is a flat grid of streets with one bend of water, two
// places, a small race (Stub.race(kind)) and a car on a plane; the scene draws it from above on a 2D canvas.

(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  window.PHYS = { dt: 1 / 120 };
  window.CITY = {};

  window.Utils = {
    clamp, lerp: (a, b, t) => a + (b - a) * t,
    smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); },
    toward: (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step)),
    angle(a) { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; },
    rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  };
  window.Events = {
    map: new Map(),
    on(name, fn) { if (!this.map.has(name)) this.map.set(name, []); const l = this.map.get(name); l.push(fn); return () => { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }; },
    emit(name, data) { for (const fn of this.map.get(name) || []) fn(data || {}); }
  };

  window.City = {
    compile() {
      const dense = (l) => l.flatMap((b, i) => { if (!i) return [b]; const a = l[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]); });
      const roads = [], step = 160, n = 6, G = n * step;
      const add = (kind, width, pts) => roads.push({ i: roads.length, kind, width, level: 'ground', surface: 'asphalt', pts: dense(pts).map(([x, z]) => ({ x, y: 0, z, w: width })) });
      for (let k = -n; k <= n; k++) { const wide = k % 3 === 0; add(wide ? 'avenue' : 'street', wide ? 18 : 10, [[k * step, -G], [k * step, G]]); add(wide ? 'avenue' : 'street', wide ? 18 : 10, [[-G, k * step], [G, k * step]]); }
      const ring = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; ring.push([Math.cos(a) * 700, Math.sin(a) * 700]); }
      add('motorway', 22, ring);
      return {
        size: { x0: -1200, x1: 1200, z0: -1200, z1: 1200 }, roads, nodes: [], blocks: [], walls: [], props: [], lots: [], ramps: [],
        districts: [{ id: 'harbour', name: 'Tern Harbour' }, { id: 'glass', name: 'Glass Quarter' }],
        water: [{ poly: [[-1200, 560], [-300, 620], [-120, 1200], [-1200, 1200]], y: -1, tide: true }],
        places: [{ id: 'home', type: 'garage', name: 'Garage', x: 0, y: 0, z: -40, a: 0 }, { id: 'r1', type: 'race', name: 'Race', x: 160, y: 0, z: -160, a: 0 }, { id: 's1', type: 'shop', name: 'Shop', x: -160, y: 0, z: 160, a: 0 }]
      };
    },
    ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', road: 0, lot: null, district: 'harbour', water: 0 }),
    hits: () => 0,
    nearestRoad: () => ({ road: 0, s: 0, side: 0, dist: 0 }),
    districtAt: (city, x) => city.districts ? city.districts[x < 400 ? 0 : 1] : null
  };

  window.Build = { default: (car) => ({ car, parts: {}, kind: {}, tune: {}, look: {} }), stats: () => ({ power: 80, rating: 150 }) };

  const TOP = 55;
  window.Car = {
    create: (build, at) => ({ ...at, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, w: 0, speed: 0, slip: 0, rpm: 0.1, gear: 1, nitro: 1, boost: 0, air: 0, wet: 0, braking: false, build, stats: {}, side: 0, px: at.x, py: at.y, pz: at.z, pa: at.a,
      drift: { on: false, angle: 0, time: 0 }, wheels: [[-0.7, 1.2], [0.7, 1.2], [-0.7, -1.2], [0.7, -1.2]].map(([x, z]) => ({ x, z, y: 0, steer: 0, spin: 0, susp: 0, slip: 0, surface: 'asphalt' })) }),
    step(c, i, dt) {
      c.px = c.x; c.py = c.y; c.pz = c.z; c.pa = c.a;
      const boost = i.nitro && c.nitro > 0 && i.gas > 0;
      c.nitro = clamp(c.nitro + (boost ? -0.22 : 0.03) * dt, 0, 1);
      const push = i.gas * (1 - Math.max(0, c.speed) / (boost ? TOP * 1.25 : TOP)) * (boost ? 17 : 9), brake = i.brake ? (c.speed > 0.3 ? -16 : c.speed > -9 ? -5 : 0) : 0;
      c.speed += (push + brake - c.speed * 0.02 - (i.hand ? Math.sign(c.speed) * 7 : 0)) * dt;
      if (i.hand && Math.abs(c.speed) < 0.1) c.speed = 0;
      c.a -= i.steer * clamp(c.speed / 9, -1, 1) * (1.5 - Math.min(1, Math.abs(c.speed) / TOP) * 0.9) * (i.hand ? 1.5 : 1) * dt;
      const slip = Math.abs(i.steer) * clamp(c.speed / 40, 0, 1) * (i.hand ? 1 : 0.35);
      c.slip += (slip * Math.sign(i.steer) * 0.6 - c.slip) * Math.min(1, 5 * dt);
      const dir = c.a + c.slip * 0.7;
      c.vx = Math.sin(dir) * c.speed; c.vz = Math.cos(dir) * c.speed; c.x += c.vx * dt; c.z += c.vz * dt;
      const v = Math.abs(c.speed), g = c.speed < -0.2 ? -1 : 1 + Math.min(5, Math.floor(v / (TOP / 5.6)));
      if (g !== c.gear) { c.gear = g; Events.emit('shift', { car: c, gear: g }); }
      const rpm = g < 0 ? v / 10 : 0.32 + 0.66 * ((v / (TOP / 5.6)) % 1);
      c.rpm += (clamp(v < 1 ? 0.1 + i.gas * 0.25 : rpm, 0, 1) - c.rpm) * Math.min(1, 14 * dt);
      c.boost += ((i.gas ? c.rpm : 0) - c.boost) * Math.min(1, 2.5 * dt);
      for (const w of c.wheels) w.slip = slip;
    }
  };

  const LOOP = [[0, 0], [0, -320], [320, -320], [320, 160], [0, 160], [0, 0]];
  window.World = {
    create({ city, save }) {
      const p = save.pos || { x: 4, y: 0, z: 60, a: Math.PI };
      const w = { city, player: { car: Car.create(save.cars[save.now], p, { help: 1 }) }, rivals: [], traffic: [], race: null, clock: { day: save.day, hour: save.hour }, weather: { kind: 'clear', wet: 0, fog: 0 }, tide: { level: 0.4, open: true, next: 2.3 }, dark: null, at: null };
      if (!save.seen.stubGoal) { HUD.goal({ text: 'Drive to the garage by the river', x: 0, z: -40 }); }
      return w;
    },
    step(w, input, dt) {
      const r = w.race, me = w.player.car;
      const hold = r && (r.state === 'grid' || r.state === 'count');
      Car.step(me, hold ? { ...input, gas: 0, brake: 0, steer: 0, hand: true } : input, dt, { city: w.city, wet: 0, others: [] });
      const h0 = Math.floor(w.clock.hour);
      w.clock.hour += dt / 60; if (w.clock.hour >= 24) { w.clock.hour -= 24; w.clock.day++; }
      if (Math.floor(w.clock.hour) !== h0) Events.emit('hour', { hour: Math.floor(w.clock.hour) });
      const near = w.race ? null : w.city.places.find((p) => Math.hypot(p.x - me.x, p.z - me.z) < 14) || null;
      if (near !== w.at) { if (w.at) Events.emit('leave', { id: w.at.id }); w.at = near; if (near) Events.emit('at', { id: near.id, type: near.type }); }
      if (r) Stub.stepRace(w, dt);
    }
  };

  window.Stub = {
    // a race against three cars that follow the loop: Stub.race('circuit' | 'drift' | 'trial')
    race(kind = 'circuit') {
      const w = Flow.world, me = w.player.car, path = [];
      for (let i = 1; i < LOOP.length; i++) { const [a, b] = [LOOP[i - 1], LOOP[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)); for (let k = 0; k < n; k++) path.push({ x: a[0] + (b[0] - a[0]) * k / n, y: 0, z: a[1] + (b[1] - a[1]) * k / n }); }
      Object.assign(me, { x: 0, z: 12, a: Math.PI, speed: 0 });
      const rivals = kind === 'trial' ? [] : ['Hedda Roe', 'Ivo Tarn', 'Lena Strand'].map((name, i) => ({ car: Car.create(Build.default('civet'), { x: i * 3 - 6, y: 0, z: 4 - i * 6, a: Math.PI }), name, lap: 0, s: i * 6, place: i + 1, v: 24 + i * 2 }));
      w.race = { def: {}, kind, state: 'count', t: 0, path, laps: kind === 'circuit' ? 3 : 1, cars: [...rivals, { car: me, name: 'You', lap: 0, s: 0, place: rivals.length + 1, score: 0 }], left: 3.6, n: 4 };
      Flow.mood();
    },
    stepRace(w, dt) {
      const r = w.race;
      if (r.state === 'count') { r.left -= dt; const n = Math.ceil(r.left); if (n < r.n && n > 0) { r.n = n; Events.emit('count', { n }); } if (r.left <= 0) { r.state = 'run'; Events.emit('go', {}); } return; }
      r.t += dt;
      const L = r.path.length * 12;
      for (const c of r.cars) {
        if (c.car === w.player.car) { c.s += Math.max(0, c.car.speed) * dt; c.score += Math.abs(c.car.slip) * Math.abs(c.car.speed) * dt * 8; } else { c.s += c.v * dt; const p = r.path[Math.floor(c.s / 12) % r.path.length]; c.car.x = p.x; c.car.z = p.z; }
        const lap = Math.floor(c.s / L); if (lap > c.lap) { c.lap = lap; if (c.car === w.player.car) Events.emit('lap', { n: lap, time: r.t }); }
      }
      const order = r.cars.slice().sort((a, b) => b.s - a.s), me = r.cars.find((c) => c.car === w.player.car), was = me.place;
      order.forEach((c, i) => { c.place = i + 1; });
      if (me.place !== was) Events.emit('place', { n: me.place, was });
    }
  };

  // ---------- the picture: the city from above, turned with the car ----------
  let ctx = null, W = 1, H = 1;
  window.Scene = {
    init(canvas) { ctx = canvas.getContext('2d'); }, setQuality() {},
    resize(w, h) { W = ctx.canvas.width = w; H = ctx.canvas.height = h; },
    info: () => ({ calls: 0, triangles: 0 }),
    frame(world, view, dt, alpha) {
      const c = world.player.car, x = c.px + (c.x - c.px) * alpha, z = c.pz + (c.z - c.pz) * alpha, a = c.pa + (c.a - c.pa) * alpha, k = view.cam === 'far' ? 2.6 : view.cam === 'bonnet' ? 7 : 4.4;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#131d3d'; ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H * 0.66); ctx.rotate(a - Math.PI); ctx.scale(k, k); ctx.translate(-x, -z);
      ctx.fillStyle = '#1d5269'; for (const w of world.city.water) { ctx.beginPath(); w.poly.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.fill(); }
      for (const [grow, col, dash] of [[3, '#2b3866', []], [0, '#39456b', []], [-1, '#c9d4ee', [6, 10]]]) for (const r of world.city.roads) { ctx.strokeStyle = col; ctx.setLineDash(dash); ctx.lineWidth = grow < 0 ? 0.4 : r.width + grow; ctx.beginPath(); r.pts.forEach((p) => ctx.lineTo(p.x, p.z)); ctx.stroke(); }
      ctx.setLineDash([]);
      for (const p of world.city.places) { ctx.fillStyle = 'rgba(255,182,72,.35)'; ctx.beginPath(); ctx.arc(p.x, p.z, 14, 0, 7); ctx.fill(); }
      const cars = (world.race ? world.race.cars.map((q) => q.car) : []).filter((q) => q !== c);
      for (const q of [...cars, c]) { ctx.save(); ctx.translate(q === c ? x : q.x, q === c ? z : q.z); ctx.rotate(-(q === c ? a : q.a)); ctx.fillStyle = q === c ? '#3fd0b4' : '#ff6b5e'; ctx.fillRect(-0.95, -2.1, 1.9, 4.2); ctx.fillStyle = '#0d1730'; ctx.fillRect(-0.75, -0.9, 1.5, 1.6); ctx.restore(); }
    }
  };
})();
