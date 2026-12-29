// The camera: the machine stands left of the middle, the view opens with the speed and in long jumps, the landing is always seen.
// Calm springs, no shaking: only a small nod when the machine lands hard. State in metres; k = CSS px per metre. Used by render/render.js.

const Camera = (() => {
  const S = { x: 0, y: 0, k: 50, off: 0, zoom: 1, vy: 0, nod: 0, nodV: 0, lastX: null, base: 50, air: 0 };

  // px per metre of the calm view: the machine is about a sixth of a phone's width
  function base(w, h) { return w > h ? Math.max(30, Math.min(w / 16.6, h / 6.6, 84)) : Math.max(30, Math.min(w / 10.2, h / 12)); }

  const ease = (dt, s) => 1 - Math.exp(-dt / s);
  // c: { x, y, vx, vy, grounded, airTime } of the machine; v: { w, h, top, bottom } the picture and what the HUD covers
  function update(c, track, v, dt, calm) {
    const k0 = base(v.w, v.h), portrait = v.h > v.w, height = (x) => Track.heightAt(track, x);
    if (S.lastX === null || Math.abs(c.x - S.lastX) > 12) { S.lastX = null; }
    const g = height(c.x), over = c.y - g, sp = Math.max(0, c.vx);
    // where a jump ends
    let land = null;
    if (!c.grounded && c.airTime > 0.15) for (let t = 0.1; t < 2.6; t += 0.1) { const x = c.x + c.vx * t, y = c.y + c.vy * t - 4.9 * t * t; if (y < height(x) + 0.5) { land = [x, height(x)]; break; } }
    S.air += ((land ? 1 : 0) - S.air) * ease(dt, land ? 0.35 : 0.8);

    // zoom: the speed first, then what a jump needs
    let z = 1 - 0.26 * Utils.smooth((sp - 3) / 13);
    if (land) { const needX = (land[0] - c.x + 4) / (0.66 * v.w / k0), needY = (c.y - Math.min(land[1], g) + 3) / (0.8 * v.h / k0); z = Math.min(z, Math.max(0.5, 1 / Math.max(1, needX, needY))); }
    S.zoom += (z - S.zoom) * (S.lastX === null ? 1 : ease(dt, z < S.zoom ? 0.55 : 1.3));
    const k = k0 * S.zoom, W = v.w / k, H = v.h / k;

    // across: from 36 % of the width at rest to 26 % at speed; the middle when it backs up
    const at = portrait ? 0.4 - 0.12 * Math.min(1, sp / 12) : c.vx < -0.8 ? 0.5 : 0.37 - 0.12 * Utils.smooth(sp / 13), want = (0.5 - at) * W;
    S.off = S.lastX === null ? want : S.off + (want - S.off) * ease(dt, 0.7); S.x = c.x + S.off;

    // up and down: between the machine and the road ahead, so that a hill's far side and a landing come into the picture
    const ahead = (height(c.x + 3) + height(c.x + 6) + height(c.x + 10) * 0.8 + height(c.x + 15) * 0.5) / 3.3;
    let y = c.y * 0.62 + Math.max(c.y - 7, Math.min(c.y + 7, ahead)) * 0.38 + H * (portrait ? 0.12 : 0.1);
    if (land) y = y * (1 - S.air * 0.7) + ((c.y + land[1]) / 2 + H * 0.03) * S.air * 0.7;
    if (S.lastX === null) { S.y = y; S.vy = 0; } else { const w = 4.6; S.vy += ((y - S.y) * w * w - S.vy * 2 * w) * dt; S.y += S.vy * dt; }
    const up = v.top / k + 1.6, down = v.bottom / k + 1.5; S.y = Math.max(c.y + up - H / 2, Math.min(c.y - down + H / 2, S.y));   // never lose the machine
    // the nod
    S.nodV += (-S.nod * 260 - S.nodV * 22) * dt; S.nod += S.nodV * dt;
    S.k = k; S.base = k0; S.lastX = c.x;
    return S;
  }
  const kick = (v) => { S.nodV -= Math.min(1, v / 9) * 0.9; };       // about 3 px at most
  return { update, kick, base, state: S, reset() { S.lastX = null; S.nod = S.nodV = S.air = 0; S.zoom = 1; } };
})();
