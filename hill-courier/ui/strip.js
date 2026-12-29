'use strict';

// Hill Courier — the thin picture of a road from the side: the outline of the hills coloured by the surface, the flag, the
// mailboxes, a cross where the last try ended, the machine and the ghost while driving. Strip.draw(ctx, box, track, marks) is
// used by the garage, the failure card and the driving screen; Render.profile is the big picture of the scouting.

const Strip = (() => {
  const COLORS = { grass: '#74c14b', dirt: '#c08a4e', rock: '#a49fb8', mud: '#7a5535', sand: '#ffd27a', snow: '#ffffff', ice: '#9fe0ff', water: '#3fa7e0', metal: '#c5c1d6', wood: '#b98550', lava: '#ff6a2b' };
  const cache = new WeakMap();
  // the profile's limits, once per track
  function limits(track) {
    let l = cache.get(track);
    if (!l) {
      let lo = 1e9, hi = -1e9;
      for (const p of track.profile) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
      cache.set(track, l = { lo, hi, x0: track.profile[0][0], x1: track.profile[track.profile.length - 1][0] });
    }
    return l;
  }
  // world x -> pixels in the box; hills keep their true steepness while they fit
  function scale(track, box) {
    const l = limits(track), sx = (box.w - 12) / Math.max(1, l.x1 - l.x0), sy = Math.min(sx * 2, (box.h - 4 - Math.min(14, box.h * 0.36)) / Math.max(1, l.hi - l.lo));
    return { X: (x) => box.x + (x - l.x0) * sx, Y: (y) => box.y + box.h - 3 - (y - l.lo) * sy };
  }
  function heightAt(track, x) {
    const p = track.profile;
    let a = 0, b = p.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (p[m][0] <= x) a = m; else b = m; }
    const k = (x - p[a][0]) / Math.max(1e-6, p[b][0] - p[a][0]);
    return p[a][1] + (p[b][1] - p[a][1]) * Math.min(1, Math.max(0, k));
  }
  // ground: the colour below the road, false for none (over the driving picture)
  function road(ctx, box, track, ground) {
    const { X, Y } = scale(track, box), p = track.profile, bottom = box.y + box.h;
    if (ground !== false) {
    ctx.beginPath();
    ctx.moveTo(X(p[0][0]), bottom);
    for (const q of p) ctx.lineTo(X(q[0]), Y(q[1]));
    ctx.lineTo(X(p[p.length - 1][0]), bottom);
    ctx.closePath();
    ctx.fillStyle = 'rgba(43,39,64,.35)';
    ctx.fill();
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const [w, col] of [[5.5, '#2b2740'], [3, null]]) {
      ctx.lineWidth = w;
      let i = 0;
      while (i < p.length - 1) {                        // one line per run of the same surface
        const m = p[i][2];
        ctx.beginPath(); ctx.moveTo(X(p[i][0]), Y(p[i][1]));
        while (i < p.length - 1 && p[i][2] === m) { i++; ctx.lineTo(X(p[i][0]), Y(p[i][1])); }
        ctx.strokeStyle = col || COLORS[m] || COLORS.dirt;
        ctx.stroke();
      }
    }
  }
  function flag(ctx, x, y, color, h) {
    ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.7, y - h * 0.72); ctx.lineTo(x, y - h * 0.44); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
  }
  // marks: { fail: x, car: x, ghost: x, ground: false }
  function draw(ctx, box, track, marks = {}) {
    road(ctx, box, track, marks.ground);
    over(ctx, box, track, marks);
  }
  function over(ctx, box, track, marks) {
    const { X, Y } = scale(track, box), at = (x) => [X(x), Y(heightAt(track, x))];
    const finite = isFinite(track.finishX);
    for (const t of track.things || []) if (t.type === 'mailbox') { const [x, y] = at(t.x); ctx.fillStyle = '#e2503f'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y - 6, 3.6, 0, 7); ctx.fill(); ctx.stroke(); }
    if (finite) flag(ctx, ...at(track.finishX), '#ffcf3d', Math.min(16, box.h * 0.5));
    if (marks.ghost !== undefined && marks.ghost !== null) { const [x, y] = at(marks.ghost); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y - 5, 3.5, 0, 7); ctx.fill(); ctx.stroke(); }
    if (marks.fail !== undefined && marks.fail !== null) {
      const [x, y] = at(marks.fail), cy = Math.max(box.y + 8, y - 9);
      for (const [w, col] of [[6, '#fff'], [3, '#e2503f']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - 5, cy - 5); ctx.lineTo(x + 5, cy + 5); ctx.moveTo(x + 5, cy - 5); ctx.lineTo(x - 5, cy + 5); ctx.stroke(); }
    }
    if (marks.car !== undefined && marks.car !== null) {
      const [x, y] = at(marks.car);
      ctx.fillStyle = '#ffcf3d'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x - 6, y - 13); ctx.lineTo(x + 6, y - 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  return { draw, road, over, heightAt, scale, COLORS };
})();
