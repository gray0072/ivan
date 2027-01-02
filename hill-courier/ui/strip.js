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
    const pits = (track.zones || []).filter((z) => z.type === 'pit'), gap = (x) => pits.some((z) => x >= z.x0 - 0.1 && x < z.x1 - 0.1);
    for (const z of track.zones || []) if (z.type === 'water') {
      const bed = p.filter((q) => q[0] > z.x0 && q[0] < z.x1), y = Math.min(Y(z.y1), Math.max(...bed.map((q) => Y(q[1]))) - 6);
      ctx.beginPath(); ctx.moveTo(X(z.x0), y); ctx.lineTo(X(z.x1), y); for (const q of bed.reverse()) ctx.lineTo(X(q[0]), Math.max(y, Y(q[1]))); ctx.closePath();
      ctx.fillStyle = track.region === 'canyon' ? '#e2566a' : COLORS.water; ctx.fill();
    }
    for (const z of pits) {                             // a gap in the road: two walls that go down into the dark
      const a = X(z.x0), b = X(z.x1), y0 = Y(heightAt(track, z.x0 - 0.5)), y1 = Y(heightAt(track, z.x1 + 0.5)), deep = Math.min(bottom + 2, Math.max(y0, y1) + 15);
      ctx.beginPath(); ctx.moveTo(a, y0); ctx.lineTo(a + 1.5, deep); ctx.lineTo(b - 1.5, deep); ctx.lineTo(b, y1); ctx.closePath(); ctx.fillStyle = '#3a2b4c'; ctx.fill();
      ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a, y0); ctx.lineTo(a + 1.5, deep); ctx.moveTo(b, y1); ctx.lineTo(b - 1.5, deep); ctx.stroke();
    }
    for (const [w, col] of [[5.5, '#2b2740'], [3, null]]) {
      ctx.lineWidth = w;
      let i = 0;
      while (i < p.length - 1) {                        // one line per run of the same surface
        const m = p[i][2]; if (gap(p[i][0])) { i++; continue; }
        ctx.beginPath(); ctx.moveTo(X(p[i][0]), Y(p[i][1]));
        while (i < p.length - 1 && p[i][2] === m && !gap(p[i][0])) { i++; ctx.lineTo(X(p[i][0]), Y(p[i][1])); }
        ctx.strokeStyle = col || (m === 'dirt' && track.region === 'moon' ? '#d3cee6' : m === 'glaze' && track.region === 'forest' ? '#bfe6bd' : COLORS[m]) || COLORS.dirt;
        ctx.stroke();
      }
      for (const b of track.bridges || []) { ctx.beginPath(); ctx.moveTo(X(b.x0), Y(b.y0)); ctx.lineTo(X(b.x1), Y(b.y1)); ctx.strokeStyle = col || (b.ice ? '#d9f6ff' : COLORS.wood); ctx.stroke(); }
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
  // marks: { load: { kg, …Build.geometry() } of the machine, to paint what will stop it red, fail: x, steep: { deg, x } (Gauges.steepest), car: x, ghost: x, chase: { type, x } of the run's event, ground: false }
  // returns what its signs cover from side to side, [x0, x1, weight] each, so that words can keep off them (Strip.room)
  function draw(ctx, box, track, marks = {}) {
    road(ctx, box, track, marks.ground);
    return over(ctx, box, track, marks);
  }
  // the place for words `w` px wide between `from` and `to` that covers the least of the signs, as near as possible to `want`
  function room(signs, w, from, to, want) {
    let best = want, least = Infinity;
    for (let x = from; x <= Math.max(from, to - w); x += 2) { let c = Math.abs(x - want) * 0.001; for (const s of signs) c += Math.max(0, Math.min(x + w, s[1]) - Math.max(x, s[0])) * (s[2] || 1); if (c < least) { least = c; best = x; } }
    return best;
  }
  const posts = new WeakMap();
  // while driving: small marks on the line itself, each in a place of its own; the machine runs over them
  function marksOnly(ctx, box, track, marks, at) {
    const gone = [], put = (x, r, fn) => { for (const d of [0, -2, 2, -4, 4, -6, 6]) { const a = at(x)[0] + d; if (gone.some((g) => Math.abs(g[0] - a) < g[1] + r + 1)) continue; gone.push([a, r]); fn(a, at(x)[1]); return; } };
    let l = posts.get(track); if (!l || l.v !== track.version) { l = { v: track.version, at: BarrierArt.posts(track), mail: track.things.filter((t) => t.type === 'mailbox').map((t) => t.x) }; posts.set(track, l); }
    if (isFinite(track.finishX)) { const [x, y] = at(track.finishX); gone.push([x + 4, 6]); flag(ctx, x, y, '#ffcf3d', Math.min(16, box.h * 0.5)); }
    if (marks.fail !== undefined && marks.fail !== null) put(marks.fail, 4.5, (x, y) => cross(ctx, x, y, 3.6));
    for (const q of l.mail) put(q, 3.6, (x, y) => { ctx.fillStyle = '#e2503f'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill(); ctx.stroke(); });
    for (const q of l.at) put(q, 3, (x, y) => BarrierArt.post(ctx, x, y));
  }
  function cross(ctx, x, y, r) { for (const [w, col] of [[6, '#fff'], [3, '#e2503f']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); } }
  function over(ctx, box, track, marks) {
    const { X, Y } = scale(track, box), at = (x) => [X(x), Y(heightAt(track, x))];
    const finite = isFinite(track.finishX), signs = [], driving = marks.car !== undefined && marks.car !== null, keep = [];
    if (driving) marksOnly(ctx, box, track, marks, at);
    else for (const t of track.things || []) if (t.type === 'mailbox') { const [x, y] = at(t.x); ctx.fillStyle = '#e2503f'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y - 6, 3.6, 0, 7); ctx.fill(); ctx.stroke(); }
    if (finite && !driving) { flag(ctx, ...at(track.finishX), '#ffcf3d', Math.min(16, box.h * 0.5)); signs.push([at(track.finishX)[0] - 2, at(track.finishX)[0] + 12]); }
    if (marks.steep && marks.steep.deg >= Gauges.SIGN) {              // beside its place and not on the words of the garage: the hill itself stays free
      const [x, y] = at(marks.steep.x), b = Math.max(box.y, y - 32); steepSign(ctx, x, y, marks.steep.deg, 1, -36, box.y); signs.push([x - 60, x]); keep.push([x - 59, x - 13, b, b + 19]);
    }
    if (finite) { const [x, y] = at(track.finishX); keep.push([x - 1, x + 12, y - 16, y]); }
    if (marks.fail !== undefined && marks.fail !== null) { const [x, y] = at(marks.fail), cy = Math.max(box.y + 8, y - 9); keep.push([x - 7, x + 7, cy - 7, cy + 7]); }
    if (!driving) for (const q of BarrierArt.tags(ctx, track, at, { size: box.h < 46 ? 0.72 : 0.86, top: box.y, left: box.x - 4, right: box.x + box.w + 4, load: marks.load, keep })) signs.push([q[0], q[1]]);      // what bars the road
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
    if (marks.fail !== undefined && marks.fail !== null && !driving) {
      const [x, y] = at(marks.fail), cy = Math.max(box.y + 8, y - 9); signs.push([x - 9, x + 9, 0.3]);      // if anything must be covered, then the cross: the words tell of it
      cross(ctx, x, cy, 5);
    }
    if (driving) {
      const [x, y0] = at(marks.car), y = y0 - 2.5;
      ctx.fillStyle = '#ffcf3d'; ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x - 6, y - 13); ctx.lineTo(x + 6, y - 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    return signs;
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
  return { draw, room, road, flags, steepSign, over, heightAt, scale, COLORS };
})();
