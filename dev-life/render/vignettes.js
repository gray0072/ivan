'use strict';

// Dev Life — render/vignettes.js: the small looping scenes of the places the hero goes to (spec/screens.md › The
// main screen): render/scene.js lays one over the home in a frame while the hero is out, ui/card.js draws one at
// the top of a card (its `art`). Each place is a little side view in metres, like the home: a background drawn
// once per size and season into an offscreen canvas (walls, furniture, the people who sit still), the sky of the
// hour in its windows, and the moving things drawn each frame on top (the hero, a lecturer, a barista, screens,
// steam, a clock's hands), then the light of the hour. Session 2 · track C draws the student places — the lecture
// hall, the exam room, the campus café, the IT club — and two card pictures, the dorm and a dorm party. Session 3 ·
// track D draws the work and life places: the office (by the era and the company's kind), the meeting (a stand-up,
// the table, a call from home, holograms), the gym (and the pool for swimming), the park (a run, a bike, football),
// the café in town, the conference (the hero on stage for a talk), the kindergarten's gate, the tram of the
// commute (by the era, the city passing), the doctor ('hospital', 'doctor') — those live in render/vignettes-work.js
// (VignettesWork), which hands them to Vignettes.register when it loads, drawn with this file's kit (Vignettes.kit).
// An unknown id draws a neutral room with an icon. Owner: session 2 · track C (scene) (the student places); session 3 · track D (art: places and parts) (the
// work and life places). Contract: spec/contracts.md › Drawing.
//
//   Vignettes.draw(ctx, rect, id, view, t) → { x, y, scale } | null    rect in the ctx's units (CSS px); view =
//       Scene.view(S) (hourF, season, weather, hero, cast, now …); t = seconds (0 = a still picture). Returns
//       where the hero's head is (the scene floats the effects' pop-ups there) and the px per metre — one object
//       reused, read it at once — or null when the hero is not in the picture.
//   Vignettes.has(id) → bool     the place is drawn (not the neutral stand-in)
//   Vignettes.IDS                the ids of § 13
//   Vignettes.register(places)   render/vignettes-work.js: { id: place } · Vignettes.kit: the helpers the places share
//
// The card pictures 'dorm' and 'party' are cards' `art` (data/events.js). A place: { w, h (metres; the floor's front
// edge at y = h), minW (the narrowest width shown, a phone), focus (x kept in the middle), top (the colour above the
// drawing when a narrow frame shows more height), windows: [{ x, y, w, h }] (the sky drawn there), bg(g, view, R),
// live(g, view, t), tint(pal) }; optional: lights(g, pal, t, view) (screen-blended glows), tubes, outside ('campus' or
// a function drawing in the windows' clip: the city, a passing street), open (an open-air place draws its own rain),
// variant(view) (a key: the background is cached per variant too — the era, the company, the snow), pick(view) (the
// id of another place to draw instead: the pool for swimming, a remote meeting). A window may carry gy, the top of
// its sky's gradient (an open sky).

const Vignettes = (() => {
  const PI = Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const IDS = ['lecture', 'exam', 'campus-cafe', 'it-club', 'office', 'meeting', 'gym', 'park', 'cafe', 'conference', 'kindergarten', 'train'];
  const W = Palette.WOOD, MT = Palette.METAL;
  // a cheap hash to 0..1 (no generator object in the per-frame drawing)
  function h01(a, b) {
    let x = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
    x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12; x = Math.imul(x, 0x297a2d39) >>> 0; x ^= x >>> 15;
    return (x >>> 0) / 4294967296;
  }

  // ---------- small helpers (metres) ----------
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function box(g, x, y, w, h, col, r) { rr(g, x, y, w, h, r === undefined ? 0.015 : r); g.fillStyle = col; g.fill(); }
  function line(g, x1, y1, x2, y2, col, w) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
  function shadow(g, x, y, w, h) { g.fillStyle = 'rgba(60, 40, 30, 0.10)'; rr(g, x, y, w, h, 0.04); g.fill(); }
  function circle(g, x, y, r, col) { g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fillStyle = col; g.fill(); }
  // a wall from y0 to the floor with a lower panel, the floor's band in front, the windows' glass left out
  function room(g, pl, wall, panel, floorCol, panelH) {
    g.save();
    g.beginPath(); g.rect(-0.5, -6, pl.w + 1, pl.h + 6.5);
    for (const w of pl.windows || []) g.rect(w.x, w.y, w.w, w.h);
    g.clip('evenodd');
    g.fillStyle = wall; g.fillRect(-0.5, -6, pl.w + 1, pl.fl + 6);
    if (panel) {
      g.fillStyle = panel; g.fillRect(-0.5, pl.fl - panelH, pl.w + 1, panelH);
      g.fillStyle = Palette.shade(panel, -0.15); g.fillRect(-0.5, pl.fl - panelH - 0.03, pl.w + 1, 0.035);
    }
    const gr = g.createLinearGradient(0, 0, 0, pl.fl);
    gr.addColorStop(0, 'rgba(70, 50, 40, 0.14)'); gr.addColorStop(0.4, 'rgba(70, 50, 40, 0)'); gr.addColorStop(1, 'rgba(70, 50, 40, 0.08)');
    g.fillStyle = gr; g.fillRect(-0.5, 0, pl.w + 1, pl.fl);
    g.restore();
    g.fillStyle = Palette.shade(panel || wall, -0.25); g.fillRect(-0.5, pl.fl - 0.08, pl.w + 1, 0.08);
    g.fillStyle = floorCol; g.fillRect(-0.5, pl.fl, pl.w + 1, pl.h - pl.fl + 0.5);
    g.fillStyle = 'rgba(40, 25, 15, 0.18)'; g.fillRect(-0.5, pl.fl, pl.w + 1, 0.04);
  }
  // a window's frame and sill around the glass (the sky is the live layer's)
  function frame(g, w, col) {
    const t = 0.05, c = col || '#f3efe8';
    g.fillStyle = c;
    g.fillRect(w.x - t, w.y - t, w.w + 2 * t, t); g.fillRect(w.x - t, w.y + w.h, w.w + 2 * t, t * 1.4);
    g.fillRect(w.x - t, w.y, t, w.h); g.fillRect(w.x + w.w, w.y, t, w.h);
    g.fillRect(w.x + w.w / 2 - 0.02, w.y, 0.04, w.h);
  }
  // blinds half down over a window
  function blinds(g, w, down) {
    g.fillStyle = 'rgba(236, 232, 222, 0.92)';
    for (let y = w.y; y < w.y + w.h * down; y += 0.07) g.fillRect(w.x, y, w.w, 0.05);
    line(g, w.x + 0.1, w.y, w.x + 0.1, w.y + w.h * down + 0.05, '#bdb6a8', 0.008);
  }
  // fluorescent tubes on the ceiling (their glow is live)
  function tube(g, x, y, w) { box(g, x, y, w, 0.05, '#d9dde2', 0.01); box(g, x + 0.03, y + 0.04, w - 0.06, 0.025, '#fbfbf4', 0.01); }
  function pendant(g, x, y, col) {
    line(g, x, -3, x, y - 0.1, '#3e4450', 0.012);
    g.beginPath(); g.moveTo(x - 0.05, y - 0.11); g.lineTo(x + 0.05, y - 0.11); g.lineTo(x + 0.16, y + 0.03); g.lineTo(x - 0.16, y + 0.03); g.closePath();
    g.fillStyle = col || '#2f3a4f'; g.fill();
  }
  function paper(g, x, y, w) { g.save(); g.translate(x, y); g.rotate(-0.04); box(g, 0, -0.012, w, 0.012, '#fbf8f2', 0.002); g.restore(); }
  function chair(g, x, fl, facing, col) {
    const seat = fl - 0.46, back = x - facing * 0.2;
    line(g, back, seat - 0.45, back, fl, col || W.dark, 0.035);
    line(g, x + facing * 0.17, seat, x + facing * 0.17, fl, col || W.dark, 0.035);
    box(g, Math.min(back, x + facing * 0.19) - 0.01, seat - 0.03, 0.42, 0.05, col ? Palette.shade(col, 0.2) : W.mid, 0.015);
    box(g, back - 0.03, seat - 0.44, 0.06, 0.28, col ? Palette.shade(col, 0.2) : W.mid, 0.02);
  }
  function stool(g, x, fl, col) {
    const seat = fl - 0.46;
    line(g, x - 0.13, seat, x - 0.16, fl, '#3e4450', 0.03); line(g, x + 0.13, seat, x + 0.16, fl, '#3e4450', 0.03);
    box(g, x - 0.18, seat - 0.04, 0.36, 0.06, col || '#4f7a9a', 0.03);
  }
  function cup(g, x, y, col) { box(g, x - 0.03, y - 0.075, 0.06, 0.075, col || '#f4eee2', 0.012); }

  // ---------- the people ----------
  // students and staff with varied looks, made once from a fixed seed (a picture is the same every time)
  const BOTTOMS = ['#3d4a63', '#46506a', '#5a4c48', '#2f3646', '#6b5a4a', '#4a5266'];
  const HAIRS_A = ['short', 'short', 'curly', 'buzz', 'short'], HAIRS_B = ['long', 'bun', 'ponytail', 'long', 'short'];
  const crowd = [];
  function person(i) {
    while (crowd.length <= i) {
      const k = crowd.length, r = (n) => h01(k + 101, n);
      const b = r(1) < 0.46;
      const top = Palette.TOPS[Math.floor(r(2) * Palette.TOPS.length)];
      crowd.push({
        age: 19 + Math.floor(r(3) * 4), heightCm: b ? 158 + r(4) * 16 : 170 + r(4) * 18, weightKg: b ? 50 + r(5) * 18 : 62 + r(5) * 24,
        look: { body: b ? 'b' : 'a', skin: Math.floor(r(6) * 5), hair: (b ? HAIRS_B : HAIRS_A)[Math.floor(r(7) * 5)], hairColor: Math.floor(r(8) * 6), eyes: 0, beard: !b && r(9) < 0.15 },
        glasses: r(10) < 0.22, clothes: r(11) < 0.7 ? 'hoodie' : 'shirt',
        colors: { top, top2: Palette.shade(top, -0.14), bottom: BOTTOMS[Math.floor(r(12) * BOTTOMS.length)], shoes: r(13) < 0.5 ? '#e9e4da' : '#3a3f4a' },
        mood: r(14) * 0.8 - 0.2, seed: Math.floor(r(15) * 97)
      });
    }
    return crowd[i];
  }
  const STAFF = {
    lecturer: { age: 54, heightCm: 176, weightKg: 84, look: { body: 'a', skin: 1, hair: 'short', hairColor: 1, eyes: 0, beard: true }, glasses: true, clothes: 'suit',
      colors: { top: '#6b5a4a', top2: '#9c4a4a', bottom: '#4a4038', shoes: '#2a2220' }, mood: 0.4, seed: 5 },
    invigilator: { age: 47, heightCm: 166, weightKg: 66, look: { body: 'b', skin: 0, hair: 'bun', hairColor: 4, eyes: 0, beard: false }, glasses: true, clothes: 'shirt',
      colors: { top: '#c9d3dc', top2: '#7a8594', bottom: '#3e4450', shoes: '#2a2220' }, mood: -0.1, seed: 9 },
    barista: { age: 24, heightCm: 172, weightKg: 66, look: { body: 'a', skin: 3, hair: 'bun', hairColor: 0, eyes: 0, beard: true }, glasses: false, clothes: 'shirt',
      colors: { top: '#2f3646', top2: '#c8784a', bottom: '#2f3646', shoes: '#3a2f2a' }, mood: 0.6, seed: 17 },
    speaker: { age: 23, heightCm: 182, weightKg: 70, look: { body: 'a', skin: 2, hair: 'curly', hairColor: 2, eyes: 0, beard: false }, glasses: true, clothes: 'hoodie',
      colors: { top: '#3f8f8a', top2: '#2f6f6a', bottom: '#2f3646', shoes: '#e9e4da' }, mood: 0.7, seed: 29 }
  };
  // one params object for every puppet drawn here
  const P = { pose: 'stand', t: 0, facing: 1, age: 20, heightCm: 176, weightKg: 68, look: null, glasses: false, clothes: 'hoodie', mood: 0, colors: null, seed: 0, from: null, blend: 1, hold: null, tired: false, shadow: true };
  function put(g, who, x, y, pose, facing, t, hold, scale) {
    P.pose = pose; P.t = t + (who.seed || 0) * 0.37; P.facing = facing; P.age = who.age; P.heightCm = who.heightCm; P.weightKg = who.weightKg;
    P.look = who.look; P.glasses = !!who.glasses || arAll; P.clothes = who.clothes || 'hoodie'; P.mood = who.mood || 0; P.colors = who.colors || null;
    P.seed = who.seed || 0; P.hold = hold || null; P.tired = !!who.tired; P.from = null; P.blend = 1;
    HeroArt.draw(g, x, y, scale || 1, P);
  }
  // the hero as the view has him, in the place's clothes: no coat indoors (`inside` is worn instead, a hoodie by
  // default; null keeps the coat — the places outdoors)
  const HERO = { age: 18, heightCm: 180, weightKg: 70, look: null, glasses: false, clothes: 'hoodie', colors: null, mood: 0.3, seed: 3, tired: false };
  let arAll = false;             // everyone drawn wears glasses (the AR glasses of the 2030s places)
  function heroOf(view, extraMood, inside) {
    const h = (view && view.hero) || {};
    HERO.age = h.age || 19; HERO.heightCm = h.heightCm || 180; HERO.weightKg = h.weightKg || 70;
    HERO.look = h.look || { body: 'a', skin: 2, hair: 'short', hairColor: 1 }; HERO.glasses = !!h.glasses;
    const c = h.clothes;
    HERO.clothes = !c || c === 'pyjamas' || (c === 'coat' && inside !== null) ? inside || 'hoodie' : c;
    HERO.colors = h.colors || null; HERO.mood = clamp((h.mood || 0) + (extraMood || 0), -1, 1); HERO.seed = h.seed || 3; HERO.tired = !!h.tired;
    return HERO;
  }
  function maxOf(view) {
    const m = view && view.cast && view.cast.max;
    const h = (view && view.hero) || {};
    MAXP.age = h.age || 19;
    if (m) { MAXP.look = m.look; MAXP.colors = m.colors; MAXP.heightCm = m.heightCm; MAXP.weightKg = m.weightKg; }
    return MAXP;
  }
  const MAXP = { age: 19, heightCm: 176, weightKg: 74, look: { body: 'a', skin: 1, hair: 'curly', hairColor: 0, eyes: 0, beard: false }, glasses: false, clothes: 'hoodie',
    colors: { top: Palette.TOPS[1], top2: Palette.shade(Palette.TOPS[1], -0.12), bottom: '#46506a', shoes: '#3a3f4a' }, mood: 0.5, seed: 41 };

  // ---------- the places ----------
  const PLACES = {};

  // The lecture hall: the lecturer at the blackboard (and turning to talk), the tiers of the students rising to the
  // right under high windows; the hero in the second row, taking notes.
  (() => {
    const FL = 4.0, X0 = 4.3, RW = 1.25, RISE = 0.3;
    const rowX = (i) => X0 + i * RW, rowY = (i) => FL - RISE * (i + 1);
    const HERO_ROW = 1;
    PLACES.lecture = {
      w: 9.6, h: 4.28, fl: FL, minW: 6.2, prefW: 8.4, focus: 4.3, top: '#e4dccb',
      windows: [{ x: 4.7, y: 0.35, w: 1.2, h: 0.9 }, { x: 6.5, y: 0.35, w: 1.2, h: 0.9 }, { x: 8.3, y: 0.35, w: 1.1, h: 0.9 }],
      tubes: [[1.0, 0.08, 1.3], [5.2, 0.08, 1.3], [7.8, 0.08, 1.3]],
      bg(g, view) {
        room(g, this, '#e4dccb', '#a5845e', '#b98a5e', 1.0);
        for (const w of this.windows) frame(g, w);
        for (const tb of this.tubes) tube(g, tb[0], tb[1], tb[2]);
        // the blackboard with chalk: formulas, an axis with a parabola, a boxed result
        box(g, 0.25, 1.05, 3.1, 1.55, '#6b5040', 0.02);
        box(g, 0.31, 1.11, 2.98, 1.43, '#2f4a3c', 0.01);
        g.strokeStyle = 'rgba(240, 240, 230, 0.8)'; g.lineWidth = 0.018; g.lineCap = 'round';
        for (let r = 0; r < 4; r++) {
          let x = 0.45;
          for (let k = 0; k < 4; k++) {
            const w = 0.12 + h01(r, k) * 0.28;
            g.beginPath(); g.moveTo(x, 1.32 + r * 0.22);
            for (let s = 0; s <= 6; s++) g.lineTo(x + w * s / 6, 1.32 + r * 0.22 + Math.sin(s * 2.1 + r + k) * 0.025);
            g.stroke();
            x += w + 0.08;
            if (x > 1.7) break;
          }
        }
        line(g, 2.0, 2.35, 3.05, 2.35, 'rgba(240, 240, 230, 0.8)', 0.014); line(g, 2.2, 1.3, 2.2, 2.45, 'rgba(240, 240, 230, 0.8)', 0.014);
        g.beginPath(); for (let s = 0; s <= 20; s++) { const u = s / 20; g.lineTo(2.25 + u * 0.75, 1.4 + 0.9 * (2 * u - 1) * (2 * u - 1)); } g.strokeStyle = 'rgba(250, 214, 140, 0.85)'; g.stroke();
        g.strokeStyle = 'rgba(240, 240, 230, 0.6)'; g.strokeRect(0.5, 2.22, 0.9, 0.22);
        box(g, 0.25, 2.6, 3.1, 0.06, '#8a6040', 0.01);
        circle(g, 1.1, 2.62, 0.02, '#f4f1e8'); circle(g, 1.3, 2.62, 0.02, '#e9c46a');
        // the tiers: each row a step up, a long bench desk at its front edge
        for (let i = 0; i < 4; i++) {
          g.fillStyle = Palette.shade('#9c7550', -0.05 * i); g.fillRect(rowX(i), rowY(i), this.w - rowX(i) + 0.5, FL - rowY(i) + 0.4);
          g.fillStyle = Palette.shade('#9c7550', 0.18); g.fillRect(rowX(i), rowY(i), this.w - rowX(i) + 0.5, 0.035);
        }
        // the far students (behind, in the haze of the hall)
        const far = layerFor(g);
        const fg = far.getContext('2d');
        fg.setTransform(g.getTransform());
        for (let i = 0; i < 4; i++) put(fg, person(10 + i), rowX(i) + 0.88, rowY(i) - 0.05, i === 2 ? 'sit' : 'write', -1, 2 + i * 1.7, null, 0.94);
        haze(g, far, '#e4dccb', 0.42);
        // the desks and the still students of the near side
        for (let i = 0; i < 4; i++) {
          const x = rowX(i), y = rowY(i);
          shadow(g, x + 0.04, y - 0.76, 0.46, 0.76);
          box(g, x + 0.02, y - 0.78, 0.5, 0.05, W.light, 0.008);
          box(g, x + 0.02, y - 0.74, 0.05, 0.74, W.mid, 0.008);
          box(g, x + 0.48, y - 0.5, 0.36, 0.05, W.mid, 0.008);   // the bench's seat behind
          line(g, x + 0.78, y - 0.46, x + 0.78, y, W.dark, 0.03);
          paper(g, x + 0.12, y - 0.78, 0.22);
          if (i === 3) box(g, x + 0.1, y - 0.81, 0.12, 0.03, '#b5574a', 0.005);   // a book
          if (i !== HERO_ROW && i !== 0 && i !== 2) put(g, person(i), x + 0.75, y, 'write', -1, 4.1 + i, null);
        }
      },
      live(g, view, t) {
        // the lecturer: chalk at the board, a walk to the lectern, a talk to the hall, back
        const c = t % 18;
        const L = STAFF.lecturer;
        if (c < 6) put(g, L, 1.7, FL, 'board', -1, t);
        else if (c < 7.2) put(g, L, 1.7 + (c - 6) / 1.2 * 1.3, FL, 'walk', 1, t);
        else if (c < 16.8) put(g, L, 3.0, FL, 'talk', 1, t);
        else put(g, L, 3.0 - (c - 16.8) / 1.2 * 1.3, FL, 'walk', -1, t);
        // the lectern in front of him
        box(g, 3.28, FL - 1.12, 0.5, 0.06, W.light, 0.01);
        box(g, 3.33, FL - 1.08, 0.4, 1.08, W.mid, 0.01);
        line(g, 3.4, FL - 0.95, 3.66, FL - 0.95, W.edge, 0.012);
        // the near students who move: the first row writes, the third looks at a phone now and then
        put(g, person(0), rowX(0) + 0.75, rowY(0), 'write', -1, t);
        put(g, person(2), rowX(2) + 0.75, rowY(2), Math.sin(t * 0.21) > 0.6 ? 'sit' : 'write', -1, t);
        // the hero
        const H = heroOf(view, 0);
        return hero(g, H, rowX(HERO_ROW) + 0.75, rowY(HERO_ROW), view.hero && view.hero.tired && Math.sin(t * 0.3) > 0.5 ? 'sit' : 'write', -1, t);
      },
      tint: (pal) => Palette.mix(Palette.mix('#fffaf0', '#f0dcbc', pal.night * 0.6), pal.light, 0.08)
    };
  })();

  // The exam room: single desks in rows, every head down over the paper, the invigilator walking the front, the
  // big clock ticking; the hero's mood shows the nerves.
  (() => {
    const FL = 3.1;
    const DESKS = [3.0, 4.5, 6.0, 7.5];
    PLACES.exam = {
      w: 8.9, h: 3.38, fl: FL, minW: 5.0, prefW: 7.4, focus: 4.0, top: '#dfe3e2',
      windows: [{ x: 4.1, y: 0.35, w: 1.25, h: 1.25 }, { x: 6.0, y: 0.35, w: 1.25, h: 1.25 }],
      tubes: [[1.4, 0.06, 1.2], [5.0, 0.06, 1.2], [7.4, 0.06, 1.2]],
      bg(g) {
        room(g, this, '#dfe3e2', '#9fb0b8', '#a9a39a', 0.95);
        for (const w of this.windows) { frame(g, w); }
        for (const tb of this.tubes) tube(g, tb[0], tb[1], tb[2]);
        // a poster of formulas, the clock's face (its hands are live)
        box(g, 2.2, 0.55, 0.9, 1.1, '#fbf8f2', 0.006);
        for (let r = 0; r < 6; r++) { g.fillStyle = ['#4f7a9a', '#c8784a', '#6b8f6a'][r % 3]; g.fillRect(2.3, 0.68 + r * 0.15, 0.25 + h01(r, 3) * 0.45, 0.05); }
        circle(g, 1.2, 0.75, 0.3, '#3e4450'); circle(g, 1.2, 0.75, 0.26, '#fbf8f2');
        for (let i = 0; i < 12; i++) { const a = i * PI / 6; line(g, 1.2 + Math.cos(a) * 0.21, 0.75 + Math.sin(a) * 0.21, 1.2 + Math.cos(a) * 0.24, 0.75 + Math.sin(a) * 0.24, '#3e4450', 0.015); }
        // the teacher's table with the papers
        shadow(g, 0.45, FL - 0.76, 1.3, 0.76);
        box(g, 0.4, FL - 0.78, 1.35, 0.06, W.light, 0.01);
        box(g, 0.45, FL - 0.72, 0.05, 0.72, W.dark, 0.008); box(g, 1.65, FL - 0.72, 0.05, 0.72, W.dark, 0.008);
        for (let i = 0; i < 5; i++) paper(g, 0.6 + i * 0.006, FL - 0.78 - i * 0.012, 0.4);
        box(g, 1.25, FL - 0.95, 0.07, 0.17, '#7fc0e8', 0.02);
        // the far row of desks and students, in the haze
        const far = layerFor(g);
        const fg = far.getContext('2d');
        fg.setTransform(g.getTransform());
        for (let i = 0; i < DESKS.length; i++) {
          const x = DESKS[i] + 0.35, y = FL - 0.08;
          desk1(fg, x, y);
          put(fg, person(20 + i), x + 0.85, y, 'write', -1, 3 + i * 2.3, null, 0.94);
        }
        haze(g, far, '#dfe3e2', 0.42);
        // the near row: the desks, the still students
        for (let i = 0; i < DESKS.length; i++) {
          desk1(g, DESKS[i], FL);
          paper(g, DESKS[i] + 0.1, FL - 0.76, 0.3);
          if (i === 3) put(g, person(24), DESKS[i] + 0.85, FL, 'write', -1, 5.3);
        }
      },
      live(g, view, t) {
        // the clock's hands at the hour of the game
        const hf = (view && view.hourF) || 9.5;
        const am = (hf % 1) * 2 * PI - PI / 2, ah = ((hf % 12) / 12) * 2 * PI - PI / 2;
        line(g, 1.2, 0.75, 1.2 + Math.cos(ah) * 0.13, 0.75 + Math.sin(ah) * 0.13, '#2a2224', 0.03);
        line(g, 1.2, 0.75, 1.2 + Math.cos(am) * 0.2, 0.75 + Math.sin(am) * 0.2, '#2a2224', 0.018);
        circle(g, 1.2, 0.75, 0.025, '#c84f43');
        // the invigilator: stands, walks a few steps along the front, comes back
        const c = t % 14;
        const I = STAFF.invigilator;
        if (c < 7) put(g, I, 2.1, FL, 'stand', 1, t);
        else if (c < 9) put(g, I, 2.1 - (c - 7) / 2 * 0.8, FL, 'walk', -1, t);
        else if (c < 12) put(g, I, 1.3, FL, 'stand', 1, t);
        else put(g, I, 1.3 + (c - 12) / 2 * 0.8, FL, 'walk', 1, t);
        put(g, person(21), DESKS[0] + 0.85, FL, 'write', -1, t);
        put(g, person(22), DESKS[2] + 0.85, FL, 'write', -1, t + 1.3);
        return hero(g, heroOf(view, -0.35), DESKS[1] + 0.85, FL, 'write', -1, t);
      },
      tint: (pal) => Palette.mix(Palette.mix('#f8fafa', '#e6e2d4', pal.night * 0.5), pal.light, 0.08)
    };
    // a single exam desk: the top, two legs, a pencil case
    function desk1(g, x, fl) {
      shadow(g, x + 0.03, fl - 0.74, 0.6, 0.74);
      box(g, x, fl - 0.76, 0.62, 0.05, W.light, 0.01);
      line(g, x + 0.06, fl - 0.72, x + 0.06, fl, MT.dark, 0.03); line(g, x + 0.56, fl - 0.72, x + 0.56, fl, MT.dark, 0.03);
      box(g, x + 0.42, fl - 0.81, 0.15, 0.05, '#c25b4b', 0.02);
    }
  })();

  // The campus café: the counter with the espresso machine and the barista, round tables by the big window onto
  // the campus; the hero with Max over a coffee — or, on a café shift (a student job), behind the counter.
  (() => {
    const FL = 3.0;
    PLACES['campus-cafe'] = {
      w: 8.9, h: 3.28, fl: FL, minW: 4.9, prefW: 7.4, focus: 4.0, top: '#e9d8bd',
      windows: [{ x: 3.05, y: 0.5, w: 1.8, h: 1.45 }, { x: 5.0, y: 0.5, w: 1.8, h: 1.45 }, { x: 6.95, y: 0.5, w: 1.8, h: 1.45 }],
      lamps: [3.95, 5.9, 7.85],
      bg(g) {
        room(g, this, '#e9d8bd', '#8a6040', '#a8794f', 0.95);
        // bricks behind the counter
        g.fillStyle = '#c98a6a'; g.fillRect(0.2, 0.25, 2.55, FL - 1.2);
        g.strokeStyle = 'rgba(120, 70, 50, 0.35)'; g.lineWidth = 0.012;
        for (let r = 0; r * 0.12 < FL - 1.2; r++) {
          g.beginPath(); g.moveTo(0.2, 0.25 + r * 0.12); g.lineTo(2.75, 0.25 + r * 0.12); g.stroke();
          for (let x = 0.2 + (r % 2) * 0.13; x < 2.75; x += 0.26) { g.beginPath(); g.moveTo(x, 0.25 + r * 0.12); g.lineTo(x, 0.37 + r * 0.12); g.stroke(); }
        }
        // the menu board, a shelf of cups
        box(g, 0.45, 0.4, 2.0, 0.75, '#2b2e35', 0.02);
        for (let r = 0; r < 5; r++) {
          g.fillStyle = ['#f2c28a', '#f4f1e8', '#a5d68c', '#f4f1e8', '#e39ab8'][r];
          g.fillRect(0.6, 0.52 + r * 0.12, 0.6 + h01(r, 7) * 0.5, 0.04); g.fillRect(2.05, 0.52 + r * 0.12, 0.25, 0.04);
        }
        box(g, 0.45, 1.42, 2.0, 0.04, W.mid, 0.008);
        for (let i = 0; i < 8; i++) cup(g, 0.6 + i * 0.23, 1.42, i % 3 ? '#f4eee2' : '#c8784a');
        for (const w of this.windows) frame(g, w, '#3e4450');
        // the lamps' shades (their light is live)
        for (const x of this.lamps) pendant(g, x, 0.95, '#c8784a');
        // the tables and chairs
        for (const x of this.lamps) {
          chair(g, x - 0.55, FL, 1, '#3e4450'); chair(g, x + 0.55, FL, -1, '#3e4450');
          box(g, x - 0.36, FL - 0.76, 0.72, 0.04, '#e8dcc6', 0.01);
          line(g, x, FL - 0.72, x, FL - 0.04, '#3e4450', 0.04);
          box(g, x - 0.18, FL - 0.04, 0.36, 0.04, '#3e4450', 0.01);
        }
        // a plant by the window, a laptop on the first table
        box(g, 8.55, FL - 0.42, 0.3, 0.42, '#c97c5d', 0.03);
        g.fillStyle = '#5f9a58'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(8.7 + Math.cos(i) * 0.12, FL - 0.75 + Math.sin(i * 1.7) * 0.18, 0.08, 0.2, i, 0, 2 * PI); g.fill(); }
        box(g, 3.68, FL - 0.79, 0.3, 0.025, '#b9bec6', 0.006);
        g.save(); g.translate(3.68, FL - 0.79); g.rotate(-1.35); box(g, 0, -0.02, 0.24, 0.02, '#b9bec6', 0.005); g.restore();
      },
      live(g, view, t) {
        const work = view && view.now && view.now.act === 'work';
        const H = heroOf(view, 0.15);
        let head = null;
        // behind the counter: the barista (or the hero on a shift)
        if (work) head = hero(g, H, 1.75, FL, Math.sin(t * 0.25) > 0.3 ? 'talk' : 'cook', 1, t);
        else put(g, STAFF.barista, 1.75, FL, Math.sin(t * 0.25) > 0.3 ? 'talk' : 'cook', 1, t);
        // the counter in front, the espresso machine, the cakes under glass
        box(g, 0.3, FL - 1.05, 2.4, 0.06, '#5a4c48', 0.01);
        box(g, 0.35, FL - 1.0, 2.3, 1.0, '#8a6040', 0.01);
        for (let i = 0; i < 4; i++) line(g, 0.45 + i * 0.6, FL - 0.95, 0.45 + i * 0.6, FL - 0.05, '#6e4a31', 0.014);
        box(g, 0.5, FL - 1.5, 0.55, 0.45, '#c8ccd2', 0.03);
        box(g, 0.55, FL - 1.45, 0.45, 0.12, '#8e949c', 0.01);
        line(g, 0.7, FL - 1.33, 0.7, FL - 1.2, '#4b5058', 0.025);
        cup(g, 0.72, FL - 1.08, '#f4eee2');
        // its steam, now and then
        steam(g, 0.72, FL - 1.2, t, 0.1);
        g.fillStyle = 'rgba(220, 236, 245, 0.5)'; g.beginPath(); g.ellipse(2.25, FL - 1.13, 0.26, 0.17, 0, PI, 2 * PI); g.fill();
        circle(g, 2.15, FL - 1.11, 0.05, '#e8b7b0'); circle(g, 2.33, FL - 1.11, 0.05, '#c8784a');
        // the tables: a student typing; the hero and Max over coffee; two friends with cake
        const x0 = this.lamps[0], x1 = this.lamps[1], x2 = this.lamps[2];
        put(g, person(30), x0 - 0.5, FL, 'desk', 1, t);
        if (!work) {
          head = hero(g, H, x1 - 0.5, FL, 'sit', 1, t, 'mug');
          put(g, maxOf(view), x1 + 0.5, FL, 'sit', -1, t + 2, 'mug');
        } else {
          put(g, person(31), x1 - 0.5, FL, 'sit', 1, t, 'mug');
          put(g, person(32), x1 + 0.5, FL, 'eat', -1, t);
        }
        put(g, person(33), x2 - 0.5, FL, 'eat', 1, t + 1);
        put(g, person(34), x2 + 0.5, FL, 'sit', -1, t + 3, 'mug');
        cup(g, x0 - 0.15, FL - 0.76, '#c8784a');
        return head;
      },
      lights(g, pal) { for (const x of this.lamps) glowAt(g, x, 1.05, 0.9, '#ffc477', 0.25 + 0.45 * pal.night); },
      outside: 'campus',
      tint: (pal) => Palette.mix(Palette.mix('#fff8ee', '#f0cfa4', pal.night * 0.7), pal.light, 0.1)
    };
  })();

  // The IT club: a talk on the projector screen, chairs of listeners, a long desk of computers along the wall
  // with the hackers at them (the hero among them), pizza boxes, a whiteboard of boxes and arrows, fairy lights.
  (() => {
    const FL = 3.0;
    const PCS = [6.4, 7.45, 8.5];
    PLACES['it-club'] = {
      w: 9.3, h: 3.28, fl: FL, minW: 5.1, prefW: 7.6, focus: 5.2, top: '#d6d9d8',
      windows: [{ x: 4.0, y: 0.3, w: 1.5, h: 0.55 }],
      bg(g) {
        room(g, this, '#d6d9d8', '#5b6a7a', '#8a8f98', 0.9);
        frame(g, this.windows[0], '#e9edf0');
        // the projector screen
        box(g, 0.3, 0.2, 2.5, 0.06, '#3e4450', 0.02);
        box(g, 0.36, 0.26, 2.38, 1.5, '#f6f6f2', 0.005);
        // posters: a penguin, a robot
        box(g, 3.35, 0.95, 0.5, 0.66, '#2f3a4f', 0.004);
        circle(g, 3.6, 1.32, 0.16, '#1f2430'); g.fillStyle = '#f4f1e8'; g.beginPath(); g.ellipse(3.6, 1.36, 0.1, 0.13, 0, 0, 2 * PI); g.fill();
        circle(g, 3.6, 1.12, 0.09, '#1f2430'); box(g, 3.56, 1.14, 0.08, 0.03, '#e3a33a', 0.01);
        box(g, 5.75, 0.95, 0.45, 0.6, '#e3b04a', 0.004);
        box(g, 5.87, 1.05, 0.21, 0.17, '#8e949c', 0.02); box(g, 5.85, 1.24, 0.25, 0.22, '#8e949c', 0.02);
        circle(g, 5.93, 1.12, 0.022, '#c84f43'); circle(g, 6.02, 1.12, 0.022, '#c84f43');
        // the whiteboard over the desk: boxes and arrows
        box(g, 6.35, 0.35, 2.4, 0.95, '#fbfbf7', 0.01);
        g.strokeStyle = '#4f7a9a'; g.lineWidth = 0.018;
        for (const [x, y] of [[6.55, 0.55], [7.35, 0.5], [8.15, 0.62], [7.0, 0.95]]) g.strokeRect(x, y, 0.42, 0.22);
        g.strokeStyle = '#c84f43';
        g.beginPath(); g.moveTo(6.97, 0.66); g.lineTo(7.35, 0.61); g.moveTo(7.77, 0.61); g.lineTo(8.15, 0.73); g.moveTo(7.56, 0.72); g.lineTo(7.25, 0.95); g.stroke();
        // the long desk with the computers, the stools
        shadow(g, 6.12, FL - 0.76, 3.05, 0.76);
        box(g, 6.1, FL - 0.78, 3.1, 0.05, '#d9cdb8', 0.01);
        for (const x of [6.18, 9.1]) box(g, x, FL - 0.74, 0.05, 0.74, MT.dark, 0.008);
        for (const x of PCS) {
          box(g, x + 0.32, FL - 0.83, 0.2, 0.04, '#2b2e35', 0.006);
          line(g, x + 0.42, FL - 0.83, x + 0.42, FL - 0.95, '#2b2e35', 0.03);
          box(g, x + 0.14, FL - 1.35, 0.56, 0.4, '#2b2e35', 0.02);
          box(g, x - 0.05, FL - 0.8, 0.3, 0.02, '#3e4450', 0.005);
          stool(g, x - 0.0, FL, '#c25b4b');
        }
        // a box of cables under the desk, a case of a tower PC
        box(g, 8.8, FL - 0.5, 0.25, 0.5, '#3a3f4a', 0.02); circle(g, 8.92, FL - 0.42, 0.015, '#7fe07f');
        // the pizza table and the chairs of the listeners
        box(g, 5.25, FL - 0.62, 0.6, 0.04, W.light, 0.01);
        line(g, 5.3, FL - 0.58, 5.3, FL, W.dark, 0.03); line(g, 5.8, FL - 0.58, 5.8, FL, W.dark, 0.03);
        for (let i = 0; i < 3; i++) box(g, 5.3 + i * 0.02, FL - 0.68 - i * 0.05, 0.5, 0.05, i === 2 ? '#e8c48a' : '#d8b27a', 0.006);
        box(g, 5.72, FL - 0.83, 0.06, 0.15, '#c84f43', 0.01);
        const far = layerFor(g);
        const fg = far.getContext('2d');
        fg.setTransform(g.getTransform());
        put(fg, person(40), 4.3, FL - 0.06, 'sit', -1, 1, null, 0.94);
        put(fg, person(41), 5.0, FL - 0.06, 'sit', -1, 2.4, null, 0.94);
        haze(g, far, '#d6d9d8', 0.4);
        chair(g, 3.95, FL, -1, '#4f7a9a'); chair(g, 4.75, FL, -1, '#4f7a9a');
      },
      live(g, view, t) {
        // the slide: a title bar, then a chart or code, changing every few seconds
        const slide = Math.floor(t / 7) % 3;
        g.fillStyle = '#3f8f8a'; g.fillRect(0.5, 0.38, 2.1, 0.16);
        if (slide === 0) {
          for (let i = 0; i < 5; i++) { const hh = 0.2 + h01(i, 9) * 0.7; g.fillStyle = i === 3 ? '#e3a33a' : '#4f7a9a'; g.fillRect(0.7 + i * 0.36, 1.6 - hh, 0.24, hh); }
          line(g, 0.6, 1.62, 2.55, 1.62, '#3e4450', 0.012);
        } else {
          for (let r = 0; r < 7; r++) { g.fillStyle = CODE[(r + slide) % CODE.length]; g.fillRect(0.6 + (r % 3) * 0.12, 0.68 + r * 0.13, 0.5 + h01(r, slide) * 1.1, 0.05); }
        }
        // the speaker and two listeners
        put(g, STAFF.speaker, 3.0, FL, Math.sin(t * 0.3) > 0.85 ? 'cheer' : 'talk', 1, t);
        put(g, person(42), 3.95, FL, 'sit', -1, t);
        put(g, person(43), 4.75, FL, 'sit', -1, t + 1.5);
        // the monitors: code scrolling on each
        for (let k = 0; k < PCS.length; k++) {
          const x = PCS[k] + 0.18, y = FL - 1.31, w = 0.48, hh = 0.32;
          g.fillStyle = '#1d2640'; g.fillRect(x, y, w, hh);
          const sc = Math.floor(t * 1.2) + k * 7;
          for (let r = 0; r < 6; r++) { g.fillStyle = CODE[Math.floor(h01(sc + r, k) * CODE.length)]; g.fillRect(x + 0.03 + Math.floor(h01(sc + r, 5) * 3) * 0.04, y + 0.03 + r * 0.048, 0.08 + h01(sc + r, 6) * 0.26, 0.022); }
        }
        // the hackers: the hero in the middle
        put(g, person(44), PCS[0], FL, 'desk', 1, t);
        put(g, person(45), PCS[2], FL, 'desk', 1, t + 0.8);
        const head = hero(g, heroOf(view, 0.3), PCS[1], FL, 'desk', 1, t);
        // fairy lights along the ceiling, twinkling
        for (let i = 0; i < 22; i++) {
          const x = 0.2 + i * 0.42, y = 0.12 + Math.sin(i * 0.9) * 0.05 + 0.04 * Math.abs(Math.sin(i * 0.5));
          const on = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.7);
          circle(g, x, y, 0.025, Palette.rgba(FAIRY[i % FAIRY.length], 0.5 + 0.5 * on));
        }
        return head;
      },
      lights(g, pal, t) {
        // the projector's light on the screen, the monitors' glow, the fairy lights
        glowAt(g, 1.55, 1.0, 1.6, '#e8f0ff', 0.18 + 0.2 * pal.night);
        for (const x of PCS) glowAt(g, x + 0.42, FL - 1.15, 0.7, '#8fc8ff', 0.2 + 0.35 * pal.night);
        for (let i = 0; i < 22; i += 3) glowAt(g, 0.2 + i * 0.42, 0.16, 0.25, FAIRY[i % FAIRY.length], (0.1 + 0.25 * pal.night) * (0.6 + 0.4 * Math.sin(t * 2 + i * 1.7)));
      },
      tint: (pal) => Palette.mix(Palette.mix('#f9f6f2', '#eedccb', pal.night * 0.75), pal.light, 0.06)
    };
  })();
  const CODE = ['#7fc8ff', '#f2c28a', '#a5d68c', '#e39ab8', '#c3cbe0'];
  const FAIRY = ['#ffd27a', '#ff8a7a', '#9fe0a0', '#8fc8ff', '#e3a0ff'];

  // The dorm (a card's picture): the room of art/rooms.js with Max and the hero; a party there at night.
  (() => {
    const make = (party) => ({
      w: 7.0, h: 3.04, fl: 2.7, minW: 4.5, focus: 3.8, top: '#5a4c48', windows: null,
      bg(g, view) {
        if (typeof RoomsArt === 'undefined') return;
        const L = RoomsArt.layout('dorm');
        if (!this.windows) this.windows = [L.window];
        RoomsArt.draw(g, L, { x: 0, y: 0, scale: 1 }, Palette.at(12, (view && view.season) || 'autumn'), { seed: 1 });
      },
      live(g, view, t) {
        const H = heroOf(view, 0.3);
        if (!party) {
          put(g, maxOf(view), 2.96, 2.7, 'desk', -1, t);
          return hero(g, H, 4.3, 2.7, 'stand', -1, t, 'mug');
        }
        // the party: fairy lights over the room, the dancers
        for (let i = 0; i < 18; i++) {
          const x = 0.2 + i * 0.39, y = 0.2 + 0.08 * Math.abs(Math.sin(i * 0.8));
          circle(g, x, y, 0.03, Palette.rgba(FAIRY[i % FAIRY.length], 0.6 + 0.4 * Math.sin(t * 3 + i)));
        }
        put(g, person(50), 1.4, 2.7, 'cheer', 1, t);
        put(g, maxOf(view), 2.5, 2.7, 'cheer', -1, t + 0.4);
        put(g, person(51), 5.6, 2.7, 'talk', -1, t, null);
        put(g, person(52), 6.3, 2.7, 'stand', -1, t + 1, 'mug');
        return hero(g, H, 3.6, 2.7, 'cheer', 1, t + 0.8);
      },
      lights(g, pal, t) {
        if (!party) return;
        for (let i = 0; i < 4; i++) glowAt(g, 1 + i * 1.7 + Math.sin(t * 0.7 + i) * 0.6, 1.2 + Math.cos(t * 0.5 + i) * 0.4, 0.9, FAIRY[i], 0.35);
      },
      tint: (pal) => party ? '#6a5a8a' : Palette.mix(Palette.mix('#ffffff', pal.light, 0.5), '#f2d9b8', pal.night * 0.4)
    });
    PLACES.dorm = make(false);
    PLACES.party = make(true);
  })();

  // a place nobody has drawn yet: a plain room, a window, the hero, the place's icon (session 3 · track D draws them)
  const NEUTRAL_ICON = { office: '💼', meeting: '💬', gym: '💪', park: '🏃', cafe: '🍻', conference: '🗣', kindergarten: '🧸', train: '🚌' };
  const neutral = {
    w: 6.0, h: 3.0, fl: 2.72, minW: 4.0, focus: 3.0, top: '#dcd6cc', neutral: true,
    windows: [{ x: 3.6, y: 0.5, w: 1.3, h: 1.2 }],
    bg(g) { room(g, this, '#dcd6cc', '#a9b6c0', '#b0a594', 0.9); frame(g, this.windows[0]); },
    live(g, view, t, id) {
      const icon = NEUTRAL_ICON[id] || '✨';
      circle(g, 1.6, 1.0, 0.42, 'rgba(255, 255, 255, 0.85)');
      if (typeof Icons !== 'undefined' && typeof Icons.draw === 'function' && hasGlyph(icon)) Icons.draw(g, icon, 1.6, 1.0, 0.55);
      return hero(g, heroOf(view, 0), 2.6, this.fl, 'stand', 1, t);
    },
    tint: (pal) => Palette.mix('#ffffff', pal.light, 0.4)
  };
  const glyphOk = {};
  let preloaded = false;
  function preload() {
    // the icons' images load once; a still picture (a card) drawn before they load would miss them
    preloaded = true;
    if (typeof Icons === 'undefined' || typeof Icons.image !== 'function') return;
    for (const id in NEUTRAL_ICON) if (hasGlyph(NEUTRAL_ICON[id])) Icons.image(NEUTRAL_ICON[id]);
  }
  function hasGlyph(ch) {
    if (glyphOk[ch] === undefined) {
      const b = ch.replace(/️/g, '');
      glyphOk[ch] = typeof ICONS !== 'undefined' && !!((ICONS.mono && ICONS.mono[b]) || (ICONS.color && ICONS.color[b]));
    }
    return glyphOk[ch];
  }

  // ---------- drawing helpers used by the places ----------
  // the hero drawn and his head noted (in the place's metres; draw() turns it into px)
  const HEADM = { x: 0, y: 0, ok: false };
  function hero(g, H, x, y, pose, facing, t, hold) {
    put(g, H, x, y, pose, facing, t, hold);
    const b = HeroArt.bounds(0, 0, 1, P);
    HEADM.x = x; HEADM.y = y + b.y; HEADM.ok = true;
    return HEADM;
  }
  function steam(g, x, y, t, k) {
    g.strokeStyle = 'rgba(255, 255, 255, 0.5)'; g.lineWidth = 0.012; g.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const p = (t * 0.6 + i * 0.5) % 1;
      g.globalAlpha = 1 - p;
      g.beginPath(); g.moveTo(x + i * 0.04, y - p * k * 2); g.quadraticCurveTo(x + 0.04 * Math.sin(t * 3 + i), y - p * k * 2 - k * 0.5, x + i * 0.04, y - p * k * 2 - k);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  function glowAt(g, x, y, r, col, a) {
    if (a <= 0.01) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, Palette.rgba(col, a)); gr.addColorStop(1, Palette.rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // the far people faded towards the wall's colour (the depth of the room), then laid on the background
  function haze(g, far, col, k) {
    const fg = far.getContext('2d');
    fg.save(); fg.setTransform(1, 0, 0, 1, 0, 0);
    fg.globalCompositeOperation = 'source-atop'; fg.fillStyle = Palette.rgba(col, k); fg.fillRect(0, 0, far.width, far.height);
    fg.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(far, 0, 0); g.restore();
  }
  // a scratch canvas the size of the background being built (the far people are drawn there, then faded in)
  let scratch = null;
  function layerFor(g) {
    const c = g.canvas;
    if (!scratch) scratch = document.createElement('canvas');
    if (scratch.width !== c.width || scratch.height !== c.height) { scratch.width = c.width; scratch.height = c.height; }
    const sg = scratch.getContext('2d');
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scratch.width, scratch.height);
    return scratch;
  }

  // the outside through a place's windows: the sky of the hour, and for the café the campus — a lawn, the old
  // building across, trees by the season
  function sky(g, pl, view, pal, t) {
    const weather = (view && view.weather) || 'clear', season = (view && view.season) || 'autumn';
    const grey = weather === 'rain' || weather === 'snow' ? 0.45 : weather === 'cloudy' ? 0.28 : 0;
    const top = Palette.mix(pal.sky, Palette.mix('#8e96a3', pal.sky, pal.night * 0.8), grey);
    const low = Palette.mix(pal.skyLow, Palette.mix('#b3b8bf', pal.skyLow, pal.night * 0.8), grey);
    for (let i = 0; i < pl.windows.length; i++) {
      const w = pl.windows[i];
      const gr = g.createLinearGradient(0, w.gy === undefined ? w.y : w.gy, 0, w.y + w.h);
      gr.addColorStop(0, top); gr.addColorStop(1, low);
      g.fillStyle = gr; g.fillRect(w.x, w.y, w.w, w.h);
    }
    if (pl.outside === 'campus') {
      const night = pal.night * 0.8;
      const x0 = pl.windows[0].x, x1 = pl.windows[pl.windows.length - 1].x + pl.windows[pl.windows.length - 1].w, yb = pl.windows[0].y + pl.windows[0].h;
      g.save();
      g.beginPath(); for (const w of pl.windows) g.rect(w.x, w.y, w.w, w.h); g.clip();
      // the old university building across the lawn, its windows lit at night
      g.fillStyle = Palette.mix('#c9a888', '#1a2038', night); g.fillRect(x0 + 0.6, yb - 0.95, 3.4, 0.95);
      g.fillStyle = Palette.mix('#9c6b55', '#141a30', night); g.beginPath(); g.moveTo(x0 + 0.5, yb - 0.95); g.lineTo(x0 + 2.3, yb - 1.35); g.lineTo(x0 + 4.1, yb - 0.95); g.fill();
      for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
        g.fillStyle = pal.night > 0.4 && h01(r, c) < 0.6 ? 'rgba(255, 214, 150, 0.85)' : Palette.mix('#e9eef2', '#2a3050', night);
        g.fillRect(x0 + 0.8 + c * 0.4, yb - 0.82 + r * 0.38, 0.18, 0.24);
      }
      const ground = season === 'winter' && (view.snow || weather === 'snow') ? '#eef2f6' : season === 'autumn' ? '#8fa85a' : '#7fae5f';
      g.fillStyle = Palette.mix(ground, '#141a30', night); g.fillRect(x0, yb - 0.18, x1 - x0, 0.2);
      // trees by the season
      const leaves = { spring: '#a9d08a', summer: '#5f9a58', autumn: '#d98c3f', winter: null }[season];
      for (let k = 0; k < 4; k++) {
        const tx = x0 + 0.3 + k * 1.55, ty = yb - 0.15;
        line(g, tx, ty, tx, ty - 0.7, Palette.mix('#6b5040', '#141a30', night), 0.06);
        if (leaves) {
          for (let i = 0; i < 7; i++) circle(g, tx + Math.cos(i * 0.9) * 0.22 + Math.sin(t * 0.6 + k) * 0.01, ty - 0.85 + Math.sin(i * 1.3) * 0.15, 0.17, Palette.mix(i % 2 ? leaves : Palette.shade(leaves, -0.15), '#141a30', night));
          if (season === 'spring') for (let i = 0; i < 5; i++) circle(g, tx + Math.cos(i * 2.1) * 0.25, ty - 0.88 + Math.sin(i * 1.7) * 0.18, 0.035, Palette.mix('#f6cdd6', '#141a30', night));
        } else {
          for (let i = 0; i < 4; i++) line(g, tx, ty - 0.55, tx + Math.cos(i * 1.4) * 0.3, ty - 0.95 + Math.sin(i) * 0.1, Palette.mix('#6b5040', '#141a30', night), 0.025);
        }
      }
      g.restore();
    } else if (typeof pl.outside === 'function') {
      // a place's own outside (the city, a passing street), in the windows' clip
      g.save();
      g.beginPath(); for (const w of pl.windows) g.rect(w.x, w.y, w.w, w.h); g.clip();
      pl.outside(g, view, pal, t);
      g.restore();
    }
    // snow or rain past the glass (an open-air place draws its own over everything)
    if ((weather === 'snow' || weather === 'rain') && !pl.open) {
      g.save();
      g.beginPath(); for (const w of pl.windows) g.rect(w.x, w.y, w.w, w.h); g.clip();
      for (const w of pl.windows) precip(g, w.x, w.y, w.w, w.h, weather, t, 18);
      g.restore();
    }
  }
  // snow or rain falling over a box (metres), `dens` drops per square metre
  function precip(g, x, y, w, h, weather, t, dens) {
    g.fillStyle = 'rgba(255, 255, 255, 0.85)'; g.strokeStyle = 'rgba(220, 230, 245, 0.55)'; g.lineWidth = 0.008;
    const n = Math.ceil(w * h * dens), snow = weather === 'snow';
    if (!snow) g.beginPath();
    for (let i = 0; i < n; i++) {
      const px = x + ((h01(i, 1) * w + (snow ? Math.sin(t * 0.8 + i) * 0.05 : -t * 0.12)) % w + w) % w;
      const py = y + ((h01(i, 2) * h + t * (snow ? 0.16 : 1.9)) % h);
      if (snow) { g.beginPath(); g.arc(px, py, 0.01 + 0.006 * (i % 3), 0, 2 * PI); g.fill(); } else { g.moveTo(px, py); g.lineTo(px - 0.015, py + 0.07); }
    }
    if (!snow) g.stroke();
  }

  // ---------- the API ----------
  const cache = [];              // { key, canvas } — a few backgrounds (the panel, a card), the newest first
  const HEAD = { x: 0, y: 0, scale: 0 };
  function background(id, pl, view, sc, k, vh) {
    const season = (view && view.season) || 'autumn';
    const key = id + '|' + sc.toFixed(3) + '|' + k + '|' + season + '|' + Math.round(vh * 100) + (pl.variant ? '|' + pl.variant(view) : '');
    for (let i = 0; i < cache.length; i++) {
      if (cache[i].key === key) { if (i) cache.unshift(cache.splice(i, 1)[0]); return cache[0].canvas; }
    }
    const c = cache.length >= 4 ? cache.pop().canvas : document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(pl.w * sc * k)); c.height = Math.max(1, Math.ceil(vh * sc * k));
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.setTransform(sc * k, 0, 0, sc * k, 0, (vh - pl.h) * sc * k);   // metres, the place's bottom at the canvas' bottom
    pl.bg(g, view);
    cache.unshift({ key, canvas: c });
    return c;
  }

  function draw(ctx, rect, id, view, t) {
    if (!rect || !(rect.w > 2) || !(rect.h > 2)) return null;
    if (!preloaded) preload();
    const v = view || {};
    // a place may hand over to another one by the view (the gym's pool, a meeting on a call from home)
    if (PLACES[id] && PLACES[id].pick) { const sub = PLACES[id].pick(v); if (sub && PLACES[sub]) id = sub; }
    const pl = PLACES[id] || neutral;
    const pal = Palette.at(typeof v.hourF === 'number' ? v.hourF : 12, v.season || 'autumn');
    t = t || 0;
    // the scale: as much of the place as the frame's shape allows, never narrower than minW
    // a wide frame (a desktop panel, a card) may show more of the place (prefW); a phone held upright (its panel ≈ 1.26 : 1)
    // keeps the tall layout, so the people stay big
    const wide = rect.w > rect.h * 1.45;
    const visW = clamp(Math.max(rect.w * pl.h / rect.h, wide ? pl.prefW || 0 : 0), pl.minW, pl.w);
    const sc = rect.w / visW;
    const vh = Math.max(pl.h, rect.h / sc);                // a narrow frame shows more height: the top is filled
    const ox = rect.x + clamp(rect.w / 2 - pl.focus * sc, rect.w - pl.w * sc, 0);
    const oy = rect.y + rect.h - pl.h * sc;
    const tf = ctx.getTransform();
    const k = Math.max(1, Math.min(3, Math.hypot(tf.a, tf.b) || 1));
    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    ctx.fillStyle = pl.top; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    // the sky in the windows, behind the background
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(sc, sc);
    const bg = background(id, pl, v, sc, k, vh);
    if (pl.windows) sky(ctx, pl, v, pal, t);
    ctx.restore();
    ctx.drawImage(bg, ox, oy - (vh - pl.h) * sc, pl.w * sc, vh * sc);
    // the moving things
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(sc, sc);
    HEADM.ok = false;
    const head = pl.live ? pl.live(ctx, v, t, id) : null;
    // the light of the hour (multiplied), then what shines
    ctx.restore();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = pl.tint ? pl.tint(pal) : pal.light;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.globalCompositeOperation = 'screen';
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(sc, sc);
    if (pl.tubes) for (const tb of pl.tubes) glowAt(ctx, tb[0] + tb[2] / 2, tb[1] + 0.2, 1.4, '#fffbea', 0.18 + 0.2 * pal.night);
    if (pl.lights) pl.lights(ctx, pal, t, v);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    if (!head || !head.ok) return null;
    HEAD.x = ox + head.x * sc; HEAD.y = oy + head.y * sc; HEAD.scale = sc;
    return HEAD;
  }

  function has(id) { return !!PLACES[id]; }

  // render/vignettes-work.js hands its places in here when its file loads; the kit is what they are drawn with
  function register(places) { Object.assign(PLACES, places || {}); }
  function setAr(on) { arAll = !!on; }
  const kit = { PI, clamp, W, MT, h01, rr, box, line, shadow, circle, room, frame, blinds, tube, pendant, paper, chair, stool, cup, BOTTOMS, HAIRS_A, HAIRS_B, person, P, put, setAr, heroOf, maxOf, CODE, HEADM, hero, glowAt, haze, layerFor, sky, precip };

  return { draw, has, register, kit, IDS };
})();
