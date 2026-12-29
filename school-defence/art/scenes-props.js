'use strict';

// School Defence — the things of the cartoons: more of Art.cast (art/scenes.js explains the calls). The crate of Super
// Cola X and its green cloud, the radio that falls apart, the doors, the ladder, the umbrella, the helicopter and the pink
// rain, the barbell, the guitar, the cannon, the medal, the microphone, the calendar, signs in a speech bubble, marks of
// motion. A property k is always 0–1.

(function () {
  const {
    TAU,
    INK,
    C,
    dk,
    lt,
    mix,
    ink,
    cel,
    inside,
    line,
    oval,
    box,
    celBox,
    limb,
    star,
    puff,
    shadow,
    rnd,
    clamp,
    lerp,
    ease,
    out,
    back,
    num,
  } = Art.kit;
  const CAST = Art.cast;
  const word = (g, s, x, y, size, fill, weight = 900) => {
    g.font = weight + ' ' + size + 'px "Arial Black", "Segoe UI", Roboto, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = fill;
    g.fillText(s, x, y);
  };

  // ---- marks ----
  CAST.dust = (g, o) => {
    const k = num(o.k, 0);
    for (let i = 0; i < num(o.n, 5); i++) {
      const a = rnd(i, 3);
      puff(g, (i - 2 + a) * 13 * (1 + k) * num(o.wide, 1), -5 - a * 16 * k, (6 + a * 7) * (0.6 + k * 0.7), 1 - k, o.c || '#fff4dc');
    }
  };
  CAST.boom = (g, o) => {
    const k = num(o.k, 0),
      r = num(o.r, 60) * out(clamp(k * 2.4));
    g.globalAlpha *= 1 - clamp((k - 0.45) / 0.55);
    star(g, 0, 0, r, o.c || C.yellow, 3.2, 0.2 + k * 0.2, 0.6, 11);
    star(g, 0, 0, r * 0.55, C.white, 0, -0.1, 0.6, 9);
  };
  // short rays round a point: surprise, a loud thing
  CAST.rays = (g, o, t) => {
    const n = num(o.n, 7),
      r = num(o.r, 40),
      a0 = num(o.a0, -Math.PI),
      a1 = num(o.a1, 0),
      w = Math.floor(t * 8) % 2;
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.beginPath();
    const go = () => {
      for (let i = 0; i < n; i++) {
        const a = lerp(a0, a1, n > 1 ? i / (n - 1) : 0.5),
          q = r + (i % 2 === w ? 5 : 0),
          l = num(o.len, 15);
        g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
        g.lineTo(Math.cos(a) * (q + l), Math.sin(a) * (q + l));
      }
    };
    go();
    g.stroke();
    g.strokeStyle = o.c || C.white;
    g.lineWidth = 3.6;
    g.stroke();
  };
  CAST.sweat = (g, o, t) => {
    for (let i = 0; i < 3; i++) {
      const q = (t * 1.6 + i / 3) % 1;
      g.save();
      g.globalAlpha *= 1 - q;
      g.translate((i - 1) * 16 + (i - 1) * q * 12, -q * 16);
      g.rotate((i - 1) * 0.5);
      cel(g, 'M0-8C4-2 6 1 5 4C3 8-3 8-5 4C-6 1-4-2 0-8Z', '#9fe0fb', 2, 2.2);
      g.restore();
    }
  };
  CAST.notes = (g, o, t) => {
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.55 + i / 4) % 1,
        c = [C.pink, C.yellow, C.teal, C.violet][i];
      g.save();
      g.globalAlpha *= Math.sin(q * Math.PI);
      g.translate(q * num(o.dx, 90) + Math.sin(q * 9) * 7, -q * 80 - i * 6);
      g.rotate(Math.sin(q * 8) * 0.25);
      limb(g, [5, 0, 5, -22], 4.5, c, 2.2);
      ink(g, 'M5-23C10-20 15-18 14-10C12-14 9-14 5-14Z', c, 2);
      oval(g, 0, 1, 6.5, 5, c, 2.4, -0.3);
      g.restore();
    }
  };
  CAST.question = (g, o, t) => {
    g.rotate(Math.sin(t * 5) * 0.1);
    line(g, 'M-8-26C-8-38 11-38 10-26C9-18 1-18 1-10M1-1L1-0.5', 10);
    line(g, 'M-8-26C-8-38 11-38 10-26C9-18 1-18 1-10M1-1L1-0.5', 5, o.c || C.yellow);
  };
  CAST.confetti = (g, o, t) => {
    const n = num(o.n, 40),
      w = num(o.w, 700),
      h = num(o.h, 330);
    for (let i = 0; i < n; i++) {
      const q = (t * (0.16 + rnd(i, 2) * 0.12) + rnd(i, 1)) % 1;
      g.save();
      g.translate((rnd(i, 4) - 0.5) * w + Math.sin(t * 2 + i) * 12, -h + q * h);
      g.rotate(t * 3 + i);
      g.scale(1, Math.cos(t * 5 + i));
      g.fillStyle = [C.red, C.yellow, C.teal, C.pink, C.blue, C.violet][i % 6];
      g.fillRect(-4.5, -3, 9, 6);
      g.restore();
    }
  };
  CAST.plane = (g) => {
    ink(g, 'M-24 9L26-7L-3 14Z', C.white, 2.4);
    ink(g, 'M-24 9L26-7L-13-9Z', '#e9f1fb', 2.4);
  };
  CAST.paper = (g, o, t) => {
    g.rotate(t * 3 + num(o.seed, 0));
    g.scale(1, 0.55 + 0.4 * Math.sin(t * 7 + num(o.seed, 0)));
    box(g, -9, -12, 18, 24, 1.5, C.white, 2.2);
    line(g, 'M-5-6L5-6M-5-1L5-1M-5 4L2 4', 1.6, '#8fb0d8');
  };
  CAST.toast = (g) => {
    cel(g, 'M-11 9L-11-6C-16-13-5-17 0-14C6-17 16-13 12-6L12 9Z', '#f0b765', 3, 2.6);
    ink(g, 'M-7 5L-7-6C-4-10 5-10 8-6L8 5Z', '#ffe9b0', 0);
  };
  CAST.boulder = (g, o) => {
    shadow(g, 46, 9);
    g.rotate(num(o.tip, 0));
    cel(g, 'M-44 0C-52-20-42-46-22-52C0-62 30-54 40-36C50-20 46-6 40 0Z', '#b3aec4', 9);
    line(g, 'M-20-40L-8-32L-12-22M18-44L24-34M6-14L18-10', 2.4, '#8f89a6');
    ink(g, 'M-30-10L-24-18L-18-10L-12-18L-8-10', null, 0);
  };
  CAST.stone = (g, o, t) => {
    if (o.spin) Art.shot(g, 'stone', { t, seed: 1 });
    else cel(g, 'M-8 1C-9-6-4-10 2-8C8-8 10-3 8 3C6 7-6 7-8 1Z', '#b7b3c4', 2.5, 2.4);
  };
  CAST.bench = (g) =>
    Art.kit.figure(g, false, () => {
      g.translate(0, 6);
      Art.block(g, 'bench');
    });
  CAST.watcher = (g, o, t) => {
    // a zombie pressed to the window of the staff room; clip: [x, y, w, h]
    g.save();
    const c = o.clip;
    g.beginPath();
    g.rect(c[0], c[1], c[2], c[3]);
    g.clip();
    g.translate(num(o.wx, 0), num(o.wy, 0));
    g.scale(-1, 1);
    CAST.town(
      g,
      {
        look: o.look,
        kind: o.kind,
        seed: o.seed,
        act: o.act,
        near: o.near,
        far: o.far,
        walk: num(o.walk, t),
        eyes: o.eyes,
        mouth: o.mouth,
        noShadow: true,
      },
      t,
    );
    g.restore();
  };

  // ---- the fair ----
  CAST.wheel = (g, o, t) => {
    // a Ferris wheel, far away: pale
    const pale = (c) => mix(c, '#d6eef6', 0.45),
      l = '#8ea3c8';
    limb(g, [0, 0, -46, 128], 8, l, 2);
    limb(g, [0, 0, 46, 128], 8, l, 2);
    oval(g, 0, 0, 92, undefined, null, 6, 0, l);
    oval(g, 0, 0, 74, undefined, null, 3, 0, l);
    const a0 = t * 0.35;
    for (let i = 0; i < 8; i++) {
      const a = a0 + (i / 8) * TAU;
      g.strokeStyle = l;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 92, Math.sin(a) * 92);
      g.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = a0 + (i / 8) * TAU;
      g.save();
      g.translate(Math.cos(a) * 92, Math.sin(a) * 92);
      g.lineWidth = 2.2;
      ink(g, 'M-14 4L14 4L10 20L-10 20Z', pale([C.red, C.yellow, C.teal, C.violet][i % 4]), 2.2, '#7d86ac');
      ink(g, 'M-16 2C-8-14 8-14 16 2Z', pale(C.white), 2.2, '#7d86ac');
      g.restore();
    }
    oval(g, 0, 0, 9, undefined, pale(C.yellow), 2.4, 0, '#7d86ac');
  };
  // one can; open: green foam
  function can(g, s = 1) {
    g.save();
    g.scale(s, s);
    celBox(g, -11, -34, 22, 34, 4, '#46b85c', 4, 2.6);
    g.fillStyle = C.white;
    g.fillRect(-9.7, -25, 19.4, 13);
    line(g, 'M-5-23L5-14M5-23L-5-14', 4, C.red);
    box(g, -9, -37, 18, 5, 2, '#cfd8e2', 2.2);
    g.restore();
  }
  CAST.can = (g, o) => {
    can(g, num(o.size, 1));
  };
  // the crate: k — how far it is broken; its label is the drink's name, the same in every language
  CAST.crate = (g, o, t) => {
    const k = num(o.k, 0),
      W = 62,
      H = 74;
    if (!o.air) shadow(g, 72, 13, -4, 2);
    if (k > 0.02) {
      can(g, 0.8);
      g.save();
      g.translate(26, -4);
      g.rotate(1.3);
      can(g, 0.8);
      g.restore();
      g.save();
      g.translate(-34, -6);
      g.rotate(-1.2);
      can(g, 0.8);
      g.restore();
    }
    const side = (s) => {
      g.save();
      g.translate(s * W, 0);
      g.rotate(s * k * 0.42);
      celBox(g, s > 0 ? -9 : 0, -H, 9, H, 2, C.wood2, 3, 2.6);
      g.restore();
    };
    side(-1);
    side(1);
    g.save();
    g.translate(0, k * 3);
    g.rotate(-k * 0.07);
    celBox(g, -W, -H, W * 2, H, 3, C.wood, 6);
    line(g, 'M-62-50L62-50M-62-24L62-24', 2.2, dk(C.wood, 0.3));
    celBox(g, -W - 3, -H - 4, W * 2 + 6, 11, 3, C.wood2, 3, 2.6);
    celBox(g, -W - 3, -9, W * 2 + 6, 11, 3, C.wood2, 3, 2.6);
    for (const x of [-56, 56]) for (const y of [-72, -4]) oval(g, x, y, 2, undefined, INK, 0);
    box(g, -47, -59, 94, 44, 5, '#fff6dc', 2.6);
    g.save();
    g.translate(30, -21);
    can(g, 0.92);
    g.restore();
    word(g, 'SUPER', -16, -48, 13.5, C.red);
    word(g, 'COLA', -16, -34, 16, C.red);
    word(g, 'X', -16, -21, 13, '#2f9a4a');
    if (k > 0.02) {
      g.globalAlpha *= clamp(k * 3);
      line(g, 'M-20-78L-12-60L-26-46L-10-32L-18-12M-12-60L4-54', 4.5);
      line(g, 'M-20-78L-12-60L-26-46L-10-32L-18-12', 1.8, '#8df07a');
    }
    g.restore();
  };
  // the green cloud that makes a town yawn; k grows it
  CAST.cloud = (g, o, t) => {
    const k = num(o.k, 0);
    if (k < 0.01) return;
    const R = num(o.r, 300),
      n = 15;
    g.globalAlpha *= num(o.a, 0.8);
    const at = (i) => {
      const a = rnd(i, 1) * TAU,
        d = Math.sqrt(rnd(i, 2)) * R * k;
      return [
        Math.cos(a) * d * 1.25 + Math.sin(t + i) * 7,
        -26 * k - Math.abs(Math.sin(a)) * d * 0.42 + Math.cos(t * 1.2 + i) * 5,
        (26 + rnd(i, 3) * 36) * (0.35 + k * 0.75),
      ];
    };
    g.fillStyle = '#5fbf4f';
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y, r] = at(i);
      g.moveTo(x + r + 3.5, y);
      g.arc(x, y, r + 3.5, 0, TAU);
    }
    g.fill();
    g.fillStyle = '#a4ec84';
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y, r] = at(i);
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, TAU);
    }
    g.fill();
    g.fillStyle = '#cdf9b2';
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y, r] = at(i);
      g.moveTo(x + r * 0.75, y - r * 0.3);
      g.arc(x + r * 0.2, y - r * 0.3, r * 0.55, 0, TAU);
    }
    g.fill();
    for (let i = 0; i < 7; i++) {
      const q = (t * 0.5 + i / 7) % 1;
      oval(g, (rnd(i, 7) - 0.5) * R * 1.7 * k, -10 - q * 120 * k, 3 + rnd(i, 8) * 5, undefined, 'rgba(240,255,220,0.8)', 2, 0, '#5fbf4f');
    }
  };

  // ---- the school ----
  // the double door of the entrance: k 1 open, 0 shut; the origin is the threshold in the middle
  CAST.doors = (g, o) => {
    const k = clamp(num(o.k, 1), 0.03, 1);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 45, 0);
      g.scale(s * lerp(1, 0.3, k), 1);
      g.transform(1, k * -0.16, 0, 1, 0, 0);
      celBox(g, -45, -112, 45, 112, 3, '#3e9a94', 5);
      box(g, -38, -103, 31, 45, 4, '#bfeaf2', 2.6);
      line(g, 'M-34-68L-14-98', 3.5, '#f2fcff');
      box(g, -38, -46, 31, 36, 3, null, 2.2);
      limb(g, [-40, -56, -40, -40], 5, C.gold, 2);
      g.restore();
    }
  };
  CAST.ladder = (g, o) => {
    const H = num(o.h, 300);
    g.rotate(num(o.tilt, 0.06));
    limb(g, [-17, 0, -17, -H], 7, C.wood, 2.8);
    limb(g, [17, 0, 17, -H], 7, C.wood, 2.8);
    for (let y = -16; y > -H + 6; y -= 23) limb(g, [-17, y, 17, y], 6, lt(C.wood, 0.25), 2.4);
  };
  CAST.desk = (g, o) => {
    const c = o.c || C.wood;
    limb(g, [-46, 0, -46, -36], 6, '#6f7a99', 2.4);
    limb(g, [46, 0, 46, -36], 6, '#6f7a99', 2.4);
    celBox(g, -56, -46, 112, 13, 3, c, 4);
    celBox(g, -44, -33, 88, 10, 2, dk(c, 0.12), 3, 2.4);
  };

  // ---- the staff room ----
  // the radio: v how loud it talks 0–1; knob, mast, fall: 0–1, its three steps of falling apart
  CAST.radio = (g, o, t) => {
    const v = num(o.v, 0),
      knob = num(o.knob, 0),
      mast = num(o.mast, 0),
      f = num(o.fall, 0),
      jig = v * Math.sin(t * 34) * 1.2;
    shadow(g, 66, 9, -3, 1);
    const speaker = (x, y, s) => {
      oval(g, x, y, 21 * s, undefined, '#5d4a63', 2.8);
      oval(g, x, y, 15 * s * (1 + v * 0.1 * Math.sin(t * 30)), undefined, '#8d7796', 2.2);
      oval(g, x, y, 5.5 * s, undefined, '#5d4a63', 1.8);
    };
    if (f > 0.01) {
      // in pieces: the speaker sways on its spring, the panel lies flat, the lamp still glows
      const q = back(clamp(f));
      g.save();
      g.translate(-8, -4);
      const sw = Math.sin(t * 7) * 0.24 * (1.4 - f * 0.6);
      celBox(g, -52, -14, 104, 15, 4, dk(C.wood2, 0.15), 3);
      g.restore();
      g.save();
      g.translate(30, -10);
      g.rotate(sw);
      let p = 'M0 0';
      for (let i = 1; i < 9; i++) p += 'L' + (i % 2 ? 7 : -7) + ' ' + -i * 4.6;
      line(g, p, 4.6);
      line(g, p, 2, C.steel);
      g.translate(0, -44);
      speaker(0, -12, 0.85);
      g.restore();
      g.save();
      g.translate(-40 - 26 * q, -5);
      g.rotate(-1.35 * q);
      celBox(g, -8, -52, 10, 52, 3, C.wood, 3, 2.6);
      g.restore();
      g.save();
      g.translate(54 + 22 * q, -5);
      g.rotate(1.4 * q);
      celBox(g, -4, -50, 10, 50, 3, C.wood, 3, 2.6);
      g.restore();
      g.save();
      g.translate(6, 8 * q);
      g.rotate(-0.04);
      celBox(g, -46, -12, 74, 14, 3, C.wood, 3, 2.6);
      box(g, -10, -9, 30, 8, 2, '#ffe08a', 2);
      g.restore();
    } else {
      g.save();
      g.translate(jig, 0);
      g.rotate(jig * 0.008);
      g.save();
      g.translate(40, -66);
      g.rotate(0.35 + mast * 1.9);
      limb(g, [0, 0, 0, -62], 4, C.steel, 2);
      oval(g, 0, -64, 4, undefined, C.red, 2);
      g.restore();
      line(g, 'M-34-66C-34-84 22-84 22-66', 8);
      line(g, 'M-34-66C-34-84 22-84 22-66', 3.6, C.wood2);
      celBox(g, -58, -68, 116, 64, 12, C.wood, 7);
      for (const x of [-44, 40]) box(g, x, -6, 9, 7, 2, '#5d4a63', 2.2);
      speaker(-28, -36, 1);
      box(g, 4, -58, 44, 17, 4, '#ffe9a8', 2.6);
      line(g, 'M10-46L10-50M17-46L17-52M24-46L24-50M31-46L31-52M38-46L38-50', 1.8);
      g.fillStyle = C.red;
      g.fillRect(18 + Math.sin(t * 2) * 9, -57, 2.6, 15);
      oval(g, 14, -22, 8, undefined, C.cream, 2.4);
      line(g, 'M14-22L17-27', 2.2);
      if (knob <= 0) {
        oval(g, 38, -22, 8, undefined, C.cream, 2.4);
        line(g, 'M38-22L34-26', 2.2);
      } else {
        oval(g, 38, -22, 3, undefined, INK, 0);
      }
      g.restore();
    }
    if (knob > 0 && knob < 1.01) {
      g.save();
      const q = clamp(knob);
      g.translate(38 + q * 44, -22 + (q < 0.5 ? q * 2 : 1) * 18 - Math.abs(Math.sin(q * Math.PI * 2)) * 12 * (1 - q));
      g.rotate(q * 9);
      oval(g, 0, 0, 8, undefined, C.cream, 2.4);
      line(g, 'M0 0L-4-4', 2.2);
      g.restore();
    }
    if (v > 0.05) {
      g.strokeStyle = INK;
      for (let i = 0; i < 3; i++) {
        const q = (t * 1.5 + i / 3) % 1;
        g.globalAlpha = (1 - q) * v;
        g.lineWidth = 3.4;
        g.beginPath();
        g.arc(-34, -36, 32 + q * 44, Math.PI * 0.78, Math.PI * 1.22);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  };
  // a speech bubble with pictures, for those who do not read: show: 'vaccine', 'days', 'hold'; k its size; tail: its side
  CAST.bubble = (g, o, t) => {
    const k = back(clamp(num(o.k, 1)));
    if (k < 0.03) return;
    g.scale(k, k);
    g.rotate(Math.sin(t * 2) * 0.015);
    const s = num(o.tail, 1);
    ink(
      g,
      'M-62-104C-84-104-86-28-62-26L-8-24L' + (s > 0 ? '-26' : '26') + ' 2L18-25L62-26C86-28 84-104 62-104C22-110-22-110-62-104Z',
      C.white,
      3.4,
    );
    const pic = (id, x, size) => {
      g.save();
      g.translate(x - size / 2, -66 - size / 2);
      Art.icon(g, id, size);
      g.restore();
    };
    if (o.show === 'vaccine') {
      pic('vaccine', -4, 62);
      for (let i = 0; i < 3; i++) star(g, [-46, 44, 34][i], [-82, -84, -46][i], 6 + Math.sin(t * 6 + i * 2) * 2, C.pink, 2, 0, 0.35, 4);
    } else if (o.show === 'days') {
      g.save();
      g.translate(0, -66);
      celBox(g, -34, -26, 68, 58, 5, C.white, 4);
      g.fillStyle = C.red;
      g.fillRect(-32.5, -24.5, 65, 14);
      line(g, 'M-34-10L34-10', 2.4);
      for (const x of [-18, 18]) limb(g, [x, -32, x, -20], 5, C.steel, 2);
      word(g, '30', 0, 13, 32, INK);
      g.restore();
    } else if (o.show === 'hold') {
      g.translate(0, -66);
      g.scale(1 + Math.sin(t * 9) * 0.04, 1 + Math.sin(t * 9) * 0.04);
      line(g, 'M0-24L0 4M0 23L0 23.5', 19);
      line(g, 'M0-24L0 4M0 23L0 23.5', 12, C.red);
      for (const q of [-1, 1])
        line(g, 'M' + q * 26 + '-16L' + q * 38 + '-22M' + q * 27 + ' 2L' + q * 41 + ' 2M' + q * 25 + ' 19L' + q * 36 + ' 26', 4.5, C.red);
    }
  };

  // ---- the vaccine ----
  // open 0–1: the canopy; flip 0–1: turned inside out by the wind
  CAST.umbrella = (g, o, t) => {
    const k = num(o.open, 0),
      f = num(o.flip, 0),
      w = lerp(5, 48, k),
      h = lerp(46, 30, k) * (1 - f * 1.9),
      y = -72;
    g.save();
    g.translate(0, 12);
    limb(g, [0, 6, 0, y + 10], 4, '#6f7a99', 2);
    line(g, 'M0 4C0 14 10 14 10 5', 4.5);
    line(g, 'M0 4C0 14 10 14 10 5', 2, C.wood2);
    const d = new Path2D();
    d.moveTo(-w, y);
    d.quadraticCurveTo(-w * 0.8, y - h, 0, y - h - 4 * (1 - f));
    d.quadraticCurveTo(w * 0.8, y - h, w, y);
    for (let i = 3; i >= 0; i--) {
      const x = -w + (i * 2 * w) / 4;
      d.quadraticCurveTo(x + w / 4, y + (f > 0.5 ? 6 : -8) * k, x, y);
    }
    d.closePath();
    cel(g, d, C.blue, 5, 2.8);
    const m = new Path2D();
    m.moveTo(-w * 0.5, y);
    m.quadraticCurveTo(-w * 0.35, y - h * 0.8, 0, y - h);
    m.quadraticCurveTo(w * 0.35, y - h * 0.8, w * 0.5, y);
    g.lineWidth = 2;
    g.strokeStyle = dk(C.blue, 0.35);
    g.stroke(m);
    if (f < 0.5) limb(g, [0, y - h - 2, 0, y - h - 10], 3, INK, 0);
    g.restore();
  };
  // the helicopter flies to the left; nose: + down
  CAST.helicopter = (g, o, t) => {
    g.rotate(-num(o.nose, 0));
    Art.helicopter(g, { t, k: num(o.k, 0) });
  };
  // the pink rain in a box w × h over the origin; k: how much of it falls
  CAST.pinkRain = (g, o, t) => {
    const w = num(o.w, 700),
      h = num(o.h, 320),
      k = num(o.k, 1),
      s = num(o.slant, 0.12);
    g.save();
    g.transform(1, 0, -s, 1, 0, 0);
    g.beginPath();
    g.rect(-w / 2, -h, w, h);
    g.clip();
    g.translate(-w / 2, -h);
    Art.rain(g, w, h, { t, k, vaccine: true });
    g.restore();
    g.globalAlpha *= k;
    Art.rainRings(g, { t, vaccine: true, x0: -w / 2, y0: -72, w, h: 76, n: 34 });
  };
  CAST.spray = (g, o) => {
    const k = num(o.k, 0);
    if (k <= 0 || k >= 1) return;
    for (let i = 0; i < 9; i++) {
      const a = -0.5 + rnd(i, 1) * 0.9,
        d = (40 + rnd(i, 2) * 90) * out(k);
      star(
        g,
        Math.cos(a) * d,
        Math.sin(a) * d + k * k * 30,
        (5 + rnd(i, 3) * 6) * (1 - k),
        i % 2 ? '#ffc3dd' : '#ff8fc0',
        2,
        k * 4 + i,
        0.4,
        4,
      );
    }
    puff(g, 34 + 60 * k, 4, 16 + 20 * k, (1 - k) * 0.9, '#ffe3ef');
  };

  CAST.splashPink = (g, o) => {
    const k = num(o.k, 0);
    for (let i = 0; i < 12; i++) {
      const a = -2.9 + (i / 11) * 2.7,
        d = 26 + 60 * out(k);
      g.save();
      g.translate(Math.cos(a) * d, Math.sin(a) * d * 0.7 + k * k * 90);
      g.rotate(a + 1.57);
      const s = (1 - k) * 1.3;
      g.scale(s, s);
      ink(g, 'M0-11C4-4 6 0 5 4C3 9-3 9-5 4C-6 0-4-4 0-11Z', '#ff9dc6', 2);
      g.restore();
    }
  };

  // ---- the jobs ----
  CAST.barbell = (g, o) => {
    const w = num(o.w, 104);
    limb(g, [-w, 0, w, 0], 9, C.steel, 2.8);
    for (const s of [-1, 1]) {
      celBox(g, s * w - 9, -26, 18, 52, 5, '#6f6a8a', 5);
      celBox(g, s * (w + 15) - 7, -19, 14, 38, 4, '#8a85a8', 4);
    }
  };
  CAST.amp = (g, o, t) => {
    const v = num(o.v, 0),
      j = v * Math.sin(t * 40) * 2;
    shadow(g, 40, 9);
    g.translate(j, 0);
    g.scale(1 + v * 0.04, 1 + v * 0.04);
    celBox(g, -33, -72, 66, 72, 7, '#4d4560', 6);
    celBox(g, -27, -65, 54, 11, 3, C.gold, 2, 2.2);
    for (let i = 0; i < 4; i++) oval(g, -19 + i * 12, -59.5, 2.6, undefined, C.white, 1.6);
    oval(g, 0, -27, 23, undefined, '#8d86a8', 2.8);
    oval(g, 0, -27, 15 + v * 3, undefined, '#6b638a', 2.4);
    oval(g, 0, -27, 6, undefined, INK, 0);
  };
  // a brick wall under repair; n: rows laid
  CAST.wall = (g, o) => {
    shadow(g, 84, 10);
    for (let r = 0; r < num(o.rows, 4); r++)
      for (let i = 0; i < 5; i++) {
        celBox(g, -75 + i * 30 - (r % 2) * 7, -16 * (r + 1), 29, 15, 2, i % 3 === r % 3 ? dk(C.brick, 0.08) : C.brick, 3, 2.4);
      }
  };
  CAST.brick = (g) => celBox(g, -15, -15, 30, 15, 2, '#f09070', 3, 2.6);
  // the cannon of the circus with somebody in it; fuse 0–1 burnt, k 0–1 the shot, after it the cannon is empty
  CAST.cannon = (g, o, t) => {
    const k = num(o.k, 0);
    shadow(g, 58, 11);
    Art.circusCannon(g, { t, act: 'walk', flags: { empty: k > 0 } }, 0, num(o.fuse, 0), k < 1 ? k : 0);
  };
  CAST.mic = (g, o) => {
    shadow(g, 18, 4);
    limb(g, [-15, 0, 0, -8, 15, 0], 5, '#6f7a99', 2.4);
    limb(g, [0, -6, 0, -72], 5, '#6f7a99', 2.4);
    limb(g, [0, -72, -8, -84], 7, '#4d4560', 2.4);
    CAST.micHead(g, -11, -92, o.bitten);
    if (o.plaster) {
      g.save();
      g.translate(-12, -91);
      g.rotate(-0.5);
      box(g, -9, -3, 18, 6, 3, '#ffe0b8', 1.8);
      g.restore();
    }
  };

  // ---- the calendar on the wall ---- day: the leaf that shows, cover 0–1 turns the cover up, fall 0–1 the leaf falls and
  // shows `next`; ring 0–1 the circle of a red pencil. Origin: the middle of its top edge
  const LW = 230,
    LH = 236;
  function leaf(g, day, o) {
    celBox(g, -LW / 2, 0, LW, LH, 7, C.white, 5, 3.2);
    g.fillStyle = day > 30 ? C.green : C.red;
    g.beginPath();
    g.roundRect(-LW / 2 + 1.6, 1.6, LW - 3.2, 46, [6, 6, 0, 0]);
    g.fill();
    line(g, 'M-115 48L115 48', 3);
    for (let i = 0; i < 5; i++) star(g, -72 + i * 36, 25, i === 2 ? 11 : 7, C.white, 0);
    word(g, String(day), 0, 122, 118, INK);
    // the month in small: a cell for every day
    for (let i = 0; i < 30; i++) {
      const x = -96 + (i % 10) * 20.2,
        y = 182 + Math.floor(i / 10) * 16;
      box(g, x, y, 15, 11, 2, i < day - 1 ? C.green : i === day - 1 ? C.yellow : '#eae4f0', 1.4, '#8d86a8');
    }
    if (o.ring) {
      g.save();
      g.beginPath();
      g.ellipse(0, 118, 84, 60, -0.06, -2, -2 + num(o.ring) * TAU * 1.06);
      g.strokeStyle = C.red;
      g.lineWidth = 6;
      g.stroke();
      g.restore();
    }
  }
  CAST.calendar = (g, o) => {
    const cover = num(o.cover, 1),
      fall = num(o.fall, 0),
      day = num(o.day, 1);
    g.fillStyle = 'rgba(70,38,92,0.2)';
    g.fillRect(-LW / 2 - 9, 10, LW + 6, LH + 6);
    celBox(g, -LW / 2 + 3, 6, LW, LH, 7, '#e9e2ef', 4, 3);
    if (o.next) leaf(g, o.next, {});
    if (!o.next || fall <= 0) leaf(g, day, o);
    else if (fall < 1) {
      // it swings down on one corner, then sails away
      const a = clamp(fall / 0.35),
        b = clamp((fall - 0.35) / 0.65);
      g.save();
      g.translate(-LW / 2 + b * b * 60 + Math.sin(b * 9) * 46, b * b * 460);
      g.rotate(ease(a) * 0.5 + Math.sin(b * 8) * 0.35);
      g.translate(LW / 2, 0);
      leaf(g, day, o);
      g.restore();
    }
    if (cover < 1) {
      g.save();
      g.scale(1, Math.max(0.02, Math.cos(cover * Math.PI * 0.5) * (1 - cover * 0.1)));
      celBox(g, -LW / 2, 0, LW, LH, 7, C.teal, 6, 3.2);
      word(g, '30', 0, 96, 104, C.white);
      g.save();
      g.translate(-34, 158);
      Art.icon(g, 'vaccine', 68);
      g.restore();
      g.restore();
    }
    for (let i = 0; i < 7; i++) limb(g, [-90 + i * 30, -11, -90 + i * 30, 10], 6, C.steel, 2.6);
  };
  CAST.pencil = (g) => {
    g.rotate(0.7);
    celBox(g, -6, -74, 12, 58, 2, C.red, 3, 2.6);
    celBox(g, -6, -84, 12, 12, 3, C.pink, 2, 2.4);
    ink(g, 'M-6-16L6-16L0 0Z', '#f7d9a8', 2.4);
    ink(g, 'M-2-5L2-5L0 0Z', C.red, 0);
  };
  // a white flash over the whole picture is drawn by the player (scene.flash)
})();
