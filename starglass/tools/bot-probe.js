'use strict';

// Starglass — what a whole game of the bot does not show by its result: which way the winner took to the Regent's castle, who
// walked on the ice, who cast which spell. Loaded into the context of testworld.js; changes nothing in the game.
//   const probe = require('./bot-probe')(ctx); probe.start(); play(…); row.probe = probe.end();
// row.probe = { way: 'road'|'hills'|'ice'|'' (mission 4: 'dam|ring|well + door|bell|ring|…', Countersign first), ice: { you, regent } tiles walked on ice, raids: his attacks on a castle of the
//   player [{ day, ice, won }], cast: { you, regent, neutral: { spell: n } }, fights: { you, regent } with a caster, map: { you, regent } }
// Way of a win: ice = the last march to the castle passed neither the High Toll nor the Upper Bridge on dry ground.
// Used by tools/bot.js --probe.

const CODE = `const Probe = (() => {
  let P, trail, foughtAt;
  const cast = (B, ev) => { for (const e of ev || []) if (e.e === 'cast') { const s = B.sides[e.side].who || 'neutral', k = P.cast[s] = P.cast[s] || {}; k[e.spell] = (k[e.spell] || 0) + 1; } };
  const create = Battle.create, act = Battle.act;
  Battle.create = (spec) => {
    const B = create(spec);
    for (const s of ['att', 'def']) { B.sides[s].who = spec[s].side; if (P && spec[s].hero && B.sides[s].spells.length) P.casters[spec[s].side] = (P.casters[spec[s].side] || 0) + 1; }
    return B;
  };
  const auto = Battle.auto;
  Battle.auto = (B) => { let guard = 0; while (!B.result && guard++ < 4000) { const a = BattleAI.choose(B), ev = act(B, a); if (P) cast(B, ev); } return B.result || auto(B); };
  GameEvents.on('moved', (e) => {
    const h = World.hero(e.hero); if (!P || !h) return;
    const L = World.build.layers[0], i = e.y * World.w + e.x, ice = !!(World.phased && !L.pass[i]);
    const t = trail[h.id] = trail[h.id] || []; t.push({ x: e.x, y: e.y, l: e.l, ice, day: G.day }); if (t.length > 400) t.shift();
    if (ice) P.ice[h.side] = (P.ice[h.side] || 0) + 1;
  });
  GameEvents.on('mapSpell', (e) => { const h = World.hero(e.hero); if (P && h) { const k = h.side + ':' + e.spell; P.map[k] = (P.map[k] || 0) + 1; } });
  // mission 4: up through which ring, or over what the links have opened
  function under(h, c) {
    const t = (trail[h.id] || []).slice(-160), near = (x, y, r) => t.some((p) => !p.l && Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) <= r);
    let up = null;
    for (let i = t.length - 1; i > 0 && !up; i--) { if (t[i - 1].l === 1 && t[i].l === 0) up = t[i]; else if (Math.hypot(t[i].x - c.x, t[i].y - c.y) > 26 && !t[i].l) break; }
    if (up && Math.hypot(up.x - c.x, up.y - c.y) < 12) return G.castles.some((k) => k.x === up.x && k.y === up.y) ? 'well' : 'ring';
    if (c.id === 'countersign') return Links.done('dam') ? 'dam' : 'other';
    return near(56, 24, 3) && Links.done('door') ? 'door' : near(46, 8, 3) ? (Links.done('bell') ? 'bell' : 'Paper Gate by force') : 'other';
  }
  // the last stretch of a hero's trail since he was last more than 26 tiles from the castle: which way he came
  function wayOf(h, c) {
    if (World.depth > 1) return under(h, c);
    const t = trail[h.id] || []; let from = 0;
    for (let i = t.length - 1; i >= 0; i--) if (Math.hypot(t[i].x - c.x, t[i].y - c.y) > 26) { from = i; break; }
    const near = (id, r) => { const o = MISSIONS[G.mission].things.find((q) => q.id === id); return o && t.slice(from).some((p) => !p.ice && Math.max(Math.abs(p.x - o.x), Math.abs(p.y - o.y)) <= r); };
    if (near('gUpper', 2)) return 'hills'; if (near('gHigh', 2)) return 'road';
    return t.slice(from).some((p) => p.ice) ? 'ice' : 'other';
  }
  GameEvents.on('captured', (e) => { if (!P || e.t !== 'castle') return; const c = World.castle(e.id), h = c && G.heroes.filter((o) => o.side === e.side).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (e.side === 'you' && h) { const v = wayOf(h, c); if (World.depth > 1) { P.both[c.id] = v; P.way = Object.keys(P.both).sort().map((k) => P.both[k]).join(' + '); } else P.way = v; } if (e.side === 'regent') P.raids.push({ day: G.day, ice: h ? wayOf(h, c) === 'ice' : false, won: true }); });
  GameEvents.on('fightDone', (e) => { if (P && e.kind === 'castle' && !e.won) { const h = World.hero(e.hero); if (h && h.side === 'regent') P.raids.push({ day: G.day, won: false }); } });
  return {
    start() { P = { way: '', both: {}, ice: {}, raids: [], cast: {}, casters: {}, map: {} }; trail = {}; },
    end() { const r = P; P = null; return r; }
  };
})();`;

module.exports = function probe(ctx) {
  if (ctx.run('typeof Probe') === 'undefined') ctx.run(CODE);
  return { start: () => ctx.run('Probe.start()'), end: () => JSON.parse(ctx.run('JSON.stringify(Probe.end())')) };
};

// the lines below the table: the ways of the wins, the ice, the spells of both sides (casts a game)
module.exports.text = (rows, styles, levels) => {
  const out = [''], add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  for (const style of styles) for (const difficulty of levels) {
    const a = rows.filter((r) => r.style === style && r.difficulty === difficulty), ways = {}, ice = { you: 0, regent: 0 }, raids = { n: 0, won: 0, ice: 0 };
    if (!a.length) continue;
    for (const r of a) { if (r.over === 'won') add(ways, r.probe.way || '?'); for (const s in ice) ice[s] += r.probe.ice[s] || 0; for (const q of r.probe.raids) { raids.n++; if (q.won) raids.won++; if (q.ice) raids.ice++; } }
    out.push((style + ' ' + difficulty).padEnd(17) + 'wins by ' + (Object.entries(ways).map(([k, v]) => k + ' ' + v).join(', ') || '-') + ' · tiles on ice a game: you ' + (ice.you / a.length).toFixed(1) + ', Regent ' + (ice.regent / a.length).toFixed(1) + ' · his attacks on your castles ' + raids.n + ' (won ' + raids.won + ', over the ice ' + raids.ice + ')');
  }
  for (const side of ['you', 'regent']) {
    const c = {}, m = {}; let n = 0;
    for (const r of rows) { for (const k in r.probe.cast[side] || {}) add(c, k, r.probe.cast[side][k]); n += r.probe.casters[side] || 0; for (const k in r.probe.map) if (k.startsWith(side + ':')) add(m, k.slice(side.length + 1), r.probe.map[k]); }
    out.push('spells of ' + side + ' in ' + n + ' battles: ' + (Object.entries(c).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(', ') || '-') + ' · on the map: ' + (Object.entries(m).map(([k, v]) => k + ' ' + v).join(', ') || '-'));
  }
  return out;
};
