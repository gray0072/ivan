'use strict';

// Step `drop`: let parcels fall into the circles on the ground, as many tries as needed.
// marks: [{ at: [x, z], r }] or { path: [[x, z], …], v, r }: a ferry on the water with the circle on its deck.
Steps.drop = {
  start(s, step) {
    s.n = 0;
    s.wait = 0;
    s.marks = step.marks.map((m, i) => {
      const [x, z] = m.at || m.path[0];
      const r = m.r * (1 + DROP_EASY * G.D.assist);
      const p = { kind: 'mark', x, y: Terrain.ground(x, z), z, r, r0: r, missed: 0, t: 0, heading: 0, state: i ? 'later' : 'next', hit: null, on: m.path ? 'boat' : 'land' };
      if (m.path) { p.track = makeTrack(m.path.map(([a, b]) => [a, 0, b]), true); p.v = m.v; p.d = 0; }
      props.push(p);
      return p;
    });
    G.dropKind = 'parcel';
    P.cargo = { kind: 'parcel', fill: 1, n: s.marks.length };
  },
  update(s, dt, step) {
    s.wait -= dt;
    const now = s.marks.find((x) => x.state === 'next');
    if (now && P.state === 'fly' && (now.t += dt) > DROP_LONG_S) this.easier(s, now);
    for (const m of s.marks) if (m.track) {
      m.d += m.v * dt;
      const q = m.track.at(m.d);
      m.x = q.x; m.z = q.z; m.heading = q.heading; m.y = DECK_Y;
    }
    if ((CTRL.action || this.helped(s)) && s.wait <= 0 && P.state === 'fly') {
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
  // a miss, or a long time: the circle grows; true: Bolt has just taken the lever
  easier(s, m) {
    m.t = 0;
    m.r = Math.min(m.r0 * DROP_MERCY_MAX, m.r * (1 + DROP_MERCY * G.D.assist));
    if (++m.missed < DROP_HELP[G.difficulty] || s.bolt) return false;
    Mission.say([['bolt', 'Let me pull the lever, pilot! Just fly over the circle, I drop it in time.']]);
    return s.bolt = true;
  },
  // after many misses at one circle Bolt pulls the lever: it is enough to fly over it. At the next ones after one own try
  helped(s) {
    const m = s.marks.find((x) => x.state === 'next');
    if (!m || m.missed < (s.bolt ? 1 : DROP_HELP[G.difficulty]) || drops.some((d) => !d.landed)) return false;
    const a = Drops.aim();
    return !!a && Drops.hits(m, a, DROP_HELP_IN);
  },
  land(s, d, step) {
    let m = null, off = Infinity;
    for (const x of s.marks) { const k = Math.hypot(x.x - d.x, x.z - d.z); if (x.state !== 'done' && k < off) { off = k; m = x; } }
    if (!m || off > m.r) {
      G.stats.misses++;
      GameEvents.emit('dropMiss', { x: d.x, y: d.y, z: d.z, kind: d.kind });
      if (!this.easier(s, s.marks.find((x) => x.state === 'next')) && step.miss) Mission.say([step.miss[(G.stats.misses - 1) % step.miss.length]], true);
      return;
    }
    const bull = off < m.r0 * DROP_BULL, points = bull ? DROP_POINTS.bull : DROP_POINTS.good;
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
