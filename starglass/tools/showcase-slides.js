'use strict';

// Starglass — the slides of docs/showcase.gif: the title, the home valley of mission 1, the castle, a battle with a spell, the frozen
// river of mission 2, the wood and its treaty in mission 3, the campaign. Only what a player can reach today. Every slide is the real
// game in English, put into its moment by a script (no cheat keys, so no banner is seen). See docs/testing.md and tools/showcase.js:
//   node starglass/tools/t.js --experimental-websocket tools/showcase.js starglass [slide …]
// The picture of slide 05-ice is also the game's screenshot.png. SETUP is also a recipe for the console:
// begin('m2', 6, 25, 40, [[7, 30, 9]], ['saw1']) = mission 2 on day 6 with the hero on the tile 25:40, the land seen round 7:30 and
// the working saw1 lit.

const SETUP = `
  I18N.set('en'); Settings.set('hints', false);
  window.painted = () => new Promise((r) => { const t0 = Date.now(), f = () => { if ((Ground.ready && !Ground.fading) || Date.now() - t0 > 40000) r(Date.now() - t0); else setTimeout(f, 80); }; setTimeout(f, 400); });
  window.begin = async (mission, day, x, y, seen, lit = [], o = {}) => {
    Play.start({ mission, difficulty: 'easy', seed: 11 }); UI.clear();
    const h = Play.hero(); G.day = day; Economy.give('you', o.stock || {});
    for (const [sx, sy, r] of seen) Fog.reveal('you', sx, sy, 0, r);
    for (const id of lit) G.objects[id].owner = 'you';
    for (const id of o.gone || []) delete G.objects[id];
    h.army = (o.army || [['lamplighter', 34], ['paperKite', 18], ['clockworkRam', 9]]).map(([u, n]) => ({ u, n })); while (h.army.length < 6) h.army.push(null);
    Heroes.place(h, x, y); h.oil = h.oilMax; World.turn(); World.touch(); Fog.step(h);
    if (o.js) o.js(h);
    Play.sync(); UI.clear();
    MapView.setZoom(o.zoom || 1); const c = o.look || [x, y]; MapView.centre(c[0], c[1]);
    await painted(); if (o.way) Play.plan(o.way[0], o.way[1]);
    return [G.mission, G.day, World.build.phase, UI.name].join(' ');
  }; 1`;

const open = async (h) => { await h.page('starglass', 1200); await h.ev('localStorage.clear(); 1'); await h.page('starglass', 1200); h.log(await h.ev(SETUP)); };
const slide = (name, js, ms = 700) => ({ name, take: async (h) => { await open(h); h.log(name, await h.ev(`(async () => { ${js} })()`)); await h.sleep(ms); } });

module.exports = {
  viewport: [1280, 720],
  limit: 150,
  gif: ['--fade', '2'],            // two frames of a cross-fade: three made 5.8 MB
  slides: [
    slide('01-title', `UI.refresh(); return UI.name;`),
    slide('02-valley', `return begin('m1', 5, 16, 36, [[10, 40, 9], [18, 35, 9], [6, 36, 7], [17, 43, 6], [25, 31, 5]], ['saw1', 'quarry1'], { look: [16.5, 37], way: [27, 30], gone: ['p1', 'p2'] });`),
    slide('03-castle', `await begin('m1', 12, 9, 41, [[10, 40, 9]], ['saw1', 'quarry1'], { stock: { gold: 2600, glass: 4, copper: 3 }, js() { const c = Play.home()[0]; for (const b of ['hall2', 'tavern', 'market', 'home1', 'home2', 'home3', 'home4', 'tower1', 'forge', 'wall1']) c.built[b] = true; c.builtToday = false; } });
      UI.open('castle', { castle: Play.home()[0].id, tab: 'build' }); return UI.name;`, 1500),
    slide('04-battle', `await begin('m1', 17, 38, 16, [[38, 15, 8]], [], { army: [['lamplighter', 46], ['paperKite', 24], ['clockworkRam', 14], ['astronomer', 7]] });
      const h = Play.hero(); h.spells = ['kindle', 'mend', 'rime', 'icicle']; h.focus = 4; h.glow = 30;
      const F = Fights.setup(h, World.castle('stillgate')); FightFlow.attack(h, F); await new Promise((r) => setTimeout(r, 400)); UI.close('hand');
      const turn = () => new Promise((ok) => { const t0 = Date.now(), f = () => { const v = BattleView.state; if ((v && v.waiting && !v.busy) || Date.now() - t0 > 20000) ok(1); else setTimeout(f, 60); }; f(); });
      // a few turns first, without his own spells: one is cast in a round
      for (let i = 0; i < 5; i++) { await turn(); const v = BattleView.state; v.B.sides.att.glow = 0; if (v.waiting) v.waiting.done(BattleAI.choose(v.B)); }
      await turn(); BattleView.state.B.sides.att.glow = 30; const v = BattleView.state, t = Battle.alive(v.B, 'def').find((x) => Battle.canCast(v.B, 'att', 'kindle', x).ok);
      if (!t) return 'nobody to cast at';
      // the picture is a moment of the effect, not of the clock: it stops where the lamp has just burst
      const real = SpellFx.draw; let last = 0; SpellFx.draw = (c, id, k, p) => { last = k; real(c, id, Math.min(k, 0.56), p); };
      v.waiting.done({ t: 'spell', id: 'kindle', target: t.id });
      await new Promise((r) => { const t0 = Date.now(), f = () => (last >= 0.5 || Date.now() - t0 > 4000 ? r() : setTimeout(f, 8)); f(); });
      return 'kindle on ' + t.u + ' at ' + last.toFixed(2);`, 0),
    slide('05-ice', `return begin('m2', 5, 24, 37, [[12, 34, 12], [22, 38, 10], [30, 38, 10], [34, 32, 9], [26, 30, 8], [38, 35, 8]], ['saw1', 'quarry1'], { look: [18, 34], way: [36, 32] });`),
    slide('06-wood', `return begin('m3', 9, 33, 37, [[34, 14, 12], [29, 23, 8], [35, 33, 10], [47, 24, 7], [40, 28, 7]], ['hobsaw'], { look: [35, 30], army: [['lamplighter', 60], ['paperKite', 30], ['clockworkRam', 16], ['astronomer', 8]], js() { Settings.set('treatyFolded', false); G.objects.birches.falls = G.day + 3; } });`),
    slide('07-campaign', `await begin('m2', 33, 26, 38, [], []); const h = Play.hero(); Heroes.gainXp(h, 9000); while (h.offers.length && Heroes.pickLevel(h, { ability: h.offers[0].abilities[0], skill: h.offers[0].skills[0] }).ok);
      h.spells = ['kindle', 'mend', 'icicle', 'rime', 'guidingLamp']; h.bag.push('thimble');
      for (const [m, day, lamps] of [['m1', 19, 3], ['m2', 33, 3]]) { G.mission = m; Campaign.record({ over: 'won', day, lamps, cheated: false }); }
      Play.leave(); await new Promise((r) => setTimeout(r, 300)); UI.open('campaign', { pick: 'm3' }); return UI.name;`, 900)
  ]
};
