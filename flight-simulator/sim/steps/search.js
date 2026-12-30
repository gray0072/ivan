'use strict';

// Step `search`: find boats in the fog by the strength of their signal and drop a raft beside each.
// boats: [{ x, z, look, key, round: [radius, speed] }]; round: it sails in circles; key: the lines told when it is found (`found:<key>`) and saved (`saved:<key>`).
// The signal is stronger near the boat and with the nose towards it; from time to time a boat sends up a flare.
// The rafts fall by sim/drops.js. stats: `cleanDrops` — boats saved with the first raft.
Steps.search = {
  start(s, step) {
    s.boats = step.boats.map((o) => addProp('boat', o.x, 0, o.z, { r: 14, heading: rand(0, TAU), state: 'lost', look: o.look, key: o.key, round: o.round, tries: 0, flareT: 2 }));
    s.flares = [];
    s.rafts = [];
    s.near = SEARCH.near * (1 + 0.4 * G.D.assist);
    G.dropKind = 'raft';
    P.cargo = { kind: 'raft', fill: 1, n: s.boats.length };
    this.listen(s);
  },

  // the nearest boat's signal and the bearing the needle shows
  listen(s) {
    let b = null, d = Infinity;
    for (const x of s.boats) {
      const l = Math.hypot(x.x - P.x, x.z - P.z);
      if (x.state !== 'saved' && l < d) { b = x; d = l; }
    }
    s.cur = b; s.dist = d; s.signal = 0; s.bearing = null;
    if (!b) return;
    const bear = angDiff(headingTo(P.x, P.z, b.x, b.z), P.heading);
    s.signal = clamp(1 - d / SEARCH.hear, 0.05, 1) * (1 - SEARCH.ear * (1 - Math.cos(bear)) / 2);
    if (G.D.assist > 0 || s.signal > SEARCH.blind) s.bearing = bear + SEARCH.wobble * (1 - G.D.assist) * (1 - s.signal) * Math.sin(G.time * SEARCH.wobbleV) * Math.sin(G.time * SEARCH.wobbleV * 0.37);
  },

  update(s, dt, step) {
    for (let i = s.flares.length - 1; i >= 0; i--) {
      const f = s.flares[i];
      f.t += dt / SEARCH.flareS;
      f.y = SEARCH.flareTop * smooth(f.t * 1.6);
      if (f.t >= 1) { dropProp(f); s.flares.splice(i, 1); }
    }
    for (const x of s.boats) if (x.round && x.state !== 'saved') {
      const [r, v] = x.round;
      x.heading += v / r * dt;
      x.x += Math.sin(x.heading) * v * dt;
      x.z -= Math.cos(x.heading) * v * dt;
    }
    this.listen(s);
    const b = s.cur;
    if (!b) return true;
    if (P.state !== 'fly') return;
    if (b.state === 'lost') {
      b.flareT -= dt;
      if (s.dist < SEARCH.flareR && b.flareT <= 0) {
        b.flareT = SEARCH.flareEvery;
        s.flares.push(addProp('flare', b.x, 0, b.z, { t: 0 }));
        GameEvents.emit('flare', { x: b.x, y: 0, z: b.z });
        tell(s, step, 'flare');
      }
      if (s.dist < SEARCH.foundR) {
        b.state = 'found';
        Mission.checkpoint();
        GameEvents.emit('boatFound', { x: b.x, y: 0, z: b.z, n: this.saved(s), of: s.boats.length });
        tell(s, step, 'found:' + b.key);
      }
    }
    if (CTRL.action) Drops.release('raft');
    for (const r of drops) {
      if (r.kind !== 'raft' || !r.landed || r.used) continue;
      r.used = true;
      const near = s.boats.find((x) => x.state !== 'saved' && Math.hypot(x.x - r.x, x.z - r.z) < s.near);
      if (near) this.save(s, step, near, r);
      else {
        b.tries++;
        GameEvents.emit('dropMiss', { x: r.x, y: r.y, z: r.z, kind: 'raft' });
        tell(s, step, 'miss');
      }
    }
  },

  save(s, step, b, r) {
    b.state = 'saved';
    if (!b.tries) G.stats.cleanDrops++;
    G.score += SEARCH.points;
    s.rafts.push(addProp('raft', r.x, 0, r.z, { heading: rand(0, TAU), state: 'float' }));
    P.cargo.n--;
    Mission.checkpoint();
    const n = this.saved(s);
    GameEvents.emit('dropHit', { x: r.x, y: 0, z: r.z, kind: 'raft', grade: b.tries ? 'good' : 'bull', points: SEARCH.points });
    GameEvents.emit('boatSaved', { x: b.x, y: 0, z: b.z, n, of: s.boats.length });
    tell(s, step, 'saved:' + b.key);
  },

  saved(s) { return s.boats.filter((b) => b.state === 'saved').length; },
  // the marker shows a boat only when it can be seen
  nav(s) { const b = s.cur; return b && b.state === 'found' ? { x: b.x, y: SEARCH.dropAlt, z: b.z, r: s.near, kind: 'boat' } : null; },
  progress(s) {
    const found = s.cur && s.cur.state === 'found';
    return { text: found ? 'Drop a raft beside the boat' : 'Boats: {n} of {of}', n: this.saved(s), of: s.boats.length,
      signal: s.signal, bearing: s.bearing, action: found ? 'Drop' : null };
  },
  clear(s) {
    for (const p of [...s.boats, ...s.flares, ...s.rafts]) dropProp(p);
    P.cargo = null;
    G.dropKind = null;
  }
};
