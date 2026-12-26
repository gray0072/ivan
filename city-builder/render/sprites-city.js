'use strict';

// City Builder — the drawings of the buildings of plan 2 (spec/plan-2.md § 3.3): the hall, the clinic, the office,
// the harbour, the hotel, the amusement park, the zoo, the TV tower, the beach, a young tree, and the new levels of
// the shop, the park, the factory and the house. One function per building with its level as a parameter: a level is
// the same building grown. They use the shapes of render/sprites.js (loaded before this file), whose
// drawBuildingSprite() leads here by the look's key and whose SPRITE_HEIGHT holds how tall each one is.
// Light comes from the left as there: a front-left wall has the plain colour, a front-right one is darker.
// tools/look-sheet.js shows all of them side by side and finds one that is cut by its image.

// ---------- more shapes ----------
function strokeLine(c, pts, color, width) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function dot(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
// draws on a wall as on paper: x to the right along the wall (32 px a tile), y down; (0, 0) at the point given
function onWallLeft(c, u, v, z, draw) { const [x, y] = P(u, v, z); c.save(); c.transform(1, 0.5, 0, 1, x, y); draw(c); c.restore(); }
function onWallRight(c, u, v, z, draw) { const [x, y] = P(u, v, z); c.save(); c.transform(1, -0.5, 0, 1, x, y); draw(c); c.restore(); }
// a pointed roof on a square
function pyramid(c, u0, v0, u1, v1, z, rise, color) {
  const top = P((u0 + u1) / 2, (v0 + v1) / 2, z + rise);
  poly(c, [P(u0, v0, z), P(u1, v0, z), top], shade(color, 0.15));
  poly(c, [P(u0, v0, z), P(u0, v1, z), top], shade(color, 0.15));
  poly(c, [P(u0, v1, z), P(u1, v1, z), top], color);
  poly(c, [P(u1, v0, z), P(u1, v1, z), top], shade(color, -0.25));
}
// a roof sloping to all four sides, its ridge along the longer one
function hipRoof(c, u0, v0, u1, v1, z, rise, color) {
  const d = Math.min(u1 - u0, v1 - v0) / 2, top = (u, v) => P(u, v, z + rise);
  poly(c, [P(u0, v0, z), P(u1, v0, z), top(u1 - d, v0 + d), top(u0 + d, v0 + d)], shade(color, 0.15));
  poly(c, [P(u0, v0, z), P(u0, v1, z), top(u0 + d, v1 - d), top(u0 + d, v0 + d)], shade(color, 0.15));
  poly(c, [P(u0, v1, z), P(u1, v1, z), top(u1 - d, v1 - d), top(u0 + d, v1 - d)], color);
  poly(c, [P(u1, v0, z), P(u1, v1, z), top(u1 - d, v1 - d), top(u1 - d, v0 + d)], shade(color, -0.22));
}
// a round pointed roof (a turret, a tent): the left half lit
function cone(c, u, v, r, z, rise, color) {
  const [x, y] = P(u, v, z), rx = r * TILE_HW * Math.SQRT2, ry = rx / 2;
  c.fillStyle = color;
  c.beginPath(); c.moveTo(x, y - rise); c.lineTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
  c.fillStyle = shade(color, -0.22);
  c.beginPath(); c.moveTo(x, y - rise); c.lineTo(x + rx * 0.2, y + ry * 0.98); c.ellipse(x, y, rx, ry, 0, Math.PI * 0.44, 0, true); c.closePath(); c.fill();
}
function dome(c, u, v, r, z, rise, color) {
  const [x, y] = P(u, v, z), rx = r * TILE_HW * Math.SQRT2, ry = rx / 2;
  c.fillStyle = shade(color, -0.2);
  c.beginPath(); c.ellipse(x, y, rx, rise, 0, Math.PI, 0); c.ellipse(x, y, rx, ry, 0, 0, Math.PI); c.fill();
  c.fillStyle = color;
  c.beginPath(); c.ellipse(x, y, rx, rise, 0, Math.PI, Math.PI * 1.5); c.ellipse(x, y, rx * 0.35, rise, 0, Math.PI * 1.5, 0); c.ellipse(x, y, rx, ry, 0, Math.PI * 0.38, Math.PI); c.fill();
  c.fillStyle = shade(color, 0.35);
  c.beginPath(); c.ellipse(x - rx * 0.45, y - rise * 0.45, rx * 0.16, rise * 0.28, 0.35, 0, Math.PI * 2); c.fill();
}
function flag(c, u, v, z0, tall, color, wide = 13) {
  const [x, y] = P(u, v, z0);
  c.fillStyle = '#90a4ae'; c.fillRect(x - 0.8, y - tall, 1.6, tall);
  c.fillStyle = color; c.fillRect(x + 0.8, y - tall, wide, wide * 0.62);
}
// a clock on the two front walls of a tower: its middle (u, v), half its width in tiles
function clockFaces(c, u, v, hu, hv, z, r) {
  for (const [on, uu, vv] of [[onWallLeft, u, v + hv], [onWallRight, u + hu, v]]) on(c, uu, vv, z, () => {
    c.fillStyle = on === onWallLeft ? '#ffffff' : '#dfe3e6';
    c.beginPath(); c.ellipse(0, 0, r, r * 1.2, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#37474f'; c.lineWidth = 1; c.stroke();
    strokeLine(c, [[0, -r * 0.8], [0, 0], [r * 0.5, r * 0.28]], '#37474f', 1.1);
  });
}
// a red cross on a wall or, flat, on a roof
function wallCross(c, on, u, v, z, s) {
  on(c, u, v, z, () => { c.fillStyle = on === onWallLeft ? '#e53935' : '#b92b28'; c.fillRect(-s * 0.32, -s * 1.15, s * 0.64, s * 2.3); c.fillRect(-s, -s * 0.38, s * 2, s * 0.76); });
}
// a striped awning over the front-left wall v, from u0 to u1
function awning(c, v, u0, u1, z, drop, out, n, color) {
  const d = (u1 - u0) / n;
  for (let i = 0; i < n; i++) poly(c, [P(u0 + i * d, v, z), P(u0 + (i + 1) * d, v, z), P(u0 + (i + 1) * d, v + out, z - drop), P(u0 + i * d, v + out, z - drop)], i % 2 ? '#ffffff' : color);
}
// a block of glass: thin light floors, a few posts and the sky's reflection on the lit side
function glassBlock(c, u0, v0, u1, v1, z0, z1, glass, line, floors, cols) {
  box(c, u0, v0, u1, v1, z0, z1, glass, '#b8c4cc');
  const dz = (z1 - z0) / floors, dark = shade(line, -0.25), w = u1 - u0, d = v1 - v0;
  poly(c, [P(u0 + w * 0.1, v1, z1), P(u0 + w * 0.42, v1, z1), P(u0 + w * 0.16, v1, z0), P(u0, v1, z0), P(u0, v1, z0 + (z1 - z0) * 0.55)], 'rgba(255,255,255,0.17)');
  for (let i = 1; i <= floors; i++) {
    const z = z0 + dz * i;
    onLeft(c, v1, u0, u1, z - dz * 0.24, z, line);
    onRight(c, u1, v0, v1, z - dz * 0.24, z, dark);
  }
  for (let i = 0; i <= cols; i++) {
    const t = i / cols, a = 0.022;
    onLeft(c, v1, u0 + (w - a) * t, u0 + (w - a) * t + a, z0, z1, line);
    onRight(c, u1, v0 + (d - a) * t, v0 + (d - a) * t + a, z0, z1, dark);
  }
}

// ---------- the hall: a village hall, a town hall with a clock tower, a city hall with a dome ----------
function drawHall(c, level) {
  const cream = '#f6e7c1', red = '#c0392b', stone = '#f1ead9';
  lot(c, 2, 2, level === 3 ? '#d9d2c4' : LAWN);
  if (level < 3) {
    flat(c, 0.1, 1.42, 1.9, 1.9, 0.2, '#d9cdb4');
    flat(c, 0.86, 1.2, 1.14, 1.97, 0.3, '#eadfc8');
  }
  if (level === 1) {
    box(c, 0.25, 0.4, 1.75, 1.25, 0, 22, cream);
    windowsLeft(c, 1.25, 0.25, 0.85, 3, 23, 2, 1, GLASS);
    windowsLeft(c, 1.25, 1.15, 1.75, 3, 23, 2, 1, GLASS);
    windowsRight(c, 1.75, 0.4, 1.25, 3, 23, 3, 1, GLASS);
    onLeft(c, 1.251, 0.9, 1.1, 0, 15, '#6d4c41');
    gableU(c, 0.18, 0.32, 1.82, 1.33, 22, 20, red, cream);
    // the turret on the ridge with its clock
    box(c, 0.83, 0.65, 1.17, 0.99, 32, 58, cream);
    clockFaces(c, 1, 0.82, 0.17, 0.17, 49, 4.6);
    pyramid(c, 0.78, 0.6, 1.22, 1.04, 58, 16, red);
    box(c, 0.84, 1.25, 1.16, 1.36, 0, 3, '#e8e0d0');
    tree(c, 1.72, 1.66, 0.6, 'oak');
  } else if (level === 2) {
    box(c, 0.18, 0.35, 1.82, 1.25, 0, 40, cream);
    windowsLeft(c, 1.25, 0.18, 0.72, 2, 40, 2, 2, GLASS);
    windowsLeft(c, 1.25, 1.28, 1.82, 2, 40, 2, 2, GLASS);
    windowsRight(c, 1.82, 0.35, 1.25, 2, 40, 3, 2, GLASS);
    onLeft(c, 1.252, 0.18, 1.82, 20, 22, '#d8c08a');
    onRight(c, 1.822, 0.35, 1.25, 20, 22, '#b39d6e');
    hipRoof(c, 0.1, 0.27, 1.9, 1.33, 40, 20, red);
    // the clock tower stands in the front, from the ground up
    box(c, 0.76, 1.02, 1.24, 1.42, 0, 84, cream);
    onLeft(c, 1.421, 0.9, 1.1, 3, 20, '#6d4c41');
    onLeft(c, 1.421, 0.92, 1.08, 28, 42, GLASS);
    onRight(c, 1.241, 1.14, 1.3, 46, 56, GLASS);
    onLeft(c, 1.421, 0.76, 1.24, 58, 60, '#d8c08a');
    onRight(c, 1.241, 1.02, 1.42, 58, 60, '#b39d6e');
    clockFaces(c, 1, 1.22, 0.24, 0.2, 71, 5.8);
    pyramid(c, 0.7, 0.96, 1.3, 1.48, 84, 34, red);
    const [tx, ty] = P(1, 1.22, 118);
    dot(c, tx, ty, 2, '#ffc107');
    for (let i = 0; i < 3; i++) box(c, 0.78 - i * 0.03, 1.42 + i * 0.05, 1.22 + i * 0.03, 1.47 + i * 0.05, 0, 4 - i * 1.3, '#efe8da');
    tree(c, 1.72, 1.66, 0.65, 'oak');
    tree(c, 0.6, 1.8, 0.5, 'birch');
  } else {
    // the wings with their red roofs, the stone front with its columns, the drum and the dome over it
    const wing = (u0, u1) => {
      box(c, u0, 0.4, u1, 1.2, 0, 44, stone);
      windowsLeft(c, 1.2, u0, u1, 3, 43, 3, 2, GLASS);
      windowsRight(c, u1, 0.4, 1.2, 3, 43, 4, 2, GLASS);
      hipRoof(c, u0 - 0.05, 0.34, u1 + 0.05, 1.26, 44, 15, red);
    };
    wing(0.1, 0.62);
    box(c, 0.6, 0.45, 1.4, 1.34, 0, 54, stone, '#dcd3c0');
    windowsRight(c, 1.4, 0.5, 1.34, 44, 55, 5, 1, GLASS);
    box(c, 0.57, 0.42, 1.43, 1.37, 54, 57, '#fbf6ea', '#e2d9c6');
    const du = 1, dv = 0.89;
    cylinder(c, du, dv, 0.4, 57, 62, '#e6dcc6');
    cylinder(c, du, dv, 0.34, 62, 80, stone);
    const [dx, dy] = P(du, dv, 0), rx = 0.34 * TILE_HW * Math.SQRT2;
    for (let k = 1; k < 10; k++) {
      const a = Math.PI * k / 10;
      c.fillStyle = k < 5 ? '#8b9aa3' : '#6f8290';
      c.fillRect(dx + Math.cos(a) * rx - 1.1, dy - 77 + Math.sin(a) * rx / 2, 2.2, 11);
    }
    cylinder(c, du, dv, 0.38, 80, 83, '#e6dcc6');
    dome(c, du, dv, 0.35, 84, 25, '#2fa58c');
    cylinder(c, du, dv, 0.07, 107, 115, stone);
    cone(c, du, dv, 0.09, 115, 15, '#ffc107');
    wing(1.4, 1.9);
    // the front: steps, six columns, a gable
    box(c, 0.56, 1.34, 1.44, 1.72, 0, 5, '#e2dacb');
    box(c, 0.62, 1.72, 1.38, 1.8, 0, 2.5, '#e9e2d4');
    onLeft(c, 1.341, 0.6, 1.4, 5, 40, '#b9ab90');
    onLeft(c, 1.342, 0.92, 1.08, 5, 24, '#6d4c41');
    for (let i = 0; i < 6; i++) { const u = 0.61 + i * 0.146; box(c, u, 1.56, u + 0.055, 1.62, 5, 40, '#ffffff'); }
    box(c, 0.56, 1.34, 1.44, 1.66, 40, 45, '#f7f1e3');
    gableV(c, 0.56, 1.34, 1.44, 1.66, 45, 13, '#cbbfa6', '#f7f1e3');
    flat(c, 0.12, 1.4, 0.46, 1.86, 0.4, '#7cc04a');
    flat(c, 1.54, 1.4, 1.88, 1.86, 0.4, '#7cc04a');
    tree(c, 0.28, 1.66, 0.55, 'oak');
    tree(c, 1.7, 1.66, 0.55, 'oak');
  }
  if (level < 3) flag(c, 0.24, 1.68, 0, level === 1 ? 42 : 52, '#e53935');
}

// ---------- the clinic and the hospital ----------
function ambulance(c, u, v) {
  flat(c, u - 0.02, v + 0.02, u + 0.5, v + 0.26, 0.3, 'rgba(0,0,0,0.2)');
  box(c, u, v, u + 0.34, v + 0.2, 2, 13, '#ffffff');
  box(c, u + 0.34, v + 0.01, u + 0.46, v + 0.19, 2, 9, '#ffffff');
  onRight(c, u + 0.461, v + 0.03, v + 0.17, 5, 8.5, GLASS);
  onLeft(c, v + 0.201, u, u + 0.46, 5, 7.4, '#e53935');
  for (const w of [0.09, 0.36]) { const [x, y] = P(u + w, v + 0.2, 2); dot(c, x, y, 1.9, '#263238'); }
  box(c, u + 0.24, v + 0.06, u + 0.3, v + 0.14, 13, 15, '#1e88e5');
}
function drawClinic(c, level) {
  const white = '#f8fbfc', red = '#e53935', pane = '#6fb7d6';
  lot(c, 2, 2, LAWN);
  flat(c, 0.1, 1.36, 1.94, 1.92, 0.2, '#b4bac0');
  if (level === 1) {
    box(c, 0.2, 0.3, 1.75, 1.3, 0, 25, white, '#e3eaee');
    windowsLeft(c, 1.3, 0.2, 0.75, 4, 24, 2, 1, pane);
    windowsRight(c, 1.75, 0.3, 1.3, 4, 24, 4, 1, pane);
    onLeft(c, 1.301, 0.8, 1.14, 0, 15, pane);
    onLeft(c, 1.302, 0.96, 0.98, 0, 15, white);
    box(c, 0.74, 1.3, 1.2, 1.44, 15, 18, red);
    wallCross(c, onWallLeft, 1.48, 1.3, 13, 6);
    // the big cross on the roof
    flat(c, 0.42, 0.68, 1.52, 0.94, 25.4, red);
    flat(c, 0.84, 0.4, 1.1, 1.22, 25.5, red);
    ambulance(c, 0.42, 1.58);
    tree(c, 1.82, 1.4, 0.55, 'oak');
    return;
  }
  // the main block with the landing pad on its roof, the lower wing beside it
  box(c, 0.12, 0.2, 1.25, 1.3, 0, 66, white, '#e3eaee');
  windowsRight(c, 1.25, 0.2, 1.3, 34, 65, 5, 2, pane);
  box(c, 1.25, 0.35, 1.88, 1.25, 0, 34, white, '#e3eaee');
  windowsLeft(c, 1.25, 1.25, 1.88, 2, 34, 3, 2, pane);
  windowsRight(c, 1.88, 0.35, 1.25, 2, 34, 4, 2, pane);
  box(c, 1.45, 0.55, 1.65, 0.75, 34, 40, '#b0bec5');
  windowsLeft(c, 1.3, 0.12, 0.62, 18, 65, 2, 3, pane);
  onLeft(c, 1.301, 0.14, 1.23, 2, 13, pane);
  onLeft(c, 1.302, 0.44, 0.76, 0, 13, '#455a64');
  // the cross over all the upper floors
  wallCross(c, onWallLeft, 0.93, 1.3, 42, 9.5);
  box(c, 0.36, 1.3, 0.84, 1.48, 13, 16, red);
  groundEllipse(c, 0.68, 0.75, 0.46, 0.46, 66.3, '#546e7a');
  groundEllipse(c, 0.68, 0.75, 0.42, 0.42, 66.4, '#ffffff');
  groundEllipse(c, 0.68, 0.75, 0.37, 0.37, 66.5, '#546e7a');
  flat(c, 0.5, 0.55, 0.58, 0.95, 66.8, '#ffffff');
  flat(c, 0.78, 0.55, 0.86, 0.95, 66.8, '#ffffff');
  flat(c, 0.58, 0.71, 0.78, 0.79, 66.8, '#ffffff');
  ambulance(c, 0.3, 1.6);
  ambulance(c, 1.12, 1.6);
  tree(c, 1.85, 1.42, 0.55, 'oak');
}

// ---------- the office, the office tower, the skyscraper ----------
// by level, then by variant: blue, green, violet, darker with every level
const OFFICE_GLASS = [null, ['#3f78a8', '#2f8c96', '#5a6fae'], ['#34628a', '#27737b', '#4a5b8f'], ['#2c5476', '#216269', '#3f4e7a']];
function drawOffice(c, level, variant) {
  const glass = OFFICE_GLASS[level][variant % 3], line = '#dfe8ee';
  lot(c, 1, 1, '#b9bfc5');
  const entrance = (u0, u1, v) => { onLeft(c, v + 0.001, u0, u1, 0, 7, '#ffecb3'); onLeft(c, v + 0.002, u0 + 0.12, u1 - 0.12, 0, 7, '#263238'); };
  if (level === 1) {
    glassBlock(c, 0.14, 0.14, 0.86, 0.86, 0, 70, glass, line, 8, 3);
    entrance(0.3, 0.7, 0.86);
    box(c, 0.28, 0.24, 0.52, 0.48, 70, 77, '#90a4ae');
    const [x, y] = P(0.64, 0.4, 70);
    strokeLine(c, [[x, y], [x, y - 21]], '#607d8b', 1.4);
    strokeLine(c, [[x - 3.5, y - 15], [x + 3.5, y - 15]], '#607d8b', 1);
  } else if (level === 2) {
    glassBlock(c, 0.09, 0.09, 0.91, 0.91, 0, 66, glass, line, 7, 4);
    entrance(0.26, 0.74, 0.91);
    glassBlock(c, 0.2, 0.2, 0.8, 0.8, 66, 112, glass, line, 5, 3);
    box(c, 0.34, 0.3, 0.62, 0.58, 112, 119, '#90a4ae');
    const [x, y] = P(0.7, 0.4, 112);
    strokeLine(c, [[x, y], [x, y - 22]], '#607d8b', 1.4);
  } else {
    glassBlock(c, 0.06, 0.06, 0.94, 0.94, 0, 58, glass, line, 6, 4);
    entrance(0.24, 0.76, 0.94);
    glassBlock(c, 0.16, 0.16, 0.84, 0.84, 58, 104, glass, line, 5, 3);
    glassBlock(c, 0.27, 0.27, 0.73, 0.73, 104, 142, glass, line, 4, 2);
    // the crown and the spire with its red light
    pyramid(c, 0.27, 0.27, 0.73, 0.73, 142, 16, '#cfd8dc');
    const [x, y] = P(0.5, 0.5, 156);
    poly(c, [[x - 1.6, y], [x + 1.6, y], [x + 0.4, y - 25], [x - 0.4, y - 25]], '#eceff1');
    dot(c, x, y - 26, 2.4, '#ff1744');
  }
}

// ---------- the harbour and the container port ----------
const CONTAINERS = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa'];
function container(c, u, v, z, color, len = 0.42) {
  box(c, u, v, u + len, v + 0.19, z, z + 9, color);
  for (let i = 1; i < 5; i++) onLeft(c, v + 0.191, u + len * i / 5 - 0.008, u + len * i / 5 + 0.008, z + 1, z + 8, 'rgba(0,0,0,0.18)');
}
// a crane on four legs over the quay, tall px high, its long boom from v = back to out over the water at v = reach
function gantry(c, u0, u1, v0, v1, tall, back, reach, color, w) {
  const dark = shade(color, -0.25), m = (u0 + u1) / 2, vm = (v0 + v1) / 2, mast = P(m, vm, tall * 1.34);
  const line = (a, b, col, k = 1) => strokeLine(c, [P(...a), P(...b)], col, w * k);
  line([u0, v0], [u0, v0, tall], dark); line([u1, v0], [u1, v0, tall], dark);
  line([u1, v0, tall * 0.45], [u1, v1, tall * 0.45], dark, 0.7);
  line([u0, v0, tall * 0.45], [u0, v1, tall * 0.45], dark, 0.7);
  line([u0, v1], [u0, v1, tall], color); line([u1, v1], [u1, v1, tall], color);
  line([u0, v1, tall * 0.45], [u1, v1, tall * 0.45], color, 0.8);
  box(c, u0 - 0.02, v0, u1 + 0.02, v1, tall - 3, tall + 1, color);
  strokeLine(c, [P(m, back, tall + 4), mast, P(m, reach - 0.05, tall + 4)], dark, w * 0.45);
  box(c, m - 0.05, back, m + 0.05, reach, tall + 1, tall + 6, color);
  strokeLine(c, [P(u0, vm, tall), mast, P(u1, vm, tall)], color, w * 0.6);
}
function drawHarbour(c, level) {
  lot(c, 2, 2, '#b3b5b2');
  // the dock: water cut into the quay along the front
  const V = 1.36;
  flat(c, 0, V, 2, 2.03, 0, '#3d8fd4');
  onLeft(c, V, 0, 2, -5, 0, '#6f7471');
  flat(c, 0.03, V - 0.07, 1.97, V, 0.2, '#e0c341');
  for (const [u, v] of [[0.2, 1.88], [1.55, 1.9], [0.9, 1.93], [1.2, 1.6]]) strokeLine(c, [P(u, v), P(u + 0.16, v)], 'rgba(255,255,255,0.55)', 1.1);
  if (level === 1) {
    box(c, 0.1, 0.2, 0.8, 1.12, 0, 19, '#a1623b');
    for (let i = 1; i < 6; i++) onRight(c, 0.801, 0.2 + i * 0.153, 0.212 + i * 0.153, 0, 19, '#6b3f25');
    onLeft(c, 1.121, 0.26, 0.64, 0, 14, '#5d3520');
    gableV(c, 0.05, 0.15, 0.85, 1.17, 19, 14, '#8d5a3a', '#a1623b');
    container(c, 1.0, 0.16, 0, CONTAINERS[1]);
    container(c, 1.0, 0.16, 9, CONTAINERS[2]);
    container(c, 1.0, 0.46, 0, CONTAINERS[0]);
    // a small red tug at the quay
    box(c, 0.2, 1.52, 0.76, 1.76, -2, 5, '#d32f2f', '#c9a27e');
    poly(c, [P(0.76, 1.76, -2), P(0.95, 1.64, 1), P(0.95, 1.64, 6), P(0.76, 1.76, 5)], '#b02525');
    poly(c, [P(0.76, 1.52, 5), P(0.95, 1.64, 6), P(0.76, 1.76, 5)], '#c9a27e');
    box(c, 0.36, 1.56, 0.6, 1.72, 5, 14, '#ffffff');
    onLeft(c, 1.721, 0.39, 0.57, 8, 12, GLASS);
    cylinder(c, 0.31, 1.64, 0.03, 5, 16, '#37474f');
    gantry(c, 1.46, 1.84, 0.88, 1.24, 52, 0.42, 1.95, '#fbc02d', 3);
    const [x, y] = P(1.65, 1.72, 54);
    strokeLine(c, [[x, y], [x, y + 21]], '#37474f', 0.9);
    container(c, 1.44, 1.63, 24, CONTAINERS[0]);
    return;
  }
  // the port: a yard of containers, a ship along the whole quay and a tall blue crane over it
  box(c, 0.1, 0.12, 0.66, 0.62, 0, 19, '#a1623b');
  gableV(c, 0.05, 0.08, 0.71, 0.67, 19, 12, '#8d5a3a', '#a1623b');
  const yard = [[0.82, 0.12, 3, 1], [1.32, 0.12, 3, 0], [0.82, 0.4, 3, 2], [1.32, 0.4, 2, 3], [0.1, 0.76, 2, 0], [0.58, 0.76, 2, 1]];
  for (const [u, v, n, first] of yard) for (let k = 0; k < n; k++) container(c, u, v, k * 9, CONTAINERS[(first + (k === 2 ? 2 : 0)) % 4]);
  // the ship: a dark hull with a red waterline, the white bridge at the stern, boxes on its deck
  const hull = '#37474f';
  box(c, 0.08, 1.47, 1.66, 1.82, -3, 9, hull, '#607d8b');
  onLeft(c, 1.821, 0.08, 1.66, -3, 1, '#c62828');
  poly(c, [P(1.66, 1.82, -3), P(1.93, 1.64, 1), P(1.93, 1.64, 14), P(1.66, 1.82, 9)], '#2c393f');
  poly(c, [P(1.66, 1.47, 9), P(1.93, 1.64, 14), P(1.66, 1.82, 9)], '#607d8b');
  box(c, 0.14, 1.51, 0.38, 1.78, 9, 32, '#ffffff');
  onLeft(c, 1.781, 0.16, 0.36, 24, 29, GLASS);
  onRight(c, 0.381, 1.53, 1.76, 24, 29, GLASS);
  cylinder(c, 0.25, 1.6, 0.04, 32, 40, '#e53935');
  for (const [i, n, first] of [[0, 2, 0], [1, 1, 2], [2, 1, 3]]) for (const v of [1.49, 1.63]) for (let k = 0; k < n; k++) container(c, 0.44 + i * 0.4, v, 9 + k * 9, CONTAINERS[(first + k) % 4], 0.37);
  gantry(c, 1.36, 1.84, 0.84, 1.24, 74, 0.3, 1.97, '#1976d2', 3.8);
  const [x, y] = P(1.6, 1.7, 76);
  strokeLine(c, [[x, y], [x, y + 25]], '#263238', 1);
  container(c, 1.39, 1.6, 42, CONTAINERS[3], 0.4);
}

// ---------- the hotel and the grand hotel ----------
function star(c, x, y, r, fill) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fillStyle = fill; c.fill();
}
function drawHotel(c, level, variant) {
  const wall = variant % 2 ? '#f6c179' : '#f2a0ab', trim = '#fff6ee', accent = variant % 2 ? '#c0392b' : '#ad1457', roof = '#5b3a52';
  lot(c, 1, 1, '#d8cbb8');
  const rows = level === 1 ? 4 : 5, u0 = level === 1 ? 0.13 : 0.1, u1 = 1 - u0, v1 = level === 1 ? 0.8 : 0.84, v0 = 0.12, H = level === 1 ? 58 : 74, base = 12, dz = (H - base) / rows;
  box(c, u0, v0, u1, v1, 0, H, wall);
  windowsLeft(c, v1, u0, u1, base, H, 4, rows, GLASS);
  windowsRight(c, u1, v0, v1, base, H, 4, rows, GLASS);
  // a balcony under every row of windows
  for (let i = 0; i < rows; i++) {
    const z = base + i * dz;
    onLeft(c, v1 + 0.002, u0, u1, z + dz * 0.08, z + dz * 0.32, trim);
    onRight(c, u1 + 0.002, v0, v1, z + dz * 0.08, z + dz * 0.32, '#cfc0bb');
  }
  onLeft(c, v1 + 0.003, 0.4, 0.6, 0, 10, '#4e342e');
  onLeft(c, v1 + 0.003, u0 + 0.05, 0.34, 2, 9, '#ffecb3');
  onLeft(c, v1 + 0.003, 0.66, u1 - 0.05, 2, 9, '#ffecb3');
  const sign = (z, w, n, back) => {
    box(c, 0.5 - w, v1 - 0.06, 0.5 + w, v1, z, z + 12, back);
    onWallLeft(c, 0.5, v1, z + 6, () => { for (let i = 0; i < n; i++) star(c, (i - (n - 1) / 2) * w * 64 / n, 0, 4.4 - n * 0.24, back === '#ffc107' ? '#ad1457' : '#ffd54f'); });
  };
  if (level === 1) {
    hipRoof(c, u0 - 0.05, v0 - 0.05, u1 + 0.05, v1 + 0.05, H, 14, accent);
    sign(H + 2, 0.27, 3, '#4a2540');
    awning(c, v1, 0.28, 0.72, 14, 4, 0.14, 6, accent);
    return;
  }
  // the dark mansard floor, set in a little, two turrets, the gold sign and a flag
  const a = P(u0 + 0.08, v0 + 0.08, H + 18), b = P(u1 - 0.08, v0 + 0.08, H + 18), d = P(u1 - 0.08, v1 - 0.08, H + 18), e = P(u0 + 0.08, v1 - 0.08, H + 18);
  poly(c, [P(u0, v1, H), P(u1, v1, H), d, e], roof);
  poly(c, [P(u1, v0, H), P(u1, v1, H), d, b], shade(roof, -0.25));
  poly(c, [a, b, d, e], shade(roof, 0.2));
  for (const u of [0.32, 0.5, 0.68]) { box(c, u - 0.05, v1 - 0.06, u + 0.05, v1 - 0.02, H + 3, H + 12, trim); onLeft(c, v1 - 0.019, u - 0.03, u + 0.03, H + 4, H + 11, GLASS); }
  flag(c, 0.5, 0.42, H + 18, 26, '#ffc107', 12);
  for (const [u, v] of [[u1 - 0.07, v0 + 0.07], [u0 + 0.07, v1 - 0.07], [u1 - 0.07, v1 - 0.07]]) {
    cylinder(c, u, v, 0.09, H - 14, H + 16, wall);
    cone(c, u, v, 0.115, H + 16, 17, roof);
  }
  box(c, 0.3, v1, 0.7, v1 + 0.03, H - 11, H - 2, '#ffc107');
  onWallLeft(c, 0.5, v1 + 0.03, H - 6.5, () => { for (let i = 0; i < 5; i++) star(c, (i - 2) * 2.5, 0, 1.7, '#ad1457'); });
  awning(c, v1, 0.24, 0.76, 15, 5, 0.15, 8, accent);
}

// ---------- the amusement park ----------
// The big wheel at (u, v), its axle z px up, turned by `angle`. In the sprite it stands still; to let it turn, leave this
// call out of the sprite and draw it every frame over the objects, with run.time as the angle (as the helicopter's rotor).
const WHEEL = { u: 1.02, v: 0.98, z: 56, r: 43 };
function drawBigWheel(c, u, v, z, r, angle) {
  const [x, y] = P(u, v, z), ground = y + z, n = 12, at = (k, q) => [x + Math.cos(angle + k * Math.PI * 2 / n) * q, y + Math.sin(angle + k * Math.PI * 2 / n) * q * 0.96];
  strokeLine(c, [[x - 17, ground - 5], [x, y], [x + 17, ground - 5]], '#90a4ae', 3);
  for (let k = 0; k < n; k++) strokeLine(c, [[x, y], at(k, r)], 'rgba(255,255,255,0.85)', 1.1);
  for (const [q, w, col] of [[r, 3, '#ec407a'], [r - 6, 1.3, '#ffffff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, q, q * 0.96, 0, 0, Math.PI * 2); c.stroke(); }
  strokeLine(c, [[x - 13, ground + 6], [x, y], [x + 13, ground + 6]], '#eceff1', 3.4);
  dot(c, x, y, 4.6, '#ffc107');
  const colours = ['#e53935', '#ffc107', '#1e88e5', '#43a047'];
  for (let k = 0; k < n; k++) {
    const [px, py] = at(k, r), col = colours[k % 4];
    c.fillStyle = col; c.beginPath(); c.arc(px, py + 2, 5.2, 0, Math.PI); c.closePath(); c.fill();
    c.fillStyle = shade(col, 0.4); c.beginPath(); c.arc(px, py + 1, 5.2, Math.PI, 0); c.closePath(); c.fill();
  }
}
function fence(c, u0, v0, u1, v1, color, tall = 5) {
  const n = Math.max(1, Math.round((Math.abs(u1 - u0) + Math.abs(v1 - v0)) * 5));
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n; strokeLine(c, [P(u, v), P(u, v, tall)], color, 1.2); }
  strokeLine(c, [P(u0, v0, tall - 1), P(u1, v1, tall - 1)], color, 1.1);
}
// a round tent with stripes
function tent(c, u, v, r, wall, rise, color) {
  const [x, y] = P(u, v), rx = r * TILE_HW * Math.SQRT2, ry = rx / 2, n = 9;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1 - i / n), b = Math.PI * (1 - (i + 1) / n), t = i > n * 0.6 ? -0.18 : 0, col = i % 2 ? '#ffffff' : color;
    const p = (q, z, k = 1) => [x + Math.cos(q) * rx * k, y + Math.sin(q) * ry * k - z];
    poly(c, [p(a, 0), p(b, 0), p(b, wall), p(a, wall)], shade(col, t - 0.08));
    poly(c, [p(a, wall - 1, 1.1), p(b, wall - 1, 1.1), [x, y - wall - rise]], t ? shade(col, t) : col);
  }
  strokeLine(c, [[x, y - wall - rise], [x, y - wall - rise - 9]], '#90a4ae', 1.2);
  poly(c, [[x, y - wall - rise - 9], [x + 9, y - wall - rise - 6.5], [x, y - wall - rise - 4]], '#ffc107');
}
function drawAmusement(c) {
  lot(c, 3, 3, '#7cc04a');
  flat(c, 0.95, 1.5, 2.05, 2.97, 0.2, '#ecd9ae');
  flat(c, 0.3, 1.75, 2.75, 2.1, 0.2, '#ecd9ae');
  fence(c, 0.08, 0.08, 2.92, 0.08, '#f8bbd0');
  fence(c, 0.08, 0.08, 0.08, 2.92, '#f8bbd0');
  tree(c, 0.3, 0.45, 0.75, 'oak');
  tree(c, 0.35, 1.35, 0.65, 'birch');
  // the coaster along the right side: a track over posts with two humps, and its train
  const track = [], zAt = (t) => 9 + 41 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.7)), 2) * (t < 0.6 ? 1 : 0) + (t >= 0.588 ? 24 * Math.pow(Math.sin(Math.PI * (t - 0.588) / 0.412), 2) : 0);
  for (let i = 0; i <= 40; i++) track.push([2.48, 0.25 + 2.35 * i / 40, zAt(i / 40)]);
  for (let i = 0; i <= 40; i += 4) { const [u, v, z] = track[i]; strokeLine(c, [P(u + 0.12, v), P(u + 0.12, v, z)], '#b0bec5', 1.2); strokeLine(c, [P(u, v), P(u, v, z)], '#eceff1', 1.5); }
  strokeLine(c, track.map(([u, v, z]) => P(u + 0.12, v, z)), '#5e35b1', 1.8);
  strokeLine(c, track.map(([u, v, z]) => P(u, v, z)), '#7e57c2', 2.8);
  for (const i of [13, 15, 17]) { const [u, v, z] = track[i], [x, y] = P(u + 0.06, v, z); c.fillStyle = '#ff7043'; c.fillRect(x - 3.6, y - 7, 7.2, 6); dot(c, x, y - 8, 1.8, '#ffe0b2'); }
  drawBigWheel(c, WHEEL.u, WHEEL.v, WHEEL.z, WHEEL.r, 0.26);
  tent(c, 0.62, 2.35, 0.36, 13, 22, '#e53935');
  // the gate and the front fence
  tree(c, 2.72, 2.72, 0.6, 'birch');
  fence(c, 0.08, 2.92, 1.15, 2.92, '#ec407a');
  fence(c, 1.85, 2.92, 2.92, 2.92, '#ec407a');
  fence(c, 2.92, 0.08, 2.92, 2.92, '#c2185b');
  for (const u of [1.15, 1.78]) box(c, u, 2.86, u + 0.09, 2.95, 0, 22, '#ffc107');
  box(c, 1.12, 2.87, 1.9, 2.94, 18, 27, '#ec407a');
  onWallLeft(c, 1.51, 2.94, 22.5, () => { for (let i = -2; i <= 2; i++) dot(c, i * 4.6, 0, 1.6, '#fff59d'); });
}

// ---------- the zoo ----------
function giraffe(c, u, v, s) {
  const [x, y] = P(u, v), skin = '#fbc02d', dark = '#8d5a1e', q = (a, b) => [x + a * s, y - b * s];
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(x + 2 * s, y, 15 * s, 5 * s, 0, 0, Math.PI * 2); c.fill();
  for (const a of [-9, -5, 5, 9]) strokeLine(c, [q(a, 0), q(a, 20)], a === -5 || a === 9 ? '#c78f1c' : skin, 2.8 * s);
  poly(c, [q(-11, 18), q(10.5, 18), q(11, 30), q(-10, 27)], skin);
  poly(c, [q(4, 28), q(11, 24), q(17, 56), q(12, 57)], skin);
  poly(c, [q(11, 57), q(14, 61), q(24, 56), q(23, 52), q(14, 53)], skin);
  strokeLine(c, [q(13, 60), q(12.4, 66)], dark, 1.6 * s);
  strokeLine(c, [q(-10.5, 26), q(-14, 16)], dark, 1.3 * s);
  for (const [a, b, r] of [[-7, 23, 2.4], [-1, 25, 2.5], [4, 21, 2.2], [-3, 20, 1.6], [9, 31, 2], [11.5, 38, 1.9], [12.5, 45, 1.7], [14, 51, 1.4]]) dot(c, ...q(a, b), r * s, dark);
  dot(c, ...q(17, 57.4), 1 * s, '#263238');
}
function elephant(c, u, v, s) {
  const [x, y] = P(u, v), skin = '#90a4ae', dark = '#6b7f8a', q = (a, b) => [x + a * s, y - b * s];
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(x, y, 19 * s, 6 * s, 0, 0, Math.PI * 2); c.fill();
  for (const [a, col] of [[8, dark], [-9, dark], [3, skin], [-13, skin]]) { c.fillStyle = col; c.fillRect(...q(a, 12), 6 * s, 12.5 * s); }
  c.fillStyle = skin;
  c.beginPath(); c.ellipse(...q(-1, 19), 16 * s, 11.5 * s, 0, 0, Math.PI * 2); c.fill();
  // the trunk, the head, the ear, a tusk
  c.strokeStyle = skin; c.lineWidth = 4.6 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(...q(21, 20)); c.quadraticCurveTo(...q(28, 12), ...q(24, 3)); c.stroke(); c.lineCap = 'butt';
  dot(c, ...q(16, 23), 8.6 * s, skin);
  c.fillStyle = dark; c.beginPath(); c.ellipse(...q(9.5, 22), 5.6 * s, 8 * s, 0.15, 0, Math.PI * 2); c.fill();
  strokeLine(c, [q(20, 16), q(25.5, 14)], '#fffde7', 1.8 * s);
  dot(c, ...q(19, 25), 1.1 * s, '#263238');
}
function bear(c, u, v, s) {
  const [x, y] = P(u, v), q = (a, b) => [x + a * s, y - b * s];
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(x, y, 11 * s, 4 * s, 0, 0, Math.PI * 2); c.fill();
  // it sits: the body, the feet, the head with its ears and snout
  c.fillStyle = '#6d4c41'; c.beginPath(); c.ellipse(...q(0, 8), 8 * s, 9 * s, 0, 0, Math.PI * 2); c.fill();
  dot(c, ...q(-4.6, 1.6), 3 * s, '#5d4037'); dot(c, ...q(4.6, 1.6), 3 * s, '#5d4037');
  c.fillStyle = '#a1887f'; c.beginPath(); c.ellipse(...q(0, 7.4), 4.4 * s, 5.6 * s, 0, 0, Math.PI * 2); c.fill();
  dot(c, ...q(-4.4, 23.4), 2.3 * s, '#5d4037'); dot(c, ...q(4.4, 23.4), 2.3 * s, '#5d4037');
  dot(c, ...q(0, 19), 6 * s, '#795548');
  c.fillStyle = '#d7b899'; c.beginPath(); c.ellipse(...q(0, 16.8), 2.9 * s, 2.2 * s, 0, 0, Math.PI * 2); c.fill();
  for (const [a, b, r] of [[0, 17.8, 1.1], [-2.4, 20.4, 0.8], [2.4, 20.4, 0.8]]) dot(c, ...q(a, b), r * s, '#263238');
}
function drawZoo(c) {
  const fenceColour = '#8d6e63';
  lot(c, 3, 3, '#6cb33f');
  // the paths part the lot into four pens
  flat(c, 1.36, 0.1, 1.68, 2.97, 0.2, '#ecd9ae');
  flat(c, 0.1, 1.36, 2.9, 1.68, 0.2, '#ecd9ae');
  flat(c, 0.16, 0.16, 1.3, 1.3, 0.3, '#d9c878');
  flat(c, 1.74, 1.74, 2.84, 2.84, 0.3, '#c7b27a');
  const pen = (u0, v0, u1, v1, front) => { if (front) { fence(c, u0, v1, u1, v1, fenceColour, 6); fence(c, u1, v0, u1, v1, '#6d4c41', 6); } else { fence(c, u0, v0, u1, v0, fenceColour, 6); fence(c, u0, v0, u0, v1, fenceColour, 6); } };
  // the back pen: giraffes
  pen(0.14, 0.14, 1.32, 1.32, false);
  tree(c, 0.32, 0.34, 0.8, 'oak');
  giraffe(c, 1.02, 0.5, 0.75);
  giraffe(c, 0.72, 0.95, 1.12);
  pen(0.14, 0.14, 1.32, 1.32, true);
  // the right pen: a pond with flamingos
  pen(1.72, 0.14, 2.86, 1.32, false);
  tree(c, 2.68, 0.3, 0.7, 'pine');
  groundEllipse(c, 2.25, 0.78, 0.48, 0.42, 0.3, '#d9c98e');
  groundEllipse(c, 2.25, 0.78, 0.42, 0.36, 0.6, '#4fc3f7');
  for (const [u, v] of [[2.12, 0.62], [2.42, 0.7], [2.2, 0.98]]) {
    const [x, y] = P(u, v);
    strokeLine(c, [[x, y], [x, y - 8]], '#ad1457', 1);
    c.fillStyle = '#ff80ab'; c.beginPath(); c.ellipse(x, y - 10, 4.6, 3, 0, 0, Math.PI * 2); c.fill();
    strokeLine(c, [[x + 3.6, y - 11], [x + 5.4, y - 17], [x + 8, y - 16]], '#ff80ab', 1.7);
  }
  pen(1.72, 0.14, 2.86, 1.32, true);
  // the left pen: a rock with a bear on it
  pen(0.14, 1.72, 1.32, 2.86, false);
  const rock = (pts, col) => poly(c, pts.map(([u, v, z]) => P(u, v, z)), col);
  rock([[0.22, 2.0, 0], [0.34, 1.9, 26], [0.7, 1.95, 32], [1.12, 2.1, 0], [0.8, 2.34, 0]], '#9e9e9e');
  rock([[0.7, 1.95, 32], [1.12, 2.1, 0], [0.8, 2.34, 0]], '#757575');
  rock([[0.34, 1.9, 26], [0.7, 1.95, 32], [0.62, 2.12, 23], [0.36, 2.06, 18]], '#c2c2c2');
  bear(c, 0.42, 2.46, 1.15);
  pen(0.14, 1.72, 1.32, 2.86, true);
  // the front pen: the elephant
  pen(1.72, 1.72, 2.86, 2.86, false);
  elephant(c, 2.28, 2.3, 1.12);
  pen(1.72, 1.72, 2.86, 2.86, true);
  // the gate with a paw on its sign
  for (const u of [1.3, 1.67]) box(c, u, 2.86, u + 0.09, 2.95, 0, 18, '#8d6e63');
  box(c, 1.24, 2.87, 1.82, 2.94, 16, 30, '#2e7d32');
  onWallLeft(c, 1.53, 2.94, 22.4, () => { c.fillStyle = '#fff59d'; c.beginPath(); c.ellipse(0, 1.6, 3.2, 2.8, 0, 0, Math.PI * 2); c.fill(); for (const [a, b] of [[-3.6, -1.6], [-1.3, -3.6], [1.3, -3.6], [3.6, -1.6]]) dot(c, a, b, 1.25, '#fff59d'); });
}

// ---------- the TV tower ----------
function drawTvTower(c) {
  const grey = '#cfd4d8', [x, y] = P(0.5, 0.5);
  lot(c, 1, 1, '#8fc05a');
  groundEllipse(c, 0.5, 0.5, 0.44, 0.44, 0.3, '#c9c4b8');
  cylinder(c, 0.5, 0.5, 0.33, 0, 9, '#90a4ae');
  // the shaft, thinner to the top
  const shaft = (r0, r1, z0, z1) => { poly(c, [[x - r0, y - z0], [x + r0, y - z0], [x + r1, y - z1], [x - r1, y - z1]], shade(grey, -0.24)); poly(c, [[x - r0, y - z0], [x - r0 * 0.05, y - z0], [x - r1 * 0.05, y - z1], [x - r1, y - z1]], '#e4e8eb'); };
  shaft(10.5, 6, 9, 112);
  // the pod: a bowl, a band of windows, a lid
  const bowl = (r, z0, z1, r0) => { const rx = r * TILE_HW * Math.SQRT2; c.fillStyle = '#8b99a2'; c.beginPath(); c.moveTo(x - r0, y - z0); c.lineTo(x - rx, y - z1); c.ellipse(x, y - z1, rx, rx / 2, 0, Math.PI, 0, true); c.lineTo(x + r0, y - z0); c.closePath(); c.fill(); };
  bowl(0.46, 95, 110, 7);
  cylinder(c, 0.5, 0.5, 0.46, 110, 114, '#eceff1');
  cylinder(c, 0.5, 0.5, 0.445, 114, 123, '#2f6f9f');
  cylinder(c, 0.5, 0.5, 0.46, 123, 126, '#eceff1');
  cylinder(c, 0.5, 0.5, 0.29, 126, 134, '#e53935');
  shaft(5.4, 3.8, 134, 160);
  for (let i = 0; i < 6; i++) { const w = 3.2 - i * 0.32; c.fillStyle = i % 2 ? '#ffffff' : '#e53935'; c.fillRect(x - w, y - 167 - i * 7, w * 2, 7); }
  dot(c, x, y - 203, 2.2, '#ff1744');
}

// ---------- the beach ----------
// variant: where the water is, as bits in the order of DIRS (1: +x, 2: +y, 4: -x, 8: -y; none: an icon or a ghost, drawn as +y),
// + 16 for another umbrella, so that a row of beaches is not all alike
function drawBeach(c, variant) {
  const sides = variant & 15, second = variant > 15;
  flat(c, 0, 0, 1, 1, 0, '#edd9a0');
  const r = seededRandom(9);
  for (let i = 0; i < 9; i++) { const [x, y] = P(0.15 + r() * 0.7, 0.15 + r() * 0.7); dot(c, x, y, 0.8, '#d9c184'); }
  // the wet edge and the foam, a wave along each side with water
  const side = (at) => {
    const wave = (d, amp) => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(P(...at(i / 12, d + Math.sin(i * 1.4) * amp))); return pts; };
    poly(c, [P(...at(0, -0.02)), ...wave(0.24, 0.025), P(...at(1, -0.02))], '#d8c088');
    poly(c, [P(...at(0, -0.02)), ...wave(0.16, 0.025), P(...at(1, -0.02))], '#ffffff');
    poly(c, [P(...at(0, -0.02)), ...wave(0.1, 0.02), P(...at(1, -0.02))], '#5fb0e6');
  };
  const s = sides || 2;
  if (s & 4) side((a, d) => [d, a]);
  if (s & 8) side((a, d) => [a, d]);
  if (s & 1) side((a, d) => [1 - d, a]);
  if (s & 2) side((a, d) => [a, 1 - d]);
  // a towel, a ball and a striped umbrella
  const towel = (u, v, color) => { flat(c, u, v, u + 0.18, v + 0.36, 0.4, color); flat(c, u, v + 0.06, u + 0.18, v + 0.12, 0.5, '#ffffff'); };
  const [colour, uu, vv, bu, bv] = second ? ['#1e88e5', 0.6, 0.42, 0.66, 0.72] : ['#e53935', 0.36, 0.4, 0.36, 0.7];
  if (second) towel(0.28, 0.34, '#fb8c00'); else towel(0.56, 0.36, '#1e88e5');
  const [bx, by] = P(bu, bv);
  dot(c, bx, by - 3, 3.2, '#ffc107'); c.fillStyle = '#e53935'; c.beginPath(); c.arc(bx, by - 3, 3.2, -0.6, 1.2); c.lineTo(bx, by - 3); c.fill();
  const [x, y] = P(uu, vv), top = y - 31, R = 17;
  c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(x + 6, y + 1, 14, 6, 0, 0, Math.PI * 2); c.fill();
  strokeLine(c, [[x, y], [x, top - 2]], '#f5f5f5', 1.8);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (1 - i / 6), b = Math.PI * (1 - (i + 1) / 6), col = i % 2 ? '#ffffff' : colour;
    c.fillStyle = i > 3 ? shade(col, -0.14) : col;
    c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + Math.cos(a) * R * 0.8, top + 1, x + Math.cos(a) * R, top + 12 + Math.sin(a) * 5);
    c.lineTo(x + Math.cos(b) * R, top + 12 + Math.sin(b) * 5); c.quadraticCurveTo(x + Math.cos(b) * R * 0.8, top + 1, x, top); c.fill();
  }
  dot(c, x, top - 1, 1.5, '#ffc107');
}

// ---------- a young tree, for the tool "Plant trees" ----------
function drawSapling(c, variant) {
  const spots = [[0.5, 0.5], [0.42, 0.56], [0.58, 0.46]][variant % 3];
  const [x, y] = P(...spots);
  groundEllipse(c, spots[0], spots[1], 0.2, 0.2, 0.2, '#8d6748');
  groundEllipse(c, spots[0], spots[1], 0.13, 0.13, 1.4, '#a47a56');
  // the stake that holds it, a thin trunk, a few leaves
  strokeLine(c, [[x + 7, y + 2], [x + 7, y - 23]], '#c8a06a', 2.4);
  strokeLine(c, [[x, y], [x, y - 24]], '#795548', 2.4);
  strokeLine(c, [[x - 1, y - 15], [x + 8, y - 15]], '#e53935', 1.8);
  dot(c, x + 1.8, y - 28, 8.4, '#5a9e2f');
  dot(c, x - 1.6, y - 31, 7.6, '#7cc242');
  dot(c, x - 4, y - 34, 3.6, '#a5dc6c');
}

// ---------- the tower: a house of level 4 ----------
function drawHouseTower(c, variant) {
  const t = TOWER[variant % TOWER.length], H = 109, floors = 10, z0 = 9, dz = (H - z0) / floors;
  flat(c, 0.04, 0.04, 0.96, 0.96, 0, '#b8bcc0');
  box(c, 0.1, 0.1, 0.9, 0.9, 0, H, t);
  windowsLeft(c, 0.9, 0.1, 0.9, z0, H, 4, floors, GLASS);
  windowsRight(c, 0.9, 0.1, 0.9, z0, H, 4, floors, GLASS);
  // balconies: a white band in the middle of each side on every floor
  for (let i = 0; i < floors; i++) {
    const z = z0 + i * dz;
    poly(c, [P(0.3, 0.9, z + 1), P(0.7, 0.9, z + 1), P(0.7, 0.96, z + 1), P(0.3, 0.96, z + 1)], '#90979c');
    onLeft(c, 0.96, 0.3, 0.7, z, z + 3.8, '#ffffff');
    onRight(c, 0.7, 0.9, 0.96, z, z + 3.8, '#c9ced2');
    onRight(c, 0.96, 0.3, 0.7, z, z + 3.8, '#d5dade');
  }
  onLeft(c, 0.901, 0.16, 0.84, 0, 7, '#546e7a');
  onLeft(c, 0.902, 0.43, 0.57, 0, 7, '#ffecb3');
  // the roof garden with its trees and the water tank
  flat(c, 0.1, 0.1, 0.9, 0.9, H + 0.5, '#eceff1');
  flat(c, 0.15, 0.15, 0.85, 0.85, H + 0.8, '#6fb53f');
  cylinder(c, 0.36, 0.34, 0.13, H + 4, H + 15, '#b07b4f');
  cone(c, 0.36, 0.34, 0.15, H + 15, 6, '#795548');
  for (const [u, v, r] of [[0.7, 0.3, 4.6], [0.74, 0.6, 4], [0.52, 0.72, 4.6], [0.3, 0.7, 3.8]]) { const [x, y] = P(u, v, H + 1); dot(c, x + 0.8, y - r * 0.7, r, '#2e7d32'); dot(c, x - 0.6, y - r, r * 0.8, '#4caf50'); }
}

// ---------- the shop's third level: a department store ----------
function drawDepartmentStore(c, variant) {
  const a = ['#ef5350', '#42a5f5', '#66bb6a', '#ffa726'][variant % 4];
  lot(c, 1, 1, '#c8c8c0');
  box(c, 0.05, 0.05, 0.92, 0.84, 0, 48, '#f5f1e8');
  for (const [z0, z1] of [[18, 30], [33, 45]]) {
    windowsLeft(c, 0.84, 0.05, 0.74, z0 - 4, z1 + 3, 4, 1, GLASS);
    windowsRight(c, 0.92, 0.05, 0.7, z0 - 4, z1 + 3, 4, 1, GLASS);
  }
  onLeft(c, 0.841, 0.08, 0.72, 1, 12, '#ffecb3');
  onRight(c, 0.921, 0.08, 0.68, 1, 12, '#d9c48a');
  onLeft(c, 0.842, 0.34, 0.48, 0, 11, '#37474f');
  onLeft(c, 0.842, 0.05, 0.92, 45, 48, a);
  onRight(c, 0.922, 0.05, 0.84, 45, 48, shade(a, -0.22));
  awning(c, 0.84, 0.05, 0.74, 17, 5, 0.12, 8, a);
  // the big sign on the roof: a shopping bag
  box(c, 0.12, 0.42, 0.54, 0.52, 48, 70, a);
  onWallLeft(c, 0.33, 0.52, 59, () => {
    c.fillStyle = '#ffffff'; c.fillRect(-4.4, -3.6, 8.8, 9.4);
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -3.8, 2.6, Math.PI, 0); c.stroke();
  });
  // the round glass corner over all the floors, with a cap
  cylinder(c, 0.83, 0.75, 0.15, 0, 54, '#5bb8e8');
  const [x, y] = P(0.83, 0.75), rx = 0.15 * TILE_HW * Math.SQRT2;
  for (const z of [15, 31, 47]) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(x, y - z, rx, rx / 2, 0, 0, Math.PI); c.stroke(); }
  cylinder(c, 0.83, 0.75, 0.17, 54, 57, '#ffffff');
  dome(c, 0.83, 0.75, 0.15, 57, 10, a);
  const [fx, fy] = P(0.83, 0.75, 67);
  strokeLine(c, [[fx, fy], [fx, fy - 9]], '#90a4ae', 1.2);
  poly(c, [[fx, fy - 9], [fx + 8, fy - 7], [fx, fy - 4.6]], a);
}

// ---------- the park's third level: a city garden ----------
function drawCityGarden(c, variant) {
  lot(c, 1, 1, '#6cb53c');
  // hedges at the back, paths to a round place in the middle
  box(c, 0.04, 0.04, 0.96, 0.09, 0, 5, '#3f8f34');
  box(c, 0.04, 0.09, 0.09, 0.96, 0, 5, '#3f8f34');
  flat(c, 0.45, 0.09, 0.57, 1, 0.2, '#ecd9ae');
  flat(c, 0.09, 0.45, 1, 0.57, 0.2, '#ecd9ae');
  groundEllipse(c, 0.51, 0.51, 0.35, 0.35, 0.3, '#ecd9ae');
  tree(c, 0.22, 0.24, 0.78, 'oak');
  // the round pavilion on the right
  const pu = 0.83, pv = 0.2;
  cylinder(c, pu, pv, 0.14, 0, 2.5, '#efe9dc');
  const [px, py] = P(pu, pv);
  for (const a of [Math.PI, Math.PI * 0.75, Math.PI * 0.5, Math.PI * 0.25, 0]) { c.fillStyle = '#ffffff'; c.fillRect(px + Math.cos(a) * 7 - 0.7, py + Math.sin(a) * 3.4 - 17, 1.4, 15.5); }
  cone(c, pu, pv, 0.18, 16.5, 12, '#ab47bc');
  // the ring of flowers
  const colours = ['#e91e63', '#ffeb3b', '#ff5722', '#ffffff', '#ab47bc'], ring = (from, to) => {
    for (let k = from; k < to; k++) { const a = k * Math.PI / 14, [x, y] = P(0.51 + Math.cos(a) * 0.42, 0.51 + Math.sin(a) * 0.42, 1); if (Math.abs(Math.cos(a * 2)) > 0.985) continue; dot(c, x, y, 2, colours[(k + variant) % 5]); }
  };
  ring(0, 28);
  // the fountain: two basins and the jets
  cylinder(c, 0.51, 0.51, 0.25, 0, 5, '#d5d0c4');
  groundEllipse(c, 0.51, 0.51, 0.215, 0.215, 5.2, '#4fc3f7');
  cylinder(c, 0.51, 0.51, 0.035, 5, 15, '#e8e4da');
  cylinder(c, 0.51, 0.51, 0.1, 15, 17.5, '#e8e4da');
  groundEllipse(c, 0.51, 0.51, 0.08, 0.08, 17.7, '#81d4fa');
  c.strokeStyle = 'rgba(240,250,255,0.95)'; c.lineWidth = 1.3;
  const [x0, y0] = P(0.51, 0.51, 17);
  for (const [dx, up, down] of [[-9, 14, 10], [-4.5, 19, 14], [4.5, 19, 14], [9, 14, 10]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + dx * 0.6, y0 - up * 1.5, x0 + dx, y0 + down); c.stroke(); }
  strokeLine(c, [[x0, y0], [x0, y0 - 15]], 'rgba(240,250,255,0.95)', 1.6);
  tree(c, 0.17, 0.8, 0.62, variant % 2 ? 'pine' : 'birch');
  tree(c, 0.88, 0.86, 0.42, 'oak');
}

// ---------- the factory's third level: a high-tech plant, without a chimney ----------
function drawHighTech(c) {
  const white = '#f4f8fa', blue = '#1e88e5', pane = '#29b6f6';
  lot(c, 2, 2, '#8cc152');
  flat(c, 0.1, 1.62, 1.95, 1.95, 0.2, '#b4bac0');
  box(c, 0.12, 0.15, 1.88, 1.55, 0, 30, white);
  // one band of glass round the hall, a blue line over it
  onLeft(c, 1.551, 0.12, 1.88, 7, 20, pane);
  onRight(c, 1.881, 0.15, 1.55, 7, 20, '#1f8fc4');
  for (let i = 1; i < 9; i++) onLeft(c, 1.552, 0.12 + i * 0.2 - 0.01, 0.12 + i * 0.2 + 0.01, 7, 20, white);
  for (let i = 1; i < 7; i++) onRight(c, 1.882, 0.15 + i * 0.2 - 0.01, 0.15 + i * 0.2 + 0.01, 7, 20, '#c6d2d9');
  onLeft(c, 1.553, 0.12, 1.88, 24, 27, blue);
  onRight(c, 1.883, 0.15, 1.55, 24, 27, shade(blue, -0.22));
  // the rows of solar panels
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const u0 = 0.72 + i * 0.38, v0 = 0.22 + j * 0.32;
    poly(c, [P(u0, v0, 36), P(u0 + 0.34, v0, 36), P(u0 + 0.34, v0 + 0.25, 31), P(u0, v0 + 0.25, 31)], '#283593');
    strokeLine(c, [P(u0 + 0.17, v0, 36), P(u0 + 0.17, v0 + 0.25, 31)], '#7986cb', 0.8);
    strokeLine(c, [P(u0, v0, 36), P(u0 + 0.34, v0, 36)], '#c5cae9', 1.2);
  }
  // the dish on its foot
  const [x, y] = P(0.4, 0.6, 30);
  poly(c, [[x - 5, y + 2], [x + 5, y + 2], [x + 1.6, y - 13], [x - 1.6, y - 13]], '#90a4ae');
  c.save(); c.translate(x, y - 24); c.rotate(-0.55);
  c.fillStyle = '#b0bec5'; c.beginPath(); c.ellipse(-1.8, 1.6, 18, 13, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, 18, 13, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#dbe4e9'; c.beginPath(); c.ellipse(2, -1.4, 12.5, 8.6, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  strokeLine(c, [[x - 9, y - 18], [x + 9, y - 33], [x + 7, y - 14]], '#78909c', 1.2);
  dot(c, x + 9, y - 33, 2.6, '#e53935');
  // the glass entrance and the trees
  box(c, 0.75, 1.55, 1.2, 1.74, 0, 22, '#4fc3f7', '#e1f5fe');
  onLeft(c, 1.741, 0.88, 1.06, 0, 13, '#263238');
  tree(c, 0.3, 1.78, 0.6, 'oak');
  tree(c, 1.6, 1.8, 0.6, 'birch');
  tree(c, 1.86, 1.78, 0.5, 'oak');
}
