'use strict';

// Starglass — the Regent for 30 days: no exception, no captain stuck, a plan for every captain who walks, plans kept, no
// knowledge through the fog, no attack before the first attack day; the longest day on 128 × 128.
module.exports = { name: 'regent', run() {
  const ctx = require('../testworld')(), play = require('../botplayer'), need = (ok, text) => { if (!ok) throw new Error(text); };
  play(ctx, { mission: 't1', difficulty: 'easy', seed: 1, style: 'careless', days: 1 });
  ctx.run(`var bad = [], early = 0, changes = 0, kept = 0;
    GameEvents.on('fight', (e) => { const h = World.hero(e.hero); if (h && h.side === 'regent' && e.kind !== 'guards' && G.day < DIFFICULTY[G.difficulty].firstAttackDay) early++; });
    const find0 = Path.find; Path.find = function (h, x, y) { const w = find0.call(Path, h, x, y); if (w && h.side === 'regent') for (const s of w.steps) if (!Fog.seen('regent', s.x, s.y, h.l)) bad.push('a way through the fog on day ' + G.day); return w; };
    const plan0 = Regent.setPlan; Regent.setPlan = function (h, kind, t, oil) { const o = t.obj && G.objects[t.obj]; if (t.obj && !(o && Fog.seen('regent', o.x, o.y, o.l))) bad.push('a plan for an unseen thing'); if (kind === 'hunt' && !G.regent.seen[t.hero]) bad.push('hunts whom he never saw'); return plan0.call(Regent, h, kind, t, oil); };`);
  let days = 0, plans = 0;
  const idle = {};
  for (const difficulty of ['easy', 'medium', 'hard']) for (const seed of [1, 2, 3]) {
    ctx.run(`Turn.newGame({ mission: 't1', difficulty: '${difficulty}', seed: ${seed} }); G.castles[0].garrison = Army.from([[1, 900]].map(([t, n]) => [Army.unitOf('you', t), n]));`);
    let last = {};
    for (let d = 0; d < 30; d++) {
      const r = JSON.parse(ctx.run(`(() => { const old = G.plans.map((p) => p.id); Turn.endDay(); kept += G.plans.filter((p) => old.includes(p.id)).length;
        return JSON.stringify({ over: G.over, h: G.heroes.filter((h) => h.side === 'regent').map((h) => ({ id: h.id, at: h.x + ',' + h.y, kind: (Regent.plan(h) || {}).kind || 'none', home: G.castles.some((c) => c.guest === h.id), ok: World.cost(h.x, h.y, h.l) > 0 })) }); })()`));
      need(!r.over || r.over === 'lost', 'the Regent lost against nobody');
      for (const h of r.h) {
        need(h.ok, h.id + ' stands inside a rock');
        // stuck: 5 days on the same tile with something to do, outside a castle
        const same = last[h.id] && last[h.id].at === h.at && !h.home && h.kind !== 'guard' ? last[h.id].n + 1 : 0;
        need(same < 5, difficulty + ' ' + seed + ': ' + h.id + ' stuck at ' + h.at + ' (' + h.kind + ')');
        last[h.id] = { at: h.at, n: same };
        idle[h.kind] = (idle[h.kind] || 0) + 1;
        if (h.kind !== 'none') plans++;
      }
      days++;
      if (r.over) break;
    }
  }
  // two castles: both build and hire, captains work from both, and when one falls the other goes on
  const two = JSON.parse(ctx.run(`(() => { MISSIONS.t2 = deepCopy(MISSIONS.t1); MISSIONS.t2.id = 't2'; MISSIONS.t2.things.push({ t: 'castle', id: 'dusk2', name: 'Test Gloom', side: 'regent', x: 34, y: 24, built: ['hall1', 'home1', 'home2', 'tavern'], garrison: [[1, 30], [2, 12]] });
    const rows = []; for (const seed of [1, 2, 3]) { Turn.newGame({ mission: 't2', difficulty: 'hard', seed }); G.castles[0].garrison = Army.from([[Army.unitOf('you', 1), 900]]); const his = G.castles.filter((c) => c.side === 'regent'), n0 = his.map((c) => Object.keys(c.built).length), at = {};
      for (let d = 0; d < 14; d++) { Turn.endDay(); for (const c of his) if (c.guest) at[c.id] = 1; }
      const row = { built: his.map((c, i) => Object.keys(c.built).length - n0[i]), troops: his.map((c) => Army.count(c.garrison)), at: Object.keys(at).length };
      const gone = his[seed % 2], left = his[1 - seed % 2], b0 = Object.keys(left.built).length; Castles.capture(gone, 'you'); gone.garrison = Army.from([[Army.unitOf('you', 1), 900]]);
      for (let d = 0; d < 10; d++) Turn.endDay();
      row.after = Object.keys(left.built).length - b0; row.plans = G.heroes.filter((h) => h.side === 'regent').length; row.over = G.over; rows.push(row); }
    return JSON.stringify(rows); })()`));
  for (const r of two) need(r.built.every((n) => n > 2) && r.troops.every((n) => n > 0) && !r.over && r.after > 0 && r.plans > 0, 'two castles: ' + JSON.stringify(two));
  const out = JSON.parse(ctx.run('JSON.stringify({ bad: [...new Set(bad)], early, kept })'));
  need(!out.bad.length, out.bad.join('; '));
  need(!out.early, out.early + ' attacks before the first attack day');
  need(out.kept > 20, 'plans are not kept');
  // the texts of the plans are whole
  const text = JSON.parse(ctx.run(`Turn.newGame({ mission: 't1', difficulty: 'hard', seed: 2 }); for (let i = 0; i < 9; i++) Turn.endDay(); while (Regent.reveal()); JSON.stringify(Regent.plans())`));
  for (const p of text) for (const [, k] of p.text.matchAll(/\{(\w+)\}/g)) need(p.params[k] !== undefined && p.params[k] !== '', 'no {' + k + '} in "' + p.text + '"');
  // the time of a day on the largest map, everything seen (the worst case)
  const ms = ctx.run(`(() => { Turn.newGame({ mission: 'big', difficulty: 'hard', seed: 2 }); Fog.lift('regent'); let most = 0; for (let i = 0; i < 12; i++) { const t0 = Date.now(); Turn.endDay(); most = Math.max(most, Date.now() - t0); } return most; })()`);
  need(ms < 3000, 'a day of the Regent takes ' + ms + ' ms');
  return 'two castles ok; ' + days + ' days, ' + plans + ' captain days with a plan (' + Object.entries(idle).map(([k, n]) => k + ' ' + n).join(', ') + '); the longest day on 128 × 128: ' + ms + ' ms';
} };
