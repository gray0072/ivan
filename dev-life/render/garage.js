'use strict';

// Dev Life — render/garage.js: the picture of the 🚗 Garage view (spec/screens.md › The tabs, spec/life.md › The
// garage), the street side of the home in the light of the hour and the season — like the desk close-up for the
// workplace (render/desk.js), it changes with what is owned: a block of flats with the kerb in front for a flat (a
// carport over the spot once the best car is a family, an electric or a premium one), the terraced house in its row of
// houses (at the kerb too), the house's front with its
// garage door and the drive for a house (two doors for the big house); the cars owned parked there (art/cars.js),
// an electric one at its charger, the premium one under the wall lamps; without a car the hero's way: the bus stop
// for the tram and bus, the bike in its rack, the zebra crossing for walking. Night darkens it all but the lit
// windows, the street lamp and the cars' lights. Used by ui/garage.js. Owner: session 8 (group 4).
//
//   GarageScene.draw(ctx, rect, S, t)   rect in CSS px; t a time in seconds (unused: a still picture)
//   GarageScene.level(S) → 0..4         how nice the garage is: none, a used car, a new small one, a family or an
//                                       electric one, a premium one (the best car owned)

const GarageScene = (() => {
  const TAU = Math.PI * 2;
  const W = 12, H = 6, GROUND = 4.55;        // the stage in metres; the pavement's edge
  const RANK = { 'used-small': 1, 'new-small': 2, family: 3, electric: 3, premium: 4 };
  const shade = (c, k) => Palette.shade(c, k);
  const h01 = (a, b) => { let v = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 7, 0xc2b2ae35); v ^= v >>> 13; return ((v >>> 0) % 1000) / 1000; };

  function level(s) { let n = 0; for (const r of (s.home && s.home.cars) || []) n = Math.max(n, RANK[r.id] || 1); return n; }
  function homeKind(s) {
    const id = s.home && s.home.id;
    if (id === 'villa') return 'villa';
    if (id === 'town-house') return 'town';
    const h = typeof HOMES !== 'undefined' ? HOMES.find((x) => x.id === id) : null;
    return h && h.rooms.indexOf('garden') >= 0 ? 'house' : 'flats';
  }

  function sky(g, pal, s) {
    const gr = g.createLinearGradient(0, 0, 0, GROUND);
    gr.addColorStop(0, pal.sky); gr.addColorStop(1, pal.skyLow);
    g.fillStyle = gr; g.fillRect(0, 0, W, GROUND);
    if (pal.night > 0.4) {
      g.fillStyle = 'rgba(255, 250, 230, ' + ((pal.night - 0.4) * 1.2).toFixed(2) + ')';
      for (let i = 0; i < 30; i++) g.fillRect(h01(i, 1) * W, h01(i, 2) * 2.2, 0.03, 0.03);
      g.beginPath(); g.arc(10.6, 0.7, 0.22, 0, TAU); g.fill();
    } else if (pal.sun > 0.05) {
      g.fillStyle = Palette.rgba('#fff2cc', pal.sun * 0.9); g.beginPath(); g.arc(pal.morning ? 1.2 : 10.8, 1.6 - pal.sunUp * 1.1, 0.3, 0, TAU); g.fill();
    }
    // far roofs
    g.fillStyle = Palette.mix('#9aa3b5', pal.skyLow, 0.5);
    for (let x = 0, i = 0; x < W; i++) { const w = 0.8 + h01(i, 3) * 1.2, h = 0.6 + h01(i, 4) * 1.2; g.fillRect(x, GROUND - 1.5 - h, w, h + 1.5); x += w + 0.05; }
  }

  function tree(g, x, season) {
    g.fillStyle = '#6e4a31'; g.fillRect(x - 0.07, GROUND - 1.4, 0.14, 1.4);
    const leaf = season === 'winter' ? null : season === 'autumn' ? ['#d9894a', '#c8663d'] : season === 'spring' ? ['#9cc77c', '#7fb06a'] : ['#6f9e64', '#4e7a48'];
    if (!leaf) { g.strokeStyle = '#6e4a31'; g.lineWidth = 0.05; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x, GROUND - 1.2); g.lineTo(x + (i - 2) * 0.3, GROUND - 2.2 + Math.abs(i - 2) * 0.2); g.stroke(); } return; }
    for (let i = 0; i < 7; i++) { g.fillStyle = leaf[i % 2]; g.beginPath(); g.arc(x + (h01(i, 9) - 0.5) * 0.9, GROUND - 1.9 - h01(i, 8) * 0.7, 0.42, 0, TAU); g.fill(); }
  }
  function windowLit(g, x, y, w, h, lit, frame) {
    g.fillStyle = frame || '#f3efe8'; g.fillRect(x - 0.05, y - 0.05, w + 0.1, h + 0.1);
    g.fillStyle = lit ? '#f6cf7a' : '#7d93ad'; g.fillRect(x, y, w, h);
    g.fillStyle = frame || '#f3efe8'; g.fillRect(x + w / 2 - 0.02, y, 0.04, h);
  }

  // a block of flats: three floors of windows, the door, a carport over the spot at level 3+
  function flats(g, lit, lv, season) {
    g.fillStyle = '#d9c8b0'; g.fillRect(0.3, 0.7, 8.4, GROUND - 0.7);
    g.fillStyle = shade('#d9c8b0', -0.2); g.fillRect(0.2, 0.55, 8.6, 0.18);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) windowLit(g, 0.75 + c * 1.33, 1.0 + r * 1.05, 0.6, 0.62, lit && h01(r * 7 + c, 5) < 0.6);
    g.fillStyle = '#6e5a4a'; g.fillRect(4.2, GROUND - 1.05, 0.7, 1.05);
    g.fillStyle = '#c9b48a'; g.beginPath(); g.arc(4.8, GROUND - 0.5, 0.03, 0, TAU); g.fill();
    tree(g, 10.9, season);
    if (lv >= 3) {
      // a carport: posts and a roof over the parking spot
      g.fillStyle = '#5d636e'; g.fillRect(5.15, GROUND - 1.9, 0.08, 2.35); g.fillRect(9.75, GROUND - 1.9, 0.08, 2.35);
      g.fillStyle = '#8e949c'; g.fillRect(5.0, GROUND - 2.0, 5.0, 0.14);
    }
  }
  // a house's front: the walls, the roof, the windows, the garage door(s) open, the hedge and a tree
  function house(g, lit, big, lv, season) {
    const x0 = big ? 0.2 : 1.2, x1 = big ? 10.0 : 8.6, top = big ? 1.5 : 1.9;
    g.fillStyle = big ? '#efe7d6' : '#e6d6bf'; g.fillRect(x0, top, x1 - x0, GROUND - top);
    g.fillStyle = big ? '#5f6b7a' : '#8a4a3d';
    g.beginPath(); g.moveTo(x0 - 0.3, top + 0.05); g.lineTo((x0 + x1) / 2, top - (big ? 1.2 : 1.3)); g.lineTo(x1 + 0.3, top + 0.05); g.closePath(); g.fill();
    if (season === 'winter') { g.fillStyle = '#f4f6fa'; g.beginPath(); g.moveTo(x0 - 0.3, top + 0.05); g.lineTo((x0 + x1) / 2, top - (big ? 1.2 : 1.3)); g.lineTo(x1 + 0.3, top + 0.05); g.lineTo(x1, top - 0.08); g.lineTo((x0 + x1) / 2, top - (big ? 1.05 : 1.15)); g.lineTo(x0, top - 0.08); g.closePath(); g.fill(); }
    const nWin = big ? 4 : 3;
    for (let i = 0; i < nWin; i++) windowLit(g, x0 + 0.5 + i * 1.15, top + 0.4, 0.65, 0.6, lit && h01(i, 6) < 0.7);
    windowLit(g, x0 + 0.5, top + 1.6, 0.9, 0.7, lit);
    g.fillStyle = '#5f4a3a'; g.fillRect(x0 + 1.75, GROUND - 1.1, 0.65, 1.1);
    // the garage: one door for a house, two for the big one; open, the inside lit at night
    const doors = big ? [[5.1, 7.4], [7.6, 9.9]] : [[5.2, 8.3]];
    for (const [a, b] of doors) {
      g.fillStyle = '#4a4440'; g.fillRect(a, GROUND - 2.0, b - a, 2.0);
      g.fillStyle = lit ? 'rgba(246, 207, 122, 0.35)' : 'rgba(255, 255, 255, 0.05)'; g.fillRect(a, GROUND - 2.0, b - a, 2.0);
      g.fillStyle = lv >= 4 ? '#e9e6df' : '#cfc6b8'; g.fillRect(a - 0.05, GROUND - 2.12, b - a + 0.1, 0.3);   // the door rolled up
      for (let y = GROUND - 2.05; y < GROUND - 1.85; y += 0.07) { g.fillStyle = 'rgba(0, 0, 0, 0.08)'; g.fillRect(a, y, b - a, 0.012); }
    }
    // the workbench's pegboard inside the garage
    g.fillStyle = '#b89a6a'; g.fillRect(doors[0][0] + 0.2, GROUND - 1.7, 0.9, 0.5);
    // the hedge and a tree
    g.fillStyle = season === 'winter' ? '#7a8a7a' : '#5f8a52';
    for (let x = 0; x < (big ? 0.2 : 1.2); x += 0.3) { g.beginPath(); g.arc(x + 0.15, GROUND - 0.4, 0.32, 0, TAU); g.fill(); }
    tree(g, big ? 11.2 : 10.6, season);
  }

  // a row of terraced houses: the hero's in the middle, the neighbours' on both sides, each with its front door,
  // a small front garden with a hedge; a carport at the kerb once the best car is a family, an electric or a premium one
  function row(g, lit, lv, season) {
    const cols = ['#d9b8a0', '#e6d6bf', '#c9b8a6', '#d9c8b0'];
    for (let i = 0; i < 4; i++) {
      const x0 = -0.6 + i * 3.4, x1 = x0 + 3.3, top = 1.7, mine = i === 1;
      g.fillStyle = cols[i]; g.fillRect(x0, top, x1 - x0, GROUND - top);
      g.fillStyle = mine ? '#7a4438' : '#8a4a3d';
      g.beginPath(); g.moveTo(x0 - 0.05, top + 0.02); g.lineTo(x0 + 0.5, top - 0.9); g.lineTo(x1 - 0.5, top - 0.9); g.lineTo(x1 + 0.05, top + 0.02); g.closePath(); g.fill();
      if (season === 'winter') { g.fillStyle = '#f4f6fa'; g.fillRect(x0 + 0.5, top - 0.92, x1 - x0 - 1.0, 0.12); }
      windowLit(g, x0 + 0.45, top + 0.35, 0.8, 0.65, lit && h01(i, 11) < 0.7);
      windowLit(g, x0 + 1.9, top + 0.35, 0.8, 0.65, lit && h01(i, 12) < 0.6);
      windowLit(g, x0 + 1.75, top + 1.55, 1.1, 0.75, lit && (mine || h01(i, 13) < 0.5));
      g.fillStyle = mine ? '#3e5a7a' : '#5f4a3a'; g.fillRect(x0 + 0.55, GROUND - 1.05, 0.62, 1.05);
      g.fillStyle = season === 'winter' ? '#7a8a7a' : '#5f8a52';
      for (let x = x0 + 1.4; x < x1 - 0.15; x += 0.3) { g.beginPath(); g.arc(x + 0.15, GROUND - 0.25, 0.22, 0, TAU); g.fill(); }
    }
    if (lv >= 3) {
      g.fillStyle = '#5d636e'; g.fillRect(5.15, GROUND - 1.9, 0.08, 2.35); g.fillRect(9.75, GROUND - 1.9, 0.08, 2.35);
      g.fillStyle = '#8e949c'; g.fillRect(5.0, GROUND - 2.0, 5.0, 0.14);
    }
  }

  // the way to work without a car: the bus stop, the bike in its rack, the zebra crossing
  function noCar(g, means) {
    if (means === 'transit' || means === 'student') {
      g.fillStyle = '#3e4450'; g.fillRect(9.6, GROUND - 2.2, 0.08, 2.2);
      g.fillStyle = '#e3b04a'; g.beginPath(); g.arc(9.64, GROUND - 2.25, 0.25, 0, TAU); g.fill();
      g.fillStyle = '#2b2e35'; g.fillRect(9.53, GROUND - 2.32, 0.22, 0.14);
      g.fillStyle = 'rgba(170, 200, 220, 0.55)'; g.fillRect(6.4, GROUND - 1.9, 2.6, 1.6);
      g.fillStyle = '#5d636e'; g.fillRect(6.3, GROUND - 2.0, 2.8, 0.12); g.fillRect(6.35, GROUND - 1.9, 0.06, 1.9); g.fillRect(8.95, GROUND - 1.9, 0.06, 1.9);
      g.fillStyle = '#8a6040'; g.fillRect(6.7, GROUND - 0.55, 2.0, 0.08);
    } else if (means === 'bike') {
      g.strokeStyle = '#8e949c'; g.lineWidth = 0.05;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(6.6 + i * 0.5, GROUND - 0.2, 0.22, Math.PI, TAU); g.stroke(); }
      if (typeof FurnitureArt !== 'undefined') FurnitureArt.draw(g, 'bike', 6.9, GROUND + 0.05, 1, { w: 1.6, color: '#4f8a96' });
    }
    if (means === 'walk' || means === 'bike' || means === 'transit') {
      g.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 5; i++) g.fillRect(2.2 + i * 0.42, GROUND + 0.55, 0.24, 0.85);
    }
  }

  function draw(ctx, rect, s, t) {
    if (!s || !s.home) return;
    const hourF = (s.hour % 24) + (s.frac || 0);
    const d = Cal.date(Cal.dayOfHour(s.hour));
    const season = Cal.season(d.m);
    const pal = Palette.at(hourF, season);
    const night = pal.night || 0, lit = night > 0.35;
    const cars = (s.home.cars || []).slice(0, 2);
    const lv = level(s), kind = homeKind(s);
    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    // the stage: W × H metres, covering the rect (cut at the sides or the top)
    const k = Math.max(rect.w / W, rect.h / H);
    ctx.translate(rect.x + (rect.w - W * k) / 2, rect.y + (rect.h - H * k));
    ctx.scale(k, k);
    const g = ctx;
    sky(g, pal, s);
    if (kind === 'flats') flats(g, lit, lv, season); else if (kind === 'town') row(g, lit, lv, season); else house(g, lit, kind === 'villa', lv, season);
    // the ground: the pavement (or the drive), the kerb, the street
    g.fillStyle = season === 'winter' ? '#e6eaf0' : '#b8b3aa'; g.fillRect(0, GROUND, W, 0.45);
    g.fillStyle = '#8e8a84'; g.fillRect(0, GROUND + 0.45, W, 0.08);
    g.fillStyle = '#4a4d55'; g.fillRect(0, GROUND + 0.53, W, H - GROUND);
    g.fillStyle = 'rgba(255, 255, 255, 0.5)'; for (let x = 0.3; x < W; x += 1.4) g.fillRect(x, H - 0.25, 0.7, 0.05);
    if (kind === 'house' || kind === 'villa') { g.fillStyle = season === 'winter' ? '#dfe3ea' : '#a8a398'; g.fillRect(kind === 'villa' ? 5.0 : 5.1, GROUND, kind === 'villa' ? 5.0 : 3.3, 0.53); }
    // the street lamp
    g.fillStyle = '#3e4450'; g.fillRect(0.55, GROUND - 3.0, 0.08, 3.0); g.fillRect(0.55, GROUND - 3.0, 0.5, 0.06);
    g.fillStyle = lit ? '#ffe7a6' : '#d9dde2'; g.fillRect(0.9, GROUND - 2.96, 0.22, 0.08);
    // the electric car's charger, the premium's wall lamps
    if (cars.some((r) => r.id === 'electric')) {
      const cx = kind === 'flats' || kind === 'town' ? 5.35 : kind === 'villa' ? 7.45 : 8.45;
      g.fillStyle = '#e9e6df'; g.fillRect(cx, GROUND - 1.25, 0.22, 0.38);
      g.fillStyle = '#5fb8f2'; g.fillRect(cx + 0.06, GROUND - 1.18, 0.1, 0.04);
    }
    if (lv >= 4) for (const x of kind === 'flats' || kind === 'town' ? [5.4, 9.5] : [4.95, 10.15]) { g.fillStyle = '#2b2e35'; g.fillRect(x, GROUND - 2.4, 0.12, 0.2); }
    // the cars, or the way without one
    const spots = kind === 'flats' || kind === 'town' ? [[5.4, GROUND + 0.42], [0.9, GROUND + 0.42]] : kind === 'villa' ? [[4.75, GROUND + 0.35], [8.35, GROUND + 0.35]] : [[4.95, GROUND + 0.35], [1.0, GROUND + 0.85]];
    if (!cars.length) noCar(g, s.uni && s.uni.status === 'studying' && s.home.commute.means === 'transit' ? 'transit' : s.home.commute.means);
    cars.forEach((r, i) => {
      const sp = spots[i];
      CarsArt.draw(g, r.id, sp[0], sp[1], kind === 'villa' ? 3.4 : kind === 'house' ? 3.6 : 4.1, { lit: false, facing: (kind === 'flats' || kind === 'town') && i === 1 ? -1 : 1 });
    });
    // the night: everything darker but the lights
    if (night > 0.05) {
      g.fillStyle = 'rgba(14, 18, 34, ' + (0.5 * night).toFixed(3) + ')'; g.fillRect(0, 0, W, H);
      const glow = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255, 220, 150, ' + a + ')'); gr.addColorStop(1, 'rgba(255, 220, 150, 0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
      glow(1.0, GROUND - 2.9, 2.2, (0.45 * night).toFixed(3));
      if (lv >= 4) for (const x of kind === 'flats' || kind === 'town' ? [5.46, 9.56] : [5.0, 10.2]) glow(x, GROUND - 2.3, 1.0, (0.4 * night).toFixed(3));
    }
    ctx.restore();
  }

  return { draw, level };
})();
