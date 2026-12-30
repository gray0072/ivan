'use strict';

// Step `boss`: a phase of the fight with the Colossus, which flies a circle round `center` [x, z].
// 1: its four engines, drones guard them; 2: the confetti cannons — a hatch opens on the plane's side, glows, shoots a
// pattern and stays open for a moment: open is when it can be hit, and one is always open; for the last two the ship rises and falls; 3: the four ropes of the banner
// under the belly, the ship is fast and rises and falls, drones start; 4: it gives up and goes (nothing to shoot, the talk).
Steps.boss = {
  start(s, step) {
    const c = s.c = Colossus.get(), n = step.phase;
    s.t = 0;
    if (c.a === undefined) { c.a = step.angle || 0; c.v = COLOSSUS.v; c.wave = 0; this.fly(s, step, 1 / 60); }
    s.guardT = 3;
    s.heartT = 0;
    s.gun = P.gunDmg || 1;
    s.open = [];
    s.parts = [];
    const hp = (kind) => Math.round(TARGET_KINDS[kind].hp * BOSS.tough[G.difficulty]);
    if (n === 1) s.parts = COLOSSUS.engines.map((p) => Colossus.part(c, 'engine', p, { side: Math.sign(p[0]), hp: hp('engine'), hpMax: hp('engine') }));
    if (n === 2) s.parts = COLOSSUS.cannons.map((p, i) => Colossus.part(c, 'cannon', p, { i, hp: hp('cannon'), hpMax: hp('cannon'), open: 0, charge: 0, shield: true, phase: 'shut' }));
    if (n === 3) s.parts = COLOSSUS.ropes.map((p) => Colossus.part(c, 'rope', p, { hp: hp('rope'), hpMax: hp('rope') }));
    s.all = s.parts.length;
    s.total = s.parts.reduce((v, t) => v + t.hpMax, 0);
    if (n === 4) { c.state = 'sinking'; s.quiet = true; Enemies.clear(); c.fall = { t: 0, x: c.x, y: c.y - c.r - 52, z: c.z, heading: c.heading }; Mission.show('colossus', c, BOSS.showS); }
    if (n > 1) P.hp = Math.min(P.hpMax, P.hp + BOSS.heal);
    GameEvents.emit('bossPhase', { n });
  },

  fly(s, step, dt) {
    const c = s.c, n = step.phase, left = s.parts ? s.parts.length / (s.all || 1) : 1;
    const v = n === 1 ? COLOSSUS.v * (0.5 + left / 2) : n === 3 ? BOSS.v3 : n === 4 ? BOSS.vEnd : COLOSSUS.v;
    c.v += (v - c.v) * ease(0.5, dt);
    c.a += c.v / COLOSSUS.circle * dt;
    const up = n === 3 || (n === 2 && s.parts && s.parts.length < 3) ? (n === 3 ? BOSS.wave : BOSS.rock) * Math.sin(s.t * TAU / BOSS.waveS) : n === 4 ? -BOSS.fall * s.t : 0;
    if (c.fall) { c.fall.t += dt; c.fall.y -= BOSS.bannerV * Math.min(1, c.fall.t) * dt; c.fall.x += Math.cos(c.fall.t * 1.3) * 7 * dt; }     // the banner goes its own way
    c.wave += (up - c.wave) * ease(0.8, dt);
    c.heading = c.a + Math.PI / 2;
    c.roll += (clamp((c.v - COLOSSUS.v) / 60, 0, 0.2) + (n === 4 ? 0.12 * Math.sin(s.t) : 0) - c.roll) * ease(1, dt);
    c.pitch = clamp((up - c.wave) / 220, -0.12, 0.12);
    c.sway = 0.12 * Math.sin((s.t || 0) * 1.6) * (5 - c.banner);
    Colossus.move(c, step.center[0] + Math.sin(c.a) * COLOSSUS.circle, COLOSSUS.alt + c.wave, step.center[1] - Math.cos(c.a) * COLOSSUS.circle, dt);
  },

  update(s, dt, step) {
    s.t += dt;
    const c = s.c, n = step.phase;
    this.fly(s, step, dt);
    Enemies.update(dt);
    for (let i = s.parts.length - 1; i >= 0; i--) {
      const t = s.parts[i];
      if (!t.dead) { Colossus.carry(c, t, dt); continue; }
      s.parts.splice(i, 1);
      this.lost(s, step, t);
    }
    Colossus.solid(c);
    if (n === 4) return s.t > BOSS.endS;
    if (n === 2) this.cannons(s, dt);
    this.guards(s, step, dt);
    this.hearts(s, step, dt);
    if (s.t > BOSS.helpS && P.gunDmg === s.gun) { P.gunDmg = s.gun * BOSS.help; tell(s, step, 'help'); }
    if (s.t > BOSS.talkS) tell(s, step, 'later');
    if (!s.parts.length) { c.wreck = n * 0.3; return true; }
  },

  lost(s, step, t) {
    const c = s.c, left = s.parts.length;
    c.flash = 1;
    c.wreck = clamp((step.phase - 1) * 0.3 + 0.3 * (1 - left / s.all), 0, 1);
    if (t.kind === 'rope') c.banner = left;
    s.open = s.open.filter((x) => x !== t);
    GameEvents.emit('bossPart', { kind: t.kind, left, x: t.x, y: t.y, z: t.z });
    tell(s, step, 'left' + left);
  },

  // somebody in the town lets go balloons with a heart: the way back to health, away from the fight
  hearts(s, step, dt) {
    s.heartT -= dt;
    if (s.heartT > 0) return;
    s.heartT = BOSS.heartEvery;
    for (const [d, a] of BOSS.hearts) {
      const x = step.center[0] + Math.sin(a) * d, z = step.center[1] - Math.cos(a) * d;
      if (!targets.some((t) => t.prize && Math.hypot(t.x - x, t.z - z) < 50)) Targets.add('balloon', x, BOSS.heartY, z, { prize: 'heart' });
    }
  },

  guards(s, step, dt) {
    const most = Math.round(BOSS.guards[step.phase - 1] * G.D.enemies);
    s.guardT -= dt;
    if (s.guardT > 0 || Enemies.count() >= most) return;
    s.guardT = BOSS.guardEvery / G.D.fire;
    const p = Colossus.at(s.c, [0, -10, -COLOSSUS.len / 2 - 25]);
    Enemies.drone(p.x, p.y, p.z);
  },

  // the hatches: open and glow, shoot, rest open, shut; the next one is on the plane's side
  cannons(s, dt) {
    const out = (t) => { const o = Colossus.at(s.c, [0, 0, t.place[2]]), l = dist3(t, o); return [(t.x - o.x) / l, (t.y - o.y) / l, (t.z - o.z) / l]; };
    const facing = (t) => { const d = dist3(t, P); return (t.nx * (P.x - t.x) + t.ny * (P.y - t.y) + t.nz * (P.z - t.z)) / d; };
    for (const t of s.parts) [t.nx, t.ny, t.nz] = out(t);
    while (s.open.length < Math.min(BOSS.open[G.difficulty], s.parts.length)) {
      const shut = s.parts.filter((t) => !s.open.includes(t)).sort((a, b) => facing(b) - facing(a));
      // not the same one twice in a row while there is another
      const t = shut.length > 1 && shut[0] === s.last ? shut[1] : shut[0];
      Object.assign(t, { phase: 'charge', left: BOSS.volleys, wait: BOSS.chargeS * (1 + 0.4 * G.D.assist) + s.open.length * 0.8 });
      t.full = t.wait;
      s.last = t;
      s.open.push(t);
    }
    for (const t of s.parts) {
      const on = s.open.includes(t);
      t.open = clamp(t.open + (on ? dt : -dt) * 3, 0, 1);
      t.shield = t.open < 0.5;
      if (t.shield) t.noLock = true;
      if (!on) { t.charge = 0; continue; }
      t.wait -= dt;
      if (t.phase === 'charge') t.charge = clamp(1 - t.wait / t.full, 0, 1);
      if (t.wait > 0) continue;
      if (t.phase === 'rest') { t.phase = 'shut'; s.open = s.open.filter((x) => x !== t); continue; }
      if (P.state === 'fly') this.volley(t);
      t.left--;
      t.phase = t.left > 0 ? 'fire' : 'rest';
      t.wait = t.left > 0 ? BOSS.volleyS / G.D.fire : BOSS.restS;
      t.charge = 0;
    }
  },

  // a fan (one ball is meant for the plane: turn, the gaps are wide), a ring (straight on through its middle is safe), one ball
  volley(t) {
    const v = BOSS.ballV, time = dist3(t, P) / v, g = planeIn(time), dx = g.x - t.x, dy = g.y - t.y, dz = g.z - t.z, l = Math.hypot(dx, dy, dz);
    const h = Math.atan2(dx, -dz), p = Math.asin(dy / l);
    const ball = (a, b) => Enemies.ball(t, Math.sin(h + a) * Math.cos(p + b), Math.sin(p + b), -Math.cos(h + a) * Math.cos(p + b), v);
    if (t.i === 0) for (let i = 0; i < BOSS.ringN; i++) ball(BOSS.ringA * Math.cos(i * TAU / BOSS.ringN), BOSS.ringA * Math.sin(i * TAU / BOSS.ringN));
    else if (t.i < 3) for (let i = 0; i < BOSS.fan; i++) ball((i - (BOSS.fan - 1) / 2) * BOSS.fanA, 0);
    else ball(0, 0);
  },

  // the part that is nearest and in sight
  best(s) {
    let best = null, bd = Infinity;
    for (const t of s.parts) {
      const d = dist3(t, P) + 300 * Math.abs(angDiff(headingTo(P.x, P.z, t.x, t.z), P.heading)) + (t.noLock ? 500 : 0) + (t.shield ? 900 : 0);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  },
  nav(s) { const t = this.best(s) || s.c; return { x: t.x, y: t.y, z: t.z, r: t.r, kind: s.quiet ? 'ship' : 'part' }; },
  progress(s, step) {
    const n = s.all - s.parts.length, v = s.parts.reduce((a, t) => a + Math.max(0, t.hp), 0) / (s.total || 1);
    if (s.quiet) return { text: 'The Colossus gives up' };
    const text = step.phase === 1 ? 'Engines: {n} of {of}' : step.phase === 2 ? 'Cannons: {n} of {of}' : 'Ropes: {n} of {of}';
    return { text, n, of: s.all, bar: { text: 'The Colossus', v } };
  },
  clear(s) {
    P.gunDmg = s.gun;
    for (const t of s.parts) dropTarget(t);
    Enemies.clear();
  }
};
