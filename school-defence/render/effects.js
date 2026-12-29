'use strict';

// School Defence — what flashes, flies and shakes for a moment, made from the events of the rules: dust, stars, chips of
// wood, drops, the parts on their way to the counter, a few numbers, the small shake for heavy things. Only pictures: the
// sounds are in ui/sounds.js, the messages in game.js. View calls tick() once a frame, then draw() and words().

const Effects = (() => {
  const { C, INK, TAU, clamp, out, puff, star } = Art.kit;
  const MOST = 170;                       // pieces at once; the oldest go first
  const BIG_HIT = 100;                    // damage that is worth a number
  let list = [], words = [], power = 0, shakeT = 0, knocks = [0, 0, 0, 0, 0], flash = 0, dusk = 0;
  const r = (a, b) => a + Math.random() * (b - a);
  const u = () => View.geo.s;             // px of an art unit
  const seen = () => !!S && !!View.geo && !!View.ctx;
  const E = (type, fn) => GameEvents.on(type, (d) => { if (seen()) fn(d); });

  function add(o) { o.t = -(o.wait || 0); list.push(o); if (list.length > MOST) list.splice(0, list.length - MOST); return o; }
  function clear() { list = []; words = []; power = 0; flash = 0; dusk = 0; knocks = [0, 0, 0, 0, 0]; }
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
  const land = (x, y) => dust(x, y, 4, 8);

  // parts fly out of a zombie, hang for a moment and go to the counter
  let nut = null, nutKey = '';
  function parts(n, x, y) {
    const box = Dom.$('hParts'), to = box ? box.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
    const many = clamp(Math.round(n / 4), 1, 6), s = u();
    for (let i = 0; i < many; i++) add({ type: 'nut', x, y: y - 40 * s, px: x + r(-34, 34) * s, py: y - r(55, 95) * s, tx: to.left + to.height * 0.55, ty: to.top + to.height * 0.6, T: 0.75, wait: i * 0.05 });
  }

  // ---------- what makes them ----------
  const at = (z) => View.headPx(z);
  E('hit', (d) => {
    const b = at(d.z), y = b.y - b.tall * 0.55;
    if (d.kind === 'heavy') { burst('star', 5, b.x, y, 210, { fill: '#ffffff' }); shake(2.5); }
    else if (d.kind === 'light') burst('dot', 3, b.x + r(-4, 4), y, 120, { fill: d.damage < 10 ? '#d8f05a' : '#ffffff', T: 0.28 });
    if (d.damage >= BIG_HIT) word(String(Math.round(d.damage)), b.x, b.y - b.tall, { colour: '#ffe27a' });
  });
  E('stumble', (d) => { const b = at(d.z); burst('star', 4, b.x, b.y - b.tall * 0.85, 170, { T: 0.5 }); add({ type: 'bonk', x: b.x, y: b.y - b.tall * 0.78, T: 0.2 }); if (d.z.boss) shake(2); });
  E('interrupt', (d) => { const b = at(d.z); burst('star', 7, b.x, b.y - b.tall * 0.8, 240, { r: 7 }); if (d.z.boss) { shake(4); add({ type: 'bonk', x: b.x, y: b.y - b.tall * 0.8, T: 0.3, big: 2.2 }); } });
  E('armourBreak', (d) => { const b = at(d.z); burst('chip', 7, b.x, b.y - b.tall * 0.8, 260, { fill: d.what === 'sign' ? '#ec5548' : '#a9bccb', T: 0.6 }); });
  E('slip', (d) => { const b = at(d.z); burst('drop', 6, b.x, b.y, 170, { fill: '#dff4ff' }); });
  E('ko', (d) => {
    const b = at(d.z), big = d.z.boss;
    burst('star', big ? 22 : 6, b.x, b.y - b.tall * 0.6, big ? 420 : 230, { r: big ? r(8, 14) : 6, T: big ? 1 : 0.55 });
    dust(b.x, b.y, big ? 9 : 4, big ? 18 : 9);
    if (d.parts > 0) { parts(d.parts, b.x, b.y); word('+' + d.parts, b.x, b.y - b.tall * 0.9, { colour: '#a8f07a' }); }
    if (big) { shake(9); flash = 0.7; }
  });
  E('splash', (d) => {
    const p = View.toPx(d.lane, d.x);
    add({ type: 'zone', kind: d.kind === 'balloon' || d.kind === 'bag' ? 'splash' : d.kind, x: p.x, y: p.y - View.geo.ch * 0.16, T: 0.55, r: d.r });
    shake(1.2);
  });
  E('zap', (d) => add({ type: 'zap', T: 0.4, points: d.points.map((q) => { const p = View.toPx(q.lane, q.x); return [p.x, p.y - (45 + (q.y || 0) * ART_CELL_H) * u()]; }) }));
  E('teacher', (d) => {
    const p = View.toPx(d.lane, d.x);
    if (d.id === 'pe') { shake(7); flash = 0.35; } else if (d.id === 'chemistry') { burst('drop', 12, p.x, p.y, 260, { fill: '#93e868', r: 6 }); shake(1.5); } else if (d.id === 'cook') { dust(p.x, p.y, 6, 11); shake(2); }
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
  E('barricadeBreak', (d) => { const p = View.toPx(d.lane, 0.1); burst('chip', 18, p.x, p.y - 40 * u(), 330, { fill: C.wood, T: 0.8, r: 8 }); dust(p.x, p.y, 8, 14); shake(6); });
  E('repair', (d) => { const p = View.toPx(d.lane, 0.1); for (let i = 0; i < 3; i++) add({ type: 'later', wait: i * 0.13, T: 0.01, fn: () => { knocks[d.lane] = 0.6; burst('star', 3, p.x, p.y - r(25, 60) * u(), 150, { fill: '#ffffff' }); } }); });
  E('through', (d) => { const p = View.toPx(d.lane, 0.1); shake(7); flash = -0.8; add({ type: 'heart', x: p.x + 10 * u(), y: p.y - 60 * u(), T: 1.3 }); });
  E('slam', (d) => { const p = View.toPx(d.lane, 0.2); dust(p.x, p.y, 8, 15); });
  E('mop', (d) => { const p = View.toPx(d.z.lane, 0.3); dust(p.x, p.y, 8, 12); });
  E('spawn', (d) => { if (d.z.x > SPAWN_X - 1 && !d.z.boss) { const p = View.toPx(d.z.lane, d.z.x); dust(p.x, p.y, 2, 6); } });
  // the last wave: the ground trembles, dust rises along the whole gate, the day darkens for a breath
  E('waveStart', (d) => {
    if (!d.last) return;
    shake(5); dusk = 1;
    for (const lane of S.lanes) for (let i = 0; i < 4; i++) { const p = View.toPx(lane, 9.3 + r(-0.2, 0.7)); add({ type: 'puff', wait: i * 0.28 + r(0, 0.2), x: p.x, y: p.y, vx: r(-40, 10) * u(), vy: -r(20, 50) * u(), g: 0, T: r(0.7, 1.1), r: r(13, 22) }); }
  });
  E('bossCome', () => { shake(5); dusk = 1; });
  E('bossCast', (d) => { const b = at(d.z); add({ type: 'call', z: d.z, x: b.x, y: b.y, T: ZOMBIES[d.z.kind].castTime || 1.2 }); });
  E('dayEnd', (d) => {
    if (!d.won) { shake(6); flash = -1; return; }
    const { w } = View.size, c = [C.red, C.yellow, C.green, C.blue, C.pink, C.teal];
    for (let i = 0; i < 90; i++) add({ type: 'chip', wait: r(0, 1.1), x: r(0, w), y: View.geo.field.y - 8, vx: r(-60, 60), vy: r(60, 190), g: 60, T: r(1.7, 2.8), r: r(4, 8), rot: r(0, 6), spin: r(-8, 8), fill: c[i % 6] });
  });

  // ---------- a frame ----------
  function tick(dt) {
    for (const p of list) {
      p.t += dt;
      if (p.t < 0) continue;
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.spin) p.rot += p.spin * dt; }
      if (p.fn) { p.fn(); p.fn = null; p.t = p.T; }
    }
    list = list.filter((p) => p.t < p.T);
    for (const w of words) w.t += dt;
    if (words.length && words[0].t > words[0].T) words.shift();
    power *= Math.exp(-dt * 7); shakeT += dt;
    if (power < 0.15) power = 0;
    for (let i = 0; i < LANES; i++) knocks[i] = Math.max(0, knocks[i] - dt * 5);
    flash = Math.abs(flash) < 0.02 ? 0 : flash * Math.exp(-dt * 4);
    dusk = Math.max(0, dusk - dt / 1.8);
  }
  const shaken = () => (power ? { x: Math.round(Math.sin(shakeT * 61) * power * 0.9), y: Math.round(Math.sin(shakeT * 47 + 1) * power * 0.7) } : { x: 0, y: 0 });

  const DRAW = {
    puff(ctx, p, k) { puff(ctx, 0, 0, p.r * (0.6 + k * 0.9), 0.85 * (1 - k)); },
    star(ctx, p, k) { star(ctx, 0, 0, p.r * (1 - k * 0.5), p.fill || C.gold, 1.8, p.rot); },
    dot(ctx, p, k) { ctx.fillStyle = p.fill; ctx.beginPath(); ctx.arc(0, 0, 3.4 * (1 - k * 0.6), 0, TAU); ctx.fill(); },
    drop(ctx, p) { ctx.fillStyle = p.fill; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.8, 0, TAU); ctx.fill(); ctx.stroke(); },
    chip(ctx, p, k) { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.rotate(p.rot); ctx.fillStyle = p.fill; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.rect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); ctx.fill(); ctx.stroke(); },
    bonk(ctx, p, k) { star(ctx, 0, 0, (16 + k * 16) * (p.big || 1), '#ffffff', 2.4, 0.3, 0.5, 8); },
    glow(ctx, p, k) { ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 6 * (1 - k); ctx.beginPath(); ctx.ellipse(0, -4, 20 + k * 50, 8 + k * 20, 0, 0, TAU); ctx.stroke(); },
    zone(ctx, p, k) { Art.zone(ctx, p.kind, { t: p.t, k, r: p.r }); },
    run(ctx, p, k) { ctx.scale(-1, 1); Art.pupil(ctx, { t: p.t, seed: p.seed, act: 'run' }); },
    heart(ctx, p, k) { ctx.globalAlpha = 1 - clamp((k - 0.6) / 0.4); ctx.translate(Math.sin(p.t * 9) * 5, -k * 60); const q = 2.6 * out(clamp(k * 5)); ctx.scale(q, q); Art.kit.ink(ctx, Art.kit.HEART, '#ec5548', 1.6); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(1, -7); ctx.lineTo(-2.5, -2.5); ctx.lineTo(2, 1); ctx.lineTo(-0.5, 7); ctx.stroke(); }
  };
  // a boss prepares its move: a ring that closes round it, the time left for a stone
  function call(p, k) {
    const ctx = View.ctx, z = p.z;
    if (z.act !== 'cast') { p.t = p.T; return; }
    const b = at(z), y = b.y - b.tall * 0.62, s = Math.max(1, u());
    View.flat();
    ctx.lineCap = 'round';
    for (const [c, w] of [[INK, 9], ['#ff5a4f', 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(b.x, y, 46 * s * (1.35 - k * 0.35), -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)); ctx.stroke(); }
    ctx.save(); ctx.translate(b.x + 40 * s, y - 40 * s); const q = 1 + 0.18 * Math.sin(p.t * 16); ctx.scale(q * s, q * s);
    star(ctx, 0, 0, 21, '#ff5a4f', 3, 0.2, 0.68, 9); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 2); ctx.moveTo(0, 9); ctx.lineTo(0, 9.2); ctx.stroke(); ctx.restore();
  }
  function draw() {
    const ctx = View.ctx, s = u(), { k: px } = View.size;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const p of list) {
      if (p.t < 0 || p.type === 'later') continue;
      const k = clamp(p.t / p.T);
      if (p.type === 'nut') { flyNut(ctx, p, k, px); continue; }
      if (p.type === 'call') { call(p, k); continue; }
      if (p.type === 'zap') { View.flat(); Art.zap(ctx, p.points, { k, t: p.t }); continue; }
      const x = p.type === 'run' ? Util.lerp(p.x, p.tx, k) : p.x;
      View.at(x, p.y);
      DRAW[p.type](ctx, p, k);
      if (p.type === 'heart' || p.type === 'run') View.at(x, p.y);
      ctx.globalAlpha = 1;
    }
    // the whole picture: a white flash for a big bang, a red edge for a lost life, a dark breath before the last wave
    View.flat();
    const { w, h } = View.size;
    if (flash > 0) { ctx.fillStyle = 'rgba(255,250,230,' + flash * 0.5 + ')'; ctx.fillRect(0, 0, w, h); }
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
    for (const w of words) {
      const k = w.t / w.T, up = out(clamp(k * 1.6)) * 26 * m, size = w.size * m * (k < 0.15 ? 0.7 + k * 2.6 : 1.09 - Math.min(0.09, (k - 0.15) * 0.5));
      ctx.globalAlpha = 1 - clamp((k - 0.7) / 0.3);
      ctx.font = '900 ' + size.toFixed(1) + 'px ui-rounded, "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif';
      ctx.strokeStyle = INK; ctx.lineWidth = size * 0.26; ctx.strokeText(w.text, w.x, w.y - up);
      ctx.fillStyle = w.colour; ctx.fillText(w.text, w.x, w.y - up);
    }
    ctx.globalAlpha = 1;
  }
  return { tick, draw, words: drawWords, clear, shake, shaken, land, knockOf: (lane) => knocks[lane], get count() { return list.length; } };
})();
