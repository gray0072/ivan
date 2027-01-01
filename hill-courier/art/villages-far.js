// The villages of the far regions: the smiths under Kettle Volcano with their giant kettle, the stone huts of Storm Summit with the wheel of the cable road, the base on the Moon with its dish and
// rocket; and the lighthouse where the last road ends. The same convention as art/villages.js (on: 0 asleep to 1 alive), adds to VillageArt.

(() => {
  const { LINE, W } = Ink, TAU = Math.PI * 2;
  const line = (c, pts, col, w) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); Ink.stroke(c, col, w); };
  const arch = (c, x, w, h, col) => { Ink.shape(c, () => Ink.box(c, x - w / 2, 0, x + w / 2, h, [0.01, 0.01, w / 2.1, w / 2.1]), col, () => { c.fillStyle = Ink.light(col, 0.18); c.fillRect(x - 0.05, 0, 0.1, h); }); Ink.circle(c, x + w * 0.28, h * 0.46, 0.04); c.fillStyle = '#ffd34d'; c.fill(); };
  const blocks = (c, x0, x1, y1, col) => { for (let y = 0, i = 0; y < y1; y += 0.3, i++) for (let x = x0 - (i % 2) * 0.25; x < x1; x += 0.5) { const h = Ink.hash(Math.round(x * 20) + i * 97); c.fillStyle = h > 0.6 ? Ink.light(col, 0.12) : h < 0.25 ? Ink.dark(col, 0.14) : col; Ink.box(c, x + 0.02, y + 0.02, x + 0.47, y + 0.27, 0.06); c.fill(); } };
  const round = (c, x, y, r, g, frame) => { Ink.circle(c, x, y, r + 0.06); Ink.ink(c, frame, W); Ink.circle(c, x, y, r); c.fillStyle = g; c.fill(); line(c, [[x - r, y], [x + r, y]], frame, 0.04); line(c, [[x, y - r], [x, y + r]], frame, 0.04); };

  const HOUSE = {
    volcano: { b: [-1.95, -0.05, 1.95, 3.9], smoke: [0.98, 3.85], post: 1.62, draw(c, v, g) {      // a smithy: basalt, a fat chimney, a forge behind the big window
      const s = ['#7d6d88', '#87707c', '#746a86'][v % 3]; Ink.shape(c, () => Ink.poly(c, [[0.68, 1.4], [1.32, 1.4], [1.22, 3.75], [0.76, 3.75]], 0.03), s, () => { blocks(c, 0.4, 1.6, 4, s); c.fillStyle = 'rgba(40,20,70,.25)'; c.fillRect(0.4, 0, 0.45, 4); }); Ink.box(c, 0.66, 3.62, 1.32, 3.82, 0.04); Ink.ink(c, '#a8574a', W);
      Ink.shape(c, () => Ink.box(c, -1.45, 0, 1.45, 1.8, 0.05), s, () => { blocks(c, -1.6, 1.6, 1.9, s); c.fillStyle = 'rgba(40,20,70,.22)'; c.fillRect(-2, 0, 0.95, 3); });
      Ink.shape(c, () => Ink.poly(c, [[-1.85, 1.6], [1.85, 1.6], [1.25, 2.75], [-1.25, 2.75]], 0.08), ['#a8483f', '#8f4f6a', '#b0603c'][v % 3], () => { for (let y = 1.6, i = 0; y < 2.8; y += 0.24, i++) for (let x = -2 + (i % 2) * 0.15; x < 2; x += 0.3) { c.beginPath(); c.arc(x, y + 0.24, 0.15, Math.PI, 0); c.strokeStyle = 'rgba(60,20,60,.4)'; c.lineWidth = 0.035; c.stroke(); } c.fillStyle = 'rgba(255,220,170,.25)'; c.fillRect(-2, 2.55, 4, 0.12); });
      arch(c, -0.78, 0.62, 1.18, '#6d4038'); Ink.box(c, 0.05, 0.45, 1.12, 1.3, [0.02, 0.02, 0.4, 0.4]); Ink.ink(c, '#4c3a56', W); Ink.box(c, 0.13, 0.52, 1.04, 1.22, [0.01, 0.01, 0.34, 0.34]); c.fillStyle = g; c.fill(); c.save(); c.translate(0.58, 0.52); c.scale(0.62, 0.62); Ink.poly(c, [[-0.2, 0], [0.2, 0], [0.12, 0.2], [0.44, 0.34], [0.44, 0.44], [-0.32, 0.44], [-0.32, 0.32], [-0.12, 0.2]]); c.fillStyle = '#3b2a48'; c.fill(); c.restore();
    } },
    summit: { b: [-1.95, -0.05, 1.95, 3.35], smoke: [-0.85, 3.25], post: 1.56, draw(c, v, g) {      // low, of field stones, its turf roof tied down with ropes and stones
      const s = ['#b3adbb', '#a7a5b8', '#beb4b2'][v % 3]; Ink.box(c, -1.05, 1.9, -0.65, 3.1, 0.03); Ink.ink(c, '#8d879a', W); Ink.box(c, -1.13, 3.0, -0.57, 3.16, 0.03); Ink.ink(c, '#736c82', W);
      Ink.shape(c, () => Ink.box(c, -1.5, 0, 1.5, 1.6, 0.05), s, () => { blocks(c, -1.7, 1.7, 1.7, s); c.fillStyle = 'rgba(50,40,110,.2)'; c.fillRect(-2, 0, 0.95, 3); });
      Ink.shape(c, () => Ink.blob(c, [[-2.1, 1.35], [-1.7, 1.8], [-0.9, 2.6], [0, 2.85], [0.9, 2.6], [1.7, 1.8], [2.1, 1.35], [0, 1.5]]), '#8fae52', () => { c.fillStyle = '#6c8a44'; c.fillRect(-3, 1.2, 1.7, 2); for (let i = 0; i < 26; i++) { const x = -1.7 + Ink.hash(i) * 3.4, y = 1.5 + Ink.hash(i + 40) * 1.2; line(c, [[x, y], [x + 0.06, y + 0.14]], i % 2 ? '#bdd06f' : '#6c8a44', 0.045); } });
      for (const x of [-1.0, -0.05, 0.9]) { c.beginPath(); c.moveTo(x - 0.35, 1.45); c.quadraticCurveTo(x - 0.1, 2.5, x + 0.1, 2.72 - Math.abs(x) * 0.2); Ink.stroke(c, '#efe0ba', 0.045); Ink.oval(c, x - 0.36, 1.36, 0.12, 0.1); Ink.ink(c, '#8d879a', 0.035); }
      arch(c, 0, 0.62, 1.12, ['#4a78b4', '#b4574a', '#4f8f78'][v % 3]); round(c, -0.86, 0.85, 0.21, g, '#f4ecdc'); round(c, 0.86, 0.85, 0.21, g, '#f4ecdc');
    } },
    moon: { b: [-2.05, -0.05, 2.05, 2.75], smoke: null, post: 1.5, draw(c, v, g) {                  // two domes and a passage between them
      const col = '#eeedf8', dome = (x, r, h) => Ink.shape(c, () => { c.beginPath(); c.moveTo(x - r, 0); c.lineTo(x - r, h * 0.35); c.bezierCurveTo(x - r, h * 1.22, x + r, h * 1.22, x + r, h * 0.35); c.lineTo(x + r, 0); c.closePath(); }, col, () => { c.fillStyle = '#b8b4d2'; c.fillRect(x - r, -1, r * 0.62, 5); c.fillStyle = ['#e8604c', '#f2b53c', '#5b9fd8'][v % 3]; c.fillRect(x - r, h * 0.36, r * 2, 0.13); for (const q of [-0.45, 0.45]) { c.beginPath(); c.moveTo(x + q * r, h * 0.5); c.quadraticCurveTo(x + q * r * 0.8, h * 0.85, x, h * 1.0); Ink.stroke(c, '#c9c6de', 0.035); } });
      dome(1.05, 0.92, 1.75); dome(-0.5, 1.4, 2.35); Ink.shape(c, () => Ink.box(c, -0.92, 0, -0.08, 1.2, [0.02, 0.02, 0.3, 0.3]), '#8f8bb0', () => { c.fillStyle = '#b8b4d2'; c.fillRect(-0.55, 0, 0.1, 2); }); Ink.circle(c, -0.5, 0.72, 0.13); Ink.ink(c, '#5b5784', 0.04); round(c, 0.4, 1.28, 0.17, g, '#8f8bb0'); round(c, -1.35, 1.28, 0.17, g, '#8f8bb0'); round(c, 1.15, 1.0, 0.2, g, '#8f8bb0');
      line(c, [[-0.5, 2.1], [-0.5, 2.6]], LINE, 0.07); Ink.circle(c, -0.5, 2.62, 0.08); Ink.ink(c, '#ff6a5a', 0.035);
    } }
  };

  const both = VillageArt.both, puff = (ctx, x, y, r, a) => { ctx.globalAlpha = a; Ink.circle(ctx, x, y, r); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = 1; };
  const MARK = {
    // the great kettle: under it the fire, out of it tea for the whole mountain
    volcano(ctx, art, on, t) {
      if (on > 0) { ctx.globalAlpha = on; for (let i = 0; i < 5; i++) { const x = -0.7 + i * 0.35, h = 0.42 + 0.2 * Math.sin(t * 9 + i * 2.1); Ink.poly(ctx, [[x - 0.2, 0.08], [x + 0.2, 0.08], [x + 0.04 * Math.sin(t * 7 + i), 0.12 + h]], 0.05); ctx.fillStyle = i % 2 ? '#ffb648' : '#ff7a3c'; ctx.fill(); } ctx.globalAlpha = 1; for (let i = 0; i < 6; i++) { const k = (t * 0.45 + i / 6) % 1; puff(ctx, 2.0 + k * 0.9, 2.75 + k * 1.5, 0.12 + k * 0.34, Math.sin(k * Math.PI) * 0.75 * on); } }
      both(ctx, 'kettle', [-2.0, -0.05, 2.1, 3.0], on, (c) => { for (const x of [-1.05, 1.05]) Ink.tube(c, [[x * 1.25, 0], [x * 0.9, 0.95]], 0.13, '#5a4a5c'); for (const x of [-0.6, 0, 0.6]) { Ink.box(c, x - 0.34, 0, x + 0.3, 0.17, 0.08); Ink.ink(c, '#7a5140', 0.04); } Ink.poly(c, [[1.0, 1.35], [1.9, 2.55], [1.62, 2.72], [0.85, 1.95]], 0.06); Ink.ink(c, '#c9793f', W); c.beginPath(); c.arc(-0.1, 2.0, 1.25, 0.9, Math.PI - 0.55); Ink.stroke(c, LINE, 0.24); c.beginPath(); c.arc(-0.1, 2.0, 1.25, 0.9, Math.PI - 0.55); Ink.stroke(c, '#6d5148', 0.13); Ink.shape(c, () => Ink.blob(c, [[-1.45, 0.85], [-1.35, 2.15], [-0.4, 2.6], [0.4, 2.6], [1.35, 2.15], [1.45, 0.85]]), '#d9854a', () => { Ink.oval(c, -0.45, 2.05, 0.42, 0.2, 0.5); c.fillStyle = '#ffd09a'; c.fill(); c.fillStyle = 'rgba(110,30,70,.28)'; c.fillRect(-2, 0.5, 4, 0.75); Ink.star(c, 0.05, 1.55, 0.3); Ink.ink(c, '#ffd86a', 0.035); }); });
      ctx.save(); ctx.translate(0, 2.42 + (on > 0.5 ? Math.abs(Math.sin(t * 13)) * 0.07 : 0)); ctx.rotate(on > 0.5 ? Math.sin(t * 13) * 0.03 : 0); Sprites.put(ctx, Sprites.get('kettlelid', [-0.72, -0.05, 0.72, 0.5], (c) => { Ink.blob(c, [[-0.68, 0], [-0.4, 0.26], [0.4, 0.26], [0.68, 0]]); Ink.ink(c, '#b8643a', W); Ink.circle(c, 0, 0.32, 0.11); Ink.ink(c, '#4c3a56', 0.045); })); ctx.restore();
    },
    // the station of the cable road: when the post is here the wheel turns again and a gondola sets off
    summit(ctx, art, on, t) {
      ctx.beginPath(); ctx.moveTo(0, 4.12); ctx.lineTo(4.4, 5.0); ctx.moveTo(0, 2.78); ctx.lineTo(4.4, 3.66); Ink.stroke(ctx, '#3a3556', 0.045);
      ctx.save(); ctx.translate(0, 3.45); ctx.rotate(-Ink.phase('cable', 1.5 * on, t)); Sprites.put(ctx, Sprites.get('cablewheel', [-0.85, -0.85, 0.85, 0.85], (c) => { Ink.circle(c, 0, 0, 0.68); Ink.stroke(c, LINE, 0.23); Ink.circle(c, 0, 0, 0.68); Ink.stroke(c, '#d5705f', 0.13); for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3; line(c, [[Math.cos(q) * 0.64, Math.sin(q) * 0.64], [-Math.cos(q) * 0.64, -Math.sin(q) * 0.64]], LINE, 0.1); } Ink.circle(c, 0, 0, 0.16); Ink.ink(c, '#ffd23f', 0.045); })); ctx.restore();
      both(ctx, 'station', [-1.6, -0.05, 1.6, 3.6], on, (c, g) => { for (const s of [-1, 1]) Ink.tube(c, [[s * 1.15, 0], [0, 3.4]], 0.17, '#8f93b0'); Ink.box(c, -1.4, 0, 1.4, 1.5, 0.05); Ink.ink(c, '#b98a62', W); for (let x = -1.2; x < 1.4; x += 0.28) line(c, [[x, 0.05], [x, 1.45]], '#9a6d4c', 0.03); Ink.poly(c, [[-1.6, 1.42], [1.6, 1.42], [1.25, 1.85], [-1.25, 1.85]], 0.03); Ink.ink(c, '#4a78b4', W); Ink.box(c, -1.05, 0.55, 0.05, 1.2, 0.05); Ink.ink(c, g, W, '#f4ecdc'); Ink.box(c, 0.35, 0, 1.0, 1.15, 0.04); Ink.ink(c, '#6d4038', W); });
      const k = on > 0.9 ? (t * 0.09) % 1 : 0.12, x = 0.5 + k * 3.4; ctx.save(); ctx.translate(x, 4.12 + x * 0.2); ctx.scale(0.5, 0.5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -0.7); Ink.stroke(ctx, '#3a3556', 0.12); Ink.box(ctx, -0.68, -1.78, 0.68, -0.68, 0.22); Ink.ink(ctx, '#d5705f', 0.08); Ink.box(ctx, -0.45, -1.35, 0.45, -0.92, 0.08); Ink.ink(ctx, on > 0.5 ? '#ffdf78' : '#5b5784', 0.05); ctx.restore();
    },
    // a dish that listens, and turns to the one who comes; a small rocket with a light on
    moon(ctx, art, on, t) {
      both(ctx, 'rocket', [0.5, -0.05, 2.3, 4.2], on, (c, g) => { c.translate(1.4, 0); for (const s of [-1, 1]) { Ink.poly(c, [[s * 0.35, 1.0], [s * 0.82, 0.25], [s * 0.72, 0], [s * 0.3, 0.45]], 0.04); Ink.ink(c, '#e8604c', W); } Ink.shape(c, () => { c.beginPath(); c.moveTo(-0.45, 0.45); c.bezierCurveTo(-0.75, 2.2, -0.35, 3.4, 0, 4.0); c.bezierCurveTo(0.35, 3.4, 0.75, 2.2, 0.45, 0.45); c.closePath(); }, '#f4f3fb', () => { c.fillStyle = '#c4c0dc'; c.fillRect(-1, 0, 0.72, 5); c.fillStyle = '#e8604c'; c.fillRect(-1, 3.1, 2, 1.2); c.fillRect(-1, 0.75, 2, 0.18); }); round(c, 0, 2.2, 0.22, g, '#8f8bb0'); round(c, 0, 1.5, 0.15, g, '#8f8bb0'); Ink.box(c, -0.28, 0.25, 0.28, 0.47, 0.03); Ink.ink(c, '#5b5784', 0.045); });
      both(ctx, 'mast', [-1.5, -0.05, -0.1, 1.75], on, (c) => { for (const s of [-1, 1]) Ink.tube(c, [[-0.8 + s * 0.55, 0], [-0.8, 1.6]], 0.09, '#a9a5c4'); line(c, [[-1.12, 0.7], [-0.48, 0.7]], LINE, 0.08); });
      ctx.save(); ctx.translate(-0.8, 1.85); ctx.rotate(on * (0.35 + Math.sin(t * 0.6) * 0.5)); Sprites.put(ctx, Sprites.get('dish', [-1.05, -0.35, 1.05, 1.15], (c) => { line(c, [[0, 0.1], [0, 0.95]], LINE, 0.07); Ink.circle(c, 0, 0.98, 0.09); Ink.ink(c, '#ff6a5a', 0.035); Ink.shape(c, () => { c.beginPath(); c.moveTo(-0.95, 0.62); c.quadraticCurveTo(0, -0.62, 0.95, 0.62); c.quadraticCurveTo(0, 0.24, -0.95, 0.62); c.closePath(); }, '#eeedf8', () => { c.fillStyle = '#b8b4d2'; c.fillRect(-1, -1, 0.7, 3); }); })); if (on > 0.5) for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; ctx.globalAlpha = (1 - k) * 0.7 * on; ctx.beginPath(); ctx.arc(0, 0.98, 0.25 + k * 0.9, 0.9, 2.24); Ink.stroke(ctx, '#ffe27a', 0.05); ctx.globalAlpha = 1; } ctx.restore();
    }
  };

  // the lighthouse of Storm Summit: 11 m high, its foot at 0,0, the lamp at LAMP. on: how bright the lamp is; a: where it looks
  const LAMP = [0, 9.62];
  function lighthouse(ctx, on, t) {
    both(ctx, 'light', [-2.6, -0.1, 2.6, 11.6], Math.min(1, on), (c, g) => {
      Ink.shape(c, () => Ink.blob(c, [[-2.5, -0.3], [-2.2, 0.55], [-1.2, 0.85], [1.2, 0.85], [2.2, 0.55], [2.5, -0.3]]), '#a49eac', () => { c.fillStyle = '#7d768c'; c.fillRect(-3, -1, 2.2, 3); });
      Ink.shape(c, () => Ink.poly(c, [[-1.35, 0.6], [1.35, 0.6], [0.85, 8.6], [-0.85, 8.6]]), '#fbf4e6', () => { c.fillStyle = '#e2574a'; for (const y of [1.5, 4.1, 6.7]) c.fillRect(-2, y, 4, 1.3); c.fillStyle = 'rgba(60,40,130,.2)'; c.fillRect(-2, 0, 1.45, 9); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0.45, 0, 0.16, 9); });
      Ink.box(c, -0.36, 0.72, 0.36, 1.75, [0.01, 0.01, 0.33, 0.33]); Ink.ink(c, '#4a78b4', W); for (const p of [[0.1, 3.3], [-0.08, 5.8], [0.06, 7.9]]) round(c, p[0], p[1], 0.17, g, '#fffaf0');
      Ink.box(c, -1.25, 8.55, 1.25, 8.8, 0.05); Ink.ink(c, '#4c475d', W); for (let x = -1.1; x < 1.2; x += 0.36) line(c, [[x, 8.8], [x, 9.15]], LINE, 0.045); line(c, [[-1.15, 9.15], [1.15, 9.15]], LINE, 0.06);
      Ink.shape(c, () => Ink.box(c, -0.7, 8.8, 0.7, 10.35, 0.04), g === '#443f66' ? '#5b5784' : '#fff6c4', () => { Ink.circle(c, 0, 9.62, 0.36); c.fillStyle = g === '#443f66' ? '#77729c' : '#ffffff'; c.fill(); }); for (const x of [-0.35, 0, 0.35]) line(c, [[x, 8.82], [x, 10.33]], '#4c475d', 0.05);
      Ink.poly(c, [[-0.95, 10.3], [0.95, 10.3], [0.2, 11.05], [-0.2, 11.05]], 0.05); Ink.ink(c, '#e2574a', W); Ink.circle(c, 0, 11.15, 0.13); Ink.ink(c, '#ffd23f', 0.045); line(c, [[0, 11.2], [0, 11.5]], LINE, 0.05);
    });
  }
  VillageArt.add(HOUSE, MARK); VillageArt.lighthouse = lighthouse; VillageArt.LAMP = LAMP;
})();
