#!/usr/bin/env node
'use strict';

// Sky Hub — checks the map generator (sim/mapgen.js) on every country × its sites × 50 seeds:
//   · the map is sane: its size, its arrays, the start plot owned, flat and buildable, the highway along the plot's
//     landside and linked to the main town and (but on an island) to a map edge, towns with houses, no forest in
//     Iceland, the site's shape (an island's sea all round, a valley's mountains, a coast's sea);
//   · a minimal airport (tools/minimal-airport.js) is built on the start plot with no failure and no warning, within
//     the Medium budget (SPEC.md: it costs ≈ 220 M of 300 M);
//   · a 2 500 m runway fits after buying land — the 1 800 m runway lengthened where it lies, with no embankment —
//     except on an island or in a valley, where it is meant to be hard (only reported);
//   · the same seed gives the same map.
// Prints a table by country × site and exits 1 on any failure.
//
//   node sky-hub/tools/mapgen-check.js                 all, 50 seeds
//   node sky-hub/tools/mapgen-check.js --seeds 10      fewer seeds
//   node sky-hub/tools/mapgen-check.js --only no.valley
//   node sky-hub/tools/mapgen-check.js --svg [--seed 3]   also writes sky-hub/docs/maps/<country>-<site>.svg: a plan
//                                                      from above of that seed's map (default 1) with the minimal
//                                                      airport, the 2 500 m runway's fit dashed, a grid of 10 tiles
// Run it after changing sim/mapgen.js, data/sites.js, data/countries.js (land) or the placement rules.

const fs = require('fs'), path = require('path');
const { load, root } = require('./sim-files');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const SEEDS = +opt('--seeds', 50), ONLY = opt('--only', null), SVG = args.includes('--svg'), SVG_SEED = +opt('--seed', 1);

const ctx = load({ minimal: true });
const configs = [];
for (const c of ctx.run('COUNTRY_ORDER')) for (const s of ctx.run(`COUNTRIES.${c}.sites`)) if (!ONLY || ONLY === c + '.' + s) configs.push([c, s]);

// ── in the game's context: one map's checks ──
function checkMap(country, site, seed) {
  const problems = [];
  const t0 = Date.now();
  newGame({ country, site, seed, difficulty: 'medium' });
  const S = curSite(), W = game.W, H = game.H, N = W * H, P = game.plot, F = P.frame;
  if (W !== S.W || H !== S.H) problems.push('size ' + W + '×' + H);
  for (const k of ['terrain', 'elev', 'dens', 'owned', 'layer']) if (game[k].length !== N) problems.push(k + ' length');
  const count = (fn) => { let n = 0; for (let i = 0; i < N; i++) if (fn(i)) n++; return n; };
  if (count((i) => game.terrain[i] > T_ROCK)) problems.push('bad terrain value');
  if (count((i) => game.layer[i] !== L_NONE && game.layer[i] !== L_HIGHWAY)) problems.push('layers other than the highway');
  // the plot
  let plotOk = true;
  for (let a = 0; a < P.pw; a++) for (let b = 0; b < P.ph; b++) {
    const x = F.ox + a * F.ax + b * F.bx, y = F.oy + a * F.ay + b * F.by, i = idx(x, y);
    if (!inMap(x, y) || !game.owned[i] || (game.terrain[i] !== T_GRASS && game.terrain[i] !== T_FIELD) || game.layer[i] !== L_NONE) plotOk = false;
  }
  if (!plotOk) problems.push('start plot not flat, owned and free');
  if (count((i) => game.owned[i]) !== P.pw * P.ph) problems.push('owned land is not just the plot');
  // the highway: along the landside, linked to the town and to an edge
  for (let a = 0; a < P.pw; a++) {
    const x = F.ox + a * F.ax + P.ph * F.bx, y = F.oy + a * F.ay + P.ph * F.by;
    if (!inMap(x, y) || game.layer[idx(x, y)] !== L_HIGHWAY) { problems.push('highway not along the landside'); break; }
  }
  const seen = new Uint8Array(N), q = [idx(F.ox + P.ph * F.bx, F.oy + P.ph * F.by)];
  seen[q[0]] = 1;
  let toTown = false, toEdge = false;
  const main = game.towns.find((t) => t.main) || game.towns[0];
  while (q.length) {
    const i = q.pop(), x = i % W, y = (i - x) / W;
    if (main && Math.hypot(x - main.x, y - main.y) <= Math.max(2, main.r * 0.35) + 0.01) toTown = true;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) toEdge = true;
    for (const [dx, dy] of SIDE_STEP) {
      const nx = x + dx, ny = y + dy;
      if (!inMap(nx, ny)) continue;
      const j = idx(nx, ny);
      if (!seen[j] && game.layer[j] === L_HIGHWAY) { seen[j] = 1; q.push(j); }
    }
  }
  // (playtest round 5) a bridge: every highway tile over water has the highway on both sides (a neighbour or the map's
  // edge, through which the road goes on) — a deck that ends over the water, or a road with a gap of water in it, hangs;
  // render/airport.js draws the ramps where a bridge meets land (the picture is checked by eye: docs/maps and the screenshot recipe)
  for (let i = 0; i < N; i++) {
    if (game.layer[i] !== L_HIGHWAY || game.terrain[i] !== T_WATER) continue;
    const x = i % W, y = (i - x) / W;
    let links = 0;
    for (const [dx, dy] of SIDE_STEP) { const nx = x + dx, ny = y + dy; if (!inMap(nx, ny) || game.layer[idx(nx, ny)] === L_HIGHWAY) links++; }
    if (links < 2) { problems.push('a bridge ends over the water at ' + x + ',' + y); break; }
  }
  if (!main) problems.push('no town');
  else if (!toTown) problems.push('highway does not reach the town');
  if (S.gen.shape !== 'island' && !toEdge) problems.push('highway does not reach a map edge');
  // the land
  const share = (t) => count((i) => game.terrain[i] === t) / N;
  const water = share(T_WATER), forest = share(T_FOREST), mountains = share(T_MOUNTAIN), town = share(T_TOWN);
  if (!(town > 0)) problems.push('no houses');
  if (country === 'is' && forest > 0) problems.push('forest in Iceland');
  if (S.gen.shape === 'island') {
    if (water < 0.3) problems.push('island: sea ' + Math.round(water * 100) + ' %');
    for (let x = 0; x < W; x++) if (game.terrain[x] !== T_WATER || game.terrain[(H - 1) * W + x] !== T_WATER) { problems.push('island: land at the map edge'); break; }
  }
  if (S.gen.shape === 'coast' && (water < 0.1 || water > 0.6)) problems.push('coast: sea ' + Math.round(water * 100) + ' %');
  if (S.gen.shape === 'peninsula' && water < 0.2) problems.push('peninsula: sea ' + Math.round(water * 100) + ' %');
  if (S.gen.shape === 'valley' && mountains < 0.2) problems.push('valley: mountains ' + Math.round(mountains * 100) + ' %');
  // the minimal airport
  const budget = game.money;
  const m = MinimalAirport.build();
  for (const f of m.failed) problems.push('minimal airport: ' + f.what + ': ' + f.reason);
  for (const w of m.warnings) problems.push('minimal airport: ' + w.what + ': ' + w.list.join('; '));
  if (m.cost > budget) problems.push('minimal airport costs ' + fmtMoney(m.cost) + ' > ' + fmtMoney(budget));
  // a 2 500 m runway after buying land
  game.rank = 2;
  game.money += 10000 * MIO;
  const rw = game.buildings.find((b) => b.type === 'runway');
  let fit = 'none', fitPlan = null;
  if (rw) {
    Construction.finishAll();
    let c = extendCheck(rw, 2500, { ignoreLand: true, ignoreMoney: true });
    // (round 6 · group 7) water beside the runway must be filled first: with the Reclaim price counted (the card's one-click button) it is the old "embankment" case
    const wet = !c.ok && c.soft && c.water && c.water.length > 0;
    const c2 = wet ? extendCheck(rw, 2500, { ignoreLand: true, ignoreMoney: true, reclaim: true, ignoreLock: true }) : null;
    const fill = c.warnings.some((w) => /Embankment/.test(w)) || wet;
    if (c.ok && !fill) {
      for (const [x, y] of c.zones.tiles.concat(c.zones.strip)) if (!game.owned[idx(x, y)]) Actions.tiles('buyLand', x, y, x, y);
      const fp = c.fp, r = Actions.extendRunway(rw.id, 2500);
      if (r.ok) { fit = 'lengthen'; fitPlan = fp; }
      else problems.push('2 500 m: land bought but lengthening failed: ' + r.reason);
    } else fit = c.ok || (c2 && c2.ok) ? 'embankment' : 'none';
  }
  return { problems, cost: m.cost, budget, fit, fitPlan, water, forest, mountains, town, ms: Date.now() - t0, hash: hashString(Store.packGame(Object.assign({}, game, { buildings: [], finance: null }))) };
}
ctx.run(checkMap.toString());

// ── the plan from above ──
const COLORS = {
  0: '#9cc66f', 1: '#d9c77a', 2: '#3f7d3a', 3: '#4f8fc9', 4: '#eadba6', 5: '#a7a06a', 7: '#c98f7f', 8: '#4d4a4a'
};
const MOUNTAIN = ['#8f8a7c', '#8f8a7c', '#a7a297', '#e9ecf2'];
const LAYER = { 1: '#6d6d6d', 2: '#a3a3a3', 3: '#7c7c7c', 4: '#b06a3a', 5: '#f08c00' };
const BUILD_COLORS = { runway: '#2f2f33', terminal: '#e6e1d6', standC: '#f1c84b', standE: '#f1a24b', standF: '#f17a4b',
  towerS: '#d0453a', towerL: '#d0453a', fire: '#c8322a', parking: '#5a7bd0', parkingL: '#5a7bd0' };

function svgPlan(country, site, seed, res) {
  const g = JSON.parse(ctx.run(`JSON.stringify({ W: game.W, H: game.H, terrain: Array.from(game.terrain), elev: Array.from(game.elev),
    dens: Array.from(game.dens), owned: Array.from(game.owned), layer: Array.from(game.layer), towns: game.towns, plot: game.plot,
    buildings: game.buildings, wind: game.wind, name: game.name, code: game.code })`));
  const names = ctx.run(`({ country: COUNTRIES['${country}'].name, site: COUNTRIES['${country}'].siteNames['${site}'] || SITES['${site}'].name })`);
  const T = 6, M = 34, W = g.W, H = g.H, out = [];
  const w = W * T + M * 2, h = H * T + M * 2 + 64;
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, sans-serif">`);
  out.push(`<rect width="${w}" height="${h}" fill="#fbfaf7"/>`);
  out.push(`<text x="${M}" y="20" font-size="15" font-weight="bold">${names.country} · ${names.site} · seed ${seed} — ${g.name} (${g.code})</text>`);
  out.push(`<text x="${M}" y="${h - 46}" font-size="11">${W} × ${H} tiles of 50 m; grid every 10 tiles; map north is up-left on screen (the x axis runs NW–SE). ` +
    `Minimal airport ${(res.cost / 1e6).toFixed(1)} M of ${(res.budget / 1e6).toFixed(0)} M. 2 500 m runway: ${res.fit}.</text>`);
  const legend = [['Grass', COLORS[0]], ['Field', COLORS[1]], ['Forest', COLORS[2]], ['Water', COLORS[3]], ['Shore', COLORS[4]], ['Hills', COLORS[5]],
    ['Mountains', MOUNTAIN[2]], ['Town', COLORS[7]], ['Lava rock', COLORS[8]], ['Highway', LAYER[5]], ['Owned land', 'none']];
  legend.forEach(([n, c], k) => {
    const x = M + k * 78, y = h - 30;
    out.push(c === 'none' ? `<rect x="${x}" y="${y}" width="12" height="12" fill="none" stroke="#e0218a" stroke-width="2"/>` : `<rect x="${x}" y="${y}" width="12" height="12" fill="${c}"/>`);
    out.push(`<text x="${x + 16}" y="${y + 10}" font-size="10">${n}</text>`);
  });
  out.push(`<g transform="translate(${M},${M})">`);
  // terrain, merged into runs per row
  const colorAt = (i) => {
    const t = g.terrain[i];
    if (t === 6) return MOUNTAIN[g.elev[i]] || MOUNTAIN[1];
    if (t === 7) { const d = g.dens[i] / 100; const c = (a, b) => Math.round(a + (b - a) * d); return `rgb(${c(214, 168)},${c(170, 84)},${c(158, 74)})`; }
    if (g.layer[i]) return LAYER[g.layer[i]];
    return COLORS[t];
  };
  for (let y = 0; y < H; y++) {
    let x0 = 0, c0 = colorAt(y * W);
    for (let x = 1; x <= W; x++) {
      const c = x < W ? colorAt(y * W + x) : null;
      if (c !== c0) { out.push(`<rect x="${x0 * T}" y="${y * T}" width="${(x - x0) * T}" height="${T}" fill="${c0}"/>`); x0 = x; c0 = c; }
    }
  }
  // grid
  for (let x = 0; x <= W; x += 10) {
    out.push(`<line x1="${x * T}" y1="0" x2="${x * T}" y2="${H * T}" stroke="#000" stroke-opacity="0.12" stroke-width="0.6"/>`);
    out.push(`<text x="${x * T}" y="-4" font-size="8" text-anchor="middle" fill="#555">${x}</text>`);
  }
  for (let y = 0; y <= H; y += 10) {
    out.push(`<line x1="0" y1="${y * T}" x2="${W * T}" y2="${y * T}" stroke="#000" stroke-opacity="0.12" stroke-width="0.6"/>`);
    out.push(`<text x="-4" y="${y * T + 3}" font-size="8" text-anchor="end" fill="#555">${y}</text>`);
  }
  // owned land's outline
  const own = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g.owned[y * W + x];
  let d = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!own(x, y)) continue;
    if (!own(x, y - 1)) d += `M${x * T} ${y * T}h${T}`;
    if (!own(x, y + 1)) d += `M${x * T} ${(y + 1) * T}h${T}`;
    if (!own(x - 1, y)) d += `M${x * T} ${y * T}v${T}`;
    if (!own(x + 1, y)) d += `M${(x + 1) * T} ${y * T}v${T}`;
  }
  out.push(`<path d="${d}" stroke="#e0218a" stroke-width="1.6" fill="none"/>`);
  // buildings
  for (const b of g.buildings) {
    const c = BUILD_COLORS[b.type] || '#ffffff';
    out.push(`<rect x="${b.x * T}" y="${b.y * T}" width="${b.w * T}" height="${b.h * T}" fill="${c}" stroke="#222" stroke-width="0.6"/>`);
    if (b.type === 'runway') {
      const hor = b.axis === 'x';
      out.push(`<line x1="${(b.x + (hor ? 0.5 : 0.5)) * T}" y1="${(b.y + 0.5) * T}" x2="${(b.x + b.w - 0.5) * T}" y2="${(b.y + b.h - 0.5) * T}" stroke="#fff" stroke-width="0.8" stroke-dasharray="3 3"/>`);
    }
    if (b.type === 'terminal') out.push(`<text x="${(b.x + b.w / 2) * T}" y="${(b.y + b.h / 2) * T + 3}" font-size="8" text-anchor="middle">T</text>`);
  }
  if (res.fitPlan) {
    const f = res.fitPlan;
    out.push(`<rect x="${f.x * T}" y="${f.y * T}" width="${f.w * T}" height="${f.h * T}" fill="none" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="4 2"/>`);
  }
  // towns
  for (const t of g.towns) out.push(`<text x="${t.x * T}" y="${t.y * T}" font-size="10" text-anchor="middle" font-weight="bold" fill="#3b1d14">${t.main ? 'Town' : 'village'}</text>`);
  // the wind rose
  const cx = W * T - 40, cy = 40, dirs = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  out.push(`<circle cx="${cx}" cy="${cy}" r="30" fill="#fff" fill-opacity="0.8" stroke="#555" stroke-width="0.5"/>`);
  // compass on screen: map north is up-left in this plan from above (x → SE, y → SW), so N points to (−1, −1)
  const rot = (dx, dy) => { const a = -3 * Math.PI / 4 + Math.atan2(dy, dx) + Math.PI / 2; return [Math.cos(a), Math.sin(a)]; };
  g.wind.rose.forEach((wgt, k) => {
    const [ux, uy] = rot(dirs[k][0], dirs[k][1]), r = 6 + wgt * 110;
    out.push(`<line x1="${cx}" y1="${cy}" x2="${cx + ux * r}" y2="${cy + uy * r}" stroke="#1d4ed8" stroke-width="3" stroke-linecap="round"/>`);
  });
  const [nx, ny] = rot(0, -1);
  out.push(`<text x="${cx + nx * 38}" y="${cy + ny * 38 + 3}" font-size="9" text-anchor="middle" font-weight="bold">N</text>`);
  out.push('</g></svg>');
  return out.join('\n');
}

// ── run ──
let failures = 0;
const rows = [];
const t0 = Date.now();
for (const [country, site] of configs) {
  const tight = ctx.run(`!!siteDef('${country}', '${site}').tight`);
  const stats = { ok: 0, cost: [], fit: { lengthen: 0, embankment: 0, none: 0 }, water: 0, forest: 0, mountains: 0, ms: 0 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = ctx.run(`checkMap('${country}', '${site}', ${seed})`);
    const problems = r.problems.slice();
    if (!tight && r.fit !== 'lengthen') problems.push('2 500 m runway does not fit after buying land (' + r.fit + ')');
    if (seed === 1) {
      const again = ctx.run(`checkMap('${country}', '${site}', 1)`);
      if (again.hash !== r.hash) problems.push('not deterministic');
    }
    if (problems.length) { failures++; console.log(`FAIL ${country}.${site} seed ${seed}: ${problems.join(' | ')}`); }
    else stats.ok++;
    stats.cost.push(r.cost); stats.fit[r.fit]++;
    stats.water += r.water; stats.forest += r.forest; stats.mountains += r.mountains; stats.ms += r.ms;
    if (SVG && seed === SVG_SEED) {
      const dir = path.join(root, 'docs/maps');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${country}-${site}.svg`), svgPlan(country, site, seed, r) + '\n');
    }
  }
  const avg = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  rows.push([country + '.' + site + (tight ? ' (tight)' : ''), stats.ok + '/' + SEEDS,
    (avg(stats.cost) / 1e6).toFixed(1) + ' / ' + (Math.max(...stats.cost) / 1e6).toFixed(1),
    stats.fit.lengthen + ' / ' + stats.fit.embankment + ' / ' + stats.fit.none,
    Math.round(stats.water / SEEDS * 100) + ' %', Math.round(stats.forest / SEEDS * 100) + ' %', Math.round(stats.mountains / SEEDS * 100) + ' %',
    Math.round(stats.ms / SEEDS) + ' ms']);
}
const head = ['map', 'ok', 'minimal M avg / max', '2500: lengthen / embankment / none', 'water', 'forest', 'mountains', 'time'];
const widths = head.map((h, k) => Math.max(h.length, ...rows.map((r) => r[k].length)));
const line = (r) => r.map((c, k) => c.padEnd(widths[k])).join('  ');
console.log(line(head));
for (const r of rows) console.log(line(r));
console.log(`${configs.length} maps × ${SEEDS} seeds in ${((Date.now() - t0) / 1000).toFixed(1)} s` + (SVG ? `; plans in ${path.join(root, 'docs/maps')}` : ''));
if (failures) { console.log(failures + ' map(s) failed'); process.exit(1); }
console.log('all good');
