'use strict';

// Starglass — PART=4 of tools/ui-tour.js: the screens of a city under siege (mission 5, ui/siege.js): the panel open and folded, the map with its
// papers, the city, a gate, an outer work, the evening, a storm with its end, a captain in the streets, the fullest dock, the last morning.

module.exports = (begin) => async function tour4(...args) {
  const { ev, sleep, faults, fault, hit, press, look, name, want, close } = await begin(...args);
  const calm = async () => { for (let i = 0; i < 160 && await ev('!!Play.busy || Layers.busy || MapView.walking'); i++) await sleep(120); };
  const ground = async () => { for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); };
  const set = async (what, js) => { const r = await ev(`(() => { UI.clear(); UI.hush(); ${js}; return UI.name; })()`); if (typeof r !== 'string' || /^EXC/.test(r)) { fault(what + ' did not open: ' + r); return; } await sleep(200); await look(what); };
  const start = async (level) => { await ev(`(() => { UI.clear(); Settings.set('siegeFolded', undefined); Play.start({ mission: 'm5', difficulty: '${level}' }); return 1; })()`); await sleep(2400); while (await name()) await close(); await ev('UI.hush(); 1'); };
  await start('medium'); await ground(); await look('m5-map');
  if (!await ev(`!!document.querySelector('.treaty.city').offsetWidth`)) fault('no panel of the siege');
  if (await ev('SiegePanel.folded')) { await ev('SiegePanel.fold(); HUD.refresh(); 1'); await look('m5-panel-open'); } else { await press('.treaty .round'); await look('m5-panel-folded'); await ev('SiegePanel.fold(); HUD.refresh(); 1'); }
  // from the panel to the masons, to a gate, to the map
  await press('.treaty [data-hud="city"]'); await want('city'); await look('m5-city'); await press('.best .main'); await sleep(200); if (await ev('G.siege.job') !== 1) fault('the masons did nothing'); await look('m5-city-done');
  await press('[data-do="gate"][data-id="noon"]'); await want('gate'); await look('m5-gate'); await press('[data-do="show"]'); await sleep(400); if (await name()) fault('Show does not close the window'); await look('m5-gate-show'); await ev('Play.drop(); 1');
  // a hero stands in the gate, everything is dear, broken or done
  await set('m5-gate-hero', `const h = Play.hero(), o = G.objects.four; Heroes.place(h, o.x, o.y); G.siege.job = 0; G.siege.gates.four.worn = 1; Economy.stock('you').stone = 2; Play.sync(); UI.open('gate', { gate: 'four' })`);
  await press('[data-do="take"]'); await sleep(200); await look('m5-gate-taken'); await press('[data-do="leave"]'); await sleep(200); await look('m5-gate-left');
  const ask = (id) => `const h = Play.hero(), o = G.objects.${id}, v = Heroes.visit(h, o); UI.open('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t })`;
  for (const id of ['yard', 'well', 'mast']) await set('m5-work-' + id, ask(id));
  await set('m5-work-dark', `G.objects.mill.owner = 'regent'; Play.sync(); ${ask('mill')}`);
  for (const id of ['noon', 'mill', 'camp1', 'bar1', 'house3', 'tent1', 'tower2']) await set('m5-what-' + id, `const o = G.objects.${id}; Fog.reveal('you', o.x, o.y, o.l, 2); UI.open('what', { id: '${id}', x: o.x, y: o.y, l: 0 })`);
  await set('m5-income', `UI.open('income')`); await set('m5-plans', `UI.open('plans')`);
  // the evening of a storm with nobody in the gate, then the storm, held and lost
  await set('m5-evening', `const h = Play.hero(); Heroes.place(h, 30, 43); for (const g of Object.values(G.siege.gates)) g.watch = Army.from([['lamplighter', 3]]); G.siege.job = 0; for (const p of Siege.storms()) { p.due = G.day; p.leave = G.day; } Play.sync(); UI.open('evening', { list: Play.todo() })`);
  await ev(`(() => { UI.clear(); const o = G.objects.noon; MapView.centre(o.x, o.y); return 1; })()`); await sleep(500); await ground(); await look('m5-tonight');
  const storm = (more) => `const p = Siege.storms()[0], F = Siege.fight(World.hero(p.hero), p); ${more}`;
  await set('m5-storm', storm(`UI.open('fight', { F, defend: true, hand: true })`));
  await set('m5-storm-hero', `const o = G.objects.noon; Heroes.place(Play.hero(), o.x, o.y); ` + storm(`UI.open('fight', { F, defend: true, hand: true })`));
  for (const w of ['def', 'att']) await set('m5-storm-' + w, storm(`UI.open('fought', { F, R: { winner: '${w}', lost: { att: [{ u: 'duskPage', n: 9 }], def: [{ u: 'lamplighter', n: 3 }] } }, side: 'def', redo: true })`));
  // in the streets, and the fullest dock and panel
  await ev(`(() => { UI.clear(); const p = Siege.storms()[0], c = Play.home()[0], h = World.hero(p.hero); Heroes.place(h, 30, 33); Object.assign(p, { kind: 'inside', target: { castle: c.id, x: c.x, y: c.y }, due: G.day + 1 }); G.siege.gates.noon.open = true; G.day = 11; Siege.tell(); Siege.look(); Economy.give('you', { gold: 9000 }); if (Play.mine().length < 3 && G.tavern.offer.length) { c.guest = null; Castles.hireHero(c, G.tavern.offer[0]); } Settings.set('siegeFolded', false); Play.sync(); MapView.centre(30, 33); return 1; })()`);
  await sleep(400); await ground(); await look('m5-streets'); await press('.treaty [data-hud="city"]'); await look('m5-city-streets'); await close();
  await ev(`Settings.set('siegeFolded', true); HUD.refresh(); 1`); await look('m5-streets-chip');
  // the last morning: with three lamps, then in the dark; friends by a lamp
  for (const dark of [false, true]) {
    await start('easy');
    await ev(`(() => { G.plans = []; G.heroes = G.heroes.filter((h) => h.side === 'you'); G.day = 13; for (const a of Siege.data().attacks) G.orders[a.id] = { day: 1, out: 'met' }; for (const id of ${dark ? `['yard', 'mill', 'well', 'lane', 'mast']` : `['well', 'mast']`}) G.objects[id].owner = 'regent'; Play.sync(); return 1; })()`);
    await ev('Play.endDay(true); 1'); await sleep(600); await calm(); await sleep(400); await want('relief'); await look(dark ? 'm5-relief-dark' : 'm5-relief');
    if (!dark) { await press('[data-result^="guest-"]'); await sleep(500); while (await name()) await close(); await ground(); await look('m5-friends'); if (!await ev('!!Play.way')) fault('no way to the friends'); }
  }
  await ev(`UI.clear(); UI.open('briefing', { mission: 'm5' }); 1`); await look('briefing-m5');
  return faults;
};
