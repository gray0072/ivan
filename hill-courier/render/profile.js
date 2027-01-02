// The scouting picture: the whole road as a cut through the hills, its surfaces, bridges, tunnels, water, mailboxes, cows, the finish; also the
// thin strip over the drive and in the garage. CSS pixels, y down. Used by render/render.js (Render.profile).

const Profile = (() => {
  const { LINE } = Ink;
  // box: { x, y, w, h }. marks: { car: x, fail: x | [x, …], best: x, strip: true (only the line and the marks), from, to (a part of the road), steep: { deg, x } (Gauges.steepest), load: the machine, to paint what stops it red }
  function draw(ctx, track, b, marks = {}) {
    const art = regionArt(track.region), P = track.profile.filter((p) => (marks.from === undefined || p[0] >= marks.from) && (marks.to === undefined || p[0] <= marks.to)); if (P.length < 2) return null;
    const strip = !!marks.strip, x0 = P[0][0], x1 = P[P.length - 1][0]; let lo = 1e9, hi = -1e9; for (const p of P) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
    const padX = strip ? 6 : 16, kx = (b.w - padX * 2) / (x1 - x0), room = strip ? b.h * 0.62 : b.h * 0.42, ky = Math.min(room / Math.max(2, hi - lo), kx * (strip ? 6 : 3.2)), mid = strip ? b.y + b.h * 0.86 - (b.h * 0.72 - (hi - lo) * ky) / 2 : b.y + b.h * 0.8 - (room - (hi - lo) * ky) * 0.4;
    const X = (x) => b.x + padX + (x - x0) * kx, Y = (y) => mid - (y - lo) * ky, at = (x) => { const t = track.road ? Track.heightAt(track, x) : P[Math.max(0, Math.min(P.length - 1, Math.round((x - x0) / 1.5)))][1]; return t; };
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
    if (!strip) {
      ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, art.sky[1]); g.addColorStop(1, art.sky[2]); ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h);
      for (let l = 0; l < 2; l++) { ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h); for (let q = 0; q <= b.w + 6; q += 6) ctx.lineTo(b.x + q, b.y + b.h * (0.5 + l * 0.16) - Ink.noise(q / (90 - l * 25) + l * 9, 3) * b.h * 0.3); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.fillStyle = Ink.mix(art.layers[Math.min(l, art.layers.length - 1)].lit, art.sky[2], 0.35 - l * 0.1); ctx.fill(); }
      const under = (d) => { ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h + 9); ctx.lineTo(b.x, Y(P[0][1]) + d); for (const p of P) ctx.lineTo(X(p[0]), Y(p[1]) + d); ctx.lineTo(b.x + b.w, Y(P[P.length - 1][1]) + d); ctx.lineTo(b.x + b.w, b.y + b.h + 9); ctx.closePath(); };
      under(0); ctx.fillStyle = art.soil[0]; ctx.fill(); under(b.h * 0.13); ctx.fillStyle = art.soil[1]; ctx.fill();
    }
    // the pits under bridges, water
    if (!strip) for (const z of track.zones) if ((z.type === 'pit' || z.type === 'water') && z.x1 > x0 && z.x0 < x1) {
      const a = X(z.x0), e = X(z.x1); ctx.beginPath(); if (z.type === 'pit') { ctx.moveTo(a, Y(at(z.x0))); ctx.lineTo(a + 2, b.y + b.h * 0.95); ctx.lineTo(e - 2, b.y + b.h * 0.95); ctx.lineTo(e, Y(at(z.x1))); ctx.closePath(); ctx.fillStyle = Ink.mix(art.soil[2], '#2b1b2f', 0.45); } else { let low = 1e9; for (let q = z.x0; q <= z.x1; q += 1) low = Math.min(low, at(q)); const level = Math.min(Y(z.y1), Y(low) - 9); ctx.moveTo(a, level); for (let q = z.x0; q <= z.x1; q += 1) ctx.lineTo(X(q), Math.max(level, Y(at(q)))); ctx.lineTo(e, level);      /* a shallow one is seen too */ ctx.closePath(); ctx.fillStyle = art.water ? art.water.back[0] : SURFACE_LOOK.water.top; } ctx.fill();
    }
    // the surface in its colour, one line per surface
    const wide = strip ? 3 : 6, ink = strip ? 2 : 2.6;
    const way = () => { ctx.beginPath(); P.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); }; way(); ctx.strokeStyle = strip ? 'rgba(43,27,47,.85)' : LINE; ctx.lineWidth = wide + ink * 2; ctx.stroke();
    for (let i = 0; i < P.length - 1;) { let e = i; while (e < P.length - 1 && P[e][2] === P[i][2]) e++; ctx.beginPath(); for (let q = i; q <= e; q++) ctx[q > i ? 'lineTo' : 'moveTo'](X(P[q][0]), Y(P[q][1])); ctx.strokeStyle = ((art.air === 'stars' || P[i][2] === 'glaze') && art.coat && art.coat[P[i][2]] || SURFACE_LOOK[P[i][2]] || SURFACE_LOOK.grass).top; ctx.lineWidth = wide; ctx.stroke(); i = e; }
    const s = strip ? 0.62 : Math.max(0.8, Math.min(1.25, b.h / 170)), dot = (x, y, r, c, w = 2) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); if (w) { ctx.strokeStyle = LINE; ctx.lineWidth = w; ctx.stroke(); } };
    const pin = (x, y, h, c, fn) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.strokeStyle = LINE; ctx.lineWidth = 2.4 * s; ctx.stroke(); fn && fn(x, y - h, c); };
    const small = (kind, x, y, k) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, -k); const was = Sprites.ppm; Sprites.ppm = 60; if (kind === 'cow') ThingsArt.cow(ctx, 0, 0, 1, { mood: 'look' }); else ThingsArt.pic(ctx, kind, kind === 'boulder' || kind === 'log' ? 0.5 : ''); Sprites.ppm = was; ctx.restore(); };
    for (const br of track.bridges) if (br.x1 > x0 && br.x0 < x1) { ctx.beginPath(); ctx.moveTo(X(br.x0), Y(br.y0)); ctx.lineTo(X(br.x1), Y(br.y1)); ctx.strokeStyle = LINE; ctx.lineWidth = wide + ink * 2; ctx.stroke(); ctx.lineWidth = wide;
      if (br.ice) { const a = X(br.x0), e = X(br.x1), y0 = Y(br.y0), y1 = Y(br.y1); ctx.strokeStyle = '#d9f6ff'; ctx.stroke(); if (strip) continue; ctx.beginPath(); ctx.moveTo(a, y0 - wide * 0.3); ctx.lineTo(e, y1 - wide * 0.3); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); for (let x = a + 8, i = 0; x < e - 5; x += 13, i++) { const y = y0 + (y1 - y0) * (x - a) / (e - a); ctx.moveTo(x - 3, y - 2.6); ctx.lineTo(x, y); ctx.lineTo(x - 2, y + 2.8); ctx.moveTo(x, y); ctx.lineTo(x + 4, y + (i % 2 ? 1.6 : -1.4)); } ctx.strokeStyle = '#4a9fd0'; ctx.lineWidth = 1.3; ctx.stroke(); continue; }      // a sheet of thin ice with its cracks, no planks
      ctx.strokeStyle = '#e0a45e'; ctx.setLineDash(strip ? [3, 3] : [5, 4]); ctx.lineCap = 'butt'; ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'round'; }
    // a block over the road with the dark way under it: the glacier with its icicles, the big root on its feet, the rock. Never so thin that it seems to float
    const keep = [[X(x0) - 16 * s, X(x0) + 20 * s, Y(P[0][1]) - 36 * s, Y(P[0][1])]], tunnel = (p) => {
      const a = X(p[0][0]), e = X(p[2][0]), road = Y(at((p[0][0] + p[2][0]) / 2)) - wide / 2 - ink, low = Math.min(road - 7, Y(p[4][1])), top = Math.min(low - 8, Y(p[1][1])), b = art.block, look = b === 'ice' ? ['#a6dcf4', '#e6fbff', '#6fb9e2'] : b === 'roots' ? ['#a5683f', '#7fc65a', '#7a4a30'] : [art.soil[0], Ink.mix(art.soil[0], '#ffffff', 0.3), art.soil[1]];
      keep.push([a - 2, e + 2, top, road]); ctx.fillStyle = Ink.mix(art.soil[2], '#2b1b2f', 0.45); ctx.fillRect(a + 1, low - 1, e - a - 2, road - low + 2); ctx.lineWidth = ink; ctx.strokeStyle = LINE;
      const box = () => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(a - 2, top, e - a + 4, low - top, [b === 'ice' ? 4 : 6, b === 'ice' ? 4 : 6, 2, 2]); else ctx.rect(a - 2, top, e - a + 4, low - top); };
      if (b === 'roots') for (const [x, d] of [[a, -1], [e, 1]]) { ctx.beginPath(); ctx.moveTo(x - d * 3, low - 3); ctx.quadraticCurveTo(x + d * 3, low, x + d * 3, road + 1); ctx.strokeStyle = LINE; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = look[0]; ctx.lineWidth = 3.4; ctx.stroke(); }
      box(); ctx.fillStyle = look[0]; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = look[1]; ctx.fillRect(a - 3, top, e - a + 6, 4.5);
      if (b === 'ice') { ctx.globalAlpha = 0.55; for (const k of [0.2, 0.62]) { const x = a + (e - a) * k; ctx.beginPath(); ctx.moveTo(x + 8, top); ctx.lineTo(x + 15, top); ctx.lineTo(x + 4, low); ctx.lineTo(x - 3, low); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1; } else { ctx.strokeStyle = look[2]; ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = a + 7, i = 0; x < e - 4; x += 11, i++) { const y = top + 9 + (i * 7) % Math.max(4, low - top - 12); ctx.moveTo(x, y); ctx.lineTo(x + 5, y + (b === 'roots' ? 0.8 : 2)); } ctx.stroke(); }
      ctx.restore(); box(); ctx.strokeStyle = LINE; ctx.lineWidth = ink; ctx.stroke();
      if (b === 'ice') { ctx.fillStyle = '#e6fbff'; ctx.lineWidth = 1.2; for (let x = a + 2, i = 0; x < e - 4; x += 6, i++) { const l = 3.5 + (i * 5) % 4; ctx.beginPath(); ctx.moveTo(x - 1.5, low); ctx.lineTo(x + 1, low + l); ctx.lineTo(x + 3.5, low); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
    };
    if (!strip) {
      for (const c of track.chains) if (c.kind === 'platform' && !c.open && c.pts.length === 7) tunnel(c.pts); else if (c.kind === 'platform' && !c.open) { ctx.beginPath(); c.pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); ctx.closePath(); if (Math.max(...c.pts.map((p) => p[1])) - Math.min(...c.pts.map((p) => p[1])) < 1.5) { ctx.strokeStyle = LINE; ctx.lineWidth = 6.5; ctx.stroke(); ctx.strokeStyle = '#c98a52'; ctx.lineWidth = 2.6; ctx.stroke(); } else { ctx.fillStyle = art.block === 'ice' ? '#a6dcf4' : art.soil[0]; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = ink; ctx.stroke(); } } else if (c.gate) { ctx.beginPath(); ctx.ellipse(X(c.gate.x), Y(c.gate.y), Math.max(5, c.gate.r * kx), c.gate.r * ky, 0, 0, 7); ctx.strokeStyle = LINE; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = SURFACE_LOOK.metal.top; ctx.lineWidth = 3; ctx.stroke(); }
      for (const q of track.things) { if (q.x < x0 || q.x > x1) continue; const x = X(q.x), y = Y(at(q.x)) - wide / 2; if (q.type === 'cow') small('cow', x, y, 15 * s); else if (q.type === 'boulder' || q.type === 'log') small(q.type, x, y - 7 * s, 15 * s); else if (q.type === 'can') small('can', x, y - 12 * s, 24 * s); }
    }
    for (const q of track.things) if (q.type === 'mailbox' && q.x >= x0 && q.x <= x1) { const x = X(q.x), y = Y(at(q.x)); if (strip) { pin(x, y, 9, '#e8463a', (a, c, f) => { ctx.beginPath(); ctx.rect(a - 3.5, c - 3, 7, 6); ctx.fillStyle = f; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); }); } else small('postbox', x, y - 2, 21 * s); }
    if (!strip) {      // the house, the mailboxes, the tunnels and the sign of the steepest hill keep their places
      for (const q of track.things) if (q.type === 'mailbox') keep.push([X(q.x) - 11 * s, X(q.x) + 11 * s, Y(at(q.x)) - 25 * s, Y(at(q.x))]);
      if (marks.fail !== undefined && marks.fail !== null) for (const f of [].concat(marks.fail)) keep.push([X(f) - 11 * s, X(f) + 11 * s, Y(at(f)) - 26 * s, Y(at(f)) - 4 * s]);
      if (marks.steep && marks.steep.deg >= Gauges.SIGN) { const x = X(marks.steep.x), y = Y(at(marks.steep.x)) - 4, z = 1.25; Strip.steepSign(ctx, x, y, marks.steep.deg, z, -34, b.y + 3); const t = Math.max(b.y + 3, y - 32 * z); keep.push([x - 34 - 23 * z, x - 34 + 23 * z, t, t + 19 * z]); }
    }
    if (!strip) BarrierArt.tags(ctx, track, (x) => [X(x), Y(at(x)) - wide / 2 - 2], { size: Math.min(1.25, 1.05 * s), from: x0, to: x1, top: b.y + 3, left: b.x + 3, right: b.x + b.w - 3, load: marks.load, keep });      // what bars the road
    // the start and the finish
    if (track.finishX <= x1 + 2) { const fx = X(Math.min(x1, track.finishX)), fy = Y(at(Math.min(x1, track.finishX))), h = (strip ? 15 : 34) * (strip ? 1 : s), c = h * 0.2; pin(fx, fy, h, '', () => { for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { ctx.fillStyle = (i + k) % 2 ? '#2b1b2f' : '#ffffff'; ctx.fillRect(fx - (i + 1) * c, fy - h + k * c, c + 0.3, c + 0.3); } ctx.lineWidth = 1.5; ctx.strokeRect(fx - 4 * c, fy - h, 4 * c, 3 * c); }); }
    if (!strip) small('house', X(x0) + 4, Y(P[0][1]) - 2, 11 * s);
    const cross = (x) => { const y = Y(at(x)) - (strip ? 4 : 15 * s), r = strip ? 4.5 : 8 * s; for (const [c, w] of [[LINE, strip ? 6 : 8 * s], ['#ff4a3d', strip ? 3 : 4 * s]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - r, y - r); } for (const [c, w] of [[LINE, strip ? 6 : 8 * s], ['#ff4a3d', strip ? 3 : 4 * s]]) { const a = X(x); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a - r, y - r); ctx.lineTo(a + r, y + r); ctx.moveTo(a + r, y - r); ctx.lineTo(a - r, y + r); ctx.stroke(); } };
    if (marks.fail !== undefined && marks.fail !== null) for (const f of [].concat(marks.fail)) if (f >= x0 && f <= x1) cross(f);
    if (marks.best !== undefined) { const x = X(Math.min(x1, marks.best)); dot(x, Y(at(marks.best)) - 2, 3 * s, '#c78bea', 1.4); }
    if (marks.car !== undefined) { const cx = Math.max(x0, Math.min(x1, marks.car)); dot(X(cx), Y(at(cx)) - (strip ? 3 : 6), strip ? 5.5 : 8 * s, '#ffd23f', 2.2); }
    ctx.restore();
    return { X, Y: (x) => Y(at(x)) };        // the caller puts its labels with these
  }
  return { draw };
})();
