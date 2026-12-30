// What chases the machine or races it: the avalanche, the rock fall and the 1204 parcels with their front, SkyDrop in the race. Also the warning at the edge of the picture.
// Reads run.event (its x is the front that kills), changes nothing in the run. World metres, y up. Used by render/render.js.

const Dangers = (() => {
  const TAU = Math.PI * 2, H = Ink.hash;
  const LOOK = {
    avalanche: { line: '#3d5596', back: '#5f82c6', mid: '#a7c5ee', top: '#ffffff', spray: '#f4f9ff', high: 7.4 },
    rockfall: { line: '#6b2f2c', back: '#97543f', mid: '#cf9162', top: '#f3cd9a', spray: '#ecc796', high: 6.2 },
    parcels: { line: '#4a2f3c', back: '#8a5f42', mid: '#c08c58', top: '#e8bd84', spray: '#dcd6ea', high: 6.4 }
  };
  const S = { run: null, x: 0, power: 0, off: 0, state: '', shift: 0, sky: null };

  function reset(run) { S.run = run; S.x = 0; S.power = 0; S.off = 0; S.state = ''; S.shift = 0; S.sky = null; }
  function update(run, m, dt) {
    if (S.run !== run) reset(run); const e = run.event; if (!e || !e.type) return; S.state = e.state;
    if (LOOK[e.type]) {
      if (e.state === 'wait') { S.power = 0; S.x = m.x - 60; }
      else if (e.state === 'on') { S.x = e.x; S.power = Math.min(1, S.power + dt * 1.6); }
      else if (e.state === 'lost') { S.x += Math.max(0, m.x + 6 - S.x) * Math.min(1, dt * 1.8); if (S.x > m.x + 4) S.power += (0.1 - S.power) * Math.min(1, dt * 1.7); }      // it rolls over the machine, then sinks until the driver's head looks out
      else { S.x += dt * 1.5; S.power = Math.max(0, S.power - dt * 0.45); }                                     // it comes to rest
    } else if (e.type === 'race') race(run, e, m, dt);
  }

  // ---------- the wave ----------
  function lumps(run, X, p, x0, t, L) {
    const out = [], g = (x) => Track.heightAt(run.track, x), Hm = L.high * p, big = Math.max(p, S.state === 'lost' ? 0.36 : 0);      // sunk, it is a low bank of the same round heaps
    for (let i = 0; i < 15; i++) {                                         // these roll up the face and over the crest
      const q = (i / 15 + t * 0.32) % 1, x = X - 0.5 - 5.4 * q * q + 1.25 * Math.sin(Math.min(1, q * 1.5) * Math.PI), y = g(x) + 0.35 + Hm * (1 - Math.pow(1 - q, 2.3)); out.push([x, y, (0.5 + 0.95 * Math.sin(Math.min(1, q * 1.25) * Math.PI * 0.72) + H(i) * 0.25) * big + 0.05]);
    }
    for (let x = X - 5.2, i = 0; x > x0 - 2; x -= Math.min(1.6, 0.4 + 1.2 * big), i++) out.push([x, g(x) + Hm * (0.98 + 0.05 * Math.sin(t * 2 + i * 1.9)), (1.15 + 0.3 * H(i * 3)) * big]);
    return out;
  }
  const discs = (ctx, list, dx, dy, k) => { ctx.beginPath(); for (const c of list) { const r = c[2] * k; ctx.moveTo(c[0] + dx * c[2] + r, c[1] + dy * c[2]); ctx.arc(c[0] + dx * c[2], c[1] + dy * c[2], r, 0, TAU); } };
  function wave(ctx, run, V, t, kind) {
    const L = LOOK[kind], X = S.x, p = S.power; if (p <= 0.02 || X < V.x0 - 3) return;
    const g = (x) => Track.heightAt(run.track, x), list = lumps(run, X, p, V.x0, t, L), Hm = L.high * p;
    // the powder that runs ahead over the road
    ctx.globalAlpha = 0.55 * p; ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = (t * 0.8 + i / 6) % 1, x = X - 0.4 + q * 3.2, r = 0.3 + 0.55 * Math.sin(q * Math.PI); ctx.moveTo(x + r, g(x) + 0.25 + q * 0.5); ctx.arc(x, g(x) + 0.25 + q * 0.5, r, 0, TAU); } ctx.fillStyle = L.spray; ctx.fill(); ctx.globalAlpha = 1;
    // the outline, the dark mass, then the lit heads
    const mass = () => { ctx.beginPath(); ctx.moveTo(X, g(X) - 0.1); for (let i = 1; i <= 9; i++) { const q = i / 10, x = X - 0.75 - 5.4 * q * q + 1.25 * Math.sin(Math.min(1, q * 1.5) * Math.PI); ctx.lineTo(x, g(x) + 0.2 + Hm * (1 - Math.pow(1 - q, 2.3)) * 0.98); } for (let x = X - 6; x > V.x0 - 2; x -= 1.5) ctx.lineTo(x, g(x) + Hm * 0.95); ctx.lineTo(V.x0 - 2, g(V.x0 - 2) + Hm * 0.95); for (let x = V.x0 - 2; x < X; x += 1.5) ctx.lineTo(x, g(x) - 0.15); ctx.closePath(); };
    discs(ctx, list, 0, 0, 1); Ink.stroke(ctx, L.line, 0.2); mass(); ctx.fillStyle = L.back; ctx.fill(); discs(ctx, list, 0, 0, 1); ctx.fill();
    if (kind === 'parcels') { heap(ctx, V, list, X, t, g, Hm, p); return; }
    if (p > 0.45) curls(ctx, V, X, t, g, Hm, L, p);
    discs(ctx, list, 0.08, 0.16, 0.8); ctx.fillStyle = L.mid; ctx.fill();
    if (p > 0.3) tumble(ctx, kind, X, p, t, g, Hm);
    discs(ctx, list, 0.12, 0.42, 0.5); ctx.fillStyle = L.top; ctx.fill();
  }
  // a wave of parcels: boxes inside, boxes on top, every one turns, and a few hop ahead
  function heap(ctx, V, list, X, t, g, Hm, p) {
    const one = (x, y, z, a, i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(z, z); box(ctx, i); ctx.restore(); };
    for (let i = Math.floor((V.x0 - t * 2) / 1.5) - 1; ; i++) { const x = i * 1.5 + t * 2; if (x > X - 2.6) break; for (let j = 0; j < 4; j++) { const u = x + (j % 2) * 0.75, n = i * 5 + j * 3; one(u, g(u) + Hm * (0.12 + j * 0.23), (2.5 + 1.1 * H(n)) * Math.max(0.3, p), H(n + 1) * 6 - t * (0.5 + H(n + 2)), n); } }
    list.forEach((c, i) => one(c[0], c[1], c[2] * 3.1, H(i * 7) * 6 - t * (1.2 + 2 * H(i * 5)), i));
    if (S.state === 'on') for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1, x = X - 0.3 + q * 2.6 + i * 0.3; one(x, g(x) + 0.3 + Math.sin(q * Math.PI) * (1.3 + i * 0.35), 1.2 + 0.4 * H(i), i - t * 5, i + 2); }
  }
  // five kinds of parcels
  const WRAP = [['#e2a45c', '#ff6a3c'], ['#c98a4e', '#f6efe0'], ['#f0d9ae', '#4f8fd0'], ['#8fb4dc', '#ffd23f'], ['#e58b86', '#fff3d6']];
  const box = (ctx, i) => { const k = Math.abs(i) % 5; Sprites.put(ctx, Sprites.get('post' + k, [-0.27, -0.24, 0.27, 0.24], (c) => { const [a, b] = WRAP[k], w = k === 2 ? 0.17 : 0.22, h = k === 3 ? 0.14 : 0.185; Ink.shape(c, () => Ink.box(c, -w, -h, w, h, 0.03), a, () => { c.fillStyle = Ink.light(a, 0.25); c.fillRect(-0.3, h - 0.07, 0.6, 0.1); c.fillStyle = b; c.fillRect(-0.035, -0.3, 0.07, 0.6); if (k % 2) c.fillRect(-0.3, -0.03, 0.6, 0.06); else { c.fillStyle = '#fffaf0'; c.fillRect(0.07, -0.1, 0.09, 0.08); } }, 0.045); }, 1.5)); };
  // it turns inside: curls that roll to the right, so that the mass never is one flat colour
  function curls(ctx, V, X, t, g, Hm, L, p) {
    ctx.beginPath(); for (let i = Math.floor((V.x0 - t * 2) / 2.6); ; i++) { const x = i * 2.6 + t * 2; if (x > X - 3.2) break; for (let j = 0; j < 3; j++) { const u = x + (j % 2) * 1.3, y = g(u) + Hm * (0.17 + j * 0.27), r = 0.55 + 0.4 * H(i * 3 + j), a = H(i + j * 7) * 6 - t * 1.5; ctx.moveTo(u + Math.cos(a) * r, y + Math.sin(a) * r); ctx.arc(u, y, r, a, a + 2.5); } }
    ctx.globalAlpha = 0.32 * p; Ink.stroke(ctx, L.mid, 0.16); ctx.globalAlpha = 1;
  }
  // what it carries along
  function tumble(ctx, kind, X, p, t, g, Hm) {
    const n = 6; for (let i = 0; i < n; i++) {
      const q = (t * (0.42 + H(i) * 0.12) + i / n) % 1, x = X - 1.9 + 2.3 * Math.sin(q * Math.PI) - q * 0.8, y = g(x) + 0.5 + Hm * 0.85 * (1 - q) * (0.55 + 0.45 * H(i * 5)), a = -t * (3 + H(i * 7) * 3) + i;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(p, p);
      if (kind === 'rockfall') { if (i === 4) { ctx.scale(0.8, 0.8); Sprites.put(ctx, PlantsArt.plant('mineCart', regionArt('canyon'), 0)); } else rock(ctx, 0.42 + H(i * 11) * 0.42); }
      else if (i === 1 || i === 4) { ctx.scale(0.42, 0.42); ctx.translate(0, -2); Sprites.put(ctx, PlantsArt.plant('firSnow', regionArt('snow'), i % 3)); }
      else Sprites.put(ctx, Sprites.get('iceblock' + i, [-0.75, -0.75, 0.75, 0.75], (c) => { const r = 0.4 + H(i * 11) * 0.28, P = []; for (let j = 0; j < 7; j++) { const z = j / 7 * TAU, k = r * (0.85 + H(i * 9 + j) * 0.3); P.push([Math.cos(z) * k, Math.sin(z) * k]); } Ink.shape(c, () => Ink.poly(c, P, 0.1), '#d5e8fb', () => { Ink.circle(c, r * 0.4, -r * 0.5, r); c.fillStyle = '#9dbde8'; c.fill(); }, 0.06, LOOK.avalanche.line); }));
      ctx.restore();
    }
  }
  const rock = (ctx, r) => Sprites.put(ctx, Sprites.get('redrock' + Math.round(r * 20), [-r - 0.06, -r - 0.06, r + 0.06, r + 0.06], (c) => { const P = []; for (let j = 0; j < 8; j++) { const z = j / 8 * TAU, k = r * (0.86 + H(j + Math.round(r * 50)) * 0.14); P.push([Math.cos(z) * k, Math.sin(z) * k]); } Ink.shape(c, () => Ink.poly(c, P, r * 0.2), '#d9835a', () => { Ink.circle(c, r * 0.3, -r * 0.4, r); c.fillStyle = '#a8523f'; c.fill(); Ink.oval(c, -r * 0.3, r * 0.42, r * 0.36, r * 0.18, 0.5); c.fillStyle = '#f5b98a'; c.fill(); }, 0.06, LOOK.rockfall.line); }));
  // stones that jump a little ahead of the front
  function hop(ctx, run, X, t, p) { for (let i = 0; i < 3; i++) { const q = (t * 1.1 + i / 3) % 1, x = X + 0.2 + i * 0.5 + q * 1.1, y = Track.heightAt(run.track, x) + 0.22 + Math.abs(Math.sin(q * Math.PI)) * (0.9 + i * 0.4); ctx.save(); ctx.translate(x, y); ctx.rotate(-t * 7 + i); ctx.globalAlpha = p * Math.min(1, 4 * (1 - q)); rock(ctx, 0.2 + i * 0.05); ctx.restore(); } ctx.globalAlpha = 1; }

  // it is close but still left of the picture: its breath comes in at the edge
  function warn(ctx, V, t, kind) {
    const L = LOOK[kind], gap = V.x0 - S.x, k = S.power * Math.min(1, 1.25 - gap / 16); if (gap < 0 || k <= 0) return; const list = [], h = V.y1 - V.y0;
    for (let i = 0; i < 9; i++) list.push([V.x0 - 0.75 + k * (0.55 + 0.35 * Math.sin(t * 3.2 + i * 1.7)), V.y0 + h * (0.12 + i * 0.1), 0.5 + 0.55 * k * (0.7 + 0.3 * H(i))]);
    if (kind === 'parcels') { list.forEach((c, i) => { ctx.save(); ctx.translate(c[0] + 0.5 * k, c[1]); ctx.rotate(Math.sin(t * 3 + i) * 0.5 + i); ctx.scale(c[2] * 2.7, c[2] * 2.7); box(ctx, i); ctx.restore(); }); return; }
    discs(ctx, list, 0, 0, 1); Ink.stroke(ctx, L.line, 0.14); ctx.fillStyle = L.mid; ctx.fill(); discs(ctx, list, -0.1, 0.25, 0.72); ctx.fillStyle = L.top; ctx.fill();
  }

  // ---------- SkyDrop in the race ----------
  function race(run, e, m, dt) {
    const T = run.track, end = e.to || T.finishX, from = e.from === undefined ? T.startX : e.from;
    const s = S.sky || (S.sky = { x: from + 6, y: Track.heightAt(T, from + 6) + 2.4, vx: 0, off: 0, on: false, mood: 'proud', until: 0, say: null, k: 0, next: 1.2, t: 0, parcel: true, box: null, ahead: true });
    s.t += dt; let x = s.x, over = 2.7;
    if (e.state === 'on') { if (!s.on) { s.on = true; s.off = s.x - e.x; s.next = s.t + 0.4; } s.off *= Math.exp(-dt / 0.7); x = e.x + s.off; }
    else if (e.state === 'lost') x = Math.min(end + 1.4, s.x + 6 * dt);
    s.vx += ((dt > 0 ? (x - s.x) / dt : 0) - s.vx) * Math.min(1, dt * 5); s.x = x;
    const lead = s.x - m.x, sulk = e.state === 'won' && s.on; if (Math.abs(lead) < 3.4) over += 1.5 * (1 - Math.abs(lead) / 3.4);        // never over the machine's face
    const road = Math.max(Track.heightAt(T, x), Track.heightAt(T, x + 1.6), Track.heightAt(T, x - 0.8)), y = sulk ? Track.heightAt(T, x) + 0.36 : road + over + Math.sin(s.t * 2.6) * 0.16; s.y += (y - s.y) * Math.min(1, dt * (sulk ? 2.4 : 4.5));
    // the parcel falls off a little after the middle of the way
    if (s.on && s.parcel && e.state === 'on' && s.x > from + (end - from) * 0.55) { s.parcel = false; s.box = { x: s.x, y: s.y - 0.5, vx: s.vx * 0.5, vy: 0, a: 0, down: false }; mood(s, 'panic', 1.7, null); }
    if (s.box && !s.box.down) { const b = s.box; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 3; const q = Track.heightAt(T, b.x) + 0.18; if (b.y < q) { b.y = q; b.down = true; b.a = 0.25; Effects.burst('dropped', { x: b.x, y: b.y }); } }
    // moods and what it says
    if (sulk) { if (s.mood !== 'sulk') mood(s, 'sulk', 1e9, null); }
    else if (e.state === 'lost') { if (s.mood !== 'joy') mood(s, 'joy', 1e9, 'cup'); }
    else if (s.on && s.ahead && lead < -1.5) { s.ahead = false; mood(s, 'panic', 1.8, 'clock'); }
    else if (s.on && !s.ahead && lead > 1.5) { s.ahead = true; mood(s, 'boast', 2, 'snail'); }
    else if (s.t > s.until && s.until) { s.mood = s.ahead ? 'proud' : 'panic'; s.say = null; s.until = 0; s.next = s.t + 3.5; }
    else if (!s.until && s.t > s.next && Math.abs(lead) < 14) mood(s, s.ahead ? 'boast' : 'panic', 1.8, s.ahead ? (Math.floor(s.t) % 2 ? 'cup' : 'snail') : 'clock');
    s.k += ((s.say ? 1 : 0) - s.k) * Math.min(1, dt * 9);
  }
  function mood(s, m, len, say) { s.mood = m; s.until = s.t + len; s.say = say; if (say) s.last = say; }
  function sky(ctx, V, e) {
    const s = S.sky; if (!s) return; if (s.box && s.box.x > V.x0 - 1 && s.box.x < V.x1 + 1) SkyDropArt.box(ctx, s.box.x, s.box.y, s.box.a);
    if (s.x < V.x0 - 2 || s.x > V.x1 + 2) return;
    SkyDropArt.draw(ctx, s.x, s.y, s.t, { mood: s.mood, parcel: s.parcel, ground: s.mood === 'sulk' && e.state === 'won', tilt: s.mood === 'sulk' ? 0.18 : -Math.max(-0.4, Math.min(0.4, s.vx * 0.026)), say: s.k > 0.05 ? s.last : null, k: s.k });
  }

  // behind the machine / over everything
  function draw(ctx, run, V, o) { const e = run.event; if (!e || S.run !== run) return; if (LOOK[e.type]) { if (e.state !== 'lost') wave(ctx, run, V, o.t, e.type); if (e.type === 'rockfall' && e.state === 'on') hop(ctx, run, S.x, o.t, S.power); } else if (e.type === 'race') sky(ctx, V, e); }
  function front(ctx, run, V, o) { const e = run.event; if (!e || S.run !== run || !LOOK[e.type]) return; if (e.state === 'lost') wave(ctx, run, V, o.t, e.type); else if (e.state === 'on') warn(ctx, V, o.t, e.type); }
  // paints what an event will need, before it starts
  function prepare(ctx, track) { const e = track.event; if (e.type === 'race') { for (const mood of SkyDropArt.MOODS) SkyDropArt.draw(ctx, 0, 0, 0, { mood, parcel: true }); for (const s of SkyDropArt.SAYS) SkyDropArt.say(ctx, s, 0, 0, 1); } else if (e.type === 'parcels') for (let i = 0; i < 5; i++) box(ctx, i); else if (LOOK[e.type]) { tumble(ctx, e.type, 0, 1, 0, () => 0, 5); for (let i = 0; i < 6; i++) rock(ctx, i < 3 ? 0.2 + i * 0.05 : 0.42 + H(i * 11) * 0.42); } }
  return { update, draw, front, prepare, box, state: S, reset: () => { S.run = null; } };
})();
