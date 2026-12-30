#!/usr/bin/env node
'use strict';

// Draws the plan of the Wind Islands from the data (data/world.js, sim/terrain.js): the land by height, the runways with
// their headings and approach lines, the landmarks, a grid in metres (x east, z south). Writes docs/map.svg; run it
// again after a change to the islands, the airfields or the landmarks, and look at it before placing a ring or a mark.
//   node flight-simulator/tools/map-svg.js [--check]     --check: only tests the landmarks (on land or in the sea as
//   they should be, off the runways and their approaches) and exits with 1 when one stands wrong
const fs = require('fs'), path = require('path');
const { run } = require('./sim-load.js').load();
const HALF = 5000, CELL = 25;
const data = JSON.parse(run(`JSON.stringify({ ISLANDS, AIRFIELDS, LANDMARKS: typeof LANDMARKS === 'undefined' ? [] : LANDMARKS, RUNWAY_LEN, RUNWAY_WID, APPROACH_DIST, APPROACH_SLOPE, WORLD_R })`));
const height = run('Terrain.height');
const { ISLANDS, AIRFIELDS, LANDMARKS, RUNWAY_LEN, RUNWAY_WID, APPROACH_DIST } = data;

// ---------- the check: where a landmark stands ----------
let bad = 0;
for (const l of LANDMARKS) {
  const h = height(l.x, l.z), wet = !!l.sea, why = [];
  if (!wet && h < 1.5) why.push('stands in the water');
  if (wet && h > 3) why.push('stands on dry land');
  for (const f of Object.values(AIRFIELDS)) {
    const s = Math.sin(f.heading), c = -Math.cos(f.heading), a = (l.x - f.x) * s + (l.z - f.z) * c, b = Math.abs(-(l.x - f.x) * c + (l.z - f.z) * s), r = l.size || 20;
    if (Math.abs(a) < RUNWAY_LEN / 2 + 60 && b < RUNWAY_WID / 2 + 12 + r * 0.5) why.push('on the runway of ' + f.id);
    else if (Math.abs(a) < RUNWAY_LEN / 2 + 700 && b < 60 + r * 0.5 && !['hangar', 'posthangar', 'windsock'].includes(l.kind)) why.push('in the approach of ' + f.id + ` (along ${a | 0}, off ${b | 0})`);
  }
  if (why.length) { bad++; console.log(`${l.kind} at ${l.x}, ${l.z} (height ${h.toFixed(0)}): ${why.join(', ')}`); }
}
console.log(`landmarks: ${LANDMARKS.length}, wrong: ${bad}`);
if (process.argv.includes('--check')) process.exit(bad ? 1 : 0);

// ---------- the plan ----------
const BANDS = [[-22, '#8fcbe6'], [-10, '#a9dcec'], [0, '#ecdca2'], [5, '#a9d07a'], [30, '#8fbf66'], [70, '#7aa957'], [120, '#9a9468'], [180, '#8c857a'], [250, '#c9ccd2'], [330, '#ffffff']];
const rows = BANDS.map(() => '');
for (let z = -HALF; z < HALF; z += CELL) {
  let from = 0, band = -1;
  for (let x = -HALF; x <= HALF; x += CELL) {
    let b = -1;
    if (x < HALF) { const h = height(x + CELL / 2, z + CELL / 2); while (b + 1 < BANDS.length && h >= BANDS[b + 1][0]) b++; }
    if (b !== band) { if (band >= 0) rows[band] += `M${from} ${z}h${x - from}v${CELL}h${from - x}z`; band = b; from = x; }
  }
}
const o = [];
o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-HALF - 150} ${-HALF - 150} ${2 * HALF + 300} ${2 * HALF + 300}" width="1400" height="1400" font-family="Segoe UI, Arial, sans-serif">`);
o.push(`<!-- made by tools/map-svg.js: do not edit by hand -->`);
o.push(`<rect x="${-HALF - 150}" y="${-HALF - 150}" width="${2 * HALF + 300}" height="${2 * HALF + 300}" fill="#6fb3d9"/>`);
BANDS.forEach((b, i) => { if (rows[i]) o.push(`<path fill="${b[1]}" shape-rendering="crispEdges" d="${rows[i]}"/>`); });
for (let k = -HALF; k <= HALF; k += 500) {
  const big = k % 1000 === 0;
  o.push(`<path d="M${k} ${-HALF}V${HALF}M${-HALF} ${k}H${HALF}" stroke="#123" stroke-opacity="${big ? 0.3 : 0.1}" stroke-width="${big ? 5 : 3}" fill="none"/>`);
  if (big) o.push(`<text x="${k}" y="${-HALF - 30}" font-size="80" text-anchor="middle" fill="#123">${k}</text><text x="${-HALF - 20}" y="${k + 28}" font-size="80" text-anchor="end" fill="#123" transform="rotate(-90 ${-HALF - 20} ${k})">${k}</text>`);
}
o.push(`<circle cx="0" cy="0" r="${data.WORLD_R}" fill="none" stroke="#c33" stroke-width="8" stroke-dasharray="40 30"/><text x="0" y="${data.WORLD_R - 40}" font-size="70" text-anchor="middle" fill="#a22">the wind turns the plane back</text>`);
for (const i of ISLANDS) {
  o.push(`<text x="${i.x}" y="${i.z - i.r * 0.92}" font-size="120" font-weight="700" text-anchor="middle" fill="#123" stroke="#fff" stroke-width="16" paint-order="stroke">${i.name || i.id}</text>`);
  if (i.canyon) o.push(`<path d="M${i.canyon.x0} ${i.canyon.z0}L${i.canyon.x1} ${i.canyon.z1}" stroke="#36c" stroke-width="8" stroke-dasharray="30 20"/>`);
}
for (const f of Object.values(AIRFIELDS)) {
  const s = Math.sin(f.heading), c = -Math.cos(f.heading), k = RUNWAY_LEN / 2, a = k + APPROACH_DIST;
  o.push(`<path d="M${f.x - s * a} ${f.z - c * a}L${f.x + s * a} ${f.z + c * a}" stroke="#e53" stroke-width="10" stroke-dasharray="50 30"/>`);
  o.push(`<path d="M${f.x - s * k} ${f.z - c * k}L${f.x + s * k} ${f.z + c * k}" stroke="#333" stroke-width="${RUNWAY_WID}"/>`);
  o.push(`<text x="${f.x + 60}" y="${f.z - 70}" font-size="75" fill="#a20" stroke="#fff" stroke-width="12" paint-order="stroke">${f.id}: ${f.x}, ${f.z}, ${Math.round(f.heading * 180 / Math.PI)}°, h ${f.elev}</text>`);
}
for (const l of LANDMARKS) {
  o.push(`<circle cx="${l.x}" cy="${l.z}" r="22" fill="#72a" stroke="#fff" stroke-width="6"/><text x="${l.x + 34}" y="${l.z + 18}" font-size="52" fill="#417" stroke="#fff" stroke-width="9" paint-order="stroke">${l.kind}</text>`);
}
o.push('</svg>');
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'map.svg'), o.join('\n') + '\n');
console.log('docs/map.svg');
