// The camera: the machine stands left of the middle, the view opens with the speed and in long jumps, the landing is always seen.
// A fast machine still sees 1.5 s of road ahead (tools/camera-check.js measures both).
// Calm springs, no shaking: only a small nod when the machine lands hard. It never turns: in a loop it stands still before the whole circle, on a ceiling it only looks a little lower. State in metres; k = CSS px per metre. Used by render/render.js.

const Camera = (() => {
  const S = { x: 0, y: 0, k: 50, off: 0, zoom: 1, vy: 0, nod: 0, nodV: 0, lastX: null, base: 50, air: 0, hold: 0, flip: 0, acc: 0, lastV: 0, road: null, loops: [], low: 0, floor: 0 };

  // px per metre of the calm view: the machine is about a sixth of a phone's width
  function base(w, h) { return w > h ? Math.max(30, Math.min(w / 16.6, h / 6.6, 84)) : Math.max(30, Math.min(w / 10.2, h / 12)); }

  const AHEAD = 1.6, LEAST = 0.365;           // s of road in front of the machine; the widest view against the calm one
  const ease = (dt, s) => 1 - Math.exp(-dt / s);
  // c: { x, y, vx, vy, grounded, airTime } of the machine; v: { w, h, top, bottom } the picture and what the HUD covers, v.floor: a height that has to stay in the picture (the lava that rises), or null
  function update(c, track, v, dt, calm) {
    const k0 = base(v.w, v.h), portrait = v.h > v.w, height = (x) => Track.heightAt(track, x); if (goal && glide(dt, k0)) return S;
    if (S.lastX === null || Math.abs(c.x - S.lastX) > 12) { S.lastX = null; }
    // a loop near: hold = how much the camera belongs to the circle and not to the machine
    if (S.road !== track || S.chains !== track.chains.length) { S.road = track; S.chains = track.chains.length; S.loops = track.chains.filter((q) => q.gate && !q.gate.side).map((q) => q.gate); }
    const early = 5 + 0.6 * Math.abs(c.vx), out = (q) => (c.vx < 0 ? q.x - c.x : c.x - q.x) > q.r + 0.3;                    // out of the circle: the road ahead counts again at once
    const ring = S.loops.find((q) => Math.abs(c.x - q.x) < q.r + early && !(c.grounded && out(q))), want0 = ring ? Utils.smooth((ring.r + early - Math.abs(c.x - ring.x)) / 4) : 0; S.hold += (want0 - S.hold) * (S.lastX === null ? 1 : ease(dt, ring ? 0.3 : 0.2)); if (ring) S.ring = ring;
    const vx = S.hold > 0.25 ? Math.max(5, Math.abs(c.vx)) : c.vx; S.flip += ((c.grounded && Math.cos(c.a || 0) < -0.4 ? 1 : 0) - S.flip) * ease(dt, 0.5);
    if (S.lastX === null) { S.acc = 0; S.lastV = c.vx; } S.acc += ((c.grounded && dt > 0 ? Math.max(0, Math.min(12, (c.vx - S.lastV) / dt)) : 0) - S.acc) * ease(dt, 0.12); S.lastV = c.vx;     // a machine that is getting faster: the view opens for the speed of the next moment
    const g = height(c.x), over = c.y - g, sp = Math.max(0, vx + (S.hold > 0.25 ? 0 : S.acc * 0.25));
    // where a jump ends
    let land = null;
    if (!c.grounded && c.airTime > 0.12 && S.hold < 0.25) for (let t = 0.1; t < 3 / (track.gravity || 1); t += 0.1) { const x = c.x + c.vx * t, y = c.y + c.vy * t - 4.9 * (track.gravity || 1) * t * t; if (y < height(x) + 0.5) { land = [x, height(x)]; break; } }
    S.air += ((land ? 1 : 0) - S.air) * ease(dt, land ? 0.18 : 0.8);

    // zoom: the speed first, then what a jump needs
    const stand = portrait ? 0.4 - 0.12 * Math.min(1, sp / 12) : 0.37 - 0.17 * Utils.smooth((sp - 1) / 12) - 0.06 * Utils.smooth((sp - 13) / 8);      // where the machine stands, share of the width
    const least = portrait ? 0.52 : LEAST;                      // an upright phone is too narrow for 1.5 s: there the size of the machine goes first
    let z = Math.max(least, Math.min(1 - 0.26 * Utils.smooth((sp - 5) / 11), (1 - stand) * v.w / k0 / ((portrait ? 1 : AHEAD) * sp + 2.1)));
    if (land) { const needX = (land[0] - c.x + 4) / (0.66 * v.w / k0), needY = (c.y - Math.min(land[1], g) + 3) / (0.8 * v.h / k0); z = Math.min(z, Math.max(least, 1 / Math.max(1, needX, needY))); }
    if (S.hold > 0.02 && S.ring) z = Math.min(z, 1 + (Math.min(1, v.h / k0 / (S.ring.r * 2 + 3.4 + v.top / k0)) - 1) * Utils.smooth(S.hold * 2));
    const deep = v.floor !== null && v.floor !== undefined; if (deep) S.floor = v.floor; S.low += ((deep ? 1 : 0) - S.low) * ease(dt, 0.5);
    const over0 = Math.max(1.6, height(c.x + 9) + 0.9 - c.y);                       // with a floor the road ahead comes first, then the floor
    if (S.low > 0.01) z += (Math.min(z, Math.max(least + 0.1, (v.h - v.top) / k0 / Math.max(4, over0 + c.y - S.floor))) - z) * S.low;
    S.zoom += (z - S.zoom) * (S.lastX === null ? 1 : ease(dt, z < S.zoom ? 0.2 : 1.3));
    if (z === 1 && S.zoom > 0.997) S.zoom = 1;                  // exactly the calm view: the pictures are painted for it and only copied (render/render.js)
    const k = k0 * S.zoom, W = v.w / k, H = v.h / k;

    // across: from 37 % of the width at rest to 14 % at full speed; the middle when it backs up
    const at = vx < -0.8 && !portrait ? 0.5 : stand, want = (0.5 - at) * W;
    S.off = S.lastX === null ? want : S.off + (want - S.off) * ease(dt, 0.35); S.x = c.x + S.off; if (S.hold > 0.001 && S.ring) S.x += (S.ring.x + W * 0.1 - S.x) * S.hold;

    // up and down: between the machine and the road ahead, so that a hill's far side and a landing come into the picture
    const ahead = (height(c.x + 3) + height(c.x + 6) + height(c.x + 10) * 0.8 + height(c.x + 15) * 0.5) / 3.3;
    let y = c.y * 0.62 + Math.max(c.y - 7, Math.min(c.y + 7, ahead)) * 0.38 + H * (portrait ? 0.12 : 0.1) * (1 - 1.7 * S.flip); if (S.hold > 0.001 && S.ring) y += (S.ring.y + v.top / k * 0.5 - y) * S.hold;
    if (land) y = y * (1 - S.air * 0.9) + ((c.y + land[1]) / 2 + H * 0.03) * S.air * 0.9;
    if (S.low > 0.01) y += (Math.max(c.y + over0 + v.top / k - H / 2, Math.min(y, S.floor + H / 2)) - y) * S.low;
    if (S.lastX === null) { S.y = y; S.vy = 0; } else { const w = 4.6 + S.air * 4.5; S.vy += ((y - S.y) * w * w - S.vy * 2 * w) * dt; S.y += S.vy * dt; }
    const up = v.top / k + 1.6, down = v.bottom / k + 1.9; S.y = Math.max(c.y + up - H / 2, Math.min(c.y - down + H / 2, S.y));   // never lose the machine
    // the nod
    S.nodV += (-S.nod * 260 - S.nodV * 22) * dt; S.nod += S.nodV * dt;
    S.k = k; S.base = k0; S.lastX = c.x;
    return S;
  }
  // a place to show when the drive is over: { x, y, zoom, after (s), time (s) }; null gives the camera back
  let goal = null;
  function show(g) { goal = g ? { ...g, t: 0, from: null } : null; }
  function glide(dt, k0) { const g = goal; g.t += dt; if (g.t < (g.after || 0)) return false; if (!g.from) g.from = [S.x, S.y, S.zoom]; const q = Utils.smooth((g.t - (g.after || 0)) / g.time), e = q * q * (3 - 2 * q), m = (a, b) => a + (b - a) * e; S.x = m(g.from[0], g.x); S.y = m(g.from[1], g.y); S.zoom = m(g.from[2], g.zoom); S.k = k0 * S.zoom; S.base = k0; S.nod = 0; return true; }
  const kick = (v) => { S.nodV -= Math.min(1, v / 9) * 0.9; };       // about 3 px at most
  return { update, kick, show, base, state: S, reset() { S.lastX = null; S.nod = S.nodV = S.air = S.hold = S.flip = S.low = 0; S.zoom = 1; goal = null; } };
})();
