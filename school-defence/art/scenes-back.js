'use strict';

// School Defence — the backgrounds of the cartoons: Art.sceneBack.<id> = { far, near, front }(ctx, o), drawn once per scene
// into pictures by ui/cartoon.js. World units of art/, y 0 is the line where the school's wall meets the yard, the figures
// stand at y 10…80. `far` moves less than the camera, `front` more. Everything reaches far outside the frame (x ±900,
// y −700…500), as a square window shows more than a phone. o: the options of the scene (`back` in data/cartoons.js).

Art.sceneBack = {};

(function () {
  const { TAU, INK, C, dk, lt, mix, ink, cel, inside, line, oval, box, celBox, limb, star, rnd, num } = Art.kit;
  const B = Art.sceneBack,
    X = 900;

  const SKY = {
    day: ['#6fc3ee', '#dff5f3'],
    morning: ['#83c9ee', '#ffeccd'],
    dawn: ['#7d7fc4', '#ffb99a', '#ffe9b3'],
    green: ['#8bcbd0', '#e6f6d0'],
  };
  function sky(g, kind) {
    const c = SKY[kind] || SKY.day,
      q = g.createLinearGradient(0, -430, 0, -20);
    c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v));
    g.fillStyle = q;
    g.fillRect(-X - 200, -900, X * 2 + 400, 1500);
  }
  function cloud(g, x, y, s, a = 0.9) {
    g.save();
    g.globalAlpha *= a;
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = '#ffffff';
    g.beginPath();
    for (const [cx, cy, r] of [
      [0, 0, 24],
      [28, -12, 30],
      [62, -4, 25],
      [88, 4, 17],
    ]) {
      g.moveTo(cx + r, cy);
      g.arc(cx, cy, r, 0, TAU);
    }
    g.rect(-6, 0, 98, 21);
    g.fill();
    g.restore();
  }
  function sun(g, x, y, r, face) {
    g.fillStyle = 'rgba(255,240,160,0.35)';
    g.beginPath();
    g.arc(x, y, r * 1.5, 0, TAU);
    g.fill();
    g.save();
    g.translate(x, y);
    g.fillStyle = '#ffd95a';
    for (let i = 0; i < 12; i++) {
      g.rotate(TAU / 12);
      g.beginPath();
      g.moveTo(-r * 0.17, -r * 1.14);
      g.lineTo(0, -r * 1.42);
      g.lineTo(r * 0.17, -r * 1.14);
      g.fill();
    }
    g.restore();
    oval(g, x, y, r, undefined, '#ffd95a', 3, 0, '#e89a35');
    if (face) {
      g.save();
      g.translate(x, y);
      g.scale(r / 40, r / 40);
      line(g, 'M-16-6C-14-11-7-11-5-6M6-6C8-11 15-11 17-6', 3, '#c9701f');
      line(g, 'M-10 9C-5 17 7 17 12 9', 3, '#c9701f');
      g.restore();
    }
  }
  const HOUSE = ['#ffd9a8', '#f7b8a6', '#c9e0b0', '#f4e3b8', '#c8c6ea'],
    ROOF = ['#d9705a', '#8a78b8', '#c77f50', '#5f9fb0'];
  // a row of pale houses along the horizon
  function town(g, y, seed, haze = '#cfe6f2', k = 0.42) {
    const soft = (c) => mix(c, haze, k),
      L = mix('#7d86ac', haze, 0.25);
    for (let i = 0, x = -X; x < X; i++) {
      const w = 84 + rnd(i, seed) * 56,
        h = 62 + rnd(i, seed + 1) * 62;
      g.lineWidth = 2.4;
      g.strokeStyle = L;
      g.fillStyle = soft(HOUSE[i % 5]);
      g.beginPath();
      g.rect(x, y - h, w, h + 30);
      g.fill();
      g.stroke();
      g.fillStyle = soft(ROOF[i % 4]);
      g.beginPath();
      g.moveTo(x - 8, y - h);
      g.lineTo(x + w / 2, y - h - w * 0.42);
      g.lineTo(x + w + 8, y - h);
      g.closePath();
      g.fill();
      g.stroke();
      for (let r = 0; r * 38 < h - 26; r++)
        for (let q = 0; q < 2; q++) {
          g.fillStyle = soft('#8fc4e2');
          g.beginPath();
          g.roundRect(x + w * (0.18 + q * 0.4), y - h + 13 + r * 38, w * 0.24, 22, 3);
          g.fill();
          g.stroke();
        }
      x += w + 16 + rnd(i, seed + 2) * 46;
    }
  }
  function tree(g, x, y, s, c, seed = 1) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    limb(g, [0, 0, 0, -40], 11, '#a5714e', 3, 'butt');
    cel(g, 'M-26-30C-42-34-40-54-28-57C-30-74-10-82 0-74C12-84 32-74 28-58C42-54 40-34 26-30C14-22-14-22-26-30Z', c, 9);
    line(g, 'M-14-52C-10-58-4-58-1-54M8-62C12-66 17-65 19-61M4-40C8-44 13-43 15-40', 2.4, dk(c, 0.18));
    if (seed % 2) for (let i = 0; i < 4; i++) oval(g, -20 + i * 13, -45 - (i % 2) * 14, 3.4, undefined, C.red, 1.6);
    g.restore();
  }
  function bush(g, x, y, s, c = '#7cc85e') {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    cel(g, 'M-34 0C-44-12-32-26-20-23C-14-38 12-38 16-24C30-28 42-12 34 0Z', c, 6, 2.8);
    line(g, 'M-12-14C-8-18-3-18-1-14M10-11C13-15 18-15 20-11', 2, dk(c, 0.2));
    g.restore();
  }
  function flower(g, x, y, c, s = 1.3) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    line(g, 'M0 0L0-9', 2.4, '#4f9440');
    g.fillStyle = c;
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      g.moveTo(Math.cos(a) * 4 + 3.4, -12 + Math.sin(a) * 4);
      g.arc(Math.cos(a) * 4, -12 + Math.sin(a) * 4, 3.4, 0, TAU);
    }
    g.stroke();
    g.fill();
    oval(g, 0, -12, 2.8, undefined, '#fff0a8', 0);
    g.restore();
  }
  function fence(g, x0, x1, y) {
    for (let x = x0; x < x1; x += 21) {
      box(g, x, y - 58, 7, 50, 3.5, '#3e9a94', 2.2);
    }
    box(g, x0, y - 50, x1 - x0, 7, 2, '#4fb0a8', 2.6);
    celBox(g, x0, y - 18, x1 - x0, 18, 2, C.cream, 4, 2.8);
  }
  // the paving in front of the player: slabs in perspective
  function paving(g, y, c1 = '#f8e2b8', c2 = '#f2d6a4') {
    g.fillStyle = c1;
    g.fillRect(-X - 200, y, X * 2 + 400, 700);
    const rows = [0, 16, 38, 68, 110, 170, 260, 400];
    for (let r = 0; r < rows.length - 1; r++) {
      const w = 84 + r * 24;
      g.fillStyle = c2;
      for (let x = -X - 200 + (r % 2) * w; x < X + 200; x += w * 2) g.fillRect(x, y + rows[r], w, rows[r + 1] - rows[r]);
    }
    g.strokeStyle = 'rgba(196,146,96,0.3)';
    g.lineWidth = 2;
    g.beginPath();
    for (const r of rows) {
      g.moveTo(-X - 200, y + r);
      g.lineTo(X + 200, y + r);
    }
    g.stroke();
    for (let i = 0; i < 18; i++) {
      g.save();
      g.translate(-X + rnd(i, 21) * X * 2, y + 22 + rnd(i, 22) * 90);
      if (i % 2) line(g, 'M-4 0C-5-4-6-6-8-7M0 0L0-8M4 0C5-4 6-6 8-7', 2.4, '#9bbd62');
      else line(g, 'M-12 2L-4-2L2 3L11-1', 1.8, 'rgba(170,118,78,0.5)');
      g.restore();
    }
  }
  function chalk(g, x, y) {
    const w = 'rgba(255,255,255,0.8)';
    g.save();
    g.translate(x, y);
    g.scale(1, 0.55);
    g.strokeStyle = w;
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i < 6; i++) g.rect(-90 + i * 30, i % 3 === 2 ? -30 : -15, 29, i % 3 === 2 ? 60 : 30);
    g.stroke();
    g.restore();
  }

  // ---- the front of the school: the entrance is at x 0, the roof's edge at y −ROOF_Y ---- o: boards (the lower windows
  // are nailed up), party (flags), hour: the clock's hands, side: 'left' (only the part left of the door, plus a corner)
  const ROOF_Y = 250,
    HALF = 372;
  function bricks(g, x0, x1, y0, y1) {
    g.strokeStyle = dk(C.brick, 0.17);
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = Math.round((x0 + rnd(i, 71) * (x1 - x0 - 30)) / 15) * 15,
        y = Math.round((y0 + rnd(i, 72) * (y1 - y0)) / 12) * 12;
      g.moveTo(x, y);
      g.lineTo(x + 26, y);
      g.moveTo(x + 13, y);
      g.lineTo(x + 13, y - 12);
    }
    g.stroke();
  }
  function windowAt(g, x, y, o, i) {
    celBox(g, x - 31, y - 36, 62, 72, 4, C.cream, 4, 2.8);
    box(g, x - 24, y - 29, 48, 56, 3, '#9fd8ee', 2.4);
    ink(
      g,
      'M' +
        (x - 24) +
        ' ' +
        (y + 8) +
        'L' +
        (x + 6) +
        ' ' +
        (y - 29) +
        'L' +
        (x + 18) +
        ' ' +
        (y - 29) +
        'L' +
        (x - 24) +
        ' ' +
        (y + 24) +
        'Z',
      '#d5f2fa',
      0,
    );
    line(
      g,
      'M' + x + ' ' + (y - 29) + 'L' + x + ' ' + (y + 27) + 'M' + (x - 24) + ' ' + (y - 4) + 'L' + (x + 24) + ' ' + (y - 4),
      3.4,
      C.cream,
    );
    box(g, x - 24, y - 29, 48, 56, 3, null, 2.4);
    if (i % 3 === 0) {
      celBox(g, x - 11, y + 15, 12, 12, 2, '#d9705a', 2, 2);
      bush(g, x - 5, y + 16, 0.28, C.green);
    }
    if (i % 3 === 1) star(g, x + 12, y + 14, 7, C.yellow, 1.8);
    celBox(g, x - 35, y + 34, 70, 8, 2, C.cream, 3, 2.6);
    if (o.boards && y > -120)
      for (const [d, a, c] of [
        [-14, 0.14, '#edb876'],
        [10, -0.1, C.wood],
      ]) {
        g.save();
        g.translate(x, y + d);
        g.rotate(a);
        celBox(g, -42, -8, 84, 15, 3, c, 3, 2.6);
        oval(g, -35, 0, 2, undefined, INK, 0);
        oval(g, 35, 0, 2, undefined, INK, 0);
        g.restore();
      }
  }
  function school(g, o = {}) {
    const L = -HALF,
      W = HALF * 2;
    // the turret with the clock, the flag
    celBox(g, -46, -ROOF_Y - 92, 92, 96, 3, C.brick, 9);
    celBox(g, -53, -ROOF_Y - 100, 106, 13, 3, C.cream, 4);
    cel(g, 'M-62-350L0-404L62-350Z', '#4fa39b', 9);
    oval(g, 0, -ROOF_Y - 50, 30, undefined, C.white, 3.2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      oval(g, Math.sin(a) * 23, -ROOF_Y - 50 - Math.cos(a) * 23, i % 3 ? 1.3 : 2.4, undefined, INK, 0);
    }
    const hr = num(o.hour, 8),
      a = (hr / 12) * TAU,
      m = (hr % 1) * TAU;
    g.save();
    g.translate(0, -ROOF_Y - 50);
    g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.sin(a) * 12, -Math.cos(a) * 12);
    g.stroke();
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.sin(m) * 20, -Math.cos(m) * 20);
    g.stroke();
    g.restore();
    limb(g, [0, -404, 0, -440], 4, '#6f7a99', 2);
    ink(g, 'M2-440C14-446 24-432 40-438L40-416C24-410 14-424 2-418Z', C.yellow, 2.4);
    // the wall
    g.fillStyle = C.brick;
    g.fillRect(L, -ROOF_Y, W, ROOF_Y);
    bricks(g, L + 6, HALF, -ROOF_Y + 22, -16);
    g.fillStyle = 'rgba(70,38,92,0.14)';
    g.fillRect(L, -ROOF_Y, W, 22);
    g.fillRect(L, -ROOF_Y, 12, ROOF_Y);
    celBox(g, L - 8, -136, W + 16, 12, 2, C.cream, 4, 2.6);
    celBox(g, L - 6, -16, W + 12, 16, 2, C.cream, 4, 2.6);
    line(g, 'M' + L + '-250L' + L + ' 0M' + HALF + '-250L' + HALF + ' 0', 3);
    [-310, -226, -142, 142, 226, 310].forEach((x, i) => {
      windowAt(g, x, -190, o, i);
      windowAt(g, x, -74, o, i + 1);
    });
    for (const x of [-44, 44]) windowAt(g, x, -190, o, 2);
    celBox(g, L - 14, -ROOF_Y - 10, W + 28, 20, 4, C.cream, 5);
    // the entrance: a light corridor behind it, a roof on two pillars
    g.fillStyle = '#7a5570';
    g.fillRect(-46, -114, 92, 114);
    g.fillStyle = '#96708a';
    g.fillRect(-30, -114, 60, 96);
    g.fillStyle = '#e9c98f';
    ink(g, 'M-46 0L-30-18L30-18L46 0Z', '#e9c98f', 2);
    for (const x of [-26, -8, 10]) box(g, x, -76, 16, 56, 2, '#4fa8d6', 2);
    celBox(g, -57, -120, 12, 122, 2, C.cream, 4, 2.8);
    celBox(g, 45, -120, 12, 122, 2, C.cream, 4, 2.8);
    celBox(g, -68, -136, 136, 20, 4, C.cream, 4);
    g.save();
    g.translate(0, -126);
    star(g, 0, 0, 8, C.red, 1.8);
    line(g, 'M-52 0L-18 0M18 0L52 0', 5, C.teal);
    g.restore();
    celBox(g, -72, 0, 144, 9, 2, lt('#d9d3de', 0.2), 3, 2.6);
    celBox(g, -84, 8, 168, 9, 2, '#d9d3de', 3, 2.6);
    for (const x of [-300, -185, 185, 300]) bush(g, x, 6, 0.95, x % 2 ? '#7cc85e' : '#6fbf57');
    for (const [x, c] of [
      [-245, '#ff8fae'],
      [-232, C.yellow],
      [238, C.white],
      [250, '#ff8fae'],
      [126, C.yellow],
    ])
      flower(g, x, 10, c, 1.4);
    if (o.party) bunting(g, -HALF, HALF, -ROOF_Y + 14, 30);
  }
  function bunting(g, x0, x1, y, sag) {
    const n = Math.round((x1 - x0) / 124),
      w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w;
      const p = new Path2D();
      p.moveTo(a, y);
      p.quadraticCurveTo(a + w / 2, y + sag, a + w, y);
      g.strokeStyle = INK;
      g.lineWidth = 2.4;
      g.stroke(p);
      for (let j = 0; j < 5; j++) {
        const u = (j + 0.5) / 5,
          fx = a + u * w,
          fy = y + sag * 2 * u * (1 - u);
        g.save();
        g.translate(fx, fy);
        ink(g, 'M-9 0L9 0L0 19Z', [C.red, C.yellow, C.teal, C.pink, C.blue][(i + j) % 5], 2.2);
        g.restore();
      }
    }
  }
  function yardEnd(g) {
    bush(g, -430, 10, 1.3);
    bush(g, 440, 8, 1.4, '#6fbf57');
  }

  B.front = {
    far(g, o) {
      sky(g, o.sky || 'day');
      sun(g, num(o.sunX, -330), num(o.sunY, -300), 40, true);
      cloud(g, -160, -350, 1.1);
      cloud(g, 250, -310, 1.4);
      cloud(g, 560, -380, 1);
      cloud(g, -640, -330, 1.3);
      town(g, -28, 11, o.sky === 'morning' ? '#f3ead2' : '#cfe6f2');
    },
    near(g, o) {
      fence(g, -X - 100, X + 100, -2);
      for (const [x, s] of [
        [-470, 1.7],
        [-600, 1.4],
        [500, 1.6],
        [640, 1.8],
        [-800, 1.7],
        [820, 1.5],
      ])
        tree(g, x, 0, s, x % 40 ? '#7cc85e' : '#5fb06a', x < 0 ? 1 : 2);
      paving(g, -2);
      school(g, o);
      yardEnd(g);
      if (!o.noChalk) chalk(g, num(o.chalkX, 150), 74);
      if (o.boards) {
        for (const [x, a] of [
          [-250, -0.05],
          [236, 0.06],
        ]) {
          g.save();
          g.translate(x, 22);
          g.rotate(a);
          Art.kit.figure(g, false, () => Art.cast.desk(g, {}, 0));
          g.restore();
        }
      }
    },
  };

  // ---- the town fair ----
  function booth(g, x, c1, w, thing) {
    g.save();
    g.translate(x, 0);
    Art.kit.shadow(g, w * 0.6, 12, -6, 4);
    limb(g, [-w / 2 + 6, 0, -w / 2 + 6, -120], 8, C.wood2, 2.8);
    limb(g, [w / 2 - 6, 0, w / 2 - 6, -120], 8, C.wood2, 2.8);
    g.fillStyle = dk(c1, 0.45);
    g.fillRect(-w / 2 + 10, -112, w - 20, 66);
    if (thing) thing(g);
    celBox(g, -w / 2 - 4, -50, w + 8, 13, 3, lt(C.wood, 0.2), 4);
    celBox(g, -w / 2, -38, w, 40, 3, c1, 6);
    for (let i = 0; i < 3; i++) star(g, (i - 1) * w * 0.3, -18, 9, C.white, 0);
    const n = 7,
      s = (w + 34) / n;
    for (let i = 0; i < n; i++) {
      const a = -w / 2 - 17 + i * s,
        p = new Path2D();
      p.moveTo(-w / 2 + (i * w) / n, -152);
      p.lineTo(-w / 2 + ((i + 1) * w) / n, -152);
      p.lineTo(a + s, -112);
      p.quadraticCurveTo(a + s / 2, -94, a, -112);
      p.closePath();
      g.fillStyle = i % 2 ? C.white : c1;
      g.fill(p);
      g.strokeStyle = INK;
      g.lineWidth = 2.8;
      g.stroke(p);
    }
    celBox(g, -w / 2 - 4, -159, w + 8, 10, 3, C.cream, 3, 2.6);
    g.restore();
  }
  B.fair = {
    far(g) {
      sky(g, 'day');
      cloud(g, -260, -330, 1.3);
      cloud(g, 130, -370, 1);
      cloud(g, 480, -320, 1.3);
      cloud(g, -700, -350, 1.2);
      g.fillStyle = '#b9dfb0';
      g.beginPath();
      g.ellipse(-420, 60, 420, 150, 0, 0, TAU);
      g.ellipse(380, 70, 460, 170, 0, 0, TAU);
      g.fill();
      town(g, -34, 31);
    },
    near(g) {
      g.fillStyle = '#93c95f';
      g.fillRect(-X - 200, -26, X * 2 + 400, 60);
      for (const [x, s] of [
        [-560, 1.5],
        [-410, 1.2],
        [560, 1.5],
        [720, 1.7],
        [-720, 1.6],
      ])
        tree(g, x, -14, s, '#7cc85e', x < 0 ? 1 : 2);
      paving(g, 2, '#f3dfc6', '#ecd2b2');
      booth(g, -236, C.red, 176, (q) => {
        for (let i = 0; i < 4; i++) {
          q.save();
          q.translate(-52 + i * 35, -54);
          cel(q, 'M-9 2L-6-22L6-22L9 2Z', '#cfe9f5', 2, 2.2);
          oval(q, 0, -26, 10, 9, [C.pink, C.white, C.yellow, C.pink][i], 2.2);
          q.restore();
        }
      });
      booth(g, 262, C.blue, 166, (q) => {
        for (let i = 0; i < 4; i++) {
          q.save();
          q.translate(-48 + i * 32, -88);
          line(q, 'M0-24L0-10', 2);
          q.scale(0.9, 0.9);
          cel(q, 'M-9 0C-13-6-3-11 1-8C6-11 12-5 9 0C14 6 11 16 1 16C-9 17-12 6-9 0Z', ['#c99b6e', C.pink, C.teal, C.violet][i], 3, 2.2);
          oval(q, -2, 1, 1.2, undefined, INK, 0);
          oval(q, 4, 1, 1.2, undefined, INK, 0);
          q.restore();
        }
      });
      bunting(g, -X, X, -232, 52);
      for (const x of [-450, 0, 450]) {
        limb(g, [x, -20, x, -236], 6, '#6f7a99', 2.6, 'butt');
        oval(g, x, -240, 6, undefined, C.gold, 2.4);
      }
    },
  };

  // ---- the street to the school: the entrance is on the left (x −250) ----
  B.street = {
    far(g) {
      sky(g, 'green');
      cloud(g, -60, -340, 1.2);
      cloud(g, 360, -310, 1.4);
      cloud(g, 760, -350, 1.1);
      town(g, -30, 47, '#d3e8d6', 0.4);
    },
    near(g, o) {
      fence(g, 80, X + 200, -2);
      for (const [x, s] of [
        [250, 1.5],
        [420, 1.8],
        [610, 1.5],
        [780, 1.7],
      ])
        tree(g, x, 0, s, x % 3 ? '#7cc85e' : '#5fb06a', x % 2);
      paving(g, -2);
      g.save();
      g.translate(num(o.schoolX, -250), 0);
      school(g, o);
      g.restore();
      const y = 104;
      g.fillStyle = '#8f8aa6';
      g.fillRect(-X - 200, y, X * 2 + 400, 600);
      celBox(g, -X - 200, y - 9, X * 2 + 400, 13, 2, C.cream, 4, 2.6);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let x = -X; x < X; x += 120) {
        g.beginPath();
        g.roundRect(x, y + 62, 62, 9, 4);
        g.fill();
      }
      // a lamp post and a bin of the town
      limb(g, [196, 8, 196, -176], 8, '#6f7a99', 2.8);
      limb(g, [196, -174, 178, -186, 156, -180], 6, '#6f7a99', 2.6);
      celBox(g, 138, -184, 26, 11, 4, '#ffe9a8', 3, 2.6);
    },
  };

  // ---- the dawn over the yard: the school is at the left edge, its roof at the usual height ----
  B.dawn = {
    far(g) {
      sky(g, 'dawn');
      g.fillStyle = 'rgba(255,244,190,0.55)';
      g.beginPath();
      g.arc(150, -96, 150, 0, TAU);
      g.fill();
      sun(g, 150, -96, 66, true);
      cloud(g, -180, -290, 1.3, 0.55);
      cloud(g, 330, -250, 1.5, 0.5);
      cloud(g, 640, -330, 1.2, 0.5);
      town(g, -30, 23, '#f2b8a8', 0.55);
    },
    near(g, o) {
      fence(g, -200, X + 200, -2);
      for (const [x, s] of [
        [330, 1.6],
        [480, 1.4],
        [660, 1.8],
        [820, 1.5],
      ])
        tree(g, x, 0, s, '#8dbb62', x % 4 ? 1 : 2);
      paving(g, -2, '#fbdcae', '#f5cd9a');
      g.save();
      g.translate(num(o.schoolX, -520), 0);
      school(g, o);
      g.restore();
      chalk(g, 230, 78);
      bush(g, 540, 12, 1.3);
    },
  };

  // ---- the staff room ----
  B.staff = {
    near(g) {
      g.fillStyle = '#ffe3b4';
      g.fillRect(-X, -800, X * 2, 900);
      g.fillStyle = '#ffdaa0';
      for (let x = -X; x < X; x += 56) g.fillRect(x, -800, 28, 900);
      g.fillStyle = '#8fc0a4';
      g.fillRect(-X, -70, X * 2, 80);
      celBox(g, -X, -78, X * 2, 11, 2, C.cream, 4, 2.8);
      g.strokeStyle = '#74a88c';
      g.lineWidth = 2.4;
      g.beginPath();
      for (let x = -X; x < X; x += 44) {
        g.moveTo(x, -66);
        g.lineTo(x, 0);
      }
      g.stroke();
      celBox(g, -X, -6, X * 2, 11, 2, C.wood2, 3, 2.8);
      g.fillStyle = '#d99f66';
      g.fillRect(-X, 5, X * 2, 700);
      g.strokeStyle = dk('#d99f66', 0.16);
      g.lineWidth = 2.4;
      g.beginPath();
      [5, 30, 64, 112, 180, 280].forEach((y, i) => {
        g.moveTo(-X, y);
        g.lineTo(X, y);
        for (let x = -X + (i % 2) * 90; x < X; x += 180) {
          g.moveTo(x, y);
          g.lineTo(x - 6, [30, 64, 112, 180, 280, 420][i]);
        }
      });
      g.stroke();
      // the window (the street behind it), its curtains are in `front` of the peeper
      celBox(g, -262, -244, 150, 128, 5, C.cream, 5);
      const q = g.createLinearGradient(0, -236, 0, -124);
      q.addColorStop(0, '#8bcbd0');
      q.addColorStop(1, '#e6f6d0');
      g.fillStyle = q;
      g.fillRect(-254, -236, 134, 112);
      g.fillStyle = '#bcd6a8';
      g.fillRect(-254, -150, 134, 26);
      box(g, -254, -236, 134, 112, 2, null, 2.8);
      // the shelf with the trophies and the never washed cups, the clock, the notes
      celBox(g, 118, -172, 176, 11, 2, C.wood, 3, 2.8);
      for (const [x, c] of [
        [134, C.red],
        [164, C.yellow],
        [192, C.teal],
      ]) {
        g.save();
        g.translate(x, -172);
        line(g, 'M8-14C15-14 15-4 8-4', 2.8);
        celBox(g, -8, -18, 17, 18, 3, c, 3, 2.4);
        g.restore();
      }
      g.save();
      g.translate(236, -172);
      ink(g, 'M-13-36L13-36C13-20 7-14 3-13L3-7L9-1L-9-1L-3-7L-3-13C-7-14-13-20-13-36Z', C.gold, 2.6);
      star(g, 0, -26, 5, C.white, 0);
      g.restore();
      celBox(g, 262, -200, 24, 28, 3, C.violet, 3, 2.4);
      oval(g, 30, -214, 25, undefined, C.white, 3.4);
      line(g, 'M30-214L30-230M30-214L40-208', 3.2);
      for (let i = 0; i < 4; i++) oval(g, 30 + Math.sin((i * TAU) / 4) * 19, -214 + Math.cos((i * TAU) / 4) * 19, 1.8, undefined, INK, 0);
      celBox(g, 330, -250, 150, 112, 5, C.wood, 5);
      g.fillStyle = '#dcb27d';
      g.fillRect(337, -243, 136, 98);
      for (const [x, y, c, a] of [
        [350, -230, C.white, -0.1],
        [398, -222, '#ffe787', 0.08],
        [440, -234, '#ffc9d4', -0.05],
        [366, -186, '#bfe2ff', 0.07],
        [420, -180, C.white, -0.08],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        box(g, 0, 0, 30, 34, 1, c, 2);
        line(g, 'M5 9L25 9M5 16L22 16M5 23L25 23', 1.8, '#9a8fb0');
        oval(g, 15, 1, 3, undefined, C.red, 1.5);
        g.restore();
      }
      celBox(g, -470, -210, 120, 216, 4, '#8a9ec4', 7);
      line(g, 'M-410-206L-410 2', 2.8);
      for (const x of [-420, -400]) limb(g, [x, -106, x, -92], 5, C.gold, 2);
      celBox(g, -462, -238, 40, 28, 3, C.wood, 3, 2.6);
      celBox(g, -412, -230, 50, 20, 2, C.red, 3, 2.4);
    },
  };

  // ---- the wall with the calendar ----
  B.wall = {
    near(g, o) {
      g.fillStyle = o.sun ? '#ffe9bd' : '#ffe3b4';
      g.fillRect(-X, -900, X * 2, 1600);
      g.fillStyle = o.sun ? '#ffe0a3' : '#ffdaa0';
      for (let x = -X; x < X; x += 60) g.fillRect(x, -900, 30, 1600);
      celBox(g, -X, 158, X * 2, 13, 2, C.cream, 4, 2.8);
      g.fillStyle = '#8fc0a4';
      g.fillRect(-X, 171, X * 2, 600);
      if (o.sun) {
        g.fillStyle = 'rgba(255,255,235,0.6)';
        g.beginPath();
        g.moveTo(-420, -220);
        g.lineTo(-180, -320);
        g.lineTo(150, 170);
        g.lineTo(-110, 170);
        g.fill();
      }
      const pic = (x, y, a, w, h, fn) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.fillStyle = 'rgba(70,38,92,0.16)';
        g.fillRect(-w / 2 - 5, -h / 2 + 6, w, h);
        box(g, -w / 2, -h / 2, w, h, 3, C.white, 2.8);
        fn();
        oval(g, 0, -h / 2 + 5, 4.5, undefined, C.red, 2);
        g.restore();
      };
      pic(-236, -70, -0.06, 118, 96, () => {
        ink(g, 'M-26 30L-26 0L0-22L26 0L26 30Z', '#ffc9a8', 2.6, C.red);
        line(g, 'M-7 30L-7 12L7 12L7 30M36 30L36 6', 2.6, C.blue);
        star(g, 38, -22, 12, C.yellow, 2, 0, 0.5, 8);
      });
      pic(-250, 66, 0.05, 104, 84, () => {
        oval(g, 0, 2, 22, 20, '#cfe9b8', 2.6, 0, '#4f9440');
        line(g, 'M-9-3L-9-1M9-3L9-1M-9 8C-4 14 4 14 9 8M-20-14L-26-26M20-14L26-26', 3, '#4f9440');
      });
      pic(242, -78, 0.05, 104, 112, () => {
        for (let i = 0; i < 5; i++) line(g, 'M-34 ' + (-26 + i * 16) + 'L' + (20 + (i % 2) * 14) + ' ' + (-26 + i * 16), 3, '#9ab0d8');
      });
    },
  };
})();
