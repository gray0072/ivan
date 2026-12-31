'use strict';

// Starglass — found things are seen: every artifact has a drawing of its own (no two alike, none missing, none left over, the same each time), the four
// ranks have four kinds of light, whatever stands on the shelf (data/shelf.js) can really be reached in its mission, and the shelf remembers a find at
// once, keeps it over a win, counts the gear of old records and takes nothing from a game with a cheat. The canvas is a stub that writes down the
// strokes; the look itself: tools/artifact-sheet.js.
const fs = require('fs'), path = require('path');
const probe = require('./ui-text');
const root = path.resolve(__dirname, '../..');

const CODE = `(() => {
  const bad = [], put = (s) => bad.push(s);
  // a canvas that writes down every call and colour
  function record(draw) {
    const log = [], grad = () => ({ addColorStop: (a, c) => log.push('stop ' + c) });
    const c = new Proxy({}, { get: (o, k) => (/Gradient$/.test(k) ? (...a) => { log.push(k + ' ' + a.map((v) => (+v).toFixed(1)).join(' ')); return grad(); } : typeof o[k] === 'undefined' || typeof o[k] === 'function' ? (...a) => { log.push(String(k) + ' ' + a.map((v) => (typeof v === 'number' ? v.toFixed(1) : '')).join(' ')); } : o[k]), set: (o, k, v) => { o[k] = v; if (typeof v !== 'object') log.push(String(k) + '=' + v); return true; } });
    draw(c); return log;
  }
  const ids = Object.keys(ARTIFACTS), logs = {}, wait = [];      // wait: pieces of a mission that is not open yet
  const open = new Set(RELEASED.flatMap((m) => JSON.stringify(MISSIONS[m]).match(/"artifact":"\\w+"/g) || []).map((s) => s.slice(12, -1)));
  for (const id of ids) {
    if (!ArtifactArt.KIND[id]) { if (open.has(id)) put('no drawing: ' + id); else wait.push(id); continue; }
    const a = record((c) => Art.artifact(c, id, { size: 40, bare: true })), b = record((c) => Art.artifact(c, id, { size: 40, bare: true }));
    if (a.join() !== b.join()) put('not the same each time: ' + id);
    const strokes = a.filter((s) => /^(moveTo|lineTo|quadraticCurveTo|bezierCurveTo|ellipse|arc) /.test(s)); if (strokes.length < 60) put('hardly a drawing: ' + id + ' (' + strokes.length + ' strokes)');
    logs[id] = new Set(strokes);
  }
  for (const id in ArtifactArt.KIND) if (!ARTIFACTS[id]) put('a drawing of nothing: ' + id);
  let near = 0; for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) { if (!logs[a] || !logs[b]) continue; let n = 0; for (const s of logs[a]) if (logs[b].has(s)) n++; const part = n / Math.min(logs[a].size, logs[b].size); near = Math.max(near, part); if (part > 0.35) put(a + ' and ' + b + ' share ' + Math.round(part * 100) + ' % of their strokes'); }
  const lights = Object.keys(RANKS).map((r) => record((c) => Art.artifactLight(c, r, {})).join()); if (new Set(lights).size !== lights.length) put('two ranks have the same light');
  const lamps = CAMPAIGN.map((m, i) => record((c) => Art.greatLamp(c, i, { lit: true })).join()); if (new Set(lamps).size !== lamps.length) put('two great lamps are the same');

  // the shelf: a lamp for each released mission, everybody can be reached, a find belongs to one board
  for (const m of RELEASED) if (!SHELF_LAMPS[m]) put('no great lamp for ' + m);
  for (const p of SHELF_PEOPLE) {
    const M = MISSIONS[p.in], q = (M && M.quests) || {}, works = Object.keys((M && M.siege && M.siege.works) || {}).map((w) => 'guest-' + w);
    if (!M || !(M.things.some((t) => t.id === p.by) || q[p.by] || works.includes(p.by))) put('the shelf waits for nobody: ' + p.id + ' by ' + p.by);
    if (p.unit ? !UNITS[p.unit] : p.hero ? !HEROES[p.hero] : p.thing !== 'freed' && !OBJECTS[p.thing]) put('no picture of ' + p.id);
  }
  const boards = CAMPAIGN.flatMap((m) => Shelf.finds(m)); if (new Set(boards).size !== boards.length) put('a find stands on two boards');

  // the memory
  Object.defineProperty(Play, 'on', { get: () => true, configurable: true });
  Store.setJSON(STORE_KEYS.campaign, { missions: {} }); Turn.newGame({ mission: 'm1', difficulty: 'easy', seed: 4 }); G.cheated = false;
  const h = G.heroes.find((k) => k.side === 'you'), is = (what, want) => { const n = Shelf.count('m1').n; if (n !== want) put(what + ': ' + n + ' on the shelf, not ' + want); };
  is('a new game', 0); const lie = Object.values(G.objects).filter((o) => o.t === 'artifact'); lie[0].guard = null; Heroes.visit(h, lie[0]); is('a find', 1);
  const t = G.objects.tower1; t.guard = null; h.army = h.army.map((s, i) => (i ? null : s)); Heroes.visit(h, t); is('the keeper joins', 2);
  GameEvents.emit('visited', { hero: 'x', id: 'tower1', t: 'tower', side: 'regent' }); is('a captain climbs it', 2);
  Campaign.record({ over: 'won', day: 30, lamps: 2 }); is('after the win', 2); if (!Shelf.state().lamps.m1) put('the great lamp of a won mission is dark');
  G.cheated = true; lie[1].guard = null; Heroes.visit(h, lie[1]); is('with a cheat', 2);
  Store.setJSON(STORE_KEYS.campaign, { missions: { m1: { lamps: 1, day: 30, ilva: { gear: [lie[1].artifact, 'quilt'] } } } }); is('an old record', new Set([lie[1].artifact, 'quilt']).size);
  return { bad, line: ids.length + ' drawings, no two share more than ' + Math.round(near * 100) + ' % of their strokes; ' + boards.length + ' finds and ' + SHELF_PEOPLE.length + ' people on ' + Object.keys(SHELF_LAMPS).length + ' boards' + (wait.length ? '; WARNING: no drawing yet: ' + wait.join(', ') : '') };
})()`;

module.exports = { name: 'artifacts', run() {
  const ctx = probe.load('');
  for (const f of ['art/brush.js', 'art/objects.js', 'art/artifacts.js', 'art/shelf.js']) ctx.run(fs.readFileSync(path.join(root, f), 'utf8'));
  const r = ctx.run(CODE);
  if (r.bad.length) throw new Error(r.bad.length + ' faults\n  ' + r.bad.join('\n  '));
  return r.line;
} };
