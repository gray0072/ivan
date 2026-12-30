'use strict';

// Step `escort`: the school's balloon (prop `friend`) flies slowly from `from` to `to` [x, y, z]; drones come in waves for it.
// waves: [{ at: 0–1 of the way, groups: [[angle from the balloon's way, number], …], carrier: true }]. Between the waves
// the children ask for a trick: rings round the balloon, each mends it a little (stats: `tricks`). stats: `patches` — how much
// of its health is left, in tenths. With none left it throws out its ballast and flies on
// with a half (as many times as the plane may crash); after that it has to go home and the mission is lost. With nothing
// to do the wind carries it faster. At the end the picture shows what waits behind the clouds: the Colossus.
Steps.escort = {
  start(s, step) {
    const [x, y, z] = step.from, hp = ESCORT.hp;
    s.f = addProp('friend', x, y, z, { heading: headingTo(x, z, step.to[0], step.to[2]), r: ESCORT.r, hp, hpMax: hp, hurt: 0, happy: 0, state: 'fly', vx: 0, vy: 0, vz: 0, hit: 0 });
    s.len = Math.hypot(step.to[0] - x, step.to[2] - z);
    s.way = 0; s.t = 0; s.wave = 0; s.again = 0; s.met = false; s.foes = []; s.rings = [];
  },

  launch(s, w, step) {
    const f = s.f;
    let px = 0, pz = 0;
    s.foes = [];
    for (const [a, n0] of w.groups) {
      const n = Math.max(1, Math.round(n0 * G.D.enemies)), h = f.heading + a;
      px = f.x + Math.sin(h) * ESCORT.from; pz = f.z - Math.cos(h) * ESCORT.from;
      for (let i = 0; i < n; i++) {
        const k = (i - (n - 1) / 2) * 50;
        s.foes.push(Enemies.drone(px + Math.cos(h) * k, f.y + 60 + 15 * (i % 2), pz + Math.sin(h) * k, { prey: f, side: i % 2 ? 1 : -1 }));
      }
      if (w.carrier && !s.foes.some((t) => t.kind === 'carrier')) s.foes.push(Enemies.carrier(px, f.y + 80, pz, { prey: f }));
    }
    s.wave++;
    GameEvents.emit('enemyWave', { n: s.wave, of: step.waves.length, x: px, y: f.y, z: pz });
    tell(s, step, 'wave' + s.wave);
  },

  // three rings in a bow round the balloon, on the side where the plane is; they move with it
  trick(s, step) {
    const a0 = headingTo(s.f.x, s.f.z, P.x, P.z), way = Math.sin(angDiff(P.heading, a0)) >= 0 ? 1 : -1;
    for (let i = 0; i < ESCORT.rings; i++) {
      const a = a0 + way * (0.9 + i * 0.95);
      s.rings.push(addProp('ring', 0, 0, 0, { a, up: 14 * (i - 1), r: ESCORT.ringR, heading: a + way * Math.PI / 2, state: i ? 'later' : 'next', trick: true }));
    }
    s.trickT = 0;
    tell(s, step, 'trick' + s.wave);
  },
  tricks(s, step, dt) {
    s.trickT += dt;
    for (const g of s.rings) {
      g.x = s.f.x + Math.sin(g.a) * ESCORT.ringAt; g.z = s.f.z - Math.cos(g.a) * ESCORT.ringAt; g.y = s.f.y + g.up;
    }
    const g = s.rings.find((x) => x.state === 'next');
    if (g && passDist(s, g) < g.r) {
      g.state = 'done';
      const n = s.rings.filter((x) => x.state === 'done').length;
      G.stats.tricks++;
      G.score += 20 * n;
      s.f.hp = Math.min(s.f.hpMax, s.f.hp + ESCORT.heal);
      s.f.happy = 1;
      GameEvents.emit('ring', { x: g.x, y: g.y, z: g.z, n, of: s.rings.length });
      GameEvents.emit('cheer', { x: s.f.x, y: s.f.y, z: s.f.z });
      const next = s.rings.find((x) => x.state === 'later');
      if (next) next.state = 'next';
      else { tell(s, step, 'cheer' + s.wave); s.ringsGone = 1; }
    }
  },
  noRings(s) { for (const g of s.rings) dropProp(g); s.rings = []; s.ringsGone = 0; },

  update(s, dt, step) {
    const f = s.f, d = Math.hypot(f.x - P.x, f.z - P.z);
    if (s.c) {
      const v = COLOSSUS.v * dt, h = s.c.heading;
      Colossus.move(s.c, s.c.x + Math.sin(h) * v, s.c.y, s.c.z - Math.cos(h) * v, dt);
      return !G.show;
    }
    s.t += dt;
    Enemies.update(dt);
    if (!s.met && (d < ESCORT.meetR || s.t > ESCORT.waitS)) { s.met = true; Mission.checkpoint(); tell(s, step, 'met'); }
    s.foes = s.foes.filter((t) => !t.dead);
    // a carrier's children belong to the wave too
    const busy = s.foes.length > 0 || Enemies.count() > 0;
    const stop = s.way >= 1 || (busy && s.wave === step.waves.length && s.way > 0.97);
    const v = stop ? 0 : s.met && s.wave && !busy && !s.rings.length ? ESCORT.vCalm : ESCORT.v;
    s.way = Math.min(1, s.way + v * dt / s.len);
    f.vx = Math.sin(f.heading) * v; f.vz = -Math.cos(f.heading) * v;
    f.x = lerp(step.from[0], step.to[0], s.way);
    f.z = lerp(step.from[2], step.to[2], s.way);
    f.y = lerp(step.from[1], step.to[1], s.way) + 4 * Math.sin(s.t * 0.7);
    f.hurt = Math.max(0, f.hurt - dt * 2);
    f.happy = Math.max(0, f.happy - dt / 3);
    if (f.hit) {
      f.hp = Math.max(0, f.hp - f.hit);
      f.hit = 0;
      f.hurt = 1;
      GameEvents.emit('friendHit', { hp: f.hp, hpMax: f.hpMax });
      tell(s, step, f.hp < f.hpMax * 0.4 ? 'low' : 'hurt');
      if (!f.hp && s.again < G.D.lives) {
        s.again++;
        f.hp = Math.round(f.hpMax * ESCORT.again);
        tell(s, step, 'again');
      }
      if (!f.hp) return 'fail:The balloon had to turn back. Everyone is safe, and they ask for you again!';
    }
    if (P.state === 'fly' && dist3(f, P) < f.r + 4) { Plane.damage(1, 'target'); P.heading += dt; }

    const w = step.waves[s.wave];
    if (s.met && w && s.way >= w.at && !busy && (!s.rings.length || s.trickT > ESCORT.trickS)) { this.noRings(s); this.launch(s, w, step); }
    else if (!busy && s.wave > 0 && s.trickFor !== s.wave) { s.trickFor = s.wave; Mission.checkpoint(); this.trick(s, step); }
    if (s.rings.length) {
      this.tricks(s, step, dt);
      if (s.ringsGone && (s.ringsGone += dt) > 2.5) this.noRings(s);
    }
    keepLast(s);
    if (s.way >= 1 && !busy && !w && (!s.rings.length || s.trickT > ESCORT.trickS)) {
      f.state = 'safe';
      f.happy = 1;
      G.stats.patches = Math.round(f.hp / f.hpMax * 10);
      this.noRings(s);
      const [x, y, z, heading] = ESCORT.ship;
      s.c = Colossus.get({ x, y, z, heading });
      Mission.show('colossus', s.c, ESCORT.showS);
      tell(s, step, 'ship');
    }
  },

  // the nearest drone, or the ring, or the balloon
  nav(s) {
    let best = null, bd = Infinity;
    for (const t of targets) if (!t.dead && (t.kind === 'drone' || t.kind === 'carrier')) { const d = dist3(t, P); if (d < bd) { bd = d; best = t; } }
    if (best) return { x: best.x, y: best.y, z: best.z, r: best.r, kind: 'enemy' };
    const g = s.rings.find((x) => x.state === 'next');
    if (g) return g;
    return { x: s.f.x, y: s.f.y + 30, z: s.f.z, r: s.f.r, kind: 'friend' };
  },
  progress(s, step) {
    const n = Enemies.count(), bar = { text: 'The balloon', v: s.f.hp / s.f.hpMax };
    if (n) return { text: 'Drones, wave {n} of {of}', n: s.wave, of: step.waves.length, bar };
    if (s.rings.length) return { text: 'A trick: {n} of {of}', n: s.rings.filter((g) => g.state === 'done').length, of: s.rings.length, bar };
    if (s.c) return { text: 'What is that?', bar };
    return { text: s.met ? 'Stay with the balloon' : 'Fly to the balloon', bar };
  },
  clear(s) { if (s.c) dropProp(s.c); this.noRings(s); dropProp(s.f); Enemies.clear(); }
};
