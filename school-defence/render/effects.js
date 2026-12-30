'use strict';

// School Defence — what flashes, flies and shakes for a moment, made from the events of the rules: dust, stars, chips of
// wood, drops, the parts on their way to the counter, a few numbers, the small shake for heavy things. Only pictures: the
// sounds are in ui/sounds.js, the messages in game.js. View calls tick() once a frame, then draw(), over() for what is seen
// over the dark of the night too (a piece with top: true), and words().

const Effects = (() => {
  const { C, INK, TAU, clamp, out, puff, star } = Art.kit;
  const MOST = 170;                       // pieces at once; the oldest go first
  const BIG_HIT = 100;                    // damage that is worth a number
  let list = [], words = [], pops = 0, power = 0, shakeT = 0, knocks = [0, 0, 0, 0, 0], flash = 0, dusk = 0;
  const r = (a, b) => a + Math.random() * (b - a);
  const u = () => View.geo.s;             // px of an art unit
  const seen = () => !!S && !!View.geo && !!View.ctx;
  const E = (type, fn) => GameEvents.on(type, (d) => { if (seen()) fn(d); });

  function add(o) { o.t = -(o.wait || 0); list.push(o); if (list.length > MOST) list.splice(0, list.length - MOST); return o; }
  function clear() { list = []; words = []; pops = 0; power = 0; flash = 0; dusk = 0; knocks = [0, 0, 0, 0, 0]; }
  function shake(p) { power = Math.min(9, Math.max(power, p)); }

  // ---------- the pieces ----------
  // n of them from (x, y) in px, thrown up and to the sides; v: how fast, in art units a second
  function burst(type, n, x, y, v, more) {
    const s = u();
    for (let i = 0; i < n; i++) {
      const a = r(0, TAU);
      add(Object.assign({ type, x: x + Math.cos(a) * 6 * s, y: y + Math.sin(a) * 4 * s, vx: Math.cos(a) * r(0.4, 1) * v * s, vy: (-r(0.5, 1) * v + Math.sin(a) * v * 0.2) * s, g: 420 * s, T: r(0.35, 0.6), r: r(4, 7), rot: r(0, 6), spin: r(-9, 9) }, more));
    }
  }
  function dust(x, y, n = 4, size = 9) { for (let i = 0; i < n; i++) { const d = i / Math.max(1, n - 1) * 2 - 1; add({ type: 'puff', x: x + d * 16 * u(), y: y - 2 * u(), vx: d * 60 * u(), vy: -r(8, 24) * u(), g: 0, T: r(0.35, 0.55), r: r(0.7, 1.1) * size }); } }
  function word(text, x, y, o = {}) {
    words.push(Object.assign({ text, x, y, t: 0, T: 0.95, size: 19, colour: '#ffffff' }, o));
    if (words.length > 12) words.shift();
  }
  // Numbers: one for each lane at a time, that counts up while more comes, not a pile of them. Parts go before damage.
  const COUNT_ON = 0.3, COUNT_MAX = 1.8;                    // s: a number that grows is as fresh as after so long; … it lives no longer than this
  function count(lane, what, n, x, y) {
    const w = words.find((q) => q.lane === lane), gold = what === 'parts', of = (v) => (gold ? '+' : '') + I18N.num(Math.round(v));
    if (w && w.t < w.T * 0.8) {
      if (w.what === 'parts' && !gold) return;
      w.n = w.what === what ? w.n + n : n;
      if (w.what !== what) { w.what = what; w.colour = '#a8f07a'; w.live = 0; }
      w.text = of(w.n);
      if (w.live < COUNT_MAX) w.t = Math.min(w.t, COUNT_ON);
      return;
    }
    if (w) words.splice(words.indexOf(w), 1);
    word(of(n), x, y, { colour: gold ? '#a8f07a' : '#ffe27a', lane, what, n, live: 0 });
  }
  const land = (x, y) => dust(x, y, 4, 8);

  // parts fly out of a zombie, hang for a moment and go to the counter
  let nut = null, nutKey = '';
  function parts(n, x, y) {
    const box = Dom.$('hParts'), to = box ? box.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
    const many = clamp(Math.round(n / 4), 1, 6), s = u();
    for (let i = 0; i < many; i++) add({ type: 'nut', top: true, x, y: y - 40 * s, px: x + r(-34, 34) * s, py: y - r(55, 95) * s, tx: to.left + to.height * 0.55, ty: to.top + to.height * 0.6, T: 0.75, wait: i * 0.05 });
  }

  // day 28: a box of parts comes over the fence, lands near the school and is empty at once
  function box(n) {
    const p = View.toPx(1, 1.6), s = u();
    add({ type: 'box', top: true, x: p.x + 330 * s, y: View.geo.field.y - 30 * s, tx: p.x, ty: p.y, T: 0.85 });
    add({ type: 'later', wait: 0.85, T: 0.01, fn: () => {
      dust(p.x, p.y, 8, 13); shake(4); burst('chip', 9, p.x, p.y - 22 * s, 260, { fill: '#d9a056', T: 0.6 });
      word('+' + n, p.x, p.y - 60 * s, { size: 30, T: 1.6, colour: '#ffe27a' });
      for (let i = 0; i < 3; i++) parts(24, p.x + (i - 1) * 26 * s, p.y);
    } });
  }
  E('supplies', (d) => box(d.n));
  function flyBox(p, k) {
    const ctx = View.ctx;
    View.at(Util.lerp(p.x, p.tx, k), Util.lerp(p.y, p.ty, k * k) - Math.sin(k * Math.PI) * 50 * u());
    ctx.rotate((1 - k) * 2.2);
    ctx.fillStyle = '#d9a056'; ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.rect(-27, -44, 54, 42); ctx.fill();
    ctx.fillStyle = '#f3cf8d'; ctx.fillRect(-27, -44, 54, 11); ctx.fillStyle = '#e5484d'; ctx.fillRect(-5, -44, 10, 42);
    ctx.stroke(); ctx.beginPath(); ctx.moveTo(-27, -33); ctx.lineTo(27, -33); ctx.stroke();
  }

  // ---------- what makes them ----------
  const at = (z) => View.headPx(z);
  E('hit', (d) => {
    const b = at(d.z), y = b.y - b.tall * 0.55;
    if (S.weather.night && !zombieVisible(d.z)) Light.flash(d.z);
    if (d.kind === 'heavy') { burst('star', 5, b.x, y, 210, { fill: '#ffffff' }); shake(2.5); }
    else if (d.kind === 'light') burst('dot', 3, b.x + r(-4, 4), y, 120, { fill: d.damage < 10 ? '#d8f05a' : '#ffffff', T: 0.28 });
    else if (d.kind === 'splash') burst('drop', 3, b.x, y, 130, { fill: d.z.foamUntil > S.time ? '#ffffff' : '#9fdcf5', r: 4.5, T: 0.32 });
    if (d.damage >= BIG_HIT && slams[d.z.lane] !== S.time) count(d.z.lane, 'damage', d.damage, b.x, b.y - b.tall);
  });
  E('stumble', (d) => { const b = at(d.z); burst('star', 4, b.x, b.y - b.tall * 0.85, 170, { T: 0.5 }); add({ type: 'bonk', x: b.x, y: b.y - b.tall * 0.78, T: 0.2 }); if (d.z.boss) shake(2); });
  E('interrupt', (d) => { const b = at(d.z); if (d.what === 'balloon' && !d.z.boss) popped(b.x, b.y - b.tall * 0.8); burst('star', 7, b.x, b.y - b.tall * 0.8, 240, { r: 7 }); if (d.z.boss) { shake(4); add({ type: 'bonk', x: b.x, y: b.y - b.tall * 0.8, T: 0.3, big: 2.2 }); } });
  // what covered it flies off: a bucket, a sign, a helmet, a cart
  E('armourBreak', (d) => {
    const b = at(d.z), low = d.what === 'cart' || d.what === 'digger', y = b.y - b.tall * (low ? 0.3 : 0.85);
    burst('chip', low ? 10 : 6, b.x, y, 260, { fill: d.what === 'sign' ? '#ec5548' : '#a9bccb', T: 0.6 });
    add({ type: 'gear', what: d.what, z: d.z.id, x: b.x, y, vx: r(60, 130) * u(), vy: -r(230, 290) * u(), g: 620 * u(), T: 0.9, rot: 0, spin: r(5, 9), r: d.z.boss ? 2 : 1 });
  });
  // the Magnet: it does not fall, it flies to the generator; of the Digger's bucket a lump
  E('magnet', (d) => {
    const p = View.toPx(d.post.lane, d.post.col + 0.5), b = at(d.z), to = { tx: p.x + 8 * u(), ty: p.y - 74 * u() };
    let g = list.find((q) => q.type === 'gear' && q.z === d.z.id && q.t < 0.05);
    if (!g) g = add({ type: 'gear', what: 'lump', x: b.x, y: b.y - b.tall * 0.4, rot: 0, spin: 8, r: 1.2 });
    Object.assign(g, { vx: undefined, x0: g.x, y0: g.y, T: 0.5, home: true, top: true }, to);
    add({ type: 'pull', x: to.tx, y: to.ty, T: 0.55, r: POSTS.static.b.magnetRange, top: true });
  });
  // a balloon bursts: a star and rags of rubber
  function popped(x, y, fill = C.red) { add({ type: 'bonk', x, y, T: 0.16, big: 1.2, top: true }); burst('rag', 5, x, y, 210, { fill, T: 0.5, r: 5, top: true }); }
  E('skill', (d) => {
    const p = View.toPx(d.post.lane, d.post.col + 0.5);
    if (d.post.kind === 'desk') { add({ type: 'boing', x: p.x + 34 * u(), y: p.y - 34 * u(), T: 0.4 }); shake(1.5); }
    else if (d.post.kind === 'foam') shake(1.5);
  });
  E('push', (d) => { const b = at(d.z); add({ type: 'swish', x: b.x, y: b.y - b.tall * 0.5, T: 0.3 }); });

  // ---------- the bosses and the last morning ----------
  E('bossMove', (d) => {
    const b = at(d.z), y = b.y - b.tall * 0.62;
    if (d.move === 'chord' || d.move === 'speech' || d.move === 'march') {
      for (let i = 0; i < 3; i++) add({ type: 'loud', wait: i * 0.13, x: b.x, y, T: 0.8, fill: d.move === 'chord' ? '#c48cff' : '#ffd24a', top: true });
      if (d.move === 'chord') for (let i = 0; i < 9; i++) add({ type: 'note', wait: i * 0.04, x: b.x, y, vx: -r(140, 520) * u(), vy: r(-170, 170) * u(), g: 0, T: 1, n: i, top: true });
      shake(3);
    } else if (d.move === 'cannon') { for (let i = 0; i < 7; i++) add({ type: 'puff', x: b.x - 70 * u(), y: b.y - 75 * u(), vx: -r(20, 150) * u(), vy: -r(10, 90) * u(), g: 0, T: r(0.5, 0.9), r: r(12, 20) }); shake(4); }
    else if (d.move === 'dig') { burst('clod', 12, b.x - 60 * u(), b.y, 330, { fill: '#8a5a3a', T: 0.7, r: 7 }); shake(3); }
    else if (d.z.kind === 'circus') add({ type: 'zone', kind: 'confetti', x: b.x - 30 * u(), y: b.y - 60 * u(), T: 0.9, r: 0.9 });
  });
  // a stone in time: the best moment of a fight, so it is said
  E('bossCancel', (d) => {
    const b = at(d.z), y = b.y - b.tall * 0.62;
    word(tr('Stopped!'), b.x, y - b.tall * 0.35, { colour: '#ffe27a', size: 28, T: 1.15 });
    add({ type: 'bonk', x: b.x, y, T: 0.28, big: 2.4, top: true });
    burst('star', 9, b.x, y, 330, { r: 8, T: 0.75, top: true });
    shake(4);
  });
  E('bossPart', (d) => {
    const b = at(d.z);
    if (d.part !== 2) return;
    // the parade float comes apart, what is left of the balloons goes up
    dust(b.x, b.y, 10, 20); shake(8); flash = 0.4;
    burst('chip', 22, b.x, b.y - 60 * u(), 430, { fill: '#ffc83d', T: 1, r: 9, top: true });
    const c = [C.red, C.yellow, C.green, C.blue, C.pink];
    for (let i = 0; i < 9; i++) add({ type: 'balloon', wait: i * 0.06, x: b.x + r(-90, 60) * u(), y: b.y - r(60, 150) * u(), vx: r(-25, 25) * u(), vy: -r(90, 170) * u(), g: -40 * u(), T: 2.2, fill: c[i % 5], n: i, top: true });
  });
  E('dawn', () => { flash = 2; shake(5); });
  E('dose', (d) => {
    const b = at(d.z), y = b.y - b.tall * 0.6;
    burst('love', 6, b.x, y, 260, { T: 0.8, g: 60 * u(), top: true });
    add({ type: 'glow2', x: b.x, y, T: 0.35, top: true });
    if (d.left > 0) word(String(d.left), b.x, b.y - b.tall * 1.02, { colour: '#ffb3d6', size: 27, T: 0.7 });
  });
  E('cured', (d) => { const p = Crowd.place(d.z); add({ type: 'zone', kind: 'cure', x: p.x, y: p.y, T: 0.9, r: d.z.boss ? 1.5 : 0.7, top: true }); if (d.z.boss) { flash = 1; for (let i = 0; i < 3; i++) add({ type: 'later', wait: 0.3 + i * 0.35, T: 0.01, fn: () => add({ type: 'zone', kind: 'confetti', x: p.x + r(-160, 60) * u(), y: p.y - r(0, 80) * u(), T: 1.3, r: 1.4, top: true }) }); } });
  E('slip', (d) => { const b = at(d.z); burst('drop', 6, b.x, b.y, 170, { fill: '#dff4ff' }); });
  E('ko', (d) => {
    const b = at(d.z), big = d.z.boss;
    burst('star', big ? 22 : 6, b.x, b.y - b.tall * 0.6, big ? 420 : 230, { r: big ? r(8, 14) : 6, T: big ? 1 : 0.55 });
    dust(b.x, b.y, big ? 9 : 4, big ? 18 : 9);
    if (d.parts > 0) { parts(d.parts, b.x, b.y); count(d.z.lane, 'parts', d.parts, b.x, b.y - b.tall * 0.9); }
    if (big) { shake(9); flash = 0.7; }
  });
  E('splash', (d) => {
    const p = View.toPx(d.lane, d.x);
    add({ type: 'zone', kind: d.kind === 'balloon' || d.kind === 'bag' ? 'splash' : d.kind, x: p.x, y: p.y - View.geo.ch * 0.16, T: 0.55, r: d.r });
    shake(1.2);
  });
  E('zap', (d) => add({ type: 'zap', top: true, T: 0.4, points: d.points.map((q) => { const p = View.toPx(q.lane, q.x); return [p.x, p.y - (45 + (q.y || 0) * ART_CELL_H) * u()]; }) }));
  E('teacher', (d) => {
    const p = View.toPx(d.lane, d.x);
    if (d.id === 'pe') { shake(7); flash = 0.35; } else if (d.id === 'chemistry') { burst('drop', 12, p.x, p.y, 260, { fill: '#93e868', r: 6 }); shake(1.5); } else if (d.id === 'cook') { dust(p.x, p.y, 6, 11); shake(2); } else if (d.id === 'head') { shake(5); flash = 0.25; } else if (d.id === 'physics') flash = 0.2;
  });
  E('build', (d) => { const p = View.toPx(d.post.lane, d.post.col + 0.5); add({ type: 'later', wait: 0.16, T: 0.01, fn: () => { dust(p.x, p.y, 6, 10); shake(1.6); } }); });
  E('upgrade', (d) => { const p = View.toPx(d.post.lane, d.post.col + 0.5); burst('star', 10, p.x, p.y - 40 * u(), 240, { r: 7, T: 0.7 }); add({ type: 'glow', x: p.x, y: p.y, T: 0.5 }); });
  E('sell', (d) => { const p = View.toPx(d.post.lane, d.post.col + 0.5); dust(p.x, p.y, 6, 11); runHome(d.post, p); if (d.parts > 0) { parts(d.parts, p.x, p.y); word('+' + d.parts, p.x, p.y - 70 * u(), { colour: '#a8f07a' }); } });
  E('postFall', (d) => { const p = View.toPx(d.post.lane, d.post.col + 0.5); dust(p.x, p.y, 7, 13); burst('chip', 12, p.x, p.y - 25 * u(), 270, { fill: C.wood, T: 0.7 }); shake(3); runHome(d.post, p); });
  // the pupil of a post runs back into the school
  function runHome(post, p) { if (post.kind !== 'soap' && post.kind !== 'lantern') add({ type: 'run', x: p.x, y: p.y, tx: View.toPx(post.lane, -0.1).x, T: 0.3 + (post.col + 0.5) * 0.3, seed: [4, 3, 9][post.id % 3] }); }
  E('bang', (d) => {
    const t = d.target;
    if (t.kind) { const p = View.toPx(t.lane, t.col + 0.9); burst('chip', 2, p.x, p.y - 40 * u(), 130, { fill: C.wood, T: 0.35, r: 4 }); return; }
    knocks[t.lane] = 1;
    const p = View.toPx(t.lane, 0.12);
    burst('chip', 3, p.x, p.y - 42 * u(), 150, { fill: C.wood, T: 0.4, r: 5 });
    if (t.hp / t.hpMax < BARRICADE_DANGER) shake(1.4);
  });
  E('barricadeBreak', (d) => { const p = View.toPx(d.lane, 0.1); burst('chip', 18, p.x, p.y - 40 * u(), 330, { fill: C.wood, T: 0.8, r: 8 }); dust(p.x, p.y, 8, 14); shake(6); knocks[d.lane] = 1.6; });
  E('repair', (d) => { const p = View.toPx(d.lane, 0.1); for (let i = 0; i < 3; i++) add({ type: 'later', wait: i * 0.13, T: 0.01, fn: () => { knocks[d.lane] = 0.6; burst('star', 3, p.x, p.y - r(25, 60) * u(), 150, { fill: '#ffffff' }); } }); });
  E('through', (d) => { const p = View.toPx(d.lane, 0.1); shake(7); flash = -0.8; add({ type: 'heart', top: true, x: p.x + 10 * u(), y: p.y - 60 * u(), T: 1.3 }); });
  // a door that slams hits everybody at once: the crowd that flies back says it, not a number of five digits
  const slams = [];
  E('slam', (d) => { slams[d.lane] = S.time; const p = View.toPx(d.lane, 0.2); dust(p.x, p.y, 8, 15); });
  E('mop', (d) => { const p = View.toPx(d.z.lane, 0.3); dust(p.x, p.y, 8, 12); });
  E('spawn', (d) => { if (d.z.x > SPAWN_X - 1 && !d.z.boss) { const p = View.toPx(d.z.lane, d.z.x); dust(p.x, p.y, 2, 6); } });
  // the last wave: the ground trembles, dust rises along the whole gate, the day darkens for a breath
  E('waveStart', (d) => {
    if (!d.last) return;
    shake(5); dusk = 1;
    for (const lane of S.lanes) for (let i = 0; i < 4; i++) { const p = View.toPx(lane, 9.3 + r(-0.2, 0.7)); add({ type: 'puff', wait: i * 0.28 + r(0, 0.2), x: p.x, y: p.y, vx: r(-40, 10) * u(), vy: -r(20, 50) * u(), g: 0, T: r(0.7, 1.1), r: r(13, 22) }); }
  });
  E('bossCome', () => { shake(5); if (!S.weather.night) dusk = 1; });
  // the show of the Circus goes on whatever is thrown at it: there the ground says where the flying one will land
  E('bossCast', (d) => {
    const def = ZOMBIES[d.z.kind], b = at(d.z);
    if (d.z.kind !== 'circus') add({ type: 'call', z: d.z, x: b.x, y: b.y, T: (def.castTime || 1.2) * (def.castHit || 1), top: true });
  });
  E('dayEnd', (d) => {
    if (!d.won) { shake(6); flash = -1; return; }
    const { w } = View.size, c = [C.red, C.yellow, C.green, C.blue, C.pink, C.teal];
    for (let i = 0; i < 90; i++) add({ type: 'chip', wait: r(0, 1.1), x: r(0, w), y: View.geo.field.y - 8, vx: r(-60, 60), vy: r(60, 190), g: 60, T: r(1.7, 2.8), r: r(4, 8), rot: r(0, 6), spin: r(-8, 8), fill: c[i % 6] });
  });

  // ---------- a frame ----------
  const faded = (w) => w.t > w.T;
  function tick(dt) {
    mayor();
    for (const p of list) {
      p.t += dt;
      if (p.t < 0) continue;
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.spin) p.rot += p.spin * dt; }
      if (p.fn) { p.fn(); p.fn = null; p.t = p.T; }
    }
    list = list.filter((p) => p.t < p.T);
    for (const w of words) { w.t += dt; w.live += dt; }
    if (words.some(faded)) words = words.filter((w) => !faded(w));
    power *= Math.exp(-dt * 7); shakeT += dt;
    if (power < 0.15) power = 0;
    for (let i = 0; i < LANES; i++) knocks[i] = Math.max(0, knocks[i] - dt * 5);
    flash = Math.abs(flash) < 0.02 ? 0 : flash * Math.exp(-dt * 4);
    dusk = Math.max(0, dusk - dt / 1.8);
  }
  // the wall of balloons of the Mayor: every one that is gone bursts
  function mayor() {
    const z = S.boss, n = z && z.phase === 1 && z.flags.balloons || 0;
    if (z && n < pops) { const b = at(z); popped(b.x - r(40, 80) * u(), b.y - r(40, 150) * u(), [C.red, C.yellow, C.blue, C.pink][n % 4]); UiSounds.play('pop', { every: 120 }); }
    pops = n;
  }
  const shaken = () => (power ? { x: Math.round(Math.sin(shakeT * 61) * power * 0.9), y: Math.round(Math.sin(shakeT * 47 + 1) * power * 0.7) } : { x: 0, y: 0 });

  const DRAW = {
    puff(ctx, p, k) { puff(ctx, 0, 0, p.r * (0.6 + k * 0.9), 0.85 * (1 - k)); },
    star(ctx, p, k) { star(ctx, 0, 0, p.r * (1 - k * 0.5), p.fill || C.gold, 1.8, p.rot); },
    dot(ctx, p, k) { ctx.fillStyle = p.fill; ctx.beginPath(); ctx.arc(0, 0, 3.4 * (1 - k * 0.6), 0, TAU); ctx.fill(); },
    drop(ctx, p) { ctx.fillStyle = p.fill; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.8, 0, TAU); ctx.fill(); ctx.stroke(); },
    clod(ctx, p, k) { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.rotate(p.rot); ctx.fillStyle = p.fill; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.72, 0, 0, 7); ctx.fill(); ctx.stroke(); },
    chip(ctx, p, k) { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.rotate(p.rot); ctx.fillStyle = p.fill; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.rect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); ctx.fill(); ctx.stroke(); },
    rag(ctx, p, k) { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.rotate(p.rot); Art.kit.ink(ctx, 'M-7-3C-3-8 6-6 8 0C4 5-6 5-7-3Z', p.fill, 2); },
    love(ctx, p, k) { const q = 0.95 * (1 - k * 0.4); ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.rotate(Math.sin(p.rot) * 0.4); ctx.scale(q, q); Art.kit.ink(ctx, Art.kit.HEART, '#ff8fc0', 2.2); },
    glow2(ctx, p, k) { ctx.globalAlpha = 0.8 * (1 - k); ctx.fillStyle = '#ffd0e6'; ctx.beginPath(); ctx.arc(0, 0, 26 + k * 60, 0, TAU); ctx.fill(); },
    note(ctx, p, k) { ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); Art.musicNote(ctx, 0, 0, [C.red, C.teal, C.violet, C.orange][p.n % 4], 1.7, p.n % 2 > 0, Math.sin(p.t * 9 + p.n) * 0.3); },
    // rings of a loud noise, to the left like the chord and the speech
    loud(ctx, p, k) { const q = 60 + 420 * out(k); ctx.globalAlpha = 1 - k; for (const [c, w] of [[INK, 11], [p.fill, 6]]) { ctx.strokeStyle = c; ctx.lineWidth = w * (1 - k * 0.5); ctx.beginPath(); ctx.arc(0, 0, q, Math.PI * 0.72, Math.PI * 1.28); ctx.stroke(); } },
    swish(ctx, p, k) { ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 * (1 - k * 0.6); ctx.beginPath(); for (const y of [-22, 0, 22]) { ctx.moveTo(-46 + k * 20, y); ctx.lineTo(-20 + k * 26, y); } ctx.stroke(); },
    boing(ctx, p, k) { for (const [c, w] of [[INK, 9], ['#ffe27a', 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w * (1 - k); ctx.beginPath(); for (let i = -1; i < 2; i++) { const a = i * 0.5; ctx.moveTo(Math.cos(a) * (12 + k * 30), Math.sin(a) * (12 + k * 30)); ctx.lineTo(Math.cos(a) * (28 + k * 46), Math.sin(a) * (28 + k * 46)); } ctx.stroke(); } },
    // the field of the Magnet: rings that close on it
    pull(ctx, p, k) { ctx.strokeStyle = '#ff7f8e'; for (let i = 0; i < 3; i++) { const q = ((k * 1.6 + i / 3) % 1); ctx.globalAlpha = 0.8 * q * (1 - k); ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 100 * p.r * (1 - q) + 8, 74 * p.r * (1 - q) + 6, 0, 0, TAU); ctx.stroke(); } },
    balloon(ctx, p, k) { ctx.globalAlpha = Math.min(1, (1 - k) * 4); ctx.rotate(Math.sin(p.t * 3 + p.n) * 0.14); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(6, 34, 0, 48); ctx.stroke(); Art.kit.cel(ctx, 'M0 21C-15 12-18-20 0-20C18-20 15 12 0 21Z', p.fill, 4, 2.6); },
    // a piece of gear in the air
    gear(ctx, p, k) {
      const { cel, line, oval, celBox } = Art.kit, q = p.r * (p.home ? 1 - k * 0.35 : 1);
      if (!p.home) ctx.globalAlpha = Math.min(1, (1 - k) * 4);
      ctx.rotate(p.rot); ctx.scale(q, q);
      if (p.what === 'sign') { star(ctx, 0, 0, 23, '#ec5548', 2.8, Math.PI / 8, 0.93, 8); line(ctx, 'M-10 0L10 0', 5, '#ffffff'); } else if (p.what === 'helmet') { cel(ctx, 'M-21 9C-23-22 21-24 21 7L9 9L7 3L-4 3L-6 10Z', '#6a58c9', 4, 2.8); line(ctx, 'M-1-15L-1 2', 4, '#ffffff'); } else if (p.what === 'cart') { celBox(ctx, -26, -18, 52, 28, 5, '#c9d6e6', 4, 2.8); line(ctx, 'M-13-17L-13 9M0-17L0 9M13-17L13 9M-25-5L25-5', 1.8); oval(ctx, -15, 17, 6, undefined, '#5d6782', 2.4); oval(ctx, 15, 17, 6, undefined, '#5d6782', 2.4); } else if (p.what === 'lump' || p.what === 'digger') celBox(ctx, -17, -12, 34, 24, 6, '#ffb63d', 4, 2.8); else { cel(ctx, 'M-19 18L-14-17L14-17L19 18Z', '#a9bccb', 5, 2.8); line(ctx, 'M-15-9L15-9', 2.2, '#7f93a6'); oval(ctx, 0, 18, 19, 5, '#8296a8', 2.6); }
    },
    bonk(ctx, p, k) { star(ctx, 0, 0, (16 + k * 16) * (p.big || 1), '#ffffff', 2.4, 0.3, 0.5, 8); },
    glow(ctx, p, k) { ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 6 * (1 - k); ctx.beginPath(); ctx.ellipse(0, -4, 20 + k * 50, 8 + k * 20, 0, 0, TAU); ctx.stroke(); },
    zone(ctx, p, k) { Art.zone(ctx, p.kind, { t: p.t, k, r: p.r }); },
    run(ctx, p, k) { ctx.scale(-1, 1); Art.pupil(ctx, { t: p.t, seed: p.seed, act: 'run' }); },
    heart(ctx, p, k) { ctx.globalAlpha = 1 - clamp((k - 0.6) / 0.4); ctx.translate(Math.sin(p.t * 9) * 5, -k * 60); const q = 2.6 * out(clamp(k * 5)); ctx.scale(q, q); Art.kit.ink(ctx, Art.kit.HEART, '#ec5548', 1.6); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(1, -7); ctx.lineTo(-2.5, -2.5); ctx.lineTo(2, 1); ctx.lineTo(-0.5, 7); ctx.stroke(); }
  };
  // Who asks for a stone now: a boss that prepares its move, the one in the air from the cannon. The place of the sign, px, and
  // its reach for the finger; null: nobody is asked
  function signOf(z) {
    const s = Math.max(1, u());
    if (z.flight) { const b = at(z); return { x: b.x, y: b.y - b.tall * 0.55, s: s * 0.8, r: 46 * s }; }
    if (!z.boss || z.act !== 'cast' || z.castDone || z.kind === 'circus') return null;
    const b = at(z);
    return { x: b.x, y: b.y - b.tall * 0.62, s, r: 62 * s };
  }
  function call(p, k) { const q = p.z.act === 'cast' && signOf(p.z); if (q) sign(q, k, p.t); else p.t = p.T; }
  // a ring that closes round it, the time left for a stone (k 0–1 of it is over), and the stone
  function sign({ x, y, s }, k, t) {
    const ctx = View.ctx;
    View.flat();
    ctx.lineCap = 'round';
    for (const [c, w] of [[INK, 9], ['#ff5a4f', 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, 46 * s * (1.35 - k * 0.35), -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)); ctx.stroke(); }
    ctx.save(); ctx.translate(x + 40 * s, y - 40 * s); const q = 1 + 0.18 * Math.sin(t * 16); ctx.scale(q * s, q * s);
    // the stone in it is the answer
    star(ctx, 0, 0, 25, '#ff5a4f', 3, 0.2, 0.72, 9); ctx.rotate(-0.3 + Math.sin(t * 16) * 0.25); ctx.scale(1.05, 1.05); Art.shot(ctx, 'stone', { t: 0, k: 1, seed: 1, still: true }); ctx.restore();
  }
  function pieces(top) {
    const ctx = View.ctx, s = u(), { k: px } = View.size;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const p of list) {
      if (p.t < 0 || p.type === 'later' || !!p.top !== top) continue;
      const k = clamp(p.t / p.T);
      if (p.type === 'nut') { flyNut(ctx, p, k, px); continue; }
      if (p.type === 'box') { flyBox(p, k); continue; }
      if (p.type === 'call') { call(p, k); continue; }
      if (p.type === 'zap') { View.flat(); Art.zap(ctx, p.points, { k, t: p.t }); continue; }
      const e = k * k, x = p.type === 'run' ? Util.lerp(p.x, p.tx, k) : p.home ? Util.lerp(p.x0, p.tx, e) : p.x;
      if (p.home) p.rot += 0.2;
      View.at(x, p.home ? Util.lerp(p.y0, p.ty, e) - Math.sin(k * Math.PI) * 34 * s : p.y);
      DRAW[p.type](ctx, p, k);
      if (p.type === 'heart' || p.type === 'run') View.at(x, p.y);
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 1;
  }
  const draw = () => pieces(false);
  function over() {
    pieces(true);
    const ctx = View.ctx;
    // the whole picture: a white flash for a big bang, a red edge for a lost life, a dark breath before the last wave
    View.flat();
    const { w, h } = View.size;
    if (flash > 0) { ctx.fillStyle = 'rgba(255,250,230,' + Math.min(1, flash * 0.5) + ')'; ctx.fillRect(0, 0, w, h); }
    if (flash < 0) { const g = ctx.createLinearGradient(0, 0, w * 0.45, 0); g.addColorStop(0, 'rgba(235,60,50,' + -flash * 0.75 + ')'); g.addColorStop(1, 'rgba(235,60,50,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    if (dusk > 0) { ctx.fillStyle = 'rgba(60,30,90,' + 0.34 * Math.sin(dusk * Math.PI) + ')'; ctx.fillRect(0, 0, w, h); }
  }
  function flyNut(ctx, p, k, px) {
    const size = Math.round(15 * Math.max(1, u() * 1.25)), key = size + '|' + px;
    if (nutKey !== key) { nut = Art.iconEl('parts', size); nutKey = key; }
    const a = clamp(k / 0.35), b = clamp((k - 0.35) / 0.65), e = b * b;
    const x = b > 0 ? Util.lerp(p.px, p.tx, e) : Util.lerp(p.x, p.px, out(a)), y = b > 0 ? Util.lerp(p.py, p.ty, e) - Math.sin(b * Math.PI) * 20 : Util.lerp(p.y, p.py, out(a));
    View.flat();
    ctx.drawImage(nut, x - size / 2, y - size / 2, size, size);
  }
  function drawWords() {
    if (!words.length) return;
    const ctx = View.ctx, m = Math.max(1, u() * 1.15);
    View.flat();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const top = View.geo.field.y, boxes = [];          // under the strip nothing can be read
    for (const w of words) {
      const k = w.t / w.T, up = out(clamp(k * 1.6)) * 26 * m, size = w.size * m * (k < 0.15 ? 0.7 + k * 2.6 : 1.09 - Math.min(0.09, (k - 0.15) * 0.5)), y = Math.max(top + size * 0.65, w.y - up);
      ctx.globalAlpha = 1 - clamp((k - 0.7) / 0.3);
      ctx.font = '900 ' + size.toFixed(1) + 'px ui-rounded, "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif';
      // two that would lie on each other stand side by side
      const half = ctx.measureText(w.text).width / 2 + 4;
      let x = w.x;
      for (let i = 0; i < 4; i++) { const b = boxes.find((q) => Math.abs(q.y - y) < (q.h + size) / 2 - 2 && Math.abs(q.x - x) < q.half + half - 1); if (!b) break; x = b.x + b.half + half; }
      x = Math.min(x, View.size.w - half);
      boxes.push({ x, y, half, h: size });
      ctx.strokeStyle = INK; ctx.lineWidth = size * 0.26; ctx.strokeText(w.text, x, y);
      ctx.fillStyle = w.colour; ctx.fillText(w.text, x, y);
    }
    ctx.globalAlpha = 1;
  }
  return { tick, draw, over, add, sign, signOf, dust, burst, word, words: drawWords, clear, shake, shaken, land, knockOf: (lane) => knocks[lane], get count() { return list.length; } };
})();
