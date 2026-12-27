'use strict';

// City Builder — the drawings of plan 3's new buildings (spec/plan-3-last-stretch.md §§ 2-4): the World Fair with its six
// halls, the Old Town Square, the Central Station with its train, and the looks of the two new festivals. Pure drawing, no
// rules. It uses the shapes of render/sprites.js and render/sprites-city.js and is loaded after them, before render/scene.js
// (at its end it adds its heights to SPRITE_HEIGHT).
//
// THE FAIR'S GROUNDS are 6 x 2 tiles, u from 0 to 6 along the front street, v from 0 to 2 towards it:
//
//        u 0        1        2        3        4        5        6
//   v 0   | towers |machines| ideas  | guests |gardens | shores |     the halls stand on v 0.06 … 1.2 of their place
//   v 1.2 |--------------------------------------------------- -|
//   v 2   | gate      flowers      FOUNTAIN      flowers        |     the promenade: paving, only low things
//
//   A place is 1 x 2 tiles; FAIR_PLACES[k] is the hall of the place whose corner is (k, 0). What is nearer to the viewer has
//   the greater u + v. So the halls stand in one row and every front is seen; the tall tower is at the far end, where it
//   hides nothing, and the lower halls follow. The gate stands to the left of the first hall, not before it. On the
//   promenade nothing may be higher than (v - 1.2) * 32 px, or it would hide a hall's foot and be hidden by its picture.
//
// Draw the grounds, then the six places in the order of FAIR_PLACES (0 first), each as its own picture of 1 x 2 tiles.
// What can move is a function of its own with the time as a parameter; the still picture has it at rest (t = 0). To let it
// turn, make the picture with still = false (it is left out) and draw it live over it, as WHEEL in render/sprites-city.js.
// tools/look-sheet.js shows all of it (ONLY=fair,lawn,worldFair,oldTown,station).

const FAIR_PLACES = ['towers', 'machines', 'ideas', 'guests', 'gardens', 'shores'];
// a hall's own colour, for its board on the lawn (and for its button, if the card wants one)
const FAIR_COLORS = { towers: '#29a3dc', machines: '#f57c00', ideas: '#5e4bb5', guests: '#e53935', gardens: '#2e9e4a', shores: '#1c5fc4' };

// ---------- more shapes ----------
// many ovals of one colour in one go (a fill for each of them is what costs): list of [x, y]
function ovals(c, list, rx, ry, fill) {
  c.fillStyle = fill; c.beginPath();
  for (const [x, y] of list) { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  c.fill();
}
// a hall with a round roof, its length along v (the round end faces front-left) or along u (it faces front-right);
// a0, a1 across, b0, b1 along; ribs: how many iron ribs. Returns a function that draws one more rib at b, of the width w
function vault(c, along, a0, b0, a1, b1, z, rise, glass, iron, ribs) {
  const at = (a, b, h) => along === 'v' ? P(a, b, h) : P(b, a, h), n = 8, mid = (a0 + a1) / 2, half = (a1 - a0) / 2;
  const arc = (k, b) => at(mid - Math.cos(Math.PI * k / n) * half, b, z + rise * Math.sin(Math.PI * k / n));
  // (the first one looks away from the viewer)
  for (let k = 1; k < n; k++) {
    const p = (k + 0.5) / n, light = along === 'v' ? 0.3 - p * 0.5 : 0.36 - p * 0.36;
    poly(c, [arc(k, b0), arc(k + 1, b0), arc(k + 1, b1), arc(k, b1)], shade(glass, light));
  }
  const rib = (b) => { const pts = []; for (let k = 0; k <= n; k++) pts.push(arc(k, b)); return pts; };
  for (const k of [4, 6]) strokeLine(c, [arc(k, b0), arc(k, b1)], iron, 0.8);
  for (let i = 1; i < ribs; i++) strokeLine(c, rib(b0 + (b1 - b0) * i / ribs).slice(1), iron, 1.1);
  const end = [];
  for (let k = 0; k <= n; k++) end.push(arc(k, b1));
  poly(c, end, along === 'v' ? glass : shade(glass, -0.18));
  return (b, w) => strokeLine(c, rib(b), iron, w);
}
// many shapes of one colour that do not touch, in one go
function polys(c, list, fill) {
  c.beginPath();
  for (const pts of list) { pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); }
  c.fillStyle = fill; c.fill();
}
const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i));
function ovalDot(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
// a person about 11 px tall at the point (x, y); carries: 'case' (a briefcase), 'bag' (a suitcase of the colour given)
function fairPerson(c, x, y, coat, carries, bag, hat) {
  ovalDot(c, x, y, 3, 1.4, 'rgba(0,0,0,0.22)');
  c.fillStyle = '#263238'; c.fillRect(x - 1.7, y - 3, 1.3, 3); c.fillRect(x + 0.4, y - 3, 1.3, 3);
  c.fillStyle = coat; c.fillRect(x - 2.2, y - 8, 4.4, 5.4);
  if (carries === 'case') { c.fillStyle = '#ffffff'; c.fillRect(x - 0.6, y - 8, 1.3, 2.6); c.fillStyle = '#8d5524'; c.fillRect(x + 2.2, y - 4.6, 4.2, 3.2); c.fillStyle = '#ffd54f'; c.fillRect(x + 3.8, y - 4.6, 1, 1.2); }
  if (carries === 'bag') { c.fillStyle = bag; c.fillRect(x + 2.4, y - 5, 4.4, 5); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x + 2.4, y - 3.2, 4.4, 1); }
  dot(c, x, y - 10, 2.3, '#ffd9b3');
  if (hat) { c.fillStyle = hat; c.fillRect(x - 2.9, y - 11.6, 5.8, 1.1); c.fillRect(x - 1.8, y - 13.6, 3.6, 2.4); }
}
// a palm: a bent trunk from (x, y) up by h px, its leaves r px long
function palm(c, x, y, h, r, bend) {
  c.strokeStyle = '#8d6239'; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.6, x + bend, y - h); c.stroke();
  const X = x + bend, Y = y - h;
  for (const [a, b, col] of [[-1, 0.5, '#1b7a34'], [1, 0.55, '#1b7a34'], [-0.95, -0.15, '#2fa147'], [0.95, -0.1, '#2b9441'], [-0.5, -0.75, '#4cc25f'], [0.5, -0.72, '#3bb052']]) {
    const ex = X + a * r, ey = Y + b * r;
    c.fillStyle = col;
    c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + a * r * 0.55, Y - r * 0.62 + b * r * 0.3, ex, ey); c.quadraticCurveTo(X + a * r * 0.45, Y - r * 0.12 + b * r * 0.3, X, Y + 1.6); c.fill();
  }
  dot(c, X - 1, Y + 1.2, 1.4, '#7b4a1e'); dot(c, X + 1.5, Y + 1.6, 1.4, '#7b4a1e');
}

// ---------- the fair: the grounds ----------
const FAIR_FOUNTAIN = { u: 3, v: 1.6, r: 0.33 };
function drawFairGrounds(c, still = true) {
  lot(c, 6, 2, '#ead9b4');
  // the paving: a light way along the front with slabs, a round place in its middle
  flat(c, 0.06, 1.3, 5.94, 1.86, 0.2, '#f7ecd2');
  polys(c, times(11, (i) => { const u = (i + 1) * 0.5; return [P(u - 0.012, 1.3), P(u + 0.012, 1.3), P(u + 0.012, 1.86), P(u - 0.012, 1.86)]; }), '#dcc89c');
  groundEllipse(c, FAIR_FOUNTAIN.u, FAIR_FOUNTAIN.v, 0.39, 0.39, 0.4, '#d8896a');
  groundEllipse(c, FAIR_FOUNTAIN.u, FAIR_FOUNTAIN.v, 0.355, 0.355, 0.5, '#f7ecd2');
  // the six places, each a little lighter than the way between them
  polys(c, times(6, (k) => [P(k + 0.05, 0.06), P(k + 0.95, 0.06), P(k + 0.95, 1.22), P(k + 0.05, 1.22)]), '#f3e6c6');
  // flowers along the street
  const colours = ['#e91e63', '#ffeb3b', '#ff5722', '#ffffff', '#ab47bc'];
  for (const [u0, u1] of [[0.85, 2.45], [3.55, 5.9]]) {
    box(c, u0, 1.88, u1, 1.96, 0, 3, '#4c9a3a', '#5fb548');
    const n = Math.round((u1 - u0) * 9);
    colours.forEach((col, k) => { const list = []; for (let i = k; i < n; i += 5) list.push(P(u0 + (i + 0.5) * (u1 - u0) / n, 1.92, 4)); ovals(c, list, 1.7, 1.7, col); });
  }
  drawFairGate(c);
  drawFairBasin(c);
  if (still) drawFairFountain(c, 0);
}
function drawFairGate(c) {
  const v0 = 1.88, v1 = 1.97, blue = '#1e88e5';
  for (const u of [0.07, 0.56]) { box(c, u, v0, u + 0.09, v1, 0, 25, '#fff3d6'); onLeft(c, v1 + 0.001, u, u + 0.09, 6, 9, '#e53935'); onLeft(c, v1 + 0.001, u, u + 0.09, 13, 16, '#e53935'); }
  box(c, 0.03, v0, 0.69, v1, 23, 34, blue);
  onWallLeft(c, 0.36, v1, 28.5, () => { for (const [x, r] of [[-6.4, 2.6], [0, 4.2], [6.4, 2.6]]) star(c, x, 0, r, '#ffd54f'); });
  const [x, y] = P(0.36, (v0 + v1) / 2, 34);
  strokeLine(c, [[x, y], [x, y - 21]], '#78909c', 1.6);
  poly(c, [[x - 0.6, y - 21], [x - 15, y - 17], [x - 0.6, y - 11]], '#e53935');
}
// the basin stands still; the water over it can move
function drawFairBasin(c) {
  const { u, v, r } = FAIR_FOUNTAIN;
  cylinder(c, u, v, r, 0, 4, '#e6dfd0');
  groundEllipse(c, u, v, r * 0.86, r * 0.86, 4.2, '#2fa9e6');
  groundEllipse(c, u - 0.03, v - 0.03, r * 0.55, r * 0.55, 4.3, '#6fd0f7');
  cylinder(c, u, v, 0.045, 4, 9, '#f5f0e4');
}
function drawFairFountain(c, t) {
  const [x, y] = P(FAIR_FOUNTAIN.u, FAIR_FOUNTAIN.v, 9);
  c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.5;
  for (let k = 0; k < 7; k++) {
    const a = k * Math.PI * 2 / 7 + 0.3, w = 1 + Math.sin(t * 4 + k * 2) * 0.12, dx = Math.cos(a) * 11 * w, dy = Math.sin(a) * 5.2 * w + 4;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * 0.55, y - 8 * w + dy * 0.2, x + dx, y + dy); c.stroke();
  }
  ovalDot(c, x, y - 1, 2.4, 1.8, '#ffffff');
}

// a place whose hall is not open yet: a lawn with a low fence; id: with a small board in the hall's colour that shows its sign
function drawFairLawn(c, id) {
  const u0 = 0.09, u1 = 0.91, v0 = 0.1, v1 = 1.17, white = '#ffffff', grey = '#cfd5d8';
  flat(c, u0, v0, u1, v1, 0.4, '#7cc04a');
  for (let i = 0; i < 4; i++) flat(c, u0, v0 + 0.134 + i * 0.268, u1, v0 + 0.268 + i * 0.268, 0.5, '#89cc56');
  fence(c, u0, v0, u1, v0, grey, 5);
  fence(c, u0, v0, u0, v1, white, 5);
  if (id) {
    const [x, y] = P(0.5, 0.62);
    ovalDot(c, x + 2, y, 9, 3, 'rgba(0,0,0,0.16)');
    c.fillStyle = '#8d6e63'; c.fillRect(x - 6, y - 9, 1.6, 9); c.fillRect(x + 4.4, y - 9, 1.6, 9);
    c.fillStyle = '#ffffff'; c.fillRect(x - 10, y - 25, 20, 17);
    c.fillStyle = FAIR_COLORS[id]; c.fillRect(x - 8.8, y - 23.8, 17.6, 14.6);
    fairSign(c, id, x, y - 16.5);
  }
  fence(c, u0, v1, u1, v1, white, 5);
  fence(c, u1, v0, u1, v1, grey, 5);
}
// the sign of a hall, about 12 px, white
function fairSign(c, id, x, y) {
  const w = '#ffffff';
  if (id === 'towers') { c.fillStyle = w; c.fillRect(x - 2, y - 4, 4, 9.6); c.fillRect(x - 3.4, y - 4.4, 6.8, 2); poly(c, [[x - 1.4, y - 4], [x + 1.4, y - 4], [x, y - 6.8]], w); }
  if (id === 'machines') { cogwheel(c, x, y, 4.6, 0, w); dot(c, x, y, 1.9, FAIR_COLORS.machines); }
  if (id === 'ideas') { c.fillStyle = w; c.beginPath(); c.arc(x, y + 3, 4.6, Math.PI, 0); c.fill(); c.fillRect(x - 4.6, y + 2.6, 9.2, 2.4); strokeLine(c, [[x, y], [x + 5, y - 5]], w, 2.4); }
  if (id === 'guests') { poly(c, [[x, y - 5], [x + 6.4, y + 1], [x - 6.4, y + 1]], w); c.fillRect(x - 4.8, y + 1.6, 9.6, 3.6); }
  if (id === 'gardens') { strokeLine(c, [[x, y + 5], [x, y - 1]], w, 1.8); for (const [a, b] of [[-3, -1], [3, -1], [0, -4]]) dot(c, x + a, y + b, 2.8, w); }
  if (id === 'shores') { poly(c, [[x - 6, y + 2], [x + 6, y + 2], [x + 3.6, y + 5.4], [x - 3.6, y + 5.4]], w); poly(c, [[x, y - 6], [x + 5, y + 0.8], [x, y + 0.8]], w); poly(c, [[x - 1, y - 4], [x - 1, y + 0.8], [x - 4.6, y + 0.8]], w); }
}

// ---------- the fair: the halls ----------
// a wheel with eight teeth, turned by `angle`
function cogwheel(c, x, y, r, angle, color) {
  c.fillStyle = color;
  c.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = angle + k * Math.PI / 4;
    for (const [d, q] of [[-0.24, 1], [-0.16, 1.32], [0.16, 1.32], [0.24, 1]]) c.lineTo(x + Math.cos(a + d) * r * q, y + Math.sin(a + d) * r * q);
  }
  c.closePath(); c.fill();
}
// machines: a long hall of glass and iron with a golden cogwheel over its door
function drawFairMachines(c, still) {
  const iron = '#7a3b16', wall = '#ef7d1a';
  box(c, 0.07, 0.1, 0.93, 1.18, 0, 13, wall);
  windowsRight(c, 0.93, 0.1, 1.18, 1, 13, 5, 1, '#ffe0a3');
  vault(c, 'v', 0.05, 0.08, 0.95, 1.2, 13, 24, '#a9dcec', iron, 5)(1.2, 2.6);
  // the round front: a fan of panes round the wheel, the door under it
  onWallLeft(c, 0.5, 1.2, 14, () => { c.fillStyle = '#3f6f86'; c.beginPath(); c.ellipse(0, 0, 13, 22, 0, Math.PI, 0); c.fill(); for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8; strokeLine(c, [[0, 0], [-Math.cos(a) * 14, -Math.sin(a) * 23]], iron, 0.9); } });
  onLeft(c, 1.201, 0.05, 0.95, 12, 15, '#ffb74d');
  onLeft(c, 1.202, 0.33, 0.67, 0, 11, '#4e342e');
  onLeft(c, 1.203, 0.36, 0.49, 0, 10, '#ffe0a3');
  onLeft(c, 1.203, 0.51, 0.64, 0, 10, '#ffe0a3');
  if (still) drawFairCog(c, 0);
}
function drawFairCog(c, t) {
  onWallLeft(c, 0.5, 1.23, 26, () => {
    cogwheel(c, 1.6, 1.2, 11, t * 0.7, '#7a3b16');
    cogwheel(c, 0, 0, 11, t * 0.7, '#ffd02e');
    dot(c, 0, 0, 6.4, '#e39a00'); dot(c, 0, 0, 4.4, '#fff3c4'); dot(c, 0, 0, 1.8, '#7a3b16');
  });
}
// ideas: a white dome with a telescope that looks at the stars
function drawFairIdeas(c) {
  const u = 0.5, v = 0.65, white = '#f7f8fc', violet = FAIR_COLORS.ideas;
  cylinder(c, u, v, 0.43, 0, 3, '#d9d5e8');
  cylinder(c, u, v, 0.39, 3, 17, white);
  const [x, y] = P(u, v), rx = 0.39 * TILE_HW * Math.SQRT2;
  c.strokeStyle = violet; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 14, rx, rx / 2, 0, 0, Math.PI); c.stroke();
  for (const a of [0.24, 0.4, 0.6, 0.76]) { c.fillStyle = '#5b7c99'; c.fillRect(x + Math.cos(Math.PI * a) * rx - 1.5, y - 10 + Math.sin(Math.PI * a) * rx / 2, 3, 6); }
  onWallLeft(c, 0.5, 1.03, 0, () => { c.fillStyle = violet; c.fillRect(-4, -12, 8, 12); c.fillStyle = '#ffecb3'; c.fillRect(-2.6, -10.5, 5.2, 10.5); });
  dome(c, u, v, 0.37, 17, 24, white);
  // the open slit and the telescope that comes out of it
  c.fillStyle = '#37306b'; c.beginPath(); c.moveTo(x - 4, y - 41); c.quadraticCurveTo(x + 5, y - 36, x + 7, y - 17); c.lineTo(x + 1, y - 15); c.quadraticCurveTo(x - 1, y - 34, x - 9, y - 39.6); c.closePath(); c.fill();
  const tube = (a, b, w, col) => { const at = (q) => [x + 1 + q * 0.62, y - 29 - q * 0.78]; strokeLine(c, [at(a), at(b)], col, w); };
  tube(-2, 13, 8.4, '#4a3aa0'); tube(12, 27, 10.6, violet); tube(12, 14, 12, '#ffc928'); tube(25, 28, 12.6, '#ffc928');
  c.save(); c.translate(x + 1 + 28 * 0.62, y - 29 - 28 * 0.78); c.rotate(0.67); c.fillStyle = '#b3e5fc'; c.beginPath(); c.ellipse(0, 0, 5, 1.8, 0, 0, Math.PI * 2); c.fill(); c.restore();
}
// guests: a round tent, and the flags of many countries
const FAIR_FLAGS = [
  ['#1565c0', '|#ffca28', '-#ffca28'], ['=#212121', '=#d32f2f', '=#ffca28'], ['#ffffff', 'o#d32f2f'], ['=#1e88e5', '=#1e88e5', '=#ffd600', '=#ffd600'],
  ['!#1b9e4b', '!#ffffff', '!#d32f2f'], ['#1b9e4b', 'o#ffd600'], ['!#1e4fa3', '!#ffffff', '!#d32f2f']
];
function fairFlag(c, x, y, tall, n, w = 10) {
  const h = w * 0.66, parts = FAIR_FLAGS[n % FAIR_FLAGS.length], top = y - tall, across = parts.filter((p) => p[0] === '=').length, down = parts.filter((p) => p[0] === '!').length;
  strokeLine(c, [[x, y], [x, top - 1]], '#eceff1', 1.3);
  parts.forEach((p, i) => {
    c.fillStyle = p[0] === '#' ? p : p.slice(1);
    if (p[0] === '#') c.fillRect(x, top, w, h);
    if (p[0] === '=') c.fillRect(x, top + h * i / across, w, h / across + 0.1);
    if (p[0] === '!') c.fillRect(x + w * i / down, top, w / down + 0.1, h);
    if (p[0] === '|') c.fillRect(x + w * 0.28, top, w * 0.18, h);
    if (p[0] === '-') c.fillRect(x, top + h * 0.38, w, h * 0.24);
    if (p[0] === 'o') { c.beginPath(); c.arc(x + w / 2, top + h / 2, h * 0.3, 0, Math.PI * 2); c.fill(); }
  });
}
function drawFairGuests(c) {
  const at = (u, v, tall, n) => fairFlag(c, ...P(u, v), tall, n);
  at(0.08, 0.66, 45, 0); at(0.1, 0.34, 50, 1); at(0.28, 0.14, 51, 2); at(0.6, 0.1, 47, 4);
  // the tent: red and yellow, a scalloped edge
  const u = 0.5, v = 0.68, [x, y] = P(u, v), rx = 0.41 * TILE_HW * Math.SQRT2, ry = rx / 2, n = 10, wall = 17, rise = 27;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1 - i / n), b = Math.PI * (1 - (i + 1) / n), m = (a + b) / 2, t = i > n * 0.6 ? -0.16 : 0, col = i % 2 ? '#ffd23f' : '#e53935';
    const p = (q, z, k = 1) => [x + Math.cos(q) * rx * k, y + Math.sin(q) * ry * k - z];
    poly(c, [p(a, 0), p(b, 0), p(b, wall), p(a, wall)], shade(i % 2 ? '#e53935' : '#fff3d6', t - 0.06));
    poly(c, [p(a, wall, 1.1), p(m, wall - 5, 1.12), p(b, wall, 1.1), [x + Math.cos(b) * 3, y - wall - rise], [x + Math.cos(a) * 3, y - wall - rise]], t ? shade(col, t) : col);
  }
  poly(c, [[x - 5.6, y + ry - 0.6], [x + 1.8, y + ry], [x + 0.6, y + ry - 13], [x - 3, y + ry - 13]], '#5d2a1a');
  dot(c, x, y - wall - rise, 3, '#ffd23f');
}
// towers: a slim glass tower with a lift on its front
const FAIR_LIFT = { low: 13, high: 66 };
function drawFairTowers(c, still) {
  const u = 0.5, v = 0.68, r = 0.24, [x, y] = P(u, v), rx = r * TILE_HW * Math.SQRT2;
  box(c, 0.1, 0.24, 0.9, 1.18, 0, 9, '#eef4f7');
  onLeft(c, 1.181, 0.16, 0.84, 1.5, 7, '#29a3dc');
  onRight(c, 0.901, 0.32, 1.1, 1.5, 7, '#1f7fae');
  onLeft(c, 1.182, 0.42, 0.58, 0, 7, '#263238');
  cylinder(c, u, v, r, 9, 82, '#4fc0f0');
  for (let z = 20; z < 82; z += 10) { c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.7; c.beginPath(); c.ellipse(x, y - z, rx, rx / 2, 0, 0, Math.PI); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - rx * 0.86, y - 82, 2.4, 76);
  // the shaft of the lift, then the round roof one looks out from
  c.fillStyle = '#eceff1'; c.fillRect(x - 5, y + rx / 2 - 82, 10, 73);
  c.fillStyle = '#90a4ae'; c.fillRect(x - 3.6, y + rx / 2 - 82, 7.2, 73);
  if (still) drawFairLift(c, 0);
  cylinder(c, u, v, 0.36, 82, 85, '#ffffff');
  cylinder(c, u, v, 0.32, 85, 92, '#ffc928');
  cylinder(c, u, v, 0.37, 92, 95, '#ffffff');
  cone(c, u, v, 0.2, 95, 13, '#29a3dc');
  dot(c, x, y - 109, 2.6, '#ffc928');
}
// the red cabin goes up, waits, and comes down again; at rest it is at two thirds
function drawFairLift(c, t) {
  const [x, y0] = P(0.5, 0.68), y = y0 + 0.24 * TILE_HW * Math.SQRT2 / 2, k = clamp(0.5 + 0.75 * Math.sin(t * 0.55 + 0.23), 0, 1), z = lerp(FAIR_LIFT.low, FAIR_LIFT.high, k);
  c.fillStyle = '#b71c1c'; c.fillRect(x - 5.4, y - z - 11.5, 10.8, 11.5);
  c.fillStyle = '#ff4a3d'; c.fillRect(x - 5.4, y - z - 11.5, 8, 11.5);
  c.fillStyle = '#fff3c4'; c.fillRect(x - 3.9, y - z - 9.5, 7.8, 5);
  dot(c, x - 1.4, y - z - 6.2, 1.5, '#8d5524'); dot(c, x + 1.8, y - z - 5.8, 1.3, '#5d4037');
}
// shores: a hall like a ship in its own little sea, with a blue sail
function drawFairShores(c, still) {
  flat(c, 0.06, 0.08, 0.94, 1.2, 0.4, '#8fd6f5');
  flat(c, 0.1, 0.12, 0.9, 1.16, 0.6, '#3aa5e6');
  for (const [a, b] of [[0.14, 0.95], [0.62, 1.1], [0.12, 0.5], [0.76, 0.96]]) strokeLine(c, [P(a, b, 0.8), P(a + 0.12, b, 0.8)], '#ffffff', 1.2);
  // the hull: narrow at the water, wide at the deck, its bow to the front; the rows are [u, v] of the water line and of the deck
  const low = [[0.28, 0.24], [0.72, 0.24], [0.72, 0.76], [0.5, 1.04], [0.28, 0.76]], high = [[0.18, 0.14], [0.82, 0.14], [0.82, 0.74], [0.5, 1.2], [0.18, 0.74]], hz = [17, 17, 15, 20, 15];
  const at = (i, k) => P(lerp(low[i][0], high[i][0], k), lerp(low[i][1], high[i][1], k), 0.6 + (hz[i] - 0.6) * k);
  const side = (i, j, col, red, line) => {
    poly(c, [at(i, 0), at(j, 0), at(j, 1), at(i, 1)], col);
    poly(c, [at(i, 0), at(j, 0), at(j, 0.3), at(i, 0.3)], red);
    poly(c, [at(i, 0.86), at(j, 0.86), at(j, 1), at(i, 1)], line);
  };
  side(3, 4, '#ffffff', '#e53935', '#1c5fc4');
  side(1, 2, '#d5dde2', '#b3261e', '#164a99');
  side(2, 3, '#e6ecef', '#c62d28', '#1956b0');
  poly(c, high.map(([u, v], i) => P(u, v, hz[i])), '#d9a566');
  for (let i = 0; i < 3; i++) { const [x, y] = P(0.79, 0.3 + i * 0.17, 9.6); dot(c, x, y, 2, '#1c5fc4'); dot(c, x - 0.3, y - 0.3, 1.1, '#b3e5fc'); }
  // the hall on its deck: a band of glass under a white roof
  box(c, 0.28, 0.2, 0.72, 0.74, 15, 26, '#ffffff', '#f4f8fa');
  onLeft(c, 0.741, 0.32, 0.68, 18, 23.5, '#4fc3f7');
  onRight(c, 0.721, 0.24, 0.7, 18, 23.5, '#2f8fc0');
  const [x, y] = P(0.5, 0.52, 26);
  strokeLine(c, [[x, y], [x, y - 53]], '#8d6239', 2.6);
  if (still) drawFairSail(c, 0);
}
function drawFairSail(c, t) {
  const [x, y] = P(0.5, 0.52, 26), w = Math.sin(t * 1.3) * 1.8, [bx, by] = P(0.5, 1.04, 21);
  // the small white sail to the bow, the large blue one behind the mast
  c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(x - 1.5, y - 42); c.quadraticCurveTo(x - 7 - w, y - 16, bx, by - 2); c.quadraticCurveTo(x - 9, y + 1 + w * 0.5, x - 2, y - 5); c.closePath(); c.fill();
  c.fillStyle = '#1c5fc4';
  c.beginPath(); c.moveTo(x + 1.4, y - 52); c.quadraticCurveTo(x + 21 + w, y - 34, x + 18 + w * 0.6, y - 9); c.quadraticCurveTo(x + 9, y - 2 + w * 0.4, x + 1.4, y - 5); c.closePath(); c.fill();
  c.fillStyle = '#3d8bf0';
  c.beginPath(); c.moveTo(x + 1.4, y - 52); c.quadraticCurveTo(x + 12 + w, y - 32, x + 9 + w * 0.5, y - 5); c.lineTo(x + 1.4, y - 5); c.closePath(); c.fill();
  poly(c, [[x, y - 54], [x - 10, y - 51 + w * 0.4], [x, y - 47.6]], '#e53935');
}
// gardens: a glasshouse that has grown too small for its palms
function drawFairGardens(c) {
  const glass = '#9fe3b4', line = '#ffffff';
  box(c, 0.08, 0.12, 0.92, 1.18, 0, 4, '#c98a5e');
  box(c, 0.1, 0.14, 0.9, 1.16, 4, 19, glass);
  // what grows behind the panes
  onWallLeft(c, 0.1, 1.16, 4, () => { for (const [x, r, col] of [[4.5, 4.2, '#2e8b45'], [10, 5.4, '#3fa556'], [20, 5, '#2e8b45'], [23, 3, '#3fa556']]) { c.fillStyle = col; c.beginPath(); c.arc(x, 0, r, Math.PI, 0); c.fill(); } dot(c, 5, -5.5, 1.6, '#ff5c8d'); dot(c, 20.5, -6, 1.6, '#ffd23f'); });
  onWallRight(c, 0.9, 1.16, 4, () => { for (const [x, r] of [[5, 5], [13, 6.4], [22, 5], [28, 6]]) { c.fillStyle = '#26783a'; c.beginPath(); c.arc(x, 0, r, Math.PI, 0); c.fill(); } dot(c, 13, -7, 1.7, '#ff8a3d'); });
  for (let i = 0; i <= 4; i++) { const u = 0.1 + i * 0.2; if (i !== 2) strokeLine(c, [P(u, 1.16, 4), P(u, 1.16, 19)], line, 1.2); }
  for (let i = 0; i <= 5; i++) { const v = 0.14 + i * 0.204; strokeLine(c, [P(0.9, v, 4), P(0.9, v, 19)], '#d5eedd', 1.2); }
  onLeft(c, 1.165, 0.4, 0.6, 0, 13, '#2e7d32');
  onLeft(c, 1.166, 0.43, 0.57, 0, 11.5, '#d6f7e0');
  hipRoof(c, 0.07, 0.11, 0.93, 1.19, 19, 15, '#7fd49b');
  const d = 0.43, top = (u, v) => P(u, v, 34);
  for (const [a, b] of [[P(0.07, 1.19, 19), top(0.5, 1.19 - d)], [P(0.93, 1.19, 19), top(0.5, 1.19 - d)], [P(0.93, 0.11, 19), top(0.5, 0.11 + d)], [top(0.5, 1.19 - d), top(0.5, 0.11 + d)], [P(0.5, 1.19, 19), top(0.5, 1.19 - d)], [P(0.93, 0.65, 19), top(0.5, 0.65)]]) strokeLine(c, [a, b], line, 1.3);
  strokeLine(c, [P(0.07, 1.19, 19), P(0.93, 1.19, 19), P(0.93, 0.11, 19)], line, 1.8);
  // the palms: through the roof
  const [x, y] = P(0.5, 0.65, 31);
  palm(c, x + 6, y - 2, 15, 11, 4);
  palm(c, x - 3, y + 2, 21, 13, -2);
  ovalDot(c, x - 3, y + 2, 4, 1.8, '#2e8b45'); ovalDot(c, x + 6, y - 2, 3.4, 1.6, '#2e8b45');
}
// one place of the fair on its 1 x 2 tiles, its corner at (0, 0): the hall when it is open, else the lawn with its board.
// still = false leaves out what moves (FAIR_MOVES)
function drawFairPlace(c, id, open, still = true) {
  if (!open) return drawFairLawn(c, id);
  if (id === 'machines') drawFairMachines(c, still);
  if (id === 'ideas') drawFairIdeas(c);
  if (id === 'guests') drawFairGuests(c);
  if (id === 'towers') drawFairTowers(c, still);
  if (id === 'shores') drawFairShores(c, still);
  if (id === 'gardens') drawFairGardens(c);
}
const FAIR_MOVES = { machines: drawFairCog, towers: drawFairLift, shores: drawFairSail };
// the whole fair in one picture, with the open halls of the list: for an icon, a ghost, a card
function drawWorldFair(c, halls = FAIR_PLACES) {
  drawFairGrounds(c);
  FAIR_PLACES.forEach((id, k) => { c.save(); c.translate(...P(k, 0)); drawFairPlace(c, id, halls.includes(id)); c.restore(); });
}

// ---------- the Old Town Square ----------
function marketStall(c, u, v, color, goods) {
  box(c, u, v, u + 0.27, v + 0.14, 0, 6, '#a9713f', '#d9a566');
  goods.forEach((g, i) => { const [x, y] = P(u + 0.05 + i * 0.085, v + 0.09, 7); dot(c, x, y, 1.9, g); });
  for (const a of [u, u + 0.27]) strokeLine(c, [P(a, v + 0.15), P(a, v + 0.15, 15)], '#6d4c41', 1.2);
  const n = 5, d = 0.31 / n, at = u - 0.02;
  poly(c, [P(at + 0.31, v - 0.03, 20), P(at + 0.31, v + 0.18, 14.5), P(at + 0.31, v - 0.03, 14.5)], shade(color, -0.3));
  for (let i = 0; i < n; i++) poly(c, [P(at + i * d, v - 0.03, 20), P(at + (i + 1) * d, v - 0.03, 20), P(at + (i + 1) * d, v + 0.18, 14.5), P(at + (i + 0.5) * d, v + 0.18, 11.6), P(at + i * d, v + 0.18, 14.5)], i % 2 ? '#ffffff' : color);
}
function drawOldTown(c) {
  lot(c, 1, 1, '#b9a88e');
  // cobbles
  const r = seededRandom(5), stones = [[], []];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) stones[r() < 0.5 ? 0 : 1].push(P(0.1 + i * 0.1 + (j % 2) * 0.03, 0.1 + j * 0.1));
  ovals(c, stones[0], 2.4, 1.2, '#cdbda3'); ovals(c, stones[1], 2.4, 1.2, '#a5937a');
  // the clock tower: old yellow walls, a wooden gallery, a tall green roof
  const wall = '#f0c674', u0 = 0.14, u1 = 0.46;
  box(c, u0 - 0.03, u0 - 0.03, u1 + 0.03, u1 + 0.03, 0, 5, '#a08a70');
  box(c, u0, u0, u1, u1, 5, 58, wall);
  onLeft(c, u1 + 0.001, 0.24, 0.36, 5, 17, '#6d4c41');
  onLeft(c, u1 + 0.001, 0.25, 0.35, 23, 32, GLASS); onRight(c, u1 + 0.001, 0.25, 0.35, 23, 32, '#48647d');
  clockFaces(c, 0.3, 0.3, 0.16, 0.16, 47, 5.2);
  box(c, u0 - 0.04, u0 - 0.04, u1 + 0.04, u1 + 0.04, 57, 61, '#8d5a3a');
  pyramid(c, u0 - 0.05, u0 - 0.05, u1 + 0.05, u1 + 0.05, 61, 27, '#2f9c86');
  const [tx, ty] = P(0.3, 0.3, 88);
  strokeLine(c, [[tx, ty + 1], [tx, ty - 7]], '#ffc928', 1.4); poly(c, [[tx, ty - 7], [tx + 7, ty - 5], [tx, ty - 3]], '#ffc928');
  marketStall(c, 0.65, 0.2, '#1e88e5', ['#ffd23f', '#ff8a3d', '#ffd23f']);
  marketStall(c, 0.14, 0.68, '#e53935', ['#e53935', '#7cc04a', '#e53935']);
  // the well under its small roof
  const wu = 0.7, wv = 0.72, [x, y] = P(wu, wv);
  cylinder(c, wu, wv, 0.13, 0, 8, '#c3c7c9');
  groundEllipse(c, wu, wv, 0.095, 0.095, 8.3, '#2b6ea0');
  strokeLine(c, [[x - 6, y - 7], [x - 6, y - 21]], '#6d4c41', 1.7); strokeLine(c, [[x + 6, y - 7], [x + 6, y - 21]], '#6d4c41', 1.7);
  strokeLine(c, [[x, y - 20], [x, y - 13]], '#5d4037', 0.8); c.fillStyle = '#8d6e63'; c.fillRect(x - 2, y - 13, 4, 4);
  poly(c, [[x - 10, y - 19], [x + 4, y - 19], [x, y - 28]], '#c0503a'); poly(c, [[x + 4, y - 19], [x + 10, y - 21], [x, y - 28]], '#94382a');
}

// ---------- the Central Station ----------
// state: 'live' (people move in: a green train with their things on its roof), 'day' (they come for the day: a blue train,
// people with briefcases on the platform); withTrain = false leaves the train out (drawStationTrain draws it live)
const STATION = { u0: 0.3, u1: 3.72, v0: 1.52, v1: 1.82 };       // the rails between the two tunnels, and the train on them
const LUGGAGE = ['#e53935', '#ffc928', '#1e88e5', '#8e44ad', '#ff8a3d', '#26a69a'];
function tunnel(c, u0, u1) {
  box(c, u0, 1.42, u1, 1.92, 0, 25, '#a39b8d', '#7cc04a');
  onLeft(c, 1.921, u0, u1, 21, 25, '#c9c1b2');
  for (const [z, d] of [[7, 0.4], [15, 0.7]]) { onLeft(c, 1.921, u0, u1, z, z + 0.9, '#857d70'); onLeft(c, 1.921, u0 + (u1 - u0) * d, u0 + (u1 - u0) * d + 0.02, z - 7, z, '#857d70'); }
}
function drawStation(c, state = 'live', withTrain = true) {
  const brick = '#c4553d', light = '#f3dfc0', dark = '#94382a';
  lot(c, 4, 2, '#c9c2b4');
  // the ballast and the rails, which come out of one tunnel and go into the other
  flat(c, 0.05, 1.42, 3.95, 1.94, 0.2, '#8f877b');
  polys(c, times(24, (i) => { const u = 0.32 + i * 0.145; return [P(u, 1.5), P(u + 0.06, 1.5), P(u + 0.06, 1.86), P(u, 1.86)]; }), '#6b4a33');
  for (const v of [1.56, 1.78]) strokeLine(c, [P(0.3, v, 1), P(3.75, v, 1)], '#dfe5e8', 1.4);
  // the hall
  box(c, 0.1, 0.12, 3.9, 0.9, 0, 27, brick);
  onLeft(c, 0.901, 0.1, 3.9, 0, 4, dark); onRight(c, 3.901, 0.12, 0.9, 0, 4, '#6d281e');
  onLeft(c, 0.902, 0.1, 3.9, 24, 27, light); onRight(c, 3.902, 0.12, 0.9, 24, 27, '#c9b594');
  const arch = (on, u, v, w, h, fill) => on(c, u, v, 6, () => { c.fillStyle = light; c.beginPath(); c.rect(-w / 2 - 1.2, -h, w + 2.4, h); c.arc(0, -h, w / 2 + 1.2, Math.PI, 0); c.fill(); c.fillStyle = fill; c.beginPath(); c.rect(-w / 2, -h, w, h); c.arc(0, -h, w / 2, Math.PI, 0); c.fill(); });
  for (const u of [0.35, 0.78, 1.21, 2.79, 3.22, 3.65]) arch(onWallLeft, u, 0.903, 7.4, 9, '#ffe6a6');
  for (const v of [0.68, 0.34]) arch(onWallRight, 3.903, v, 6, 9, '#d9bf80');
  // the glass roof, and in its middle the front with the clock
  vault(c, 'u', 0.14, 0.12, 0.88, 3.88, 27, 19, '#8fd3ee', '#ffffff', 10)(3.88, 2.2);
  strokeLine(c, [P(0.12, 0.88, 27), P(3.88, 0.88, 27)], '#ffffff', 1.6);
  box(c, 1.52, 0.3, 2.48, 0.97, 0, 45, brick);
  onLeft(c, 0.971, 1.52, 2.48, 0, 4, dark);
  for (const u of [1.52, 2.4]) onLeft(c, 0.972, u, u + 0.08, 4, 45, light);
  onLeft(c, 0.972, 1.52, 2.48, 42, 45, light); onRight(c, 2.482, 0.3, 0.97, 42, 45, '#c9b594');
  gableV(c, 1.46, 0.28, 2.54, 0.99, 45, 17, '#7a8b94', brick);
  strokeLine(c, [P(1.46, 0.99, 45), P(2, 0.99, 62), P(2.54, 0.99, 45)], light, 2.4);
  arch(onWallLeft, 2, 0.973, 13, 10, '#5d4037');
  onLeft(c, 0.975, 1.985, 2.015, 5, 22, light);
  onWallLeft(c, 2, 1.0, 41, () => {
    dot(c, 0, 0, 10.6, '#ffc928'); dot(c, 0, 0, 8.8, '#ffffff');
    for (let k = 0; k < 12; k += 3) dot(c, Math.cos(k * Math.PI / 6) * 6.8, Math.sin(k * Math.PI / 6) * 6.8, 0.9, '#37474f');
    strokeLine(c, [[0, -6.4], [0, 0], [4.4, 2.4]], '#263238', 1.6);
  });
  // the platform and who stands on it
  box(c, 0.1, 0.97, 3.9, 1.4, 0, 4, '#b7ada0', '#e2d8c6');
  flat(c, 0.1, 1.33, 3.9, 1.37, 4.2, '#ffd23f');
  const on = (u, v = 1.13) => P(u, v, 4.2);
  if (state === 'day') {
    ['#263a5e', '#37474f', '#5d2a4a', '#263a5e', '#455a64', '#263a5e', '#37474f', '#5d2a4a'].forEach((coat, i) => fairPerson(c, ...on(0.5 + i * 0.4 + (i % 3) * 0.05, 1.1 + (i % 2) * 0.06), coat, 'case', '', i % 3 === 1 ? '' : '#263238'));
  } else if (state === 'live') {
    [['#e91e63', 0], ['#fb8c00', 2], ['#43a047', 1], ['#8e44ad', 4], ['#00acc1', 3]].forEach(([coat, b], i) => fairPerson(c, ...on([1.62, 2.52, 2.9, 3.3, 3.68][i], 1.1 + (i % 2) * 0.05), coat, 'bag', LUGGAGE[b]));
  }
  tunnel(c, 0.05, STATION.u0);
  if (withTrain && (state === 'live' || state === 'day')) drawStationTrain(c, state, 0);
  else tunnel(c, STATION.u1, 3.95);
}
// The train of the station: it stands, leaves through the right tunnel, and comes back out of the left one, once in 26 s.
// It draws the right tunnel again, which stands before it.
function trainWay(t) {
  const s = t % 26;
  if (s < 15) return 0;
  if (s < 19) return 3.7 * Math.pow((s - 15) / 4, 2);
  if (s < 22) return -3.7;
  return -3.7 * Math.pow((26 - s) / 4, 2);
}
function drawStationTrain(c, state, t) {
  const { u1 } = STATION, way = trainWay(t);
  if (way <= -3.7) return;
  c.save();
  trainClip(c, way);
  drawTrain(c, state, way, t);
  c.restore();
  tunnel(c, u1, 3.95);
}
// what of the train is seen when it is `way` tiles from its place
function trainClip(c, way) {
  const { u0, u1, v0, v1 } = STATION;
  // Only what is between the tunnels is seen. On its way out the right tunnel, drawn again, hides the rest up to its end; on its
  // way in the train is cut by the mouth of the left one (a slanted clip costs 2 ms, so only then)
  c.beginPath();
  if (way > 0) c.rect(-200, -200, 200 + P(3.95, 1.92)[0], 400);
  if (way < 0) { [P(u0, v1 + 0.04), P(u1, v1 + 0.04), P(u1, v0), P(u1, v0, 60), P(u0, v0, 60), P(u0, v1 + 0.04, 25)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); }
  if (way) c.clip();
}
// the train itself, `way` tiles from its place at the platform (t: the smoke of its engine)
function drawTrain(c, state, way, t) {
  const { u0, u1, v0, v1 } = STATION, live = state !== 'day', coat = live ? '#2e9e4a' : '#1e6fd0', band = live ? '#ffe082' : '#ffffff';
  const wheels = (a, list) => { for (const d of list) { const [x, y] = P(a + d, v1, 3); dot(c, x, y, 2.7, '#263238'); dot(c, x, y, 1.1, '#b0bec5'); } };
  const panes = (a, n) => polys(c, times(n, (i) => { const u = a + 0.05 + i * 0.195; return [P(u, v1, 8), P(u + 0.135, v1, 8), P(u + 0.135, v1, 13.4), P(u, v1, 13.4)]; }), '#fff3c4');
  const wagon = (a, n) => {
    const b = a + 0.84;
    if (a > u1 + 0.3 || b < u0) return;
    box(c, a, v0, b, v1, 3, 16, coat);
    onLeft(c, v1 + 0.001, a, b, 3, 6, shade(coat, -0.35));
    panes(a, 4);
    if (!live) for (let i = 0; i < 4; i++) { const [x, y] = P(a + 0.118 + i * 0.195, v1, 9.6); dot(c, x, y, 1.7, i % 2 ? '#8d5524' : '#5d4037'); }
    onLeft(c, v1 + 0.003, a, b, 14.6, 16, band);
    flat(c, a - 0.02, v0 - 0.02, b + 0.02, v1 + 0.02, 16.4, live ? '#f2e6c9' : '#dfe7ec');
    wheels(a, [0.13, 0.28, 0.56, 0.71]);
    if (!live) return;
    // suitcases on the roof, one on another, held by a prayer; and somebody's potted plant
    const cases = n ? [[0.05, 0.22, 7, 0], [0.31, 0.16, 11, 1], [0.5, 0.2, 6, 2], [0.72, 0.1, 8, 3]] : [[0.04, 0.18, 9, 4], [0.26, 0.24, 7, 2], [0.54, 0.14, 12, 0], [0.7, 0.12, 7, 5]];
    for (const [d, w, h, k] of cases) {
      box(c, a + d, v0 + 0.06, a + d + w, v1 - 0.04, 16.6, 16.6 + h, LUGGAGE[k]);
      onLeft(c, v1 - 0.039, a + d + w * 0.42, a + d + w * 0.58, 16.6, 16.6 + h, 'rgba(255,255,255,0.8)');
    }
    box(c, a + 0.33, v0 + 0.08, a + 0.47, v1 - 0.08, n ? 27.6 : 23.6, n ? 32.6 : 28.6, LUGGAGE[n ? 4 : 3]);
    if (n) { const [x, y] = P(a + 0.62, v1 - 0.12, 23); c.fillStyle = '#b5651d'; c.fillRect(x - 2, y - 4, 4, 4); for (const [p, q] of [[-3, -8], [3, -8], [0, -11]]) dot(c, x + p, y + q, 2.6, '#7bd65a'); }
  };
  const at = u0 + 0.05 + way;
  wagon(at, 0);
  wagon(at + 0.9, 1);
  const e = at + 1.8;
  if (live) {
    // a small steam engine with a tall chimney
    box(c, e, v0, e + 0.36, v1, 3, 21, '#c62828'); onLeft(c, v1 + 0.001, e + 0.08, e + 0.28, 12, 18.5, '#fff3c4');
    flat(c, e - 0.03, v0 - 0.03, e + 0.4, v1 + 0.03, 21.4, '#37474f');
    box(c, e + 0.36, v0 + 0.03, e + 1.04, v1 - 0.03, 3, 7, '#c62828');
    box(c, e + 0.36, v0 + 0.05, e + 1.0, v1 - 0.05, 7, 15, '#37474f', '#5b6f7a');
    for (const d of [0.52, 0.72]) onLeft(c, v1 - 0.049, e + d, e + d + 0.03, 7, 15, '#ffc928');
    cylinder(c, e + 0.62, 1.67, 0.05, 15, 19, '#ffc928');
    cylinder(c, e + 0.88, 1.67, 0.05, 15, 24, '#37474f'); cylinder(c, e + 0.88, 1.67, 0.075, 24, 27, '#c62828');
    const [x, y] = P(e + 1.0, 1.67, 11); dot(c, x + 0.6, y, 2.6, '#fff59d');
    wheels(e, [0.18, 0.5, 0.72, 0.92]);
    const [sx, sy] = P(e + 0.88, 1.67, 28);
    for (let k = 0; k < 3; k++) { const ph = (t * 0.4 + 0.2 + k / 3) % 1; c.globalAlpha = 0.85 * Math.min(1, (1 - ph) * 1.6); dot(c, sx - 3 * ph - way * 0.5, sy - 2 - ph * 17, 2.4 + ph * 4, '#ffffff'); c.globalAlpha = 1; }
  } else {
    // a quick train with a round nose
    box(c, e, v0, e + 0.74, v1, 3, 16, coat);
    onLeft(c, v1 + 0.001, e, e + 0.8, 3, 6, shade(coat, -0.35));
    panes(e + 0.04, 3);
    flat(c, e - 0.02, v0 - 0.02, e + 0.76, v1 + 0.02, 16.4, '#dfe7ec');
    poly(c, [P(e + 0.74, v1, 3), P(e + 1.06, v1 - 0.04, 3), P(e + 1.02, v1 - 0.04, 9), P(e + 0.76, v1, 16)], '#ffc928');
    poly(c, [P(e + 1.06, v1 - 0.04, 3), P(e + 1.06, v0 + 0.04, 3), P(e + 1.02, v0 + 0.04, 9), P(e + 1.02, v1 - 0.04, 9)], '#d39b00');
    poly(c, [P(e + 0.76, v1, 16), P(e + 1.02, v1 - 0.04, 9), P(e + 1.02, v0 + 0.04, 9), P(e + 0.76, v0, 16)], '#37566e');
    onLeft(c, v1 + 0.003, e, e + 0.74, 14.6, 16, band);
    wheels(e, [0.18, 0.36, 0.72, 0.88]);
  }
}

// ---------- the two festivals ----------
// The looks 'show' (the Inventors' Show, beside a University) and 'games' (the Games, round an Arena), called as FestivalLook of
// render/festival.js calls its own: b, d the place and its data, t the city's time, far: the map is zoomed out, z: the height
// of the place, m: how much larger the sky is drawn. Everything stays in the boxes of FestivalLook.boxOf.
const FairFestival = (() => {
  const REACH = 0.22, COLORS = ['#ff5252', '#ffd740', '#40c4ff', '#69f0ae', '#ff80ab', '#b388ff'];
  // a spark between two points: a line that jumps to another way twelve times a second
  function spark(c, x0, y0, x1, y1, seed, w) {
    const r = seededRandom(seed), pts = [[x0, y0]];
    for (let k = 1; k < 5; k++) pts.push([x0 + (x1 - x0) * k / 5 + (r() - 0.5) * 9, y0 + (y1 - y0) * k / 5 + (r() - 0.5) * 9]);
    pts.push([x1, y1]);
    strokeLine(c, pts, 'rgba(120,90,255,0.75)', w * 2.6); strokeLine(c, pts, '#f3f0ff', w);
  }
  function coil(c, x, y, t, k) {
    ovalDot(c, x, y, 9 * k, 4 * k, 'rgba(0,0,0,0.22)');
    c.fillStyle = '#5d4037'; c.fillRect(x - 6 * k, y - 5 * k, 12 * k, 5 * k);
    for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#ffb74d' : '#d9772b'; c.fillRect(x - 3 * k, y - (7.6 + i * 2.6) * k, 6 * k, 2.7 * k); }
    ovalDot(c, x, y - 26 * k, 8 * k, 3.6 * k, '#90a4ae'); ovalDot(c, x, y - 27.2 * k, 7 * k, 2.6 * k, '#eceff1');
    const n = Math.floor(t * 12);
    for (let j = 0; j < 3; j++) { const a = ((n * 7 + j * 11) % 17) / 17 * Math.PI, s = 13 + (n * 5 + j * 3) % 5; spark(c, x + Math.cos(a) * 6 * k, y - 27 * k, x + Math.cos(a) * s * k, y - (28 + Math.sin(a) * 8) * k, n * 3 + j, 1.1 * k); }
  }
  function visitor(c, x, y, color, hop) { fairPerson(c, x, y - hop, color, '', '', ''); }
  function show(c, b, d, t, far) {
    const v = b.y + d.h + REACH, u = b.x + d.w + REACH, at = (a) => P(b.x + a, v), side = (a) => P(u, b.y + a);
    // the tent, the coil, tables with things that turn, people who look; the same again, less, round the corner
    if (!far) {
      for (const [a, k] of [[0.18, 0], [0.88, 1], [1.2, 2], [1.52, 3]]) { const [x, y] = at(a); visitor(c, x, y + 1.5, COLORS[(k * 2 + 1) % 6], Math.abs(Math.sin(t * 4 + k * 1.8)) * 2.4); }
      for (const [a, k] of [[1.72, 4], [1.0, 5], [0.24, 6]]) { const [x, y] = side(a); visitor(c, x, y + 1.5, COLORS[(k * 2) % 6], Math.abs(Math.sin(t * 4 + k * 1.8)) * 2.4); }
    }
    const [x, y] = at(0.52);
    for (let i = 0; i < 6; i++) {
      const w = 4.4, a = x - 13.2 + i * w, col = i % 2 ? '#ffffff' : '#7e57c2';
      poly(c, [[a, y], [a + w, y], [a + w, y - 12], [a, y - 12]], shade(col, i > 3 ? -0.2 : -0.06));
      poly(c, [[x - 16 + i * 5.33, y - 11], [x - 16 + (i + 1) * 5.33, y - 11], [x + (i - 2) * 0.7, y - 25], [x + (i - 3) * 0.7, y - 25]], i > 3 ? shade(col, -0.15) : col);
    }
    poly(c, [[x - 4, y + 0.4], [x + 4, y + 0.4], [x, y - 11]], '#37306b');
    const [cx, cy] = at(d.w + 0.04);
    coil(c, cx, cy, t, 1.3);
    for (const [a, k] of [[1.36, 0], [0.62, 1]]) {
      const [tx, ty] = side(a);
      c.fillStyle = '#8d6e63'; c.fillRect(tx - 7, ty - 6, 14, 6); c.fillStyle = '#d7b899'; c.fillRect(tx - 8, ty - 7.4, 16, 2);
      cogwheel(c, tx - 2.4, ty - 13, 4.4, t * (k ? -1.4 : 1.4), '#ffc928'); dot(c, tx - 2.4, ty - 13, 1.6, '#8a5a00');
      cogwheel(c, tx + 5, ty - 10, 2.6, t * (k ? 2.3 : -2.3) + 0.3, '#ff7043');
    }
  }
  function bulb(c, x, y, s, lit) {
    if (lit) dot(c, x, y, 9 * s, 'rgba(255,241,118,0.35)');
    dot(c, x, y, 5 * s, lit ? '#ffee58' : '#e3f2fd');
    c.fillStyle = '#78909c'; c.fillRect(x - 2.2 * s, y + 4.2 * s, 4.4 * s, 3.4 * s);
    strokeLine(c, [[x - 2 * s, y + 3 * s], [x - 1 * s, y - 1 * s], [x + 1 * s, y - 1 * s], [x + 2 * s, y + 3 * s]], '#f57c00', 0.9 * s);
  }
  function balloon(c, x, y, r) {
    strokeLine(c, [[x - r * 0.5, y + r * 0.8], [x - r * 0.2, y + r * 1.5]], '#6d4c41', 1); strokeLine(c, [[x + r * 0.5, y + r * 0.8], [x + r * 0.2, y + r * 1.5]], '#6d4c41', 1);
    for (const [k, col] of [[1, '#e53935'], [0.68, '#ffd740'], [0.32, '#e53935']]) {
      c.fillStyle = col;
      c.beginPath(); c.moveTo(x - r * 0.3 * k, y + r * 1.12); c.bezierCurveTo(x - r * 1.45 * k, y, x - r * 1.05 * k, y - r, x, y - r); c.bezierCurveTo(x + r * 1.05 * k, y - r, x + r * 1.45 * k, y, x + r * 0.3 * k, y + r * 1.12); c.closePath(); c.fill();
    }
    c.fillStyle = '#a9713f'; c.fillRect(x - r * 0.28, y + r * 1.45, r * 0.56, r * 0.42);
    dot(c, x - r * 0.08, y + r * 1.34, r * 0.13, '#ffd9b3');
  }

  function games(c, b, d, t, far) {
    const cu = b.x + d.w / 2, cv = b.y + d.h / 2, r = d.w / 2;
    // the running track before the arena: three lanes on the near half of a ring
    const lane = (q, from = -0.2, to = 0.7, n = 26) => { const pts = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (from + (to - from) * i / n); pts.push(P(cu + Math.cos(a) * q, cv + Math.sin(a) * q, 1)); } return pts; };
    strokeLine(c, lane(r + 0.03), '#d8573c', 9);
    for (const q of [-0.075, 0.03, 0.135]) strokeLine(c, lane(r + q), '#ffffff', 0.9);
    // lights that run on it, each with a tail, and the runners
    for (let k = 0; k < 5; k++) {
      const p = (t * 0.16 + k / 5) % 1, a = Math.PI * (0.7 - p * 0.9), q = r + (k % 2 ? 0.08 : -0.02), [x, y] = P(cu + Math.cos(a) * q, cv + Math.sin(a) * q, 1);
      for (let j = 6; j >= 0; j--) { const e = Math.min(Math.PI * 0.7, a + j * 0.05); c.globalAlpha = 0.85 - j * 0.11; dot(c, ...P(cu + Math.cos(e) * q, cv + Math.sin(e) * q, 2), far ? 4 - j * 0.3 : 2.8 - j * 0.25, k % 2 ? '#fff176' : '#80ffea'); }
      c.globalAlpha = 1;
      if (!far) visitor(c, x, y - 1, COLORS[(k * 2) % 6], Math.abs(Math.sin(t * 9 + k)) * 2.6);
    }
    // the row of flags along the two near sides
    const U = b.x + d.w + REACH, V = b.y + d.h + REACH, n = d.w * 2;
    for (let i = 0; i <= n; i++) for (const e of [0, 1]) {
      if (e && !i) continue;
      const [x, y] = e ? P(U, V - d.h * i / n) : P(b.x + d.w * i / n + REACH, V), w = Math.sin(t * 4 + i * 1.3 + e) * 1.6, tall = 21;
      strokeLine(c, [[x, y], [x, y - tall]], '#eceff1', 1.4);
      c.fillStyle = COLORS[(i + e * 3) % 6];
      c.beginPath(); c.moveTo(x, y - tall); c.quadraticCurveTo(x + 4, y - tall - 2 + w, x + 9.5, y - tall + 1 + w); c.lineTo(x + 9.5, y - tall + 7 + w); c.quadraticCurveTo(x + 4, y - tall + 4 + w, x, y - tall + 6.4); c.closePath(); c.fill();
    }
  }
  function medal(c, x, y, s, color) {
    poly(c, [[x - 4 * s, y - 11 * s], [x, y - 11 * s], [x + 1.6 * s, y - 3 * s], [x - 1.4 * s, y - 3 * s]], '#e53935'); poly(c, [[x + 4 * s, y - 11 * s], [x, y - 11 * s], [x - 1.6 * s, y - 3 * s], [x + 1.4 * s, y - 3 * s]], '#1e88e5');
    dot(c, x, y, 5 * s, shade(color, -0.25)); dot(c, x, y, 4 * s, color); star(c, x, y, 2.7 * s, '#ffffff');
  }

  function ground(c, b, d, look, t, far) { if (look === 'show') show(c, b, d, t, far); if (look === 'games') games(c, b, d, t, far); }
  function sky(c, b, d, look, t, z, m) {
    const [X, Y] = P(b.x + d.w / 2, b.y + d.h / 2, z);
    c.save();
    c.translate(X, Y); c.scale(m, m);
    if (look === 'show') {
      // the balloon on its rope, over the tent; ideas that go up and light
      const x = -38 + Math.sin(t * 0.5) * 5, y = -46 + Math.sin(t * 0.8) * 4;
      const [tx, ty] = P(b.x + 0.52, b.y + d.h + REACH, 25), ex = (tx - X) / m, ey = (ty - Y) / m;
      strokeLine(c, [[x, y + 34], [(x + ex) / 2 - 1.5, (y + 34 + ey) / 2 + 3], [ex, ey]], 'rgba(255,255,255,0.85)', 1);
      balloon(c, x, y, 19);
      for (let k = 0; k < 5; k++) { const ph = (t * 0.16 + k / 5) % 1; c.globalAlpha = Math.min(1, (1 - ph) * 2.4, ph * 8); bulb(c, 6 + ((k * 23) % 5) * 11 + Math.sin(t * 1.4 + k * 2) * 4, 8 - ph * 88, 1.15, ph > 0.35); }
      c.globalAlpha = 1;
    }
    if (look === 'games') {
      // a ring of light over the arena: the far half first, then the torch, then the near half
      const light = (half) => {
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -6, 74, 30, 0, half ? 0 : Math.PI, half ? Math.PI : Math.PI * 2); c.stroke();
        for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12 + t * 0.9; if ((Math.sin(a) >= 0) !== half) continue; const s = 1.6 + (k % 6) * 0.55; dot(c, Math.cos(a) * 74, -6 + Math.sin(a) * 30, s, COLORS[Math.floor(k / 6) + 1]); }
      };
      light(false);
      poly(c, [[-8, -30], [8, -30], [3, 2], [-3, 2]], '#ffc928'); poly(c, [[1, -30], [8, -30], [3, 2], [0.5, 2]], '#d39b00');
      c.fillStyle = '#ffe082'; c.fillRect(-10, -33, 20, 4);
      for (const [r, col, s] of [[1, '#ff5722', 0], [0.68, '#ffb300', 1], [0.36, '#fff59d', 2]]) {
        const w = Math.sin(t * 7 + s) * 2.4 * r;
        c.fillStyle = col;
        c.beginPath(); c.moveTo(-9 * r, -33); c.bezierCurveTo(-17 * r, -46 * r - 12, -3 * r + w, -50 * r - 14, w * 1.4, -38 * r - 34); c.bezierCurveTo(5 * r + w, -40 * r - 18, 17 * r, -44 * r - 12, 9 * r, -33); c.closePath(); c.fill();
      }
      for (let k = 0; k < 4; k++) { const ph = (t * 0.14 + k / 4) % 1; c.globalAlpha = Math.min(1, (1 - ph) * 2.4, ph * 8); medal(c, [-52, 40, -30, 56][k] + Math.sin(t * 1.2 + k) * 4, 0 - ph * 78, 1.3, ['#ffc928', '#cfd8dc', '#d98a4b', '#ffc928'][k]); }
      c.globalAlpha = 1;
      light(true);
    }
    c.restore();
  }
  return { ground, sky, looks: ['show', 'games'] };
})();

// ---------- by the look's key ----------
// draws one of the looks of FAIR_HEIGHT; false: it is not one of this file (drawBuildingSprite can end with `default: drawFairSprite(c, type)`).
//   worldFair      the grounds alone, 6 x 2        worldFairFull  … with all six halls (an icon, a ghost)
//   fair<Hall>     an open hall, 1 x 2             lawn<Hall>     its place before that
//   station, stationDay   the station with each of its trains, 4 x 2       oldTown   1 x 1
function drawFairSprite(c, look) {
  if (look === 'worldFair') drawFairGrounds(c);
  else if (look === 'worldFairFull') drawWorldFair(c);
  else if (look === 'oldTown') drawOldTown(c);
  else if (look === 'station') drawStation(c, 'live');
  else if (look === 'stationDay') drawStation(c, 'day');
  else {
    const id = FAIR_PLACES.find((k) => look === fairKey(k, true) || look === fairKey(k, false));
    if (!id) return false;
    drawFairPlace(c, id, look === fairKey(id, true));
  }
  return true;
}
// the key of a place's look
function fairKey(id, open) { return (open ? 'fair' : 'lawn') + id[0].toUpperCase() + id.slice(1); }
// how tall each is over its lot's far corner, px (as SPRITE_HEIGHT, which gets them here)
const FAIR_HEIGHT = {
  worldFair: 20, worldFairFull: 94, fairTowers: 94, fairMachines: 30, fairIdeas: 42, fairGuests: 48, fairGardens: 44, fairShores: 66,
  oldTown: 88, station: 40, stationDay: 40
};
for (const id of FAIR_PLACES) FAIR_HEIGHT[fairKey(id, false)] = 8;
Object.assign(SPRITE_HEIGHT, FAIR_HEIGHT);
