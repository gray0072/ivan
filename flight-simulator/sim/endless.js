'use strict';

// ============================================================
// Aeropilot — endless mail: a letter from airfield to airfield
// against the clock. A landing gives seconds (a little less each
// leg), a golden balloon too; drones come from the third leg, the
// sky changes, the storm comes. The clock at zero ends the run.
// Endless.start(difficulty, seed); the marker and the HUD ask
// Mission.nav() and .progress(), which find Steps.endless here.
// ============================================================

const Endless = (() => {
  let s = null;

  function start(difficulty, seed) {
    clearWorld();
    const old = Progress.data.records.endless, rec = Progress.data.records.endless = old && typeof old === 'object' ? old : {};
    rec.runs = (rec.runs || 0) + 1;
    seedRnd(seed === undefined ? 5000 + rec.runs * 7919 : seed);
    Object.assign(G, { kind: 'endless', mission: null, mode: 'play', difficulty, D: DIFFICULTY[difficulty], time: 0, score: 0, combo: 0, comboT: 0, crashes: 0,
      cheated: false, landField: null, dropKind: null, noGuns: false, safe: false, chain: 0, stats: newStats(), stepIndex: 0, step: { type: 'endless' } });
    s = G.s = { leg: 0, clock: ENDLESS.clock, from: 'west', to: null, land: null, sky: -1, wait: 0, crashT: 0, droneT: 0 };
    P.cargo = null;
    Progress.fitPlane();
    Plane.onRunway('west');
    P.hp = P.hpMax;
    P.boost = 1;
    G.env = ENDLESS.skies[0];
    pick();
    s.clock += seconds();
    leg();
    GameEvents.emit('stepStart', { step: G.step, index: 0 });
    GameEvents.emit('radio', { who: 'marta', text: 'A full bag today! Every landing gives you time. Golden balloons too.' });
  }

  // the next letter: another airfield than the last two
  function pick() {
    const all = Object.keys(AIRFIELDS).filter((f) => f !== s.from && f !== s.before);
    s.leg++;
    s.to = all[Math.floor(rnd() * all.length)];
    const a = AIRFIELDS[s.from], b = AIRFIELDS[s.to];
    s.dist = Math.hypot(a.x - b.x, a.z - b.z);
  }
  // ... and the time it gets
  function seconds() {
    return (s.dist * ENDLESS.perMetre + ENDLESS.extra) * Math.max(ENDLESS.shrinkMin, Math.pow(ENDLESS.shrink, s.leg - 1)) * ENDLESS.time[G.difficulty];
  }

  // off to it: the sky, the balloons
  function leg() {
    const b = AIRFIELDS[s.to];
    s.land = {};
    Steps.land.start(s.land, { field: s.to });
    s.droneT = 6;
    sky();
    for (let i = targets.length - 1; i >= 0; i--) if (targets[i].kind === 'balloon' || targets[i].kind === 'gold') targets.splice(i, 1);
    balloons(b);
  }

  function sky() {
    const i = Math.floor((s.leg - 1) / ENDLESS.skyEvery) % ENDLESS.skies.length;
    if (i === s.sky) return;
    s.sky = i;
    G.env = ENDLESS.skies[i];
    if (G.env === 'storm') Weather.start(ENDLESS.storm);
    else Weather.stop();
    GameEvents.emit('env', { env: G.env });
    if (G.env === 'night') GameEvents.emit('radio', { who: 'kid', text: 'It is dark! I listen with a torch under the blanket.' });
    if (G.env === 'storm') GameEvents.emit('radio', { who: 'marta', text: 'Storm! Keep out of the violet circles. The mail does not stop.' });
    if (G.env === 'morning' && s.leg > 1) GameEvents.emit('radio', { who: 'bolt', text: 'A new morning, and you still fly! She is not even warm!' });
  }

  // chains along the way, a golden one after each: worth a small turn
  function balloons(b) {
    const h = P.heading, x0 = P.x + Math.sin(h) * 700, z0 = P.z - Math.cos(h) * 700, chains = ENDLESS.gold, n = ENDLESS.balloons / chains;
    for (let c = 0; c < chains; c++) {
      const k = (c + 0.6) / (chains + 0.6), side = rand(-140, 140), dir = headingTo(x0, z0, b.x, b.z), len = Math.hypot(b.x - x0, b.z - z0);
      for (let i = 0; i <= n; i++) {
        const l = len * k * 0.85 + i * 70, off = side + Math.sin(i * 0.9 + c) * 40, x = x0 + Math.sin(dir) * l + Math.cos(dir) * off, z = z0 - Math.cos(dir) * l + Math.sin(dir) * off;
        Targets.add(i === n ? 'gold' : 'balloon', x, Math.max(Terrain.ground(x, z) + 70, 120 + 25 * c + i * 10), z);
      }
    }
  }

  function delivered() {
    const grade = P.grade, points = Math.round((ENDLESS.delivery + s.dist * ENDLESS.metrePoints) * ENDLESS.grade[grade]), done = { leg: s.leg, from: s.from, to: s.to, grade, points };
    Steps.land.clear(s.land);
    G.score += points;
    P.hp = Math.min(P.hpMax, P.hp + 1);
    s.before = s.from;
    s.from = s.to;
    s.wait = ENDLESS.field;
    pick();
    const give = seconds();
    s.clock += give;
    GameEvents.emit('endlessLeg', Object.assign(done, { next: s.to, clock: Math.round(give) }));
  }

  function over() {
    const rec = Progress.data.records.endless, best = rec[G.difficulty] || 0, record = !G.cheated && G.score > best, coins = G.cheated ? 0 : Math.round(G.score / ENDLESS.pointsPerCoin);
    G.mode = 'over';
    G.stats.time = G.time;
    Weather.stop();
    G.landField = null;
    if (record) rec[G.difficulty] = G.score;
    Progress.data.coins += coins;
    Progress.save();
    GameEvents.emit('endlessDone', { score: G.score, record, best: Math.max(best, G.score), legs: s.leg - 1, coins, time: G.time, stats: G.stats });
  }

  function crashed(dt) {
    s.crashT += dt;
    if (s.crashT < CRASH_S) return;
    s.crashT = 0;
    s.clock = Math.max(1, s.clock - ENDLESS.crashS);
    const n = Mission.nav();
    Plane.reset({ x: P.x, z: P.z, y: Terrain.ground(P.x, P.z) + 160, heading: headingTo(P.x, P.z, n.x, n.z), invuln: INVULN_S * 1.5 });
    P.hp = P.hpMax;
    GameEvents.emit('respawn', { x: P.x, y: P.y, z: P.z });
  }

  function update(dt) {
    G.time += dt;
    if (P.state === 'crashed') return crashed(dt);
    Enemies.update(dt);
    if (P.state === 'fly') Weather.update(dt);
    if (s.wait > 0) {
      if ((s.wait -= dt) <= 0) {
        const f = AIRFIELDS[s.from];
        Plane.onRunway(s.from, Math.abs(angDiff(P.heading, f.heading)) > Math.PI / 2 ? 1 : 0);
        leg();
      }
      return;
    }
    if (Steps.land.update(s.land, dt, { field: s.to })) return delivered();
    if (P.state === 'fly' || P.state === 'takeoff') s.clock -= dt;
    if (s.clock <= 0) return over();
    const most = s.leg < ENDLESS.dronesFrom ? 0 : Math.min(ENDLESS.dronesMax, Math.ceil((s.leg - ENDLESS.dronesFrom + 1) * 0.7 * G.D.enemies));
    s.droneT -= dt;
    if (P.state === 'fly' && s.droneT <= 0 && !Plane.approaching() && Enemies.count() < most) {
      s.droneT = ENDLESS.droneEvery / G.D.fire;
      Enemies.group(1, rand(-0.6, 0.6), DRONE.far);
    }
  }

  GameEvents.on('pop', (e) => {
    if (G.kind !== 'endless' || G.mode !== 'play' || e.target.kind !== 'gold') return;
    s.clock += ENDLESS.goldS;
    GameEvents.emit('endlessTime', { s: ENDLESS.goldS });
  });

  Steps.endless = {
    nav() { return s.wait > 0 ? null : Steps.land.nav(s.land); },
    progress() { return { text: 'Letter {n}: to {field}', params: { field: AIRFIELDS[s.to].name }, n: s.leg, timeLeft: Math.max(0, s.clock) }; }
  };

  return { start, update };
})();
