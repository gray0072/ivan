'use strict';

// Dev Life — art/cars.js: the cars of data/cars.js in a side view, in the flat look of art/furniture.js (soft contact
// shadow, a light top edge): the small hatchback (a used one faded, with a dent and a spot of rust and steel wheels;
// a new one in bright paint on alloys), the family estate (a long roof with rails, a child's seat in the back), the
// electric car (smooth, no grille, aero wheels, a blue light at the charging port) and the premium saloon (long and
// low, dark paint, a chrome line, a shine along its side). Used by render/garage.js (the 🚗 Garage view's picture)
// and art/houses.js / art/homes.js (the car in a house's garage). Owner: session 8 (group 4: homes and the garage).
//
//   CarsArt.draw(ctx, id, x, y, len, opts) → { len, h }   (x, y) = the ground under the car's REAR end, the car
//       `len` long (in the ctx's units: px, or metres in a ctx already in metres), facing right (opts.facing -1:
//       left); opts = { color (else the car's own), lit (the lights on: evening, night), dirty }
//   CarsArt.H   the height of a car / its length (to fit it in a box)

const CarsArt = (() => {
  const TAU = Math.PI * 2;
  const L0 = 4.2;                          // the drawings are made in metres for a car 4.2 m long
  const shade = (c, k) => (typeof Palette !== 'undefined' ? Palette.shade(c, k) : c);
  // the profiles: the rear's top, the roof from a to b, the windscreen's foot, the bonnet's height, the boot's
  const SHAPES = {
    hatch:  { rearX: 0.3, rearH: 1.22, roofA: 0.85, roofB: 2.2, roofH: 1.42, wsX: 3.0, hoodH: 0.86, belt: 0.86, tail: 0 },
    estate: { rearX: 0.1, rearH: 1.38, roofA: 0.3, roofB: 2.65, roofH: 1.46, wsX: 3.25, hoodH: 0.86, belt: 0.86, tail: 0 },
    ev:     { rearX: 0.25, rearH: 1.0, roofA: 1.05, roofB: 2.35, roofH: 1.42, wsX: 3.2, hoodH: 0.8, belt: 0.84, tail: 0.95 },
    sedan:  { rearX: 0.1, rearH: 0.92, roofA: 1.15, roofB: 2.55, roofH: 1.34, wsX: 3.3, hoodH: 0.8, belt: 0.82, tail: 0.92 }
  };
  const byId = {};
  if (typeof CARS !== 'undefined') for (const c of CARS) byId[c.id] = c;

  function wheel(g, x, r, style) {
    g.fillStyle = '#23252b'; g.beginPath(); g.arc(x, -r, r, 0, TAU); g.fill();
    const rim = style === 'steel' ? '#8e949c' : style === 'aero' ? '#d9dde2' : style === 'chrome' ? '#c9ccd2' : '#aab0b8';
    g.fillStyle = rim; g.beginPath(); g.arc(x, -r, r * 0.58, 0, TAU); g.fill();
    g.strokeStyle = shade(rim, -0.3); g.lineWidth = r * 0.07;
    if (style === 'aero') { g.beginPath(); g.arc(x, -r, r * 0.35, 0, TAU); g.stroke(); }
    else if (style !== 'steel') for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.beginPath(); g.moveTo(x, -r); g.lineTo(x + Math.cos(a) * r * 0.52, -r + Math.sin(a) * r * 0.52); g.stroke(); }
    else { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.fillStyle = shade(rim, -0.35); g.beginPath(); g.arc(x + Math.cos(a) * r * 0.36, -r + Math.sin(a) * r * 0.36, r * 0.06, 0, TAU); g.fill(); } }
    g.fillStyle = shade(rim, -0.4); g.beginPath(); g.arc(x, -r, r * 0.12, 0, TAU); g.fill();
  }

  function draw(ctx, id, x, y, len, opts) {
    const o = opts || {};
    const car = byId[id] || { art: 'hatch', color: '#8fa0a6', used: false };
    const P = SHAPES[car.art] || SHAPES.hatch;
    const col = o.color || car.color || '#8fa0a6';
    const k = len / L0;
    const g = ctx;
    g.save();
    g.translate(x + (o.facing === -1 ? len : 0), y);
    g.scale(k * (o.facing === -1 ? -1 : 1), k);
    const W = L0, r = car.art === 'sedan' ? 0.34 : 0.32, wx = [0.78, W - 0.82];
    // the shadow on the ground
    g.fillStyle = 'rgba(20, 16, 24, 0.22)'; g.beginPath(); g.ellipse(W / 2, 0.02, W * 0.52, 0.07, 0, 0, TAU); g.fill();
    // the body
    const body = () => {
      g.beginPath();
      g.moveTo(0.08, -0.3);
      g.lineTo(0.02, -0.55);
      if (P.tail) { g.lineTo(P.rearX, -P.tail); g.quadraticCurveTo(P.rearX + 0.35, -P.rearH - 0.02, P.roofA - 0.25, -P.rearH); }
      else g.lineTo(P.rearX, -P.rearH);
      g.quadraticCurveTo(P.roofA - 0.12, -P.roofH, P.roofA + 0.15, -P.roofH);
      g.lineTo(P.roofB - 0.1, -P.roofH);
      g.quadraticCurveTo(P.roofB + 0.15, -P.roofH + 0.02, P.wsX, -P.hoodH - 0.04);
      g.quadraticCurveTo(W - 0.4, -P.hoodH + 0.06, W - 0.08, -P.hoodH + 0.18);
      g.quadraticCurveTo(W + 0.02, -0.55, W - 0.04, -0.32);
      g.lineTo(W - 0.12, -0.26);
      g.lineTo(0.12, -0.26);
      g.closePath();
    };
    body();
    g.fillStyle = col; g.fill();
    // a lighter top, a darker skirt
    g.save(); body(); g.clip();
    const gr = g.createLinearGradient(0, -P.roofH, 0, -0.25);
    gr.addColorStop(0, 'rgba(255, 255, 255, 0.22)'); gr.addColorStop(0.45, 'rgba(255, 255, 255, 0)'); gr.addColorStop(0.8, 'rgba(0, 0, 0, 0)'); gr.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
    g.fillStyle = gr; g.fillRect(-0.1, -P.roofH - 0.1, W + 0.2, P.roofH);
    // the premium's shine and chrome line, the used car's faded paint, dent and rust
    if (car.art === 'sedan') {
      g.fillStyle = 'rgba(255, 255, 255, 0.16)'; g.fillRect(0.3, -0.72, W - 0.6, 0.05);
      g.fillStyle = '#d9dde2'; g.fillRect(0.25, -0.55, W - 0.5, 0.025);
    }
    if (car.used) {
      g.fillStyle = 'rgba(255, 255, 255, 0.1)'; g.fillRect(-0.1, -P.roofH, W + 0.2, P.roofH);
      g.fillStyle = shade(col, -0.25); g.beginPath(); g.ellipse(1.55, -0.52, 0.16, 0.06, -0.2, 0, TAU); g.fill();
      g.fillStyle = '#a4643c'; for (const [rx, ry, rr] of [[W - 1.32, -0.36, 0.05], [W - 1.24, -0.4, 0.03], [0.36, -0.38, 0.04]]) { g.beginPath(); g.arc(rx, ry, rr, 0, TAU); g.fill(); }
    }
    if (o.dirty) { g.fillStyle = 'rgba(120, 96, 70, 0.25)'; g.fillRect(-0.1, -0.5, W + 0.2, 0.25); }
    g.restore();
    // the wheel arches
    g.fillStyle = shade(col, -0.45);
    for (const wxx of wx) { g.beginPath(); g.arc(wxx, -r, r + 0.07, Math.PI, TAU); g.fill(); }
    // the windows: the glass in the sky's tint, the pillars
    const top = -P.roofH + 0.08, belt = -P.belt;
    const ax = (P.tail ? P.roofA - 0.12 : P.rearX + 0.14), bx = P.wsX - 0.14;
    g.beginPath();
    g.moveTo(ax, belt);
    g.lineTo(P.tail ? P.roofA + 0.02 : P.rearX + 0.2, top + (P.tail ? 0.04 : 0.08));
    g.lineTo(P.roofB - 0.12, top);
    g.quadraticCurveTo(P.roofB + 0.1, top + 0.02, bx, belt);
    g.closePath();
    const glass = g.createLinearGradient(0, top, 0, belt);
    glass.addColorStop(0, '#6f8aa6'); glass.addColorStop(1, '#3e4a5a');
    g.fillStyle = glass; g.fill();
    g.fillStyle = shade(col, -0.35);
    const pil = (px) => g.fillRect(px - 0.05, top, 0.1, belt - top);
    pil((ax + bx) / 2 + 0.1);
    if (car.art === 'estate') pil(ax + 0.62);
    // a child's seat in the family car's back window, its roof rails
    if (car.family) {
      g.fillStyle = '#c9564a'; g.fillRect(ax + 0.75, belt - 0.28, 0.2, 0.26); g.fillRect(ax + 0.72, belt - 0.42, 0.26, 0.16);
      g.fillStyle = '#2b2e35'; g.fillRect(P.roofA, -P.roofH - 0.06, P.roofB - P.roofA, 0.035);
      for (const px of [P.roofA + 0.1, P.roofB - 0.15]) g.fillRect(px, -P.roofH - 0.06, 0.05, 0.07);
    }
    // the reflection on the glass
    g.strokeStyle = 'rgba(255, 255, 255, 0.28)'; g.lineWidth = 0.04;
    g.beginPath(); g.moveTo(bx - 0.55, belt - 0.06); g.lineTo(bx - 0.25, top + 0.08); g.stroke();
    // the door's lines and the handle
    g.strokeStyle = shade(col, -0.2); g.lineWidth = 0.02;
    const dx = (ax + bx) / 2 + 0.1;
    g.beginPath(); g.moveTo(dx, belt); g.lineTo(dx - 0.02, -0.3); g.moveTo(bx + 0.05, belt); g.lineTo(bx + 0.02, -0.32); g.stroke();
    g.fillStyle = shade(col, -0.3); g.fillRect(dx + 0.2, belt + 0.12, 0.2, 0.04); g.fillRect(ax + 0.25, belt + 0.12, 0.2, 0.04);
    // the mirror
    g.fillStyle = shade(col, -0.1); g.fillRect(bx - 0.05, belt - 0.16, 0.14, 0.1);
    // the lights: the rear's red, the front's
    g.fillStyle = o.lit ? '#ff5a4a' : '#c8473d';
    g.fillRect(0.02, -(P.tail || P.rearH) + 0.12, 0.08, 0.22);
    g.fillStyle = o.lit ? '#fff4c8' : '#e9e6df';
    g.beginPath(); g.ellipse(W - 0.1, -P.hoodH + 0.27, 0.07, 0.06, 0, 0, TAU); g.fill();
    if (o.lit) {
      const hl = g.createRadialGradient(W + 0.1, -P.hoodH + 0.27, 0, W + 0.1, -P.hoodH + 0.27, 0.9);
      hl.addColorStop(0, 'rgba(255, 240, 190, 0.45)'); hl.addColorStop(1, 'rgba(255, 240, 190, 0)');
      g.fillStyle = hl; g.fillRect(W - 0.8, -P.hoodH - 0.6, 1.8, 1.8);
    }
    // the grille (none on an electric car: its charging port's light instead), the exhaust
    if (car.art === 'ev') { g.fillStyle = '#5fb8f2'; g.beginPath(); g.arc(0.55, -0.98, 0.035, 0, TAU); g.fill(); }
    else {
      g.fillStyle = '#2b2e35'; g.fillRect(W - 0.1, -0.5, 0.06, 0.12);
      g.fillStyle = '#5d636e'; g.fillRect(0.0, -0.3, 0.16, 0.05);
    }
    // the bumpers
    g.fillStyle = car.art === 'sedan' ? '#c9ccd2' : shade(col, -0.3);
    g.fillRect(-0.02, -0.42, 0.14, 0.06); g.fillRect(W - 0.14, -0.4, 0.14, 0.06);
    // the wheels
    const style = car.used ? 'steel' : car.art === 'ev' ? 'aero' : car.art === 'sedan' ? 'chrome' : 'alloy';
    for (const wxx of wx) wheel(g, wxx, r, style);
    g.restore();
    return { len, h: 1.5 * k };
  }

  return { draw, H: 1.5 / L0 };
})();
