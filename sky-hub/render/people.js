'use strict';

// Sky Hub — render/people.js: the tiny people of the airport (spec/contracts.md § 6): passengers with their bags,
// business travellers in suits with a briefcase, tourists in bright shirts and sun hats with big suitcases, children,
// the ground workers in hi-vis vests with reflective bands and ear defenders, and the crews (pilots in dark uniforms
// and caps, cabin crew in their airline's colour, each with a small roller bag). A grown-up stands about 3.9 px tall
// at zoom 1 (taller than the 1.75 m true to the map's scale, so a figure reads as a person next to an aircraft ≈ 30 px
// long) and becomes a clear little person at zoom 2–3. Seen from the side, walking to the right: four frames of the
// legs and arms swinging; the renderer mirrors the drawing (c.scale(−1, 1)) for a person walking to the left.
// Drawn straight in canvas px round the feet (no projection). Pure drawing: the same picture for the same arguments.
// Loaded after render/art.js. Owner: session 2 · art track.
//
//   PeopleArt.person(c, kind, variant, frame, o)  kind: pax, business, tourist, child, worker, crew; variant 0..n
//                                                 (clothes, skin, hair, bags); frame 0..3 walking (0 and 2 the legs
//                                                 apart, 1 and 3 passing); o = { night } (optional, beyond the
//                                                 contract: darker clothes, the vests' bands still bright); origin = the feet
//   PeopleArt.BOX                                 { l, r, t, b } px round the feet that every figure stays inside
//   PeopleArt.KINDS                               the kinds

const PeopleArt = (() => {
  const KINDS = ['pax', 'business', 'tourist', 'child', 'worker', 'crew'];
  const SKIN = ['#f1c9a5', '#d9a07a', '#a8714a', '#6e4a32', '#f3d3b8', '#c58c62', '#e8b48e'];
  const HAIR = ['#2a1d14', '#6b4a2b', '#c9a15a', '#1a1a1a', '#8a5a3a', '#d8d0c0', '#4a2a1a'];
  const SHIRT = ['#3a6fb5', '#c8423a', '#2f8a5a', '#e8c23a', '#7a4a9a', '#e9e9e4', '#d8742a', '#4a5a6a'];
  const TROUSERS = ['#2c3e66', '#3a3a3e', '#6a5a46', '#28324a', '#4a4a4e', '#7a6a52'];
  const BRIGHT = ['#f05a8a', '#2ab0d8', '#f0a020', '#5ac85a', '#e8503a', '#8a5ae0'];
  const BAGS = ['#2c3e66', '#7a2e2e', '#3e5a3e', '#c9a23a', '#444a50', '#8a4a8a', '#d8742a'];
  const CREW = ['#1f2f5f', '#7a1530', '#0d4a6a', '#3a3a3e'];
  const BOX = { l: 2.6, r: 2.4, t: 4.8, b: 0.7 };

  const pick = (list, v, k) => list[((v | 0) * (k || 1) + (k || 0)) % list.length];
  function rect(c, x, y, w, h, col) { c.fillStyle = Art.tint(col); c.fillRect(x, y, w, h); }
  function seg(c, x0, y0, x1, y1, w, col) {
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
    c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = Art.tint(col); c.stroke();
  }
  function disc(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = Art.tint(col); c.fill(); }

  // one figure: k its size (1 a grown-up), the colours, and what it carries
  function figure(c, k, f, look) {
    const legLen = 1.6 * k, hip = -legLen, sh = hip - 1.35 * k, headY = sh - 0.5 * k, hr = 0.46 * k;
    // the legs: forward and back by frame (0 and 2 apart, 1 and 3 together)
    const sw = [0.5, 0.12, -0.5, -0.12][f & 3] * k, lw = 0.42 * k;
    const legs = look.shorts ? look.skin : look.legs;
    seg(c, 0, hip, -sw, -0.15 * k, lw, Art.shade(legs, -0.18));                     // the far leg
    if (look.shorts) seg(c, 0, hip, -sw * 0.45, hip + 0.55 * k, lw * 1.1, Art.shade(look.legs, -0.18));
    // the far arm
    const asw = -sw * 0.8;
    seg(c, 0, sh + 0.25 * k, asw * 0.9, sh + 1.15 * k, 0.32 * k, Art.shade(look.arms || look.body, -0.2));
    // a roller bag pulled behind, a backpack
    if (look.roller) {
      const bx = -1.55 * k, bw = 0.85 * k, bh = 1.15 * k * (look.rollerBig ? 1.3 : 1);
      seg(c, bx + bw * 0.6, -bh, -0.45 * k, sh + 1.15 * k, 0.14 * k, '#3a3d42');
      rect(c, bx, -bh - 0.1 * k, bw, bh, look.roller);
      rect(c, bx, -bh - 0.1 * k, bw * 0.3, bh, Art.shade(look.roller, 0.15));
      disc(c, bx + bw * 0.5, -0.08 * k, 0.12 * k, '#1d1f21');
    }
    if (look.backpack) rect(c, -0.95 * k, sh + 0.15 * k, 0.5 * k, 1.0 * k, look.backpack);
    seg(c, 0, hip, sw, -0.15 * k, lw, legs);                                       // the near leg
    if (look.shorts) seg(c, 0, hip, sw * 0.45, hip + 0.55 * k, lw * 1.1, look.legs);
    if (look.stripe) { rect(c, sw * 0.6 - 0.2 * k, hip + 1.0 * k, 0.4 * k, 0.16 * k, look.stripe); }
    // shoes
    disc(c, -sw + 0.12 * k, -0.12 * k, 0.2 * k, '#1d1f21'); disc(c, sw + 0.12 * k, -0.12 * k, 0.2 * k, '#1d1f21');
    // the body
    const bw = 1.0 * k;
    c.beginPath();
    c.moveTo(-bw / 2, hip + 0.1 * k); c.lineTo(-bw / 2 + 0.05 * k, sh + 0.12 * k); c.quadraticCurveTo(0, sh - 0.12 * k, bw / 2 - 0.05 * k, sh + 0.12 * k);
    c.lineTo(bw / 2, hip + 0.1 * k); c.closePath();
    c.fillStyle = Art.tint(look.body); c.fill();
    if (look.skirt) { c.beginPath(); c.moveTo(-bw / 2, hip + 0.1 * k); c.lineTo(bw / 2, hip + 0.1 * k); c.lineTo(bw * 0.62, hip + 0.75 * k); c.lineTo(-bw * 0.62, hip + 0.75 * k); c.closePath(); c.fillStyle = Art.tint(look.skirt); c.fill(); }
    if (look.vest) {
      rect(c, -bw / 2, sh + 0.15 * k, bw, hip - sh - 0.1 * k, look.vest);
      rect(c, -bw / 2, sh + 0.62 * k, bw, 0.18 * k, look.band);
      rect(c, -bw / 2, sh + 1.0 * k, bw, 0.18 * k, look.band);
    }
    if (look.collar) rect(c, -0.12 * k, sh + 0.02 * k, 0.24 * k, 0.4 * k, look.collar);
    if (look.tie) rect(c, -0.05 * k, sh + 0.2 * k, 0.1 * k, 0.5 * k, look.tie);
    // the near arm, with what the hand carries
    const hx = asw * -0.9 + 0.05 * k, hy = sh + 1.2 * k;
    seg(c, 0.05 * k, sh + 0.25 * k, hx, hy, 0.34 * k, look.arms || look.body);
    disc(c, hx, hy + 0.08 * k, 0.15 * k, look.skin);
    if (look.case) rect(c, hx - 0.4 * k, hy + 0.12 * k, 0.8 * k, 0.6 * k, look.case);
    // the head, the hair, a hat or a cap
    disc(c, 0.05 * k, headY, hr, look.skin);
    if (look.hair) { c.beginPath(); c.arc(0.05 * k, headY, hr, Math.PI * 0.95, Math.PI * 2.1); c.fillStyle = Art.tint(look.hair); c.fill(); }
    if (look.longHair) rect(c, -hr + 0.05 * k, headY - 0.1 * k, 0.42 * k, 0.75 * k, look.hair);
    if (look.hat) { rect(c, -0.75 * k, headY - 0.32 * k, 1.6 * k, 0.16 * k, look.hat); rect(c, -0.35 * k, headY - 0.68 * k, 0.8 * k, 0.4 * k, look.hat); }
    if (look.cap) { rect(c, -0.4 * k, headY - 0.6 * k, 0.9 * k, 0.34 * k, look.cap); rect(c, 0.3 * k, headY - 0.36 * k, 0.45 * k, 0.12 * k, '#1d1f21'); }
    if (look.ears) { disc(c, 0.05 * k, headY, 0.2 * k, look.ears); seg(c, 0.05 * k - hr, headY - 0.1 * k, 0.05 * k + hr, headY - 0.1 * k, 0.12 * k, look.ears); }
  }

  function lookOf(kind, v) {
    v = Math.abs(v | 0);
    const skin = pick(SKIN, v, 3), hair = pick(HAIR, v, 5);
    switch (kind) {
      case 'business':
        return { skin, hair, body: pick(['#2a3242', '#3a3a3e', '#1f2f4a', '#4a4a52'], v), legs: pick(['#2a3242', '#3a3a3e', '#1f2f4a', '#4a4a52'], v),
          collar: '#f4f4f2', tie: pick(['#8a1a2a', '#1a3a7a', '#2a5a3a'], v), case: '#3a2a1e', roller: v % 3 === 2 ? '#2a2d31' : null, longHair: v % 4 === 1 };
      case 'tourist':
        return { skin, hair, body: pick(BRIGHT, v, 1), legs: pick(['#e9e2cf', '#6a8ab0', '#d8c8a0', '#3a6fb5'], v), shorts: true,
          hat: v % 2 ? '#e8d8a0' : null, roller: pick(['#e8503a', '#2ab0d8', '#f0a020', '#8a5ae0', '#5ac85a'], v, 2), rollerBig: true,
          backpack: v % 3 === 0 ? '#3a5a8a' : null, longHair: v % 3 === 1 };
      case 'child':
        return { k: 0.66, skin, hair, body: pick(BRIGHT, v, 2), legs: pick(['#2c3e66', '#e8503a', '#3a6fb5', '#5a4a8a'], v), backpack: pick(['#f05a8a', '#2ab0d8', '#f0a020', '#5ac85a'], v), longHair: v % 2 === 0 };
      case 'worker':
        return { skin, hair: null, body: '#2f3640', legs: '#2f3640', arms: '#2f3640', vest: v % 2 ? '#ff7a1a' : '#e4f01a', band: '#d8dde2',
          stripe: '#d8dde2', ears: v % 3 === 0 ? '#e0b020' : null, cap: v % 3 === 1 ? '#2f3640' : null };
      case 'crew':
        if (v % 2 === 0) return { skin, hair, body: '#1f2533', legs: '#1f2533', collar: '#f4f4f2', tie: '#1f2533', cap: '#1f2533', roller: '#2a2d31' };
        return { skin, hair, body: pick(CREW, v >> 1), legs: '#2a2a2e', skirt: pick(CREW, v >> 1), collar: '#f4f4f2', roller: '#2a2d31', longHair: true };
      default:
        return { skin, hair, body: pick(SHIRT, v, 1), legs: pick(TROUSERS, v, 1), roller: v % 2 === 0 ? pick(BAGS, v, 3) : null,
          backpack: v % 2 === 1 ? pick(BAGS, v, 1) : null, longHair: v % 3 === 2 };
    }
  }

  function person(c, kind, variant, frame, o) {
    const look = lookOf(KINDS.includes(kind) ? kind : 'pax', variant);
    const night = !!(o && o.night);
    const was = Art.setNight(night);
    if (night && look.band) { look.band = Art.lit('#f4f6f8'); look.stripe = Art.lit('#f4f6f8'); look.vest = Art.lit(Art.mix(look.vest, '#121a2c', 0.3)); }
    try {
      figure(c, look.k || 1, (frame | 0) & 3, look);
    } finally {
      Art.setNight(was);
    }
  }

  return { person, BOX, KINDS };
})();
