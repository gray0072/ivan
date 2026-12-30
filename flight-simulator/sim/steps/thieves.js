'use strict';

// Step `thieves`: drones carry off the mail. waves: [{ n, v, at: [x, y, z], rx, rz, say }]: a thief flies a round of rx × rz about `at`,
// jumps aside when the plane is close behind. Shot down, its bag falls on a parachute: fly through it. A bag that reaches the sea is lost
// only for a while: the Post's boat hangs it on a balloon (G.stats.lost counts it).
Targets.move.thief = (t, dt) => {
  const d = dist3(t, P), f = Plane.forward();
  const behind = d < THIEF_SEES && ((t.x - P.x) * f.x + (t.y - P.y) * f.y + (t.z - P.z) * f.z) / d > 0.9;
  t.calm -= dt;
  t.chased = Math.min(1, t.chased + (behind ? dt / THIEF_TIRED_S : 0) + dt * G.D.assist / THIEF_BAG_S);
  const fresh = 1 - 0.85 * t.chased;
  if (behind && t.calm <= 0) {
    t.calm = THIEF_CALM_S / Math.sqrt(G.D.fire) * rand(0.8, 1.3);
    const side = t.side > 0 ? -1 : 1;
    t.side = side * rand(0.5, 1) * THIEF_SIDE * fresh;
    t.up = rand(-0.35, 0.5) * THIEF_SIDE * fresh;
    t.dodging = 1;
  }
  t.dodging = Math.max(0, t.dodging - dt / 0.7);
  const px = t.x, py = t.y, pz = t.z, os = t.offS;
  t.offS += (t.side - t.offS) * ease(3, dt);
  t.offU += (t.up - t.offU) * ease(3, dt);
  t.d += t.v * lerp(0.55, 1, fresh) * dt;
  const q = t.track.at(t.d);
  t.x = q.x + Math.cos(q.heading) * t.offS; t.z = q.z + Math.sin(q.heading) * t.offS;
  t.y = Math.max(q.y + t.offU, Terrain.ground(t.x, t.z) + 40);
  t.heading = q.heading;
  t.roll += (clamp((t.offS - os) / dt / 50, -1.1, 1.1) - t.roll) * ease(6, dt);
  t.vx = (t.x - px) / dt; t.vy = (t.y - py) / dt; t.vz = (t.z - pz) / dt;
};

Steps.thieves = {
  start(s, step) {
    s.waves = step.waves.map((w) => Object.assign({}, w, { n: Math.max(1, Math.round(w.n * G.D.enemies)) }));
    s.of = s.waves.reduce((a, w) => a + w.n, 0);
    s.n = 0;
    s.w = -1;
    s.thieves = []; s.bags = []; s.boats = [];
    P.cargo = { kind: 'bag', fill: 0, n: 0 };
    this.wave(s);
  },
  wave(s) {
    const w = s.waves[++s.w], [x, y, z] = w.at;
    const loop = Array.from({ length: 8 }, (_, i) => [x + Math.sin(i * TAU / 8) * w.rx, y + (i % 2 ? 18 : -18), z - Math.cos(i * TAU / 8) * w.rz]);
    const track = makeTrack(w.back ? loop.reverse() : loop, true);
    // the wave begins on the far side of its round, where the player sees it cross
    for (let i = 0; i < w.n; i++) {
      const d = track.len * (i / w.n), q = track.at(d);
      s.thieves.push(Targets.add('thief', q.x, q.y, q.z, { bag: true, track, d, v: w.v, offS: 0, offU: 0, side: 1, up: 0, calm: 1, chased: 0, dodging: 0, roll: 0 }));
    }
    if (w.say) Mission.say(w.say);
  },
  update(s, dt, step) {
    for (const t of s.thieves) if (t.dead && t.bag) {
      t.bag = false;
      const b = { kind: 'bag', x: t.x, y: t.y, z: t.z, r: BAG_R * (1 + BAG_EASY * G.D.assist), state: 'fall', t: 0, vx: t.vx * 0.4, vz: t.vz * 0.4 };
      s.bags.push(b);
      props.push(b);
      GameEvents.emit('bagFall', { x: b.x, y: b.y, z: b.z, n: s.n, of: s.of });
      if (s.bags.length === 1) GameEvents.emit('hint', { text: 'Fly through the falling bag!', teach: 'bag' });
    }
    for (let i = s.bags.length - 1; i >= 0; i--) this.bag(s, s.bags[i], i, dt, step);
    for (const b of s.boats) this.boat(s, b, dt);
    if (s.n >= s.of) return true;
    if (s.w + 1 < s.waves.length && !s.bags.length && s.thieves.every((t) => t.dead)) this.wave(s);
  },
  bag(s, b, i, dt, step) {
    b.t += dt;
    if (b.state === 'fall') {
      b.vx *= 1 - ease(0.6, dt); b.vz *= 1 - ease(0.6, dt);
      b.x += (b.vx + Math.sin(b.t * 1.7) * 5) * dt; b.z += b.vz * dt;
      b.y -= Math.min(BAG_FALL, 3 + b.t * 6) * dt;
      const g = Terrain.ground(b.x, b.z);
      if (b.y <= g + 1) {
        b.y = g + 1;
        b.state = 'sea';
        G.stats.lost++;
        GameEvents.emit('bagLost', { x: b.x, y: b.y, z: b.z, n: s.n, of: s.of });
        const a = rand(0, TAU), boat = { kind: 'boat', x: b.x + Math.sin(a) * BOAT_FROM, y: 0, z: b.z + Math.cos(a) * BOAT_FROM, r: 8, heading: 0, state: 'sail', bag: b };
        s.boats.push(boat);
        props.push(boat);
        if (step.lost) Mission.say([step.lost[(G.stats.lost - 1) % step.lost.length]]);
      }
    } else if (b.state === 'lift') b.y = Math.min(BAG_LIFT_Y, b.y + 14 * dt) + Math.sin(b.t) * 0.02;
    if (P.state === 'fly' && dist3(b, P) < b.r + 4) {
      s.bags.splice(i, 1);
      props.splice(props.indexOf(b), 1);
      s.n++;
      P.cargo.n = s.n;
      P.cargo.fill = s.n / s.of;
      const points = b.state === 'fall' ? BAG_POINTS : BAG_POINTS / 2;
      G.score += points;
      if (b.state === 'fall') G.stats.caught++;
      P.boost = Math.min(1, P.boost + BOOST_POP * 3);
      GameEvents.emit('bagCatch', { x: b.x, y: b.y, z: b.z, n: s.n, of: s.of, points });
      Mission.checkpoint();
      Mission.note(s.n);
    }
  },
  boat(s, b, dt) {
    if (b.state !== 'sail') return;
    const g = b.bag, d = Math.hypot(g.x - b.x, g.z - b.z);
    b.heading = headingTo(b.x, b.z, g.x, g.z);
    if (d < 14 || !s.bags.includes(g)) { b.state = 'idle'; if (s.bags.includes(g)) g.state = 'lift'; return; }
    b.x += Math.sin(b.heading) * BOAT_V * dt; b.z -= Math.cos(b.heading) * BOAT_V * dt;
  },
  // first a bag that falls, then the nearest thief, then what the boat holds up
  nav(s) {
    const near = (l) => l.reduce((a, b) => (!a || dist3(b, P) < dist3(a, P) ? b : a), null);
    const bag = near(s.bags.filter((b) => b.state === 'fall')) || near(s.bags.filter((b) => b.state === 'lift'));
    const t = near(s.thieves.filter((x) => !x.dead));
    const o = bag || t || s.bags[0];
    return o && { x: o.x, y: o.y, z: o.z, kind: o === t ? 'thief' : 'bag', target: o === t ? t : null, prop: o === t ? null : o };
  },
  progress(s) { return { text: s.bags.length ? 'Catch the bag! {n} of {of}' : 'Mail bags: {n} of {of}', n: s.n, of: s.of }; },
  clear(s) { for (const b of s.boats.concat(s.bags)) { const k = props.indexOf(b); if (k >= 0) props.splice(k, 1); } P.cargo = null; }
};
