'use strict';

// Dev Life — art/hero.js: the hero puppet, drawn in Canvas 2D in profile: a round head with hair, a face that shows
// the mood, a capsule body that follows the weight, two arms and two legs on a little skeleton, clothes by kind,
// glasses and a beard. A pose is a set of joint angles (a table below); a pose can be tweened into another
// (p.from + p.blend) and is gently animated by the time p.t (breathing, blinking, typing, the walk's steps, a
// sleeper's breath). Kids get a bigger head and shorter legs, grey comes into the hair from about 40. The same
// puppet draws Max and, until art/people.js exists, anyone else (PeopleArt params work as p). Used by
// render/scene.js (and later render/photo.js, the start screen). Owner: session 1 · track B (look frame); aging and
// clothes: session 4 · track D. Contract: spec/contracts.md › Drawing.
//
//   HeroArt.draw(ctx, x, y, scale, p)   scale = px per metre; (x, y) = the support point on the floor: the feet
//       when standing or walking, the floor under the seat when sitting (desk, sit, eat, play), the mattress under
//       the hips when lying or reading in bed (sleep, read). p = { pose, t (s), facing: 1 | -1, age, heightCm,
//       weightKg, look: { body: 'a'|'b', skin: 0..4, hair, hairColor: 0..5, eyes, beard }, glasses, clothes:
//       'hoodie'|'shirt'|'sweats'|'suit'|'pyjamas'|'sport'|'coat', mood: -1..1, from, blend: 0..1 (tween from the
//       pose `from`), colors: { top, top2, bottom, shoes } (optional), seed (a number: desyncs the blinks),
//       shadow: false (no floor shadow), tired: bool, hold: 'mug' (standing, or `sit` at a table) | 'guitar' (`sit`) }
//       sleep: facing 1 = the head to the right. Session 2 · track C added the places' poses write (notes on
//       paper, seated), talk (standing, gesturing), cook (stirring at a counter), board (chalk on a board). The hair styles: short long curly bun ponytail buzz bald.
//   HeroArt.params(S, pose) → p          from the state: age (Cal.age), height, weight, look, glasses, the clothes
//                                        by the activity, the place, the season and the year, the mood by the meters
//   HeroArt.bounds(x, y, scale, p) → { x, y, w, h }   a rough box in px (Scene.pick)
//   HeroArt.POSES                        the pose names
//
//
// Aging and clothes by era (session 4 · track D): the hair greys at the temples from about 36 and all over from
// about 42 (look.grey: 'early' six years sooner, 'late' seven years later, 'none'), and may thin (look.thin: true —
// the hairline recedes from about 33; 'crown' — the crown too, from about 40); the beard is a style (look.beard:
// true | 'full', 'stubble', 'goatee', 'moustache'); lines come into the face (the eyes' corners from about 36, the
// cheeks from 42, under the eyes from 45, the forehead from 47), the face fills a little with the weight and the
// years, the shoulders and the head come forward a little after 35. Clothes have two more kinds, 'tee' (short
// sleeves) and 'knit' (a sweater with a ribbed hem), and their colours follow the era when p.year is given and
// p.colors is not: a 2010s blue hoodie and a white shirt, 2016+ darker denim and a teal-grey hoodie, the 2020s'
// sage, oat and mustard with white sneakers, the 2030s' sand, off-white and a teal knit. HeroArt.params passes the
// year; HeroArt.clothesFor picks the kind by the activity, the place, the season, the year, the job and the age
// (a student keeps the hoodie; the pandemic's sweats; summer tees from 2018; a knit at home in the 2030s or past
// 40 in winter; the office's shirt until 2018, then a hoodie or a knit, a shirt for a lead; a suit at a wedding).
//   HeroArt.eraColors(kind, year) → { top, top2, bottom, shoes }   the era's colours of a kind (PeopleArt uses it)
//
// CONTRACT: § 13 says "a pose's feet stand at (x, y)"; for the seated and lying poses (x, y) is the support point
// named above (a chair's or a bed's spot is where the hero sits or lies, not where the feet end). The extra fields
// of p (from, blend, colors, seed, shadow, tired, hold, year) and HeroArt.bounds / clothesFor / measures / eraColors
// are additions, and so are the poses write, talk, cook and board (render/vignettes.js, the shared flat's kitchen),
// the clothes 'tee' and 'knit', and look.grey / look.thin / the beard's styles (S.hero.look has `beard` only: the
// start screen may offer the others).

const HeroArt = (() => {
  const PI = Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  // constants.js › scene timing (a top-level const is not a property of globalThis: read each by name)
  const BREATH_S = typeof HERO_BREATH_S === 'number' ? HERO_BREATH_S : 3.8;
  const BLINK_S = typeof HERO_BLINK_S === 'number' ? HERO_BLINK_S : 4.3;

  // ---------- the poses ----------
  // Angles in radians, absolute, measured from straight down; positive turns forward (towards the face).
  // hip: [x, y] of the hips from the support point, in leg lengths (y < 0 is up). torso: lean (+ forward).
  // head: nod (+ down). legs / arms: [[thigh, shin] / [upper, forearm]] for the far limb, then the near one.
  // seat: the body sits on something (no floor shadow); lie: drawn lying down.
  const POSE = {
    stand: { hip: [0, -1], torso: 0.02, head: 0.02, legs: [[0.03, 0], [-0.04, -0.02]], arms: [[0.06, 0.16], [-0.04, 0.1]] },
    walk:  { hip: [0, -0.985], torso: 0.07, head: 0.02, legs: [[0, 0], [0, 0]], arms: [[0, 0.2], [0, 0.2]], cycle: 'walk' },
    run:   { hip: [0, -0.95], torso: 0.26, head: -0.05, legs: [[0, 0], [0, 0]], arms: [[0, 1.3], [0, 1.3]], cycle: 'run' },
    sit:   { hip: [0, -0.53], torso: 0.02, head: 0.06, legs: [[1.5, 0.08], [1.42, 0.02]], arms: [[0.42, 1.25], [0.32, 1.15]], seat: true },
    desk:  { hip: [0, -0.53], torso: 0.2, head: 0.1, legs: [[1.48, 0.12], [1.38, -0.02]], arms: [[0.72, 1.55], [0.6, 1.5]], seat: true, typing: true },
    play:  { hip: [0, -0.53], torso: -0.04, head: 0.08, legs: [[1.5, 0.1], [1.42, 0.0]], arms: [[0.55, 1.75], [0.45, 1.7]], seat: true, gamepad: true },
    eat:   { hip: [0, -0.53], torso: 0.12, head: 0.04, legs: [[1.48, 0.1], [1.4, 0.02]], arms: [[0.62, 1.5], [0.3, 2.75]], seat: true, food: true },
    read:  { hip: [0.0, -0.06], torso: -0.3, head: 0.36, legs: [[PI / 2, PI / 2], [2.05, 0.95]], arms: [[0.95, 2.35], [0.85, 2.3]], seat: true, book: true },
    sleep: { hip: [0, -1], torso: 0, head: -0.05, legs: [[0.02, 0], [-0.02, 0]], arms: [[0.05, 0.1], [0.4, 0.25]], lie: true },
    cheer: { hip: [0, -1], torso: -0.04, head: -0.12, legs: [[0.06, 0], [-0.08, 0]], arms: [[2.7, 3.0], [2.55, 2.95]], cycle: 'cheer' },
    phone: { hip: [0, -1], torso: 0.04, head: 0.32, legs: [[0.03, 0], [-0.05, -0.02]], arms: [[0.05, 0.14], [0.35, 2.3]], phone: true },
    // session 2 · track C: the places' poses — notes on paper (a lecture, an exam), a talk (a lecturer, a friend),
    // stirring a pot (the shared kitchen), chalk on the board
    write: { hip: [0, -0.53], torso: 0.3, head: 0.3, legs: [[1.48, 0.12], [1.38, -0.02]], arms: [[0.82, 1.5], [0.7, 1.62]], seat: true, writing: true },
    talk:  { hip: [0, -1], torso: 0.02, head: -0.04, legs: [[0.04, 0], [-0.05, -0.02]], arms: [[0.1, 0.3], [0.75, 1.65]], talking: true },
    cook:  { hip: [0, -1], torso: 0.1, head: 0.36, legs: [[0.04, 0], [-0.04, -0.02]], arms: [[0.4, 1.05], [0.32, 0.92]], stir: true },
    board: { hip: [0, -1], torso: -0.02, head: -0.22, legs: [[0.04, 0], [-0.04, -0.02]], arms: [[0.1, 0.25], [2.3, 2.55]], chalk: true }
  };
  const POSES = Object.keys(POSE);

  // ---------- body measures (metres) ----------
  function measures(p) {
    const H = clamp((p.heightCm || 178) / 100, 0.5, 2.2);
    const age = p.age === undefined ? 25 : p.age;
    const grown = clamp(age / 17, 0, 1);
    const bmi = clamp((p.weightKg || 70) / (H * H), 12, 45);
    const wk = clamp(1 + (bmi - 22) * 0.045, 0.82, 1.55);              // the body's depth
    // the face fills a little with the years when the weight is up, and thins a little when it is low
    const years = clamp((age - 25) / 25, 0, 1) * (bmi > 23 ? 0.03 : bmi < 20.5 ? -0.015 : 0.01);
    const headR = 0.152 * Math.pow(H / 1.8, 0.5) * (1 + (bmi - 22) * 0.004 + years);
    const neck = 0.03 * H * (0.5 + 0.5 * grown);
    const L = H * lerp(0.38, 0.45, grown);                                 // hip to the sole
    const torso = Math.max(0.15, H - L - 2 * headR - neck);
    const b = p.look && p.look.body === 'b';
    return {
      H, L, torso, neck, headR, bmi, wk, b,
      thigh: L * 0.5, shin: L * 0.46, foot: 0.05 * H / 1.8 + 0.025,
      upper: 0.155 * H, fore: 0.145 * H,
      legW: 0.118 * H / 1.8 * Math.sqrt(wk) * (b ? 1.03 : 1),
      armW: 0.086 * H / 1.8 * Math.sqrt(wk) * (b ? 0.92 : 1),
      depth: 0.27 * H / 1.8 * wk * (b ? 0.95 : 1),
      belly: Math.max(0, bmi - 24.5) * 0.011 * H / 1.8
    };
  }

  // the pose's numbers at time t, with its animation, tweened from p.from
  function joints(name, t, seed, mood, tired) {
    const P = POSE[name] || POSE.stand;
    const j = { hip: P.hip.slice(), torso: P.torso, head: P.head, legs: P.legs.map((l) => l.slice()), arms: P.arms.map((a) => a.slice()), breath: 0 };
    const breathS = BREATH_S;
    j.breath = Math.sin((t + seed * 0.37) / breathS * 2 * PI);
    if (P.cycle === 'walk' || P.cycle === 'run') {
      const run = P.cycle === 'run';
      const f = (run ? 2.6 : 1.7) * 2 * PI * t;
      const amp = run ? 0.72 : 0.42;
      for (let i = 0; i < 2; i++) {
        const ph = f + (i ? PI : 0);
        const a = amp * Math.sin(ph);
        j.legs[i] = [a, a - (run ? 1.3 : 0.75) * Math.max(0, Math.cos(ph))];
        const u = -amp * 0.85 * Math.sin(ph);
        j.arms[i] = [u, u + (run ? 1.5 : 0.28)];
      }
      j.hip[1] += (run ? 0.05 : 0.025) * Math.abs(Math.cos(f));
    } else if (P.cycle === 'cheer') {
      const k = Math.max(0, Math.sin(t * 2 * PI * 1.4));
      j.hip[1] -= 0.06 * k;
      j.arms[0][1] += 0.2 * Math.sin(t * 9); j.arms[1][1] -= 0.2 * Math.sin(t * 9 + 1);
    } else {
      // calm idle: breathing lifts the chest and the arms a little; the head drifts
      j.torso += 0.012 * j.breath;
      j.head += 0.03 * Math.sin(t * 0.43 + seed);
      if (P.typing) {
        // typing in bursts, with a pause to think (the head tilts up)
        const burst = Math.sin(t * 0.55 + seed) > -0.35;
        if (burst) {
          j.arms[0][1] += 0.06 * Math.sin(t * 17 + seed);
          j.arms[1][1] += 0.06 * Math.sin(t * 15 + 2 + seed);
        } else {
          j.head -= 0.12; j.arms[1] = [0.5, 2.2];   // the hand to the chin
        }
      }
      if (P.gamepad) { j.arms[1][1] += 0.05 * Math.sin(t * 11); j.torso += 0.04 * Math.sin(t * 0.9); }
      if (P.book) { j.head += 0.02 * Math.sin(t * 0.3); }
      if (P.food) { j.arms[1][1] -= 0.5 * Math.max(0, Math.sin(t * 1.1 + seed)) ; }
      if (P.writing) {
        // writing in bursts; between them the pen stops and the hand goes to the chin
        if (Math.sin(t * 0.5 + seed * 1.3) > -0.45) {
          j.arms[1][1] += 0.07 * Math.sin(t * 9 + seed);
          j.arms[1][0] += 0.04 * Math.sin(t * 2.2 + seed);
        } else {
          j.head -= 0.2; j.arms[1] = [0.5, 2.25];
        }
      }
      if (P.talking) {
        j.arms[1][0] += 0.32 * Math.sin(t * 1.3 + seed);
        j.arms[1][1] += 0.3 * Math.sin(t * 2.1 + seed);
        j.arms[0][0] += 0.1 * Math.sin(t * 0.9 + seed);
        j.head += 0.06 * Math.sin(t * 1.7);
      }
      if (P.stir) { j.arms[1][0] += 0.07 * Math.cos(t * 4 + seed); j.arms[1][1] += 0.16 * Math.sin(t * 4 + seed); }
      if (P.chalk) { j.arms[1][0] += 0.1 * Math.sin(t * 1.1 + seed); j.arms[1][1] += 0.14 * Math.sin(t * 6.5 + seed); }
    }
    // a low mood hunches the shoulders and drops the head; tiredness too
    const down = Math.max(0, -mood) * 0.08 + (tired ? 0.06 : 0);
    if (!P.lie) { j.torso += down * 0.6; j.head += down; }
    return j;
  }
  function blendJ(a, b, k) {
    const m = (x, y) => lerp(x, y, k);
    return {
      hip: [m(a.hip[0], b.hip[0]), m(a.hip[1], b.hip[1])], torso: m(a.torso, b.torso), head: m(a.head, b.head),
      legs: a.legs.map((l, i) => [m(l[0], b.legs[i][0]), m(l[1], b.legs[i][1])]),
      arms: a.arms.map((l, i) => [m(l[0], b.arms[i][0]), m(l[1], b.arms[i][1])]),
      breath: b.breath
    };
  }

  // ---------- colours ----------
  // the clothes' colours by era (kind → [from year, colours] in order; a kind or a year not here keeps the palette's)
  const ERA = {
    hoodie: [[2016, { top: '#4f6f80', top2: '#3f5c6c', bottom: '#33405a' }], [2022, { top: '#7f9a84', top2: '#6b8670', bottom: '#4a4f5e', shoes: '#f3f0ea' }],
      [2030, { top: '#c9b49c', top2: '#b39d84', bottom: '#55606a', shoes: '#e9e6df' }]],
    shirt: [[2016, { top: '#dfe8ee', top2: '#7f98ae', bottom: '#3a4458' }], [2022, { top: '#e9e3d6', top2: '#a8977e', bottom: '#4a4f5e', shoes: '#f3f0ea' }],
      [2030, { top: '#d9e3e6', top2: '#8aa0a8', bottom: '#55606a', shoes: '#6e4a31' }]],
    tee: [[2010, { top: '#c9785a', top2: '#b5674f', bottom: '#3d4a63', shoes: '#e9e4da' }], [2016, { top: '#5f8a8a', top2: '#4f7a7a', bottom: '#33405a', shoes: '#e9e4da' }],
      [2022, { top: '#d8a45a', top2: '#c4904a', bottom: '#4a4f5e', shoes: '#f3f0ea' }], [2030, { top: '#e9e6df', top2: '#cfcac0', bottom: '#55606a', shoes: '#e9e6df' }]],
    knit: [[2010, { top: '#8a6a5a', top2: '#76584a', bottom: '#3d4a63', shoes: '#4a3a30' }], [2022, { top: '#9a7a6a', top2: '#86685a', bottom: '#4a4f5e', shoes: '#f3f0ea' }],
      [2030, { top: '#6f8a8c', top2: '#5d7678', bottom: '#55606a', shoes: '#e9e6df' }]],
    sweats: [[2022, { top: '#d6cfc2', top2: '#bfb7a9', bottom: '#8a8f98' }]],
    coat: [[2022, { top: '#5f6b5a', top2: '#c9a46a', bottom: '#4a4f5e' }], [2030, { top: '#3f4a5a', top2: '#d9b25a', bottom: '#55606a' }]]
  };
  const BASE_KIND = { tee: Palette.CLOTHES.hoodie, knit: Palette.CLOTHES.hoodie };
  function eraColors(kind, year) {
    const base = Palette.CLOTHES[kind] || BASE_KIND[kind] || Palette.CLOTHES.hoodie;
    const out = Object.assign({}, base);
    const list = ERA[kind];
    if (list && year) for (const [from, c] of list) if (year >= from) Object.assign(out, c);
    return out;
  }
  // grey hair: at the temples first, then all over (look.grey shifts it: 'early', 'late', 'none')
  function greyOf(look, age) {
    if (look.grey === 'none') return { all: 0, temples: 0 };
    const a = age + (look.grey === 'early' ? 6 : look.grey === 'late' ? -7 : 0);
    return { all: clamp((a - 42) / 18, 0, 0.85), temples: clamp((a - 36) / 10, 0, 0.9) };
  }
  // thinning hair (look.thin: true — the hairline recedes from 33; 'crown' — the crown too, from 40): 0..1 each
  function thinOf(look, age) {
    if (!look.thin) return { front: 0, crown: 0 };
    return { front: clamp((age - 33) / 17, 0, 1), crown: look.thin === 'crown' ? clamp((age - 40) / 12, 0, 1) : 0 };
  }
  function colours(p) {
    const look = p.look || {};
    const skin = Palette.SKIN[clamp(look.skin | 0, 0, 4)] || Palette.SKIN[2];
    const age = p.age === undefined ? 25 : p.age;
    const base = Palette.HAIR[clamp(look.hairColor | 0, 0, 5)];
    const grey = greyOf(look, age);
    const hair = Palette.mix(base, Palette.GREY_HAIR, grey.all);
    const temple = Palette.mix(base, Palette.GREY_HAIR, Math.max(grey.all, grey.temples));
    const kind = p.clothes;
    const c = Object.assign({}, p.year && !p.colors ? eraColors(kind, p.year) : (Palette.CLOTHES[kind] || BASE_KIND[kind] || Palette.CLOTHES.hoodie), p.colors || {});
    return { skin, hair, temple, c, age };
  }

  // ---------- drawing ----------
  const pt = (o, a, len) => [o[0] + Math.sin(a) * len, o[1] + Math.cos(a) * len];
  function limb(ctx, pts, w, col, rim) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = w + 0.014; ctx.stroke(); }
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  function circle(ctx, x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fillStyle = col; ctx.fill(); }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  // a leg: the trousers (or shorts), the shoe. far: drawn darker, behind the body
  function leg(ctx, M, hip, a, far, col, p) {
    const knee = pt(hip, a[0], M.thigh);
    const ankle = pt(knee, a[1], M.shin);
    const dark = (c) => (far ? Palette.shade(c, -0.18) : c);
    const bare = p.clothes === 'sport';
    const pyj = p.clothes === 'pyjamas';
    if (bare) {
      limb(ctx, [knee, ankle], M.legW * 0.72, dark(col.skin.base), dark(col.skin.shade));
      const mid = pt(hip, a[0], M.thigh * 0.72);
      limb(ctx, [hip, mid], M.legW * 1.12, dark(col.c.bottom), null);
      limb(ctx, [mid, knee], M.legW * 0.76, dark(col.skin.base), null);
    } else {
      limb(ctx, [hip, knee, ankle], M.legW, dark(col.c.bottom), Palette.shade(dark(col.c.bottom), -0.2));
    }
    // the foot: forward along the ground (or along the shin's normal when the leg is up)
    const fa = a[1] + PI / 2 - (Math.abs(a[1]) > 0.6 ? a[1] * 0.6 : a[1]);
    const toe = pt(ankle, fa, M.foot * 1.35);
    const heel = pt(ankle, fa + PI, M.foot * 0.25);
    limb(ctx, [heel, toe], M.legW * 0.62, dark(pyj ? col.skin.base : col.c.shoes), pyj ? null : Palette.shade(dark(col.c.shoes), -0.25));
    return { knee, ankle };
  }
  // an arm: the sleeve (short for a tee), the hand; returns the hand
  function arm(ctx, M, sh, a, far, col, p) {
    const elbow = pt(sh, a[0], M.upper);
    const hand = pt(elbow, a[1], M.fore);
    const dark = (c) => (far ? Palette.shade(c, -0.18) : c);
    const short = p.clothes === 'sport' || p.clothes === 'sweats' || p.clothes === 'tee';
    if (short) {
      const mid = pt(sh, a[0], M.upper * 0.55);
      limb(ctx, [mid, elbow, hand], M.armW * 0.78, dark(col.skin.base), dark(col.skin.shade));
      limb(ctx, [sh, mid], M.armW * 1.08, dark(col.c.top), Palette.shade(dark(col.c.top), -0.15));
    } else {
      limb(ctx, [sh, elbow, hand], M.armW, dark(col.c.top), Palette.shade(dark(col.c.top), -0.18));
    }
    circle(ctx, hand[0], hand[1], M.armW * 0.55, dark(col.skin.base));
    return { elbow, hand };
  }

  // the torso: a capsule from the hips to the shoulders, with the belly and the clothes' details
  function torso(ctx, M, hip, ang, breath, col, p) {
    const len = M.torso * (1 + 0.006 * breath);
    const d = M.depth * (1 + 0.012 * breath);
    ctx.save();
    ctx.translate(hip[0], hip[1]);
    ctx.rotate(ang);
    const top = -len - M.armW * 0.25;
    const coat = p.clothes === 'coat';
    const bottom = coat ? M.thigh * 0.85 : M.legW * 0.25;
    ctx.beginPath();
    // back edge, shoulders, chest, belly
    const back = -d * 0.5, front = d * 0.5;
    ctx.moveTo(back, bottom);
    ctx.lineTo(back - 0.005, top + d * 0.4);
    ctx.quadraticCurveTo(back, top, back + d * 0.45, top);
    ctx.quadraticCurveTo(front + 0.01, top + 0.01, front, top + d * 0.5);
    if (M.b) ctx.quadraticCurveTo(front + 0.035, top + len * 0.3, front, top + len * 0.45);
    const belly = M.belly;
    ctx.quadraticCurveTo(front + belly * 1.6, -len * 0.25, front - 0.01 + belly * 0.3, bottom);
    ctx.closePath();
    ctx.fillStyle = col.c.top;
    ctx.fill();
    ctx.strokeStyle = Palette.shade(col.c.top, -0.18);
    ctx.lineWidth = 0.012;
    ctx.stroke();
    // soft shading on the back
    ctx.save();
    ctx.clip();
    ctx.fillStyle = Palette.rgba(Palette.shade(col.c.top, -0.4), 0.18);
    ctx.fillRect(back - 0.02, top, d * 0.28, len + bottom + 0.1);
    // the clothes' details
    const kind = p.clothes;
    ctx.strokeStyle = col.c.top2;
    ctx.fillStyle = col.c.top2;
    ctx.lineWidth = 0.012;
    if (kind === 'hoodie') {
      // the pocket and the drawstrings
      ctx.beginPath(); ctx.moveTo(front - 0.005, -len * 0.32); ctx.lineTo(front - d * 0.45, -len * 0.3); ctx.lineTo(front - d * 0.45, -len * 0.06); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(front - 0.02, top + 0.05); ctx.lineTo(front - 0.015, top + 0.15); ctx.stroke();
    } else if (kind === 'shirt') {
      for (let i = 1; i < 5; i++) circle(ctx, front - 0.018, top + len * i / 5, 0.007, col.c.top2);
    } else if (kind === 'suit') {
      ctx.fillStyle = Palette.CLOTHES.shirt.top;
      ctx.beginPath(); ctx.moveTo(front, top + 0.02); ctx.lineTo(front - d * 0.35, top + 0.02); ctx.lineTo(front - 0.005, top + len * 0.45); ctx.fill();
      ctx.strokeStyle = col.c.top2; ctx.lineWidth = 0.02;
      ctx.beginPath(); ctx.moveTo(front - 0.012, top + 0.04); ctx.lineTo(front - 0.008, top + len * 0.42); ctx.stroke();
    } else if (kind === 'pyjamas') {
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(back - 0.05, top + i * len / 5.5 + 0.03); ctx.lineTo(front + 0.08, top + i * len / 5.5 + 0.06); ctx.stroke(); }
    } else if (kind === 'sport') {
      ctx.fillRect(back, top + len * 0.32, d * 1.2, 0.025);
    } else if (kind === 'coat') {
      ctx.strokeStyle = Palette.shade(col.c.top, -0.25);
      ctx.beginPath(); ctx.moveTo(front - 0.02, top + 0.05); ctx.lineTo(front - 0.02, bottom); ctx.stroke();
      ctx.fillStyle = Palette.shade(col.c.top, -0.25);
      ctx.fillRect(back, -0.02, d, 0.04);
    } else if (kind === 'knit') {
      // the ribbed hem and cuff band, a few rib lines
      ctx.fillStyle = col.c.top2;
      ctx.fillRect(back - 0.02, bottom - 0.06, d + 0.1, 0.06);
      ctx.strokeStyle = Palette.rgba(Palette.shade(col.c.top, -0.3), 0.35); ctx.lineWidth = 0.006;
      for (let i = 0; i < 6; i++) { const x = back + d * (0.15 + i * 0.15); ctx.beginPath(); ctx.moveTo(x, bottom - 0.055); ctx.lineTo(x, bottom); ctx.stroke(); }
    } else if (kind === 'tee') {
      ctx.fillStyle = Palette.rgba(Palette.shade(col.c.top, -0.3), 0.25);
      ctx.fillRect(back - 0.02, bottom - 0.025, d + 0.1, 0.012);
    }
    ctx.restore();
    // the hood lies on the back of the shoulders; a scarf with the coat
    if (kind === 'hoodie') {
      ctx.beginPath();
      ctx.ellipse(back + d * 0.25, top + 0.025, d * 0.42, 0.06, -0.2, 0, 2 * PI);
      ctx.fillStyle = Palette.shade(col.c.top, -0.08);
      ctx.fill();
      ctx.strokeStyle = Palette.shade(col.c.top, -0.22);
      ctx.stroke();
    } else if (kind === 'coat') {
      rrect(ctx, back + 0.005, top - 0.035, d * 0.95, 0.075, 0.03);
      ctx.fillStyle = col.c.top2; ctx.fill();
      rrect(ctx, front - 0.05, top + 0.01, 0.035, 0.2, 0.015); ctx.fill();
    } else if (kind === 'shirt' || kind === 'suit') {
      ctx.beginPath(); ctx.moveTo(front - 0.01, top - 0.02); ctx.lineTo(front - d * 0.35, top + 0.005); ctx.lineTo(front - 0.02, top + 0.05); ctx.closePath();
      ctx.fillStyle = kind === 'suit' ? Palette.CLOTHES.shirt.top : col.c.top2; ctx.fill();
    } else if (kind === 'knit' || kind === 'tee') {
      // a round neckline
      ctx.beginPath(); ctx.ellipse(front - d * 0.22, top + 0.012, d * 0.26, 0.022, -0.15, 0, 2 * PI);
      ctx.fillStyle = kind === 'knit' ? col.c.top2 : Palette.shade(col.c.top, -0.12); ctx.fill();
    }
    ctx.restore();
    return [hip[0] + Math.sin(ang) * len, hip[1] - Math.cos(ang) * len];   // the shoulders
  }

  // the head: face, ear, nose, eyes, mouth by the mood, hair, beard, glasses. (0, 0) = the head's centre, looking +x
  function head(ctx, M, col, p, t, seed, closed) {
    const R = M.headR;
    const look = p.look || {};
    const style = look.hair || 'short';
    const hair = col.hair;
    // long hair and a ponytail fall behind the head first
    if (style === 'long') {
      rrect(ctx, -R * 1.02, -R * 0.55, R * 1.25, R * 2.05, R * 0.45);
      ctx.fillStyle = Palette.shade(hair, -0.08); ctx.fill();
    } else if (style === 'ponytail') {
      ctx.beginPath(); ctx.ellipse(-R * 1.08, R * 0.25, R * 0.28, R * 0.62, 0.25, 0, 2 * PI);
      ctx.fillStyle = Palette.shade(hair, -0.08); ctx.fill();
    }
    // the neck and the face
    circle(ctx, 0, 0, R, col.skin.base);
    ctx.beginPath(); ctx.arc(0, 0, R, 0.5 * PI, 1.3 * PI); ctx.lineTo(-R * 0.2, -R * 0.2); ctx.closePath();
    ctx.fillStyle = Palette.rgba(col.skin.shade, 0.35); ctx.fill();
    // the nose
    circle(ctx, R * 0.97, R * 0.12, R * 0.15, col.skin.base);
    // the cheek
    circle(ctx, R * 0.5, R * 0.36, R * 0.16, Palette.rgba(col.skin.blush, 0.45));
    // the ear
    ctx.beginPath(); ctx.ellipse(-R * 0.08, R * 0.08, R * 0.13, R * 0.19, 0, 0, 2 * PI);
    ctx.fillStyle = col.skin.shade; ctx.fill();
    // the eye: a dot, a line when closed (a blink, asleep)
    const blinkEvery = BLINK_S;
    const blink = closed || ((t + seed * 1.7) % blinkEvery) < 0.13;
    const ex = R * 0.5, ey = -R * 0.04;
    ctx.strokeStyle = '#2a2224';
    ctx.lineCap = 'round';
    if (blink) {
      ctx.lineWidth = R * 0.07;
      ctx.beginPath(); ctx.moveTo(ex - R * 0.1, ey + R * 0.02); ctx.quadraticCurveTo(ex, ey + R * 0.08, ex + R * 0.1, ey + R * 0.02); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(ex, ey, R * 0.07, R * 0.1, 0, 0, 2 * PI); ctx.fillStyle = '#2a2224'; ctx.fill();
      circle(ctx, ex + R * 0.025, ey - R * 0.035, R * 0.025, '#ffffff');
    }
    // the years in the face: the eyes' corners, the cheeks' folds, under the eyes, the forehead (under the hair)
    const age = col.age;
    if (age >= 36) {
      ctx.strokeStyle = Palette.rgba(Palette.shade(col.skin.shade, -0.3), 0.5); ctx.lineWidth = R * 0.032;
      const k = clamp((age - 36) / 12, 0, 1);
      for (let i = -1; i <= 1; i += 2) { ctx.beginPath(); ctx.moveTo(ex - R * 0.17, ey + i * R * 0.03); ctx.lineTo(ex - R * (0.21 + 0.07 * k), ey + i * R * (0.05 + 0.03 * k)); ctx.stroke(); }
      if (age >= 42) { ctx.beginPath(); ctx.moveTo(R * 0.85, R * 0.24); ctx.quadraticCurveTo(R * 0.68, R * 0.3, R * 0.6, R * 0.5); ctx.stroke(); }
      if (age >= 45) { ctx.beginPath(); ctx.arc(ex - R * 0.01, ey + R * 0.06, R * 0.1, 0.2 * PI, 0.8 * PI); ctx.stroke(); }
      if (age >= 47) { ctx.beginPath(); ctx.moveTo(R * 0.42, -R * 0.5); ctx.quadraticCurveTo(R * 0.6, -R * 0.54, R * 0.78, -R * 0.48); ctx.stroke(); }
    }
    // the brow follows the mood a little
    const mood = clamp(p.mood || 0, -1, 1);
    ctx.strokeStyle = Palette.shade(hair, -0.1);
    ctx.lineWidth = R * 0.07;
    ctx.beginPath(); ctx.moveTo(ex - R * 0.14, ey - R * 0.2 - mood * R * 0.03); ctx.lineTo(ex + R * 0.12, ey - R * 0.22 + mood * R * 0.02); ctx.stroke();
    // the mouth: a smile, a line, a small frown
    ctx.strokeStyle = '#7a3f3a';
    ctx.lineWidth = R * 0.065;
    ctx.beginPath();
    const mx = R * 0.68, my = R * 0.47;
    ctx.moveTo(mx - R * 0.15, my - mood * R * 0.06);
    ctx.quadraticCurveTo(mx - R * 0.02, my + mood * R * 0.12, mx + R * 0.1, my - mood * R * 0.04);
    ctx.stroke();
    // a beard: full (true), stubble, a goatee, a moustache
    const beard = look.beard === true ? 'full' : look.beard;
    if (beard === 'full' || beard === 'stubble') {
      ctx.beginPath();
      ctx.moveTo(-R * 0.05, R * 0.25);
      ctx.quadraticCurveTo(R * 0.05, R * 1.05, R * 0.6, R * 0.98);
      ctx.quadraticCurveTo(R * 0.95, R * 0.92, R * 0.92, R * 0.6);
      ctx.quadraticCurveTo(R * 0.7, R * 0.72, R * 0.62, R * 0.58);
      ctx.quadraticCurveTo(R * 0.35, R * 0.6, R * 0.2, R * 0.3);
      ctx.closePath();
      ctx.fillStyle = beard === 'stubble' ? Palette.rgba(hair, 0.3) : hair; ctx.fill();
    } else if (beard === 'goatee') {
      ctx.beginPath(); ctx.ellipse(R * 0.66, R * 0.8, R * 0.17, R * 0.16, 0.2, 0, 2 * PI); ctx.fillStyle = hair; ctx.fill();
    }
    if (beard === 'full' || beard === 'goatee' || beard === 'moustache') {
      ctx.beginPath(); ctx.moveTo(R * 0.54, R * 0.4); ctx.quadraticCurveTo(R * 0.72, R * 0.3, R * 0.9, R * 0.35);
      ctx.lineTo(R * 0.88, R * 0.42); ctx.quadraticCurveTo(R * 0.7, R * 0.38, R * 0.56, R * 0.46); ctx.closePath();
      ctx.fillStyle = hair; ctx.fill();
    }
    // the hair on top (a thinning hairline and crown are left out of it: the scalp shows)
    ctx.fillStyle = hair;
    if (style !== 'bald') {
      const thin = thinOf(look, age);
      ctx.save();
      if (thin.front > 0.04) {
        ctx.beginPath(); ctx.rect(-R * 3, -R * 3, R * 6, R * 6);
        ctx.ellipse(R * 0.78, -R * 0.82, R * (0.3 + 0.36 * thin.front), R * (0.22 + 0.36 * thin.front), -0.6, 0, 2 * PI);
        ctx.clip('evenodd');
      }
      if (thin.crown > 0.04) {
        ctx.beginPath(); ctx.rect(-R * 3, -R * 3, R * 6, R * 6);
        ctx.ellipse(-R * 0.1, -R * 1.02, R * 0.55 * thin.crown, R * 0.32 * thin.crown, 0.15, 0, 2 * PI);
        ctx.clip('evenodd');
      }
      ctx.beginPath();
      const front = style === 'buzz' ? -0.95 : -1.05;
      ctx.arc(0, 0, R * (style === 'buzz' ? 1.02 : 1.08), PI * 0.95, PI * 2 + front * 0.62 + 0.15);
      // the fringe
      if (style === 'buzz') ctx.lineTo(R * 0.55, -R * 0.62);
      else { ctx.quadraticCurveTo(R * 0.85, -R * 0.35, R * 0.45, -R * 0.42); ctx.quadraticCurveTo(R * 0.15, -R * 0.4, -R * 0.05, -R * 0.2); }
      ctx.lineTo(-R * 0.25, R * 0.1);
      ctx.quadraticCurveTo(-R * 0.7, R * 0.3, -R * 0.98, R * 0.18);
      ctx.closePath();
      if (style === 'buzz') ctx.globalAlpha = 0.75;
      ctx.fill();
      // grey comes in at the temples first (over the sideburn, inside the hair's shape)
      if (col.temple !== hair) {
        ctx.save(); ctx.clip();
        ctx.beginPath(); ctx.ellipse(-R * 0.2, -R * 0.12, R * 0.3, R * 0.24, -0.5, 0, 2 * PI);
        ctx.fillStyle = Palette.rgba(col.temple, 0.85); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (style === 'curly') {
        for (let i = 0; i < 7; i++) {
          const a = PI * 0.9 + i * 0.27;
          circle(ctx, Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, R * 0.25, hair);
        }
      } else if (style === 'bun') {
        circle(ctx, -R * 0.62, -R * 0.82, R * 0.34, hair);
      } else if (style === 'long') {
        ctx.beginPath(); ctx.moveTo(-R * 0.95, R * 0.1); ctx.quadraticCurveTo(-R * 0.6, R * 1.2, -R * 0.15, R * 1.35);
        ctx.lineTo(-R * 0.3, R * 0.3); ctx.closePath(); ctx.fill();
      }
      // a soft highlight
      ctx.strokeStyle = Palette.rgba('#ffffff', 0.18);
      ctx.lineWidth = R * 0.09;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.9, PI * 1.25, PI * 1.55); ctx.stroke();
      ctx.restore();
      // the bare scalp's shine
      if (thin.front > 0.5 || thin.crown > 0.5) {
        ctx.strokeStyle = Palette.rgba('#ffffff', 0.22); ctx.lineWidth = R * 0.07;
        ctx.beginPath(); ctx.arc(0, 0, R * 0.86, PI * (thin.crown > 0.5 ? 1.4 : 1.62), PI * 1.74); ctx.stroke();
      }
    }
    // glasses: a round lens over the eye and the arm to the ear
    if (p.glasses) {
      ctx.strokeStyle = '#2d2a2e';
      ctx.lineWidth = R * 0.06;
      ctx.beginPath(); ctx.ellipse(ex + R * 0.06, ey + R * 0.02, R * 0.21, R * 0.18, 0, 0, 2 * PI); ctx.stroke();
      ctx.fillStyle = Palette.rgba('#cfe6ff', 0.18); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ex - R * 0.15, ey); ctx.lineTo(-R * 0.05, ey + R * 0.03); ctx.stroke();
    }
  }

  function shadow(ctx, M, w) {
    ctx.beginPath();
    ctx.ellipse(0.02, 0, w, 0.035, 0, 0, 2 * PI);
    ctx.fillStyle = 'rgba(30, 24, 30, 0.18)';
    ctx.fill();
  }

  // the whole puppet in its own frame: the support point at (0, 0), +x is forward, metres
  function body(ctx, M, j, col, p, t, seed, info) {
    const hip = [j.hip[0] * M.L, j.hip[1] * M.L];
    const lie = info.lie;
    // the far limbs first, then the torso, the near leg, the head, the near arm
    const shAt = (ang) => [hip[0] + Math.sin(ang) * M.torso, hip[1] - Math.cos(ang) * M.torso];
    const sh0 = shAt(j.torso);
    const shoulder = [sh0[0] - M.depth * 0.08, sh0[1] + M.armW * 0.4];
    if (!info.blanket) arm(ctx, M, shoulder, j.arms[0], true, col, p);
    leg(ctx, M, hip, j.legs[0], true, col, p);
    torso(ctx, M, hip, j.torso, j.breath, col, p);
    leg(ctx, M, hip, j.legs[1], false, col, p);
    // the neck and the head
    const dir = [Math.sin(j.torso), -Math.cos(j.torso)];
    const neckTop = [sh0[0] + dir[0] * M.neck, sh0[1] + dir[1] * M.neck];
    limb(ctx, [[sh0[0] + dir[0] * -0.02, sh0[1] - dir[1] * 0.02], neckTop], M.headR * 0.62, col.skin.shade, null);
    const ha = j.torso + j.head * 0.6;
    const hc = [neckTop[0] + Math.sin(ha) * M.headR * 0.82 + M.headR * (lie ? 0.35 : 0.08), neckTop[1] - Math.cos(ha) * M.headR * 0.82];
    ctx.save();
    ctx.translate(hc[0], hc[1]);
    ctx.rotate(j.head);
    head(ctx, M, col, p, t, seed, lie);
    ctx.restore();
    if (info.blanket) info.blanket(hip, sh0);
    if (p.hold === 'guitar') guitar(ctx, M, hip, j, col, t);
    const near = arm(ctx, M, shoulder, j.arms[1], false, col, p);
    // what the hands hold
    const hand = near.hand;
    const P = POSE[p.pose] || {};
    if (P.book) {
      ctx.save();
      ctx.translate(hand[0] + 0.02, hand[1] - 0.05);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#b8574a'; rrect(ctx, -0.02, -0.09, 0.05, 0.18, 0.01); ctx.fill();
      ctx.fillStyle = '#f4eee2'; rrect(ctx, -0.005, -0.085, 0.04, 0.17, 0.008); ctx.fill();
      ctx.restore();
    } else if (P.phone) {
      ctx.save();
      ctx.translate(hand[0] + 0.01, hand[1] - 0.03);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#26282e'; rrect(ctx, -0.012, -0.06, 0.03, 0.11, 0.006); ctx.fill();
      ctx.fillStyle = '#9fd0ff'; ctx.fillRect(-0.007, -0.052, 0.02, 0.09);
      ctx.restore();
    } else if (P.gamepad) {
      ctx.fillStyle = '#3a3d46'; rrect(ctx, hand[0] - 0.05, hand[1] - 0.03, 0.11, 0.05, 0.02); ctx.fill();
    } else if (p.hold === 'mug') {
      ctx.fillStyle = '#f2c28a'; rrect(ctx, hand[0] - 0.01, hand[1] - 0.075, 0.065, 0.08, 0.012); ctx.fill();
      ctx.strokeStyle = '#f2c28a'; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.arc(hand[0] + 0.06, hand[1] - 0.035, 0.018, -PI / 2, PI / 2); ctx.stroke();
      // a curl of steam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 0.008;
      ctx.beginPath(); ctx.moveTo(hand[0] + 0.02, hand[1] - 0.09);
      ctx.quadraticCurveTo(hand[0] + 0.05 + 0.02 * Math.sin(t * 2), hand[1] - 0.13, hand[0] + 0.02, hand[1] - 0.17); ctx.stroke();
    } else if (P.food) {
      ctx.fillStyle = '#e8c48a'; rrect(ctx, hand[0] - 0.02, hand[1] - 0.045, 0.06, 0.05, 0.015); ctx.fill();
    } else if (P.writing || P.chalk) {
      // a pen (a stick of chalk at the board)
      ctx.strokeStyle = P.chalk ? '#f4f1e8' : '#2c3a5a'; ctx.lineWidth = P.chalk ? 0.018 : 0.012; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hand[0] - 0.01, hand[1] - 0.04); ctx.lineTo(hand[0] + 0.035, hand[1] + 0.03); ctx.stroke();
    } else if (P.stir) {
      ctx.strokeStyle = '#b48555'; ctx.lineWidth = 0.016; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(hand[0] + 0.08, hand[1] + 0.14); ctx.stroke();
    }
  }
  // a guitar across the lap (Max's evenings): the body on the thighs, the neck forward and up, strummed
  function guitar(ctx, M, hip, j, col, t) {
    ctx.save();
    ctx.translate(hip[0] + M.thigh * 0.55, hip[1] - 0.05);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath(); ctx.ellipse(0, 0, 0.17, 0.12, 0, 0, 2 * PI); ctx.ellipse(0.16, 0, 0.12, 0.1, 0, 0, 2 * PI); ctx.fill();
    ctx.fillStyle = '#3b2a20'; ctx.beginPath(); ctx.arc(0.08, 0, 0.035, 0, 2 * PI); ctx.fill();
    ctx.fillStyle = '#6e4a31'; ctx.fillRect(0.22, -0.018, 0.42, 0.036);
    ctx.fillRect(0.62, -0.03, 0.08, 0.06);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.lineWidth = 0.004;
    ctx.beginPath(); ctx.moveTo(-0.08, -0.008 + 0.002 * Math.sin(t * 40)); ctx.lineTo(0.66, -0.008); ctx.moveTo(-0.08, 0.008); ctx.lineTo(0.66, 0.008); ctx.stroke();
    ctx.restore();
    void col; void j;
  }

  // ---------- the API ----------
  function draw(ctx, x, y, scale, p) {
    if (!p || !(scale > 0)) return;
    const t = p.t || 0;
    const seed = p.seed === undefined ? 0 : p.seed;
    const name = POSE[p.pose] ? p.pose : 'stand';
    const M = measures(p);
    const col = colours(p);
    let j = joints(name, t, seed, p.mood || 0, p.tired);
    if (p.from && POSE[p.from] && p.from !== name && p.blend !== undefined && p.blend < 1) {
      j = blendJ(joints(p.from, t, seed, p.mood || 0, p.tired), j, clamp(p.blend, 0, 1));
    }
    // the years bring the shoulders and the head a little forward
    const yrs = clamp(((p.age === undefined ? 25 : p.age) - 35) / 20, 0, 1);
    if (yrs > 0 && !POSE[name].lie) { j.torso += 0.035 * yrs; j.head += 0.05 * yrs; }
    // a mug held before the chest, sipped now and then
    if (p.hold === 'mug' && !POSE[name].seat && !POSE[name].lie && !POSE[name].cycle) j.arms[1] = [0.3, 2.15 + 0.25 * Math.max(0, Math.sin(t * 0.5 + seed) - 0.7)];
    // … or on a café's table, lifted to the mouth now and then (seated)
    else if (p.hold === 'mug' && name === 'sit') j.arms[1] = Math.sin(t * 0.45 + seed) > 0.55 ? [0.25, 2.7] : [0.62, 1.5];
    // a guitar: the far hand on the neck, the near one strumming
    if (p.hold === 'guitar' && name === 'sit') { j.arms[0] = [1.15, 1.95]; j.arms[1] = [0.42, 1.05 + 0.22 * Math.sin(t * 6 + seed)]; j.head = 0.3; }
    const facing = p.facing === -1 ? -1 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (name === 'sleep') {
      // lying on the back: the standing puppet turned a quarter, the face up, the head towards `facing`
      ctx.scale(facing, 1);
      ctx.translate(0, -M.depth * 0.5 - 0.01);
      ctx.rotate(PI / 2);
      ctx.scale(-1, 1);
      ctx.translate(0, M.L);
      const breathe = 0.012 * j.breath;
      const blanket = (hip, sh) => {
        // the blanket from the feet to the chest, rising with the breath
        // (the body's back lies at x = -depth / 2, its front, which faces up, at +depth / 2)
        const top = sh[1] + M.headR * 0.5;
        const back = -M.depth * 0.5 - 0.01, front = M.depth * 0.5 + 0.05 + M.belly * 0.6;
        ctx.beginPath();
        ctx.moveTo(back, top);
        ctx.lineTo(back, 0.08);
        ctx.quadraticCurveTo(front + 0.03, 0.1, front + 0.02, -0.06);
        ctx.quadraticCurveTo(front - 0.01, -M.L * 0.45, front + breathe, hip[1] - M.torso * 0.2);
        ctx.quadraticCurveTo(front + 0.02 + breathe * 2, top + M.torso * 0.3, front + breathe, top);
        ctx.closePath();
        const bc = (p.colors && p.colors.blanket) || Palette.FABRIC.blanket;
        ctx.fillStyle = bc; ctx.fill();
        ctx.fillStyle = Palette.FABRIC.sheet;
        rrect(ctx, back, top - 0.01, front - back + 0.015 + breathe, 0.06, 0.02); ctx.fill();
        ctx.strokeStyle = Palette.shade(bc, -0.15); ctx.lineWidth = 0.012;
        for (let i = 1; i < 4; i++) { const y = top + i * (0.06 - top) / 4; ctx.beginPath(); ctx.moveTo(front - 0.01, y); ctx.lineTo(front - 0.09, y + 0.07); ctx.stroke(); }
      };
      body(ctx, M, j, col, p, t, seed, { lie: true, blanket });
    } else {
      ctx.scale(facing, 1);
      const P = POSE[name];
      if (p.shadow !== false && !P.seat) shadow(ctx, M, M.depth * 0.9 + 0.06);
      body(ctx, M, j, col, p, t, seed, {});
    }
    ctx.restore();
  }

  function bounds(x, y, scale, p) {
    const M = measures(p || {});
    const name = POSE[p && p.pose] ? p.pose : 'stand';
    if (name === 'sleep') return { x: x - (M.H * 0.6) * scale, y: y - 0.35 * scale, w: M.H * 1.2 * scale, h: 0.4 * scale };
    const P = POSE[name];
    const top = -(Math.abs(P.hip[1]) * M.L + M.torso + M.neck + M.headR * 2);
    return { x: x - 0.35 * scale, y: y + top * scale, w: 0.8 * scale, h: -top * scale };
  }

  // the clothes for what the hero does, where, when: by the activity, the place, the season, the year, the job and
  // the age (session 4 · track D: the eras and the occasions)
  const LEADS = ['lead', 'architect', 'staff', 'manager', 'head', 'cto', 'founder'];
  function office(S, y) {
    const title = S.job && S.job.title;
    if (y < 2018) return 'shirt';
    if (LEADS.indexOf(title) >= 0) return y >= 2026 ? 'knit' : 'shirt';
    return y >= 2026 ? 'knit' : 'hoodie';
  }
  function atHome(y, age, season) {
    if (y >= 2018 && season === 'summer') return 'tee';
    if (y >= 2030) return 'knit';
    if (age >= 40 && season === 'winter') return 'knit';
    return 'hoodie';
  }
  function clothesFor(S, pose) {
    const now = S.now || {};
    if (pose === 'sleep') return 'pyjamas';
    if (now.act === 'sport') return 'sport';
    const at = Cal.at(S.hour), season = Cal.season(at.m), y = at.y;
    const age = S.hero && S.hero.born ? Cal.age(S.hero.born, S.hour) : 25;
    if (/wedding|funeral|gala|ceremony/.test(String(now.detail || ''))) return 'suit';
    if (now.place === 'out') {
      if (season === 'winter') return 'coat';
      if (now.act === 'work' && S.job && S.job.where !== 'remote') return office(S, y);
      if (season === 'summer' && y >= 2018) return 'tee';
      return 'hoodie';
    }
    if (S.uni && S.uni.status === 'studying') return 'hoodie';
    if (y >= 2020 && y <= 2021) return 'sweats';
    if (now.act === 'work' && S.job && S.job.where !== 'remote') return office(S, y);
    return atHome(y, age, season);
  }

  function params(S, pose) {
    const h = S.hero;
    const m = S.meters || {};
    const mood = clamp(((m.mood === undefined ? 60 : m.mood) - 55) / 40, -1, 1);
    return {
      pose: pose || 'stand', t: 0, facing: 1, year: Cal.at(S.hour).y,
      age: Cal.age(h.born, S.hour), heightCm: h.heightCm, weightKg: h.weightKg,
      look: Object.assign({}, h.look), glasses: !!h.glasses,
      clothes: clothesFor(S, pose), mood, tired: (m.energy !== undefined && m.energy < 25),
      seed: Rng.hash(h.name || 'hero') % 97
    };
  }

  return { draw, params, bounds, clothesFor, measures, eraColors, POSES };
})();
