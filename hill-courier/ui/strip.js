'use strict';

// Hill Courier — the thin picture of a road from the side: the outline of the hills coloured by the surface, the flag, the
// mailboxes, a cross where the last try ended, the machine and the ghost while driving. Strip.draw(ctx, box, track, marks) is
// used by the garage, the failure card and the driving screen; Render.profile is the big picture of the scouting. Strip.flags is the
// same place on the endless road: the stretch between two flags with the machine, the ghost and the record.

const Strip = (() => {
  const COLORS = { grass: '#74c14b', dirt: '#c08a4e', rock: '#a49fb8', mud: '#7a5535', bog: '#4d6b3a', sand: '#ffd27a', dust: '#eadfc9', snow: '#ffffff', ice: '#9fe0ff', glaze: '#e6fbff', water: '#3fa7e0', metal: '#c5c1d6', wood: '#b98550', lava: '#ff6a2b' };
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
        ctx.strokeStyle = col || (m === 'dirt' && track.region === 'moon' ? '#d3cee6' : COLORS[m]) || COLORS.dirt;
        ctx.stroke();
      }
    }
  }
  function flag(ctx, x, y, color, h) {
    ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.7, y - h * 0.72); ctx.lineTo(x, y - h * 0.44); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
  }
  // the road sign of a steep place, its foot at x, y: a hill and its degrees, in the unit of the garage's "Climbs". s: its size, top: not higher than this
  function steepSign(ctx, x, y, deg, s = 1, lean = 0, top = 0) {
    const w = 46 * s, h = 19 * s, a = x + lean - w / 2, b = Math.max(top, y - 13 * s - h);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x + lean * 0.7, b + h - 1); ctx.stroke();
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(a, b, w, h, 5 * s); else ctx.rect(a, b, w, h); ctx.fillStyle = '#ffcf3d'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a + 5 * s, b + h - 5 * s); ctx.lineTo(a + 16 * s, b + h - 5 * s); ctx.lineTo(a + 16 * s, b + 4.5 * s); ctx.closePath(); ctx.fillStyle = '#2b2740'; ctx.fill();
    ctx.font = '900 ' + 12.5 * s + 'px "Trebuchet MS", "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(deg + '°', a + 19 * s, b + h / 2 + 0.5);
    ctx.restore();
  }
  // marks: { load: { kg, size } of the machine, to paint a gate red that will not open for it, fail: x, steep: { deg, x } (Gauges.steepest), car: x, ghost: x, chase: { type, x } of the run's event, ground: false }
  function draw(ctx, box, track, marks = {}) {
    road(ctx, box, track, marks.ground);
    over(ctx, box, track, marks);
  }
  function over(ctx, box, track, marks) {
    const { X, Y } = scale(track, box), at = (x) => [X(x), Y(heightAt(track, x))];
    const finite = isFinite(track.finishX);
    for (const t of track.things || []) if (t.type === 'mailbox') { const [x, y] = at(t.x); ctx.fillStyle = '#e2503f'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y - 6, 3.6, 0, 7); ctx.fill(); ctx.stroke(); }
    if (finite) flag(ctx, ...at(track.finishX), '#ffcf3d', Math.min(16, box.h * 0.5));
    BarrierArt.tags(ctx, track, at, { size: box.h < 46 ? 0.72 : 0.86, top: box.y, load: marks.load, small: box.h < 46 });      // what bars the road
    if (marks.steep && marks.steep.deg >= Gauges.SIGN) {              // beside its place and not on the words of the garage: the hill itself stays free
      const [x, y] = at(marks.steep.x); steepSign(ctx, x, y, marks.steep.deg, 1, -36, box.y);
    }
    if (marks.ghost !== undefined && marks.ghost !== null) { const [x, y] = at(marks.ghost); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y - 5, 3.5, 0, 7); ctx.fill(); ctx.stroke(); }
    if (marks.chase) {                                              // the drone of the race, or the front of what comes from behind
      const [x, y] = at(Math.max(track.startX, marks.chase.x));
      ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1.6;
      if (marks.chase.type === 'race') {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 10, y - 17); ctx.lineTo(x + 10, y - 17); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x, y - 12, 6.5, 5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#22304f'; ctx.fillRect(x - 3.5, y - 13.5, 7, 3.4);
      } else {
        ctx.fillStyle = marks.chase.type === 'avalanche' ? '#fff' : marks.chase.type === 'lava' ? '#ff6a2b' : marks.chase.type === 'parcels' ? '#e2a45c' : '#a49fb8';
        for (const [dx, dy, r] of [[-9, 4, 4], [-3, 9, 4.5], [2, 4, 4.5]]) { ctx.beginPath(); ctx.arc(x + dx, y - dy, r, 0, 7); ctx.fill(); ctx.stroke(); }
      }
    }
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
  // o: { m: where the machine is (m), best: the record or 0, ghost: m or null, car: false: nobody drives }
  function flags(ctx, box, o) {
    const a = Progress.lastFlag(o.m), b = Progress.nextFlag(o.m), left = box.x + 40, right = box.x + box.w - 40, X = (m) => left + (right - left) * Math.max(0, Math.min(1, (m - a) / (b - a))), y = box.y + box.h - 7;
    ctx.lineCap = 'round';
    for (const [w, col, x] of [[8, '#2b2740', right], [4.5, '#fff8e8', right], [4.5, '#74c14b', X(o.m)]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(Math.max(left, x), y); ctx.stroke(); }
    ctx.font = '900 12.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif'; ctx.textBaseline = 'middle';
    const word = (text, x, align) => { ctx.textAlign = align; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); ctx.fillStyle = '#fff'; ctx.fillText(text, x, y); };
    if (a) flag(ctx, left, y, '#c9c4da', 17);
    flag(ctx, right, y, '#e2503f', 21);
    word(a, left - 7, 'right'); word(b, right + 7, 'left');
    if (o.best > a && o.best < b) { const x = X(o.best); ctx.fillStyle = '#ffcf3d'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.6 : 8, q = -Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * r, y - 1 + Math.sin(q) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if (o.ghost !== null && o.ghost !== undefined && o.ghost > a && o.ghost < b) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(X(o.ghost), y - 8, 3.8, 0, 7); ctx.fill(); ctx.stroke(); }
    if (o.car === false) return;
    const x = X(o.m); ctx.fillStyle = '#ffcf3d'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x - 6, y - 14); ctx.lineTo(x + 6, y - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  return { draw, road, flags, steepSign, over, heightAt, scale, COLORS };
})();
