'use strict';

// Starglass — mission 7 in pictures: the drawings of session 7a, both layers whole, the two forges, the anvil and its page, both roads before and after,
// fog, a battle, a phone. A steps file for tools/cdp.js; SHOTS (names, comma separated) takes only some.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/forges-demo.js <outdir> --port 9361 --limit 240 --wait 1800
module.exports = async ({ page, desktop, phone, ev, shot, log, sleep }) => {
  const want = (process.env.SHOTS || '').split(',').filter(Boolean), yes = (n) => !want.length || want.some((w) => n.startsWith(w));
  const painted = `new Promise((r) => { const t0 = Date.now(), f = () => { MapView.draw(performance.now()); if (!Ground.ready) Ground.work(60); if (Ground.ready || Date.now() - t0 > 40000) r(Date.now() - t0); else setTimeout(f, 10); }; setTimeout(f, 300); })`;
  const at = async (l, x, y, z) => { await ev(`MapView.setZoom(${z}); Layers.show(${l}, ${x}, ${y})`); const ms = await ev(painted); await sleep(200); return ms; };
  const begin = (lift) => ev(`(() => { localStorage.clear(); I18N.set('en'); UI.close && UI.close(); Play.start({ mission: 'm7', difficulty: 'medium' }); ${lift ? "Fog.lift('you'); Play.sync();" : ''} return G.mission; })()`);
  const alone = (on) => ev(`document.getElementById('hud').style.visibility = '${on ? 'hidden' : ''}'`), quiet = () => ev('(() => { for (let i = 0; i < 12 && UI.busy; i++) UI.close(); })()');
  const sheet = async (name, draw) => { await ev(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'sheet'; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 99 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#2b2f5c'; g.fillRect(0, 0, 1280, 720); const put = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); }; ${draw} })()`); await shot(name); await ev(`document.getElementById('sheet').remove()`); };
  await desktop(1280, 720); await page('starglass', 900);
  if (yes('art')) {
    await sheet('art-things', `[['forge', { look: 'hot' }], ['forge', { look: 'cold' }]].forEach(([t, o], i) => { put(230 + i * 440, 350, 1.8, () => Art.object(g, t, o)); put(960 + i * 210, 240, 0.9, () => Art.object(g, t, { ...o, state: 'cold', owner: 'regent' })); });
      put(1060, 400, 1.6, () => Art.object(g, 'anvil', {})); ['newt', 'bellowsman', 'slagOx'].forEach((unit, i) => put(170 + i * 250, 660, 2, () => Art.object(g, 'dwelling', { people: 'cinderwrights', unit }))); [['forge', { look: 'hot' }], ['forge', { look: 'cold' }], ['anvil', {}]].forEach(([t, o], i) => put(860 + i * 160, 660, 0.8, () => Art.object(g, t, o)));`);
    await sheet('art-units', `['newt', 'kilnNewt', 'bellowsman', 'stoker', 'slagOx', 'crucibleOx'].forEach((u, i) => { const x = [100, 270, 450, 620, 830, 1100][i]; put(x, 290, 1, () => Art.unit(g, u, { pose: 'idle', t: 0.6, size: 122, facing: 1 })); put(x, 500, 1, () => Art.unit(g, u, { pose: 'strike', t: 0.55, size: 84, facing: -1 })); put(x - 30, 650, 1, () => Art.unit(g, u, { pose: 'move', t: 0.4, size: 52, facing: 1 })); put(x + 60, 650, 1, () => Art.unit(g, u, { pose: 'shoot', t: 0.6, size: 52, facing: 1 })); });`);
  }
  if (['fog', 'whole', 'home', 'ring', 'noon', 'hours', 'anvil', 'scene', 'copy', 'tape', 'pending', 'flue', 'water', 'waiting', 'garden', 'stand', 'road'].some(yes)) {
    log('mission', await begin(false)); await sleep(900); await quiet();
    if (yes('fog')) { await ev(`(() => { const h = G.heroes.find((x) => x.side === 'you'); for (const [x, y] of [[47, 78], [48, 72], [48, 66], [46, 60], [42, 58], [37, 58]]) { h.l = 0; Heroes.place(h, x, y); Fog.step(h); } World.touch(); Play.sync(); })()`); await at(0, 40, 60, 1); await shot('fog'); }
    await ev(`Fog.lift('you'); Play.sync()`);
    const places = { home: [0, 47, 80], ring: [0, 64, 53], noon: [0, 38, 54], anvil: [0, 51, 51], copy: [0, 16, 16], tape: [0, 48, 14], pending: [0, 82, 16], hours: [1, 64, 51], waiting: [1, 47, 28], garden: [1, 76, 82], stand: [1, 17, 80] };
    for (const k in places) if (yes(k)) { log(k, 'painted ms', await at(...places[k], 1)); await shot(k); }
    if (yes('scene')) { await at(0, 51, 51, 1); await ev(`(() => { const h = G.heroes.find((x) => x.side === 'you'), o = G.objects.anvil; Heroes.place(h, o.x, o.y + 1); Visits.anvil(h, o); Play.sync(); UI.open('found', { visit: { ok: true, say: '' }, kind: 'page', name: 'The Meeting Anvil', thing: o.id }); })()`); await sleep(900); await shot('scene'); await quiet(); }
    const whole = async (name) => { await alone(true); await desktop(1844, 1844); await sleep(500); for (const l of [0, 1]) { await at(l, 48, 48, 0.6); await shot(name + (l ? '-below' : '-above')); } await desktop(1280, 720); await alone(false); };
    if (yes('whole')) await whole('whole');
    for (const [name, id, x, y] of [['flue', 'flue', 14, 74], ['water', 'longwater', 79, 58]]) if (yes(name)) { await at(0, x, y, 1); await shot(name + '-before'); await ev(`(() => { Links.apply('${id}'); Play.sync(); })()`); await sleep(1500); await at(0, x, y, 1); await shot(name + '-after'); }
    if (yes('road')) await whole('road');
  }
  if (yes('battle')) {
    await page('starglass', 900); await ev(`(() => { document.getElementById('screens').hidden = true; BattleView.open(Battle.create({ att: { side: 'you', hero: { id: 'ilva', drill: 2, cover: 2, focus: 3, glow: 30, skills: {}, spells: ['rime'] }, army: [{ u: 'kilnNewt', n: 24 }, { u: 'stoker', n: 9 }, { u: 'crucibleOx', n: 3 }, { u: 'bellowsman', n: 12 }, null, null] }, def: { side: 'neutral', army: [{ u: 'slagOx', n: 4 }, { u: 'iceAngler', n: 12 }, { u: 'mirrorStag', n: 3 }, null, null, null] }, terrain: 'snow', phase: 'noon', seed: 5 }), () => {}, { undo: 1 }); })()`); await sleep(2600); await shot('battle'); await ev('BattleView.close()');
  }
  if (yes('phone')) { await phone(873, 393); await page('starglass', 900); await begin(true); await sleep(900); await quiet(); await at(0, 38, 56, 0.8); await shot('phone'); }
};
