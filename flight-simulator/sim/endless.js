'use strict';

// ============================================================
// Aeropilot — endless mail: a letter from airfield to airfield
// against the clock. After each landing the pilot takes one of two
// letters (data/letters.js): a calm one or a daring one that pays
// more; it gives the seconds of its way, a little less each time.
// Seconds left over become points, but for a few. Neat landings in
// a row multiply the pay. Drones come from the third leg, the sky
// changes, the storm comes. The clock at zero ends the run.
// Endless.start(difficulty, seed, day) — day: the mail of the day
// (sim/daily.js); Endless.choose(i); Endless.finish(): the pilot goes
// home, the run is paid like any other; the marker and the HUD ask
// Mission.nav() and .progress(), which find Steps.endless here.
// ============================================================

const Endless = (() => {
  let s = null;

  function start(difficulty, seed, day) {
    clearWorld();
    const old = Progress.data.records.endless, rec = Progress.data.records.endless = old && typeof old === 'object' ? old : {};
    rec.runs = (rec.runs || 0) + 1;
    const first = day ? Daily.seed(day) : seed === undefined ? 5000 + rec.runs * 7919 : seed;
    seedRnd(first);
    Object.assign(G, { kind: 'endless', mission: null, mode: 'play', difficulty, D: DIFFICULTY[difficulty], time: 0, score: 0, combo: 0, comboT: 0, crashes: 0,
      cheated: false, landField: null, dropKind: null, noGuns: false, safe: false, chain: 0, stats: newStats(), stepIndex: 0, step: { type: 'endless' } });
    s = G.s = { seed: first, day: day || null, neat: 0, letter: LETTERS[0], choice: null, leg: 0, done: 0, stamp: false, paints: [], paid: false, clock: ENDLESS.clock, from: 'west', to: null, land: null, sky: -1, wait: 0, crashT: 0, droneT: 0 };
    P.cargo = null;
    Progress.fitPlane();
    if (day) { P.engine = P.boostTank = P.gunRate = P.gunDmg = P.aim = 1; P.hpMax = G.D.hp; }      // the same plane for everybody
    Plane.onRunway('west');
    P.hp = P.hpMax;
    P.boost = 1;
    G.env = ENDLESS.skies[0];
    take(offer(true)[0]);
    leg();
    GameEvents.emit('stepStart', { step: G.step, index: 0 });
    GameEvents.emit('radio', { who: 'marta', text: day ? 'The mail of the day! Everybody flies the same letters today, in the same plane.' : 'A full bag today! Every landing gives you time. Golden balloons too.' });
  }

  // the next leg's letters: a calm one and a daring one, to different airfields, not back to the last two. They hang only on
  // the seed and the leg, not on what the pilot did: the mail of the day is the same for everybody
  function offer(calm) {
    const old = rndState;
    s.leg++;
    seedRnd(s.seed * 131 + s.leg * 977);
    for (let i = 0; i < 4; i++) rnd();
    const one = (l) => l[Math.floor(rnd() * l.length)], open = LETTERS.filter((l) => (l.from || 0) <= s.leg);
    const to = Object.keys(AIRFIELDS).filter((f) => f !== s.from && f !== s.before), first = one(to);
    const list = [[calm ? LETTERS[0] : one(open.filter((l) => !l.dare)), first], [one(open.filter((l) => l.dare && l !== s.letter)), one(to.filter((f) => f !== first))]].map(([letter, f]) => {
      const a = AIRFIELDS[s.from], b = AIRFIELDS[f], o = { letter, to: f, dist: Math.hypot(a.x - b.x, a.z - b.z) };
      o.seconds = (o.dist * ENDLESS.perMetre + ENDLESS.extra) * Math.max(ENDLESS.shrinkMin, Math.pow(ENDLESS.shrink, s.leg - 1)) * ENDLESS.time[G.difficulty] * letter.time;
      o.points = pay(o, 'good');           // for the card: what a good landing brings
      return o;
    });
    rndState = old;
    return list;
  }
  function pay(o, grade) {
    const k = (o.letter.grade || ENDLESS.grade)[grade], neat = grade === 'bumpy' ? 0 : Math.min(s.neat, ENDLESS.neatMax);
    return Math.round((ENDLESS.delivery + o.dist * ENDLESS.metrePoints) * o.letter.pay * k * (1 + neat * ENDLESS.neat) / 10) * 10;
  }
  function take(o) {
    s.letter = o.letter; s.to = o.to; s.dist = o.dist; s.taken = o;
    s.clock += o.seconds;
  }
  // the pilot has chosen: off again
  function choose(i) {
    if (!s || !s.choice) return;
    take(s.choice[i] || s.choice[0]);
    s.choice = null;
    const f = AIRFIELDS[s.from];
    Plane.onRunway(s.from, Math.abs(angDiff(P.heading, f.heading)) > Math.PI / 2 ? 1 : 0);
    leg();
    GameEvents.emit('letterTaken', { letter: s.letter, to: s.to });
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
    const next = s.letter.env || ENDLESS.skies[Math.floor((s.leg - 1) / ENDLESS.skyEvery) % ENDLESS.skies.length];
    if (next === s.sky) return;
    s.sky = next;
    G.env = next;
    if (G.env === 'storm') Weather.start(ENDLESS.storm);
    else Weather.stop();
    GameEvents.emit('env', { env: G.env });
    if (G.env === 'night') GameEvents.emit('radio', { who: 'kid', text: 'It is dark! I listen with a torch under the blanket.' });
    if (G.env === 'storm') GameEvents.emit('radio', { who: 'marta', text: 'Storm! Keep out of the violet circles. The mail does not stop.' });
    if (G.env === 'morning' && s.leg > 1) GameEvents.emit('radio', { who: 'bolt', text: 'A new morning, and you still fly! She is not even warm!' });
  }

  // chains along the way, a golden one after each: worth a small turn
  function balloons(b) {
    const h = P.heading, x0 = P.x + Math.sin(h) * 700, z0 = P.z - Math.cos(h) * 700, chains = ENDLESS.gold * (s.letter.chains || 1), n = ENDLESS.balloons / ENDLESS.gold;
    for (let c = 0; c < chains; c++) {
      const k = (c + 0.6) / (chains + 0.6), side = rand(-140, 140), dir = headingTo(x0, z0, b.x, b.z), len = Math.hypot(b.x - x0, b.z - z0);
      for (let i = 0; i <= n; i++) {
        const l = len * k * 0.85 + i * 70, off = side + Math.sin(i * 0.9 + c) * 40, x = x0 + Math.sin(dir) * l + Math.cos(dir) * off, z = z0 - Math.cos(dir) * l + Math.sin(dir) * off;
        Targets.add(i === n ? 'gold' : 'balloon', x, Math.max(Terrain.ground(x, z) + 70, 120 + 25 * c + i * 10), z);
      }
    }
  }

  function delivered() {
    const grade = P.grade, spare = Math.floor(Math.max(0, s.clock - ENDLESS.keep[G.difficulty])), points = pay(s.taken, grade) + spare * ENDLESS.secondPoints;
    s.neat = grade === 'bumpy' ? 0 : s.neat + 1;
    s.done++;
    Steps.land.clear(s.land);
    G.score += points;
    P.hp = Math.min(P.hpMax, P.hp + 1);
    s.before = s.from;
    s.from = s.to;
    s.wait = ENDLESS.field;
    s.clock -= spare;
    GameEvents.emit('endlessLeg', { leg: s.leg, from: s.before, to: s.from, letter: s.letter, grade, points, spare, neat: s.neat });
    // the stamp at once: who must stop now has it already
    if (s.day && !G.cheated && Daily.stamp(s.day, s.done)) {
      s.stamp = true;
      s.paints = Progress.winPaints();
      Progress.data.coins += DAILY.coins;
      Progress.save();
      GameEvents.emit('dayStamp', { day: s.day, paints: s.paints });
    }
  }

  // the run is paid, once: the record and the coins
  function bank() {
    s.paid = true;
    const day = s.day && !G.cheated ? Daily.done(s.day, G.difficulty, G.score) : null;
    const rec = Progress.data.records.endless, best = s.day ? (day ? day.best : 0) : rec[G.difficulty] || 0, record = s.day ? !!day && day.record : !G.cheated && G.score > best;
    const coins = G.cheated ? 0 : Math.round(G.score / ENDLESS.pointsPerCoin);
    if (record && !s.day) rec[G.difficulty] = G.score;
    Progress.data.coins += coins;
    Progress.save();
    return { score: G.score, record, best: Math.max(best, G.score), legs: s.done, coins: coins + (s.stamp ? DAILY.coins : 0), day: s.day, stamp: s.stamp, paints: s.paints, time: G.time, stats: G.stats };
  }
  function over() {
    G.mode = 'over';
    G.stats.time = G.time;
    Weather.stop();
    G.landField = null;
    GameEvents.emit('endlessDone', bank());
  }
  // the pilot stops in the middle. quiet: he starts again at once. false: nothing was delivered, nothing to pay
  function finish(quiet) {
    if (G.kind !== 'endless' || !s || s !== G.s || s.paid || !s.done) return false;
    if (quiet) bank(); else over();
    return true;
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
        s.choice = offer();
        GameEvents.emit('letterChoice', { list: s.choice, leg: s.leg, neat: s.neat, stamp: s.stamp && s.done === DAILY.letters });
        if (s.choice && G.mode === 'play') choose(0);       // nobody asked the player (a check without a page)
      }
      return;
    }
    if (Steps.land.update(s.land, dt, { field: s.to })) return delivered();
    if (P.state === 'fly' || P.state === 'takeoff') s.clock -= dt;
    if (s.clock <= 0) return over();
    const most = s.leg < ENDLESS.dronesFrom ? 0 : Math.min(ENDLESS.dronesMax, Math.ceil((s.leg - ENDLESS.dronesFrom + 1) * 0.7 * G.D.enemies)) + Math.round((s.letter.drones || 0) * G.D.enemies);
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
    progress() { return { text: 'Letter {n}: to {field}', params: { field: AIRFIELDS[s.wait > 0 ? s.from : s.to].name }, n: s.leg, timeLeft: Math.max(0, s.clock) }; }
  };

  return { start, update, choose, finish };
})();
