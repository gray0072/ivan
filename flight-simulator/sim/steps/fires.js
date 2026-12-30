'use strict';

// Step `fires`: skim the water to fill the tank, pour it on the fires. fires: [[x, z, size 0–1], …]; scoop: [[x, z, r], …] the buoys
// (any water works); max: new fires at most. A fire grows; a full-grown one lights another beside it (G.stats.spread) while there is room. After FIRE_RAIN_S it rains (rain: the radio lines) and the fires shrink: no one is stuck here.
Steps.fires = {
  start(s, step) {
    s.n = 0;
    s.fires = [];
    s.pour = 0; s.pourT = 0;
    for (const [x, z, size] of step.fires) this.light(s, x, z, size);
    s.scoops = step.scoop.map(([x, z, r]) => { const p = { kind: 'scoop', x, y: 0, z, r }; props.push(p); return p; });
    G.dropKind = 'water';
    P.cargo = { kind: 'water', fill: 0, n: 0 };
    s.fetch = true;
    s.t = 0;
  },
  light(s, x, z, size) {
    const f = { kind: 'fire', x, y: Terrain.ground(x, z), z, size, r: 0, state: 'burn', full: 0, fresh: 1 };
    this.size(f);
    s.fires.push(f);
    props.push(f);
    return f;
  },
  size(f) { f.r = (FIRE_R0 + FIRE_R1 * f.size) * (1 + FIRE_EASY * G.D.assist); },
  burning(s) { return s.fires.filter((f) => f.state === 'burn'); },

  update(s, dt, step) {
    this.skim(s, dt);
    // one press pours a third of the tank as a row of blobs
    if (CTRL.action && s.pour <= 0 && P.state === 'fly') {
      if (P.cargo.fill > 0.05) { s.pour = POUR_BLOBS; s.pourT = 0; P.cargo.fill = Math.max(0, P.cargo.fill - POUR_SHARE); if (P.cargo.fill < 0.02) P.cargo.fill = 0; G.stats.pours++; GameEvents.emit('drop', { x: P.x, y: P.y, z: P.z, kind: 'water' }); }
      else GameEvents.emit('hint', { text: 'The tank is empty: skim the water', teach: 'scoop' });
    }
    if (s.pour > 0 && (s.pourT -= dt) <= 0) { s.pourT = POUR_EVERY; s.pour--; Drops.release('water', { vy: Plane.forward().y * P.speed - 6 }); }
    for (const d of drops) if (d.landed && !d.used) {
      d.used = true;
      s.fell = s.fell || { hit: false, out: false };
      for (const f of s.fires) if (f.state === 'burn' && Math.hypot(f.x - d.x, f.z - d.z) < f.r) { s.fell.hit = true; this.wet(s, f); if (f.state === 'out') s.fell.out = true; }
    }
    // the whole pour is down: a word about it (a fire that went out has its own)
    if (s.fell && s.pour <= 0 && !drops.some((d) => d.kind === 'water' && !d.landed)) {
      if (!s.fell.out) GameEvents.emit(s.fell.hit ? 'fireWet' : 'pourMiss', { x: P.x, y: P.y, z: P.z });
      s.fell = null;
    }
    const rain = (s.t += dt) > FIRE_RAIN_S[G.difficulty];
    if (rain && !s.rain) { s.rain = true; Mission.say(step.rain); }
    for (const f of s.fires) {
      if (f.fresh > 0) f.fresh = Math.max(0, f.fresh - dt / 2);
      if (f.state !== 'burn') { f.size = Math.max(0, f.size - dt * 0.5); continue; }
      if (rain && (f.size -= FIRE_RAIN * dt) <= 0) { this.out(s, f); continue; }
      if (!rain) f.size = Math.min(1, f.size + FIRE_GROW * G.D.fire * dt);
      this.size(f);
      if (!rain && f.size >= 1 && (f.full += dt * G.D.fire) > FIRE_SPREAD_S) { f.full = 0; this.spread(s, f, step); }
    }
    return !this.burning(s).length && s.pour <= 0;
  },
  // low over the water the tank fills by itself
  skim(s, dt) {
    const c = P.cargo, low = P.state === 'fly' && P.y < SCOOP_Y && Terrain.isWater(P.x, P.z);
    P.skim = low && c.fill < 1 ? 1 : 0;
    if (!P.skim) return;
    if (!s.wet) { s.wet = 0; GameEvents.emit('scoop', { x: P.x, y: 0, z: P.z, kind: 'water' }); }
    s.wet += dt;
    c.fill = Math.min(1, c.fill + SCOOP_RATE * dt);
    if (c.fill >= 1) {
      s.wet = 0;
      G.stats.scoops++;
      GameEvents.emit('scoopFull', { x: P.x, y: 0, z: P.z, kind: 'water' });
      if (G.stats.scoops === 1) GameEvents.emit('hint', { text: 'The tank is full. Pour when the mark is on the fire', teach: 'pour' });
      Mission.checkpoint();
    }
  },
  wet(s, f, d) {
    f.size -= WATER_POWER;
    if (f.size > 0) return;
    G.score += FIRE_POINTS;
    GameEvents.emit('dropHit', { x: f.x, y: f.y, z: f.z, kind: 'water', grade: 'good', points: FIRE_POINTS });
    this.out(s, f);
  },
  out(s, f) {
    f.size = 0.4;                    // the smoke that stays for a moment
    f.state = 'out';
    s.n++;
    GameEvents.emit('fireOut', { x: f.x, y: f.y, z: f.z, left: this.burning(s).length });
    Mission.note(s.n);
  },
  spread(s, f, step) {
    if (G.stats.spread >= step.max) return;
    for (let k = 0; k < 8; k++) {
      const a = rand(0, TAU), x = f.x + Math.sin(a) * FIRE_STEP, z = f.z + Math.cos(a) * FIRE_STEP;
      if (Terrain.height(x, z) < 4 || Terrain.runwayAt(x, z) || s.fires.some((g) => g.state === 'burn' && Math.hypot(g.x - x, g.z - z) < FIRE_STEP * 0.7)) continue;
      const g = this.light(s, x, z, 0.15);
      G.stats.spread++;
      GameEvents.emit('fireNew', { x: g.x, y: g.y, z: g.z });
      if (step.spread && G.stats.spread === 1) Mission.say(step.spread);
      return;
    }
  },
  nav(s) {
    const c = P.cargo;
    if (c.fill < 0.05) s.fetch = true;
    else if (c.fill >= 1 || (!P.skim && c.fill > POUR_SHARE * 0.9 && P.y > SCOOP_Y * 2)) s.fetch = false;
    let best = null, bd = Infinity;
    // the nearest without a sharp turn: the marker stays on one until it is passed; of the fires the big ones first
    if (s.fetch) {
      const cost = (f) => { const d = Math.hypot(f.x - P.x, f.z - P.z), a = Math.abs(angDiff(headingTo(P.x, P.z, f.x, f.z), P.heading)); return d + (a > 0.6 ? 500 * a * clamp(1.6 - d / 900, 0.3, 1) : 0) - (f === s.goal ? 250 : 0); };
      for (const f of s.scoops) { const d = cost(f); if (d < bd) { bd = d; best = f; } }
      s.goal = best;
    } else for (const f of this.burning(s)) { const d = Math.hypot(f.x - P.x, f.z - P.z) - f.size * 500; if (d < bd) { bd = d; best = f; } }
    if (!best) return null;
    if (s.fetch) return { x: best.x, y: 0, z: best.z, kind: 'scoop', low: true, r: best.r, aim: { x: best.x, y: SKIM_Y, z: best.z } };
    return { x: best.x, y: best.y, z: best.z, kind: 'fire', low: true, r: best.r, aim: { x: best.x, y: best.y + DROP_FLY_Y, z: best.z } };
  },
  progress(s) { return { text: s.fetch ? 'Fill the tank: skim the water' : 'Fires: {n} left', n: this.burning(s).length, of: 0, action: 'pour', fill: P.cargo ? P.cargo.fill : 0 }; },
  clear(s) { for (const f of s.fires.concat(s.scoops)) props.splice(props.indexOf(f), 1); G.dropKind = null; P.cargo = null; P.skim = 0; }
};
