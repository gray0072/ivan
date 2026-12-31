'use strict';

// Starglass — the part "the sea" of the bot (mission 6, session 6b): what the two players of tools/botplayer.js make of ships, sea lamps and the dam.
// It is put into their code there (the same closure: S, goal, worth …) and says nothing on a map without a sea.
//   sea = the careful player's plan for the Stopgap: 'judge' (the default: takes it when he is strong enough, opens it when the streets help him more than
//     the Regent), 'open' (takes it as soon as he can and lets the sea out at once), 'hold' (takes it and leaves it shut: his captains stay slow),
//     'leave' (never goes there: ships until the Regent opens it himself). The careless player buys a ship, lights what lies on his way, leaves the dam alone.
//   row.sea = { ship: the day the first one was folded, fall, by, held: the day the keeper of the dam was beaten, castles: { id: { day, how: 'ship'|'foot', after } } }
const CODE = `
  let sea, taken, tide, bound = null, heading = null;
  function seaStart(o) {
    sea = o.sea || 'judge'; taken = {}; bound = null; tide = { ship: 0, held: 0, castles: {} };
    if (typeof BotSea !== 'undefined') return;
    globalThis.BotSea = true;
    GameEvents.on('ship', () => { if (!tide.ship) tide.ship = G.day; });
    GameEvents.on('captured', (e) => { if (!Sea.on()) return; if (e.side === 'you') taken[e.id] = (taken[e.id] || 0) + 1; if (e.t === 'castle' && e.side === 'you' && !tide.castles[e.id]) tide.castles[e.id] = { day: G.day, how: G.day - sailed <= 2 ? 'ship' : 'foot', after: Links.done('dam') }; });
    GameEvents.on('moved', (e) => { const h = World.hero(e.hero); if (h && h.side === 'you' && Sea.on() && Sea.afloat(h) && h === main()) sailed = G.day; });
  }
  let sailed = -9;
  // one castle, and the sea on every side of it: the second wall comes before the dear creatures
  const SEA_BUILD = ['home3', 'hall2', 'market', 'hall3', 'home4', 'home1b', 'home3b', 'home2b', 'wall2', 'home5', 'forge', 'tower1', 'home4b', 'home6', 'home5b', 'tower2', 'hall4', 'home7', 'wall3'];
  // the way home is long: he used to sail about for ten days with the army of the first day while 12 000 gold and three weeks of creatures waited
  const homeward = (part) => (part > 0.7 ? 4 : part > 0.4 ? 3 : 1);
  // days away from home there is no use for gold in a chest: from the second week on the castle hires while he is at sea
  const islander = () => Sea.on() && G.day >= 8;
  // what stays at home when he sails: he will not be back in time, so the walls have to do it against the strongest captain he has met
  const doorstep = () => (Sea.on() && G.day - dread.day < 25 ? dread.power * 0.45 : 0);
  // too far away to be in time, and a castle of the Regent before the bow: he sails on
  const abroad = (h, c, oil) => { const k = Sea.on() && bound && World.castle(bound); return !!k && k.side === 'regent' && oil > 2 * h.oilMax && Heroes.power(h) >= siegeEdge() * Fights.guess(h, k); };
  // the dam: is it still there, who holds it
  const dam = () => { const t = (MISSIONS[G.mission].sea || {}).tide; return t && !Links.done(t.link) ? { link: t.link, keeper: G.objects[t.keeper] || null } : null; };
  // do the streets help him: a castle they lead to is still the Regent's and he could take it, and no captain he knows of is stronger
  function streets(h) {
    if (sea === 'open') return true; if (sea !== 'judge') return false;
    const on = ['drydock', 'finalnotice'].map((id) => World.castle(id)).filter((c) => c.side === 'regent');
    return on.length > 0 && Heroes.power(h) >= dread.power * 0.9 && on.some((c) => Heroes.power(h) >= Fights.guess(h, c));
  }
  // null = nothing of the sea
  function atSea(h, o) {
    const again = Math.pow(0.45, Math.max(0, (taken[o.id] || 0) - 1));       // the same raft, taken and lost: each time worth less
    if (o.t === 'harbour') { const s = Economy.short('you', SEA.price); return h.ship || s ? 0 : h === main() ? 14000 : S.second && gold() > 2600 ? 2500 : 0; }
    if (o.t === 'sealamp') return h.oil < SEA.light + 1 ? 0 : (S.second ? 1100 : 500) * again;
    if (o.t === 'stopgap') { const d = dam(); return d && S.second && !d.keeper && h.oilMax >= 8 && streets(h) ? 7000 : 0; }
    if (o.t === 'guards') { const d = dam(); if (d && d.keeper === o) return !S.second || sea === 'leave' ? 0 : set() ? 16000 : 4500;
      // every landing of an island is watched: whoever stands before the castle he sails for is the way in
      const c = h === main() && heading && World.castle(heading); return c && c.side === 'regent' && Math.hypot(o.x - c.x, o.y - c.y) < 12 ? 9000 : null; }
    if (o.t === 'sleeper') return 900;
    if (o.t === 'attic') return 700;
    if (o.t === 'mine' && again < 1) return (o.res === 'gold' ? 4000 : 1200) * again;
    return null;
  }
  // a castle of the Regent nobody has looked at, behind water he has not sailed yet: new ground is looked for on the way to it, the nearest first
  function unseen(h, c, best) {
    if (!Sea.on() || !h.ship || Heroes.power(h) < LOOK.least || (G.regent.castles.you || {})[c.id]) return best;
    return !best || Math.hypot(c.x - h.x, c.y - h.y) < Math.hypot(best.x - h.x, best.y - h.y) ? c : best;
  }
  // of the castles he could take: one course until it is his, else he turns back half way between two islands every day
  function course(h, c, best) {
    if (!best) return c;
    const far = (k) => Math.hypot(k.x - h.x, k.y - h.y) * (k.id === bound ? 0.5 : 1), a = far(c) < far(best) ? c : best;
    bound = a.id; return a;
  }
  // the plans 'open' and 'hold' are about the dam: it comes before his castles, from the day the player is strong enough to look for it
  const set = () => S.second && (sea === 'open' || sea === 'hold');
  function toDam(h) { const d = Sea.on() && set() && h.ship && Heroes.power(h) >= 1500 && dam(), o = d && G.objects[Links.def(d.link).from]; return d && d.keeper && !Fog.seen('you', d.keeper.x, d.keeper.y, 0) ? o : null; }
  // at the dam: his to decide
  function bolt(h, o) { if (streets(h)) Heroes.visit(h, o, 'do'); }
  function seaDay() { const d = dam(); if (d && !d.keeper && !tide.held) tide.held = G.day; }
  const seaRow = () => ({ ship: tide.ship, held: tide.held, fall: (G.links.dam || {}).day || 0, by: G.sea.by || (Links.done('dam') ? 'you' : null), castles: tide.castles });
`;

// the lines below the table (tools/bot.js): when the ships were folded, who opened the dam in the games won and when, how each castle fell for the first time
function text(rows, styles, levels) {
  const out = [''], mid = (a) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : '-');
  for (const style of styles) for (const difficulty of levels) {
    const a = rows.filter((r) => r.style === style && r.difficulty === difficulty), won = a.filter((r) => r.over === 'won'), by = {}, how = {};
    if (!a.length) continue;
    for (const r of won) {
      const q = r.sea, d = q.fall ? (q.by === 'regent' ? 'the Regent' : 'the player') : q.held ? 'nobody, the player holds it' : 'nobody'; (by[d] = by[d] || []).push(q.fall || r.day);
      for (const id in q.castles) if (id !== 'highwater') { const k = q.castles[id].how + (q.castles[id].after ? ' after the fall' : ' before'); (how[id] = how[id] || {})[k] = (how[id][k] || 0) + 1; }
    }
    out.push((style + ' ' + difficulty).padEnd(17) + 'ship day ' + mid(a.map((r) => r.sea.ship).filter(Boolean)) + ' · in the ' + won.length + ' games won the dam was opened by: ' + (Object.keys(by).map((k) => k + ' ' + by[k].length + ' (day ' + mid(by[k]) + ')').join(', ') || '-') + Object.keys(how).sort().map((id) => '\n'.padEnd(18) + id + ': ' + Object.keys(how[id]).sort().map((k) => k + ' ' + how[id][k]).join(', ')).join('') + ' · home lost in ' + a.filter((r) => r.sea.castles.highwater).length + ' of ' + a.length);
  }
  return out;
}
module.exports = { CODE, text };
