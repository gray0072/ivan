'use strict';

// ============================================================
// Aeropilot — the storm: a steady wind, gusts that push the plane
// and rock its wings, lightning that strikes a marked place on the
// plane's way after a warning (props `bolt`). G.wind for the HUD
// and the rain. Used by the last mission and by endless mail.
// ============================================================

const Weather = (() => {
  let w = null;

  // o: { wind: [x, z], gusts, bolts } — gusts and bolts: how often, 1 is usual, 0 never
  function start(o) {
    stop();
    w = { o, gust: 0, dir: 0, gustT: rand(...WEATHER.gustEvery), boltT: G.stats.bolts ? rand(...WEATHER.boltEvery) : WEATHER.firstS, bolts: [] };
    G.wind = { x: 0, z: 0, gust: 0 };
  }
  function stop() {
    if (w) for (const b of w.bolts) dropProp(b);
    w = null;
    G.wind = null;
  }

  function strike(b) {
    b.state = 'strike';
    b.t = 0;
    b.show = WEATHER.boltShowS;
    const d = Math.hypot(P.x - b.x, P.z - b.z);
    GameEvents.emit('bolt', { x: b.x, y: b.y, z: b.z, near: clamp(1 - d / 1500, 0, 1) });
    if (d < b.r) Plane.damage(1, 'lightning');
  }

  function update(dt) {
    if (!w) return;
    // the wind and its gusts
    w.gustT -= dt;
    if (w.gustT <= 0 && w.o.gusts) {
      w.gust = 1;
      w.dir = P.heading + (rnd() < 0.5 ? -1 : 1) * rand(1.2, 1.9);
      w.gustT = rand(...WEATHER.gustEvery) / w.o.gusts;
      GameEvents.emit('gust', { x: Math.sin(w.dir), z: -Math.cos(w.dir) });
    }
    const k = Math.sin(clamp(w.gust, 0, 1) * Math.PI), v = WEATHER.gustV * k * (1 - 0.4 * G.D.assist);
    w.gust = Math.max(0, w.gust - dt / WEATHER.gustS);
    // on the approach the help holds against a part of the steady wind
    const [wx, wz] = (w.o.wind || [0, 0]).map((a) => a * (Plane.approaching() ? 1 - 0.6 * G.D.assist : 1));
    G.wind.x = wx + Math.sin(w.dir) * v;
    G.wind.z = wz - Math.cos(w.dir) * v;
    G.wind.gust = k;
    if (P.state === 'fly') {
      P.x += G.wind.x * dt;
      P.z += G.wind.z * dt;
      if (k) P.roll += Math.sign(angDiff(w.dir, P.heading)) * WEATHER.gustRoll * k * dt;
    }
    // the lightning
    w.boltT -= dt;
    if (w.boltT <= 0 && w.o.bolts && P.state === 'fly') {
      w.boltT = rand(...WEATHER.boltEvery) / w.o.bolts;
      const warn = WEATHER.boltWarnS * (1 + 0.35 * G.D.assist) * clamp(V_CRUISE / P.speed, 1, 1.5),     // a slow plane needs longer to get away
        p = planeIn(warn), a = rand(0, TAU), off = rand(0, WEATHER.boltOff);
      // the first one only shows itself: ahead, beside the way, too far to hurt
      const first = !G.stats.bolts++, side = rnd() < 0.5 ? -1 : 1, sh = Math.sin(P.heading), ch = Math.cos(P.heading);
      const x = first ? P.x + sh * WEATHER.firstAhead + ch * side * WEATHER.firstSide : p.x + Math.sin(a) * off;
      const z = first ? P.z - ch * WEATHER.firstAhead + sh * side * WEATHER.firstSide : p.z + Math.cos(a) * off;
      w.bolts.push(addProp('bolt', x, Terrain.ground(x, z), z, { r: WEATHER.boltR, t: 1, warn, state: 'warn' }));
      GameEvents.emit('boltWarn', { x, y: 0, z, near: 1, on: !first && off < WEATHER.boltR });
    }
    for (let i = w.bolts.length - 1; i >= 0; i--) {
      const b = w.bolts[i];
      if (b.state === 'warn') { if ((b.t -= dt / b.warn) <= 0) strike(b); }
      else if ((b.show -= dt) <= 0) { dropProp(b); w.bolts.splice(i, 1); }
    }
  }

  return { start, stop, update };
})();
