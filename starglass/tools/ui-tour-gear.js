'use strict';

// Starglass — the part "gear" of tools/ui-tour.js (PART=gear): found things are seen (ui/gear.js, ui/shelf.js). A piece on the map, the window of a
// find in the middle of its light and at rest, a find that goes into the bag, the gear empty, half full and full with every act by real taps, two
// heroes, what a captain leaves, the satchel and the campaign, the shelf at the start, half way and full. The last picture of each size measures the map.

module.exports = (begin) => async function tour5(...args) {
  const { ev, send, sleep, faults, fault, press, look, name, want, close, log, tag } = await begin(...args);
  const calm = async () => { for (let i = 0; i < 160 && await ev('!!Play.busy || Layers.busy || MapView.walking'); i++) await sleep(120); }, ground = async () => { for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); };
  const run = (js) => ev(`(() => { ${js}; return 1; })()`), rest = () => sleep(2100);
  const set = async (what, js, wait = 200) => { const r = await ev(`(() => { UI.clear(); UI.hush(); ${js}; return UI.name; })()`); if (typeof r !== 'string' || /^EXC/.test(r)) { fault(what + ' did not open: ' + r); return; } await sleep(wait); await look(what); };
  await run(`UI.clear(); Play.start({ mission: 'm1', difficulty: 'easy' })`); await sleep(2400); while (await name()) await close(); await ev('UI.hush(); 1');
  // the gear before anything is found
  await press('.dock .face'); await want('hero'); await press('.tabs [data-id="gear"]'); await look('gear-none'); await press('.place[data-slot="boots"]'); await look('gear-free'); await close();
  // two pieces on the map, the second by a real walk: the find, worn at once
  await run(`Fog.lift('you'); const o = G.objects.a5; o.guard = null; Play.sync(); MapView.centre(o.x, o.y)`); await sleep(400); await ground(); await look('map-thimble');
  await run(`const o = G.objects.a1, h = Play.hero(), p = [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1]].map(([x, y]) => [o.x + x, o.y + y]).find(([x, y]) => World.passable(x, y, 0) && !World.objectAt(x, y, 0)); Heroes.place(h, ...p); h.oil = h.oilMax; Play.sync(); MapView.centre(o.x, o.y)`); await sleep(400); await ground(); await look('map-quilt');
  await run(`Play.show(G.objects.a1)`); await sleep(300); await press('.way .main'); await sleep(200); for (let i = 0; i < 60 && !await name(); i++) await sleep(60);
  await want('found'); await rest(); await look('found'); if (await ev('Shelf.count("m1").n') !== 1) fault('the find is not on the shelf');
  await press('.foot [data-do="shelf"]'); await want('shelf'); await rest(); await look('shelf-first'); await press('.item.dark'); await sleep(300); await look('shelf-dark'); await close(); await want('found'); await close();
  // a second one for the same place: into the bag, compare, put on, take off
  await set('found-bag', `const h = Play.hero(); Heroes.takeArtifact(h, 'barkcoat'); UI.open('found', { visit: { ok: true, say: 'Found: {name}.', params: { name: ARTIFACTS.barkcoat.name }, got: { artifact: 'barkcoat' } }, kind: 'artifact' })`, 2100);
  await press('[data-do="gear"]'); await want('hero'); await look('gear-compare'); await press('[data-do="wear"]'); if (await ev('Play.hero().gear.body') !== 'barkcoat') fault('Put on does nothing'); await look('gear-on'); await press('[data-do="off"]'); if (await ev('!!Play.hero().gear.body')) fault('Take off does nothing'); await look('gear-off'); await press('[data-do="wear"]');
  await run(`UI.clear(); const h = Play.hero(); for (const id of ['mailbag', 'beelamp', 'treering', 'ferryskates', 'icegauge', 'longscarf']) Heroes.takeArtifact(h, id)`); await set('gear-half', `UI.open('hero', { hero: Play.hero().id, tab: 'gear', piece: { slot: 'off' } })`);
  await set('gear-full', `const h = Play.hero(); for (const id of ['echolamp', 'doughcap', 'firstlens', 'latecloak', 'keybelt', 'thimble', 'kettledrum', 'almanac', 'gatekey', 'pointer']) Heroes.takeArtifact(h, id); Play.sync(); UI.open('hero', { hero: h.id, tab: 'gear', piece: { id: 'echolamp' } })`); await press('.place.in'); await look('gear-bag');
  await run(`Heroes.gainXp(Play.hero(), 900); UI.refresh()`); await look('gear-level');
  // the clock held in the middle of the light; with less motion wished (the system may say so) the piece would stand still at once
  const motion = (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] }); log(tag + ' the system wishes less motion: ' + await ev(`matchMedia('(prefers-reduced-motion: reduce)').matches`)); await motion('no-preference');
  await run('window.clock = performance.now(); performance.now = () => window.clock');
  await ev(`UI.clear(); UI.open('found', { visit: { ok: true, say: 'Found: {name}.', params: {}, got: { artifact: 'icegauge' } }, kind: 'artifact' }); window.clock += 1080; 1`); await sleep(500); await look('found-light');
  const strip = `(() => { const c = document.querySelector('.shine'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s; })()`, mid = await ev(strip); await run('window.clock += 2000'); await sleep(300); const end = await ev(strip); if (!(mid > end * 1.02)) fault('no light goes over a find: ' + mid + ' and ' + end + ' at rest'); await run('delete performance.now'); await motion('');
  await set('found-relic', `UI.open('found', { visit: { ok: true, say: 'Found: {name}.', params: {}, got: { artifact: 'echolamp' } }, kind: 'artifact' })`, 2100);
  await set('found-gift', `UI.open('found', { visit: { ok: true, say: Object.values(MISSIONS.m3.quests)[2].text.thanks, params: { who: 'Fennick Stile' }, got: { artifact: 'mailbag', antlerRunner: 4 } }, kind: 'person' })`, 2100);
  // a captain beaten through the real windows: what he wore is told, and lies with the winner
  await run(`UI.clear(); const h = Play.hero(), c = G.heroes.find((k) => k.side !== 'you'); h.army[0] = { u: 'lamplighter', n: 900 }; c.army = [{ u: 'lamplighter', n: 1 }, null, null, null, null, null]; c.gear = { belt: 'tapebelt' }; c.bag = ['snowbutton']; window.foe = c.id; FightFlow.attack(h, Fights.setup(h, c))`); await sleep(400); await want('fight'); await press('[data-result="quick"]'); await sleep(900); await want('fought'); await press('[data-result="ok"]'); await sleep(500); await want('spoils'); await look('spoils');
  if (!await ev(`['tapebelt', 'snowbutton'].every((id) => UiGear.all(Play.hero()).includes(id))`)) fault('his gear is not the winner\'s'); await press('[data-do="gear"]'); await want('hero'); await close(); await sleep(300);
  await set('meet-gear', `const c = Play.home()[0]; Economy.give('you', { gold: 9000 }); if (!Play.mine()[1]) { c.guest = null; Castles.hireHero(c, G.tavern.offer[0]); } const b = Play.mine()[1]; b.gear = { neck: 'bluebell', main: 'ladle' }; UI.open('meet', { a: Play.mine()[0].id, b: b.id })`);
  // what is taken along
  await run(`UI.clear(); const h = Play.mine()[0]; h.spells = Object.keys(SPELLS).slice(0, 8); G.cheated = false; G.day = 26; G.over = 'won'; Play.ending()`); await sleep(500); await press('[data-result="next"]'); await sleep(400); await want('briefing'); await close(); await want('campaign'); await look('campaign-gear');
  if (await press('[data-do="pack"]')) { await ev(`document.querySelector('.scroll').scrollTop = 9999; 1`); await sleep(100); await look('pack-gear'); await close(); }
  await press('[data-do="shelf"]'); await want('shelf'); await rest(); await look('shelf-one'); await close();
  // half way, and everything
  const stand = (n) => `const ms = CAMPAIGN.slice(0, ${n}), d = { missions: Object.fromEntries(ms.map((m) => [m, { lamps: 2, day: 30 }])), shelf: { things: {}, people: {} } }; ms.forEach((m, i) => { Shelf.finds(m).forEach((id, k) => { if (${n} > 3 || (k + i) % 3) d.shelf.things[id] = 1; }); Shelf.people(m).forEach((p, k) => { if (${n} > 3 || k % 2 === 0) d.shelf.people[p.id] = 1; }); }); Store.setJSON(STORE_KEYS.campaign, d)`;
  await set('shelf-half', `${stand(3)}; UI.open('shelf', { now: 'm3' })`, 2100); await press('.item[data-id="p:osric"], .item[data-id="p:hob"]'); await look('shelf-person'); await press('.item[data-id="l:m3"]'); await look('shelf-lamp');
  await set('shelf-full', `${stand(5)}; UI.open('shelf', { now: 'm5' })`, 2100); await ev(`document.querySelector('.shelf .scroll').scrollTop = 0; 1`); await look('shelf-full-top');
  // the frame of the map, with pieces of gear in sight and without them
  await run(`UI.clear(); Play.start({ mission: 'm1', difficulty: 'easy' })`); await sleep(2400); while (await name()) await close(); await run(`Fog.lift('you'); Play.sync(); MapView.centre(17, 14)`); await sleep(500); await ground(); await calm();
  const frame = `(() => { const t = []; for (let i = 0; i < 60; i++) { const a = performance.now(); MapView.draw(a); t.push(performance.now() - a); } t.sort((a, b) => a - b); return t[30].toFixed(2); })()`, a = await ev(frame); await run(`for (const o of Object.values(G.objects)) if (o.t === 'artifact') delete o.artifact; Things.release()`); const b = await ev(frame);
  log(tag + ' ms a frame of the map (median of 60): ' + a + ' with the drawings, ' + b + ' with the stone of before');
  return faults;
};
