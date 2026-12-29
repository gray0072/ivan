'use strict';

// Hill Courier — the picture of one region on the post office's map, as SVG in an 800 × 340 box: hills, the road through the
// deliveries' places, houses, and what grows there. The land goes on far below the box, so a tall window shows no edge. Made from
// data/regions.js; the same region always looks the same. Used by ui/map.js.

const MapArt = (() => {
  const O = '#2b2740', S = 'stroke="' + O + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  function smooth(pts) {                                // a soft line through the points
    let d = 'M' + pts[0].join(' ');
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      d += 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((v) => v.toFixed(1)).join(' ');
    }
    return d;
  }
  const hill = (y, amp, seed, fill) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push([i * 100, y + Math.sin(i * 1.7 + seed) * amp + Math.sin(i * 0.9 + seed * 2) * amp * 0.6]);
    pts[8][1] = pts[0][1];                               // the regions join without a step
    return '<path d="' + smooth(pts) + 'V1400H0z" fill="' + fill + '"/>';
  };
  const house = (x, y, roof) => '<g transform="translate(' + x + ' ' + y + ')"><path d="M-13 0v-15h26V0z" fill="#fff6e0" ' + S + '/><path d="M-17-14 0-29l17 15z" fill="' + roof + '" ' + S + '/><path d="M-4 0v-9h8V0" fill="#a4713f" ' + S + '/></g>';
  const PLANTS = {
    hills: (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M0 0v-12" ' + S + '/><circle cx="0" cy="-22" r="13" fill="#5fae48" ' + S + '/><circle cx="-4" cy="-26" r="4" fill="#8fd06a"/></g>',
    trees: (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-5 0c1-8 0-12-1-16H6c-1 4-2 8-1 16z" fill="#fff6e0" ' + S + '/><path d="M-20-14c0-24 40-24 40 0z" fill="#e2503f" ' + S + '/><circle cx="-7" cy="-22" r="3" fill="#fff"/><circle cx="6" cy="-25" r="2.500" fill="#fff"/><circle cx="11" cy="-18" r="2" fill="#fff"/></g>',
    rocks: (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-20 0l5-34h26L20 0z" fill="#d97b45" ' + S + '/><path d="M-17-20h33" stroke="#b95a38" stroke-width="3"/></g>',
    firs: (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M0 0v-6M-14-5 0-22l14 17zM-10-17 0-32l10 15zM-7-28 0-40l7 12z" fill="#4f8a6a" ' + S + '/><path d="M-5-31 0-40l5 9z" fill="#fff"/></g>',
    volcano: (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-10 0-4-26 0-12l6-10 6 22z" fill="#3c2f48" ' + S + '/><circle cx="0" cy="-30" r="3" fill="#ff8a3c"/></g>',
    peaks: (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-24 0-4-38 6-20l5-8L26 0z" fill="#8193ad" ' + S + '/><path d="M-10-26l6-12 7 13-5 3-3-3z" fill="#fff"/></g>',
    craters: (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><ellipse rx="20" ry="7" fill="#8d89a8" ' + S + '/><path d="M-14 2c6 4 22 4 28 0" stroke="#fff" stroke-width="2" fill="none"/></g>'
  };
  const cloud = (x, y, k) => '<path transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M0 0c-14 0-14-18 0-18 2-14 24-16 28-3 12-5 22 8 14 15 4 3 1 6-3 6z" fill="#fff" opacity=".85"/>';

  function region(r) {
    const n = r.nodes, seed = r.id.length + r.nodes[0][1] / 50, plant = PLANTS[r.look] || PLANTS.hills;
    let s = '<svg class="land" viewBox="0 0 800 340" aria-hidden="true">';
    s += cloud(140, 60, 1) + cloud(560, 44, 1.200) + cloud(330, 30, 0.800);
    s += hill(118, 20, seed, r.land[0]) + hill(176, 22, seed + 2, r.land[1]) + hill(262, 12, seed + 4, r.land[2]);
    // the road: from the left edge through the places to the right edge, a dark line under a light one
    const last = n[n.length - 1], road = smooth([[-20, 200], ...n, [Math.max(820, last[0] + 120), 200]]);
    s += '<path d="' + road + '" fill="none" stroke="' + O + '" stroke-width="17" stroke-linecap="round" opacity=".85"/><path d="' + road + '" fill="none" stroke="' + r.road + '" stroke-width="12" stroke-linecap="round"/><path d="' + road + '" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="9 12" opacity=".75"/>';
    // what grows there, away from the road and the stars under each place
    let k = 1;
    const put = [];
    for (let i = 0; i < 90 && put.length < 24; i++) {
      k = (k * 48271) % 2147483647;
      const x = 12 + (k % 776), y = 150 + ((k >> 8) % 185);
      let near = 1e9;
      for (let j = 0; j < n.length; j++) near = Math.min(near, Math.hypot((x - n[j][0]) * 0.8, y - n[j][1] - 12));
      for (let j = 0; j < n.length - 1; j++) { const t = Math.max(0, Math.min(1, (x - n[j][0]) / (n[j + 1][0] - n[j][0]))); near = Math.min(near, 26 + Math.abs(y - 10 - n[j][1] - (n[j + 1][1] - n[j][1]) * (t * t * (3 - 2 * t)))); }
      if (near > 58 && put.every(([u, v]) => Math.hypot((x - u) * 0.75, y - v) > 27)) put.push([x, y]);
    }
    put.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => { s += plant(x, y, 0.700 + y / 600); });
    const roofs = ['#e2503f', '#3fa0dd', '#ffb52e', '#8e63c9', '#5fb85a'];
    if (r.id !== 'moon') n.forEach(([x, y], i) => { s += i % 2 ? house(x - 42, y - 32, roofs[i % 5]) + house(x + 44, y - 30, roofs[(i + 3) % 5]) : house(x - 4, y + 82, roofs[(i + 2) % 5]) + house(x + 42, y + 74, roofs[i % 5]); });
    return s + '</svg>';
  }
  return { region };
})();
