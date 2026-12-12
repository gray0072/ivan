'use strict';

// Sky Hub — art/landscapes.js: a small picture of each country for its card on the New game screen (SPEC.md › Starting the
// game): snowy Swedish pines by a frozen lake with a red cottage; a Norwegian fjord between steep snowy mountains
// with a village at the shore; Finnish lakes with spruce islands and a red sauna on a jetty; an Icelandic lava field
// under moss below a snowy volcano, a colourful house; a Spanish coast with a white town under terracotta roofs and
// palms; a Greek island with white houses, blue domes and a deep blue sea. Drawn in proportions of the canvas, so any
// size works (a card's 16:9 or a square); deterministic. Self-contained (its own colours; loaded before
// render/palette.js). Owner: session 1 · track B.
//
//   LandscapeArt.draw(canvas, country)     fills the whole canvas; country 'se' | 'no' | 'fi' | 'is' | 'es' | 'gr'

const LandscapeArt = (() => {
  const TAU = Math.PI * 2;
  let c, W, H;
  const X = (x) => x * W, Y = (y) => y * H;
  function rand(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function sky(top, low, y1) {
    const g = c.createLinearGradient(0, 0, 0, Y(y1 || 0.7));
    g.addColorStop(0, top); g.addColorStop(1, low);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function shape(pts, fill) {
    c.beginPath(); c.moveTo(X(pts[0][0]), Y(pts[0][1]));
    for (let i = 1; i < pts.length; i++) c.lineTo(X(pts[i][0]), Y(pts[i][1]));
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function rect(x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(X(x), Y(y), X(w), Y(h)); }
  // a band of land from y0 at the left to y1 at the right, rolling, down to the bottom
  function land(y0, y1, amp, seed, fill, bottom) {
    const r = rand(seed), pts = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([t, y0 + (y1 - y0) * t + Math.sin(t * 9 + r() * 2) * amp * 0.5 + (r() - 0.5) * amp]); }
    pts.push([1, bottom || 1.01], [0, bottom || 1.01]);
    shape(pts, fill);
  }
  // a mountain range: peaks [x, y] joined, down to a base line; snow above `snow` (a y) where given
  function range(peaks, base, fill, dark, snow, snowFill) {
    const pts = [[peaks[0][0] - 0.2, base]].concat(peaks, [[peaks[peaks.length - 1][0] + 0.2, base]]);
    shape(pts, fill);
    // the shaded side of each peak
    for (let i = 0; i < peaks.length; i++) {
      const [px, py] = peaks[i], nx = (peaks[i + 1] || [px + 0.15, base])[0];
      shape([[px, py], [Math.min(nx, px + (base - py) * 0.6), base], [px + (base - py) * 0.12, base]], dark);
    }
    if (snow !== undefined) {
      c.save();
      c.beginPath(); c.rect(0, 0, W, Y(snow)); c.clip();
      for (let i = 0; i < peaks.length; i++) {
        const [px, py] = peaks[i], d = (snow - py) * 1.25;
        if (py >= snow) continue;
        shape([[px, py], [px - d * 0.9, snow + 0.02], [px - d * 0.3, snow - 0.01], [px + d * 0.1, snow + 0.015], [px + d * 0.8, snow + 0.01]], snowFill || '#f4f7fa');
      }
      c.restore();
    }
  }
  function sun(x, y, r, col, halo) {
    const g = c.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), Math.min(W, H) * r * 3);
    g.addColorStop(0, halo); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = col; c.beginPath(); c.arc(X(x), Y(y), Math.min(W, H) * r, 0, TAU); c.fill();
  }
  // trees, sized by the canvas height
  function pine(x, y, h, col, snow) {
    const s = Y(h), px = X(x), py = Y(y);
    c.fillStyle = '#4a3426'; c.fillRect(px - s * 0.03, py - s * 0.15, s * 0.06, s * 0.15);
    for (let i = 0; i < 4; i++) {
      const yb = py - s * (0.1 + i * 0.2), w = s * (0.3 - i * 0.06);
      c.fillStyle = col; c.beginPath(); c.moveTo(px, yb - s * 0.34); c.lineTo(px - w, yb); c.lineTo(px + w, yb); c.closePath(); c.fill();
      if (snow) { c.fillStyle = snow; c.beginPath(); c.moveTo(px, yb - s * 0.34); c.lineTo(px - w * 0.55, yb - s * 0.12); c.lineTo(px + w * 0.3, yb - s * 0.16); c.closePath(); c.fill(); c.fillRect(px - w, yb - s * 0.02, w * 1.6, s * 0.025); }
    }
  }
  function birch(x, y, h, leaf) {
    const s = Y(h), px = X(x), py = Y(y);
    c.fillStyle = '#efece4'; c.fillRect(px - s * 0.025, py - s * 0.7, s * 0.05, s * 0.7);
    c.fillStyle = '#2b2b2b'; for (let i = 1; i < 5; i++) c.fillRect(px - s * 0.025, py - s * 0.14 * i, s * 0.035, s * 0.015);
    c.fillStyle = leaf; c.beginPath(); c.ellipse(px, py - s * 0.75, s * 0.2, s * 0.3, 0, 0, TAU); c.fill();
  }
  function palm(x, y, h) {
    const s = Y(h), px = X(x), py = Y(y), tx = px + s * 0.12, ty = py - s;
    c.strokeStyle = '#7a5a3a'; c.lineWidth = s * 0.05; c.lineCap = 'round';
    c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px - s * 0.05, py - s * 0.5, tx, ty); c.stroke();
    c.strokeStyle = '#3f7a33'; c.lineWidth = s * 0.045;
    for (let i = 0; i < 7; i++) { const a = -Math.PI + (i / 6) * Math.PI; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * s * 0.25, ty - s * 0.12, tx + Math.cos(a) * s * 0.4, ty + Math.abs(Math.sin(a)) * s * 0.05 + s * 0.12); c.stroke(); }
  }
  function olive(x, y, h) {
    const s = Y(h), px = X(x), py = Y(y);
    c.fillStyle = '#6d5a44'; c.fillRect(px - s * 0.05, py - s * 0.4, s * 0.1, s * 0.4);
    c.fillStyle = '#7d8a55'; c.beginPath(); c.ellipse(px, py - s * 0.55, s * 0.45, s * 0.28, 0, 0, TAU); c.fill();
    c.fillStyle = '#a3ad7a'; c.beginPath(); c.ellipse(px - s * 0.12, py - s * 0.65, s * 0.25, s * 0.14, 0, 0, TAU); c.fill();
  }
  function cypress(x, y, h) {
    const s = Y(h), px = X(x), py = Y(y);
    c.fillStyle = '#2d4a2a'; c.beginPath(); c.moveTo(px, py - s); c.quadraticCurveTo(px - s * 0.2, py - s * 0.4, px - s * 0.06, py); c.lineTo(px + s * 0.06, py); c.quadraticCurveTo(px + s * 0.2, py - s * 0.4, px, py - s); c.fill();
  }
  // a house seen from the side: walls, a gable roof (or flat), a door and windows
  function house(x, y, w, h, wall, roof, o) {
    o = o || {};
    const px = X(x), py = Y(y), pw = X(w), ph = Y(h);
    c.fillStyle = wall; c.fillRect(px, py - ph, pw, ph);
    if (o.side) { c.fillStyle = o.side; c.fillRect(px + pw, py - ph, pw * 0.4, ph); }
    if (roof && !o.flat) {
      c.fillStyle = roof; c.beginPath(); c.moveTo(px - pw * 0.06, py - ph); c.lineTo(px + pw / 2, py - ph - ph * (o.pitch || 0.55)); c.lineTo(px + pw * 1.06, py - ph); c.closePath(); c.fill();
      if (o.side) { c.fillStyle = o.roofSide || roof; c.beginPath(); c.moveTo(px + pw / 2, py - ph - ph * (o.pitch || 0.55)); c.lineTo(px + pw * 0.9, py - ph - ph * (o.pitch || 0.55)); c.lineTo(px + pw * 1.46, py - ph); c.lineTo(px + pw * 1.06, py - ph); c.closePath(); c.fill(); }
    }
    if (o.trim) { c.fillStyle = o.trim; c.fillRect(px, py - ph, pw * 0.06, ph); c.fillRect(px + pw * 0.94, py - ph, pw * 0.06, ph); }
    c.fillStyle = o.win || '#33404c';
    const nw = o.windows || 2;
    for (let i = 0; i < nw; i++) c.fillRect(px + pw * (0.15 + i * 0.7 / nw), py - ph * 0.72, pw * 0.16, ph * 0.28);
    if (o.door) { c.fillStyle = o.door; c.fillRect(px + pw * 0.7, py - ph * 0.5, pw * 0.16, ph * 0.5); }
  }
  // the light shimmer on water: short horizontal strokes
  function shimmer(y0, y1, col, n, seed) {
    const r = rand(seed); c.fillStyle = col;
    for (let i = 0; i < n; i++) { const y = y0 + r() * (y1 - y0), x = r(); c.fillRect(X(x), Y(y), X(0.02 + r() * 0.05), Math.max(1, Y(0.004))); }
  }

  // ---------- the countries ----------
  const DRAW = {
    se() {
      sky('#8fb3d6', '#f3d9c4', 0.62);
      sun(0.78, 0.5, 0.05, '#fff0d0', 'rgba(255,220,180,0.55)');
      land(0.55, 0.52, 0.02, 3, '#5f7e8a');
      for (let i = 0; i < 26; i++) pine(i / 25, 0.58 + (i % 3) * 0.005, 0.12 + (i % 4) * 0.02, '#2d4a3a', '#e8eef3');
      land(0.6, 0.6, 0.004, 5, '#c9dbe6');
      shimmer(0.62, 0.68, 'rgba(255,255,255,0.7)', 18, 7);
      land(0.7, 0.66, 0.03, 9, '#eef2f6');
      land(0.84, 0.8, 0.02, 11, '#f7f9fb');
      house(0.17, 0.79, 0.2, 0.16, '#8e2a1e', '#f4f7fa', { trim: '#f4f1ea', win: '#ffd98a', door: '#f4f1ea', windows: 2, side: '#6e2018', roofSide: '#e3e9ee' });
      c.fillStyle = '#6d5a50'; c.fillRect(X(0.33), Y(0.55), X(0.025), Y(0.1));
      c.fillStyle = 'rgba(230,236,240,0.7)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(X(0.35 + i * 0.03), Y(0.52 - i * 0.05), Y(0.025 + i * 0.01), 0, TAU); c.fill(); }
      for (const [x, h] of [[0.05, 0.4], [0.62, 0.34], [0.74, 0.44], [0.88, 0.38], [0.97, 0.3]]) pine(x, 0.92, h, '#24402f', '#f4f7fa');
    },
    no() {
      sky('#6f9cc9', '#dbe7ef', 0.5);
      range([[0.38, 0.28], [0.5, 0.36], [0.6, 0.3], [0.72, 0.38]], 0.62, '#6c7c8a', '#55636f', 0.4, '#eef3f7');
      range([[-0.05, 0.08], [0.12, 0.14], [0.28, 0.32], [0.36, 0.62]], 0.8, '#4e5f55', '#3c4a42', 0.26);
      range([[0.66, 0.62], [0.78, 0.18], [0.92, 0.1], [1.06, 0.2]], 0.8, '#4b5c52', '#39463f', 0.24);
      shape([[0.3, 0.6], [0.72, 0.6], [0.9, 1], [0.1, 1]], '#2f5a7a');
      shape([[0.42, 0.6], [0.6, 0.6], [0.66, 1], [0.34, 1]], '#3b6d90');
      shimmer(0.62, 0.95, 'rgba(220,235,245,0.55)', 24, 13);
      land(0.88, 0.84, 0.02, 17, '#5f8a48');
      const hs = [[0.08, '#8e2a1e'], [0.17, '#f0ece2'], [0.26, '#8e2a1e'], [0.68, '#e0bf62'], [0.78, '#8e2a1e'], [0.88, '#f0ece2']];
      for (const [x, wall] of hs) house(x, 0.9, 0.07, 0.06, wall, '#34373b', { trim: '#f4f1ea', windows: 1 });
      shape([[0.47, 0.78], [0.55, 0.78], [0.54, 0.8], [0.48, 0.8]], '#f4f4f0');
      rect(0.495, 0.765, 0.02, 0.016, '#c8382c');
    },
    fi() {
      sky('#a7c4e0', '#f6e6c8', 0.55);
      sun(0.3, 0.46, 0.04, '#fff6dc', 'rgba(255,230,190,0.5)');
      land(0.5, 0.5, 0.01, 19, '#355f80');
      for (const [x0, x1, y] of [[0.05, 0.3, 0.5], [0.45, 0.6, 0.52], [0.72, 0.98, 0.49]]) {
        shape([[x0, y + 0.02], [x1, y + 0.02], [x1 - 0.02, y + 0.035], [x0 + 0.02, y + 0.035]], '#2b4a32');
        for (let x = x0 + 0.02; x < x1; x += 0.025) pine(x, y + 0.025, 0.07 + ((x * 97) % 1) * 0.04, '#1f3a28');
      }
      shimmer(0.56, 0.78, 'rgba(255,240,210,0.6)', 26, 23);
      land(0.78, 0.74, 0.03, 29, '#557a3e');
      shape([[0.58, 0.79], [0.8, 0.79], [0.8, 0.805], [0.58, 0.805]], '#8a6a4a');
      house(0.72, 0.8, 0.13, 0.1, '#8e2a1e', '#34373b', { trim: '#f4f1ea', door: '#f4f1ea', windows: 1 });
      for (const [x, h] of [[0.06, 0.36], [0.16, 0.42], [0.28, 0.3], [0.94, 0.4]]) pine(x, 0.95, h, '#1d3626');
      for (const [x, h] of [[0.4, 0.32], [0.5, 0.27], [0.88, 0.3]]) birch(x, 0.95, h, '#7fa94f');
    },
    is() {
      sky('#8aa6bf', '#e6ebee', 0.55);
      range([[0.05, 0.4], [0.3, 0.2], [0.42, 0.18], [0.6, 0.36], [0.85, 0.3], [1.05, 0.38]], 0.6, '#4a4d55', '#3a3c42', 0.3, '#f2f5f8');
      land(0.58, 0.56, 0.02, 31, '#6d8656');
      land(0.66, 0.63, 0.04, 37, '#2e2d2f');
      const r = rand(41);
      for (let i = 0; i < 40; i++) { const x = r(), y = 0.66 + r() * 0.3; c.fillStyle = r() < 0.6 ? '#7f9a5a' : '#5f7a46'; c.beginPath(); c.ellipse(X(x), Y(y), X(0.02 + r() * 0.04), Y(0.012 + r() * 0.015), 0, 0, TAU); c.fill(); }
      land(0.88, 0.86, 0.02, 43, '#6b8a50');
      house(0.62, 0.72, 0.12, 0.08, '#f0ece2', '#c8382c', { windows: 2, door: '#2f6fb3' });
      house(0.76, 0.72, 0.05, 0.11, '#f0ece2', '#c8382c', { windows: 1, pitch: 0.9 });
      c.fillStyle = '#c8382c'; c.beginPath(); c.moveTo(X(0.785), Y(0.5)); c.lineTo(X(0.765), Y(0.61)); c.lineTo(X(0.805), Y(0.61)); c.fill();
    },
    es() {
      sky('#4d97d6', '#d9eef8', 0.5);
      sun(0.82, 0.18, 0.06, '#fff4c8', 'rgba(255,244,200,0.6)');
      land(0.5, 0.5, 0.002, 47, '#2f86b0');
      shimmer(0.52, 0.7, 'rgba(255,255,255,0.65)', 28, 53);
      land(0.36, 0.5, 0.03, 59, '#b39a6a', 0.72);
      shape([[0, 0.72], [0.62, 0.68], [0.68, 0.76], [0, 0.8]], '#ead6a4');
      const r = rand(61);
      for (let i = 0; i < 18; i++) {
        const x = 0.02 + (i % 9) * 0.065 + r() * 0.02, y = 0.5 + Math.floor(i / 9) * 0.1 - x * 0.12 + 0.05;
        house(x, y, 0.055, 0.045, r() < 0.8 ? '#f6f2ea' : '#efdcbc', '#c0603a', { windows: 1, pitch: 0.35, side: '#ddd6c8', roofSide: '#a54d2e' });
      }
      land(0.86, 0.82, 0.02, 67, '#c9b27a');
      for (const [x, h] of [[0.72, 0.36], [0.82, 0.3], [0.93, 0.38]]) palm(x, 0.9, h);
      cypress(0.08, 0.94, 0.24);
    },
    gr() {
      sky('#3f8fd6', '#d3e9f5', 0.45);
      sun(0.15, 0.16, 0.05, '#fff6d4', 'rgba(255,246,212,0.5)');
      land(0.46, 0.46, 0.002, 71, '#1f7fb8');
      shape([[0, 0.6], [1, 0.6], [1, 1], [0, 1]], '#145f96');
      shimmer(0.48, 0.95, 'rgba(255,255,255,0.5)', 30, 73);
      shape([[0.3, 0.95], [0.42, 0.42], [0.55, 0.32], [0.68, 0.38], [0.82, 0.55], [1.02, 0.7], [1.02, 0.95]], '#bdb39c');
      const r = rand(79);
      for (let i = 0; i < 16; i++) {
        const x = 0.42 + (i % 5) * 0.08 + r() * 0.02, y = 0.46 + Math.floor(i / 5) * 0.1 + Math.abs(x - 0.58) * 0.25;
        house(x, y, 0.06, 0.05, '#fbfbf8', null, { flat: true, windows: 1, win: '#1f5fa8', side: '#e2e4e6' });
      }
      // the church: a white drum under a blue dome
      rect(0.53, 0.33, 0.07, 0.07, '#fbfbf8');
      c.fillStyle = '#1f5fa8'; c.beginPath(); c.ellipse(X(0.565), Y(0.33), X(0.035), Y(0.05), 0, Math.PI, 0); c.fill();
      rect(0.562, 0.24, 0.006, 0.04, '#f2c230');
      land(0.9, 0.86, 0.02, 83, '#a49a6a');
      olive(0.12, 0.93, 0.22); olive(0.24, 0.95, 0.17); cypress(0.92, 0.96, 0.26);
      c.fillStyle = '#f4f4f0'; c.beginPath(); c.moveTo(X(0.2), Y(0.62)); c.lineTo(X(0.27), Y(0.62)); c.lineTo(X(0.25), Y(0.645)); c.lineTo(X(0.215), Y(0.645)); c.fill();
    }
  };

  function draw(canvas, country) {
    c = canvas.getContext('2d'); W = canvas.width; H = canvas.height;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    (DRAW[country] || DRAW.se)();
    c.restore();
  }
  return { draw };
})();
