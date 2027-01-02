// Who stands at the hard places and looks on: the giant snail over the slope it has made slippery (forest), the penguin who gives marks at the ski jump (snow), the postman in the hut of a barrier;
// and the small reward of who got past one: the stamp on the load (event 'barPassed', sim/barriers.js). A layer of render/render.js; world metres, y up. Nothing here changes the run.

const Onlookers = (() => {
  const { LINE, W } = Ink, TAU = Math.PI * 2, PUT = 0.95;      // m from the edge of the slime to the middle of the snail
  const { word, tr, num } = BarrierArt, ground = (t, x) => Track.heightAt(t, x), at = (ctx, x, y, fn) => { ctx.save(); ctx.translate(x, y); fn(); ctx.restore(); };
  // the places of a road, found once: { snails: [{ x0, x1: the slime, x }], jumps: [{ x0, edge, land, x: the judge }] }
  const known = new WeakMap();
  function spots(track) {
    let s = known.get(track); if (s && s.n === track.road.length) return s; s = { n: track.road.length, snails: [], jumps: [] }; known.set(track, s); const r = track.road, pits = track.zones.filter((z) => z.type === 'pit'), runs = [];
    for (let i = 0; i < r.length - 1; i++) { if (r[i][2] !== 'glaze') continue; const l = runs[runs.length - 1]; if (l && r[i][0] - l[1] < 0.01) l[1] = r[i + 1][0]; else runs.push([r[i][0], r[i + 1][0]]); }
    for (const q of runs) { if (q[1] - q[0] < 6) continue; const pit = pits.find((z) => z.x0 > q[0] + 4 && z.x0 <= q[1] + 1); if (track.region === 'forest') s.snails.push({ x0: q[0], x1: q[1], x: q[1] + PUT }); else if (pit) s.jumps.push({ x0: q[0], edge: pit.x0, land: pit.x1, x: pit.x1 + 6.5 }); }
    return s;
  }
  // the room they need on the verge: no bush and no meerkat stands there (render/ground.js)
  function places(track) {
    const s = spots(track), out = []; for (const q of track.things) if (q.type === 'gate') out.push({ x: q.x + 1.6, room: 1.5 }, { x: q.len || q.reach ? q.x - q.room / 2 : q.x - 2.6, room: q.max || q.min || q.len || q.reach ? 1.7 : 0.8 });
    for (const q of s.snails) out.push({ x: q.x, room: 3.1 }); for (const q of s.jumps) out.push({ x: q.x, room: 1.6 }); return out;
  }

  const PIC = {
    shell(c) {                                 // the shell of the snail, the post's ribbon with a one on it
      Ink.shape(c, () => Ink.blob(c, [[-1.5, 0.1], [-1.72, 1.1], [-1.1, 2.25], [0.2, 2.62], [1.3, 2.1], [1.6, 1.0], [1.3, 0.05]]), '#d98a5e', () => {
        Ink.oval(c, -0.9, 0.5, 1.6, 1.3, 0.5); c.fillStyle = 'rgba(120,40,110,.2)'; c.fill(); Ink.oval(c, 0.3, 2.15, 0.9, 0.34, -0.15); c.fillStyle = '#f0b287'; c.fill();
      }, 0.075);
      const p = []; for (let i = 0; i <= 44; i++) { const q = i / 44, a = -0.5 - q * TAU * 2.05, r = 1.22 * (1 - q * 0.9); p.push([0.02 + Math.cos(a) * r, 1.22 + Math.sin(a) * r * 0.94]); }
      Ink.curve(c, p); Ink.stroke(c, '#9a4f45', 0.13); Ink.curve(c, p.map((q) => [q[0] - 0.05, q[1] + 0.07])); Ink.stroke(c, '#f6c79a', 0.055);
      for (const s of [-1, 1]) { Ink.poly(c, [[0.62 + s * 0.03, 0.72], [0.62 + s * 0.26, 0.2], [0.62 + s * 0.14, 0.26], [0.62 + s * 0.04, 0.17]], 0.02); Ink.ink(c, '#2f6fc9', 0.045); } Ink.star(c, 0.62, 0.86, 0.4, 12, 0.82); Ink.ink(c, '#3f8fe0', 0.05); Ink.circle(c, 0.62, 0.86, 0.25); Ink.ink(c, '#fff6e2', 0.04); c.save(); c.translate(0.62, 0.85); c.scale(-1, 1); word(c, '1', 0, 0, 0.36); c.restore();      // the whole snail is turned round
    },
    foot(c) {
      Ink.shape(c, () => Ink.blob(c, [[-2.75, -0.06], [-2.5, 0.12], [-1.5, 0.5], [0.4, 0.62], [1.6, 0.66], [2.2, 0.5], [2.3, 0.02], [1.9, -0.08]]), '#ecd39a', () => { c.beginPath(); for (let x = -2.2; x < 2.2; x += 0.34) { c.moveTo(x, 0.02); c.lineTo(x + 0.1, 0.16); } Ink.stroke(c, '#c99f68', 0.05); c.fillStyle = 'rgba(190,120,90,.28)'; c.fillRect(-3, -0.1, 6, 0.16); }, 0.07);
    },
    chair(c) {                                 // the judge's high chair
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.62, -0.3); c.lineTo(s * 0.34, 1.9); Ink.stroke(c, LINE, 0.17); Ink.stroke(c, '#c98a52', 0.085); } c.beginPath(); for (const y of [0.35, 0.85, 1.35]) { const w = 0.6 - y * 0.13; c.moveTo(-w, y); c.lineTo(w, y); } Ink.stroke(c, LINE, 0.13); Ink.stroke(c, '#e0a868', 0.06);
      Ink.box(c, -0.52, 1.82, 0.52, 2.0, 0.04); Ink.ink(c, RED, 0.05); Ink.box(c, 0.36, 1.95, 0.48, 2.75, 0.04); Ink.ink(c, '#c98a52', 0.045);
    },
    judge(c) {                                 // a penguin with a whistle, a scarf and glasses
      for (const x of [-0.13, 0.13]) { Ink.oval(c, x, 0.03, 0.14, 0.06); Ink.ink(c, '#ff9d3a', 0.035); }
      Ink.shape(c, () => Ink.oval(c, 0, 0.58, 0.36, 0.56), '#48578c', () => { Ink.oval(c, -0.09, 0.5, 0.27, 0.47); c.fillStyle = '#ffffff'; c.fill(); Ink.oval(c, -0.12, 0.89, 0.2, 0.16); c.fill(); }, W);
      Ink.box(c, -0.3, 0.64, 0.3, 0.76, 0.05); Ink.ink(c, RED, 0.04); Ink.box(c, 0.12, 0.36, 0.26, 0.7, 0.04); Ink.ink(c, RED, 0.04);
      Ink.poly(c, [[-0.24, 0.9], [-0.52, 0.82], [-0.24, 0.76]], 0.02); Ink.ink(c, '#ff9d3a', 0.035); for (const x of [-0.24, -0.02]) { Ink.circle(c, x, 0.96, 0.095); Ink.ink(c, '#eaf8ff', 0.04); Ink.circle(c, x - 0.03, 0.95, 0.035); c.fillStyle = LINE; c.fill(); }
      Ink.box(c, -0.26, 1.05, 0.26, 1.27, 0.08); Ink.ink(c, '#2f6fc9', 0.045); Ink.box(c, -0.44, 1.03, -0.1, 1.11, 0.03); Ink.ink(c, '#214f9c', 0.035);
    },
    paddle(c, on) { Ink.box(c, -0.05, -0.55, 0.05, 0.1, 0.02); Ink.ink(c, '#c98a52', 0.04); Ink.box(c, -0.58, 0, 0.58, 0.8, 0.1); Ink.ink(c, on ? '#ffe45a' : '#fff6e2', W); Ink.box(c, -0.5, 0.08, 0.5, 0.72, 0.06); Ink.stroke(c, on ? '#e8973a' : '#aab4c6', 0.035); if (!on) for (let i = -1; i < 2; i++) { Ink.circle(c, i * 0.24, 0.4, 0.06); c.fillStyle = '#aab4c6'; c.fill(); } },
    flag(c, k) { c.beginPath(); c.moveTo(0, -0.2); c.lineTo(0, 1.5); Ink.stroke(c, LINE, 0.1); Ink.stroke(c, '#fff6e2', 0.045); Ink.poly(c, [[0.02, 1.48], [0.02, 0.98], [0.62, 1.23]], 0.03); Ink.ink(c, k ? '#3f8fe0' : RED, 0.045); },
    // the postman behind the window of the hut: he waits with his mug, or salutes
    guard(c, how) {                            // how: '' with his mug, 1 he salutes, 'i' his hands are free for KEEP
      const salute = how === 1; c.beginPath(); c.rect(-0.33, 0.69, 0.66, 0.5); c.save(); if (!salute) c.clip(); else { c.rect(-0.6, 0.69, 1.2, 1); c.clip(); }
      const y = salute ? 0.98 : 0.9; Ink.box(c, -0.28, 0.5, 0.2, y - 0.1, 0.1); Ink.ink(c, '#2f6fc9', 0.045); Ink.circle(c, -0.04, y, 0.16); Ink.ink(c, '#ffd2a6', 0.045); Ink.box(c, -0.21, y + 0.05, 0.12, y + 0.19, 0.06); Ink.ink(c, '#2f6fc9', 0.04); Ink.box(c, -0.29, y + 0.04, -0.05, y + 0.1, 0.02); Ink.ink(c, '#214f9c', 0.03);
      c.beginPath(); for (const x of [-0.12, 0]) { c.moveTo(x, y + 0.01); c.lineTo(x, y - 0.025); } Ink.stroke(c, LINE, 0.04); c.beginPath(); c.moveTo(-0.17, y - 0.07); c.quadraticCurveTo(-0.1, y - 0.03, -0.06, y - 0.07); c.quadraticCurveTo(-0.01, y - 0.03, 0.05, y - 0.07); Ink.stroke(c, '#f4eee2', 0.06);
      if (salute) { c.beginPath(); c.moveTo(0.18, y - 0.2); c.lineTo(0.4, y - 0.04); c.lineTo(0.14, y + 0.1); Ink.stroke(c, LINE, 0.16); Ink.stroke(c, '#2f6fc9', 0.085); Ink.circle(c, 0.13, y + 0.1, 0.055); Ink.ink(c, '#ffd2a6', 0.03); } c.restore();
      Ink.box(c, -0.44, 0.56, 0.44, 0.68, 0.02); Ink.ink(c, '#a86a3c', 0.045); if (!how) { Ink.box(c, 0.16, 0.68, 0.3, 0.83, 0.02); Ink.ink(c, '#ffffff', 0.035); c.beginPath(); c.arc(0.31, 0.755, 0.045, -1.3, 1.3); Ink.stroke(c, LINE, 0.03); }
    },
    pot(c) {                                   // the teapot, its spout to the left
      c.beginPath(); c.arc(0.2, 0.02, 0.12, -1.7, 1.5); Ink.stroke(c, LINE, 0.085); Ink.stroke(c, '#3f8fe0', 0.04); Ink.poly(c, [[-0.1, -0.1], [-0.34, 0.1], [-0.27, 0.14], [-0.08, 0.06]], 0.02); Ink.ink(c, '#3f8fe0', 0.035); Ink.oval(c, 0, 0, 0.2, 0.17); Ink.ink(c, '#3f8fe0', 0.04); Ink.box(c, -0.1, 0.13, 0.1, 0.18, 0.02); Ink.ink(c, '#2f6fc9', 0.03); Ink.circle(c, 0, 0.22, 0.04); Ink.ink(c, '#ffd23f', 0.025); Ink.oval(c, -0.06, 0.05, 0.06, 0.04); c.fillStyle = '#bfe0ff'; c.fill();
    },
    mug(c) { Ink.box(c, -0.08, 0, 0.08, 0.17, 0.02); Ink.ink(c, '#ffffff', 0.035); c.beginPath(); c.arc(0.09, 0.085, 0.045, -1.3, 1.3); Ink.stroke(c, LINE, 0.03); },
    news(c) {                                  // the newspaper, the lighthouse on its first page
      Ink.box(c, -0.36, -0.2, 0.36, 0.2, 0.02); Ink.ink(c, '#fffaf0', 0.04); c.beginPath(); c.moveTo(0, -0.18); c.lineTo(0, 0.18); Ink.stroke(c, '#b9b0c4', 0.025); c.beginPath(); for (const y of [0.02, -0.05, -0.12]) { c.moveTo(-0.3, y); c.lineTo(-0.06, y); c.moveTo(0.2, y); c.lineTo(0.3, y); } Ink.stroke(c, '#8d86a0', 0.022); Ink.box(c, -0.3, 0.07, -0.06, 0.14); c.fillStyle = LINE; c.fill(); Ink.poly(c, [[0.07, -0.13], [0.16, -0.13], [0.14, 0.1], [0.09, 0.1]], 0.005); c.fillStyle = RED; c.fill(); Ink.circle(c, 0.115, 0.12, 0.03); c.fillStyle = '#ffd23f'; c.fill();
      for (const x of [-0.35, 0.35]) { Ink.circle(c, x, -0.03, 0.055); Ink.ink(c, '#ffd2a6', 0.03); }
    },
    letter(c, n) { Ink.box(c, -0.19, 0, 0.19, 0.1, 0.01); Ink.ink(c, '#fffaf0', 0.03); if (n) { Ink.circle(c, 0.07, 0.055, 0.035); c.fillStyle = RED; c.fill(); } },
    lens(c) { c.beginPath(); c.moveTo(0.14, -0.14); c.lineTo(0.3, -0.34); Ink.stroke(c, LINE, 0.11); Ink.stroke(c, '#a86a3c', 0.055); Ink.circle(c, 0, 0, 0.2); Ink.ink(c, '#eaf8ff', 0.05); Ink.circle(c, 0, 0, 0.17); Ink.stroke(c, '#ffd23f', 0.035); },
    stamp(c, text) { Ink.box(c, -0.98, -0.36, 0.98, 0.36, 0.14); c.fillStyle = 'rgba(255,246,226,.95)'; c.fill(); Ink.stroke(c, '#c9281f', 0.085); Ink.box(c, -0.87, -0.25, 0.87, 0.25, 0.07); Ink.stroke(c, '#c9281f', 0.03); word(c, text, 0, 0, 0.36, '#c9281f', null, 1.6); }
  };
  const RED = '#e8463a', BOX = { shell: [-1.8, 0, 1.7, 2.72], foot: [-2.85, -0.14, 2.4, 0.74], chair: [-0.78, -0.4, 0.78, 2.84], judge: [-0.58, -0.06, 0.44, 1.34], paddle: [-0.66, -0.62, 0.66, 0.88], flag: [-0.1, -0.25, 0.7, 1.58], guard: [-0.5, 0.52, 0.56, 1.3], pot: [-0.4, -0.22, 0.38, 0.3], mug: [-0.12, -0.03, 0.18, 0.2], news: [-0.44, -0.25, 0.44, 0.25], letter: [-0.23, -0.03, 0.23, 0.14], lens: [-0.24, -0.42, 0.38, 0.24], stamp: [-1.06, -0.44, 1.06, 0.44] };
  const keep = (kind, arg = '') => Sprites.get('look|' + kind + arg, BOX[kind], (c) => PIC[kind](c, arg)), pic = (ctx, kind, arg) => Sprites.put(ctx, keep(kind, arg));

  // ---------- the giant snail: asleep over the edge; it wakes up when somebody hangs on the rope or is nearly up, looks him in the face, and is very proud of its work ----------
  const S = { wake: 0, bow: 0, track: null, marks: [], score: null, scoreAt: 0, vy: 0, a: 0, air: false };
  function snail(ctx, q, o) {
    const t = o.t, k = Utils.smooth(S.wake), y = ground(o.run.track, q.x), m = o.m, blink = k > 0.9 && (t % 2.7 < 0.13 || (t % 8.1 > 0.3 && t % 8.1 < 0.42));
    ctx.save(); ctx.translate(q.x, y); ctx.scale(-1, 1);      // it looks to the left: here its head is on the right
    pic(ctx, 'foot'); ctx.save(); ctx.scale(1, 1 + Math.sin(t * (1.3 + k)) * 0.012); pic(ctx, 'shell'); ctx.restore();
    const bow = S.bow > 0 ? Math.sin(Math.min(1, S.bow / 1.2) * Math.PI) : 0, hx = 2.72 + k * 0.1 + bow * 0.3, hy = 0.5 + k * 1.18 - bow * 0.55 + Math.sin(t * 1.7) * 0.03, neck = [[1.5, 0.34], [2.25 + k * 0.25, 0.3], [hx - 0.1, hy * 0.72], [hx, hy]];
    Ink.tube(ctx, neck, 0.6, '#ecd39a', LINE, 0.085);
    // the eyes on their stalks, the far one first
    const lx = q.x - m.x, ly = m.y + 0.6 - (y + hy + 0.9), l = Math.hypot(lx, ly) || 1;
    for (const s of [1, 0]) {
      const sway = Math.sin(t * 1.9 + s * 2) * 0.05, ex = hx + 0.14 - s * 0.42 + sway, ey = hy + 0.32 + k * 0.62 + s * 0.1, r = 0.27; ctx.beginPath(); ctx.moveTo(hx - 0.02 - s * 0.24, hy + 0.1); ctx.quadraticCurveTo(hx - s * 0.3, hy + 0.4, ex, ey - 0.06); Ink.stroke(ctx, LINE, 0.25); Ink.stroke(ctx, '#ecd39a', 0.14);
      Ink.circle(ctx, ex, ey, r); Ink.ink(ctx, '#ffffff', 0.055);
      const shut = blink ? 1 : 1 - k * 0.72, edge = ey + r - 2 * r * shut; if (shut < 0.9) { const px = ex + Utils.clamp(lx / l, -1, 1) * 0.1, py = Math.min(ey + Utils.clamp(ly / l, -1, 1) * 0.1, edge - 0.08); Ink.circle(ctx, px, py, 0.12); ctx.fillStyle = LINE; ctx.fill(); Ink.circle(ctx, px - 0.03, py + 0.04, 0.04); ctx.fillStyle = '#fff'; ctx.fill(); }
      const a = Math.asin(Utils.clamp((edge - ey) / r, -1, 1)); ctx.beginPath(); ctx.arc(ex, ey, r, a, Math.PI - a); ctx.closePath(); Ink.ink(ctx, '#d9b777', 0.055);      // a proud lid
    }
    // the head, its chin up, with a smile that knows
    Ink.oval(ctx, hx + 0.12, hy, 0.52, 0.4, 0.12 + k * 0.16); Ink.ink(ctx, '#ecd39a', 0.07); Ink.oval(ctx, hx + 0.05, hy - 0.16, 0.13, 0.085); ctx.fillStyle = 'rgba(232,110,90,.5)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + 0.56, hy - 0.02 + k * 0.05); ctx.quadraticCurveTo(hx + 0.34, hy - 0.16 - 0.12 * k, hx + 0.08, hy + 0.04 * k); ctx.moveTo(hx + 0.02, hy + 0.1 * k - 0.03); ctx.lineTo(hx + 0.13, hy - 0.07 + 0.05 * k); Ink.stroke(ctx, LINE, 0.06);
    ctx.restore();
    if (k < 0.4) for (let i = 0; i < 2; i++) { const z = (t * 0.35 + i * 0.5) % 1; ctx.globalAlpha = Math.sin(z * Math.PI) * (1 - k * 2.5); word(ctx, 'z', q.x - 2.7 - z * 0.5, y + 1.6 + z * 0.9, 0.3 + z * 0.16, '#ffffff', LINE); ctx.globalAlpha = 1; }
  }
  // what it leaves behind: a silver band from the slime to its tail, and a little before the foot of the hill
  function trail(ctx, V, o, q) {
    const T = o.run.track; for (const [a, b] of [[q.x1 - 0.1, q.x + 2.5]]) { const x0 = Math.max(a, V.x0 - 1), x1 = Math.min(b, V.x1 + 1); if (x1 <= x0) continue; const n = Math.ceil((x1 - x0) / 0.5), P = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; P.push([x, ground(T, x)]); }
      ctx.beginPath(); P.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1] + 0.02)); for (let i = P.length - 1; i >= 0; i--) ctx.lineTo(P[i][0], P[i][1] - 0.13 - 0.1 * Ink.noise(P[i][0] * 1.7, 4)); ctx.closePath(); ctx.fillStyle = '#d3efd2'; ctx.fill(); Ink.stroke(ctx, '#5f9f86', 0.035);
      ctx.beginPath(); P.forEach((p, i) => ctx[i % 3 ? 'lineTo' : 'moveTo'](p[0], p[1] - 0.05)); Ink.stroke(ctx, '#ffffff', 0.045); }
  }

  // ---------- the ski jump: small flags up to the edge, and the judge behind the landing ----------
  function jump(ctx, V, o, q) {
    const T = o.run.track; for (let x = q.edge - 0.7, i = 0; x > q.x0; x -= 4, i++) if (x > V.x0 - 1 && x < V.x1 + 1) Sprites.at(ctx, keep('flag', i % 2), x, ground(T, x), 0, i ? 1 : 1.35, o.quality ? Math.sin(o.t * 3.1 + i) * 0.05 : 0);
    if (q.x < V.x0 - 2 || q.x > V.x1 + 2) return; const y = ground(T, q.x), on = S.score !== null, k = on ? Math.min(1, (o.t - S.scoreAt) / 0.16) : 0, hop = on ? Math.abs(Math.sin(Math.min(1, (o.t - S.scoreAt) / 0.5) * Math.PI)) * 0.14 : 0;
    at(ctx, q.x, y, () => pic(ctx, 'chair')); at(ctx, q.x - 0.06, y + 1.97 + hop, () => pic(ctx, 'judge'));
    const px = q.x - 0.62, py = y + 2.45 + k * 0.95 + hop, a = on ? -0.06 : 0.35; ctx.beginPath(); ctx.moveTo(q.x - 0.26, y + 2.6 + hop); ctx.lineTo(px + 0.02, py - 0.36); Ink.stroke(ctx, LINE, 0.19); Ink.stroke(ctx, '#48578c', 0.1);
    at(ctx, px, py, () => { ctx.rotate(a); pic(ctx, 'paddle', on ? 1 : ''); if (on) word(ctx, num(S.score, 1), 0, 0.4, 0.62, LINE, null, 0.95); });
  }
  // marks out of ten: a soft landing, a level machine; nobody gets less than a five, he likes courage
  function look(run, m, t) {
    const q = spots(run.track).jumps[0]; if (!q) return; if (m.x < q.edge - 2) { S.score = null; S.air = false; return; } if (m.x > q.edge && m.airTime > 0.1) { S.air = true; S.vy = m.vy; S.a = m.a; return; }
    if (S.air && S.score === null && m.grounded && m.x > q.land - 0.5 && run.over !== 'failed') { const tilt = Math.abs(Utils.angle(S.a - Track.slopeAt(run.track, m.x))); S.score = Math.round(Utils.clamp(10.3 - Math.max(0, -S.vy - 4) * 0.35 - tilt * 3.2, 5, 10) * 2) / 2; S.scoreAt = t; }
  }

  // ---------- the layer ----------
  const STAMP = 0.46; let stamps = [], waiting = [];      // s
  if (typeof Events !== 'undefined') Events.on('barPassed', (e) => { waiting.push(e.kind); });
  const reset = (track) => { S.track = track; S.wake = S.bow = 0; S.score = null; S.air = false; stamps = []; waiting = []; };
  function update(run, m, dt, t) {
    if (S.run !== run) { S.run = run; reset(run.track); } const s = spots(run.track);
    for (const q of s.snails) { const rope = run.gadget && run.gadget.rope && m.x > q.x0 - 9, near = m.x > q.x1 - 13 && m.x < q.x + 11, want = (rope && m.x < q.x + 11) || (near && m.x > q.x0 + 4) ? 1 : 0; if (m.x < q.x0 - 14 || m.x > q.x + 16) continue; S.wake += Utils.clamp(want - S.wake, -dt * 0.5, dt * 1.6); }
    S.bow = Math.max(0, S.bow - dt); look(run, m, t);
    for (const k of waiting) { stamps.push({ t, kind: k }); if (k === 'glaze') S.bow = 1.2; } waiting.length = 0; while (stamps.length && t - stamps[0].t > STAMP) stamps.shift();
  }
  const seen = (q, V, d) => q > V.x0 - d && q < V.x1 + d;
  function back(ctx, V, o) { const s = spots(o.run.track); for (const q of s.jumps) if (q.x0 < V.x1 + 1 && q.x + 3 > V.x0) jump(ctx, V, o, q); }
  function far(ctx, V, o) { for (const q of spots(o.run.track).snails) if (seen(q.x, V, 3.4)) snail(ctx, q, o); }      // behind the verge: its foot is in the grass, and the post with the hook before it
  function road(ctx, V, o) { for (const q of spots(o.run.track).snails) if (q.x1 < V.x1 + 1 && q.x + 3 > V.x0) trail(ctx, V, o, q); }
  // the stamp falls on the load and is gone again at once
  function front(ctx, V, o) {
    for (const s of stamps) { const k = (o.t - s.t) / STAMP; if (k < 0 || k > 1) continue; const g = o.m.g, p = o.m.toWorld(g.bed.x0 + (g.bed.x1 - g.bed.x0) * 0.42, g.bed.y + 0.5), z = 0.74 + Math.max(0, 1 - k * 5) * 0.5; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(o.m.a + 0.16); ctx.scale(z, z); ctx.globalAlpha = Math.min(1, k * 8, (1 - k) * 4); pic(ctx, 'stamp', tr('PASSED')); ctx.restore(); }
  }
  // a barrier that only stops: its keeper does something small while one waits, another thing at every barrier. t: s
  const KEEP = [
    (ctx, t) => {                              // he pours himself tea; it is never enough
      const k = t % 4.2, on = k > 0.7 && k < 2.9 ? 1 : 0, a = Utils.smooth(Math.min(1, Math.max(0, k - 0.3) / 0.4)) * Utils.smooth(Math.min(1, Math.max(0, 3.4 - k) / 0.4)), px = 0.47 - a * 0.04, py = 0.85 + a * 0.28;
      at(ctx, 0.04, 0.69, () => pic(ctx, 'mug')); if (on) { ctx.beginPath(); ctx.moveTo(px - 0.3, py - 0.06); ctx.quadraticCurveTo(0.06, 1.0, 0.045, 0.84); Ink.stroke(ctx, LINE, 0.07); Ink.stroke(ctx, '#c9762e', 0.04); } at(ctx, px, py, () => { ctx.rotate(a * 0.62); pic(ctx, 'pot'); });
      if (!on) for (let i = 0; i < 2; i++) { const z = (t * 0.7 + i * 0.5) % 1; ctx.globalAlpha = Math.sin(z * Math.PI) * 0.8; ctx.beginPath(); ctx.arc(0.02 + i * 0.06 + Math.sin(z * 5) * 0.03, 0.92 + z * 0.3, 0.045, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = 1; }
    },
    (ctx, t) => {                              // he stamps letters, one after another
      const k = t % 1.1, hit = k > 0.42, y = 0.84 + (k < 0.42 ? Math.sin(k / 0.42 * Math.PI) * 0.34 : k < 0.6 ? 0 : Math.min(1, (k - 0.6) * 4) * 0.06), go = Math.max(0, k - 0.8) / 0.3;
      if (go) at(ctx, 0.02 + (1 - go) * 0.5, 0.68, () => pic(ctx, 'letter')); at(ctx, 0.02 - go * 0.5, 0.68, () => pic(ctx, 'letter', hit ? 1 : ''));
      ctx.beginPath(); ctx.moveTo(0.24, 0.84); ctx.lineTo(0.12, y + 0.1); Ink.stroke(ctx, LINE, 0.13); Ink.stroke(ctx, '#2f6fc9', 0.07); Ink.box(ctx, 0.02, y - 0.03, 0.16, y + 0.05, 0.01); Ink.ink(ctx, RED, 0.03); Ink.box(ctx, 0.06, y + 0.04, 0.12, y + 0.15, 0.01); Ink.ink(ctx, '#a86a3c', 0.03); Ink.circle(ctx, 0.1, y + 0.15, 0.055); Ink.ink(ctx, '#ffd2a6', 0.03);
    },
    (ctx, t, q, o, x) => {                     // he looks at the load through a very big glass
      const l = o.m.toWorld((o.m.g.bed.x0 + o.m.g.bed.x1) / 2, o.m.g.bed.y + 0.3), dx = l[0] - x, dy = l[1] - q.y - 1, d = Math.hypot(dx, dy) || 1, a = -0.17 + Math.sin(t * 1.3) * 0.07, b = 0.93 + Math.sin(t * 2.1) * 0.03, shut = t % 3.1 < 0.14;
      ctx.beginPath(); ctx.moveTo(0.16, 0.74); ctx.lineTo(a + 0.27, b - 0.28); Ink.stroke(ctx, LINE, 0.13); Ink.stroke(ctx, '#2f6fc9', 0.07); at(ctx, a, b, () => pic(ctx, 'lens'));
      Ink.circle(ctx, a, b, 0.12); Ink.ink(ctx, shut ? '#ffd2a6' : '#ffffff', 0.025); if (shut) { ctx.beginPath(); ctx.moveTo(a - 0.1, b); ctx.lineTo(a + 0.1, b); Ink.stroke(ctx, LINE, 0.03); } else { Ink.circle(ctx, a + dx / d * 0.055, b + dy / d * 0.055, 0.058); ctx.fillStyle = LINE; ctx.fill(); }
    },
    (ctx, t) => {                              // he reads the paper, and looks over it when he thinks that nobody sees
      const k = t % 4.6, low = Utils.smooth(Math.min(1, Math.max(0, k - 2.6) / 0.25)) * Utils.smooth(Math.min(1, Math.max(0, 4.5 - k) / 0.25)); at(ctx, -0.03, 0.98 - low * 0.2, () => { ctx.rotate(Math.sin(t * 2.3) * 0.03); pic(ctx, 'news'); });
    }
  ];
  const plain = (q) => !(q.max || q.min || q.len || q.reach);
  // which of them: the number of the road and of the barrier on it
  const habit = (run, q) => { const n = Math.floor((parseInt(String(run.track.id).replace(/\D+/g, ''), 10) || Math.round(q.x / 40)) / 2); return (n + run.bars.filter((k) => k.type === 'gate' && plain(k) && k.x < q.x).length) % KEEP.length; };
  function guard(ctx, x, y, q, o, salute) { const k = !salute && plain(q) ? habit(o.run, q) : -1; at(ctx, x, y, () => { pic(ctx, 'guard', salute ? 1 : k < 0 ? '' : 'i'); if (k >= 0) KEEP[k](ctx, o.t, q, o, x);
    if (o.run.track.airless) { const h = salute ? 0.98 : 0.9; Ink.circle(ctx, -0.04, h + 0.03, 0.25); ctx.fillStyle = 'rgba(214,240,255,.28)'; ctx.fill(); Ink.stroke(ctx, '#eaf8ff', 0.035); ctx.beginPath(); ctx.arc(-0.04, h + 0.03, 0.18, 1.9, 2.8); Ink.stroke(ctx, '#ffffff', 0.04); } }); }      // the glass bowl of the Moon
  function plan(c, run) {
    const s = spots(run.track), l = [], add = (k, a) => l.push(() => pic(c, k, a)); if (s.snails.length) { add('foot'); add('shell'); } if (s.jumps.length) { add('chair'); add('judge'); add('paddle'); add('paddle', 1); add('flag', 0); add('flag', 1); }
    if (run.bars.some((q) => q.type === 'gate')) { add('guard'); add('guard', 1); if (run.bars.some((q) => q.type === 'gate' && plain(q))) { add('guard', 'i'); for (const k of ['pot', 'mug', 'news', 'letter', 'lens']) add(k); add('letter', 1); } } if (run.bars.length || (run.hard || []).length) add('stamp', tr('PASSED')); return l;
  }
  Render.add({ reset, update, far, back, road, front, plan });
  return { places, spots, guard, state: S };
})();
