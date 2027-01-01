// The village at the end of a road, by region, before the post comes (dark, still) and after it (lit windows, turning wheels, lights): houses and one landmark each.
// Metres, y up, the foot at 0,0. on: 0 asleep … 1 alive. Used by render/things.js and the screens (map, result). The far regions add theirs in art/villages-far.js.

const VillageArt = (() => {
  const { LINE, W } = Ink, TAU = Math.PI * 2, NIGHT = '#443f66', GLOW = '#ffdf78';

  const pane = (c, x, y, w, h, glass, frame = '#fffaf0') => { Ink.box(c, x - w / 2, y, x + w / 2, y + h, 0.03); Ink.ink(c, frame, W); Ink.box(c, x - w / 2 + 0.05, y + 0.05, x + w / 2 - 0.05, y + h - 0.05, 0.01); c.fillStyle = glass; c.fill(); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); c.moveTo(x - w / 2, y + h / 2); c.lineTo(x + w / 2, y + h / 2); Ink.stroke(c, frame, 0.04); };
  const door = (c, x, w, h, col) => { Ink.shape(c, () => Ink.box(c, x - w / 2, 0, x + w / 2, h, [0.01, 0.01, w / 2.2, w / 2.2]), col, () => { c.fillStyle = Ink.light(col, 0.18); c.fillRect(x - 0.05, 0, 0.1, h); }); Ink.circle(c, x + w * 0.28, h * 0.46, 0.04); c.fillStyle = '#ffd34d'; c.fill(); };

  // [bounds, draw(c, variant, glass colour)], the place of the chimney's smoke; post: how high the post's sign hangs when it is the post office
  const HOUSE = {
    valley: { b: [-1.75, -0.05, 1.75, 3.25], smoke: [0.72, 3.25], post: 1.5, draw: (c, v, g) => ThingsArt.house(c, 1 + v % 3, g) },
    forest: { b: [-1.95, -0.05, 1.95, 3.75], smoke: [0.95, 3.35], draw(c, v, g) {                    // a fat mushroom with a door
      const col = ['#e4543f', '#8d63c9', '#e8973a'][v % 3];
      Ink.shape(c, () => { c.beginPath(); c.moveTo(-1.2, 0); c.quadraticCurveTo(-0.95, 0.9, -1.02, 1.8); c.lineTo(1.02, 1.8); c.quadraticCurveTo(0.95, 0.9, 1.2, 0); c.closePath(); }, '#fbeed6', () => { c.fillStyle = 'rgba(120,70,130,.16)'; c.fillRect(-2, 0, 1.15, 3); c.fillRect(-2, 1.4, 4, 1); });
      Ink.box(c, 0.8, 2.5, 1.08, 3.3, 0.03); Ink.ink(c, '#c98a72', W);
      Ink.shape(c, () => { c.beginPath(); c.moveTo(-1.85, 1.65); c.bezierCurveTo(-1.7, 4.25, 1.7, 4.25, 1.85, 1.65); c.quadraticCurveTo(0, 2.0, -1.85, 1.65); c.closePath(); }, col, () => { Ink.oval(c, -0.9, 1.7, 1.5, 0.85, 0.3); c.fillStyle = Ink.dark(col, 0.2); c.fill(); Ink.oval(c, 0.35, 3.15, 0.95, 0.27, -0.1); c.fillStyle = Ink.light(col, 0.3); c.fill(); for (const p of [[-1.2, 2.3, 0.2], [-0.45, 3.0, 0.24], [0.45, 2.4, 0.27], [1.2, 2.2, 0.17], [-0.3, 2.2, 0.13]]) { Ink.oval(c, p[0], p[1], p[2], p[2] * 0.78); c.fillStyle = '#fff6e4'; c.fill(); } });
      door(c, -0.02, 0.62, 1.15, '#8a5a3c'); for (const x of [-0.7, 0.68]) { Ink.circle(c, x, 0.95, 0.24); Ink.ink(c, '#a86a3c', W); Ink.circle(c, x, 0.95, 0.18); c.fillStyle = g; c.fill(); c.beginPath(); c.moveTo(x - 0.2, 0.95); c.lineTo(x + 0.2, 0.95); c.moveTo(x, 0.75); c.lineTo(x, 1.15); Ink.stroke(c, '#a86a3c', 0.04); }
    } },
    canyon: { b: [-1.85, -0.05, 1.85, 3.1], smoke: [-0.95, 3.1], draw(c, v, g) {                     // boards, a false front, a porch roof
      const wall = ['#d9a066', '#c98d6a', '#dfb277'][v % 3];
      Ink.box(c, -1.1, 2.0, -0.82, 3.05, 0.02); Ink.ink(c, '#9c8a96', W);
      Ink.shape(c, () => Ink.poly(c, [[-1.45, 0], [1.45, 0], [1.45, 2.2], [0.95, 2.2], [0.95, 2.7], [-0.7, 2.7], [-0.7, 2.2], [-1.45, 2.2]], 0.03), wall, () => { c.strokeStyle = Ink.dark(wall, 0.28); c.lineWidth = 0.03; for (let y = 0.2; y < 2.8; y += 0.24) { c.beginPath(); c.moveTo(-2, y); c.lineTo(2, y); c.stroke(); } c.fillStyle = 'rgba(110,40,90,.16)'; c.fillRect(-2, 0, 1.2, 3); });
      Ink.box(c, -0.5, 2.28, 0.76, 2.6, 0.03); Ink.ink(c, '#fff0d2', 0.04); for (const s of [-1, 1]) { c.save(); c.translate(0.13, 2.44); c.rotate(s * 0.75); Ink.box(c, -0.02, -0.12, 0.02, 0.12); c.fillStyle = '#8a5a3c'; c.fill(); Ink.box(c, -0.1, 0.07, 0.1, 0.13, 0.02); c.fillStyle = LINE; c.fill(); c.restore(); }
      door(c, 0, 0.62, 1.15, '#8d4f36'); pane(c, -0.88, 0.6, 0.52, 0.6, g, '#7f4c36'); pane(c, 0.88, 0.6, 0.52, 0.6, g, '#7f4c36');
      Ink.poly(c, [[-1.75, 1.42], [1.75, 1.42], [1.5, 1.72], [-1.5, 1.72]], 0.03); Ink.ink(c, ['#b8483a', '#4f8fa8', '#a8623a'][v % 3], W); for (const x of [-1.6, 1.6]) { Ink.box(c, x - 0.05, 0, x + 0.05, 1.45); Ink.ink(c, '#8d5a3c', 0.04); }
    } },
    snow: { b: [-1.95, -0.05, 1.95, 3.45], smoke: [0.78, 3.4], post: 1.62, draw(c, v, g) {                       // round logs, a thick white roof
      const wall = ['#b0764a', '#a2684a', '#bd855a'][v % 3];
      Ink.shape(c, () => Ink.box(c, -1.35, 0, 1.35, 1.75, 0.04), wall, () => { for (let y = 0.12; y < 1.8; y += 0.27) { c.fillStyle = Ink.light(wall, 0.16); c.fillRect(-2, y + 0.04, 4, 0.06); c.fillStyle = Ink.dark(wall, 0.35); c.fillRect(-2, y + 0.18, 4, 0.03); } c.fillStyle = 'rgba(60,40,130,.18)'; c.fillRect(-2, 0, 1.1, 2); });
      for (const x of [-1.38, 1.38]) for (let y = 0.15; y < 1.7; y += 0.27) { Ink.circle(c, x, y, 0.12); Ink.ink(c, '#e0b07a', 0.035); }
      Ink.box(c, 0.6, 2.2, 0.95, 3.1, 0.02); Ink.ink(c, '#8d8aa0', W); Ink.blob(c, [[0.5, 3.05], [0.78, 3.32], [1.05, 3.05]]); Ink.ink(c, '#ffffff', 0.035, '#8ea6cf');
      Ink.shape(c, () => Ink.blob(c, [[-2.1, 1.5], [-1.6, 2.0], [-0.8, 3.1], [0, 3.05], [0.8, 3.1], [1.6, 2.0], [2.1, 1.5], [1.2, 1.62], [0.4, 1.48], [-0.5, 1.62], [-1.3, 1.5]]), '#ffffff', () => { Ink.blob(c, [[-2.4, 1.2], [-2.0, 2.0], [-1.0, 2.9], [-0.7, 2.0], [0.4, 1.8], [2.2, 1.7], [2.2, 1.2]]); c.fillStyle = '#d3e1f7'; c.fill(); }, W, '#6f87b8');
      door(c, 0, 0.62, 1.15, '#7d4a3c'); pane(c, -0.88, 0.6, 0.5, 0.6, g, '#6d4638'); pane(c, 0.88, 0.6, 0.5, 0.6, g, '#6d4638'); for (const x of [-0.88, 0.88]) { Ink.blob(c, [[x - 0.36, 0.52], [x, 0.7], [x + 0.36, 0.52]]); Ink.ink(c, '#ffffff', 0.03, '#8ea6cf'); }
    } }
  };
  const nameOf = (art) => Object.keys(REGION_ART).find((n) => REGION_ART[n].n === art.n) || 'valley';
  const styleOf = (art) => (HOUSE[nameOf(art)] ? nameOf(art) : 'valley');
  const asleep = (c) => { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(52,44,104,.46)'; c.fillRect(-20, -20, 40, 40); c.globalCompositeOperation = 'source-over'; };

  // the same picture twice, asleep and awake, faded into each other
  function both(ctx, key, b, on, draw) {
    if (on < 1) Sprites.put(ctx, Sprites.get(key + '|0', b, (c) => { draw(c, NIGHT); asleep(c); }, 1, true));
    if (on > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * on; Sprites.put(ctx, Sprites.get(key + '|1', b, (c) => draw(c, GLOW), 1, true)); ctx.globalAlpha = was; }
  }
  // a house with smoke when it is awake
  function house(ctx, art, v, on, t) {
    const s = styleOf(art), H = HOUSE[s];
    if (on > 0.3 && H.smoke) for (let i = 0; i < 3; i++) { const k = (t * 0.28 + i / 3 + v * 0.17) % 1; ctx.globalAlpha = 0.6 * on * Math.sin(k * Math.PI); Ink.circle(ctx, H.smoke[0] + Math.sin(k * 5 + i) * 0.12 + k * 0.5, H.smoke[1] + k * 1.3, 0.1 + k * 0.17); ctx.fillStyle = '#ffffff'; ctx.fill(); } ctx.globalAlpha = 1;
    both(ctx, 'hs|' + s + v % 3, H.b, on, (c, g) => H.draw(c, v, g));
  }

  // ---------- one landmark per region: it turns, runs or shines when the post has come ----------
  const MARK = {
    valley(ctx, art, on, t) {                                            // the mill
      both(ctx, 'mill', [-1.3, -0.05, 1.3, 4.5], on, (c, g) => { Ink.shape(c, () => Ink.poly(c, [[-1.1, 0], [1.1, 0], [0.7, 3.3], [-0.7, 3.3]], 0.05), '#fff0d2', () => { c.fillStyle = 'rgba(120,60,120,.15)'; c.fillRect(-2, 0, 1.7, 5); }); Ink.poly(c, [[-0.95, 3.2], [0.95, 3.2], [0, 4.4]], 0.08); Ink.ink(c, '#c9563f', W); door(c, 0, 0.62, 1.1, '#8a5a3c'); pane(c, 0, 1.75, 0.5, 0.55, g); });
      ctx.save(); ctx.translate(0, 3.35); ctx.rotate(-Ink.phase('mill', 0.9 * on, t) - 0.4); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); Sprites.put(ctx, Sprites.get('sail', [-0.1, 0, 0.62, 2.25], (c) => { Ink.box(c, -0.04, 0, 0.04, 2.15); Ink.ink(c, '#8a5a3c', 0.04); Ink.box(c, 0.05, 0.6, 0.55, 2.1, 0.02); Ink.ink(c, '#fffaf0', 0.045); c.beginPath(); for (const y of [1.0, 1.4, 1.8]) { c.moveTo(0.05, y); c.lineTo(0.55, y); } Ink.stroke(c, '#c9a27a', 0.03); })); } Ink.circle(ctx, 0, 0, 0.15); Ink.ink(ctx, '#ffd23f', W); ctx.restore();
    },
    forest(ctx, art, on, t) {                                            // a string of lanterns between two trunks
      const P = (k) => [-1.9 + 3.8 * k, 3.0 - Math.sin(k * Math.PI) * 0.8];
      for (const x of [-1.95, 1.95]) Ink.tube(ctx, [[x, 0], [x * 0.98, 1.6], [x, 3.2]], 0.2, art.trunk);
      ctx.beginPath(); for (let i = 0; i <= 12; i++) { const p = P(i / 12); ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } Ink.stroke(ctx, LINE, 0.045);
      for (let i = 0; i < 6; i++) { const p = P((i + 0.5) / 6), l = on * 6 > i ? 1 : 0, y = p[1] - 0.24; if (l) { ctx.globalAlpha = 0.35 + Math.sin(t * 2 + i) * 0.08; Ink.circle(ctx, p[0], y, 0.42); ctx.fillStyle = '#fff0a0'; ctx.fill(); ctx.globalAlpha = 1; } Ink.oval(ctx, p[0], y, 0.17, 0.2); Ink.ink(ctx, l ? ['#ffd84a', '#ff9a5a', '#9fe86a'][i % 3] : '#6a6488', 0.045); }
    },
    canyon(ctx, art, on, t) {                                            // the tower over the shaft; water runs into the trough
      ctx.save(); ctx.translate(0, 3.85); ctx.rotate(-Ink.phase('pit', 1.6 * on, t)); Sprites.put(ctx, Sprites.get('pitwheel', [-0.75, -0.75, 0.75, 0.75], (c) => { Ink.circle(c, 0, 0, 0.62); Ink.stroke(c, LINE, 0.19); Ink.circle(c, 0, 0, 0.62); Ink.stroke(c, '#d0563c', 0.1); for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3; c.beginPath(); c.moveTo(Math.cos(q) * 0.6, Math.sin(q) * 0.6); c.lineTo(-Math.cos(q) * 0.6, -Math.sin(q) * 0.6); Ink.stroke(c, LINE, 0.08); } Ink.circle(c, 0, 0, 0.13); Ink.ink(c, '#ffd23f', 0.045); })); ctx.restore();
      both(ctx, 'pit', [-1.7, -0.05, 1.9, 4.1], on, (c, g) => { for (const p of [[[-1.3, 0], [-0.22, 3.8]], [[1.3, 0], [0.22, 3.8]], [[-1.0, 1.05], [1.0, 1.05]], [[-0.68, 2.2], [0.68, 2.2]], [[-1.0, 1.05], [0.68, 2.2]]]) Ink.tube(c, p, 0.14, '#b07a4c'); Ink.box(c, -0.5, 0, 0.5, 1.0, [0.01, 0.01, 0.3, 0.3]); Ink.ink(c, '#3b2338', W); Ink.circle(c, 0, 1.45, 0.14); Ink.ink(c, g, W); Ink.box(c, 0.85, 0, 1.8, 0.36, 0.04); Ink.ink(c, '#a86a3c', W); });
      if (on > 0) { ctx.globalAlpha = on; Ink.tube(ctx, [[1.75, 0.95], [1.5, 0.95], [1.4, 0.86]], 0.09, '#9c8a96'); ctx.beginPath(); ctx.moveTo(1.38, 0.85); ctx.quadraticCurveTo(1.3 + Math.sin(t * 9) * 0.02, 0.6, 1.3, 0.34); Ink.stroke(ctx, '#7fd0f2', 0.1); Ink.box(ctx, 0.92, 0.29, 1.73, 0.38, 0.02); ctx.fillStyle = '#7fd0f2'; ctx.fill(); ctx.globalAlpha = 1; }
    },
    snow(ctx, art, on, t) {                                              // the big fir of the village with its lights
      ctx.save(); ctx.scale(1.05, 1.05); Sprites.put(ctx, PlantsArt.plant('firSnow', art, 1)); ctx.restore();
      const C = ['#ff5a4e', '#ffd23f', '#5ad0ff', '#8df26a', '#ff8fd0'];
      for (let i = 0; i < 15; i++) { const y = 0.75 + (i / 15) * 3.3, w = 1.05 * (1 - y / 5.2), x = Math.sin(i * 2.4) * w, l = on * 15 > i; if (l) { ctx.globalAlpha = 0.3 + Math.sin(t * 4 + i * 1.7) * 0.15; Ink.circle(ctx, x, y, 0.2); ctx.fillStyle = C[i % 5]; ctx.fill(); ctx.globalAlpha = 1; } Ink.circle(ctx, x, y, 0.075); Ink.ink(ctx, l ? C[i % 5] : '#5a6590', 0.03); }
      if (on > 0.9) { Ink.star(ctx, 0, 4.75, 0.34 + Math.sin(t * 3) * 0.03); Ink.ink(ctx, '#ffe05a', W); }
    }
  };
  const mark = (ctx, art, on, t) => (MARK[styleOf(art)])(ctx, art, on, t);
  const add = (houses, marks) => { Object.assign(HOUSE, houses); Object.assign(MARK, marks); };
  // the post office at the start: the region's own house where it has one that can carry the sign, else the valley's
  const office = (art) => (HOUSE[styleOf(art)].post ? art : REGION_ART.valley), signAt = (art) => HOUSE[styleOf(office(art))].post;
  return { house, mark, both, add, office, signAt, styleOf, get STYLES() { return Object.keys(HOUSE); } };
})();
