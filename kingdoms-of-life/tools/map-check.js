#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks the hand-made maps (data/maps/, spec/adventure.md › Map) and prints each as ASCII:
//   - the size matches `rows`, every letter is a biome, the rim is rock;
//   - the capital, every object, neutral and hunter spawn stands on a passable tile, inside the map, one thing a tile;
//   - every passable tile is reachable from the capital (8 directions, a diagonal never cuts a rock corner) with the
//     path rule of session 7a: a tile with an object (or a colony) is entered only as a path's target, never passed
//     through (sim/path.js), so an object on a narrow pass must not shut what lies behind it; a current or a whirlpool
//     carries on to its exit; currents and whirlpools lead to passable tiles; whirlpools come in pairs;
//   - every neutral has a free tile next to it (no object) that a path reaches: the battle starts from there;
//   - a settlement site in every biome but rock; a source of every stock atom (C, N, P), a C source near the capital;
//   - a guard stands next to what it guards and what it guards exists; the Lair is guarded by the chapter's boss;
//   - every blueprint names a molecule; hunter kinds are creatures;
//   - a warning (not a failure) lists the unguarded objects a Leader cannot reach while every neutral still stands;
//   - session 10d, the fossil bed (`bed`, sim/fossils.js): on a free passable tile (no object, neutral nor capital),
//     out of every neutral's zone, and it and at least FOSSIL_MAP_SHOW fossils reachable from the capital without
//     passing a strong guard (STRONG: the far and Equatorial Sea guards of tools/battle-check.js GROUPS, the boss) —
//     a near or middle guard on the way may be fought, so it does not shut the way;
//   - session 11a, chapters by number: a map may name its own letters (`legend`); a biome with `noSite` (the river, a
//     ford) needs no site; a blueprint of a molecule not in the data yet is a warning on a later chapter's map (its
//     chemistry comes in a later session: sim/state.js keeps it off); on a map with both realms (CONDITIONS[c].realm:
//     💧 water, 🐾 land): each realm is one connected area from the capital (its own tiles and the meeting tiles — a
//     biome with no realm condition: the coast, the fords; objects entered only as a path's end), no object, neutral or
//     capital stands on the river or a ford, and every guard has a free tile next to it that the realm of what it
//     guards reaches (a meeting tile: either realm; a guard of nothing: either realm).
// Usage: node kingdoms-of-life/tools/map-check.js [--quiet]   — exits 1 on any failure.

const load = require('./sim-load');
const ctx = load();
const quiet = process.argv.includes('--quiet');
const errors = [], warnings = [];
const err = (s) => errors.push(s);

const NEAR_C = 8;   // a C source this many tiles (Chebyshev) from the capital at most
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

const D = ctx.run('({ CONDITIONS, CHAPTERS, MAPS, BIOMES, BIOME_BY_LETTER, SOURCE_KINDS, MOLECULES, UNITS, STOCK_ATOMS, FOSSIL_MAP_SHOW })');
// session 10d: the guards stronger than "middle" (tools/battle-check.js GROUPS far + equator; keep the two lists alike)
const STRONG = ['gPhos', 'gDepths1', 'gH2s', 'gSmokers', 'gPeroxide', 'gCreatine', 'gDepths2', 'gEq1', 'gEq2', 'boss'];

for (const ch of Object.keys(D.CHAPTERS)) {
  const chapter = D.CHAPTERS[ch], m = D.MAPS[chapter.map], tag = 'chapter ' + ch + ' (' + chapter.map + ')';
  if (!m) { err(tag + ': no map'); continue; }
  if (m.rows.length !== m.h) err(tag + ': ' + m.rows.length + ' rows, h is ' + m.h);
  m.rows.forEach((r, y) => {
    if (r.length !== m.w) err(tag + ': row ' + y + ' has ' + r.length + ' letters, w is ' + m.w);
    for (const c of r) if (!(m.legend || D.BIOME_BY_LETTER)[c]) err(tag + ': row ' + y + ' has the letter ' + c + ', not a biome');
  });
  const letter = (x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? m.rows[y][x] : '#');
  const legend = m.legend || D.BIOME_BY_LETTER;   // session 11a: a map's own letters
  const biome = (x, y) => legend[letter(x, y)];
  const pass = (x, y) => !!biome(x, y) && !D.BIOMES[biome(x, y)].impassable;
  for (let x = 0; x < m.w; x++) if (pass(x, 0) || pass(x, m.h - 1)) err(tag + ': the rim is open at column ' + x);
  for (let y = 0; y < m.h; y++) if (pass(0, y) || pass(m.w - 1, y)) err(tag + ': the rim is open at row ' + y);

  // one thing a tile, all on passable tiles
  const taken = {};
  const place = (what, x, y) => {
    if (!pass(x, y)) err(tag + ': ' + what + ' stands on ' + (biome(x, y) || 'nothing') + ' at ' + x + ',' + y);
    const k = x + ',' + y;
    if (taken[k]) err(tag + ': ' + what + ' and ' + taken[k] + ' share ' + k); else taken[k] = what;
  };
  place('the capital', m.capital.x, m.capital.y);
  const byId = {};
  for (const o of m.objects) { place(o.id, o.x, o.y); if (byId[o.id]) err(tag + ': two objects ' + o.id); byId[o.id] = o; }
  for (const n of m.neutrals) place(n.id, n.x, n.y);
  for (const h of m.hunterSpawns || []) if (!pass(h.x, h.y)) err(tag + ': a hunter spawn on rock at ' + h.x + ',' + h.y);

  // reachability from the capital: plain, then with every neutral and guarded object in the way
  const guarded = new Set(m.neutrals.filter((n) => n.guards).map((n) => n.guards));
  const blocked = new Set(m.neutrals.map((n) => n.x + ',' + n.y)
    .concat(m.objects.filter((o) => guarded.has(o.id)).map((o) => o.x + ',' + o.y)));
  const jumps = {};
  for (const o of m.objects) {
    if (o.t === 'current') jumps[o.x + ',' + o.y] = o.to;
    if (o.t === 'whirlpool') { const p = byId[o.pair]; if (p) jumps[o.x + ',' + o.y] = { x: p.x, y: p.y }; }
  }
  // the tiles a path ends on and never passes: every object (sim/path.js blockedTiles; the capital is the start)
  const objTile = new Set(m.objects.map((o) => o.x + ',' + o.y));
  function flood(withNeutrals) {
    const seen = new Set([m.capital.x + ',' + m.capital.y]), q = [[m.capital.x, m.capital.y]];
    const shut = withNeutrals instanceof Set ? withNeutrals : withNeutrals ? blocked : null;
    const ok = (x, y) => pass(x, y) && !(shut && shut.has(x + ',' + y));
    while (q.length) {
      const [x, y] = q.shift(), out = [];
      const k0 = x + ',' + y, j0 = jumps[k0];
      // an object's tile: reached, but the way goes on only through a current's or a whirlpool's exit
      if (objTile.has(k0) && !(x === m.capital.x && y === m.capital.y)) { if (j0) for (const [nx, ny] of [[j0.x, j0.y]]) { const k = nx + ',' + ny; if (!seen.has(k) && ok(nx, ny)) { seen.add(k); q.push([nx, ny]); } } continue; }
      for (const [dx, dy] of DIRS) {
        if (dx && dy && (!pass(x + dx, y) || !pass(x, y + dy))) continue;
        out.push([x + dx, y + dy]);
      }
      const j = jumps[x + ',' + y];
      if (j) out.push([j.x, j.y]);
      for (const [nx, ny] of out) {
        const k = nx + ',' + ny;
        if (!seen.has(k) && ok(nx, ny)) { seen.add(k); q.push([nx, ny]); }
      }
    }
    return seen;
  }
  const reach = flood(false);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (pass(x, y) && !reach.has(x + ',' + y)) err(tag + ': ' + x + ',' + y + ' (' + biome(x, y) + ') cannot be reached from the capital');
  // a neutral is fought from a free tile next to it that a path reaches
  for (const n of m.neutrals) {
    let free = false;
    for (const [dx, dy] of DIRS) { const k = (n.x + dx) + ',' + (n.y + dy); if (reach.has(k) && !objTile.has(k) && !m.neutrals.some((o) => o.x === n.x + dx && o.y === n.y + dy)) free = true; }
    if (!free) err(tag + ': neutral ' + n.id + ' has no free tile next to it that a path reaches');
  }
  const reachN = flood(true);
  const shut = m.objects.filter((o) => !guarded.has(o.id) && !reachN.has(o.x + ',' + o.y)).map((o) => o.id);
  if (shut.length) warnings.push(tag + ': behind neutrals at the start: ' + shut.join(', '));

  // session 10d: the fossil bed and the fossils that uncover its map, reachable past the near and middle guards
  if (m.bed) {
    const b = m.bed, k = b.x + ',' + b.y, cheb = (a, c) => Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y));
    if (!pass(b.x, b.y)) err(tag + ': the fossil bed stands on ' + (biome(b.x, b.y) || 'nothing') + ' at ' + k);
    if (taken[k]) err(tag + ': the fossil bed and ' + taken[k] + ' share ' + k);
    for (const n of m.neutrals) if (cheb(n, b) <= 1) err(tag + ': the fossil bed is in the zone of ' + n.id);
    const strong = new Set(m.neutrals.map((n) => n.x + ',' + n.y));
    for (const n of m.neutrals) if (STRONG.includes(n.id)) for (const [dx, dy] of DIRS) strong.add((n.x + dx) + ',' + (n.y + dy));
    for (const o of m.objects) { const g = m.neutrals.find((n) => n.guards === o.id); if (g && STRONG.includes(g.id)) strong.add(o.x + ',' + o.y); }
    const reachS = flood(strong);
    if (!reachS.has(k)) err(tag + ': the fossil bed at ' + k + ' cannot be reached without passing a far guard');
    const fos = m.objects.filter((o) => o.t === 'fossil'), ok = fos.filter((o) => reachS.has(o.x + ',' + o.y));
    if (ok.length < D.FOSSIL_MAP_SHOW) err(tag + ': only ' + ok.length + ' of ' + fos.length + ' fossils can be reached without a far guard (' + D.FOSSIL_MAP_SHOW + ' needed for the fossil map)');
    if (!quiet) console.log(tag + ': the fossil bed at ' + k + ' (' + biome(b.x, b.y) + '); fossils reached past near and middle guards: ' + ok.map((o) => o.id).join(', ') + ' of ' + fos.length);
  }

  // currents, whirlpools
  for (const o of m.objects) {
    if (o.t === 'current' && (!o.to || !pass(o.to.x, o.to.y))) err(tag + ': current ' + o.id + ' leads to rock');
    if (o.t === 'whirlpool' && (!byId[o.pair] || byId[o.pair].pair !== o.id)) err(tag + ': whirlpool ' + o.id + ' has no pair that names it back');
  }

  // sites, sources, blueprints
  const siteBiomes = new Set(m.objects.filter((o) => o.t === 'site').map((o) => biome(o.x, o.y)));
  const onMap = new Set(m.rows.flatMap((r, y) => [...r].map((c, x) => biome(x, y))));
  for (const b of Object.keys(D.BIOMES)) if (!D.BIOMES[b].impassable && !D.BIOMES[b].noSite && onMap.has(b) && !siteBiomes.has(b)) err(tag + ': no settlement site in ' + b);
  const srcAtoms = {};
  for (const o of m.objects.filter((o) => o.t === 'source')) {
    const k = D.SOURCE_KINDS[o.kind];
    if (!k) { err(tag + ': source ' + o.id + ' of an unknown kind ' + o.kind); continue; }
    (srcAtoms[k.atom] = srcAtoms[k.atom] || []).push(o);
  }
  for (const a of D.STOCK_ATOMS) if (!srcAtoms[a]) err(tag + ': no source of ' + a);
  const cheb = (o) => Math.max(Math.abs(o.x - m.capital.x), Math.abs(o.y - m.capital.y));
  if (srcAtoms.C && !srcAtoms.C.some((o) => cheb(o) <= NEAR_C)) err(tag + ': no C source within ' + NEAR_C + ' tiles of the capital');
  for (const o of m.objects.filter((o) => o.t === 'blueprint')) {
    if (D.MOLECULES[o.mol]) continue;
    if (+ch > 1) warnings.push(tag + ': blueprint ' + o.id + ' names a molecule not in the data yet (' + o.mol + '): it stays off the map');
    else err(tag + ': blueprint ' + o.id + ' names no molecule (' + o.mol + ')');
  }

  // session 11a: the two realms (spec/chapter2.md › 5.1, 8)
  const realms = Object.keys(D.CONDITIONS).filter((c) => D.CONDITIONS[c].realm && [...onMap].some((b) => D.BIOMES[b].cond.includes(c)));
  if (realms.length) {
    const realmOf = (b) => D.BIOMES[b].cond.filter((c) => D.CONDITIONS[c].realm);
    const inRealm = (x, y, r) => pass(x, y) && (realmOf(biome(x, y)).length === 0 || realmOf(biome(x, y)).includes(r));
    const narrow = (x, y) => pass(x, y) && D.BIOMES[biome(x, y)].noSite;
    for (const [what, list] of [['object', m.objects], ['neutral', m.neutrals], ['capital', [Object.assign({ id: 'the capital' }, m.capital)]]]) {
      for (const o of list) if (narrow(o.x, o.y)) err(tag + ': ' + what + ' ' + o.id + ' stands on the ' + biome(o.x, o.y) + ' at ' + o.x + ',' + o.y + ' (it would close the road)');
    }
    const floodRealm = (r) => {
      const seen = new Set([m.capital.x + ',' + m.capital.y]), q = [[m.capital.x, m.capital.y]];
      while (q.length) {
        const [x, y] = q.shift(), k0 = x + ',' + y, out = [];
        if (objTile.has(k0) && !(x === m.capital.x && y === m.capital.y)) { const j = jumps[k0]; if (j) out.push([j.x, j.y]); }
        else {
          for (const [dx, dy] of DIRS) { if (dx && dy && (!pass(x + dx, y) || !pass(x, y + dy))) continue; out.push([x + dx, y + dy]); }
          if (jumps[k0]) out.push([jumps[k0].x, jumps[k0].y]);
        }
        for (const [nx, ny] of out) { const k = nx + ',' + ny; if (!seen.has(k) && inRealm(nx, ny, r)) { seen.add(k); q.push([nx, ny]); } }
      }
      return seen;
    };
    const reachR = {};
    for (const r of realms) {
      reachR[r] = floodRealm(r);
      let total = 0, miss = [];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (inRealm(x, y, r)) { total++; if (!reachR[r].has(x + ',' + y)) miss.push(x + ',' + y); }
      if (miss.length) err(tag + ': the realm ' + r + ' is not one area: ' + miss.length + ' of its ' + total + ' tiles cannot be reached from the capital (' + miss.slice(0, 6).join(' ') + ')');
      if (!quiet) console.log(tag + ': realm ' + r + ' — ' + total + ' tiles, one area from the capital');
    }
    // every guard can be fought by the realm of what it guards
    for (const n of m.neutrals) {
      const o = n.guards && byId[n.guards], rs = o ? realmOf(biome(o.x, o.y)) : [];
      const need = rs.length ? rs : realms;
      const ok = need.some((r) => DIRS.some(([dx, dy]) => {
        const x = n.x + dx, y = n.y + dy, k = x + ',' + y;
        return reachR[r].has(k) && !objTile.has(k) && !m.neutrals.some((q) => q.x === x && q.y === y);
      }));
      if (!ok) err(tag + ': neutral ' + n.id + ' has no free tile next to it that the ' + need.join(' or ') + ' realm reaches');
    }
  }

  // guards
  for (const n of m.neutrals) {
    for (const s of n.army.concat(n.alt || [])) if (!D.UNITS[s.u]) err(tag + ': neutral ' + n.id + ' has an unknown creature ' + s.u);
    if (!n.guards) continue;
    const o = byId[n.guards];
    if (!o) { err(tag + ': neutral ' + n.id + ' guards nothing (' + n.guards + ')'); continue; }
    if (Math.max(Math.abs(o.x - n.x), Math.abs(o.y - n.y)) !== 1) err(tag + ': neutral ' + n.id + ' does not stand next to ' + o.id);
  }
  const lair = m.objects.find((o) => o.t === 'lair');
  if (!lair) err(tag + ': no Lair');
  else if (!m.neutrals.some((n) => n.guards === lair.id && n.army.some((s) => s.u === chapter.boss))) err(tag + ': the Lair is not guarded by the boss ' + chapter.boss);
  for (const h of chapter.hunters || []) if (!D.UNITS[h.u]) err(tag + ': hunter ' + h.u + ' is not a creature');

  if (!quiet) printMap(m, tag, byId);
}

// the map as letters, with the capital (@), objects (s source, b blueprint, * site, L lair, ~ current, o whirlpool,
// + snow/fossil/spring) and neutrals (N) over the biome letters
function printMap(m, tag, byId) {
  const SYM = { source: 's', blueprint: 'b', site: '*', lair: 'L', current: '~', whirlpool: 'o', snow: '+', humus: '+', fossil: '+', spring: '+', carcass: 'c', dwelling: 'd', tidepool: 't', lookout: 'k' };
  const grid = m.rows.map((r) => r.split(''));
  for (const o of Object.values(byId)) grid[o.y][o.x] = SYM[o.t] || '?';
  for (const n of m.neutrals) grid[n.y][n.x] = 'N';
  grid[m.capital.y][m.capital.x] = '@';
  if (m.bed) grid[m.bed.y][m.bed.x] = 'X';
  console.log(tag + ' ' + m.w + '×' + m.h + '   @ capital  N neutral  s source  b blueprint  * site  L lair  ~ current  o whirlpool  + snow/fossil/spring  c carcass  d dwelling  t tide pool  X the hidden fossil bed');
  console.log('    ' + Array.from({ length: m.w }, (_, x) => x % 10).join(''));
  grid.forEach((r, y) => console.log(String(y).padStart(3) + ' ' + r.join('')));
}

for (const w of warnings) console.log('warning: ' + w);
if (errors.length) {
  for (const e of errors) console.log('FAIL: ' + e);
  console.log('map-check: ' + errors.length + ' problem(s)');
  process.exit(1);
}
console.log('map-check: ok');
