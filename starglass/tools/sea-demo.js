'use strict';

// Starglass — mission 6 in pictures: the drawings of session 6a, the first day in the fog, harbour, ships at sea in the light of a lamp and in the dark,
// the islands, his castles, the dam with the bed of the sea shown through the water, the whole map before and after the fall, the fields of a battle on
// deck and at a landing, a phone. A steps file for tools/cdp.js; SHOTS (names, comma separated) takes only some.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/sea-demo.js <outdir> --port 9362 --limit 240
module.exports = async ({ page, desktop, phone, ev, shot, log, sleep }) => {
  const want = (process.env.SHOTS || '').split(',').filter(Boolean), yes = (n) => !want.length || want.some((w) => n.startsWith(w));
  const painted = `new Promise((r) => { const t0 = Date.now(), f = () => { MapView.draw(performance.now()); if (!Ground.ready) Ground.work(60); if (Ground.ready || Date.now() - t0 > 40000) r(Date.now() - t0); else setTimeout(f, 10); }; setTimeout(f, 300); })`;
  const at = async (x, y, z = 1) => { await ev(`MapView.setZoom(${z}); MapView.centre(${x}, ${y})`); const ms = await ev(painted); await sleep(200); return ms; };
  const begin = (lift) => ev(`(() => { localStorage.clear(); I18N.set('en'); UI.close && UI.close(); Play.start({ mission: 'm6', difficulty: 'medium' }); ${lift ? "Fog.lift('you'); Play.sync();" : ''} return G.mission; })()`);
  const alone = (on) => ev(`document.getElementById('hud').style.visibility = '${on ? 'hidden' : ''}'`), quiet = () => ev('(() => { for (let i = 0; i < 9 && UI.busy; i++) UI.close(); })()');
  const sheet = async (name, draw) => { await ev(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'sheet'; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 99 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#23406e'; g.fillRect(0, 0, 1280, 720); g.fillStyle = '#9ca5ce'; g.fillRect(0, 480, 1280, 240); const put = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); }; ${draw} })()`); await shot(name); await ev("document.getElementById('sheet').remove()"); };
  // a hero of the player sails here with an army; lamps lit
  const sail = (x, y, facing = 1) => ev(`(() => { const h = G.heroes[0]; h.ship = true; Heroes.place(h, ${x}, ${y}); for (const id in G.objects) if (G.objects[id].t === 'sealamp' && +id.replace(/\\D/g, '') % 2) { G.objects[id].owner = 'you'; G.objects[id].lit = 1; } Fog.touch(); Play.sync(); })()`);
  await desktop(1280, 720); await page('starglass', 900);
  if (yes('art')) {
    await sheet('art-sea', `put(130, 170, 1.7, () => SeaArt.ship(g, 'ilva', { side: 'you', t: 0.2 })); put(350, 170, 1.7, () => SeaArt.ship(g, 'rusk', { side: 'regent', t: 0.2, facing: -1 })); put(560, 215, 1.5, () => Art.object(g, 'sealamp', { owner: 'you', lit: 1 })); put(690, 215, 1.5, () => Art.object(g, 'sealamp', { owner: 'regent', lit: 0 }));
      put(850, 200, 1.5, () => Art.object(g, 'mast', { id: 'mast1' })); put(1000, 200, 1.5, () => Art.object(g, 'mast', { id: 'mast2' })); ['gold', 'glass', 'timber'].forEach((res, i) => put(90 + i * 110, 300, 1.6, () => Art.object(g, 'crate', { res }))); put(410, 300, 1.8, () => Art.object(g, 'bottle', {})); put(560, 420, 1.2, () => Art.object(g, 'working', { res: 'frostsalt', look: 'raft', owner: 'you' })); put(780, 420, 1.2, () => Art.object(g, 'working', { res: 'glass', look: 'raft' }));
      ['0', '1', '2', '3'].forEach((look, i) => put(60 + i * 110, 430, 1, () => Art.object(g, 'roof', { look }))); put(1080, 420, 1.6, () => Art.object(g, 'attic', { })); put(160, 680, 1.6, () => Art.object(g, 'harbour', { look: 'home' })); put(400, 680, 1.4, () => Art.object(g, 'harbour', {})); ['1', '2', '3'].forEach((look, i) => put(560 + i * 60, 690, 1.3, () => Art.object(g, 'chimney', { look }))); put(860, 690, 1.4, () => Art.object(g, 'attic', { look: 'land' })); put(1100, 690, 1.6, () => Art.object(g, 'sleeper', {}));`);
    await sheet('art-dam', `put(300, 250, 1.8, () => Art.object(g, 'stopgap', {})); put(900, 250, 1.8, () => Art.object(g, 'stopgap', { state: 'done' })); put(200, 640, 1.6, () => Art.object(g, 'wreck', { look: 'herring' })); put(480, 640, 1.6, () => Art.object(g, 'wreck', { look: 'plate' })); put(780, 640, 1.6, () => Art.object(g, 'wreck', { look: 'herring', state: 'done' })); put(1080, 640, 1.6, () => Art.object(g, 'wreck', { look: 'plate', state: 'done' }));`);
  }
  log('mission', await begin(false)); await sleep(900); await quiet();
  if (yes('fog')) { await at(24, 74, 0.8); await shot('fog'); }
  await ev(`Fog.lift('you'); Play.sync()`);
  if (yes('harbour')) { log('harbour', await at(26, 71)); await shot('harbour'); }
  if (yes('ship')) { await sail(31, 56); log('ship', await at(31, 54, 1.2)); await shot('ship'); await ev("(() => { const h = G.heroes[0], c = G.heroes.find((q) => q.side === 'regent'); Heroes.place(c, 37, 53); Play.sync(); })()"); await at(33, 54, 1.4); await shot('ship-two'); }
  const places = { chimneys: [12, 57], cat: [22, 42], drydock: [18, 15], saltcellar: [48, 31], stair: [48, 53], teapot: [47, 80], glove: [77, 79], paper: [78, 47], final: [77, 16], ferry: [86, 62], stop: [61, 66] };
  for (const k in places) if (yes(k)) { log(k, 'painted ms', await at(...places[k])); await shot(k); }
  if (yes('dam')) { await ev("SeaView.show(true)"); log('dam', await at(49, 12, 0.9)); await shot('dam-shown'); await ev('SeaView.show(false)'); }
  if (yes('whole')) { await alone(true); await desktop(1728, 1728); await sleep(500); await at(48, 48, 0.5625); await shot('whole-before'); await ev("(() => { Links.apply('dam'); Play.sync(); })()"); for (let i = 0; i < 600 && ((await ev('Layers.busy')) || (await ev('Ground.changes')) < 1); i++) { await ev('Ground.work(120)'); await sleep(40); } await at(48, 48, 0.5625); log('changes shown', await ev('Ground.changes')); await shot('whole-after'); await desktop(1280, 720); await alone(false); }
  if (yes('street')) {      // from the deed to the open ground, as a player sees it
    await at(49, 14); await ev("(() => { if (!Links.done('dam')) Links.apply('dam'); Play.sync(); })()"); const t0 = Date.now(); for (let i = 0; i < 300 && !(await ev('Ground.fading')); i++) await sleep(50); log('the sea begins to fall after ms', Date.now() - t0); await sleep(700); await shot('falling'); for (let i = 0; i < 300 && (await ev('Layers.busy')); i++) await sleep(50); log('changes shown', await ev('Ground.changes')); log('street', await at(48, 32)); await shot('street'); }
  if (yes('field')) for (const [name, land] of [['field-deck', 'deck'], ['field-landing', 'landing']]) {
    await begin(true); await sleep(500); await quiet(); await sail(48, 41);
    await ev(`(() => { const h = G.heroes[0], F = Fights.setup(h, G.objects.gShallow); F.terrain = '${land}'; document.getElementById('screens').hidden = true; BattleView.open(Battle.create(F), () => {}, { undo: 1 }); })()`).catch((e) => log(name, String(e))); await sleep(6000); await shot(name); await ev('BattleView.close()');
  }
  if (yes('phone')) { await phone(873, 393); await page('starglass', 900); await begin(true); await sleep(900); await quiet(); await sail(33, 55); await at(33, 56, 0.8); await shot('phone'); }
};
