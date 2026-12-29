'use strict';

// School Defence — the body every figure on two legs is made of (zombies, pupils, the hero, teachers): legs and arms with
// knees and elbows, a torso, a head put on it, and the steps. Art.body.biped(ctx, look, pose) draws it facing RIGHT.
// Used by art/zombies.js, art/people.js, art/posts.js.
//
// look: { leg: length, straight: 0.5–0.56 how little the knee bends, legW, hip: half the distance of the legs, pants, shoe,
//         torso: path (the hip is 0, 0), cloth,
//         arm: [upper, lower], armW, sleeve: colour, sleeveLen: 0 none, 1 to the elbow, 2 to the wrist, skin,
//         near: [x, y], far: [x, y] the shoulders, neck: [x, y] the middle of the head, hand: 'zombie' | 'round',
//         back / body / over / last (ctx, pose): drawn behind, on the torso, over the head, over everything;
//         head (ctx, pose); nearHand / farHand (ctx, pose, angle): what the hands hold (the origin is the hand) }
// pose: { dx, dy, lean, near: [x, y], far: [x, y] the hands from the hip, legs: [[x, y, turn], [x, y, turn]] the soles from
//         the feet, sit, head: [dx, dy, turn], squash, …anything the look's own functions read }

Art.body = (function () {
  const { TAU, LW, dk, ink, cel, limb, joint, oval, lerp } = Art.kit;

  const SHOE = 'M-6-8C-7.5-4-7.5-1.5-6 0L10 0C12.5-4 9-7 4-8.5Z';
  function shoe(ctx, x, y, turn, colour, s = 1, sole = '#fff4dc') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn || 0);
    if (s !== 1) ctx.scale(s, s);
    ink(ctx, SHOE, colour, 0);
    ctx.fillStyle = sole;
    ctx.fillRect(-6.5, -2.4, 17.5, 2.4);
    ink(ctx, SHOE, null, 2.6);
    ctx.restore();
  }

  // the hand of a zombie droops, that of a person is a small mitten
  const ZHAND = 'M-5-4C-1-7 6-6 8.5-2.5L9.5 4C9.5 7 6.5 7 6 4.5C6 8.5 2.5 8.5 2.2 5.5C1.5 8.5-1.8 8-1.8 5L-5.5 2Z';
  function hand(ctx, x, y, kind, skin, s = 1) {
    if (kind === 'zombie') {
      ctx.save();
      ctx.translate(x, y);
      if (s !== 1) ctx.scale(s, s);
      ink(ctx, ZHAND, skin, 2.4);
      ctx.restore();
    } else oval(ctx, x, y, 5 * s, 5 * s, skin, 2.4);
  }

  function arm(ctx, L, sh, h, bend, far) {
    const j = joint(sh[0], sh[1], h[0], h[1], L.arm[0], L.arm[1], bend);
    const sleeve = far ? dk(L.sleeve || L.cloth, 0.18) : L.sleeve || L.cloth,
      skin = far ? dk(L.skin, 0.14) : L.skin;
    const len = L.sleeveLen === undefined ? 2 : L.sleeveLen,
      w = L.armW;
    if (len < 2) limb(ctx, [sh[0], sh[1], j.x, j.y, j.hx, j.hy], w - 1.5, skin);
    if (len === 1) limb(ctx, [sh[0], sh[1], lerp(sh[0], j.x, 0.8), lerp(sh[1], j.y, 0.8)], w + 1.5, sleeve);
    if (len === 2) limb(ctx, [sh[0], sh[1], j.x, j.y, j.hx, j.hy], w, sleeve);
    return [j.hx, j.hy, Math.atan2(j.hy - j.y, j.hx - j.x), skin];
  }

  function biped(ctx, L, p) {
    const hy = -L.leg + (p.dy || 0),
      hx = p.dx || 0;
    const legs = p.legs || [
      [L.hip, 0, 0],
      [-L.hip, 0, 0],
    ];
    for (let i = 0; i < 2; i++) {
      const f = legs[i],
        far = i === 0;
      const x0 = hx + (far ? L.hip : -L.hip) * 0.9,
        ax = f[0],
        ay = f[1] - 5;
      const half = L.leg * (L.straight || 0.56),
        k = joint(x0, hy, ax, ay, half, half, -1);
      const c = far ? dk(L.pants, 0.2) : L.pants;
      if (L.bare) {
        limb(ctx, [x0, hy, k.x, k.y, ax, ay], L.legW - 1.5, far ? dk(L.skin, 0.14) : L.skin);
        limb(ctx, [x0, hy, lerp(x0, k.x, 0.6), lerp(hy, k.y, 0.6)], L.legW + 1.5, c);
      } else limb(ctx, [x0, hy, k.x, k.y, ax, ay], L.legW, c);
      shoe(ctx, f[0], f[1], f[2], far ? dk(L.shoe, 0.14) : L.shoe, L.shoeS || 1, L.sole);
      if (L.shoeTop) {
        ctx.save();
        ctx.translate(f[0], f[1]);
        ctx.rotate(f[2] || 0);
        ctx.scale(L.shoeS || 1, L.shoeS || 1);
        L.shoeTop(ctx, p);
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(hx, hy);
    if (p.lean) ctx.rotate(p.lean);
    if (p.squash) ctx.scale(1 + p.squash * 0.5, 1 - p.squash);
    if (L.back) L.back(ctx, p);
    const f = arm(ctx, L, L.far, p.far, p.farBend || 1, true);
    ctx.save();
    ctx.translate(f[0], f[1]);
    if (L.farHand) L.farHand(ctx, p, f[2]);
    ctx.restore();
    hand(ctx, f[0], f[1], L.hand, f[3], L.handS);
    cel(ctx, L.torso, L.cloth, L.shade || 4);
    if (L.body) L.body(ctx, p);
    ctx.save();
    const h = p.head || [0, 0, 0];
    ctx.translate(L.neck[0] + h[0], L.neck[1] + h[1]);
    if (h[2]) ctx.rotate(h[2]);
    if (L.headS) ctx.scale(L.headS, L.headS);
    L.head(ctx, p);
    ctx.restore();
    if (L.over) L.over(ctx, p);
    const n = arm(ctx, L, L.near, p.near, p.nearBend || 1, false);
    ctx.save();
    ctx.translate(n[0], n[1]);
    if (L.nearHand) L.nearHand(ctx, p, n[2]);
    ctx.restore();
    hand(ctx, n[0], n[1], L.hand, n[3], L.handS);
    if (L.last) L.last(ctx, p);
    ctx.restore();
  }

  // the two feet of a step: w 0–1, stride and lift; the second foot may drag (a shuffle)
  function steps(w, stride, lift, drag = 1, mid = 0) {
    const foot = (q, l) => {
      q -= Math.floor(q);
      if (q < 0.5) return [mid + lerp(stride, -stride, q * 2), 0, 0];
      const k = (q - 0.5) * 2;
      return [mid + lerp(-stride, stride, k), -Math.sin(k * Math.PI) * l, Math.sin(k * TAU) * 0.35 * Math.min(1, l / 6)];
    };
    return [foot(w, lift), foot(w + 0.5, lift * drag)];
  }

  return { biped, steps, shoe, hand };
})();
