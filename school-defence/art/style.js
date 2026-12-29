'use strict';

// School Defence — the look of the game: the palette, the ink outline, the cel shading and the shared pieces every
// drawing of art/ is made of (limbs, shoes, hands, stars, shadows). Loaded first of art/; the others take their tools
// from Art.kit. Pure drawing: no state of the game, no Math.random, no fonts, no filter, no shadowBlur.
//
// THE STYLE, for whoever adds a figure (session 2c and later)
//  · Units: a cell is 100 × 82, (0, 0) is the middle of the feet on the ground, up is negative y.
//  · Every shape has one ink outline (INK, LW = 3 units; 2 for details inside a figure, 1.6 for the smallest marks).
//    Never pure black, never a line without a round end.
//  · Light comes from the top right: `cel(ctx, d, colour)` fills a shape, leaves a darker crescent on its left and
//    bottom and inks it. `dk(colour)` is the shade of a colour, `lt(colour)` its light: never pick shades by hand.
//  · Zombies are pale and cool (sage-green skin, dusty clothes), pupils and teachers are bright and warm, things of the
//    school are wood, cream and coral. A zombie must read as a zombie at 70 px: big sleepy eyes, bags, a tongue.
//  · Big head, small body, thick limbs. Nothing thinner than 3 units may matter for understanding the figure.
//  · Shapes are SVG path strings ('M0 0C…'); they are parsed once and kept, so a string must not be built from changing
//    numbers: for those use ctx.translate / rotate / scale, `limb`, `oval`, `box`, or a fresh Path2D.
// HOW TO ADD
//  · A zombie: ZOMBIE_LOOKS.<id> in art/zombies.js or zombies-late.js (a biped: colours, body, head, hands, gear), or
//    Art.zombieDraw.<id> = (ctx, o) => {…} for a thing that is not a biped (a car). Draw everything facing RIGHT;
//    Art.zombie mirrors it. A look may change its pose (`pose(p, o)`) and say what the cured one holds (`curedNear`).
//  · A boss: a file of its own, art/boss-<id>.js, on two legs from Art.bossBase. `cast` with k 0–1 is its move: the first
//    part is a still, clear "now it comes" (the guitar up, the bucket high), the rest is the move itself.
//  · A post: Art.postDraw.<id> = (ctx, o) => {…}, facing right, the pupil on the left of the thing (`worker`); its
//    masteries Art.postMastery.<id> = { a, b }, drawn whole: another silhouette, not another colour. Tools: Art.postKit.
//  · A teacher: TEACHER_LOOKS.<id> in art/people.js, teachers-late.js. A shot, a zone: Art.shotDraw.<id>,
//    Art.zoneDraw.<id> in art/shots.js, shots-late.js. The weather over all of it: art/weather.js.
//  · The icon of a figure comes by itself from its drawing (ICON_VIEW in art/icons.js sets the crop).
//  · An id nobody drew is shown as a figure with a question mark, never an exception.
//  · What moves by itself repeats after Art.kit.BEAT s: Math.sin(t * 3), (t * 6)…, or t / BEAT * n: the crowd is drawn
//    from kept frames (art/sprites.js), another frequency jumps once a loop.
//  · Look at it: tools/art-sheet.html (one line in tools/art-sheet.js), at 0.7 scale before anything else.

var Art = typeof Art !== 'undefined' ? Art : {};
if (typeof ART_CELL_W === 'undefined') globalThis.ART_CELL_W = 100;
if (typeof ART_CELL_H === 'undefined') globalThis.ART_CELL_H = 82;

Art.kit = (function () {
  const TAU = Math.PI * 2;
  const INK = '#35263f',
    LW = 3;
  const BEAT = TAU / 3; // s: idle movement repeats after it (art/sprites.js), so sin(t * 3 n)

  // the palette: every colour used more than once
  const C = {
    ink: INK,
    // zombies
    zskin: '#b0cf98',
    zskin2: '#bfd4a2',
    zskin3: '#a5c8ab',
    zbag: '#83799c',
    zeye: '#fbf8df',
    zmouth: '#5c2c49',
    tongue: '#f08a96',
    tooth: '#fffbe6',
    // people
    skins: ['#ffd9b8', '#f7c39a', '#d99a6c', '#a86c47', '#7d4d36'],
    blush: '#ff9c8a',
    hairs: ['#4a2f2a', '#8a4b2a', '#e2a33c', '#2d2734', '#c9552f', '#6b3f56'],
    // the school
    brick: '#e5805c',
    cream: '#fff0d2',
    wood: '#e0a45e',
    wood2: '#c98646',
    steel: '#a9bccb',
    gold: '#ffc83d',
    board: '#3f7f68',
    // bright things
    red: '#ec5548',
    orange: '#ff9440',
    yellow: '#ffd24a',
    green: '#66b84f',
    teal: '#2fb0a6',
    blue: '#3f8fe0',
    violet: '#8a68c9',
    pink: '#f77fa4',
    white: '#fffaf0',
    navy: '#3b4a78',
    water: '#5cc4f2',
    soap: '#dff4ff',
  };

  // ---- colours ----
  const mixes = new Map();
  function rgb(c) {
    if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    const n = parseInt(c.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  // colour a moved towards b by k (0–1); both '#rrggbb' or '#rgb'
  function mix(a, b, k) {
    const key = a + b + k;
    let v = mixes.get(key);
    if (!v) {
      const p = rgb(a),
        q = rgb(b);
      v =
        '#' +
        p
          .map((x, i) =>
            Math.round(x + (q[i] - x) * k)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('');
      if (mixes.size > 4000) mixes.clear();
      mixes.set(key, v);
    }
    return v;
  }
  const dk = (c, k = 0.24) => mix(c, '#46307a', k); // the shade: towards violet, not black
  const lt = (c, k = 0.35) => mix(c, '#fffbe0', k); // the light: towards a warm white

  // ---- chance and easing ----
  // 0…1 from a seed and a channel, always the same
  function rnd(seed, n = 0) {
    const x = Math.sin((+seed || 0) * 127.1 + n * 311.7 + 74.7) * 43758.5453;
    return x - Math.floor(x);
  }
  const pick = (list, seed, n) => list[Math.floor(rnd(seed, n) * list.length) % list.length];
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);
  const out = (k) => 1 - (1 - k) * (1 - k) * (1 - k);
  const back = (k) => {
    const s = 1.9,
      q = k - 1;
    return 1 + q * q * ((s + 1) * q + s);
  }; // overshoots a little
  const num = (v, d) => (v === undefined || v === null || v !== v ? d : v);

  // ---- paths ----
  const paths = new Map(),
    shades = new Map();
  function P(d) {
    if (typeof d !== 'string') return d;
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      paths.set(d, p);
    }
    return p;
  }
  let light = 1; // -1 while a figure is drawn mirrored
  // all but the shape moved to the light: filled inside the shape it is the crescent of shade
  function crescent(d, dx, dy) {
    const make = () => {
      const q = new Path2D();
      q.rect(-600, -600, 1200, 1200);
      q.addPath(P(d), new DOMMatrix([1, 0, 0, 1, dx, dy]));
      return q;
    };
    if (typeof d !== 'string') return make();
    const key = d + '|' + dx + '|' + dy;
    let q = shades.get(key);
    if (!q) {
      q = make();
      shades.set(key, q);
    }
    return q;
  }
  // fill and ink a shape; a null colour only inks, lw 0 only fills
  function ink(ctx, d, fill, lw = LW, stroke = INK) {
    const p = P(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    if (lw) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke(p);
    }
  }
  // the same with a crescent of shade; s: how wide it is
  function cel(ctx, d, fill, s = 4, lw = LW, shade) {
    const p = P(d);
    ctx.fillStyle = fill;
    ctx.fill(p);
    ctx.save();
    ctx.clip(p);
    ctx.fillStyle = shade || dk(fill);
    ctx.fill(crescent(d, s * light, -s), 'evenodd');
    ctx.restore();
    if (lw) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.stroke(p);
    }
  }
  // draw something only inside a shape (a pattern on cloth)
  function inside(ctx, d, fn) {
    ctx.save();
    ctx.clip(P(d));
    fn(ctx);
    ctx.restore();
  }

  const line = (ctx, d, w = 2, colour = INK) => ink(ctx, d, null, w, colour);

  function oval(ctx, x, y, rx, ry, fill, lw = LW, rot = 0, stroke = INK) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry === undefined ? rx : ry, rot, 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (lw) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }
  function box(ctx, x, y, w, h, r, fill, lw = LW, stroke = INK) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (lw) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }
  // a box with the shade on its left and bottom
  function celBox(ctx, x, y, w, h, r, fill, s = 4, lw = LW) {
    box(ctx, x, y, w, h, r, fill, 0);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();
    ctx.fillStyle = dk(fill);
    ctx.fillRect(x, y + h - s, w, s);
    ctx.fillRect(light > 0 ? x : x + w - s, y, s, h);
    ctx.restore();
    box(ctx, x, y, w, h, r, null, lw);
  }
  // a thick bent line with an outline: arms, legs, hoses. pts: [x, y, x, y, …], smooth through the middle ones
  function limb(ctx, pts, w, colour, lw = LW, cap = 'round') {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    if (pts.length === 4) ctx.lineTo(pts[2], pts[3]);
    else if (pts.length === 6) ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    else for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.lineCap = cap;
    if (lw) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = w + lw;
      ctx.stroke();
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = w - lw;
    ctx.stroke();
    ctx.lineCap = 'round';
  }
  // where the elbow or the knee is: two bones of l1 and l2 from (x1, y1) towards (x2, y2), bent to the side of `bend`
  function joint(x1, y1, x2, y2, l1, l2, bend) {
    const dx = x2 - x1,
      dy = y2 - y1;
    const d = clamp(Math.hypot(dx, dy), 0.01, (l1 + l2) * 0.999);
    const a = Math.atan2(dy, dx),
      c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const b = a + Math.acos(c) * bend;
    return { x: x1 + Math.cos(b) * l1, y: y1 + Math.sin(b) * l1, hx: x1 + Math.cos(a) * d, hy: y1 + Math.sin(a) * d };
  }

  // ---- pieces ----
  function starPath(ctx, x, y, r, rot = 0, inner = 0.48, n = 5) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot - Math.PI / 2 + (i * Math.PI) / n,
        q = i % 2 ? r * inner : r;
      ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    ctx.closePath();
  }
  function star(ctx, x, y, r, fill = C.gold, lw = 2, rot = 0, inner, n) {
    starPath(ctx, x, y, r, rot, inner, n);
    ctx.fillStyle = fill;
    ctx.fill();
    if (lw) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }
  // the soft shadow under a figure; it falls a little to the left, away from the light
  function shadow(ctx, rx, ry = rx * 0.3, x = -4, y = 0, a = 0.2) {
    ctx.fillStyle = 'rgba(70,38,92,' + a + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // a small cloud of dust or steam
  function puff(ctx, x, y, r, a = 1, fill = '#fff4dc') {
    if (a <= 0.02 || r <= 0) return;
    ctx.save();
    ctx.globalAlpha *= clamp(a);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.arc(x + r * 0.9, y + r * 0.25, r * 0.7, 0, TAU);
    ctx.arc(x - r * 0.9, y + r * 0.3, r * 0.65, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  const HEART = 'M0 9C-6 4-10 1-10-4C-10-8-7-10-5-10C-2.5-10-.8-8.5 0-6.5C.8-8.5 2.5-10 5-10C7-10 10-8 10-4C10 1 6 4 0 9Z';

  // draw something moved, turned and scaled, the context left as it was
  function at(ctx, x, y, rot, s, draw) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (s !== 1) ctx.scale(s, s);
    draw(ctx);
    ctx.restore();
  }

  // ---- layers: a figure drawn aside first, so that it can fade or flash as one picture ----
  let pad = null,
    padCtx = null;
  // box: [x, y, w, h] in the units of ctx that holds the figure; alpha 0–1; flash 0–1 turns it white
  function layer(ctx, bounds, alpha, flash, draw) {
    if (alpha >= 0.995 && flash <= 0.01) {
      draw(ctx);
      return;
    }
    if (alpha <= 0.01) return;
    const m = ctx.getTransform(),
      s = Math.max(0.2, Math.min(4, Math.hypot(m.a, m.b)));
    const w = Math.ceil(bounds[2] * s),
      h = Math.ceil(bounds[3] * s);
    if (!pad) {
      pad = document.createElement('canvas');
      padCtx = pad.getContext('2d');
    }
    if (pad.width < w || pad.height < h) {
      pad.width = Math.max(pad.width, w);
      pad.height = Math.max(pad.height, h);
    }
    const g = padCtx;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, pad.width, pad.height);
    g.setTransform(s, 0, 0, s, -bounds[0] * s, -bounds[1] * s);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    draw(g);
    if (flash > 0.01) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,250,235,' + clamp(flash) * 0.6 + ')';
      g.fillRect(0, 0, w, h);
    }
    g.restore();
    ctx.save();
    ctx.globalAlpha *= clamp(alpha);
    ctx.drawImage(pad, 0, 0, w, h, bounds[0], bounds[1], w / s, h / s);
    ctx.restore();
  }
  // run a drawing with round lines and the context left as it was; `mirror` turns a figure to the left with the light kept
  function figure(ctx, mirror, draw) {
    const was = light;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (mirror) {
      ctx.scale(-1, 1);
      light = -light;
    }
    try {
      draw(ctx);
    } finally {
      light = was;
      ctx.restore();
    }
  }

  return {
    TAU,
    INK,
    LW,
    BEAT,
    C,
    HEART,
    mix,
    dk,
    lt,
    rnd,
    pick,
    clamp,
    lerp,
    ease,
    out,
    back,
    num,
    P,
    ink,
    cel,
    inside,
    line,
    oval,
    box,
    celBox,
    limb,
    joint,
    star,
    starPath,
    shadow,
    puff,
    at,
    layer,
    figure,
    lightX: () => light,
  };
})();
