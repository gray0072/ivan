'use strict';

// Vesper Drive — checks the compiled city: node tools/city-check.js [--loops] [--all] [--part lanes|rest]
// Two processes share the work: "lanes" samples every metre of every lane, "rest" does all other checks; both compile the same city.
//   connected      every crossing can be reached from the garage, also while the Low Road is under water
//   gradients      no road steeper than 14 %; no step over 0.15 m between two samples 1 m apart on any lane
//   edges          a car that leaves any road, to the side or slantwise, meets no step over 0.4 m within 14 m that no rail closes
//   free lanes     nothing solid within a car's width on any lane; no house on a road
//   crossings      no motorway crossed at its own level, 5 m of air under every bridge over a road, no crossings too near to each other
//   the river      no bank fills it
//   places, jumps  on dry land, reachable, jumps off the lanes
//   the same twice, the time of compile and of ground() in own processor time: ground under 3 µs, compile under 4 s on the slow cores of
//   tools/cpu4.sh, start-up of Node and the collector included, or, when the machine is busy, under 14 times a fixed piece of work done beside it (10 is usual)
// --loops also writes good closed rounds of every district into docs/loops.txt (node ids for data/races.js). --all lists every finding.
// Ends with "city-check: OK" or the number of failures (exit code 1).

const PART = process.argv.includes('--part') ? process.argv[process.argv.indexOf('--part') + 1] : null;
if (!PART) {
  const { spawn } = require('child_process'), more = process.argv.slice(2), t0 = Date.now();
  const run = (part) => new Promise((done) => { const p = spawn(process.execPath, [__filename, ...more, '--part', part]); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (code) => done({ out, code })); });
  Promise.all(['rest', 'lanes'].map(run)).then((all) => {
    for (const r of all) process.stdout.write(r.out); const failed = all.filter((r) => r.code).length;
    console.log((failed ? `city-check: FAILED in ${failed} of 2 parts` : 'city-check: OK') + ` (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(failed ? 1 : 0);
  });
  return;
}
const LANES = PART === 'lanes', REST = PART === 'rest';
const fs = require('fs'), path = require('path'), L = require('./lib.js'), G = L.load(), { City, CITY, Utils } = G, ALL = process.argv.includes('--all');
let failures = 0;
const report = (name, list, info = '') => { if (list.length) failures++; console.log(`${list.length ? 'FAIL' : 'ok  '} ${name}${info ? ': ' + info : ''}${list.length ? ` — ${list.length} found` : ''}`); for (const l of list.slice(0, ALL ? 1e9 : 8)) console.log('       ' + l); };
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
// the fixed piece of work: objects in a map, roots and sines, as in a compile
const fixed = () => { const t0 = cpu(), m = new Map(); let sum = 0; for (let i = 0; i < 900000; i++) { const x = (i * 7919) % 50021, k = x * 31 + (i & 7), o = m.get(k); if (o) { o.n++; sum += Math.sqrt(o.x * o.x + i) * Math.sin(o.n); } else m.set(k, { x, n: 0 }); } fixed.sum = sum; return cpu() - t0; };
let t = cpu(); const w0 = performance.now(), c = City.compile(CITY), first = cpu() - t; const wall = performance.now() - w0;
const at = (p) => `(${p.x.toFixed(0)}, ${p.z.toFixed(0)})`, km = (v) => (v / 1000).toFixed(1);

// ---------- figures ----------
if (REST) {
const kinds = {}; for (const r of c.roads) kinds[r.kind] = (kinds[r.kind] || 0) + r.length; kinds.motorway /= 2;
console.log(`city: ${km(Object.values(kinds).reduce((a, b) => a + b))} km of road (${Object.entries(kinds).map(([k, v]) => `${k} ${km(v)}`).join(', ')}), ${c.roads.length} roads, ${c.nodes.length} nodes, ${c.blocks.length} blocks, ${c.walls.length} walls, ${c.props.length} props, ${c.lots.length} lots, ${c.places.length} places`);
const by = {}; for (const r of c.roads) if (r.kind !== 'motorway' && r.kind !== 'ramp') by[r.district] = (by[r.district] || 0) + r.length; console.log('      by district: ' + Object.entries(by).map(([k, v]) => `${k} ${km(v)}`).join(', '));
const bends = {}; for (const r of c.roads) for (const p of r.pts) if (p.k) (bends[r.district] = bends[r.district] || []).push(1 / Math.abs(p.k));
console.log(`      bridges ${c.roads.filter((r) => r.level === 'bridge').length}, tunnels ${c.roads.filter((r) => r.level === 'tunnel').map((r) => `${r.name} ${r.length.toFixed(0)} m`).join(', ')}; highest road ${Math.max(...c.roads.flatMap((r) => r.pts.map((p) => p.y))).toFixed(0)} m`);
}

// ---------- connected ----------
if (REST) {
  const from = City.nearestRoad(c, c.places.find((p) => p.id === c.garage).x, c.places.find((p) => p.id === c.garage).z).road;
  const reach = (tide, directed) => { const seen = new Set([c.roads[from].ai]), q = [...seen]; while (q.length) { const i = q.pop(); for (const k of c.nodes[i].roads) { const r = c.roads[k]; if (r.closed === 'tide' && !tide) continue; for (const j of directed && r.oneway ? (r.ai === i ? [r.bi] : []) : [r.ai, r.bi]) if (!seen.has(j)) { seen.add(j); q.push(j); } } } return c.nodes.filter((n, i) => !seen.has(i)); };
  const only = (l) => l.filter((n) => !n.roads.every((k) => c.roads[k].closed === 'tide')).map((n) => `${n.id} ${at(n)}`);
  report('connected', only(reach(true)), `${c.nodes.length} nodes`); report('connected at high tide', only(reach(false)));
  report('connected the right way round', only(reach(false, true)));
  report('dead ends', c.nodes.filter((n) => n.kind === 'end').map((n) => `${n.id} ${at(n)}`));
}

// ---------- gradients, steps, free lanes ----------
if (LANES) {
  const steep = [], steps = [], blocked = [], curb = [], float = [], out = [], worst = {}; let top = 0, samples = 0, maxStep = 0;
  for (const r of c.roads) {
    for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1], g = Math.abs(b.y - a.y) / (Math.hypot(b.x - a.x, b.z - a.z) || 1); worst[r.kind] = Math.max(worst[r.kind] || 0, g); top = Math.max(top, g); if (g > 0.14) steep.push(`${r.id} ${at(a)} ${(g * 100).toFixed(1)} %`); }
    const sides = []; for (const dir of r.oneway ? [1] : [1, -1]) for (let k = 0; k < Math.max(1, r.oneway ? r.lanes : r.lanes / 2); k++) sides.push(City.lane(c, r.i, dir, k));
    let told = 0, toldB = 0, toldF = 0;
    for (const side of sides) {
      let prev = null, px, pz;
      for (let s = 0; s <= r.length; s += 1) {
        const p = City.at(c, r.i, s, side), g = City.ground(c, p.x, p.z, p.y); samples++;
        if (prev !== null) { const d = Math.abs(g.y - prev), m = Math.max(1, Math.hypot(p.x - px, p.z - pz)); if (d / m > maxStep) maxStep = d / m; if (d > 0.15 * m && told++ < 1) steps.push(`${r.id} s ${s} side ${side.toFixed(1)} ${at(p)} ${d.toFixed(2)} m`); }
        if (Math.abs(g.y - p.y) > 0.35 && toldF++ < 1) float.push(`${r.id} s ${s} side ${side.toFixed(1)} ${at(p)}: ground ${g.y.toFixed(2)}, road ${p.y.toFixed(2)}`);
        prev = g.y; px = p.x; pz = p.z;
        const n = City.hits(c, p.x, p.z, g.y, 1, out); if (n && toldB++ < 1) blocked.push(`${r.id} s ${s} side ${side.toFixed(1)} ${at(p)}: ${out[0].kind}`);
      }
    }
  }
  report('gradients', steep, `steepest ${(top * 100).toFixed(1)} % (${Object.entries(worst).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}`).join(', ')})`);
  report('steps on the lanes', steps, `${samples} samples, largest ${maxStep.toFixed(3)} m per metre`); report('the ground is the road', float); report('free lanes', blocked);
  // the land may not stand above a road, nor hang in the air over one
  const land = [], T = c.terrain;
  for (const r of c.roads) if (r.level !== 'tunnel') for (const p of r.pts) for (const side of [-0.95, 0, 0.95]) { const x = p.x - p.tz * side * r.width / 2, z = p.z + p.tx * side * r.width / 2, y = City.terrain(c, x, z); if (y > p.y - 0.01 && (land[land.length - 1] || '').split(' ')[0] !== r.id) land.push(`${r.id} ${at(p)} land ${y.toFixed(2)} road ${p.y.toFixed(2)}`); }
  report('the land stays below the roads', land);
  // deep cuts and high banks tell that a line does not fit its hill
  const cuts = []; for (const r of c.roads) if (r.level === 'ground') { let worstD = 0, wp = null; for (const p of r.pts) { const d = p.y - G.CityRoads.sample({ ...T, h: T.natural }, p.x, p.z); if (Math.abs(d) > Math.abs(worstD)) { worstD = d; wp = p; } } if (Math.abs(worstD) > 12) cuts.push(`${r.id} ${at(wp)} ${worstD.toFixed(0)} m`); }
  console.log(`      cuts and banks over 12 m: ${cuts.length ? cuts.join('; ') : 'none'}`);
}

// ---------- edges: rails wherever a car would drop or run into a bank ----------
if (LANES) {
  const list = [], out = [], WAYS = [[1, 0], [0.7, 0.7], [0.7, -0.7]]; let samples = 0, worst = 0, metres = 0; City.setTide(c, 1);
  for (const r of c.roads) if (r.level !== 'tunnel') for (const side of [-1, 1]) {
    let last = -99;
    for (let s = 1.5; s < r.length; s += 3) {
      const m = City.at(c, r.i, s, 0), rx = -Math.cos(m.a) * side, rz = Math.sin(m.a) * side, hw = r.width / 2; let hit = null;
      for (const [u, v] of WAYS) {
        const dx = rx * u + Math.sin(m.a) * v, dz = rz * u + Math.cos(m.a) * v; let y = m.y;
        for (let d = 0; d < 15; d += 0.4) {
          const x = m.x + rx * (hw - 1) + dx * d, z = m.z + rz * (hw - 1) + dz * d; samples++; if (City.hits(c, x, z, y, 0.95, out)) break;
          const g = City.ground(c, x, z, y + 0.6), dy = g.y - y; if (d && Math.abs(dy) > 0.4) { if (!hit || Math.abs(dy) > Math.abs(hit.dy)) hit = { x, z, dy }; break; } if (g.water > 1) break; y = g.y;
        }
      }
      if (!hit) continue; metres += 3; worst = Math.max(worst, Math.abs(hit.dy)); if (s - last > 7) list.push(`${r.id} ${r.level} s ${s.toFixed(0)} ${at(hit)}: ${hit.dy.toFixed(1)} m`); last = s;
    }
  }
  report('no edge without a rail', list, `${samples} samples, ${metres} m open, worst step ${worst.toFixed(1)} m`);
}

// ---------- houses ----------
if (REST) {
  const bad = [];
  for (const b of c.blocks) for (const r of c.roads) {
    if (r.level === 'tunnel') continue; const R = Math.hypot(b.w, b.d) / 2 + r.width / 2 + 14;
    for (let i = 0; i + 1 < r.pts.length; i++) { const p = r.pts[i]; if (Math.abs(p.x - b.x) > R || Math.abs(p.z - b.z) > R) continue; const d = G.CityFill.segBox(p.x, p.z, r.pts[i + 1].x, r.pts[i + 1].z, b) - r.width / 2, free = b.place ? 1 : r.kind === 'lane' ? 1.95 : 3.95; if (d < free) { bad.push(`${b.style} ${at(b)} ${d.toFixed(1)} m from ${r.id}`); break; } }
  }
  report('houses off the roads', bad, `${c.blocks.length} blocks`);
  const wet = c.blocks.filter((b) => City.ground(c, b.x, b.z, null).water > 0 && b.style !== 'container').map((b) => `${b.style} ${at(b)}`); report('houses on dry land', wet);
}

// ---------- rivers ----------
if (REST) {
  const T = c.terrain, dry = []; let n = 0;
  for (const r of CITY.rivers) if (r.path) for (let i = 0; i + 1 < r.path.length; i++) for (let t = 0; t < 1; t += 0.1) { const x = r.path[i][0] + (r.path[i + 1][0] - r.path[i][0]) * t, z = r.path[i][1] + (r.path[i + 1][1] - r.path[i][1]) * t; n++; if (City.terrain(c, x, z) > r.y - 0.3) dry.push(`${r.id} ${at({ x, z })} land ${City.terrain(c, x, z).toFixed(1)}`); }
  report('the river is open', dry, `${n} points`);
}

// ---------- crossings ----------
if (REST) {
  const near = []; for (let i = 0; i < c.nodes.length; i++) for (let j = i + 1; j < c.nodes.length; j++) { const a = c.nodes[i], b = c.nodes[j]; if (a.r && b.r && Math.hypot(a.x - b.x, a.z - b.z) < Math.min(26, a.r + b.r - 2)) near.push(`${a.id} and ${b.id} ${at(a)}`); }
  report('crossings apart', near);
  report('air under bridges', c.over.filter((o) => o.gap < 5).map((o) => `${o.up} over ${o.low} ${at(o)} ${o.gap.toFixed(1)} m`), `${c.over.length} crossings on two levels, least ${Math.min(...c.over.map((o) => o.gap)).toFixed(1)} m`);
  report('ramps cross nothing', c.nodes.filter((n) => n.roads.some((i) => c.roads[i].kind === 'ramp') && n.roads.some((i) => !['ramp', 'motorway', 'avenue'].includes(c.roads[i].kind))).map((n) => `${n.id} ${at(n)}`));
  report('road ends meet their nodes', c.roads.flatMap((r) => [[r.pts[0], c.nodes[r.ai]], [r.pts[r.pts.length - 1], c.nodes[r.bi]]].filter(([p, n]) => Math.hypot(p.x - n.x, p.z - n.z) > 0.6 || Math.abs(p.y - n.y) > 0.02).map(([p, n]) => `${r.id} at ${n.id} ${Math.hypot(p.x - n.x, p.z - n.z).toFixed(1)} m`)));
}

// ---------- places and jumps ----------
if (REST) {
  const bad = [], out = [];
  for (const p of c.places) { const g = City.ground(c, p.x, p.z, p.y); if (g.water > 0 || g.y < 0.8) bad.push(`${p.id} under water`); if (City.hits(c, p.x, p.z, g.y, 2.2, out)) bad.push(`${p.id} ${at(p)} blocked: ${out[0].kind}`); if (g.road >= 0) bad.push(`${p.id} stands on ${c.roads[g.road].id}`);
    for (let d = 0; d < 26; d += 1) { const x = p.x + Math.sin(p.a) * d, z = p.z + Math.cos(p.a) * d; if (City.ground(c, x, z, p.y).road >= 0) break; if (City.hits(c, x, z, p.y, 1.2, out)) { bad.push(`${p.id} ${at(p)}: no way to the road, ${out[0].kind}`); break; } } }
  report('places', bad, `${c.places.length}`);
  const j = c.ramps.filter((r) => { for (let d = -r.l / 2 - 8; d <= r.l / 2 + 26; d += 2) { const x = r.x + Math.sin(r.a) * d, z = r.z + Math.cos(r.a) * d, g = City.ground(c, x, z, null); if (d < r.l / 2 && g.road >= 0) return true; if (City.hits(c, x, z, g.y + (d > r.l / 2 ? 0.5 : 0), 1, out) && out[0].kind !== 'ramp') return true; } return false; }).map((r) => at(r));
  report('jumps are free', j, `${c.ramps.length}`);
}

// ---------- repeatable, fast ----------
if (REST) {
  const pick = (q) => JSON.stringify([q.roads.map((r) => [r.id, r.length, r.pts[1]]), q.blocks.length, q.blocks[100], q.props.length, q.walls.length]);
  fixed(); const f0 = fixed(); t = cpu(); const again = City.compile(CITY), second = cpu() - t, share = second / ((f0 + fixed()) / 2); report('the same twice', pick(again) === pick(c) ? [] : ['two compiles differ']);
  const rnd = Utils.rng(5), N = 200000, xs = new Float64Array(N), zs = new Float64Array(N), ys = new Float64Array(N);
  for (let i = 0; i < N; i++) { const r = c.roads[Math.floor(rnd() * c.roads.length)], p = City.at(c, r.i, rnd() * r.length, (rnd() * 2 - 1) * r.width); xs[i] = p.x; zs[i] = p.z; ys[i] = p.y; }
  let sum = 0, best = 1e9; for (let k = 0; k < 4; k++) { t = cpu(); for (let i = 0; i < N; i++) sum += City.ground(c, xs[i], zs[i], ys[i]).y; best = Math.min(best, (cpu() - t) / N * 1000); }
  const out = []; t = cpu(); for (let i = 0; i < N; i++) sum += City.hits(c, xs[i], zs[i], ys[i], 1, out); const hit = (cpu() - t) / N * 1000;
  t = cpu(); let len = 0; for (let i = 0; i < 100; i++) len += City.route(c, { x: xs[i], z: zs[i] }, { x: xs[i + 100], z: zs[i + 100] }).length; const route = (cpu() - t) / 100;
  report('speed', [first > 4000 && share > 14 && `compile ${first.toFixed(0)} ms`, best > 3 && `ground ${best.toFixed(2)} µs`].filter(Boolean), `compile ${first.toFixed(0)} ms cold (${wall.toFixed(0)} ms on the clock), ${second.toFixed(0)} ms warm, ${share.toFixed(1)} times the fixed work; ground ${best.toFixed(2)} µs, hits ${hit.toFixed(2)} µs, route ${route.toFixed(2)} ms (mean ${(len / 100).toFixed(0)} m)`);
}

// ---------- good rounds for the races ----------
if (REST && process.argv.includes('--loops')) {
  const lines = ['Closed rounds for data/races.js, made by tools/city-check.js --loops: gates (node ids), length, sharp bends (over 50° within 40 m), climb, surfaces.', 'Drive them in this order with City.route from gate to gate. "wide" = the round leaves its district for a part.', ''];
  const few = [];
  for (const d of c.districts) {
    const rnd = Utils.rng(Utils.hashText(d.id)), own = c.nodes.filter((n) => n.kind === 'cross' && City.districtAt(c, n.x, n.z) === d.id && n.roads.some((i) => !['motorway', 'ramp'].includes(c.roads[i].kind))), found = [];
    for (let tries = 0; tries < 1600 && found.length < 40; tries++) {
      const n = 3 + Math.floor(rnd() * 3), gates = []; for (let i = 0; i < n; i++) gates.push(own[Math.floor(rnd() * own.length)]);
      const mx = gates.reduce((s, g) => s + g.x, 0) / n, mz = gates.reduce((s, g) => s + g.z, 0) / n; gates.sort((a, b) => Math.atan2(a.x - mx, a.z - mz) - Math.atan2(b.x - mx, b.z - mz));
      if (gates.some((g, i) => Math.hypot(g.x - gates[(i + 1) % n].x, g.z - gates[(i + 1) % n].z) < 160)) continue;
      const used = new Set(), pts = []; let len = 0, ok = true, home = 0;
      for (let i = 0; i < n && ok; i++) {
        const r = City.route(c, gates[i], gates[(i + 1) % n], { avoid: (q) => used.has(q.i) || q.kind === 'motorway' || q.kind === 'ramp', strict: true });
        if (!r.length || r.length > 3000) { ok = false; break; } len += r.length; for (const k of r.roads) { if (used.has(k) && c.roads[k].length > 30) ok = false; used.add(k); if (c.roads[k].district === d.id) home += c.roads[k].length; } pts.push(...r.pts);
      }
      if (!ok || len < 2000 || len > 6000 || home < len * 0.6) continue;
      let sharp = 0, climb = 0, back = false; const surf = {};
      for (let i = 1, last = -99, s = 0; i + 6 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], st = Math.hypot(b.x - a.x, b.z - a.z); s += st; climb += Math.max(0, b.y - a.y); surf[a.surface] = (surf[a.surface] || 0) + st;
        const h = (p, q) => Math.atan2(q.x - p.x, q.z - p.z); let j = i + 1, far = 0; while (j + 1 < pts.length && far < 40) { far += Math.hypot(pts[j + 1].x - pts[j].x, pts[j + 1].z - pts[j].z); j++; }
        const turn = st > 0.5 ? Math.abs(Utils.angle(h(pts[j - 1], pts[j]) - h(pts[i - 1], a))) : 0; if (turn > 2.9) back = true; if (turn > 0.87 && s - last > 45) { sharp++; last = s; }
      }
      if (back && d.id !== 'hills') continue;
      const key = [...used].filter((k) => c.roads[k].length > 60).sort((a, b) => a - b); if (found.some((f) => f.key.filter((k) => used.has(k)).length > 0.8 * Math.max(key.length, f.key.length))) continue;   // the same round again
      found.push({ gates, len, sharp, climb, surf, key, wide: home < len * 0.95 });
    }
    // ten that differ in length and bends
    const pick = []; while (pick.length < 10 && found.length) { found.sort((a, b) => score(b) - score(a)); pick.push(found.shift()); }
    function score(f) { return Math.min(4, ...pick.map((p) => Math.abs(p.len - f.len) / 500 + Math.abs(p.sharp - f.sharp) / 3 + (p.gates.some((g) => f.gates.includes(g)) ? 0 : 1))) + (f.wide ? 0 : 0.5); }
    pick.sort((a, b) => a.len - b.len); if (pick.length < 4) few.push(`${d.id}: only ${pick.length}`);
    lines.push(`== ${d.name} (${d.id})`); for (const f of pick) lines.push(`${(f.len / 1000).toFixed(2)} km  ${String(f.sharp).padStart(2)} bends  ${String(f.climb.toFixed(0)).padStart(3)} m up  ${Object.entries(f.surf).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} ${(v / f.len * 100).toFixed(0)}%`).join(' ')}${f.wide ? '  wide' : ''}  [${f.gates.map((g) => `'${g.id}'`).join(', ')}]`); lines.push('');
  }
  fs.writeFileSync(path.join(L.ROOT, 'docs/loops.txt'), lines.join('\n')); report('rounds of 2–6 km in every district', few, 'docs/loops.txt');
}
if (failures) console.log(`${PART}: ${failures} FAILED`); process.exit(failures ? 1 : 0);
