'use strict';

// Vesper Drive — for tools/stub.html only: a stand-in for Scene (the city from above, turned with the car, on a 2D canvas), so the checks of the
// shell run without WebGL, and Stub, helpers of the checks. The world, the cars, the races and the career are the real ones. A real Scene
// declares its global with `const`, which hides the stand-in: it takes over by itself, whatever the order of loading.

(() => {
  window.Stub = {
    // a real race of the city on the road at once: Stub.race('circuit' | 'drift' | 'drag' | …), `after` seconds after the start
    race(kind = 'circuit', after = 1) {
      const def = RACES.find((r) => r.kind === kind && !r.leader);
      Trips.start({ type: 'race', def, rule: Trips.rule(def), rivals: Trips.field(def) }); Flow.drive(); this.quiet();
      const r = Flow.world.race; for (let i = 0; i < 3000 && r.t < after; i++) World.step(Flow.world, {}, PHYS.dt);
      return r.state;
    },
    // every talk that waits is over, as if each line had been read
    quiet() { for (let i = 0; i < 60 && UI.hasDialog; i++) UI.press('next'); Dialog.clear(); return !UI.hasDialog; },
    // a bot drives the player's car through the race, faster than the clock; returns after `ms` of work, true when the race is over
    run(skill = 1, ms = 900) {
      const w = Flow.world, t = performance.now(); if (!w.auto) World.autopilot(w, skill);
      while (performance.now() - t < ms) { if (!w.race || w.race.state === 'done') { World.autopilot(w, null); return true; } for (let i = 0; i < 60; i++) World.step(w, {}, PHYS.dt); }
      return false;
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
      const near = world.city.roads.filter((r) => { const b = r._box || (r._box = r.pts.reduce((q, p) => [Math.min(q[0], p.x), Math.max(q[1], p.x), Math.min(q[2], p.z), Math.max(q[3], p.z)], [1e9, -1e9, 1e9, -1e9])); return b[0] < x + 320 && b[1] > x - 320 && b[2] < z + 320 && b[3] > z - 320; });
      ctx.fillStyle = '#1d5269'; for (const w of world.city.water) { if (!w.poly) continue; ctx.beginPath(); w.poly.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.fill(); }
      for (const [grow, col, dash] of [[3, '#2b3866', []], [0, '#39456b', []], [-1, '#c9d4ee', [6, 10]]]) for (const r of near) { ctx.strokeStyle = col; ctx.setLineDash(dash); ctx.lineWidth = grow < 0 ? 0.4 : r.width + grow; ctx.beginPath(); r.pts.forEach((p) => ctx.lineTo(p.x, p.z)); ctx.stroke(); }
      ctx.setLineDash([]);
      for (const p of world.city.places) { ctx.fillStyle = 'rgba(255,182,72,.35)'; ctx.beginPath(); ctx.arc(p.x, p.z, 14, 0, 7); ctx.fill(); }
      const cars = (world.race ? world.race.cars.map((q) => q.car) : []).filter((q) => q !== c);
      for (const q of [...cars, c]) { ctx.save(); ctx.translate(q === c ? x : q.x, q === c ? z : q.z); ctx.rotate(-(q === c ? a : q.a)); ctx.fillStyle = q === c ? '#3fd0b4' : '#ff6b5e'; ctx.fillRect(-0.95, -2.1, 1.9, 4.2); ctx.fillStyle = '#0d1730'; ctx.fillRect(-0.75, -0.9, 1.5, 1.6); ctx.restore(); }
    }
  };
})();
