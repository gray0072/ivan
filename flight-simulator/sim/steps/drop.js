'use strict';

// Step `drop`: let parcels fall into the circles on the ground, as many tries as needed.
// marks: [{ at: [x, z], r }] or { path: [[x, z], …], v, r }: a ferry on the water with the circle on its deck.
Steps.drop = {
  start(s, step) {
    s.n = 0;
    s.wait = 0;
    s.marks = step.marks.map((m, i) => {
      const [x, z] = m.at || m.path[0];
      const p = { kind: 'mark', x, y: Terrain.ground(x, z), z, r: m.r * (1 + DROP_EASY * G.D.assist), heading: 0, state: i ? 'later' : 'next', hit: null, on: m.path ? 'boat' : 'land' };
      if (m.path) { p.track = makeTrack(m.path.map(([a, b]) => [a, 0, b]), true); p.v = m.v; p.d = 0; }
      props.push(p);
      return p;
    });
    G.dropKind = 'parcel';
    P.cargo = { kind: 'parcel', fill: 1, n: s.marks.length };
  },
  update(s, dt, step) {
    s.wait -= dt;
    for (const m of s.marks) if (m.track) {
      m.d += m.v * dt;
      const q = m.track.at(m.d);
      m.x = q.x; m.z = q.z; m.heading = q.heading; m.y = DECK_Y;
    }
    if (CTRL.action && s.wait <= 0 && P.state === 'fly') {
      s.wait = DROP_EVERY;
      const d = Drops.release('parcel');
      G.stats.drops++;
      GameEvents.emit('drop', { x: d.x, y: d.y, z: d.z, kind: 'parcel' });
    }
    for (const d of drops) if (d.landed && !d.used) {
      d.used = true;
      this.land(s, d, step);
    }
    return s.n >= s.marks.length;
  },
  land(s, d, step) {
    let m = null, off = Infinity;
    for (const x of s.marks) { const k = Math.hypot(x.x - d.x, x.z - d.z); if (x.state !== 'done' && k < off) { off = k; m = x; } }
    if (!m || off > m.r) {
      G.stats.misses++;
      GameEvents.emit('dropMiss', { x: d.x, y: d.y, z: d.z, kind: d.kind });
      if (step.miss) Mission.say([step.miss[(G.stats.misses - 1) % step.miss.length]], true);
      return;
    }
    const bull = off < m.r * DROP_BULL, points = bull ? DROP_POINTS.bull : DROP_POINTS.good;
    m.state = 'done';
    m.hit = bull ? 'bull' : 'good';
    if (bull) G.stats.bulls++;
    G.score += points;
    s.n++;
    P.cargo.n = s.marks.length - s.n;
    const next = s.marks.find((x) => x.state !== 'done');
    if (next) next.state = 'next';
    GameEvents.emit('dropHit', { x: d.x, y: d.y, z: d.z, kind: d.kind, grade: m.hit, points });
    Mission.checkpoint();
    Mission.note(s.n);
  },
  nav(s) {
    const m = s.marks.find((x) => x.state === 'next');
    return m && { x: m.x, y: m.y, z: m.z, kind: 'mark', low: true, r: m.r, aim: { x: m.x, y: m.y + DROP_FLY_Y, z: m.z } };
  },
  progress(s) { return { text: 'Parcels: {n} of {of}', n: s.n, of: s.marks.length, action: 'drop' }; },
  clear(s) { for (const m of s.marks) props.splice(props.indexOf(m), 1); G.dropKind = null; P.cargo = null; }
};
