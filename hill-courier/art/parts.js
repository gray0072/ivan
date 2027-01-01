// The parts in the machine: four engines, six energies, six gadgets, and the bottle of air that a burning engine carries on the Moon. Every one has its own silhouette and colour, so that it is
// known at a glance at phone size. Drawn into a box (metres, y up, x0,y0 = lower left corner). Used by art/car.js and the garage's drawer.

const PartsArt = (() => {
  const { LINE } = Ink, TAU = Math.PI * 2, W = 0.03;      // finer than the body: the parts are small
  const shape = (c, path, fill, inside, w = W) => Ink.shape(c, path, fill, inside, w);
  const tube = (c, pts, w, color) => Ink.tube(c, pts, w, color, LINE, W);

  // ---------- engines: (ctx, w, h) from 0,0 to w,h ----------
  const ENGINE = {
    petrol(c, w, h) {                        // grey block, red cover, round air filter: the good old one
      shape(c, () => Ink.box(c, w * 0.1, 0, w * 0.88, h * 0.62, 0.04), '#b9b3c2', () => { c.fillStyle = '#918a9f'; c.fillRect(0, 0, w, h * 0.16); c.fillStyle = '#e3dee6'; c.fillRect(0, h * 0.52, w, h * 0.12); });
      for (let i = 0; i < 4; i++) { Ink.box(c, w * (0.18 + i * 0.165), h * 0.22, w * (0.27 + i * 0.165), h * 0.46, 0.015); Ink.ink(c, '#7c748b', W * 0.45); }
      shape(c, () => Ink.box(c, w * 0.05, h * 0.56, w * 0.93, h * 0.76, 0.05), '#e8523f', () => { c.fillStyle = '#ff8a70'; c.fillRect(0, h * 0.69, w, h * 0.05); });
      shape(c, () => Ink.box(c, w * 0.26, h * 0.78, w * 0.74, h * 0.98, 0.05), '#f7d05a', () => { c.fillStyle = '#d79f2f'; for (let i = 0; i < 6; i++) c.fillRect(w * (0.3 + i * 0.075), h * 0.78, w * 0.025, h * 0.12); });
      Ink.circle(c, w * 0.9, h * 0.3, h * 0.19); Ink.ink(c, '#5d5470', W * 0.8);
    },
    diesel(c, w, h) {                        // big, green, riveted, a chimney (the chimney is drawn by the car)
      shape(c, () => Ink.box(c, w * 0.03, 0, w * 0.97, h * 0.72, 0.05), '#5c8a4c', () => { c.fillStyle = '#44703c'; c.fillRect(0, 0, w, h * 0.2); c.fillStyle = '#80ad63'; c.fillRect(0, h * 0.62, w, h * 0.06); });
      for (let i = 0; i < 3; i++) { Ink.box(c, w * (0.1 + i * 0.28), h * 0.62, w * (0.33 + i * 0.28), h * 0.98, 0.05); Ink.ink(c, '#6f9f58', W * 0.9); Ink.box(c, w * (0.14 + i * 0.28), h * 0.82, w * (0.29 + i * 0.28), h * 0.89, 0.02); Ink.ink(c, '#a5cf7d', 0); }
      Ink.box(c, w * 0.12, h * 0.24, w * 0.6, h * 0.5, 0.03); Ink.ink(c, '#f2d24b', W * 0.7);
      for (let i = 0; i < 3; i++) { Ink.poly(c, [[w * (0.16 + i * 0.15), h * 0.24], [w * (0.23 + i * 0.15), h * 0.24], [w * (0.3 + i * 0.15), h * 0.5], [w * (0.23 + i * 0.15), h * 0.5]]); Ink.ink(c, LINE, 0); }
      Ink.circle(c, w * 0.8, h * 0.33, h * 0.2); Ink.ink(c, '#39592f', W); Ink.circle(c, w * 0.8, h * 0.33, h * 0.08); Ink.ink(c, '#cfd8c0', W * 0.5);
    },
    electric(c, w, h) {                      // a smooth teal drum with copper windings and a lightning sign
      Ink.box(c, w * 0.1, 0, w * 0.9, h * 0.22, 0.03); Ink.ink(c, '#4c5b78', W);
      for (const s of [0, 1]) { shape(c, () => Ink.box(c, s ? w * 0.8 : w * 0.02, h * 0.16, s ? w * 0.98 : w * 0.2, h * 0.84, 0.05), '#e08a3f', () => { c.strokeStyle = '#a9561f'; c.lineWidth = 0.022; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, h * (0.22 + i * 0.12)); c.lineTo(w, h * (0.27 + i * 0.12)); c.stroke(); } }); }
      shape(c, () => Ink.box(c, w * 0.14, h * 0.08, w * 0.86, h * 0.95, 0.12), '#2fc0c4', () => { c.fillStyle = '#7ce8e0'; c.fillRect(0, h * 0.74, w, h * 0.12); c.fillStyle = '#1e94a4'; c.fillRect(0, 0, w, h * 0.27); });
      Ink.circle(c, w * 0.5, h * 0.5, h * 0.27); Ink.ink(c, '#12486a', W * 0.8);
      Ink.bolt(c, w * 0.5, h * 0.5, h * 0.42); Ink.ink(c, '#ffe95c', 0);
    },
    turbo(c, w, h) {                         // violet block, a big chrome snail, orange pipes
      shape(c, () => Ink.box(c, 0, 0, w * 0.72, h * 0.62, 0.05), '#6a59a8', () => { c.fillStyle = '#4e3f86'; c.fillRect(0, 0, w, h * 0.16); c.fillStyle = '#9484d2'; c.fillRect(0, h * 0.52, w, h * 0.06); });
      for (let i = 0; i < 3; i++) tube(c, [[w * (0.1 + i * 0.16), h * 0.5], [w * (0.12 + i * 0.17), h * 0.86], [w * (0.3 + i * 0.14), h * 0.88]], h * 0.085, '#ff9a3c');
      const x = w * 0.68, y = h * 0.52, r = Math.min(h * 0.43, w * 0.33);
      Ink.poly(c, [[x, y + r * 0.35], [x + r * 0.2, h], [x + r * 0.98, h], [x + r * 0.98, y]], 0.03); Ink.ink(c, '#c9d3e2', W);
      shape(c, () => Ink.circle(c, x, y, r), '#e8eef6', () => { Ink.circle(c, x + r * 0.25, y - r * 0.3, r * 0.95); c.fillStyle = '#b3bfd3'; c.fill(); Ink.circle(c, x, y, r * 0.8); c.fillStyle = '#d6deea'; c.fill(); });
      Ink.circle(c, x, y, r * 0.52); Ink.ink(c, '#3a3150', W * 0.8);
      for (let i = 0; i < 7; i++) { const q = i * TAU / 7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(q) * r * 0.3, y + Math.sin(q) * r * 0.3, x + Math.cos(q + 0.7) * r * 0.48, y + Math.sin(q + 0.7) * r * 0.48); Ink.stroke(c, '#aebbd0', r * 0.09); }
      Ink.circle(c, x, y, r * 0.13); Ink.ink(c, '#ffb14a', 0);
    }
  };

  // where the gauge of the stored energy sits in each box: [x0, y0, x1, y1] as shares
  const GAUGE = { tankS: [0.62, 0.2, 0.76, 0.72], tankL: [0.2, 0.42, 0.8, 0.56], batLight: [0.24, 0.2, 0.76, 0.52], batHeavy: [0.18, 0.2, 0.82, 0.42], batQuick: [0.2, 0.16, 0.8, 0.4], batSolar: [0.2, 0.12, 0.8, 0.34] };

  const ENERGY = {
    tankS(c, w, h) {                         // a small red can with a cross
      tube(c, [[w * 0.3, h * 0.82], [w * 0.36, h * 0.97], [w * 0.6, h * 0.97], [w * 0.64, h * 0.82]], h * 0.07, '#ff7a63');
      shape(c, () => Ink.box(c, w * 0.1, 0, w * 0.88, h * 0.84, 0.06), '#e8473d', () => { c.fillStyle = '#ff7a63'; c.fillRect(0, h * 0.7, w, h * 0.14); c.fillStyle = '#b92f3a'; c.fillRect(0, 0, w, h * 0.12); });
      c.beginPath(); c.moveTo(w * 0.2, h * 0.16); c.lineTo(w * 0.5, h * 0.66); c.moveTo(w * 0.5, h * 0.16); c.lineTo(w * 0.2, h * 0.66); Ink.stroke(c, '#ffb09a', 0.035);
    },
    tankL(c, w, h) {                         // a long silver drum with two straps
      shape(c, () => Ink.box(c, 0.01, h * 0.04, w - 0.01, h * 0.9, h * 0.38), '#e3a13d', () => { c.fillStyle = '#ffd07a'; c.fillRect(0, h * 0.66, w, h * 0.13); c.fillStyle = '#b87528'; c.fillRect(0, 0, w, h * 0.24); });
      for (const x of [0.17, 0.83]) { Ink.box(c, w * x - 0.03, h * 0.01, w * x + 0.03, h * 0.93, 0.01); Ink.ink(c, '#6d5b75', W * 0.6); }
      Ink.box(c, w * 0.42, h * 0.88, w * 0.58, h, 0.02); Ink.ink(c, '#e8473d', W * 0.7);
    },
    batLight(c, w, h) {                      // a slim sky-blue cell with a feather
      shape(c, () => Ink.box(c, w * 0.12, 0, w * 0.88, h * 0.74, 0.07), '#8fdcf5', () => { c.fillStyle = '#d5f6ff'; c.fillRect(0, h * 0.58, w, h * 0.09); c.fillStyle = '#56b3dc'; c.fillRect(0, 0, w, h * 0.12); });
      Ink.box(c, w * 0.38, h * 0.74, w * 0.62, h * 0.86, 0.02); Ink.ink(c, '#f3f7fb', W * 0.7);
      Ink.oval(c, w * 0.8, h * 0.82, w * 0.24, h * 0.09, 0.7); Ink.ink(c, '#ffffff', W * 0.6); c.beginPath(); c.moveTo(w * 0.62, h * 0.66); c.lineTo(w * 0.94, h * 0.94); Ink.stroke(c, '#9db9cc', 0.016);
    },
    batHeavy(c, w, h) {                      // a dark iron box with two poles
      for (const s of [0, 1]) { Ink.box(c, w * (0.18 + s * 0.48), h * 0.72, w * (0.34 + s * 0.48), h * 0.98, 0.02); Ink.ink(c, s ? '#e8473d' : '#4c8be0', W * 0.8); }
      shape(c, () => Ink.box(c, 0.01, 0, w - 0.01, h * 0.8, 0.05), '#5b5473', () => { c.fillStyle = '#7d7599'; c.fillRect(0, h * 0.62, w, h * 0.18); c.fillStyle = '#413a58'; c.fillRect(0, 0, w, h * 0.12); });
      for (const x of [0.08, 0.92]) for (const y of [0.1, 0.52]) { Ink.circle(c, w * x, h * y, 0.022); c.fillStyle = '#c4bcd8'; c.fill(); }
      c.beginPath(); c.moveTo(w * 0.2, h * 0.53); c.lineTo(w * 0.32, h * 0.53); c.moveTo(w * 0.68, h * 0.53); c.lineTo(w * 0.8, h * 0.53); c.moveTo(w * 0.74, h * 0.46); c.lineTo(w * 0.74, h * 0.6); Ink.stroke(c, '#f4eee2', 0.03);
    },
    batQuick(c, w, h) {                      // orange, with a double arrow
      Ink.box(c, w * 0.36, h * 0.8, w * 0.64, h * 0.95, 0.02); Ink.ink(c, '#f4eee2', W * 0.7);
      shape(c, () => Ink.box(c, w * 0.05, 0, w * 0.95, h * 0.84, 0.07), '#ff8f35', () => { c.fillStyle = '#ffc27a'; c.fillRect(0, h * 0.72, w, h * 0.08); c.fillStyle = '#d3621f'; c.fillRect(0, 0, w, h * 0.1); });
      for (const x of [0.26, 0.5]) { Ink.poly(c, [[w * x, h * 0.46], [w * (x + 0.14), h * 0.46], [w * (x + 0.27), h * 0.58], [w * (x + 0.14), h * 0.7], [w * x, h * 0.7], [w * (x + 0.13), h * 0.58]]); Ink.ink(c, '#fff3cf', 0); }
    },
    batSolar(c, w, h) {                      // a green cell under a blue panel
      shape(c, () => Ink.box(c, w * 0.12, 0, w * 0.88, h * 0.52, 0.05), '#5cb85a', () => { c.fillStyle = '#9be07d'; c.fillRect(0, h * 0.42, w, h * 0.06); });
      c.beginPath(); c.moveTo(w * 0.5, h * 0.5); c.lineTo(w * 0.5, h * 0.72); Ink.stroke(c, LINE, 0.07);
      const P = [[-0.02 * w, h * 0.6], [w * 0.92, h * 0.76], [w * 1.02, h * 1.0], [w * 0.08, h * 0.84]];
      shape(c, () => Ink.poly(c, P, 0.015), '#2f62c4', () => {
        c.strokeStyle = '#9cc8ff'; c.lineWidth = 0.018;
        for (let i = 1; i < 5; i++) { const t = i / 5; c.beginPath(); c.moveTo(P[0][0] + (P[1][0] - P[0][0]) * t, P[0][1] + (P[1][1] - P[0][1]) * t); c.lineTo(P[3][0] + (P[2][0] - P[3][0]) * t, P[3][1] + (P[2][1] - P[3][1]) * t); c.stroke(); }
        c.beginPath(); c.moveTo((P[0][0] + P[3][0]) / 2, (P[0][1] + P[3][1]) / 2); c.lineTo((P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2); c.stroke();
        Ink.poly(c, [[w * 0.2, h * 0.6], [w * 0.36, h * 0.6], [w * 0.52, h], [w * 0.4, h]]); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fill();
      });
    }
  };

  // ---------- gadgets: around 0,0 = the place where each is mounted ----------
  const GADGET = {
    winch(c) {                               // on the front bumper: a yellow drum with a hook (the rope is drawn when it is used)
      Ink.box(c, -0.13, -0.15, 0.13, 0.15, 0.04); Ink.ink(c, '#f2b83c', W * 0.9);
      Ink.circle(c, 0, 0, 0.09); Ink.ink(c, '#7c6f8c', W * 0.7); for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(-0.07, i * 0.04); c.lineTo(0.07, i * 0.04 + 0.02); Ink.stroke(c, '#e8dcc0', 0.018); }
      c.beginPath(); c.moveTo(0.12, 0); c.lineTo(0.2, 0); Ink.stroke(c, LINE, 0.045); c.beginPath(); c.arc(0.24, -0.03, 0.06, 1.6, -1.2, false); Ink.stroke(c, LINE, 0.09); c.beginPath(); c.arc(0.24, -0.03, 0.06, 1.6, -1.2, false); Ink.stroke(c, '#d8dfe8', 0.035);
    },
    wing(c) {                                // a racing wing on two stands
      for (const x of [-0.2, 0.12]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 0.06, 0.34); Ink.stroke(c, LINE, 0.1); c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 0.06, 0.34); Ink.stroke(c, '#8a7f9c', 0.045); }
      shape(c, () => Ink.poly(c, [[-0.55, 0.5], [-0.5, 0.36], [0.3, 0.3], [0.36, 0.36]], 0.05), '#fff2cf', () => { c.fillStyle = '#e8463a'; for (let i = 0; i < 3; i++) { Ink.poly(c, [[-0.5 + i * 0.3, 0.2], [-0.35 + i * 0.3, 0.2], [-0.3 + i * 0.3, 0.6], [-0.45 + i * 0.3, 0.6]]); c.fill(); } });
      Ink.poly(c, [[-0.62, 0.3], [-0.46, 0.28], [-0.44, 0.58], [-0.64, 0.64]], 0.03); Ink.ink(c, '#e8463a', W * 0.9);
    },
    booster(c) {                             // a fat rocket, nozzle to the left
      Ink.poly(c, [[-0.36, -0.13], [-0.22, -0.08], [-0.22, 0.08], [-0.36, 0.13]], 0.01); Ink.ink(c, '#6b6078', W * 0.9);
      shape(c, () => Ink.poly(c, [[-0.24, -0.13], [0.16, -0.13], [0.4, 0], [0.16, 0.13], [-0.24, 0.13]], [0.03, 0.08, 0.05, 0.08, 0.03]), '#f4eee2', () => { c.fillStyle = '#e8463a'; c.fillRect(0.14, -0.2, 0.4, 0.4); c.fillRect(-0.14, -0.2, 0.07, 0.4); c.fillStyle = 'rgba(60,20,80,.18)'; c.fillRect(-0.4, -0.2, 1, 0.12); });
      Ink.poly(c, [[-0.24, 0.1], [-0.02, 0.12], [-0.3, 0.26]], 0.02); Ink.ink(c, '#e8463a', W * 0.8);
    },
    floats(c, l = 1) {                       // an orange rubber float along the sill, l long
      shape(c, () => Ink.box(c, -l / 2, -0.13, l / 2, 0.13, 0.12), '#ff9738', () => { c.fillStyle = '#ffc27d'; c.fillRect(-l, 0.03, l * 2, 0.05); c.fillStyle = '#fff6e2'; for (const x of [-0.25, 0.25]) c.fillRect(l * x - 0.05, -0.2, 0.1, 0.4); c.fillStyle = 'rgba(90,20,60,.2)'; c.fillRect(-l, -0.2, l * 2, 0.12); });
    },
    magnet(c) {                              // a red horseshoe, poles up
      const p = () => { c.beginPath(); c.moveTo(-0.17, 0.14); c.lineTo(-0.17, 0); c.arc(0, 0, 0.17, Math.PI, 0, false); c.lineTo(0.17, 0.14); };
      p(); Ink.stroke(c, LINE, 0.15); p(); Ink.stroke(c, '#e8463a', 0.095); for (const s of [-1, 1]) { Ink.box(c, s * 0.17 - 0.047, 0.09, s * 0.17 + 0.047, 0.17); Ink.ink(c, '#e9eef4', 0); }
    },
    spring(c) {                              // a big coil with a foot, hangs under the belly
      GearArt.spring(c, 0, 0.05, 0, -0.24, '#7be06a', 0.12); Ink.box(c, -0.18, -0.26, 0.18, -0.19, 0.03); Ink.ink(c, '#4f9a48', W * 0.8);
    }
  };
  const GB = { winch: [-0.2, -0.2, 0.36, 0.2], wing: [-0.7, -0.05, 0.42, 0.7], booster: [-0.42, -0.2, 0.46, 0.32], floats: [-1.6, -0.2, 1.6, 0.2], magnet: [-0.3, -0.27, 0.3, 0.24], spring: [-0.24, -0.32, 0.24, 0.12] };

  const P = 0.05, q = (v) => Math.round(v * 100);
  // the solar panel stands up over its flat box
  const engine = (ctx, kind, b) => { const s = Sprites.get('en|' + kind + q(b.w) + '|' + q(b.h), [-P, -P, b.w + P, b.h + P], (c) => ENGINE[kind](c, b.w, b.h)); ctx.translate(b.x, b.y); Sprites.put(ctx, s); ctx.translate(-b.x, -b.y); };
  // level: 0..1 shows the store in the part's own window, undefined: full
  function energy(ctx, kind, b, level = 1) {
    if (kind === 'batSolar' && b.h < b.w * 0.44) b = { ...b, h: b.w * 0.44 };
    const s = Sprites.get('eg|' + kind + q(b.w) + '|' + q(b.h), [-P, -P, b.w + P, b.h + P], (c) => {
      ENERGY[kind](c, b.w, b.h); const g = GAUGE[kind]; Ink.box(c, b.w * g[0], b.h * g[1], b.w * g[2], b.h * g[3], 0.02); Ink.ink(c, '#2f2440', W * 0.6);
    });
    ctx.translate(b.x, b.y); Sprites.put(ctx, s);
    const g = GAUGE[kind], x0 = b.w * g[0], y0 = b.h * g[1], w = b.w * (g[2] - g[0]), h = b.h * (g[3] - g[1]), m = 0.022, l = Math.max(0, Math.min(1, level));
    ctx.fillStyle = l > 0.5 ? '#9df25a' : l > 0.22 ? '#ffd23f' : '#ff5a4e';
    if (w > h) ctx.fillRect(x0 + m, y0 + m, (w - 2 * m) * l, h - 2 * m); else ctx.fillRect(x0 + m, y0 + m, w - 2 * m, (h - 2 * m) * l);
    ctx.translate(-b.x, -b.y);
  }
  function gadget(ctx, kind, x, y, a = 0, len = 1) {
    const s = Sprites.get('ga|' + kind + (kind === 'floats' ? q(len) : ''), GB[kind], (c) => GADGET[kind](c, len));
    ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); Sprites.put(ctx, s); ctx.restore();
  }

  // The bottle of air of an engine on the Moon, upright on 0,0, BOTTLE wide and high: a clear cylinder, the blue air in it as high as `level` (it goes with the tank), a dial whose needle trembles with every breath
  const BOTTLE = [0.3, 0.74];
  function bottle(ctx, x, y, a, level, breath) {
    const [w, h] = BOTTLE, r = w / 2, y0 = 0.05, y1 = h - 0.17, l = Math.max(0, Math.min(1, level)); ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    Ink.box(ctx, -r, y0, r, y1, [0.07, 0.07, 0.13, 0.13]); ctx.fillStyle = 'rgba(214,240,255,.42)'; ctx.fill();
    if (l > 0.02) { const t = y0 + 0.04 + (y1 - y0 - 0.07) * l; Ink.box(ctx, -r + 0.03, y0 + 0.03, r - 0.03, t, [0.05, 0.05, l > 0.9 ? 0.1 : 0.02, l > 0.9 ? 0.1 : 0.02]); ctx.fillStyle = '#62c4ff'; ctx.fill(); ctx.fillStyle = '#c9eeff'; ctx.fillRect(-r + 0.06, t - 0.045, w - 0.12, 0.03); }
    Sprites.put(ctx, Sprites.get('bottle', [-r - 0.06, -0.05, r + 0.06, h + 0.05], (c) => {
      Ink.box(c, -r, y0, r, y1, [0.07, 0.07, 0.13, 0.13]); Ink.stroke(c, LINE, 0.045); Ink.box(c, -0.045, y1 - 0.01, 0.045, h - 0.06, 0.01); Ink.ink(c, '#c9d3e2', W); Ink.box(c, -0.1, h - 0.09, 0.1, h, 0.03); Ink.ink(c, '#e8463a', W);
      for (const q of [y0 + 0.07, y1 - 0.11]) { Ink.box(c, -r - 0.015, q - 0.022, r + 0.015, q + 0.022, 0.01); Ink.ink(c, '#e6e2ee', W * 0.7); }
      c.beginPath(); c.moveTo(-r + 0.065, y0 + 0.13); c.lineTo(-r + 0.065, y1 - 0.17); Ink.stroke(c, 'rgba(255,255,255,.95)', 0.032); Ink.circle(c, 0.03, y0 + 0.25, 0.088); Ink.ink(c, '#ffffff', W);
      c.beginPath(); c.arc(0.03, y0 + 0.25, 0.058, 2.5, 3.5); Ink.stroke(c, '#e8463a', 0.024);
    }));
    const q = 2.9 - 2.6 * l + breath * 0.35; ctx.beginPath(); ctx.moveTo(0.03, y0 + 0.25); ctx.lineTo(0.03 + Math.cos(q) * 0.062, y0 + 0.25 + Math.sin(q) * 0.062); Ink.stroke(ctx, LINE, 0.026); ctx.restore();
  }

  // a part as an icon that fits a box w × h (metres) round 0,0; the kind is any engine, energy, gear or gadget
  function icon(ctx, kind, w, h, paint = '#e8463a') {
    if (ENGINE[kind]) return engine(ctx, kind, { x: -w * 0.46, y: -h * 0.4, w: w * 0.92, h: h * 0.8 });
    if (ENERGY[kind]) return energy(ctx, kind, { x: -w * 0.42, y: -h * 0.42, w: w * 0.84, h: h * 0.8 });
    if (kind === 'tracks') { const k = w / 1.75; ctx.save(); ctx.scale(k, k); GearArt.tracks(ctx, [{ x: 0.5, y: 0.02, r: 0.33, a: 0 }, { x: -0.5, y: 0.02, r: 0.33, a: 0 }, { x: 0, y: -0.12, r: 0.19, a: 0 }], { paint }); ctx.restore(); return; }
    if (GADGET[kind]) { const b = GB[kind], l = kind === 'floats' ? 1.1 : 1, bw = kind === 'floats' ? 1.2 : b[2] - b[0], bh = b[3] - b[1], k = Math.min(w / bw, h / bh) * 0.92; ctx.save(); ctx.scale(k, k); gadget(ctx, kind, kind === 'floats' ? 0 : -(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2, 0, l); ctx.restore(); return; }
    GearArt.wheel(ctx, kind, { x: 0, y: 0, r: Math.min(w, h) * 0.44, a: 0 }, paint);
  }

  return { engine, energy, gadget, bottle, BOTTLE, icon, engines: Object.keys(ENGINE), energies: Object.keys(ENERGY), gadgets: Object.keys(GADGET) };
})();
