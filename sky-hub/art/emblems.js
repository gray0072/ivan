'use strict';

// Sky Hub — art/emblems.js: the airlines' emblems, simplified drawings made for the game (never copied logos), on the
// fin of an aircraft on the map (render/aircraft.js turns the canvas into the fin's plane) and as a card's logo on
// the screens. An emblem is data in the airline's livery (data/airlines.js, spec/contracts.md § 6), in the format of
// arlanda-rising/art/emblems.js, extended with more kinds:
//
//   ['text', letters, colour, style]    letters; style 'italic' (default, heavy italic), 'plain', 'lower' (round,
//                                       lower case), 'serif'
//   ['circle', disc, letters, colour]   letters in a disc
//   ['ring', colour, letters]           a ring with a bird in flight in it (or the letters)
//   ['hero', face, background]          a portrait drawn as a face and shoulders ("tail heroes")
//   ['flag', code]                      a flag: 'ae' (the UAE), or a Nordic cross 'se' 'no' 'fi' 'is' 'dk', 'gr'
//   ['bands', [c1, c2, …]]              bands sweeping up and back across the fin (the fin's own colour between)
//   ['bird', colour]                    a gull with its wings raised
//   ['harp', colour]                    a harp: a curved frame and its strings
//   ['oryx', colour]                    an antelope's head with long curved horns
//   ['swoosh', colour]                  a wing-like curved stroke with a star of light at its tip
//   ['sun', colour]                     a disc with eight short rays
//   ['star', colour]                    a five-pointed star
//   ['wave', colour]                    two waves
//   ['chevron', colour]                 two chevrons pointing up
//   ['peak', colour]                    a mountain with a smaller one beside it
//   (a `circle` with no letters, ['circle', disc, '', ''], is a plain disc)
//
// Copied from arlanda-rising/art/emblems.js and extended. Purely visual. Owner: session 2 · art track.
//
//   EmblemArt.draw(c, emblem, x, y, size)    the emblem centred at (x, y), about `size` tall (contracts § 6)
//   EmblemArt.drawOnFin(c, emblem, size, maxW)  at the origin, made smaller to fit `maxW` wide (render/aircraft.js)
//   EmblemArt.logo(c, livery, x, y, size)    a card's square logo: the fin's colour, the emblem, the cheatline
//   EmblemArt.url(livery, size)              that logo as an image URL (cached by the livery's object)

const EmblemArt = (() => {
  const TAU = Math.PI * 2;
  const FLAGS = {
    se: ['#006aa7', '#fecc00'], no: ['#ba0c2f', '#ffffff', '#00205b'], fi: ['#ffffff', '#002f6c'],
    is: ['#02529c', '#ffffff', '#dc1e35'], dk: ['#c8102e', '#ffffff']
  };

  function font(c, weight, size, family) { c.font = weight + ' ' + size + 'px ' + (family || 'Arial, sans-serif'); }

  // the emblem at the origin, about `size` tall; maxW limits its width (on a fin)
  function drawOnFin(c, e, size, maxW) {
    if (!e || !e.length) return;
    const k = e[0];
    c.save();
    if (k === 'text') {
      const style = e[3] || 'italic', str = String(e[1]);
      c.fillStyle = e[2];
      const fam = style === 'serif' ? 'Georgia, "Times New Roman", serif' : 'Arial, sans-serif';
      const weight = style === 'italic' ? 'italic 900' : style === 'lower' ? '700' : '900';
      // one or two letters stand tall; a word is set smaller so it fits
      const s = str.length > 3 ? size * 0.62 : str.length > 1 ? size * 0.78 : size;
      font(c, weight, s, fam);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(str).width + (style === 'italic' ? s * 0.2 : 0), max = Math.min(size * 2.4, maxW || Infinity);
      if (w > max) c.scale(max / w, max / w);
      c.fillText(str, 0, s * 0.04);
    } else if (k === 'circle') {
      if (maxW && size * 1.4 > maxW) { const f = maxW / (size * 1.4); c.scale(f, f); }
      c.fillStyle = e[1];
      c.beginPath(); c.arc(0, 0, size * 0.7, 0, TAU); c.fill();
      c.fillStyle = e[3];
      font(c, '900', size * 0.62);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(e[2], 0, size * 0.04);
    } else if (k === 'ring') {
      if (maxW && size * 1.4 > maxW) { const f = maxW / (size * 1.4); c.scale(f, f); }
      c.strokeStyle = e[1]; c.lineWidth = size * 0.09;
      c.beginPath(); c.arc(0, 0, size * 0.62, 0, TAU); c.stroke();
      if (e[2]) {
        c.fillStyle = e[1]; font(c, '900', size * 0.5); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(e[2], 0, size * 0.03);
      } else bird(c, e[1], size * 0.82, 0.07);
    } else if (k === 'hero') {
      if (e[2]) { c.fillStyle = e[2]; c.fillRect(-size, -size, size * 2, size * 2); }
      c.fillStyle = e[1];
      c.beginPath(); c.ellipse(0, -size * 0.12, size * 0.3, size * 0.38, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0, size * 0.66, size * 0.64, size * 0.36, 0, Math.PI, 0); c.fill();
      c.fillStyle = 'rgba(50,35,30,0.55)';
      c.beginPath(); c.ellipse(0, -size * 0.4, size * 0.33, size * 0.16, 0, Math.PI, 0); c.fill();
    } else if (k === 'flag') {
      flag(c, e[1] || 'ae', size);
    } else if (k === 'bands') {
      // diagonal bands sweeping up and back (towards −x): drawn big, the fin's outline clips them
      const cols = e[1] || [];
      const n = cols.length, bw = size * 0.34;
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * bw * 1.25;
        c.fillStyle = cols[i];
        c.beginPath();
        c.moveTo(-size * 2, off + size * 1.3); c.lineTo(size * 2, off - size * 0.9);
        c.lineTo(size * 2, off - size * 0.9 + bw); c.lineTo(-size * 2, off + size * 1.3 + bw);
        c.closePath(); c.fill();
      }
    } else if (k === 'bird') {
      bird(c, e[1], size, 0.12);
    } else if (k === 'harp') {
      if (maxW && size * 0.9 > maxW) { const f = maxW / (size * 0.9); c.scale(f, f); }
      const s = size;
      c.strokeStyle = e[1]; c.fillStyle = e[1]; c.lineCap = 'round';
      // the pillar, the curved neck, the sound box
      c.lineWidth = s * 0.1;
      c.beginPath(); c.moveTo(-s * 0.3, -s * 0.42); c.lineTo(-s * 0.3, s * 0.45); c.stroke();
      c.beginPath(); c.moveTo(-s * 0.3, -s * 0.42); c.quadraticCurveTo(s * 0.05, -s * 0.2, s * 0.36, -s * 0.48); c.stroke();
      c.beginPath(); c.moveTo(s * 0.36, -s * 0.48); c.quadraticCurveTo(s * 0.3, s * 0.1, -s * 0.3, s * 0.45); c.stroke();
      c.lineWidth = s * 0.035;
      for (let i = 1; i <= 4; i++) {
        const x = -s * 0.3 + i * s * 0.12;
        c.beginPath(); c.moveTo(x, -s * 0.38 + i * s * 0.02 - (i > 2 ? (i - 2) * s * 0.06 : 0)); c.lineTo(x, s * 0.45 - i * s * 0.14); c.stroke();
      }
    } else if (k === 'oryx') {
      const s = size;
      c.fillStyle = e[1]; c.strokeStyle = e[1]; c.lineCap = 'round';
      // the head (a tapering shape towards the muzzle), the neck, two long horns sweeping back
      c.beginPath();
      c.moveTo(-s * 0.05, -s * 0.12); c.quadraticCurveTo(s * 0.32, -s * 0.06, s * 0.42, s * 0.16);
      c.lineTo(s * 0.34, s * 0.24); c.quadraticCurveTo(s * 0.12, s * 0.16, -s * 0.02, s * 0.2);
      c.lineTo(-s * 0.2, s * 0.55); c.lineTo(-s * 0.36, s * 0.5); c.quadraticCurveTo(-s * 0.24, s * 0.1, -s * 0.05, -s * 0.12);
      c.fill();
      c.lineWidth = s * 0.06;
      for (const d of [0, 0.09]) {
        c.beginPath(); c.moveTo(-s * 0.02 + d, -s * 0.08); c.quadraticCurveTo(-s * 0.2 + d, -s * 0.4, -s * 0.5 + d, -s * 0.52); c.stroke();
      }
    } else if (k === 'swoosh') {
      const s = size;
      c.fillStyle = e[1];
      c.beginPath();
      c.moveTo(-s * 0.55, s * 0.4);
      c.quadraticCurveTo(-s * 0.05, s * 0.25, s * 0.42, -s * 0.38);
      c.quadraticCurveTo(0, s * 0.05, -s * 0.55, s * 0.4);
      c.fill();
      // a four-pointed star of light at the tip
      const x = s * 0.36, y = -s * 0.42, r = s * 0.2, q = r * 0.22;
      c.beginPath();
      c.moveTo(x, y - r); c.lineTo(x + q, y - q); c.lineTo(x + r, y); c.lineTo(x + q, y + q);
      c.lineTo(x, y + r); c.lineTo(x - q, y + q); c.lineTo(x - r, y); c.lineTo(x - q, y - q);
      c.closePath(); c.fill();
    } else if (k === 'sun') {
      // a disc with eight short rays
      const s = size;
      c.fillStyle = e[1]; c.strokeStyle = e[1]; c.lineCap = 'round'; c.lineWidth = s * 0.1;
      c.beginPath(); c.arc(0, 0, s * 0.24, 0, TAU); c.fill();
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        c.beginPath(); c.moveTo(Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36); c.lineTo(Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52); c.stroke();
      }
    } else if (k === 'star') {
      // a five-pointed star
      const r = size * 0.55, r2 = r * 0.42;
      c.fillStyle = e[1];
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : r;
        if (i) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath(); c.fill();
    } else if (k === 'wave') {
      // two waves
      const s = size;
      c.strokeStyle = e[1]; c.lineCap = 'round'; c.lineWidth = s * 0.13;
      for (const dy of [-0.16, 0.16]) {
        c.beginPath(); c.moveTo(-s * 0.5, s * dy);
        c.bezierCurveTo(-s * 0.3, s * (dy - 0.22), -s * 0.15, s * (dy - 0.22), 0, s * dy);
        c.bezierCurveTo(s * 0.15, s * (dy + 0.22), s * 0.3, s * (dy + 0.22), s * 0.5, s * dy);
        c.stroke();
      }
    } else if (k === 'chevron') {
      // two chevrons pointing up
      const s = size;
      c.strokeStyle = e[1]; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.lineWidth = s * 0.15;
      for (const dy of [-0.12, 0.2]) {
        c.beginPath(); c.moveTo(-s * 0.46, s * (dy + 0.26)); c.lineTo(0, s * (dy - 0.12)); c.lineTo(s * 0.46, s * (dy + 0.26)); c.stroke();
      }
    } else if (k === 'peak') {
      // a mountain with a smaller one beside it
      const s = size;
      c.fillStyle = e[1];
      c.beginPath(); c.moveTo(-s * 0.55, s * 0.34); c.lineTo(-s * 0.12, -s * 0.4); c.lineTo(s * 0.3, s * 0.34); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(s * 0.08, s * 0.34); c.lineTo(s * 0.34, -s * 0.06); c.lineTo(s * 0.6, s * 0.34); c.closePath(); c.fill();
    }
    c.restore();
  }

  // a gull with its wings raised: two curved wings meeting at the body
  function bird(c, col, size, thick) {
    const s = size * 0.5;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-s, -s * 0.25);
    c.quadraticCurveTo(-s * 0.45, -s * 0.55, 0, s * 0.18);
    c.quadraticCurveTo(s * 0.45, -s * 0.55, s, -s * 0.25);
    c.quadraticCurveTo(s * 0.45, -s * (0.55 - thick * 4), 0, s * (0.18 + thick * 3));
    c.quadraticCurveTo(-s * 0.45, -s * (0.55 - thick * 4), -s, -s * 0.25);
    c.closePath(); c.fill();
  }

  function flag(c, code, size) {
    const w = size * 1.5, h = size;
    c.save(); c.translate(-w / 2, -h / 2);
    if (code === 'ae') {
      c.fillStyle = '#c8102e'; c.fillRect(0, 0, w * 0.26, h);
      [['#00843d', 0], ['#ffffff', 1], ['#1a1a1a', 2]].forEach(([col, i]) => { c.fillStyle = col; c.fillRect(w * 0.26, i * h / 3, w * 0.74, h / 3 + 0.05 * h); });
    } else if (code === 'gr') {
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#0d5eaf'; c.fillRect(0, i * h / 9, w, h / 9 + 0.01 * h); }
      c.fillStyle = '#0d5eaf'; c.fillRect(0, 0, w * 0.37, h * 5 / 9);
      c.fillStyle = '#ffffff'; c.fillRect(0, h * 2 / 9, w * 0.37, h / 9); c.fillRect(w * 0.37 / 2 - h / 18, 0, h / 9, h * 5 / 9);
    } else {
      const f = FLAGS[code] || FLAGS.se, x = w * 0.36, t = h * 0.2;
      c.fillStyle = f[0]; c.fillRect(0, 0, w, h);
      c.fillStyle = f[1]; c.fillRect(x - t / 2, 0, t, h); c.fillRect(0, h / 2 - t / 2, w, t);
      if (f[2]) { const t2 = t * 0.5; c.fillStyle = f[2]; c.fillRect(x - t2 / 2, 0, t2, h); c.fillRect(0, h / 2 - t2 / 2, w, t2); }
    }
    c.restore();
  }

  // contracts § 6: the emblem centred at (x, y), about `size` tall; the kinds that fill a fin (bands, a portrait) are
  // cut to a box 1.6 × size wide and 1.2 × size tall
  function draw(c, emblem, x, y, size) {
    c.save();
    c.translate(x, y);
    if (emblem && (emblem[0] === 'bands' || emblem[0] === 'hero')) { c.beginPath(); c.rect(-size * 0.8, -size * 0.6, size * 1.6, size * 1.2); c.clip(); }
    drawOnFin(c, emblem, size);
    c.restore();
  }

  function round(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  // a card's logo: a rounded square in the fin's colour with the emblem, the cheatline under it; (x, y) the top left
  function logo(c, livery, x, y, size) {
    const lv = livery || {}, n = size, tail = lv.tail || '#f4f5f6';
    c.save();
    round(c, x, y, n, n, n * 0.18);
    c.fillStyle = tail; c.fill();
    c.save(); c.clip();
    const line = lv.line && lv.line !== tail ? lv.line : lv.belly && lv.belly !== tail ? lv.belly : null;
    if (line) { c.fillStyle = line; c.fillRect(x, y + n * 0.78, n, n * 0.1); }
    if (lv.emblem) {
      c.translate(x + n / 2, y + n * 0.44);
      if (lv.emblem[0] === 'bands' || lv.emblem[0] === 'hero') { c.beginPath(); c.rect(-n / 2, -n * 0.44, n, n); c.clip(); }
      drawOnFin(c, lv.emblem, n * 0.42, n * 0.86);
    }
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = Math.max(1, n / 40);
    round(c, x + 0.5, y + 0.5, n - 1, n - 1, n * 0.18); c.stroke();
    c.restore();
  }
  const cache = new WeakMap();
  function url(livery, size) {
    size = size || 64;
    let m = cache.get(livery);
    if (!m) cache.set(livery, (m = {}));
    if (m[size]) return m[size];
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    logo(cv.getContext('2d'), livery, 0, 0, size);
    return (m[size] = cv.toDataURL());
  }

  return { draw, drawOnFin, logo, url };
})();
