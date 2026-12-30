'use strict';

// Vesper Drive — draws the compiled city from above into docs/map.svg: land, water, districts, roads by kind, houses, places, names, a 500 m grid.
// Run after every change of the city: node tools/city-map.js [out.svg]. Bridges have a white edge, tunnels are dashed, red dots are crossings.

const fs = require('fs'), path = require('path'), L = require('./lib.js'), G = L.load(), { City, CITY } = G;
const c = City.compile(CITY), S = c.size, T = c.terrain, out = [], f = (v) => +v.toFixed(1);
const pts = (p) => p.map((q) => `${f(q[0])},${f(q[1])}`).join(' ');
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${S.x0} ${S.z0} ${S.x1 - S.x0} ${S.z1 - S.z0}" font-family="Segoe UI, Arial, sans-serif">`);
// the land in steps of height, 20 m squares joined into runs
const tone = (y, wet, k) => (wet && y < T.water[wet - 1].y ? (y < -4 ? '#7fb4cf' : y < -2 ? '#9cc7da' : '#b5d7e2') : y < 3.6 ? '#ece6d6' : y < 14 ? '#e6eadb' : y < 30 ? '#dbe4c9' : y < 60 ? '#cbd9b4' : y < 95 ? '#bacb9f' : y < 135 ? '#a9bb8d' : '#99aa80');
for (let j = 0; j < T.nz - 1; j += 2) {
  let from = 0, last = null;
  for (let i = 0; i <= T.nx - 1; i += 2) {
    const k = j * T.nx + i, q = i < T.nx - 1 ? tone(T.h[k], T.wet[k]) : null;
    if (q !== last) { if (last) out.push(`<path fill="${last}" d="M${S.x0 + from * T.step - 10} ${S.z0 + j * T.step - 10}h${(i - from) * T.step + 0.5}v20.5h-${(i - from) * T.step + 0.5}z"/>`); from = i; last = q; }
  }
}
const lot = { plaza: '#d8dbe6', park: '#a9cf95', square: '#e6d3b4', yard: '#d3d3cd', slab: '#cfcfca', gravel: '#d2c7b5', quarry: '#dcbd90', infield: '#b4d69c', funfair: '#f3b9c4', beach: '#f4e3b2', island: '#efe0b0', plot: '#ffd166' };
for (const l of c.lots) out.push(`<polygon points="${pts(l.poly)}" fill="${lot[l.kind] || '#ddd'}" fill-opacity="${l.kind === 'beach' ? 0.6 : 0.9}"/>`);
for (const d of c.districts) out.push(`<polygon points="${pts(d.poly)}" fill="none" stroke="#7a4fa3" stroke-width="5" stroke-dasharray="30 22" opacity=".35"/>`);
const block = { tower: '#5f7396', podium: '#93a3bd', townhouse: '#b98462', warehouse: '#8d9296', brick: '#a5644f', villa: '#c79b73', hotel: '#e0a578', cottage: '#c9a888', container: '#4f8f8c' };
const corners = (b) => { const s = Math.sin(b.a), q = Math.cos(b.a), w = b.w / 2, d = b.d / 2; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [b.x + q * u + s * v, b.z - s * u + q * v]); };
for (const p of c.props) if (['pine', 'birch', 'linden', 'palm', 'planetree'].includes(p.type)) out.push(`<circle cx="${f(p.x)}" cy="${f(p.z)}" r="3" fill="${p.type === 'pine' ? '#5f8a5c' : '#83b06f'}"/>`);
const color = { motorway: '#e8743b', ramp: '#f0a05e', avenue: '#f6c945', street: '#ffffff', lane: '#fbe9d2', dirt: '#b58a55', seabed: '#3c7f99' };
const line = (r, w, col, extra = '') => `<polyline points="${r.pts.map((p) => `${f(p.x)},${f(p.z)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
const order = ['seabed', 'dirt', 'lane', 'street', 'avenue', 'ramp', 'motorway'], ground = c.roads.filter((r) => r.level === 'ground').sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)), deck = c.roads.filter((r) => r.level === 'bridge').sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
for (const r of c.roads) if (r.level === 'tunnel') out.push(line(r, r.width, color[r.kind], 'stroke-dasharray="16 10" opacity=".7"'));
for (const r of ground) out.push(line(r, r.width + 4, '#8a8578'));
for (const n of c.nodes) if (n.r) out.push(`<circle cx="${f(n.x)}" cy="${f(n.z)}" r="${f(n.r)}" fill="#f1ede2"/>`);
for (const r of ground) out.push(line(r, r.width, color[r.kind]));
for (const b of c.blocks) out.push(`<polygon points="${pts(corners(b))}" fill="${block[b.style] || '#d62828'}"/>`);
for (const h of c.halls) out.push(`<polygon points="${pts(corners(h))}" fill="#7d4a3b" fill-opacity=".45" stroke="#7d4a3b" stroke-width="2"/>`);
for (const r of deck) out.push(line(r, r.width + 7, '#4a4f57'), line(r, r.width + 1, color[r.kind]));
for (const m of c.landmarks) out.push(m.r ? `<circle cx="${f(m.x)}" cy="${f(m.z)}" r="${m.r}" fill="#22264a"/>` : `<polygon points="${pts(corners(m))}" fill="#22264a"/>`);
for (const r of c.ramps) out.push(`<polygon points="${pts(corners({ x: r.x, z: r.z, a: r.a, w: r.w, d: r.l }))}" fill="#e4007f"/>`);
for (const n of c.nodes) if (n.signal) out.push(`<circle cx="${f(n.x)}" cy="${f(n.z)}" r="4" fill="#c1121f"/>`);
// the grid and the texts
for (let x = -2500; x <= 2500; x += 500) out.push(`<path d="M${x} ${S.z0}V${S.z1}" stroke="#345" stroke-width="1.5" opacity=".3"/><text x="${x + 6}" y="${S.z0 + 34}" font-size="30" fill="#345">${x}</text>`);
for (let z = -2000; z <= 2000; z += 500) out.push(`<path d="M${S.x0} ${z}H${S.x1}" stroke="#345" stroke-width="1.5" opacity=".3"/><text x="${S.x0 + 8}" y="${z - 6}" font-size="30" fill="#345">${z}</text>`);
const halo = (x, y, size, text, fill, extra = '') => out.push(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}" stroke="#fff" stroke-width="${size / 6}" paint-order="stroke" text-anchor="middle" ${extra}>${text}</text>`);
const done = new Map();
for (const r of c.roads.slice().sort((a, b) => b.length - a.length)) {
  if (r.kind === 'ramp' || r.length < 70) continue; const m = City.at(c, r.i, r.length / 2), l = done.get(r.name) || []; if (l.some((q) => Math.hypot(q.x - m.x, q.z - m.z) < 900)) continue; l.push(m); done.set(r.name, l);
  let a = 90 - m.a * 180 / Math.PI; a = ((a % 180) + 180) % 180; if (a > 90) a -= 180; halo(m.x, m.z, r.kind === 'motorway' ? 34 : r.kind === 'lane' ? 13 : 20, r.name, '#333', `transform="rotate(${f(a)} ${f(m.x)} ${f(m.z)})" dy=".35em"`);
}
for (const d of c.districts) { const n = c.nodes.filter((q) => City.districtAt(c, q.x, q.z) === d.id); halo(n.reduce((s, q) => s + q.x, 0) / n.length, n.reduce((s, q) => s + q.z, 0) / n.length, 74, d.name, '#5a2d8a', 'opacity=".8" font-weight="700"'); }
for (const p of c.places) { out.push(`<circle cx="${f(p.x)}" cy="${f(p.z)}" r="13" fill="#d62828" stroke="#fff" stroke-width="4"/>`); halo(p.x, p.z - 20, 24, p.name, '#a3121f', 'font-weight="700"'); }
out.push('</svg>');
const file = path.resolve(process.argv[2] || path.join(L.ROOT, 'docs/map.svg')); fs.writeFileSync(file, out.join('\n') + '\n');
console.log(`${file}: ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
