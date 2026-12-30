'use strict';

// Starglass — mission 5 in pictures: the drawings of session 5a, the first day in the fog, the city, a camp, a gate before and after a storm, the
// land beyond the ring, the evening of a storm, the last morning, the whole map, a phone. A steps file for tools/cdp.js; SHOTS (names, comma separated) takes only some.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/city-demo.js <outdir> --port 9351 --limit 240
module.exports = async ({ page, desktop, phone, ev, shot, log, sleep }) => {
  const want = (process.env.SHOTS || '').split(',').filter(Boolean), yes = (n) => !want.length || want.some((w) => n.startsWith(w));
  const painted = `new Promise((r) => { const t0 = Date.now(), f = () => { MapView.draw(performance.now()); if (!Ground.ready) Ground.work(60); if (Ground.ready || Date.now() - t0 > 30000) r(Date.now() - t0); else setTimeout(f, 10); }; setTimeout(f, 300); })`;
  const at = async (x, y, z = 1) => { await ev(`MapView.setZoom(${z}); MapView.centre(${x}, ${y})`); const ms = await ev(painted); await sleep(200); return ms; };
  const begin = (lift) => ev(`(() => { localStorage.clear(); I18N.set('en'); UI.close && UI.close(); Play.start({ mission: 'm5', difficulty: 'medium' }); ${lift ? "Fog.lift('you'); Play.sync();" : ''} return G.mission; })()`);
  const alone = (on) => ev(`document.getElementById('hud').style.visibility = '${on ? 'hidden' : ''}'`), quiet = () => ev('(() => { for (let i = 0; i < 9 && UI.busy; i++) UI.close(); })()');
  const sheet = async (name, draw) => { await ev(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'sheet'; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 99 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#8d92c4'; g.fillRect(0, 0, 1280, 720); const put = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); }; ${draw} })()`); await shot(name); await ev(`document.getElementById('sheet').remove()`); };
  await desktop(1280, 720); await page('starglass', 900);
  if (yes('art')) {
    await sheet('art-works', `['yard', 'mill', 'well', 'lane', 'mast'].forEach((look, i) => { put(130 + i * 254, 230, 1.5, () => Art.object(g, 'work', { look, owner: 'you' })); put(130 + i * 254, 450, 1.3, () => Art.object(g, 'work', { look, owner: 'regent' })); }); put(130, 670, 1.4, () => Art.object(g, 'work', { look: 'mill', state: 'down' }));
      ['one', 'two', 'three'].forEach((look, i) => put(400 + i * 260, 670, 1.25, () => Art.object(g, 'siegecamp', { look }))); put(1170, 670, 1.1, () => Art.object(g, 'siegecamp', { look: 'one', state: 'cold' }));`);
    await sheet('art-gates', `['0---', '1---', '2---', '3---snow', '2-worn--', '2-worn-open-'].forEach((state, i) => put(150 + i % 3 * 300, 210 + Math.floor(i / 3) * 210, 1.6, () => Art.object(g, 'citygate', { look: ['four', 'eight', 'back'][i % 3], state, owner: 'you' }))); for (let k = 0; k < 9; k++) put(60 + k * 136, 660, 1.5, () => Art.object(g, 'house', { look: String(k) }));
      ['t0', 't1', 't2', 't3'].forEach((look, i) => put(960 + i * 80, 200, 1.5, () => Art.object(g, 'rampart', { look }))); put(1000, 420, 1.2, () => Art.object(g, 'rampart', { look: 'c:0:0:5:0' })); put(1000, 520, 1.2, () => Art.object(g, 'rampart', { look: 'c:0:0:5:-2' }));`);
    await sheet('art-ring', `put(260, 150, 1.6, () => Art.object(g, 'barrier', {})); put(560, 300, 1.4, () => Art.object(g, 'barrierV', {})); put(900, 180, 1.8, () => Art.object(g, 'snowmen', {})); ['1', '2', '3'].forEach((look, i) => put(120 + i * 200, 420, 1.6, () => Art.object(g, 'tents', { look }))); ['lanternWarden', 'antlerRunner', 'iceAngler', 'brassRam', 'glassHeron'].forEach((u, i) => put(140 + i * 240, 660, 1.8, () => Art.object(g, 'keeper', { look: 'u:' + u })));`);
  }
  log('mission', await begin(false)); await sleep(900); await quiet();
  if (yes('fog')) { await at(37, 50, 0.8); await shot('fog'); }
  await ev(`Fog.lift('you'); Play.sync()`);
  const places = { city: [30, 40], noon: [32, 25], camp: [47, 51], works: [20, 57], west: [14, 38], shelf: [16, 9], overtime: [65, 12], print: [64, 68], blotter: [67, 36] };
  for (const k in places) if (yes(k)) { log(k, 'painted ms', await at(...places[k])); await shot(k); }
  if (yes('whole')) { await alone(true); await desktop(1536, 1536); await sleep(500); await at(40, 40, 0.6); await shot('whole'); await desktop(1280, 720); await alone(false); }
  if (yes('gate')) {
    // the Four O'Clock Gate before and after a storm; then fallen
    await at(37, 49, 1.4); await shot('gate-before');
    for (const [name, set] of [['gate-after', 'g.worn = 1'], ['gate-fallen', 'g.open = true']]) { await ev(`(() => { const g = G.siege.gates.four; ${set}; G.objects.mill.owner = 'regent'; Siege.look(); World.touch(); Fog.touch(); Play.sync(); })()`); await at(37, 49, 1.4); await shot(name); }
  }
  if (yes('door')) { await ev(`(() => { const h = G.heroes[0]; UI.open('visit', { hero: h.id, thing: 'eight', ask: Visits.citygate(h, G.objects.eight).ask, kind: 'citygate' }); })()`).catch((e) => log('door', String(e))); log('window', await ev('UI.busy')); await sleep(500); await shot('door'); await quiet(); }
  if (yes('evening')) {
    // the evening of the first storm through the real windows: a hero in the arch of the Noon Gate
    await begin(false); await sleep(600); await quiet(); await ev("(() => { const h = G.heroes[0]; h.x = 30; h.y = 30; Heroes.place(h, 30, 30); while (G.day < 3) Turn.endDay(); Play.sync(); Play.endDay(true); })()");
    let up = false; for (let i = 0; i < 200 && !up; i++) { await sleep(150); up = await ev("!!(UI.busy && UI.args && UI.args.F)"); if (!up && i % 20 === 19) log('waits', await ev("JSON.stringify([G.day, UI.busy, G.orders.a1.out])")); }
    log('fight window', up); await sleep(500); await shot('evening-fight'); if (up) { await ev("UI.close('quick')"); await sleep(1500); await shot('evening-fought'); await quiet(); await sleep(5000); log('after', await ev("JSON.stringify([G.day, G.orders.a1.out, G.siege.gates.noon])")); await shot('evening-news'); await quiet(); }
  }
  if (yes('morning')) { await begin(true); await sleep(600); await quiet(); await ev(`(() => { G.plans = []; G.heroes = G.heroes.filter((h) => h.side === 'you'); for (const a of Siege.data().attacks) G.orders[a.id] = { day: 1, out: 'met' }; G.day = 13; Turn.endDay(); Fog.lift('you'); Play.sync(); })()`); await sleep(600); await quiet(); await at(33, 24); await shot('morning-noon'); await at(39, 57); await shot('morning-mill'); }
  if (yes('phone')) { await phone(873, 393); await page('starglass', 900); await begin(true); await sleep(900); await quiet(); await at(30, 42, 0.8); await shot('phone'); }
};
