'use strict';

// Step `race`: through the rings (points: [[x, y, z, 'boost'?], …]) faster than the red plane. Blue rings refill the boost; a ring
// flown past costs boost, not the race. Behind the red plane, in its wake, the boost refills faster. The red one keeps near the
// player (RACE_*), but not on the last stretch. A lost race starts again by itself after a moment (G.stats.tries, a little slower rival).
Steps.race = {
  start(s, step) {
    s.track = makeTrack(step.points.map((p) => p.slice(0, 3)));
    s.p0 = { x: P.x, y: P.y, z: P.z, heading: P.heading };
    s.rings = [];
    s.rival = { kind: 'rival', x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, speed: V_CRUISE, boosting: false, state: 'wait' };
    props.push(s.rival);
    this.line(s, step);
  },
  // everybody back to the start
  line(s, step) {
    for (const r of s.rings) this.drop(r);
    const last = step.points.length - 1;
    s.rings = step.points.map(([x, y, z, boost], i) => {
      const q = s.track.at(s.track.marks[i]);
      return { kind: 'ring', x, y, z, r: step.r || RACE_RING_R, heading: q.heading, d: s.track.marks[i], boost: !!boost, finish: i === last, state: i ? 'later' : 'next' };
    });
    G.stats.tries++;
    s.i = s.first || 0;
    s.rings.forEach((r, i) => { if (i < s.i) r.state = 'done'; });
    s.phase = 'count';
    s.t = RACE_COUNT_S + 0.01;
    s.dP = s.track.near(P.x, P.z, s.i ? s.track.marks[s.i] - RACE_RUN : 0).d;
    s.dR = s.dP + RACE_LEAD;
    s.vR = V_CRUISE;
    s.px = P.x; s.py = P.y; s.pz = P.z;
    s.place = 0;
    this.show(s);
    this.fly(s, 0);
  },
  drop(r) { const k = props.indexOf(r); if (k >= 0) props.splice(k, 1); },
  // only the next few rings are in the air: the course crosses itself
  show(s) {
    s.rings.forEach((r, i) => {
      if (i >= s.i && i < s.i + RACE_SHOW) { if (!props.includes(r)) props.push(r); }
      else if (i < s.i - 2) this.drop(r);
    });
    if (s.rings[s.i]) s.rings[s.i].state = 'next';
  },
  // the red plane at s.dR, beside the middle of the course
  fly(s, dt) {
    const q = s.track.at(s.dR), a = s.track.at(s.dR + 60), r = s.rival, turn = angDiff(a.heading, q.heading);
    const side = RACE_SIDE * Math.sin(s.dR / 340 + 2);
    r.x = q.x + Math.cos(q.heading) * side; r.z = q.z + Math.sin(q.heading) * side; r.y = q.y + 5 + 4 * Math.sin(s.dR / 170);
    r.heading = q.heading; r.pitch = q.pitch;
    r.roll += (clamp(turn * 1.6, -1.2, 1.2) - r.roll) * (dt ? ease(3, dt) : 1);
    r.speed = s.vR;
  },
  update(s, dt, step) {
    s.t -= dt;
    P.wake = false;
    if (s.phase === 'count') {
      const n = Math.ceil(s.t);
      if (n !== s.n && n > 0 && n <= 3) GameEvents.emit('raceCount', { n });
      s.n = n;
      // side by side to the line, whatever the player does
      s.dP = s.track.near(P.x, P.z, s.dP).d;
      s.vR = clamp(P.speed + (s.dP + RACE_LEAD - s.dR), 40, V_BOOST);
      s.dR += s.vR * dt;
      if (s.t <= 0) { s.phase = 'race'; s.rival.state = 'race'; GameEvents.emit('raceGo', {}); }
    } else if (s.phase === 'race') {
      const was = s.dP;
      s.dP = clamp(s.track.near(P.x, P.z, s.dP).d, was - 100, was + V_BOOST * 3 * dt + 12);
      const gap = s.dR - s.dP, kind = RACE_KIND[G.difficulty] * Math.min(G.stats.tries - 1, RACE_KIND_MAX[G.difficulty]), base = (RACE_V[G.difficulty] - kind) * (1 + ((P.engine || 1) - 1) * 0.5);
      const left = s.track.len - s.dR;
      let v = base - clamp(gap / RACE_BAND, -1, 1) * (gap > 0 ? RACE_RUBBER.ahead + Math.min(kind, 15) : RACE_RUBBER.behind);
      if (left < RACE_FREE) v = base;
      s.vR += (v - s.vR) * ease(1.5, dt);
      s.rival.boosting = s.vR > base + 3;
      s.dR += s.vR * dt;
      // the wake
      const rv = s.rival, off = Math.hypot(rv.x - P.x, rv.y - P.y, rv.z - P.z);
      if (gap > 15 && off < RACE_WAKE && Math.abs(angDiff(headingTo(P.x, P.z, rv.x, rv.z), P.heading)) < 0.35) { P.wake = true; P.boost = Math.min(1, P.boost + RACE_WAKE_FILL * dt); }
      const place = gap > 0 ? 2 : 1;
      if (place !== s.place && Math.abs(gap) > 12) { s.place = place; GameEvents.emit('racePlace', { place }); if (s.dP > 900) this.tease(s, step, place); }
      const r = this.rings(s, step);
      if (r) return true;
      if (s.phase === 'race' && s.dR >= s.track.len) this.lose(s, step);
    } else if (s.t <= 0) {
      // whoever had flown the first half starts from the middle of the course
      const q = s.first ? s.track.at(s.track.marks[s.first] - RACE_RUN) : s.p0;
      Plane.reset({ x: q.x, y: q.y, z: q.z, heading: q.heading, invuln: INVULN_S });
      Mission.checkpoint();
      P.boost = 1;
      P.hp = P.hpMax;
      GameEvents.emit('respawn', { x: P.x, y: P.y, z: P.z });
      s.rival.state = 'wait';
      this.line(s, step);
      return;
    } else s.dR += s.vR * dt;
    this.fly(s, dt);
  },
  rings(s, step) {
    const g = s.rings[s.i], through = ringPassed(s, g);
    if (!through && s.dP < g.d + RACE_PAST) return false;
    g.state = through ? 'done' : 'missed';
    s.i++;
    if (through) {
      ringBonus(g, through.center, s.i, s.rings.length);
    } else {
      G.stats.missed++;
      P.boost = Math.max(0, P.boost - RACE_MISS_BOOST);
      GameEvents.emit('ringMiss', { x: g.x, y: g.y, z: g.z });
    }
    if (g.finish) {
      s.rival.state = 'lost';
      G.stats.lead = Math.round(s.track.len - s.dR);
      GameEvents.emit('raceEnd', { won: true });
      return true;
    }
    Mission.checkpoint();
    if (G.stats.tries === 1) Mission.note(s.i);
    this.show(s);
    return false;
  },
  tease(s, step, place) {
    const l = place === 1 ? step.ahead : step.behind;
    if (!l || G.time < (s.quiet || 0)) return;
    s.quiet = G.time + 14;
    s.k = (s.k || 0) + 1;
    Mission.say([l[(s.k >> 1) % l.length]], true);
  },
  lose(s, step) {
    const middle = Math.floor(s.rings.length / 2);
    if (RACE_AGAIN[G.difficulty] < 1 && s.i >= s.rings.length * RACE_AGAIN[G.difficulty]) s.first = middle;
    s.phase = 'lost';
    s.t = RACE_LOST_S;
    s.rival.state = 'won';
    GameEvents.emit('raceEnd', { won: false });
    if (step.lost) Mission.say(step.lost[(G.stats.tries - 1) % step.lost.length], true);
  },
  // after a crash the red one is not far ahead
  respawn(s) { s.dP = s.track.near(P.x, P.z, s.dP).d; s.dR = Math.min(s.dR, s.dP + RACE_BAND / 2); s.px = P.x; s.py = P.y; s.pz = P.z; },
  nav(s) { return s.rings[s.i]; },
  progress(s) {
    const p = { text: s.place === 1 ? 'You are first!' : 'The red plane is ahead', n: s.i, of: s.rings.length, place: s.place || 2, gap: Math.round(s.dR - s.dP), rival: clamp(s.dR / s.track.len, 0, 1), me: clamp(s.dP / s.track.len, 0, 1) };
    if (s.phase === 'count') { p.text = 'Get ready!'; p.count = Math.max(1, Math.ceil(s.t)); }
    if (s.phase === 'lost') p.text = 'Once more!';
    return p;
  },
  clear(s) { for (const r of s.rings) this.drop(r); this.drop(s.rival); P.wake = false; }
};
