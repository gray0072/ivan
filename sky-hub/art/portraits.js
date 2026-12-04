'use strict';

// Sky Hub — art/portraits.js: the faces of the airport's people (spec/contracts.md § 8) — the department chiefs who
// come in pairs of candidates, the duty officers, the union's spokesperson, the staff in the night report. Friendly,
// readable head-and-shoulders portraits in the game's flat style (no outlines, two or three tones a shape, not
// caricatures): any age 20–65 (grey hair, a receding hairline, lines round the eyes and mouth), either gender, eight
// skin tones, eighteen hair styles (and a headscarf), glasses, beards, the outfit of the role — a suit for a chief,
// the uniform of security and passport control, hi-vis for ground handling, a hoodie or an overshirt and a lanyard for
// IT, casual clothes, the turnout coat and helmet of a firefighter — and the mood −1..1 in the brows, eyes and mouth.
// Pure drawing: the same picture for the same descriptor; reads at 48 px and looks good at 160 px. No names: those
// come from data later. No dependency on other files (its own colour helpers), so ui/ can load it anywhere.
// Owner: sessions 3–4 · art track.
//
//   PortraitArt.draw(canvas, p, box)   a portrait filling the canvas (or a context: its canvas; or box = { x, y, w, h }
//       of the context, beyond the contract); p = { seed, gender: 'f'|'m', age (20–65), skin, hair, hairColor,
//       glasses, beard, outfit, mood (−1..1) } — any field missing is picked from the seed; → the full descriptor.
//       skin: an index 0..7 (light → dark) or '#rrggbb'; hair: one of PortraitArt.STYLES (f: long bob bun ponytail
//       wavy pixie curly afro scarf · m: short crop side curly buzz receding bald afro long); hairColor '#rrggbb';
//       glasses false | 'round' | 'square' (true = square); beard false | 'stubble' | 'full' | 'moustache' | 'goatee'.
//       Beyond the contract: p.bg — the background ('#rrggbb', or 'none' for a transparent one; by outfit when absent).
//   PortraitArt.random(seed, country)  a full descriptor with looks typical of the country (se no fi is es gr) but
//       varied: skin, hair colour and style, beards, glasses, age; a random outfit and mood the caller may override
//   PortraitArt.full(p)                the descriptor with its missing fields picked from the seed (as draw does)
//   PortraitArt.canvas(p, size)        a cached size × size canvas of the portrait (the last 160 kept)
//   PortraitArt.OUTFITS, STYLES, SKIN, BEARDS

const PortraitArt = (() => {
  const OUTFITS = ['suit', 'uniform', 'hivis', 'it', 'casual', 'firefighter'];
  // skin tones, light to dark
  const SKIN = ['#f6dac6', '#efc6a6', '#e0ad87', '#c99370', '#ad7652', '#8c5a3b', '#6b432c', '#4d301f'];
  const HAIR = { black: '#201b19', dark: '#3a2a20', brown: '#5c3f2b', light: '#8a6642', blond: '#c09656', pale: '#dcc38c', red: '#a24e28', auburn: '#6e3020' };
  const STYLES = { f: ['long', 'bob', 'bun', 'ponytail', 'wavy', 'pixie', 'curly', 'afro', 'scarf'], m: ['short', 'crop', 'side', 'curly', 'buzz', 'receding', 'bald', 'afro', 'long'] };
  const BEARDS = ['stubble', 'full', 'moustache', 'goatee'];
  // the looks of each country's people: skin tones and hair colours with their weights, how many men wear a beard,
  // how often a headscarf is seen
  const NORDIC = {
    skin: [[0, 28], [1, 30], [2, 18], [3, 9], [4, 6], [5, 4], [6, 3], [7, 2]],
    hair: [['pale', 16], ['blond', 22], ['light', 24], ['brown', 18], ['dark', 11], ['black', 4], ['red', 3], ['auburn', 2]],
    beard: 0.4, scarf: 3
  };
  const LOOKS = {
    se: NORDIC,
    no: Object.assign({}, NORDIC, { beard: 0.45 }),
    fi: Object.assign({}, NORDIC, { hair: [['pale', 22], ['blond', 24], ['light', 24], ['brown', 16], ['dark', 9], ['black', 3], ['red', 1], ['auburn', 1]], skin: [[0, 32], [1, 32], [2, 18], [3, 8], [4, 4], [5, 3], [6, 2], [7, 1]], scarf: 2 }),
    is: { skin: [[0, 36], [1, 32], [2, 16], [3, 7], [4, 4], [5, 2], [6, 2], [7, 1]], hair: [['pale', 14], ['blond', 20], ['light', 22], ['brown', 18], ['dark', 10], ['black', 3], ['red', 9], ['auburn', 4]], beard: 0.5, scarf: 1 },
    es: { skin: [[0, 5], [1, 20], [2, 30], [3, 25], [4, 10], [5, 5], [6, 3], [7, 2]], hair: [['black', 30], ['dark', 38], ['brown', 20], ['light', 7], ['blond', 3], ['auburn', 2]], beard: 0.42, scarf: 1 },
    gr: { skin: [[0, 4], [1, 20], [2, 32], [3, 26], [4, 10], [5, 4], [6, 2], [7, 2]], hair: [['black', 40], ['dark', 36], ['brown', 16], ['light', 5], ['blond', 2], ['auburn', 1]], beard: 0.5, scarf: 1 }
  };
  const BG = { suit: '#d8e1eb', uniform: '#d3dded', hivis: '#ece2cc', it: '#d6e7de', casual: '#f0e0d2', firefighter: '#f0d6cf' };

  // ---------- colours ----------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const RGB = new Map();
  function rgb(c) {
    let v = RGB.get(c);
    if (!v) { const n = parseInt(c.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; RGB.set(c, v); }
    return v;
  }
  const hex = (r, g, b) => '#' + ((1 << 24) | (clamp(Math.round(r), 0, 255) << 16) | (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255)).toString(16).slice(1);
  function mix(a, b, t) { const p = rgb(a), q = rgb(b); return hex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); }
  const shade = (c, k) => (k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k));
  const rgba = (c, a) => { const p = rgb(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; };
  const lum = (c) => { const p = rgb(c); return 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]; };

  // ---------- the seed ----------
  // a number in [0, 1) for the seed and a key: each field has its own, so fixing one field leaves the others alone
  function hash(seed, key) {
    let h = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193) >>> 0;
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  function seedOf(s) {
    if (typeof s === 'number' && isFinite(s)) return s | 0;
    const t = String(s == null ? '' : s);
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    return h | 0;
  }
  const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
  function weighted(table, r) {
    let s = 0;
    for (const e of table) s += e[1];
    let x = r * s;
    for (const e of table) { x -= e[1]; if (x < 0) return e[0]; }
    return table[table.length - 1][0];
  }
  const skinHex = (s) => (typeof s === 'number' ? SKIN[clamp(Math.round(s), 0, SKIN.length - 1)] : typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? s : SKIN[2]);
  function skinIndex(s) {
    if (typeof s === 'number') return clamp(Math.round(s), 0, SKIN.length - 1);
    const L = lum(skinHex(s));
    let best = 0;
    SKIN.forEach((c, i) => { if (Math.abs(lum(c) - L) < Math.abs(lum(SKIN[best]) - L)) best = i; });
    return best;
  }
  // a hair style for the gender and age; darker skin brings curls and afros; scarf: the weight of a headscarf
  function styleFor(gender, age, si, r, scarf) {
    const old = age > 45, curly = si >= 5;
    const t = gender === 'f'
      ? [['long', old ? 10 : 20], ['bob', old ? 20 : 15], ['bun', 12], ['ponytail', old ? 6 : 14], ['wavy', 13], ['pixie', old ? 14 : 8], ['curly', curly ? 14 : 7], ['afro', curly ? 14 : 1], ['scarf', scarf == null ? 2 : scarf]]
      : [['short', 26], ['crop', 14], ['side', old ? 10 : 18], ['curly', curly ? 12 : 6], ['buzz', curly ? 18 : 9], ['receding', age > 40 ? 18 : 2], ['bald', age > 45 ? 14 : 2], ['afro', curly ? 10 : 1], ['long', 3]];
    return weighted(t, r);
  }
  // grey comes with age (less often for women, who dye it more)
  function greyed(col, age, gender, r) {
    if (age < 38) return col;
    const g = Math.min(1, (age - 38) / 25) * (0.3 + 0.8 * r) * (gender === 'f' ? 0.55 : 1);
    return g < 0.08 ? col : mix(col, g > 0.8 ? '#dcd9d2' : '#a9a7a3', Math.min(0.92, g));
  }

  // the descriptor with every missing field picked from the seed
  function full(p) {
    p = p || {};
    const seed = seedOf(p.seed), r = (k) => hash(seed, k);
    const gender = p.gender === 'f' || p.gender === 'm' ? p.gender : r('gender') < 0.5 ? 'f' : 'm';
    const age = p.age != null && isFinite(p.age) ? clamp(Math.round(p.age), 20, 65) : 21 + Math.floor(r('age') * 44);
    const skin = p.skin != null ? p.skin : SKIN[Math.floor(r('skin') * SKIN.length)];
    const si = skinIndex(skin);
    const styles = STYLES[gender].concat(STYLES[gender === 'f' ? 'm' : 'f']);
    const hair = styles.includes(p.hair) ? p.hair : styleFor(gender, age, si, r('hair'));
    const hairColor = typeof p.hairColor === 'string' && /^#[0-9a-f]{6}$/i.test(p.hairColor) ? p.hairColor
      : greyed(HAIR[weighted(si >= 4 ? [['black', 60], ['dark', 35], ['brown', 5]] : NORDIC.hair.concat(LOOKS.es.hair), r('hairColor'))], age, gender, r('grey'));
    const glasses = p.glasses != null ? (p.glasses === true ? 'square' : p.glasses === 'round' || p.glasses === 'square' ? p.glasses : false)
      : r('glasses') < 0.14 + (age - 20) / 150 ? (r('frame') < 0.45 ? 'round' : 'square') : false;
    const beard = p.beard != null ? (BEARDS.includes(p.beard) ? p.beard : p.beard === true ? 'full' : false)
      : gender === 'm' && r('beard') < 0.38 ? weighted([['stubble', 35], ['full', 30], ['moustache', 12], ['goatee', 23]], r('beardKind')) : false;
    const outfit = OUTFITS.includes(p.outfit) ? p.outfit : pick(OUTFITS, r('outfit'));
    const mood = p.mood != null && isFinite(p.mood) ? clamp(+p.mood, -1, 1) : Math.round((r('mood') * 1.6 - 0.6) * 100) / 100;
    const d = { seed, gender, age, skin, hair, hairColor, glasses, beard, outfit, mood };
    if (p.bg !== undefined) d.bg = p.bg;
    return d;
  }

  // looks typical of the country's people, varied
  function random(seed, country) {
    const L = LOOKS[country] || NORDIC;
    seed = seedOf(seed);
    const r = (k) => hash(seed, 'country.' + k);
    const gender = r('g') < 0.5 ? 'f' : 'm';
    const age = 22 + Math.floor(Math.pow(r('a'), 1.15) * 43);
    const si = weighted(L.skin, r('s'));
    const hc = si >= 4 ? weighted([['black', 60], ['dark', 35], ['brown', 5]], r('h')) : weighted(L.hair, r('h'));
    const hair = styleFor(gender, age, si, r('st'), L.scarf);
    const beard = gender === 'm' && r('b') < L.beard ? weighted([['stubble', 35], ['full', 30], ['moustache', 12], ['goatee', 23]], r('bk')) : false;
    const glasses = r('gl') < 0.14 + (age - 20) / 150 ? (r('gf') < 0.45 ? 'round' : 'square') : false;
    return full({
      seed, gender, age, skin: SKIN[si], hair, hairColor: greyed(HAIR[hc], age, gender, r('gr')), glasses, beard,
      outfit: pick(OUTFITS, r('o')), mood: Math.round((r('m') * 1.6 - 0.6) * 100) / 100
    });
  }

  // ---------- drawing (a 100 × 100 frame, the shoulders at the bottom edge) ----------
  let px = 1;                                   // one canvas px in frame units (a line is never thinner)
  const lw = (u) => Math.max(u, px * 0.9);
  function poly(g, pts, fill) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fillStyle = fill; g.fill();
  }
  function ell(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
  function stroke(g, col, w) { g.lineWidth = lw(w); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
  const mirror = (pts) => pts.map(([x, y]) => [100 - x, y]);
  const both = (g, pts, fill) => { poly(g, pts, fill); poly(g, mirror(pts), fill); };

  const faceW = (d) => (d.gender === 'm' ? 16.6 : 15.8);
  function facePath(g, d) {
    const m = d.gender === 'm', W = faceW(d), J = m ? 12.6 : 10.9, C = m ? 5.4 : 3.7, cy = m ? 66.6 : 65.9;
    g.beginPath();
    g.moveTo(50, 24);
    g.bezierCurveTo(50 + W * 0.62, 24, 50 + W, 30, 50 + W, 40);
    g.bezierCurveTo(50 + W, 50, 50 + J + 2.6, 58.5, 50 + C + 2.4, cy - 1.3);
    g.quadraticCurveTo(50, cy + 1.3, 50 - C - 2.4, cy - 1.3);
    g.bezierCurveTo(50 - J - 2.6, 58.5, 50 - W, 50, 50 - W, 40);
    g.bezierCurveTo(50 - W, 30, 50 - W * 0.62, 24, 50, 24);
    g.closePath();
  }
  function torsoPath(g, d) {
    const s = d.gender === 'm' ? 35 : 31.5;
    g.beginPath();
    g.moveTo(50 - s - 7, 101);
    g.bezierCurveTo(50 - s - 6, 90, 50 - s - 2, 82, 50 - s + 6, 79.5);
    g.bezierCurveTo(50 - 20, 76.6, 50 - 14, 75, 50 - 11, 73.5);
    g.lineTo(50 + 11, 73.5);
    g.bezierCurveTo(50 + 14, 75, 50 + 20, 76.6, 50 + s - 6, 79.5);
    g.bezierCurveTo(50 + s + 2, 82, 50 + s + 6, 90, 50 + s + 7, 101);
    g.closePath();
  }

  // ---------- clothes ----------
  function clothes(d) {
    const r = (k) => hash(d.seed, 'clothes.' + k);
    return {
      r,
      jacket: pick(['#2b3445', '#353a44', '#4b5160', '#22304a', '#5a4b42', '#3c4654', '#6b6f78'], r('jacket')),
      shirt: pick(['#f4f4f2', '#dbe8f5', '#f1e4e6', '#ffffff', '#e8efe0'], r('shirt')),
      blouse: pick(['#f4f1ea', '#e9d6d0', '#d4e3f1', '#c8ddd2', '#f0e2bc', '#ffffff'], r('blouse')),
      tie: pick(['#7a2430', '#2d4f8a', '#3a6a4a', '#8a6a2a', '#5a2d6a', '#2a2e38'], r('tie')),
      bright: pick(['#c8553d', '#3d7ab8', '#5b9a5b', '#e0a93a', '#8a5aa8', '#2e8a8a', '#d6d2c6', '#c76b8f', '#e07848', '#4a5a78'], r('bright')),
      hoodie: pick(['#3b4250', '#2e3b55', '#5a6b4a', '#6b2e3a', '#4a4f5a', '#2f5d62', '#7a7f88', '#1f2328'], r('hoodie')),
      tee: pick(['#f0f0ec', '#2a2c30', '#7a8088', '#3d6a9a', '#a33a3a'], r('tee')),
      check: pick(['#9a3a32', '#3a5a8a', '#4a6a3a', '#6a6a72', '#8a6a3a'], r('check')),
      lanyard: pick(['#2a6ad0', '#d03a3a', '#2a9a6a', '#e0a020', '#6a3ab0'], r('lanyard'))
    };
  }
  function collarPoints(g, col) {
    both(g, [[42.2, 73.2], [49.6, 77.6], [46.2, 82.6]], shade(col, -0.06));
  }
  function tie(g, col) {
    poly(g, [[48, 77.2], [52, 77.2], [51.3, 80.8], [48.7, 80.8]], shade(col, -0.1));
    poly(g, [[48.7, 80.6], [51.3, 80.6], [53.1, 95.5], [50, 99], [46.9, 95.5]], col);
  }
  function lanyard(g, col, y) {
    g.beginPath(); g.moveTo(43.6, 74); g.lineTo(49, y); g.moveTo(56.4, 74); g.lineTo(51, y); stroke(g, col, 1.3);
    poly(g, [[45.5, y], [54.5, y], [54.5, y + 11], [45.5, y + 11]], '#f6f6f2');
    poly(g, [[45.5, y], [54.5, y], [54.5, y + 2.6], [45.5, y + 2.6]], col);
    poly(g, [[47, y + 4.2], [50.5, y + 4.2], [50.5, y + 7.8], [47, y + 7.8]], '#b9c2cc');
  }
  // clip to the torso and draw inside it (bands across the clothes)
  function inTorso(g, d, fn) { g.save(); torsoPath(g, d); g.clip(); fn(); g.restore(); }

  function outfit(g, d, skin) {
    const C = clothes(d), f = d.gender === 'f', neck = shade(skin, -0.1);
    const fill = (col) => { torsoPath(g, d); g.fillStyle = col; g.fill(); };
    if (d.outfit === 'suit') {
      const J = C.jacket;
      fill(J);
      if (f) {
        poly(g, [[41, 73.5], [59, 73.5], [55, 92], [50, 97], [45, 92]], C.blouse);
        poly(g, [[44.6, 73.5], [55.4, 73.5], [50, 84]], neck);
        if (C.r('necklace') < 0.55) { g.beginPath(); g.moveTo(44.8, 74.5); g.quadraticCurveTo(50, 83.5, 55.2, 74.5); stroke(g, '#d9b45a', 0.55); ell(g, 50, 80.6, 0.9, 0.9, '#d9b45a'); }
      } else {
        poly(g, [[41, 73.5], [59, 73.5], [54.5, 94], [50, 98], [45.5, 94]], C.shirt);
        collarPoints(g, C.shirt);
        if (C.r('tie') < 0.8) tie(g, C.tie);
        else poly(g, [[45.2, 73.6], [54.8, 73.6], [50, 80]], neck);
      }
      // the lapels
      const lap = shade(J, 0.07);
      both(g, [[38.2, 74.2], [41.6, 73.8], [44.2, 81], [50, 98.5], [46.3, 98.5], [39.5, 83.5], [41.6, 80.5], [37.4, 77.5]], lap);
      g.beginPath(); g.moveTo(41.6, 73.8); g.lineTo(44.2, 81); g.lineTo(50, 98.5); g.moveTo(58.4, 73.8); g.lineTo(55.8, 81); g.lineTo(50, 98.5); stroke(g, shade(J, -0.3), 0.5);
      if (C.r('pocket') < 0.4) poly(g, [[64.2, 88.6], [69.2, 87.6], [68.4, 90.2], [66.2, 89.4]], '#f4f4f2');
      if (C.r('badge') < 0.25) poly(g, [[31.6, 87], [37.4, 86.6], [37.6, 89.2], [31.8, 89.6]], '#e9e6dc');
    } else if (d.outfit === 'uniform') {
      const navy = pick(['#1f2c48', '#26324a', '#1c2636'], C.r('navy')), shirt = pick(['#c6daee', '#e6ecf2', '#b7cde6'], C.r('ushirt'));
      const sweater = C.r('sweater') < 0.4;
      if (sweater) {
        fill(navy);
        poly(g, [[42.5, 73.5], [57.5, 73.5], [50, 87]], shirt);
        collarPoints(g, shirt);
        tie(g, '#1a2233');
        g.beginPath(); g.moveTo(42.5, 73.5); g.lineTo(50, 87); g.lineTo(57.5, 73.5); stroke(g, shade(navy, 0.15), 1.1);
      } else {
        fill(shirt);
        collarPoints(g, shirt);
        if (!f || C.r('utie') < 0.4) tie(g, navy);
        else poly(g, [[45.2, 73.6], [54.8, 73.6], [50, 80]], neck);
        // pockets with flaps
        for (const x of [31, 59]) { poly(g, [[x, 88], [x + 10, 88], [x + 10, 90.2], [x, 90.2]], shade(shirt, -0.12)); g.beginPath(); g.moveTo(x, 90.2); g.lineTo(x, 101); g.moveTo(x + 10, 90.2); g.lineTo(x + 10, 101); stroke(g, shade(shirt, -0.12), 0.5); }
      }
      // epaulettes with their stripes, the shoulder patch, the badge
      const ep = sweater ? shade(navy, 0.12) : navy, stripe = C.r('stripe') < 0.5 ? '#d8b75a' : '#c9ced6';
      both(g, [[23.5, 81.2], [36.8, 76.4], [37.6, 78.8], [24.6, 84]], ep);
      for (const k of [0.45, 0.7]) { const x0 = 23.5 + 13.3 * k, y0 = 81.2 - 4.8 * k; g.beginPath(); g.moveTo(x0, y0 + 0.3); g.lineTo(x0 + 0.9, y0 + 2.6); g.moveTo(100 - x0, y0 + 0.3); g.lineTo(100 - x0 - 0.9, y0 + 2.6); stroke(g, stripe, 0.7); }
      ell(g, 13.6, 92, 3.4, 4, navy); ell(g, 13.6, 92, 2.2, 2.7, '#d8b75a'); ell(g, 13.6, 92, 1.4, 1.8, navy);
      poly(g, [[62.4, 86.5], [67.6, 86.5], [67.6, 90.5], [65, 92.8], [62.4, 90.5]], '#c9ced6');
      poly(g, [[63.6, 87.6], [66.4, 87.6], [66.4, 90.1], [65, 91.3], [63.6, 90.1]], '#d8b75a');
      if (!sweater || C.r('name') < 0.5) poly(g, [[33, 86.6], [41, 86.6], [41, 88.6], [33, 88.6]], sweater ? '#c9ced6' : navy);
    } else if (d.outfit === 'hivis') {
      const under = pick(['#2a3140', '#3a3d44', '#1f3a5a', '#4a4a4a'], C.r('under'));
      const vest = C.r('vest') < 0.6 ? pick(['#d4ec2e', '#e4f03a'], C.r('vy')) : pick(['#ff8a1e', '#f57b20'], C.r('vo'));
      fill(under);
      g.beginPath(); g.moveTo(39.5, 73.8); g.quadraticCurveTo(50, 80.5, 60.5, 73.8); stroke(g, shade(under, 0.2), 1.2);
      inTorso(g, d, () => {
        const L = [[31.5, 76.4], [40, 74.2], [45, 86], [47.2, 101], [12, 101], [15, 92], [22, 86], [28, 80]];
        both(g, L, vest);
        // reflective bands: over the shoulders and two round the body
        const band = '#d8dde2', edge = shade(vest, -0.18);
        both(g, [[34.2, 75.7], [38.6, 74.6], [43.6, 101], [39, 101]], band);
        for (const y of [90, 97]) {
          g.save(); g.beginPath(); g.moveTo(L[0][0], L[0][1]); L.forEach((p) => g.lineTo(p[0], p[1])); g.closePath();
          const R = mirror(L); g.moveTo(R[0][0], R[0][1]); R.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.clip();
          poly(g, [[0, y - 0.6], [100, y - 0.6], [100, y + 3.4], [0, y + 3.4]], edge);
          poly(g, [[0, y], [100, y], [100, y + 2.8], [0, y + 2.8]], band);
          g.restore();
        }
      });
      // ear defenders round the neck
      if (C.r('ears') < 0.5) {
        const cup = pick(['#d23a2a', '#e8c020', '#2a8a4a', '#3a3e46'], C.r('cup'));
        g.beginPath(); g.moveTo(38.6, 72); g.quadraticCurveTo(50, 84, 61.4, 72); stroke(g, '#2a2c30', 1.6);
        for (const x of [38.4, 61.6]) { ell(g, x, 74.6, 4, 4.8, cup); ell(g, x, 74.6, 2.4, 3, shade(cup, -0.25)); }
      }
    } else if (d.outfit === 'it') {
      if (C.r('hoodie') < 0.55) {
        const H = C.hoodie;
        fill(H);
        // the hood lying round the neck, its strings
        poly(g, [[35.5, 74.6], [39.6, 69.6], [44, 72.6], [50, 77.4], [56, 72.6], [60.4, 69.6], [64.5, 74.6], [58.6, 79.8], [50, 83], [41.4, 79.8]], shade(H, 0.1));
        poly(g, [[44, 72.6], [50, 77.4], [56, 72.6], [55, 75.6], [50, 79.4], [45, 75.6]], shade(H, -0.25));
        g.beginPath(); g.moveTo(46.6, 79); g.lineTo(45.6, 93); g.moveTo(53.4, 79); g.lineTo(54.4, 91); stroke(g, '#ecebe6', 0.8);
        ell(g, 45.6, 93.4, 0.7, 1.2, '#9aa0a8'); ell(g, 54.4, 91.4, 0.7, 1.2, '#9aa0a8');
        if (C.r('pouch') < 0.6) { g.beginPath(); g.moveTo(30, 101); g.lineTo(34, 96); g.lineTo(66, 96); g.lineTo(70, 101); stroke(g, shade(H, -0.2), 0.6); }
      } else {
        fill(C.tee);
        g.beginPath(); g.moveTo(40.4, 73.8); g.quadraticCurveTo(50, 80.6, 59.6, 73.8); stroke(g, shade(C.tee, C.tee === '#2a2c30' ? 0.2 : -0.15), 1.2);
        // an open overshirt in checks
        inTorso(g, d, () => {
          const L = [[36, 74.6], [41.6, 75.6], [44, 85], [44.6, 101], [10, 101], [14, 90], [24, 81]];
          both(g, L, C.check);
          g.save();
          g.beginPath(); g.moveTo(L[0][0], L[0][1]); L.forEach((p) => g.lineTo(p[0], p[1])); g.closePath();
          const R = mirror(L); g.moveTo(R[0][0], R[0][1]); R.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.clip();
          g.beginPath();
          for (let x = 4; x < 100; x += 6) { g.moveTo(x, 70); g.lineTo(x, 101); }
          for (let y = 76; y < 101; y += 6) { g.moveTo(0, y); g.lineTo(100, y); }
          stroke(g, rgba(shade(C.check, -0.35), 0.55), 1.3);
          g.beginPath();
          for (let x = 7; x < 100; x += 6) { g.moveTo(x, 70); g.lineTo(x, 101); }
          stroke(g, rgba(shade(C.check, 0.35), 0.35), 0.6);
          g.restore();
          both(g, [[36, 74.6], [41.6, 75.6], [43, 80.6], [38.6, 81.6]], shade(C.check, -0.12));
        });
        lanyard(g, C.lanyard, 90);
      }
    } else if (d.outfit === 'firefighter') {
      const coat = pick(['#2b3242', '#2b3242', '#b8955a', '#26282c'], C.r('coat'));
      fill(coat);
      inTorso(g, d, () => {
        for (const y of [87, 97]) {
          poly(g, [[0, y], [100, y], [100, y + 4.6], [0, y + 4.6]], '#e6dd3a');
          poly(g, [[0, y + 1.5], [100, y + 1.5], [100, y + 3.1], [0, y + 3.1]], '#d6dbe0');
        }
        poly(g, [[48.2, 76], [51.8, 76], [51.8, 101], [48.2, 101]], shade(coat, -0.18));
        for (const y of [82, 93]) ell(g, 50, y, 0.9, 0.9, '#9aa0a8');
      });
      // the high collar standing round the neck
      const col = shade(coat, 0.08);
      both(g, [[37.6, 69.4], [44.6, 70.6], [46.4, 79], [38.6, 79.6], [36.4, 75]], col);
      g.beginPath(); g.moveTo(44.6, 70.6); g.lineTo(46.4, 79); g.moveTo(55.4, 70.6); g.lineTo(53.6, 79); stroke(g, shade(coat, -0.3), 0.5);
    } else {   // casual
      const B = C.bright, kind = f && C.r('card') < 0.4 ? 'cardigan' : C.r('kind') < 0.45 ? 'knit' : C.r('kind') < 0.75 ? 'polo' : 'tee';
      if (kind === 'cardigan') {
        fill(C.blouse);
        poly(g, [[43.6, 73.5], [56.4, 73.5], [50, 81]], neck);
        inTorso(g, d, () => both(g, [[38, 74.4], [42.4, 75], [47.4, 101], [10, 101], [14, 90], [26, 80]], B));
        both(g, [[42.4, 75], [43.6, 76], [48.4, 101], [47.4, 101]], shade(B, -0.18));
      } else if (kind === 'knit') {
        fill(B);
        if (C.r('collar') < 0.5) collarPoints(g, C.shirt);
        g.beginPath(); g.moveTo(39.6, 74); g.quadraticCurveTo(50, 81.5, 60.4, 74); stroke(g, shade(B, -0.14), 2.4);
        g.beginPath();
        for (let x = 6; x < 96; x += 4.4) { g.moveTo(x, 86); g.lineTo(x + 1.2, 101); }
        g.save(); torsoPath(g, d); g.clip(); stroke(g, rgba(shade(B, -0.2), 0.35), 0.7); g.restore();
      } else if (kind === 'polo') {
        fill(B);
        both(g, [[40.6, 73], [49.4, 76.6], [45.6, 80.6], [39.4, 77]], shade(B, 0.12));
        poly(g, [[48.6, 76.6], [51.4, 76.6], [51.4, 87], [48.6, 87]], shade(B, -0.12));
        ell(g, 50, 80, 0.6, 0.6, '#f4f4f0'); ell(g, 50, 84, 0.6, 0.6, '#f4f4f0');
      } else {
        fill(B);
        g.beginPath(); g.moveTo(40.4, 73.8); g.quadraticCurveTo(50, 80.6, 59.6, 73.8); stroke(g, shade(B, -0.15), 1.2);
        if (C.r('print') < 0.5) { ell(g, 50, 93, 7, 4.4, shade(B, 0.25)); ell(g, 50, 93, 4, 2.4, shade(B, -0.15)); }
      }
    }
  }

  // ---------- hair ----------
  // the cap of hair over the top of the head: begins a path at the left side (y = sideY) round the top to the right;
  // the caller continues along the hairline back to the left and fills
  function capOuter(g, d, vol, sideY) {
    const W = faceW(d) + 1.1 + vol * 0.45, top = 21.5 - vol;
    g.beginPath();
    g.moveTo(50 - W + 0.6, sideY);
    g.bezierCurveTo(50 - W - 0.4, 34 - vol * 0.3, 50 - W * 0.82, top, 50, top);
    g.bezierCurveTo(50 + W * 0.82, top, 50 + W + 0.4, 34 - vol * 0.3, 50 + W - 0.6, sideY);
  }
  const LONG = ['long', 'wavy', 'bob', 'scarf'];
  // what hangs behind the head and the neck (drawn before the body)
  function hairBack(g, d, col) {
    const back = shade(col, -0.14);
    if (d.hair === 'long' || d.hair === 'wavy') {
      g.beginPath(); g.moveTo(50, 19);
      g.bezierCurveTo(66, 19, 71.5, 30, 72, 46); g.bezierCurveTo(72.5, 60, 71, 70, 68, 80);
      g.lineTo(32, 80); g.bezierCurveTo(29, 70, 27.5, 60, 28, 46); g.bezierCurveTo(28.5, 30, 34, 19, 50, 19);
      g.fillStyle = back; g.fill();
    } else if (d.hair === 'bob') {
      g.beginPath(); g.moveTo(50, 19);
      g.bezierCurveTo(66, 19, 71.5, 30, 71.6, 46); g.bezierCurveTo(71.7, 56, 71, 62, 68.6, 65.2);
      g.lineTo(31.4, 65.2); g.bezierCurveTo(29, 62, 28.3, 56, 28.4, 46); g.bezierCurveTo(28.5, 30, 34, 19, 50, 19);
      g.fillStyle = back; g.fill();
    } else if (d.hair === 'bun') {
      ell(g, 50, 16.6, 6.8, 6.2, shade(col, -0.05));
      g.beginPath(); g.arc(50, 16.6, 4, Math.PI * 1.1, Math.PI * 1.7); stroke(g, rgba(shade(col, -0.35), 0.6), 0.6);
    } else if (d.hair === 'ponytail') {
      g.beginPath(); g.moveTo(60, 24);
      g.bezierCurveTo(72, 26, 74, 44, 71, 58); g.bezierCurveTo(69.6, 66, 67, 72, 64, 77);
      g.quadraticCurveTo(62.6, 66, 63.4, 56); g.bezierCurveTo(64.2, 44, 62, 32, 57, 27); g.closePath();
      g.fillStyle = back; g.fill();
    } else if (d.hair === 'afro') {
      const R = d.gender === 'f' ? 25 : 23.5;
      g.fillStyle = col;
      g.beginPath(); g.arc(50, 37, R, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 16; i++) {
        const a = Math.PI * (0.9 + i * 1.2 / 15);
        g.beginPath(); g.arc(50 + Math.cos(a) * R, 37 + Math.sin(a) * R * 0.98, 4.2, 0, Math.PI * 2); g.fill();
      }
    }
  }
  // locks lying over the shoulders (drawn after the body, before the face)
  function hairStrands(g, d, col) {
    if (d.hair !== 'long' && d.hair !== 'wavy') return;
    const wave = d.hair === 'wavy' ? 1.6 : 0, end = d.hair === 'wavy' ? 86 : 90;
    for (const s of [-1, 1]) {
      const X = (x) => 50 + s * x;
      g.beginPath();
      g.moveTo(X(12.5), 56);
      g.bezierCurveTo(X(16 + wave), 66, X(15 - wave), 78, X(16.5), end);
      g.quadraticCurveTo(X(19.5), end + 2.4, X(23), end - 1);
      g.bezierCurveTo(X(23 + wave), 78, X(20.5 - wave), 64, X(20.6), 50);
      g.closePath(); g.fillStyle = col; g.fill();
      g.beginPath(); g.moveTo(X(16.6), 62); g.bezierCurveTo(X(18.6 + wave), 70, X(17.6 - wave), 78, X(19.4), end - 2); stroke(g, rgba(shade(col, -0.3), 0.5), 0.6);
    }
  }
  // the hair over the head and the face (drawn after the face)
  function hairFront(g, d, col, skin) {
    const W = faceW(d), h = d.hair, fill = (c) => { g.closePath(); g.fillStyle = c; g.fill(); };
    const sheen = (vol) => {
      g.beginPath(); g.moveTo(39, 25.6 - vol * 0.5); g.quadraticCurveTo(43, 22 - vol * 0.8, 48, 21.6 - vol * 0.9);
      stroke(g, rgba(shade(col, 0.35), 0.45), 1.3);
    };
    if (h === 'short' || h === 'crop' || h === 'buzz') {
      const vol = h === 'short' ? 2 : h === 'crop' ? 0.8 : 0.3, line = h === 'short' ? 31.8 : h === 'crop' ? 30.6 : 30;
      const c = h === 'short' ? col : mix(col, skin, h === 'crop' ? 0.18 : 0.4), sy = h === 'buzz' ? 42 : 44.5;
      capOuter(g, d, vol, sy);
      g.lineTo(50 + W - 0.2, sy); g.lineTo(50 + W - 1.3, 37);
      g.bezierCurveTo(50 + 12, line - 0.4, 50 + 4, line + 1.2, 50 - 2, line);
      g.bezierCurveTo(50 - 8, line - 0.6, 50 - 13.5, line + 0.8, 50 - W + 1.3, 37);
      g.lineTo(50 - W + 0.2, sy);
      fill(c);
      if (h === 'short') { sheen(vol); g.beginPath(); g.moveTo(50 - 2, line); g.quadraticCurveTo(50 - 5, 26, 50 - 4, 22.5); stroke(g, rgba(shade(col, -0.3), 0.45), 0.6); }
    } else if (h === 'side') {
      capOuter(g, d, 2.6, 45);
      g.lineTo(50 + W - 0.2, 45); g.lineTo(50 + W - 1, 36);
      g.bezierCurveTo(50 + 8, 30.5, 50 - 2, 35.5, 50 - 9.5, 38.4);
      g.bezierCurveTo(50 - 12.5, 38.6, 50 - W + 0.6, 37, 50 - W + 0.2, 45);
      fill(col); sheen(2.6);
      g.beginPath(); g.moveTo(50 + 8, 25); g.bezierCurveTo(50 + 4, 30, 50 - 3, 33.5, 50 - 8, 36.4); stroke(g, rgba(shade(col, -0.3), 0.5), 0.6);
    } else if (h === 'receding') {
      capOuter(g, d, 1.2, 45);
      g.lineTo(50 + W - 0.2, 45); g.lineTo(50 + W - 1.5, 36);
      g.quadraticCurveTo(50 + W - 3, 28, 50 + 6.5, 27.4);
      g.quadraticCurveTo(50, 29.6, 50 - 6.5, 27.4);
      g.quadraticCurveTo(50 - W + 3, 28, 50 - W + 1.5, 36);
      g.lineTo(50 - W + 0.2, 45);
      fill(col);
    } else if (h === 'bald') {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(50 + s * (W + 0.7), 46.5); g.lineTo(50 + s * (W + 1.3), 37.5);
        g.quadraticCurveTo(50 + s * (W + 0.6), 33, 50 + s * (W - 2.4), 34);
        g.lineTo(50 + s * (W - 1.3), 40); g.lineTo(50 + s * (W - 0.3), 46);
        fill(col);
      }
      g.beginPath(); g.ellipse(44.5, 28.5, 4.5, 2.2, -0.4, 0, Math.PI * 2); g.fillStyle = rgba('#ffffff', 0.22); g.fill();
    } else if (h === 'curly' || h === 'afro') {
      const vol = h === 'curly' ? 3.6 : 5;
      capOuter(g, d, vol, 44);
      g.lineTo(50 + W - 0.4, 44); g.lineTo(50 + W - 1, 36);
      g.bezierCurveTo(50 + 10, 29.6, 50 - 10, 29.6, 50 - W + 1, 36);
      g.lineTo(50 - W + 0.4, 44);
      fill(col);
      g.fillStyle = col;
      if (h === 'curly') {
        const Wc = W + 1.1 + vol * 0.45;
        for (let i = 0; i < 11; i++) {
          const a = Math.PI * (1.08 + i * 0.84 / 10);
          g.beginPath(); g.arc(50 + Math.cos(a) * (Wc - 0.6), 40 + Math.sin(a) * (40 - 21.5 + vol - 0.6), 3.3, 0, Math.PI * 2); g.fill();
        }
      }
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(50 + k * 5.2, 32 + Math.abs(k) * 0.9 - (k === 0 ? 0.3 : 0), 2.6, 0, Math.PI * 2); g.fill(); }
      // the curls' texture
      g.beginPath();
      for (let i = 0; i < 14; i++) {
        const x = 50 + (hash(d.seed, 'curl' + i) - 0.5) * 30, y = 21 + hash(d.seed, 'curly' + i) * 10 - (h === 'afro' ? 3 : 0);
        g.moveTo(x + 1.2, y); g.arc(x, y, 1.2, 0, Math.PI * 1.3);
      }
      stroke(g, rgba(shade(col, -0.35), 0.45), 0.55);
    } else if (h === 'long' || h === 'wavy') {
      capOuter(g, d, 2.4, 58);
      g.lineTo(50 + W - 1.2, 58);
      g.bezierCurveTo(50 + W - 0.6, 48, 50 + W - 1, 37, 50 + 9, 31);
      g.quadraticCurveTo(50 + 3, 28.6, 50 + 1.6, 28);
      g.bezierCurveTo(50 - 4, 31, 50 - W + 2, 34, 50 - W + 0.8, 44);
      g.lineTo(50 - W + 1.2, 58);
      fill(col); sheen(2.4);
      g.beginPath(); g.moveTo(50 + 1.6, 28); g.quadraticCurveTo(50 + 1, 24, 50 + 2.4, 21); stroke(g, rgba(shade(col, -0.3), 0.5), 0.6);
    } else if (h === 'bob') {
      capOuter(g, d, 2.2, 64);
      g.lineTo(50 + W - 2.4, 64.6);
      g.bezierCurveTo(50 + W - 0.8, 56, 50 + W - 0.6, 45, 50 + W - 1.6, 38.6);
      g.quadraticCurveTo(50, 39.6, 50 - W + 1.6, 38.6);
      g.bezierCurveTo(50 - W + 0.6, 45, 50 - W + 0.8, 56, 50 - W + 2.4, 64.6);
      fill(col); sheen(2.2);
      g.beginPath(); for (let k = -2; k <= 2; k++) { g.moveTo(50 + k * 4.6, 31); g.lineTo(50 + k * 4.9, 38.2); } stroke(g, rgba(shade(col, -0.3), 0.4), 0.55);
    } else if (h === 'pixie') {
      capOuter(g, d, 1.6, 46);
      g.lineTo(50 + W - 0.3, 46); g.lineTo(50 + W - 1, 37);
      g.bezierCurveTo(50 + 6, 31.6, 50 - 4, 36.6, 50 - 10.5, 37.8);
      g.quadraticCurveTo(50 - W + 0.5, 37, 50 - W + 0.3, 46);
      fill(col); sheen(1.6);
    } else if (h === 'bun' || h === 'ponytail') {
      capOuter(g, d, 0.9, 44);
      g.lineTo(50 + W - 0.3, 44); g.lineTo(50 + W - 1.4, 36);
      g.bezierCurveTo(50 + 11, 29, 50 + 4, 28, 50, 28.6);
      g.bezierCurveTo(50 - 4, 28, 50 - 11, 29, 50 - W + 1.4, 36);
      g.lineTo(50 - W + 0.3, 44);
      fill(col); sheen(0.9);
      g.beginPath();
      for (const k of [-6, -2.4, 2.4, 6]) { g.moveTo(50 + k * 1.3, 30); g.quadraticCurveTo(50 + k * 1.1, 25, 50 + k * 0.6, 21.4); }
      stroke(g, rgba(shade(col, -0.3), 0.4), 0.55);
    } else if (h === 'scarf') {
      const sc = pick(['#2d3e5e', '#7a2e3e', '#c9b49a', '#3d6b6b', '#5a5a62', '#26262a', '#8a6a9a', '#b07a4a'], hash(d.seed, 'scarf'));
      g.beginPath();
      g.moveTo(50, 15.6);
      g.bezierCurveTo(66, 15.6, 73.6, 27, 73.6, 44); g.bezierCurveTo(73.6, 58, 72, 68, 67, 77);
      g.quadraticCurveTo(50, 92, 33, 77);
      g.bezierCurveTo(28, 68, 26.4, 58, 26.4, 44); g.bezierCurveTo(26.4, 27, 34, 15.6, 50, 15.6);
      g.closePath();
      g.ellipse(50, 45.4, 15, 20.4, 0, 0, Math.PI * 2);
      g.fillStyle = sc; g.fill('evenodd');
      g.beginPath(); g.ellipse(50, 45.4, 16.2, 21.6, 0, Math.PI * 1.02, Math.PI * 1.98); stroke(g, shade(sc, -0.2), 1.1);
      g.beginPath(); g.moveTo(36, 66); g.quadraticCurveTo(46, 80, 62, 74); g.moveTo(40, 73); g.quadraticCurveTo(50, 84, 60, 79); stroke(g, rgba(shade(sc, -0.25), 0.7), 0.7);
      g.beginPath(); g.moveTo(37, 24); g.quadraticCurveTo(42, 20, 48, 19); stroke(g, rgba(shade(sc, 0.3), 0.5), 1.2);
    }
  }

  // ---------- the face ----------
  function face(g, d, skin, big) {
    const m = d.gender === 'm', W = faceW(d), mood = d.mood, ink = '#2a221e';
    // the ears
    if (!LONG.includes(d.hair)) for (const s of [-1, 1]) { ell(g, 50 + s * (W + 0.2), 48, 2.9, 4.4, skin); ell(g, 50 + s * (W + 0.6), 48.2, 1.5, 2.6, shade(skin, -0.14)); }
    facePath(g, d); g.fillStyle = skin; g.fill();
    // the light from the upper left: the right cheek a little darker
    g.save(); facePath(g, d); g.clip();
    g.beginPath(); g.ellipse(50 + W + 4, 52, 8, 22, 0.1, 0, Math.PI * 2); g.fillStyle = rgba(shade(skin, -0.3), 0.14); g.fill();
    // age: lines on the forehead, from the nose to the mouth, round the eyes
    const a = clamp((d.age - 36) / 26, 0, 1), line = rgba(shade(skin, -0.38), 0.25 + 0.3 * a);
    if (a > 0) {
      g.beginPath();
      g.moveTo(43.5, 34.2); g.quadraticCurveTo(50, 33.2, 56.5, 34.2);
      if (a > 0.35) { g.moveTo(44.5, 36.6); g.quadraticCurveTo(50, 35.8, 55.5, 36.6); }
      stroke(g, line, 0.55);
    }
    if (d.age > 44) {
      g.beginPath(); g.moveTo(45.4, 54.6); g.quadraticCurveTo(43.4, 57, 44.2, 60.2); g.moveTo(54.6, 54.6); g.quadraticCurveTo(56.6, 57, 55.8, 60.2); stroke(g, line, 0.6);
    }
    if (d.age > 50) {
      g.beginPath();
      for (const s of [-1, 1]) { g.moveTo(50 + s * 10.6, 46.4); g.lineTo(50 + s * 11.9, 45.6); g.moveTo(50 + s * 10.6, 48.2); g.lineTo(50 + s * 11.9, 48.8); g.moveTo(50 + s * 5.6, 50.6); g.quadraticCurveTo(50 + s * 7.2, 51.5, 50 + s * 8.8, 50.6); }
      stroke(g, line, 0.5);
    }
    // the cheeks
    const blush = (m ? 0.05 : 0.12) + 0.16 * Math.max(0, mood);
    if (blush > 0.06) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(50 + s * 10.4, 54.6, 3.4, 2, 0, 0, Math.PI * 2); g.fillStyle = rgba('#e0645e', blush * (1 - skinIndex(d.skin) * 0.08)); g.fill(); }
    // the beard (under the mouth)
    if (d.beard) beard(g, d);
    g.restore();
    if (d.beard === 'full') { g.beginPath(); g.ellipse(50, 66, m ? 8.8 : 7, 2.6, 0, 0, Math.PI); g.fillStyle = shade(d.hairColor, -0.05); g.fill(); }
    // the nose
    g.beginPath(); g.moveTo(48.2, 54.5); g.quadraticCurveTo(50, 55.8, 51.8, 54.5); stroke(g, shade(skin, -0.3), 0.95);
    g.beginPath(); g.moveTo(51.4, 48.6); g.quadraticCurveTo(52.7, 52.2, 51.9, 54); stroke(g, rgba(shade(skin, -0.3), 0.55), 0.75);
    // the brows: lowered at the middle when cross, raised when glad
    const brow = mix(d.hairColor, shade(skin, -0.55), lum(d.hairColor) > 150 ? 0.55 : 0.3);
    for (const s of [-1, 1]) {
      const inY = 42.2 + (mood < 0 ? -mood * 2.0 : -mood * 0.7), outY = 41.9 - Math.max(0, mood) * 0.5 + (mood < -0.5 ? 0.3 : 0);
      g.beginPath(); g.moveTo(50 + s * 3.4, inY); g.quadraticCurveTo(50 + s * 7, (inY + outY) / 2 - (m ? 1.2 : 1.7), 50 + s * 10.7, outY + 0.4);
      stroke(g, brow, m ? 1.75 : 1.2);
    }
    // the eyes
    const iris = mix(skinIndex(d.skin) <= 2 ? pick(['#4a6a8a', '#5a7a6a', '#6a5a40', '#3a5a7a', '#5a4630'], hash(d.seed, 'iris')) : '#3a2818', ink, 0.55);
    for (const s of [-1, 1]) {
      const ex = 50 + s * 7.2, ey = 47.6;
      if (mood > 0.78) {
        g.beginPath(); g.moveTo(ex - 2.3, ey + 0.7); g.quadraticCurveTo(ex, ey - 2.5, ex + 2.3, ey + 0.7); stroke(g, ink, 1.5);
      } else {
        ell(g, ex, ey, 1.9, 2.4, iris);
        if (big) ell(g, ex + 0.6, ey - 0.8, 0.6, 0.6, '#ffffff');
        if (mood < -0.3) {
          const lid = ey - 2.5 + (-mood - 0.3) * 2.6;
          poly(g, [[ex - 2.4, ey - 3.2], [ex + 2.4, ey - 3.2], [ex + 2.4, lid], [ex - 2.4, lid]], skin);
          g.beginPath(); g.moveTo(ex - 2.3, lid); g.lineTo(ex + 2.3, lid); stroke(g, shade(skin, -0.45), 0.7);
        }
        if (!m) { g.beginPath(); g.moveTo(ex + s * 1.6, ey - 1.6); g.lineTo(ex + s * 2.9, ey - 2.5); stroke(g, ink, 0.7); }
      }
    }
    mouth(g, d, skin);
  }
  function beard(g, d) {
    const c = d.hairColor;
    if (d.beard === 'stubble' || d.beard === 'full') {
      g.beginPath();
      g.moveTo(30, 47); g.lineTo(36.5, 51.5);
      g.quadraticCurveTo(43, 56.6, 50, 55.8); g.quadraticCurveTo(57, 56.6, 63.5, 51.5);
      g.lineTo(70, 47); g.lineTo(72, 72); g.lineTo(28, 72); g.closePath();
      g.fillStyle = d.beard === 'stubble' ? rgba(c, 0.3) : shade(c, -0.05); g.fill();
      if (d.beard === 'full') {
        g.beginPath(); g.moveTo(44.4, 60.2); g.quadraticCurveTo(50, 63.2, 55.6, 60.2); g.quadraticCurveTo(50, 61.4, 44.4, 60.2);
        g.fillStyle = shade(d.skin === undefined ? '#c99370' : skinHex(d.skin), -0.1); g.fill();
      }
    }
    if (d.beard === 'moustache' || d.beard === 'goatee' || d.beard === 'full') {
      g.beginPath(); g.moveTo(44, 59.4); g.quadraticCurveTo(46.5, 55.4, 50, 56.4); g.quadraticCurveTo(53.5, 55.4, 56, 59.4); g.quadraticCurveTo(50, 57.8, 44, 59.4);
      g.fillStyle = shade(c, -0.1); g.fill();
    }
    if (d.beard === 'goatee') { g.beginPath(); g.ellipse(50, 65, 4.4, 3.4, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill(); }
  }
  function mouth(g, d, skin) {
    const mood = d.mood, y = 59.6, mw = 4.4 + Math.max(0, mood) * 1.7;
    const lip = d.gender === 'f' ? mix(shade(skin, -0.38), '#b8434a', 0.5) : shade(skin, -0.45);
    if (mood > 0.4) {
      const open = 1.2 + (mood - 0.4) * 5, cy = y - 0.6 - mood * 0.9;
      const path = () => { g.beginPath(); g.moveTo(50 - mw, cy); g.quadraticCurveTo(50, cy + 1.1, 50 + mw, cy); g.quadraticCurveTo(50, cy + open * 2, 50 - mw, cy); g.closePath(); };
      path(); g.fillStyle = '#6e2a2a'; g.fill();
      g.save(); path(); g.clip(); poly(g, [[50 - mw, cy - 1], [50 + mw, cy - 1], [50 + mw, cy + 0.9 + open * 0.42], [50 - mw, cy + 0.9 + open * 0.42]], '#fbf8f2'); g.restore();
      path(); stroke(g, lip, 0.5);
    } else {
      const curve = mood < 0 ? mood * 4.2 : mood * 3;
      g.beginPath(); g.moveTo(50 - mw, y - curve * 0.5); g.quadraticCurveTo(50, y + curve, 50 + mw, y - curve * 0.5);
      stroke(g, lip, d.gender === 'f' ? 1.5 : 1.3);
      if (d.gender === 'f' && mood > -0.5) { g.beginPath(); g.moveTo(48, y + 1.7 + curve * 0.3); g.quadraticCurveTo(50, y + 2.4 + curve * 0.3, 52, y + 1.7 + curve * 0.3); stroke(g, rgba(lip, 0.45), 0.8); }
    }
  }
  function glasses(g, d) {
    const col = pick(['#2a2a2a', '#6a4a2a', '#34466a', '#8a8a8e', '#7a2a2a'], hash(d.seed, 'frames')), W = faceW(d);
    g.beginPath();
    for (const s of [-1, 1]) {
      const ex = 50 + s * 7.2, ey = 47.6;
      if (d.glasses === 'round') { g.moveTo(ex + 3.9, ey); g.arc(ex, ey, 3.9, 0, Math.PI * 2); }
      else { g.moveTo(ex - 4.3, ey - 2.9); g.lineTo(ex + 4.3, ey - 2.9); g.lineTo(ex + 4, ey + 2.6); g.quadraticCurveTo(ex, ey + 3.5, ex - 4, ey + 2.6); g.closePath(); }
    }
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill();
    g.moveTo(47, 47.2); g.quadraticCurveTo(50, 45.6, 53, 47.2);
    for (const s of [-1, 1]) { g.moveTo(50 + s * (d.glasses === 'round' ? 11.1 : 11.5), 46.6); g.lineTo(50 + s * (W - 0.2), 46.2); }
    stroke(g, col, d.glasses === 'round' ? 0.85 : 1.05);
  }
  function helmet(g, d) {
    const col = pick(['#c8302a', '#c8302a', '#e8c020', '#e8c020', '#26282c', '#eceae4'], hash(d.seed, 'helmet'));
    g.beginPath(); g.moveTo(29.4, 37.6);
    g.bezierCurveTo(29, 20.5, 39, 12.6, 50, 12.6); g.bezierCurveTo(61, 12.6, 71, 20.5, 70.6, 37.6); g.closePath();
    g.fillStyle = col; g.fill();
    g.beginPath(); g.moveTo(50, 13); g.lineTo(50, 30); stroke(g, shade(col, 0.12), 3.2);
    g.beginPath(); g.moveTo(34, 30); g.bezierCurveTo(34.5, 22, 39, 17, 45, 15.6); stroke(g, rgba('#ffffff', 0.35), 1.6);
    g.beginPath(); g.moveTo(25, 37.4); g.quadraticCurveTo(50, 33.6, 75, 37.4); g.lineTo(75.6, 40.4); g.quadraticCurveTo(50, 37.2, 24.4, 40.4); g.closePath();
    g.fillStyle = shade(col, -0.16); g.fill();
    poly(g, [[45.6, 21.6], [54.4, 21.6], [54.4, 27], [50, 30.6], [45.6, 27]], '#d6b04a');
    poly(g, [[47.4, 23], [52.6, 23], [52.6, 26.4], [50, 28.6], [47.4, 26.4]], '#a8301f');
  }

  // a portrait: the canvas (or a context, or box in a context) filled, the shoulders at the bottom
  function draw(target, p, box) {
    const d = full(p);
    let g, X = 0, Y = 0, W, H;
    if (target && typeof target.getContext === 'function') { g = target.getContext('2d'); W = target.width; H = target.height; }
    else { g = target; W = g.canvas.width; H = g.canvas.height; }
    if (box) { X = box.x || 0; Y = box.y || 0; W = box.w; H = box.h; }
    const sc = Math.min(W, H) / 100, skin = skinHex(d.skin), col = d.hairColor;
    px = 1 / sc;
    g.save();
    g.beginPath(); g.rect(X, Y, W, H); g.clip();
    if (d.bg !== 'none') {
      const bg = typeof d.bg === 'string' && /^#[0-9a-f]{6}$/i.test(d.bg) ? d.bg : mix(BG[d.outfit], pick(['#e6eef6', '#efe6dc', '#e4efe6', '#ece4ef'], hash(d.seed, 'bg')), 0.3);
      g.fillStyle = bg; g.fillRect(X, Y, W, H);
    }
    g.translate(X + (W - 100 * sc) / 2, Y + H - 100 * sc);
    g.scale(sc, sc);
    if (d.bg !== 'none') ell(g, 50, 50, 40, 40, rgba('#ffffff', 0.28));
    try {
      hairBack(g, d, col);
      // the neck and its shadow under the chin
      const nw = d.gender === 'm' ? 7.4 : 6.2;
      poly(g, [[50 - nw, 56], [50 + nw, 56], [50 + nw + 0.6, 82], [50 - nw - 0.6, 82]], shade(skin, -0.1));
      ell(g, 50, 63.5, nw + 1, 5.6, shade(skin, -0.22));
      outfit(g, d, skin);
      hairStrands(g, d, col);
      face(g, d, skin, sc * 100 >= 90);
      hairFront(g, d, col, skin);
      if (d.glasses) glasses(g, d);
      if (d.outfit === 'firefighter') helmet(g, d);
    } finally { g.restore(); }
    return d;
  }

  // a cached square canvas of a portrait (the UI's lists draw the same faces every frame)
  const CACHE = new Map();
  function canvas(p, size) {
    size = Math.max(8, Math.round(size || 48));
    const key = JSON.stringify(full(p)) + '@' + size;
    let c = CACHE.get(key);
    if (c) { CACHE.delete(key); CACHE.set(key, c); return c; }
    c = document.createElement('canvas'); c.width = c.height = size;
    draw(c, p);
    CACHE.set(key, c);
    if (CACHE.size > 160) CACHE.delete(CACHE.keys().next().value);
    return c;
  }

  return { draw, random, full, canvas, OUTFITS, STYLES, SKIN: SKIN.slice(), BEARDS };
})();
