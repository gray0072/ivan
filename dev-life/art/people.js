'use strict';

// Dev Life — art/people.js: everyone at home but the hero, in the look of the hero puppet (art/hero.js): the partner
// (any look, the clothes of the era), the kids by age — a baby (lying in the crib, sitting or crawling on the mat,
// held in a parent's arms), a toddler (standing, toddling, playing on the floor, in the high chair, asleep), a
// schoolkid and a teen (the puppet with a child's proportions: homework, a game, a book, the phone, the swing) —
// the parents aging (their looks follow the hero's), Max and Dana, colleagues, Byte the cat (asleep curled up,
// walking, sitting on the sill, lying across the keyboard; grey in the muzzle when old) and a dog. Adults and the
// older kids are drawn by HeroArt; the baby, the toddler and the pets are drawn here. PeopleArt.household places
// the family in a home by the hour (a cosmetic day like Max's in render/scene.js: the partner at work, cooking,
// on the sofa, asleep; the kids at school, at homework, at play, in bed; the cat on its rounds), using the layout's
// `others` spots of art/rooms.js. Used by render/scene.js (the others at home), render/photo.js and the tools'
// sheets (tools/homes-sheet.js). Owner: session 4 · track D (art: homes and family). Contract:
// spec/contracts.md › Drawing.
//
//   PeopleArt.draw(ctx, x, y, scale, p)    scale = px per metre; (x, y) = the support point as in HeroArt.draw
//       (the floor under the feet, the seat's floor point, the mattress under the hips; a baby 'arms': the bundle's
//       middle; a pet: the floor under its middle, or the surface it lies on). p = { who: 'partner' | 'kid' |
//       'baby' | 'parent' | 'max' | 'dana' | 'friend' | 'colleague' | 'cat' | 'dog', age (years, fractional for
//       a baby), look, pose, t (s), facing: 1 | -1, heightCm, weightKg, clothes, colors, mood, seed, hold, year }.
//       Without `who` it is guessed: look.kind 'cat' / 'dog' → the pet, age < 18 → a kid, else an adult.
//       Poses: an adult or a kid from 4 takes HeroArt's (stand walk sit desk write play read sleep phone eat cook
//       talk cheer run); hold: 'baby' on a standing adult draws the baby held upright against the chest. A baby:
//       sleep sit crawl arms; a toddler: stand walk sit play eat sleep; a pet: sleep sit walk loaf keyboard.
//   PeopleArt.household(S, L, o) → [others]   the family at home now, in the layout L (RoomsArt.layout): the
//       partner (from 'living' on), the kids, the pet, the parents in 'parents-home' — each { who, name, age,
//       look, pose, t: 0, x, y, facing, heightCm, weightKg, clothes, colors, mood, seed, room, hold, glasses,
//       kind } with x, y in the layout's metres; o = { spot (the hero's spot, or null when out), hourF, dow, day }
//       (the hour from S when not given). Nobody takes the hero's spot or another's.
//   PeopleArt.lookOf(who, S, i) → a look     a default look (the parents from the hero's, Max, Dana, colleagues)
//   PeopleArt.stage(age) → 'baby' | 'toddler' | 'school' | 'teen' | 'adult'
//   PeopleArt.dress(who, i, year, season, age) → { clothes, colors }   'partner' or a kid (the i-th) at home of an
//       evening, dressed as household() dresses them (render/vignettes-home.js)
//   PeopleArt.WHO                              the kinds drawn
//
// CONTRACT: § 13 gives draw(ctx, x, y, scale, { who, age, look, pose, t }); household, lookOf, stage, the extra
// fields of p and the guess of `who` are additions. render/scene.js's person() does not pass `who` today, so a pet's
// look carries `kind: 'cat' | 'dog'` and a kid is told by the age. The layouts' `others` keys this reads (partner,
// kid1..kid3, baby, cat, mum, dad) and a spot's `seat` (the seat's height, to lift a child onto a chair) are
// additions of art/rooms.js.

const PeopleArt = (() => {
  const PI = Math.PI, TAU = 2 * PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shade = Palette.shade, rgba = Palette.rgba;
  const WHO = ['partner', 'kid', 'baby', 'parent', 'max', 'dana', 'friend', 'colleague', 'cat', 'dog'];
  const YEAR_H = 24 * 365.2425;

  // ---------- who and how old ----------
  function stage(age) { return age < 1 ? 'baby' : age < 4 ? 'toddler' : age < 13 ? 'school' : age < 18 ? 'teen' : 'adult'; }
  function whoOf(p) {
    const look = p.look || {};
    if (p.who === 'cat' || p.who === 'dog') return p.who;
    if (look.kind === 'cat' || look.kind === 'dog') return look.kind;
    if (p.who === 'baby') return 'kid';
    if (p.who) return p.who;
    return p.age !== undefined && p.age < 18 ? 'kid' : 'adult';
  }
  const kidHeight = (age) => (age < 1 ? 55 + age * 20 : age < 4 ? 72 + (age - 1) * 9 : Math.min(176, 98 + (age - 4) * 6.2));
  const kidWeight = (age) => (age < 1 ? 4 + age * 6 : age < 4 ? 10 + (age - 1) * 2.2 : 16 + (age - 4) * 3.4);

  // ---------- default looks ----------
  const LOOKS = {
    max: { body: 'a', skin: 1, hair: 'curly', hairColor: 0, eyes: 0, beard: false },
    dana: { body: 'b', skin: 0, hair: 'bun', hairColor: 5, eyes: 1, beard: false }
  };
  const COLLEAGUES = [
    { body: 'a', skin: 2, hair: 'buzz', hairColor: 0, beard: 'stubble' }, { body: 'b', skin: 4, hair: 'curly', hairColor: 0 },
    { body: 'b', skin: 1, hair: 'ponytail', hairColor: 4 }, { body: 'a', skin: 0, hair: 'short', hairColor: 3, beard: 'full', thin: true },
    { body: 'a', skin: 3, hair: 'short', hairColor: 1 }, { body: 'b', skin: 2, hair: 'long', hairColor: 1, grey: 'early' }
  ];
  function lookOf(who, S, i) {
    const hero = (S && S.hero && S.hero.look) || { skin: 2, hairColor: 1 };
    if (who === 'parent' || who === 'mum' || who === 'dad') {
      const mum = who === 'mum' || (who === 'parent' && !(i % 2));
      return mum ? { body: 'b', skin: hero.skin, hair: 'bun', hairColor: hero.hairColor, eyes: 0, beard: false, grey: 'early' }
        : { body: 'a', skin: hero.skin, hair: 'short', hairColor: hero.hairColor, eyes: 0, beard: 'moustache', thin: 'crown' };
    }
    if (LOOKS[who]) return Object.assign({}, LOOKS[who]);
    if (who === 'colleague' || who === 'friend') return Object.assign({}, COLLEAGUES[(i || 0) % COLLEAGUES.length]);
    if (who === 'cat') return { kind: 'cat', fur: 'tabby' };
    if (who === 'dog') return { kind: 'dog', fur: 'brown' };
    return Object.assign({}, hero);
  }
  // the partner's top by era (the other clothes' colours are the era's: HeroArt.eraColors)
  const PARTNER_TOPS = [[2010, '#8a72a8'], [2018, '#b5674f'], [2026, '#6b9a7a'], [2032, '#c79a4a']];
  const KID_TOPS = ['#e5704f', '#5f9ac8', '#e3b04a', '#8a72a8', '#6b9a7a'];
  const PARENT_TOPS = { mum: '#a86a7a', dad: '#6b7f96' };
  function topFor(list, year) { let c = list[0][1]; for (const [y, col] of list) if (year >= y) c = col; return c; }

  // ---------- small drawing helpers (metres) ----------
  function circle(g, x, y, r, col) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); }
  function ell(g, x, y, rx, ry, rot, col) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); g.fillStyle = col; g.fill(); }
  function limb(g, pts, w, col) {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  }
  function rrect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function skinOf(p) { return Palette.SKIN[clamp(((p.look || {}).skin) | 0, 0, 4)] || Palette.SKIN[2]; }
  function hairOf(p) { return Palette.HAIR[clamp(((p.look || {}).hairColor) | 0, 0, 5)]; }

  // a small child's head (a baby's, a toddler's), looking +x: the face, an ear, the eye (closed asleep), a smile,
  // the cheek, the hair (a tuft; pigtails for long hair from the toddler's age)
  function childHead(g, R, p, t, closed, big) {
    const sk = skinOf(p), hair = hairOf(p), look = p.look || {};
    const mood = clamp(p.mood === undefined ? 0.5 : p.mood, -1, 1);
    if (big && (look.hair === 'long' || look.hair === 'ponytail' || look.hair === 'bun')) {
      ell(g, -R * 0.95, -R * 0.1, R * 0.22, R * 0.32, 0.5, hair);
    }
    circle(g, 0, 0, R, sk.base);
    g.beginPath(); g.arc(0, 0, R, 0.5 * PI, 1.3 * PI); g.closePath(); g.fillStyle = rgba(sk.shade, 0.3); g.fill();
    circle(g, R * 0.92, R * 0.15, R * 0.14, sk.base);
    ell(g, -R * 0.1, R * 0.08, R * 0.14, R * 0.2, 0, sk.shade);
    circle(g, R * 0.48, R * 0.38, R * 0.18, rgba(sk.blush, 0.6));
    const blink = closed || ((t + (p.seed || 0) * 1.3) % 3.7) < 0.14;
    const ex = R * 0.5, ey = -R * 0.02;
    g.strokeStyle = '#2a2224'; g.lineCap = 'round';
    if (blink) { g.lineWidth = R * 0.08; g.beginPath(); g.moveTo(ex - R * 0.1, ey + R * 0.02); g.quadraticCurveTo(ex, ey + R * 0.1, ex + R * 0.1, ey + R * 0.02); g.stroke(); }
    else { ell(g, ex, ey, R * 0.08, R * 0.11, 0, '#2a2224'); circle(g, ex + R * 0.03, ey - R * 0.04, R * 0.03, '#ffffff'); }
    g.strokeStyle = '#7a3f3a'; g.lineWidth = R * 0.07;
    g.beginPath(); g.moveTo(R * 0.6, R * 0.5 - mood * R * 0.04); g.quadraticCurveTo(R * 0.7, R * 0.5 + mood * R * 0.12, R * 0.82, R * 0.46 - mood * R * 0.03); g.stroke();
    // the hair: a cap of it for a toddler, a tuft for a baby
    g.fillStyle = hair;
    if (big) {
      g.beginPath(); g.arc(0, 0, R * 1.04, PI * 0.95, PI * 1.85); g.quadraticCurveTo(R * 0.55, -R * 0.5, R * 0.1, -R * 0.38); g.quadraticCurveTo(-R * 0.4, -R * 0.1, -R * 0.95, R * 0.25); g.closePath(); g.fill();
      if (look.hair === 'long' || look.hair === 'ponytail') { ell(g, -R * 0.55, -R * 0.85, R * 0.2, R * 0.16, -0.4, hair); }
    } else {
      g.beginPath(); g.moveTo(-R * 0.2, -R * 0.95); g.quadraticCurveTo(R * 0.1, -R * 1.25, R * 0.25, -R * 0.98); g.quadraticCurveTo(R * 0.05, -R * 1.05, -R * 0.2, -R * 0.95); g.fill();
      g.strokeStyle = hair; g.lineWidth = R * 0.08; g.beginPath(); g.arc(0, 0, R * 0.98, PI * 1.25, PI * 1.6); g.stroke();
    }
  }

  // ---------- the baby (0–1) ----------
  // sleep: lying under a blanket (the head on the `facing` side); sit: sitting up, arms waving; crawl: on all fours;
  // arms: the bundle held upright (its middle at (0, 0))
  function baby(g, p, t) {
    const age = clamp(p.age || 0.5, 0, 1), k = 0.8 + 0.25 * age;
    const sk = skinOf(p), suit = (p.colors && p.colors.top) || '#f2d58a', R = 0.075 * k;
    const pose = p.pose === 'sleep' || p.pose === 'crawl' || p.pose === 'arms' ? p.pose : 'sit';
    if (pose === 'sleep') {
      const breath = 1 + 0.03 * Math.sin(t * 2.2);
      g.save(); g.translate(0.12 * k, -R * 0.9); childHead(g, R, p, t, true, false); g.restore();
      rrect(g, -0.22 * k, -0.11 * k * breath, 0.3 * k, 0.12 * k * breath, 0.05); g.fillStyle = (p.colors && p.colors.blanket) || '#a9c7d8'; g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.35)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-0.16 * k + i * 0.08 * k, -0.06 * k, 0.012, 0, TAU); g.fill(); }
      return;
    }
    if (pose === 'arms') {
      // the body against the carer's chest, the face turned to the carer (the back of the head to us)
      rrect(g, -0.07 * k, -0.08 * k, 0.15 * k, 0.24 * k, 0.06); g.fillStyle = suit; g.fill();
      limb(g, [[0.02 * k, 0.12 * k], [0.07 * k, 0.18 * k], [0.04 * k, 0.22 * k]], 0.05 * k, shade(suit, -0.06));
      g.save(); g.translate(0, -0.16 * k); g.scale(-1, 1); childHead(g, R, p, t, false, false); g.restore();
      limb(g, [[-0.03 * k, -0.04 * k], [-0.08 * k, 0.02 * k]], 0.04 * k, sk.base);
      return;
    }
    if (pose === 'crawl') {
      const s = Math.sin(t * 4.5), hipY = -0.17 * k;
      limb(g, [[-0.12 * k, hipY], [-0.14 * k + 0.02 * s, -0.02], [-0.04 * k, -0.02]], 0.055 * k, shade(suit, -0.18));
      limb(g, [[0.1 * k, hipY], [0.1 * k - 0.03 * s, -0.01]], 0.045 * k, shade(sk.base, -0.15));
      ell(g, -0.01 * k, hipY, 0.15 * k, 0.07 * k, -0.05, suit);
      limb(g, [[-0.12 * k, hipY], [-0.14 * k - 0.02 * s, -0.02], [-0.04 * k, -0.02]], 0.055 * k, suit);
      limb(g, [[0.1 * k, hipY], [0.12 * k + 0.03 * s, -0.01]], 0.045 * k, sk.base);
      g.save(); g.translate(0.2 * k, hipY - 0.07 * k); g.rotate(-0.1); childHead(g, R, p, t, false, false); g.restore();
      return;
    }
    // sitting up: the legs forward on the floor, the round body, the arms waving now and then
    const wave = Math.sin(t * 3 + (p.seed || 0)) * 0.25 * Math.max(0, Math.sin(t * 0.7));
    limb(g, [[-0.02 * k, -0.04 * k], [0.12 * k, -0.035 * k], [0.16 * k, -0.06 * k]], 0.06 * k, shade(suit, -0.15));
    ell(g, 0, -0.12 * k, 0.085 * k, 0.11 * k, 0.05, suit);
    limb(g, [[0.0, -0.04 * k], [0.15 * k, -0.03 * k], [0.19 * k, -0.06 * k]], 0.06 * k, suit);
    limb(g, [[0.03 * k, -0.17 * k], [0.1 * k, -0.12 * k + wave * 0.1], [0.14 * k, -0.17 * k + wave * 0.12]], 0.04 * k, sk.base);
    g.save(); g.translate(0.015 * k, -0.27 * k); childHead(g, R, p, t, false, false); g.restore();
  }

  // ---------- the toddler (1–3) ----------
  function toddler(g, p, t) {
    const age = clamp(p.age || 2, 1, 4), H = (p.heightCm || kidHeight(age)) / 100;
    const sk = skinOf(p), c = p.colors || {};
    const top = c.top || '#e5704f', bottom = c.bottom || '#5f7fa8', shoes = c.shoes || '#e9e4da';
    const R = 0.1 + 0.005 * (age - 1), legL = H * 0.29, torso = H - legL - 2 * R - 0.02;
    const pose = ['walk', 'sit', 'play', 'eat', 'sleep', 'cheer'].indexOf(p.pose) >= 0 ? p.pose : 'stand';
    const seed = p.seed || 0;
    if (pose === 'sleep') {
      // lying on the back under a little blanket, the head on the `facing` side
      const L = H * 0.95, breath = 1 + 0.03 * Math.sin(t * 2);
      g.save(); g.translate(L / 2 - R * 0.8, -R * 0.95); g.rotate(-0.2); childHead(g, R, p, t, true, true); g.restore();
      rrect(g, -L / 2, -0.15 * breath, L - R * 1.6, 0.15 * breath, 0.06); g.fillStyle = c.blanket || '#e8b7b0'; g.fill();
      g.strokeStyle = shade(c.blanket || '#e8b7b0', -0.15); g.lineWidth = 0.01;
      for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(-L / 2 + i * 0.14, -0.14 * breath); g.lineTo(-L / 2 + i * 0.14 + 0.05, -0.02); g.stroke(); }
      return;
    }
    const sitting = pose === 'sit' || pose === 'play' || pose === 'eat';
    let hip, legs, arms;
    const sway = Math.sin(t * 1.1 + seed) * 0.03;
    if (sitting) {
      hip = [0, -0.06];
      legs = [[[0, -0.06], [legL * 0.6, -0.05], [legL * 0.95, -0.07]], [[0.02, -0.06], [legL * 0.65, -0.04], [legL, -0.06]]];
      const play = pose === 'play' ? Math.sin(t * 2.4 + seed) : 0;
      arms = [[0.45 + 0.1 * play, 1.2], [0.6 - 0.15 * play, 1.0 + 0.3 * play]];
    } else if (pose === 'walk') {
      const f = t * 2 * PI * 1.9;
      hip = [0, -legL - 0.015 * Math.abs(Math.cos(f))];
      const a0 = 0.35 * Math.sin(f), a1 = -a0;
      legs = [[[0, hip[1]], [Math.sin(a0) * legL, hip[1] + Math.cos(a0) * legL]], [[0, hip[1]], [Math.sin(a1) * legL, hip[1] + Math.cos(a1) * legL]]];
      arms = [[0.9, 1.0], [0.8 - 0.3 * Math.sin(f), 0.9]];                   // the arms out for the balance
    } else if (pose === 'cheer') {
      hip = [0, -legL - 0.03 * Math.max(0, Math.sin(t * 7))];
      legs = [[[0, hip[1]], [-0.03, 0]], [[0, hip[1]], [0.04, 0]]];
      arms = [[2.6, 2.9], [2.5, 2.8]];
    } else {
      hip = [sway * 0.3, -legL];
      legs = [[[hip[0], hip[1]], [-0.03, 0]], [[hip[0], hip[1]], [0.035, 0]]];
      arms = [[0.25 + sway, 0.3], [0.15 - sway, 0.25]];
    }
    const sh = [hip[0] + 0.01, hip[1] - torso];
    const up = 0.075 * H / 0.85, fore = 0.07 * H / 0.85, aw = 0.052, lw = 0.08;
    const armPts = (a) => { const e = [sh[0] + Math.sin(a[0]) * up, sh[1] + Math.cos(a[0]) * up]; return [sh, e, [e[0] + Math.sin(a[1]) * fore, e[1] + Math.cos(a[1]) * fore]]; };
    if (!sitting && p.shadow !== false) ell(g, 0.01, 0, 0.13, 0.025, 0, 'rgba(30, 24, 30, 0.16)');
    // the far limbs, the body, the near limbs, the head
    const far = (col) => shade(col, -0.18);
    const fa = armPts(arms[0]);
    limb(g, fa, aw, far(top)); circle(g, fa[2][0], fa[2][1], aw * 0.55, far(sk.base));
    limb(g, legs[0], lw, far(bottom));
    if (!sitting) { const f0 = legs[0][legs[0].length - 1]; ell(g, f0[0] + 0.025, f0[1] - 0.012, 0.04, 0.02, 0, far(shoes)); }
    else { const f0 = legs[0][legs[0].length - 1]; ell(g, f0[0] + 0.01, f0[1] - 0.01, 0.022, 0.035, 0, far(shoes)); }
    // the body: a round little tummy in a top with overalls' straps
    g.save(); g.translate(hip[0], hip[1]);
    rrect(g, -0.09, -torso - 0.01, 0.19, torso + 0.05, 0.08); g.fillStyle = top; g.fill();
    g.fillStyle = bottom; rrect(g, -0.092, -torso * 0.45, 0.195, torso * 0.45 + 0.05, 0.06); g.fill();
    g.strokeStyle = bottom; g.lineWidth = 0.014; g.beginPath(); g.moveTo(0.05, -torso * 0.45); g.lineTo(0.035, -torso + 0.02); g.stroke();
    circle(g, 0.045, -torso * 0.4, 0.008, '#e9e4da');
    g.restore();
    limb(g, legs[1], lw, bottom);
    { const f1 = legs[1][legs[1].length - 1]; if (!sitting) ell(g, f1[0] + 0.025, f1[1] - 0.012, 0.042, 0.021, 0, shoes); else ell(g, f1[0] + 0.01, f1[1] - 0.01, 0.022, 0.036, 0, shoes); }
    g.save(); g.translate(sh[0] + R * 0.18, sh[1] - R * 0.92); g.rotate(sitting ? 0.08 : 0.02 + sway * 0.5); childHead(g, R, p, t, false, true); g.restore();
    const na = armPts(arms[1]);
    limb(g, na, aw, top); circle(g, na[2][0], na[2][1], aw * 0.6, sk.base);
    // a block in the hand at play, a spoon in the high chair
    if (pose === 'play') { g.save(); g.translate(na[2][0] + 0.03, na[2][1] - 0.02); g.rotate(0.3 * Math.sin(t)); rrect(g, -0.025, -0.025, 0.05, 0.05, 0.008); g.fillStyle = ['#c84f43', '#4f7a9a', '#e3b04a'][(seed | 0) % 3]; g.fill(); g.restore(); }
    if (pose === 'eat') limb(g, [[na[2][0], na[2][1]], [na[2][0] + 0.04, na[2][1] - 0.07]], 0.012, '#c8ccd2');
  }

  // ---------- the pets ----------
  const FUR = {
    tabby: { base: '#9a9890', dark: '#6f6c66', light: '#f1eee8', stripes: true },
    ginger: { base: '#d9934f', dark: '#b06f35', light: '#f6e6d2', stripes: true },
    black: { base: '#33343a', dark: '#232429', light: '#4a4b52', stripes: false },
    white: { base: '#efebe4', dark: '#d6d0c6', light: '#ffffff', stripes: false },
    brown: { base: '#a8764c', dark: '#7d5534', light: '#e9d6be', stripes: false }
  };
  function catHead(g, x, y, r, fur, p, t, closed, old) {
    // the ears, the head, the muzzle, the eye, the nose, the whiskers
    g.fillStyle = fur.dark;
    g.beginPath(); g.moveTo(x - r * 0.75, y - r * 0.4); g.lineTo(x - r * 0.55, y - r * 1.35); g.lineTo(x - r * 0.05, y - r * 0.8); g.closePath(); g.fill();
    g.fillStyle = fur.base;
    g.beginPath(); g.moveTo(x + r * 0.05, y - r * 0.8); g.lineTo(x + r * 0.45, y - r * 1.35); g.lineTo(x + r * 0.8, y - r * 0.45); g.closePath(); g.fill();
    g.fillStyle = '#e8b7b0'; g.beginPath(); g.moveTo(x + r * 0.2, y - r * 0.85); g.lineTo(x + r * 0.43, y - r * 1.15); g.lineTo(x + r * 0.6, y - r * 0.6); g.closePath(); g.fill();
    circle(g, x, y, r, fur.base);
    if (fur.stripes) { g.strokeStyle = fur.dark; g.lineWidth = r * 0.14; g.lineCap = 'round'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * r * 0.25, y - r * 0.95); g.lineTo(x + i * r * 0.2, y - r * 0.6); g.stroke(); } }
    ell(g, x + r * 0.55, y + r * 0.3, r * 0.5, r * 0.4, 0, old ? '#d8d5cf' : fur.light);
    const blink = closed || ((t + (p.seed || 0)) % 5.1) < 0.18;
    if (blink) { g.strokeStyle = '#2a2224'; g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(x + r * 0.25, y - r * 0.1); g.quadraticCurveTo(x + r * 0.4, y, x + r * 0.55, y - r * 0.1); g.stroke(); }
    else { ell(g, x + r * 0.42, y - r * 0.12, r * 0.13, r * 0.17, 0, '#c9b84a'); ell(g, x + r * 0.45, y - r * 0.12, r * 0.05, r * 0.14, 0, '#2a2224'); }
    circle(g, x + r * 0.98, y + r * 0.18, r * 0.12, '#d9898a');
    g.strokeStyle = rgba('#ffffff', 0.7); g.lineWidth = r * 0.04;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(x + r * 0.8, y + r * (0.32 + i * 0.12)); g.lineTo(x + r * 1.55, y + r * (0.22 + i * 0.22)); g.stroke(); }
  }
  function cat(g, p, t) {
    const fur = FUR[(p.look && p.look.fur) || 'tabby'] || FUR.tabby;
    const old = (p.age || 0) >= 13, slow = old ? 0.6 : 1;
    const pose = ['sleep', 'walk', 'loaf', 'keyboard'].indexOf(p.pose) >= 0 ? p.pose : 'sit';
    const r = 0.065, seed = p.seed || 0;
    if (pose === 'sleep') {
      // curled up: a round body, the head tucked on the paws, the tail wrapped round the front
      const b = 1 + 0.035 * Math.sin(t * 1.6 * slow);
      ell(g, 0, -0.08 * b, 0.19, 0.085 * b, 0, fur.base);
      if (fur.stripes) { g.strokeStyle = fur.dark; g.lineWidth = 0.014; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.1 + i * 0.055, -0.158 * b); g.lineTo(-0.11 + i * 0.055, -0.115 * b); g.stroke(); } }
      g.strokeStyle = fur.base; g.lineWidth = 0.045; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-0.17, -0.04); g.quadraticCurveTo(-0.12, 0.02, 0.06, -0.005); g.quadraticCurveTo(0.14, -0.01, 0.17, -0.03); g.stroke();
      if (fur.stripes) { g.strokeStyle = fur.dark; g.lineWidth = 0.045; g.beginPath(); g.moveTo(0.14, -0.015); g.lineTo(0.17, -0.03); g.stroke(); }
      catHead(g, 0.13, -0.09, r * 0.95, fur, p, t, true, old);
      return;
    }
    if (pose === 'loaf' || pose === 'keyboard') {
      // lying with the paws tucked, the head up; across the keyboard the tail hangs over the desk's edge
      ell(g, 0, -0.075, 0.19, 0.075, 0, fur.base);
      if (fur.stripes) { g.strokeStyle = fur.dark; g.lineWidth = 0.014; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.1 + i * 0.05, -0.145); g.lineTo(-0.11 + i * 0.05, -0.09); g.stroke(); } }
      ell(g, 0.12, -0.015, 0.06, 0.02, 0, fur.light);
      g.strokeStyle = fur.base; g.lineWidth = 0.04; g.lineCap = 'round';
      const sw = Math.sin(t * 1.3 * slow + seed) * 0.03;
      g.beginPath();
      if (pose === 'keyboard') { g.moveTo(-0.18, -0.05); g.quadraticCurveTo(-0.24, 0.0, -0.23 + sw, 0.16); }
      else { g.moveTo(-0.18, -0.05); g.quadraticCurveTo(-0.24, -0.01, -0.12 + sw, 0.0); }
      g.stroke();
      catHead(g, 0.17, -0.15, r, fur, p, t, pose === 'keyboard' && Math.sin(t * 0.3) > 0.2, old);
      return;
    }
    if (pose === 'walk') {
      const f = t * 2 * PI * 1.3 * slow;
      const legs = [[0.11, 0], [0.13, PI], [-0.1, PI * 0.5], [-0.12, PI * 1.5]];
      for (let i = 0; i < 4; i++) { if (i % 2) continue; const [lx, ph] = legs[i]; const a = 0.35 * Math.sin(f + ph); limb(g, [[lx, -0.17], [lx + Math.sin(a) * 0.17, -0.005]], 0.035, fur.dark); }
      g.strokeStyle = fur.base; g.lineWidth = 0.04; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-0.18, -0.2); g.quadraticCurveTo(-0.3, -0.24, -0.29 + 0.03 * Math.sin(f * 0.5), -0.42); g.stroke();
      ell(g, 0, -0.2, 0.2, 0.075, 0, fur.base);
      if (fur.stripes) { g.strokeStyle = fur.dark; g.lineWidth = 0.014; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.11 + i * 0.06, -0.27); g.lineTo(-0.12 + i * 0.06, -0.22); g.stroke(); } }
      ell(g, 0.1, -0.15, 0.07, 0.035, 0, fur.light);
      for (let i = 1; i < 4; i += 2) { const [lx, ph] = legs[i]; const a = 0.35 * Math.sin(f + ph); limb(g, [[lx, -0.17], [lx + Math.sin(a) * 0.17, -0.005]], 0.035, fur.base); }
      catHead(g, 0.22, -0.29, r, fur, p, t, false, old);
      return;
    }
    // sitting up: the haunch, the chest, the front legs, the tail round the paws (its tip flicks)
    const flick = Math.max(0, Math.sin(t * 0.9 * slow + seed)) * 0.04;
    g.strokeStyle = fur.base; g.lineWidth = 0.04; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-0.12, -0.04); g.quadraticCurveTo(-0.08, 0.0, 0.08, -0.01); g.quadraticCurveTo(0.13, -0.02, 0.15, -0.05 - flick); g.stroke();
    ell(g, -0.05, -0.1, 0.11, 0.1, 0, fur.base);
    ell(g, 0.03, -0.2, 0.075, 0.13, -0.25, fur.base);
    if (fur.stripes) { g.strokeStyle = fur.dark; g.lineWidth = 0.014; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-0.07, -0.1, 0.05 + i * 0.025, 1.1 * PI, 1.5 * PI); g.stroke(); } }
    ell(g, 0.065, -0.2, 0.04, 0.09, -0.2, fur.light);
    limb(g, [[0.05, -0.13], [0.06, -0.01]], 0.034, fur.base); limb(g, [[0.08, -0.13], [0.09, -0.01]], 0.034, shade(fur.base, 0.05));
    ell(g, 0.075, -0.01, 0.03, 0.015, 0, fur.light);
    catHead(g, 0.06, -0.36, r, fur, p, t, false, old);
  }
  function dog(g, p, t) {
    const fur = FUR[(p.look && p.look.fur) || 'brown'] || FUR.brown;
    const pose = ['sleep', 'walk'].indexOf(p.pose) >= 0 ? p.pose : 'sit';
    const head = (x, y, closed) => {
      ell(g, x, y, 0.085, 0.075, 0, fur.base);
      ell(g, x + 0.08, y + 0.025, 0.06, 0.04, 0, fur.light);
      circle(g, x + 0.135, y + 0.01, 0.018, '#2a2224');
      ell(g, x - 0.04, y + 0.03, 0.035, 0.07, 0.3, fur.dark);
      if (closed) { g.strokeStyle = '#2a2224'; g.lineWidth = 0.008; g.beginPath(); g.moveTo(x + 0.02, y - 0.02); g.lineTo(x + 0.05, y - 0.02); g.stroke(); }
      else circle(g, x + 0.035, y - 0.025, 0.011, '#2a2224');
    };
    if (pose === 'sleep') { ell(g, 0, -0.09, 0.24, 0.09, 0, fur.base); head(0.2, -0.07, true); return; }
    if (pose === 'walk') {
      const f = t * 2 * PI * 1.4;
      for (const [lx, ph] of [[0.14, 0], [-0.14, PI]]) { const a = 0.35 * Math.sin(f + ph); limb(g, [[lx, -0.2], [lx + Math.sin(a) * 0.2, 0]], 0.04, fur.dark); }
      ell(g, 0, -0.25, 0.24, 0.09, 0, fur.base);
      limb(g, [[-0.22, -0.28], [-0.3, -0.38 + 0.03 * Math.sin(f * 2)]], 0.03, fur.base);
      head(0.27, -0.36, false);
      return;
    }
    ell(g, -0.05, -0.12, 0.13, 0.12, 0, fur.base);
    ell(g, 0.04, -0.25, 0.09, 0.15, -0.25, fur.base);
    limb(g, [[0.07, -0.15], [0.08, 0]], 0.04, fur.base);
    limb(g, [[-0.16, -0.06], [-0.24, -0.04 + 0.02 * Math.sin(t * 6)]], 0.03, fur.base);
    head(0.08, -0.42, false);
  }

  // ---------- a baby held upright against an adult's chest (an adult in `stand` with hold: 'baby') ----------
  function carry(ctx, x, y, scale, p) {
    const q = Object.assign({}, p, { hold: 'mug', pose: 'stand' });
    HeroArt.draw(ctx, x, y, scale, q);
    // where the near hand is: the arm of HeroArt's `mug` hold (art/hero.js), from the measures
    const M = HeroArt.measures(q);
    const age = q.age === undefined ? 30 : q.age;
    const torsoA = 0.02 + 0.035 * clamp((age - 35) / 20, 0, 1);
    const hip = [0, -M.L];
    const sh0 = [hip[0] + Math.sin(torsoA) * M.torso, hip[1] - Math.cos(torsoA) * M.torso];
    const shoulder = [sh0[0] - M.depth * 0.08, sh0[1] + M.armW * 0.4];
    const t = q.t || 0, seed = q.seed || 0;
    const a0 = 0.3, a1 = 2.15 + 0.25 * Math.max(0, Math.sin(t * 0.5 + seed) - 0.7);
    const elbow = [shoulder[0] + Math.sin(a0) * M.upper, shoulder[1] + Math.cos(a0) * M.upper];
    const hand = [elbow[0] + Math.sin(a1) * M.fore, elbow[1] + Math.cos(a1) * M.fore];
    const facing = p.facing === -1 ? -1 : 1;
    const b = Object.assign({}, p.baby || {}, { pose: 'arms' });
    ctx.save();
    ctx.translate(x, y); ctx.scale(scale * facing, scale);
    const bx = M.depth * 0.5 + 0.075, by = hand[1] - 0.06;
    ctx.save(); ctx.translate(bx, by); baby(ctx, b, t); ctx.restore();
    // the hand under the baby
    circle(ctx, hand[0] - 0.01, hand[1], M.armW * 0.55, skinOf(p).base);
    ctx.restore();
  }

  // ---------- the API: draw ----------
  function draw(ctx, x, y, scale, p) {
    if (!ctx || !p || !(scale > 0)) return;
    const who = whoOf(p);
    const t = p.t || 0;
    if (who === 'cat' || who === 'dog') {
      ctx.save(); ctx.translate(x, y); ctx.scale(scale * (p.facing === -1 ? -1 : 1), scale);
      (who === 'cat' ? cat : dog)(ctx, p, t);
      ctx.restore();
      return;
    }
    const age = p.age === undefined ? (who === 'kid' ? 7 : 30) : p.age;
    if (who === 'kid' && age < 4) {
      ctx.save(); ctx.translate(x, y); ctx.scale(scale * (p.facing === -1 ? -1 : 1), scale);
      // a lying child: (x, y) is the mattress under the middle; the head goes to the `facing` side
      if (age < 1) baby(ctx, p, t); else toddler(ctx, p, t);
      ctx.restore();
      return;
    }
    // a schoolkid, a teen, an adult: the hero's puppet
    const q = Object.assign({}, p);
    q.age = age;
    if (who === 'kid') {
      q.heightCm = p.heightCm || kidHeight(age);
      q.weightKg = p.weightKg || kidWeight(age);
    } else {
      q.heightCm = p.heightCm || (p.look && p.look.body === 'b' ? 167 : 179);
      q.weightKg = p.weightKg || (p.look && p.look.body === 'b' ? 61 : 76);
    }
    if (!q.clothes) q.clothes = q.pose === 'sleep' ? 'pyjamas' : 'hoodie';
    if (q.mood === undefined) q.mood = 0.3;
    if (p.hold === 'baby' && who !== 'kid') { carry(ctx, x, y, scale, q); return; }
    HeroArt.draw(ctx, x, y, scale, q);
  }

  // ---------- the household: who is where at home now ----------
  function h01(a, b) {
    let v = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
    v ^= v >>> 15; v = Math.imul(v, 0x2c1b3c6d) >>> 0; v ^= v >>> 12;
    return (v >>> 0) / 4294967296;
  }
  const LIVING = ['living', 'engaged', 'married'];
  const ageAt = (born, hour) => (born ? (hour - Cal.hourOf(born.y, born.m, born.d, 0)) / YEAR_H : 0);

  // the partner's day: a key of the layout's others.partner, or null when out
  function partnerPlan(h, dow, day, fam) {
    const wk = dow >= 5, a = h01(day, 11), d = h01(day, 14);
    const wake = wk ? 8.4 : 6.9, bed = wk ? 23.4 : 23.0;
    if (h < wake || h >= bed + 0.4) return 'sleep';
    if (h >= bed - 0.5) return 'read';
    if (!wk && h < wake + 0.8) return 'mug';
    const workH = fam.workH, leave = fam.leave;
    if (!wk && !leave && h >= 8.1 && h < 8.1 + workH + 1.2) return null;
    if (wk && h >= 12.5 && h < 15.5 && a < 0.45) return fam.garden ? 'garden' : null;
    if (h >= 17.4 && h < 18.4) return 'cook';
    if (h >= 18.4 && h < 19.0) return 'eat';
    if (fam.baby && h >= 19.0 && h < 20.0) return 'carry';
    if (fam.toddler && h >= 19.0 && h < 19.8) return 'play';
    if (h >= 19.0) return ['sofa', 'mug', 'sofa', 'read', 'phone'][Math.floor(d * 5 + (h - 19) / 1.4) % 5];
    return ['sofa', 'mug', 'garden', 'play', 'phone'][Math.floor(d * 5 + h / 2) % 5];
  }
  // a kid's day by the stage: a key of others.kidN (others.baby for a baby), or null when out
  function kidPlan(st, h, dow, day, i, fam) {
    const wk = dow >= 5, d = h01(day, 21 + i);
    if (st === 'baby') {
      if (h < 7 || h >= 19.6 || (h >= 13 && h < 15)) return 'crib';
      if (h >= 18.4 && h < 19.0) return 'chair';
      return 'mat';
    }
    if (st === 'toddler') {
      if (h < 7 || h >= 19.8) return 'crib';
      if (!wk && h >= 8.3 && h < 16.3) return null;
      if (h >= 18.4 && h < 19.0) return 'chair';
      return d < 0.75 || (h >= 19 && h < 19.8) ? 'mat' : 'walk';
    }
    const bed = st === 'teen' ? 22.5 : 20.5;
    if (h < 7 || h >= bed) return 'sleep';
    if (!wk && h >= 7.9 && h < (st === 'teen' ? 15.6 : 15.0)) return null;
    if (!wk && h >= 15.5 && h < 16.8) return 'desk';
    if (h >= 18.4 && h < 19.0) return 'eat';
    const opts = st === 'teen' ? ['phone', 'desk', 'sofa', 'read', 'phone'] : fam.garden && fam.light ? ['swing', 'play', 'read', 'swing', 'sofa'] : ['play', 'read', 'sofa', 'play', 'desk'];
    return opts[Math.floor(d * opts.length + h / 1.7) % opts.length];
  }
  // the cat's rounds: asleep most of the day, on the sill, walking, on the keyboard while the hero types
  function catPlan(h, day, heroAtDesk) {
    const block = Math.floor(h / 1.5), v = h01(day * 31 + block, 7);
    if (heroAtDesk && v < 0.3) return 'desk';
    if (h < 6) return v < 0.6 ? 'bed' : 'catbed';
    return ['catbed', 'sofa', 'sill', 'catbed', 'walk', 'sofa', 'bed', 'garden'][Math.floor(v * 8)];
  }
  // the parents at their home (a visit)
  function parentPlan(mum, h, dow, day) {
    const d = h01(day, mum ? 41 : 43);
    if (h < 7 || h >= 22.6) return null;
    if (mum) {
      if (h < 8) return 'mug';
      if ((h >= 11.5 && h < 12.5) || (h >= 17 && h < 18.2)) return 'cook';
      if ((h >= 12.5 && h < 13) || (h >= 18.2 && h < 18.8)) return 'eat';
      return d < 0.5 ? 'sofa' : 'phone';
    }
    if (h < 8.2) return 'mug';
    if ((h >= 12.5 && h < 13) || (h >= 18.2 && h < 18.8)) return 'eat';
    return h >= 19 ? 'chair' : d < 0.6 ? 'chair' : 'sofa';
  }
  // the fallbacks when a spot is missing or taken
  const NEXT = {
    sofa: ['sofa2', 'mug', 'play'], sofa2: ['sofa', 'mug'], mug: ['sofa', 'eat'], play: ['sofa', 'sofa2'], carry: ['sofa', 'play'],
    garden: ['sofa', 'mug'], read: ['sleep'], phone: ['sofa', 'mug'], cook: ['mug', 'sofa'], eat: ['mug', 'sofa'],
    mat: ['play', 'sit'], chair: ['mat'], walk: ['mat', 'play'], crib: ['sleep'], swing: ['play', 'sofa'], desk: ['read', 'play', 'sofa'],
    catbed: ['sofa', 'bed', 'sill'], sill: ['catbed', 'sofa'], bed: ['catbed', 'sofa'], chair2: ['sofa']
  };

  function household(S, L, o) {
    o = o || {};
    const out = [];
    if (!S || !L || !L.others) return out;
    const at = Cal.at(S.hour);
    const hourF = o.hourF !== undefined ? o.hourF : at.h + (S.frac || 0);
    const dow = o.dow !== undefined ? o.dow : at.dow, day = o.day !== undefined ? o.day : at.day;
    const year = at.y, season = Cal.season(at.m);
    const P = S.people || {};
    const heroAge = S.hero && S.hero.born ? Cal.age(S.hero.born, S.hour) : 30;
    const heroSpot = o.spot || null;
    const taken = [];
    if (heroSpot) taken.push(heroSpot);
    const clash = (sp) => taken.some((q) => (q.room || null) === (sp.room || null) && Math.abs(q.x - sp.x) < 0.38 && Math.abs((q.y || 0) - (sp.y || 0)) < 0.6);
    const find = (set, key) => {
      if (!set || !key) return null;
      const seen = {};
      const queue = [key];
      while (queue.length) {
        const k = queue.shift();
        if (seen[k]) continue;
        seen[k] = true;
        const sp = set[k];
        if (sp && !clash(sp)) return { key: k, sp };
        for (const n of NEXT[k] || []) queue.push(n);
      }
      return null;
    };
    // seated on a chair, a sofa or a swing: the hips on the seat (a child's legs are shorter)
    const seatY = (sp, q) => {
      if (!sp.seat) return sp.y;
      const M = HeroArt.measures(q);
      return sp.y - (sp.seat - M.L * 0.53);
    };
    const put = (q, sp, key) => {
      taken.push(sp);
      q.x = sp.x; q.y = sp.y; q.facing = sp.facing || 1; q.room = sp.room || null;
      if (sp.hold && !q.hold) q.hold = sp.hold;
      if (!q.pose) q.pose = sp.pose;
      if (sp.seat && q.age >= 4 && (q.pose === 'sit' || q.pose === 'play' || q.pose === 'eat' || q.pose === 'desk' || q.pose === 'write')) q.y = seatY(sp, q);
      q.spot = key;
      out.push(q);
    };
    const kids = (P.kids || []).map((k, i) => { const a = ageAt(k.born, S.hour); return { k, i, a, st: stage(a) }; });
    const fam = {
      workH: (P.partner && P.partner.job && P.partner.job.hours) || 8,
      leave: kids.some((x) => x.a < 0.75),
      baby: kids.some((x) => x.st === 'baby'),
      toddler: kids.some((x) => x.st === 'toddler'),
      garden: !!(L.others.partner && L.others.partner.garden),
      light: Palette.at(hourF, season).sun > 0.3
    };
    const pyj = (key) => key === 'sleep' || key === 'crib' || key === 'bed';
    // the partner (not while they stay with their parents for a time apart: pt.away, sim/neglect.js)
    let carrying = null;
    const pt = P.partner;
    const away = !!(pt && pt.away && S.hour < pt.away.until);
    if (pt && !away && LIVING.indexOf(pt.stage) >= 0 && !L.shared && L.others.partner) {
      let key = partnerPlan(hourF, dow, day, fam);
      const f = key && find(L.others.partner, key);
      if (f) {
        const sleep = f.key === 'sleep';
        const look = pt.look || lookOf('partner', S, 0);
        const kind = sleep ? 'pyjamas' : hourF >= 8 && hourF < 17 && dow < 5 ? (year >= 2026 ? 'knit' : 'shirt') : year >= 2020 && year <= 2021 ? 'sweats' : season === 'summer' && year >= 2018 ? 'tee' : year >= 2030 ? 'knit' : 'hoodie';
        const colors = Object.assign(HeroArt.eraColors(kind, year), sleep ? {} : { top: topFor(PARTNER_TOPS, year), top2: shade(topFor(PARTNER_TOPS, year), -0.14) });
        if (sleep) colors.blanket = Palette.FABRIC.blanket2;
        const q = { who: 'partner', name: pt.name, age: heroAge, look, pose: f.sp.pose, t: 0, heightCm: look.body === 'b' ? 167 : 179, weightKg: look.body === 'b' ? 62 : 77,
          clothes: kind, colors, mood: 0.4, seed: 7, hold: null, glasses: false };
        if (f.key === 'carry') { const b = kids.find((x) => x.st === 'baby'); if (b) { q.hold = 'baby'; q.pose = 'stand'; q.baby = { age: b.a, look: b.k.look, colors: { top: KID_TOPS[b.i % KID_TOPS.length] }, seed: 3 }; carrying = b.k.id; } }
        put(q, f.sp, f.key);
      }
    }
    // the kids
    for (const x of kids) {
      if (x.st === 'adult' || x.k.id === carrying) continue;
      const set = x.st === 'baby' ? L.others.baby || L.others.kid1 : L.others['kid' + (x.i + 1)] || (x.st === 'toddler' ? L.others.baby : null);
      if (!set) continue;
      const key = kidPlan(x.st, hourF, dow, day, x.i, fam);
      const f = key && find(set, key);
      if (!f) continue;
      const top = KID_TOPS[x.i % KID_TOPS.length];
      const sleep = pyj(f.key);
      let pose = f.sp.pose;
      if (x.st === 'baby') pose = f.key === 'crib' ? 'sleep' : f.key === 'chair' ? 'sit' : (h01(day, 61 + Math.floor(hourF)) < 0.5 ? 'crawl' : 'sit');
      else if (x.st === 'toddler') pose = f.key === 'crib' || f.key === 'sleep' ? 'sleep' : f.key === 'chair' ? 'eat' : f.key === 'walk' ? 'walk' : 'play';
      else if (f.key === 'sofa' && x.st === 'school') pose = 'play';
      const kind = sleep ? 'pyjamas' : x.st === 'teen' ? (season === 'summer' ? 'tee' : 'hoodie') : season === 'summer' ? 'tee' : 'hoodie';
      const colors = sleep ? { top: shade(top, 0.35), top2: '#ffffff', bottom: shade(top, 0.35), blanket: x.st === 'teen' ? '#8a72a8' : '#e3a35a' }
        : { top, top2: shade(top, -0.15), bottom: x.st === 'teen' ? '#3d4a63' : '#5f7fa8', shoes: '#e9e4da' };
      const q = { who: 'kid', name: x.k.name, kind: x.st, age: x.a, look: x.k.look || {}, pose, t: 0, heightCm: kidHeight(x.a), weightKg: kidWeight(x.a),
        clothes: kind, colors, mood: clamp(((x.k.bond === undefined ? 70 : x.k.bond) - 45) / 40, -1, 1), seed: 13 + x.i, hold: null, glasses: false };
      put(q, f.sp, f.key);
    }
    // the pet
    const pet = P.pet;
    if (pet && L.others.cat) {
      const atDesk = !!heroSpot && heroSpot.pose === 'desk';
      let ck = catPlan(hourF, day, atDesk);
      if (ck === 'garden' && !(fam.garden && fam.light)) ck = 'sofa';
      const f = find(L.others.cat, ck) || ['catbed', 'bed', 'sill', 'walk', 'sofa'].map((k) => find(L.others.cat, k)).find((x) => x && L.others.cat[x.key] === x.sp);
      if (f) {
        const kind = pet.kind === 'dog' ? 'dog' : 'cat';
        const ageP = pet.since ? (S.hour - pet.since) / YEAR_H + 1 : 3;
        let pose = f.sp.pose;
        if (kind === 'dog' && (pose === 'loaf' || pose === 'keyboard')) pose = 'sleep';
        const q = { who: kind, name: pet.name, age: ageP, look: { kind, fur: (pet.look && pet.look.fur) || (kind === 'dog' ? 'brown' : 'tabby') }, pose, t: 0, mood: 0.5, seed: 5, hold: null };
        taken.push(f.sp);
        q.x = f.sp.x; q.y = f.sp.y; q.facing = f.sp.facing || 1; q.room = null; q.spot = f.key;
        out.push(q);
      }
    }
    // the parents, at their home
    if (L.others.mum || L.others.dad) {
      for (const who of ['mum', 'dad']) {
        if (!L.others[who]) continue;
        const f = find(L.others[who], parentPlan(who === 'mum', hourF, dow, day));
        if (!f) continue;
        const look = lookOf(who, S, 0);
        const top = PARENT_TOPS[who];
        const q = { who: 'parent', name: who, age: heroAge + (who === 'mum' ? 27 : 29), look, pose: f.sp.pose, t: 0,
          heightCm: who === 'mum' ? 163 : 176, weightKg: who === 'mum' ? 66 : 84, clothes: 'knit',
          colors: Object.assign(HeroArt.eraColors('knit', 2012), { top, top2: shade(top, -0.15) }), mood: 0.5, seed: who === 'mum' ? 31 : 37, hold: null, glasses: true };
        put(q, f.sp, f.key);
      }
    }
    return out;
  }

  // the clothes at home on an ordinary evening (a card's picture, render/vignettes-home.js): the partner's top of the
  // era as in household(), the i-th kid's own colour
  function dress(who, i, year, season, age) {
    if (who === 'partner') {
      const kind = year >= 2020 && year <= 2021 ? 'sweats' : season === 'summer' && year >= 2018 ? 'tee' : year >= 2030 ? 'knit' : 'hoodie';
      const top = topFor(PARTNER_TOPS, year);
      return { clothes: kind, colors: Object.assign(HeroArt.eraColors(kind, year), { top, top2: shade(top, -0.14) }) };
    }
    const top = KID_TOPS[(i || 0) % KID_TOPS.length];
    return { clothes: season === 'summer' ? 'tee' : 'hoodie', colors: { top, top2: shade(top, -0.15), bottom: (age || 0) >= 13 ? '#3d4a63' : '#5f7fa8', shoes: '#e9e4da' } };
  }

  return { draw, household, lookOf, stage, kidHeight, dress, WHO };
})();
