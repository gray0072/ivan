'use strict';

// School Defence — the art sheet: every figure of art/ in every act and level, with labels, and a battle frame on top.
// Open tools/art-sheet.html from file:// (no server). #frame, #zombies, #posts, #people, #world, #icons shows one part
// (&s=1.4 bigger), &live animates it, &fast draws the crowd from the kept frames of art/sprites.js. tools/art-shots.js takes the PNGs. A new figure: a line in the lists below.

(function () {
  const q = {}; for (const p of location.hash.slice(1).split('&')) { const [k, v] = p.split('='); if (k) q[k] = v === undefined ? true : v; }
  const root = document.getElementById('sheet'), DPR = window.devicePixelRatio || 1, live = !!q.live, S = +q.s || 1;
  const PARTS = ['frame', 'zombies', 'posts', 'people', 'world', 'icons'], only = PARTS.filter((p) => q[p]);
  const show = (p) => !only.length || only.includes(p);
  const loops = [];

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w * DPR; c.height = h * DPR; c.style.width = w + 'px'; c.style.height = h + 'px'; root.appendChild(c); const g = c.getContext('2d'); return (draw) => { const f = (t) => { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, w, h); draw(g, t); }; f(1.3); if (live) loops.push(f); }; }
  function title(s) { const h = document.createElement('h2'); h.textContent = s; root.appendChild(h); }
  // a table of figures: cells of cw × ch with a label, the origin at the feet; scale z
  function table(name, cells, o) {
    const cw = (o.cw || 100) * S, ch = (o.ch || 110) * S, W = 1360, n = Math.floor(W / cw), rows = Math.ceil(cells.length / n); title(name);
    canvas(W, rows * ch)((g, t) => cells.forEach((c, i) => {
      const x = (i % n) * cw, y = Math.floor(i / n) * ch; g.fillStyle = (i + Math.floor(i / n)) % 2 ? '#f2d6a4' : '#f8e2b8'; g.fillRect(x, y, cw, ch);
      g.save(); g.translate(x + cw / 2 + (o.dx || 0) * S, y + ch - (o.foot || 22) * S); g.scale((o.z || 0.8) * S, (o.z || 0.8) * S); c[1](g, t); g.restore();
      g.fillStyle = '#35263f'; g.font = 11 * Math.max(1, S * 0.8) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(c[0], x + cw / 2, y + ch - 5);
    }));
  }

  // ---- the battle frame, laid out as the game does it on the reference phone ----
  const F = window.SheetFrame = { x0: 128, y0: 52, cell: { w: 70, h: 57 } };
  function frame(w, h, o = {}) {
    const yard = document.createElement('canvas'); yard.width = w * DPR; yard.height = h * DPR; const y = yard.getContext('2d'); y.scale(DPR, DPR);
    const lanes = o.lanes || [0, 1, 2, 3, 4], f = o.f || F;
    Art.yard(y, w, h, { cell: f.cell, x0: f.x0, y0: f.y0, lanes, blocked: o.blocked || {}, weather: o.weather || {}, day: 5 }); Art.school(y, f.x0, h, { rows: 5, y0: f.y0, cell: f.cell, day: 5, night: o.weather && o.weather.night, rain: o.weather && o.weather.rain });
    return (g, t) => {
      g.drawImage(yard, 0, 0, w, h); const s = f.cell.w / 100, at = (lane, x, fn, lift = 0) => { g.save(); g.translate(f.x0 + x * f.cell.w, f.y0 + (lane + 0.86) * f.cell.h - lift); g.scale(s, s); fn(); g.restore(); };
      const spot = Art.schoolSpot(f.x0, h, { rows: 5, y0: f.y0, cell: f.cell });
      for (let l = 0; l < 5; l++) if (lanes.includes(l)) at(l, 0.02, () => Art.barricade(g, { level: (o.levels || [0, 0, 0, 0, 0])[l], hp: [1, 0.5, 1, 0.25, 1][l], seed: l }));
      g.save(); g.translate(spot.x, spot.y); g.scale(spot.s, spot.s); Art.hero(g, { t, look: o.look || 'boy', throw: 0.12, weapon: o.weapon || 'stone', aim: 0.3 }); g.restore();
      for (let l = 0; l < 5; l++) for (const b of (o.battle || BATTLE)) if (b[0] === l) at(l, b[1], () => b[2](g, t));
    };
  }
  const zo = (kind, more) => (g, t) => (q.fast ? Art.fast.zombie : Art.zombie)(g, kind, Object.assign({ t, act: 'walk', walk: (t * 0.6 + (more.seed || 0) * 0.27) % 1, armour: 1, flags: {} }, more));
  const po = (kind, more) => (g, t) => (q.fast ? Art.fast.post : Art.post)(g, kind, Object.assign({ t, level: 1, shoot: 1, hp: 1 }, more));
  const sh = (kind, y, more) => (g, t) => { g.translate(0, y); Art.shot(g, kind, Object.assign({ t, k: 0.4, seed: 1 }, more)); };
  const BATTLE = [
    [0, 0.5, po('chalk', { seed: 3, shoot: 0.1 })], [0, 2.5, po('desk', { seed: 8, hp: 0.6 })], [0, 1.9, sh('chalk', -34, { seed: 2 })], [0, 5.2, zo('walker', { look: 'office', seed: 2 })], [0, 6.6, zo('walker', { look: 'granny', seed: 5 })], [0, 8.6, zo('runner', { seed: 6 })],
    [1, 0.5, po('chalk', { seed: 5, level: 2 })], [1, 1.5, po('balloon', { seed: 11, level: 2, shoot: 0.08 })], [1, 4.4, zo('walker', { look: 'chef', seed: 7, act: 'stumble', k: 0.35 })], [1, 7.4, zo('bucket', { seed: 4 })],
    [2, 0.5, po('balloon', { seed: 2, level: 1 })], [2, 1.5, po('chalk', { seed: 9, shoot: 0.8 })], [2, 3.5, po('desk', { seed: 4, level: 2 })], [2, 4.35, zo('walker', { look: 'postman', seed: 9, act: 'bang' })], [2, 6.2, zo('runner', { seed: 1 })], [2, 5.4, sh('balloon', -95)],
    [3, 0.5, po('chalk', { seed: 1, level: 3, shoot: 0.15 })], [3, 2.4, sh('chalk', -40, { seed: 5 })], [3, 5.0, zo('walker', { look: 'sleeper', seed: 12, act: 'ko', k: 0.5 })], [3, 7.0, zo('walker', { look: 'gardener', seed: 14 })],
    [4, 0.5, po('chalk', { seed: 14, shoot: 0.9 })], [4, 1.5, po('chalk', { seed: 21, level: 2, shoot: 0.4 })], [4, 3.6, sh('chalk', -34, { seed: 7 })], [4, 6.1, zo('bucket', { seed: 2, armour: 0.5 })], [4, 8.2, zo('walker', { look: 'office', seed: 16 })],
  ];
  if (show('frame')) canvas(873, 393)(frame(873, 393, { look: q.girl ? 'girl' : 'boy', weapon: q.sling ? 'slingshot' : 'stone' }));

  if (show('zombies')) {
    const kinds = ['runner', 'bucket', 'jumper', 'sign', 'piggy', 'rider', 'big'], acts = [['walk', 0.1], ['walk', 0.45], ['bang', 0], ['stumble', 0.4], ['stun', 0.5], ['ko', 0.12], ['ko', 0.5], ['eat', 0.3], ['cured', 0.5]];
    table('Walkers', Object.keys(Art.TOWN).map((l, i) => [l, zo('walker', { look: l, seed: i + 1 })]).concat([1, 2, 3, 4].map((s) => ['stumble gag ' + s, zo('walker', { look: Object.keys(Art.TOWN)[s], seed: s * 3 + 2, act: 'stumble', k: 0.45 })]), [['cured', zo('walker', { seed: 2, act: 'cured', k: 0.5 })]]), { cw: 113, ch: 118 });
    for (const k of ['walker'].concat(kinds)) table(k, acts.map(([a, p], i) => [a + ' ' + p, zo(k, { act: a, k: p, walk: a === 'walk' ? p : 0.2, seed: 3 + (k === 'walker' ? i : 0) })]).concat(k === 'bucket' ? [['armour 0.3', zo(k, { seed: 3, armour: 0.3 })], ['armour 0', zo(k, { seed: 3, armour: 0 })]] : k === 'jumper' ? [['jump', zo(k, { act: 'jump', k: 0.5, y: 0.5 })], ['no pole', zo(k, { flags: { pole: false } })]] : k === 'sign' ? [['sign down', zo(k, { flags: { signDown: true } })], ['armour 0.2', zo(k, { armour: 0.2 })], ['no sign', zo(k, { armour: 0 })]] : k === 'piggy' ? [['no rider', zo(k, { flags: { rider: false } })]] : k === 'big' ? [['charge', zo(k, { act: 'charge', walk: 0.1 })]] : [['hurt', zo(k, { hurt: 0.8 })], ['fall', zo(k, { act: 'fall', y: 0.4 })]]), { cw: 113, ch: k === 'big' || k === 'piggy' ? 146 : 122 });
    table('The Strongman', [['walk', 0.1], ['walk', 0.45], ['cast', 0.2], ['cast', 0.6], ['bang', 0], ['stumble', 0.4], ['ko', 0.5]].map(([a, p]) => [a + ' ' + p, zo('strongman', { act: a, k: p, walk: p, boss: true })]), { cw: 190, ch: 190 });
    table('The School Bus', [['walk', 0.1], ['cast', 0.5], ['bang', 0], ['stumble', 0.4], ['ko', 0.5]].map(([a, p]) => [a + ' ' + p, zo('bus', { act: a, k: p, walk: p, boss: true })]), { cw: 270, ch: 210, z: 0.7, dx: -10 });
    table('Not drawn yet', ['floater', 'rubber', 'shouter', 'football', 'cart', 'rockstar', 'digger', 'circus', 'mayor', 'nobody'].map((k) => [k, zo(k, { seed: 2 })]), { cw: 113, ch: 118 });
  }
  if (show('posts')) for (const k of ['chalk', 'desk', 'balloon', 'soap', 'tennis', 'books']) table(k, [1, 2, 3].flatMap((l) => [['level ' + l, po(k, { level: l, seed: l + 1 })], ['shot', po(k, { level: l, seed: l + 1, shoot: 0.06 })], ['damaged', po(k, { level: l, seed: l + 1, hp: 0.25, shoot: 0.7 })]]).concat([['off', po(k, { off: true, seed: 5 })], ['boost', po(k, { boost: true, seed: 6 })]]), { cw: 122, ch: k === 'books' || k === 'chalk' ? 146 : 128, z: 0.95 });
  if (show('posts')) table('Not drawn yet', ['static', 'band', 'drone', 'foam', 'nobody'].map((k) => [k, po(k, { seed: 3 })]), { cw: 122, ch: 122, z: 0.95 });
  if (show('people')) {
    const he = (o) => (g, t) => Art.hero(g, Object.assign({ t, throw: 1, weapon: 'stone', aim: 0.2 }, o));
    for (const l of ['boy', 'girl']) table('The hero: ' + l, [['calm', {}], ['throw 0', { throw: 0 }], ['throw 0.15', { throw: 0.15 }], ['throw 0.4', { throw: 0.4 }], ['throw 0.8', { throw: 0.8 }], ['slingshot', { weapon: 'slingshot' }], ['shot 0', { weapon: 'slingshot', throw: 0.05 }], ['aim up', { weapon: 'slingshot', aim: -0.5 }], ['aim down', { weapon: 'slingshot', aim: 0.7 }], ['happy', { mood: 'happy' }], ['sad', { mood: 'sad' }]].map(([n, o]) => [n, he(Object.assign({ look: l }, o))]), { cw: 122, ch: 138, z: 1.1, dx: 4 });
    const pu = (act, s) => (g, t) => Art.pupil(g, { t: t + s * 0.13, seed: s, act }); table('Pupils', ['stand', 'run', 'cheer', 'carry'].flatMap((a) => Array.from({ length: 13 }, (_, i) => [a + ' ' + (i + 1), pu(a, i + 1)])), { cw: 104, ch: 122, z: 0.95 });
    table('Teachers', ['chemistry', 'craft', 'pe', 'cook', 'physics', 'head'].flatMap((id) => [[id, (g, t) => Art.teacher(g, id, { t })], [id + ' acts', (g, t) => Art.teacher(g, id, { t, act: 'act', k: 0.4 })]]), { cw: 113, ch: 142, z: 0.95 });
  }
  if (show('world')) {
    title('The yard: 1 lane, 3 lanes, 5 lanes with things on the cells; rain; night');
    const none = []; for (const o of [{ lanes: [2] }, { lanes: [1, 2, 3], look: 'girl' }, { blocked: { '0,3': 'puddle', '1,5': 'sandpit', '3,2': 'bench' }, levels: [1, 1, 2, 2, 3] }, { weather: { rain: true } }, { weather: { night: true }, look: 'girl' }]) canvas(873, 393)(frame(873, 393, Object.assign({ battle: none }, o)));
    table('Barricades', [0, 1, 2, 3].flatMap((l) => [1, 0.5, 0.2, 0].map((hp) => ['level ' + l + ', ' + hp, (g) => Art.barricade(g, { level: l, hp, seed: l })])), { cw: 84, ch: 158, z: 0.9, dx: 14, foot: 34 });
    table('Shots', ['chalk', 'stone', 'marble', 'chestnut', 'balloon', 'tennis', 'football', 'book', 'bag', 'dumbbell', 'nothing'].map((k, i) => [k, (g, t) => Art.shot(g, k, { t: t + i, k: 0.4, seed: i })]), { cw: 100, ch: 76, foot: 42, z: 1.1 });
    table('Zones', ['sticky', 'burst', 'soup', 'splash', 'bell'].flatMap((k) => [0.15, 0.5].map((p) => [k + ' ' + p, (g, t) => Art.zone(g, k, { t, k: p, r: 1.2 })])), { cw: 190, ch: 150, foot: 64, z: 0.7 });
  }
  if (show('icons')) for (const z of [44, 28]) { const all = Art.ICON_IDS; title('Icons at ' + z + ' px'); const cw = 84, n = Math.floor(1360 / cw); canvas(1360, Math.ceil(all.length / n) * (z + 26))((g) => all.forEach((id, i) => { const x = (i % n) * cw, y = Math.floor(i / n) * (z + 26); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(x + (cw - z) / 2 - 3, y + 1, z + 6, z + 6, 8); g.fill(); g.save(); g.translate(x + (cw - z) / 2, y + 4); Art.icon(g, id, z); g.restore(); g.fillStyle = '#35263f'; g.font = '10px system-ui'; g.textAlign = 'center'; g.fillText(id, x + cw / 2, y + z + 19); })); }

  if (live) { const go = (ms) => { for (const f of loops) f(ms / 1000); requestAnimationFrame(go); }; requestAnimationFrame(go); }

  // every figure, act, level and an unknown id, with and without options: → the list of what threw or left the context changed
  window.SheetCheck = function () {
    const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d', { willReadFrequently: true }), bad = []; let n = 0;
    const KEYS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'globalAlpha', 'globalCompositeOperation'], state = () => KEYS.map((k) => g[k]).join() + g.getTransform().toString() + g.getLineDash();
    const go = (name, fn, blank) => { n++; g.setTransform(1, 0, 0, 1, 150, 250); g.clearRect(-150, -250, 300, 300); const a = state(); try { fn(); if (state() !== a) bad.push(name + ': the context is changed'); g.setTransform(1, 0, 0, 1, 0, 0); if (!blank && !g.getImageData(0, 0, 300, 300).data.some((v) => v)) bad.push(name + ': nothing drawn'); } catch (e) { bad.push(name + ': ' + e.message); g.reset(); } };
    const zk = 'walker runner bucket jumper sign piggy rider big floater rubber shouter football cart strongman bus rockstar digger circus mayor nobody'.split(' '), acts = 'walk bang stumble stun jump fly fall eat charge cast ko cured nothing'.split(' ');
    for (const k of zk) { go('zombie ' + k, () => Art.zombie(g, k)); go('fast ' + k, () => Art.fast.zombie(g, k)); go('icon ' + k, () => Art.icon(g, k, 40)); for (const act of acts) { for (const p of [0, 0.5, 1]) go(['zombie', k, act, p].join(' '), () => Art.zombie(g, k, { t: p * 7, act, k: p, walk: p, seed: 4, hurt: 0.5, armour: p, flags: {}, y: p }), p === 1 && (act === 'ko' || act === 'cured')); go(['fast', k, act].join(' '), () => Art.fast.zombie(g, k, { t: 2, act, k: 0.4, walk: 0.3, seed: 4, hurt: 0.5, armour: 0.5, flags: { signDown: true }, y: 0.4 })); } }
    for (const k of 'chalk desk balloon soap tennis books static band drone foam nobody'.split(' ')) { go('post ' + k, () => Art.post(g, k)); go('icon ' + k, () => Art.icon(g, k, 40)); for (const level of [1, 2, 3]) for (const shoot of [0, 0.3, 1]) for (const hp of [0, 0.4, 1]) go(['post', k, level, shoot, hp].join(' '), () => Art.post(g, k, { t: 3, level, shoot, hp, mastery: level === 3 ? 'a' : null, seed: 7, off: hp === 0, boost: shoot === 0 })); }
    for (const k of 'chemistry craft pe cook physics head nobody'.split(' ')) { go('teacher ' + k, () => Art.teacher(g, k)); go('teacher acts ' + k, () => Art.teacher(g, k, { act: 'act', k: 1, t: 1 })); for (const m of ['', 1, 2]) go('icon ' + k + m, () => Art.icon(g, k + m, 40)); }
    for (const k of 'chalk stone marble chestnut balloon tennis football book bag dumbbell nobody'.split(' ')) go('shot ' + k, () => Art.shot(g, k)); for (const k of 'sticky soup burst splash bell surge zap wave foam nobody'.split(' ')) go('zone ' + k, () => Art.zone(g, k));
    for (const k of 'planks lockers shutters room1 room2 pocket fund workshop receipts bell mop lamps slingshot hands marbles ricochet bigshot parts heart star vaccine boy girl'.split(' ')) go('icon ' + k, () => Art.icon(g, k, 40));
    go('hero', () => Art.hero(g)); go('pupil', () => Art.pupil(g)); go('barricade', () => Art.barricade(g)); go('school', () => { g.setTransform(1, 0, 0, 1, 0, 0); Art.school(g, 128, 300, {}); g.setTransform(1, 0, 0, 1, 150, 250); }); go('iconEl', () => { if (Art.iconEl('heart', 30).width < 30) throw new Error('small'); }, true);
    return { checked: n, bad };
  };

  // how long a full battle takes to draw: 40 zombies and 25 posts at 2 pixels a CSS pixel; ms a frame, the pixels
  // read back (a canvas in the main memory, or the browser would measure its own copying)
  window.SheetMeasure = function (n = 40, cached = false, nothing = false, read = true) {
    const c = document.createElement('canvas'); c.width = 1746; c.height = 786; const g = c.getContext('2d', { willReadFrequently: true }), zs = [], ps = [], kz = ['walker', 'walker', 'runner', 'bucket', 'jumper', 'sign', 'piggy', 'big'], kp = ['chalk', 'desk', 'balloon', 'tennis', 'books'], times = []; let all = 0;
    for (let i = 0; i < 40; i++) zs.push([kz[i % 8], i]); for (let i = 0; i < 25; i++) ps.push([kp[i % 5], i]);
    const Z = cached ? Art.fast.zombie : Art.zombie, Q = cached ? Art.fast.post : Art.post;
    for (let f = 0; f < n; f++) {
      const t = f / 60 + 3, a = performance.now(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1746, 786);
      if (nothing) { g.fillRect(0, 0, 1, 1); } else for (const [k, i] of ps) { g.setTransform(1.4, 0, 0, 1.4, 256 + (i % 5) * 140 + 70, 104 + Math.floor(i / 5) * 114 + 98); Q(g, k, { t, level: 1 + (i % 3), shoot: (t * 0.8 + i * 0.13) % 1, hp: 1, seed: i }); }
      if (!nothing) for (const [k, i] of zs) { g.setTransform(1.4, 0, 0, 1.4, 900 + ((i * 97) % 800) - t * 14, 104 + (i % 5) * 114 + 98); Z(g, k, { t, act: i % 9 === 0 ? 'bang' : 'walk', walk: (t * 0.6 + i * 0.17) % 1, seed: i, armour: 1, flags: {}, hurt: i % 10 === 0 ? 0.5 : 0 }); }
      if (read || f === n - 1) g.getImageData(0, 0, 1, 1); times.push(performance.now() - a); all += performance.now() - a;
    }
    const s = times.slice(Math.floor(n / 3)).sort((x, y) => x - y); return { mean: +(all / n).toFixed(2), median: +s[Math.floor(s.length / 2)].toFixed(2), p90: +s[Math.floor(s.length * 0.9)].toFixed(2), first: +times[0].toFixed(1) };
  };
})();
