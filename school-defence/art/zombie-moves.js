'use strict';

// School Defence — how zombies move: the pose of every act (walk, bang, stumble, stun, jump, fly, fall, eat, charge, cast,
// ko, cured), one set for every zombie on two legs, the small gags chosen by the seed, and Art.zombie itself.
// After art/zombies.js. A new act: a branch of `pose`.

(function () {
  const { TAU, C, at, ink, cel, oval, limb, star, shadow, layer, figure, rnd, clamp, lerp, ease, out, back, num } = Art.kit;
  const { biped, steps } = Art.body,
    { dizzy, snore, dropped } = Art.zface;
  // which gag a zombie has for its stumble: 0 the hat over the eyes, 1 a toothbrush, 2 a sandwich, 3 an alarm clock; and
  // for its knock-out: 0 stars and a snore bubble, 1 stars, 2 birds, 3 alarm clocks
  const gagOf = (seed, n) => Math.floor(rnd(seed, n) * 4) % 4;

  function pose(L, o) {
    const t = num(o.t, 0),
      act = o.act || 'walk',
      k = clamp(num(o.k, 0)),
      w = num(o.walk, 0),
      sd = num(o.seed, 1);
    const sw = Math.sin(w * TAU),
      R = L.reach,
      H = L.leg,
      A = L.arm[0] + L.arm[1];
    const p = { t, w, act, k, seed: sd, dy: 0, lean: L.lean || 0, eyes: 'sleepy', mouth: 'slack', head: [0, 0, 0] };
    p.legs = steps(w, L.stride, L.lift, L.drag);
    p.dy = -Math.abs(sw) * 2.4 + 1;
    p.near = [R[0] + sw * 2, R[1] + Math.sin(w * TAU + 1) * 3.5];
    p.far = [R[0] + 9 - sw * 2, R[1] - 5 + Math.sin(w * TAU + 2.5) * 3.5];
    p.lean += sw * 0.05 * L.sway;
    p.head = [sw * 1.2, Math.cos(w * TAU * 2) * 0.8, Math.sin(w * TAU + 0.7) * 0.09 - p.lean * 0.6];
    if (L.pump) {
      p.near = [4 + sw * 15, -13 - Math.abs(sw) * 5];
      p.far = [6 - sw * 15, -13 - Math.abs(sw) * 5];
      p.dy = -Math.abs(Math.cos(w * TAU)) * 5;
    }
    if (L.wild) {
      p.near = [14 + sw * 4, -38 + Math.cos(t * 9) * 4];
      p.far = [18 - sw * 4, -40 - Math.cos(t * 9) * 4];
      p.dy = -Math.abs(Math.cos(w * TAU)) * 5;
    }
    if (L.gripped) {
      p.near = [20, -13 + sw];
      p.far = [24, -17 + sw];
      p.signTilt = sw * 0.04;
    }
    if (L.holds) {
      p.near = [3, -34];
      p.far = [18, -14 + sw * 3];
      p.nearBend = 1;
    }
    if (L.hasPole) {
      p.near = [9 + sw * 2, -13];
      p.far = [18 + sw * 2, -16];
      p.pole = -0.34 + sw * 0.05;
    }
    const stand = () => {
      p.legs = [
        [L.hip + 2, 0, 0],
        [-L.hip - 1, 0, 0],
      ];
      p.dy = 0;
    };

    if (act === 'bang') {
      stand();
      const c = (t + rnd(sd, 12)) % 1,
        q = c < 0.55 ? ease(c / 0.55) : 1 - out(clamp((c - 0.55) / 0.16)),
        z = L.gripped ? 0.4 : 1;
      p.lean = 0.16 - q * 0.24;
      p.eyes = c > 0.55 && c < 0.75 ? 'shut' : 'sleepy';
      p.mouth = c > 0.55 && c < 0.8 ? 'grit' : 'slack';
      p.squash = c > 0.6 && c < 0.8 ? 0.04 : 0;
      p.near = [lerp(R[0] + 6, 2, q), lerp(R[1] + 6, R[1] - A * z, q)];
      p.far = [lerp(R[0] + 11, L.far[0] + 2, q), lerp(R[1] + 1, R[1] - (A + 2) * z, q)];
      p.nearBend = p.farBend = q > 0.5 ? -1 : 1;
      p.head[2] = -0.12 + q * 0.2;
      p.signTilt = 0.35 - q * 0.6;
      if (L.hasPole) p.pole = -0.9 + (1 - q) * 0.9;
    } else if (act === 'stumble') {
      const q = Math.sin(clamp(k * 1.25) * Math.PI),
        a = t * 13,
        g = L.hat ? gagOf(sd, 21) : 1 + (gagOf(sd, 21) % 3);
      p.lean = (L.lean || 0) * 0.4 - 0.34 * q;
      p.dy = 0;
      p.eyes = 'wide';
      p.mouth = 'o';
      p.look = [-0.2, -0.5];
      p.legs = [
        [L.hip + 9 * q, -11 * q, -0.55 * q],
        [-L.hip - 2, 0, 0],
      ];
      p.near = [L.near[0] - 10 + Math.cos(a) * 8, L.near[1] - 14 + Math.sin(a) * 8];
      p.far = [L.far[0] + 14 + Math.cos(a + 2) * 8, L.far[1] - 14 + Math.sin(a + 2) * 8];
      p.nearBend = -1;
      p.head[2] = -0.18 * q;
      p.signTilt = -0.4 * q;
      if (L.hasPole) p.pole = -1.1 * q;
      if (g === 0) p.hatDown = clamp(k * 4) * (1 - clamp((k - 0.8) * 5));
      else p.drop = g;
    } else if (act === 'stun') {
      stand();
      const s = Math.sin(t * 3 + sd);
      p.lean = s * 0.09;
      p.eyes = 'dizzy';
      p.mouth = 'yawn';
      p.head = [s * 2, 1, s * 0.16];
      p.round = gagOf(sd, 22) + 1;
      p.dy = 1;
      p.near = [L.near[0] - 4 + s * 3, L.near[1] + A - 2];
      p.far = [L.far[0] + 6 + s * 3, L.far[1] + A - 2];
      if (L.gripped) {
        p.near = [18, -8];
        p.far = [22, -10];
        p.signTilt = 0.25 + s * 0.1;
      }
    } else if (act === 'jump') {
      p.legs = [
        [14, -5, -0.5],
        [0, -9, 0.4],
      ];
      p.dy = -3;
      p.lean = 0.3 - k * 0.5;
      p.eyes = 'wide';
      p.mouth = 'o';
      p.near = [16, -30];
      p.far = [20, -34];
      p.pole = lerp(1.9, 0.8, k);
    } else if (act === 'fly') {
      p.legs = [
        [-2 + Math.sin(t * 6) * 3, 3, 0.7],
        [-14 - Math.sin(t * 6) * 3, 2, 0.9],
      ];
      p.lean = 0.2;
      p.dy = -2;
      p.near = [20, -28];
      p.far = [26, -32];
    } else if (act === 'fall') {
      const a = t * 15;
      p.legs = [
        [10, -6 + Math.sin(a) * 4, -0.5],
        [-10, -6 - Math.sin(a) * 4, 0.5],
      ];
      p.eyes = 'wide';
      p.mouth = 'o';
      p.lean = -0.1;
      p.near = [-18 + Math.cos(a) * 3, -44 + Math.sin(a) * 6];
      p.far = [24 + Math.cos(a) * 3, -46 - Math.sin(a) * 6];
      p.nearBend = -1;
    } else if (act === 'eat') {
      stand();
      const q = Math.sin((((t / Art.kit.BEAT) * 3 + rnd(sd, 13)) % 1) * Math.PI);
      p.lean = 0.1;
      p.eyes = 'happy';
      p.mouth = q > 0.7 ? 'yawn' : 'smile';
      p.bowl = 1;
      p.near = [lerp(16, L.neck[0] + 14, q), lerp(-10, L.neck[1] + 20, q)];
      p.far = [L.far[0] + 10, -10];
      p.head = [1, q * 1.5, 0.06];
    } else if (act === 'wait') {
      // in the queue for the vaccine: both feet on the ground, a hand up, "me, me!"
      stand();
      const s = Math.sin((t / Art.kit.BEAT) * TAU);
      p.eyes = 'happy';
      p.mouth = 'smile';
      p.head = [s, 0, s * 0.05];
      if (L.gripped) {
        p.near = [18, -14 + s * 2];
        p.far = [22, -18 + s * 2];
        p.signTilt = s * 0.06;
      } else {
        p.near = [L.near[0] + 8 + s * 4, L.near[1] - A * 0.8];
        p.far = [L.far[0] + 6, L.far[1] + A - 3];
        p.nearBend = 1;
      }
    } else if (act === 'charge') {
      p.legs = steps(w, L.stride + 7, L.lift + 8, 1);
      p.lean = 0.34;
      p.dy = -Math.abs(Math.cos(w * TAU)) * 6;
      p.eyes = 'angry';
      p.mouth = 'grit';
      p.near = [2 + sw * 16, -14];
      p.far = [6 - sw * 16, -14];
      p.head[2] = -0.16;
    } else if (act === 'cast') {
      stand();
      const q = k < 0.7 ? back(clamp(k / 0.5)) : 1 - out((k - 0.7) / 0.3);
      p.lean = -0.14 * q;
      p.eyes = 'angry';
      p.mouth = q > 0.5 ? 'yawn' : 'grit';
      p.near = [lerp(R[0], L.near[0] - 6, q), lerp(R[1], L.near[1] - A * 0.85, q)];
      p.far = [lerp(R[0] + 8, L.far[0] + 10, q), lerp(R[1], L.far[1] - A * 0.85, q)];
      p.nearBend = -1;
      p.cast = q;
    } else if (act === 'ko') {
      // sits down and nods off
      const q = back(clamp(k / 0.28)),
        z = clamp(k / 0.28),
        s = Math.sin(t * 3 + sd);
      p.sit = z;
      p.dy = lerp(0, H - L.legW * 0.42 - 2, q);
      p.dx = -6 * z;
      p.legs = [
        [lerp(L.hip, H + 9, z), lerp(0, -2, z), -0.9 * z],
        [lerp(-L.hip, H + 1, z), lerp(0, 2, z), -0.9 * z],
      ];
      p.lean = -0.1 * z + s * 0.04;
      p.eyes = z < 1 ? 'dizzy' : 'shut';
      p.mouth = z < 1 ? 'o' : 'yawn';
      if (z > 0.5) p.round = gagOf(sd, 23) + 1;
      p.snore = z === 1 && p.round === 1 ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
      p.near = [L.near[0] + 2, L.near[1] + A - 6 - (1 - z) * 20];
      p.far = [L.far[0] + 9, L.far[1] + A - 6 - (1 - z) * 20];
      p.head = [2 * z, 2 * z, 0.14 * z + s * 0.07];
      p.squash = k > 0.24 && k < 0.36 ? 0.08 : 0;
    } else if (act === 'cured') {
      stand();
      const h = k > 0.25 ? Math.abs(Math.sin(t * 6)) : 0;
      p.eyes = k < 0.25 ? 'wide' : 'happy';
      p.mouth = k < 0.25 ? 'o' : 'smile';
      p.lift = h * 9;
      p.near = [L.near[0] - A * 0.65, L.near[1] - A * 0.65 - h * 4];
      p.far = [L.far[0] + A * 0.7, L.far[1] - A * 0.62 - h * 4];
      p.nearBend = 1;
      p.farBend = -1;
      p.head[2] = Math.sin(t * 6) * 0.06;
      p.sparkle = 1;
    }
    if (L.pose) L.pose(p, o); // what only this look does with its hands and its body
    return p;
  }
  Art.zombiePose = pose;

  function bowl(ctx) {
    ctx.translate(2, -4);
    cel(ctx, 'M-11-3L11-3C10 6 5 8 0 8C-5 8-10 6-11-3Z', C.orange, 3, 2.4);
    oval(ctx, 0, -3, 11, 3, '#ffd9a0', 2);
  }
  function spoon(ctx) {
    ctx.rotate(-0.4);
    limb(ctx, [0, 3, 0, -9], 4, C.steel, 1.8);
    oval(ctx, 0, -12, 4, 5, C.steel, 1.8);
  }

  // a zombie on two legs, from its look; also draws what circles over it, the sparkles and the shadow
  function draw(ctx, L, o) {
    const p = pose(L, o),
      up = num(o.y, 0) * ART_CELL_H,
      s = L.s,
      hurt = num(o.hurt, 0);
    const fade = o.solid ? 1 : p.act === 'ko' ? 1 - clamp((p.k - 0.72) / 0.28) : p.act === 'cured' ? 1 - clamp((p.k - 0.85) / 0.15) : 1;
    const wide = (L.hip + L.legW * 0.7 + 8) * s * (1 + (p.sit || 0) * 0.35) * clamp(1 - up / 260, 0.45);
    if (!o.noShadow) shadow(ctx, wide, wide * 0.28, -5, 0, 0.2 * fade);
    if (p.bowl) {
      L.nearHand = spoon;
      L.farHand = bowl;
    }
    if (p.act === 'cured') {
      L.spots = false;
      L.cheek = null;
      L.nearHand = L.curedNear || null; // what a cured boss holds up
      L.farHand = L.curedFar || null;
    }
    if (p.act === 'ko') {
      const hold = L.farHand;
      L.farHand =
        hold &&
        ((g, q, a) => {
          g.translate(0, -16);
          hold(g, q, a);
        });
    }
    if (p.act === 'stumble' || p.act === 'bang') L.farHand = null; // both arms are busy
    if (o.flags) Art.zombieMarked(L, o.flags);
    const T = L.tall * s;
    layer(ctx, [-T, -T * 1.5 - up, T * 2.2, T * 1.65 + up], fade, hurt, (g) => {
      g.save();
      g.translate(0, -up - (p.lift || 0));
      g.scale(s * (1 + hurt * 0.07), s * (1 - hurt * 0.07));
      biped(g, L, p);
      g.restore();
      if (o.flags && !o.noStates) at(g, 0, -up, 0, 1, () => Art.zombieStates(g, o.flags, { t: p.t, tall: L.tall * s, wide }));
      const hx = (p.dx || 0) * s + (L.neck[0] + (p.head[0] || 0)) * s,
        hy = (-L.leg + (p.dy || 0) + L.neck[1]) * s - up;
      if (p.snore) snore(g, hx + 16 * s, hy + 2 * s, p.snore);
      if (p.round) dizzy(g, hx, hy - (27 + (L.crown || 0)) * s, p.t, 23 * s, p.round - 1);
      if (p.drop) {
        g.save();
        g.translate(24 * s + p.k * 26, -up - lerp(L.leg * s + 14, 6, p.k * p.k) - Math.sin(p.k * Math.PI) * 24);
        g.rotate(p.k * 5);
        dropped(g, p.drop, p.t);
        g.restore();
      }
      if (p.sparkle)
        for (let i = 0; i < 5; i++) {
          const a = ((p.t / Art.kit.BEAT) * 1 + i / 5) % 1;
          star(g, hx + Math.cos(i * 2.4) * 34, hy + 50 - a * 70, 5 * Math.sin(a * Math.PI) + 0.5, '#ff9ac0', 0, 0, 0.35, 4);
        }
    });
  }
  Art.zombieBiped = draw;

  Art.zombie = function (ctx, kind, o = {}) {
    figure(ctx, true, () => {
      if (Art.zombieDraw[kind]) Art.zombieDraw[kind](ctx, o);
      else draw(ctx, (ZOMBIE_LOOKS[kind] || ZOMBIE_LOOKS.unknown)(o), o);
    });
  };
})();
