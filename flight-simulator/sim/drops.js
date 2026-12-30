'use strict';

// ============================================================
// Aeropilot — what the plane lets go: a parcel, the blobs of a
// water pour, a raft (DROP_KINDS). They leave with the plane's
// speed and fall. A step reads d.landed && !d.used in the frame
// of the touch-down. Fields: spec/code.md, "Props".
// ============================================================

const Drops = {
  // one kind let go now; o: extra speed or place, e.g. { vx: 3 }
  release(kind, o) {
    const f = Plane.forward();
    const d = Object.assign({ id: nextId++, kind, x: P.x, y: P.y - PLANE_CLEAR, z: P.z, heading: P.heading, t: 0, landed: false,
      vx: f.x * P.speed, vy: f.y * P.speed, vz: f.z * P.speed }, o);
    drops.push(d);
    return d;
  },

  fall(d, k, dt) {
    const e = ease(k.drag, dt);
    d.vx -= d.vx * e; d.vz -= d.vz * e;
    d.vy = Math.max(-DROP_V_MAX, d.vy - DROP_G * dt);
    d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
    const g = Terrain.ground(d.x, d.z);
    if (d.y > g) return false;
    d.y = g;
    return true;
  },

  update(dt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i], k = DROP_KINDS[d.kind] || DROP_KINDS.parcel;
      d.t += dt;
      if (d.landed) { if (d.t > k.stay) drops.splice(i, 1); continue; }
      if (!this.fall(d, k, dt)) continue;
      d.landed = true;
      d.t = 0;
      d.vx = d.vy = d.vz = 0;
      GameEvents.emit('dropLand', { x: d.x, y: d.y, z: d.z, kind: d.kind, water: Terrain.isWater(d.x, d.z) });
    }
  },

  // would a drop that lands at a (from aim) hit this prop? A ferry goes on meanwhile. share: of the circle
  hits(o, a, share) {
    if (!(o.kind === 'mark' ? o.state === 'next' : o.kind === 'fire' && o.state === 'burn')) return false;
    const q = o.track ? o.track.at(o.d + o.v * a.t) : o;
    return Math.hypot(q.x - a.x, q.z - a.z) < o.r * (share || 1);
  },

  // where one let go now would land; the kind is the step's (G.dropKind), null: nothing to drop now
  aim(kind) {
    kind = kind || G.dropKind;
    if (!kind || P.state !== 'fly') return null;
    const f = Plane.forward(), k = DROP_KINDS[kind] || DROP_KINDS.parcel;
    const d = { x: P.x, y: P.y - PLANE_CLEAR, z: P.z, vx: f.x * P.speed, vy: f.y * P.speed, vz: f.z * P.speed };
    let t = 0;
    while (t < DROP_AIM_S) { t += DROP_AIM_DT; if (this.fall(d, k, DROP_AIM_DT)) break; }
    return { x: d.x, y: d.y, z: d.z, t };
  }
};
