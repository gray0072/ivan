'use strict';

// City Builder — how a festival looks (session F1; data/festivals.js names the `look`): stalls, bunting and people who dance in front of
// the place, the notes and the beams of a concert, balloons over the fair, the fireworks of City Day. Pure drawing in world px, moved by the city's time `t`
// alone, so a stopped city stands still and nothing is kept between frames. render/render.js calls both functions only while a festival
// goes on and its place is on the screen; without one this file costs nothing.

const FestivalLook = (() => {
  const COLORS = ['#ff5252', '#ffd740', '#40c4ff', '#69f0ae', '#ff80ab', '#b388ff'];
  const REACH = 0.22;                          // tiles in front of the lot: the pavement, not the lane
  const POLE = 25;                             // px: how high the bunting hangs
  const EVERY = 2.6;                           // s between two rockets of one place

  // the two edges of the lot that are seen: from the left corner to the near one, from the near one to the right
  function edges(b, d) {
    const u = b.x + d.w + REACH, v = b.y + d.h + REACH;
    return [[b.x, v, u, v, d.w], [u, v, u, b.y, d.h]];
  }
  function person(c, x, y, color, hop) {
    c.fillStyle = 'rgba(0,0,0,0.2)';
    c.beginPath(); c.ellipse(x, y, 2.6, 1.2, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = color;
    c.fillRect(x - 1.7, y - 6 - hop, 3.4, 5.4);
    c.fillStyle = '#ffd9b3';
    c.beginPath(); c.arc(x, y - 7.8 - hop, 2, 0, Math.PI * 2); c.fill();
  }
  // a table under a striped roof
  function stall(c, x, y, color) {
    c.fillStyle = '#8d6e63'; c.fillRect(x - 6.5, y - 6, 13, 6);
    c.fillStyle = '#5d4037'; c.fillRect(x - 6.5, y - 14, 1, 14); c.fillRect(x + 5.5, y - 14, 1, 14);
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k % 2 ? '#ffffff' : color;
      c.beginPath(); c.moveTo(x - 4 + k * 2, y - 20); c.lineTo(x - 2 + k * 2, y - 20); c.lineTo(x - 4 + k * 4, y - 12.5); c.lineTo(x - 8 + k * 4, y - 12.5); c.closePath(); c.fill();
    }
  }
  // flags on a cord from pole to pole
  function bunting(c, x0, y0, x1, y1, n, t) {
    const sag = (p) => 9 * 4 * p * (1 - p);
    c.strokeStyle = '#6d4c41'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y0 - POLE); c.moveTo(x1, y1); c.lineTo(x1, y1 - POLE); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x0, y0 - POLE); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - POLE + 18, x1, y1 - POLE); c.stroke();
    for (let k = 0; k < n; k++) {
      const p = (k + 0.5) / n, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - POLE + sag(p), w = Math.sin(t * 3 + k) * 1.2;
      c.fillStyle = COLORS[k % COLORS.length];
      c.beginPath(); c.moveTo(x - 2.4, y); c.lineTo(x + 2.4, y); c.lineTo(x + w, y + 5.5); c.closePath(); c.fill();
    }
  }

  // what stands before the place; far: the map is zoomed out so much that a person is a dot
  function ground(c, b, d, look, t, far) {
    edges(b, d).forEach(([u0, v0, u1, v1, len], e) => {
      const [x0, y0] = P(u0, v0), [x1, y1] = P(u1, v1);
      if (!far) for (let k = 0, n = len * 3; k < n; k++) {
        const p = (k + 0.5) / n, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p;
        if (look === 'stalls' ? k % 3 === 1 : k % 6 === 1) stall(c, x, y, COLORS[(k + e) % 2 ? 0 : 2]);
        else person(c, x + Math.sin(k * 5) * 2, y + 2 + Math.cos(k * 3) * 2, COLORS[(k * 5 + e) % 6], Math.abs(Math.sin(t * 5 + k * 1.7 + e)) * 3);
      }
      bunting(c, x0, y0, x1, y1, len * 5, t);
    });
  }

  function note(c, x, y, s) {
    c.beginPath(); c.ellipse(x, y, 3.2 * s, 2.3 * s, -0.4, 0, Math.PI * 2); c.fill();
    c.fillRect(x + 2 * s, y - 11 * s, 1.3 * s, 11 * s);
    c.beginPath(); c.moveTo(x + 2 * s, y - 11 * s); c.quadraticCurveTo(x + 8 * s, y - 8 * s, x + 6 * s, y - 4 * s); c.quadraticCurveTo(x + 6 * s, y - 7 * s, x + 2 * s, y - 7.5 * s); c.closePath(); c.fill();
  }
  // what is over it: z the height of the place
  // (m: how much larger it is drawn, so that it is seen over the roofs when the map is zoomed out)
  function sky(c, b, d, look, t, z, m) {
    const [X, Y] = P(b.x + d.w / 2, b.y + d.h / 2, z);
    c.save();
    c.translate(X, Y); c.scale(m, m);
    const x = 0, y = 0;
    if (look === 'stalls') for (let k = 0; k < 9; k++) {      // balloons let go
      const ph = (t * 0.13 + k / 9) % 1, bx = x + ((k * 37) % 9 - 4) * 9 + Math.sin(t * 1.1 + k * 2) * 7, by = y + 8 - ph * 120;
      c.globalAlpha = Math.min(1, (1 - ph) * 3, ph * 8);
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(bx, by + 6); c.quadraticCurveTo(bx + 3, by + 11, bx, by + 17); c.stroke();
      c.fillStyle = COLORS[k % 6];
      c.beginPath(); c.ellipse(bx, by, 5, 6.2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath(); c.ellipse(bx - 1.6, by - 2.2, 1.3, 1.9, 0.5, 0, Math.PI * 2); c.fill();
    }
    if (look === 'stage') {
      for (let k = 0; k < 4; k++) {                      // the beams
        const a = Math.sin(t * 0.9 + k * 1.9) * 0.6, tx = x + Math.sin(a) * 130, ty = y - Math.cos(a) * 130;
        c.globalAlpha = 0.34;
        c.fillStyle = COLORS[(k * 2 + 1) % 6];
        c.beginPath(); c.moveTo(x + (k - 1.5) * 14, y + 8); c.lineTo(tx - 13, ty); c.lineTo(tx + 13, ty); c.closePath(); c.fill();
      }
      for (let k = 0; k < 7; k++) {
        const ph = (t * 0.22 + k / 7) % 1;
        c.globalAlpha = Math.min(1, (1 - ph) * 2, ph * 6);
        c.fillStyle = COLORS[k % 6];
        note(c, x + (k - 3) * 16 + Math.sin(t * 2 + k * 2) * 6, y - 4 - ph * 80, 1.6);
      }
    }
    if (look === 'fireworks') for (let j = 0; j < 3; j++) {
      const s = t / EVERY + j / 3, n = Math.floor(s), ph = s - n, seed = (n * 7 + j * 13) % 97;
      const bx = x + ((seed * 37) % 100 - 50) * 1.5, by = y - 70 - (seed * 53) % 45, color = COLORS[(n + j * 2) % 6];
      if (ph < 0.3) {                                   // the rocket
        c.globalAlpha = 1; c.fillStyle = '#fff3c4';
        c.fillRect(bx - 1, y + (by - y) * (ph / 0.3), 2, 9);
        continue;
      }
      const q = (ph - 0.3) / 0.7, r = 46 * (1 - Math.pow(1 - q, 3));
      c.globalAlpha = Math.min(1, (1 - q) * 1.8);
      for (const [part, col] of [[1, color], [0.55, '#ffffff']]) {
        c.fillStyle = col;
        c.beginPath();
        for (let k = 0; k < 18; k++) {
          const a = (k + part) / 18 * Math.PI * 2, px = bx + Math.cos(a) * r * part, py = by + Math.sin(a) * r * part + 16 * q * q, w = 3 * (1 - q * 0.6);
          c.moveTo(px + w, py); c.arc(px, py, w, 0, Math.PI * 2);
        }
        c.fill();
      }
    }
    c.restore();
  }

  // the part of the world each of them touches: [x0, y0, x1, y1]
  function boxOf(b, d, z, m) {
    const [l] = P(b.x - REACH, b.y + d.h + REACH), [r] = P(b.x + d.w + REACH, b.y - REACH), y1 = (b.x + b.y + d.w + d.h + 2 * REACH) * TILE_HH, y0 = (b.x + b.y + Math.min(d.w, d.h)) * TILE_HH - POLE - 8;
    return { ground: [l - 8, y0, r + 8, y1 + 8], sky: [(l + r) / 2 - 145 * m, y1 - z - 200 * m, (l + r) / 2 + 145 * m, y1] };
  }
  return { ground, sky, boxOf };
})();
