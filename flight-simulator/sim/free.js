'use strict';

// ============================================================
// Aeropilot — free flight: no goal and no clock. Fifteen golden
// feathers (data/feathers.js) hang where it is fun to fly; Nils
// tells a riddle about one not found yet. Balloons to pop, every
// airfield to land on, the sky goes from morning to night.
// Free.start(difficulty, field). Found ones: Progress.data.feathers.
// ============================================================

const Free = (() => {
  let s = null;

  function start(difficulty, field) {
    clearWorld();
    if (typeof Weather !== 'undefined') Weather.stop();
    seedRnd(77 + Progress.data.feathers.length);
    Object.assign(G, { kind: 'free', mission: null, mode: 'play', difficulty, D: DIFFICULTY[difficulty], time: 0, score: 0, combo: 0, comboT: 0, crashes: 0,
      cheated: false, landField: null, dropKind: null, noGuns: false, safe: false, chain: 0, stats: newStats(), stepIndex: 0, step: { type: 'free' }, env: FREE.skies[0] });
    s = G.s = { leave: field || 'west', sky: 0, wait: 0, crashT: 0, riddleT: 6, feathers: [] };
    P.cargo = null;
    Progress.fitPlane();
    Plane.onRunway(field || 'west');
    P.hp = P.hpMax;
    P.boost = 1;
    FEATHERS.forEach((f, index) => {
      if (!Progress.data.feathers.includes(index)) s.feathers.push(addProp('feather', f.x, Terrain.ground(f.x, f.z) + f.over, f.z, { r: FREE.featherR, index, heading: 0 }));
    });
    for (let i = 0; i < FREE.balloons; i++) balloon();
    GameEvents.emit('stepStart', { step: G.step, index: 0 });
    GameEvents.emit('radio', { who: 'marta', text: 'No letters today. The sky is yours, pilot. Land where you like.' });
  }

  // somewhere round an island, not too near to the plane
  function balloon() {
    for (let i = 0; i < 20; i++) {
      const l = ISLANDS[Math.floor(rnd() * ISLANDS.length)], a = rand(0, TAU), d = rand(0.3, 1.3) * l.r, x = l.x + Math.sin(a) * d, z = l.z + Math.cos(a) * d;
      if (Math.hypot(x - P.x, z - P.z) < FREE.near) continue;
      return Targets.add(rnd() < 0.15 ? 'gold' : 'balloon', x, Terrain.ground(x, z) + rand(70, 200), z);
    }
  }

  function nearest() {
    let best = null, bd = Infinity;
    for (const f of s.feathers) { const d = dist3(f, P); if (d < bd) { bd = d; best = f; } }
    return best && { f: best, d: bd };
  }

  function found(f) {
    s.feathers.splice(s.feathers.indexOf(f), 1);
    dropProp(f);
    let paints = [];
    if (!G.cheated) {
      Progress.data.feathers.push(f.index);
      paints = Progress.winPaints();
      Progress.data.coins += FREE.featherCoins;
      Progress.save();
    }
    GameEvents.emit('feather', { index: f.index, n: FEATHERS.length - s.feathers.length, of: FEATHERS.length, coins: FREE.featherCoins, paints });
    s.riddleT = 4;
    if (!s.feathers.length) GameEvents.emit('radio', { who: 'kid', text: 'ALL fifteen! You are the best pilot of the Wind Islands. I will tell everybody!' });
  }

  // a riddle about the feather that is nearest and not told yet
  function riddle() {
    s.told = s.told || [];
    let left = s.feathers.filter((f) => !s.told.includes(f.index));
    if (!left.length) { s.told = []; left = s.feathers; }
    if (!left.length) return;
    const f = left.reduce((a, b) => (dist3(a, P) < dist3(b, P) ? a : b));
    s.told.push(f.index);
    s.riddle = f.index;
    GameEvents.emit('radio', { who: 'kid', text: FEATHERS[f.index].riddle });
  }

  function update(dt) {
    G.time += dt;
    if (P.state === 'crashed') {
      if ((s.crashT += dt) < CRASH_S) return;
      s.crashT = 0;
      Plane.reset({ x: P.x, z: P.z, y: Terrain.ground(P.x, P.z) + 160, heading: P.heading, invuln: INVULN_S * 1.5 });
      P.hp = P.hpMax;
      GameEvents.emit('respawn', { x: P.x, y: P.y, z: P.z });
      return;
    }
    // the sky goes on
    const i = Math.floor(G.time / FREE.skyS) % FREE.skies.length;
    if (i !== s.sky) { s.sky = i; G.env = FREE.skies[i]; GameEvents.emit('env', { env: G.env }); }
    // every airfield is good to land on; after a short stop off again
    const f = Object.values(AIRFIELDS).find((a) => Math.hypot(a.x - P.x, a.z - P.z) < FREE.landR);
    G.landField = f && P.state !== 'takeoff' && s.leave !== f.id && P.y - f.elev < FREE.landAlt ? f.id : null;
    if (!f) s.leave = null;
    if (P.state === 'ground' && P.t < 0) {
      if (!s.wait) P.hp = P.hpMax;
      if ((s.wait += dt) > FREE.fieldS) { s.wait = 0; s.leave = P.field.id; Plane.onRunway(P.field.id, Math.abs(angDiff(P.heading, P.field.heading)) > Math.PI / 2 ? 1 : 0); }
      return;
    }
    for (const g of s.feathers) g.heading += dt * 0.8;
    const n = nearest();
    if (n && passDist(s, n.f) < n.f.r) found(n.f);
    keepLast(s);
    if (s.riddleT > 0 && (s.riddleT -= dt) <= 0) { riddle(); s.riddleT = FREE.riddleS; }
    if (targets.length < FREE.balloons) balloon();
  }

  Steps.free = {
    // the marker helps only when the feather can be seen
    nav() { const n = s && nearest(); return n && n.d < FREE.near ? { x: n.f.x, y: n.f.y, z: n.f.z, r: n.f.r, kind: 'feather' } : null; },
    progress() { return { text: 'Golden feathers: {n} of {of}', n: FEATHERS.length - s.feathers.length, of: FEATHERS.length }; }
  };

  // Sim.update (sim/mission.js) steps the story and endless mail; free flight joins it here
  const step = Sim.update;
  Sim.update = (dt) => {
    step(dt);
    if (G.kind === 'free' && G.mode === 'play') update(dt);
  };

  return { start, update };
})();
