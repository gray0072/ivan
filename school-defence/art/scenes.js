'use strict';

// School Defence — the cast of the cartoons (SPEC › The cartoons): Art.cast.<who>(ctx, o, t) draws an actor of
// data/cartoons.js, facing right, (0, 0) between its feet, in art units; `o` holds the actor's properties of this moment
// (tracks already worked out by ui/cartoon.js), t is the running clock. Here: everybody who is alive — the hero in poses
// the game has no use for, the townspeople asleep and awake, the teachers, the bosses at their old jobs, the cat.
// The things are in art/scenes-props.js, the backgrounds in art/scenes-back.js. Loaded after art/bosses.js.
//
// What every person understands: act (see `posture`), eyes, mouth or mood, near, far: [x, y] the hands from the hip, lean,
// head: [dx, dy, turn], hold / holdFar: a thing of HOLD in the hand.

Art.cast = {};

(function () {
  const { TAU, INK, C, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, shadow, layer, figure, clamp, lerp, num } = Art.kit;
  const { biped, steps } = Art.body,
    CAST = Art.cast;
  const pair = (v, d) => (Array.isArray(v) ? v : d);

  // ---- what a hand holds (the origin is the hand) ----
  const HOLD = {
    stone: (g) => {
      g.translate(2, -5);
      g.scale(1.25, 1.25);
      cel(g, 'M-8 1C-9-6-4-10 2-8C8-8 10-3 8 3C6 7-6 7-8 1Z', '#b7b3c4', 2.5, 2.4);
    },
    trowel: (g) => {
      g.rotate(1.2);
      limb(g, [0, 8, 0, -6], 6, C.wood2, 2.2);
      ink(g, 'M-7-8L7-8L0-27Z', C.steel, 2.4);
    },
    cane: (g) => {
      g.rotate(0.25);
      limb(g, [0, 26, 0, -16], 5, '#4d4560', 2.2);
      oval(g, 0, -20, 5, undefined, C.gold, 2.2);
    },
    cup: (g) => {
      g.translate(4, -2);
      line(g, 'M7-8C13-8 13 1 7 0', 2.6);
      celBox(g, -7, -12, 14, 15, 3, C.white, 3, 2.3);
    },
    umbrella: (g, p) => CAST.umbrella(g, p.umb || {}, p.t),
    flag: (g, p) => {
      g.rotate(0.15 + Math.sin(p.t * 6) * 0.2);
      limb(g, [0, 8, 0, -34], 4, C.wood2, 2);
      ink(g, 'M1-34C10-38 16-30 26-34L26-18C16-14 10-22 1-18Z', C.pink, 2.2);
    },
    letter: (g) => {
      g.rotate(-0.2);
      box(g, -4, -13, 23, 15, 1.5, C.white, 2.4);
      line(g, 'M-4-13L7.5-4L19-13', 2);
    },
  };
  function hands(L, o) {
    if (o.hold) L.nearHand = HOLD[o.hold];
    else if (o.hold === null || o.empty) L.nearHand = null;
    if (o.holdFar) L.farHand = HOLD[o.holdFar];
    else if (o.holdFar === null || o.empty) L.farHand = null;
  }

  // ---- how a body stands: L is a look of art/body.js, the result a pose ----
  function posture(L, o, t) {
    const act = o.act || 'stand',
      H = L.leg,
      A = L.arm[0] + L.arm[1],
      b = Math.sin(t * 3 + num(o.seed, 0)),
      k = num(o.k, 0),
      w = num(o.walk, t * 0.9),
      sw = Math.sin(w * TAU);
    const p = {
      t,
      act,
      k,
      w,
      seed: num(o.seed, 1),
      lean: 0,
      dy: 0,
      head: [0, b * 0.6, b * 0.03],
      legs: [
        [L.hip + 3, 0, 0],
        [-L.hip - 2, 0, 0],
      ],
    };
    p.near = [L.near[0] - 3 + b, L.near[1] + A - 4];
    p.far = [L.far[0] + 4 + b, L.far[1] + A - 4];
    if (act === 'walk') {
      p.legs = steps(w, num(L.stride, 11), 7, 1);
      p.dy = -Math.abs(Math.cos(w * TAU)) * 3;
      p.near = [L.near[0] + sw * 12, L.near[1] + A - 5];
      p.far = [L.far[0] - sw * 12, L.far[1] + A - 5];
      p.head[2] = sw * 0.04;
    } else if (act === 'run') {
      p.legs = steps(w, H * 0.72, H * 0.6, 1);
      p.dy = -Math.abs(Math.cos(w * TAU)) * 6;
      p.lean = 0.26;
      p.head[2] = -0.16;
      p.eyes = 'wide';
      p.mouth = 'o';
      p.near = [L.near[0] + 8 + sw * A * 0.6, L.near[1] + A * 0.5];
      p.far = [L.far[0] - sw * A * 0.6, L.far[1] + A * 0.5];
    } else if (act === 'up') {
      p.near = [L.near[0] - 5, L.near[1] - A * 0.92];
      p.far = [L.far[0] + 5, L.far[1] - A * 0.92];
      p.nearBend = 1;
      p.farBend = -1;
    } else if (act === 'cheer') {
      const j = Math.abs(Math.sin(t * 6 + num(o.seed, 0)));
      p.lift = j * 9;
      p.near = [L.near[0] - A * 0.6, L.near[1] - A * 0.62 - j * 3];
      p.far = [L.far[0] + A * 0.6, L.far[1] - A * 0.62 - j * 3];
      p.nearBend = 1;
      p.farBend = -1;
      p.eyes = 'happy';
      p.mouth = 'smile';
    } else if (act === 'wave') {
      p.far = [L.far[0] + A * 0.55 + Math.sin(t * 12) * 6, L.far[1] - A * 0.62];
      p.farBend = -1;
      p.eyes = 'happy';
      p.mouth = 'smile';
    } else if (act === 'yawn') {
      const q = Math.sin(clamp(k) * Math.PI);
      p.lean = -0.16 * q;
      p.head = [-2 * q, -2 * q, -0.24 * q];
      p.eyes = 'shut';
      p.mouth = 'yawn';
      p.near = [lerp(p.near[0], L.neck[0] + 6, q), lerp(p.near[1], L.neck[1] + 6, q)];
      p.nearBend = -1;
    } else if (act === 'inhale') {
      p.lean = -0.26 * k;
      p.head = [-5 * k, -4 * k, -0.36 * k];
      p.eyes = 'shut';
      p.mouth = 'o';
      p.near = [L.near[0] - 4 - 8 * k, L.near[1] + 8];
      p.far = [L.far[0] + 2 + 8 * k, L.far[1] + 8];
      p.squash = -0.06 * k;
      p.farBend = -1;
    } else if (act === 'sneeze') {
      const q = 1 - clamp((k - 0.45) / 0.55);
      p.lean = 0.42 * q;
      p.head = [7 * q, 5 * q, 0.32 * q];
      p.eyes = 'shut';
      p.mouth = 'yawn';
      p.near = [L.near[0] - 14 * q, L.near[1] + A * 0.7];
      p.far = [L.far[0] - 16 * q, L.far[1] + A * 0.6];
      p.squash = 0.1 * q;
      p.legs = [
        [L.hip + 8, 0, 0],
        [-L.hip - 8, -4 * q, 0.5 * q],
      ];
    } else if (act === 'watch') {
      p.near = [L.neck[0] + 17, L.neck[1] + 22];
      p.nearBend = -1;
      p.head = [1, 1, 0.12];
      p.eyes = k > 0.5 ? 'wide' : 'sleepy';
      p.mouth = k > 0.5 ? 'o' : 'smile';
      p.look = [0.4, 0.7];
      p.strap = 1;
      if (k > 0.5) {
        p.head[1] = -3;
        p.lift = Math.max(0, Math.sin((k - 0.5) * 2 * Math.PI)) * 12;
      }
    } else if (act === 'reach') {
      const s = Math.sin(t * 3 + p.seed) * 2;
      p.near = [L.near[0] + A * 0.9, L.near[1] + 8 + s];
      p.far = [L.far[0] + A * 0.95, L.far[1] + 3 - s];
      p.lean = 0.05;
    } else if (act === 'knock') {
      const q = Math.abs(Math.sin(k * Math.PI * 3));
      p.near = [L.near[0] + 8 + 18 * q, L.near[1] - 6];
      p.lean = 0.06;
      p.far = [L.far[0] + 2, L.far[1] + A - 4];
    } else if (act === 'strain') {
      const s = Math.sin(t * 40) * 1.2;
      p.lean = -0.34;
      p.near = [22 + s, 8];
      p.far = [27 + s, 6];
      p.legs = [
        [14, 0, 0],
        [-4, 0, 0],
      ];
      p.dx = -8;
      p.dy = 4;
      p.head = [0, 0, -0.12 + s * 0.02];
    } else if (act === 'climb') {
      const s = Math.sin(w * TAU);
      p.lean = 0.12;
      p.near = [15, -34 - s * 9];
      p.far = [18, -34 + s * 9];
      p.legs = [
        [9, -7 - s * 7, 0],
        [5, -7 + s * 7, 0],
      ];
      p.head = [0, 0, -0.18];
      p.farBend = p.nearBend = -1;
    } else if (act === 'hero') {
      p.near = [L.near[0] - 9, L.near[1] + 15];
      p.nearBend = 1;
      p.far = [L.far[0] + 20, L.far[1] - A * 0.6];
      p.farBend = -1;
      p.legs = [
        [12, 0, 0],
        [-11, 0, 0],
      ];
      p.head = [0, 0, -0.1];
    } else if (act === 'play') {
      // a guitar: the near hand strums at the belly, the far one holds the neck
      const q = Math.sin(k * Math.PI * 2);
      p.near = [6, L.near[1] + 17 + q * 7];
      p.far = [L.far[0] + A * 0.72, L.far[1] + 2];
      p.nearBend = -1;
      p.lean = -0.1 + q * 0.05;
      p.head = [0, 0, q * 0.12 - 0.06];
      p.legs = [
        [L.hip + 10, 0, 0],
        [-L.hip - 8, 0, 0],
      ];
    } else if (act === 'give') {
      p.near = [L.near[0] + A * 0.85, L.near[1] + 10];
      p.far = [L.far[0] + A * 0.8, L.far[1] + 6];
      p.lean = 0.12;
    } else if (act === 'fly') {
      p.legs = [
        [-20, 8, 0.9],
        [-30, 6, 1],
      ];
      p.near = [L.near[0] + 6, L.near[1] - A * 0.4];
      p.far = [L.far[0] + A * 0.85, L.far[1] - 8 + Math.sin(t * 12) * 5];
      p.lean = 0.3;
      p.eyes = 'happy';
      p.mouth = 'smile';
    } else if (act === 'sit') {
      p.legs = [
        [H + 6, -H + 9, -0.2],
        [H, -H + 11, -0.2],
      ];
      p.sit = 1;
    }
    if (o.near) p.near = pair(o.near);
    if (o.far) p.far = pair(o.far);
    if (o.lean !== undefined) p.lean = o.lean;
    if (o.head) p.head = pair(o.head);
    if (o.squash) p.squash = o.squash;
    if (o.eyes) p.eyes = o.eyes;
    if (o.mouth) p.mouth = o.mouth;
    if (o.look2) p.look = o.look2;
    if (o.nearBend) p.nearBend = o.nearBend;
    if (o.farBend) p.farBend = o.farBend;
    p.umb = o;
    p.lift = num(p.lift, 0) + num(o.lift, 0);
    return p;
  }
  function put(ctx, L, p, o) {
    const s = num(L.s, 1),
      wide = (L.hip + L.legW * 0.7 + 8) * s;
    if (!o.noShadow) shadow(ctx, wide * clamp(1 - p.lift / 140, 0.4), wide * 0.28, -4, 0);
    ctx.save();
    ctx.translate(0, -p.lift);
    ctx.scale(s, s);
    biped(ctx, L, p);
    ctx.restore();
  }

  // ---- the hero, out of the same pieces as Art.hero (art/people.js), in poses of a film: + bag, toast, medal ----
  const JTORSO = 'M-12 3C-14-6-15-16-10-23C-4-27 7-27 12-22C15-15 13-6 12 3C6 6-6 6-12 3Z';
  function heroLook(o) {
    const girl = o.look === 'girl',
      mood = o.mood || 'calm';
    return {
      s: 1,
      leg: 23,
      legW: 11,
      hip: 6,
      pants: girl ? '#3a4a86' : '#46506e',
      shoe: C.yellow,
      shoeS: 1.15,
      torso: JTORSO,
      cloth: girl ? '#8d5fd3' : '#2f7fe0',
      sleeve: '#fff3dc',
      sleeveLen: 2,
      arm: [13, 13],
      armW: 10,
      skin: girl ? '#ffd3ae' : '#f2bd92',
      near: [-7, -18],
      far: [10, -19],
      neck: [3, -41],
      hand: 'round',
      handS: 1.1,
      headS: 1.06,
      back: (ctx, p) => {
        const wind = num(o.wind, 1),
          a = Math.sin(p.t * 3 * wind) * 5,
          b = Math.sin(p.t * 3 * wind - 1) * 7,
          d = new Path2D();
        d.moveTo(-4, -27);
        d.bezierCurveTo(-18, -32 + a * 0.4, -26, -18 + a, -44, -26 + b);
        d.lineTo(-40, -17 + b);
        d.lineTo(-46, -11 + b);
        d.bezierCurveTo(-28, -6 + a, -18, -14 + a * 0.4, -4, -17);
        d.closePath();
        cel(ctx, d, C.red, 3);
        if (o.bag) {
          ctx.save();
          ctx.translate(-14, -12);
          ctx.rotate(Math.sin(p.w * TAU * 2) * 0.1);
          cel(ctx, 'M-14 12C-18-2-16-15-6-17C4-19 9-12 9-2L9 12Z', C.green, 4, 2.8);
          ink(ctx, 'M-14 1L4 1L4 11L-13 11Z', lt(C.green, 0.3), 2.2);
          line(ctx, 'M-8-17C-8-23 0-23 0-17', 2.6);
          ink(ctx, 'M-12-17L-16-29L-7-32L-3-19Z', C.white, 2);
          line(ctx, 'M-12-24L-8-25', 1.6);
          limb(ctx, [2, -16, 6, -29], 4.5, C.yellow, 1.8);
          ctx.restore();
        }
      },
      body: (ctx) => {
        inside(ctx, JTORSO, () => {
          ctx.fillStyle = '#fff3dc';
          ctx.fillRect(-20, -1.5, 40, 8);
          line(ctx, 'M-20 1.5L20 1.5', 1.8, C.red);
        });
        line(ctx, 'M4-20L4 3', 2);
        star(ctx, -4.5, -11, 5, C.yellow, 1.8);
        if (o.bag) limb(ctx, [-3, -23, -8, -10, -10, 2], 4.5, dk(C.green, 0.1), 2);
      },
      head: (ctx, p) => {
        Art.heroHead(ctx, { t: p.t, look: o.look, mood });
        if (o.toast) {
          ctx.save();
          ctx.translate(20, 13);
          ctx.rotate(0.12 + Math.sin(p.w * TAU * 2) * 0.12);
          cel(ctx, 'M-9 7L-9-6C-13-12-4-14 0-12C5-14 13-12 10-6L10 7Z', '#f0b765', 3, 2.4);
          ink(ctx, 'M-5 4L-5-6C-3-8 4-8 6-6L6 4Z', '#ffe9b0', 0);
          ctx.restore();
        }
      },
      last: (ctx, p) => {
        if (o.medal) {
          ctx.save();
          ctx.translate(5, -23);
          ctx.rotate(-num(p.lean, 0) * 1.1);
          ctx.scale(o.medal, o.medal);
          Art.medal(ctx, { t: p.t });
          ctx.restore();
        }
      },
    };
  }
  CAST.hero = (ctx, o, t) => {
    if (o.act === 'happy') {
      Art.hero(ctx, { t, look: o.look, throw: 1, weapon: 'stone', aim: 0.2, mood: 'happy' });
      return;
    }
    const L = heroLook(o);
    L.stride = 13;
    hands(L, o);
    put(ctx, L, posture(L, o, t), o);
  };
  CAST.pupil = (ctx, o, t) => {
    if (o.act === 'sit' || o.act === 'point' || o.near) {
      const p = {
        t,
        near: pair(o.near, [15, -2]),
        far: pair(o.far, [18, -4]),
        mood: o.mood || 'happy',
        head: [0, Math.sin(t * 3 + num(o.seed, 0)), Math.sin(t * 3) * 0.04],
      };
      if (o.act === 'sit') {
        p.legs = [
          [22, -8 + Math.sin(t * 6) * 3, 0],
          [17, -6 - Math.sin(t * 6) * 3, 0],
        ];
        p.dy = 6;
      }
      if (o.lean) p.lean = o.lean;
      Art.worker(ctx, o.seed, p);
      return;
    }
    Art.pupil(ctx, { t, seed: o.seed, act: o.act || 'stand', k: num(o.k, 0) });
  };
  CAST.teacher = (ctx, o, t) => {
    if (!o.near && !o.far && !o.mood && (!o.act || o.act === 'stand' || o.act === 'act')) {
      Art.teacher(ctx, o.id, { t, act: o.act || 'stand', k: num(o.k, 0) });
      return;
    }
    const L = (TEACHER_LOOKS[o.id] || TEACHER_LOOKS.unknown)({}),
      q = posture(L, o, t);
    q.near = pair(o.near, o.act ? q.near : L.stand[0]);
    q.far = pair(o.far, o.act ? q.far : L.stand[1]);
    q.mood = o.mood || 'calm';
    q.act = 'stand';
    q.swing = 0;
    if (!o.act) q.farBend = -1;
    hands(L, o);
    put(ctx, L, q, o);
  };

  // ---- the townspeople ---- awake: 0 a zombie, 1 a person, between them both are seen through each other
  function townLook(o, human) {
    const q = { seed: num(o.seed, 1), act: human ? 'cured' : 'walk', armour: o.bare ? 0 : 1, flags: o.flags || {}, look: o.look },
      kind = o.kind || 'walker';
    const L = (kind === 'walker' && Art.TOWN[o.look] ? Art.TOWN[o.look] : ZOMBIE_LOOKS[kind] || ZOMBIE_LOOKS.unknown)(q);
    if (human) {
      L.spots = false;
      L.cheek = null;
      L.hand = 'round';
    }
    hands(L, o);
    return L;
  }
  function townOne(ctx, o, t, human) {
    const L = townLook(o, human),
      zact = { shuffle: 'walk', knock: 'stand' }[o.act];
    let p;
    if (!human && (zact === 'walk' || !o.act)) {
      p = Art.zombiePose(L, { t, act: 'walk', walk: num(o.walk, 0), k: num(o.k, 0), seed: num(o.seed, 1) });
      p.lift = num(o.lift, 0);
      p.umb = o;
      if (!o.act) {
        p.legs = [
          [L.hip + 2, 0, 0],
          [-L.hip - 1, 0, 0],
        ];
        p.dy = 0;
        const s = Math.sin(t * 1.5 + p.seed);
        p.lean = s * 0.05;
        p.head = [s, 0.5, s * 0.08];
        if (o.calm) {
          const A = L.arm[0] + L.arm[1];
          p.near = [L.near[0] + 2 + s, L.near[1] + A - 5];
          p.far = [L.far[0] + 7 + s, L.far[1] + A - 5];
        }
      }
      for (const n of ['eyes', 'mouth', 'near', 'far', 'head']) if (o[n]) p[n] = o[n];
      if (o.lean !== undefined) p.lean = o.lean;
    } else {
      p = posture(L, o, t);
      p.eyes = p.eyes || (human ? 'happy' : 'sleepy');
      p.mouth = p.mouth || (human ? 'smile' : 'slack');
      if (p.strap) {
        const was = L.nearHand;
        L.nearHand = (g, q, a) => {
          if (was) was(g, q, a);
          g.rotate(a);
          box(g, -10, -7, 7, 14, 2, C.red, 2);
          oval(g, -6.5, 0, 5.5, undefined, C.white, 2);
          line(g, 'M-6.5-3L-6.5 0L-4 1', 1.4);
        };
      }
    }
    put(ctx, L, p, o);
    if (o.dizzy) Art.zface.dizzy(ctx, (L.neck[0] + 2) * num(L.s, 1), (-L.leg + L.neck[1] - 28) * num(L.s, 1), t, 22, o.dizzy - 1);
  }
  CAST.town = (ctx, o, t) => {
    const a = num(o.awake, 0);
    if (a < 0.99) layer(ctx, [-110, -190, 230, 215], 1, 0, (g) => townOne(g, o, t, false));
    if (a > 0.01)
      layer(ctx, [-110, -190, 230, 215], a, 0, (g) => townOne(g, a < 0.99 ? Object.assign({}, o, { noShadow: true }) : o, t, true));
  };

  // a cured boss at work: o.id (or 'cannon', the one the circus fires); o.medal: a medal in the hand
  CAST.job = (ctx, o, t) => {
    const human = Object.assign({}, o, { kind: o.id, awake: 1, flags: {}, bare: 1 });
    const L = townLook(human, true),
      p = posture(L, human, t);
    p.eyes = p.eyes || 'happy';
    p.mouth = p.mouth || 'smile';
    if (!o.hold) L.nearHand = null;
    if (!o.holdFar) L.farHand = null;
    if (o.act === 'fly' && L.pose) L.pose(p);
    if (o.medal)
      L.farHand = (g) => {
        g.translate(8, 2);
        Art.medal(g, { t });
      };
    put(ctx, L, p, o);
  };
  // the school bus with everybody awake; the pupil its cured look lets out at the door waits until the bus stands
  CAST.busAwake = (ctx, o, t) => {
    ctx.rotate(num(o.tilt, 0));
    const honk = num(o.honk, 0);
    const worker = Art.worker;
    Art.worker = () => {};
    figure(ctx, true, () =>
      Art.zombie(ctx, 'bus', {
        t,
        act: 'cured',
        k: 0.5,
        walk: num(o.walk, 0),
        seed: 1,
        flags: {},
        armour: 1,
        solid: true,
        y: 0,
        boss: true,
        phase: 1,
        hp: 1,
      }),
    );
    Art.worker = worker;
    if (honk > 0.05) {
      ctx.strokeStyle = C.white;
      ctx.lineWidth = 5;
      ctx.globalAlpha *= honk;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(126, -60, 20 + i * 11, -0.7, 0.7);
        ctx.stroke();
      }
    }
  };

  // ---- the cat ---- asleep in every scene of both films; mode: 'sleep' (tail: 'hang' over an edge), 'one' (an eye is
  // open), 'sit', 'yawn'; bubble: '#…' the colour of what it breathes out
  const FUR = '#ffb257',
    DARK = '#e08a35';
  function face(g, eyes, t) {
    if (eyes === 'shut' || eyes === 'one') line(g, 'M-10-2C-8 1-5 1-3-2', 2.3);
    if (eyes === 'shut') line(g, 'M5-2C7 1 10 1 12-2', 2.3);
    if (eyes === 'one' || eyes === 'open') {
      oval(g, 8.5, -2, 4.6, 5, '#fdf6b0', 2);
      oval(g, 8.5 + num(t, 0), -1.6, 1.7, 3.6, INK, 0);
    }
    if (eyes === 'open') {
      oval(g, -6.5, -2, 4.6, 5, '#fdf6b0', 2);
      oval(g, -6.5 + num(t, 0), -1.6, 1.7, 3.6, INK, 0);
    }
    ink(g, 'M-1 2.5L3 2.5L1 5Z', C.pink, 1.6);
    line(g, 'M-12 4L-20 2M-12 7L-19 8M14 4L22 2M14 7L21 8', 1.4);
  }
  const HEAD = 'M-15 1C-17-8-14-13-12-15L-13-25L-4-18C-1-19 3-19 6-18L15-25L14-15C17-11 19-6 17 1C15 9 8 12 1 12C-7 12-13 9-15 1Z';
  function zed(g, x, y, s, a) {
    if (a <= 0.02) return;
    g.save();
    g.globalAlpha *= a;
    g.translate(x, y);
    g.scale(s, s);
    g.rotate(-0.15);
    line(g, 'M-5-5L5-5L-5 5L5 5', 6.5);
    line(g, 'M-5-5L5-5L-5 5L5 5', 3, C.white);
    g.restore();
  }
  CAST.cat = (ctx, o, t) => {
    const mode = o.mode || 'sleep',
      b = Math.sin(t * 2);
    if (!o.noShadow) shadow(ctx, 30, 7, -3, 0, 0.16);
    if (mode === 'sleep' || mode === 'one') {
      if (o.tail === 'hang') limb(ctx, [-20, -5, -34, 4, -29 + Math.sin(t * 1.6) * 9, 30], 7.5, FUR, 2.6);
      ctx.save();
      ctx.scale(1 - b * 0.01, 1 + b * 0.035);
      cel(ctx, 'M-28 0C-37-5-34-22-19-28C-5-33 13-28 17-18L17 0Z', FUR, 4, 2.8);
      line(ctx, 'M-17-28C-18-23-17-20-15-17M-7-31C-8-25-6-22-4-19M4-29C3-24 4-22 6-20', 3.4, DARK);
      ctx.restore();
      ctx.save();
      ctx.translate(20, -11 + b * 0.6);
      ctx.rotate(0.06);
      cel(ctx, HEAD, FUR, 3, 2.7);
      ink(ctx, 'M-4-17L-2-11L1-17.5M3-17.5L5-11L7-17', DARK, 1.2, DARK);
      face(ctx, mode === 'one' ? 'one' : 'shut', num(o.look, 0));
      ctx.restore();
      if (o.tail !== 'hang') limb(ctx, [-26, -5, -12, 6, 9, -1], 7.5, FUR, 2.6);
      oval(ctx, 9, -2, 5.5, 3.6, lt(FUR, 0.5), 2);
      if (o.bubble) {
        const q = 0.5 + b * 0.5,
          r = 3 + q * 9;
        oval(ctx, 37 + r * 0.7, -10 - r * 0.4, r, undefined, o.bubble, 2);
        oval(ctx, 38 + r, -12 - r * 0.7, r * 0.22, undefined, '#fff', 0);
      } else if (mode === 'sleep' && !o.quiet)
        for (let i = 0; i < 3; i++) {
          const q = (t * 0.42 + i / 3) % 1;
          zed(ctx, 34 + q * 20 + Math.sin(q * 7) * 4, -26 - q * 40, 0.55 + q * 0.75, Math.sin(q * Math.PI));
        }
      return;
    }
    // sitting up
    const st = num(o.stretch, 0);
    limb(ctx, [-14, -4, -34, -4, -34 + Math.sin(t * 3) * 5, -26], 7.5, FUR, 2.6);
    ctx.save();
    ctx.scale(1 - st * 0.12, 1 + st * 0.28);
    cel(ctx, 'M-19 0C-23-18-13-36 2-36C17-36 21-18 18 0Z', FUR, 4, 2.8);
    line(ctx, 'M-18-16L-10-15M-15-24L-8-22', 3.4, DARK);
    oval(ctx, 3, -14, 8, 12, lt(FUR, 0.55), 0);
    limb(ctx, [-3, -14, -3, -2], 8, FUR, 2.4);
    limb(ctx, [9, -14, 9, -2], 8, FUR, 2.4);
    ctx.restore();
    ctx.save();
    ctx.translate(4, -46 - st * 12);
    ctx.rotate(num(o.turn, 0) + (mode === 'yawn' ? -0.22 : 0));
    ctx.scale(1.12, 1.12);
    cel(ctx, HEAD, FUR, 3, 2.7);
    ink(ctx, 'M-4-17L-2-11L1-17.5M3-17.5L5-11L7-17', DARK, 1.2, DARK);
    if (mode === 'yawn') {
      line(ctx, 'M-11-4C-8-7-5-6-3-3M5-3C7-6 10-7 13-4', 2.3);
      oval(ctx, 1, 5, 6.5, 6.5, C.zmouth, 2.2);
      oval(ctx, 1, 8.5, 4, 2.6, C.tongue, 0);
      ink(ctx, 'M-3-0.5L-1-0.5L-2 3ZM3-0.5L5-0.5L4 3Z', '#fff', 0);
      ink(ctx, 'M-1-3.5L3-3.5L1-1Z', C.pink, 1.6);
    } else face(ctx, 'open', num(o.look, 0));
    ctx.restore();
  };
  CAST.micHead = (g, x, y, bitten = 0) => {
    g.save();
    g.translate(x, y);
    const D = bitten ? 'M-9 5C-12-3-9-12 0-13L1-9L5-10L5-5L9-4L7 0L10 3C8 8-6 9-9 5Z' : 'M-9 5C-12-4-8-13 0-13C8-13 12-4 9 5C6 9-6 9-9 5Z';
    cel(g, D, '#b8c4d4', 3, 2.6);
    inside(g, D, () => line(g, 'M-12-6L12-6M-12 0L12 0M-5-14L-5 8M1-14L1 8M7-14L7 8', 1.4, '#7f8da5'));
    ink(g, D, null, 2.6);
    g.restore();
  };
})();
