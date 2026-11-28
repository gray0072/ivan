'use strict';

// Dev Life — render/vignettes-work.js: the work and life places of render/vignettes.js, split out of it
// (docs/code-layout.md: a file past about 1 000 lines): the office (by the era and the company's kind), the meeting
// (a stand-up, the table, a call from home, holograms), the gym (and the pool for swimming), the park (a run, a bike,
// football), the café in town, the conference (the hero on stage for a talk), the kindergarten's gate, the tram of
// the commute (by the era, the city passing), the doctor ('hospital', 'doctor'). Each place has the shape of a place
// in render/vignettes.js (its header) and is drawn with its kit (Vignettes.kit); loaded after it, this file hands its
// places to Vignettes.register, so Vignettes.draw / has know them — the other modules only ever call Vignettes.
// Beyond § 13's view the places read the job (its kind and where) and the kids from view.job / view.kids
// (render/scene.js › view), the era from view.year, the hero's talk from view.now.detail === 'talk' (or view.talk).
// Owner: session 3 · track D (art: places and parts). Contract: spec/contracts.md › Drawing.
//
//   VignettesWork.PLACES { id: place }   (the ids office meeting meeting-remote gym pool park cafe conference
//                                          kindergarten train hospital doctor)

const VignettesWork = (() => {
  const { PI, clamp, W, MT, h01, rr, box, line, shadow, circle, room, frame, blinds, tube, pendant, paper, chair, stool, cup, BOTTOMS, HAIRS_A, HAIRS_B, person, P, put, setAr, heroOf, maxOf, CODE, HEADM, hero, glowAt, haze, layerFor, sky, precip } = Vignettes.kit;
  const PLACES = {};

  // Beyond § 13's view they read the job ({ kind, where } | null) and the kids ([{ born, look, bond }]) of the view
  // (render/scene.js › view); the era from view.year. The hero gives a talk at a conference when view.now.detail ===
  // 'talk' (or view.talk).
  function jobOf(view) { return (view && view.job) || null; }
  function kidsOf(view) { return (view && view.kids) || []; }
  const yearOf = (view) => (view && (view.year || (view.date && view.date.y))) || 2016;
  const hourOf = (view) => (view && typeof view.hourF === 'number' ? view.hourF : 12);
  const snowy = (view) => !!view && view.season === 'winter' && (!!view.snow || view.weather === 'snow');
  const detailOf = (view) => (view && view.now && view.now.detail) || null;

  // grown-ups and kids with varied looks (the same person i in every kind of clothes): 'office' (shirts, some
  // hoodies), 'casual', 'suit', 'coat', 'sport', 'kid', 'kidcoat'
  const FOLK = {};
  const SHIRTS = ['#e8eef3', '#dfe8d8', '#f0e2d0', '#d8e0ee', '#ece4f0', '#f4efe6'];
  const SUITS = ['#2f3646', '#3e4450', '#4a4038', '#34405a'];
  const COATS = ['#7a5a46', '#3e4a5a', '#8a4a4a', '#5a6a4a', '#b08a5a', '#6a5a7a'];
  const SPORTS = ['#e5704f', '#4f8a96', '#8a72a8', '#6b9a7a', '#e3b04a', '#c25b6a'];
  function folk(i, kind) {
    const key = kind + i;
    if (FOLK[key]) return FOLK[key];
    const r = (n) => h01(i + 301, n);
    const pick = (a, n) => a[Math.floor(r(n) * a.length)];
    const kid = kind === 'kid' || kind === 'kidcoat', b = r(1) < 0.5;
    const age = kid ? 3 + Math.floor(r(3) * 4) : 24 + Math.floor(r(3) * 30);
    let clothes = 'shirt', top = pick(SHIRTS, 2);
    if (kind === 'suit') { clothes = 'suit'; top = pick(SUITS, 11); }
    else if (kind === 'coat' || kind === 'kidcoat') { clothes = 'coat'; top = pick(COATS, 11); }
    else if (kind === 'sport') { clothes = 'sport'; top = pick(SPORTS, 11); }
    else if (kid || r(11) < (kind === 'casual' ? 0.6 : 0.3)) { clothes = 'hoodie'; top = pick(Palette.TOPS, 2); }
    return (FOLK[key] = {
      age, heightCm: kid ? 96 + (age - 3) * 6 + r(4) * 6 : b ? 158 + r(4) * 16 : 170 + r(4) * 18,
      weightKg: kid ? 15 + (age - 3) * 2 : b ? 52 + r(5) * 20 : 64 + r(5) * 26,
      look: { body: b ? 'b' : 'a', skin: Math.floor(r(6) * 5), hair: !b && !kid && age > 42 && r(7) < 0.3 ? 'bald' : (b ? HAIRS_B : HAIRS_A)[Math.floor(r(7) * 5)],
        hairColor: Math.floor(r(8) * 6), eyes: 0, beard: !b && !kid && r(9) < 0.25 },
      glasses: !kid && r(10) < 0.3, clothes,
      colors: { top, top2: kind === 'suit' ? pick(['#9c4a4a', '#4f7a9a', '#c79a4a'], 12) : Palette.shade(top, -0.14),
        bottom: kind === 'suit' ? top : pick(BOTTOMS, 12), shoes: kind === 'sport' || kind === 'kid' ? '#e9e4da' : '#3a2f2a' },
      mood: r(14) * 0.8 - 0.1, seed: Math.floor(r(15) * 97)
    });
  }
  // the hero's own kid (the youngest of 1–6, else the first), drawn in the hero's style
  const KID = { age: 4, heightCm: 104, weightKg: 17, look: null, glasses: false, clothes: 'hoodie', colors: null, mood: 0.7, seed: 13 };
  const KID_COLORS = { top: '#e3b04a', top2: '#c79a4a', bottom: '#4f8a96', shoes: '#c25b4b' };
  function kidOf(view, winter) {
    const ks = kidsOf(view), d = view && view.date;
    let best = null, age = 4;
    for (const k of ks) {
      const a = d && k.born && k.born.y ? d.y - k.born.y + ((d.m - (k.born.m || 1)) + (d.d - (k.born.d || 1)) / 31) / 12 : 4;
      if (a >= 1 && a < 7 && (!best || a < age)) { best = k; age = a; }
    }
    if (!best && ks.length) { best = ks[0]; age = 6; }
    if (!best) return folk(0, winter ? 'kidcoat' : 'kid');
    KID.age = clamp(age, 2, 7); KID.heightCm = KID.age < 3 ? 75 + KID.age * 10 : 88 + KID.age * 6; KID.weightKg = 12 + KID.age * 2;
    KID.look = best.look || { body: 'b', skin: 2, hair: 'short', hairColor: 3 };
    KID.clothes = winter ? 'coat' : 'hoodie'; KID.colors = winter ? null : KID_COLORS;
    return KID;
  }

  // the city through a place's windows (art/city.js, drawn in device px over the box in metres); `lift` metres more
  // below the sill hide the street (a higher floor)
  function cityIn(g, x, y, w, h, view, t, seed) {
    if (typeof CityArt === 'undefined' || typeof CityArt.draw !== 'function') return;
    const m = g.getTransform();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    try {
      CityArt.draw(g, { x: m.a * x + m.e, y: m.d * y + m.f, w: m.a * w, h: m.d * h },
        { year: yearOf(view), hourF: hourOf(view), season: view.season || 'autumn', weather: view.weather || 'clear', seed, t });
    } finally { g.restore(); }
  }
  function cityOutside(seed, lift) {
    return function (g, view, pal, t) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const w of this.windows) { x0 = Math.min(x0, w.x); x1 = Math.max(x1, w.x + w.w); y0 = Math.min(y0, w.y); y1 = Math.max(y1, w.y + w.h); }
      cityIn(g, x0, y0, x1 - x0, y1 - y0 + (lift || 0), view, t, seed);
    };
  }
  // a few soft clouds drifting over an open sky
  function clouds(g, x0, w, y, t, pal, weather) {
    const n = weather === 'clear' ? 3 : 6, a = weather === 'clear' ? 0.75 - 0.5 * pal.night : 0.9;
    g.fillStyle = Palette.rgba(Palette.mix(Palette.mix('#ffffff', pal.skyLow, 0.3), '#1a2038', pal.night * 0.75), a);
    for (let i = 0; i < n; i++) {
      const cx = x0 + ((h01(i, 71) * w + t * 0.05 * (1 + i % 3)) % (w + 1.5)) - 0.75, cy = y + h01(i, 72) * 0.6, s = 0.25 + h01(i, 73) * 0.25;
      g.beginPath(); g.ellipse(cx, cy, s * 1.6, s * 0.45, 0, 0, 2 * PI); g.ellipse(cx + s * 0.5, cy - s * 0.3, s * 0.8, s * 0.5, 0, 0, 2 * PI); g.fill();
    }
  }
  // the sun through a place's windows: a soft shaft from the sill down to the floor, leaning with the hour (the
  // morning's to the right, the afternoon's to the left), longer and warmer when the sun is low; none at night or
  // under clouds
  function sunbeams(g, pl, pal, view) {
    const weather = (view && view.weather) || 'clear';
    const a = pal.sun * (weather === 'clear' ? 1 : weather === 'cloudy' ? 0.3 : 0) * (0.07 + 0.1 * pal.golden);
    if (a < 0.01 || !pl.windows) return;
    const lean = (pal.morning ? 1 : -1) * (0.3 + 1.1 * (1 - Math.sin(PI * clamp(pal.sunUp, 0, 1))));
    const col = Palette.mix('#fff1d0', '#ffb070', pal.golden);
    for (const w of pl.windows) {
      const yb = w.y + w.h, d = pl.fl - yb;
      if (d < 0.1) continue;
      const gr = g.createLinearGradient(0, yb, 0, pl.fl + 0.2);
      gr.addColorStop(0, Palette.rgba(col, a)); gr.addColorStop(1, Palette.rgba(col, a * 0.35));
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(w.x, yb); g.lineTo(w.x + w.w, yb); g.lineTo(w.x + w.w + lean * d, pl.fl + 0.2); g.lineTo(w.x + lean * d, pl.fl + 0.2); g.closePath(); g.fill();
    }
  }
  // code scrolling on a screen; the panel of AR glasses floating in the air (the 2030s)
  function codeScreen(g, x, y, w, h, t, k, bgc) {
    g.fillStyle = bgc || '#1d2640'; g.fillRect(x, y, w, h);
    const sc = Math.floor(t * 1.2) + k * 7, rows = Math.max(3, Math.floor((h - 0.04) / 0.048));
    for (let r = 0; r < rows; r++) {
      g.fillStyle = CODE[Math.floor(h01(sc + r, k) * CODE.length)];
      g.fillRect(x + 0.03 + Math.floor(h01(sc + r, 5) * 3) * 0.04, y + 0.03 + r * 0.048, Math.min(w - 0.16, 0.08 + h01(sc + r, 6) * w * 0.55), 0.022);
    }
  }
  function holo(g, x, y, w, h, t, k) {
    rr(g, x, y, w, h, 0.03); g.fillStyle = 'rgba(120, 220, 255, 0.16)'; g.fill();
    g.strokeStyle = 'rgba(150, 235, 255, 0.8)'; g.lineWidth = 0.01; g.stroke();
    const sc = Math.floor(t * 0.8) + k * 5;
    for (let r = 0; r < 4; r++) {
      g.fillStyle = r === 0 ? 'rgba(255, 214, 150, 0.8)' : 'rgba(180, 242, 255, 0.7)';
      g.fillRect(x + 0.04, y + 0.05 + r * (h - 0.1) / 4, (0.25 + h01(sc + r, k) * 0.55) * (w - 0.08), 0.02);
    }
    g.strokeStyle = 'rgba(255, 200, 120, 0.85)'; g.lineWidth = 0.012;
    g.beginPath(); for (let s = 0; s <= 6; s++) g.lineTo(x + w * 0.55 + s * w * 0.06, y + h - 0.06 - h01(s + sc, 3) * h * 0.3); g.stroke();
  }
  // a video call: a grid of faces, the one speaking framed; the last tile is the hero
  function callGrid(g, x, y, w, h, t, cols, rows, view) {
    g.fillStyle = '#1b2030'; g.fillRect(x, y, w, h);
    const p = 0.015, tw = (w - p * (cols + 1)) / cols, th = (h - p * (rows + 1)) / rows;
    const n = cols * rows, speak = Math.floor(t / 3.5) % n;
    for (let i = 0; i < n; i++) {
      const tx = x + p + (i % cols) * (tw + p), ty = y + p + Math.floor(i / cols) * (th + p);
      const f = i === n - 1 ? heroOf(view, 0) : folk(60 + i, 'office');
      g.fillStyle = ['#3a4a5e', '#4a4658', '#3e5248', '#544a46'][i % 4]; g.fillRect(tx, ty, tw, th);
      const lk = f.look || {}, cx = tx + tw / 2, cy = ty + th * 0.5, r = Math.min(tw, th) * 0.2;
      g.save(); g.beginPath(); g.rect(tx, ty, tw, th); g.clip();
      g.fillStyle = (f.colors && f.colors.top) || '#5f7fa8'; g.beginPath(); g.ellipse(cx, ty + th, r * 2, r * 1.3, 0, PI, 2 * PI); g.fill();
      circle(g, cx, cy, r, Palette.SKIN[lk.skin || 0].base);
      if (lk.hair !== 'bald') {
        g.fillStyle = Palette.HAIR[lk.hairColor || 0];
        g.beginPath(); g.arc(cx, cy - r * 0.12, r * 1.05, PI * 1.02, PI * 1.98); g.fill();
        if (lk.hair === 'long' || lk.hair === 'ponytail') { g.fillRect(cx - r * 1.08, cy - r * 0.2, r * 0.32, r * 1.3); g.fillRect(cx + r * 0.76, cy - r * 0.2, r * 0.32, r * 1.3); }
      }
      g.restore();
      if (i === speak) { g.strokeStyle = '#6fdc8c'; g.lineWidth = 0.012; g.strokeRect(tx + 0.006, ty + 0.006, tw - 0.012, th - 0.012); }
    }
  }
  // an office chair (the sitter at x, the back behind him) and a work desk in front of him
  function officeChair(g, x, fl, facing, col) {
    const c = col || '#2f3646', seat = fl - 0.47, back = x - facing * 0.24;
    line(g, x, seat, x, fl - 0.06, MT.dark, 0.035);
    line(g, x - 0.24, fl - 0.04, x + 0.24, fl - 0.04, MT.dark, 0.03);
    for (const dx of [-0.24, 0, 0.24]) circle(g, x + dx, fl - 0.025, 0.025, '#2b2e35');
    line(g, back, seat, back, seat - 0.2, MT.dark, 0.03);
    box(g, x - 0.22, seat - 0.05, 0.44, 0.07, c, 0.03);
    box(g, back - 0.045, seat - 0.62, 0.09, 0.42, c, 0.035);
  }
  function workDesk(g, x, fl, top, leg, drawers) {
    shadow(g, x - 0.1, fl - 0.76, 1.42, 0.76);
    box(g, x - 0.14, fl - 0.79, 1.46, 0.045, top, 0.008);
    box(g, x - 0.1, fl - 0.745, 0.035, 0.745, leg, 0.006);
    if (drawers) {
      box(g, x + 0.92, fl - 0.745, 0.36, 0.745, Palette.shade(top, -0.1), 0.01);
      for (let i = 0; i < 3; i++) line(g, x + 1.04, fl - 0.62 + i * 0.22, x + 1.16, fl - 0.62 + i * 0.22, Palette.shade(top, -0.35), 0.015);
    } else box(g, x + 1.24, fl - 0.745, 0.035, 0.745, leg, 0.006);
  }
  // a laptop open on a table, its screen towards the sitter on the left (dir 1) or the right (-1)
  function laptopOn(g, x, y, dir, col) {
    box(g, x - 0.15, y - 0.022, 0.3, 0.022, col || '#b9bec6', 0.005);
    g.save(); g.translate(x + dir * 0.15, y - 0.02); g.rotate(dir > 0 ? -1.37 : -1.77); box(g, 0, -0.009, 0.24, 0.018, col || '#b9bec6', 0.004); g.restore();
  }
  // a badge on a lanyard over a seated or standing person's chest (top = the top of the head)
  function badge(g, x, top, facing, col) {
    const ny = top + 0.33, by = top + 0.5, bx = x + facing * 0.05;
    line(g, x - 0.03, ny, bx, by, col || '#c84f43', 0.008); line(g, x + 0.04, ny, bx, by, col || '#c84f43', 0.008);
    box(g, bx - 0.035, by, 0.07, 0.09, '#f6f4ee', 0.01);
    g.fillStyle = col || '#c84f43'; g.fillRect(bx - 0.035, by + 0.005, 0.07, 0.02);
  }
  function headTop(who, x, y, pose, facing) {
    P.pose = pose; P.facing = facing; P.age = who.age; P.heightCm = who.heightCm; P.weightKg = who.weightKg; P.look = who.look; P.from = null; P.blend = 1;
    return y + HeroArt.bounds(0, 0, 1, P).y;
  }
  // a tree in leaf by the season (bare in winter, blossom in spring)
  function tree(g, x, yb, s, season, snow, k) {
    const leaves = { spring: '#a9d08a', summer: '#5f9a58', autumn: '#d98c3f', winter: null }[season];
    line(g, x, yb, x, yb - 1.1 * s, '#6b5040', 0.09 * s);
    if (leaves) {
      for (let i = 0; i < 9; i++) circle(g, x + Math.cos(i * 0.9 + k) * 0.36 * s, yb - 1.35 * s + Math.sin(i * 1.3 + k) * 0.24 * s, 0.27 * s, i % 2 ? leaves : Palette.shade(leaves, -0.15));
      if (season === 'spring') for (let i = 0; i < 7; i++) circle(g, x + Math.cos(i * 2.1 + k) * 0.4 * s, yb - 1.38 * s + Math.sin(i * 1.7) * 0.28 * s, 0.05 * s, '#f6cdd6');
    } else {
      for (let i = 0; i < 5; i++) line(g, x, yb - 0.85 * s, x + Math.cos(i * 1.3 + k) * 0.5 * s, yb - 1.55 * s + Math.sin(i + k) * 0.15 * s, snow ? '#7a6252' : '#6b5040', 0.035 * s);
    }
  }
  const outdoorTint = (pal) => Palette.mix('#ffffff', pal.light, 0.9);

  // The office: the hero's desk in the near row between two colleagues, a far row in the haze, the city in the
  // windows. The look by the era and the company's kind: an open space of the 2010s (white walls, tubes, blinds, big
  // monitors — two from 2014), a modern office of 2018–2029 (wood, plants, pendant lamps, a wide screen on an arm),
  // a startup (bricks, a neon sign, beanbags, table football), a bank (grey carpet, cubicle panels, suits, a ficus),
  // the 2030s (a living wall, AR glasses and floating panels instead of monitors). In the evening the desks empty.
  (() => {
    const FL = 3.0, DESKS = [2.25, 4.55, 6.85], HD = 1, TUBES = [1.0, 4.1, 7.2];
    const style = (view) => {
      const y = yearOf(view), j = jobOf(view), k = String((j && j.kind) || '');
      if (y >= 2030) return 'future';
      if (/startup|game|studio/.test(k)) return 'startup';
      if (/bank|enterprise|corp|gov|univ/.test(k)) return 'bank';
      return y < 2018 ? 'open' : 'modern';
    };
    const LOOK = {
      open: { wall: '#e6e4dc', panel: '#a9b6c0', floor: '#9a9a94', desk: '#e4e0d6', leg: MT.mid, frame: '#f3efe8', chair: '#2f3646', folk: 'office' },
      modern: { wall: '#ece6da', panel: '#c9a77e', floor: '#b08a62', desk: W.light, leg: '#2f3646', frame: '#2f3646', chair: '#3f5a6a', folk: 'office' },
      startup: { wall: '#e9e1d2', panel: null, floor: '#8f7a66', desk: '#d9c3a0', leg: '#2b2e35', frame: '#2b2e35', chair: '#c25b4b', folk: 'casual' },
      bank: { wall: '#dfe2e2', panel: '#8f9aa6', floor: '#6f7a86', desk: '#cfc6b4', leg: MT.dark, frame: '#e9edf0', chair: '#2b2e35', folk: 'suit' },
      future: { wall: '#f2efe8', panel: '#d9c8a8', floor: '#c4a27a', desk: '#f4f1ea', leg: '#c8ccd2', frame: '#e8e4dc', chair: '#6b9a7a', folk: 'casual' }
    };
    // the screen before a sitter at x: [dx, height of its top over the floor, w, h]
    const SCR = { open: [0.18, 1.33, 0.5, 0.32], bank: [0.2, 1.31, 0.44, 0.32], modern: [0.1, 1.38, 0.66, 0.3], startup: [0.2, 1.3, 0.48, 0.3], future: null };
    const lateAt = (view) => { const hf = hourOf(view); return hf >= 19.5 || hf < 7.3; };
    function monitorAt(g, s, x, y) {
      const sc = SCR[s];
      if (!sc) return;
      const mx = x + sc[0], my = FL - sc[1];
      if (s === 'open' && y >= 2014) { box(g, mx + 0.44, my + 0.02, 0.5, 0.33, '#4b5058', 0.015); line(g, mx + 0.69, my + 0.3, mx + 0.69, FL - 0.8, '#4b5058', 0.03); }
      line(g, mx + sc[2] / 2, my + sc[3], mx + sc[2] / 2, FL - 0.8, '#2b2e35', 0.03);
      box(g, mx + sc[2] / 2 - 0.1, FL - 0.83, 0.2, 0.035, '#2b2e35', 0.006);
      if (s === 'modern') { line(g, mx + sc[2] / 2, my + sc[3] / 2, mx + 0.95, my + 0.25, '#3e4450', 0.025); line(g, mx + 0.95, my + 0.25, mx + 1.05, FL - 0.79, '#3e4450', 0.03); }
      box(g, mx - 0.03, my - 0.03, sc[2] + 0.06, sc[3] + 0.06, s === 'bank' && y < 2015 ? '#cfc8b4' : '#2b2e35', 0.015);
      box(g, x - 0.06, FL - 0.815, 0.3, 0.022, '#3e4450', 0.005);    // the keyboard
      if (s === 'startup') laptopOn(g, x + 0.95, FL - 0.79, -1, '#c8ccd2');
    }
    PLACES.office = {
      w: 9.4, h: 3.28, fl: FL, minW: 5.0, prefW: 7.6, focus: 4.7, top: '#e6e4dc',
      windows: [{ x: 2.9, y: 0.35, w: 1.5, h: 1.25 }, { x: 4.75, y: 0.35, w: 1.5, h: 1.25 }, { x: 6.6, y: 0.35, w: 1.5, h: 1.25 }],
      outside: cityOutside(77, 0.45),
      variant: (view) => style(view) + (lateAt(view) ? '-late' : ''),
      bg(g, view) {
        const s = style(view), L = LOOK[s], y = yearOf(view), late = lateAt(view);
        room(g, this, L.wall, L.panel, L.floor, 0.85);
        if (s === 'startup') {
          // bricks on the left, a pipe along the ceiling, the neon sign
          g.fillStyle = '#c98a6a'; g.fillRect(-0.5, -6, 2.9, FL + 6 - 0.02);
          g.strokeStyle = 'rgba(120, 70, 50, 0.35)'; g.lineWidth = 0.012;
          for (let r = 0; r * 0.12 < FL + 0.2; r++) {
            g.beginPath(); g.moveTo(-0.5, r * 0.12); g.lineTo(2.4, r * 0.12); g.stroke();
            for (let x = -0.5 + (r % 2) * 0.13; x < 2.4; x += 0.26) { g.beginPath(); g.moveTo(x, r * 0.12); g.lineTo(x, r * 0.12 + 0.12); g.stroke(); }
          }
          box(g, -0.5, 0.06, this.w + 1, 0.16, '#9aa1aa', 0.06); line(g, -0.5, 0.1, this.w + 1, 0.1, 'rgba(255,255,255,0.35)', 0.02);
          g.strokeStyle = '#ff7ab6'; g.lineWidth = 0.035; g.lineCap = 'round'; g.lineJoin = 'round';
          g.beginPath(); g.moveTo(1.0, 0.55); g.lineTo(0.75, 0.75); g.lineTo(1.0, 0.95); g.moveTo(1.3, 0.98); g.lineTo(1.55, 0.52); g.moveTo(1.85, 0.55); g.lineTo(2.1, 0.75); g.lineTo(1.85, 0.95); g.stroke();
        }
        for (const w of this.windows) frame(g, w, L.frame);
        if (s === 'open' || s === 'bank') for (const w of this.windows) blinds(g, w, s === 'bank' ? 0.42 : 0.28);
        if (s === 'open' || s === 'bank') for (const x of TUBES) tube(g, x, 0.06, 1.2);
        if (s === 'modern') for (const x of DESKS) pendant(g, x + 0.55, 0.62, '#2f3646');
        if (s === 'startup') for (const x of DESKS) { line(g, x + 0.55, 0.2, x + 0.55, 0.7, '#2b2e35', 0.01); circle(g, x + 0.55, 0.74, 0.05, '#ffe6b0'); }
        if (s === 'future') {
          // wooden slats under the ceiling, a living wall of plants
          g.fillStyle = '#dcc39c'; for (let x = -0.3; x < this.w + 0.5; x += 0.16) g.fillRect(x, -0.1, 0.06, 0.24);
          box(g, 0.1, 0.35, 1.65, FL - 1.3, '#4f7a4a', 0.02);
          for (let i = 0; i < 70; i++) circle(g, 0.2 + h01(i, 1) * 1.45, 0.45 + h01(i, 2) * (FL - 1.5), 0.07 + h01(i, 3) * 0.05, ['#6b9a5a', '#8fbf6a', '#4f8a4a', '#a9d08a'][i % 4]);
          box(g, 0.15, FL - 0.48, 1.55, 0.08, W.light, 0.02); box(g, 0.25, FL - 0.4, 0.06, 0.4, W.mid, 0.01); box(g, 1.55, FL - 0.4, 0.06, 0.4, W.mid, 0.01);
        }
        // the left corner
        if (s === 'open') {
          box(g, 0.2, 0.75, 1.5, 0.8, '#fbfbf7', 0.01);
          g.strokeStyle = '#4f7a9a'; g.lineWidth = 0.016; for (const [x, yy] of [[0.35, 0.9], [0.95, 0.88], [0.6, 1.25]]) g.strokeRect(x, yy, 0.42, 0.2);
          box(g, 0.55, FL - 0.95, 0.34, 0.95, '#e9edf0', 0.03); box(g, 0.6, FL - 1.32, 0.24, 0.4, '#7fb6d8', 0.06); box(g, 0.62, FL - 0.7, 0.1, 0.04, '#4f7a9a', 0.01);
        } else if (s === 'modern') {
          box(g, 0.4, 0.55, 1.3, 0.45, W.light, 0.01);
          box(g, 0.35, FL - 0.92, 1.45, 0.06, '#e9e4da', 0.01); box(g, 0.4, FL - 0.86, 1.35, 0.86, W.mid, 0.01);
          line(g, 1.07, FL - 0.82, 1.07, FL - 0.06, W.edge, 0.012);
          box(g, 0.55, FL - 1.3, 0.34, 0.38, '#2b2e35', 0.03); box(g, 0.62, FL - 1.2, 0.2, 0.08, '#8e949c', 0.01); cup(g, 0.72, FL - 0.92);
          box(g, 1.3, FL - 1.08, 0.12, 0.16, '#c97c5d', 0.02); for (let i = 0; i < 5; i++) { g.fillStyle = '#5f9a58'; g.beginPath(); g.ellipse(1.36 + Math.cos(i * 1.3) * 0.06, FL - 1.16 + Math.sin(i) * 0.04, 0.035, 0.09, i, 0, 2 * PI); g.fill(); }
        } else if (s === 'startup') {
          for (const [x, c] of [[0.55, '#e3b04a'], [1.4, '#4f8a96']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, FL - 0.2, 0.36, 0.24, 0, 0, 2 * PI); g.fill(); g.fillStyle = Palette.shade(c, 0.15); g.beginPath(); g.ellipse(x - 0.08, FL - 0.3, 0.22, 0.12, 0, 0, 2 * PI); g.fill(); }
        } else if (s === 'bank') {
          box(g, 0.3, 0.55, 1.2, 0.75, '#8a6040', 0.01); box(g, 0.36, 0.61, 1.08, 0.63, '#a9c4d8', 0.004);
          g.fillStyle = '#7f9f6a'; g.beginPath(); g.moveTo(0.36, 1.24); g.lineTo(0.8, 0.9); g.lineTo(1.1, 1.08); g.lineTo(1.44, 0.85); g.lineTo(1.44, 1.24); g.fill();
          box(g, 0.45, FL - 0.42, 0.34, 0.42, '#5a4c48', 0.03);
          for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#4f7a4a' : '#6b9a5a'; g.beginPath(); g.ellipse(0.62 + Math.cos(i * 1.7) * 0.22, FL - 0.95 + Math.sin(i * 1.1) * 0.35, 0.07, 0.13, i, 0, 2 * PI); g.fill(); }
          line(g, 0.62, FL - 0.42, 0.62, FL - 1.1, '#6b5040', 0.03);
        }
        // the right end: a meeting room's glass door, a board on wheels, table football, cabinets, a pod
        if (s === 'open') { box(g, 8.3, 0.3, 1.0, FL - 0.3, '#c8ccd2', 0.01); box(g, 8.36, 0.36, 0.88, FL - 0.42, '#d6e4ec', 0.004); line(g, 8.45, 1.6, 8.45, 1.9, '#4b5058', 0.03); }
        else if (s === 'modern') { box(g, 8.2, 0.7, 1.0, 0.9, '#fbfbf7', 0.01); for (let i = 0; i < 9; i++) box(g, 8.3 + (i % 3) * 0.3, 0.8 + Math.floor(i / 3) * 0.25, 0.18, 0.16, ['#f2d06b', '#9fd3a8', '#f3a6a0'][i % 3], 0.005); line(g, 8.3, 1.6, 8.25, FL - 0.06, '#4b5058', 0.025); line(g, 9.1, 1.6, 9.15, FL - 0.06, '#4b5058', 0.025); }
        else if (s === 'startup') {
          box(g, 8.0, FL - 0.95, 1.3, 0.22, '#3f8f8a', 0.02); box(g, 8.05, FL - 0.9, 1.2, 0.1, '#5faa5a', 0.01);
          for (let i = 0; i < 4; i++) { line(g, 8.15 + i * 0.32, FL - 1.0, 8.15 + i * 0.32, FL - 0.7, '#c8ccd2', 0.015); circle(g, 8.15 + i * 0.32, FL - 0.86, 0.03, i % 2 ? '#c84f43' : '#4f7a9a'); }
          line(g, 8.1, FL - 0.73, 8.1, FL, '#2b2e35', 0.05); line(g, 9.2, FL - 0.73, 9.2, FL, '#2b2e35', 0.05);
        } else if (s === 'bank') { for (let i = 0; i < 2; i++) { box(g, 8.25 + i * 0.5, FL - 1.3, 0.46, 1.3, '#a9b0b8', 0.01); for (let k = 0; k < 4; k++) line(g, 8.4 + i * 0.5, FL - 1.15 + k * 0.32, 8.56 + i * 0.5, FL - 1.15 + k * 0.32, '#5d636d', 0.02); } }
        else { g.fillStyle = W.light; g.beginPath(); g.ellipse(8.85, FL - 0.9, 0.75, 1.05, 0, PI, 2 * PI); g.lineTo(9.6, FL); g.lineTo(8.1, FL); g.fill(); g.fillStyle = '#e9e4da'; g.beginPath(); g.ellipse(8.85, FL - 0.75, 0.55, 0.8, 0, PI, 2 * PI); g.lineTo(9.4, FL); g.lineTo(8.3, FL); g.fill(); }
        // the far row, in the haze (in a bank: the cubicles' panels with the heads above)
        const far = layerFor(g);
        const fg = far.getContext('2d');
        fg.setTransform(g.getTransform());
        for (let i = 0; i < 3; i++) {
          const x = DESKS[i] - 1.05, yb = FL - 0.12;
          if (s !== 'bank') { fg.fillStyle = L.desk; fg.fillRect(x - 0.1, yb - 0.78, 1.4, 0.04); if (SCR[s]) box(fg, x + 0.2, yb - 1.3, 0.46, 0.3, '#3a3f4a', 0.012); }
          if (!late) put(fg, folk(10 + i, L.folk), x, yb, 'desk', 1, 2 + i * 1.7, null, 0.94);
          if (s === 'bank') box(fg, x - 0.4, yb - 1.12, 1.7, 1.12, '#9aa3ae', 0.02);
        }
        haze(g, far, L.wall, 0.45);
        // the near row: the chairs, the desks, the monitors' bodies (the screens are live)
        for (let i = 0; i < DESKS.length; i++) {
          const x = DESKS[i];
          officeChair(g, x, FL, 1, L.chair);
          workDesk(g, x, FL, L.desk, L.leg, s === 'open' || s === 'bank');
          monitorAt(g, s, x, y);
          if (s === 'bank' && i < DESKS.length - 1) box(g, x + 1.45, FL - 1.4, 0.05, 1.4, '#9aa3ae', 0.01);
          if (i !== HD) paper(g, x + 0.3, FL - 0.79, 0.2);
        }
        cup(g, DESKS[HD] + 0.95, FL - 0.79, '#c8784a');
      },
      live(g, view, t) {
        const s = style(view), L = LOOK[s], late = lateAt(view), sc = SCR[s];
        setAr(s === 'future');
        for (let k = 0; k < DESKS.length; k++) {
          if (!sc) continue;
          const x = DESKS[k] + sc[0], y = FL - sc[1];
          if (k === HD || !late) codeScreen(g, x, y, sc[2], sc[3], t, k); else box(g, x, y, sc[2], sc[3], '#1a1d24', 0.004);
        }
        // the colleagues (one stays late now and then); the right one turns round for a chat
        const hf = hourOf(view);
        if (!late) put(g, folk(1, L.folk), DESKS[0], FL, Math.sin(t * 0.17) > 0.75 ? 'sit' : 'desk', 1, t);
        if (!late || (hf >= 19.5 && hf < 22)) {
          const c = t % 26;
          if (c < 19 || late) put(g, folk(2, L.folk), DESKS[2], FL, 'desk', 1, t + 2);
          else put(g, folk(2, L.folk), DESKS[2] - 0.55, FL, 'talk', -1, t);
        }
        const H = heroOf(view, 0, s === 'startup' || s === 'future' ? 'hoodie' : 'shirt');
        const head = hero(g, H, DESKS[HD], FL, H.tired && Math.sin(t * 0.3) > 0.5 ? 'sit' : 'desk', 1, t);
        if (s === 'future') for (let k = 0; k < DESKS.length; k++) if (k === HD || !late) holo(g, DESKS[k] + 0.32, FL - 1.62 + Math.sin(t * 0.8 + k) * 0.012, 0.62, 0.36, t, k);
        // someone walks by in front now and then (in the day)
        if (!late) { const c = (t + 7) % 22; if (c < 9) put(g, folk(3, L.folk), -0.6 + c / 9 * 10.6, FL + 0.16, 'walk', 1, t, null, 1.02); }
        setAr(false);
        return head;
      },
      lights(g, pal, t, view) {
        const s = style(view), late = lateAt(view);
        sunbeams(g, this, pal, view);
        if (s === 'open' || s === 'bank') for (const x of TUBES) glowAt(g, x + 0.6, 0.26, 1.4, '#fffbea', 0.16 + 0.2 * pal.night);
        else if (s === 'future') glowAt(g, 4.7, 0.3, 4.5, '#fff6e0', 0.1 + 0.15 * pal.night);
        else for (const x of DESKS) glowAt(g, x + 0.55, 0.8, 0.9, '#ffc477', 0.2 + 0.4 * pal.night);
        if (s === 'startup') glowAt(g, 1.42, 0.75, 0.9, '#ff7ab6', 0.25 + 0.35 * pal.night);
        for (let k = 0; k < DESKS.length; k++) if (k === HD || !late) glowAt(g, DESKS[k] + 0.5, FL - (s === 'future' ? 1.45 : 1.15), 0.7, s === 'future' ? '#7fe8ff' : '#8fc8ff', 0.12 + 0.3 * pal.night);
      },
      tint: (pal) => Palette.mix(Palette.mix('#fbfaf6', '#e8dcc8', pal.night * 0.6), pal.light, 0.08)
    };
  })();

  // The meeting: a meeting room behind a glass wall onto the open space — a stand-up at the board of sticky notes in
  // the morning, later a meeting at the long table with someone presenting at the screen (the remote colleagues in
  // a call grid on it from 2020). A remote job's meeting is a call at the desk at home; in the 2030s the colleagues
  // stand in the room as holograms.
  (() => {
    const FL = 3.0, T0 = 3.0, T1 = 6.0;
    const standup = (view) => { const hf = hourOf(view); return hf >= 8 && hf < 11.5; };
    PLACES.meeting = {
      w: 9.0, h: 3.28, fl: FL, minW: 5.0, prefW: 8.6, focus: 4.2, top: '#e4e6e4', windows: null,
      pick: (view) => { const j = jobOf(view); return j && j.where === 'remote' ? 'meeting-remote' : null; },
      variant: (view) => (yearOf(view) >= 2016 ? 'tv' : '') + (yearOf(view) >= 2030 ? '+' : ''),
      bg(g, view) {
        const y = yearOf(view);
        room(g, this, '#e4e6e4', '#9fb0b8', '#8e8a84', 0.4);
        for (const x of [1.0, 5.2]) tube(g, x, 0.06, 1.2);
        // the glass wall onto the open space: the desks and the people there, hazed, a frosted band
        const far = layerFor(g);
        const fg = far.getContext('2d');
        fg.setTransform(g.getTransform());
        fg.fillStyle = '#d6dad8'; fg.fillRect(2.95, 0.3, 3.4, FL - 0.35);
        for (let i = 0; i < 3; i++) {
          const x = 3.25 + i * 1.1;
          fg.fillStyle = '#cfc6b4'; fg.fillRect(x - 0.1, FL - 0.9, 0.95, 0.04);
          box(fg, x + 0.25, FL - 1.4, 0.42, 0.3, '#3a3f4a', 0.01);
          put(fg, folk(14 + i, 'office'), x, FL - 0.12, 'desk', 1, 3 + i, null, 0.9);
        }
        haze(g, far, '#e8eef2', 0.5);
        g.fillStyle = 'rgba(200, 225, 235, 0.25)'; g.fillRect(2.95, 0.3, 3.4, FL - 0.35);
        g.fillStyle = 'rgba(255, 255, 255, 0.55)'; g.fillRect(2.95, 1.35, 3.4, 0.22);
        for (const x of [2.95, 4.65, 6.35]) box(g, x - 0.03, 0.25, 0.06, FL - 0.25, '#8e949c', 0.005);
        box(g, 2.92, 0.24, 3.46, 0.06, '#8e949c', 0.005);
        // the board of sticky notes: to do, doing, done
        box(g, 0.35, 0.7, 2.3, 1.2, '#fbfbf7', 0.01);
        for (let c = 0; c < 3; c++) {
          line(g, 0.35 + (c + 1) * 0.766, 0.78, 0.35 + (c + 1) * 0.766, 1.82, '#c8ccd2', 0.008);
          box(g, 0.45 + c * 0.766, 0.76, 0.5, 0.05, '#4b5058', 0.01);
          for (let i = 0; i < 4 - c; i++) box(g, 0.45 + c * 0.766 + (i % 2) * 0.28, 0.88 + Math.floor(i / 2) * 0.24 + c * 0.05, 0.22, 0.18, ['#f2d06b', '#9fd3a8', '#f3a6a0', '#a8c8f0'][(i + c) % 4], 0.006);
        }
        box(g, 0.35, 1.9, 2.3, 0.04, '#c8ccd2', 0.005);
        // the screen on the right wall (a projector's before 2016)
        if (y >= 2016) box(g, 6.75, 0.65, 1.9, 1.1, '#1f2230', 0.03);
        else { box(g, 6.75, 0.35, 1.9, 0.05, '#3e4450', 0.02); box(g, 6.8, 0.4, 1.8, 1.25, '#f6f6f2', 0.005); }
        // the chairs at the table's ends (the table itself is live: people sit behind it)
        chair(g, T0 - 0.45, FL, 1, '#3e4450'); chair(g, T1 + 0.5, FL, -1, '#3e4450');
        box(g, 8.6, FL - 0.5, 0.28, 0.5, '#c97c5d', 0.03);
        g.fillStyle = '#5f9a58'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(8.74 + Math.cos(i) * 0.12, FL - 0.82 + Math.sin(i * 1.7) * 0.18, 0.08, 0.2, i, 0, 2 * PI); g.fill(); }
      },
      live(g, view, t) {
        const y = yearOf(view), up = standup(view);
        setAr(y >= 2030);
        // the screen: a call grid of the remote colleagues, else a chart
        if (y >= 2020) callGrid(g, 6.82, 0.72, 1.76, 0.96, t, 3, 2, view);
        else {
          const sx = y >= 2016 ? 6.82 : 6.85, sy = y >= 2016 ? 0.72 : 0.45;
          if (y >= 2016) { g.fillStyle = '#f4f6f8'; g.fillRect(sx, sy, 1.76, 0.96); }
          g.fillStyle = '#3f8f8a'; g.fillRect(sx + 0.1, sy + 0.08, 1.2, 0.1);
          for (let i = 0; i < 6; i++) { const hh = 0.15 + h01(i, 19) * 0.5; g.fillStyle = i === 4 ? '#e3a33a' : '#4f7a9a'; g.fillRect(sx + 0.15 + i * 0.25, sy + 0.86 - hh, 0.16, hh); }
        }
        let head;
        const who = (i) => folk(30 + i, 'office');
        if (up) {
          // the stand-up: everyone on their feet by the board, speaking in turn
          box(g, T0, FL - 0.78, T1 - T0, 0.05, '#e8dcc6', 0.01); line(g, T0 + 0.15, FL - 0.74, T0 + 0.15, FL, '#4b5058', 0.04); line(g, T1 - 0.15, FL - 0.74, T1 - 0.15, FL, '#4b5058', 0.04);
          const turn = Math.floor(t / 4) % 5;
          put(g, who(0), 1.0, FL + 0.1, turn === 0 ? 'board' : 'stand', turn === 0 ? -1 : 1, t);
          put(g, who(1), 1.85, FL + 0.1, turn === 1 ? 'talk' : 'stand', -1, t + 1, turn === 1 ? null : 'mug');
          put(g, who(2), 3.55, FL + 0.1, turn === 3 ? 'talk' : 'stand', -1, t + 2);
          put(g, who(3), 4.35, FL + 0.1, turn === 4 ? 'talk' : 'stand', -1, t + 3, 'mug');
          head = hero(g, heroOf(view, 0.1, 'shirt'), 2.7, FL + 0.1, turn === 2 ? 'talk' : 'stand', -1, t);
        } else {
          // the meeting at the table: the far side behind it, the presenter at the screen
          put(g, who(1), 3.9, FL - 0.06, 'sit', 1, t + 1, 'mug');
          put(g, who(2), 4.8, FL - 0.06, 'sit', 1, t + 2);
          put(g, who(3), 5.55, FL - 0.06, Math.sin(t * 0.2) > 0.6 ? 'desk' : 'sit', 1, t + 3);
          box(g, T0, FL - 0.78, T1 - T0, 0.05, '#e8dcc6', 0.01);
          box(g, T0 + 0.1, FL - 0.73, T1 - T0 - 0.2, 0.5, '#cdbfa6', 0.01);
          laptopOn(g, T0 + 0.25, FL - 0.78, 1);
          cup(g, 4.3, FL - 0.78); paper(g, 5.0, FL - 0.78, 0.25);
          put(g, who(0), 6.55, FL, Math.sin(t * 0.4) > 0.2 ? 'talk' : 'stand', -1, t);
          head = hero(g, heroOf(view, 0, 'shirt'), T0 - 0.4, FL, Math.sin(t * 0.23) > 0.4 ? 'sit' : 'desk', 1, t);
        }
        setAr(false);
        return head;
      },
      lights(g, pal, t, view) {
        glowAt(g, 7.7, 1.2, 1.2, '#cfe6ff', yearOf(view) >= 2016 ? 0.12 + 0.2 * pal.night : 0.05);
        for (const x of [1.0, 5.2]) glowAt(g, x + 0.6, 0.26, 1.4, '#fffbea', 0.16 + 0.2 * pal.night);
      },
      tint: (pal) => Palette.mix(Palette.mix('#fbfaf6', '#e8e0d0', pal.night * 0.5), pal.light, 0.08)
    };
    // the remote meeting: a call at the desk at home (a big screen of faces), or the holograms of the 2030s
    const holoNow = (view) => yearOf(view) >= 2030;
    PLACES['meeting-remote'] = {
      w: 7.6, h: 3.04, fl: 2.76, minW: 4.6, prefW: 6.6, focus: 3.5, top: '#e9dcc6',
      windows: [{ x: 0.55, y: 0.45, w: 1.4, h: 1.3 }],
      outside: cityOutside(31, 0.25),
      variant: (view) => (holoNow(view) ? 'holo' : 'call'),
      bg(g, view) {
        const fl = this.fl, ho = holoNow(view);
        room(g, this, '#e9dcc6', null, '#b98a5e', 0);
        frame(g, this.windows[0]);
        g.fillStyle = Palette.FABRIC.curtain; g.fillRect(0.3, 0.35, 0.22, 1.6); g.fillRect(1.98, 0.35, 0.22, 1.6);
        // the bookshelf, a picture, a lamp
        box(g, 5.7, 0.55, 1.3, fl - 0.55, W.dark, 0.01);
        for (let r = 0; r < 4; r++) {
          box(g, 5.76, 0.6 + r * 0.55, 1.18, 0.5, '#5a4030', 0.005);
          let x = 5.8;
          while (x < 6.85) { const bw = 0.05 + h01(r, x * 100) * 0.05, bh = 0.3 + h01(x * 100, r) * 0.15; box(g, x, 1.1 + r * 0.55 - bh, bw, bh, ['#b5574a', '#4f7a9a', '#e3b04a', '#6b8f6a', '#e9e4da'][Math.floor(h01(r * 7, x * 50) * 5)], 0.005); x += bw + 0.01; }
        }
        box(g, 2.6, 0.6, 0.6, 0.45, W.mid, 0.01); box(g, 2.65, 0.65, 0.5, 0.35, '#e8b38a', 0.004); circle(g, 2.95, 0.8, 0.08, '#f3d98a');
        if (!ho) {
          // the desk with the big screen (the call is live)
          shadow(g, 2.75, fl - 0.76, 2.3, 0.76);
          box(g, 2.7, fl - 0.79, 2.4, 0.05, W.light, 0.01);
          box(g, 2.75, fl - 0.74, 0.05, 0.74, W.dark, 0.008); box(g, 4.95, fl - 0.74, 0.05, 0.74, W.dark, 0.008);
          line(g, 3.95, fl - 0.79, 3.95, fl - 1.0, '#2b2e35', 0.035); box(g, 3.83, fl - 0.82, 0.24, 0.035, '#2b2e35', 0.006);
          box(g, 3.25, fl - 1.62, 1.4, 0.66, '#2b2e35', 0.02);
          box(g, 4.65, fl - 0.95, 0.06, 0.16, '#3a3f4a', 0.01); line(g, 4.68, fl - 0.95, 4.55, fl - 1.15, '#3a3f4a', 0.02);
          box(g, 4.4, fl - 1.25, 0.3, 0.06, '#e8c48a', 0.02);
          officeChair(g, 3.05, fl, 1, '#3f5a6a');
        } else {
          // a soft rug and the projector's disc on the floor
          g.fillStyle = Palette.FABRIC.rug; g.beginPath(); g.ellipse(4.1, fl + 0.12, 1.9, 0.12, 0, 0, 2 * PI); g.fill();
          box(g, 3.95, fl - 0.08, 0.3, 0.08, '#c8ccd2', 0.03);
        }
        box(g, 0.6, fl - 0.4, 0.3, 0.4, '#c97c5d', 0.03);
        g.fillStyle = '#5f9a58'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(0.75 + Math.cos(i) * 0.12, fl - 0.72 + Math.sin(i * 1.7) * 0.18, 0.08, 0.2, i, 0, 2 * PI); g.fill(); }
      },
      live(g, view, t) {
        const fl = this.fl;
        if (!holoNow(view)) {
          callGrid(g, 3.29, fl - 1.58, 1.32, 0.58, t, 3, 2, view);
          laptopOn(g, 3.55, fl - 0.79, 1); cup(g, 4.4, fl - 0.79, '#c8784a');
          const H = heroOf(view, 0.1);
          return hero(g, H, 3.05, fl, Math.floor(t / 3.5) % 6 === 5 ? 'sit' : 'desk', 1, t);
        }
        // the holograms: the colleagues standing in the room, translucent, with light running over them
        setAr(true);
        const H = heroOf(view, 0.1);
        const head = hero(g, H, 2.6, fl, Math.floor(t / 3.5) % 4 === 3 ? 'talk' : 'stand', 1, t);
        setAr(false);
        g.save(); g.globalAlpha = 0.5;
        const xs = [3.6, 4.4, 5.2];
        for (let i = 0; i < 3; i++) put(g, folk(60 + i, 'office'), xs[i], fl, Math.floor(t / 3.5) % 4 === i ? 'talk' : 'stand', -1, t + i);
        g.restore();
        g.fillStyle = 'rgba(120, 220, 255, 0.18)'; g.beginPath(); g.moveTo(3.95, fl - 0.08); g.lineTo(4.25, fl - 0.08); g.lineTo(5.6, fl - 2.0); g.lineTo(3.1, fl - 2.0); g.fill();
        for (let k = 0; k < 14; k++) { const yy = fl - 2.0 + ((k * 0.14 + t * 0.2) % 2.0); line(g, 3.2, yy, 5.55, yy, 'rgba(160, 240, 255, 0.18)', 0.008); }
        return head;
      },
      lights(g, pal, t, view) {
        sunbeams(g, this, pal, view);
        if (holoNow(view)) glowAt(g, 4.3, this.fl - 1.0, 1.6, '#7fe8ff', 0.22);
        else glowAt(g, 3.95, this.fl - 1.3, 0.9, '#8fc8ff', 0.15 + 0.3 * pal.night);
        glowAt(g, 4.55, this.fl - 1.2, 0.8, '#ffc477', 0.1 + 0.4 * pal.night);
      },
      tint: (pal) => Palette.mix(Palette.mix('#ffffff', pal.light, 0.5), '#f2d9b8', pal.night * 0.4)
    };
  })();

  // The gym: treadmills under the windows, the mirror wall, a rack of dumbbells, a bench, mats — the hero running
  // (or stretching on a mat for yoga); swimming is the pool, the hero swimming lengths.
  (() => {
    const FL = 3.0, TM = [0.45, 2.2];
    PLACES.gym = {
      w: 9.2, h: 3.28, fl: FL, minW: 5.0, prefW: 7.4, focus: 3.7, top: '#d9dcdc',
      pick: (view) => (detailOf(view) === 'swimming' ? 'pool' : null),
      windows: [{ x: 0.45, y: 0.3, w: 1.6, h: 0.95 }, { x: 2.3, y: 0.3, w: 1.6, h: 0.95 }, { x: 4.15, y: 0.3, w: 1.6, h: 0.95 }],
      outside: cityOutside(53, 0.35),
      bg(g) {
        room(g, this, '#d9dcdc', '#3e4450', '#4b5058', 0.5);
        for (const w of this.windows) frame(g, w, '#3e4450');
        // a wall graphic, the mirror
        g.fillStyle = '#e5704f'; g.beginPath(); g.moveTo(6.1, 0.3); g.lineTo(9.2, 0.3); g.lineTo(9.2, 0.62); g.lineTo(6.5, 0.62); g.fill();
        g.fillStyle = '#4f8a96'; g.beginPath(); g.moveTo(6.6, 0.72); g.lineTo(9.2, 0.72); g.lineTo(9.2, 0.92); g.lineTo(6.9, 0.92); g.fill();
        const mg = g.createLinearGradient(4.1, 1.4, 8.9, 2.5);
        mg.addColorStop(0, '#c4d2da'); mg.addColorStop(0.45, '#e8f0f4'); mg.addColorStop(0.55, '#d6e2e8'); mg.addColorStop(1, '#b4c4ce');
        box(g, 4.05, 1.38, 5.0, FL - 0.5 - 1.38, '#8e949c', 0.01); g.fillStyle = mg; g.fillRect(4.1, 1.43, 4.9, FL - 0.6 - 1.38);
        g.fillStyle = 'rgba(255, 255, 255, 0.35)'; for (const x of [4.6, 6.9]) { g.beginPath(); g.moveTo(x, 1.43); g.lineTo(x + 0.25, 1.43); g.lineTo(x - 0.2, FL - 0.55); g.lineTo(x - 0.45, FL - 0.55); g.fill(); }
        // the mats, the rack of dumbbells, the bench, a kettlebell
        box(g, 4.25, FL - 0.03, 1.25, 0.03, '#6b9a7a', 0.01);
        box(g, 5.95, FL - 0.8, 1.4, 0.05, MT.dark, 0.01); box(g, 5.95, FL - 0.42, 1.4, 0.05, MT.dark, 0.01);
        line(g, 6.0, FL - 0.8, 6.0, FL, MT.dark, 0.04); line(g, 7.3, FL - 0.8, 7.3, FL, MT.dark, 0.04);
        for (let i = 0; i < 5; i++) for (const yy of [FL - 0.86, FL - 0.48]) { const c = ['#c25b4b', '#4f7a9a', '#e3b04a', '#6b9a7a', '#3e4450'][i]; box(g, 6.08 + i * 0.25, yy - 0.04, 0.05, 0.1, c, 0.01); box(g, 6.2 + i * 0.25, yy - 0.04, 0.05, 0.1, c, 0.01); line(g, 6.1 + i * 0.25, yy + 0.01, 6.24 + i * 0.25, yy + 0.01, '#8e949c', 0.015); }
        box(g, 7.6, FL - 0.48, 1.05, 0.09, '#c25b4b', 0.03); line(g, 7.75, FL - 0.4, 7.75, FL, MT.dark, 0.04); line(g, 8.5, FL - 0.4, 8.5, FL, MT.dark, 0.04);
        box(g, 8.8, FL - 0.2, 0.2, 0.2, '#2b2e35', 0.06); line(g, 8.84, FL - 0.22, 8.96, FL - 0.22, '#2b2e35', 0.03);
        box(g, 8.3, FL - 0.62, 0.06, 0.14, '#7fc0e8', 0.02);
        // the treadmills' bases and posts (the belts and the screens are live)
        for (const x of TM) {
          shadow(g, x, FL - 0.06, 1.55, 0.08);
          box(g, x, FL - 0.2, 1.55, 0.2, '#2b2e35', 0.03);
          line(g, x + 1.42, FL - 0.18, x + 1.32, FL - 1.15, '#5d636d', 0.05);
          box(g, x + 1.15, FL - 1.3, 0.38, 0.17, '#3a3f4a', 0.03);
        }
      },
      live(g, view, t) {
        for (const x of TM) {
          // the belt runs, the console shows the speed
          g.fillStyle = '#4b5058'; g.fillRect(x + 0.05, FL - 0.21, 1.4, 0.03);
          g.fillStyle = '#5d636d'; for (let s = -((t * 2.6) % 0.2); s < 1.4; s += 0.2) if (s >= 0) g.fillRect(x + 0.05 + s, FL - 0.21, 0.05, 0.03);
          box(g, x + 1.2, FL - 1.27, 0.28, 0.1, '#1d2640', 0.01);
          g.fillStyle = '#7fe07f'; g.fillRect(x + 1.23, FL - 1.24, 0.06 + ((t * 0.3) % 1) * 0.16, 0.03);
        }
        const H = heroOf(view, 0.2); H.clothes = 'sport';
        put(g, folk(20, 'sport'), TM[0] + 0.6, FL - 0.2, 'run', 1, t);
        put(g, folk(21, 'sport'), 6.65, FL + 0.08, Math.sin(t * 0.7) > 0 ? 'cheer' : 'stand', -1, t);
        put(g, folk(22, 'sport'), 8.1, FL, 'sit', -1, t + 3);
        let head;
        if (detailOf(view) === 'yoga') {
          put(g, folk(23, 'sport'), TM[1] + 0.6, FL - 0.2, 'run', 1, t + 1);
          head = hero(g, H, 4.85, FL - 0.03, Math.floor(t / 5) % 2 ? 'cheer' : 'stand', 1, t);
        } else head = hero(g, H, TM[1] + 0.6, FL - 0.2, 'run', 1, t);
        for (const x of TM) line(g, x + 1.25, FL - 1.02, x + 0.95, FL - 1.0, '#7f8690', 0.03);
        return head;
      },
      lights(g, pal, t, view) {
        sunbeams(g, this, pal, view);
        for (const x of [1.25, 3.1, 4.95]) glowAt(g, x, 0.1, 1.3, '#fffbea', 0.12 + 0.2 * pal.night);
        for (const x of TM) glowAt(g, x + 1.34, FL - 1.22, 0.3, '#7fe07f', 0.2);
      },
      tint: (pal) => Palette.mix(Palette.mix('#fbfbfa', '#e4e2dc', pal.night * 0.5), pal.light, 0.08)
    };
    // the pool: the deck, the basin cut away, the hero swimming lengths with another swimmer, the lifeguard's chair
    const DECK = 2.55, SURF = 2.64, PX0 = 1.0, PX1 = 8.3;
    // a swimmer at the surface: the run pose turned flat, the head forward, the face down in the water
    function swim(g, who, x, facing, t, k) {
      g.save(); g.translate(x - facing * 0.85 * k, SURF + 0.03); g.rotate(facing * (PI / 2 - 0.3));
      P.shadow = false; put(g, who, 0, 0, 'run', facing, t * 0.8, null, k); P.shadow = true;
      g.restore();
    }
    PLACES.pool = {
      w: 9.2, h: 3.28, fl: DECK, minW: 5.0, prefW: 7.4, focus: 4.2, top: '#e3eef0',
      windows: [{ x: 1.2, y: 0.3, w: 2.0, h: 1.2 }, { x: 3.55, y: 0.3, w: 2.0, h: 1.2 }, { x: 5.9, y: 0.3, w: 2.0, h: 1.2 }],
      outside: cityOutside(59, 0.3),
      bg(g) {
        room(g, this, '#e3eef0', '#a9d6e0', '#d9e3e6', 0.75);
        g.strokeStyle = 'rgba(120, 160, 170, 0.35)'; g.lineWidth = 0.01;
        for (let y = DECK - 0.75; y < DECK; y += 0.15) { g.beginPath(); g.moveTo(-0.5, y); g.lineTo(this.w + 0.5, y); g.stroke(); }
        for (let x = 0; x < this.w; x += 0.15) { g.beginPath(); g.moveTo(x, DECK - 0.75); g.lineTo(x, DECK); g.stroke(); }
        for (const w of this.windows) frame(g, w, '#e9edf0');
        // the basin: tiles under the water, the edges
        g.fillStyle = '#8fd0e0'; g.fillRect(PX0, DECK, PX1 - PX0, this.h - DECK + 0.5);
        g.strokeStyle = 'rgba(60, 130, 160, 0.35)';
        for (let y = DECK + 0.15; y < this.h + 0.3; y += 0.15) { g.beginPath(); g.moveTo(PX0, y); g.lineTo(PX1, y); g.stroke(); }
        for (let x = PX0; x < PX1; x += 0.15) { g.beginPath(); g.moveTo(x, DECK); g.lineTo(x, this.h + 0.3); g.stroke(); }
        box(g, PX0 - 0.06, DECK - 0.03, 0.12, this.h - DECK + 0.5, '#f4f6f6', 0.01); box(g, PX1 - 0.06, DECK - 0.03, 0.12, this.h - DECK + 0.5, '#f4f6f6', 0.01);
        // the lifeguard's chair, the ladder, a float
        line(g, 0.2, DECK, 0.35, DECK - 1.0, '#f4f6f6', 0.05); line(g, 0.75, DECK, 0.6, DECK - 1.0, '#f4f6f6', 0.05);
        box(g, 0.22, DECK - 1.06, 0.52, 0.08, '#c84f43', 0.02);
        for (let i = 1; i < 3; i++) line(g, 0.24 + i * 0.04, DECK - i * 0.33, 0.71 - i * 0.04, DECK - i * 0.33, '#f4f6f6', 0.03);
        line(g, PX1 - 0.2, DECK - 0.55, PX1 - 0.2, DECK + 0.4, '#c8ccd2', 0.03); line(g, PX1 - 0.2, DECK - 0.55, PX1 - 0.05, DECK - 0.55, '#c8ccd2', 0.03);
        g.strokeStyle = '#e5704f'; g.lineWidth = 0.06; g.beginPath(); g.arc(8.75, DECK - 0.9, 0.2, 0, 2 * PI); g.stroke();
        g.strokeStyle = '#f4f6f6'; g.lineWidth = 0.06; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(8.75, DECK - 0.9, 0.2, i * PI / 2, i * PI / 2 + 0.3); g.stroke(); }
      },
      live(g, view, t) {
        const H = heroOf(view, 0.2); H.clothes = 'sport';
        const L = 4.2, a = 2.0;
        const ph = (t * 0.42) % (2 * L), fwd = ph < L, x = a + (fwd ? ph : 2 * L - ph);
        const ph2 = (t * 0.36 + 3) % (2 * 5.6), x2 = 1.6 + (ph2 < 5.6 ? 5.6 - ph2 : ph2 - 5.6);
        g.save(); g.globalAlpha = 0.65; swim(g, folk(24, 'sport'), x2, ph2 < 5.6 ? -1 : 1, t, 0.9); g.restore();
        put(g, folk(25, 'sport'), 0.47, DECK - 1.03, 'sit', 1, t);
        swim(g, H, x, fwd ? 1 : -1, t, 1);
        HEADM.x = x + (fwd ? 0.7 : -0.7); HEADM.y = SURF - 0.2; HEADM.ok = true;
        const head = HEADM;
        // the water over them, its surface waving, the lane rope, the splashes of the strokes
        g.fillStyle = 'rgba(64, 160, 200, 0.5)';
        g.beginPath(); g.moveTo(PX0, SURF);
        for (let s = 0; s <= 40; s++) { const xx = PX0 + s * (PX1 - PX0) / 40; g.lineTo(xx, SURF + Math.sin(xx * 3 + t * 2) * 0.012); }
        g.lineTo(PX1, this.h + 0.3); g.lineTo(PX0, this.h + 0.3); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255, 255, 255, 0.5)'; g.lineWidth = 0.012; g.beginPath();
        for (let s = 0; s <= 40; s++) { const xx = PX0 + s * (PX1 - PX0) / 40; g.lineTo(xx, SURF + Math.sin(xx * 3 + t * 2) * 0.012); }
        g.stroke();
        for (let x3 = PX0 + 0.1; x3 < PX1; x3 += 0.12) circle(g, x3, SURF - 0.005 + Math.sin(x3 * 3 + t * 2) * 0.012, 0.025, Math.round(x3 / 0.12) % 4 < 2 ? '#c84f43' : '#f4f6f6');
        for (let i = 0; i < 3; i++) { const p = (t * 1.4 + i / 3) % 1; circle(g, x + (fwd ? 0.25 : -0.25) + Math.sin(i * 2) * 0.12, SURF - 0.04 - p * 0.12, 0.025 * (1 - p), 'rgba(255, 255, 255, 0.85)'); }
        return head;
      },
      lights(g, pal, t, view) {
        sunbeams(g, this, pal, view);
        for (let i = 0; i < 6; i++) glowAt(g, 1.6 + i * 1.3 + Math.sin(t * 0.7 + i) * 0.2, SURF + 0.3, 0.45, '#e6fbff', 0.1);
      },
      tint: (pal) => Palette.mix(Palette.mix('#fbfdfd', '#dfe8ea', pal.night * 0.5), pal.light, 0.08)
    };
  })();

  // The park: the running path in front, the meadow, a pond and the trees by the season, the city's skyline far
  // behind; lamps, benches and bushes pass by while the hero runs (or cycles, or strolls); football on the pitch; the
  // weather falls over all of it, the lamps glow at night.
  (() => {
    const FL = 3.0, HOR = 1.85, STEP = 2.7;
    const mode = (view) => {
      const d = detailOf(view), act = view && view.now && view.now.act;
      if (d === 'football') return 'football';
      if (d === 'cycling') return 'bike';
      return !act || act === 'sport' || act === 'work' ? 'run' : 'walk';
    };
    const SPEED = { run: 2.6, bike: 4.2, walk: 1.1, football: 0 };
    // the things along the path's far edge: 0 lamp, 1 bench, 2 bush, 3 nothing
    const thingAt = (i) => { const r = h01(i, 91); return r < 0.34 ? 0 : r < 0.56 ? 1 : r < 0.8 ? 2 : 3; };
    function along(view, t, fn) {
      if (mode(view) === 'football') return;
      const off = t * SPEED[mode(view)];
      for (let i = Math.floor(off / STEP) - 1; i * STEP - off < 10.8; i++) fn(i, i * STEP - off + 0.3, thingAt(i));
    }
    PLACES.park = {
      w: 10.0, h: 3.28, fl: FL, minW: 5.0, prefW: 7.6, focus: 4.6, top: '#9ab8d8', open: true,
      windows: [{ x: -0.5, y: -6, w: 11, h: 6 + HOR + 0.1, gy: -0.8 }],
      outside(g, view, pal, t) {
        clouds(g, -0.5, 11, -0.4, t, pal, view.weather || 'clear');
        cityIn(g, -0.5, 0.25, 11, 1.95, view, t, 97);
        const hz = g.createLinearGradient(0, 0.3, 0, HOR), hc = Palette.mix(pal.skyLow, '#1a2038', pal.night * 0.5);
        hz.addColorStop(0, Palette.rgba(hc, 0)); hz.addColorStop(1, Palette.rgba(hc, 0.45));
        g.fillStyle = hz; g.fillRect(-0.5, 0.3, 11, HOR - 0.2);
      },
      variant: (view) => (snowy(view) ? 's' : '') + (mode(view) === 'football' ? 'f' : ''),
      bg(g, view) {
        const season = view.season || 'autumn', snow = snowy(view), foot = mode(view) === 'football';
        const grass = snow ? '#eef2f6' : { spring: '#9cc777', summer: '#7fae5f', autumn: '#a9a65a', winter: '#9aa58a' }[season];
        // the meadow's gentle hill, the far trees
        g.fillStyle = Palette.shade(grass, -0.06);
        g.beginPath(); g.moveTo(-0.5, HOR + 0.1); for (let s = 0; s <= 22; s++) g.lineTo(-0.5 + s * 0.5, HOR - 0.1 * Math.sin(s * 0.42 + 1)); g.lineTo(10.5, FL); g.lineTo(-0.5, FL); g.fill();
        const far = layerFor(g);
        const fg = far.getContext('2d');
        fg.setTransform(g.getTransform());
        for (let k = 0; k < 9; k++) tree(fg, 0.2 + k * 1.2 + h01(k, 5) * 0.4, HOR + 0.15 - 0.1 * Math.sin(k * 1.3 + 1), 0.55, season, snow, k);
        haze(g, far, '#c8d6e2', 0.45);
        g.fillStyle = grass; g.beginPath(); g.moveTo(-0.5, HOR + 0.35); for (let s = 0; s <= 22; s++) g.lineTo(-0.5 + s * 0.5, HOR + 0.3 + 0.06 * Math.sin(s * 0.7)); g.lineTo(10.5, FL); g.lineTo(-0.5, FL); g.fill();
        if (!foot) {
          // the pond (iced in winter)
          g.fillStyle = season === 'winter' ? '#d8e6ef' : '#6fa8c8'; g.beginPath(); g.ellipse(7.7, HOR + 0.55, 1.3, 0.13, 0, 0, 2 * PI); g.fill();
          g.fillStyle = 'rgba(255, 255, 255, 0.35)'; g.fillRect(7.0, HOR + 0.52, 0.5, 0.015); g.fillRect(7.9, HOR + 0.58, 0.4, 0.015);
        } else {
          // the pitch's line and the goal
          line(g, -0.5, FL - 0.42, 10.5, FL - 0.42, 'rgba(255, 255, 255, 0.7)', 0.02);
          g.strokeStyle = '#f4f6f6'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(8.4, FL - 0.1); g.lineTo(8.4, FL - 1.05); g.lineTo(9.6, FL - 1.0); g.lineTo(9.6, FL - 0.35); g.stroke();
          g.strokeStyle = 'rgba(255, 255, 255, 0.45)'; g.lineWidth = 0.008;
          for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(8.4 + i * 0.15, FL - 1.04); g.lineTo(8.4 + i * 0.15, FL - 0.3); g.stroke(); }
          for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(8.4, FL - 1.05 + i * 0.18); g.lineTo(9.6, FL - 1.0 + i * 0.15); g.stroke(); }
        }
        // the big trees behind the path
        for (const [x, s] of [[0.7, 1.05], [3.3, 1.2], [5.7, 0.95], [9.4, 1.15]]) tree(g, x, FL - 0.4, s, season, snow, x);
        if (!foot) {
          // the path
          g.fillStyle = snow ? '#e2e7ee' : '#d8c29a'; g.fillRect(-0.5, FL - 0.32, 11, 0.36);
          g.fillStyle = snow ? '#c9d2dc' : '#c4ab80'; g.fillRect(-0.5, FL - 0.32, 11, 0.025); g.fillRect(-0.5, FL + 0.02, 11, 0.025);
        }
        g.fillStyle = Palette.shade(grass, 0.04); g.fillRect(-0.5, foot ? FL - 0.4 : FL + 0.04, 11, 1);
      },
      live(g, view, t) {
        const m = mode(view), season = view.season || 'autumn', night = Palette.at(hourOf(view), season).night;
        const snow = snowy(view);
        // the lamps, the benches (someone resting on some), the bushes passing by
        along(view, t, (i, x, k) => {
          if (k === 0) { line(g, x, FL - 0.3, x, FL - 2.3, '#3e4450', 0.05); box(g, x - 0.12, FL - 2.42, 0.24, 0.12, '#3e4450', 0.03); box(g, x - 0.08, FL - 2.31, 0.16, 0.05, night > 0.3 ? '#ffe6a8' : '#e9edf0', 0.02); }
          else if (k === 1) {
            if (h01(i, 93) < 0.5) put(g, folk(40 + (i & 7), snow || season === 'winter' ? 'coat' : 'casual'), x + 0.1, FL - 0.3, 'sit', 1, t + i, h01(i, 94) < 0.5 ? 'mug' : null, 0.96);
            box(g, x - 0.35, FL - 0.78, 0.8, 0.05, W.mid, 0.01); box(g, x - 0.38, FL - 0.95, 0.06, 0.22, W.mid, 0.01);
            line(g, x - 0.3, FL - 0.75, x - 0.3, FL - 0.3, '#3e4450', 0.03); line(g, x + 0.38, FL - 0.75, x + 0.38, FL - 0.3, '#3e4450', 0.03);
          } else if (k === 2) {
            const c = snow ? '#e8eef4' : season === 'autumn' ? '#b8893f' : season === 'winter' ? '#7f8a6a' : '#5f8f4a';
            for (let j = 0; j < 4; j++) circle(g, x - 0.3 + j * 0.2, FL - 0.42 - (j % 2) * 0.1, 0.22, j % 2 ? c : Palette.shade(c, -0.12));
          }
        });
        let head;
        const H = heroOf(view, 0.25, null);
        if (view.now && view.now.act === 'sport') H.clothes = 'sport';
        if (m === 'football') {
          const ph = t * 0.6, bx = 5.0 + 2.4 * Math.sin(ph + 0.7), by = FL - 0.12 - Math.abs(Math.sin(t * 2.4)) * 0.4;
          put(g, folk(44, 'sport'), 6.8 + Math.sin(ph * 1.3) * 1.2, FL - 0.25, 'run', Math.cos(ph * 1.3) > 0 ? 1 : -1, t);
          put(g, folk(45, 'sport'), 8.95, FL - 0.2, Math.sin(t) > 0.3 ? 'cheer' : 'stand', -1, t);
          put(g, folk(46, 'sport'), 2.7 + Math.sin(ph * 0.8 + 2) * 1.0, FL - 0.05, 'run', Math.cos(ph * 0.8 + 2) > 0 ? 1 : -1, t + 1);
          head = hero(g, H, 4.6 + 1.3 * Math.sin(ph), FL + 0.05, 'run', Math.cos(ph) > 0 ? 1 : -1, t);
          circle(g, bx, by, 0.11, '#f4f6f6'); circle(g, bx + 0.03, by - 0.02, 0.04, '#2b2e35');
        } else {
          // someone with a dog coming the other way
          const c = (t * (SPEED[m] + 1.1)) % 30, wx = 11 - c;
          if (wx > -1.5) {
            put(g, folk(47, season === 'winter' ? 'coat' : 'casual'), wx, FL - 0.18, 'walk', -1, t);
            const dx = wx - 0.75, dy = FL - 0.2, st = Math.sin(t * 9) * 0.05;
            line(g, wx - 0.2, FL - 0.95, dx + 0.12, dy - 0.3, '#3e4450', 0.008);
            g.fillStyle = '#a8714c'; g.beginPath(); g.ellipse(dx, dy - 0.26, 0.22, 0.09, 0, 0, 2 * PI); g.fill();
            circle(g, dx - 0.22, dy - 0.33, 0.08, '#a8714c'); circle(g, dx - 0.3, dy - 0.31, 0.04, '#8a5a3a');
            for (const lx of [-0.14, 0.14]) line(g, dx + lx, dy - 0.2, dx + lx + st, dy, '#8a5a3a', 0.03);
            line(g, dx + 0.2, dy - 0.3, dx + 0.3, dy - 0.4 + st, '#a8714c', 0.025);
          }
          if (m === 'bike') {
            const hx = 4.6, wy = FL - 0.1 - 0.33, rot = t * 4.2 / 0.33;
            for (const wx2 of [hx - 0.5, hx + 0.52]) {
              g.strokeStyle = '#2b2e35'; g.lineWidth = 0.04; g.beginPath(); g.arc(wx2, wy, 0.31, 0, 2 * PI); g.stroke();
              for (let s = 0; s < 4; s++) line(g, wx2 - Math.cos(rot + s * PI / 4) * 0.29, wy - Math.sin(rot + s * PI / 4) * 0.29, wx2 + Math.cos(rot + s * PI / 4) * 0.29, wy + Math.sin(rot + s * PI / 4) * 0.29, '#8e949c', 0.008);
            }
            g.strokeStyle = '#4f8a96'; g.lineWidth = 0.04; g.lineJoin = 'round';
            g.beginPath(); g.moveTo(hx - 0.5, wy); g.lineTo(hx - 0.05, wy); g.lineTo(hx - 0.15, wy - 0.45); g.lineTo(hx - 0.5, wy); g.moveTo(hx - 0.05, wy); g.lineTo(hx + 0.38, wy - 0.42); g.lineTo(hx - 0.15, wy - 0.45); g.moveTo(hx + 0.38, wy - 0.42); g.lineTo(hx + 0.52, wy); g.moveTo(hx + 0.38, wy - 0.42); g.lineTo(hx + 0.33, wy - 0.58); g.stroke();
            box(g, hx - 0.26, wy - 0.52, 0.22, 0.05, '#2b2e35', 0.02);
            head = hero(g, H, hx - 0.14, wy - 0.06, 'sit', 1, t);
          } else head = hero(g, H, 4.6, FL - 0.1, m === 'run' ? 'run' : 'walk', 1, t);
        }
        // the grass's tufts in front pass by; autumn's leaves fall, spring's petals drift
        if (m !== 'football' && !snow) {
          const off = t * SPEED[m];
          g.strokeStyle = Palette.shade({ spring: '#9cc777', summer: '#7fae5f', autumn: '#a9a65a', winter: '#9aa58a' }[season], -0.15); g.lineWidth = 0.015;
          g.beginPath();
          for (let i = Math.floor(off / 0.45) - 1; i * 0.45 - off < 10.5; i++) { const x = i * 0.45 - off + h01(i, 3) * 0.3, y = FL + 0.12 + h01(i, 4) * 0.12; g.moveTo(x, y); g.lineTo(x - 0.03, y - 0.08); g.moveTo(x, y); g.lineTo(x + 0.04, y - 0.07); }
          g.stroke();
        }
        if (season === 'autumn' || season === 'spring') {
          for (let i = 0; i < 14; i++) {
            const p = (t * 0.12 + h01(i, 81)) % 1, x = ((h01(i, 82) * 11 - t * 0.3 * (1 + SPEED[m] * 0.3)) % 11 + 11) % 11 - 0.5;
            g.fillStyle = season === 'autumn' ? ['#d98c3f', '#c25b4b', '#e3b04a'][i % 3] : '#f6cdd6';
            g.beginPath(); g.ellipse(x + Math.sin(t * 2 + i) * 0.1, -0.3 + p * (FL + 0.4), 0.04, 0.022, t * 2 + i, 0, 2 * PI); g.fill();
          }
        }
        const w = view.weather;
        if (w === 'snow' || w === 'rain') precip(g, -0.5, -1.5, 11, FL + 1.8, w, t, 7);
        return head;
      },
      lights(g, pal, t, view) {
        if (pal.night < 0.3) return;
        along(view, t, (i, x, k) => { if (k === 0) { glowAt(g, x, FL - 2.28, 0.9, '#ffd28a', 0.45 * pal.night); glowAt(g, x, FL - 0.3, 0.7, '#ffd28a', 0.18 * pal.night); } });
      },
      tint: outdoorTint
    };
  })();

  // The café in town (friends, not the campus): dark green walls and wood, the shop window onto the street, the bar
  // with its bottles and taps and the bartender; the hero and Max at a table with a friend telling a story — coffee
  // in the day, beer in the evening.
  (() => {
    const FL = 3.0, T = [2.0, 4.75], BULBS = [1.2, 2.8, 4.75, 6.4];
    const BARTENDER = { age: 31, heightCm: 178, weightKg: 76, look: { body: 'a', skin: 1, hair: 'buzz', hairColor: 5, eyes: 0, beard: true }, glasses: false, clothes: 'shirt',
      colors: { top: '#2f3646', top2: '#c8784a', bottom: '#2f3646', shoes: '#3a2f2a' }, mood: 0.6, seed: 37 };
    const evening = (view) => { const hf = hourOf(view); return hf >= 17 || hf < 4; };
    function drink(g, x, ev, k) {
      if (!ev) { cup(g, x, FL - 0.76, k ? '#c8784a' : '#f4eee2'); return; }
      box(g, x - 0.035, FL - 0.92, 0.07, 0.16, 'rgba(232, 168, 62, 0.9)', 0.01);
      box(g, x - 0.037, FL - 0.94, 0.074, 0.035, '#fbf6ea', 0.015);
    }
    PLACES.cafe = {
      w: 9.0, h: 3.28, fl: FL, minW: 5.0, prefW: 7.4, focus: 4.4, top: '#3f5248',
      windows: [{ x: 0.35, y: 0.6, w: 3.0, h: 1.5 }],
      outside: cityOutside(41, 0),
      bg(g) {
        room(g, this, '#3f5248', '#6e4a31', '#7a5236', 1.05);
        g.strokeStyle = 'rgba(40, 25, 15, 0.25)'; g.lineWidth = 0.01;
        for (let x = -0.4; x < this.w + 0.4; x += 0.3) { g.beginPath(); g.moveTo(x, FL); g.lineTo(x + 0.15, this.h + 0.2); g.moveTo(x + 0.3, FL); g.lineTo(x + 0.15, this.h + 0.2); g.stroke(); }
        frame(g, this.windows[0], '#2b2e35');
        g.strokeStyle = '#d8b25c'; g.lineWidth = 0.02; g.beginPath(); g.arc(1.85, 1.55, 1.0, PI * 1.2, PI * 1.8); g.stroke();
        // pictures on the wall
        for (const [x, c] of [[3.7, '#c8784a'], [4.45, '#4f8a96'], [5.2, '#e3b04a']]) { box(g, x, 0.75, 0.55, 0.65, '#d8b25c', 0.01); box(g, x + 0.05, 0.8, 0.45, 0.55, c, 0.004); circle(g, x + 0.27, 1.05, 0.12, Palette.shade(c, 0.35)); }
        // the bar's back: the mirror, the shelves of bottles, the chalkboard
        box(g, 6.4, 0.3, 2.5, 0.55, '#2b2e35', 0.02);
        for (let r = 0; r < 4; r++) { g.fillStyle = ['#f2c28a', '#f4f1e8', '#a5d68c', '#e39ab8'][r]; g.fillRect(6.55, 0.4 + r * 0.11, 0.7 + h01(r, 2) * 0.8, 0.035); }
        box(g, 6.4, 0.95, 2.5, 0.9, '#8aa0a8', 0.01);
        for (const yy of [1.35, 1.85]) {
          box(g, 6.35, yy, 2.6, 0.04, W.mid, 0.005);
          for (let i = 0; i < 11; i++) { const c = ['#5a8a5a', '#8a4a3a', '#c9a55a', '#3e5a7a', '#d8d4c8'][Math.floor(h01(i, yy * 10) * 5)]; const bh = 0.22 + h01(i, 4) * 0.1; box(g, 6.45 + i * 0.22, yy - bh, 0.1, bh, c, 0.02); box(g, 6.48 + i * 0.22, yy - bh - 0.07, 0.04, 0.08, c, 0.01); }
        }
        // the Edison bulbs on their wires
        for (const x of BULBS) { line(g, x, -3, x, 0.7, '#2b2e35', 0.01); box(g, x - 0.03, 0.68, 0.06, 0.06, '#3a3f4a', 0.01); circle(g, x, 0.8, 0.065, '#ffe6b0'); }
        // the window table's chairs and table (the hero's table is live)
        chair(g, T[0] - 0.55, FL, 1, W.dark); chair(g, T[0] + 0.55, FL, -1, W.dark);
        chair(g, T[1] - 0.55, FL, 1, W.dark); chair(g, T[1] + 0.55, FL, -1, W.dark);
      },
      live(g, view, t) {
        const ev = evening(view);
        // the bartender behind the counter, the counter, the taps, a customer on a stool
        put(g, BARTENDER, 7.5, FL, Math.sin(t * 0.3) > 0.2 ? 'cook' : 'talk', -1, t);
        box(g, 6.15, FL - 1.1, 2.95, 0.07, '#2b2e35', 0.01); box(g, 6.2, FL - 1.03, 2.85, 1.03, '#5a3c28', 0.01);
        for (let i = 0; i < 5; i++) line(g, 6.35 + i * 0.6, FL - 0.95, 6.35 + i * 0.6, FL - 0.06, '#47301f', 0.014);
        for (let i = 0; i < 3; i++) { line(g, 6.6 + i * 0.16, FL - 1.1, 6.6 + i * 0.16, FL - 1.32, '#c8ccd2', 0.03); box(g, 6.57 + i * 0.16, FL - 1.45, 0.06, 0.13, ['#c84f43', '#e3b04a', '#3f8f8a'][i], 0.02); }
        put(g, folk(33, 'casual'), 6.1, FL, 'sit', 1, t + 4);
        stool(g, 6.1, FL, '#2b2e35');
        drink(g, 6.45, ev, 0);
        // the couple by the window
        put(g, folk(30, 'casual'), T[0] - 0.5, FL, 'sit', 1, t, ev ? null : 'mug');
        put(g, folk(31, 'casual'), T[0] + 0.5, FL, Math.sin(t * 0.25) > 0.5 ? 'eat' : 'sit', -1, t + 2);
        // the friend standing behind the hero's table, telling a story
        put(g, folk(32, 'casual'), T[1] + 0.05, FL - 0.1, Math.sin(t * 0.5) > -0.2 ? 'talk' : 'cheer', -1, t, null, 0.97);
        for (const x of T) {
          box(g, x - 0.4, FL - 0.78, 0.8, 0.05, '#8a6040', 0.02);
          line(g, x, FL - 0.74, x, FL - 0.04, '#2b2e35', 0.045); box(g, x - 0.2, FL - 0.04, 0.4, 0.04, '#2b2e35', 0.01);
        }
        drink(g, T[0] - 0.12, ev, 1); drink(g, T[1] - 0.15, ev, 0); drink(g, T[1] + 0.12, ev, 1);
        const H = heroOf(view, 0.35);
        put(g, maxOf(view), T[1] + 0.5, FL, Math.sin(t * 0.33 + 1) > 0.6 ? 'cheer' : 'sit', -1, t + 2, ev ? null : 'mug');
        return hero(g, H, T[1] - 0.5, FL, Math.sin(t * 0.33) > 0.7 ? 'cheer' : 'sit', 1, t, ev ? null : 'mug');
      },
      lights(g, pal, t, view) {
        sunbeams(g, this, pal, view);
        for (const x of BULBS) glowAt(g, x, 0.85, 1.0, '#ffc477', 0.3 + 0.45 * pal.night);
        glowAt(g, 7.6, 1.4, 1.4, '#ffd9a0', 0.12 + 0.25 * pal.night);
      },
      tint: (pal) => Palette.mix(Palette.mix('#fff6ea', '#f0c89a', pal.night * 0.7), pal.light, 0.1)
    };
  })();

  // The conference: the stage with the big screen (a projector's in the 2010s, an LED wall from 2019, a hologram
  // over the stage in the 2030s), the speaker, a banner, the audience in rows with their badges, the spotlights;
  // the hero in the first row — or on the stage giving the talk.
  (() => {
    const FL = 3.1, ST = FL - 0.42, SEATS = [5.55, 6.45, 7.35, 8.25, 9.15];
    const talking = (view) => !!view && (!!view.talk || detailOf(view) === 'talk');
    const era = (view) => { const y = yearOf(view); return y >= 2030 ? 'holo' : y >= 2019 ? 'led' : 'proj'; };
    const SPEAKER = { age: 38, heightCm: 168, weightKg: 62, look: { body: 'b', skin: 3, hair: 'ponytail', hairColor: 0, eyes: 0, beard: false }, glasses: false, clothes: 'shirt',
      colors: { top: '#3f8f8a', top2: '#2f6f6a', bottom: '#2f3646', shoes: '#e9e4da' }, mood: 0.7, seed: 43 };
    PLACES.conference = {
      w: 9.8, h: 3.38, fl: FL, minW: 5.2, prefW: 7.8, focus: 4.4, top: '#2a2e3e', windows: null,
      variant: era,
      bg(g, view) {
        const e = era(view);
        room(g, this, '#2f3446', '#262a38', '#4e4558', 0.6);
        // the truss with the spots
        box(g, -0.5, 0.06, this.w + 1, 0.08, '#4b5058', 0.01);
        for (let x = -0.4; x < this.w; x += 0.2) line(g, x, 0.07, x + 0.1, 0.13, '#5d636d', 0.01);
        for (const x of [0.9, 2.3, 3.7]) { line(g, x, 0.14, x, 0.22, '#2b2e35', 0.02); g.save(); g.translate(x, 0.26); g.rotate(0.5); box(g, -0.07, -0.06, 0.14, 0.14, '#2b2e35', 0.02); g.restore(); }
        // the screen
        if (e === 'proj') { box(g, 0.5, 0.3, 3.7, 1.7, '#1f2230', 0.01); box(g, 0.55, 0.35, 3.6, 1.6, '#f4f4f0', 0.004); }
        else if (e === 'led') box(g, 0.45, 0.28, 3.8, 1.75, '#14161e', 0.02);
        else { box(g, 0.45, 0.28, 3.8, 1.75, '#1a1e2c', 0.02); g.strokeStyle = 'rgba(120, 220, 255, 0.18)'; g.lineWidth = 0.008; for (let x = 0.6; x < 4.2; x += 0.25) { g.beginPath(); g.moveTo(x, 0.3); g.lineTo(x, 2.0); g.stroke(); } }
        // the stage, its front lights; the banner beside it
        box(g, 0.05, ST, 4.6, FL - ST + 0.02, '#3a3f4e', 0.01); box(g, 0.05, ST, 4.6, 0.04, '#6a7088', 0.01);
        for (let x = 0.4; x < 4.5; x += 0.8) circle(g, x, ST + 0.22, 0.04, '#ffe6a8');
        if (e === 'holo') { box(g, 1.95, ST - 0.08, 0.7, 0.08, '#c8ccd2', 0.03); }
        box(g, 4.85, 0.95, 0.5, FL - 1.0, '#3f8f8a', 0.01);
        circle(g, 5.1, 1.25, 0.15, '#f4f1e8'); circle(g, 5.1, 1.25, 0.08, '#e3a33a');
        for (let i = 0; i < 4; i++) box(g, 4.93, 1.55 + i * 0.12, 0.34 - i * 0.05, 0.05, '#f4f1e8', 0.01);
        box(g, 4.8, FL - 0.05, 0.6, 0.05, '#8e949c', 0.01);
        // the lectern
        box(g, 3.45, ST - 1.1, 0.5, 0.06, '#5d636d', 0.01); box(g, 3.5, ST - 1.06, 0.4, 1.06, '#4b5058', 0.01); circle(g, 3.7, ST - 0.6, 0.08, '#3f8f8a');
        // the far rows of the audience, in the dark
        const far = layerFor(g);
        const fg = far.getContext('2d');
        fg.setTransform(g.getTransform());
        for (let i = 0; i < SEATS.length; i++) put(fg, folk(50 + i, 'casual'), SEATS[i] + 0.4, FL - 0.1, 'sit', -1, 2 + i, null, 0.93);
        haze(g, far, '#2f3446', 0.5);
        for (const x of SEATS) chair(g, x + 0.05, FL, -1, '#3f5a8a');
      },
      live(g, view, t) {
        const e = era(view), talk = talking(view), slide = Math.floor(t / 7) % 3;
        // the slide (or the hologram above the stage)
        if (e !== 'holo') {
          const x = 0.62, y = 0.42, w = 3.46, hh = 1.46, bright = e === 'led';
          if (bright) { g.fillStyle = '#20263a'; g.fillRect(x, y, w, hh); }
          g.fillStyle = bright ? '#e3a33a' : '#3f8f8a'; g.fillRect(x + 0.15, y + 0.1, 2.2, 0.16);
          if (slide === 0) for (let i = 0; i < 7; i++) { const bh = 0.2 + h01(i, 29) * 0.75; g.fillStyle = i === 5 ? '#e3a33a' : bright ? '#7fc8ff' : '#4f7a9a'; g.fillRect(x + 0.3 + i * 0.42, y + hh - 0.1 - bh, 0.26, bh); }
          else if (slide === 1) for (let r = 0; r < 8; r++) { g.fillStyle = CODE[(r + 2) % CODE.length]; g.fillRect(x + 0.25 + (r % 3) * 0.15, y + 0.42 + r * 0.12, 0.6 + h01(r, 7) * 1.6, 0.05); }
          else { g.strokeStyle = bright ? '#7fc8ff' : '#4f7a9a'; g.lineWidth = 0.02; for (const [bx, by] of [[0.4, 0.5], [1.5, 0.45], [2.5, 0.6], [1.1, 0.95]]) g.strokeRect(x + bx, y + by, 0.6, 0.3); g.beginPath(); g.moveTo(x + 1.0, y + 0.65); g.lineTo(x + 1.5, y + 0.6); g.moveTo(x + 2.1, y + 0.6); g.lineTo(x + 2.5, y + 0.75); g.moveTo(x + 1.8, y + 0.75); g.lineTo(x + 1.5, y + 0.95); g.stroke(); }
        } else {
          // a slowly turning cube of light over the emitter
          const cx = 2.3, cy = 1.15, s = 0.42, a = t * 0.5;
          const pts = [];
          for (let i = 0; i < 8; i++) { const X = (i & 1 ? 1 : -1) * s, Y = (i & 2 ? 1 : -1) * s, Z = (i & 4 ? 1 : -1) * s; const xr = X * Math.cos(a) - Z * Math.sin(a), zr = X * Math.sin(a) + Z * Math.cos(a); const yr = Y * Math.cos(0.4) - zr * Math.sin(0.4); pts.push([cx + xr, cy + yr]); }
          g.strokeStyle = 'rgba(140, 235, 255, 0.85)'; g.lineWidth = 0.02; g.beginPath();
          for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i | b][0], pts[i | b][1]); }
          g.stroke();
          g.fillStyle = 'rgba(120, 220, 255, 0.12)'; g.beginPath(); g.moveTo(2.0, ST - 0.08); g.lineTo(2.6, ST - 0.08); g.lineTo(2.9, 0.55); g.lineTo(1.7, 0.55); g.fill();
        }
        // the one on the stage, walking a little and turning to the screen now and then
        const c = t % 16, sx = c < 9 ? 2.7 : c < 10.5 ? 2.7 - (c - 9) / 1.5 * 0.8 : c < 14.5 ? 1.9 : 1.9 + (c - 14.5) / 1.5 * 0.8;
        const spose = c < 9 ? 'talk' : c < 10.5 ? 'walk' : c < 14.5 ? (c < 12 ? 'talk' : 'stand') : 'walk', sfac = c >= 9 && c < 10.5 ? -1 : 1;
        const applause = t % 24 > 21.5;
        setAr(e === 'holo');
        let head;
        if (talk) head = hero(g, heroOf(view, 0.4, 'shirt'), sx, ST, spose, sfac, t);
        else put(g, SPEAKER, sx, ST, spose, sfac, t);
        if (talk) { const top = HEADM.y; badge(g, sx, top, sfac, '#e3a33a'); }
        else badge(g, sx, headTop(SPEAKER, sx, ST, spose, sfac), sfac, '#e3a33a');
        // the audience in the first row; the hero among them (or the usual speaker, when the hero is on stage)
        for (let i = 0; i < SEATS.length; i++) {
          const x = SEATS[i], pose = applause ? 'cheer' : 'sit';
          if (i === 0 && !talk) { head = hero(g, heroOf(view, 0.35, 'hoodie'), x, FL, pose, -1, t); badge(g, x, HEADM.y, -1, '#3f8f8a'); continue; }
          const f = i === 0 ? SPEAKER : folk(55 + i, 'casual');
          put(g, f, x, FL, pose, -1, t + i * 0.7);
          badge(g, x, headTop(f, x, FL, pose, -1), -1, '#3f8f8a');
        }
        setAr(false);
        return head;
      },
      lights(g, pal, t, view) {
        // the spots' beams onto the stage, the screen's light
        for (const [x, tx] of [[0.9, 1.6], [2.3, 2.5], [3.7, 3.0]]) {
          const gr = g.createLinearGradient(0, 0.3, 0, ST);
          gr.addColorStop(0, 'rgba(255, 236, 200, 0.28)'); gr.addColorStop(1, 'rgba(255, 236, 200, 0.05)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(x - 0.05, 0.3); g.lineTo(x + 0.05, 0.3); g.lineTo(tx + 0.55, ST); g.lineTo(tx - 0.55, ST); g.fill();
        }
        glowAt(g, 2.35, 1.15, 2.2, era(view) === 'holo' ? '#7fe8ff' : '#cfe0ff', 0.2);
      },
      tint: () => '#ebe6f2'
    };
  })();

  // The kindergarten's gate in the morning: the bright building with the kids' drawings in the windows, the
  // teacher at the door, the playground behind the fence; the hero brings the kid by the hand, the kid runs in and
  // waves. The kid is the hero's own (the youngest of 1–6), drawn by the hero's puppet.
  (() => {
    const FL = 3.0, DOOR = 4.2, YARD = 5.9, BACK = FL - 0.3;
    const TEACHER = { age: 34, heightCm: 166, weightKg: 64, look: { body: 'b', skin: 2, hair: 'bun', hairColor: 3, eyes: 0, beard: false }, glasses: false, clothes: 'hoodie',
      colors: { top: '#e5704f', top2: '#c25b4b', bottom: '#46506a', shoes: '#e9e4da' }, mood: 0.8, seed: 47 };
    PLACES.kindergarten = {
      w: 9.4, h: 3.28, fl: FL, minW: 5.0, prefW: 7.4, focus: 3.5, top: '#9ab8d8', open: true,
      windows: [{ x: -0.5, y: -6, w: 10.4, h: 6 + 2.1, gy: -0.6 }],
      outside(g, view, pal, t) { clouds(g, -0.5, 10.4, -0.2, t, pal, view.weather || 'clear'); },
      variant: (view) => (snowy(view) ? 's' : ''),
      bg(g, view) {
        const season = view.season || 'autumn', snow = snowy(view);
        const grass = snow ? '#eef2f6' : { spring: '#9cc777', summer: '#7fae5f', autumn: '#a9a65a', winter: '#9aa58a' }[season];
        // the yard's grass, a tree, the playground (a slide, swings, a sandbox)
        g.fillStyle = grass; g.fillRect(-0.5, 2.0, 10.4, BACK - 2.0 + 0.05);
        tree(g, 8.9, BACK - 0.05, 1.05, season, snow, 3);
        g.fillStyle = '#e3b04a'; g.beginPath(); g.moveTo(6.4, BACK); g.lineTo(6.55, BACK - 0.95); g.lineTo(6.75, BACK - 0.95); g.lineTo(7.7, BACK); g.lineTo(7.5, BACK); g.lineTo(6.75, BACK - 0.8); g.lineTo(6.62, BACK); g.fill();
        for (let i = 0; i < 4; i++) line(g, 6.43, BACK - 0.2 - i * 0.2, 6.62, BACK - 0.2 - i * 0.2, '#c25b4b', 0.025);
        line(g, 7.9, BACK, 8.05, BACK - 1.25, '#4f7a9a', 0.05); line(g, 8.75, BACK, 8.6, BACK - 1.25, '#4f7a9a', 0.05); line(g, 7.95, BACK - 1.25, 8.7, BACK - 1.25, '#4f7a9a', 0.05);
        line(g, 8.2, BACK - 1.25, 8.22, BACK - 0.45, '#5d636d', 0.01); line(g, 8.45, BACK - 1.25, 8.43, BACK - 0.45, '#5d636d', 0.01); box(g, 8.15, BACK - 0.47, 0.33, 0.05, '#c84f43', 0.01);
        // the building: the walls, the roof's edge, the windows with the drawings, the door under its canopy
        box(g, -0.5, 0.55, YARD + 0.3, BACK - 0.55 + 0.05, '#f2c98a', 0.01);
        box(g, -0.6, 0.38, YARD + 0.5, 0.2, '#c25b4b', 0.02);
        if (snow || season === 'winter') box(g, -0.6, 0.31, YARD + 0.5, 0.08, '#f4f7fa', 0.03);
        box(g, -0.5, BACK - 0.35, YARD + 0.3, 0.35, '#d9a46a', 0.005);
        const DRAW = [['#e3b04a', 'sun'], ['#c84f43', 'house'], ['#5f9a58', 'flower'], ['#4f7a9a', 'sun']];
        let k = 0;
        for (const x of [0.15, 1.35, 2.55, 5.0]) {
          box(g, x, 0.95, 0.85, 0.95, '#f4f1e8', 0.02); box(g, x + 0.06, 1.01, 0.73, 0.83, '#b9d4e2', 0.005);
          line(g, x + 0.425, 1.01, x + 0.425, 1.84, '#f4f1e8', 0.03);
          // a paper drawing taped in the window
          const [c, what] = DRAW[k++ % DRAW.length];
          box(g, x + 0.1, 1.08, 0.28, 0.34, '#fbf8f2', 0.004);
          if (what === 'sun') { circle(g, x + 0.24, 1.22, 0.06, c); for (let i = 0; i < 8; i++) line(g, x + 0.24 + Math.cos(i * PI / 4) * 0.08, 1.22 + Math.sin(i * PI / 4) * 0.08, x + 0.24 + Math.cos(i * PI / 4) * 0.11, 1.22 + Math.sin(i * PI / 4) * 0.11, c, 0.01); }
          else if (what === 'house') { box(g, x + 0.16, 1.24, 0.16, 0.13, c, 0.004); g.fillStyle = '#6b5040'; g.beginPath(); g.moveTo(x + 0.14, 1.25); g.lineTo(x + 0.24, 1.15); g.lineTo(x + 0.34, 1.25); g.fill(); }
          else { line(g, x + 0.24, 1.38, x + 0.24, 1.25, '#5f9a58', 0.012); for (let i = 0; i < 5; i++) circle(g, x + 0.24 + Math.cos(i * 1.26) * 0.04, 1.21 + Math.sin(i * 1.26) * 0.04, 0.03, '#e39ab8'); circle(g, x + 0.24, 1.21, 0.025, '#e3b04a'); }
        }
        box(g, DOOR - 0.45, 0.95, 0.9, BACK - 0.95, '#f4f1e8', 0.02); box(g, DOOR - 0.38, 1.02, 0.76, BACK - 1.02, '#5f9a58', 0.02);
        circle(g, DOOR, 1.35, 0.14, '#b9d4e2'); circle(g, DOOR + 0.28, 2.0, 0.03, '#e3b04a');
        g.fillStyle = '#c25b4b'; g.beginPath(); g.moveTo(DOOR - 0.6, 0.92); g.quadraticCurveTo(DOOR, 0.6, DOOR + 0.6, 0.92); g.lineTo(DOOR + 0.6, 0.97); g.lineTo(DOOR - 0.6, 0.97); g.fill();
        for (let i = 0; i < 5; i++) box(g, DOOR - 0.5 + i * 0.21, 0.66 - Math.sin(i / 4 * PI) * 0.12, 0.17, 0.17, ['#e3b04a', '#4f8a96', '#c84f43', '#8a72a8', '#5f9a58'][i], 0.02);
        box(g, DOOR - 0.55, BACK - 0.04, 1.1, 0.06, '#c9c3b8', 0.01);
        // the pavement in front
        g.fillStyle = snow ? '#e6ebf1' : '#c9c3b8'; g.fillRect(-0.5, BACK, 10.4, this.h - BACK + 0.5);
        g.strokeStyle = 'rgba(90, 80, 70, 0.15)'; g.lineWidth = 0.01;
        for (let x = -0.4; x < 9.6; x += 0.6) { g.beginPath(); g.moveTo(x, BACK); g.lineTo(x - 0.2, this.h + 0.3); g.stroke(); }
      },
      live(g, view, t) {
        const season = view.season || 'autumn', winter = season === 'winter';
        // a kid already in the yard, running about; the fence in front of the yard
        const yx = YARD + 1.5 + Math.sin(t * 0.5) * 1.0;
        put(g, folk(51, winter ? 'kidcoat' : 'kid'), yx, BACK - 0.02, 'run', Math.cos(t * 0.5) > 0 ? 1 : -1, t, null, 0.95);
        for (let x = YARD + 0.05, i = 0; x < 9.5; x += 0.2, i++) box(g, x, BACK - 0.75 + (i % 2) * 0.05, 0.12, 0.75 - (i % 2) * 0.05, ['#e3b04a', '#4f8a96', '#c84f43', '#8a72a8', '#5f9a58'][i % 5], 0.04);
        line(g, YARD, BACK - 0.55, 9.5, BACK - 0.55, '#8e949c', 0.025);
        box(g, YARD - 0.05, BACK - 0.95, 0.1, 0.95, '#5d636d', 0.02);
        // the teacher at the door; another parent with a kid on the left
        put(g, TEACHER, DOOR + 0.2, BACK + 0.02, Math.sin(t * 0.4) > 0 ? 'talk' : 'stand', -1, t, null, 0.98);
        put(g, folk(52, winter ? 'coat' : 'casual'), 0.75, FL - 0.05, 'phone', 1, t);
        put(g, folk(53, winter ? 'kidcoat' : 'kid'), 1.15, FL - 0.05, 'stand', -1, t + 1);
        // the hero and the kid: hand in hand, a hug, the kid runs to the teacher and waves
        const kid = kidOf(view, winter);
        const H = heroOf(view, 0.4, null);
        const c = t % 15, hx = 2.55;
        let kx = hx + 0.38, kp = 'stand', kf = 1, hp = 'stand';
        if (c >= 5 && c < 6.5) { kf = -1; kp = 'cheer'; hp = 'cheer'; }
        else if (c >= 6.5 && c < 9) { kx = hx + 0.38 + (c - 6.5) / 2.5 * 1.0; kp = 'walk'; }
        else if (c >= 9) { kx = hx + 1.38; kf = -1; kp = 'cheer'; hp = c < 12 ? 'cheer' : 'stand'; }
        put(g, kid, kx, FL - 0.02, kp, kf, t);
        const head = hero(g, H, hx, FL, hp, 1, t);
        const w = view.weather;
        if (w === 'snow' || w === 'rain') precip(g, -0.5, -1.5, 10.4, FL + 1.8, w, t, 7);
        return head;
      },
      lights(g, pal) {
        if (pal.night > 0.25) glowAt(g, DOOR, 0.95, 1.0, '#ffd28a', 0.4 * pal.night);
        if (pal.night > 0.25) for (const x of [0.575, 1.775, 2.975, 5.425]) glowAt(g, x, 1.4, 0.6, '#ffd9a0', 0.3 * pal.night);
      },
      tint: outdoorTint
    };
  })();

  // The commute: a tram car's inside, seats facing each other under the windows, the poles and the swinging
  // straps, the city rushing past outside (the far skyline slow, the near blocks and trees fast, the line's poles
  // flashing by). By the era: an old cream-and-brown tram with phones and papers, a blue car with phones and
  // e-readers from 2018, a light wood-and-green one with AR panels from 2030. In the rush hours the hero stands.
  (() => {
    const FL = 3.0, POLES = [2.83, 5.53];
    const WINS = [{ x: 0.55, y: 0.78, w: 1.9, h: 0.95 }, { x: 3.25, y: 0.78, w: 1.9, h: 0.95 }, { x: 5.95, y: 0.78, w: 1.9, h: 0.95 }];
    const era = (view) => { const y = yearOf(view); return y >= 2030 ? 'c' : y >= 2018 ? 'b' : 'a'; };
    const LOOK = {
      a: { wall: '#e8dcc0', panel: '#b9a888', seat: '#b5674f', pole: '#e3b04a', floor: '#5a5a52', frame: '#4b5058' },
      b: { wall: '#e9ecef', panel: '#9fb0c0', seat: '#3f6f9a', pole: '#c8ccd2', floor: '#6a6e74', frame: '#3e4450' },
      c: { wall: '#f4f1ea', panel: '#d6c09a', seat: '#6b9a7a', pole: '#e9e4da', floor: '#8a8478', frame: '#d9d4ca' }
    };
    const rush = (view) => { const hf = hourOf(view), d = view && view.date && view.date.dow; return d !== 5 && d !== 6 && ((hf >= 7 && hf < 9.5) || (hf >= 16.5 && hf < 18.5)); };
    function seat(g, x, f, col) {
      box(g, x - 0.26, FL - 0.48, 0.52, 0.08, Palette.shade(col, 0.1), 0.03);
      box(g, x - 0.22, FL - 0.41, 0.44, 0.41, '#3e4450', 0.01);
      box(g, x - f * 0.3 - 0.06, FL - 1.2, 0.12, 0.76, col, 0.04);
    }
    // a device in the hands of a seated passenger: a paper, a phone, an e-reader (an AR panel is drawn apart)
    function device(g, x, f, kind) {
      const dx = x + f * 0.3, y = FL - 0.82;
      if (kind === 'paper') { g.save(); g.translate(dx, y); g.rotate(-f * 0.4); box(g, -0.14, -0.2, 0.28, 0.24, '#ece6d6', 0.004); for (let i = 0; i < 4; i++) line(g, -0.1, -0.15 + i * 0.05, 0.1, -0.15 + i * 0.05, '#9a958a', 0.01); g.restore(); }
      else if (kind === 'reader') { g.save(); g.translate(dx, y); g.rotate(-f * 0.5); box(g, -0.07, -0.1, 0.14, 0.18, '#3a3f4a', 0.015); box(g, -0.055, -0.085, 0.11, 0.13, '#e8e6de', 0.004); g.restore(); }
      else { g.save(); g.translate(dx, y); g.rotate(-f * 0.5); box(g, -0.035, -0.07, 0.07, 0.12, '#2b2e35', 0.012); box(g, -0.028, -0.06, 0.056, 0.09, '#7fc8ff', 0.004); g.restore(); }
    }
    // the city passing by in the windows
    function passing(g, view, pal, t) {
      const night = pal.night * 0.85, season = view.season || 'autumn', snow = snowy(view), yr = yearOf(view), yb = 1.8;
      let off = t * 0.45;
      const farCol = Palette.mix(Palette.mix('#9aa6b8', pal.skyLow, 0.45), '#1a2038', night);
      for (let i = Math.floor(off / 0.75) - 1; i * 0.75 - off < 8.5; i++) {
        const x = i * 0.75 - off, hh = 0.15 + h01(i, 31) * 0.4 + (yr >= 2014 && h01(i, 32) > 0.82 ? 0.4 : 0);
        g.fillStyle = farCol; g.fillRect(x, yb - 0.25 - hh, 0.68, hh + 0.3);
        if (night > 0.3) { g.fillStyle = 'rgba(255, 214, 150, 0.7)'; for (let r = 0; r < 4; r++) if (h01(i, r + 40) < 0.4) g.fillRect(x + 0.1 + h01(i, r) * 0.45, yb - 0.25 - hh + 0.08 + r * 0.1, 0.05, 0.04); }
      }
      off = t * 3.0;
      for (let i = Math.floor(off / 1.7) - 1; i * 1.7 - off < 8.5; i++) {
        const x = i * 1.7 - off, r = h01(i, 41);
        if (r < 0.55) {
          const bw = 1.2 + h01(i, 42) * 0.35, bh = 0.4 + h01(i, 43) * 0.45;
          const col = ['#d9b382', '#b5674f', '#e3d3b4', '#a9a59c', '#9fb39a', '#d6a79a'][Math.floor(h01(i, 44) * 6)];
          g.fillStyle = Palette.mix(col, '#141a30', night); g.fillRect(x, yb - bh, bw, bh + 0.1);
          if (yr >= 2030) { g.fillStyle = Palette.mix('#6b9a5a', '#141a30', night); g.fillRect(x - 0.02, yb - bh - 0.05, bw + 0.04, 0.06); }
          else if (snow || season === 'winter') { g.fillStyle = '#f4f7fa'; g.fillRect(x - 0.02, yb - bh - 0.03, bw + 0.04, 0.04); }
          for (let rr2 = 0; rr2 < Math.floor(bh / 0.2); rr2++) for (let cc = 0; cc < Math.floor(bw / 0.22); cc++) {
            g.fillStyle = night > 0.3 && h01(i * 7 + cc, rr2) < 0.45 ? 'rgba(255, 214, 150, 0.9)' : Palette.mix('#e9eef2', '#2a3050', night);
            g.fillRect(x + 0.08 + cc * 0.22, yb - bh + 0.07 + rr2 * 0.2, 0.1, 0.1);
          }
        } else if (r < 0.85) tree(g, x + 0.6, yb + 0.05, 0.55, season, snow, i);
      }
      g.fillStyle = Palette.mix(snow ? '#e6ebf1' : '#7d8a6a', '#141a30', night); g.fillRect(-0.5, yb - 0.02, 9.5, 0.3);
      // the line's poles and its wire
      off = t * 7;
      for (let i = Math.floor(off / 3.3) - 1; i * 3.3 - off < 8.5; i++) line(g, i * 3.3 - off, 0.55, i * 3.3 - off, yb, Palette.mix('#3e4450', '#141a30', night), 0.035);
      line(g, -0.5, 0.86, 9.5, 0.86, Palette.mix('#3e4450', '#141a30', night), 0.008);
    }
    PLACES.train = {
      w: 8.8, h: 3.28, fl: FL, minW: 5.0, prefW: 7.2, focus: 3.9, top: '#d8d4cc',
      windows: WINS, variant: era,
      outside(g, view, pal, t) { passing(g, view, pal, t); },
      bg(g, view) {
        const e = era(view), L = LOOK[e];
        room(g, this, L.wall, L.panel, L.floor, 1.0);
        // the curved ceiling with its lights, the rail of the straps
        g.fillStyle = Palette.shade(L.wall, -0.06); g.beginPath(); g.moveTo(-0.5, -1); g.lineTo(9.3, -1); g.lineTo(9.3, 0.3); g.quadraticCurveTo(4.4, 0.55, -0.5, 0.3); g.fill();
        for (let x = 0.8; x < 8.5; x += 2.7) box(g, x, 0.3, 1.4, 0.06, '#fbfbf4', 0.02);
        line(g, -0.5, 0.52, 9.3, 0.52, L.pole, 0.035);
        for (const w of WINS) {
          rr(g, w.x - 0.08, w.y - 0.08, w.w + 0.16, w.h + 0.16, 0.1); g.strokeStyle = L.frame; g.lineWidth = e === 'c' ? 0.04 : 0.08; g.stroke();
          seat(g, w.x + 0.32, 1, L.seat); seat(g, w.x + w.w - 0.32, -1, L.seat);
        }
        for (const x of POLES) line(g, x, 0.52, x, FL, L.pole, 0.045);
        // the doors at the end, the info screen over them (from 2018)
        box(g, 8.05, 0.62, 0.75, FL - 0.62, Palette.shade(L.panel, -0.1), 0.01); line(g, 8.425, 0.65, 8.425, FL, '#3e4450', 0.015);
        box(g, 8.12, 0.95, 0.24, 0.9, '#b9d4e2', 0.02); box(g, 8.49, 0.95, 0.24, 0.9, '#b9d4e2', 0.02);
        if (e !== 'a') box(g, 7.95, 0.38, 0.85, 0.2, '#1d2233', 0.02);
        if (e === 'c') { box(g, 2.96, FL - 0.5, 0.22, 0.5, W.mid, 0.02); for (let i = 0; i < 6; i++) { g.fillStyle = '#5f9a58'; g.beginPath(); g.ellipse(3.07 + Math.cos(i) * 0.08, FL - 0.7 + Math.sin(i * 1.7) * 0.12, 0.05, 0.14, i, 0, 2 * PI); g.fill(); } }
      },
      live(g, view, t) {
        const e = era(view), L = LOOK[e], yr = yearOf(view), r = rush(view);
        const dev = (i) => (e === 'a' ? (yr < 2013 && i % 2 ? 'paper' : 'phone') : e === 'b' ? (i % 2 ? 'reader' : 'phone') : 'ar');
        // the info screen: the next stop's dots marching
        if (e !== 'a') { const k = Math.floor(t * 2) % 8; for (let i = 0; i < 8; i++) circle(g, 8.05 + i * 0.09, 0.48, 0.022, i === k ? '#ffb070' : '#4b5058'); }
        // the straps swing with the car
        for (let x = 0.4; x < 8.0; x += 0.45) { const a = Math.sin(t * 1.3 + x) * 0.08; const ex = x + Math.sin(a) * 0.3, ey = 0.52 + Math.cos(a) * 0.3; line(g, x, 0.52, ex, ey, L.pole, 0.012); g.strokeStyle = L.pole; g.lineWidth = 0.02; g.beginPath(); g.arc(ex, ey + 0.05, 0.05, 0, 2 * PI); g.stroke(); }
        // the passengers on the seats
        setAr(e === 'c');
        const sitters = [[WINS[0].x + 0.37, 1, 70], [WINS[0].x + WINS[0].w - 0.37, -1, 71], [WINS[2].x + 0.37, 1, 72], [WINS[2].x + WINS[2].w - 0.37, -1, 73], [WINS[1].x + WINS[1].w - 0.37, -1, 74]];
        if (r) sitters.push([WINS[1].x + 0.37, 1, 75]);
        const winter = view.season === 'winter';
        sitters.forEach(([x, f, id], i) => {
          const who = folk(id, winter ? 'coat' : 'office');
          put(g, who, x, FL, 'sit', f, t + i);
          if (dev(i) === 'ar') holo(g, f > 0 ? x + 0.22 : x - 0.5, FL - 1.36, 0.28, 0.2, t, i); else if (i !== 1) device(g, x, f, dev(i));
        });
        // standing passengers in the rush hours
        if (r) {
          put(g, folk(76, winter ? 'coat' : 'office'), POLES[1] + 0.25, FL + 0.08, e === 'c' ? 'stand' : 'phone', -1, t);
          put(g, folk(77, winter ? 'coat' : 'casual'), 7.4, FL + 0.08, 'stand', -1, t + 2);
        }
        // the hero: on the seat by the window, or standing at the pole in the rush
        const H = heroOf(view, -0.05, null);
        let head;
        if (r) head = hero(g, H, POLES[0] + 0.22, FL + 0.1, e === 'c' ? 'stand' : 'phone', -1, t);
        else {
          head = hero(g, H, WINS[1].x + 0.37, FL, 'sit', 1, t);
          if (e === 'c') holo(g, WINS[1].x + 0.59, FL - 1.36, 0.28, 0.2, t, 9); else device(g, WINS[1].x + 0.37, 1, yr < 2013 ? 'phone' : dev(0));
        }
        if (r && e === 'c') holo(g, POLES[0] - 0.4, FL - 1.85, 0.28, 0.2, t, 9);
        setAr(false);
        // the glass's sheen over the windows
        g.fillStyle = 'rgba(255, 255, 255, 0.07)';
        for (const w of WINS) { g.beginPath(); g.moveTo(w.x + 0.2, w.y); g.lineTo(w.x + 0.7, w.y); g.lineTo(w.x + 0.3, w.y + w.h); g.lineTo(w.x - 0.2 + 0.2, w.y + w.h); g.fill(); }
        return head;
      },
      lights(g, pal, t, view) {
        sunbeams(g, this, pal, view);
        for (let x = 0.8; x < 8.5; x += 2.7) glowAt(g, x + 0.7, 0.4, 1.3, '#fffbea', 0.12 + 0.25 * pal.night);
        if (era(view) === 'c') glowAt(g, 4.0, 1.4, 2.5, '#7fe8ff', 0.06);
      },
      tint: (pal) => Palette.mix(Palette.mix('#fbfaf6', '#e6e0d4', pal.night * 0.5), pal.light, 0.12)
    };
  })();

  // The doctor (a card's picture — a check-up, an illness, a parent in hospital): a consulting room, the couch with
  // its paper, the eye chart and the sink, the doctor at the desk with the screen, the hero on the chair before her.
  (() => {
    const FL = 3.0;
    const DOCTOR = { age: 52, heightCm: 168, weightKg: 66, look: { body: 'b', skin: 1, hair: 'bun', hairColor: 2, eyes: 0, beard: false }, glasses: true, clothes: 'shirt',
      colors: { top: '#f4f6f6', top2: '#7fb0c0', bottom: '#5a6478', shoes: '#e9e4da' }, mood: 0.4, seed: 61 };
    PLACES.hospital = {
      w: 8.4, h: 3.28, fl: FL, minW: 4.8, prefW: 7.0, focus: 5.6, top: '#e3efec',
      windows: [{ x: 3.35, y: 0.45, w: 1.3, h: 1.2 }],
      outside: cityOutside(23, 0.3),
      tubes: [[1.0, 0.06, 1.2], [5.6, 0.06, 1.2]],
      bg(g, view) {
        const y = yearOf(view);
        room(g, this, '#e3efec', '#b9d4cf', '#c9cfcc', 0.95);
        frame(g, this.windows[0]); blinds(g, this.windows[0], 0.35);
        for (const tb of this.tubes) tube(g, tb[0], tb[1], tb[2]);
        // the couch with its paper sheet and the raised head end
        line(g, 0.45, FL - 0.62, 0.45, FL, MT.mid, 0.04); line(g, 1.95, FL - 0.62, 1.95, FL, MT.mid, 0.04);
        box(g, 0.3, FL - 0.7, 1.8, 0.12, '#6f9aa8', 0.03);
        g.save(); g.translate(0.35, FL - 0.66); g.rotate(-0.45); box(g, 0, -0.1, 0.55, 0.1, '#6f9aa8', 0.03); g.restore();
        box(g, 0.75, FL - 0.72, 1.3, 0.025, '#fbfbf7', 0.005);
        // the eye chart, the sink and its cabinet, the blood-pressure cuff, the heart poster, a clock
        box(g, 2.45, 0.55, 0.62, 0.95, '#fbfbf7', 0.006);
        for (let r = 0; r < 6; r++) { const s = 0.09 - r * 0.012, n = 1 + r; for (let i = 0; i < n; i++) box(g, 2.76 - n * (s + 0.015) / 2 + i * (s + 0.015), 0.64 + r * 0.14, s, s, '#2b2e35', 0.002); }
        box(g, 2.35, FL - 0.88, 0.85, 0.88, '#e9edf0', 0.01); box(g, 2.3, FL - 0.92, 0.95, 0.05, '#c8ccd2', 0.01);
        box(g, 2.55, FL - 0.95, 0.45, 0.04, '#b9c4c8', 0.01); line(g, 2.78, FL - 0.95, 2.78, FL - 1.1, MT.mid, 0.02); line(g, 2.78, FL - 1.1, 2.88, FL - 1.1, MT.mid, 0.02);
        line(g, 2.79, FL - 0.8, 2.79, FL - 0.1, '#c8ccd2', 0.008);
        box(g, 4.95, 0.75, 0.32, 0.4, '#e9edf0', 0.02); circle(g, 5.11, 0.88, 0.09, '#fbfbf7'); line(g, 5.11, 0.88, 5.16, 0.83, '#c84f43', 0.01);
        g.strokeStyle = '#3e4450'; g.lineWidth = 0.012; g.beginPath(); g.moveTo(5.0, 1.15); g.quadraticCurveTo(4.95, 1.35, 5.15, 1.4); g.stroke();
        box(g, 6.9, 0.55, 0.75, 0.95, '#fbfbf7', 0.006);
        g.fillStyle = '#c84f43'; g.beginPath(); g.moveTo(7.275, 1.2); g.bezierCurveTo(6.95, 1.0, 7.0, 0.7, 7.275, 0.85); g.bezierCurveTo(7.55, 0.7, 7.6, 1.0, 7.275, 1.2); g.fill();
        line(g, 7.0, 1.32, 7.55, 1.32, '#4f7a9a', 0.015); line(g, 7.0, 1.4, 7.4, 1.4, '#4f7a9a', 0.015);
        circle(g, 6.2, 0.75, 0.2, '#3e4450'); circle(g, 6.2, 0.75, 0.17, '#fbf8f2');
        // the doctor's desk with the screen (its face towards her), the chairs
        shadow(g, 5.65, FL - 0.76, 1.6, 0.76);
        box(g, 5.6, FL - 0.79, 1.65, 0.05, W.light, 0.01);
        box(g, 5.65, FL - 0.74, 0.05, 0.74, W.dark, 0.008); box(g, 6.75, FL - 0.74, 0.45, 0.74, W.mid, 0.01);
        line(g, 6.6, FL - 0.79, 6.6, FL - 0.98, '#2b2e35', 0.03);
        box(g, 6.55, FL - 1.4, 0.06, 0.45, y < 2015 ? '#cfc8b4' : '#2b2e35', 0.01);
        for (let i = 0; i < 3; i++) paper(g, 5.8 + i * 0.006, FL - 0.79 - i * 0.012, 0.32);
        box(g, 6.2, FL - 0.84, 0.18, 0.04, '#3e4450', 0.005);
        chair(g, 5.05, FL, 1, '#4f7a9a');
        officeChair(g, 7.55, FL, -1, '#3f5a6a');
        box(g, 8.0, FL - 0.42, 0.3, 0.42, '#c97c5d', 0.03);
        g.fillStyle = '#5f9a58'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(8.15 + Math.cos(i) * 0.12, FL - 0.75 + Math.sin(i * 1.7) * 0.18, 0.08, 0.2, i, 0, 2 * PI); g.fill(); }
      },
      live(g, view, t) {
        const hf = hourOf(view);
        // the clock's hands, the doctor typing and turning to talk
        const am = (hf % 1) * 2 * PI - PI / 2, ah = ((hf % 12) / 12) * 2 * PI - PI / 2;
        line(g, 6.2, 0.75, 6.2 + Math.cos(ah) * 0.09, 0.75 + Math.sin(ah) * 0.09, '#2a2224', 0.02);
        line(g, 6.2, 0.75, 6.2 + Math.cos(am) * 0.14, 0.75 + Math.sin(am) * 0.14, '#2a2224', 0.012);
        put(g, DOCTOR, 7.5, FL, t % 11 < 6 ? 'desk' : 'sit', -1, t);
        return hero(g, heroOf(view, -0.2), 5.1, FL, 'sit', 1, t);
      },
      lights(g, pal, t, view) { sunbeams(g, this, pal, view); glowAt(g, 6.5, FL - 1.2, 0.5, '#8fc8ff', 0.1 + 0.2 * pal.night); },
      tint: (pal) => Palette.mix(Palette.mix('#fbfdfc', '#e6ecea', pal.night * 0.5), pal.light, 0.08)
    };
    PLACES.doctor = PLACES.hospital;
  })();

  Vignettes.register(PLACES);
  return { PLACES };
})();
