'use strict';

// School Defence — the head of a zombie: sleepy eyes with bags, the hanging mouth with the tongue, the ears; and what
// goes round a dizzy head (stars, birds, alarm clocks), the snore bubble. Used by art/zombies.js and art/bosses.js.

Art.zface = (function () {
  const { TAU, INK, C, dk, ink, cel, line, oval, star, rnd, clamp, limb } = Art.kit;
  const HEAD = 'M-20-5C-20-18-10-23 2-23C15-23 22-15 22-4C22 4 21.5 9 18 14C13 20-5 20.5-12 16C-18 12-20 4-20-5Z';

  // one eye: a yellowish ball, a heavy lid (lid: 0 open – 1 shut) and a bag under it
  function eye(ctx, x, y, r, lid, look, skin, mood) {
    oval(ctx, x + 0.5, y + r * 0.62, r * 1.02, r * 0.82, C.zbag, 0);
    oval(ctx, x, y, r, r * 1.05, C.zeye, 0);
    if (mood === 'dizzy') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      for (let a = 0; a < 11; a += 0.5) {
        const q = (a / 11) * r * 0.82,
          b = a + look[0] * 6;
        ctx.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q);
      }
      ctx.stroke();
    } else
      oval(
        ctx,
        x + look[0] * r * 0.42,
        y + look[1] * r * 0.4 + (mood === 'wide' ? 0 : r * 0.24),
        mood === 'wide' ? 1.9 : 2.7,
        undefined,
        INK,
        0,
      );
    if (lid > 0.02) {
      const a = Math.asin(clamp(-1 + 2 * lid, -1, 1));
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 1.05, 0, Math.PI - a, TAU + a);
      ctx.closePath();
      ctx.fillStyle = dk(skin, 0.13);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    oval(ctx, x, y, r, r * 1.05, null, 2.2);
  }

  function mouth(ctx, kind, t) {
    if (kind === 'smile') {
      ink(ctx, 'M0 7C6 9 13 8.5 17 5.5C17 13 12 16 7 15.5C3 15 0 12 0 7Z', C.zmouth, 2.2);
      ink(ctx, 'M1.5 8.5C7 10 12 9.5 16 7.5L15.5 9.5C11 11.5 6 12 2 11Z', C.tooth, 0);
      return;
    }
    if (kind === 'o') {
      oval(ctx, 9, 11.5, 5, 5.8, C.zmouth, 2.2);
      oval(ctx, 9, 14.5, 3, 2.2, C.tongue, 0);
      return;
    }
    if (kind === 'yawn') {
      oval(ctx, 8, 9.5, 7, 8.5, C.zmouth, 2.2);
      oval(ctx, 8, 14.5, 4.6, 3, C.tongue, 0);
      ink(ctx, 'M3 3L6 2L6 5.5L3.5 6Z', C.tooth, 0);
      return;
    }
    if (kind === 'grit') {
      ink(ctx, 'M-1 8C6 6 13 6 18 8C19 12 17 14 9 14.5C2 14.5-2 13-1 8Z', C.tooth, 2.2);
      line(ctx, 'M-1 11L18 11M5 7L5 14M11.5 7L11.5 14', 1.5);
      return;
    }
    // asleep on its feet: the mouth hangs open, one tooth, the tongue out
    ink(ctx, 'M-2 8.5C4 6 14 6 18 7.5C18.5 14 14 17.5 8 17.5C2 17.5-2 14-2 8.5Z', C.zmouth, 2.2);
    ink(ctx, 'M1.5 7.7L6 6.9L5.5 11L2.5 11.3Z', C.tooth, 0);
    ctx.save();
    ctx.translate(11, 13);
    ctx.rotate(Math.sin(t * 3) * 0.11);
    ink(ctx, 'M-4.5-1C-4.5-3 4.5-3 4.5-1L4.5 7C4.5 12.5-4.5 12.5-4.5 7Z', C.tongue, 2.2);
    line(ctx, 'M0 0L0 6', 1.5, dk(C.tongue, 0.4));
    ctx.restore();
  }

  // the whole head round (0, 0): L.skin, L.headD, L.hairBack / hair / face / hat (ctx, p); p.eyes: sleepy wide dizzy shut
  // happy angry; p.hatDown: 0–1 the hat slides over the eyes
  function head(ctx, L, p) {
    const t = p.t || 0,
      sd = p.seed || 0,
      skin = L.skin;
    if (L.hairBack) L.hairBack(ctx, p);
    cel(ctx, L.headD || HEAD, skin, 3.5);
    oval(ctx, -15, 1, 5, 6.5, skin, 2.6, -0.15);
    oval(ctx, -14.5, 1.5, 2, 3.2, dk(skin, 0.3), 0);
    if (L.spots !== false) {
      oval(ctx, -9, -13, 2.6, 1.9, dk(skin, 0.16), 0);
      oval(ctx, -5, -16, 1.5, 1.2, dk(skin, 0.16), 0);
      oval(ctx, -8, 11, 2, 1.5, dk(skin, 0.16), 0);
    }
    if (L.cheek) L.cheek(ctx, p);
    const e = p.eyes || 'sleepy',
      big = rnd(sd, 9) > 0.5;
    const blink = e === 'sleepy' && ((t / Art.kit.BEAT) * 1 + rnd(sd, 8)) % 1 > 0.93;
    const lid = e === 'sleepy' ? 0.5 : e === 'wide' ? 0 : e === 'dizzy' ? 0.12 : e === 'angry' ? 0.36 : 1;
    const look = p.look || (e === 'dizzy' ? [-t, 0] : [0.7 + Math.sin(t * 3 + sd) * 0.3, 0.25]);
    if (e === 'happy') {
      oval(ctx, -4, 6, 4, 2.6, C.blush, 0);
      oval(ctx, 19, 5, 2.5, 2.3, C.blush, 0);
      line(ctx, 'M-6-3C-4-9 3-9 5-3M10-3C11.5-8 17-8 18.5-3', 3);
    } else if (e === 'shut') {
      oval(ctx, 0, 0, 8.5, 6, C.zbag, 0);
      oval(ctx, 14, 0, 6.5, 5.5, C.zbag, 0);
      oval(ctx, 0, -3.5, 8, 6.5, dk(skin, 0.08), 0);
      oval(ctx, 14, -3.5, 6.3, 6, dk(skin, 0.08), 0);
      line(ctx, 'M-7.5-2C-4 2.5 4 2.5 7.5-2M8.5-2C10.5 2 17 2 19.5-2', 2.6);
    } else {
      const wide = e === 'wide' ? 1.2 : 0;
      eye(ctx, 14.5, -4, (big ? 5.8 : 6.7) + wide, blink ? 1 : lid * (big ? 0.85 : 1.1), look, skin, e);
      eye(ctx, 0, -4, (big ? 8.8 : 7.7) + wide, blink ? 1 : lid * (big ? 1.08 : 0.92), look, skin, e);
    }
    if (L.nose !== false) ink(ctx, 'M8.5-1.5C12.5-2 14.5 1 13.5 3.5C12 6 8 5.5 7.5 3', skin, 2.2);
    mouth(ctx, p.mouth || 'slack', t + sd);
    if (L.brow !== false && e !== 'happy') {
      const c = L.browC || INK;
      if (e === 'angry') line(ctx, 'M-8-15L6-11M11-11L20-15', 3, c);
      else {
        ctx.save();
        ctx.translate(0, e === 'wide' ? -5 : 0);
        line(ctx, 'M-9-13C-5-16 1-16.5 5-15M11-15C14-16.5 18-15.5 20-13', 2.8, c);
        ctx.restore();
      }
    }
    if (L.hair) L.hair(ctx, p);
    if (L.face) L.face(ctx, p);
    if (L.hat) {
      ctx.save();
      if (p.hatDown) {
        ctx.translate(3 * p.hatDown, 13 * p.hatDown);
        ctx.rotate(0.12 * p.hatDown);
      }
      L.hat(ctx, p);
      ctx.restore();
    }
  }

  function bird(ctx, x, y, t, back) {
    ctx.save();
    ctx.translate(x, y);
    if (back) ctx.scale(-1, 1);
    ink(ctx, 'M-8 1C-7-6 4-8 7-3L11-2L7 1C5 6-4 6-8 1Z', '#7fc4ea', 1.9);
    oval(ctx, 4, -2.5, 1.1, undefined, INK, 0);
    ink(ctx, 'M7-3L12-1.5L7 0Z', C.orange, 1.5);
    ctx.translate(-1, -1);
    ctx.scale(1, Math.sin(t * 21));
    ink(ctx, 'M-4 0C-5-8 2-9 4 0Z', '#b7e2f7', 1.7);
    ctx.restore();
  }
  function clock(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 39) * 0.16);
    oval(ctx, -4.5, -6, 3, undefined, C.gold, 1.7);
    oval(ctx, 4.5, -6, 3, undefined, C.gold, 1.7);
    oval(ctx, 0, 0, 7, undefined, C.white, 2);
    line(ctx, 'M0-4L0 0L3 1', 1.6);
    line(ctx, 'M-4 6L-6 8M4 6L6 8', 1.9);
    ctx.restore();
  }
  // three things going round over a head at (x, y); what: 0 and 1 stars, 2 birds, 3 alarm clocks
  function dizzy(ctx, x, y, t, r = 22, what = 0) {
    const all = [];
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + (i * TAU) / 3;
      all.push([Math.sin(a), Math.cos(a)]);
    }
    all.sort((a, b) => a[0] - b[0]);
    for (const q of all) {
      const px = x + q[1] * r,
        py = y + q[0] * r * 0.3;
      if (what === 2) bird(ctx, px, py, t, q[0] > 0);
      else if (what === 3) clock(ctx, px, py, t);
      else star(ctx, px, py, 6 + q[0] * 1.5, C.gold, 2, t * 3);
    }
  }
  // the snore bubble at the nose, k 0–1
  function snore(ctx, x, y, k) {
    if (k <= 0.05) return;
    const r = 2 + 9 * k;
    oval(ctx, x + r * 0.8, y - r * 0.3, r, r, 'rgba(210,240,255,0.75)', 1.8);
    line(ctx, 'M0 0', 0);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + r * 1.1, y - r * 0.7, r * 0.22, 0, TAU);
    ctx.fill();
  }
  // what falls out of a pocket, turning in the air: 1 a toothbrush, 2 a sandwich, 3 an alarm clock
  function dropped(ctx, what, t) {
    if (what === 1) {
      limb(ctx, [-11, 3, 11, -3], 5, C.teal, 2);
      box3(ctx, 5, -10, 9, 6, '#ffffff');
    } else if (what === 2) {
      ink(ctx, 'M-11 5L0-9L11 5Z', '#f4cf8c', 2.2);
      ink(ctx, 'M-12 5L12 5L12 8L-12 8Z', C.green, 1.8);
      ink(ctx, 'M-11 8L11 8L11 12L-11 12Z', '#f4cf8c', 2.2);
    } else clock(ctx, 0, 0, t);
  }
  function box3(ctx, x, y, w, h, c) {
    ctx.save();
    ctx.rotate(-0.26);
    Art.kit.box(ctx, x, y, w, h, 1.5, c, 1.8);
    ctx.restore();
  }
  return { head, eye, mouth, dizzy, snore, dropped, bird, clock, HEAD };
})();
