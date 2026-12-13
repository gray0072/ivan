'use strict';

// Sky Hub — art/brands.js: the shops', cafés' and services' signs, simplified drawings made for the game (never copied
// logos): a panel in the brand's colours from its descriptor (data/brands.js `BRANDS[id]`: `sign` [background, text],
// `glyph` one or two letters, `name` — spec/contracts.md § 6) with the letters in a disc and the name beside them; a
// sign too small for the name shows the disc alone. Copied from arlanda-rising/art/brands.js. Purely visual. Owner:
// session 2 · art track.
//
//   BrandArt.sign(c, brand, x, y, w, h)   a sign in the box (canvas px); brand = the descriptor (or an id of BRANDS)
//   BrandArt.url(brand, w, h)             that sign as an image URL for the screens' lists (cached by the brand)

const BrandArt = (() => {
  function round(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  const descriptor = (b) => (typeof b === 'string' ? (typeof BRANDS !== 'undefined' && BRANDS[b]) || null : b);

  function sign(c, brand, x, y, w, h) {
    const b = descriptor(brand);
    if (!b || !b.sign) return;
    const [bg, fg] = b.sign, glyph = b.glyph || (b.name || '?').charAt(0);
    c.save();
    c.fillStyle = bg;
    round(c, x, y, w, h, Math.min(6, h / 4));
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = Math.max(0.5, Math.min(1, h / 20)); c.stroke();
    // the letters in a disc on the left (in the middle when there is no room for the name), the name beside them
    const roomy = w > h * 2.2 && h >= 10;
    const r = Math.min(h * 0.36, w * (roomy ? 0.18 : 0.42)), cx = roomy ? x + r + Math.max(2, h * 0.14) : x + w / 2, cy = y + h / 2;
    c.fillStyle = fg;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = bg;
    c.font = '900 ' + Math.max(4, Math.round(r * (glyph.length > 1 ? 0.95 : 1.3))) + 'px Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(glyph, cx, cy + r * 0.06);
    if (roomy && b.name && !b.generic) {     // (a generic local business has letters only: its name is translated, a sign is not)
      c.fillStyle = fg;
      const tx = cx + r + Math.max(2, h * 0.14), tw = x + w - tx - Math.max(2, h * 0.1);
      let size = Math.min(h * 0.42, 15);
      c.font = '700 ' + size + 'px Arial, sans-serif';
      c.textAlign = 'left';
      let name = b.short || b.name;     // `short`: the data's own short form for a long name (brands-check)
      while (c.measureText(name).width > tw && size > 6) { size -= 0.5; c.font = '700 ' + size + 'px Arial, sans-serif'; }
      while (c.measureText(name).width > tw && name.length > 3) name = name.replace(/\.?$/, '').slice(0, -1) + '.';
      c.fillText(name, tx, cy + 1);
    }
    c.restore();
  }
  const cache = new WeakMap();
  function url(brand, w, h) {
    const b = descriptor(brand);
    if (!b) return '';
    w = w || 160; h = h || 40;
    let m = cache.get(b);
    if (!m) cache.set(b, (m = {}));
    const key = w + 'x' + h;
    if (m[key]) return m[key];
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    sign(cv.getContext('2d'), b, 1, 1, w - 2, h - 2);
    return (m[key] = cv.toDataURL());
  }

  return { sign, url };
})();
