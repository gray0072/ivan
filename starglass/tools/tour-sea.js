'use strict';

// Starglass — the part of tools/ui-tour.js for mission 6, the sea (session 6b): PART=6 there. The first ship by real taps, the card of a way over water,
// the chip of the dam, every window of ui/sea.js, the day the sea falls, the fullest dock with three ships. `begin` = the helpers of the tour.
module.exports = (begin) => async function tourSea(...args) {
  const { ev, sleep, faults, fault, hit, press, look, name, want, close } = await begin(...args);
  const calm = async () => { for (let i = 0; i < 200 && await ev('!!Play.busy || Layers.busy || MapView.walking'); i++) await sleep(120); };
  const shut = async () => { for (let i = 0; i < 8 && await name(); i++) { await close(); await sleep(150); } };
  const ground = async () => { for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); };
  const set = async (what, js) => { const r = await ev(`(() => { UI.clear(); UI.hush(); ${js}; return UI.name; })()`); if (typeof r !== 'string' || /^EXC/.test(r)) { fault(what + ' did not open: ' + r); return; } await sleep(200); await look(what); };
  const ask = (id) => `{ const h = Play.hero(), o = G.objects['${id}'], v = Heroes.visit(h, o); UI.open('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t }); }`;
  const tell = (id, c) => `{ const h = Play.hero(), o = G.objects['${id}'], n = UiThing.name(o), t = o.t, v = Heroes.visit(h, o${c ? ", '" + c + "'" : ''}); h.offers = []; Play.sync(); UI.open('found', { visit: v, kind: t, name: n, thing: '${id}', hero: h.id }); }`;
  const tapOn = async (x, y) => { const p = await ev(`MapView.toScreen(${x}, ${y})`); await hit(p[0], p[1]); };
  await ev(`(() => { UI.clear(); Play.start({ mission: 'm6', difficulty: 'easy' }); return 1; })()`); await sleep(2600); await shut(); await ground();
  await look('m6-map');
  if (await ev(`!!document.querySelector('.treaty').offsetWidth`)) fault('the chip of the dam is there before anybody has heard of it');
  // over the water without a ship: the game says what is missing
  await ev(`(() => { const h = Play.hero(); Heroes.place(h, 27, 73); Fog.reveal('you', 29, 73, 0, 6); h.oil = h.oilMax; Play.sync(); MapView.centre(30, 72); return 1; })()`); await ground(); await tapOn(32, 73); await sleep(200); await look('m6-no-ship');
  await ev('UI.hush(); 1'); await tapOn(29, 73); await sleep(200); await look('m6-harbour-card'); await press('.way .main'); await calm(); await sleep(300);
  await want('visit'); await look('m6-harbour'); await press('.win .main'); await sleep(300); await want('found'); await look('m6-ship'); await press('.win .main'); await calm(); await sleep(300); await shut();
  if (!await ev('Play.hero().ship')) fault('no ship was folded'); await look('m6-dock-ship');
  await tapOn(33, 71); await sleep(200); if (!await ev('!!Play.way && Play.way.steps.some((s) => s.sea)')) fault('no way over the water'); await look('m6-way-sea'); await press('.way .main'); await calm(); await sleep(600); await look('m6-lamp-lit');
  if (await ev(`G.objects.lamp1.owner`) !== 'you') fault('the lamp was not lit'); if (await ev('Sounds.scene()') !== 'sea') fault('the music of a hero afloat is ' + await ev('Sounds.scene()'));
  // with a lamp: the card says how much lies in its light; an island: opened and folded
  await ev('Play.hero().oil = Play.hero().oilMax; Fog.reveal("you", 34, 61, 0, 8); Play.sync(); MapView.centre(33, 66); 1'); await sleep(300); await ground(); await tapOn(34, 61); await sleep(200); await look('m6-way-island'); await ev('Play.drop(); 1');
  await set('m6-harbour-short', `Play.hero().ship = false; const S = Economy.stock('you'), was = { ...S }; S.gold = 90; ${ask('quay1')} Object.assign(S, was); Play.hero().ship = true`);
  await set('m6-harbour-poor', `{ Play.hero().ship = false; Economy.stock('you').timber = 1; } ${ask('quay1')}`); await ev(`Play.hero().ship = true; Economy.give('you', { gold: 9000, timber: 20 }); 1`);
  await set('m6-bottle', tell('bottle1')); await set('m6-bottle-gold', tell('bottle2')); await set('m6-bottle-map', tell('bottle3')); await press('[data-do="seaShow"]'); await sleep(500); await calm(); if (await name()) fault('Show on the map does not close the window'); await look('m6-bottle-shown');
  await set('m6-mast', tell('mast1')); await set('m6-cat', tell('cat')); await set('m6-attic', ask('smoke'));
  for (const id of ['quay1', 'lamp1', 'lamp2', 'crate1', 'bottle4', 'mast2', 'smoke', 'cat', 'chim1', 'roof1', 'stopgap', 'drydock']) await set('m6-what-' + id, `const o = G.objects['${id}'] || World.castle('${id}'); Fog.reveal('you', o.x, o.y, 0, 2); UI.open('what', { id: o.id, kind: 'thing', x: o.x, y: o.y, l: 0 })`);
  await set('m6-what-water', `UI.open('what', { kind: 'ground', x: 35, y: 71, l: 0 })`); await set('m6-what-water-dark', `Fog.reveal('you', 60, 50, 0, 3); UI.open('what', { kind: 'ground', x: 60, y: 50, l: 0 })`);
  // the dam: known, the day it falls, taken, both sides of the choice
  await ev('UI.clear(); Fog.touch("you"); Play.sync(); 1'); await sleep(300); await look('m6-chip'); await press('.treaty .chip'); await want('tide'); await look('m6-tide');
  await press('[data-do="ground"]'); await sleep(600); await ground(); if (await name()) fault('Show the ground does not close the window'); await look('m6-tide-ground');
  await ev('G.day = 36; Sea.morning(); Play.sync(); 1'); await sleep(300); await shut(); await look('m6-chip-alarm'); await press('.treaty .chip'); await look('m6-tide-days'); await press('[data-do="dam"]'); await sleep(300); await look('m6-tide-dam');
  await ev(`(() => { UI.clear(); delete G.objects.gDam; World.touch(); Sea.morning(); const h = Play.hero(); h.offers = [], o = G.objects.stopgap; Heroes.place(h, o.x, o.y + 3); h.oil = 20; Fog.reveal('you', o.x, o.y, 0, 8); Play.sync(); MapView.centre(o.x, o.y + 3); return 1; })()`); await sleep(300); await shut(); await ground(); await look('m6-dam-yours');
  await set('m6-dam-short', 'Play.hero().oil = 5; ' + ask('stopgap')); await ev('Play.hero().oil = 20; UI.clear(); 1');
  await tapOn(49, 7); await sleep(200); await look('m6-dam-card'); await press('.way .main'); await calm(); await sleep(400); await want('visit'); await look('m6-dam-first'); await press('.win [data-safe]'); await sleep(200);
  await press('.treaty .chip'); await want('tide'); await look('m6-tide-yours'); await press('[data-do="dam"]'); await sleep(300); await want('visit'); await look('m6-dam'); await press('.win .main'); await sleep(400); await want('found'); await look('m6-dam-open'); await press('.win .main'); await sleep(1800); await calm(); await sleep(400); await shut(); await ground(); await look('m6-dry');
  if (await ev(`!!document.querySelector('.treaty').offsetWidth`)) fault('the chip of the dam stays after the sea has fallen');
  await set('m6-what-wreck', `UI.open('what', { id: 'wreck1' })`); await set('m6-wreck', tell('wreck1')); await set('m6-what-wreck-empty', `UI.open('what', { id: 'wreck1' })`);
  await ev(`(() => { UI.clear(); const o = G.objects.wreck2, h = Play.hero(); Heroes.place(h, 48, 33); Play.sync(); MapView.centre(48, 31); return 1; })()`); await ground(); await look('m6-street');
  // the fullest dock: three heroes with ships, three castles, a plan
  await ev(`(() => { const c = Play.home()[0]; c.guest = null; Economy.give('you', { gold: 9000, timber: 20 }); for (let i = 0; i < 2 && Play.mine().length < 3; i++) { c.guest = null; Castles.hireHero(c, G.tavern.offer[0]); const n = Play.mine()[Play.mine().length - 1]; Heroes.place(n, c.x + 3 + i, c.y + 1); } for (const h of Play.mine()) h.ship = true; for (const k of G.castles) if (k.id !== 'paperweight') k.side = 'you'; Play.sync(); return 1; })()`); await sleep(300);
  if (await ev('Play.mine().length') < 3) fault('no three heroes for the dock'); await look('m6-dock-full');
  await ev(`UI.open('briefing', { mission: 'm6' }); 1`); await look('briefing-m6');
  await ev(`UI.clear(); Play.leave(); 1`);
  return faults;
};
