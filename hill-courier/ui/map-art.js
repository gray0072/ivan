'use strict';

// Hill Courier — the picture of one region on the post office's map, as SVG in an 800 × 340 box: hills, the road through the
// deliveries' places, a small village at every place, and what grows there. A village sleeps (blue walls, dark windows) until its
// delivery is done; then it has light, smoke and the thing the post brought (ui/stamps.js). The land goes on far below the box, so a
// tall window shows no edge. Made from data/regions.js; the same region always looks the same. Used by ui/map.js.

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
  // the houses of each region: [walls and roof, the place of the smoke]
  const box = (w, h, wall) => '<path d="M' + -w + ' 0v-' + h + 'h' + 2 * w + 'V0z" fill="' + wall + '" ' + S + '/>';
  const HOUSES = {
    hills: (roof, wall) => '<path d="M6-24v-7h5v11" fill="' + wall + '" ' + S + '/>' + box(13, 15, wall) + '<path d="M-17-14 0-29l17 15z" fill="' + roof + '" ' + S + '/>',
    trees: (roof, wall) => '<path d="M-10 0c2-6 1-10 0-16h20c-1 6-2 10 0 16z" fill="' + wall + '" ' + S + '/><path d="M-19-14c0-24 38-24 38 0z" fill="' + roof + '" ' + S + '/><circle cx="-7" cy="-23" r="2.600" fill="#fff" opacity=".85"/><circle cx="6" cy="-26" r="2.200" fill="#fff" opacity=".85"/>',
    rocks: (roof, wall) => box(14, 17, wall) + '<path d="M-10-17v-9h20v9" fill="' + wall + '" ' + S + '/><path d="M-17-17h34" stroke="' + roof + '" stroke-width="5" stroke-linecap="round"/>',
    firs: (roof, wall) => '<path d="M6-24v-7h5v11" fill="' + wall + '" ' + S + '/>' + box(13, 14, wall) + '<path d="M-19-12C-12-14-8-29 0-29s12 15 19 17z" fill="#fff" ' + S + '/>',
    volcano: (roof, wall) => '<path d="M-14 0c0-28 28-28 28 0z" fill="' + wall + '" ' + S + '/><path d="M-4-20v-10h8v10z" fill="' + roof + '" ' + S + '/>',
    peaks: (roof, wall) => box(12, 16, wall) + '<path d="M-17-13-3-31l20 18z" fill="' + roof + '" ' + S + '/>',
    craters: (roof, wall) => '<path d="M-15 0c0-20 30-20 30 0z" fill="' + wall + '" ' + S + '/><path d="M0-15v-9" ' + S + '/><circle cx="0" cy="-26" r="3" fill="' + roof + '" ' + S + '/>'
  };
  function house(x, y, look, roof, on, i) {
    const r = on ? roof : '#7d86a8', w = on ? '#fff6e0' : '#a7afc9', glass = on ? '#ffd94a' : '#4d5476';
    return '<g transform="translate(' + x + ' ' + y + ')">' + (on && look !== 'craters' ? '<g class="sSmoke s' + i % 3 + '"><circle cx="8" cy="-35" r="4" fill="#fff" opacity=".9"/><circle cx="12" cy="-43" r="5.500" fill="#fff" opacity=".7"/></g>' : '') +
      (HOUSES[look] || HOUSES.hills)(r, w) + '<path d="M-8 0v-9h7V0" fill="' + (on ? '#a4713f' : '#5d6488') + '" ' + S + '/><rect x="3" y="-10" width="6" height="6" fill="' + glass + '" stroke="' + O + '" stroke-width="1.6"/></g>';
  }
  // where the village of a place stands: under a place at the top of a hill, over one in a dip, so that the road and the stars stay free
  const low = (n, i) => { const near = [n[i - 1], n[i + 1]].filter(Boolean); return n[i][1] > near.reduce((s, q) => s + q[1], 0) / near.length; };
  const place = (n, i) => (low(n, i) ? { x: n[i][0], y: n[i][1] - 38 } : { x: n[i][0], y: n[i][1] + 92 });
  // on: the post was there; fresh: it has just been there, the village wakes before one's eyes
  function village(r, i, num, on, fresh) {
    const v = place(r.nodes, i), roofs = ['#e2503f', '#3fa0dd', '#ffb52e', '#8e63c9', '#5fb85a'];
    return '<g class="village' + (on ? ' on' : '') + (fresh ? ' fresh' : '') + '" data-n="' + num + '">' + house(v.x - 43, v.y + 3, r.look, roofs[i % 5], on, i) + house(v.x + 43, v.y + 3, r.look, roofs[(i + 2) % 5], on, i + 1) +
      (on ? '<g class="gift" style="transform-origin:' + v.x + 'px ' + v.y + 'px"><g transform="translate(' + v.x + ' ' + v.y + ')">' + Stamps.art(num) + '</g></g>' : '') + '</g>';
  }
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

  const night = () => { let q = ''; for (let i = 1; i < 46; i++) q += '<circle cx="' + Math.round(i * 0.618034 % 1 * 800) + '" cy="' + Math.round(i * 0.754878 % 1 * 400 - 270) + '" r="' + (i % 5 ? 1.100 : 1.900) + '"/>';
    return '<g fill="#fff6dc" opacity=".85">' + q + '</g><g transform="translate(600 42)"><circle r="42" fill="#8fd0ff" opacity=".18"/><circle r="27" fill="#4f9fdc" ' + S + '/><path d="M-22-10c6-12 18-14 22-8s-2 12-10 12-10 6-12-4zM2 8c6-8 20-6 20 0s-8 16-16 15-8-9-4-15z" fill="#6cc45c"/><path d="M-12 3c6-3 12-1 16 1M6-14c5-2 9 0 12 2" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".9"/></g>'; };

  // state(i): { n: the number of the delivery at place i, on, fresh }
  function region(r, state) {
    const n = r.nodes, seed = r.id.length + r.nodes[0][1] / 50, plant = PLANTS[r.look] || PLANTS.hills;
    let s = '<svg class="land" viewBox="0 0 800 340" aria-hidden="true">';
    // where there is no air there are no clouds, but one sees home
    s += r.look === 'craters' ? night() : cloud(140, 60, 1) + cloud(560, 44, 1.200) + cloud(330, 30, 0.800);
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
      for (let j = 0; j < n.length; j++) near = Math.min(near, Math.hypot((x - n[j][0]) * 0.8, y - n[j][1] - 12), Math.hypot((x - place(n, j).x) * 0.72, y - place(n, j).y + 6));
      for (let j = 0; j < n.length - 1; j++) { const t = Math.max(0, Math.min(1, (x - n[j][0]) / (n[j + 1][0] - n[j][0]))); near = Math.min(near, 26 + Math.abs(y - 10 - n[j][1] - (n[j + 1][1] - n[j][1]) * (t * t * (3 - 2 * t)))); }
      if (near > 58 && put.every(([u, v]) => Math.hypot((x - u) * 0.75, y - v) > 27)) put.push([x, y]);
    }
    put.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => { s += plant(x, y, 0.700 + y / 600); });
    n.forEach((q, i) => { const d = state(i); if (d) s += village(r, i, d.n, d.on, d.fresh); });
    return s + '</svg>';
  }
  return { region };
})();
